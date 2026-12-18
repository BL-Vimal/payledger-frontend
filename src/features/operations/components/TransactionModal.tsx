import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { OPS_TRANSACTIONS_QUERY_KEYS } from "../hooks/useOpsTransactions";
import type { SagaStepItem } from "../types/operations.types";
import { inr, when } from "../utils/formatters";
import { JournalBreakdownTable } from "./JournalModal";
import type { OpsTxnRow } from "./opsTxnColumns";
import { StatusPill } from "./StatusPill";

export function SagaStepList({ steps }: { steps: SagaStepItem[] }) {
  return (
    <ol className="ops-saga">
      {steps.map((s, idx) => (
        <li key={`${s.n}-${idx}`} className={s.ok}>
          <span className="ic">
            {s.ok === "done"
              ? "✓"
              : s.ok === "fail"
                ? "!"
                : s.ok === "held"
                  ? "‖"
                  : ""}
          </span>
          <div>
            <b>{s.n}</b>
            <span className="d">{s.d || ""}</span>
          </div>
          <span />
        </li>
      ))}
    </ol>
  );
}

export function TransactionModal({
  txnId,
  onClose,
}: {
  txnId: string;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const queryClient = useQueryClient();

  const cachedLists = queryClient.getQueriesData<OpsTxnRow[]>({
    queryKey: OPS_TRANSACTIONS_QUERY_KEYS.all,
  });
  let t: OpsTxnRow | undefined;
  for (const [, list] of cachedLists) {
    const match = list?.find((item) => item.id === txnId);
    if (match) {
      t = match;
      break;
    }
  }

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, [txnId]);

  if (!t) {
    return (
      <div
        className="ops-sheet"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="ops-sheet-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ops-txn-sheet-title"
        >
          <h3 id="ops-txn-sheet-title">{txnId}</h3>
          <p className="muted" style={{ margin: 0 }}>
            Transaction details are not available.
          </p>
          <div>
            <button
              ref={closeBtnRef}
              type="button"
              className="ops-btn"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ops-sheet"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ops-sheet-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ops-txn-sheet-title"
      >
        <h3 id="ops-txn-sheet-title">
          {t.type} · {inr(t.amount)}
        </h3>

        <div className="ops-row" style={{ marginBottom: "4px" }}>
          <StatusPill status={t.status} />
          {t.reason && <span className="ops-st-bad">{t.reason}</span>}
        </div>

        <dl className="ops-sum">
          <dt>Parties</dt>
          <dd>
            {t.from} → {t.to}
          </dd>

          <dt>When</dt>
          <dd>{when(t.at)}</dd>

          <dt>Transaction id</dt>
          <dd className="mono">{t.id}</dd>

          {t.journal && (
            <>
              <dt>Journal id</dt>
              <dd className="mono">{t.journal}</dd>
            </>
          )}
        </dl>

        <div>
          <h4 style={{ margin: "12px 0 8px", fontWeight: 600 }}>Journal</h4>
          {t.journal ? (
            <JournalBreakdownTable journalId={t.journal} />
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              No journal was posted, so no money moved.
            </p>
          )}
        </div>

        <div>
          <button
            ref={closeBtnRef}
            type="button"
            style={{
              background: "var(--primary)",
              color: "var(--primary-ink)",
              border: "1px solid var(--primary)",
              borderRadius: "6px",
              padding: "8px 14px",
              fontWeight: 600,
              fontSize: "13px",
              cursor: "pointer",
            }}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default TransactionModal;
