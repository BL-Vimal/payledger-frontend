import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../app/router/routes";
import type {
  WalletQuickAction,
  WalletQuickActionId,
  WalletSummary,
} from "../types/wallet.types";

interface WalletQuickActionsProps {
  wallet: WalletSummary;
  variant?: "hero" | "surface";
  onAction?: (action: WalletQuickAction) => void;
}

const ACTION_ICONS: Record<WalletQuickActionId, ReactNode> = {
  add: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  send: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12l16-8-6 16-3-7z" />
    </svg>
  ),
  pay: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="6" height="6" />
      <rect x="14" y="4" width="6" height="6" />
      <rect x="4" y="14" width="6" height="6" />
      <path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2" />
    </svg>
  ),
  statement: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M9 12h7M9 16h7" />
    </svg>
  ),
};

function buildQuickActions(wallet: WalletSummary): WalletQuickAction[] {
  const isOutgoingFrozen = wallet.status !== "ACTIVE";
  const isP2pBlockedByTier = !wallet.limits.p2pAllowed;

  return [
    {
      id: "add",
      label: "Add money",
      description: "Top up via gateway",
      to: `${ROUTES.CUSTOMER.WALLET}/add`,
      disabled: wallet.status === "SUSPENDED",
      disabledReason:
        wallet.status === "SUSPENDED"
          ? "Account is suspended"
          : undefined,
    },
    {
      id: "send",
      label: "Send",
      description: "P2P wallet transfer",
      to: `${ROUTES.CUSTOMER.WALLET}/send`,
      disabled: isOutgoingFrozen || isP2pBlockedByTier,
      disabledReason: isOutgoingFrozen
        ? "Account is frozen for outgoing transfers"
        : isP2pBlockedByTier
          ? "Complete Full KYC to unlock P2P transfers"
          : undefined,
    },
    {
      id: "pay",
      label: "Pay merchant",
      description: "Scan QR or pay code",
      to: `${ROUTES.CUSTOMER.WALLET}/pay`,
      disabled: isOutgoingFrozen,
      disabledReason: isOutgoingFrozen
        ? "Account is frozen for outgoing transfers"
        : undefined,
    },
    {
      id: "statement",
      label: "Statement",
      description: "Monthly PDF & CSV",
      to: ROUTES.CUSTOMER.STATEMENTS,
    },
  ];
}

/**
 * Quick action grid for Add money, Send, Pay merchant, and Statement.
 * Adapts to 2x2 on mobile (360px) and 4-column on larger viewports.
 */
function WalletQuickActions({
  wallet,
  variant = "hero",
  onAction,
}: WalletQuickActionsProps) {
  const navigate = useNavigate();
  const actions = buildQuickActions(wallet);

  const handlePress = (action: WalletQuickAction) => {
    if (action.disabled) return;
    if (onAction) {
      onAction(action);
      return;
    }
    navigate(action.to);
  };

  const isHero = variant === "hero";

  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
      role="group"
      aria-label="Wallet quick actions"
    >
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          onClick={() => handlePress(action)}
          disabled={action.disabled}
          title={action.disabledReason ?? action.description}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-[10px] border px-1.5 py-3 text-[13px] font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            isHero
              ? "border-white/28 bg-white/12 text-inherit hover:bg-white/22"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
          }`}
        >
          {ACTION_ICONS[action.id]}
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
}

export default WalletQuickActions;
