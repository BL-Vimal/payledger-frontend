import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Loader from "../../../shared/components/Loader/Loader";
import { formatDeviceLastUsed } from "../../../shared/utils/deviceSessions";
import {
  maskAadhaarNumber,
  validateAadhaarInput,
} from "../api/wallet.api";
import { ChangeContactModal } from "../components/ChangeContactModal";
import { useProfileKyc } from "../hooks/useProfileKyc";
import {
  formatWalletTimestamp,
  KYC_STATUS_LABELS,
  MAX_CONTACT_CHANGE_ATTEMPTS,
  type ContactVerificationChannel,
  type KycStatus,
} from "../types/wallet.types";

const KYC_STATUS_COLOR: Record<KycStatus, string> = {
  APPROVED: "var(--ok)",
  SUBMITTED: "var(--warn)",
  RECOMMENDED: "var(--warn)",
  REJECTED: "var(--bad)",
  NOT_STARTED: "var(--nm)",
};

const TIER_LIMIT_ROWS = [
  { label: "Balance cap", basic: "₹10,000", full: "₹2,00,000" },
  { label: "Money added per month", basic: "₹10,000", full: "₹2,00,000" },
  { label: "Send to people per day", basic: "Not allowed", full: "₹50,000" },
  { label: "Transactions per day", basic: "10", full: "20" },
];

function KeyValueRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-[13px]">
      <dt style={{ color: "var(--ink-2)" }}>{label}</dt>
      <dd
        className="m-0 text-right font-semibold"
        style={mono ? { fontFamily: "var(--f-mono)" } : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

function VerificationStatusCard({
  title,
  targetValue,
  isVerified,
  verifiedAt,
  channel,
  isSending,
  onVerifyClick,
}: {
  title: string;
  targetValue: string;
  isVerified: boolean;
  verifiedAt?: string | null;
  channel: ContactVerificationChannel;
  isSending: boolean;
  onVerifyClick: (channel: ContactVerificationChannel) => void;
}) {
  const accentColor = isVerified ? "var(--ok)" : "var(--warn)";

  return (
    <div
      className="flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 transition-colors"
      style={{
        backgroundColor: `color-mix(in srgb, ${accentColor} ${isVerified ? "10%" : "7%"}, var(--surface))`,
        borderColor: `color-mix(in srgb, ${accentColor} ${isVerified ? "42%" : "30%"}, transparent)`,
      }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
            color: accentColor,
            border: `1px solid color-mix(in srgb, ${accentColor} 38%, transparent)`,
          }}
        >
          {isVerified ? "✓" : "!"}
        </span>
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold">{title}</div>
          <div
            className="truncate text-[11px]"
            style={{ color: "var(--ink-2)" }}
            title={targetValue}
          >
            {isVerified && verifiedAt
              ? `Verified ${formatWalletTimestamp(verifiedAt)}`
              : targetValue}
          </div>
        </div>
      </div>

      {isVerified ? (
        <span
          className="shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
          style={{
            color: "var(--ok)",
            backgroundColor: "color-mix(in srgb, var(--ok) 16%, transparent)",
          }}
        >
          Verified
        </span>
      ) : (
        <button
          id={`get-otp-${channel.toLowerCase()}`}
          type="button"
          disabled={isSending}
          onClick={() => onVerifyClick(channel)}
          className="shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            borderColor: "var(--primary)",
            backgroundColor: "var(--primary-soft)",
            color: "var(--primary)",
          }}
        >
          {isSending ? "Sending…" : "Get OTP"}
        </button>
      )}
    </div>
  );
}

const OTP_LENGTH = 6;

