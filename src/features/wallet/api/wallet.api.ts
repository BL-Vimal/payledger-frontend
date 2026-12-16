import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import {
  buildStatementCsvContent,
  buildStatementPdfBlob,
  computeSha256Hex,
  triggerBlobDownload,
} from "../utils/statementExport";
import {
  formatInr,
  type ChangeWalletPinPayload,
  type ContactVerificationChannel,
  type ContactVerificationState,
  type CustomerKycDecisionStatus,
  type CustomerKycQueueItem,
  type ForgotWalletPinPayload,
  type JournalEntrySummary,
  type JournalPostingLine,
  type MerchantPayee,
  type P2pRecipient,
  type PayMerchantPayload,
  type PayMerchantResult,
  type PinOtpSendResult,
  MAX_CONTACT_CHANGE_ATTEMPTS,
  type ProfileContactChangeState,
  type SagaStep,
  type SendMoneyPayload,
  type SendMoneyResult,
  type SendOtpResult,
  type SetWalletPinPayload,
  type StatementEntriesResponse,
  type StatementEntry,
  type StatementExportFormat,
  type StatementExportRecord,
  type StatementSortOrder,
  type StatementSummaryTotals,
  type StatementTransactionTypeFilter,
  type SubmitKycPayload,
  type TransactionDirection,
  type TransactionStatus,
  type TransactionType,
  type UserKycRecord,
  type VerifyPinOtpPayload,
  type VerifyPinOtpResult,
  type WalletDataResult,
  type WalletPinOtpPurpose,
  type WalletPinStatus,
  type WalletSummary,
  type WalletTransaction,
  type WalletTransactionsFilter,
} from "../types/wallet.types";

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCKS === "true";

function minutesAgoIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

const KNOWN_USERS_KEY = "payledger-known-users";

interface StoredUserLookupRecord {
  id?: string | number;
  keycloakUserId?: string;
  username?: string;
  name?: string;
  mobile?: string;
  role?: string;
}

function maskMobileNumber(
  mobile?: string,
  fallback = "98•••••507"
): string {
  if (mobile && mobile.length >= 5) {
    return `${mobile.slice(0, 2)}•••••${mobile.slice(-3)}`;
  }
  return fallback;
}

function readStoredUsersList(storageKey: string): StoredUserLookupRecord[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserLookupRecord[]) : [];
  } catch {
    return [];
  }
}

function getActiveAuthIdentity(): {
  userId: string;
  ownerName: string;
  maskedMobile: string;
  email: string;
  isDemoRohan: boolean;
} {
  if (typeof window !== "undefined") {
    try {
      const rawUser = localStorage.getItem("payledger-auth-user");
      if (rawUser) {
        const authUser = JSON.parse(rawUser) as {
          id?: string;
          name?: string;
          email?: string;
        };
        if (authUser.id && authUser.name) {
          const allKnownUsers = [
            ...readStoredUsersList(KNOWN_USERS_KEY),
            ...readStoredUsersList("payledger-mock-auth-users"),
          ];
          const found = allKnownUsers.find(
            (u) =>
              u.keycloakUserId === authUser.id ||
              String(u.id ?? "") === authUser.id
          );
          return {
            userId: authUser.id,
            ownerName: authUser.name,
            maskedMobile: maskMobileNumber(found?.mobile),
            email: authUser.email ?? "",
            isDemoRohan: authUser.id === "USR-1001",
          };
        }
      }
    } catch {
      // Fallback to demo user
    }
  }

  return {
    userId: "USR-1001",
    ownerName: "Rohan Sharma",
    maskedMobile: "98•••••507",
    email: "",
    isDemoRohan: true,
  };
}

function buildWalletIdForUser(userId: string, isDemoRohan: boolean): string {
  if (isDemoRohan) {
    return "AC10007";
  }
  const digits = userId.replace(/\D/g, "").padStart(5, "1").slice(-5);
  return `AC${digits}`;
}

function buildMockWalletSummaryForUser(identity: {
  userId: string;
  ownerName: string;
  maskedMobile: string;
  isDemoRohan: boolean;
}): WalletSummary {
  const { userId, ownerName, maskedMobile, isDemoRohan } = identity;
  const walletId = buildWalletIdForUser(userId, isDemoRohan);

  if (!isDemoRohan) {
    return {
      walletId,
      accountCode: "2100",
      ownerName,
      maskedMobile,
      currency: "INR",
      tier: "BASIC",
      tierLabel: "Basic (min KYC)",
      status: "ACTIVE",
      kycStatus: "SUBMITTED",
      availableBalancePaise: 0,
      ledgerBalancePaise: 0,
      heldAmountPaise: 0,
      limits: {
        balanceCapPaise: 1_000_000, // ₹10,000
        monthlyLoadLimitPaise: 1_000_000, // ₹10,000
        monthlyLoadedPaise: 0,
        p2pDailyLimitPaise: 0, // Not allowed until Full KYC
        p2pSentTodayPaise: 0,
        txnCountDailyLimit: 10,
        txnCountToday: 0,
        p2pAllowed: false,
      },
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    walletId,
    accountCode: "2100",
    ownerName,
    maskedMobile,
    currency: "INR",
    tier: "FULL",
    tierLabel: "Full KYC",
    status: "ACTIVE",
    kycStatus: "APPROVED",
    availableBalancePaise: 4_460_587, // ₹44,605.87
    ledgerBalancePaise: 4_460_587, // ₹44,605.87
    heldAmountPaise: 0, // ₹0.00
    limits: {
      balanceCapPaise: 20_000_000, // ₹2,00,000
      monthlyLoadLimitPaise: 20_000_000, // ₹2,00,000
      monthlyLoadedPaise: 11_570_000, // ₹1,15,700
      p2pDailyLimitPaise: 5_000_000, // ₹50,000
      p2pSentTodayPaise: 90_000, // ₹900
      txnCountDailyLimit: 20,
      txnCountToday: 4,
      p2pAllowed: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Fictional sample data matching the PayLedger HTML prototype (screen C1)
 * for offline frontend development before backend services are live.
 */
function buildMockWalletSummary(): WalletSummary {
  return buildMockWalletSummaryForUser(getActiveAuthIdentity());
}

function buildMockRecentTransactions(): WalletTransaction[] {
  return [
    {
      id: "TXN90000142",
      type: "P2P",
      direction: "DEBIT",
      amountPaise: 90_000,
      feePaise: 0,
      counterpartyName: "Varun Gill",
      status: "COMPLETED",
      createdAt: minutesAgoIso(45),
      idempotencyKey: "a4b8f12c-3d44-4a9e-a721-91c23e4f0011",
      journalId: "JE-200418",
      steps: [
        {
          label: "Validate request and limits",
          state: "done",
          detail: "Idempotency key accepted, limits OK",
        },
        {
          label: "Place hold on funds",
          state: "done",
          detail: "₹900.00 reserved, expires in 15 min",
        },
        {
          label: "Fraud check",
          state: "done",
          detail: "Score 0 (review at 60)",
        },
        {
          label: "Post journal to ledger",
          state: "done",
          detail: "JE-200418: debits = credits = ₹900.00",
        },
        {
          label: "Capture hold and complete",
          state: "done",
          detail: "Both parties notified",
        },
      ],
      journal: {
        id: "JE-200418",
        type: "P2P_TRANSFER",
        referenceId: "TXN90000142",
        postedAt: minutesAgoIso(45),
        lines: [
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 90_000,
          },
          {
            accountId: "AC10029",
            accountName: "Varun Gill",
            accountType: "USER_WALLET",
            direction: "CREDIT",
            amountPaise: 90_000,
          },
        ],
      },
    },
    {
      id: "TXN90000139",
      type: "MERCHANT",
      direction: "DEBIT",
      amountPaise: 87_500,
      feePaise: 1_750,
      counterpartyName: "PixelPlay Arcade",
      status: "COMPLETED",
      createdAt: minutesAgoIso(71),
      idempotencyKey: "c19d7e02-52c1-44d8-a880-221a098bc104",
      journalId: "JE-200412",
      steps: [
        {
          label: "Validate request and limits",
          state: "done",
          detail: "Idempotency key accepted, limits OK",
        },
        {
          label: "Place hold on funds",
          state: "done",
          detail: "₹875.00 reserved",
        },
        {
          label: "Fraud check",
          state: "done",
          detail: "Score 0 (review at 60)",
        },
        {
          label: "Post journal to ledger",
          state: "done",
          detail: "JE-200412: debits = credits = ₹875.00",
        },
        {
          label: "Capture hold and complete",
          state: "done",
          detail: "Both parties notified",
        },
      ],
      journal: {
        id: "JE-200412",
        type: "MERCHANT_PAYMENT",
        referenceId: "TXN90000139",
        postedAt: minutesAgoIso(71),
        lines: [
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 87_500,
          },
          {
            accountId: "AC10052",
            accountName: "PixelPlay Arcade",
            accountType: "MERCHANT",
            direction: "CREDIT",
            amountPaise: 85_750,
          },
          {
            accountId: "AC10005",
            accountName: "Fee income (MDR)",
            accountType: "FEE_INCOME",
            direction: "CREDIT",
            amountPaise: 1_750,
          },
        ],
      },
    },
    {
      id: "TXN90000134",
      type: "MERCHANT",
      direction: "DEBIT",
      amountPaise: 280_000,
      feePaise: 2_800,
      counterpartyName: "QuickCab Rides",
      status: "COMPLETED",
      createdAt: minutesAgoIso(315),
      idempotencyKey: "e91a20bc-9142-47d2-a119-5e32b4f81290",
      journalId: "JE-200398",
      steps: [
        {
          label: "Validate request and limits",
          state: "done",
          detail: "Idempotency key accepted, limits OK",
        },
        {
          label: "Place hold on funds",
          state: "done",
          detail: "₹2,800.00 reserved",
        },
        {
          label: "Fraud check",
          state: "done",
          detail: "Score 0 (review at 60)",
        },
        {
          label: "Post journal to ledger",
          state: "done",
          detail: "JE-200398: debits = credits = ₹2,800.00",
        },
        {
          label: "Capture hold and complete",
          state: "done",
          detail: "Both parties notified",
        },
      ],
      journal: {
        id: "JE-200398",
        type: "MERCHANT_PAYMENT",
        referenceId: "TXN90000134",
        postedAt: minutesAgoIso(315),
        lines: [
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 280_000,
          },
          {
            accountId: "AC10050",
            accountName: "QuickCab Rides",
            accountType: "MERCHANT",
            direction: "CREDIT",
            amountPaise: 277_200,
          },
          {
            accountId: "AC10005",
            accountName: "Fee income (MDR)",
            accountType: "FEE_INCOME",
            direction: "CREDIT",
            amountPaise: 2_800,
          },
        ],
      },
    },
    {
      id: "TXN90000127",
      type: "MERCHANT",
      direction: "DEBIT",
      amountPaise: 225_000,
      feePaise: 0,
      counterpartyName: "Campus Canteen",
      status: "COMPLETED",
      createdAt: minutesAgoIso(830),
      idempotencyKey: "73f011b8-68ca-4012-a813-4f104b9382a1",
      journalId: "JE-200361",
      journal: {
        id: "JE-200361",
        type: "MERCHANT_PAYMENT",
        referenceId: "TXN90000127",
        postedAt: minutesAgoIso(830),
        lines: [
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 225_000,
          },
          {
            accountId: "AC10047",
            accountName: "Campus Canteen",
            accountType: "MERCHANT",
            direction: "CREDIT",
            amountPaise: 225_000,
          },
        ],
      },
    },
    {
      id: "TXN90000121",
      type: "P2P",
      direction: "CREDIT",
      amountPaise: 370_000,
      feePaise: 0,
      counterpartyName: "Nandini Chatterjee",
      status: "COMPLETED",
      createdAt: minutesAgoIso(1_470),
      journalId: "JE-200340",
      journal: {
        id: "JE-200340",
        type: "P2P_TRANSFER",
        referenceId: "TXN90000121",
        postedAt: minutesAgoIso(1_470),
        lines: [
          {
            accountId: "AC10024",
            accountName: "Nandini Chatterjee",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 370_000,
          },
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "CREDIT",
            amountPaise: 370_000,
          },
        ],
      },
    },
    {
      id: "TXN90000116",
      type: "P2P",
      direction: "CREDIT",
      amountPaise: 240_000,
      feePaise: 0,
      counterpartyName: "Bhavna Bhatt",
      note: "Thanks!",
      status: "COMPLETED",
      createdAt: minutesAgoIso(1_950),
      journalId: "JE-200315",
      journal: {
        id: "JE-200315",
        type: "P2P_TRANSFER",
        referenceId: "TXN90000116",
        postedAt: minutesAgoIso(1_950),
        lines: [
          {
            accountId: "AC10034",
            accountName: "Bhavna Bhatt",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 240_000,
          },
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "CREDIT",
            amountPaise: 240_000,
          },
        ],
      },
    },
    {
      id: "TXN90000109",
      type: "MERCHANT",
      direction: "DEBIT",
      amountPaise: 170_000,
      feePaise: 2_550,
      counterpartyName: "Metro Mart",
      status: "COMPLETED",
      createdAt: minutesAgoIso(2_880),
      journalId: "JE-200280",
      steps: [
        {
          label: "Validate request and limits",
          state: "done",
          detail: "Idempotency key accepted, limits OK",
        },
        {
          label: "Place hold on funds",
          state: "done",
          detail: "₹1,700.00 reserved",
        },
        {
          label: "Fraud check",
          state: "done",
          detail: "Score 0 (review at 60)",
        },
        {
          label: "Post journal to ledger",
          state: "done",
          detail: "JE-200280: debits = credits = ₹1,700.00",
        },
        {
          label: "Capture hold and complete",
          state: "done",
          detail: "Both parties notified",
        },
      ],
      journal: {
        id: "JE-200280",
        type: "MERCHANT_PAYMENT",
        referenceId: "TXN90000109",
        postedAt: minutesAgoIso(2_880),
        lines: [
          {
            accountId: "AC10007",
            accountName: "Rohan Sharma",
            accountType: "USER_WALLET",
            direction: "DEBIT",
            amountPaise: 170_000,
          },
          {
            accountId: "AC10049",
            accountName: "Metro Mart",
            accountType: "MERCHANT",
            direction: "CREDIT",
            amountPaise: 167_450,
          },
          {
            accountId: "AC10005",
            accountName: "Fee income (MDR)",
            accountType: "FEE_INCOME",
            direction: "CREDIT",
            amountPaise: 2_550,
          },
        ],
      },
    },
  ];
}

function isOfflineNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }
  // Fall back to local mock store when server is offline or wallet endpoints return 404
  return !error.response || error.response.status === 404;
}

const STORAGE_WALLET_KEY = "payledger-mock-wallet-summary";
const STORAGE_TXNS_KEY = "payledger-mock-wallet-txns";
const STORAGE_BACKEND_BAL_KEY = "payledger-backend-last-balance";
const STORAGE_KYC_KEY = "payledger-mock-user-kyc";
const STORAGE_KYC_QUEUE_KEY = "payledger-kyc-queue";
const STORAGE_STATEMENT_EXPORTS_KEY = "payledger-statement-exports";
const STORAGE_CONTACT_VERIFY_KEY = "payledger-mock-contact-verify";
const STORAGE_OTP_CHALLENGE_KEY = "payledger-mock-otp-challenges";
const STORAGE_WALLET_PIN_KEY = "payledger-wallet-pin";
const STORAGE_CONTACT_CHANGE_KEY = "payledger-profile-contact-changes";
const STORAGE_CONTACT_CHANGE_OTP_KEY = "payledger-profile-contact-change-otps";

function getScopedKeyForUser(
  prefix: string,
  userId: string,
  isDemoRohan: boolean
): string {
  return isDemoRohan ? prefix : `${prefix}:${userId}`;
}

function getScopedWalletKeyForUser(
  userId: string,
  isDemoRohan: boolean
): string {
  return getScopedKeyForUser(STORAGE_WALLET_KEY, userId, isDemoRohan);
}

function getScopedTxnsKeyForUser(
  userId: string,
  isDemoRohan: boolean
): string {
  return getScopedKeyForUser(STORAGE_TXNS_KEY, userId, isDemoRohan);
}

function getScopedKycKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_KYC_KEY, userId, isDemoRohan);
}

function getScopedContactVerifyKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_CONTACT_VERIFY_KEY, userId, isDemoRohan);
}

function getScopedOtpChallengeKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_OTP_CHALLENGE_KEY, userId, isDemoRohan);
}

function getScopedContactChangeKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_CONTACT_CHANGE_KEY, userId, isDemoRohan);
}

function getScopedContactChangeOtpKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_CONTACT_CHANGE_OTP_KEY, userId, isDemoRohan);
}

export function getStoredProfileContactState(): ProfileContactChangeState {
  const defaultState: ProfileContactChangeState = {
    mobileChangesUsed: 0,
    emailChangesUsed: 0,
    mobile: null,
    maskedMobile: null,
    email: null,
  };

  if (typeof window === "undefined") {
    return defaultState;
  }

  const raw = localStorage.getItem(getScopedContactChangeKey());
  if (!raw) {
    return defaultState;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ProfileContactChangeState>;
    return {
      mobileChangesUsed: Math.min(
        MAX_CONTACT_CHANGE_ATTEMPTS,
        Math.max(0, Number(parsed.mobileChangesUsed ?? 0) || 0)
      ),
      emailChangesUsed: Math.min(
        MAX_CONTACT_CHANGE_ATTEMPTS,
        Math.max(0, Number(parsed.emailChangesUsed ?? 0) || 0)
      ),
      mobile: typeof parsed.mobile === "string" ? parsed.mobile : null,
      maskedMobile:
        typeof parsed.maskedMobile === "string" ? parsed.maskedMobile : null,
      email: typeof parsed.email === "string" ? parsed.email : null,
    };
  } catch {
    return defaultState;
  }
}

function validateNewContactValue(
  channel: ContactVerificationChannel,
  rawValue: string,
  currentValue?: string | null
): { cleanValue: string; maskedTarget: string } {
  if (channel === "MOBILE") {
    const clean = rawValue.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(clean)) {
      throw {
        message:
          "Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.",
        statusCode: 400,
      };
    }
    const existingDigits = (currentValue ?? "").replace(/\D/g, "");
    if (existingDigits && clean === existingDigits) {
      throw {
        message: "New mobile number must be different from your current one.",
        statusCode: 400,
      };
    }
    return {
      cleanValue: clean,
      maskedTarget: maskMobileNumber(clean),
    };
  }

  const cleanEmail = rawValue.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw {
      message: "Enter a valid email address.",
      statusCode: 400,
    };
  }
  if (currentValue && cleanEmail === currentValue.trim().toLowerCase()) {
    throw {
      message: "New email address must be different from your current email.",
      statusCode: 400,
    };
  }
  return {
    cleanValue: cleanEmail,
    maskedTarget: cleanEmail,
  };
}

function throwEmailOtpBackendError(
  error: unknown,
  action: "send" | "verify"
): never {
  if (axios.isAxiosError(error) && !error.response) {
    throw {
      message: `Backend server is unavailable. Email OTP can only be ${action === "send" ? "sent" : "verified"} from the backend.`,
      statusCode: 503,
    };
  }
  throw handleApiError(error);
}

function buildContactChangePayload(
  channel: ContactVerificationChannel,
  cleanValue: string,
  otp?: string
): Record<string, string> {
  return {
    channel,
    newValue: cleanValue,
    target: cleanValue,
    ...(channel === "EMAIL"
      ? { email: cleanValue, newEmail: cleanValue }
      : { mobile: cleanValue, newMobile: cleanValue }),
    ...(otp ? { otp } : {}),
  };
}

function normalizeContactVerificationState(
  raw: unknown
): ContactVerificationState {
  const data =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const parseNum = (...keys: string[]): number | undefined => {
    for (const k of keys) {
      const val = data[k];
      if (typeof val === "number" && Number.isFinite(val)) {
        return val;
      }
    }
    return undefined;
  };

  const mobileRem = parseNum("mobileChangesRemaining", "mobileChangesLeft");
  const emailRem = parseNum("emailChangesRemaining", "emailChangesLeft");
  const mobileUsedRaw = parseNum(
    "mobileChangesUsed",
    "mobileChangesCount",
    "mobileChangeCount",
    "phoneChangesUsed",
    "phoneChangeCount"
  );
  const emailUsedRaw = parseNum(
    "emailChangesUsed",
    "emailChangesCount",
    "emailChangeCount"
  );

  const mobileChangesUsed =
    mobileUsedRaw !== undefined
      ? mobileUsedRaw
      : mobileRem !== undefined
        ? Math.max(0, MAX_CONTACT_CHANGE_ATTEMPTS - mobileRem)
        : undefined;

  const emailChangesUsed =
    emailUsedRaw !== undefined
      ? emailUsedRaw
      : emailRem !== undefined
        ? Math.max(0, MAX_CONTACT_CHANGE_ATTEMPTS - emailRem)
        : undefined;

  return {
    mobileVerified: Boolean(data.mobileVerified),
    emailVerified: Boolean(data.emailVerified),
    mobileVerifiedAt:
      typeof data.mobileVerifiedAt === "string" ? data.mobileVerifiedAt : null,
    emailVerifiedAt:
      typeof data.emailVerifiedAt === "string" ? data.emailVerifiedAt : null,
    mobileChangesUsed,
    emailChangesUsed,
    mobileChangesRemaining: mobileRem,
    emailChangesRemaining: emailRem,
    maskedMobile:
      typeof data.maskedMobile === "string"
        ? data.maskedMobile
        : typeof data.mobile === "string"
          ? maskMobileNumber(data.mobile)
          : null,
    email:
      typeof data.email === "string"
        ? data.email
        : typeof data.maskedEmail === "string"
          ? data.maskedEmail
          : null,
  };
}

export async function sendProfileContactChangeOtp(
  channel: ContactVerificationChannel,
  newValue: string,
  currentValue?: string | null
): Promise<SendOtpResult> {
  const state = getStoredProfileContactState();
  const used =
    channel === "MOBILE" ? state.mobileChangesUsed : state.emailChangesUsed;
  if (used >= MAX_CONTACT_CHANGE_ATTEMPTS) {
    throw {
      message: `Maximum ${MAX_CONTACT_CHANGE_ATTEMPTS} ${
        channel === "MOBILE" ? "phone number" : "email"
      } changes reached.`,
      statusCode: 400,
    };
  }

  const { cleanValue, maskedTarget } = validateNewContactValue(
    channel,
    newValue,
    currentValue
  );

  if (channel === "EMAIL") {
    try {
      const response = await axiosInstance.post<SendOtpResult>(
        "/wallet/verification/change/send-otp",
        buildContactChangePayload("EMAIL", cleanValue)
      );
      return {
        ...response.data,
        channel: response.data?.channel || "EMAIL",
        maskedTarget: response.data?.maskedTarget || maskedTarget,
      };
    } catch (error) {
      throwEmailOtpBackendError(error, "send");
    }
  }

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<SendOtpResult>(
        "/wallet/verification/change/send-otp",
        buildContactChangePayload("MOBILE", cleanValue)
      );
      return {
        ...response.data,
        channel: response.data?.channel || "MOBILE",
        maskedTarget: response.data?.maskedTarget || maskedTarget,
      };
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresInSeconds = 300;

  if (typeof window !== "undefined") {
    let challenges: Record<
      string,
      { code: string; targetValue: string; expiresAt: number }
    > = {};
    const raw = localStorage.getItem(getScopedContactChangeOtpKey());
    if (raw) {
      try {
        challenges = JSON.parse(raw) as typeof challenges;
      } catch {
        challenges = {};
      }
    }
    challenges[channel] = {
      code,
      targetValue: cleanValue,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    };
    localStorage.setItem(
      getScopedContactChangeOtpKey(),
      JSON.stringify(challenges)
    );
  }

  return {
    channel,
    maskedTarget,
    expiresInSeconds,
    testOtpCode: code,
  };
}

export async function verifyAndApplyProfileContactChange(
  channel: ContactVerificationChannel,
  newValue: string,
  otp: string
): Promise<ProfileContactChangeState> {
  const cleanOtp = otp.replace(/\D/g, "");
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw {
      message: "Enter the 6-digit OTP code.",
      statusCode: 400,
    };
  }

  const state = getStoredProfileContactState();
  const used =
    channel === "MOBILE" ? state.mobileChangesUsed : state.emailChangesUsed;
  if (used >= MAX_CONTACT_CHANGE_ATTEMPTS) {
    throw {
      message: `Maximum ${MAX_CONTACT_CHANGE_ATTEMPTS} ${
        channel === "MOBILE" ? "phone number" : "email"
      } changes reached.`,
      statusCode: 400,
    };
  }

  const { cleanValue, maskedTarget } = validateNewContactValue(
    channel,
    newValue
  );

  let handledByBackend = false;
  let backendNormalized: ContactVerificationState | null = null;

  if (channel === "EMAIL") {
    try {
      const response = await axiosInstance.post<unknown>(
        "/wallet/verification/change/verify-otp",
        buildContactChangePayload("EMAIL", cleanValue, cleanOtp)
      );
      handledByBackend = true;
      backendNormalized = normalizeContactVerificationState(response.data);
    } catch (error) {
      throwEmailOtpBackendError(error, "verify");
    }
  } else if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<unknown>(
        "/wallet/verification/change/verify-otp",
        buildContactChangePayload("MOBILE", cleanValue, cleanOtp)
      );
      handledByBackend = true;
      backendNormalized = normalizeContactVerificationState(response.data);
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  if (!handledByBackend) {
    if (typeof window === "undefined") {
      throw { message: "OTP verification unavailable offline.", statusCode: 400 };
    }

    const rawChallenges = localStorage.getItem(getScopedContactChangeOtpKey());
    let challenges: Record<
      string,
      { code: string; targetValue: string; expiresAt: number }
    > = {};
    if (rawChallenges) {
      try {
        challenges = JSON.parse(rawChallenges) as typeof challenges;
      } catch {
        challenges = {};
      }
    }

    const activeChallenge = challenges[channel];
    if (!activeChallenge || activeChallenge.targetValue !== cleanValue) {
      throw {
        message: "No active OTP for this value. Click Get OTP first.",
        statusCode: 400,
      };
    }

    if (Date.now() > activeChallenge.expiresAt) {
      throw {
        message: "OTP expired. Click Resend OTP to get a new code.",
        statusCode: 400,
      };
    }

    if (activeChallenge.code !== cleanOtp) {
      throw {
        message: "Incorrect OTP. Please check the 6-digit code and try again.",
        statusCode: 400,
      };
    }

    delete challenges[channel];
    localStorage.setItem(
      getScopedContactChangeOtpKey(),
      JSON.stringify(challenges)
    );
  }

  const nextState: ProfileContactChangeState =
    channel === "MOBILE"
      ? {
          ...state,
          mobileChangesUsed:
            backendNormalized?.mobileChangesUsed ??
            Math.min(MAX_CONTACT_CHANGE_ATTEMPTS, state.mobileChangesUsed + 1),
          mobile: cleanValue,
          maskedMobile: backendNormalized?.maskedMobile || maskedTarget,
        }
      : {
          ...state,
          emailChangesUsed:
            backendNormalized?.emailChangesUsed ??
            Math.min(MAX_CONTACT_CHANGE_ATTEMPTS, state.emailChangesUsed + 1),
          email: backendNormalized?.email || cleanValue,
        };

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedContactChangeKey(), JSON.stringify(nextState));

    if (channel === "MOBILE") {
      const walletKey = getScopedWalletKey();
      const rawWallet = localStorage.getItem(walletKey);
      if (rawWallet) {
        try {
          const parsedWallet = JSON.parse(rawWallet) as WalletSummary;
          localStorage.setItem(
            walletKey,
            JSON.stringify({
              ...parsedWallet,
              maskedMobile: nextState.maskedMobile || maskedTarget,
            })
          );
        } catch {
          // Ignore malformed wallet cache
        }
      }
    }
  }

  return nextState;
}

function getScopedWalletPinKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_WALLET_PIN_KEY, userId, isDemoRohan);
}

export function getStoredWalletPin(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  const saved = localStorage.getItem(getScopedWalletPinKey());
  if (!saved || !/^\d{4,6}$/.test(saved)) {
    return null;
  }
  return saved;
}

export function hasWalletPinSet(): boolean {
  return getStoredWalletPin() !== null;
}

export function saveWalletPin(newPin: string): void {
  const cleanNew = newPin.replace(/\D/g, "");
  if (!/^\d{4}$/.test(cleanNew)) {
    throw {
      message: "Enter a valid 4-digit PIN.",
      statusCode: 400,
    };
  }

  if (getStoredWalletPin() !== null) {
    throw {
      message: "App PIN is already set.",
      statusCode: 400,
    };
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedWalletPinKey(), cleanNew);
  }
}

function assertCustomPinIfSet(enteredPin: string): string | null {
  const storedPin = getStoredWalletPin();
  if (storedPin !== null && enteredPin.trim() !== storedPin) {
    throw {
      message: "Incorrect App PIN. Please enter your 4-digit wallet PIN.",
      statusCode: 400,
    };
  }
  return storedPin;
}

function assertOfflineFallbackPin(
  enteredPin: string,
  storedPin: string | null
): void {
  if (storedPin === null && enteredPin.trim() !== "1234") {
    throw {
      message:
        "Incorrect App PIN. Set your PIN from the top bar or use 1234 in test mode.",
      statusCode: 400,
    };
  }
}

function getScopedWalletKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedWalletKeyForUser(userId, isDemoRohan);
}

function getScopedTxnsKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedTxnsKeyForUser(userId, isDemoRohan);
}

function getScopedBackendBalKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedKeyForUser(STORAGE_BACKEND_BAL_KEY, userId, isDemoRohan);
}

export function getStoredMockWallet(): WalletSummary {
  const storageKey = getScopedWalletKey();
  const { ownerName, maskedMobile } = getActiveAuthIdentity();

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as WalletSummary;
        if (parsed.ownerName !== ownerName) {
          const synced = { ...parsed, ownerName, maskedMobile };
          localStorage.setItem(storageKey, JSON.stringify(synced));
          return synced;
        }
        return parsed;
      } catch {
        // fallback
      }
    }
  }
  const initial = buildMockWalletSummary();
  if (typeof window !== "undefined") {
    localStorage.setItem(storageKey, JSON.stringify(initial));
  }
  return initial;
}

export function getStoredMockTransactions(): WalletTransaction[] {
  const storageKey = getScopedTxnsKey();
  const { isDemoRohan } = getActiveAuthIdentity();

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          let migrated = false;
          const owner = getStoredMockWallet().ownerName;
          const cleaned = parsed.map((t: WalletTransaction) => {
            if (t.type === "TOPUP" && (t.counterpartyName === owner || t.counterpartyName === "Rohan Sharma")) {
              migrated = true;
              return { ...t, counterpartyName: "Added from bank (test mode)" };
            }
            return t;
          });
          if (migrated) {
            localStorage.setItem(storageKey, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      } catch {
        // fallback
      }
    }
  }
  const initial = isDemoRohan ? buildMockRecentTransactions() : [];
  if (typeof window !== "undefined") {
    localStorage.setItem(storageKey, JSON.stringify(initial));
  }
  return initial;
}

export interface RazorpayOrderCreateResult {
  paymentIntentId: number;
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  status: string;
  idempotencyKey: string;
  customerName?: string | null;
  customerEmail?: string | null;
  customerMobile?: string | null;
}

export interface VerifyRazorpayPaymentResult {
  paymentIntentId: number;
  orderId: string;
  paymentId: string;
  status: string;
  journalId: string;
  idempotentReplay: boolean;
  summary: WalletSummary;
  transaction: WalletTransaction;
}

export async function createRazorpayOrder(
  amountPaise: number,
  idempotencyKey?: string
): Promise<RazorpayOrderCreateResult | null> {
  if (!USE_MOCK_DATA) {
    try {
      const res = await axiosInstance.post<RazorpayOrderCreateResult>(
        "/payments/razorpay/orders",
        { amountPaise, idempotencyKey }
      );
      return res.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }
  return null;
}

export async function verifyRazorpayPayment(payload: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<VerifyRazorpayPaymentResult | null> {
  if (!USE_MOCK_DATA) {
    try {
      const res = await axiosInstance.post<VerifyRazorpayPaymentResult>(
        "/payments/razorpay/verify",
        payload
      );
      return res.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }
  return null;
}

export async function recordFailedRazorpayPayment(
  razorpayOrderId: string,
  reason?: string
): Promise<void> {
  if (USE_MOCK_DATA || !razorpayOrderId) {
    return;
  }
  try {
    await axiosInstance.post("/payments/razorpay/fail", {
      razorpayOrderId,
      reason,
    });
  } catch {
    // Best-effort failure logging; UI still transitions to failed state
  }
}

export async function addMoneyToWallet(
  amountPaise: number,
  orderId?: string,
  paymentId?: string
): Promise<{ summary: WalletSummary; transaction: WalletTransaction }> {
  if (!USE_MOCK_DATA) {
    try {
      const res = await axiosInstance.post<{
        summary: WalletSummary;
        transaction: WalletTransaction;
      }>("/wallet/topup", { amountPaise, orderId, paymentId });
      return res.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  // Offline / Mock mode: Enforce current tier limits & accumulate amount
  const currentWallet = applyApprovedFrontendKycToWallet(getStoredMockWallet());
  const currentTxns = getStoredMockTransactions();

  if (currentWallet.status === "SUSPENDED") {
    throw { message: "Account is suspended.", statusCode: 400 };
  }

  if (
    currentWallet.availableBalancePaise + amountPaise >
    currentWallet.limits.balanceCapPaise
  ) {
    const upgradeHint =
      currentWallet.tier === "BASIC"
        ? " Complete Full KYC to raise your cap to ₹2,00,000."
        : "";
    throw {
      message: `Exceeds wallet balance cap (${formatInr(
        currentWallet.limits.balanceCapPaise
      )}).${upgradeHint}`,
      statusCode: 400,
    };
  }

  if (
    currentWallet.limits.monthlyLoadedPaise + amountPaise >
    currentWallet.limits.monthlyLoadLimitPaise
  ) {
    throw {
      message: `Exceeds monthly add-money limit (${formatInr(
        currentWallet.limits.monthlyLoadLimitPaise
      )}).`,
      statusCode: 400,
    };
  }

  if (
    currentWallet.limits.txnCountToday >=
    currentWallet.limits.txnCountDailyLimit
  ) {
    throw {
      message: "Daily transaction count limit exceeded.",
      statusCode: 400,
    };
  }

  const newAvailable = currentWallet.availableBalancePaise + amountPaise;
  const newLedger = currentWallet.ledgerBalancePaise + amountPaise;
  const newMonthlyLoaded =
    currentWallet.limits.monthlyLoadedPaise + amountPaise;
  const newTxnCount = currentWallet.limits.txnCountToday + 1;

  const updatedWallet: WalletSummary = {
    ...currentWallet,
    availableBalancePaise: newAvailable,
    ledgerBalancePaise: newLedger,
    limits: {
      ...currentWallet.limits,
      monthlyLoadedPaise: newMonthlyLoaded,
      txnCountToday: newTxnCount,
    },
    updatedAt: new Date().toISOString(),
  };

  const txnId = `TXN${Math.floor(10000000 + Math.random() * 90000000)}`;
  const journalId = `JE-${Math.floor(200000 + Math.random() * 100000)}`;

  const newTxn: WalletTransaction = {
    id: txnId,
    type: "TOPUP",
    direction: "CREDIT",
    amountPaise,
    feePaise: 0,
    counterpartyName: "Added from bank (test mode)",
    status: "COMPLETED",
    createdAt: new Date().toISOString(),
    idempotencyKey: `topup-${orderId ?? txnId}`,
    journalId,
    steps: [
      {
        label: "Payment intent created",
        state: "done",
        detail: orderId ?? "order_PL" + txnId,
      },
      {
        label: "Gateway captured payment",
        state: "done",
        detail: paymentId ?? "pay_PL" + txnId,
      },
      {
        label: "Webhook verified",
        state: "done",
        detail: "evt_PL" + txnId + ", signature OK",
      },
      {
        label: "Wallet credited",
        state: "done",
        detail: journalId,
      },
    ],
    journal: {
      id: journalId,
      type: "TOPUP",
      referenceId: orderId ?? txnId,
      postedAt: new Date().toISOString(),
      lines: [
        {
          accountId: "AC10001",
          accountName: "Gateway clearing",
          accountType: "GATEWAY_CLEARING",
          direction: "DEBIT",
          amountPaise,
        },
        {
          accountId: currentWallet.walletId,
          accountName: currentWallet.ownerName,
          accountType: "USER_WALLET",
          direction: "CREDIT",
          amountPaise,
        },
      ],
    },
  };

  const updatedTxns = [newTxn, ...currentTxns];

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedWalletKey(), JSON.stringify(updatedWallet));
    localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
  }

  return { summary: updatedWallet, transaction: newTxn };
}

function isFrontendKycApprovedForActiveUser(): boolean {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  if (isDemoRohan) {
    return true;
  }
  const queueEntry = getCustomerKycQueue().find((q) => q.userId === userId);
  if (queueEntry) {
    return queueEntry.status === "Approved";
  }
  if (typeof window === "undefined") {
    return false;
  }
  const raw = localStorage.getItem(getScopedKycKey());
  if (!raw) {
    return false;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<UserKycRecord>;
    return parsed.kycStatus === "APPROVED" || parsed.tier === "FULL";
  } catch {
    return false;
  }
}

function applyApprovedFrontendKycToWallet(
  summary: WalletSummary
): WalletSummary {
  const { isDemoRohan } = getActiveAuthIdentity();
  if (isDemoRohan) {
    return summary;
  }

  const backendApproved =
    summary.kycStatus === "APPROVED" ||
    summary.tier === "FULL" ||
    Boolean(summary.limits?.p2pAllowed);

  if (backendApproved || isFrontendKycApprovedForActiveUser()) {
    const isFullFromBackend =
      backendApproved && (summary.limits?.p2pDailyLimitPaise ?? 0) > 0;
    return {
      ...summary,
      tier: "FULL",
      tierLabel: summary.tierLabel || "Full KYC",
      kycStatus: "APPROVED",
      limits: {
        ...summary.limits,
        balanceCapPaise: isFullFromBackend
          ? summary.limits.balanceCapPaise
          : Math.max(summary.limits?.balanceCapPaise ?? 0, 20_000_000),
        monthlyLoadLimitPaise: isFullFromBackend
          ? summary.limits.monthlyLoadLimitPaise
          : Math.max(summary.limits?.monthlyLoadLimitPaise ?? 0, 20_000_000),
        p2pDailyLimitPaise: isFullFromBackend
          ? summary.limits.p2pDailyLimitPaise
          : Math.max(summary.limits?.p2pDailyLimitPaise ?? 0, 5_000_000),
        txnCountDailyLimit: isFullFromBackend
          ? summary.limits.txnCountDailyLimit
          : Math.max(summary.limits?.txnCountDailyLimit ?? 0, 20),
        p2pAllowed: summary.status === "ACTIVE",
      },
    };
  }

  return summary;
}

function syncBackendWalletSummary(backendSummary: WalletSummary): WalletSummary {
  if (typeof window === "undefined") {
    return applyApprovedFrontendKycToWallet(backendSummary);
  }

  const balKey = getScopedBackendBalKey();
  const walletKey = getScopedWalletKey();
  const rawLastBal = localStorage.getItem(balKey);
  const parsedLastBal = rawLastBal !== null ? Number(rawLastBal) : NaN;
  const lastImportedBal = Number.isFinite(parsedLastBal) ? parsedLastBal : null;

  const localWallet = getStoredMockWallet();
  const deltaPaise =
    lastImportedBal !== null
      ? backendSummary.availableBalancePaise - lastImportedBal
      : localWallet.availableBalancePaise === 0
        ? backendSummary.availableBalancePaise
        : 0;

  const nextAvailable = Math.max(
    0,
    localWallet.availableBalancePaise + deltaPaise
  );
  const nextLedger = Math.max(
    0,
    localWallet.ledgerBalancePaise + deltaPaise
  );

  const mergedWallet: WalletSummary = applyApprovedFrontendKycToWallet({
    ...backendSummary,
    availableBalancePaise: nextAvailable,
    ledgerBalancePaise: nextLedger,
    heldAmountPaise: Math.max(
      localWallet.heldAmountPaise,
      backendSummary.heldAmountPaise
    ),
    limits: {
      ...backendSummary.limits,
      p2pSentTodayPaise: Math.max(
        localWallet.limits.p2pSentTodayPaise,
        backendSummary.limits.p2pSentTodayPaise
      ),
      monthlyLoadedPaise: Math.max(
        localWallet.limits.monthlyLoadedPaise,
        backendSummary.limits.monthlyLoadedPaise
      ),
      txnCountToday: Math.max(
        localWallet.limits.txnCountToday,
        backendSummary.limits.txnCountToday
      ),
    },
  });

  localStorage.setItem(balKey, String(backendSummary.availableBalancePaise));
  localStorage.setItem(walletKey, JSON.stringify(mergedWallet));
  return mergedWallet;
}

function mergeBackendAndLocalTransactions(
  backendTxns: WalletTransaction[]
): WalletTransaction[] {
  const localTxns = getStoredMockTransactions();
  if (localTxns.length === 0) {
    return backendTxns;
  }

  const seen = new Set<string>();
  const combined: WalletTransaction[] = [];

  for (const txn of [...localTxns, ...backendTxns]) {
    const key = txn.idempotencyKey
      ? `idem:${txn.idempotencyKey}`
      : `id:${txn.id}`;
    if (seen.has(key) || seen.has(`id:${txn.id}`)) {
      continue;
    }
    seen.add(key);
    seen.add(`id:${txn.id}`);
    combined.push(txn);
  }

  return combined.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function fetchWalletSummary(): Promise<WalletSummary> {
  if (USE_MOCK_DATA) {
    return applyApprovedFrontendKycToWallet(getStoredMockWallet());
  }
  try {
    const response = await axiosInstance.get<WalletSummary>("/wallet");
    return syncBackendWalletSummary(response.data);
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      return applyApprovedFrontendKycToWallet(getStoredMockWallet());
    }
    throw handleApiError(error);
  }
}

export async function fetchRecentTransactions(
  limit = 7
): Promise<WalletTransaction[]> {
  if (USE_MOCK_DATA) {
    return getStoredMockTransactions().slice(0, limit);
  }
  try {
    const response = await axiosInstance.get<
      WalletTransaction[] | { items: WalletTransaction[] }
    >("/wallet/transactions", {
      params: { limit },
    });
    const data = response.data;
    const backendTxns = Array.isArray(data) ? data : data.items ?? [];
    return mergeBackendAndLocalTransactions(backendTxns).slice(0, limit);
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      return getStoredMockTransactions().slice(0, limit);
    }
    throw handleApiError(error);
  }
}

export async function fetchAllTransactions(): Promise<WalletTransaction[]> {
  if (USE_MOCK_DATA) {
    return getStoredMockTransactions();
  }
  try {
    const response = await axiosInstance.get<
      WalletTransaction[] | { items: WalletTransaction[] }
    >("/wallet/transactions", {
      params: { limit: 100 },
    });
    const data = response.data;
    const backendTxns = Array.isArray(data) ? data : data.items ?? [];
    return mergeBackendAndLocalTransactions(backendTxns);
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      return getStoredMockTransactions();
    }
    throw handleApiError(error);
  }
}

export async function fetchTransactionJournal(
  journalId: string
): Promise<JournalEntrySummary> {
  if (USE_MOCK_DATA) {
    const match = getStoredMockTransactions().find(
      (txn) => txn.journal?.id === journalId
    );
    if (match?.journal) {
      return match.journal;
    }
  }
  try {
    const response = await axiosInstance.get<JournalEntrySummary>(
      `/ledger/journals/${journalId}`
    );
    return response.data;
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      const match = getStoredMockTransactions().find(
        (txn) => txn.journal?.id === journalId
      );
      if (match?.journal) {
        return match.journal;
      }
    }
    throw handleApiError(error);
  }
}

