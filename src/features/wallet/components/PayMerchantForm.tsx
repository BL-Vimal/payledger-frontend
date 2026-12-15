import { useState, type FormEvent } from "react";
import { SearchInput } from "./SearchInput";
import {
  formatInr,
  type MerchantPayee,
  type WalletSummary,
} from "../types/wallet.types";

const QUICK_AMOUNT_CHIPS = [50, 100, 250, 500];

function buildQrPathData(seedStr: string): string {
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) {
    h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  }

  const n = 21;
  const cells: string[] = [];
  const isFinderZone = (x: number, y: number) =>
    (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      h = (h * 1103515245 + 12345) >>> 0;
      if (!isFinderZone(x, y) && (h >>> 16) % 2 === 1) {
        cells.push(`M${x} ${y}h1v1h-1z`);
      }
    }
  }

  const finder = (x: number, y: number) =>
    `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;

  return `${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}${cells.join("")}`;
}

export function MerchantQrSvg({ seed }: { seed: string }) {
  return (
    <svg
      viewBox="-1 -1 23 23"
      aria-hidden="true"
      className="h-24 w-24 rounded-md border p-1"
      style={{ borderColor: "var(--line)", backgroundColor: "#ffffff" }}
    >
      <rect x="-1" y="-1" width="23" height="23" fill="#ffffff" />
      <path fill="#111111" fillRule="evenodd" d={buildQrPathData(seed)} />
    </svg>
  );
}

export interface MerchantQrGridProps {
  merchants: MerchantPayee[];
  onSelect: (merchant: MerchantPayee) => void;
}

export function MerchantQrGrid({ merchants, onSelect }: MerchantQrGridProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMerchants = normalizedQuery
    ? merchants.filter((m) =>
        [m.name, m.category, m.id, m.walletId].some((field) =>
          field?.toLowerCase().includes(normalizedQuery)
        )
      )
    : merchants;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">
            Pay a merchant
          </h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            Point your camera at the merchant&apos;s QR code. In this
            prototype, tap one.
          </p>
        </div>

        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search merchants by name or category…"
          ariaLabel="Search merchants"
          className="w-full sm:w-72"
        />
      </div>

      {filteredMerchants.length === 0 ? (
        <div
          className="rounded-[10px] border p-6 text-center text-xs"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--line)",
            color: "var(--ink-2)",
          }}
        >
          <p className="m-0">
            No merchants matching &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="mt-2 font-semibold underline cursor-pointer"
              style={{ color: "var(--primary)" }}
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredMerchants.map((merchant) => (
            <button
              key={merchant.id}
              type="button"
              onClick={() => onSelect(merchant)}
              className="flex flex-col items-center gap-2 rounded-[10px] border p-4 text-center cursor-pointer transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
                color: "var(--ink)",
              }}
            >
              <MerchantQrSvg seed={merchant.qrPayload} />
              <b className="text-sm font-semibold">{merchant.name}</b>
              <span className="text-xs" style={{ color: "var(--ink-2)" }}>
                {merchant.category}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export interface PayMerchantFormProps {
  wallet: WalletSummary;
  merchant: MerchantPayee;
  amountInput: string;
  pin: string;
  errorMsg: string | null;
  isSubmitting: boolean;
  onAmountChange: (value: string) => void;
  onPinChange: (value: string) => void;
  onBack: () => void;
  onSubmit: (e: FormEvent) => Promise<void>;
}

export function PayMerchantForm({
  wallet,
  merchant,
  amountInput,
  pin,
  errorMsg,
  isSubmitting,
  onAmountChange,
  onPinChange,
  onBack,
  onSubmit,
}: PayMerchantFormProps) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">
            Pay {merchant.name}
          </h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            {merchant.category} · merchant id{" "}
            <span style={{ fontFamily: "var(--f-mono)" }}>{merchant.id}</span>{" "}
            · verified merchant
          </p>
        </div>
      </div>

      <section
        aria-label="Pay merchant form"
        className="max-w-[560px] rounded-[10px] border p-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <form
          onSubmit={(e) => void onSubmit(e)}
          className="flex flex-col gap-4"
        >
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

          <p className="m-0 text-xs" style={{ color: "var(--ink-2)" }}>
            You pay no fee.{" "}
            {merchant.mdrBps > 0
              ? `The merchant pays a ${(merchant.mdrBps / 100).toFixed(1)}% fee.`
              : "This merchant pays no fee."}{" "}
            Available {formatInr(wallet.availableBalancePaise)}.
          </p>

          <label className="flex flex-col gap-1.5 text-xs font-semibold">
            <span>App PIN</span>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoComplete="off"
              value={pin}
              onChange={(e) => onPinChange(e.target.value)}
              placeholder="••••"
              required
              className="w-32 rounded-md border px-3 py-2 text-center text-base font-bold tracking-[0.25em]"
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

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onBack}
              disabled={isSubmitting}
              className="rounded-md border px-3.5 py-2 text-xs font-semibold cursor-pointer"
              style={{
                borderColor: "var(--line-2)",
                color: "var(--ink-2)",
                backgroundColor: "transparent",
              }}
            >
              Back
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: "var(--primary)",
                color: "var(--primary-ink)",
              }}
            >
              {isSubmitting ? "Paying..." : "Pay"}
            </button>
          </div>
        </form>

        <p className="mt-4 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
        
        </p>
      </section>
    </>
  );
}

export default PayMerchantForm;
