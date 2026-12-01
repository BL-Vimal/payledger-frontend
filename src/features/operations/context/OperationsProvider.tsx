import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { JMAP, TMAP } from "../data/mockLedgerEngine";
import type { OpsTransactionFilters } from "../types/operations.types";
import { OperationsContext } from "./OperationsContext";
import TransactionModal from "../components/TransactionModal";
import JournalModal from "../components/JournalModal";

interface OperationsProviderProps {
  children: ReactNode;
}

type ModalState =
  | { kind: "txn"; id: string }
  | { kind: "journal"; id: string }
  | null;

export function OperationsProvider({ children }: OperationsProviderProps) {
  const [version, setVersion] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [txnFilters, setTxnFilters] = useState<OpsTransactionFilters>({
    q: "",
    type: "",
    status: "",
  });
  const [selectedKycId, setSelectedKycId] = useState<string | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState<"tiers" | "rules">("tiers");
  const toastTimerRef = useRef<number | null>(null);

  const bumpVersion = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 4200);
  }, []);

  const openTxnModal = useCallback((txnId: string) => {
    if (TMAP[txnId]) {
      setModal({ kind: "txn", id: txnId });
    }
  }, []);

  const openJournalModal = useCallback(
    (journalId: string) => {
      const normalized = journalId.trim().toUpperCase();
      if (JMAP[normalized]) {
        setModal({ kind: "journal", id: normalized });
      } else {
        showToast("No journal with that id.");
      }
    },
    [showToast]
  );

  const closeModal = useCallback(() => {
    setModal(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  return (
    <OperationsContext.Provider
      value={{
        version,
        bumpVersion,
        showToast,
        openTxnModal,
        openJournalModal,
        closeModal,
        txnFilters,
        setTxnFilters,
        selectedKycId,
        setSelectedKycId,
        selectedCaseId,
        setSelectedCaseId,
        settingsTab,
        setSettingsTab,
      }}
    >
      {children}

      {toastMsg && (
        <div className="ops-toast" role="status">
          {toastMsg}
        </div>
      )}

      {modal?.kind === "txn" && (
        <TransactionModal txnId={modal.id} onClose={closeModal} />
      )}
      {modal?.kind === "journal" && (
        <JournalModal journalId={modal.id} onClose={closeModal} />
      )}
    </OperationsContext.Provider>
  );
}

export default OperationsProvider;
