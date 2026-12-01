import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useTheme } from "../../app/providers/ThemeContext";
import { ROUTES } from "../../app/router/routes";
import { useAuth } from "../../features/auth/hooks/useAuth";

const navigation = [
  { label: "Dashboard", path: ROUTES.OPERATIONS.DASHBOARD },
  { label: "Transactions", path: ROUTES.OPERATIONS.TRANSACTIONS },
  { label: "KYC", path: ROUTES.OPERATIONS.KYC },
  { label: "Fraud", path: ROUTES.OPERATIONS.FRAUD },
  { label: "Reconciliation", path: ROUTES.OPERATIONS.RECONCILIATION },
  { label: "Ledger", path: ROUTES.OPERATIONS.LEDGER },
  { label: "Adjustments", path: ROUTES.OPERATIONS.ADJUSTMENTS },
  { label: "Settings", path: ROUTES.OPERATIONS.SETTINGS },
];

function OperationsLayout() {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
  };

  const navLinkClass =
    "whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium no-underline transition";

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <header
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-6"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div>
          <h1 className="m-0 text-lg font-bold tracking-tight">
            PayLedger Operations
          </h1>
          <small className="text-[11.5px]" style={{ color: "var(--ink-3)" }}>
            Back-office risk, KYC &amp; ledger portal
          </small>
        </div>

        <div className="flex items-center gap-2.5">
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
            className="flex h-9 w-9 items-center justify-center rounded-md border text-xs cursor-pointer"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
        </div>
      </header>

      {/* Mobile Navigation */}
      <nav
        className="flex gap-2 overflow-x-auto border-b p-3 md:hidden"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={navLinkClass}
            style={({ isActive }) =>
              isActive
                ? {
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                  }
                : { color: "var(--ink)" }
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex min-h-[calc(100vh-65px)]">
        {/* Desktop Sidebar */}
        <aside
          className="hidden w-64 shrink-0 border-r p-4 md:block"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--line)",
          }}
        >
          <nav className="flex flex-col gap-1.5">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={navLinkClass}
                style={({ isActive }) =>
                  isActive
                    ? {
                        backgroundColor: "var(--primary-soft)",
                        color: "var(--primary)",
                      }
                    : { color: "var(--ink)" }
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default OperationsLayout;
