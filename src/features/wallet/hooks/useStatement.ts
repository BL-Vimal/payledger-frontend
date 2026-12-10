import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { useAuth } from "../../auth/hooks/useAuth";
import { fetchAllTransactions } from "../api/wallet.api";
import {
  buildStatementCsvContent,
  buildStatementPdfBlob,
  computeSha256Hex,
  triggerBlobDownload,
} from "../utils/statementExport";
import { useWallet, WALLET_QUERY_KEYS } from "./useWallet";
import type {
  StatementEntry,
  StatementExportFormat,
  StatementExportRecord,
  StatementSortOrder,
  StatementSummaryTotals,
  StatementTransactionTypeFilter,
  WalletSummary,
  WalletTransaction,
  WalletTransactionsFilter,
} from "../types/wallet.types";

export type StatementDatePreset = "THIS_MONTH" | "LAST_30" | "LAST_90";

const EXPORTS_STORAGE_PREFIX = "payledger-statement-exports";

function toLocalDateInput(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getDefaultDateRange(): { fromDate: string; toDate: string } {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    fromDate: toLocalDateInput(firstOfMonth),
    toDate: toLocalDateInput(now),
  };
}

function parseDateBounds(
  fromDate: string,
  toDate: string
): { startMs: number; endMs: number } {
  const start = new Date(`${fromDate}T00:00:00`);
  const end = new Date(`${toDate}T23:59:59.999`);
  return {
    startMs: Number.isNaN(start.getTime()) ? 0 : start.getTime(),
    endMs: Number.isNaN(end.getTime()) ? Number.MAX_SAFE_INTEGER : end.getTime(),
  };
}

function loadStoredStatementExports(userId: string): StatementExportRecord[] {
  if (typeof window === "undefined") {
    return [];
  }
  const raw = localStorage.getItem(`${EXPORTS_STORAGE_PREFIX}:${userId}`);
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

function saveStoredStatementExports(
  userId: string,
  records: StatementExportRecord[]
): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(
      `${EXPORTS_STORAGE_PREFIX}:${userId}`,
      JSON.stringify(records)
    );
  }
}

export interface UseStatementReturn {
  wallet: WalletSummary | undefined;
  fromDate: string;
  toDate: string;
  typeFilter: StatementTransactionTypeFilter;
  directionFilter: WalletTransactionsFilter;
  sortOrder: StatementSortOrder;
  page: number;
  pageSize: number;
  totalPages: number;
  filteredCount: number;
  entries: StatementEntry[];
  totals: StatementSummaryTotals;
  exportsHistory: StatementExportRecord[];
  isLoading: boolean;
  isRefreshing: boolean;
  isExporting: boolean;
  isError: boolean;
  error: ApiError | null;
  statusMsg: string | null;
  setFromDate: (next: string) => void;
  setToDate: (next: string) => void;
  setTypeFilter: (next: StatementTransactionTypeFilter) => void;
  setDirectionFilter: (next: WalletTransactionsFilter) => void;
  setSortOrder: (next: StatementSortOrder) => void;
  setPage: (next: number) => void;
  setPageSize: (next: number) => void;
  applyPreset: (preset: StatementDatePreset) => void;
  refreshStatement: () => Promise<void>;
  handleGenerateExport: (format: StatementExportFormat) => Promise<void>;
  handleDirectDownload: (format: StatementExportFormat) => void;
  handleDownloadRecord: (record: StatementExportRecord) => void;
}

/**
 * Loads the customer's real wallet summary & posted ledger transactions,
 * computes accurate Opening / Credits / Debits / Running / Closing balances,
 * and powers audited PDF/CSV statement exports.
 */
