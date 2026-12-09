export type UserRole = 'administrator' | 'promotion_creator' | 'branch_manager';
export type SupportedLanguage = 'English' | 'Hindi' | 'Marathi';
export type AudienceType = 'Families' | 'Students' | 'Working professionals' | 'General customers';
export type MarketingChannel = 'WhatsApp' | 'Instagram' | 'SMS' | 'Email';
export type OfferComputedStatus = 'Active' | 'Upcoming' | 'Expired' | 'Inactive';
export type ValidationStatusType = 'Passed' | 'Failed' | 'Needs Review';

export type PromotionStatus =
  | 'Draft'
  | 'Validated'
  | 'Validation Failed'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Published';

export interface AuthUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  assignedBranchIds: string[];
}

export interface AiStatus {
  configured: boolean;
  provider: 'gemini' | 'openai' | 'demonstration';
  model: string;
  mode: 'live_ai' | 'demonstration';
}

export interface Branch {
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
  promotionCount?: number;
}

export interface Offer {
  offerId: string;
  offerName: string;
  productOrCategory: string;
  originalPrice: number;
  discountPercentage: number;
  promotionalPrice: number;
  startDate: string;
  expirationDate: string;
  applicableExclusions: string[];
  stockConditions: string;
  termsAndConditions: string[];
  campaignIdentifier: string;
  eligibleBranchIds: string[];
  approvalStatus: 'approved' | 'pending' | 'rejected';
  isActive: boolean;
  isDemoData: boolean;
  computedStatus: OfferComputedStatus;
}

export interface ValidationCheckItem {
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

export interface ChecklistItem {
  id: number;
  question: string;
  status: ValidationStatusType;
  note: string;
  mandatory: boolean;
}

export interface ValidationReport {
  validationId: string;
  campaignId: string;
  offerId: string;
  branchId: string;
  overallStatus: ValidationStatusType;
  canSubmitForApproval: boolean;
  checks: ValidationCheckItem[];
  checklist: ChecklistItem[];
  aiReviewMode: 'ai' | 'heuristic_demonstration';
  aiReviewSummary: string;
  validatedByUserId: string;
  validatedByName: string;
  draftSnapshot: string;
  validatedAt: string;
}

export interface ApprovalRecord {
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
  timestamp: string;
}

export interface Promotion {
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
    startDate: string;
    expirationDate: string;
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
  submittedAt: string | null;
  approvedByUserId: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  publishedAt: string | null;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  version: string;
  title: string;
  description: string;
  systemPrompt: string;
  userPromptTemplate: string;
  preservationRules: string[];
  outputSchemaSummary: string;
  isActive: boolean;
  createdAt: string;
}
