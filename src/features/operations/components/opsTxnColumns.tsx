import type { DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { inr, when } from "../utils/formatters";

const FAILURE_REASON_LABELS: Record<string, string> = {
  KYC_REQUIRED: "Full KYC needed to send money",
  INSUFFICIENT_FUNDS: "Insufficient balance",
  LIMIT_EXCEEDED: "Daily limit exceeded",
  DAILY_LIMIT_EXCEEDED: "Daily limit exceeded",
  RECEIVER_CAP_EXCEEDED: "Receiver's Basic tier cap reached",
  RECEIVER_INACTIVE: "Receiver wallet unavailable",
  FRAUD_BLOCKED: "Blocked by fraud rules",
  FRAUD_REJECTED: "Rejected during fraud review",
  ACCOUNT_FROZEN: "Account frozen",
  INVALID_PIN: "Incorrect App PIN",
};

export interface OpsTxnRow {
  id: string;
  at: number;
  type: string;
  from: string;
  to: string;
  amount: number;
  status: string;
  reason: string | null;
  journal?: string;
}

export function buildOpsTxnColumns(
  onOpenJournal: (journalId: string) => void
): DataTableColumn<OpsTxnRow>[] {
  return [
    {
      key: "at",
      label: "When",
      render: (r) => <span className="small">{when(r.at)}</span>,
    },
    {
      key: "id",
      label: "Transaction",
      render: (r) => <span className="mono">{r.id}</span>,
    },
    {
      key: "type",
      label: "Type",
    },
    {
      key: "from",
      label: "From → To",
      render: (r) => `${r.from} → ${r.to}`,
    },
    {
      key: "amount",
      label: "Amount",
      numeric: true,
      render: (r) => inr(r.amount),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <>
          <StatusPill status={r.status} />
          {r.reason && (
            <div className="muted small">
              {FAILURE_REASON_LABELS[r.reason] || r.reason}
            </div>
          )}
        </>
      ),
    },
    {
      key: "journal",
      label: "Journal",
      render: (r) =>
        r.journal ? (
          <button
            type="button"
            className="ops-link mono"
            onClick={(e) => {
              e.stopPropagation();
              onOpenJournal(r.journal!);
            }}
          >
            {r.journal}
          </button>
        ) : (
          "—"
        ),
    },
  ];
}
