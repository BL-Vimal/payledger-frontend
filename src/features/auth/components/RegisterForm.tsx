import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { CustomerSignupRole } from "../../../shared/types/auth";

export interface RegisterFormProps {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  role: CustomerSignupRole;
  errorMsg: string | null;
  isSubmitting: boolean;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onMobileChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onRoleChange: (role: CustomerSignupRole) => void;
  onSubmit: (e: FormEvent) => Promise<void>;
}

const ROLE_OPTIONS: {
  value: CustomerSignupRole;
  label: string;
  hint: string;
}[] = [
  {
    value: "CUSTOMER",
    label: "Customer",
    hint: "Personal wallet, add money & P2P transfers",
  },
  {
    value: "MERCHANT",
    label: "Merchant",
    hint: "Accept merchant QR & wallet payments",
  },
];

export function RegisterForm({
  firstName,
  lastName,
  username,
  email,
  mobile,
  password,
  confirmPassword,
  role,
  errorMsg,
  isSubmitting,
  onFirstNameChange,
  onLastNameChange,
  onUsernameChange,
  onEmailChange,
  onMobileChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onRoleChange,
  onSubmit,
}: RegisterFormProps) {
  return (
    <div className="space-y-4">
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

      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>First name</span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => onFirstNameChange(e.target.value)}
              placeholder="Rohan"
              maxLength={100}
              autoComplete="given-name"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>Last name</span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => onLastNameChange(e.target.value)}
              placeholder="Sharma"
              maxLength={100}
              autoComplete="family-name"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Username</span>
          <input
            type="text"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="rohan_sharma (3-64 characters)"
            minLength={3}
            maxLength={64}
            autoComplete="username"
            required
            className="w-full rounded-md border px-3 py-2 text-sm font-normal"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Email address</span>
          <input
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
            className="w-full rounded-md border px-3 py-2 text-sm font-normal"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Mobile number</span>
          <input
            type="tel"
            value={mobile}
            onChange={(e) => onMobileChange(e.target.value)}
            placeholder="10 digits starting with 6-9"
            inputMode="numeric"
            maxLength={10}
            required
            className="w-full rounded-md border px-3 py-2 text-sm font-normal tabular-nums"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
        </label>

        <div className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Account type</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ROLE_OPTIONS.map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onRoleChange(option.value)}
                  className="rounded-md border p-2.5 text-left cursor-pointer transition"
                  style={{
                    borderColor: selected ? "var(--primary)" : "var(--line-2)",
                    backgroundColor: selected
                      ? "var(--primary-soft)"
                      : "var(--surface-2)",
                    color: selected ? "var(--primary)" : "var(--ink)",
                  }}
                >
                  <div className="text-xs font-bold">{option.label}</div>
                  <div
                    className="mt-0.5 text-[11px] font-normal"
                    style={{ color: "var(--ink-2)" }}
                  >
                    {option.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Min. 8 characters"
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>Confirm password</span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => onConfirmPasswordChange(e.target.value)}
              placeholder="Re-enter password"
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-md px-4 py-2.5 text-[13px] font-semibold cursor-pointer transition disabled:opacity-60"
          style={{
            backgroundColor: "var(--primary)",
            color: "var(--primary-ink)",
          }}
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p
        className="m-0 pt-2 text-center text-xs"
        style={{ color: "var(--ink-2)" }}
      >
        Already have an account?{" "}
        <Link
          to={ROUTES.AUTH.LOGIN}
          className="font-semibold no-underline hover:underline"
          style={{ color: "var(--primary)" }}
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default RegisterForm;
