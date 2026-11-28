import { formatInrWhole, type WalletLimits } from "../types/wallet.types";

interface WalletLimitsCardProps {
  limits: WalletLimits;
  ledgerBalancePaise: number;
}

interface LimitMeterRowProps {
  label: string;
  used: number;
  max: number;
  usedLabel: string;
  maxLabel: string;
}

function getMeterColor(percentage: number): string {
  if (percentage >= 100) return "var(--bad)";
  if (percentage > 85) return "var(--warn)";
  return "var(--primary)";
}

function LimitMeterRow({
  label,
  used,
  max,
  usedLabel,
  maxLabel,
}: LimitMeterRowProps) {
  const ratio = max > 0 ? Math.min(100, Math.max(0, (used / max) * 100)) : 0;
  const barColor = getMeterColor(ratio);

  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
        <span>{label}</span>
        <span
          className="text-xs tabular-nums"
          style={{ fontFamily: "var(--f-mono)", color: "var(--ink)" }}
        >
          {usedLabel} of {maxLabel}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(used, max)}
        className="h-[7px] w-full overflow-hidden rounded-[4px] border"
        style={{
          backgroundColor: "var(--surface-2)",
          borderColor: "var(--line)",
        }}
      >
        <div
          className="h-full rounded-[4px] transition-[width] duration-300"
          style={{
            width: `${ratio}%`,
            backgroundColor: barColor,
          }}
        />
      </div>
    </div>
  );
}

/**
 * Shows daily P2P, balance cap, monthly load, and daily transaction count usage
 * against the user's configured tier limits (SRS FR-WAL-02, FR-WAL-05).
 */
function WalletLimitsCard({
  limits,
  ledgerBalancePaise,
}: WalletLimitsCardProps) {
  return (
    <section
      aria-label="Your limits today"
      className="rounded-[10px] border p-4"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--line)",
      }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="m-0 text-[15px] font-semibold">Your limits today</h3>
      </div>

      {limits.p2pAllowed ? (
        <LimitMeterRow
          label="Sent to people"
          used={limits.p2pSentTodayPaise}
          max={limits.p2pDailyLimitPaise}
          usedLabel={formatInrWhole(limits.p2pSentTodayPaise)}
          maxLabel={formatInrWhole(limits.p2pDailyLimitPaise)}
        />
      ) : (
        <div className="mb-3 flex items-center justify-between gap-2 text-sm">
          <span>Sent to people</span>
          <span
            className="rounded-full px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: "var(--surface-2)",
              color: "var(--ink-2)",
            }}
          >
            Full KYC required
          </span>
        </div>
      )}

      <LimitMeterRow
        label="Balance against cap"
        used={ledgerBalancePaise}
        max={limits.balanceCapPaise}
        usedLabel={formatInrWhole(ledgerBalancePaise)}
        maxLabel={formatInrWhole(limits.balanceCapPaise)}
      />

      <LimitMeterRow
        label="Added this month"
        used={limits.monthlyLoadedPaise}
        max={limits.monthlyLoadLimitPaise}
        usedLabel={formatInrWhole(limits.monthlyLoadedPaise)}
        maxLabel={formatInrWhole(limits.monthlyLoadLimitPaise)}
      />

      <div className="flex items-center justify-between gap-2 text-sm">
        <span>Transactions today</span>
        <span
          className="text-xs tabular-nums"
          style={{ fontFamily: "var(--f-mono)" }}
        >
          {limits.txnCountToday} of {limits.txnCountDailyLimit}
        </span>
      </div>

      <p className="mt-2.5 mb-0 text-xs" style={{ color: "var(--ink-3)" }}>
        Limits follow your tier. Full KYC unlocks sending money to people.
      </p>
    </section>
  );
}

export default WalletLimitsCard;
