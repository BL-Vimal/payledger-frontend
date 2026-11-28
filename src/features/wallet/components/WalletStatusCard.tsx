import { Link } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import {
  formatInr,
  KYC_STATUS_LABELS,
  WALLET_STATUS_LABELS,
  type KycStatus,
  type WalletAccountStatus,
  type WalletSummary,
} from "../types/wallet.types";

interface WalletStatusCardProps {
  wallet: WalletSummary;
}

const ACCOUNT_STATUS_TOKEN: Record<WalletAccountStatus, string> = {
  ACTIVE: "var(--ok)",
  FROZEN: "var(--warn)",
  SUSPENDED: "var(--bad)",
};

const KYC_STATUS_TOKEN: Record<KycStatus, string> = {
  APPROVED: "var(--ok)",
  RECOMMENDED: "var(--primary)",
  SUBMITTED: "var(--c6)",
  REJECTED: "var(--bad)",
  NOT_STARTED: "var(--nm)",
};

function StatusPill({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-xl px-2.5 py-px text-xs font-semibold"
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
      }}
    >
      {label}
    </span>
  );
}

/**
 * Displays wallet status, KYC verification state, wallet ID, and contextual
 * notices for active holds, frozen accounts, or pending KYC upgrades.
 */
function WalletStatusCard({ wallet }: WalletStatusCardProps) {
  const showKycPrompt = wallet.kycStatus !== "APPROVED";

  return (
    <section
      aria-label="Wallet and KYC status"
      className="rounded-[10px] border p-4"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
      }}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[15px] font-semibold">Account &amp; KYC</h3>
        <StatusPill
          label={WALLET_STATUS_LABELS[wallet.status]}
          color={ACCOUNT_STATUS_TOKEN[wallet.status]}
        />
      </div>

      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px]">
        <dt style={{ color: "var(--ink-2)" }}>Account holder</dt>
        <dd className="m-0 text-right font-medium">{wallet.ownerName}</dd>

        <dt style={{ color: "var(--ink-2)" }}>Wallet ID</dt>
        <dd
          className="m-0 text-right font-medium"
          style={{ fontFamily: "var(--f-mono)" }}
        >
          {wallet.walletId}
        </dd>

        <dt style={{ color: "var(--ink-2)" }}>Tier</dt>
        <dd className="m-0 text-right font-medium">{wallet.tierLabel}</dd>

        <dt style={{ color: "var(--ink-2)" }}>KYC status</dt>
        <dd className="m-0 text-right">
          <StatusPill
            label={KYC_STATUS_LABELS[wallet.kycStatus]}
            color={KYC_STATUS_TOKEN[wallet.kycStatus]}
          />
        </dd>
      </dl>

      {wallet.status === "FROZEN" && (
        <div
          className="mt-3 rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: "color-mix(in srgb, var(--warn) 40%, transparent)",
            backgroundColor:
              "color-mix(in srgb, var(--warn) 10%, var(--surface))",
          }}
        >
          Account frozen: you can receive funds, but outgoing transfers are
          paused.
        </div>
      )}

      {wallet.heldAmountPaise > 0 && (
        <div
          className="mt-3 rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: "color-mix(in srgb, var(--primary) 30%, transparent)",
            backgroundColor: "var(--primary-soft)",
          }}
        >
          <strong className="font-semibold tabular-nums">
            {formatInr(wallet.heldAmountPaise)}
          </strong>{" "}
          is currently on hold for an in-flight or security-review transfer.
        </div>
      )}

      {showKycPrompt && (
        <div
          className="mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
          style={{
            borderColor: "var(--line)",
            backgroundColor: "var(--surface-2)",
          }}
        >
          <span style={{ color: "var(--ink-2)" }}>
            Complete Full KYC to unlock ₹50,000/day P2P transfers.
          </span>
          <Link
            to={ROUTES.CUSTOMER.PROFILE}
            className="shrink-0 font-semibold no-underline hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Verify
          </Link>
        </div>
      )}
    </section>
  );
}

export default WalletStatusCard;
