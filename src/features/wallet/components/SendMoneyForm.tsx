import type { FormEvent } from "react";
import {
  formatInr,
  formatInrWhole,
  type P2pRecipient,
  type WalletSummary,
} from "../types/wallet.types";

export interface SendMoneyFormProps {
  wallet: WalletSummary;
  recipients: P2pRecipient[];
  recipientId: string;
  amountInput: string;
  note: string;
  errorMsg: string | null;
  onRecipientChange: (id: string) => void;
  onAmountChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

const QUICK_AMOUNT_CHIPS = [100, 500, 1000, 5000];

export function SendMoneyForm({
  wallet,
  recipients,
  recipientId,
  amountInput,
  note,
  errorMsg,
  onRecipientChange,
  onAmountChange,
  onNoteChange,
  onSubmit,
}: SendMoneyFormProps) {
  const recentContacts = recipients.filter((r) => r.isRecentContact);
  const otherUsers = recipients.filter((r) => !r.isRecentContact);

  const formatRecipientOption = (person: P2pRecipient) => {
    const mobile =
      person.maskedMobile && person.maskedMobile !== "Not set"
        ? ` · ${person.maskedMobile}`
        : "";
    return `${person.name} · ${person.walletId}${mobile}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">Send money</h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            Available {formatInr(wallet.availableBalancePaise)} · sent today{" "}
            {formatInrWhole(wallet.limits.p2pSentTodayPaise)} of{" "}
            {formatInrWhole(wallet.limits.p2pDailyLimitPaise)}
          </p>
        </div>
      </div>

      <section
        aria-label="Send money form"
        className="max-w-[560px] rounded-[10px] border p-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>To</span>
            {recipients.length === 0 ? (
              <div
                className="rounded-md border px-3 py-2.5 text-xs font-normal"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink-2)",
                }}
              >
                No other active PayLedger accounts available yet.
                Register another customer account first so their name appears
                here.
              </div>
            ) : (
              <select
                value={recipientId}
                onChange={(e) => onRecipientChange(e.target.value)}
                className="w-full rounded-md border px-3 py-2.5 text-sm font-medium"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              >
                {recentContacts.length > 0 && (
                  <optgroup label="Recent contacts">
                    {recentContacts.map((person) => (
                      <option key={person.id} value={person.id}>
                        {formatRecipientOption(person)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {otherUsers.length > 0 && (
                  <optgroup label="Registered PayLedger users">
                    {otherUsers.map((person) => (
                      <option key={person.id} value={person.id}>
                        {formatRecipientOption(person)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            )}
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>Amount (₹)</span>
            <div className="relative">
              <span
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-bold"
                style={{ color: "var(--ink-2)" }}
              >
                ₹
              </span>
              <input
                type="number"
                min="1"
                step="0.01"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => onAmountChange(e.target.value)}
                placeholder="0.00"
                required
                className="w-full rounded-md border py-2.5 pr-3 pl-8 text-xl font-bold tabular-nums"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              />
            </div>
          </label>

          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onAmountChange(String(chip))}
                className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer transition hover:bg-[var(--primary-soft)]"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              >
                ₹{chip.toLocaleString("en-IN")}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>Note (optional)</span>
            <input
              type="text"
              maxLength={40}
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="Dinner split, rent share..."
              className="w-full rounded-md border px-3 py-2 text-sm font-normal"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            />
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border p-2.5 text-xs font-semibold"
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

          <div className="pt-1">
            <button
              type="submit"
              disabled={recipients.length === 0}
              className="rounded-md px-5 py-2.5 text-[13px] font-semibold cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: "var(--primary)",
                color: "var(--primary-ink)",
              }}
            >
              Review
            </button>
          </div>
        </form>

        <p className="mt-4 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
          Try over ₹10,000 to someone you have never paid: fraud rules hold it
          for review.
        </p>
      </section>
    </>
  );
}

export default SendMoneyForm;
