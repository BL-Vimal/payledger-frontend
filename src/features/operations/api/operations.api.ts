import axios from "axios";
import axiosInstance from "../../../infrastructure/api/axiosInstance";
import { handleApiError } from "../../../shared/utils/handleApiError";
import type { OpsTxnRow } from "../components/opsTxnColumns";
import { ENGINE_NOW } from "../utils/formatters";

function normalizeOpsTxnType(rawType: unknown): string {
  const val = String(rawType ?? "").trim();
  const upper = val.toUpperCase();
  if (upper === "TOPUP" || upper === "TOP_UP" || upper === "TOP-UP") {
    return "Top-up";
  }
  if (upper === "P2P" || upper === "P2P_TRANSFER") {
    return "P2P";
  }
  if (upper === "MERCHANT" || upper === "MERCHANT_PAYMENT") {
    return "Merchant";
  }
  if (upper === "REFUND" || upper === "MERCHANT_REFUND") {
    return "Refund";
  }
  if (upper === "SETTLEMENT" || upper === "GATEWAY_SETTLEMENT") {
    return "Settlement";
  }
  return val || "P2P";
}

function normalizeOpsTxnStatus(rawStatus: unknown): string {
  const val = String(rawStatus ?? "").trim();
  const upper = val.toUpperCase();
  if (upper === "COMPLETED" || upper === "SUCCESS") return "Completed";
  if (upper === "FAILED" || upper === "ERROR") return "Failed";
  if (upper === "UNDER_REVIEW" || upper === "UNDER REVIEW") {
    return "Under review";
  }
  if (upper === "HELD" || upper === "ON_HOLD") return "Held";
  if (upper === "INITIATED" || upper === "PENDING") return "Initiated";
  if (upper === "REVERSED") return "Reversed";
  return val || "Completed";
}

function computeMinutesAgo(rawTime: unknown): number {
  if (typeof rawTime === "number" && Number.isFinite(rawTime)) {
    // Values > 1_000_000_000 are epoch ms or seconds
    if (rawTime > 1_000_000_000_000) {
      return Math.max(0, (ENGINE_NOW.getTime() - rawTime) / 60000);
    }
    if (rawTime > 1_000_000_000) {
      return Math.max(0, (ENGINE_NOW.getTime() - rawTime * 1000) / 60000);
    }
    return Math.max(0, rawTime);
  }
  if (typeof rawTime === "string" && rawTime.trim()) {
    const parsed = new Date(rawTime).getTime();
    if (!Number.isNaN(parsed)) {
      return Math.max(0, (ENGINE_NOW.getTime() - parsed) / 60000);
    }
  }
  return 0;
}

function firstNonEmptyString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return "";
}

function normalizeAdminTransactionRow(raw: unknown): OpsTxnRow {
  const item =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};

  const type = normalizeOpsTxnType(item.type ?? item.transactionType);
  const status = normalizeOpsTxnStatus(item.status);
  const id = firstNonEmptyString(
    item.id,
    item.transactionId,
    item.txnId,
    item.referenceId
  );

  const fromLabel =
    firstNonEmptyString(
      item.fromName,
      item.fromAccountName,
      item.senderName,
      item.fromUserName,
      item.from,
      item.fromAccountId,
      item.fromAcc
    ) || (type === "Top-up" ? "Gateway" : "—");

  const toLabel =
    firstNonEmptyString(
      item.toName,
      item.toAccountName,
      item.recipientName,
      item.counterpartyName,
      item.merchantName,
      item.toUserName,
      item.to,
      item.toAccountId,
      item.toAcc
    ) || "—";

  const rawPaise =
    typeof item.amountPaise === "number"
      ? item.amountPaise
      : typeof item.amount === "number"
        ? item.amount
        : Number(item.amountPaise ?? item.amount ?? 0);

  const reason = firstNonEmptyString(
    item.failReasonMessage,
    item.failReasonCode,
    item.failureReason,
    item.reason
  );

  const journal = firstNonEmptyString(
    item.journalNumber,
    item.journalId,
    item.journal
  );

  return {
    id: id || "TXN",
    at: computeMinutesAgo(
      item.date ?? item.createdAt ?? item.postedAt ?? item.timestamp ?? item.at
    ),
    type,
    from: fromLabel,
    to: toLabel,
    amount: Number.isFinite(rawPaise) ? rawPaise : 0,
    status,
    reason: reason || null,
    journal: journal || undefined,
  };
}

/**
 * {@code GET /api/v1/admin/transactions} — Fetches operations transactions
 * strictly from the backend with no frontend dummy data fallback.
 */
export async function fetchAdminTransactions(): Promise<OpsTxnRow[]> {
  try {
    const response = await axiosInstance.get<unknown>("/admin/transactions", {
      params: { size: 200 },
    });
    const data = response.data;
    let rawList: unknown[] = [];

    if (Array.isArray(data)) {
      rawList = data;
    } else if (typeof data === "object" && data !== null) {
      const obj = data as Record<string, unknown>;
      const candidate =
        obj.content ?? obj.items ?? obj.transactions ?? obj.data;
      if (Array.isArray(candidate)) {
        rawList = candidate;
      }
    }

    return rawList.map(normalizeAdminTransactionRow);
  } catch (error) {
    if (axios.isAxiosError(error) && !error.response) {
      throw {
        message:
          "Backend server is unavailable. Transactions can only be loaded from the backend.",
        statusCode: 503,
      };
    }
    throw handleApiError(error);
  }
}
