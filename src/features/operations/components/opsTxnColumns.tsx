import type { DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { accName, REASON } from "../data/mockLedgerEngine";
import type { OpsTransaction } from "../types/operations.types";
import { inr, when } from "../utils/formatters";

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

export function mapTxnToOpsRow(t: OpsTransaction): OpsTxnRow {
  return {
    id: t.id,
    at: t.at,
    type: t.type,
    from: t.type === "Top-up" ? "Gateway" : accName(t.fromAcc),
    to: accName(t.toAcc),
    amount: t.amount,
    status: t.status,
    reason: t.reason,
    journal: t.journal,
  };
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
            <div className="muted small">{REASON[r.reason] || r.reason}</div>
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
