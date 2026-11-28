import Loader from "../../../shared/components/Loader/Loader";
import RecentTransactions from "../components/RecentTransactions";
import WalletBalanceCard from "../components/WalletBalanceCard";
import WalletLimitsCard from "../components/WalletLimitsCard";
import WalletQuickActions from "../components/WalletQuickActions";
import { useWallet } from "../hooks/useWallet";

/**
 * Customer Wallet Home page (prototype screen C1, SRS FR-WAL-05).
 * Composes balance summary, quick actions, recent activity, and limits.
 */
function WalletPage() {
  const {
    wallet,
    transactions,
    isLoading,
    isError,
    error,
    refreshWallet,
  } = useWallet(7);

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
          backgroundColor: "color-mix(in srgb, var(--bad) 10%, var(--surface))",
          borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)",
        }}
      >
        <h2 className="m-0 text-base font-semibold">
          Could not load your wallet
        </h2>
        <p className="mt-1 mb-3 text-[13px]" style={{ color: "var(--ink-2)" }}>
          {error?.message ?? "Please check your connection and try again."}
        </p>
        <button
          type="button"
          onClick={() => {
            void refreshWallet();
          }}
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

  return (
    <div className="space-y-4">
      <WalletBalanceCard wallet={wallet}>
        <WalletQuickActions wallet={wallet} variant="hero" />
      </WalletBalanceCard>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <RecentTransactions
          transactions={transactions}
          isLoading={isLoading}
          ownerName={wallet.ownerName}
        />

        <WalletLimitsCard
          limits={wallet.limits}
          ledgerBalancePaise={wallet.ledgerBalancePaise}
        />
      </div>
    </div>
  );
}

export default WalletPage;
