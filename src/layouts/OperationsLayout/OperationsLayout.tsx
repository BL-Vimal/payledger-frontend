import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useTheme } from "../../app/providers/ThemeContext";
import { ROUTES } from "../../app/router/routes";
import { useAuth } from "../../features/auth/hooks/useAuth";
import GlobalSearch from "../../features/operations/components/GlobalSearch";
import {
  OpsNavIcon,
  type OpsNavKey,
} from "../../features/operations/components/OperationsIcons";
import { useOperations } from "../../features/operations/context/OperationsContext";
import OperationsProvider from "../../features/operations/context/OperationsProvider";
import {
  ADJS,
  CASES,
  KYCS,
  RECON,
} from "../../features/operations/data/mockLedgerEngine";
import "../../features/operations/styles/operations.css";

interface OpsNavItem {
  key: OpsNavKey;
  to: string;
  label: string;
}

const OPS_NAV: OpsNavItem[] = [
  { key: "ops", to: ROUTES.OPERATIONS.DASHBOARD, label: "Dashboard" },
  { key: "ops-txns", to: ROUTES.OPERATIONS.TRANSACTIONS, label: "Transactions" },
  { key: "ops-kyc", to: ROUTES.OPERATIONS.KYC, label: "KYC queue" },
  { key: "ops-fraud", to: ROUTES.OPERATIONS.FRAUD, label: "Fraud review" },
  {
    key: "ops-recon",
    to: ROUTES.OPERATIONS.RECONCILIATION,
    label: "Reconciliation",
  },
  { key: "ops-ledger", to: ROUTES.OPERATIONS.LEDGER, label: "Ledger" },
  {
    key: "ops-adjust",
    to: ROUTES.OPERATIONS.ADJUSTMENTS,
    label: "Adjustments",
  },
  {
    key: "ops-config",
    to: ROUTES.OPERATIONS.SETTINGS,
    label: "Limits and rules",
  },
];

function OperationsLayoutShell() {
  const [navOpen, setNavOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // Read version so badge counts reactively update on every ops decision
  const { version } = useOperations();
  void version;

  const handleLogout = () => {
    logout();
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
  };

  const counts: Partial<Record<OpsNavKey, number>> = {
    "ops-fraud": CASES.filter((c) => c.status === "Open").length,
    "ops-kyc": KYCS.filter(
      (k) => k.status === "Submitted" || k.status === "Recommended"
    ).length,
    "ops-recon": RECON.exceptions.filter((e) => e.status === "Open").length,
    "ops-adjust": ADJS.filter((a) => a.status === "Pending").length,
  };

  return (
    <div
      className="min-h-screen px-4 pb-10"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      {/* Sticky Top App Bar */}
      <header
        className="sticky top-0 z-25 -mx-4 flex min-h-[60px] flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <button
          type="button"
          onClick={() => setNavOpen((prev) => !prev)}
          aria-label="Open navigation"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border lg:hidden"
          style={{
            borderColor: "var(--line)",
            backgroundColor: "var(--surface)",
          }}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <div className="flex items-center gap-3">
          <div
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--primary-ink)",
            }}
            aria-hidden="true"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="6" width="18" height="13" rx="2" />
              <path d="M3 10h18M16 15h2" />
            </svg>
          </div>
          <div>
            <h1 className="m-0 text-base font-bold leading-tight tracking-tight whitespace-nowrap">
              PayLedger
            </h1>
            <small
              className="block text-[11.5px] whitespace-nowrap"
              style={{ color: "var(--ink-3)" }}
            >
              Operations console · test mode
            </small>
          </div>
        </div>

        <div className="ml-auto flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <GlobalSearch />

          <div
            className="hidden sm:flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs"
            style={{
              borderColor: "var(--line)",
              backgroundColor: "var(--surface-2)",
            }}
          >
            <span className="font-semibold">{user?.name ?? "Operations"}</span>
            <span style={{ color: "var(--ink-3)" }}>· Operations</span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[36px] rounded-md border px-3 py-1 text-xs font-semibold cursor-pointer transition hover:bg-[var(--surface-2)]"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            Sign out
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border transition hover:bg-[var(--surface-2)]"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            {theme === "dark" ? (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Shell: 200px left rail + main content */}
      <div className="grid grid-cols-1 gap-7 pt-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        {navOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/35 lg:hidden"
            onClick={() => setNavOpen(false)}
            aria-hidden="true"
          />
        )}

        <nav
          aria-label="Main"
          className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col gap-0.5 border-r p-4 transition-transform duration-200 lg:sticky lg:top-[80px] lg:z-auto lg:w-auto lg:translate-x-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          style={{
            backgroundColor: navOpen ? "var(--surface)" : undefined,
            borderColor: "var(--line)",
          }}
        >
          {OPS_NAV.map((item) => {
            const badgeCount = counts[item.key] || 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setNavOpen(false)}
                className="flex items-center gap-2.5 rounded-[20px] px-3 py-[9px] text-sm font-medium no-underline transition-colors hover:bg-[var(--surface)]"
                style={({ isActive }) =>
                  isActive
                    ? {
                        backgroundColor: "var(--primary-soft)",
                        color: "var(--primary)",
                      }
                    : {
                        color: "var(--ink)",
                      }
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      style={{
                        color: isActive ? "var(--primary)" : "var(--ink-3)",
                      }}
                    >
                      <OpsNavIcon name={item.key} />
                    </span>
                    <span>{item.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className="ml-auto text-[11.5px] font-bold"
                        style={{ color: "var(--ink-2)" }}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          <p
            className="mx-3 mt-[18px] mb-0 text-[11px] leading-relaxed"
            style={{ color: "var(--ink-3)" }}
          >
            Prototype with fictional users. Test-mode money only; every balance
            is computed from a real double-entry ledger in this page.
          </p>
        </nav>

        <main className="ops-scope min-w-0" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function OperationsLayout() {
  return (
    <OperationsProvider>
      <OperationsLayoutShell />
    </OperationsProvider>
  );
}

export default OperationsLayout;
