import type { CSSProperties } from "react";

const ST_VAR: Record<string, string> = {
  Completed: "--ok",
  Failed: "--bad",
  "Under review": "--warn",
  Held: "--warn",
  Initiated: "--nm",
  Reversed: "--nm",
  Pending: "--warn",
  Approved: "--ok",
  Rejected: "--bad",
  Open: "--warn",
  Released: "--ok",
  Escalated: "--c4",
  Resolved: "--ok",
  Submitted: "--c6",
  Recommended: "--primary",
  "Not started": "--nm",
  Matched: "--ok",
  "Amount mismatch": "--nm",
  Duplicate: "--nm",
  "Missing in ledger": "--nm",
  "Missing in gateway": "--nm",
};

export function Pill({
  text,
  cssVar = "--nm",
}: {
  text?: string | null;
  cssVar?: string;
}) {
  if (!text) return <>—</>;
  return (
    <span
      className="ops-pill"
      style={{ "--c": `var(${cssVar})` } as CSSProperties}
    >
      {text}
    </span>
  );
}

export function StatusPill({ status }: { status?: string | null }) {
  if (!status) return <>—</>;
  return <Pill text={status} cssVar={ST_VAR[status] || "--nm"} />;
}
