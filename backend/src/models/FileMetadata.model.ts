import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { CloudProviderKey } from './ConnectedCloudAccount.model.js';

export type FileAICategory =
  | 'education'
  | 'finance'
  | 'work'
  | 'personal'
  | 'other'
  | 'unclassified';

export interface IFileMetadata extends Document {
  userId: Types.ObjectId;
  connectedAccountId: Types.ObjectId;
  provider: CloudProviderKey;
  providerFileId: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  size: number;
  parentFolderId: string | null;
  checksum: string | null;
  checksumAlgorithm: string | null;
  aiCategory: FileAICategory;
  providerPermissions: {
    isPublic: boolean;
    canShare: boolean;
    sharedExternally: boolean;
  };
  modifiedAt: Date | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const fileMetadataSchema = new Schema<IFileMetadata>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    connectedAccountId: {
      type: Schema.Types.ObjectId,
      ref: 'ConnectedCloudAccount',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['google_drive', 'onedrive', 'dropbox', 'icloud'],
      required: true,
      index: true,
    },
    providerFileId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      default: 'application/octet-stream',
    },
    isFolder: {
      type: Boolean,
      default: false,
    },
    size: {
      type: Number,
      default: 0,
      min: 0,
    },
    parentFolderId: {
      type: String,
      default: null,
    },
    checksum: {
      type: String,
      default: null,
    },
    checksumAlgorithm: {
      type: String,
      default: null,
    },
    aiCategory: {
      type: String,
      enum: ['education', 'finance', 'work', 'personal', 'other', 'unclassified'],
      default: 'unclassified',
    },
    providerPermissions: {
      isPublic: { type: Boolean, default: false },
      canShare: { type: Boolean, default: false },
      sharedExternally: { type: Boolean, default: false },
    },
    modifiedAt: {
      type: Date,
      default: null,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'file_metadata',
  }
);

fileMetadataSchema.index({ connectedAccountId: 1, providerFileId: 1 }, { unique: true });
fileMetadataSchema.index({ userId: 1, modifiedAt: -1 });
fileMetadataSchema.index({ userId: 1, checksum: 1 });

export const FileMetadataModel: Model<IFileMetadata> =
  mongoose.models.FileMetadata ||
  mongoose.model<IFileMetadata>('FileMetadata', fileMetadataSchema);
