export type AcademyDivisionKey = "ai" | "cybersecurity";

export interface ResolvedCourseRecord {
  id: string;
  slug: string;
  title: string;
  level: string;
  tier?: string;
  isTest: boolean;
  division: AcademyDivisionKey;
}

export interface QuizVerificationResult {
  error?: string;
  is_correct: boolean;
  score: number;
  status: "PASSED" | "FAILED";
  attempt_number: number;
  explanation: string;
  certificateNumber?: string | null;
  warning?: string;
}

export interface ModuleCompletionResult {
  error?: string;
  completed: boolean;
  message?: string;
  awardedBadges?: string[];
  certificateNumber?: string | null;
}

export type CertificateLifecycleStatus =
  | "ISSUED"
  | "READY_TO_CLAIM"
  | "NOT_COMPLETE"
  | "REVOKED"
  | "NOT_FOUND";

export interface CourseCertificateStatusResult {
  status: CertificateLifecycleStatus;
  error?: string;
  canClaim?: boolean;
  certificateNumber?: string;
  finalScore?: number | null;
  issuedAt?: string;
  blockchainStatus?: string;
  blockchainTxHash?: string | null;
  verificationUrl?: string;
  revokedReason?: string | null;
  completedModules?: number;
  totalModules?: number;
  passedQuizzes?: number;
  totalQuizzes?: number;
  missingReason?: string;
  message?: string;
}

export interface PublicCertificateRecord {
  certificateNumber: string;
  maskedRecipientName: string;
  courseTitle: string;
  issuedAt: string;
  finalScore: number | null;
  pdfSha256: string | null;
  status: string;
  blockchainStatus: string | null;
  blockchainTxHash: string | null;
  blockchainNetwork: string | null;
  revoked: boolean | null;
  revokedReason: string | null;
  issuer: string;
  organization: string;
}
