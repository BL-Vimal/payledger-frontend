import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  directDownloadStatement,
  downloadStatementExportById,
  fetchAllTransactions,
  fetchStatementEntries,
  fetchStatementExportById,
  fetchStatementExports,
  generateStatementExport,
} from "../api/wallet.api";
import { useWallet, WALLET_QUERY_KEYS } from "./useWallet";
import type {
  StatementEntriesResponse,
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
  exportErrorMsg: string | null;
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
  handleDirectDownload: (format: StatementExportFormat) => Promise<void>;
  handleDownloadRecord: (record: StatementExportRecord) => Promise<void>;
  handleRefreshExportStatus: (id: string) => Promise<void>;
}

/**
 * Integrates the 6 backend Statements endpoints (`/api/v1/statements*`)
 * with automatic offline/404 local ledger calculation & PDF/CSV fallback.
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
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportErrorMsg, setExportErrorMsg] = useState<string | null>(null);

  const {
    wallet,
    isLoading: isWalletLoading,
    isRefreshing: isWalletRefreshing,
    isError: isWalletError,
    error: walletError,
    refreshWallet,
  } = useWallet(1);

  const backendEntriesQuery = useQuery<StatementEntriesResponse, ApiError>({
    queryKey: [
      "wallet",
      "statements",
      "entries",
      userId,
      fromDate,
      toDate,
      typeFilter,
      directionFilter,
      sortOrder,
      page,
      pageSize,
    ] as const,
    queryFn: () =>
      fetchStatementEntries({
        fromDate,
        toDate,
        typeFilter,
        directionFilter,
        sortOrder,
        page,
        pageSize,
      }),
    staleTime: 20_000,
    retry: 1,
  });

  const useLocalEntries =
    Boolean(backendEntriesQuery.data) && !backendEntriesQuery.data?.fromBackend;

  const fallbackTxnsQuery = useQuery<WalletTransaction[], ApiError>({
    queryKey: ["wallet", "transactions", "all", userId] as const,
    queryFn: fetchAllTransactions,
    enabled: useLocalEntries,
    staleTime: 30_000,
    retry: 1,
  });

  const exportsQuery = useQuery<StatementExportRecord[], ApiError>({
    queryKey: ["wallet", "statements", "exports", userId] as const,
    queryFn: () => fetchStatementExports(0, 20),
    staleTime: 15_000,
    retry: 1,
    refetchInterval: (query) => {
      const list = query.state.data ?? [];
      const hasInFlight = list.some(
        (item) => item.status === "Pending" || item.status === "Processing"
      );
      return hasInFlight ? 3000 : false;
    },
  });

  const localComputed = useMemo(() => {
    const allTxns = fallbackTxnsQuery.data ?? [];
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
    const periodEntries: StatementEntry[] = inPeriod.map((tx) => {
      running += tx.direction === "CREDIT" ? tx.amountPaise : -tx.amountPaise;
      return {
        transaction: tx,
        runningBalancePaise: running,
      };
    });

    const filtered = periodEntries.filter(({ transaction: tx }) => {
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (directionFilter !== "ALL" && tx.direction !== directionFilter) {
        return false;
      }
      return true;
    });

    const ordered = sortOrder === "NEWEST" ? [...filtered].reverse() : filtered;

    return {
      totals: {
        openingBalancePaise,
        totalCreditsPaise,
        totalDebitsPaise,
        closingBalancePaise,
      },
      allFilteredEntries: ordered,
    };
  }, [
    fallbackTxnsQuery.data,
    wallet?.ledgerBalancePaise,
    fromDate,
    toDate,
    typeFilter,
    directionFilter,
    sortOrder,
  ]);

  const isUsingBackend = Boolean(backendEntriesQuery.data?.fromBackend);
  const totals = isUsingBackend
    ? backendEntriesQuery.data!.totals
    : localComputed.totals;
  const filteredCount = isUsingBackend
    ? backendEntriesQuery.data!.totalElements
    : localComputed.allFilteredEntries.length;
  const totalPages = isUsingBackend
    ? Math.max(1, backendEntriesQuery.data!.totalPages)
    : Math.max(1, Math.ceil(localComputed.allFilteredEntries.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const visibleEntries = useMemo(() => {
    if (isUsingBackend) {
      return backendEntriesQuery.data!.entries;
    }
    const start = (safePage - 1) * pageSize;
    return localComputed.allFilteredEntries.slice(start, start + pageSize);
  }, [
    isUsingBackend,
    backendEntriesQuery.data,
    localComputed.allFilteredEntries,
    safePage,
    pageSize,
  ]);

  const generateMutation = useMutation<
    StatementExportRecord,
    ApiError,
    StatementExportFormat
  >({
    mutationFn: (format) =>
      generateStatementExport({
        fromDate,
        toDate,
        format,
        typeFilter,
        directionFilter,
        ownerName: wallet?.ownerName ?? user?.name ?? "Customer",
        walletId: wallet?.walletId ?? "WALLET",
        totals,
        entries: isUsingBackend
          ? visibleEntries
          : localComputed.allFilteredEntries,
      }),
    onSuccess: async (created, format) => {
      setExportErrorMsg(null);
      setStatusMsg(
        created.status === "Ready"
          ? `Generated ${format} statement ${created.id}.`
          : `Statement ${created.id} requested (${created.status}). Checking status…`
      );
      await queryClient.invalidateQueries({
        queryKey: ["wallet", "statements", "exports", userId],
      });
    },
    onError: (err) => {
      setStatusMsg(null);
      setExportErrorMsg(err.message || "Could not generate statement export.");
    },
  });

  const setFromDate = (next: string) => {
    setFromDateState(next);
    setPageState(1);
    setStatusMsg(null);
    setExportErrorMsg(null);
  };

  const setToDate = (next: string) => {
    setToDateState(next);
    setPageState(1);
    setStatusMsg(null);
    setExportErrorMsg(null);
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
    setExportErrorMsg(null);
  };

  const refreshStatement = async () => {
    setStatusMsg(null);
    setExportErrorMsg(null);
    await Promise.all([
      refreshWallet(),
      queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all }),
    ]);
  };

  const handleGenerateExport = async (format: StatementExportFormat) => {
    setStatusMsg(null);
    setExportErrorMsg(null);
    await generateMutation.mutateAsync(format);
  };

  const handleDirectDownload = async (format: StatementExportFormat) => {
    setIsDownloading(true);
    setStatusMsg(null);
    setExportErrorMsg(null);
    try {
      await directDownloadStatement({
        fromDate,
        toDate,
        format,
        typeFilter,
        directionFilter,
        ownerName: wallet?.ownerName ?? user?.name ?? "Customer",
        walletId: wallet?.walletId ?? "WALLET",
        totals,
        entries: isUsingBackend
          ? visibleEntries
          : localComputed.allFilteredEntries,
      });
      setStatusMsg(`Downloaded ${format} statement directly.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setExportErrorMsg(apiErr.message || `Could not download ${format} statement.`);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadRecord = async (record: StatementExportRecord) => {
    setIsDownloading(true);
    setExportErrorMsg(null);
    try {
      await downloadStatementExportById({
        record,
        fallbackOwnerName: wallet?.ownerName ?? user?.name ?? "Customer",
        fallbackWalletId: wallet?.walletId ?? "WALLET",
        fallbackTotals: totals,
        fallbackEntries: isUsingBackend
          ? visibleEntries
          : localComputed.allFilteredEntries,
      });
    } catch (err) {
      const apiErr = err as ApiError;
      setExportErrorMsg(
        apiErr.message || `Could not download statement ${record.id}.`
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRefreshExportStatus = async (id: string) => {
    setExportErrorMsg(null);
    try {
      const updated = await fetchStatementExportById(id);
      queryClient.setQueryData<StatementExportRecord[]>(
        ["wallet", "statements", "exports", userId],
        (prev) =>
          (prev ?? []).map((item) => (item.id === updated.id ? updated : item))
      );
      setStatusMsg(`Statement ${updated.id} status: ${updated.status}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setExportErrorMsg(
        apiErr.message || `Could not check status for ${id}.`
      );
    }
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
    filteredCount,
    entries: visibleEntries,
    totals,
    exportsHistory: exportsQuery.data ?? [],
    isLoading:
      isWalletLoading ||
      backendEntriesQuery.isLoading ||
      (useLocalEntries && fallbackTxnsQuery.isLoading),
    isRefreshing:
      isWalletRefreshing ||
      backendEntriesQuery.isFetching ||
      exportsQuery.isFetching ||
      (useLocalEntries && fallbackTxnsQuery.isFetching),
    isExporting: generateMutation.isPending || isDownloading,
    isError:
      isWalletError ||
      backendEntriesQuery.isError ||
      (useLocalEntries && fallbackTxnsQuery.isError),
    error:
      walletError ??
      backendEntriesQuery.error ??
      fallbackTxnsQuery.error ??
      null,
    statusMsg,
    exportErrorMsg,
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
    handleRefreshExportStatus,
  };
}
