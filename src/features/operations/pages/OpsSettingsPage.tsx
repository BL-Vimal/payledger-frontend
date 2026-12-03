import DataTable, { type DataTableColumn } from "../components/DataTable";
import { UserLifecycleCard } from "../components/UserLifecycleCard";
import { useOperations } from "../context/OperationsContext";
import {
  RULES,
  TH,
  TIERS,
  toggleRuleEnabled,
  updateRuleWeight,
  updateThreshold,
} from "../data/mockLedgerEngine";
import type { FraudRule } from "../types/operations.types";
import { inr0 } from "../utils/formatters";

interface TierLimitRow {
  id: string;
  n: string;
  b: string | number;
  f: string | number;
}

const TIER_COLUMNS: DataTableColumn<TierLimitRow>[] = [
  { key: "n", label: "Limit" },
  { key: "b", label: "Basic", numeric: true },
  { key: "f", label: "Full KYC", numeric: true },
];

type RuleRow = FraudRule & { id: string };

function OpsSettingsPage() {
  const { version, bumpVersion, showToast, settingsTab, setSettingsTab } =
    useOperations();
  void version;

  const tierRows: TierLimitRow[] = [
    {
      id: "1",
      n: "Balance cap",
      b: inr0(TIERS.BASIC.cap),
      f: inr0(TIERS.FULL.cap),
    },
    {
      id: "2",
      n: "Money added per month",
      b: inr0(TIERS.BASIC.load),
      f: inr0(TIERS.FULL.load),
    },
    {
      id: "3",
      n: "P2P per day",
      b: "Not allowed",
      f: inr0(TIERS.FULL.p2p),
    },
    {
      id: "4",
      n: "Transactions per day",
      b: TIERS.BASIC.count,
      f: TIERS.FULL.count,
    },
  ];

  const ruleRows: RuleRow[] = RULES.map((r) => ({ ...r, id: r.code }));

  const ruleColumns: DataTableColumn<RuleRow>[] = [
    {
      key: "code",
      label: "Rule",
      render: (r) => (
        <>
          <b className="mono small">{r.code}</b>
          <div className="muted small">{r.desc}</div>
        </>
      ),
    },
    {
      key: "weight",
      label: "Weight",
      numeric: true,
      render: (r) => (
        <input
          type="number"
          min="0"
          max="100"
          value={r.weight}
          aria-label={`Weight for ${r.code}`}
          style={{ width: "76px" }}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            if (!Number.isNaN(val) && val >= 0) {
              updateRuleWeight(r.code, val);
              bumpVersion();
            }
          }}
        />
      ),
    },
    {
      key: "on",
      label: "Enabled",
      nosort: true,
      render: (r) => (
        <label className="ops-sw">
          <input
            type="checkbox"
            checked={r.on}
            aria-label={`Enable ${r.code}`}
            onChange={(e) => {
              const msg = toggleRuleEnabled(r.code, e.target.checked);
              showToast(msg);
              bumpVersion();
            }}
          />
          <span />
        </label>
      ),
    },
  ];

  return (
    <div>
      <div className="ops-ph">
        <div>
          <h2>Limits and rules</h2>
          <p className="ops-sub">Platform admin configuration</p>
        </div>
      </div>

      <div className="ops-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={settingsTab === "tiers"}
          className={`ops-tab ${settingsTab === "tiers" ? "on" : ""}`}
          onClick={() => setSettingsTab("tiers")}
        >
          Tiers and limits
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={settingsTab === "rules"}
          className={`ops-tab ${settingsTab === "rules" ? "on" : ""}`}
          onClick={() => setSettingsTab("rules")}
        >
          Fraud rules
        </button>
      </div>

      {settingsTab === "tiers" ? (
        <>
          <section className="ops-card">
            <div className="ops-card-h">
              <h3>Tiers and limits</h3>
            </div>
            <DataTable columns={TIER_COLUMNS} rows={tierRows} />
            <p className="ops-card-f">
              Sample defaults from the SRS; compliance to confirm before any
              real-money use. Changes are versioned and audit-logged.
            </p>
          </section>

          <div style={{ height: "16px" }} />

          <UserLifecycleCard />
        </>
      ) : (
        <>
          <section className="ops-card">
            <div className="ops-card-h">
              <h3>Thresholds</h3>
            </div>
            <div className="ops-bar" style={{ margin: 0 }}>
              <label className="ops-fld">
                <span>Hold for review at score</span>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={TH.review}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v > 0) {
                      updateThreshold("review", v);
                      bumpVersion();
                    }
                  }}
                />
              </label>

              <label className="ops-fld">
                <span>Block at score</span>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={TH.block}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v > 0) {
                      updateThreshold("block", v);
                      bumpVersion();
                    }
                  }}
                />
              </label>
            </div>
            <p className="ops-card-f">
              Try lowering the review threshold, then send money as the
              customer.
            </p>
          </section>

          <div style={{ height: "16px" }} />

          <section className="ops-card">
            <div className="ops-card-h">
              <h3>Rules</h3>
            </div>
            <DataTable columns={ruleColumns} rows={ruleRows} />
            <p className="ops-card-f">
              In this prototype only velocity, amount spike and new payee are
              evaluated live.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

export default OpsSettingsPage;
