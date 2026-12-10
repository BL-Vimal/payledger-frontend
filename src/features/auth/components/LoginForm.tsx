import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { AuthRealmSelector } from "../../../shared/types/auth";

export interface LoginFormProps {
  username: string;
  password: string;
  realm: AuthRealmSelector;
  errorMsg: string | null;
  successBanner: string | null;
  isSubmitting: boolean;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRealmChange: (realm: AuthRealmSelector) => void;
  onSubmit: (e: FormEvent) => Promise<void>;
}

const REALM_OPTIONS: { value: AuthRealmSelector; label: string }[] = [
  { value: "customer", label: "Customer Portal" },
  { value: "staff", label: "Staff / Operations" },
];

export function LoginForm({
  username,
  password,
  realm,
  errorMsg,
  successBanner,
  isSubmitting,
  onUsernameChange,
  onPasswordChange,
  onRealmChange,
  onSubmit,
}: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);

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
        <div className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Portal realm</span>
          <div className="grid grid-cols-2 gap-2">
            {REALM_OPTIONS.map((option) => {
              const selected = realm === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onRealmChange(option.value)}
                  className="rounded-md border px-3 py-2 text-xs font-semibold cursor-pointer transition"
                  style={{
                    borderColor: selected ? "var(--primary)" : "var(--line-2)",
                    backgroundColor: selected
                      ? "var(--primary-soft)"
                      : "var(--surface-2)",
                    color: selected ? "var(--primary)" : "var(--ink)",
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Username</span>
          <input
            type="text"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="e.g. rohan_sharma"
            autoComplete="username"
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
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-md border px-3 py-2.5 pr-10 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0"
              style={{ color: "var(--ink-2)" }}
            >
              {showPassword ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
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
