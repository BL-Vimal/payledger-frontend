import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import { useTransactionJournal } from "../hooks/useWallet";
import {
  FAILURE_REASON_LABELS,
  formatInr,
  formatWalletTimestamp,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
  type JournalEntrySummary,
  type SagaStep,
  type TransactionStatus,
  type WalletTransaction,
} from "../types/wallet.types";

interface RecentTransactionsProps {
  transactions: WalletTransaction[];
  isLoading?: boolean;
  ownerName?: string;
}

const STATUS_TOKEN: Record<TransactionStatus, string> = {
  COMPLETED: "var(--ok)",
  FAILED: "var(--bad)",
  UNDER_REVIEW: "var(--warn)",
  HELD: "var(--warn)",
  INITIATED: "var(--nm)",
  REVERSED: "var(--nm)",
};

function TxStatusPill({ status }: { status: TransactionStatus }) {
  const color = STATUS_TOKEN[status] ?? "var(--nm)";
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-xl px-[9px] py-px text-xs font-semibold"
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
      }}
    >
      {TRANSACTION_STATUS_LABELS[status]}
    </span>
  );
}

function TransactionAmount({ tx }: { tx: WalletTransaction }) {
  if (tx.status !== "COMPLETED") {
    return (
      <span className="tabular-nums" style={{ color: "var(--ink-2)" }}>
        {formatInr(tx.amountPaise)}
      </span>
    );
  }
  if (tx.direction === "CREDIT") {
    return (
      <span
        className="font-semibold tabular-nums"
        style={{ color: "var(--ok)" }}
      >
        +{formatInr(tx.amountPaise)}
      </span>
    );
  }
  // Debits use normal text color (--ink), never red (reserved for failures).
  return (
    <span className="tabular-nums" style={{ color: "var(--ink)" }}>
      {formatInr(-tx.amountPaise)}
    </span>
  );
}