/**
 * Fetches wallet summary and recent transactions together.
 * Falls back to prototype sample data when the backend server is unreachable
 * (network error / offline mode) so frontend development is unblocked.
 */
export async function fetchWalletDashboard(
  limit = 7
): Promise<WalletDataResult> {
  if (USE_MOCK_DATA) {
    return {
      summary: applyApprovedFrontendKycToWallet(getStoredMockWallet()),
      transactions: getStoredMockTransactions().slice(0, limit),
      isFallbackData: true,
    };
  }

  try {
    const [summaryRes, txnsRes] = await Promise.all([
      axiosInstance.get<WalletSummary>("/wallet"),
      axiosInstance.get<WalletTransaction[] | { items: WalletTransaction[] }>(
        "/wallet/transactions",
        { params: { limit } }
      ),
    ]);

    const rawTxns = txnsRes.data;
    const backendTxns = Array.isArray(rawTxns)
      ? rawTxns
      : rawTxns.items ?? [];

    const resolvedSummary = syncBackendWalletSummary(summaryRes.data);
    const mergedTxns = mergeBackendAndLocalTransactions(backendTxns).slice(
      0,
      limit
    );

    return {
      summary: resolvedSummary,
      transactions: mergedTxns,
      isFallbackData: false,
    };
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      return {
        summary: applyApprovedFrontendKycToWallet(getStoredMockWallet()),
        transactions: getStoredMockTransactions().slice(0, limit),
        isFallbackData: true,
      };
    }
    throw handleApiError(error);
  }
}

export async function getP2pRecipients(): Promise<P2pRecipient[]> {
  try {
    const response = await axiosInstance.get<
      P2pRecipient[] | { items?: P2pRecipient[]; recipients?: P2pRecipient[] }
    >("/transfers/recipients");
    const raw = response.data;
    if (Array.isArray(raw)) {
      return raw;
    }
    return raw?.items ?? raw?.recipients ?? [];
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      throw {
        message:
          "Backend server is unavailable. Recipients can only be loaded from the backend.",
        statusCode: 503,
      };
    }
    throw handleApiError(error);
  }
}

function buildFailedP2pResult(
  currentWallet: WalletSummary,
  currentTxns: WalletTransaction[],
  recipient: P2pRecipient,
  payload: SendMoneyPayload,
  code: string,
  message: string
): SendMoneyResult {
  const txnId = `TXN${Math.floor(10000000 + Math.random() * 90000000)}`;
  const failedTxn: WalletTransaction = {
    id: txnId,
    type: "P2P",
    direction: "DEBIT",
    amountPaise: payload.amountPaise,
    feePaise: 0,
    counterpartyName: recipient.name,
    note: payload.note?.trim() || undefined,
    status: "FAILED",
    failReasonCode: code,
    failReasonMessage: message,
    createdAt: new Date().toISOString(),
    idempotencyKey: payload.idempotencyKey,
    steps: [
      {
        label: "Validate request and limits",
        state: "fail",
        detail: message,
      },
    ],
    journal: null,
  };

  const updatedTxns = [failedTxn, ...currentTxns];
  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
  }

  return {
    summary: currentWallet,
    transaction: failedTxn,
    isIdempotentReplay: false,
  };
}

function creditRecipientStoredWallet(
  recipient: P2pRecipient,
  senderWallet: WalletSummary,
  amountPaise: number,
  note: string | undefined,
  nowIso: string,
  journalId: string,
  journal: JournalEntrySummary
): void {
  if (typeof window === "undefined") {
    return;
  }

  const isRecipientDemoRohan = recipient.id === "USR-1001";
  const walletKey = getScopedWalletKeyForUser(recipient.id, isRecipientDemoRohan);
  const txnsKey = getScopedTxnsKeyForUser(recipient.id, isRecipientDemoRohan);

  let recipientWallet: WalletSummary | null = null;
  const rawWallet = localStorage.getItem(walletKey);
  if (rawWallet) {
    try {
      recipientWallet = JSON.parse(rawWallet) as WalletSummary;
    } catch {
      recipientWallet = null;
    }
  }
  if (!recipientWallet) {
    recipientWallet = buildMockWalletSummaryForUser({
      userId: recipient.id,
      ownerName: recipient.name,
      maskedMobile: recipient.maskedMobile,
      isDemoRohan: isRecipientDemoRohan,
    });
  }

  const updatedRecipientWallet: WalletSummary = {
    ...recipientWallet,
    availableBalancePaise: recipientWallet.availableBalancePaise + amountPaise,
    ledgerBalancePaise: recipientWallet.ledgerBalancePaise + amountPaise,
    updatedAt: nowIso,
  };

  let existingTxns: WalletTransaction[] = isRecipientDemoRohan
    ? buildMockRecentTransactions()
    : [];
  const rawTxns = localStorage.getItem(txnsKey);
  if (rawTxns) {
    try {
      const parsed = JSON.parse(rawTxns);
      if (Array.isArray(parsed)) {
        existingTxns = parsed as WalletTransaction[];
      }
    } catch {
      // Keep initialized list on parse failure
    }
  }

  const creditTxn: WalletTransaction = {
    id: `TXN${Math.floor(10000000 + Math.random() * 90000000)}`,
    type: "P2P",
    direction: "CREDIT",
    amountPaise,
    feePaise: 0,
    counterpartyName: senderWallet.ownerName,
    note: note?.trim() || undefined,
    status: "COMPLETED",
    createdAt: nowIso,
    idempotencyKey: `credit-${journalId}-${recipient.id}`,
    journalId,
    journal,
  };

  localStorage.setItem(walletKey, JSON.stringify(updatedRecipientWallet));
  localStorage.setItem(txnsKey, JSON.stringify([creditTxn, ...existingTxns]));
}

