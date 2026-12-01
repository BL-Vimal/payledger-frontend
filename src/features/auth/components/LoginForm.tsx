import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { UserRole } from "../../../shared/types/auth";

export interface LoginFormProps {
  email: string;
  password: string;
  errorMsg: string | null;
  successBanner: string | null;
  isSubmitting: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: FormEvent) => Promise<void>;
  onDemoLogin: (role: UserRole) => Promise<void>;
}

export function LoginForm({
  email,
  password,
  errorMsg,
  successBanner,
  isSubmitting,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onDemoLogin,
}: LoginFormProps) {
  return (
    <div className="space-y-4">
      {successBanner && (
        <div
          role="status"
          className="rounded-md border p-3 text-xs font-semibold"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--ok) 12%, var(--surface))",
            borderColor: "var(--ok)",
            color: "var(--ok)",
          }}
        >
          ✓ {successBanner}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border p-3 text-xs font-semibold"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--bad) 10%, var(--surface))",
            borderColor: "var(--bad)",
            color: "var(--bad)",
          }}
        >
          {errorMsg}
        </div>
      )}

      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Email address</span>
          <input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="w-full rounded-md border px-3 py-2.5 text-sm font-normal"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            className="w-full rounded-md border px-3 py-2.5 text-sm font-normal"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-md px-4 py-2.5 text-[13px] font-semibold cursor-pointer transition disabled:opacity-60"
          style={{
            backgroundColor: "var(--primary)",
            color: "var(--primary-ink)",
          }}
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="pt-2">
        <div className="relative flex items-center py-2">
          <div
            className="flex-grow border-t"
            style={{ borderColor: "var(--line)" }}
          />
          <span
            className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider"
            style={{ color: "var(--ink-3)" }}
          >
            Quick test login
          </span>
          <div
            className="flex-grow border-t"
            style={{ borderColor: "var(--line)" }}
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void onDemoLogin("CUSTOMER")}
            className="rounded-md border px-3 py-2 text-xs font-semibold cursor-pointer transition hover:bg-[var(--primary-soft)] disabled:opacity-60"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          >
            Customer (Rohan)
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void onDemoLogin("OPERATIONS")}
            className="rounded-md border px-3 py-2 text-xs font-semibold cursor-pointer transition hover:bg-[var(--primary-soft)] disabled:opacity-60"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          >
            Operations (Neha)
          </button>
        </div>
      </div>

      <p
        className="m-0 pt-2 text-center text-xs"
        style={{ color: "var(--ink-2)" }}
      >
        New to PayLedger?{" "}
        <Link
          to={ROUTES.AUTH.REGISTER}
          className="font-semibold no-underline hover:underline"
          style={{ color: "var(--primary)" }}
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default LoginForm;
