import { useState } from "react";
import Loader from "../../../shared/components/Loader/Loader";
import {
  TransactionAmount,
  TransactionDetailModal,
} from "../components/TransactionTable";
import {
  useStatement,
  type StatementDatePreset,
} from "../hooks/useStatement";
import {
  formatInr,
  formatWalletTimestamp,
  TRANSACTION_TYPE_LABELS,
  type StatementTransactionTypeFilter,
  type WalletTransaction,
  type WalletTransactionsFilter,
} from "../types/wallet.types";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const DIRECTION_TABS: { key: WalletTransactionsFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "CREDIT", label: "Credits (In)" },
  { key: "DEBIT", label: "Debits (Out)" },
];

const TYPE_OPTIONS: {
  value: StatementTransactionTypeFilter;
  label: string;
}[] = [
  { value: "ALL", label: "All types" },
  { value: "TOPUP", label: "Top-up" },
  { value: "P2P", label: "P2P" },
  { value: "MERCHANT", label: "Merchant" },
  { value: "REFUND", label: "Refund" },
  { value: "ADJUSTMENT", label: "Adjustment" },
];

const PRESETS: { key: StatementDatePreset; label: string }[] = [
  { key: "THIS_MONTH", label: "This month" },
  { key: "LAST_30", label: "Last 30 days" },
  { key: "LAST_90", label: "Last 90 days" },
];

function getCounterpartyLabel(tx: WalletTransaction): string {
  if (
    tx.type === "TOPUP" &&
    tx.counterpartyName.trim().toLowerCase().startsWith("razorpay")
  ) {
    return "Added from bank (test mode)";
  }
  return tx.counterpartyName;
}

function SummaryMetricCard({
  label,
  value,
  valueColor = "var(--ink)",
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div
      className="rounded-[10px] border p-4"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
      }}
    >
      <div className="text-xs font-medium" style={{ color: "var(--ink-2)" }}>
        {label}
      </div>
      <div
        className="mt-1.5 text-lg font-bold tracking-tight tabular-nums"
        style={{ color: valueColor }}
      >
        {value}
      </div>
    </div>
  );
}

function getExportStatusColor(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === "failed") return "var(--bad)";
  if (normalized === "pending" || normalized === "processing") {
    return "var(--warn)";
  }
  return "var(--ok)";
}

function isExportPending(status: string): boolean {
  const normalized = status.toLowerCase();
  return normalized === "pending" || normalized === "processing";
}

/**
 * Customer Account Statement page (prototype screen C7).
 * Shows period opening/credits/debits/closing balance cards, date & type filters,
 * ledger entries with running balance and journal inspection, and audited PDF/CSV exports.
 */