export async function sendMoneyP2P(
  payload: SendMoneyPayload
): Promise<SendMoneyResult> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<SendMoneyResult>(
        "/transfers",
        {
          recipientId: payload.recipientId,
          amountPaise: payload.amountPaise,
          note: payload.note,
          type: "P2P",
          pin: payload.pin,
        },
        {
          headers: {
            "Idempotency-Key": payload.idempotencyKey,
          },
        }
      );
      return response.data;
    } catch (error) {
      const isKycRejectedByUnapprovedBackend =
        isFrontendKycApprovedForActiveUser() &&
        axios.isAxiosError(error) &&
        (error.response?.status === 400 || error.response?.status === 403);
      if (!isOfflineNetworkError(error) && !isKycRejectedByUnapprovedBackend) {
        throw handleApiError(error);
      }
    }
  }

  const storedPin = assertCustomPinIfSet(payload.pin);
  assertOfflineFallbackPin(payload.pin, storedPin);

  if (
    !USE_MOCK_DATA &&
    typeof window !== "undefined" &&
    localStorage.getItem(getScopedBackendBalKey()) === null
  ) {
    try {
      const backendRes = await axiosInstance.get<WalletSummary>("/wallet");
      syncBackendWalletSummary(backendRes.data);
    } catch {
      // Ignore if backend wallet is unavailable
    }
  }

  const currentWallet = applyApprovedFrontendKycToWallet(getStoredMockWallet());
  const currentTxns = getStoredMockTransactions();

  // Idempotency replay protection
  const existingTxn = currentTxns.find(
    (t) => t.idempotencyKey === payload.idempotencyKey
  );
  if (existingTxn) {
    return {
      summary: currentWallet,
      transaction: existingTxn,
      isIdempotentReplay: true,
    };
  }

  const recipients = await getP2pRecipients();
  const recipient = recipients.find((r) => r.id === payload.recipientId);
  if (!recipient) {
    throw { message: "Selected recipient was not found.", statusCode: 404 };
  }

  const { amountPaise } = payload;

  if (!currentWallet.limits.p2pAllowed || currentWallet.status !== "ACTIVE") {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "KYC_REQUIRED",
      "Full KYC needed to send money"
    );
  }

  if (amountPaise <= 0) {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "INVALID_AMOUNT",
      "Invalid transfer amount"
    );
  }

  if (currentWallet.availableBalancePaise < amountPaise) {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "INSUFFICIENT_FUNDS",
      "Insufficient balance"
    );
  }

  if (
    currentWallet.limits.p2pSentTodayPaise + amountPaise >
    currentWallet.limits.p2pDailyLimitPaise
  ) {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "LIMIT_EXCEEDED",
      "Daily P2P limit exceeded"
    );
  }

  if (
    currentWallet.limits.txnCountToday >=
    currentWallet.limits.txnCountDailyLimit
  ) {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "LIMIT_EXCEEDED",
      "Daily transaction count limit exceeded"
    );
  }

  if (recipient.tier === "BASIC" && amountPaise > 1_000_000) {
    return buildFailedP2pResult(
      currentWallet,
      currentTxns,
      recipient,
      payload,
      "RECEIVER_CAP_EXCEEDED",
      "Receiver's Basic tier balance cap reached"
    );
  }

  const txnId = `TXN${Math.floor(10000000 + Math.random() * 90000000)}`;
  const nowIso = new Date().toISOString();
  const formattedAmt = formatInr(amountPaise);
  const isNewPayeeHighValue =
    !recipient.isRecentContact && amountPaise > 1_000_000;

  if (isNewPayeeHighValue) {
    const heldSteps: SagaStep[] = [
      {
        label: "Validate request and limits",
        state: "done",
        detail: "Idempotency key accepted, limits OK",
      },
      {
        label: "Place hold on funds",
        state: "done",
        detail: `${formattedAmt} reserved, expires in 15 min`,
      },
      {
        label: "Fraud check",
        state: "held",
        detail: "Score 65: held for review (new payee > ₹10,000)",
      },
    ];

    const heldTxn: WalletTransaction = {
      id: txnId,
      type: "P2P",
      direction: "DEBIT",
      amountPaise,
      feePaise: 0,
      counterpartyName: recipient.name,
      note: payload.note?.trim() || undefined,
      status: "UNDER_REVIEW",
      createdAt: nowIso,
      idempotencyKey: payload.idempotencyKey,
      steps: heldSteps,
      journal: null,
    };

    const updatedWallet: WalletSummary = {
      ...currentWallet,
      availableBalancePaise: currentWallet.availableBalancePaise - amountPaise,
      heldAmountPaise: currentWallet.heldAmountPaise + amountPaise,
      limits: {
        ...currentWallet.limits,
        p2pSentTodayPaise: currentWallet.limits.p2pSentTodayPaise + amountPaise,
        txnCountToday: currentWallet.limits.txnCountToday + 1,
      },
      updatedAt: nowIso,
    };

    const updatedTxns = [heldTxn, ...currentTxns];
    if (typeof window !== "undefined") {
      localStorage.setItem(getScopedWalletKey(), JSON.stringify(updatedWallet));
      localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
    }

    return {
      summary: updatedWallet,
      transaction: heldTxn,
      isIdempotentReplay: false,
    };
  }

  const journalId = `JE-${Math.floor(200000 + Math.random() * 100000)}`;
  const steps: SagaStep[] = [
    {
      label: "Validate request and limits",
      state: "done",
      detail: "Idempotency key accepted, limits OK",
    },
    {
      label: "Place hold on funds",
      state: "done",
      detail: `${formattedAmt} reserved, expires in 15 min`,
    },
    {
      label: "Fraud check",
      state: "done",
      detail: "Score 0 (review at 60)",
    },
    {
      label: "Post journal to ledger",
      state: "done",
      detail: `${journalId}: debits = credits = ${formattedAmt}`,
    },
    {
      label: "Capture hold and complete",
      state: "done",
      detail: "Both parties notified",
    },
  ];

  const journal: JournalEntrySummary = {
    id: journalId,
    type: "P2P_TRANSFER",
    referenceId: txnId,
    postedAt: nowIso,
    lines: [
      {
        accountId: currentWallet.walletId,
        accountName: currentWallet.ownerName,
        accountType: "USER_WALLET",
        direction: "DEBIT",
        amountPaise,
      },
      {
        accountId: recipient.walletId,
        accountName: recipient.name,
        accountType: "USER_WALLET",
        direction: "CREDIT",
        amountPaise,
      },
    ],
  };

  const completedTxn: WalletTransaction = {
    id: txnId,
    type: "P2P",
    direction: "DEBIT",
    amountPaise,
    feePaise: 0,
    counterpartyName: recipient.name,
    note: payload.note?.trim() || undefined,
    status: "COMPLETED",
    createdAt: nowIso,
    idempotencyKey: payload.idempotencyKey,
    journalId,
    steps,
    journal,
  };

  const updatedWallet: WalletSummary = {
    ...currentWallet,
    availableBalancePaise: currentWallet.availableBalancePaise - amountPaise,
    ledgerBalancePaise: currentWallet.ledgerBalancePaise - amountPaise,
    limits: {
      ...currentWallet.limits,
      p2pSentTodayPaise: currentWallet.limits.p2pSentTodayPaise + amountPaise,
      txnCountToday: currentWallet.limits.txnCountToday + 1,
    },
    updatedAt: nowIso,
  };

  const updatedTxns = [completedTxn, ...currentTxns];

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedWalletKey(), JSON.stringify(updatedWallet));
    localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
    creditRecipientStoredWallet(
      recipient,
      currentWallet,
      amountPaise,
      payload.note,
      nowIso,
      journalId,
      journal
    );
  }

  return {
    summary: updatedWallet,
    transaction: completedTxn,
    isIdempotentReplay: false,
  };
}

const DEFAULT_MERCHANTS: MerchantPayee[] = [
  {
    id: "M701",
    walletId: "AC10047",
    name: "Campus Canteen",
    category: "Food",
    mdrBps: 0,
    qrPayload: "pl://pay/M701",
  },
  {
    id: "M702",
    walletId: "AC10048",
    name: "BookNook Stationers",
    category: "Stationery",
    mdrBps: 0,
    qrPayload: "pl://pay/M702",
  },
  {
    id: "M703",
    walletId: "AC10049",
    name: "Metro Mart",
    category: "Grocery",
    mdrBps: 150,
    qrPayload: "pl://pay/M703",
  },
  {
    id: "M704",
    walletId: "AC10050",
    name: "QuickCab Rides",
    category: "Mobility",
    mdrBps: 100,
    qrPayload: "pl://pay/M704",
  },
  {
    id: "M705",
    walletId: "AC10051",
    name: "Kettle & Cup Café",
    category: "Food",
    mdrBps: 0,
    qrPayload: "pl://pay/M705",
  },
  {
    id: "M706",
    walletId: "AC10052",
    name: "PixelPlay Arcade",
    category: "Gaming",
    mdrBps: 200,
    qrPayload: "pl://pay/M706",
  },
];

export async function getMerchants(): Promise<MerchantPayee[]> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<MerchantPayee[]>("/merchants");
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }
  return DEFAULT_MERCHANTS;
}

function buildFailedMerchantResult(
  currentWallet: WalletSummary,
  currentTxns: WalletTransaction[],
  merchant: MerchantPayee,
  payload: PayMerchantPayload,
  code: string,
  message: string
): PayMerchantResult {
  const txnId = `TXN${Math.floor(10000000 + Math.random() * 90000000)}`;
  const failedTxn: WalletTransaction = {
    id: txnId,
    type: "MERCHANT",
    direction: "DEBIT",
    amountPaise: payload.amountPaise,
    feePaise: 0,
    counterpartyName: merchant.name,
    status: "FAILED",
    failReasonCode: code,
    failReasonMessage: message,
    createdAt: new Date().toISOString(),
    idempotencyKey: payload.idempotencyKey,
    steps: [
      {
        label: "Validate request and limits",
        state: "fail",
        detail: message,
      },
    ],
    journal: null,
  };

  const updatedTxns = [failedTxn, ...currentTxns];
  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
  }

  return {
    summary: currentWallet,
    transaction: failedTxn,
  };
}

export async function payMerchant(
  payload: PayMerchantPayload
): Promise<PayMerchantResult> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<PayMerchantResult>(
        "/transfers",
        {
          merchantId: payload.merchantId,
          amountPaise: payload.amountPaise,
          type: "MERCHANT",
          pin: payload.pin,
        },
        {
          headers: {
            "Idempotency-Key": payload.idempotencyKey,
          },
        }
      );
      return response.data;
    } catch (error) {
      const isKycRejectedByUnapprovedBackend =
        isFrontendKycApprovedForActiveUser() &&
        axios.isAxiosError(error) &&
        (error.response?.status === 400 || error.response?.status === 403);
      if (!isOfflineNetworkError(error) && !isKycRejectedByUnapprovedBackend) {
        throw handleApiError(error);
      }
    }
  }

  const storedPin = assertCustomPinIfSet(payload.pin);
  assertOfflineFallbackPin(payload.pin, storedPin);

  if (
    !USE_MOCK_DATA &&
    typeof window !== "undefined" &&
    localStorage.getItem(getScopedBackendBalKey()) === null
  ) {
    try {
      const backendRes = await axiosInstance.get<WalletSummary>("/wallet");
      syncBackendWalletSummary(backendRes.data);
    } catch {
      // Ignore if backend wallet is unavailable
    }
  }

  const currentWallet = applyApprovedFrontendKycToWallet(getStoredMockWallet());
  const currentTxns = getStoredMockTransactions();

  const existingTxn = currentTxns.find(
    (t) => t.idempotencyKey === payload.idempotencyKey
  );
  if (existingTxn) {
    return {
      summary: currentWallet,
      transaction: existingTxn,
    };
  }

  const merchants = await getMerchants();
  const merchant = merchants.find((m) => m.id === payload.merchantId);
  if (!merchant) {
    throw { message: "Selected merchant was not found.", statusCode: 404 };
  }

  const { amountPaise } = payload;

  if (currentWallet.status !== "ACTIVE") {
    return buildFailedMerchantResult(
      currentWallet,
      currentTxns,
      merchant,
      payload,
      "ACCOUNT_FROZEN",
      "Wallet is not active for outgoing payments"
    );
  }

  if (amountPaise <= 0) {
    return buildFailedMerchantResult(
      currentWallet,
      currentTxns,
      merchant,
      payload,
      "INVALID_AMOUNT",
      "Invalid payment amount"
    );
  }

  if (currentWallet.availableBalancePaise < amountPaise) {
    return buildFailedMerchantResult(
      currentWallet,
      currentTxns,
      merchant,
      payload,
      "INSUFFICIENT_FUNDS",
      "Insufficient balance"
    );
  }

  if (
    currentWallet.limits.txnCountToday >=
    currentWallet.limits.txnCountDailyLimit
  ) {
    return buildFailedMerchantResult(
      currentWallet,
      currentTxns,
      merchant,
      payload,
      "LIMIT_EXCEEDED",
      "Daily transaction count limit exceeded"
    );
  }

  const feePaise = Math.round((amountPaise * merchant.mdrBps) / 10000);
  const netMerchantPaise = amountPaise - feePaise;

  const txnId = `TXN${Math.floor(10000000 + Math.random() * 90000000)}`;
  const journalId = `JE-${Math.floor(200000 + Math.random() * 100000)}`;
  const nowIso = new Date().toISOString();
  const formattedAmt = formatInr(amountPaise);

  const steps: SagaStep[] = [
    {
      label: "Validate request and limits",
      state: "done",
      detail: "Idempotency key accepted, limits OK",
    },
    {
      label: "Place hold on funds",
      state: "done",
      detail: `${formattedAmt} reserved`,
    },
    {
      label: "Fraud check",
      state: "done",
      detail: "Score 0 (review at 60)",
    },
    {
      label: "Post journal to ledger",
      state: "done",
      detail: `${journalId}: debits = credits = ${formattedAmt}`,
    },
    {
      label: "Capture hold and complete",
      state: "done",
      detail: "Both parties notified",
    },
  ];

  const journalLines: JournalPostingLine[] = [
    {
      accountId: currentWallet.walletId,
      accountName: currentWallet.ownerName,
      accountType: "USER_WALLET",
      direction: "DEBIT",
      amountPaise,
    },
    {
      accountId: merchant.walletId,
      accountName: merchant.name,
      accountType: "MERCHANT",
      direction: "CREDIT",
      amountPaise: netMerchantPaise,
    },
  ];

  if (feePaise > 0) {
    journalLines.push({
      accountId: "AC10005",
      accountName: "Fee income (MDR)",
      accountType: "FEE_INCOME",
      direction: "CREDIT",
      amountPaise: feePaise,
    });
  }

  const journal: JournalEntrySummary = {
    id: journalId,
    type: "MERCHANT_PAYMENT",
    referenceId: txnId,
    postedAt: nowIso,
    lines: journalLines,
  };

  const completedTxn: WalletTransaction = {
    id: txnId,
    type: "MERCHANT",
    direction: "DEBIT",
    amountPaise,
    feePaise,
    counterpartyName: merchant.name,
    status: "COMPLETED",
    createdAt: nowIso,
    idempotencyKey: payload.idempotencyKey,
    journalId,
    steps,
    journal,
  };

  const updatedWallet: WalletSummary = {
    ...currentWallet,
    availableBalancePaise: currentWallet.availableBalancePaise - amountPaise,
    ledgerBalancePaise: currentWallet.ledgerBalancePaise - amountPaise,
    limits: {
      ...currentWallet.limits,
      txnCountToday: currentWallet.limits.txnCountToday + 1,
    },
    updatedAt: nowIso,
  };

  const updatedTxns = [completedTxn, ...currentTxns];

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedWalletKey(), JSON.stringify(updatedWallet));
    localStorage.setItem(getScopedTxnsKey(), JSON.stringify(updatedTxns));
  }

  return {
    summary: updatedWallet,
    transaction: completedTxn,
  };
}

function hashUserSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const VERHOEFF_D: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

const VERHOEFF_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

export function isValidVerhoeff(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let c = 0;
  for (let i = 0; i < digits.length; i++) {
    const digit = Number(digits[digits.length - 1 - i]);
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][digit]];
  }
  return c === 0;
}

function computeVerhoeffCheckDigit(baseDigits: string): string {
  let c = 0;
  for (let i = 0; i < baseDigits.length; i++) {
    const digit = Number(baseDigits[baseDigits.length - 1 - i]);
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][digit]];
  }
  return String(VERHOEFF_INV[c]);
}

export function validateAadhaarInput(raw: string): string | null {
  const cleanDigits = raw.replace(/\D/g, "");
  if (!cleanDigits) {
    return "Enter a valid 12-digit Aadhaar number (cannot start with 0 or 1).";
  }
  if (/^[01]/.test(cleanDigits)) {
    return "Aadhaar number cannot start with 0 or 1.";
  }
  if (cleanDigits.length !== 12) {
    return `Aadhaar must be 12 digits (${cleanDigits.length}/12).`;
  }
  if (!isValidVerhoeff(cleanDigits)) {
    return "Invalid Aadhaar number checksum. Please check the digits entered.";
  }
  return null;
}

export function formatAadhaarInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 12);
  const parts = digits.match(/.{1,4}/g);
  return parts ? parts.join(" ") : "";
}

