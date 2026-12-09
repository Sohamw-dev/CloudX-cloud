import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type AIJobType = 'extract_index' | 'summarize' | 'categorize' | 'duplicate_scan' | 'rag_qa';
export type AIJobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface IAIProcessingJob extends Document {
  userId: Types.ObjectId;
  fileId: Types.ObjectId | null;
  jobType: AIJobType;
  status: AIJobStatus;
  retryCount: number;
  errorMessage: string | null;
  resultSummary: string | null;
  consentGrantedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const aiProcessingJobSchema = new Schema<IAIProcessingJob>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileId: {
      type: Schema.Types.ObjectId,
      ref: 'FileMetadata',
      default: null,
    },
    jobType: {
      type: String,
      enum: ['extract_index', 'summarize', 'categorize', 'duplicate_scan', 'rag_qa'],
      required: true,
    },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed'],
      default: 'queued',
    },
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    resultSummary: {
      type: String,
      default: null,
    },
    consentGrantedAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'ai_processing_jobs',
  }
);

aiProcessingJobSchema.index({ userId: 1, createdAt: -1 });

export const AIProcessingJobModel: Model<IAIProcessingJob> =
  mongoose.models.AIProcessingJob ||
  mongoose.model<IAIProcessingJob>('AIProcessingJob', aiProcessingJobSchema);
