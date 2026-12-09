import mongoose, { Schema, Document } from 'mongoose';

export type OfferComputedStatus = 'Active' | 'Upcoming' | 'Expired' | 'Inactive';

export interface IOffer extends Document {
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
  eligibleBranchIds: string[];
  approvalStatus: 'approved' | 'pending' | 'rejected';
  isActive: boolean;
  isDemoData: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

const OfferSchema = new Schema<IOffer>(
  {
    offerId: { type: String, required: true, unique: true, trim: true },
    offerName: { type: String, required: true, trim: true },
    productOrCategory: { type: String, required: true, trim: true },
    originalPrice: { type: Number, required: true, min: 1 },
    discountPercentage: { type: Number, required: true, min: 0, max: 95 },
    promotionalPrice: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },
    expirationDate: { type: Date, required: true },
    applicableExclusions: { type: [String], default: [] },
    stockConditions: { type: String, required: true, trim: true },
    termsAndConditions: { type: [String], default: [] },
    campaignIdentifier: { type: String, required: true, trim: true },
    eligibleBranchIds: { type: [String], default: [] },
    approvalStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
    },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: true },
    createdBy: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export function computeOfferStatus(offer: Pick<IOffer, 'isActive' | 'approvalStatus' | 'startDate' | 'expirationDate'>, now = new Date()): OfferComputedStatus {
  if (!offer.isActive || offer.approvalStatus !== 'approved') {
    return 'Inactive';
  }
  const start = new Date(offer.startDate);
  const end = new Date(offer.expirationDate);
  if (end.getTime() < now.getTime()) {
    return 'Expired';
  }
  if (start.getTime() > now.getTime()) {
    return 'Upcoming';
  }
  return 'Active';
}

export const Offer = mongoose.model<IOffer>('Offer', OfferSchema);
