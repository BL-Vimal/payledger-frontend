import { useState } from "react";
import DataTable, { type DataTableColumn } from "../components/DataTable";
import { useOperations } from "../context/OperationsContext";
import { ACC, JOURNALS } from "../data/mockLedgerEngine";
import type { AccountType, NormalBalance } from "../types/operations.types";
import { inr, sum } from "../utils/formatters";

interface TrialBalanceRow {
  id: string;
  name: string;
  code: string;
  type: AccountType;
  normal: NormalBalance;
  dr: number;
  cr: number;
}

function OpsLedgerPage() {
  const { version, openJournalModal } = useOperations();
  const [journalQuery, setJournalQuery] = useState("");
  void version;

  const grouped: TrialBalanceRow[] = [
    ...ACC.filter(
      (a) => a.type !== "USER_WALLET" && a.type !== "MERCHANT"
    ).map((a) => ({
      id: a.id,
      name: a.name,
      code: a.code,
      type: a.type,
      normal: a.normal,
      dr: a.dr,
      cr: a.cr,
    })),
    ...(
      [
        ["USER_WALLET", "User wallets"],
        ["MERCHANT", "Merchant accounts"],
      ] as const
    ).map(([ty, label]) => {
      const accs = ACC.filter((a) => a.type === ty);
      return {
        id: ty,
        name: `${label} (${accs.length} accounts)`,
        code: ty === "USER_WALLET" ? "21xx" : "22xx",
        type: ty,
        normal: "CR" as const,
        dr: sum(accs.map((a) => a.dr)),
        cr: sum(accs.map((a) => a.cr)),
      };
    }),
  ];

  const totalDr = sum(grouped.map((g) => g.dr));
  const totalCr = sum(grouped.map((g) => g.cr));
  const totalPostings = sum(JOURNALS.map((j) => j.lines.length));

  const netLabel = (g: TrialBalanceRow) => {
    const v = g.dr - g.cr;
    if (v === 0) return "0";
    return v > 0 ? `${inr(v)} Dr` : `${inr(-v)} Cr`;
  };

  const columns: DataTableColumn<TrialBalanceRow>[] = [
    {
      key: "name",
      label: "Account",
      render: (r) => (
        <>
          <b>{r.name}</b>
          <div className="muted small mono">
            {r.code} · {r.type} · normal {r.normal}
          </div>
        </>
      ),
    },
    {
      key: "type",
      label: "",
      nosort: true,
      render: () => null,
    },
    {
      key: "dr",
      label: "Debits",
      numeric: true,
      render: (r) => inr(r.dr),
    },
    {
      key: "cr",
      label: "Credits",
      numeric: true,
      render: (r) => inr(r.cr),
    },
    {
      key: "net",
      label: "Balance",
      numeric: true,
      nosort: true,
      render: netLabel,
    },
  ];

  const totalsRow = (
    <tr className="tot">
      <td>Total</td>
      <td />
      <td className="num">{inr(totalDr)}</td>
      <td className="num">{inr(totalCr)}</td>
      <td className="num">
        {totalDr === totalCr ? (
          <span className="ops-st-ok">Balanced</span>
        ) : (
          <span className="ops-st-bad">
            Out by {inr(totalDr - totalCr)}
          </span>
        )}
      </td>
    </tr>
  );

  const latestJournals = JOURNALS.slice(-5).reverse();

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Ledger</h2>
          <p className="ops-sub">
            {JOURNALS.length.toLocaleString("en-IN")} journals ·{" "}
            {totalPostings.toLocaleString("en-IN")} postings · all immutable
          </p>
        </div>
      </div>

      <div
        className={totalDr === totalCr ? "ops-ok-banner" : "ops-bad-banner"}
        style={{ marginBottom: "16px" }}
      >
        {totalDr === totalCr
          ? `✓ Global check: total debits equal total credits. Imbalance ${inr(0)}`
          : "Ledger imbalance detected"}
      </div>

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>Trial balance</h3>
        </div>
        <DataTable columns={columns} rows={grouped} totalsRow={totalsRow} />
      </section>

      <div style={{ height: "16px" }} />

      <section className="ops-card">
        <div className="ops-card-h">
          <h3>Find a journal</h3>
        </div>
        <form
          className="ops-row"
          onSubmit={(e) => {
            e.preventDefault();
            openJournalModal(journalQuery);
          }}
        >
          <label className="ops-fld">
            <span>Journal id</span>
            <input
              type="search"
              value={journalQuery}
              onChange={(e) => setJournalQuery(e.target.value)}
              placeholder="JE-200123"
              autoComplete="off"
            />
          </label>
          <button
            type="submit"
            className="ops-btn"
            style={{ alignSelf: "flex-end" }}
          >
            Open
          </button>
        </form>

        <p className="muted small" style={{ margin: "10px 0 0" }}>
          Latest:{" "}
          {latestJournals.map((j, idx) => (
            <span key={j.id}>
              {idx > 0 && " · "}
              <button
                type="button"
                className="ops-link mono"
                onClick={() => openJournalModal(j.id)}
              >
                {j.id}
              </button>
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}

export default OpsLedgerPage;
