import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useTheme } from "../../app/providers/ThemeContext";
import { ROUTES } from "../../app/router/routes";
import { useAuth } from "../../features/auth/hooks/useAuth";
import {
  fetchWalletPinStatus,
  hasWalletPinSet,
} from "../../features/wallet/api/wallet.api";
import { PinRecoveryModal } from "../../features/wallet/components/PinRecoveryModal";
import { SetPinModal } from "../../features/wallet/components/SetPinModal";
import type { WalletPinStatus } from "../../features/wallet/types/wallet.types";
import type { ApiError } from "../../shared/types/api";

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
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [changePinModalOpen, setChangePinModalOpen] = useState(false);
  const [savedPinUserId, setSavedPinUserId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const pinStatusQuery = useQuery<WalletPinStatus, ApiError>({
    queryKey: ["wallet", "pin", user?.id ?? "guest"] as const,
    queryFn: fetchWalletPinStatus,
    enabled: Boolean(user?.id),
    staleTime: 30_000,
    retry: 1,
  });

  const isPinSet =
    pinStatusQuery.data?.pinSet ??
    ((Boolean(user?.id) && savedPinUserId === user?.id) || hasWalletPinSet());

  const handleLogout = () => {
    logout();
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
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
          <div
            className="hidden sm:flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs"
            style={{
              borderColor: "var(--line)",
              backgroundColor: "var(--surface-2)",
            }}
          >
            <span className="font-semibold">{user?.name ?? "Customer"}</span>
            <span style={{ color: "var(--ink-3)" }}>· Customer</span>
          </div>

          <button
            type="button"
            onClick={() =>
              isPinSet ? setChangePinModalOpen(true) : setPinModalOpen(true)
            }
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold cursor-pointer transition hover:opacity-90"
            style={
              isPinSet
                ? {
                    borderColor: "var(--line-2)",
                    backgroundColor: "var(--surface)",
                    color: "var(--ink)",
                  }
                : {
                    borderColor: "var(--primary)",
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                  }
            }
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>{isPinSet ? "Change PIN" : "Set PIN"}</span>
          </button>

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
          <Outlet />
        </main>
      </div>

      {pinModalOpen && (
        <SetPinModal
          onClose={() => setPinModalOpen(false)}
          onSaved={() => {
            setSavedPinUserId(user?.id ?? "__active__");
            void queryClient.invalidateQueries({ queryKey: ["wallet", "pin"] });
          }}
        />
      )}

      {changePinModalOpen && (
        <PinRecoveryModal
          userEmail={user?.email}
          onClose={() => setChangePinModalOpen(false)}
          onCompleted={() => {
            void queryClient.invalidateQueries({ queryKey: ["wallet", "pin"] });
          }}
        />
      )}
    </div>
  );
}

export default CustomerLayout;