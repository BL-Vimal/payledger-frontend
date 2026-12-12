import { useEffect, useRef, useState, type FormEvent } from "react";
import { setWalletPin } from "../api/wallet.api";
import { CompactCodeInput } from "./DigitCodeBoxes";

const PIN_LENGTH = 4;

export interface SetPinModalProps {
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Compact modal allowing the customer to set their initial 4-digit Wallet App PIN
 * via {@code POST /api/v1/wallet/pin}.
 */
export function SetPinModal({ onClose, onSaved }: SetPinModalProps) {
  const [newPin, setNewPin] = useState<string>("");
  const [confirmPin, setConfirmPin] = useState<string>("");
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPin.length !== PIN_LENGTH) {
      setErrorMsg("Enter a 4-digit App PIN.");
      return;
    }

    if (confirmPin.length !== PIN_LENGTH) {
      setErrorMsg("Confirm your 4-digit App PIN.");
      return;
    }

    if (newPin !== confirmPin) {
      setErrorMsg("PIN and Confirm PIN do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await setWalletPin({ pin: newPin, confirmPin });
      setSuccessMsg("App PIN set successfully.");
      onSaved();
      closeTimerRef.current = window.setTimeout(() => {
        onCloseRef.current();
      }, 850);
    } catch (err) {
      const msg =
        typeof err === "object" &&
        err !== null &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string" &&
        (err as { message: string }).message
          ? (err as { message: string }).message
          : "Could not save App PIN.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
        aria-labelledby="set-pin-modal-title"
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
            <h3 id="set-pin-modal-title" className="m-0 text-sm font-semibold">
              Set App PIN
            </h3>
            <p className="mt-0.5 mb-0 text-[11px] opacity-85">
              4-digit PIN for wallet transfers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Set PIN dialog"
            className="grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.16)",
              color: "var(--primary-ink)",
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5 p-3.5">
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

          <div className="grid grid-cols-2 gap-2.5">
            <CompactCodeInput
              id="set-new-pin"
              label="New PIN"
              length={PIN_LENGTH}
              value={newPin}
              masked
              disabled={isSubmitting || Boolean(successMsg)}
              autoFocus
              onChange={(val) => {
                setNewPin(val);
                setErrorMsg(null);
              }}
            />

            <CompactCodeInput
              id="set-confirm-pin"
              label="Confirm PIN"
              length={PIN_LENGTH}
              value={confirmPin}
              masked
              disabled={isSubmitting || Boolean(successMsg)}
              onChange={(val) => {
                setConfirmPin(val);
                setErrorMsg(null);
              }}
            />
          </div>

          <div
            className="flex items-center justify-end gap-2 border-t pt-2.5"
            style={{ borderColor: "var(--line)" }}
          >
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border px-3 py-1.5 text-[11.5px] font-semibold cursor-pointer"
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
                Boolean(successMsg) ||
                newPin.length !== PIN_LENGTH ||
                confirmPin.length !== PIN_LENGTH
              }
              className="rounded-md px-3.5 py-1.5 text-[11.5px] font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                backgroundColor: "var(--primary)",
                color: "var(--primary-ink)",
              }}
            >
              {isSubmitting ? "Saving…" : "Save PIN"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
