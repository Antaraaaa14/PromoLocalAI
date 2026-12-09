import mongoose, { Schema, Document } from 'mongoose';

export interface IApprovalRecord extends Document {
  approvalId: string;
  campaignId: string;
  branchId: string;
  action: 'submitted' | 'approved' | 'rejected' | 'published' | 'returned';
  actorUserId: string;
  actorName: string;
  actorRole: string;
  decision: 'Pending' | 'Approved' | 'Rejected' | 'Published';
  reason: string;
  validationId: string;
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ApprovalRecordSchema = new Schema<IApprovalRecord>(
  {
    approvalId: { type: String, required: true, unique: true, trim: true },
    campaignId: { type: String, required: true, index: true, trim: true },
    branchId: { type: String, required: true, trim: true },
    action: {
      type: String,
      enum: ['submitted', 'approved', 'rejected', 'published', 'returned'],
      required: true,
    },
    actorUserId: { type: String, required: true },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    decision: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Published'],
      required: true,
    },
    reason: { type: String, default: '' },
    validationId: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const ApprovalRecord = mongoose.model<IApprovalRecord>('ApprovalRecord', ApprovalRecordSchema);
