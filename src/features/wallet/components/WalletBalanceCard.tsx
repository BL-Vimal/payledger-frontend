import type { ReactNode } from "react";
import { formatInr, type WalletSummary } from "../types/wallet.types";

interface WalletBalanceCardProps {
  wallet: WalletSummary;
  children?: ReactNode;
}

/**
 * Hero balance card matching the PayLedger prototype: primary surface,
 * available balance in paise-formatted INR, ledger/held metadata, and quick actions slot.
 */
function WalletBalanceCard({ wallet, children }: WalletBalanceCardProps) {
  return (
    <section
      aria-label="Wallet balance"
      className="rounded-[14px] p-[22px] sm:px-7"
      style={{
        backgroundColor: "var(--primary)",
        color: "var(--primary-ink)",
      }}
    >
      <div>
        <div className="text-[13px] opacity-85">Available balance</div>
        <div
          className="mt-1 mb-1.5 text-[32px] sm:text-[44px] font-bold leading-[1.1] tracking-[-0.02em] tabular-nums"
          data-testid="available-balance"
        >
          {formatInr(wallet.availableBalancePaise)}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[13px] opacity-90">
        <span className="tabular-nums">
          Ledger balance {formatInr(wallet.ledgerBalancePaise)}
        </span>
        <span className="tabular-nums">
          Held {formatInr(wallet.heldAmountPaise)}
        </span>
        <span>
          {wallet.tierLabel} ·{" "}
          <span style={{ fontFamily: "var(--f-mono)" }}>
            {wallet.maskedMobile}
          </span>
        </span>
      </div>

      {children && <div className="mt-[18px]">{children}</div>}
    </section>
  );
}

export default WalletBalanceCard;
