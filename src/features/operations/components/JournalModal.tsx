import { useEffect, useRef } from "react";

export function JournalBreakdownTable({ journalId }: { journalId: string }) {
  return (
    <p className="muted" style={{ margin: 0 }}>
      Journal reference <span className="mono">{journalId}</span>. Journal
      breakdown API is not connected yet.
    </p>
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