export function formatPanInput(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  let formatted = "";
  for (const ch of clean) {
    const pos = formatted.length;
    if (pos >= 10) break;
    if (pos < 5 || pos === 9) {
      if (/[A-Z]/.test(ch)) formatted += ch;
    } else if (/[0-9]/.test(ch)) {
      formatted += ch;
    }
  }
  return formatted;
}

export function maskAadhaarNumber(aadhaar: string): string {
  const digits = aadhaar.replace(/\D/g, "");
  const last4 = digits.slice(-4).padStart(4, "0");
  return `XXXX XXXX ${last4}`;
}

export function maskPanNumber(pan: string): string {
  const clean = pan.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const tail = clean.slice(-5).padStart(5, "X");
  return `XXXXX${tail}`;
}

export function generateUserKycIds(
  userId: string,
  fullName: string
): {
  aadhaarNumber: string;
  maskedAadhaar: string;
  panNumber: string;
  maskedPan: string;
} {
  const h1 = hashUserSeed(`${userId}:aadhaar:1`);
  const h2 = hashUserSeed(`${userId}:aadhaar:2`);
  const h3 = hashUserSeed(`${userId}:pan`);

  const firstDigit = 2 + (h1 % 8);
  const first11 = `${firstDigit}${String(h1 % 1000).padStart(3, "0")}${String(
    Math.floor(h1 / 1000) % 10000
  ).padStart(4, "0")}${String(h2 % 1000).padStart(3, "0")}`;
  const full12 = `${first11}${computeVerhoeffCheckDigit(first11)}`;
  const aadhaarNumber = formatAadhaarInput(full12);

  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const cleanName = fullName.replace(/[^A-Za-z]/g, "").toUpperCase();
  const fifthChar = cleanName[0] || "P";

  const l1 = letters[h3 % letters.length];
  const l2 = letters[(h3 >> 5) % letters.length];
  const l3 = letters[(h3 >> 10) % letters.length];
  const panDigits = String(1000 + (h3 % 9000));
  const checkChar = letters[(h3 >> 14) % letters.length];
  const panNumber = `${l1}${l2}${l3}P${fifthChar}${panDigits}${checkChar}`;

  return {
    aadhaarNumber,
    maskedAadhaar: maskAadhaarNumber(aadhaarNumber),
    panNumber,
    maskedPan: maskPanNumber(panNumber),
  };
}

export function getCustomerKycQueue(): CustomerKycQueueItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(STORAGE_KYC_QUEUE_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CustomerKycQueueItem[]) : [];
  } catch {
    return [];
  }
}

function saveCustomerKycQueue(items: CustomerKycQueueItem[]): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KYC_QUEUE_KEY, JSON.stringify(items));
  }
}

export function getStoredUserKyc(): UserKycRecord {
  const { userId, ownerName, isDemoRohan } = getActiveAuthIdentity();
  const currentWallet = getStoredMockWallet();
  const storageKey = getScopedKycKey();
  const queueEntry = getCustomerKycQueue().find((q) => q.userId === userId);

  let stored: UserKycRecord | null = null;
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as UserKycRecord;
        if (parsed.aadhaarNumber && parsed.panNumber) {
          stored = {
            ...parsed,
            userId,
          };
        }
      } catch {
        // Fallback to deterministic generation
      }
    }
  }

  if (!stored) {
    const generated = generateUserKycIds(userId, ownerName);
    const defaultStatus = isDemoRohan ? currentWallet.kycStatus : "SUBMITTED";
    stored = {
      userId,
      ...generated,
      kycStatus: defaultStatus,
      tier: defaultStatus === "APPROVED" ? currentWallet.tier : "BASIC",
      submittedAt:
        defaultStatus === "APPROVED" ? currentWallet.updatedAt : null,
      reviewedAt:
        defaultStatus === "APPROVED" ? currentWallet.updatedAt : null,
      reviewedByName: null,
      reviewerNote:
        defaultStatus === "APPROVED"
          ? "Verified and approved for Full KYC"
          : "Pending KYC submission / Operations approval.",
    };
  } else if (
    !isDemoRohan &&
    !queueEntry &&
    stored.kycStatus === "APPROVED" &&
    !stored.reviewedByName
  ) {
    // Migrate previously auto-approved mock records back to Pending until Ops approves
    stored = {
      ...stored,
      kycStatus: "SUBMITTED",
      tier: "BASIC",
      submittedAt: null,
      reviewedAt: null,
      reviewedByName: null,
      reviewerNote: "Pending KYC submission / Operations approval.",
    };
  }

  if (queueEntry) {
    const syncedStatus =
      queueEntry.status === "Approved"
        ? "APPROVED"
        : queueEntry.status === "Rejected"
          ? "REJECTED"
          : "SUBMITTED";
    stored = {
      ...stored,
      kycStatus: syncedStatus,
      tier:
        syncedStatus === "APPROVED"
          ? "FULL"
          : syncedStatus === "REJECTED"
            ? "BASIC"
            : stored.tier,
      submittedAt: queueEntry.submittedAt,
      reviewedAt: queueEntry.decidedAt ?? null,
      reviewedByName: queueEntry.decidedByName ?? null,
      reviewerNote:
        queueEntry.decisionNote ??
        (syncedStatus === "SUBMITTED"
          ? "Submitted for Operations approval."
          : stored.reviewerNote),
    };
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(storageKey, JSON.stringify(stored));
  }

  return stored;
}

export async function fetchUserKyc(): Promise<UserKycRecord> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<UserKycRecord>("/wallet/kyc");
      if (typeof window !== "undefined" && response.data) {
        localStorage.setItem(getScopedKycKey(), JSON.stringify(response.data));
      }
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return getStoredUserKyc();
}

export async function submitUserKyc(
  payload: SubmitKycPayload
): Promise<{ kyc: UserKycRecord; summary: WalletSummary }> {
  const cleanDigits = payload.aadhaarNumber.replace(/\D/g, "");
  const cleanPan = payload.panNumber.trim().toUpperCase();

  const aadhaarError = validateAadhaarInput(cleanDigits);
  if (aadhaarError) {
    throw {
      message: aadhaarError,
      statusCode: 400,
    };
  }

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
    throw {
      message:
        "Enter a valid PAN number: 5 letters, 4 digits, 1 letter (example: ABCDE1234F).",
      statusCode: 400,
    };
  }

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<
        { kyc: UserKycRecord; summary?: WalletSummary } | UserKycRecord
      >("/wallet/kyc", {
        aadhaarNumber: formatAadhaarInput(cleanDigits),
        panNumber: cleanPan,
      });
      const data = response.data;
      const kyc = "kyc" in data ? data.kyc : data;
      const summary =
        "kyc" in data && data.summary ? data.summary : getStoredMockWallet();
      if (typeof window !== "undefined" && kyc) {
        localStorage.setItem(getScopedKycKey(), JSON.stringify(kyc));
      }
      return { kyc, summary };
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const { userId, ownerName, maskedMobile } = getActiveAuthIdentity();
  const currentWallet = getStoredMockWallet();
  const nowIso = new Date().toISOString();
  const formattedAadhaar = formatAadhaarInput(cleanDigits);
  const maskedAadhaar = maskAadhaarNumber(formattedAadhaar);
  const maskedPan = maskPanNumber(cleanPan);

  const nextKyc: UserKycRecord = {
    userId,
    aadhaarNumber: formattedAadhaar,
    maskedAadhaar,
    panNumber: cleanPan,
    maskedPan,
    kycStatus: "SUBMITTED",
    tier: currentWallet.tier,
    submittedAt: nowIso,
    reviewedAt: null,
    reviewedByName: null,
    reviewerNote: "Pending review by Operations admin.",
  };

  const nextWallet: WalletSummary = {
    ...currentWallet,
    kycStatus: "SUBMITTED",
    updatedAt: nowIso,
  };

  const existingQueue = getCustomerKycQueue().filter((q) => q.userId !== userId);
  const queueItem: CustomerKycQueueItem = {
    id: `KYC-USR-${userId.slice(-6).toUpperCase()}`,
    userId,
    customerName: currentWallet.ownerName || ownerName,
    maskedMobile: currentWallet.maskedMobile || maskedMobile,
    maskedAadhaar,
    maskedPan,
    status: "Pending",
    submittedAt: nowIso,
    decidedAt: null,
    decidedByName: null,
    decisionNote: "Submitted by customer, awaiting Operations decision.",
  };
  saveCustomerKycQueue([queueItem, ...existingQueue]);

  if (typeof window !== "undefined") {
    localStorage.setItem(getScopedKycKey(), JSON.stringify(nextKyc));
    localStorage.setItem(getScopedWalletKey(), JSON.stringify(nextWallet));
  }

  return { kyc: nextKyc, summary: nextWallet };
}

export async function fetchOpsKycQueue(): Promise<CustomerKycQueueItem[]> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<
        CustomerKycQueueItem[] | { items: CustomerKycQueueItem[] }
      >("/ops/kyc");
      const raw = response.data;
      return Array.isArray(raw) ? raw : raw.items ?? [];
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return getCustomerKycQueue();
}

export async function decideOpsKycSubmission({
  kycId,
  decision,
  opsUserName,
  note,
}: {
  kycId: string;
  decision: Extract<CustomerKycDecisionStatus, "Approved" | "Rejected">;
  opsUserName: string;
  note?: string;
}): Promise<CustomerKycQueueItem> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<CustomerKycQueueItem>(
        `/ops/kyc/${encodeURIComponent(kycId)}/decide`,
        {
          decision,
          note: note?.trim() || undefined,
        }
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return decideCustomerKycSubmission({
    kycId,
    decision,
    opsUserName,
    note,
  });
}

export function decideCustomerKycSubmission({
  kycId,
  decision,
  opsUserName,
  note,
}: {
  kycId: string;
  decision: Extract<CustomerKycDecisionStatus, "Approved" | "Rejected">;
  opsUserName: string;
  note?: string;
}): CustomerKycQueueItem {
  const queue = getCustomerKycQueue();
  const idx = queue.findIndex((item) => item.id === kycId);
  if (idx < 0) {
    throw new Error("Customer KYC submission not found.");
  }

  const target = queue[idx];
  const nowIso = new Date().toISOString();
  const reviewerName = opsUserName.trim() || "Operations Admin";
  const finalNote =
    note?.trim() ||
    (decision === "Approved"
      ? `Approved by ${reviewerName}`
      : `Rejected by ${reviewerName}`);

  const updatedItem: CustomerKycQueueItem = {
    ...target,
    status: decision,
    decidedAt: nowIso,
    decidedByName: reviewerName,
    decisionNote: finalNote,
  };

  const nextQueue = [...queue];
  nextQueue[idx] = updatedItem;
  saveCustomerKycQueue(nextQueue);

  if (typeof window !== "undefined") {
    const isDemoRohan = target.userId === "USR-1001";
    const userKycKey = getScopedKeyForUser(
      STORAGE_KYC_KEY,
      target.userId,
      isDemoRohan
    );
    const rawKyc = localStorage.getItem(userKycKey);
    let existingKyc: UserKycRecord | null = null;
    if (rawKyc) {
      try {
        existingKyc = JSON.parse(rawKyc) as UserKycRecord;
      } catch {
        existingKyc = null;
      }
    }

    const nextUserKyc: UserKycRecord = {
      userId: target.userId,
      aadhaarNumber: existingKyc?.aadhaarNumber ?? target.maskedAadhaar,
      maskedAadhaar: target.maskedAadhaar,
      panNumber: existingKyc?.panNumber ?? target.maskedPan,
      maskedPan: target.maskedPan,
      kycStatus: decision === "Approved" ? "APPROVED" : "REJECTED",
      tier: decision === "Approved" ? "FULL" : "BASIC",
      submittedAt: target.submittedAt,
      reviewedAt: nowIso,
      reviewedByName: reviewerName,
      reviewerNote: finalNote,
    };
    localStorage.setItem(userKycKey, JSON.stringify(nextUserKyc));

    const userWalletKey = getScopedWalletKeyForUser(target.userId, isDemoRohan);
    const rawWallet = localStorage.getItem(userWalletKey);
    let walletToUpdate: WalletSummary | null = null;
    if (rawWallet) {
      try {
        walletToUpdate = JSON.parse(rawWallet) as WalletSummary;
      } catch {
        walletToUpdate = null;
      }
    }
    if (!walletToUpdate) {
      walletToUpdate = buildMockWalletSummaryForUser({
        userId: target.userId,
        ownerName: target.customerName,
        maskedMobile: target.maskedMobile,
        isDemoRohan,
      });
    }

    const updatedWallet: WalletSummary =
      decision === "Approved"
        ? {
            ...walletToUpdate,
            tier: "FULL",
            tierLabel: "Full KYC",
            kycStatus: "APPROVED",
            limits: {
              ...walletToUpdate.limits,
              balanceCapPaise: 20_000_000,
              monthlyLoadLimitPaise: 20_000_000,
              p2pDailyLimitPaise: 5_000_000,
              txnCountDailyLimit: 20,
              p2pAllowed: true,
            },
            updatedAt: nowIso,
          }
        : {
            ...walletToUpdate,
            kycStatus: "REJECTED",
            updatedAt: nowIso,
          };

    localStorage.setItem(userWalletKey, JSON.stringify(updatedWallet));
  }

  return updatedItem;
}

