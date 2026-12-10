import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type CloudProviderKey = 'google_drive' | 'onedrive' | 'dropbox' | 'icloud';
export type CloudConnectionStatus = 'connected' | 'expired' | 'revoked' | 'error';

export interface IConnectedCloudAccount extends Document {
  userId: Types.ObjectId;
  provider: CloudProviderKey;
  providerAccountId: string;
  providerAccountEmail: string;
  encryptedAccessToken: string;
  encryptedRefreshToken: string | null;
  scopes: string[];
  tokenExpiry: Date | null;
  connectionStatus: CloudConnectionStatus;
  lastErrorCode: string | null;
  quota: {
    usedBytes: number | null;
    totalBytes: number | null;
    isEstimated: boolean;
    reportingStatus: 'reported' | 'estimated' | 'unavailable';
    syncedAt: Date | null;
  };
  connectedAt: Date;
  updatedAt: Date;
}

const connectedCloudAccountSchema = new Schema<IConnectedCloudAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['google_drive', 'onedrive', 'dropbox', 'icloud'],
      required: true,
    },
    providerAccountId: {
      type: String,
      required: true,
      trim: true,
    },
    providerAccountEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    encryptedAccessToken: {
      type: String,
      required: true,
      select: false,
    },
    encryptedRefreshToken: {
      type: String,
      default: null,
      select: false,
    },
    scopes: {
      type: [String],
      default: [],
    },
    tokenExpiry: {
      type: Date,
      default: null,
    },
    connectionStatus: {
      type: String,
      enum: ['connected', 'expired', 'revoked', 'error'],
      default: 'connected',
    },
    lastErrorCode: {
      type: String,
      default: null,
    },
    quota: {
      usedBytes: { type: Number, default: null },
      totalBytes: { type: Number, default: null },
      isEstimated: { type: Boolean, default: false },
      reportingStatus: {
        type: String,
        enum: ['reported', 'estimated', 'unavailable'],
        default: 'unavailable',
      },
      syncedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: { createdAt: 'connectedAt', updatedAt: 'updatedAt' },
    collection: 'connected_cloud_accounts',
  }
);

connectedCloudAccountSchema.index(
  { userId: 1, provider: 1, providerAccountId: 1 },
  { unique: true }
);

export const ConnectedCloudAccountModel: Model<IConnectedCloudAccount> =
  mongoose.models.ConnectedCloudAccount ||
  mongoose.model<IConnectedCloudAccount>('ConnectedCloudAccount', connectedCloudAccountSchema);
