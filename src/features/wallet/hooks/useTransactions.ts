import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { useAuth } from "../../auth/hooks/useAuth";
import { fetchAllTransactions } from "../api/wallet.api";
import { useWallet, WALLET_QUERY_KEYS } from "./useWallet";
import type {
  WalletTransaction,
  WalletTransactionsFilter,
} from "../types/wallet.types";

const DEFAULT_PAGE_SIZE = 25;

export interface UseTransactionsReturn {
  ownerName: string;
  filter: WalletTransactionsFilter;
  setFilter: (nextFilter: WalletTransactionsFilter) => void;
  page: number;
  setPage: (nextPage: number) => void;
  totalPages: number;
  pageSize: number;
  setPageSize: (nextPageSize: number) => void;
  filteredCount: number;
  transactions: WalletTransaction[];
  counts: Record<WalletTransactionsFilter, number>;
  isLoading: boolean;
  isError: boolean;
  error: ApiError | null;
  refreshTransactions: () => Promise<void>;
}

/**
 * Loads the customer's full transaction list with direction filtering
 * (All, Money in, Money out) and pagination.
 */
export function useTransactions(
  initialPageSize = DEFAULT_PAGE_SIZE
): UseTransactionsReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { wallet } = useWallet();
  const userId = user?.id ?? "guest";

  const [filter, setFilterState] = useState<WalletTransactionsFilter>("ALL");
  const [page, setPageState] = useState<number>(1);
  const [pageSize, setPageSizeState] = useState<number>(initialPageSize);

  const query = useQuery<WalletTransaction[], ApiError>({
    queryKey: ["wallet", "transactions", "all", userId] as const,
    queryFn: fetchAllTransactions,
    staleTime: 30_000,
    retry: 1,
  });

  const allTransactions = useMemo(() => query.data ?? [], [query.data]);

  const counts = useMemo<Record<WalletTransactionsFilter, number>>(() => {
    let credit = 0;
    let debit = 0;
    for (const tx of allTransactions) {
      if (tx.direction === "CREDIT") credit += 1;
      else debit += 1;
    }
    return {
      ALL: allTransactions.length,
      CREDIT: credit,
      DEBIT: debit,
    };
  }, [allTransactions]);

  const filteredTransactions = useMemo(() => {
    if (filter === "ALL") {
      return allTransactions;
    }
    return allTransactions.filter((tx) => tx.direction === filter);
  }, [allTransactions, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / pageSize)
  );
  const safePage = Math.min(Math.max(1, page), totalPages);

  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, safePage, pageSize]);

  const setFilter = (nextFilter: WalletTransactionsFilter) => {
    setFilterState(nextFilter);
    setPageState(1);
  };

  const setPage = (nextPage: number) => {
    setPageState(Math.min(Math.max(1, nextPage), totalPages));
  };

  const setPageSize = (nextPageSize: number) => {
    setPageSizeState(nextPageSize);
    setPageState(1);
  };

  const refreshTransactions = async () => {
    await queryClient.invalidateQueries({
      queryKey: WALLET_QUERY_KEYS.all,
    });
  };

  return {
    ownerName: wallet?.ownerName ?? user?.name ?? "Customer",
    filter,
    setFilter,
    page: safePage,
    setPage,
    totalPages,
    pageSize,
    setPageSize,
    filteredCount: filteredTransactions.length,
    transactions: paginatedTransactions,
    counts,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refreshTransactions,
  };
}
