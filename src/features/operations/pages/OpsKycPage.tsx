import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import {
  decideKyc,
  KYCS,
  ME,
  recommendKyc,
  staffName,
  UMAP,
} from "../data/mockLedgerEngine";
import { ago, mask } from "../utils/formatters";

interface KycRow {
  id: string;
  name: string;
  mobile: string;
  status: string;
  at: number;
  maker: string;
  rec: string;
}

const COLUMNS: DataTableColumn<KycRow>[] = [
  {
    key: "name",
    label: "Customer",
    render: (r) => (
      <>
        <b>{r.name}</b>
        <div className="muted small mono">{r.mobile}</div>
      </>
    ),
  },
  {
    key: "status",
    label: "Status",
    render: (r) => <StatusPill status={r.status} />,
  },
  {
    key: "maker",
    label: "Maker",
  },
  {
    key: "rec",
    label: "Recommends",
  },
  {
    key: "at",
    label: "Waiting",
    numeric: true,
    render: (r) => ago(r.at),
  },
];

function OpsKycPage() {
  const {
    version,
    bumpVersion,
    showToast,
    selectedKycId,
    setSelectedKycId,
  } = useOperations();
  void version;

  const rows: KycRow[] = KYCS.map((k) => {
    const u = UMAP[k.user];
    return {
      id: k.id,
      name: u.name,
      mobile: mask(u.mobile),
      status: k.status,
      at: k.at,
      maker: k.maker ? staffName(k.maker) : "",
      rec: k.rec || "",
    };
  });

  const openKyc = selectedKycId
    ? KYCS.find((k) => k.id === selectedKycId) || null
    : null;
  const openUser = openKyc ? UMAP[openKyc.user] : null;
  const isMine = openKyc ? openKyc.maker === ME.id : false;

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>KYC queue</h2>
          <p className="ops-sub">Maker recommends, a different checker decides</p>
        </div>
      </div>

      <div className="ops-grid ops-g21">
        <div>
          <DataTable
            columns={COLUMNS}
            rows={rows}
            defaultSortKey="at"
            defaultSortAsc={false}
            selectedRowId={selectedKycId}
            onRowClick={(r) => setSelectedKycId(r.id)}
          />
        </div>

        <div>
          {openKyc && openUser ? (
            <section className="ops-card">
              <div className="ops-card-h">
                <h3>
                  {openUser.name} · {openKyc.id}
                </h3>
              </div>

              <div className="ops-row" style={{ marginBottom: "10px" }}>
                <StatusPill status={openKyc.status} />
                <span className="muted small">
                  submitted {ago(openKyc.at)}
                </span>
              </div>

              <div className="ops-tw">
                <table className="ops-jt">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Shown to ops (masked)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openKyc.docs.map(([docType, maskedVal]) => (
                      <tr key={docType}>
                        <td>{docType}</td>
                        <td className="mono">{maskedVal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {openKyc.maker && (
                <p style={{ margin: "12px 0 0" }}>
                  <b>Maker:</b> {staffName(openKyc.maker)} recommends{" "}
                  <b>{openKyc.rec}</b>. “{openKyc.makerNote}”
                </p>
              )}

              {openKyc.status === "Submitted" && (
                <div className="ops-row" style={{ marginTop: "12px" }}>
                  <b>Step 1 · maker review</b>
                  <span className="ops-sp" />
                  <button
                    type="button"
                    className="ops-btn sm o"
                    onClick={() => {
                      const msg = recommendKyc(openKyc.id, "Approve");
                      showToast(msg);
                      bumpVersion();
                    }}
                  >
                    Recommend approve
                  </button>
                  <button
                    type="button"
                    className="ops-btn sm d"
                    onClick={() => {
                      const msg = recommendKyc(openKyc.id, "Reject");
                      showToast(msg);
                      bumpVersion();
                    }}
                  >
                    Recommend reject
                  </button>
                </div>
              )}

              {openKyc.status === "Recommended" &&
                (isMine ? (
                  <div
                    className="ops-notice wn"
                    style={{ margin: "12px 0 0" }}
                  >
                    <p>
                      You made the recommendation, so a different supervisor must
                      decide (maker-checker rule).
                    </p>
                  </div>
                ) : (
                  <div className="ops-row" style={{ marginTop: "12px" }}>
                    <b>Step 2 · checker decision</b>
                    <span className="ops-sp" />
                    <button
                      type="button"
                      className="ops-btn sm"
                      onClick={() => {
                        const msg = decideKyc(openKyc.id, "Approved");
                        showToast(msg);
                        bumpVersion();
                      }}
                    >
                      Approve KYC
                    </button>
                    <button
                      type="button"
                      className="ops-btn sm d"
                      onClick={() => {
                        const msg = decideKyc(openKyc.id, "Rejected");
                        showToast(msg);
                        bumpVersion();
                      }}
                    >
                      Reject
                    </button>
                  </div>
                ))}

              {(openKyc.status === "Approved" ||
                openKyc.status === "Rejected") && (
                <p className="muted" style={{ margin: "12px 0 0" }}>
                  Decided by {staffName(openKyc.checker)}.{" "}
                  {openKyc.status === "Approved"
                    ? "Tier upgraded to Full KYC."
                    : ""}
                </p>
              )}

              <p className="ops-card-f">
                Full document images open only for supervisors, and every view
                is audit-logged.
              </p>
            </section>
          ) : (
            <section className="ops-card">
              <div className="ops-card-h">
                <h3>Select a submission</h3>
              </div>
              <p className="muted" style={{ margin: 0 }}>
                Pick a row to review documents and decide.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default OpsKycPage;
