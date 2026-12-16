/**
 * Domain types, constants, and money formatting helpers for the Wallet feature.
 * All monetary values are integer paise (INR 1 = 100 paise) per SRS ML-02.
 */

export type WalletTierCode = "BASIC" | "FULL";

export type WalletAccountStatus = "ACTIVE" | "FROZEN" | "SUSPENDED";

export type KycStatus =
  | "NOT_STARTED"
  | "SUBMITTED"
  | "RECOMMENDED"
  | "APPROVED"
  | "REJECTED";

export type TransactionType =
  | "TOPUP"
  | "P2P"
  | "MERCHANT"
  | "REFUND"
  | "ADJUSTMENT";

export type TransactionDirection = "CREDIT" | "DEBIT";

export type TransactionStatus =
  | "INITIATED"
  | "HELD"
  | "UNDER_REVIEW"
  | "COMPLETED"
  | "FAILED"
  | "REVERSED";

export type SagaStepState = "done" | "run" | "fail" | "held" | "pending";

export interface WalletLimits {
  balanceCapPaise: number;
  monthlyLoadLimitPaise: number;
  monthlyLoadedPaise: number;
  p2pDailyLimitPaise: number;
  p2pSentTodayPaise: number;
  txnCountDailyLimit: number;
  txnCountToday: number;
  p2pAllowed: boolean;
}

export interface WalletSummary {
  walletId: string;
  accountCode: string;
  ownerName: string;
  maskedMobile: string;
  currency: "INR";
  tier: WalletTierCode;
  tierLabel: string;
  status: WalletAccountStatus;
  kycStatus: KycStatus;
  availableBalancePaise: number;
  ledgerBalancePaise: number;
  heldAmountPaise: number;
  limits: WalletLimits;
  updatedAt: string;
}

export interface SagaStep {
  label: string;
  state: SagaStepState;
  detail?: string;
}

export interface JournalPostingLine {
  accountId: string;
  accountName: string;
  accountType: string;
  direction: "DEBIT" | "CREDIT";
  amountPaise: number;
}

export interface JournalEntrySummary {
  id: string;
  type: string;
  referenceId: string;
  postedAt: string;
  reversesId?: string | null;
  lines: JournalPostingLine[];
}

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  direction: TransactionDirection;
  amountPaise: number;
  feePaise: number;
  counterpartyName: string;
  note?: string;
  status: TransactionStatus;
  failReasonCode?: string | null;
  failReasonMessage?: string | null;
  createdAt: string;
  idempotencyKey?: string;
  journalId?: string | null;
  steps?: SagaStep[];
  journal?: JournalEntrySummary | null;
}

export type WalletQuickActionId = "add" | "send" | "pay" | "statement";

export interface WalletQuickAction {
  id: WalletQuickActionId;
  label: string;
  description: string;
  to: string;
  disabled?: boolean;
  disabledReason?: string;
}

export type WalletTransactionsFilter = "ALL" | "CREDIT" | "DEBIT";

export interface WalletDataResult {
  summary: WalletSummary;
  transactions: WalletTransaction[];
  isFallbackData: boolean;
}

export interface P2pRecipient {
  id: string;
  walletId: string;
  name: string;
  maskedMobile: string;
  tier: WalletTierCode;
  isRecentContact: boolean;
}

export interface SendMoneyPayload {
  recipientId: string;
  amountPaise: number;
  note?: string;
  idempotencyKey: string;
  pin: string;
}

export interface SendMoneyResult {
  summary: WalletSummary;
  transaction: WalletTransaction;
  isIdempotentReplay: boolean;
}

export interface MerchantPayee {
  id: string;
  walletId: string;
  name: string;
  category: string;
  mdrBps: number; // Basis points (e.g. 150 = 1.5%)
  qrPayload: string;
}

export interface PayMerchantPayload {
  merchantId: string;
  amountPaise: number;
  idempotencyKey: string;
  pin: string;
}

export interface PayMerchantResult {
  summary: WalletSummary;
  transaction: WalletTransaction;
}

export interface UserKycRecord {
  userId: string;
  aadhaarNumber: string;
  maskedAadhaar: string;
  panNumber: string;
  maskedPan: string;
  kycStatus: KycStatus;
  tier: WalletTierCode;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  reviewedByName?: string | null;
  reviewerNote?: string | null;
}

export type CustomerKycDecisionStatus = "Pending" | "Approved" | "Rejected";

export interface CustomerKycQueueItem {
  id: string;
  userId: string;
  customerName: string;
  maskedMobile: string;
  maskedAadhaar: string;
  maskedPan: string;
  status: CustomerKycDecisionStatus;
  submittedAt: string;
  decidedAt?: string | null;
  decidedByName?: string | null;
  decisionNote?: string | null;
}

export interface SubmitKycPayload {
  aadhaarNumber: string;
  panNumber: string;
}

export interface UserDeviceSession {
  id: string;
  deviceName: string;
  lastUsedAt: string;
  signedInAt: string;
}

export type StatementExportFormat = "PDF" | "CSV";
export type StatementSortOrder = "NEWEST" | "OLDEST";
export type StatementTransactionTypeFilter = "ALL" | TransactionType;

export interface StatementEntry {
  transaction: WalletTransaction;
  runningBalancePaise: number;
}

