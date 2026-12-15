export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Compact search input with leading search icon and inline clear button.
 */
export function SearchInput({
  value,
  onChange,
  onFocus,
  placeholder = "Search…",
  ariaLabel = "Search",
  className = "",
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
        style={{ color: "var(--ink-3)" }}
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full rounded-md border py-2 pr-8 pl-9 text-xs font-medium transition-colors focus:border-[var(--primary)] focus:outline-none"
        style={{
          borderColor: "var(--line-2)",
          backgroundColor: "var(--surface-2)",
          color: "var(--ink)",
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-xs font-semibold cursor-pointer"
          style={{ color: "var(--ink-3)" }}
        >
          ✕
        </button>
      )}
    </div>
  );
}
