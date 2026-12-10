import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { CloudProviderKey } from './ConnectedCloudAccount.model.js';

export interface IUserPreference extends Document {
  userId: Types.ObjectId;
  theme: 'dark' | 'light';
  defaultViewMode: 'grid' | 'list';
  defaultProvider: CloudProviderKey | null;
  aiProcessingConsent: boolean;
  duplicateAutoScan: boolean;
  updatedAt: Date;
  createdAt: Date;
}

const userPreferenceSchema = new Schema<IUserPreference>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    theme: {
      type: String,
      enum: ['dark', 'light'],
      default: 'dark',
    },
    defaultViewMode: {
      type: String,
      enum: ['grid', 'list'],
      default: 'grid',
    },
    defaultProvider: {
      type: String,
      enum: ['google_drive', 'onedrive', 'dropbox', 'icloud'],
      default: null,
    },
    aiProcessingConsent: {
      type: Boolean,
      default: false,
    },
    duplicateAutoScan: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'user_preferences',
  }
);

export const UserPreferenceModel: Model<IUserPreference> =
  mongoose.models.UserPreference ||
  mongoose.model<IUserPreference>('UserPreference', userPreferenceSchema);