export interface StatementSummaryTotals {
  openingBalancePaise: number;
  totalCreditsPaise: number;
  totalDebitsPaise: number;
  closingBalancePaise: number;
}

export interface StatementEntriesResponse {
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
  fromBackend: boolean;
}

export interface StatementExportRecord {
  id: string;
  userId?: string;
  walletId?: string;
  ownerName?: string;
  fromDate: string;
  toDate: string;
  format: StatementExportFormat;
  status: string;
  sha256?: string | null;
  requestedAt: string;
  downloadUrl?: string | null;
  entryCount?: number;
  totals?: StatementSummaryTotals;
  entries?: StatementEntry[];
}

export type ContactVerificationChannel = "MOBILE" | "EMAIL";

export interface ContactVerificationState {
  mobileVerified: boolean;
  emailVerified: boolean;
  mobileVerifiedAt?: string | null;
  emailVerifiedAt?: string | null;
  mobileChangesUsed?: number;
  emailChangesUsed?: number;
  mobileChangesRemaining?: number;
  emailChangesRemaining?: number;
  maskedMobile?: string | null;
  email?: string | null;
}

export interface SendOtpResult {
  channel: ContactVerificationChannel;
  maskedTarget: string;
  expiresInSeconds: number;
  testOtpCode?: string;
}

export const MAX_CONTACT_CHANGE_ATTEMPTS = 3;

export interface ProfileContactChangeState {
  mobileChangesUsed: number;
  emailChangesUsed: number;
  mobile?: string | null;
  maskedMobile?: string | null;
  email?: string | null;
}

export type WalletPinOtpPurpose = "CHANGE_PIN" | "FORGOT_PIN";

export interface WalletPinStatus {
  pinSet: boolean;
  updatedAt?: string | null;
  maskedEmail?: string | null;
  message?: string | null;
}

export interface SetWalletPinPayload {
  pin: string;
  confirmPin?: string;
}

export interface PinOtpSendResult {
  purpose?: WalletPinOtpPurpose;
  maskedTarget?: string;
  expiresInSeconds?: number;
  message?: string;
}

export interface VerifyPinOtpPayload {
  otp: string;
  purpose?: WalletPinOtpPurpose;
}

export interface VerifyPinOtpResult {
  verified: boolean;
  message?: string;
  verificationToken?: string;
}

export interface ChangeWalletPinPayload {
  currentPin: string;
  newPin: string;
  confirmPin?: string;
  otp?: string;
  verificationToken?: string;
}

export interface ForgotWalletPinPayload {
  newPin: string;
  confirmPin?: string;
  otp?: string;
  verificationToken?: string;
}

export const FAILURE_REASON_LABELS: Record<string, string> = {
  INSUFFICIENT_FUNDS: "Insufficient balance",
  LIMIT_EXCEEDED: "Daily limit exceeded",
  KYC_REQUIRED: "Full KYC needed to send money",
  RECEIVER_CAP_EXCEEDED: "Receiver's balance cap reached",
  BLOCKED_BY_RISK: "Blocked by fraud rules",
  REJECTED_BY_RISK: "Rejected after review",
  GATEWAY_FAILED: "Payment failed at the gateway",
  INVALID_AMOUNT: "Invalid amount",
  LOAD_LIMIT: "Monthly load limit reached",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  TOPUP: "Top-up",
  P2P: "P2P",
  MERCHANT: "Merchant",
  REFUND: "Refund",
  ADJUSTMENT: "Adjustment",
};

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  INITIATED: "Initiated",
  HELD: "Held",
  UNDER_REVIEW: "Under review",
  COMPLETED: "Completed",
  FAILED: "Failed",
  REVERSED: "Reversed",
};

export const KYC_STATUS_LABELS: Record<KycStatus, string> = {
  NOT_STARTED: "Not started",
  SUBMITTED: "Pending review",
  RECOMMENDED: "Pending review",
  APPROVED: "Full KYC approved",
  REJECTED: "Rejected",
};

export const WALLET_STATUS_LABELS: Record<WalletAccountStatus, string> = {
  ACTIVE: "Active",
  FROZEN: "Frozen",
  SUSPENDED: "Suspended",
};

/**
 * Formats integer paise into Indian-grouped rupee string (e.g., ₹1,25,000.00).
 * Uses integer division/modulo to avoid floating-point drift on display.
 */
export function formatInr(paise: number): string {
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.trunc(paise));
  const rupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;
  const groupedRupees = rupees.toLocaleString("en-IN");
  const formattedPaise = String(remPaise).padStart(2, "0");
  return `${isNegative ? "−" : ""}₹${groupedRupees}.${formattedPaise}`;
}

/** Formats integer paise to rounded whole rupees for limit summaries (e.g., ₹50,000). */
export function formatInrWhole(paise: number): string {
  const isNegative = paise < 0;
  const rupees = Math.round(Math.abs(paise) / 100);
  return `${isNegative ? "−" : ""}₹${rupees.toLocaleString("en-IN")}`;
}

/** Formats ISO timestamps into concise prototype-style date strings (e.g., 27 Nov, 14:32). */
export function formatWalletTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const day = date.getDate();
  const month = date.toLocaleString("en-IN", { month: "short" });
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month}, ${hours}:${minutes}`;
}