export function getStoredContactVerification(): ContactVerificationState {
  const defaultState: ContactVerificationState = {
    mobileVerified: false,
    emailVerified: false,
    mobileVerifiedAt: null,
    emailVerifiedAt: null,
  };

  if (typeof window === "undefined") {
    return defaultState;
  }

  const raw = localStorage.getItem(getScopedContactVerifyKey());
  if (!raw) {
    return defaultState;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ContactVerificationState>;
    return {
      mobileVerified: Boolean(parsed.mobileVerified),
      emailVerified: Boolean(parsed.emailVerified),
      mobileVerifiedAt: parsed.mobileVerifiedAt ?? null,
      emailVerifiedAt: parsed.emailVerifiedAt ?? null,
    };
  } catch {
    return defaultState;
  }
}

export async function fetchContactVerification(): Promise<ContactVerificationState> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<unknown>("/wallet/verification");
      return normalizeContactVerificationState(response.data);
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return getStoredContactVerification();
}

export async function sendContactOtp(
  channel: ContactVerificationChannel
): Promise<SendOtpResult> {
  const { maskedMobile, email } = getActiveAuthIdentity();
  const maskedTarget =
    channel === "MOBILE" ? maskedMobile : email || "registered email";

  if (channel === "EMAIL") {
    try {
      const response = await axiosInstance.post<SendOtpResult>(
        "/wallet/verification/send-otp",
        { channel }
      );
      return {
        ...response.data,
        channel: response.data?.channel || "EMAIL",
        maskedTarget: response.data?.maskedTarget || maskedTarget,
      };
    } catch (error) {
      throwEmailOtpBackendError(error, "send");
    }
  }

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<SendOtpResult>(
        "/wallet/verification/send-otp",
        { channel }
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresInSeconds = 300;

  if (typeof window !== "undefined") {
    let challenges: Record<string, { code: string; expiresAt: number }> = {};
    const raw = localStorage.getItem(getScopedOtpChallengeKey());
    if (raw) {
      try {
        challenges = JSON.parse(raw) as Record<
          string,
          { code: string; expiresAt: number }
        >;
      } catch {
        challenges = {};
      }
    }
    challenges[channel] = {
      code,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    };
    localStorage.setItem(getScopedOtpChallengeKey(), JSON.stringify(challenges));
  }

  return {
    channel,
    maskedTarget,
    expiresInSeconds,
    testOtpCode: code,
  };
}

export async function verifyContactOtp(
  channel: ContactVerificationChannel,
  otp: string
): Promise<ContactVerificationState> {
  const cleanOtp = otp.replace(/\D/g, "");
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw {
      message: "Enter the 6-digit OTP code.",
      statusCode: 400,
    };
  }

  if (channel === "EMAIL") {
    try {
      const response = await axiosInstance.post<ContactVerificationState>(
        "/wallet/verification/verify-otp",
        { channel, otp: cleanOtp }
      );
      return response.data;
    } catch (error) {
      throwEmailOtpBackendError(error, "verify");
    }
  }

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<ContactVerificationState>(
        "/wallet/verification/verify-otp",
        { channel, otp: cleanOtp }
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  if (typeof window === "undefined") {
    throw { message: "OTP verification unavailable offline.", statusCode: 400 };
  }

  const rawChallenges = localStorage.getItem(getScopedOtpChallengeKey());
  let challenges: Record<string, { code: string; expiresAt: number }> = {};
  if (rawChallenges) {
    try {
      challenges = JSON.parse(rawChallenges) as Record<
        string,
        { code: string; expiresAt: number }
      >;
    } catch {
      challenges = {};
    }
  }

  const activeChallenge = challenges[channel];
  if (!activeChallenge) {
    throw {
      message: "No active OTP found. Click Get OTP first.",
      statusCode: 400,
    };
  }

  if (Date.now() > activeChallenge.expiresAt) {
    throw {
      message: "OTP expired. Click Resend OTP to get a new code.",
      statusCode: 400,
    };
  }

  if (activeChallenge.code !== cleanOtp) {
    throw {
      message: "Incorrect OTP. Please check the 6-digit code and try again.",
      statusCode: 400,
    };
  }

  const current = getStoredContactVerification();
  const nowIso = new Date().toISOString();
  const nextState: ContactVerificationState =
    channel === "MOBILE"
      ? { ...current, mobileVerified: true, mobileVerifiedAt: nowIso }
      : { ...current, emailVerified: true, emailVerifiedAt: nowIso };

  delete challenges[channel];
  localStorage.setItem(getScopedOtpChallengeKey(), JSON.stringify(challenges));
  localStorage.setItem(getScopedContactVerifyKey(), JSON.stringify(nextState));

  return nextState;
}

function normalizeWalletPinStatus(
  raw: unknown,
  fallbackPinSet = false
): WalletPinStatus {
  const data =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const rawPinSet =
    data.pinSet ?? data.isPinSet ?? data.hasPin ?? data.configured;

  return {
    pinSet: typeof rawPinSet === "boolean" ? rawPinSet : fallbackPinSet,
    updatedAt:
      typeof data.updatedAt === "string"
        ? data.updatedAt
        : typeof data.pinUpdatedAt === "string"
          ? data.pinUpdatedAt
          : null,
    maskedEmail:
      typeof data.maskedEmail === "string" ? data.maskedEmail : null,
    message: typeof data.message === "string" ? data.message : null,
  };
}

function normalizePinOtpSendResult(
  raw: unknown,
  purpose: WalletPinOtpPurpose
): PinOtpSendResult {
  const data =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const { email } = getActiveAuthIdentity();
  return {
    purpose,
    maskedTarget:
      typeof data.maskedTarget === "string"
        ? data.maskedTarget
        : typeof data.email === "string"
          ? data.email
          : email || "registered email",
    expiresInSeconds:
      typeof data.expiresInSeconds === "number" ? data.expiresInSeconds : 300,
    message: typeof data.message === "string" ? data.message : undefined,
  };
}

function normalizeVerifyPinOtpResult(raw: unknown): VerifyPinOtpResult {
  const data =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  return {
    verified: typeof data.verified === "boolean" ? data.verified : true,
    message: typeof data.message === "string" ? data.message : undefined,
    verificationToken:
      typeof data.verificationToken === "string"
        ? data.verificationToken
        : typeof data.token === "string"
          ? data.token
          : undefined,
  };
}

function throwPinBackendError(error: unknown, actionLabel: string): never {
  if (axios.isAxiosError(error) && !error.response) {
    throw {
      message: `Backend server is unavailable. Unable to ${actionLabel}.`,
      statusCode: 503,
    };
  }
  throw handleApiError(error);
}

function validatePinFormat(pin: string, label = "App PIN"): string {
  const clean = pin.replace(/\D/g, "");
  if (!/^\d{4}$/.test(clean)) {
    throw {
      message: `Enter a valid 4-digit ${label}.`,
      statusCode: 400,
    };
  }
  return clean;
}

/**
 * {@code GET /api/v1/wallet/pin} — Get wallet App PIN status.
 */
export async function fetchWalletPinStatus(): Promise<WalletPinStatus> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<unknown>("/wallet/pin");
      return normalizeWalletPinStatus(response.data, hasWalletPinSet());
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return {
    pinSet: hasWalletPinSet(),
    updatedAt: null,
    maskedEmail: getActiveAuthIdentity().email || null,
  };
}

/**
 * {@code POST /api/v1/wallet/pin} — Set initial wallet App PIN.
 */
export async function setWalletPin(
  payload: SetWalletPinPayload
): Promise<WalletPinStatus> {
  const cleanPin = validatePinFormat(payload.pin);
  if (payload.confirmPin !== undefined) {
    const cleanConfirm = payload.confirmPin.replace(/\D/g, "");
    if (cleanPin !== cleanConfirm) {
      throw {
        message: "PIN and Confirm PIN do not match.",
        statusCode: 400,
      };
    }
  }

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<unknown>("/wallet/pin", {
        pin: cleanPin,
        ...(payload.confirmPin !== undefined ? { confirmPin: cleanPin } : {}),
      });
      if (typeof window !== "undefined") {
        localStorage.setItem(getScopedWalletPinKey(), cleanPin);
      }
      return normalizeWalletPinStatus(response.data, true);
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  saveWalletPin(cleanPin);
  return {
    pinSet: true,
    updatedAt: new Date().toISOString(),
    maskedEmail: getActiveAuthIdentity().email || null,
  };
}

/**
 * {@code POST /api/v1/wallet/pin/change/send-otp} — Send email OTP for Change PIN.
 */
export async function sendChangePinOtp(): Promise<PinOtpSendResult> {
  try {
    const response = await axiosInstance.post<unknown>(
      "/wallet/pin/change/send-otp"
    );
    return normalizePinOtpSendResult(response.data, "CHANGE_PIN");
  } catch (error) {
    throwPinBackendError(error, "send Change PIN email OTP");
  }
}

/**
 * {@code POST /api/v1/wallet/pin/forgot/send-otp} — Send email OTP for Forgot PIN.
 */
export async function sendForgotPinOtp(): Promise<PinOtpSendResult> {
  try {
    const response = await axiosInstance.post<unknown>(
      "/wallet/pin/forgot/send-otp"
    );
    return normalizePinOtpSendResult(response.data, "FORGOT_PIN");
  } catch (error) {
    throwPinBackendError(error, "send Forgot PIN email OTP");
  }
}

/**
 * {@code POST /api/v1/wallet/pin/verify-otp} — Verify PIN email OTP.
 */
export async function verifyPinEmailOtp(
  payload: VerifyPinOtpPayload
): Promise<VerifyPinOtpResult> {
  const cleanOtp = payload.otp.replace(/\D/g, "");
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw {
      message: "Enter the 6-digit email OTP code.",
      statusCode: 400,
    };
  }

  try {
    const response = await axiosInstance.post<unknown>(
      "/wallet/pin/verify-otp",
      {
        otp: cleanOtp,
        ...(payload.purpose ? { purpose: payload.purpose } : {}),
      }
    );
    return normalizeVerifyPinOtpResult(response.data);
  } catch (error) {
    throwPinBackendError(error, "verify PIN email OTP");
  }
}

/**
 * {@code POST /api/v1/wallet/pin/change} — Change wallet App PIN (email validation required).
 */
export async function changeWalletPin(
  payload: ChangeWalletPinPayload
): Promise<WalletPinStatus> {
  const cleanCurrent = validatePinFormat(payload.currentPin, "current PIN");
  const cleanNew = validatePinFormat(payload.newPin, "new PIN");
  if (payload.confirmPin !== undefined) {
    const cleanConfirm = payload.confirmPin.replace(/\D/g, "");
    if (cleanNew !== cleanConfirm) {
      throw {
        message: "New PIN and Confirm PIN do not match.",
        statusCode: 400,
      };
    }
  }

  try {
    const response = await axiosInstance.post<unknown>("/wallet/pin/change", {
      currentPin: cleanCurrent,
      newPin: cleanNew,
      ...(payload.confirmPin !== undefined ? { confirmPin: cleanNew } : {}),
      ...(payload.otp ? { otp: payload.otp.replace(/\D/g, "") } : {}),
      ...(payload.verificationToken
        ? { verificationToken: payload.verificationToken }
        : {}),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(getScopedWalletPinKey(), cleanNew);
    }
    return normalizeWalletPinStatus(response.data, true);
  } catch (error) {
    throwPinBackendError(error, "change App PIN");
  }
}

/**
 * {@code POST /api/v1/wallet/pin/forgot} — Reset forgotten wallet App PIN (email validation required).
 */
export async function forgotWalletPin(
  payload: ForgotWalletPinPayload
): Promise<WalletPinStatus> {
  const cleanNew = validatePinFormat(payload.newPin, "new PIN");
  if (payload.confirmPin !== undefined) {
    const cleanConfirm = payload.confirmPin.replace(/\D/g, "");
    if (cleanNew !== cleanConfirm) {
      throw {
        message: "New PIN and Confirm PIN do not match.",
        statusCode: 400,
      };
    }
  }

  try {
    const response = await axiosInstance.post<unknown>("/wallet/pin/forgot", {
      newPin: cleanNew,
      ...(payload.confirmPin !== undefined ? { confirmPin: cleanNew } : {}),
      ...(payload.otp ? { otp: payload.otp.replace(/\D/g, "") } : {}),
      ...(payload.verificationToken
        ? { verificationToken: payload.verificationToken }
        : {}),
    });
    if (typeof window !== "undefined") {
      localStorage.setItem(getScopedWalletPinKey(), cleanNew);
    }
    return normalizeWalletPinStatus(response.data, true);
  } catch (error) {
    throwPinBackendError(error, "reset forgotten App PIN");
  }
}

function loadLocalStatementExports(userId: string): StatementExportRecord[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(`${STORAGE_STATEMENT_EXPORTS_KEY}:${userId}`);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StatementExportRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalStatementExports(
  userId: string,
  records: StatementExportRecord[]
): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(
      `${STORAGE_STATEMENT_EXPORTS_KEY}:${userId}`,
      JSON.stringify(records)
    );
  }
}

