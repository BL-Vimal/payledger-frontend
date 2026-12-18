import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import { ago, inr } from "../utils/formatters";

interface FraudCaseRow {
  id: string;
  at: number;
  sender: string;
  to: string;
  amount: number;
  score: number;
  status: string;
}

const COLUMNS: DataTableColumn<FraudCaseRow>[] = [
  {
    key: "sender",
    label: "Sender → Receiver",
    render: (r) => (
      <>
        <b>{r.sender}</b> → {r.to}
      </>
    ),
  },
  {
    key: "amount",
    label: "Amount",
    numeric: true,
    render: (r) => inr(r.amount),
  },
  {
    key: "score",
    label: "Score",
    numeric: true,
  },
  {
    key: "status",
    label: "Status",
    render: (r) => <StatusPill status={r.status} />,
  },
  {
    key: "at",
    label: "Age",
    numeric: true,
    render: (r) => ago(r.at),
  },
];

function OpsFraudPage() {
  const { selectedCaseId, setSelectedCaseId } = useOperations();
  const rows: FraudCaseRow[] = [];

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Fraud review</h2>
          <p className="ops-sub">
            Transfers held by the rule engine. Funds stay on hold until you
            decide.
          </p>
        </div>
      </div>

      <div className="ops-grid ops-g21">
        <div>
          <DataTable
            columns={COLUMNS}
            rows={rows}
            defaultSortKey="at"
            defaultSortAsc={true}
            selectedRowId={selectedCaseId}
            emptyText="No fraud cases returned by the backend."
            onRowClick={(r) => setSelectedCaseId(r.id)}
          />
        </div>

        <div>
          <section className="ops-card">
            <div className="ops-card-h">
              <h3>No open cases</h3>
            </div>
            <p className="muted" style={{ margin: 0 }}>
              All clear. No fraud cases returned by the backend.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default OpsFraudPage;
