import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  changeWalletPin,
  forgotWalletPin,
  sendChangePinOtp,
  sendForgotPinOtp,
  verifyPinEmailOtp,
} from "../api/wallet.api";
import { CompactCodeInput } from "./DigitCodeBoxes";

const OTP_LENGTH = 6;
const PIN_LENGTH = 4;

type RecoveryView = "change-form" | "change-otp" | "forgot-form";

export interface PinRecoveryModalProps {
  userEmail?: string;
  onClose: () => void;
  onCompleted: (message?: string) => void;
}

function extractApiError(err: unknown, fallback: string): string {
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
 * Compact modal opened from the top bar Change PIN button:
 * - Default view shows Current PIN, New PIN, and Confirm PIN + Forgot PIN? link
 * - Validates Change PIN with email OTP ({@code /wallet/pin/change/send-otp}, {@code /verify-otp}, {@code /change})
 * - Clicking Forgot PIN? sends email OTP immediately ({@code /wallet/pin/forgot/send-otp}) and resets via {@code /verify-otp} + {@code /forgot}
 */
export function PinRecoveryModal({
  userEmail,
  onClose,
  onCompleted,
}: PinRecoveryModalProps) {
  const [view, setView] = useState<RecoveryView>("change-form");
  const [maskedTarget, setMaskedTarget] = useState<string>(
    userEmail || "your registered email"
  );

  const [currentPin, setCurrentPin] = useState<string>("");
  const [newPin, setNewPin] = useState<string>("");
  const [confirmPin, setConfirmPin] = useState<string>("");

  const [forgotNewPin, setForgotNewPin] = useState<string>("");
  const [forgotConfirmPin, setForgotConfirmPin] = useState<string>("");
  const [forgotMailSent, setForgotMailSent] = useState<boolean>(false);

  const [otpInput, setOtpInput] = useState<string>("");
  const [isSendingOtp, setIsSendingOtp] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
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

  const scheduleClose = (message: string) => {
    setSuccessMsg(message);
    onCompleted(message);
    closeTimerRef.current = window.setTimeout(() => {
      onCloseRef.current();
    }, 850);
  };

  const triggerChangeOtpEmail = async () => {
    setErrorMsg(null);
    setIsSendingOtp(true);
    try {
      const res = await sendChangePinOtp();
      setMaskedTarget(res.maskedTarget || userEmail || "your registered email");
      setOtpInput("");
      setView("change-otp");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Could not send Change PIN email OTP."));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleChangeContinue = async (e: FormEvent) => {
    e.preventDefault();
    if (isSendingOtp || isSubmitting) return;
    setErrorMsg(null);

    if (currentPin.length !== PIN_LENGTH) {
      setErrorMsg("Enter your current 4-digit PIN.");
      return;
    }
    if (newPin.length !== PIN_LENGTH) {
      setErrorMsg("Enter a new 4-digit PIN.");
      return;
    }
    if (confirmPin.length !== PIN_LENGTH) {
      setErrorMsg("Confirm your new 4-digit PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      setErrorMsg("New PIN and Confirm PIN do not match.");
      return;
    }
    if (newPin === currentPin) {
      setErrorMsg("New PIN must be different from your current PIN.");
      return;
    }

    await triggerChangeOtpEmail();
  };

  const handleVerifyAndChangePin = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSendingOtp) return;
    setErrorMsg(null);

    if (otpInput.length !== OTP_LENGTH) {
      setErrorMsg("Enter the 6-digit email OTP code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const otpRes = await verifyPinEmailOtp({
        otp: otpInput,
        purpose: "CHANGE_PIN",
      });
      if (!otpRes.verified) {
        setErrorMsg(otpRes.message || "Invalid or expired OTP code.");
        return;
      }

      await changeWalletPin({
        currentPin,
        newPin,
        confirmPin,
        otp: otpInput,
        verificationToken: otpRes.verificationToken,
      });

      scheduleClose("App PIN changed successfully.");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Could not change App PIN."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerForgotOtpEmail = async () => {
    setErrorMsg(null);
    setForgotMailSent(false);
    setIsSendingOtp(true);
    try {
      const res = await sendForgotPinOtp();
      setMaskedTarget(res.maskedTarget || userEmail || "your registered email");
      setForgotMailSent(true);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Could not send Forgot PIN email OTP."));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleOpenForgotPin = () => {
    setView("forgot-form");
    setOtpInput("");
    setForgotNewPin("");
    setForgotConfirmPin("");
    setErrorMsg(null);
    setSuccessMsg(null);
    void triggerForgotOtpEmail();
  };

  const handleBackToChangePin = () => {
    setView("change-form");
    setOtpInput("");
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleVerifyAndResetForgotPin = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSendingOtp) return;
    setErrorMsg(null);

    if (otpInput.length !== OTP_LENGTH) {
      setErrorMsg("Enter the 6-digit email OTP code.");
      return;
    }
    if (forgotNewPin.length !== PIN_LENGTH) {
      setErrorMsg("Enter a new 4-digit PIN.");
      return;
    }
    if (forgotConfirmPin.length !== PIN_LENGTH) {
      setErrorMsg("Confirm your new 4-digit PIN.");
      return;
    }
    if (forgotNewPin !== forgotConfirmPin) {
      setErrorMsg("New PIN and Confirm PIN do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const otpRes = await verifyPinEmailOtp({
        otp: otpInput,
        purpose: "FORGOT_PIN",
      });
      if (!otpRes.verified) {
        setErrorMsg(otpRes.message || "Invalid or expired OTP code.");
        return;
      }

      await forgotWalletPin({
        newPin: forgotNewPin,
        confirmPin: forgotConfirmPin,
        otp: otpInput,
        verificationToken: otpRes.verificationToken,
      });

      scheduleClose("App PIN reset successfully.");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Could not reset App PIN."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isForgotView = view === "forgot-form";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pin-recovery-modal-title"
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
              id="pin-recovery-modal-title"
              className="m-0 text-sm font-semibold"
            >
              {isForgotView ? "Forgot App PIN" : "Change App PIN"}
            </h3>
            <p className="mt-0.5 mb-0 text-[11px] opacity-85">
              {view === "change-otp"
                ? "Verify email OTP to confirm change"
                : isForgotView
                  ? "Verify email OTP to reset your PIN"
                  : "4-digit PIN · email OTP required"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Change PIN dialog"
            className="grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              color: "var(--primary-ink)",
            }}
          >
            ✕
          </button>
        </div>

        <div className="space-y-2.5 p-3.5">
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

          {view === "change-form" && (
            <form
              onSubmit={(e) => void handleChangeContinue(e)}
              className="space-y-2.5"
            >
              <CompactCodeInput
                id="change-current-pin"
                label="Current PIN"
                length={PIN_LENGTH}
                value={currentPin}
                masked
                disabled={isSendingOtp}
                autoFocus
                onChange={(val) => {
                  setCurrentPin(val);
                  setErrorMsg(null);
                }}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <CompactCodeInput
                  id="change-new-pin"
                  label="New PIN"
                  length={PIN_LENGTH}
                  value={newPin}
                  masked
                  disabled={isSendingOtp}
                  onChange={(val) => {
                    setNewPin(val);
                    setErrorMsg(null);
                  }}
                />

                <CompactCodeInput
                  id="change-confirm-pin"
                  label="Confirm PIN"
                  length={PIN_LENGTH}
                  value={confirmPin}
                  masked
                  disabled={isSendingOtp}
                  onChange={(val) => {
                    setConfirmPin(val);
                    setErrorMsg(null);
                  }}
                />
              </div>

              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--line)" }}
              >
                <button
                  type="button"
                  disabled={isSendingOtp}
                  onClick={handleOpenForgotPin}
                  className="text-[11.5px] font-medium underline cursor-pointer disabled:opacity-50"
                  style={{ color: "var(--primary)" }}
                >
                  Forgot PIN?
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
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
                    disabled={
                      isSendingOtp ||
                      currentPin.length !== PIN_LENGTH ||
                      newPin.length !== PIN_LENGTH ||
                      confirmPin.length !== PIN_LENGTH
                    }
                    className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-ink)",
                    }}
                  >
                    {isSendingOtp ? "Sending OTP…" : "Send OTP"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {view === "change-otp" && (
            <form
              onSubmit={(e) => void handleVerifyAndChangePin(e)}
              className="space-y-3"
            >
              <p className="m-0 text-[11.5px]" style={{ color: "var(--ink-2)" }}>
                Enter the 6-digit OTP sent to{" "}
                <b style={{ color: "var(--ink)" }}>{maskedTarget}</b>.
              </p>

              <CompactCodeInput
                id="change-email-otp"
                label="Email OTP (6 digits)"
                length={OTP_LENGTH}
                value={otpInput}
                placeholder="000000"
                disabled={isSubmitting || isSendingOtp || Boolean(successMsg)}
                autoFocus
                onChange={(val) => {
                  setOtpInput(val);
                  setErrorMsg(null);
                }}
              />

              <div
                className="flex items-center justify-between gap-2 border-t pt-3"
                style={{ borderColor: "var(--line)" }}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isSubmitting || isSendingOtp}
                    onClick={handleBackToChangePin}
                    className="text-[11.5px] font-medium cursor-pointer disabled:opacity-50"
                    style={{ color: "var(--ink-2)" }}
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting || isSendingOtp}
                    onClick={() => void triggerChangeOtpEmail()}
                    className="text-[11.5px] font-medium underline cursor-pointer disabled:opacity-50"
                    style={{ color: "var(--primary)" }}
                  >
                    {isSendingOtp ? "Sending…" : "Resend OTP"}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    isSendingOtp ||
                    Boolean(successMsg) ||
                    otpInput.length !== OTP_LENGTH
                  }
                  className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--primary)",
                    color: "var(--primary-ink)",
                  }}
                >
                  {isSubmitting ? "Saving…" : "Verify & Change"}
                </button>
              </div>
            </form>
          )}

          {view === "forgot-form" && (
            <form
              onSubmit={(e) => void handleVerifyAndResetForgotPin(e)}
              className="space-y-2.5"
            >
              <div
                className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px]"
                style={{
                  borderColor: forgotMailSent
                    ? "color-mix(in srgb, var(--ok) 35%, transparent)"
                    : "var(--line)",
                  backgroundColor: forgotMailSent
                    ? "color-mix(in srgb, var(--ok) 10%, var(--surface))"
                    : "var(--surface-2)",
                  color: forgotMailSent ? "var(--ok)" : "var(--ink-2)",
                }}
              >
                <span className="truncate">
                  {isSendingOtp
                    ? "Sending OTP to email…"
                    : forgotMailSent
                      ? `✓ OTP sent to ${maskedTarget}`
                      : "Email OTP required"}
                </span>
                <button
                  type="button"
                  disabled={isSendingOtp || isSubmitting}
                  onClick={() => void triggerForgotOtpEmail()}
                  className="shrink-0 font-medium underline cursor-pointer disabled:opacity-50"
                  style={{ color: "var(--primary)" }}
                >
                  {isSendingOtp ? "Sending…" : "Resend"}
                </button>
              </div>

              <CompactCodeInput
                id="forgot-email-otp"
                label="Email OTP (6 digits)"
                length={OTP_LENGTH}
                value={otpInput}
                placeholder="000000"
                disabled={isSubmitting || Boolean(successMsg)}
                autoFocus
                onChange={(val) => {
                  setOtpInput(val);
                  setErrorMsg(null);
                }}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <CompactCodeInput
                  id="forgot-new-pin"
                  label="New PIN"
                  length={PIN_LENGTH}
                  value={forgotNewPin}
                  masked
                  disabled={isSubmitting || Boolean(successMsg)}
                  onChange={(val) => {
                    setForgotNewPin(val);
                    setErrorMsg(null);
                  }}
                />

                <CompactCodeInput
                  id="forgot-confirm-pin"
                  label="Confirm PIN"
                  length={PIN_LENGTH}
                  value={forgotConfirmPin}
                  masked
                  disabled={isSubmitting || Boolean(successMsg)}
                  onChange={(val) => {
                    setForgotConfirmPin(val);
                    setErrorMsg(null);
                  }}
                />
              </div>

              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5"
                style={{ borderColor: "var(--line)" }}
              >
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleBackToChangePin}
                  className="text-[11.5px] font-medium cursor-pointer disabled:opacity-50"
                  style={{ color: "var(--ink-2)" }}
                >
                  ← Back
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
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
                    disabled={
                      isSubmitting ||
                      isSendingOtp ||
                      Boolean(successMsg) ||
                      otpInput.length !== OTP_LENGTH ||
                      forgotNewPin.length !== PIN_LENGTH ||
                      forgotConfirmPin.length !== PIN_LENGTH
                    }
                    className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      backgroundColor: "var(--primary)",
                      color: "var(--primary-ink)",
                    }}
                  >
                    {isSubmitting ? "Resetting…" : "Verify & Reset"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
