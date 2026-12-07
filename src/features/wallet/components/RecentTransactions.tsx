import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type { WalletTransaction } from "../types/wallet.types";
import { TransactionTable } from "./TransactionTable";

interface RecentTransactionsProps {
  transactions: WalletTransaction[];
  isLoading?: boolean;
  ownerName?: string;
}

/**
 * Displays the user's recent wallet activity and opens a double-entry journal
 * inspection modal on row selection (SRS FR-WAL-05, FR-LED-06).
 */
function RecentTransactions({
  transactions,
  isLoading = false,
  ownerName = "Customer",
}: RecentTransactionsProps) {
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

      <TransactionTable
        transactions={transactions}
        isLoading={isLoading}
        ownerName={ownerName}
        emptyMessage="No transactions yet."
      />
    </section>
  );
}

export default RecentTransactions;
