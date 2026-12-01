import type { FormEvent } from "react";
import type { WalletLimits } from "../types/wallet.types";
import { formatInrWhole } from "../types/wallet.types";

export interface AddMoneyFormProps {
  amountInput: string;
  onAmountChange: (value: string) => void;
  onChipClick: (amount: number) => void;
  onSubmit: (e: FormEvent) => void;
  errorMsg: string | null;
  limits: WalletLimits;
}

const QUICK_AMOUNT_CHIPS = [500, 1000, 2000, 5000];

export function AddMoneyForm({
  amountInput,
  onAmountChange,
  onChipClick,
  onSubmit,
  errorMsg,
  limits,
}: AddMoneyFormProps) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">Add money</h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            Added this month {formatInrWhole(limits.monthlyLoadedPaise)} of{" "}
            {formatInrWhole(limits.monthlyLoadLimitPaise)} · balance cap{" "}
            {formatInrWhole(limits.balanceCapPaise)}
          </p>
        </div>
      </div>

      <section
        aria-label="Add money form"
        className="max-w-[560px] rounded-[10px] border p-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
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
                min="100"
                step="1"
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => onAmountChange(e.target.value)}
                placeholder="0"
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

          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onChipClick(chip)}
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

          <div className="pt-2">
            <button
              type="submit"
              className="rounded-md px-5 py-2.5 text-[13px] font-semibold cursor-pointer transition"
              style={{
                backgroundColor: "var(--primary)",
                color: "var(--primary-ink)",
              }}
            >
              Proceed to pay
            </button>
          </div>
        </form>

        <p className="mt-4 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
          Payments run in Razorpay test mode. No real money moves.
        </p>
      </section>
    </>
  );
}

export default AddMoneyForm;