function OtpDigitBoxes({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (nextOtp: string) => void;
  disabled?: boolean;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] ?? "");

  const focusBox = (index: number) => {
    const target = inputRefs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
    target?.focus();
    target?.select();
  };

  const updateDigitAt = (index: number, rawDigit: string) => {
    const clean = rawDigit.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, idx) => (idx === index ? "" : d)).join("");
      onChange(next);
      return;
    }

    if (clean.length > 1) {
      const merged = [...digits];
      for (let offset = 0; offset < clean.length && index + offset < OTP_LENGTH; offset += 1) {
        merged[index + offset] = clean[offset];
      }
      onChange(merged.join("").slice(0, OTP_LENGTH));
      focusBox(Math.min(OTP_LENGTH - 1, index + clean.length));
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean;
    onChange(nextDigits.join(""));
    if (index < OTP_LENGTH - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[index]) {
        const next = digits.map((d, idx) => (idx === index ? "" : d)).join("");
        onChange(next);
      } else if (index > 0) {
        const next = digits
          .map((d, idx) => (idx === index - 1 ? "" : d))
          .join("");
        onChange(next);
        focusBox(index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusBox(Math.min(OTP_LENGTH - 1, pasted.length - 1));
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Enter 6-digit OTP"
    >
      {digits.map((digit, index) => {
        const isFilled = Boolean(digit);
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            disabled={disabled}
            aria-label={`OTP digit ${index + 1} of ${OTP_LENGTH}`}
            value={digit}
            onChange={(e) => updateDigitAt(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className="h-11 w-10 sm:w-11 rounded-lg border-2 text-center text-base font-bold transition-all focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25"
            style={{
              fontFamily: "var(--f-mono)",
              borderColor: isFilled ? "var(--primary)" : "var(--line-2)",
              backgroundColor: isFilled
                ? "color-mix(in srgb, var(--primary) 10%, var(--surface))"
                : "var(--surface)",
              color: "var(--ink)",
            }}
          />
        );
      })}
    </div>
  );
}

function OtpVerificationModal({
  channel,
  targetLabel,
  otpInput,
  testOtpCode,
  isSendingOtp,
  isVerifyingOtp,
  otpErrorMsg,
  onOtpChange,
  onResend,
  onVerify,
  onClose,
}: {
  channel: ContactVerificationChannel;
  targetLabel: string;
  otpInput: string;
  testOtpCode?: string;
  isSendingOtp: boolean;
  isVerifyingOtp: boolean;
  otpErrorMsg: string | null;
  onOtpChange: (value: string) => void;
  onResend: () => void;
  onVerify: (e: FormEvent) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const title =
    channel === "MOBILE" ? "Verify phone number" : "Verify email address";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="otp-modal-title"
        className="w-full max-w-[440px] overflow-hidden rounded-2xl border shadow-[var(--shadow)]"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "color-mix(in srgb, var(--primary) 40%, var(--line-2))",
          color: "var(--ink)",
        }}
      >
        <div
          className="flex items-start justify-between gap-3 px-5 py-4"
          style={{
            background:
              "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 72%, #1d4ed8) 100%)",
            color: "var(--primary-ink)",
          }}
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.16)",
                color: "var(--primary-ink)",
              }}
            >
              ✓
            </span>
            <div>
              <h3 id="otp-modal-title" className="m-0 text-base font-bold">
                {title}
              </h3>
              <p className="mt-0.5 mb-0 text-xs opacity-90">
                Enter the 6-digit verification code sent to <b>{targetLabel}</b>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close OTP dialog"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-sm font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              color: "var(--primary-ink)",
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={onVerify} className="space-y-3.5 p-5">
          {testOtpCode && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--primary) 10%, var(--surface))",
                borderColor:
                  "color-mix(in srgb, var(--primary) 32%, transparent)",
              }}
            >
              <span style={{ color: "var(--ink-2)" }}>
                Generated OTP for{" "}
                <b style={{ color: "var(--ink)" }}>{targetLabel}</b>
              </span>
              <div className="inline-flex items-center gap-1">
                {testOtpCode.split("").map((digit, idx) => (
                  <span
                    key={idx}
                    className="grid h-6 w-6 place-items-center rounded border text-xs font-bold"
                    style={{
                      fontFamily: "var(--f-mono)",
                      borderColor:
                        "color-mix(in srgb, var(--primary) 40%, transparent)",
                      backgroundColor: "var(--surface)",
                      color: "var(--primary)",
                    }}
                  >
                    {digit}
                  </span>
                ))}
              </div>
            </div>
          )}

          {otpErrorMsg && (
            <div
              role="alert"
              className="rounded-lg border px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
                color: "var(--bad)",
              }}
            >
              {otpErrorMsg}
            </div>
          )}

          <div className="flex justify-center py-1">
            <OtpDigitBoxes
              value={otpInput}
              onChange={onOtpChange}
              disabled={isVerifyingOtp}
            />
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            style={{ borderColor: "var(--line)" }}
          >
            <button
              type="button"
              onClick={onResend}
              disabled={isSendingOtp}
              className="text-xs font-semibold underline cursor-pointer disabled:opacity-50"
              style={{ color: "var(--primary)" }}
            >
              {isSendingOtp ? "Sending…" : "Resend OTP"}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "transparent",
                  color: "var(--ink-2)",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isVerifyingOtp || otpInput.length !== OTP_LENGTH}
                className="rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-45"
                style={{
                  backgroundColor: "var(--primary)",
                  color: "var(--primary-ink)",
                }}
              >
                {isVerifyingOtp ? "Verifying…" : "Verify OTP"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Customer Profile & KYC page (prototype screen C6).
 * Displays Account details with Phone & Email OTP verification, always-masked
 * Aadhaar & PAN KYC info, Tier limits, and Devices.
 */
function ProfilePage() {
  const [changeContactChannel, setChangeContactChannel] =
    useState<ContactVerificationChannel | null>(null);

  const {
    user,
    wallet,
    kyc,
    verification,
    aadhaarInput,
    panInput,
    isEditing,
    isLoading,
    isError,
    error,
    isSubmitting,
    errorMsg,
    successMsg,
    activeOtpChannel,
    otpInput,
    otpHint,
    sendingOtpByChannel,
    isVerifyingOtp,
    otpErrorMsg,
    otpSuccessMsg,
    customerSince,
    devices,
    currentDeviceId,
    contactChangeState,
    startEditing,
    cancelEditing,
    handleAadhaarChange,
    handlePanChange,
    handleSubmitKyc,
    handleSendOtp,
    handleOtpInputChange,
    handleVerifyOtp,
    handleCancelOtp,
    handleContactChangeUpdated,
    handleDeviceSignOut,
    refreshProfile,
  } = useProfileKyc();

  if (isLoading) {
    return (
      <div className="py-12">
        <Loader />
      </div>
    );
  }

  if (isError || !wallet || !kyc) {
    return (
      <div
        role="alert"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bad) 10%, var(--surface))",
          borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
        }}
      >
        <h2 className="m-0 text-base font-semibold">
          Could not load profile and KYC details
        </h2>
        <p className="mt-1 mb-3 text-[13px]" style={{ color: "var(--ink-2)" }}>
          {error?.message ?? "Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void refreshProfile()}
          className="rounded-md px-3.5 py-2 text-[13px] font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--primary)",
            color: "var(--primary-ink)",
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  const showForm =
    isEditing ||
    kyc.kycStatus === "NOT_STARTED" ||
    kyc.kycStatus === "REJECTED";
  const isKycUpdated =
    Boolean(kyc.submittedAt) && kyc.kycStatus !== "REJECTED";

  const kycColor = KYC_STATUS_COLOR[kyc.kycStatus];
  const isPendingKyc =
    kyc.kycStatus === "SUBMITTED" || kyc.kycStatus === "RECOMMENDED";
  const effectiveTier = kyc.kycStatus === "APPROVED" ? "FULL" : "BASIC";
  const effectiveTierLabel =
    effectiveTier === "FULL" ? "Full KYC" : "Basic";
  const activeStageKey =
    kyc.kycStatus === "APPROVED"
      ? "APPROVED"
      : kyc.kycStatus === "REJECTED"
        ? "REJECTED"
        : isPendingKyc
          ? "PENDING"
          : null;

  const decisionSummary = kyc.reviewedByName
    ? `${kyc.kycStatus === "REJECTED" ? "Rejected" : "Approved"} by ${kyc.reviewedByName}${
        kyc.reviewerNote &&
        !kyc.reviewerNote.startsWith(`Approved by ${kyc.reviewedByName}`) &&
        !kyc.reviewerNote.startsWith(`Rejected by ${kyc.reviewedByName}`)
          ? ` — ${kyc.reviewerNote}`
          : ""
      }${kyc.reviewedAt ? ` · ${formatWalletTimestamp(kyc.reviewedAt)}` : ""}`
    : kyc.reviewerNote
      ? kyc.reviewedAt
        ? `${kyc.reviewerNote} · ${formatWalletTimestamp(kyc.reviewedAt)}`
        : kyc.reviewerNote
      : kyc.submittedAt
        ? `Submitted ${formatWalletTimestamp(kyc.submittedAt)} · Waiting for Operations`
        : "Not yet submitted";

  const mobileVerified = Boolean(verification?.mobileVerified);
  const emailVerified = Boolean(verification?.emailVerified);
  const isContactVerified = mobileVerified && emailVerified;

  const displayMaskedMobile =
    contactChangeState.maskedMobile ||
    verification?.maskedMobile ||
    wallet.maskedMobile;
  const displayEmail =
    verification?.email || contactChangeState.email || user?.email || "—";
  const mobileChangesUsed = Math.min(
    MAX_CONTACT_CHANGE_ATTEMPTS,
    Math.max(
      verification?.mobileChangesUsed ?? 0,
      contactChangeState.mobileChangesUsed
    )
  );
  const emailChangesUsed = Math.min(
    MAX_CONTACT_CHANGE_ATTEMPTS,
    Math.max(
      verification?.emailChangesUsed ?? 0,
      contactChangeState.emailChangesUsed
    )
  );
  const mobileChangesLeft = Math.max(
    0,
    MAX_CONTACT_CHANGE_ATTEMPTS - mobileChangesUsed
  );
  const emailChangesLeft = Math.max(
    0,
    MAX_CONTACT_CHANGE_ATTEMPTS - emailChangesUsed
  );

  const aadhaarInlineError =
    aadhaarInput.length > 0 ? validateAadhaarInput(aadhaarInput) : null;

  return (
    <div className="space-y-4">
      {/* Page Title & Signed-in Customer Name */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="m-0 text-[22px] font-bold tracking-tight">
            Profile and KYC
          </h2>
          <p className="mt-1 mb-0 text-[13px]" style={{ color: "var(--ink-2)" }}>
            {wallet.ownerName}
            {user?.username ? (
              <span
                className="ml-2 text-xs"
                style={{ fontFamily: "var(--f-mono)", color: "var(--ink-3)" }}
              >
                @{user.username}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      {/* Feedback Alerts */}
      {(errorMsg || (!activeOtpChannel && otpErrorMsg)) && (
        <div
          role="alert"
          className="rounded-lg border px-3.5 py-2.5 text-xs font-medium"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--bad) 10%, var(--surface))",
            borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
            color: "var(--bad)",
          }}
        >
          {(!activeOtpChannel ? otpErrorMsg : null) ?? errorMsg}
        </div>
      )}

      {(successMsg || otpSuccessMsg) && (
        <div
          role="status"
          className="rounded-lg border px-3.5 py-2.5 text-xs font-medium"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--ok) 12%, var(--surface))",
            borderColor: "color-mix(in srgb, var(--ok) 35%, transparent)",
            color: "var(--ok)",
          }}
        >
          {otpSuccessMsg ?? successMsg}
        </div>
      )}

      {/* Row 1: Side-by-side Account Card & KYC Card */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Account Card with Phone & Email OTP Verification */}
        <section
          aria-label="Account"
          className="rounded-[10px] border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--line)",
          }}
        >
          <h3 className="m-0 mb-3 text-[15px] font-semibold">Account</h3>

          <dl className="m-0 space-y-0.5">
            <KeyValueRow
              label="Mobile"
              mono
              value={
                <span className="inline-flex flex-wrap items-center justify-end gap-2">
                  <span>{displayMaskedMobile}</span>
                  <button
                    type="button"
                    disabled={mobileChangesLeft === 0}
                    onClick={() => setChangeContactChannel("MOBILE")}
                    title={
                      mobileChangesLeft === 0
                        ? "Maximum 3 phone number changes reached"
                        : `${mobileChangesLeft} of ${MAX_CONTACT_CHANGE_ATTEMPTS} changes remaining`
                    }
                    className="rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      fontFamily: "var(--f-sans, inherit)",
                      borderColor:
                        mobileChangesLeft === 0
                          ? "var(--line-2)"
                          : "var(--primary)",
                      backgroundColor:
                        mobileChangesLeft === 0
                          ? "var(--surface-2)"
                          : "var(--primary-soft)",
                      color:
                        mobileChangesLeft === 0
                          ? "var(--ink-3)"
                          : "var(--primary)",
                    }}
                  >
                    {mobileChangesLeft === 0 ? "Change (0 left)" : "Change"}
                  </button>
                </span>
              }
            />
            <KeyValueRow
              label="Email"
              value={
                <span className="inline-flex flex-wrap items-center justify-end gap-2">
                  <span>{displayEmail}</span>
                  <button
                    type="button"
                    disabled={emailChangesLeft === 0}
                    onClick={() => setChangeContactChannel("EMAIL")}
                    title={
                      emailChangesLeft === 0
                        ? "Maximum 3 email changes reached"
                        : `${emailChangesLeft} of ${MAX_CONTACT_CHANGE_ATTEMPTS} changes remaining`
                    }
                    className="rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      borderColor:
                        emailChangesLeft === 0
                          ? "var(--line-2)"
                          : "var(--primary)",
                      backgroundColor:
                        emailChangesLeft === 0
                          ? "var(--surface-2)"
                          : "var(--primary-soft)",
                      color:
                        emailChangesLeft === 0
                          ? "var(--ink-3)"
                          : "var(--primary)",
                    }}
                  >
                    {emailChangesLeft === 0 ? "Change (0 left)" : "Change"}
                  </button>
                </span>
              }
            />
            <KeyValueRow label="Wallet id" value={wallet.walletId} mono />
            <KeyValueRow label="Customer since" value={customerSince} mono />
            <KeyValueRow label="Tier" value={effectiveTierLabel} />
          </dl>

          {/* Downside Real-Time Verification Status Cards */}
          <div
            className="mt-4 grid grid-cols-1 gap-2.5 border-t pt-3.5 sm:grid-cols-2"
            style={{ borderColor: "var(--line)" }}
          >
            <VerificationStatusCard
              title={mobileVerified ? "Phone verified" : "Phone not verified"}
              targetValue={displayMaskedMobile}
              isVerified={mobileVerified}
              verifiedAt={verification?.mobileVerifiedAt}
              channel="MOBILE"
              isSending={sendingOtpByChannel.MOBILE}
              onVerifyClick={(ch) => void handleSendOtp(ch)}
            />
            <VerificationStatusCard
              title={emailVerified ? "Email verified" : "Email not verified"}
              targetValue={
                displayEmail !== "—" ? displayEmail : "No email"
              }
              isVerified={emailVerified}
              verifiedAt={verification?.emailVerifiedAt}
              channel="EMAIL"
              isSending={sendingOtpByChannel.EMAIL}
              onVerifyClick={(ch) => void handleSendOtp(ch)}
            />
          </div>
        </section>

        {/* KYC Card (Always Masked Aadhaar & PAN) */}
        <section
          aria-label="KYC"
          className="rounded-[10px] border p-4 sm:p-5"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--line)",
          }}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[15px] font-semibold">KYC</h3>

            {!showForm &&
              (isKycUpdated ? (
                <span
                  className="rounded-md border px-2 py-1 text-[11px] font-semibold"
                  style={{
                    borderColor: "var(--ok)",
                    backgroundColor:
                      "color-mix(in srgb, var(--ok) 14%, transparent)",
                    color: "var(--ok)",
                  }}
                >
                  Updated
                </span>
              ) : (
                <button
                  type="button"
                  onClick={startEditing}
                  className="rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors"
                  style={{
                    borderColor: "var(--primary)",
                    backgroundColor: "var(--primary-soft)",
                    color: "var(--primary)",
                  }}
                >
                  Update KYC
                </button>
              ))}
          </div>

          {/* 3-State KYC Status Strip: Pending · Approved · Rejected */}
          <div className="mb-2.5 grid grid-cols-3 gap-1.5" aria-label="KYC states">
            {(
              [
                { key: "PENDING", label: "Pending", color: "var(--warn)" },
                { key: "APPROVED", label: "Approved", color: "var(--ok)" },
                { key: "REJECTED", label: "Rejected", color: "var(--bad)" },
              ] as const
            ).map((stage) => {
              const isActive = activeStageKey === stage.key;
              return (
                <div
                  key={stage.key}
                  className="flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold"
                  style={
                    isActive
                      ? {
                          color: stage.color,
                          borderColor: `color-mix(in srgb, ${stage.color} 45%, transparent)`,
                          backgroundColor: `color-mix(in srgb, ${stage.color} 14%, transparent)`,
                        }
                      : {
                          color: "var(--ink-3)",
                          borderColor: "var(--line)",
                          backgroundColor: "var(--surface-2)",
                          opacity: 0.65,
                        }
                  }
                >
                  {isActive && (
                    <span aria-hidden="true">
                      {stage.key === "APPROVED"
                        ? "✓"
                        : stage.key === "REJECTED"
                          ? "✕"
                          : "•"}
                    </span>
                  )}
                  <span>{stage.label}</span>
                </div>
              );
            })}
          </div>

          {/* KYC Status Banner */}
          <div
            className="mb-3 rounded-lg border px-3.5 py-2.5 text-[13px] font-semibold"
            style={{
              backgroundColor: `color-mix(in srgb, ${kycColor} 10%, var(--surface))`,
              borderColor: `color-mix(in srgb, ${kycColor} 40%, transparent)`,
              color: "var(--ink)",
            }}
          >
            {kyc.kycStatus === "APPROVED" && (
              <span className="mr-1.5" style={{ color: kycColor }}>
                ✓
              </span>
            )}
            {kyc.kycStatus === "REJECTED" && (
              <span className="mr-1.5" style={{ color: kycColor }}>
                ✕
              </span>
            )}
            {isPendingKyc && (
              <span className="mr-1.5" style={{ color: kycColor }}>
                ⏳
              </span>
            )}
            {KYC_STATUS_LABELS[kyc.kycStatus]}
          </div>

          <dl className="m-0 space-y-0.5">
            <KeyValueRow
              label="Aadhaar"
              value={
                kyc.submittedAt
                  ? maskAadhaarNumber(kyc.aadhaarNumber || kyc.maskedAadhaar)
                  : "XXXX XXXX XXXX"
              }
              mono
            />
            <KeyValueRow
              label="PAN"
              value={kyc.submittedAt ? kyc.maskedPan : "XXXXXXXXXX"}
              mono
            />
            <KeyValueRow label="Decision" value={decisionSummary} />
          </dl>

          {isPendingKyc && (
            <div
              className="mt-3 rounded-lg border px-3 py-2 text-xs"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--warn) 8%, var(--surface))",
                borderColor: "color-mix(in srgb, var(--warn) 32%, transparent)",
                color: "var(--ink-2)",
              }}
            >
              Awaiting approval or rejection from the Operations admin team.
            </div>
          )}

          {showForm && (
            <form
              onSubmit={handleSubmitKyc}
              className="mt-3 space-y-2.5 border-t pt-3"
              style={{ borderColor: "var(--line)" }}
            >
              {!isContactVerified && (
                <div
                  className="rounded-md border px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--warn) 10%, var(--surface))",
                    borderColor:
                      "color-mix(in srgb, var(--warn) 38%, transparent)",
                    color: "var(--warn)",
                  }}
                >
                  {!mobileVerified && !emailVerified
                    ? "Verify both your phone number and email address first (in the Account section) to enter Aadhaar & PAN and submit KYC."
                    : !mobileVerified
                      ? "Verify your phone number first (in the Account section) to enter Aadhaar & PAN and submit KYC."
                      : "Verify your email address first (in the Account section) to enter Aadhaar & PAN and submit KYC."}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>Aadhaar (12 digits)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!isContactVerified}
                    value={aadhaarInput}
                    onChange={(e) => handleAadhaarChange(e.target.value)}
                    placeholder="2345 6789 0123"
                    minLength={14}
                    maxLength={14}
                    pattern="[2-9][0-9]{3} [0-9]{4} [0-9]{4}"
                    title="Enter a valid 12-digit Aadhaar number (cannot start with 0 or 1)"
                    required
                    className="rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      fontFamily: "var(--f-mono)",
                      borderColor: aadhaarInlineError
                        ? "var(--bad)"
                        : "var(--line-2)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--ink)",
                    }}
                  />
                  {aadhaarInlineError && (
                    <span
                      role="alert"
                      className="text-[11px] font-normal"
                      style={{ color: "var(--bad)" }}
                    >
                      {aadhaarInlineError}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>PAN (5 letters, 4 digits, 1 letter)</span>
                  <input
                    type="text"
                    disabled={!isContactVerified}
                    value={panInput}
                    onChange={(e) => handlePanChange(e.target.value)}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    required
                    className="rounded-md border px-2.5 py-1.5 text-xs font-medium uppercase disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      fontFamily: "var(--f-mono)",
                      borderColor: "var(--line-2)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--ink)",
                    }}
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !isContactVerified}
                  className="rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  {isSubmitting ? "Submitting…" : "Submit KYC"}
                </button>

                {isEditing && (
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="rounded-md border px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      borderColor: "var(--line)",
                      backgroundColor: "transparent",
                      color: "var(--ink-2)",
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Row 2: Tier limits */}
      <section
        aria-label="Tier limits"
        className="rounded-[10px] border p-4 sm:p-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <h3 className="m-0 mb-3 text-[15px] font-semibold">Tier limits</h3>

        <div
          className="overflow-x-auto rounded-lg border"
          style={{ borderColor: "var(--line)" }}
        >
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--th)",
                  color: "var(--th-ink)",
                }}
              >
                <th
                  scope="col"
                  className="px-3 py-2 text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Limit
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right text-[11px] font-semibold tracking-wider uppercase"
                >
                  Basic
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right text-[11px] font-semibold tracking-wider uppercase"
                >
                  Full KYC
                </th>
              </tr>
            </thead>
            <tbody>
              {TIER_LIMIT_ROWS.map((row, idx) => (
                <tr
                  key={row.label}
                  className="border-t"
                  style={{
                    borderColor: "var(--line)",
                    backgroundColor:
                      idx % 2 === 1 ? "var(--surface-2)" : undefined,
                  }}
                >
                  <td className="px-3 py-2">{row.label}</td>
                  <td
                    className="px-3 py-2 text-right tabular-nums"
                    style={{
                      fontWeight: effectiveTier === "BASIC" ? 600 : 400,
                      color:
                        effectiveTier === "BASIC"
                          ? "var(--ink)"
                          : "var(--ink-2)",
                    }}
                  >
                    {row.basic}
                  </td>
                  <td
                    className="px-3 py-2 text-right tabular-nums"
                    style={{
                      fontWeight: effectiveTier === "FULL" ? 600 : 400,
                      color:
                        effectiveTier === "FULL"
                          ? "var(--ink)"
                          : "var(--ink-2)",
                    }}
                  >
                    {row.full}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p
          className="mt-2.5 mb-0 text-xs"
          style={{ color: "var(--ink-3)" }}
        >
          Sample defaults; final values to be confirmed by compliance.
        </p>
      </section>

      {/* Row 3: Devices */}
      <section
        aria-label="Devices"
        className="rounded-[10px] border p-4 sm:p-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <h3 className="m-0 mb-3 text-[15px] font-semibold">Devices</h3>

        <div
          className="overflow-x-auto rounded-lg border"
          style={{ borderColor: "var(--line)" }}
        >
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--th)",
                  color: "var(--th-ink)",
                }}
              >
                <th
                  scope="col"
                  className="px-3 py-2 text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Device
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Last used
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right text-[11px] font-semibold tracking-wider uppercase"
                >
                  <span className="sr-only">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {devices.map((device, idx) => {
                const isCurrent = device.id === currentDeviceId;
                return (
                  <tr
                    key={device.id}
                    className="border-t"
                    style={{
                      borderColor: "var(--line)",
                      backgroundColor:
                        idx % 2 === 1 ? "var(--surface-2)" : undefined,
                    }}
                  >
                    <td className="px-3 py-2.5 font-semibold">
                      {device.deviceName}
                    </td>
                    <td className="px-3 py-2.5" style={{ color: "var(--ink-2)" }}>
                      {formatDeviceLastUsed(device.lastUsedAt, isCurrent)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-3">
                        {isCurrent && (
                          <span
                            className="text-xs"
                            style={{ color: "var(--ink-2)" }}
                          >
                            This device
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeviceSignOut(device.id)}
                          className="rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors"
                          style={{
                            borderColor: "var(--bad)",
                            backgroundColor: "transparent",
                            color: "var(--bad)",
                          }}
                        >
                          Sign out
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {activeOtpChannel && (
        <OtpVerificationModal
          channel={activeOtpChannel}
          targetLabel={
            otpHint?.channel === activeOtpChannel && otpHint.maskedTarget
              ? otpHint.maskedTarget
              : activeOtpChannel === "MOBILE"
                ? displayMaskedMobile
                : displayEmail !== "—"
                  ? displayEmail
                  : "registered email"
          }
          otpInput={otpInput}
          testOtpCode={
            otpHint?.channel === activeOtpChannel
              ? otpHint.testOtpCode
              : undefined
          }
          isSendingOtp={sendingOtpByChannel[activeOtpChannel]}
          isVerifyingOtp={isVerifyingOtp}
          otpErrorMsg={otpErrorMsg}
          onOtpChange={handleOtpInputChange}
          onResend={() => void handleSendOtp(activeOtpChannel)}
          onVerify={handleVerifyOtp}
          onClose={handleCancelOtp}
        />
      )}

      {changeContactChannel && (
        <ChangeContactModal
          channel={changeContactChannel}
          currentDisplayValue={
            changeContactChannel === "MOBILE"
              ? displayMaskedMobile
              : displayEmail
          }
          currentRawValue={
            changeContactChannel === "MOBILE"
              ? contactChangeState.mobile
              : displayEmail !== "—"
                ? displayEmail
                : null
          }
          changesUsed={
            changeContactChannel === "MOBILE"
              ? mobileChangesUsed
              : emailChangesUsed
          }
          onClose={() => setChangeContactChannel(null)}
          onUpdated={handleContactChangeUpdated}
        />
      )}
    </div>
  );
}

export default ProfilePage;
