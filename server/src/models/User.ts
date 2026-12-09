import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'administrator' | 'promotion_creator' | 'branch_manager';

export interface IUser extends Document {
  userId: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  title: string;
  assignedBranchIds: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    userId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['administrator', 'promotion_creator', 'branch_manager'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    assignedBranchIds: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
