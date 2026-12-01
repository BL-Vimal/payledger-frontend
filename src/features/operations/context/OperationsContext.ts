import { createContext, useContext } from "react";
import type { OpsTransactionFilters } from "../types/operations.types";

export interface OperationsContextValue {
  version: number;
  bumpVersion: () => void;
  showToast: (message: string) => void;
  openTxnModal: (txnId: string) => void;
  openJournalModal: (journalId: string) => void;
  closeModal: () => void;
  txnFilters: OpsTransactionFilters;
  setTxnFilters: React.Dispatch<React.SetStateAction<OpsTransactionFilters>>;
  selectedKycId: string | null;
  setSelectedKycId: (id: string | null) => void;
  selectedCaseId: string | null;
  setSelectedCaseId: (id: string | null) => void;
  settingsTab: "tiers" | "rules";
  setSettingsTab: (tab: "tiers" | "rules") => void;
}

export const OperationsContext = createContext<
  OperationsContextValue | undefined
>(undefined);

export function useOperations(): OperationsContextValue {
  const ctx = useContext(OperationsContext);
  if (!ctx) {
    throw new Error("useOperations must be used within OperationsProvider");
  }
  return ctx;
}
