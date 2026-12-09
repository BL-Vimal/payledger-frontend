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
        <b style={{ fontSize: "14px", color: "#172033" }}>{r.name}</b>
        <div className="muted small mono" style={{ marginTop: "4px" }}>
          {r.mobile}
        </div>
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
    <div style={{ padding: "4px 0 24px" }}>
      <div
        className="ops-ph"
        style={{
          marginBottom: "24px",
          alignItems: "center",
        }}
      >
        <div>
          <h2 style={{ fontSize: "23px", fontWeight: 700, marginBottom: "6px" }}>
            KYC Verification
          </h2>
          <p className="ops-sub" style={{ fontSize: "13px" }}>
            Review customer documents, make recommendations and complete checker approval.
          </p>
        </div>
      </div>

      <div className="ops-grid ops-g21" style={{ gap: "22px" }}>
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e5eaf1",
            borderRadius: "12px",
            padding: "18px",
            minWidth: 0,
            boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
          }}
        >
          <div style={{ marginBottom: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 650, margin: 0 }}>
              KYC submissions
            </h3>
            <p className="muted small" style={{ marginTop: "5px" }}>
              Select a customer to view verification details.
            </p>
          </div>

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
            <section
              className="ops-card"
              style={{
                borderRadius: "12px",
                border: "1px solid #e5eaf1",
                background: "#ffffff",
                overflow: "hidden",
                boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                className="ops-card-h"
                style={{
                  padding: "18px 20px",
                  borderBottom: "1px solid #edf0f5",
                }}
              >
                <h3 style={{ fontSize: "17px", fontWeight: 650, margin: 0 }}>
                  {openUser.name} · {openKyc.id}
                </h3>
              </div>

              <div style={{ padding: "18px 20px" }}>
                <div
                  className="ops-row"
                  style={{
                    marginBottom: "20px",
                    justifyContent: "space-between",
                  }}
                >
                  <StatusPill status={openKyc.status} />
                  <span className="muted small">
                    Submitted {ago(openKyc.at)}
                  </span>
                </div>

                <div style={{ marginBottom: "18px" }}>
                  <h4 style={{ fontSize: "14px", marginBottom: "12px" }}>
                    Submitted documents
                  </h4>

                  <div className="ops-tw" style={{ borderRadius: "8px" }}>
                    <table className="ops-jt" style={{ width: "100%" }}>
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
                </div>

                {openKyc.maker && (
                  <div
                    style={{
                      padding: "14px",
                      background: "#f8fafc",
                      border: "1px solid #e9edf3",
                      borderRadius: "8px",
                      marginBottom: "18px",
                    }}
                  >
                    <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.7 }}>
                      <b>Maker:</b> {staffName(openKyc.maker)} recommends{" "}
                      <b>{openKyc.rec}</b>. “{openKyc.makerNote}”
                    </p>
                  </div>
                )}

                {openKyc.status === "Submitted" && (
                  <div
                    style={{
                      paddingTop: "16px",
                      borderTop: "1px solid #edf0f5",
                    }}
                  >
                    <div
                      className="ops-row"
                      style={{ marginBottom: "12px" }}
                    >
                      <b style={{ fontSize: "13px" }}>
                        Step 1 · Maker review
                      </b>
                      <span className="ops-sp" />
                    </div>

                    <div className="ops-row" style={{ flexWrap: "wrap" }}>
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
                  </div>
                )}

                {openKyc.status === "Recommended" &&
                  (isMine ? (
                    <div
                      className="ops-notice wn"
                      style={{ margin: "12px 0 0", borderRadius: "8px" }}
                    >
                      <p style={{ fontSize: "13px", lineHeight: 1.6 }}>
                        You made the recommendation, so a different supervisor must
                        decide (maker-checker rule).
                      </p>
                    </div>
                  ) : (
                    <div
                      style={{
                        paddingTop: "16px",
                        borderTop: "1px solid #edf0f5",
                      }}
                    >
                      <div className="ops-row" style={{ marginBottom: "12px" }}>
                        <b style={{ fontSize: "13px" }}>
                          Step 2 · Checker decision
                        </b>
                        <span className="ops-sp" />
                      </div>

                      <div className="ops-row" style={{ flexWrap: "wrap" }}>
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
                    </div>
                  ))}

                {(openKyc.status === "Approved" ||
                  openKyc.status === "Rejected") && (
                  <p
                    className="muted"
                    style={{
                      margin: "16px 0 0",
                      padding: "12px",
                      background: "#f8fafc",
                      borderRadius: "8px",
                      fontSize: "13px",
                    }}
                  >
                    Decided by {staffName(openKyc.checker)}.{" "}
                    {openKyc.status === "Approved"
                      ? "Tier upgraded to Full KYC."
                      : ""}
                  </p>
                )}

                <div
                  style={{
                    marginTop: "20px",
                    paddingTop: "14px",
                    borderTop: "1px solid #edf0f5",
                  }}
                >
                  <p className="ops-card-f" style={{ fontSize: "12px", margin: 0 }}>
                    Full document images open only for supervisors, and every view
                    is audit-logged.
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section
              className="ops-card"
              style={{
                borderRadius: "12px",
                border: "1px solid #e5eaf1",
                background: "#ffffff",
                padding: "22px",
                minHeight: "180px",
                boxShadow: "0 2px 8px rgba(15, 23, 42, 0.03)",
              }}
            >
              <div className="ops-card-h" style={{ marginBottom: "12px" }}>
                <h3 style={{ fontSize: "16px", fontWeight: 650 }}>
                  Select a submission
                </h3>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: "13px" }}>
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