function StatementPage() {
  const {
    wallet,
    fromDate,
    toDate,
    typeFilter,
    directionFilter,
    sortOrder,
    page,
    pageSize,
    totalPages,
    filteredCount,
    entries,
    totals,
    exportsHistory,
    isLoading,
    isRefreshing,
    isExporting,
    isError,
    error,
    statusMsg,
    exportErrorMsg,
    setFromDate,
    setToDate,
    setTypeFilter,
    setDirectionFilter,
    setSortOrder,
    setPage,
    setPageSize,
    applyPreset,
    refreshStatement,
    handleGenerateExport,
    handleDirectDownload,
    handleDownloadRecord,
    handleRefreshExportStatus,
  } = useStatement();

  const [selectedJournalTx, setSelectedJournalTx] =
    useState<WalletTransaction | null>(null);

  if (isLoading) {
    return (
      <div className="py-12">
        <Loader />
      </div>
    );
  }

  if (isError || !wallet) {
    return (
      <div
        role="alert"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bad) 10%, var(--surface))",
          borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
        }}
      >
        <h2 className="m-0 text-base font-semibold">
          Could not load account statement
        </h2>
        <p className="mt-1 mb-3 text-[13px]" style={{ color: "var(--ink-2)" }}>
          {error?.message ?? "Please check your connection and try again."}
        </p>
        <button
          type="button"
          onClick={() => void refreshStatement()}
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
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-xl font-bold tracking-tight">
            Account Statement
          </h2>
          <p className="mt-1 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
            {wallet.ownerName} ·{" "}
            <span style={{ fontFamily: "var(--f-mono)" }}>
              {wallet.walletId}
            </span>{" "}
            ({wallet.currency}) · {fromDate} to {toDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleGenerateExport("PDF")}
            className="rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--primary-ink)",
            }}
          >
            Generate PDF
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleGenerateExport("CSV")}
            className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              borderColor: "var(--primary)",
              backgroundColor: "var(--surface)",
              color: "var(--primary)",
            }}
          >
            Generate CSV
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDirectDownload("PDF")}
            className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            Direct Download PDF
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDirectDownload("CSV")}
            className="rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            Direct Download CSV
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-lg border px-3.5 py-2 text-xs font-medium"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--ok) 12%, var(--surface))",
            borderColor: "color-mix(in srgb, var(--ok) 35%, transparent)",
            color: "var(--ok)",
          }}
        >
          {statusMsg}
        </div>
      )}

      {exportErrorMsg && (
        <div
          role="alert"
          className="rounded-lg border px-3.5 py-2 text-xs font-medium"
          style={{
            backgroundColor:
              "color-mix(in srgb, var(--bad) 12%, var(--surface))",
            borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
            color: "var(--bad)",
          }}
        >
          {exportErrorMsg}
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryMetricCard
          label="Opening Balance"
          value={formatInr(totals.openingBalancePaise)}
        />
        <SummaryMetricCard
          label="Total Credits (Money In)"
          value={
            totals.totalCreditsPaise > 0
              ? `+${formatInr(totals.totalCreditsPaise)}`
              : formatInr(0)
          }
          valueColor="var(--ok)"
        />
        <SummaryMetricCard
          label="Total Debits (Money Out)"
          value={
            totals.totalDebitsPaise > 0
              ? formatInr(-totals.totalDebitsPaise)
              : formatInr(0)
          }
        />
        <SummaryMetricCard
          label="Closing Balance"
          value={formatInr(totals.closingBalancePaise)}
          valueColor="var(--primary)"
        />
      </div>

      {/* Filters & Presets Card */}
      <section
        aria-label="Statement filters"
        className="space-y-3 rounded-[10px] border p-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium">
              <span style={{ color: "var(--ink-2)" }}>From</span>
              <input
                type="date"
                value={fromDate}
                max={toDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="min-h-9 rounded-md border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium">
              <span style={{ color: "var(--ink-2)" }}>To</span>
              <input
                type="date"
                value={toDate}
                min={fromDate}
                onChange={(e) => setToDate(e.target.value)}
                className="min-h-9 rounded-md border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium">
              <span style={{ color: "var(--ink-2)" }}>Transaction Type</span>
              <select
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(
                    e.target.value as StatementTransactionTypeFilter
                  )
                }
                className="min-h-9 min-w-[140px] rounded-md border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium">
              <span style={{ color: "var(--ink-2)" }}>Sort Order</span>
              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value as "NEWEST" | "OLDEST"
                  )
                }
                className="min-h-9 min-w-[130px] rounded-md border px-2.5 py-1.5 text-xs font-medium"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface-2)",
                  color: "var(--ink)",
                }}
              >
                <option value="NEWEST">Newest first</option>
                <option value="OLDEST">Oldest first</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => applyPreset(preset.key)}
                className="rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--surface-2)]"
                style={{
                  borderColor: "var(--line-2)",
                  backgroundColor: "var(--surface)",
                  color: "var(--ink)",
                }}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => void refreshStatement()}
              className="rounded-md border px-2.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                borderColor: "var(--line-2)",
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
              }}
            >
              {isRefreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </div>

        {/* Direction Filter Tabs */}
        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border p-1"
          role="tablist"
          aria-label="Filter statement direction"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--line)",
          }}
        >
          {DIRECTION_TABS.map((tab) => {
            const active = directionFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDirectionFilter(tab.key)}
                className="rounded-md px-3 py-1 text-xs font-semibold cursor-pointer transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--surface)",
                        color: "var(--primary)",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.08)",
                      }
                    : {
                        backgroundColor: "transparent",
                        color: "var(--ink-2)",
                      }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Ledger Statement Entries */}
      <section
        aria-label="Ledger Statement Entries"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="m-0 text-[15px] font-semibold">
            Ledger Statement Entries
          </h3>
          <span className="text-xs" style={{ color: "var(--ink-2)" }}>
            {filteredCount} total {filteredCount === 1 ? "posting" : "postings"}{" "}
            in selected period
          </span>
        </div>

        {entries.length === 0 ? (
          <div
            className="rounded-lg border py-8 text-center text-[13px]"
            style={{
              borderColor: "var(--line)",
              color: "var(--ink-2)",
            }}
          >
            No ledger postings found in the selected period.
          </div>
        ) : (
          <div
            className="overflow-x-auto rounded-lg border"
            style={{ borderColor: "var(--line)" }}
          >
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr
                  style={{
                    backgroundColor: "var(--th)",
                    color: "var(--th-ink)",
                  }}
                >
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Posted at
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Type
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Counterparty & memo
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Journal
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-[9px] text-right text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Amount
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-[9px] text-right text-[11px] font-semibold tracking-wider uppercase"
                  >
                    Running balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {entries.map(({ transaction: tx, runningBalancePaise }, idx) => {
                  const jId = tx.journalId ?? tx.journal?.id;
                  return (
                    <tr
                      key={tx.id}
                      className="border-t transition-colors hover:bg-[var(--primary-soft)]"
                      style={{
                        borderColor: "var(--line)",
                        backgroundColor:
                          idx % 2 === 1 ? "var(--surface-2)" : undefined,
                      }}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {formatWalletTimestamp(tx.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold">
                        {TRANSACTION_TYPE_LABELS[tx.type]}
                      </td>
                      <td className="px-3 py-2.5">
                        <b className="font-semibold">
                          {getCounterpartyLabel(tx)}
                        </b>
                        {tx.note && (
                          <div
                            className="text-xs"
                            style={{ color: "var(--ink-2)" }}
                          >
                            {tx.note}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        {jId ? (
                          <button
                            type="button"
                            onClick={() => setSelectedJournalTx(tx)}
                            className="rounded-md border px-2 py-0.5 text-xs font-semibold cursor-pointer transition-colors"
                            style={{
                              fontFamily: "var(--f-mono)",
                              borderColor:
                                "color-mix(in srgb, var(--primary) 35%, transparent)",
                              backgroundColor: "var(--primary-soft)",
                              color: "var(--primary)",
                            }}
                          >
                            {jId}
                          </button>
                        ) : (
                          <span style={{ color: "var(--ink-3)" }}>—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        <TransactionAmount tx={tx} />
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums"
                        style={{ fontFamily: "var(--f-mono)" }}
                      >
                        {formatInr(runningBalancePaise)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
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
            {startRow}–{endRow} of {filteredCount} (Page {page} of {totalPages})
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
      </section>

      {/* Statement Export History & Downloads */}
      <section
        aria-label="Statement Export History and Downloads"
        className="rounded-[10px] border p-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="m-0 text-[15px] font-semibold">
              Statement Export History & Downloads
            </h3>
            <p className="mt-0.5 mb-0 text-xs" style={{ color: "var(--ink-2)" }}>
              Audited PDF and CSV exports with SHA-256 verification checksums.
            </p>
          </div>
          <span className="text-xs" style={{ color: "var(--ink-2)" }}>
            {exportsHistory.length} generated{" "}
            {exportsHistory.length === 1 ? "statement" : "statements"}
          </span>
        </div>

        <div
          className="overflow-x-auto rounded-lg border"
          style={{ borderColor: "var(--line)" }}
        >
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr
                style={{
                  backgroundColor: "var(--th)",
                  color: "var(--th-ink)",
                }}
              >
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  ID
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Period
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Format
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11px] font-semibold tracking-wider uppercase"
                >
                  Requested
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-right text-[11px] font-semibold tracking-wider uppercase"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {exportsHistory.length === 0 ? (
                <tr className="border-t" style={{ borderColor: "var(--line)" }}>
                  <td
                    colSpan={6}
                    className="px-3 py-6 text-center text-xs"
                    style={{ color: "var(--ink-2)" }}
                  >
                    No generated statements yet. Click Generate PDF or Generate
                    CSV above to create one.
                  </td>
                </tr>
              ) : (
                exportsHistory.map((item, idx) => {
                  const statusColor = getExportStatusColor(item.status);
                  const pending = isExportPending(item.status);
                  const failed = item.status.toLowerCase() === "failed";

                  return (
                    <tr
                      key={item.id}
                      className="border-t"
                      style={{
                        borderColor: "var(--line)",
                        backgroundColor:
                          idx % 2 === 1 ? "var(--surface-2)" : undefined,
                      }}
                    >
                      <td
                        className="whitespace-nowrap px-3 py-2.5 text-xs font-semibold"
                        style={{ fontFamily: "var(--f-mono)" }}
                      >
                        {item.id}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {item.fromDate} to {item.toDate}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span
                          className="rounded px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: "var(--surface-2)",
                            border: "1px solid var(--line-2)",
                          }}
                        >
                          {item.format}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              color: statusColor,
                              backgroundColor: `color-mix(in srgb, ${statusColor} 15%, transparent)`,
                            }}
                          >
                            {item.status}
                          </span>
                          {item.sha256 && (
                            <span
                              className="text-[11px]"
                              style={{
                                fontFamily: "var(--f-mono)",
                                color: "var(--ink-3)",
                              }}
                              title={`SHA-256: ${item.sha256}`}
                            >
                              sha256:{item.sha256.slice(0, 12)}…
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                        {formatWalletTimestamp(item.requestedAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right">
                        {pending ? (
                          <button
                            type="button"
                            onClick={() => void handleRefreshExportStatus(item.id)}
                            className="rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer"
                            style={{
                              borderColor: "var(--warn)",
                              backgroundColor:
                                "color-mix(in srgb, var(--warn) 12%, transparent)",
                              color: "var(--warn)",
                            }}
                          >
                            Check status
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={failed || isExporting}
                            onClick={() => void handleDownloadRecord(item)}
                            className="rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                            style={{
                              borderColor: "var(--primary)",
                              backgroundColor: "var(--primary-soft)",
                              color: "var(--primary)",
                            }}
                          >
                            Download
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedJournalTx && (
        <TransactionDetailModal
          tx={selectedJournalTx}
          ownerName={wallet.ownerName}
          onClose={() => setSelectedJournalTx(null)}
        />
      )}
    </div>
  );
}

export default StatementPage;
