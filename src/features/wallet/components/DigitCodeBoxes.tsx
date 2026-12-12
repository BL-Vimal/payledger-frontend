import { useState } from "react";

export interface CompactCodeInputProps {
  id: string;
  label: string;
  length: number;
  value: string;
  placeholder?: string;
  masked?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onChange: (nextCode: string) => void;
}

/**
 * Compact fintech-style numeric code input for 4-digit PINs (with eye toggle)
 * and 6-digit email OTPs.
 */
export function CompactCodeInput({
  id,
  label,
  length,
  value,
  placeholder,
  masked = false,
  disabled = false,
  autoFocus = false,
  onChange,
}: CompactCodeInputProps) {
  const [revealed, setRevealed] = useState<boolean>(false);
  const isPassword = masked && !revealed;

  return (
    <label className="flex flex-col gap-1">
      <span
        className="text-[11.5px] font-medium"
        style={{ color: "var(--ink-2)" }}
      >
        {label}
      </span>
      <div className="relative">
        <input
          id={id}
          type={isPassword ? "password" : "text"}
          inputMode="numeric"
          autoComplete={masked ? "new-password" : "one-time-code"}
          maxLength={length}
          autoFocus={autoFocus}
          disabled={disabled}
          value={value}
          placeholder={placeholder ?? "•".repeat(length)}
          onChange={(e) =>
            onChange(e.target.value.replace(/\D/g, "").slice(0, length))
          }
          className="h-8 w-full rounded-md border px-2.5 pr-8 text-xs font-semibold tracking-[0.25em] transition-colors focus:border-[var(--primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
          style={{
            fontFamily: "var(--f-mono)",
            borderColor: "var(--line-2)",
            backgroundColor: "var(--surface-2)",
            color: "var(--ink)",
          }}
        />
        {masked && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setRevealed((prev) => !prev)}
            aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
            className="absolute inset-y-0 right-0 flex items-center px-2.5 cursor-pointer"
            style={{ color: "var(--ink-3)" }}
          >
            {revealed ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" />
              </svg>
            ) : (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>
    </label>
  );
}
