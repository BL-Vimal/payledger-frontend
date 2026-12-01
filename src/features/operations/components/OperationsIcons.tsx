import type { ReactNode } from "react";

export type OpsNavKey =
  | "ops"
  | "ops-txns"
  | "ops-kyc"
  | "ops-fraud"
  | "ops-recon"
  | "ops-ledger"
  | "ops-adjust"
  | "ops-config";

const ICON_PATHS: Record<OpsNavKey, ReactNode> = {
  ops: (
    <path d="M4 13h6V4H4zM14 20h6v-9h-6zM14 4v4h6V4zM4 20h6v-4H4z" />
  ),
  "ops-txns": <path d="M4 7h13l-3-3M20 17H7l3 3" />,
  "ops-kyc": (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="12" r="2.5" />
      <path d="M14 10h4M14 14h4" />
    </>
  ),
  "ops-fraud": (
    <>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M12 8v5M12 16h.01" />
    </>
  ),
  "ops-recon": (
    <path d="M4 7h7M4 12h7M4 17h7M15 7l2 2 3-4M15 15l5 5M20 15l-5 5" />
  ),
  "ops-ledger": (
    <>
      <path d="M5 4h14v16H5z" />
      <path d="M12 4v16M5 9h14" />
    </>
  ),
  "ops-adjust": (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  "ops-config": (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle cx="9" cy="6" r="2" />
      <circle cx="15" cy="12" r="2" />
      <circle cx="7" cy="18" r="2" />
    </>
  ),
};

export function OpsNavIcon({ name }: { name: OpsNavKey }) {
  return (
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
      className="shrink-0"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
