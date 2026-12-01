import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import {
  ACCMAP,
  accName,
  avail,
  CASES,
  escalateFraudCase,
  outgoing,
  rejectFraudCase,
  releaseFraudCase,
  staffName,
  TH,
  TMAP,
  UMAP,
} from "../data/mockLedgerEngine";
import { ago, inr, mask, mean } from "../utils/formatters";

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
  const {
    version,
    bumpVersion,
    showToast,
    selectedCaseId,
    setSelectedCaseId,
  } = useOperations();
  void version;

  const rows: FraudCaseRow[] = CASES.map((c) => {
    const t = TMAP[c.txn];
    return {
      id: c.id,
      at: c.at,
      sender: accName(t.fromAcc),
      to: accName(t.toAcc),
      amount: t.amount,
      score: c.score,
      status: c.status,
    };
  });

  const activeCase = selectedCaseId
    ? CASES.find((x) => x.id === selectedCaseId) || null
    : CASES.find((x) => x.status === "Open") || null;

  const txn = activeCase ? TMAP[activeCase.txn] : null;
  const sender =
    txn && ACCMAP[txn.fromAcc].owner
      ? UMAP[ACCMAP[txn.fromAcc].owner!]
      : null;
  const hist = sender ? outgoing(sender, 43200) : [];
  const avg30 = hist.length
    ? mean(hist.map((x) => x.amount))
    : null;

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
            selectedRowId={activeCase?.id ?? null}
            onRowClick={(r) => setSelectedCaseId(r.id)}
          />
        </div>

        <div>
          {activeCase && txn && sender ? (
            <section className="ops-card">
              <div className="ops-card-h">
                <h3>
                  {activeCase.id} · score {activeCase.score}
                </h3>
              </div>

              <div className="ops-row" style={{ marginBottom: "10px" }}>
                <StatusPill status={activeCase.status} />
                <span className="muted small">
                  {txn.id} · {ago(activeCase.at)}
                </span>
              </div>

              <dl className="ops-sum">
                <dt>Sender</dt>
                <dd>
                  {sender.name} · {mask(sender.mobile)}
                </dd>

                <dt>Receiver</dt>
                <dd>{accName(txn.toAcc)}</dd>

                <dt>Amount (held)</dt>
                <dd>{inr(txn.amount)}</dd>

                <dt>Sender&apos;s 30-day average</dt>
                <dd>{avg30 !== null ? inr(Math.round(avg30)) : "—"}</dd>

                <dt>Sender&apos;s available balance</dt>
                <dd>{inr(avail(sender.acc))}</dd>
              </dl>

              <div className="ops-tw">
                <table className="ops-jt">
                  <thead>
                    <tr>
                      <th>Rule hit</th>
                      <th className="num">Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCase.hits.map((h) => (
                      <tr key={h.code}>
                        <td>
                          <b className="mono small">{h.code}</b>
                          <div className="muted small">{h.desc}</div>
                        </td>
                        <td className="num">{h.weight}</td>
                      </tr>
                    ))}
                    <tr className="tot">
                      <td>
                        Total (review ≥ {TH.review}, block ≥ {TH.block})
                      </td>
                      <td className="num">{activeCase.score}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {activeCase.status === "Open" ? (
                <div className="ops-row" style={{ marginTop: "12px" }}>
                  <button
                    type="button"
                    className="ops-btn"
                    onClick={() => {
                      const msg = releaseFraudCase(activeCase.id);
                      showToast(msg);
                      bumpVersion();
                    }}
                  >
                    Release: complete transfer
                  </button>
                  <button
                    type="button"
                    className="ops-btn d"
                    onClick={() => {
                      const msg = rejectFraudCase(activeCase.id);
                      showToast(msg);
                      bumpVersion();
                    }}
                  >
                    Reject: release hold to sender
                  </button>
                  <button
                    type="button"
                    className="ops-btn q"
                    onClick={() => {
                      const msg = escalateFraudCase(activeCase.id);
                      showToast(msg);
                      bumpVersion();
                    }}
                  >
                    Escalate
                  </button>
                </div>
              ) : (
                <p className="muted" style={{ margin: "12px 0 0" }}>
                  {activeCase.status} by {staffName(activeCase.by)}
                  {activeCase.decidedAt != null
                    ? ` ${ago(activeCase.decidedAt)}`
                    : ""}
                  .
                </p>
              )}
            </section>
          ) : (
            <section className="ops-card">
              <div className="ops-card-h">
                <h3>No open cases</h3>
              </div>
              <p className="muted" style={{ margin: 0 }}>
                All clear.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default OpsFraudPage;
