import { useEffect, useRef, useState, type FormEvent } from "react";
import { SearchInput } from "./SearchInput";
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
  recipientsError?: string | null;
  onRecipientChange: (id: string) => void;
  onAmountChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

const QUICK_AMOUNT_CHIPS = [100, 500, 1000, 5000];

function filterRecipients(
  list: P2pRecipient[],
  query: string
): P2pRecipient[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return list;
  return list.filter((person) =>
    [person.name, person.walletId, person.maskedMobile].some((field) =>
      field?.toLowerCase().includes(normalized)
    )
  );
}

function formatRecipientOption(person: P2pRecipient): string {
  const mobile =
    person.maskedMobile && person.maskedMobile !== "Not set"
      ? ` · ${person.maskedMobile}`
      : "";
  return `${person.name} · ${person.walletId}${mobile}`;
}

export function SendMoneyForm({
  wallet,
  recipients,
  recipientId,
  amountInput,
  note,
  errorMsg,
  recipientsError,
  onRecipientChange,
  onAmountChange,
  onNoteChange,
  onSubmit,
}: SendMoneyFormProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [listOpen, setListOpen] = useState<boolean>(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const filteredRecipients = filterRecipients(recipients, searchQuery);
  const selectedRecipient = recipientId
    ? recipients.find((r) => r.id === recipientId)
    : undefined;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setListOpen(false);
      }
    };
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setListOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSearchChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    if (recipientId) {
      onRecipientChange("");
    }
    setListOpen(nextQuery.trim().length > 0);
  };

  const handlePickRecipient = (person: P2pRecipient) => {
    onRecipientChange(person.id);
    setSearchQuery("");
    setListOpen(false);
  };

  const showMatches = listOpen && searchQuery.trim().length > 0;
  const searchInputValue = listOpen
    ? searchQuery
    : selectedRecipient
      ? formatRecipientOption(selectedRecipient)
      : searchQuery;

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
          <div className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>To</span>

            {recipientsError ? (
              <div
                role="alert"
                className="rounded-md border px-3 py-2.5 text-xs font-medium"
                style={{
                  borderColor: "var(--bad)",
                  backgroundColor:
                    "color-mix(in srgb, var(--bad) 10%, var(--surface))",
                  color: "var(--bad)",
                }}
              >
                {recipientsError}
              </div>
            ) : recipients.length === 0 ? (
              <div
                className="rounded-md border px-3 py-2.5 text-xs font-normal"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink-2)",
                }}
              >
                No eligible recipients returned by the backend yet.
              </div>
            ) : (
              <div ref={pickerRef} className="relative space-y-2">
                <SearchInput
                  value={searchInputValue}
                  onChange={handleSearchChange}
                  onFocus={() => {
                    setSearchQuery("");
                    setListOpen(true);
                  }}
                  placeholder="Search user by name, wallet ID, or mobile…"
                  ariaLabel="Search recipient user"
                />

                {showMatches && (
                  <div
                    role="listbox"
                    aria-label="Matching users"
                    className="max-h-52 overflow-y-auto rounded-md border shadow-sm"
                    style={{
                      borderColor: "var(--line-2)",
                      backgroundColor: "var(--surface)",
                    }}
                  >
                    {filteredRecipients.length === 0 ? (
                      <div
                        className="px-3 py-2.5 text-xs font-normal"
                        style={{ color: "var(--ink-2)" }}
                      >
                        No users matching &ldquo;{searchQuery.trim()}&rdquo;.
                      </div>
                    ) : (
                      filteredRecipients.map((person) => {
                        const isSelected = person.id === selectedRecipient?.id;
                        return (
                          <button
                            key={person.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handlePickRecipient(person)}
                            className="flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-xs font-medium cursor-pointer transition hover:bg-[var(--surface-2)] last:border-b-0"
                            style={{
                              borderColor: "var(--line)",
                              backgroundColor: isSelected
                                ? "var(--primary-soft)"
                                : "transparent",
                              color: "var(--ink)",
                            }}
                          >
                            <span className="truncate">
                              {formatRecipientOption(person)}
                            </span>
                            {isSelected && (
                              <span
                                className="shrink-0 font-bold"
                                style={{ color: "var(--primary)" }}
                              >
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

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
              disabled={Boolean(recipientsError) || !selectedRecipient}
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
