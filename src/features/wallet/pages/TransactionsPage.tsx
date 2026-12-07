import Loader from "../../../shared/components/Loader/Loader";
import { TransactionTable } from "../components/TransactionTable";
import { useTransactions } from "../hooks/useTransactions";
import type { WalletTransactionsFilter } from "../types/wallet.types";

const FILTER_TABS: { key: WalletTransactionsFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "CREDIT", label: "Money in" },
  { key: "DEBIT", label: "Money out" },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50];

/**
 * Customer Activity page (prototype screen C5).
 * Displays all wallet transactions with All / Money in / Money out tabs,
 * pagination, and double-entry journal modal on row click.
 */
function TransactionsPage() {
  const {
    ownerName,
    filter,
    setFilter,
    page,
    setPage,
    totalPages,
    pageSize,
    setPageSize,
    filteredCount,
    transactions,
    counts,
    isLoading,
    isError,
    error,
    refreshTransactions,
  } = useTransactions(25);

  if (isLoading) {
    return (
      <div className="py-12">
        <Loader />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bad) 10%, var(--surface))",
          borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
        }}
      >
        <h2 className="m-0 text-base font-semibold">
          Could not load activity
        </h2>
        <p className="mt-1 mb-3 text-[13px]" style={{ color: "var(--ink-2)" }}>
          {error?.message ?? "Please check your connection and try again."}
        </p>
        <button
          type="button"
          onClick={() => void refreshTransactions()}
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

  const startRow = filteredCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(filteredCount, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">Activity</h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            {filteredCount}{" "}
            {filteredCount === 1 ? "transaction" : "transactions"} in the last
            14 days
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        className="inline-flex flex-wrap gap-1.5 rounded-lg border p-1"
        role="tablist"
        aria-label="Filter transactions"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        {FILTER_TABS.map((tab) => {
          const isActive = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(tab.key)}
              className="rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition"
              style={
                isActive
                  ? {
                      backgroundColor: "var(--primary-soft)",
                      color: "var(--primary)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--ink-2)",
                    }
              }
            >
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      <section
        aria-label="Activity list"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <TransactionTable
          transactions={transactions}
          ownerName={ownerName}
          emptyMessage={
            filter === "ALL"
              ? "No transactions yet."
              : "No transactions match this filter."
          }
        />

        <div
          className="mt-3 flex flex-wrap items-center justify-end gap-3.5 border-t pt-2.5 text-[13px]"
          style={{
            borderColor: "var(--line)",
            color: "var(--ink-2)",
          }}
        >
          <label className="inline-flex items-center gap-2">
            <span>Rows per page</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="min-h-7 rounded-md border px-2 py-0.5 text-[13px] cursor-pointer"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
              }}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <span className="tabular-nums">
            {startRow}–{endRow} of {filteredCount}
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              aria-label="Previous page"
              onClick={() => setPage(page - 1)}
              className="grid h-7 w-[30px] place-items-center rounded-md border text-sm cursor-pointer disabled:cursor-default disabled:opacity-40"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
              }}
            >
              ‹
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              aria-label="Next page"
              onClick={() => setPage(page + 1)}
              className="grid h-7 w-[30px] place-items-center rounded-md border text-sm cursor-pointer disabled:cursor-default disabled:opacity-40"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
              }}
            >
              ›
            </button>
          </div>
        </div>

        <p className="mt-3 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
          Tap a transaction to see its steps and the double-entry journal behind
          it.
        </p>
      </section>
    </div>
  );
}

export default TransactionsPage;
