import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import type { ReconException, ReconLine } from "../types/operations.types";
import { inr, pctOf } from "../utils/formatters";

function OpsReconciliationPage() {
  const { openTxnModal } = useOperations();

  const lines: ReconLine[] = [];
  const exceptions: ReconException[] = [];
  const matchedCount = 0;
  const openExceptionsCount = 0;

  const exceptionCols: DataTableColumn<ReconException>[] = [
    {
      key: "type",
      label: "Type",
      render: (r) => <b>{r.type}</b>,
    },
    {
      key: "pay",
      label: "Gateway payment",
      render: (r) => <span className="mono small">{r.pay}</span>,
    },
    {
      key: "amt",
      label: "Amount",
      numeric: true,
      render: (r) => inr(r.amt),
    },
    {
      key: "detail",
      label: "Detail",
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <>
          <StatusPill status={r.status} />
          {r.note && <div className="muted small">{r.note}</div>}
        </>
      ),
    },
  ];

  const lineCols: DataTableColumn<ReconLine>[] = [
    {
      key: "pay",
      label: "Gateway payment",
      render: (r) => <span className="mono small">{r.pay}</span>,
    },
    {
      key: "amt",
      label: "Amount",
      numeric: true,
      render: (r) => inr(r.amt),
    },
    {
      key: "fee",
      label: "Gateway fee",
      numeric: true,
      render: (r) => inr(r.fee),
    },
    {
      key: "txn",
      label: "Ledger transaction",
      render: (r) =>
        r.txn ? <span className="mono small">{r.txn}</span> : "—",
    },
    {
      key: "match",
      label: "Result",
      render: (r) => <StatusPill status={r.match} />,
    },
  ];

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Reconciliation</h2>
          <p className="ops-sub">
            No gateway settlement file loaded from the backend.
          </p>
        </div>
      </div>

      <div className="ops-kpis">
        <div className="ops-kpi">
          <span className="ops-kpi-l">Settlement lines</span>
          <b className="ops-kpi-v">{lines.length}</b>
          <span className="ops-kpi-s">in the gateway file</span>
        </div>

        <div className="ops-kpi ok">
          <span className="ops-kpi-l">Auto-matched</span>
          <b className="ops-kpi-v">{pctOf(matchedCount, lines.length)}%</b>
          <span className="ops-kpi-s">{matchedCount} lines</span>
        </div>

        <div className={`ops-kpi ${openExceptionsCount > 0 ? "wn" : "ok"}`}>
          <span className="ops-kpi-l">Open exceptions</span>
          <b className="ops-kpi-v">{openExceptionsCount}</b>
          <span className="ops-kpi-s">need a decision</span>
        </div>

        <div className="ops-kpi">
          <span className="ops-kpi-l">Gateway clearing balance</span>
          <b className="ops-kpi-v">{inr(0)}</b>
          <span className="ops-kpi-s">today&apos;s top-ups, settle tomorrow</span>
        </div>
      </div>

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>Exceptions</h3>
        </div>
        <DataTable
          columns={exceptionCols}
          rows={exceptions}
          emptyText="No exceptions returned by the backend."
        />
        <p className="ops-card-f">
          A fix that moves money goes through a manual adjustment, which needs a
          second approver.
        </p>
      </section>

      <div style={{ height: "16px" }} />

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>All settlement lines</h3>
        </div>
        <DataTable
          columns={lineCols}
          rows={lines}
          paged
          emptyText="No settlement lines returned by the backend."
          onRowClick={(r) => {
            if (r.txn) openTxnModal(r.txn);
          }}
        />
      </section>
    </div>
  );
}

export default OpsReconciliationPage;
