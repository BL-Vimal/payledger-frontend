import { useState } from "react";
import DataTable, { type DataTableColumn } from "../components/DataTable";
import { StatusPill } from "../components/StatusPill";
import { useOperations } from "../context/OperationsContext";
import type { NormalBalance } from "../types/operations.types";
import { inr } from "../utils/formatters";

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
}

function OpsAdjustmentsPage() {
  const { openJournalModal } = useOperations();
  const [dir, setDir] = useState<NormalBalance>("CR");
  const [amountStr, setAmountStr] = useState("");
  const [reason, setReason] = useState("");

  const rows: AdjustmentRow[] = [];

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
  ];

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
            emptyText="No adjustments returned by the backend."
          />
        </div>

        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Raise an adjustment</h3>
          </div>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="ops-bar"
            style={{
              flexDirection: "column",
              alignItems: "stretch",
              margin: 0,
            }}
          >
            <label className="ops-fld">
              <span>Customer wallet</span>
              <select disabled value="">
                <option value="">No customer wallets loaded from backend</option>
              </select>
            </label>

            <label className="ops-fld">
              <span>Type</span>
              <select
                value={dir}
                onChange={(e) => setDir(e.target.value as NormalBalance)}
                disabled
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
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                disabled
              />
            </label>

            <label className="ops-fld">
              <span>Reason (required)</span>
              <input
                type="text"
                placeholder="Ticket or exception reference and why"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled
              />
            </label>

            <button
              type="submit"
              disabled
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
