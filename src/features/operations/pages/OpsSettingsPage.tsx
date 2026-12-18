import DataTable, { type DataTableColumn } from "../components/DataTable";
import { UserLifecycleCard } from "../components/UserLifecycleCard";
import { useOperations } from "../context/OperationsContext";
import type { FraudRule } from "../types/operations.types";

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

const RULE_COLUMNS: DataTableColumn<RuleRow>[] = [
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
  },
  {
    key: "on",
    label: "Enabled",
    nosort: true,
    render: (r) => (r.on ? "Yes" : "No"),
  },
];

function OpsSettingsPage() {
  const { settingsTab, setSettingsTab } = useOperations();

  const tierRows: TierLimitRow[] = [];
  const ruleRows: RuleRow[] = [];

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
            <DataTable
              columns={TIER_COLUMNS}
              rows={tierRows}
              emptyText="No tier limits returned by the backend."
            />
          </section>

          <div style={{ height: "16px" }} />

          <UserLifecycleCard />
        </>
      ) : (
        <section className="ops-card">
          <div className="ops-card-h">
            <h3>Rules</h3>
          </div>
          <DataTable
            columns={RULE_COLUMNS}
            rows={ruleRows}
            emptyText="No fraud rules returned by the backend."
          />
        </section>
      )}
    </div>
  );
}

export default OpsSettingsPage;
