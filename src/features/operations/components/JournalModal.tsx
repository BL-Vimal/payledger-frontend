import { useEffect, useRef } from "react";
import { ACCMAP, accName, JMAP } from "../data/mockLedgerEngine";
import { inr, sum, when } from "../utils/formatters";

export function JournalBreakdownTable({ journalId }: { journalId: string }) {
  const j = JMAP[journalId];
  if (!j) {
    return (
      <p className="muted" style={{ margin: 0 }}>
        No journal posted.
      </p>
    );
  }

  const dr = sum(j.lines.filter((l) => l.dir === "DR").map((l) => l.amt));
  const cr = sum(j.lines.filter((l) => l.dir === "CR").map((l) => l.amt));

  return (
    <div>
      <div className="ops-tw">
        <table className="ops-jt">
          <thead>
            <tr>
              <th>Account</th>
              <th className="num">Debit</th>
              <th className="num">Credit</th>
            </tr>
          </thead>
          <tbody>
            {j.lines.map((l, idx) => (
              <tr key={`${l.acc}-${l.dir}-${idx}`}>
                <td>
                  {accName(l.acc)}
                  <div className="muted small mono">
                    {l.acc} · {ACCMAP[l.acc]?.type}
                  </div>
                </td>
                <td className="num">{l.dir === "DR" ? inr(l.amt) : ""}</td>
                <td className="num">{l.dir === "CR" ? inr(l.amt) : ""}</td>
              </tr>
            ))}
            <tr className="tot">
              <td>
                Total{" "}
                {dr === cr ? (
                  <span className="ops-st-ok">· balanced</span>
                ) : (
                  <span className="ops-st-bad">· UNBALANCED</span>
                )}
              </td>
              <td className="num">{inr(dr)}</td>
              <td className="num">{inr(cr)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ margin: "6px 0 0" }}>
        <span className="mono">{j.id}</span> · {j.type} · posted {when(j.at)} ·
        immutable{j.reverses ? ` · reverses ${j.reverses}` : ""}
      </p>
    </div>
  );
}

export function JournalModal({
  journalId,
  onClose,
}: {
  journalId: string;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
  }, [journalId]);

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
        aria-labelledby="ops-journal-sheet-title"
      >
        <h3 id="ops-journal-sheet-title">{journalId}</h3>
        <JournalBreakdownTable journalId={journalId} />
        <div>
          <button
            ref={closeBtnRef}
            type="button"
            className="ops-btn"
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

export default JournalModal;
