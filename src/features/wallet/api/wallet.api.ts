import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import {
  formatInr,
  type JournalEntrySummary,
  type JournalPostingLine,
  type MerchantPayee,
  type P2pRecipient,
  type PayMerchantPayload,
  type PayMerchantResult,
  type SagaStep,
  type SendMoneyPayload,
  type SendMoneyResult,
  type WalletDataResult,
  type WalletSummary,
  type WalletTransaction,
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
      tier: "FULL",
      tierLabel: "Full KYC",
      status: "ACTIVE",
      kycStatus: "APPROVED",
      availableBalancePaise: 0,
      ledgerBalancePaise: 0,
      heldAmountPaise: 0,
      limits: {
        balanceCapPaise: 20_000_000, // ₹2,00,000
        monthlyLoadLimitPaise: 20_000_000, // ₹2,00,000
        monthlyLoadedPaise: 0,
        p2pDailyLimitPaise: 5_000_000, // ₹50,000
        p2pSentTodayPaise: 0,
        txnCountDailyLimit: 20,
        txnCountToday: 0,
        p2pAllowed: true,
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

function getScopedWalletKeyForUser(
  userId: string,
  isDemoRohan: boolean
): string {
  return isDemoRohan ? STORAGE_WALLET_KEY : `${STORAGE_WALLET_KEY}:${userId}`;
}

function getScopedTxnsKeyForUser(
  userId: string,
  isDemoRohan: boolean
): string {
  return isDemoRohan ? STORAGE_TXNS_KEY : `${STORAGE_TXNS_KEY}:${userId}`;
}

function getScopedWalletKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedWalletKeyForUser(userId, isDemoRohan);
}

function getScopedTxnsKey(): string {
  const { userId, isDemoRohan } = getActiveAuthIdentity();
  return getScopedTxnsKeyForUser(userId, isDemoRohan);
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

  // Offline / Mock mode: Accumulate amount to existing balance
  const currentWallet = getStoredMockWallet();
  const currentTxns = getStoredMockTransactions();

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

export async function fetchWalletSummary(): Promise<WalletSummary> {
  if (USE_MOCK_DATA) {
    return getStoredMockWallet();
  }
  try {
    const response = await axiosInstance.get<WalletSummary>("/wallet");
    return response.data;
  } catch (error) {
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
    return Array.isArray(data) ? data : data.items ?? [];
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
    return Array.isArray(data) ? data : data.items ?? [];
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
      summary: getStoredMockWallet(),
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
    const transactions = Array.isArray(rawTxns)
      ? rawTxns
      : rawTxns.items ?? [];

    return {
      summary: summaryRes.data,
      transactions,
      isFallbackData: false,
    };
  } catch (error) {
    if (isOfflineNetworkError(error)) {
      return {
        summary: getStoredMockWallet(),
        transactions: getStoredMockTransactions().slice(0, limit),
        isFallbackData: true,
      };
    }
    throw handleApiError(error);
  }
}

export async function getP2pRecipients(): Promise<P2pRecipient[]> {
  const { userId } = getActiveAuthIdentity();
  const recipients: P2pRecipient[] = [];
  const seenKeys = new Set<string>();
  const currentTxns = getStoredMockTransactions();

  for (const u of readStoredUsersList(KNOWN_USERS_KEY)) {
    const resolvedId = (u.keycloakUserId ?? String(u.id ?? "")).trim();
    const role = (u.role ?? "").toUpperCase();
    if (!resolvedId || resolvedId === userId || role !== "CUSTOMER") {
      continue;
    }

    const normalizedUsername = (u.username ?? "").trim().toLowerCase();
    const idKey = `id:${resolvedId}`;
    const userKey = normalizedUsername ? `user:${normalizedUsername}` : "";
    if (seenKeys.has(idKey) || (userKey && seenKeys.has(userKey))) {
      continue;
    }

    seenKeys.add(idKey);
    if (userKey) {
      seenKeys.add(userKey);
    }

    const displayName = (u.name || u.username || "Customer").trim();
    const walletId = buildWalletIdForUser(resolvedId, resolvedId === "USR-1001");
    const isRecentContact = currentTxns.some(
      (txn) =>
        txn.type === "P2P" &&
        txn.status === "COMPLETED" &&
        (txn.counterpartyName?.trim().toLowerCase() === displayName.toLowerCase() ||
          Boolean(txn.journal?.lines.some((line) => line.accountId === walletId)))
    );

    recipients.push({
      id: resolvedId,
      walletId,
      name: displayName,
      maskedMobile: maskMobileNumber(u.mobile, "98•••••000"),
      tier: "FULL",
      isRecentContact,
    });
  }

  return recipients;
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
        },
        {
          headers: {
            "Idempotency-Key": payload.idempotencyKey,
          },
        }
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  if (payload.pin.trim() !== "1234") {
    throw {
      message: "Incorrect App PIN. Use 1234 in test mode.",
      statusCode: 400,
    };
  }

  const currentWallet = getStoredMockWallet();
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
        },
        {
          headers: {
            "Idempotency-Key": payload.idempotencyKey,
          },
        }
      );
      return response.data;
    } catch (error) {
      if (!isOfflineNetworkError(error)) {
        throw handleApiError(error);
      }
    }
  }

  if (payload.pin.trim() !== "1234") {
    throw {
      message: "Incorrect App PIN. Use 1234 in test mode.",
      statusCode: 400,
    };
  }

  const currentWallet = getStoredMockWallet();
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
