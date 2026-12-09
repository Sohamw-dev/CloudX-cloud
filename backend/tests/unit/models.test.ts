import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import {
  ActivityLogModel,
  AIProcessingJobModel,
  ConnectedCloudAccountModel,
  FileMetadataModel,
  UserModel,
  UserPreferenceModel,
} from '../../src/models/index.js';

describe('MongoDB Schema Definitions & Tenant Isolation', () => {
  const userId = new mongoose.Types.ObjectId();
  const accountId = new mongoose.Types.ObjectId();

  it('validates UserModel and hides passwordHash by default', () => {
    const user = new UserModel({
      name: 'CloudX User',
      email: 'USER@CloudX.Dev',
      passwordHash: '$2b$12$hashedvalueplaceholder',
    });

    expect(user.validateSync()).toBeUndefined();
    expect(user.email).toBe('user@cloudx.dev');
    expect(UserModel.schema.path('passwordHash').options.select).toBe(false);
  });

  it('validates ConnectedCloudAccountModel and hides encrypted tokens', () => {
    const account = new ConnectedCloudAccountModel({
      userId,
      provider: 'google_drive',
      providerAccountId: 'google-sub-123',
      providerAccountEmail: 'user@gmail.com',
      encryptedAccessToken: 'iv:tag:cipher',
      encryptedRefreshToken: 'iv:tag:refresh',
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });

    expect(account.validateSync()).toBeUndefined();
    expect(ConnectedCloudAccountModel.schema.path('encryptedAccessToken').options.select).toBe(
      false
    );
    expect(ConnectedCloudAccountModel.schema.path('encryptedRefreshToken').options.select).toBe(
      false
    );
  });

  it('validates FileMetadataModel, ActivityLogModel, AIProcessingJobModel, and UserPreferenceModel', () => {
    const file = new FileMetadataModel({
      userId,
      connectedAccountId: accountId,
      provider: 'onedrive',
      providerFileId: 'drive-item-99',
      name: 'Semester_Notes.pdf',
      mimeType: 'application/pdf',
      size: 2048,
    });
    expect(file.validateSync()).toBeUndefined();

    const log = new ActivityLogModel({
      userId,
      action: 'AUTH_LOGIN',
      provider: 'system',
      status: 'success',
    });
    expect(log.validateSync()).toBeUndefined();

    const job = new AIProcessingJobModel({
      userId,
      fileId: file._id,
      jobType: 'summarize',
      consentGrantedAt: new Date(),
    });
    expect(job.validateSync()).toBeUndefined();

    const pref = new UserPreferenceModel({
      userId,
      theme: 'dark',
      aiProcessingConsent: false,
    });
    expect(pref.validateSync()).toBeUndefined();
  });
});
