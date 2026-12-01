import { useEffect, useRef } from "react";
import { accName, REASON, TMAP } from "../data/mockLedgerEngine";
import type { SagaStepItem } from "../types/operations.types";
import { inr, when } from "../utils/formatters";
import { JournalBreakdownTable } from "./JournalModal";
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
  const t = TMAP[txnId];

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, [txnId]);

  if (!t) return null;

  const parties =
    t.type === "Top-up"
      ? `Razorpay test mode → ${accName(t.toAcc)}`
      : `${accName(t.fromAcc)} → ${accName(t.toAcc)}`;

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
          {t.reason && (
            <span className="ops-st-bad">
              {REASON[t.reason] || t.reason}
            </span>
          )}
        </div>

        <dl className="ops-sum">
          <dt>Parties</dt>
          <dd>{parties}</dd>

          <dt>When</dt>
          <dd>{when(t.at)}</dd>

          {t.fee > 0 && (
            <>
              <dt>
                {t.type === "Settlement"
                  ? "Gateway fee"
                  : "Merchant fee (MDR)"}
              </dt>
              <dd>{inr(t.fee)}</dd>
            </>
          )}

          {t.note && (
            <>
              <dt>Note</dt>
              <dd>{t.note}</dd>
            </>
          )}

          <dt>Transaction id</dt>
          <dd className="mono">{t.id}</dd>

          <dt>Idempotency key</dt>
          <dd className="mono small" style={{ overflowWrap: "anywhere" }}>
            {t.key}
          </dd>

          {t.gw && (
            <>
              <dt>Gateway payment</dt>
              <dd className="mono">{t.gw.pay}</dd>
            </>
          )}

          {t.score != null && (
            <>
              <dt>Fraud score</dt>
              <dd>{t.score}</dd>
            </>
          )}
        </dl>

        {t.steps.length > 0 && (
          <div>
            <h4 style={{ margin: "6px 0 10px", fontWeight: 600 }}>Steps</h4>
            <SagaStepList steps={t.steps} />
          </div>
        )}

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
