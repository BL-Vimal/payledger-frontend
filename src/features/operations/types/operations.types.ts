export type NormalBalance = "DR" | "CR";
export type AccountType =
  | "GATEWAY_CLEARING"
  | "BANK"
  | "EXPENSE"
  | "ADJUSTMENT"
  | "FEE_INCOME"
  | "SUSPENSE"
  | "USER_WALLET"
  | "MERCHANT";

export interface LedgerAccount {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  normal: NormalBalance;
  owner: string | null;
  dr: number;
  cr: number;
}

export interface JournalLine {
  acc: string;
  dir: NormalBalance;
  amt: number;
}

export interface JournalEntry {
  id: string;
  type: string;
  ref: string;
  at: number; // minutes ago
  actor: string;
  reverses: string | null;
  lines: JournalLine[];
}

export interface HoldRecord {
  id: string;
  acc: string;
  amt: number;
  status: "Active" | "Captured" | "Released";
  txn: string;
  at: number;
}

export type TierKey = "FULL" | "BASIC";

export interface TierConfig {
  name: string;
  cap: number;
  load: number;
  p2p: number;
  count: number;
  p2pAllowed: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
}

export type KycStatus =
  | "Approved"
  | "Not started"
  | "Submitted"
  | "Recommended"
  | "Rejected";

export interface OpsUser {
  id: string;
  name: string;
  first: string;
  mobile: string;
  tier: TierKey;
  kyc: KycStatus;
  since: number;
  email: string;
  acc: LedgerAccount;
}

export interface OpsMerchant {
  id: string;
  name: string;
  cat: string;
  mdr: number;
  qr: string;
  fixed: number | null;
  acc: LedgerAccount;
}

export type TxnType = "Top-up" | "P2P" | "Merchant" | "Refund" | "Settlement";
export type TxnStatus =
  | "Completed"
  | "Failed"
  | "Under review"
  | "Held"
  | "Initiated"
  | "Reversed";

export interface SagaStepItem {
  n: string;
  ok: "done" | "fail" | "held" | "run" | "";
  d: string;
  at?: number;
}

export interface FraudRuleHit {
  code: string;
  desc: string;
  weight: number;
}

export interface GatewayMeta {
  order: string;
  pay: string;
  evt: string;
}

export interface OpsTransaction {
  id: string;
  key: string;
  type: TxnType;
  fromAcc: string;
  toAcc: string;
  amount: number;
  fee: number;
  at: number;
  status: TxnStatus;
  reason: string | null;
  steps: SagaStepItem[];
  note: string;
  hold?: string;
  score?: number;
  hits?: FraudRuleHit[];
  journal?: string;
  gw?: GatewayMeta;
  refOf?: string;
  refunded?: string;
}

export interface FraudRule {
  code: string;
  desc: string;
  weight: number;
  on: boolean;
}

export interface FraudCase {
  id: string;
  txn: string;
  score: number;
  hits: FraudRuleHit[];
  status: "Open" | "Released" | "Rejected" | "Escalated";
  at: number;
  assignee?: string | null;
  by?: string;
  decidedAt?: number;
}

export interface KycSubmission {
  id: string;
  user: string;
  status: "Submitted" | "Recommended" | "Approved" | "Rejected";
  at: number;
  docs: [string, string][];
  maker: string | null;
  rec: "Approve" | "Reject" | null;
  makerNote: string;
  checker?: string;
}

export interface AdjustmentItem {
  id: string;
  acc: string;
  dir: NormalBalance;
  amt: number;
  reason: string;
  maker: string;
  checker?: string;
  status: "Pending" | "Approved" | "Rejected";
  at: number;
  journal?: string;
}

export type ReconMatchType =
  | "Matched"
  | "Amount mismatch"
  | "Duplicate"
  | "Missing in ledger"
  | "Missing in gateway";

export interface ReconLine {
  id: string;
  pay: string;
  amt: number;
  fee: number;
  txn: string | null;
  match: ReconMatchType;
  gwAmt?: number;
  user?: string;
}

export interface ReconException {
  id: string;
  line: string;
  type: ReconMatchType;
  pay: string;
  amt: number;
  status: "Open" | "Resolved";
  note: string;
  detail: string;
}

export interface ReconState {
  lines: ReconLine[];
  exceptions: ReconException[];
  ran: number;
  day: string;
}

export interface OpsTransactionFilters {
  q: string;
  type: string;
  status: string;
}
