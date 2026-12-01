import type { ReactNode } from "react";
import { useTheme } from "../../../app/providers/ThemeContext";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 py-8"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <div className="mb-5 flex w-full max-w-[440px] items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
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
            <div className="text-base font-bold leading-tight tracking-tight">
              PayLedger
            </div>
            <div className="text-[11px]" style={{ color: "var(--ink-3)" }}>
              Digital Wallet &amp; Ledger Platform
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          className="flex h-8 w-8 items-center justify-center rounded-md border text-xs cursor-pointer"
          style={{
            borderColor: "var(--line-2)",
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
          }}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
      </div>

      <section
        className="w-full max-w-[440px] rounded-[12px] border p-6"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
          boxShadow: "var(--shadow)",
        }}
      >
        <div className="mb-5">
          <h1 className="m-0 text-xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            {subtitle}
          </p>
        </div>
        {children}
      </section>
    </div>
  );
}

export default AuthShell;
