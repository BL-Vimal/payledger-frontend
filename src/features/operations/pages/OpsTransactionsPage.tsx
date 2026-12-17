import Loader from "../../../shared/components/Loader/Loader";
import DataTable from "../components/DataTable";
import { buildOpsTxnColumns } from "../components/opsTxnColumns";
import { useOperations } from "../context/OperationsContext";
import { useOpsTransactions } from "../hooks/useOpsTransactions";

function OpsTransactionsPage() {
  const {
    version,
    txnFilters,
    setTxnFilters,
    openTxnModal,
    openJournalModal,
  } = useOperations();

  const {
    allTransactions,
    transactions: rows,
    isLoading,
    isError,
    error,
    refetch,
  } = useOpsTransactions(txnFilters, version);

  const columns = buildOpsTxnColumns(openJournalModal);

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Transactions</h2>
          <p className="ops-sub">
            {isLoading
              ? "Loading transactions…"
              : isError
                ? "Could not load transactions"
                : `${allTransactions.length} transactions`}
          </p>
        </div>
      </div>

      {isError && (
        <div
          role="alert"
          className="ops-notice"
          style={{
            marginBottom: "12px",
            borderColor: "var(--bad)",
            color: "var(--bad)",
          }}
        >
          <p>
            {error?.message || "Could not load transactions."}{" "}
            <button
              type="button"
              className="ops-link"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </p>
        </div>
      )}

      <div className="ops-bar">
        <label className="ops-fld">
          <span>Search</span>
          <input
            type="search"
            value={txnFilters.q}
            onChange={(e) =>
              setTxnFilters((prev) => ({ ...prev, q: e.target.value }))
            }
            placeholder="Id, journal or name"
            autoComplete="off"
          />
        </label>

        <label className="ops-fld">
          <span>Type</span>
          <select
            value={txnFilters.type}
            onChange={(e) =>
              setTxnFilters((prev) => ({ ...prev, type: e.target.value }))
            }
          >
            <option value="">All types</option>
            <option value="Top-up">Top-up</option>
            <option value="P2P">P2P</option>
            <option value="Merchant">Merchant</option>
            <option value="Refund">Refund</option>
            <option value="Settlement">Settlement</option>
          </select>
        </label>

        <label className="ops-fld">
          <span>Status</span>
          <select
            value={txnFilters.status}
            onChange={(e) =>
              setTxnFilters((prev) => ({ ...prev, status: e.target.value }))
            }
          >
            <option value="">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Failed">Failed</option>
            <option value="Under review">Under review</option>
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="py-10">
          <Loader />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          paged
          defaultPageSize={25}
          defaultSortKey="at"
          defaultSortAsc={true}
          emptyText="No transactions returned by the backend."
          onRowClick={(r) => openTxnModal(r.id)}
        />
      )}
    </div>
  );
}

export default OpsTransactionsPage;
