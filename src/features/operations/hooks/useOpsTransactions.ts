import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { fetchAdminTransactions } from "../api/operations.api";
import type { OpsTxnRow } from "../components/opsTxnColumns";
import type { OpsTransactionFilters } from "../types/operations.types";

const EMPTY_ROWS: OpsTxnRow[] = [];

export const OPS_TRANSACTIONS_QUERY_KEYS = {
  all: ["ops", "admin-transactions"] as const,
  list: (version: number) => ["ops", "admin-transactions", version] as const,
};

export interface UseOpsTransactionsReturn {
  allTransactions: OpsTxnRow[];
  transactions: OpsTxnRow[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: ApiError | null;
  refetch: () => Promise<unknown>;
}

/**
 * Loads operations transactions from the backend and applies search, type,
 * and status filters.
 */
export function useOpsTransactions(
  filters: OpsTransactionFilters,
  version: number
): UseOpsTransactionsReturn {
  const query = useQuery<OpsTxnRow[], ApiError>({
    queryKey: OPS_TRANSACTIONS_QUERY_KEYS.list(version),
    queryFn: fetchAdminTransactions,
    staleTime: 15_000,
    retry: 1,
  });

  const allTransactions = query.data ?? EMPTY_ROWS;

  const transactions = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return allTransactions.filter((r) => {
      if (filters.type && r.type !== filters.type) return false;
      if (filters.status && r.status !== filters.status) return false;
      if (q) {
        const hay = [r.id, r.journal || "", r.from, r.to, r.type, r.status]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allTransactions, filters.q, filters.status, filters.type]);

  return {
    allTransactions,
    transactions,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error ?? null,
    refetch: () => query.refetch(),
  };
}
