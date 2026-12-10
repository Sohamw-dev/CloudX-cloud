import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { CloudProviderKey } from './ConnectedCloudAccount.model.js';

export type ActivityStatus = 'success' | 'failure' | 'pending';

export interface IActivityLog extends Document {
  userId: Types.ObjectId;
  action: string;
  provider: CloudProviderKey | 'system' | null;
  fileId: Types.ObjectId | null;
  status: ActivityStatus;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown>;
  timestamp: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    provider: {
      type: String,
      enum: ['google_drive', 'onedrive', 'dropbox', 'icloud', 'system'],
      default: null,
    },
    fileId: {
      type: Schema.Types.ObjectId,
      ref: 'FileMetadata',
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'failure', 'pending'],
      default: 'success',
    },
    ipAddress: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: null,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    collection: 'activity_logs',
  }
);

activityLogSchema.index({ userId: 1, timestamp: -1 });

export const ActivityLogModel: Model<IActivityLog> =
  mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
