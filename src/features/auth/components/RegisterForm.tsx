import { useState } from "react";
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

/* ---------- Validation rules ---------- */
const NAME_REGEX = /^[A-Z][a-zA-Z ]*$/; // must start with a capital letter
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.com$/i; // must have @ and end with .com
const MOBILE_REGEX = /^[6-9]\d{9}$/; // 10 digits, starts with 6, 7, 8 or 9
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;

const NAME_MSG = "Must start with a capital letter (letters only)";
const EMAIL_MSG = "Enter a valid email containing @ and ending with .com (e.g. name@example.com)";
const MOBILE_MSG = "Must be 10 digits and start with 6, 7, 8 or 9";
const PASSWORD_MSG =
  "Min 8 characters with uppercase, lowercase, number and special character";
const CONFIRM_MSG = "Passwords do not match";

function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <span
      role="alert"
      className="text-[11px] font-normal"
      style={{ color: "var(--bad)" }}
    >
      {message}
    </span>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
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
  );
}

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Show an error once the user typed something, or after a submit attempt
  const firstNameError =
    (firstName || submitAttempted) && !NAME_REGEX.test(firstName.trim())
      ? NAME_MSG
      : null;
  const lastNameError =
    (lastName || submitAttempted) && !NAME_REGEX.test(lastName.trim())
      ? NAME_MSG
      : null;
  const emailError =
    (email || submitAttempted) && !EMAIL_REGEX.test(email.trim())
      ? EMAIL_MSG
      : null;
  const mobileError =
    (mobile || submitAttempted) && !MOBILE_REGEX.test(mobile)
      ? MOBILE_MSG
      : null;
  const passwordError =
    (password || submitAttempted) && !PASSWORD_REGEX.test(password)
      ? PASSWORD_MSG
      : null;
  const confirmError =
    (confirmPassword || submitAttempted) && confirmPassword !== password
      ? CONFIRM_MSG
      : null;

  const hasErrors =
    !!firstNameError ||
    !!lastNameError ||
    !!emailError ||
    !!mobileError ||
    !!passwordError ||
    !!confirmError;

  const handleSubmit = (e: FormEvent) => {
    setSubmitAttempted(true);
    if (
      !NAME_REGEX.test(firstName.trim()) ||
      !NAME_REGEX.test(lastName.trim()) ||
      !EMAIL_REGEX.test(email.trim()) ||
      !MOBILE_REGEX.test(mobile) ||
      !PASSWORD_REGEX.test(password) ||
      confirmPassword !== password ||
      hasErrors
    ) {
      e.preventDefault();
      return;
    }
    void onSubmit(e);
  };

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

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>First name</span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => onFirstNameChange(e.target.value)}
              placeholder="enter your FirstName"
              maxLength={100}
              autoComplete="given-name"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: firstNameError ? "var(--bad)" : "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
            <FieldError message={firstNameError} />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>Last name</span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => onLastNameChange(e.target.value)}
              placeholder="Enter your LastName"
              maxLength={100}
              autoComplete="family-name"
              required
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: lastNameError ? "var(--bad)" : "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
            <FieldError message={lastNameError} />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Username</span>
          <input
            type="text"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            placeholder="enter your userName(3-64 characters)"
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
            placeholder="you@gmail.com"
            autoComplete="email"
            required
            className="w-full rounded-md border px-3 py-2 text-sm font-normal"
            style={{
              borderColor: emailError ? "var(--bad)" : "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
          <FieldError message={emailError} />
        </label>

        <label className="flex flex-col gap-1.5 text-xs font-semibold">
          <span>Mobile number</span>
          <input
            type="tel"
            value={mobile}
            onChange={(e) =>
              onMobileChange(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="10 digits starting with 6, 7, 8 or 9"
            inputMode="numeric"
            maxLength={10}
            required
            className="w-full rounded-md border px-3 py-2 text-sm font-normal tabular-nums"
            style={{
              borderColor: mobileError ? "var(--bad)" : "var(--line-2)",
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
            }}
          />
          <FieldError message={mobileError} />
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
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                placeholder="Min. 8 characters"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
                className="w-full rounded-md border px-3 py-2 pr-10 text-sm font-normal"
                style={{
                  borderColor: passwordError ? "var(--bad)" : "var(--line-2)",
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
                <EyeIcon open={showPassword} />
              </button>
            </div>
            <FieldError message={passwordError} />
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>Confirm password</span>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
                placeholder="Re-enter password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
                className="w-full rounded-md border px-3 py-2 pr-10 text-sm font-normal"
                style={{
                  borderColor: confirmError ? "var(--bad)" : "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-0"
                style={{ color: "var(--ink-2)" }}
              >
                <EyeIcon open={showConfirmPassword} />
              </button>
            </div>
            <FieldError message={confirmError} />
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
