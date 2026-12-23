import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env, type AppEnv } from '../config/env.js';
import {
  ActivityLogModel,
  UserModel,
  UserPreferenceModel,
  type IUser,
  type UserRole,
} from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { issueTokenPair, verifyRefreshToken } from './token.service.js';

export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  createdAt: Date;
}

export interface AuthServiceDeps {
  config?: AppEnv;
  userModel?: typeof UserModel;
  preferenceModel?: typeof UserPreferenceModel;
  activityModel?: typeof ActivityLogModel;
  isDbConnected?: () => boolean;
}

function toPublicUser(user: Pick<IUser, 'id' | '_id' | 'name' | 'email' | 'role' | 'isEmailVerified' | 'createdAt'>): PublicUserDto {
  return {
    id: user.id || String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    createdAt: user.createdAt,
  };
}

export function createAuthService({
  config = env,
  userModel = UserModel,
  preferenceModel = UserPreferenceModel,
  activityModel = ActivityLogModel,
  isDbConnected = () => mongoose.connection.readyState === 1,
}: AuthServiceDeps = {}) {
  const ensureDatabaseReady = () => {
    if (!isDbConnected()) {
      throw ApiError.serviceUnavailable(
        'Database connection is required for authentication. Configure MONGO_URI and ensure MongoDB is running.'
      );
    }
  };

  const register = async (
    input: { name: string; email: string; password: string },
    auditMeta: { ipAddress?: string | null; userAgent?: string | null } = {}
  ) => {
    ensureDatabaseReady();

    const existing = await userModel.findOne({ email: input.email });
    if (existing) {
      throw ApiError.conflict('An account with this email already exists', 'EMAIL_IN_USE');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const createdUser = await userModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user',
    });

    await preferenceModel.create({
      userId: createdUser._id,
      theme: 'dark',
      defaultViewMode: 'grid',
    });

    await activityModel.create({
      userId: createdUser._id,
      action: 'AUTH_REGISTER',
      provider: 'system',
      status: 'success',
      ipAddress: auditMeta.ipAddress || null,
      userAgent: auditMeta.userAgent || null,
    });

    const publicUser = toPublicUser(createdUser);
    const tokens = issueTokenPair(
      {
        id: publicUser.id,
        email: publicUser.email,
        role: publicUser.role,
        refreshTokenVersion: 0,
      },
      config
    );

    return { user: publicUser, ...tokens };
  };

  const login = async (
    input: { email: string; password: string },
    auditMeta: { ipAddress?: string | null; userAgent?: string | null } = {}
  ) => {
    ensureDatabaseReady();

    const user = await userModel.findOne({ email: input.email }).select('+passwordHash');
    if (!user || !user.passwordHash) {
      throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) {
      await activityModel.create({
        userId: user._id,
        action: 'AUTH_LOGIN_FAILED',
        provider: 'system',
        status: 'failure',
        ipAddress: auditMeta.ipAddress || null,
        userAgent: auditMeta.userAgent || null,
      });
      throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    user.lastLoginAt = new Date();
    await user.save();

    await activityModel.create({
      userId: user._id,
      action: 'AUTH_LOGIN',
      provider: 'system',
      status: 'success',
      ipAddress: auditMeta.ipAddress || null,
      userAgent: auditMeta.userAgent || null,
    });

    const publicUser = toPublicUser(user);
    const tokens = issueTokenPair(
      {
        id: publicUser.id,
        email: publicUser.email,
        role: publicUser.role,
        refreshTokenVersion: user.refreshTokenVersion ?? 0,
      },
      config
    );

    return { user: publicUser, ...tokens };
  };

  const refresh = async (refreshToken: string | undefined) => {
    ensureDatabaseReady();

    if (!refreshToken) {
      throw ApiError.unauthorized('Refresh token cookie is missing', 'MISSING_REFRESH_TOKEN');
    }

    const payload = verifyRefreshToken(refreshToken, config);
    const presentedVersion = payload.version ?? 0;

    // Compare-and-swap the generation counter so every refresh token is single use.
    const versionFilter =
      presentedVersion === 0
        ? { $or: [{ refreshTokenVersion: 0 }, { refreshTokenVersion: { $exists: false } }] }
        : { refreshTokenVersion: presentedVersion };

    const rotated = await userModel.findOneAndUpdate(
      { _id: payload.sub, ...versionFilter },
      { $inc: { refreshTokenVersion: 1 } },
      { new: true }
    );

    if (!rotated) {
      // Either the account is gone, or a token from an older generation was replayed.
      const stale = await userModel.findById(payload.sub);
      if (!stale) {
        throw ApiError.unauthorized('User associated with token no longer exists');
      }

      // Replay of an already-rotated token means it leaked: sign out every session.
      await userModel.findByIdAndUpdate(payload.sub, { $inc: { refreshTokenVersion: 1 } });
      await activityModel.create({
        userId: stale._id,
        action: 'AUTH_REFRESH_REUSE_DETECTED',
        provider: 'system',
        status: 'failure',
        ipAddress: null,
        userAgent: null,
      });

      throw ApiError.unauthorized(
        'Refresh token has already been used. All sessions were signed out.',
        'REFRESH_TOKEN_REUSED'
      );
    }

    const publicUser = toPublicUser(rotated);
    const tokens = issueTokenPair(
      {
        id: publicUser.id,
        email: publicUser.email,
        role: publicUser.role,
        refreshTokenVersion: rotated.refreshTokenVersion,
      },
      config
    );

    return { user: publicUser, ...tokens };
  };

  const getCurrentProfile = async (userId: string) => {
    ensureDatabaseReady();

    const user = await userModel.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const preferences = await preferenceModel.findOne({ userId: user._id });
    return {
      user: toPublicUser(user),
      preferences: preferences || null,
    };
  };

  const updatePreferences = async (
    userId: string,
    updates: {
      theme?: 'dark' | 'light';
      defaultViewMode?: 'grid' | 'list';
      aiProcessingConsent?: boolean;
      duplicateAutoScan?: boolean;
    }
  ) => {
    ensureDatabaseReady();

    const updated = await preferenceModel.findOneAndUpdate(
      { userId },
      { $set: updates },
      { new: true, upsert: true }
    );
    return updated;
  };

  const getRecentActivity = async (userId: string, limit = 10) => {
    ensureDatabaseReady();

    const items = await activityModel
      .find({ userId })
      .sort({ timestamp: -1 })
      .limit(Math.min(Math.max(limit, 1), 50));

    return items;
  };

  return {
    register,
    login,
    refresh,
    getCurrentProfile,
    updatePreferences,
    getRecentActivity,
  };
}
