import { useState } from "react";
import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import {
  accName,
  ADJS,
  approveAdjustment,
  ME,
  raiseAdjustment,
  rejectAdjustment,
  staffName,
  USERS,
} from "../data/mockLedgerEngine";
import type { NormalBalance } from "../types/operations.types";
import { inr, mask, rupeesToPaise } from "../utils/formatters";

interface AdjustmentRow {
  id: string;
  at: number;
  acc: string;
  dir: string;
  amt: number;
  reason: string;
  maker: string;
  checker: string;
  status: string;
  journal?: string;
  mine: boolean;
}

function OpsAdjustmentsPage() {
  const { version, bumpVersion, showToast, openJournalModal } = useOperations();
  const [userId, setUserId] = useState(USERS[0]?.id ?? "");
  const [dir, setDir] = useState<NormalBalance>("CR");
  const [amountStr, setAmountStr] = useState("");
  const [reason, setReason] = useState("");
  void version;

  const rows: AdjustmentRow[] = ADJS.map((a) => ({
    id: a.id,
    at: a.at,
    acc: accName(a.acc),
    dir: a.dir === "CR" ? "Credit" : "Debit",
    amt: a.amt,
    reason: a.reason,
    maker: staffName(a.maker),
    checker: a.checker ? staffName(a.checker) : "",
    status: a.status,
    journal: a.journal,
    mine: a.maker === ME.id,
  }));

  const columns: DataTableColumn<AdjustmentRow>[] = [
    {
      key: "acc",
      label: "Account",
      render: (r) => (
        <>
          <b>{r.acc}</b>
          <div className="muted small">{r.reason}</div>
        </>
      ),
    },
    {
      key: "dir",
      label: "Type",
    },
    {
      key: "amt",
      label: "Amount",
      numeric: true,
      render: (r) => inr(r.amt),
    },
    {
      key: "maker",
      label: "Raised by",
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <>
          <StatusPill status={r.status} />
          {r.journal && (
            <div>
              <button
                type="button"
                className="ops-link mono"
                onClick={(e) => {
                  e.stopPropagation();
                  openJournalModal(r.journal!);
                }}
              >
                {r.journal}
              </button>
            </div>
          )}
        </>
      ),
    },
    {
      key: "action",
      label: "",
      nosort: true,
      render: (r) => {
        if (r.status !== "Pending") {
          return r.checker ? (
            <span className="muted small">by {r.checker}</span>
          ) : null;
        }
        if (r.mine) {
          return (
            <span className="muted small">Waiting for another approver</span>
          );
        }
        return (
          <div className="ops-row">
            <button
              type="button"
              className="ops-btn sm"
              onClick={() => {
                const msg = approveAdjustment(r.id);
                showToast(msg);
                bumpVersion();
              }}
            >
              Approve
            </button>
            <button
              type="button"
              className="ops-btn sm d"
              onClick={() => {
                const msg = rejectAdjustment(r.id);
                showToast(msg);
                bumpVersion();
              }}
            >
              Reject
            </button>
          </div>
        );
      },
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amtPaise = rupeesToPaise(amountStr);
    const msg = raiseAdjustment(userId, dir, amtPaise, reason);
    showToast(msg);
    if (amtPaise > 0 && reason.trim()) {
      setAmountStr("");
      setReason("");
      bumpVersion();
    }
  };

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Manual adjustments</h2>
          <p className="ops-sub">
            Every adjustment needs a reason and a second person to approve it
          </p>
        </div>
      </div>

      <div className="ops-grid ops-g21">
        <div>
          <DataTable
            columns={columns}
            rows={rows}
            defaultSortKey="at"
            defaultSortAsc={true}
          />
        </div>

        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Raise an adjustment</h3>
          </div>

          <form
            onSubmit={handleSubmit}
            className="ops-bar"
            style={{
              flexDirection: "column",
              alignItems: "stretch",
              margin: 0,
            }}
          >
            <label className="ops-fld">
              <span>Customer wallet</span>
              <select
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                {USERS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {mask(u.mobile)}
                  </option>
                ))}
              </select>
            </label>

            <label className="ops-fld">
              <span>Type</span>
              <select
                value={dir}
                onChange={(e) => setDir(e.target.value as NormalBalance)}
              >
                <option value="CR">Credit the customer</option>
                <option value="DR">Debit the customer</option>
              </select>
            </label>

            <label className="ops-fld">
              <span>Amount (₹)</span>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
              />
            </label>

            <label className="ops-fld">
              <span>Reason (required)</span>
              <input
                type="text"
                required
                placeholder="Ticket or exception reference and why"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>

            <button
              type="submit"
              className="ops-btn"
              style={{ alignSelf: "flex-start" }}
            >
              Submit for approval
            </button>
          </form>

          <p className="ops-card-f">
            Approved adjustments post a journal against the Adjustments account.
          </p>
        </section>
      </div>
    </div>
  );
}

export default OpsAdjustmentsPage;
