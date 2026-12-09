import mongoose, { Schema, Document } from 'mongoose';

export type SupportedLanguage = 'English' | 'Hindi' | 'Marathi';

export interface IBranch extends Document {
  branchId: string;
  name: string;
  city: string;
  address: string;
  availableLanguages: SupportedLanguage[];
  managerUserId: string;
  managerName: string;
  managerEmail: string;
  storeTimings: string;
  branchSpecificDetails: string;
  restrictions: string[];
  isDemoData: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BranchSchema = new Schema<IBranch>(
  {
    branchId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    availableLanguages: {
      type: [String],
      enum: ['English', 'Hindi', 'Marathi'],
      required: true,
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one language must be configured for a branch.',
      },
    },
    managerUserId: { type: String, required: true, trim: true },
    managerName: { type: String, required: true, trim: true },
    managerEmail: { type: String, required: true, trim: true },
    storeTimings: { type: String, required: true, trim: true },
    branchSpecificDetails: { type: String, required: true, trim: true },
    restrictions: { type: [String], default: [] },
    isDemoData: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Branch = mongoose.model<IBranch>('Branch', BranchSchema);
