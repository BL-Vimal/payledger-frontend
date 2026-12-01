import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import {
  bal,
  CLEAR,
  createAdjustmentFromRecon,
  RECON,
  resolveReconException,
  runReconciliationAgain,
} from "../data/mockLedgerEngine";
import type { ReconException, ReconLine } from "../types/operations.types";
import { ago, inr, pctOf } from "../utils/formatters";

function OpsReconciliationPage() {
  const { version, bumpVersion, showToast, openTxnModal } = useOperations();
  void version;

  const lines = RECON.lines;
  const matchedCount = lines.filter((l) => l.match === "Matched").length;
  const exceptions = RECON.exceptions;
  const openExceptionsCount = exceptions.filter(
    (e) => e.status === "Open"
  ).length;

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
    {
      key: "action",
      label: "",
      nosort: true,
      render: (r) => {
        if (r.status !== "Open") return null;
        if (r.type === "Missing in ledger") {
          return (
            <button
              type="button"
              className="ops-btn sm"
              onClick={() => {
                const msg = createAdjustmentFromRecon(r.id);
                showToast(msg);
                bumpVersion();
              }}
            >
              Credit customer via adjustment
            </button>
          );
        }
        return (
          <button
            type="button"
            className="ops-btn sm o"
            onClick={() => {
              const msg = resolveReconException(r.id);
              showToast(msg);
              bumpVersion();
            }}
          >
            Mark resolved
          </button>
        );
      },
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
            Gateway settlement file for {RECON.day} · last run {ago(RECON.ran)}
          </p>
        </div>
        <div className="ops-bar" style={{ margin: 0 }}>
          <button
            type="button"
            className="ops-btn o"
            onClick={() => {
              const msg = runReconciliationAgain();
              showToast(msg);
              bumpVersion();
            }}
          >
            Run reconciliation again
          </button>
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
          <b className="ops-kpi-v">{inr(bal(CLEAR))}</b>
          <span className="ops-kpi-s">today&apos;s top-ups, settle tomorrow</span>
        </div>
      </div>

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>Exceptions</h3>
        </div>
        <DataTable
          columns={exceptionCols}
          rows={exceptions.map((e) => ({ ...e }))}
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
          onRowClick={(r) => {
            if (r.txn) openTxnModal(r.txn);
          }}
        />
      </section>
    </div>
  );
}

export default OpsReconciliationPage;
