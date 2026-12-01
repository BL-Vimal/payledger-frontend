import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import DataTable from "../components/DataTable";
import {
  FailuresByReasonChart,
  TransactionsByDayChart,
} from "../components/OperationsCharts";
import {
  buildOpsTxnColumns,
  mapTxnToOpsRow,
} from "../components/opsTxnColumns";
import { useOperations } from "../context/OperationsContext";
import {
  CASES,
  HOLDS,
  imbalance,
  KYCS,
  ME,
  TXNS,
} from "../data/mockLedgerEngine";
import { inr, inr0, pctOf, sum } from "../utils/formatters";

function OpsDashboardPage() {
  const navigate = useNavigate();
  const { version, openTxnModal, openJournalModal } = useOperations();

  const today = TXNS.filter((t) => t.at < 1440 && t.type !== "Settlement");
  const ok = today.filter((t) => t.status === "Completed");
  const fail = today.filter((t) => t.status === "Failed");
  const activeHolds = HOLDS.filter((h) => h.status === "Active");
  const imb = imbalance();
  const openCases = CASES.filter((c) => c.status === "Open").length;
  const pendingKyc = KYCS.filter(
    (k) => k.status !== "Approved" && k.status !== "Rejected"
  ).length;

  const latestRows = [...TXNS]
    .sort((a, b) => a.at - b.at)
    .slice(0, 8)
    .map(mapTxnToOpsRow);

  const columns = buildOpsTxnColumns(openJournalModal);

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Operations overview</h2>
          <p className="ops-sub">
            Today · test mode · signed in as {ME.name}, {ME.role}
          </p>
        </div>
      </div>

      <div className="ops-kpis">
        <div className="ops-kpi">
          <span className="ops-kpi-l">Transactions today</span>
          <b className="ops-kpi-v">{today.length}</b>
          <span className="ops-kpi-s">{ok.length} completed</span>
        </div>

        <div className="ops-kpi">
          <span className="ops-kpi-l">Value moved today</span>
          <b className="ops-kpi-v">{inr0(sum(ok.map((t) => t.amount)))}</b>
          <span className="ops-kpi-s">completed only</span>
        </div>

        <div className="ops-kpi ok">
          <span className="ops-kpi-l">Success rate</span>
          <b className="ops-kpi-v">
            {pctOf(ok.length, ok.length + fail.length)}%
          </b>
          <span className="ops-kpi-s">{fail.length} failed</span>
        </div>

        <div className={`ops-kpi ${activeHolds.length ? "wn" : ""}`}>
          <span className="ops-kpi-l">Holds outstanding</span>
          <b className="ops-kpi-v">{activeHolds.length}</b>
          <span className="ops-kpi-s">
            {inr(sum(activeHolds.map((h) => h.amt)))}
          </span>
        </div>

        <div
          className="ops-kpi wn click"
          role="button"
          tabIndex={0}
          onClick={() => navigate(ROUTES.OPERATIONS.FRAUD)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate(ROUTES.OPERATIONS.FRAUD);
            }
          }}
        >
          <span className="ops-kpi-l">Fraud queue</span>
          <b className="ops-kpi-v">{openCases}</b>
          <span className="ops-kpi-s">open cases</span>
        </div>

        <div
          className="ops-kpi click"
          role="button"
          tabIndex={0}
          onClick={() => navigate(ROUTES.OPERATIONS.KYC)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate(ROUTES.OPERATIONS.KYC);
            }
          }}
        >
          <span className="ops-kpi-l">KYC queue</span>
          <b className="ops-kpi-v">{pendingKyc}</b>
          <span className="ops-kpi-s">awaiting decision</span>
        </div>

        <div
          className={`ops-kpi ${imb === 0 ? "ok click" : "bad"}`}
          role="button"
          tabIndex={0}
          onClick={() => navigate(ROUTES.OPERATIONS.LEDGER)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              navigate(ROUTES.OPERATIONS.LEDGER);
            }
          }}
        >
          <span className="ops-kpi-l">Ledger imbalance</span>
          <b className="ops-kpi-v">{inr(imb)}</b>
          <span className="ops-kpi-s">
            {imb === 0
              ? "debits = credits across all accounts"
              : "PAGE ON-CALL"}
          </span>
        </div>
      </div>

      <div className="ops-grid ops-g2">
        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Transactions by day</h3>
          </div>
          <TransactionsByDayChart version={version} />
        </section>

        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Failures by reason · 14 days</h3>
          </div>
          <FailuresByReasonChart version={version} />
          <p className="ops-card-f">
            Failures never post a journal, so no money moves.
          </p>
        </section>
      </div>

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>Latest transactions</h3>
          <button
            type="button"
            className="ops-btn sm o"
            onClick={() => navigate(ROUTES.OPERATIONS.TRANSACTIONS)}
          >
            All transactions
          </button>
        </div>
        <DataTable
          columns={columns}
          rows={latestRows}
          onRowClick={(r) => openTxnModal(r.id)}
        />
      </section>
    </div>
  );
}

export default OpsDashboardPage;