function SagaStepList({ steps }: { steps: SagaStep[] }) {
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {steps.map((step, index) => {
        const icon =
          step.state === "done"
            ? "✓"
            : step.state === "fail"
              ? "!"
              : step.state === "held"
                ? "‖"
                : "";
        const badgeStyle =
          step.state === "done"
            ? {
                borderColor: "var(--ok)",
                backgroundColor: "var(--ok)",
                color: "#fff",
              }
            : step.state === "fail"
              ? {
                  borderColor: "var(--bad)",
                  backgroundColor: "var(--bad)",
                  color: "#fff",
                }
              : step.state === "held"
                ? {
                    borderColor: "var(--warn)",
                    backgroundColor: "var(--warn)",
                    color: "#fff",
                  }
                : {
                    borderColor: "var(--line-2)",
                    backgroundColor: "var(--surface)",
                    color: "var(--ink-3)",
                  };

        return (
          <li
            key={`${step.label}-${index}`}
            className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5"
          >
            <span
              className="grid h-[22px] w-[22px] place-items-center rounded-full border-2 text-xs font-bold"
              style={badgeStyle}
              aria-hidden="true"
            >
              {icon}
            </span>
            <div>
              <b className="block text-[13px] font-semibold">{step.label}</b>
              {step.detail && (
                <span className="text-xs" style={{ color: "var(--ink-2)" }}>
                  {step.detail}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function JournalBreakdown({ journal }: { journal: JournalEntrySummary }) {
  const totalDebit = journal.lines
    .filter((line) => line.direction === "DEBIT")
    .reduce((sum, line) => sum + line.amountPaise, 0);
  const totalCredit = journal.lines
    .filter((line) => line.direction === "CREDIT")
    .reduce((sum, line) => sum + line.amountPaise, 0);
  const isBalanced = totalDebit === totalCredit;

  return (
    <div>
      <div
        className="overflow-x-auto rounded-lg border"
        style={{ borderColor: "var(--line)" }}
      >
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr style={{ backgroundColor: "var(--th)", color: "var(--th-ink)" }}>
              <th className="px-2.5 py-1.5 text-left text-[11.5px] font-semibold tracking-wider uppercase">
                Account
              </th>
              <th className="px-2.5 py-1.5 text-right text-[11.5px] font-semibold tracking-wider uppercase">
                Debit
              </th>
              <th className="px-2.5 py-1.5 text-right text-[11.5px] font-semibold tracking-wider uppercase">
                Credit
              </th>
            </tr>
          </thead>
          <tbody>
            {journal.lines.map((line, index) => (
              <tr
                key={`${line.accountId}-${line.direction}-${index}`}
                className="border-t"
                style={{ borderColor: "var(--line)" }}
              >
                <td className="px-2.5 py-1.5">
                  <div>{line.accountName}</div>
                  <div
                    className="text-xs"
                    style={{
                      color: "var(--ink-2)",
                      fontFamily: "var(--f-mono)",
                    }}
                  >
                    {line.accountId} · {line.accountType}
                  </div>
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {line.direction === "DEBIT" ? formatInr(line.amountPaise) : ""}
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {line.direction === "CREDIT"
                    ? formatInr(line.amountPaise)
                    : ""}
                </td>
              </tr>
            ))}
            <tr
              className="border-t-2 font-bold"
              style={{ borderColor: "var(--line-2)" }}
            >
              <td className="px-2.5 py-1.5">
                Total{" "}
                <span
                  style={{ color: isBalanced ? "var(--ok)" : "var(--bad)" }}
                >
                  {isBalanced ? "· balanced" : "· UNBALANCED"}
                </span>
              </td>
              <td className="px-2.5 py-1.5 text-right tabular-nums">
                {formatInr(totalDebit)}
              </td>
              <td className="px-2.5 py-1.5 text-right tabular-nums">
                {formatInr(totalCredit)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-1.5 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
        <span style={{ fontFamily: "var(--f-mono)" }}>{journal.id}</span> ·{" "}
        {journal.type} · posted {formatWalletTimestamp(journal.postedAt)} ·
        immutable
      </p>
    </div>
  );
}

function TransactionDetailModal({
  tx,
  ownerName = "Rohan Sharma",
  onClose,
}: {
  tx: WalletTransaction;
  ownerName?: string;
  onClose: () => void;
}) {
  const journalQuery = useTransactionJournal(tx.journalId, tx.journal);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const failureReason =
    tx.failReasonMessage ||
    (tx.failReasonCode ? FAILURE_REASON_LABELS[tx.failReasonCode] : null) ||
    tx.failReasonCode;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="txn-detail-title"
        className="flex max-h-[calc(100vh-32px)] w-full max-w-[680px] flex-col gap-2.5 overflow-y-auto rounded-xl p-[18px] shadow-[var(--shadow)]"
        style={{
          backgroundColor: "var(--surface)",
          color: "var(--ink)",
        }}
      >
        <h3 id="txn-detail-title" className="m-0 text-[17px] font-semibold">
          {TRANSACTION_TYPE_LABELS[tx.type]} · {formatInr(tx.amountPaise)}
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <TxStatusPill status={tx.status} />
          {failureReason && (
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--bad)" }}
            >
              {failureReason}
            </span>
          )}
        </div>

        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
          <dt style={{ color: "var(--ink-2)" }}>Parties</dt>
          <dd className="m-0 text-right font-semibold">
            {tx.direction === "CREDIT"
              ? `${tx.counterpartyName} → ${ownerName}`
              : `${ownerName} → ${tx.counterpartyName}`}
          </dd>

          <dt style={{ color: "var(--ink-2)" }}>When</dt>
          <dd className="m-0 text-right font-semibold">
            {formatWalletTimestamp(tx.createdAt)}
          </dd>

          {tx.feePaise > 0 && (
            <>
              <dt style={{ color: "var(--ink-2)" }}>Merchant fee (MDR)</dt>
              <dd className="m-0 text-right font-semibold tabular-nums">
                {formatInr(tx.feePaise)}
              </dd>
            </>
          )}

          {tx.note && (
            <>
              <dt style={{ color: "var(--ink-2)" }}>Note</dt>
              <dd className="m-0 text-right font-semibold">{tx.note}</dd>
            </>
          )}

          <dt style={{ color: "var(--ink-2)" }}>Transaction id</dt>
          <dd
            className="m-0 text-right font-semibold"
            style={{ fontFamily: "var(--f-mono)" }}
          >
            {tx.id}
          </dd>

          {tx.idempotencyKey && (
            <>
              <dt style={{ color: "var(--ink-2)" }}>Idempotency key</dt>
              <dd
                className="m-0 break-all text-right text-xs font-semibold"
                style={{ fontFamily: "var(--f-mono)" }}
              >
                {tx.idempotencyKey}
              </dd>
            </>
          )}
        </dl>

        {tx.steps && tx.steps.length > 0 && (
          <div>
            <h4 className="mt-1.5 mb-2.5 text-sm font-semibold">Steps</h4>
            <SagaStepList steps={tx.steps} />
          </div>
        )}

        <div>
          <h4 className="mt-2 mb-2 text-sm font-semibold">Journal</h4>
          {journalQuery.isLoading ? (
            <p className="m-0 text-xs" style={{ color: "var(--ink-2)" }}>
              Loading journal postings...
            </p>
          ) : journalQuery.data ? (
            <JournalBreakdown journal={journalQuery.data} />
          ) : (
            <p className="m-0 text-[13px]" style={{ color: "var(--ink-2)" }}>
              No journal was posted, so no money moved.
            </p>
          )}
        </div>

        <div className="mt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[36px] items-center rounded-md px-3.5 py-2 text-[13px] font-semibold cursor-pointer"
            style={{
              backgroundColor: "var(--primary)",
              color: "var(--primary-ink)",
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Displays the user's recent wallet activity and opens a double-entry journal
 * inspection modal on row selection (SRS FR-WAL-05, FR-LED-06).
 */
function RecentTransactions({
  transactions,
  isLoading = false,
  ownerName = "Rohan Sharma",
}: RecentTransactionsProps) {
  const [selectedTx, setSelectedTx] = useState<WalletTransaction | null>(null);

  return (
    <section
      aria-label="Recent activity"
      className="rounded-[10px] border p-4"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
      }}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[15px] font-semibold">Recent activity</h3>
        <Link
          to={ROUTES.CUSTOMER.TRANSACTIONS}
          className="inline-flex min-h-[28px] items-center rounded-md border px-2.5 py-1 text-xs font-semibold no-underline transition hover:bg-[var(--primary-soft)]"
          style={{
            borderColor: "var(--primary)",
            color: "var(--primary)",
            backgroundColor: "var(--surface)",
          }}
        >
          All activity
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2 py-2" aria-busy="true">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-11 animate-pulse rounded-md"
              style={{ backgroundColor: "var(--surface-2)" }}
            />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <div
          className="rounded-lg border py-7 text-center text-[13px]"
          style={{
            borderColor: "var(--line)",
            color: "var(--ink-2)",
          }}
        >
          No transactions yet.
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
                  className="hidden sm:table-cell whitespace-nowrap px-3 py-[9px] text-left text-[11.5px] font-semibold tracking-wider uppercase"
                >
                  When
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11.5px] font-semibold tracking-wider uppercase"
                >
                  Details
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-left text-[11.5px] font-semibold tracking-wider uppercase"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="px-3 py-[9px] text-right text-[11.5px] font-semibold tracking-wider uppercase"
                >
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx, idx) => (
                <tr
                  key={tx.id}
                  tabIndex={0}
                  onClick={() => setSelectedTx(tx)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedTx(tx);
                    }
                  }}
                  className="cursor-pointer border-t transition-colors hover:bg-[var(--primary-soft)] focus-visible:bg-[var(--primary-soft)]"
                  style={{
                    borderColor: "var(--line)",
                    backgroundColor:
                      idx % 2 === 1 ? "var(--surface-2)" : undefined,
                  }}
                >
                  <td className="hidden sm:table-cell whitespace-nowrap px-3 py-2 text-xs">
                    {formatWalletTimestamp(tx.createdAt)}
                  </td>
                  <td className="px-3 py-2">
                    <b className="font-semibold">{tx.counterpartyName}</b>
                    <div className="text-xs" style={{ color: "var(--ink-2)" }}>
                      {TRANSACTION_TYPE_LABELS[tx.type]}
                      {tx.note ? ` · ${tx.note}` : ""}
                      <span className="sm:hidden">
                        {" "}
                        · {formatWalletTimestamp(tx.createdAt)}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <TxStatusPill status={tx.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <TransactionAmount tx={tx} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedTx && (
        <TransactionDetailModal
          tx={selectedTx}
          ownerName={ownerName}
          onClose={() => setSelectedTx(null)}
        />
      )}
    </section>
  );
}

export default RecentTransactions;
