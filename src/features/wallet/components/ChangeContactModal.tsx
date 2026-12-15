import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  sendProfileContactChangeOtp,
  verifyAndApplyProfileContactChange,
} from "../api/wallet.api";
import {
  MAX_CONTACT_CHANGE_ATTEMPTS,
  type ContactVerificationChannel,
  type ProfileContactChangeState,
  type SendOtpResult,
} from "../types/wallet.types";
import { CompactCodeInput } from "./DigitCodeBoxes";

const OTP_LENGTH = 6;

type ModalStep = "enter-value" | "verify-otp";

export interface ChangeContactModalProps {
  channel: ContactVerificationChannel;
  currentDisplayValue: string;
  currentRawValue?: string | null;
  changesUsed: number;
  onClose: () => void;
  onUpdated: (
    nextState: ProfileContactChangeState,
    channel: ContactVerificationChannel
  ) => void;
}

function extractError(err: unknown, fallback: string): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string" &&
    (err as { message: string }).message.trim().length > 0
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

/**
 * Compact modal ("iframe" popup) allowing the customer to change their
 * profile Phone number or Email address up to 3 times via 6-digit OTP.
 */
export function ChangeContactModal({
  channel,
  currentDisplayValue,
  currentRawValue,
  changesUsed,
  onClose,
  onUpdated,
}: ChangeContactModalProps) {
  const isMobile = channel === "MOBILE";
  const remaining = Math.max(0, MAX_CONTACT_CHANGE_ATTEMPTS - changesUsed);

  const [step, setStep] = useState<ModalStep>("enter-value");
  const [newValue, setNewValue] = useState<string>("");
  const [otpInput, setOtpInput] = useState<string>("");
  const [otpHint, setOtpHint] = useState<SendOtpResult | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const closeTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleSendOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);

    try {
      const hint = await sendProfileContactChangeOtp(
        channel,
        newValue,
        currentRawValue ?? currentDisplayValue
      );
      setOtpHint(hint);
      setOtpInput("");
      setStep("verify-otp");
    } catch (err) {
      setErrorMsg(extractError(err, "Could not send OTP."));
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyAndSave = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);

    try {
      const nextState = await verifyAndApplyProfileContactChange(
        channel,
        newValue,
        otpInput
      );
      setSuccessMsg(
        isMobile
          ? "Phone number updated successfully."
          : "Email address updated successfully."
      );
      onUpdated(nextState, channel);
      closeTimerRef.current = window.setTimeout(() => {
        onCloseRef.current();
      }, 850);
    } catch (err) {
      setErrorMsg(extractError(err, "OTP verification failed."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-contact-modal-title"
        className="w-full max-w-[380px] overflow-hidden rounded-xl border shadow-[var(--shadow)]"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line-2)",
          color: "var(--ink)",
        }}
      >
        <div
          className="flex items-center justify-between gap-2 px-4 py-2.5"
          style={{
            background:
              "linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 75%, #1d4ed8) 100%)",
            color: "var(--primary-ink)",
          }}
        >
          <div>
            <h3
              id="change-contact-modal-title"
              className="m-0 text-sm font-semibold"
            >
              {isMobile ? "Change Phone Number" : "Change Email Address"}
            </h3>
            <p className="mt-0.5 mb-0 text-[11px] opacity-85">
              {remaining} of {MAX_CONTACT_CHANGE_ATTEMPTS} changes left · OTP
              required
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            aria-label="Close change contact dialog"
            className="grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              color: "var(--primary-ink)",
            }}
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 p-3.5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border px-2.5 py-1.5 text-[11px] font-medium"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
                color: "var(--bad)",
              }}
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="rounded-md border px-2.5 py-1.5 text-[11px] font-medium"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--ok) 12%, var(--surface))",
                borderColor: "color-mix(in srgb, var(--ok) 35%, transparent)",
                color: "var(--ok)",
              }}
            >
              ✓ {successMsg}
            </div>
          )}

          {step === "enter-value" && (
            <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-3">
              <div
                className="rounded-md border px-2.5 py-1.5 text-[11px]"
                style={{
                  borderColor: "var(--line)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink-2)",
                }}
              >
                Current: <b style={{ color: "var(--ink)" }}>{currentDisplayValue}</b>
              </div>

              <label className="flex flex-col gap-1">
                <span
                  className="text-[11.5px] font-medium"
                  style={{ color: "var(--ink-2)" }}
                >
                  {isMobile ? "New Mobile Number (10 digits)" : "New Email Address"}
                </span>
                <input
                  type={isMobile ? "tel" : "email"}
                  inputMode={isMobile ? "numeric" : "email"}
                  maxLength={isMobile ? 10 : 120}
                  autoFocus
                  required
                  value={newValue}
                  onChange={(e) => {
                    setNewValue(
                      isMobile
                        ? e.target.value.replace(/\D/g, "").slice(0, 10)
                        : e.target.value
                    );
                    setErrorMsg(null);
                  }}
                  placeholder={
                    isMobile
                      ? "10 digits starting with 6, 7, 8 or 9"
                      : "new.email@example.com"
                  }
                  className="h-8 w-full rounded-md border px-2.5 text-xs font-medium focus:border-[var(--primary)] focus:outline-none"
                  style={{
                    fontFamily: isMobile ? "var(--f-mono)" : undefined,
                    borderColor: "var(--line-2)",
                    backgroundColor: "var(--surface-2)",
                    color: "var(--ink)",
                  }}
                />
              </label>

              <div
                className="flex items-center justify-end gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--line)" }}
              >
                <button
                  type="button"
                  onClick={() => onCloseRef.current()}
                  className="rounded-md border px-2.5 py-1.5 text-[11.5px] font-semibold cursor-pointer"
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
                  disabled={isBusy || !newValue.trim()}
                  className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  {isBusy ? "Sending…" : "Get OTP"}
                </button>
              </div>
            </form>
          )}

          {step === "verify-otp" && (
            <form
              onSubmit={(e) => void handleVerifyAndSave(e)}
              className="space-y-3"
            >
              <p className="m-0 text-[11.5px]" style={{ color: "var(--ink-2)" }}>
                Enter the 6-digit OTP sent to{" "}
                <b style={{ color: "var(--ink)" }}>
                  {otpHint?.maskedTarget ?? newValue}
                </b>
                .
              </p>

              {otpHint?.testOtpCode && (
                <div
                  className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--primary) 10%, var(--surface))",
                    borderColor:
                      "color-mix(in srgb, var(--primary) 32%, transparent)",
                  }}
                >
                  <span style={{ color: "var(--ink-2)" }}>Generated OTP</span>
                  <span
                    className="font-bold tracking-[0.2em]"
                    style={{
                      fontFamily: "var(--f-mono)",
                      color: "var(--primary)",
                    }}
                  >
                    {otpHint.testOtpCode}
                  </span>
                </div>
              )}

              <CompactCodeInput
                id="change-contact-otp"
                label="Enter 6-digit OTP"
                length={OTP_LENGTH}
                value={otpInput}
                placeholder="000000"
                disabled={isBusy || Boolean(successMsg)}
                autoFocus
                onChange={(val) => {
                  setOtpInput(val);
                  setErrorMsg(null);
                }}
              />

              <div
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy || Boolean(successMsg)}
                    onClick={() => {
                      setStep("enter-value");
                      setOtpInput("");
                      setErrorMsg(null);
                    }}
                    className="text-[11.5px] font-medium cursor-pointer disabled:opacity-50"
                    style={{ color: "var(--ink-2)" }}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || Boolean(successMsg)}
                    onClick={() => void handleSendOtp()}
                    className="text-[11.5px] font-medium underline cursor-pointer disabled:opacity-50"
                    style={{ color: "var(--primary)" }}
                  >
                    Resend OTP
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={
                    isBusy ||
                    Boolean(successMsg) ||
                    otpInput.length !== OTP_LENGTH
                  }
                  className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  {isBusy ? "Verifying…" : "Verify & Update"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
