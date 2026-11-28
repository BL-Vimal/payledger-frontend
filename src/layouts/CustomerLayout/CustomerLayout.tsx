 feature/Wallet_Home_Page
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useTheme } from "../../app/providers/ThemeContext";
import { ROUTES } from "../../app/router/routes";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: ROUTES.CUSTOMER.WALLET,
    label: "Home",
    end: true,
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 11l9-7 9 7v9H3z" />
        <path d="M9 20v-6h6v6" />
      </svg>
    ),
  },
  {
    to: `${ROUTES.CUSTOMER.WALLET}/add`,
    label: "Add money",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    ),
  },
  {
    to: `${ROUTES.CUSTOMER.WALLET}/send`,
    label: "Send money",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 12l16-8-6 16-3-7z" />
      </svg>
    ),
  },
  {
    to: `${ROUTES.CUSTOMER.WALLET}/pay`,
    label: "Pay merchant",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="4" width="6" height="6" />
        <rect x="14" y="4" width="6" height="6" />
        <rect x="4" y="14" width="6" height="6" />
        <path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2" />
      </svg>
    ),
  },
  {
    to: ROUTES.CUSTOMER.TRANSACTIONS,
    label: "Activity",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    ),
  },
  {
    to: ROUTES.CUSTOMER.STATEMENTS,
    label: "Statement",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M9 12h7M9 16h7" />
      </svg>
    ),
  },
  {
    to: ROUTES.CUSTOMER.PROFILE,
    label: "Profile and KYC",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1-4 4.2-6 8-6s7 2 8 6" />
      </svg>
    ),
  },
];

function CustomerLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const [viewAs, setViewAs] = useState<"customer" | "operations">("customer");
  const { theme, setTheme } = useTheme();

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
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border lg:hidden cursor-pointer"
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
            <h1 className="m-0 text-base font-bold leading-tight tracking-tight">
              PayLedger
            </h1>
            <small
              className="block text-[11.5px]"
              style={{ color: "var(--ink-3)" }}
            >
              Wallet · test mode
            </small>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs">
            <span style={{ color: "var(--ink-2)" }}>View as</span>
            <select
              aria-label="View as"
              value={viewAs}
              onChange={(e) =>
                setViewAs(e.target.value as "customer" | "operations")
              }
              className="min-h-[36px] rounded-md border px-2.5 py-1 text-[13px]"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
              }}
            >
              <option value="customer">Customer (Rohan Sharma)</option>
              <option value="operations">Operations (Neha Iyer)</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle theme"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-md border cursor-pointer transition hover:bg-[var(--surface-2)]"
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
          className={`fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col gap-0.5 border-r p-4 transition-transform duration-200 lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          style={{
            backgroundColor: navOpen ? "var(--surface)" : undefined,
            borderColor: "var(--line)",
          }}
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setNavOpen(false)}
              className="flex items-center gap-2.5 rounded-[20px] px-3 py-2.5 text-sm font-medium no-underline transition-colors"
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
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}

          <p
            className="mx-3 mt-4 mb-0 text-[11px] leading-relaxed"
            style={{ color: "var(--ink-3)" }}
          >
            Prototype with fictional users. Test-mode money only; every balance
            is computed from a double-entry ledger.
          </p>
        </nav>

        <main className="min-w-0">
=======
import { NavLink, Outlet } from "react-router-dom";
import { ROUTES } from "../../app/router/routes";

const navigation = [
  { label: "Wallet", path: ROUTES.CUSTOMER.WALLET },
  { label: "Transactions", path: ROUTES.CUSTOMER.TRANSACTIONS },
  { label: "Statements", path: ROUTES.CUSTOMER.STATEMENTS },
  { label: "Profile", path: ROUTES.CUSTOMER.PROFILE },
];

function CustomerLayout() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition ${
      isActive
        ? "bg-blue-600 text-white"
        : "text-gray-600 hover:bg-gray-100"
    }`;

  return (
    <div className="min-h-screen">
      <header className="border-b px-4 py-4 sm:px-6">
        <h1 className="text-xl font-semibold">PayLedger</h1>
      </header>

      {/* Mobile Navigation */}
      <nav className="flex gap-2 overflow-x-auto border-b p-3 md:hidden">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={navLinkClass}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex min-h-[calc(100vh-65px)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r p-4 md:block">
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
dev
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default CustomerLayout;
