import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  fetchTransactionJournal,
  fetchWalletDashboard,
} from "../api/wallet.api";
import type {
  JournalEntrySummary,
  WalletDataResult,
  WalletSummary,
  WalletTransaction,
} from "../types/wallet.types";

export const WALLET_QUERY_KEYS = {
  all: ["wallet"] as const,
  dashboard: (userId: string, limit: number) =>
    ["wallet", "dashboard", userId, limit] as const,
  journal: (userId: string, journalId: string) =>
    ["wallet", "journal", userId, journalId] as const,
};

export interface UseWalletReturn {
  wallet: WalletSummary | undefined;
  transactions: WalletTransaction[];
  isFallbackData: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  error: ApiError | null;
  refreshWallet: () => Promise<void>;
}

/**
 * Loads the customer's wallet balance, limits, status, and recent transactions.
 */
export function useWallet(recentLimit = 7): UseWalletReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? "guest";

  const query = useQuery<WalletDataResult, ApiError>({
    queryKey: WALLET_QUERY_KEYS.dashboard(userId, recentLimit),
    queryFn: () => fetchWalletDashboard(recentLimit),
    staleTime: 30_000,
    retry: 1,
  });

  const refreshWallet = async () => {
    await queryClient.invalidateQueries({
      queryKey: WALLET_QUERY_KEYS.all,
    });
  };

  return {
    wallet: query.data?.summary,
    transactions: query.data?.transactions ?? [],
    isFallbackData: query.data?.isFallbackData ?? false,
    isLoading: query.isLoading,
    isRefreshing: query.isFetching && !query.isLoading,
    isError: query.isError,
    error: query.error ?? null,
    refreshWallet,
  };
}

/**
 * Fetches a double-entry journal on demand when not already embedded on the transaction.
 */
export function useTransactionJournal(
  journalId: string | null | undefined,
  initialJournal?: JournalEntrySummary | null
) {
  const { user } = useAuth();
  const userId = user?.id ?? "guest";

  return useQuery<JournalEntrySummary, ApiError>({
    queryKey: WALLET_QUERY_KEYS.journal(userId, journalId ?? ""),
    queryFn: () => fetchTransactionJournal(journalId!),
    enabled: Boolean(journalId) && !initialJournal,
    initialData: initialJournal ?? undefined,
    staleTime: Infinity, // Posted journals are immutable (SRS ML-03)
  });
}
