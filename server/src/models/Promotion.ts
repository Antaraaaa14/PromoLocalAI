import mongoose, { Schema, Document } from 'mongoose';
import { SupportedLanguage } from './Branch.js';

export type AudienceType = 'Families' | 'Students' | 'Working professionals' | 'General customers';
export type MarketingChannel = 'WhatsApp' | 'Instagram' | 'SMS' | 'Email';
export type PromotionStatus =
  | 'Draft'
  | 'Validated'
  | 'Validation Failed'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Published';

export interface IPromotion extends Document {
  campaignId: string;
  promotionName: string;
  branchId: string;
  branchSnapshot: {
    branchId: string;
    name: string;
    city: string;
    address: string;
    managerUserId: string;
    managerName: string;
    storeTimings: string;
    branchSpecificDetails: string;
    restrictions: string[];
  };
  offerId: string;
  offerSnapshot: {
    offerId: string;
    offerName: string;
    productOrCategory: string;
    originalPrice: number;
    discountPercentage: number;
    promotionalPrice: number;
    startDate: Date;
    expirationDate: Date;
    applicableExclusions: string[];
    stockConditions: string;
    termsAndConditions: string[];
    campaignIdentifier: string;
  };
  language: SupportedLanguage;
  audience: AudienceType;
  marketingChannel: MarketingChannel;
  creatorNotes: string;
  generatedTitle: string;
  generatedMessage: string;
  currentDraftMessage: string;
  finalApprovedCopy: string;
  promptVersion: string;
  compiledSystemPrompt: string;
  compiledUserPrompt: string;
  generationMode: 'gemini' | 'openai' | 'demonstration';
  generationModel: string;
  status: PromotionStatus;
  latestValidationId: string;
  latestValidationStatus: 'Passed' | 'Failed' | 'Needs Review' | 'Not Validated';
  createdByUserId: string;
  createdByName: string;
  submittedAt: Date | null;
  approvedByUserId: string | null;
  approvedByName: string | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  publishedAt: Date | null;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PromotionSchema = new Schema<IPromotion>(
  {
    campaignId: { type: String, required: true, unique: true, trim: true },
    promotionName: { type: String, required: true, trim: true },
    branchId: { type: String, required: true, index: true },
    branchSnapshot: { type: Schema.Types.Mixed, required: true },
    offerId: { type: String, required: true, index: true },
    offerSnapshot: { type: Schema.Types.Mixed, required: true },
    language: { type: String, enum: ['English', 'Hindi', 'Marathi'], required: true },
    audience: {
      type: String,
      enum: ['Families', 'Students', 'Working professionals', 'General customers'],
      required: true,
    },
    marketingChannel: {
      type: String,
      enum: ['WhatsApp', 'Instagram', 'SMS', 'Email'],
      required: true,
    },
    creatorNotes: { type: String, default: '' },
    generatedTitle: { type: String, required: true },
    generatedMessage: { type: String, required: true },
    currentDraftMessage: { type: String, required: true },
    finalApprovedCopy: { type: String, default: '' },
    promptVersion: { type: String, required: true },
    compiledSystemPrompt: { type: String, required: true },
    compiledUserPrompt: { type: String, required: true },
    generationMode: {
      type: String,
      enum: ['gemini', 'openai', 'demonstration'],
      required: true,
    },
    generationModel: { type: String, required: true },
    status: {
      type: String,
      enum: [
        'Draft',
        'Validated',
        'Validation Failed',
        'Pending Approval',
        'Approved',
        'Rejected',
        'Published',
      ],
      default: 'Draft',
    },
    latestValidationId: { type: String, default: '' },
    latestValidationStatus: {
      type: String,
      enum: ['Passed', 'Failed', 'Needs Review', 'Not Validated'],
      default: 'Not Validated',
    },
    createdByUserId: { type: String, required: true },
    createdByName: { type: String, required: true },
    submittedAt: { type: Date, default: null },
    approvedByUserId: { type: String, default: null },
    approvedByName: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null },
    publishedAt: { type: Date, default: null },
    isDemoData: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Promotion = mongoose.model<IPromotion>('Promotion', PromotionSchema);