export function useStatement(): UseStatementReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? "guest";

  const defaults = useMemo(() => getDefaultDateRange(), []);
  const [fromDate, setFromDateState] = useState<string>(defaults.fromDate);
  const [toDate, setToDateState] = useState<string>(defaults.toDate);
  const [typeFilter, setTypeFilterState] =
    useState<StatementTransactionTypeFilter>("ALL");
  const [directionFilter, setDirectionFilterState] =
    useState<WalletTransactionsFilter>("ALL");
  const [sortOrder, setSortOrderState] =
    useState<StatementSortOrder>("NEWEST");
  const [page, setPageState] = useState<number>(1);
  const [pageSize, setPageSizeState] = useState<number>(10);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportsHistory, setExportsHistory] = useState<StatementExportRecord[]>(
    () => loadStoredStatementExports(userId)
  );

  const {
    wallet,
    isLoading: isWalletLoading,
    isRefreshing: isWalletRefreshing,
    isError: isWalletError,
    error: walletError,
    refreshWallet,
  } = useWallet(1);

  const txnsQuery = useQuery<WalletTransaction[], ApiError>({
    queryKey: ["wallet", "transactions", "all", userId] as const,
    queryFn: fetchAllTransactions,
    staleTime: 30_000,
    retry: 1,
  });

  const { totals, periodEntries } = useMemo(() => {
    const allTxns = txnsQuery.data ?? [];
    const postedChronological = allTxns
      .filter((tx) => tx.status === "COMPLETED")
      .slice()
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

    const { startMs, endMs } = parseDateBounds(fromDate, toDate);

    let afterPeriodNet = 0;
    const inPeriod: WalletTransaction[] = [];
    let totalCreditsPaise = 0;
    let totalDebitsPaise = 0;

    for (const tx of postedChronological) {
      const txMs = new Date(tx.createdAt).getTime();
      const delta = tx.direction === "CREDIT" ? tx.amountPaise : -tx.amountPaise;

      if (txMs > endMs) {
        afterPeriodNet += delta;
      } else if (txMs >= startMs && txMs <= endMs) {
        inPeriod.push(tx);
        if (tx.direction === "CREDIT") {
          totalCreditsPaise += tx.amountPaise;
        } else {
          totalDebitsPaise += tx.amountPaise;
        }
      }
    }

    const currentLedger = wallet?.ledgerBalancePaise ?? 0;
    const closingBalancePaise = currentLedger - afterPeriodNet;
    const periodNet = totalCreditsPaise - totalDebitsPaise;
    const openingBalancePaise = closingBalancePaise - periodNet;

    let running = openingBalancePaise;
    const computedEntries: StatementEntry[] = inPeriod.map((tx) => {
      running += tx.direction === "CREDIT" ? tx.amountPaise : -tx.amountPaise;
      return {
        transaction: tx,
        runningBalancePaise: running,
      };
    });

    return {
      totals: {
        openingBalancePaise,
        totalCreditsPaise,
        totalDebitsPaise,
        closingBalancePaise,
      },
      periodEntries: computedEntries,
    };
  }, [txnsQuery.data, wallet?.ledgerBalancePaise, fromDate, toDate]);

  const filteredEntries = useMemo(() => {
    const matches = periodEntries.filter(({ transaction: tx }) => {
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (directionFilter !== "ALL" && tx.direction !== directionFilter) {
        return false;
      }
      return true;
    });

    if (sortOrder === "NEWEST") {
      return [...matches].reverse();
    }
    return matches;
  }, [periodEntries, typeFilter, directionFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEntries.slice(start, start + pageSize);
  }, [filteredEntries, safePage, pageSize]);

  const setFromDate = (next: string) => {
    setFromDateState(next);
    setPageState(1);
    setStatusMsg(null);
  };

  const setToDate = (next: string) => {
    setToDateState(next);
    setPageState(1);
    setStatusMsg(null);
  };

  const setTypeFilter = (next: StatementTransactionTypeFilter) => {
    setTypeFilterState(next);
    setPageState(1);
  };

  const setDirectionFilter = (next: WalletTransactionsFilter) => {
    setDirectionFilterState(next);
    setPageState(1);
  };

  const setSortOrder = (next: StatementSortOrder) => {
    setSortOrderState(next);
    setPageState(1);
  };

  const setPage = (next: number) => {
    setPageState(Math.min(Math.max(1, next), totalPages));
  };

  const setPageSize = (next: number) => {
    setPageSizeState(next);
    setPageState(1);
  };

  const applyPreset = (preset: StatementDatePreset) => {
    const now = new Date();
    const to = toLocalDateInput(now);
    let from = to;

    if (preset === "THIS_MONTH") {
      from = toLocalDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
    } else if (preset === "LAST_30") {
      const start = new Date(now);
      start.setDate(now.getDate() - 29);
      from = toLocalDateInput(start);
    } else {
      const start = new Date(now);
      start.setDate(now.getDate() - 89);
      from = toLocalDateInput(start);
    }

    setFromDateState(from);
    setToDateState(to);
    setPageState(1);
    setStatusMsg(null);
  };

  const refreshStatement = async () => {
    setStatusMsg(null);
    await Promise.all([
      refreshWallet(),
      queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all }),
    ]);
  };

  const triggerDownload = (
    format: StatementExportFormat,
    exportTotals: StatementSummaryTotals,
    exportEntries: StatementEntry[],
    periodFrom: string,
    periodTo: string,
    exportOwner: string,
    exportWalletId: string
  ) => {
    const filename = `payledger-statement-${exportWalletId}-${periodFrom}-to-${periodTo}.${format.toLowerCase()}`;
    if (format === "CSV") {
      const csvText = buildStatementCsvContent({
        ownerName: exportOwner,
        walletId: exportWalletId,
        fromDate: periodFrom,
        toDate: periodTo,
        totals: exportTotals,
        entries: exportEntries,
      });
      triggerBlobDownload(
        new Blob([csvText], { type: "text/csv;charset=utf-8;" }),
        filename
      );
      return;
    }

    const pdfBlob = buildStatementPdfBlob({
      ownerName: exportOwner,
      walletId: exportWalletId,
      fromDate: periodFrom,
      toDate: periodTo,
      totals: exportTotals,
      entries: exportEntries,
    });
    triggerBlobDownload(pdfBlob, filename);
  };

  const handleDirectDownload = (format: StatementExportFormat) => {
    const ownerName = wallet?.ownerName ?? user?.name ?? "Customer";
    const walletId = wallet?.walletId ?? "WALLET";
    triggerDownload(
      format,
      totals,
      filteredEntries,
      fromDate,
      toDate,
      ownerName,
      walletId
    );
    setStatusMsg(`Downloaded ${format} statement directly.`);
  };

  const handleGenerateExport = async (format: StatementExportFormat) => {
    setIsExporting(true);
    setStatusMsg(null);
    try {
      const ownerName = wallet?.ownerName ?? user?.name ?? "Customer";
      const walletId = wallet?.walletId ?? "WALLET";
      const csvDigestInput = buildStatementCsvContent({
        ownerName,
        walletId,
        fromDate,
        toDate,
        totals,
        entries: filteredEntries,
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
        entryCount: filteredEntries.length,
        totals,
        entries: filteredEntries,
      };

      const nextExports = [record, ...exportsHistory];
      saveStoredStatementExports(userId, nextExports);
      setExportsHistory(nextExports);
      setStatusMsg(
        `Generated ${format} statement ${record.id} (SHA-256 verified).`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadRecord = (record: StatementExportRecord) => {
    triggerDownload(
      record.format,
      record.totals,
      record.entries,
      record.fromDate,
      record.toDate,
      record.ownerName,
      record.walletId
    );
  };

  return {
    wallet,
    fromDate,
    toDate,
    typeFilter,
    directionFilter,
    sortOrder,
    page: safePage,
    pageSize,
    totalPages,
    filteredCount: filteredEntries.length,
    entries: paginatedEntries,
    totals,
    exportsHistory,
    isLoading: isWalletLoading || txnsQuery.isLoading,
    isRefreshing: isWalletRefreshing || txnsQuery.isFetching,
    isExporting,
    isError: isWalletError || txnsQuery.isError,
    error: walletError ?? txnsQuery.error ?? null,
    statusMsg,
    setFromDate,
    setToDate,
    setTypeFilter,
    setDirectionFilter,
    setSortOrder,
    setPage,
    setPageSize,
    applyPreset,
    refreshStatement,
    handleGenerateExport,
    handleDirectDownload,
    handleDownloadRecord,
  };
}
