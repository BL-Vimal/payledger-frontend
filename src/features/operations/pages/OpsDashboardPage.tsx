import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import { useAuth } from "../../auth/hooks/useAuth";
import DataTable from "../components/DataTable";
import {
  FailuresByReasonChart,
  TransactionsByDayChart,
} from "../components/OperationsCharts";
import { buildOpsTxnColumns, type OpsTxnRow } from "../components/opsTxnColumns";
import { useOperations } from "../context/OperationsContext";
import { inr, inr0, pctOf, sum } from "../utils/formatters";

function OpsDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { version, openTxnModal, openJournalModal } = useOperations();

  const staffDisplayName =
    user?.name || user?.username || "Operations Admin";

  const allTransactions: OpsTxnRow[] = [];
  const today = allTransactions;
  const ok = today;
  const fail = today;
  const pendingKyc = 0;

  const latestRows: OpsTxnRow[] = [];
  const columns = buildOpsTxnColumns(openJournalModal);

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Operations overview</h2>
          <p className="ops-sub">
            Today · signed in as {staffDisplayName}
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

        <div className="ops-kpi">
          <span className="ops-kpi-l">Holds outstanding</span>
          <b className="ops-kpi-v">0</b>
          <span className="ops-kpi-s">{inr(0)}</span>
        </div>

        <div
          className="ops-kpi click"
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
          <b className="ops-kpi-v">0</b>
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
          className="ops-kpi ok click"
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
          <b className="ops-kpi-v">{inr(0)}</b>
          <span className="ops-kpi-s">
            debits = credits across all accounts
          </span>
        </div>
      </div>

      <div className="ops-grid ops-g2">
        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Transactions by day</h3>
          </div>
          <TransactionsByDayChart
            version={version}
            transactions={allTransactions}
          />
        </section>

        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Failures by reason · 14 days</h3>
          </div>
          <FailuresByReasonChart
            version={version}
            transactions={allTransactions}
          />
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
          emptyText="No dashboard backend endpoint connected yet."
          onRowClick={(r) => openTxnModal(r.id)}
        />
      </section>
    </div>
  );
}

export default OpsDashboardPage;