function normalizeStatementEntry(raw: Record<string, unknown>): StatementEntry {
  if (raw.transaction && typeof raw.transaction === "object") {
    return {
      transaction: raw.transaction as WalletTransaction,
      runningBalancePaise: Number(raw.runningBalancePaise ?? 0),
    };
  }

  const rawType = String(raw.type ?? "TOPUP").toUpperCase();
  const type: TransactionType =
    rawType === "P2P" || rawType === "P2P_TRANSFER"
      ? "P2P"
      : rawType === "MERCHANT" || rawType === "MERCHANT_PAYMENT"
        ? "MERCHANT"
        : rawType === "REFUND" || rawType === "MERCHANT_REFUND"
          ? "REFUND"
          : rawType === "ADJUSTMENT" || rawType === "REVERSAL"
            ? "ADJUSTMENT"
            : "TOPUP";

  const rawDir = String(raw.direction ?? "CREDIT").toUpperCase();
  const direction: TransactionDirection = rawDir === "DEBIT" ? "DEBIT" : "CREDIT";

  const rawStatus = String(raw.status ?? "COMPLETED").toUpperCase();
  const status: TransactionStatus =
    rawStatus === "INITIATED" ||
    rawStatus === "HELD" ||
    rawStatus === "UNDER_REVIEW" ||
    rawStatus === "FAILED" ||
    rawStatus === "REVERSED"
      ? (rawStatus as TransactionStatus)
      : "COMPLETED";

  const transaction: WalletTransaction = {
    id: String(raw.postingId ?? raw.transactionId ?? raw.id ?? `TXN-${Date.now()}`),
    type,
    direction,
    amountPaise: Number(raw.amountPaise ?? 0),
    feePaise: Number(raw.feePaise ?? 0),
    counterpartyName: String(
      raw.counterpartyName ?? raw.counterparty ?? "PayLedger"
    ),
    note: (raw.note ?? raw.memo ?? undefined) as string | undefined,
    status,
    createdAt: String(raw.postedAt ?? raw.createdAt ?? new Date().toISOString()),
    idempotencyKey: raw.idempotencyKey as string | undefined,
    journalId: (raw.journalId ?? null) as string | null,
    journal: (raw.journal ?? null) as JournalEntrySummary | null,
    steps: Array.isArray(raw.steps)
      ? (raw.steps as SagaStep[])
      : undefined,
  };

  return {
    transaction,
    runningBalancePaise: Number(
      raw.balanceAfterPaise ?? raw.runningBalancePaise ?? 0
    ),
  };
}

function normalizeStatementStatusLabel(rawStatus: unknown): string {
  const s = String(rawStatus ?? "Ready").trim();
  const upper = s.toUpperCase();
  if (upper === "READY" || upper === "COMPLETED") return "Ready";
  if (upper === "PENDING" || upper === "QUEUED") return "Pending";
  if (upper === "PROCESSING" || upper === "IN_PROGRESS") return "Processing";
  if (upper === "FAILED" || upper === "ERROR") return "Failed";
  return s || "Ready";
}

function normalizeStatementExportRecord(
  raw: Record<string, unknown>
): StatementExportRecord {
  const rawFormat = String(raw.format ?? "PDF").toUpperCase();
  const format: StatementExportFormat = rawFormat === "CSV" ? "CSV" : "PDF";

  return {
    id: String(raw.id ?? raw.statementId ?? `STM-${Date.now()}`),
    userId: raw.userId ? String(raw.userId) : undefined,
    walletId: raw.walletId
      ? String(raw.walletId)
      : raw.accountNo
        ? String(raw.accountNo)
        : undefined,
    ownerName: raw.ownerName ? String(raw.ownerName) : undefined,
    fromDate: String(raw.fromDate ?? raw.from ?? raw.periodFrom ?? ""),
    toDate: String(raw.toDate ?? raw.to ?? raw.periodTo ?? ""),
    format,
    status: normalizeStatementStatusLabel(raw.status),
    sha256: (raw.checksumSha256 ?? raw.sha256 ?? raw.checksum ?? null) as
      | string
      | null,
    requestedAt: String(
      raw.requestedAt ?? raw.createdAt ?? new Date().toISOString()
    ),
    downloadUrl: (raw.downloadUrl ?? null) as string | null,
    entryCount:
      typeof raw.entryCount === "number" ? raw.entryCount : undefined,
    totals: raw.totals as StatementSummaryTotals | undefined,
    entries: Array.isArray(raw.entries)
      ? raw.entries.map((e) =>
          normalizeStatementEntry(e as Record<string, unknown>)
        )
      : undefined,
  };
}

function extractFilenameFromHeaders(
  headers: Record<string, unknown> | undefined,
  fallback: string
): string {
  if (!headers) return fallback;
  const rawDisposition =
    (headers["content-disposition"] as string | undefined) ??
    (headers["Content-Disposition"] as string | undefined);
  if (!rawDisposition) return fallback;

  const utfMatch = rawDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1].trim());
    } catch {
      return utfMatch[1].trim();
    }
  }
  const plainMatch = rawDisposition.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || fallback;
}

function mapStatementTypeFilterToBackend(
  typeFilter: StatementTransactionTypeFilter
): string | undefined {
  if (typeFilter === "ALL") return undefined;
  if (typeFilter === "P2P") return "P2P_TRANSFER";
  if (typeFilter === "MERCHANT") return "MERCHANT_PAYMENT";
  if (typeFilter === "REFUND") return "MERCHANT_REFUND";
  return typeFilter;
}

export async function fetchStatementEntries({
  fromDate,
  toDate,
  typeFilter,
  directionFilter,
  sortOrder,
  page,
  pageSize,
}: {
  fromDate: string;
  toDate: string;
  typeFilter: StatementTransactionTypeFilter;
  directionFilter: WalletTransactionsFilter;
  sortOrder: StatementSortOrder;
  page: number;
  pageSize: number;
}): Promise<StatementEntriesResponse> {
  if (!USE_MOCK_DATA) {
    try {
      const backendType = mapStatementTypeFilterToBackend(typeFilter);
      const response = await axiosInstance.get<Record<string, unknown>>(
        "/statements/entries",
        {
          params: {
            from: fromDate,
            to: toDate,
            page: Math.max(0, page - 1),
            size: pageSize,
            sortDir: sortOrder === "OLDEST" ? "ASC" : "DESC",
            ...(backendType ? { type: backendType } : {}),
            ...(directionFilter !== "ALL"
              ? { direction: directionFilter }
              : {}),
          },
        }
      );

      const data = response.data;
      const entriesContainer =
        !Array.isArray(data) &&
        data.entries &&
        typeof data.entries === "object" &&
        !Array.isArray(data.entries)
          ? (data.entries as Record<string, unknown>)
          : null;

      const rawItems = Array.isArray(data)
        ? data
        : Array.isArray(data.entries)
          ? data.entries
          : Array.isArray(entriesContainer?.items)
            ? (entriesContainer.items as unknown[])
            : Array.isArray(entriesContainer?.content)
              ? (entriesContainer.content as unknown[])
              : Array.isArray(data.content)
                ? (data.content as unknown[])
                : Array.isArray(data.items)
                  ? (data.items as unknown[])
                  : Array.isArray(data.transactions)
                    ? (data.transactions as unknown[])
                    : [];

      const entries = rawItems.map((item) =>
        normalizeStatementEntry(item as Record<string, unknown>)
      );

      const totalsObj = (data.totals ?? data.summary ?? data) as Record<
        string,
        unknown
      >;
      const totalElements = Number(
        entriesContainer?.totalElements ??
          data.totalElements ??
          data.totalItems ??
          data.totalCount ??
          entries.length
      );
      const totalPages = Math.max(
        1,
        Number(
          entriesContainer?.totalPages ??
            data.totalPages ??
            Math.ceil(totalElements / Math.max(1, pageSize))
        )
      );

      return {
        totals: {
          openingBalancePaise: Number(totalsObj.openingBalancePaise ?? 0),
          totalCreditsPaise: Number(totalsObj.totalCreditsPaise ?? 0),
          totalDebitsPaise: Number(totalsObj.totalDebitsPaise ?? 0),
          closingBalancePaise: Number(totalsObj.closingBalancePaise ?? 0),
        },
        entries,
        totalElements,
        totalPages,
        page,
        size: pageSize,
        fromBackend: true,
      };
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return {
    totals: {
      openingBalancePaise: 0,
      totalCreditsPaise: 0,
      totalDebitsPaise: 0,
      closingBalancePaise: 0,
    },
    entries: [],
    totalElements: 0,
    totalPages: 1,
    page,
    size: pageSize,
    fromBackend: false,
  };
}

export async function fetchStatementExports(
  page = 0,
  size = 20
): Promise<StatementExportRecord[]> {
  const { userId } = getActiveAuthIdentity();

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<
        unknown[] | Record<string, unknown>
      >("/statements", {
        params: { page, size },
      });
      const data = response.data;
      const rawList = Array.isArray(data)
        ? data
        : ((data.content ?? data.items ?? data.statements ?? []) as unknown[]);
      return rawList.map((item) =>
        normalizeStatementExportRecord(item as Record<string, unknown>)
      );
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  return loadLocalStatementExports(userId);
}

export async function fetchStatementExportById(
  id: string
): Promise<StatementExportRecord> {
  const { userId } = getActiveAuthIdentity();

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<Record<string, unknown>>(
        `/statements/${encodeURIComponent(id)}`
      );
      return normalizeStatementExportRecord(response.data);
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const localMatch = loadLocalStatementExports(userId).find((r) => r.id === id);
  if (!localMatch) {
    throw { message: "Statement export not found.", statusCode: 404 };
  }
  return localMatch;
}

export async function generateStatementExport({
  fromDate,
  toDate,
  format,
  ownerName,
  walletId,
  totals,
  entries,
}: {
  fromDate: string;
  toDate: string;
  format: StatementExportFormat;
  typeFilter: StatementTransactionTypeFilter;
  directionFilter: WalletTransactionsFilter;
  ownerName: string;
  walletId: string;
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
}): Promise<StatementExportRecord> {
  const { userId } = getActiveAuthIdentity();

  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.post<Record<string, unknown>>(
        "/statements",
        {
          periodFrom: fromDate,
          periodTo: toDate,
          format,
        }
      );
      return normalizeStatementExportRecord(response.data);
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  const csvDigestInput = buildStatementCsvContent({
    ownerName,
    walletId,
    fromDate,
    toDate,
    totals,
    entries,
  });
  const sha256 = await computeSha256Hex(`${format}:${csvDigestInput}`);
  const record: StatementExportRecord = {
    id: `STM-${Math.floor(100000 + Math.random() * 900000)}`,
    userId,
    walletId,
    ownerName,
    fromDate,
    toDate,
    format,
    status: "Ready",
    sha256,
    requestedAt: new Date().toISOString(),
    entryCount: entries.length,
    totals,
    entries,
  };

  const existing = loadLocalStatementExports(userId);
  saveLocalStatementExports(userId, [record, ...existing]);
  return record;
}

function downloadStatementClientSide({
  format,
  ownerName,
  walletId,
  fromDate,
  toDate,
  totals,
  entries,
}: {
  format: StatementExportFormat;
  ownerName: string;
  walletId: string;
  fromDate: string;
  toDate: string;
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
}): void {
  const filename = `payledger-statement-${walletId}-${fromDate}-to-${toDate}.${format.toLowerCase()}`;
  if (format === "CSV") {
    const csvText = buildStatementCsvContent({
      ownerName,
      walletId,
      fromDate,
      toDate,
      totals,
      entries,
    });
    triggerBlobDownload(
      new Blob([csvText], { type: "text/csv;charset=utf-8;" }),
      filename
    );
    return;
  }

  const pdfBlob = buildStatementPdfBlob({
    ownerName,
    walletId,
    fromDate,
    toDate,
    totals,
    entries,
  });
  triggerBlobDownload(pdfBlob, filename);
}

export async function downloadStatementExportById({
  record,
  fallbackOwnerName,
  fallbackWalletId,
  fallbackTotals,
  fallbackEntries,
}: {
  record: StatementExportRecord;
  fallbackOwnerName: string;
  fallbackWalletId: string;
  fallbackTotals: StatementSummaryTotals;
  fallbackEntries: StatementEntry[];
}): Promise<void> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<Blob>(
        `/statements/${encodeURIComponent(record.id)}/download`,
        { responseType: "blob" }
      );
      const defaultExt = record.format.toLowerCase();
      const fallbackName = `payledger-statement-${record.id}.${defaultExt}`;
      const filename = extractFilenameFromHeaders(
        response.headers as Record<string, unknown>,
        fallbackName
      );
      triggerBlobDownload(response.data, filename);
      return;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  downloadStatementClientSide({
    format: record.format,
    ownerName: record.ownerName ?? fallbackOwnerName,
    walletId: record.walletId ?? fallbackWalletId,
    fromDate: record.fromDate,
    toDate: record.toDate,
    totals: record.totals ?? fallbackTotals,
    entries: record.entries ?? fallbackEntries,
  });
}

export async function directDownloadStatement({
  fromDate,
  toDate,
  format,
  ownerName,
  walletId,
  totals,
  entries,
}: {
  fromDate: string;
  toDate: string;
  format: StatementExportFormat;
  typeFilter: StatementTransactionTypeFilter;
  directionFilter: WalletTransactionsFilter;
  ownerName: string;
  walletId: string;
  totals: StatementSummaryTotals;
  entries: StatementEntry[];
}): Promise<void> {
  if (!USE_MOCK_DATA) {
    try {
      const response = await axiosInstance.get<Blob>("/statements/download", {
        params: {
          from: fromDate,
          to: toDate,
          format,
        },
        responseType: "blob",
      });
      const fallbackName = `payledger-statement-${walletId}-${fromDate}-to-${toDate}.${format.toLowerCase()}`;
      const filename = extractFilenameFromHeaders(
        response.headers as Record<string, unknown>,
        fallbackName
      );
      triggerBlobDownload(response.data, filename);
      return;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  downloadStatementClientSide({
    format,
    ownerName,
    walletId,
    fromDate,
    toDate,
    totals,
    entries,
  });
}
