import mongoose, { Schema, Document } from 'mongoose';

export interface IPromptVersion extends Document {
  version: string;
  title: string;
  description: string;
  systemPrompt: string;
  userPromptTemplate: string;
  preservationRules: string[];
  outputSchemaSummary: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PromptVersionSchema = new Schema<IPromptVersion>(
  {
    version: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    systemPrompt: { type: String, required: true },
    userPromptTemplate: { type: String, required: true },
    preservationRules: { type: [String], required: true },
    outputSchemaSummary: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PromptVersion = mongoose.model<IPromptVersion>('PromptVersion', PromptVersionSchema);
