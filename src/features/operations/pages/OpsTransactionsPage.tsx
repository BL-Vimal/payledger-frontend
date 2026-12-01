import { useMemo } from "react";
import DataTable from "../components/DataTable";
import {
  buildOpsTxnColumns,
  mapTxnToOpsRow,
} from "../components/opsTxnColumns";
import { useOperations } from "../context/OperationsContext";
import { accName, TXNS } from "../data/mockLedgerEngine";

function OpsTransactionsPage() {
  const {
    version,
    txnFilters,
    setTxnFilters,
    openTxnModal,
    openJournalModal,
  } = useOperations();

  const rows = useMemo(() => {
    void version;
    const q = txnFilters.q.trim().toLowerCase();
    return TXNS.filter((t) => {
      if (txnFilters.type && t.type !== txnFilters.type) return false;
      if (txnFilters.status && t.status !== txnFilters.status) return false;
      if (q) {
        const hay = [
          t.id,
          t.journal || "",
          accName(t.fromAcc),
          accName(t.toAcc),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).map(mapTxnToOpsRow);
  }, [txnFilters, version]);

  const columns = buildOpsTxnColumns(openJournalModal);

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Transactions</h2>
          <p className="ops-sub">{TXNS.length} in the last 14 days</p>
        </div>
      </div>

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

      <DataTable
        columns={columns}
        rows={rows}
        paged
        defaultPageSize={25}
        defaultSortKey="at"
        defaultSortAsc={true}
        onRowClick={(r) => openTxnModal(r.id)}
      />
    </div>
  );
}

export default OpsTransactionsPage;
