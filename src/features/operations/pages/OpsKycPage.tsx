import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Loader from "../../../shared/components/Loader/Loader";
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

interface KycRow {
  id: string;
  name: string;
  mobile: string;
  status: string;
  waitingLabel: string;
  sortAt: number;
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

  const rows: KycRow[] = customerQueue.map((item) => ({
    id: item.id,
    name: item.customerName,
    mobile: item.maskedMobile,
    status: item.status,
    waitingLabel: formatWalletTimestamp(item.submittedAt),
    sortAt: -new Date(item.submittedAt).getTime(),
    maker: item.decidedByName || "Customer",
    rec: item.decidedByName ? `By ${item.decidedByName}` : "Pending review",
  }));

  const openCustomerKyc = selectedKycId
    ? customerQueue.find((q) => q.id === selectedKycId) || null
    : null;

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

      {kycQueueQuery.isError && (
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
            {kycQueueQuery.error?.message || "Could not load KYC queue."}{" "}
            <button
              type="button"
              className="ops-link"
              onClick={() => void kycQueueQuery.refetch()}
            >
              Retry
            </button>
          </p>
        </div>
      )}

      <div className="ops-grid ops-g21">
        <div>
          {kycQueueQuery.isLoading ? (
            <div className="py-10">
              <Loader />
            </div>
          ) : (
            <DataTable
              columns={COLUMNS}
              rows={rows}
              selectedRowId={selectedKycId}
              emptyText="No KYC submissions returned by the backend."
              onRowClick={(r) => {
                setDecisionNote("");
                setSelectedKycId(r.id);
              }}
            />
          )}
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
