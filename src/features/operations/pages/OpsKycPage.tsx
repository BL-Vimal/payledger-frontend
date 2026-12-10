import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiError } from "../../../shared/types/api";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  decideOpsKycSubmission,
  fetchOpsKycQueue,
  getCustomerKycQueue,
} from "../../wallet/api/wallet.api";
import { WALLET_QUERY_KEYS } from "../../wallet/hooks/useWallet";
import {
  formatWalletTimestamp,
  type CustomerKycQueueItem,
} from "../../wallet/types/wallet.types";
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
  waitingLabel: string;
  sortAt: number;
  maker: string;
  rec: string;
  isCustomerSubmission: boolean;
}

const COLUMNS: DataTableColumn<KycRow>[] = [
  {
    key: "name",
    label: "Customer",
    render: (r) => (
      <>
        <b>{r.name}</b>
        {r.isCustomerSubmission && (
          <span
            className="ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: "var(--primary-soft)",
              color: "var(--primary)",
            }}
          >
            Customer
          </span>
        )}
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
    label: "Reviewer / Maker",
  },
  {
    key: "rec",
    label: "Decision / Rec",
  },
  {
    key: "sortAt",
    label: "Submitted",
    numeric: true,
    render: (r) => r.waitingLabel,
  },
];

function OpsKycPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const opsAdminName = user?.name || user?.username || "Operations Admin";
  const [decisionNote, setDecisionNote] = useState("");

  const {
    version,
    bumpVersion,
    showToast,
    selectedKycId,
    setSelectedKycId,
  } = useOperations();

  const kycQueueQuery = useQuery<CustomerKycQueueItem[], ApiError>({
    queryKey: ["ops", "kyc", version] as const,
    queryFn: fetchOpsKycQueue,
    staleTime: 15_000,
    retry: 1,
  });

  const decideMutation = useMutation<
    CustomerKycQueueItem,
    ApiError,
    { decision: "Approved" | "Rejected"; kycId: string; note: string }
  >({
    mutationFn: ({ kycId, decision, note }) =>
      decideOpsKycSubmission({
        kycId,
        decision,
        opsUserName: opsAdminName,
        note,
      }),
    onSuccess: async (updated, variables) => {
      setDecisionNote("");
      showToast(
        `${updated.customerName}: ${variables.decision} by ${updated.decidedByName || opsAdminName}.`
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["ops", "kyc"] }),
        queryClient.invalidateQueries({ queryKey: WALLET_QUERY_KEYS.all }),
      ]);
      bumpVersion();
    },
    onError: (err) => {
      showToast(err.message || "Could not save KYC decision.");
    },
  });

  const customerQueue: CustomerKycQueueItem[] =
    kycQueueQuery.data ?? getCustomerKycQueue();

  const customerRows: KycRow[] = customerQueue.map((item) => ({
    id: item.id,
    name: item.customerName,
    mobile: item.maskedMobile,
    status: item.status,
    waitingLabel: formatWalletTimestamp(item.submittedAt),
    sortAt: -new Date(item.submittedAt).getTime(),
    maker: item.decidedByName || "Customer",
    rec: item.decidedByName ? `By ${item.decidedByName}` : "Pending review",
    isCustomerSubmission: true,
  }));

  const mockRows: KycRow[] = KYCS.map((k) => {
    const u = UMAP[k.user];
    return {
      id: k.id,
      name: u.name,
      mobile: mask(u.mobile),
      status: k.status,
      waitingLabel: ago(k.at),
      sortAt: k.at,
      maker: k.maker ? staffName(k.maker) : "",
      rec: k.rec || "",
      isCustomerSubmission: false,
    };
  });

  const rows: KycRow[] = [...customerRows, ...mockRows];

  const openCustomerKyc = selectedKycId
    ? customerQueue.find((q) => q.id === selectedKycId) || null
    : null;

  const openKyc =
    !openCustomerKyc && selectedKycId
      ? KYCS.find((k) => k.id === selectedKycId) || null
      : null;
  const openUser = openKyc ? UMAP[openKyc.user] : null;
  const isMine = openKyc ? openKyc.maker === ME.id : false;

  const handleCustomerDecision = (decision: "Approved" | "Rejected") => {
    if (!openCustomerKyc || decideMutation.isPending) return;
    decideMutation.mutate({
      kycId: openCustomerKyc.id,
      decision,
      note: decisionNote,
    });
  };

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>KYC queue</h2>
          <p className="ops-sub">
            Review customer Aadhaar & PAN submissions · Signed in as{" "}
            <b>{opsAdminName}</b>
          </p>
        </div>
      </div>

      <div className="ops-grid ops-g21">
        <div>
          <DataTable
            columns={COLUMNS}
            rows={rows}
            selectedRowId={selectedKycId}
            onRowClick={(r) => {
              setDecisionNote("");
              setSelectedKycId(r.id);
            }}
          />
        </div>

        <div>
          {openCustomerKyc ? (
            <section className="ops-card">
              <div className="ops-card-h">
                <h3>
                  {openCustomerKyc.customerName} · {openCustomerKyc.id}
                </h3>
              </div>

              <div className="ops-row" style={{ marginBottom: "10px" }}>
                <StatusPill status={openCustomerKyc.status} />
                <span className="muted small">
                  submitted {formatWalletTimestamp(openCustomerKyc.submittedAt)}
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
                    <tr>
                      <td>Aadhaar</td>
                      <td className="mono">{openCustomerKyc.maskedAadhaar}</td>
                    </tr>
                    <tr>
                      <td>PAN</td>
                      <td className="mono">{openCustomerKyc.maskedPan}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {openCustomerKyc.status === "Pending" ? (
                <div style={{ marginTop: "12px" }}>
                  <p className="small muted" style={{ margin: "0 0 8px" }}>
                    Operations reviewer: <b>{opsAdminName}</b>
                  </p>
                  <label className="ops-fld" style={{ width: "100%" }}>
                    <span>Decision note / reason (optional)</span>
                    <input
                      type="text"
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="e.g. Documents verified / PAN mismatch"
                    />
                  </label>

                  <div className="ops-row" style={{ marginTop: "12px" }}>
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      className="ops-btn sm"
                      onClick={() => handleCustomerDecision("Approved")}
                    >
                      {decideMutation.isPending ? "Saving…" : "Approve KYC"}
                    </button>
                    <button
                      type="button"
                      disabled={decideMutation.isPending}
                      className="ops-btn sm d"
                      onClick={() => handleCustomerDecision("Rejected")}
                    >
                      Reject KYC
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: "12px" }}>
                  {openCustomerKyc.decisionNote &&
                    openCustomerKyc.decisionNote !==
                      `${openCustomerKyc.status} by ${openCustomerKyc.decidedByName}` && (
                      <div style={{ marginBottom: "10px" }}>
                        <span className="small muted">Decision note</span>
                        <p style={{ margin: "2px 0 0", fontWeight: 500 }}>
                          {openCustomerKyc.decisionNote}
                        </p>
                      </div>
                    )}

                  <div
                    style={{
                      margin: "0 0 10px",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: `1px solid color-mix(in srgb, ${
                        openCustomerKyc.status === "Approved"
                          ? "var(--ok)"
                          : "var(--bad)"
                      } 40%, transparent)`,
                      backgroundColor: `color-mix(in srgb, ${
                        openCustomerKyc.status === "Approved"
                          ? "var(--ok)"
                          : "var(--bad)"
                      } 12%, var(--surface))`,
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        fontSize: "13px",
                        color:
                          openCustomerKyc.status === "Approved"
                            ? "var(--ok)"
                            : "var(--bad)",
                      }}
                    >
                      {openCustomerKyc.status === "Approved" ? "✓" : "✕"}{" "}
                      <b>
                        {openCustomerKyc.status} by{" "}
                        {openCustomerKyc.decidedByName || opsAdminName}
                      </b>
                      {openCustomerKyc.decidedAt
                        ? ` · ${formatWalletTimestamp(openCustomerKyc.decidedAt)}`
                        : ""}
                    </p>
                  </div>

                  <div className="ops-row">
                    {openCustomerKyc.status === "Approved" ? (
                      <button
                        type="button"
                        disabled
                        className="ops-btn sm"
                        style={{
                          backgroundColor: "var(--ok)",
                          borderColor: "var(--ok)",
                          color: "#fff",
                          opacity: 0.9,
                          cursor: "default",
                        }}
                      >
                        ✓ Approved KYC
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="ops-btn sm d"
                        style={{
                          backgroundColor: "var(--bad)",
                          borderColor: "var(--bad)",
                          color: "#fff",
                          opacity: 0.9,
                          cursor: "default",
                        }}
                      >
                        ✕ Rejected
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          ) : openKyc && openUser ? (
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
