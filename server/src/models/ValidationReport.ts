import mongoose, { Schema, Document } from 'mongoose';

export type ValidationStatusType = 'Passed' | 'Failed' | 'Needs Review';

export interface IValidationCheckItem {
  checkKey: string;
  label: string;
  category: 'deterministic' | 'ai_assisted' | 'governance';
  status: ValidationStatusType;
  field: string;
  originalApprovedInfo: string;
  detectedIssue: string;
  requiredCorrection: string;
  mandatory: boolean;
}

export interface IChecklistItem {
  id: number;
  question: string;
  status: ValidationStatusType;
  note: string;
  mandatory: boolean;
}

export interface IValidationReport extends Document {
  validationId: string;
  campaignId: string;
  offerId: string;
  branchId: string;
  overallStatus: ValidationStatusType;
  canSubmitForApproval: boolean;
  checks: IValidationCheckItem[];
  checklist: IChecklistItem[];
  aiReviewMode: 'ai' | 'heuristic_demonstration';
  aiReviewSummary: string;
  validatedByUserId: string;
  validatedByName: string;
  draftSnapshot: string;
  validatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ValidationCheckSchema = new Schema<IValidationCheckItem>(
  {
    checkKey: { type: String, required: true },
    label: { type: String, required: true },
    category: { type: String, enum: ['deterministic', 'ai_assisted', 'governance'], required: true },
    status: { type: String, enum: ['Passed', 'Failed', 'Needs Review'], required: true },
    field: { type: String, required: true },
    originalApprovedInfo: { type: String, required: true },
    detectedIssue: { type: String, required: true },
    requiredCorrection: { type: String, required: true },
    mandatory: { type: Boolean, default: true },
  },
  { _id: false }
);

const ChecklistItemSchema = new Schema<IChecklistItem>(
  {
    id: { type: Number, required: true },
    question: { type: String, required: true },
    status: { type: String, enum: ['Passed', 'Failed', 'Needs Review'], required: true },
    note: { type: String, required: true },
    mandatory: { type: Boolean, default: true },
  },
  { _id: false }
);

const ValidationReportSchema = new Schema<IValidationReport>(
  {
    validationId: { type: String, required: true, unique: true, trim: true },
    campaignId: { type: String, required: true, index: true, trim: true },
    offerId: { type: String, required: true, trim: true },
    branchId: { type: String, required: true, trim: true },
    overallStatus: { type: String, enum: ['Passed', 'Failed', 'Needs Review'], required: true },
    canSubmitForApproval: { type: Boolean, required: true },
    checks: { type: [ValidationCheckSchema], default: [] },
    checklist: { type: [ChecklistItemSchema], default: [] },
    aiReviewMode: { type: String, enum: ['ai', 'heuristic_demonstration'], required: true },
    aiReviewSummary: { type: String, required: true },
    validatedByUserId: { type: String, required: true },
    validatedByName: { type: String, required: true },
    draftSnapshot: { type: String, required: true },
    validatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const ValidationReport = mongoose.model<IValidationReport>('ValidationReport', ValidationReportSchema);
