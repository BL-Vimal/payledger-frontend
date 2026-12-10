import type {
  AccountType,
  AdjustmentItem,
  FraudCase,
  FraudRule,
  FraudRuleHit,
  HoldRecord,
  JournalEntry,
  KycSubmission,
  LedgerAccount,
  NormalBalance,
  OpsMerchant,
  OpsTransaction,
  OpsUser,
  ReconState,
  StaffMember,
  TierConfig,
  TierKey,
  TxnStatus,
  TxnType,
} from "../types/operations.types";
import {
  dayLab,
  ENGINE_NOW,
  inr,
  mean,
  sum,
} from "../utils/formatters";

/* =====================================================================
   PayLedger · Deterministic Ledger Engine & Sample Data (exact match to prototype)
   ===================================================================== */

let seed = 20261117;
function rnd(): number {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rnd() * arr.length)];
}

const CH32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function rid(prefix: string, len: number): string {
  let s = prefix;
  for (let i = 0; i < len; i++) {
    s += CH32[Math.floor(rnd() * 32)];
  }
  return s;
}

function uuid(): string {
  const h = () =>
    Math.floor(rnd() * 65536)
      .toString(16)
      .padStart(4, "0");
  return `${h()}${h()}-${h()}-4${h().slice(1)}-a${h().slice(1)}-${h()}${h()}${h()}`;
}

/* ---------- Ledger Engine ---------- */
export const ACC: LedgerAccount[] = [];
export const ACCMAP: Record<string, LedgerAccount> = {};
export const JOURNALS: JournalEntry[] = [];
export const JMAP: Record<string, JournalEntry> = {};
export const HOLDS: HoldRecord[] = [];

function mkAcc(
  code: string,
  name: string,
  type: AccountType,
  normal: NormalBalance,
  owner?: string | null
): LedgerAccount {
  const a: LedgerAccount = {
    id: `AC${String(10001 + ACC.length)}`,
    code,
    name,
    type,
    normal,
    owner: owner || null,
    dr: 0,
    cr: 0,
  };
  ACC.push(a);
  ACCMAP[a.id] = a;
  return a;
}

export function bal(a: LedgerAccount): number {
  return a.normal === "CR" ? a.cr - a.dr : a.dr - a.cr;
}

export function held(a: LedgerAccount): number {
  return sum(
    HOLDS.filter((h) => h.acc === a.id && h.status === "Active").map(
      (h) => h.amt
    )
  );
}

export function avail(a: LedgerAccount): number {
  return bal(a) - held(a);
}

function post(
  type: string,
  ref: string,
  lines: Array<{ acc: LedgerAccount; dir: NormalBalance; amt: number }>,
  at: number,
  actor: string,
  reverses?: string | null
): JournalEntry {
  const dr = sum(lines.filter((l) => l.dir === "DR").map((l) => l.amt));
  const cr = sum(lines.filter((l) => l.dir === "CR").map((l) => l.amt));
  if (
    dr !== cr ||
    lines.some((l) => !(l.amt > 0) || !Number.isInteger(l.amt))
  ) {
    throw new Error("UNBALANCED_JOURNAL");
  }
  lines.forEach((l) => {
    const a = l.acc;
    const after = bal(a) + (a.normal === l.dir ? l.amt : -l.amt);
    if (
      (a.type === "USER_WALLET" || a.type === "MERCHANT") &&
      after < 0
    ) {
      throw new Error("INSUFFICIENT_FUNDS");
    }
  });
  lines.forEach((l) => {
    if (l.dir === "DR") l.acc.dr += l.amt;
    else l.acc.cr += l.amt;
  });
  const j: JournalEntry = {
    id: `JE-${200001 + JOURNALS.length}`,
    type,
    ref,
    at,
    actor,
    reverses: reverses || null,
    lines: lines.map((l) => ({ acc: l.acc.id, dir: l.dir, amt: l.amt })),
  };
  JOURNALS.push(j);
  JMAP[j.id] = j;
  return j;
}

export const CLEAR = mkAcc("1200", "Gateway clearing", "GATEWAY_CLEARING", "DR");
export const BANK = mkAcc("1000", "Bank, settlement account", "BANK", "DR");
export const GWFEE = mkAcc("5100", "Gateway fees", "EXPENSE", "DR");
export const ADJ = mkAcc("5900", "Adjustments", "ADJUSTMENT", "DR");
export const FEE = mkAcc("4100", "Fee income (MDR)", "FEE_INCOME", "CR");
export const SUSP = mkAcc("2900", "Suspense", "SUSPENSE", "CR");

/* ---------- Sample Data Constants ---------- */
export const TIERS: Record<TierKey, TierConfig> = {
  FULL: {
    name: "Full KYC",
    cap: 20000000,
    load: 20000000,
    p2p: 5000000,
    count: 20,
    p2pAllowed: true,
  },
  BASIC: {
    name: "Basic",
    cap: 1000000,
    load: 1000000,
    p2p: 0,
    count: 10,
    p2pAllowed: false,
  },
};

export const STAFF: StaffMember[] = [
  { id: "s1", name: "Neha Iyer", role: "Ops supervisor" },
  { id: "s2", name: "Arvind Rao", role: "Ops agent" },
  { id: "s3", name: "Fatima Sheikh", role: "Finance analyst" },
  { id: "s4", name: "Joel Dsouza", role: "Risk analyst" },
];

export const ME = STAFF[0];

export function staffName(id?: string | null): string {
  if (!id) return "";
  return STAFF.find((s) => s.id === id)?.name || id;
}

const FIRSTN = [
  "Aditi",
  "Karan",
  "Neha",
  "Vivek",
  "Pooja",
  "Imran",
  "Sana",
  "Rajesh",
  "Lakshmi",
  "Farhan",
  "Divya",
  "Suresh",
  "Anjali",
  "Deepak",
  "Kavya",
  "Manish",
  "Ritu",
  "Abhishek",
  "Nandini",
  "Gaurav",
  "Shalini",
  "Varun",
  "Ishita",
  "Tarun",
  "Swati",
  "Nikhil",
  "Bhavna",
  "Sameer",
  "Prerna",
  "Joseph",
  "Meghna",
  "Aakash",
] as const;

const LASTN = [
  "Kapoor",
  "Reddy",
  "Banerjee",
  "Kulkarni",
  "Fernandes",
  "Khan",
  "Chatterjee",
  "Pillai",
  "Malhotra",
  "Desai",
  "Bhatt",
  "Gill",
  "Saxena",
  "Thomas",
  "Hegde",
  "Mukherjee",
  "Ahuja",
  "Menon",
] as const;

export const USERS: OpsUser[] = [];
export const UMAP: Record<string, OpsUser> = {};

function mkUser(name: string, tier: TierKey): OpsUser {
  const idx = USERS.length;
  const mobile = "9" + String(Math.floor(rnd() * 1e9)).padStart(9, "0");
  const since = 2022 + Math.floor(rnd() * 4);
  const id = `U${5001 + idx}`;
  const u: OpsUser = {
    id,
    name,
    first: name.split(" ")[0],
    mobile,
    tier,
    kyc: tier === "FULL" ? "Approved" : "Not started",
    since,
    email: `${name.toLowerCase().replace(" ", ".")}@mail.example`,
    acc: mkAcc(`2${100 + idx}`, `Wallet · ${name}`, "USER_WALLET", "CR", id),
  };
  USERS.push(u);
  UMAP[u.id] = u;
  return u;
}

export const ROHAN = mkUser("Rohan Sharma", "FULL");
for (let i = 0; i < 39; i++) {
  mkUser(`${pick(FIRSTN)} ${pick(LASTN)}`, i < 33 ? "FULL" : "BASIC");
}

const MERCHANT_DEFS: Array<[string, string, number]> = [
  ["Campus Canteen", "Food", 0],
  ["BookNook Stationers", "Stationery", 0],
  ["Metro Mart", "Grocery", 150],
  ["QuickCab Rides", "Mobility", 100],
  ["Kettle & Cup Café", "Food", 0],
  ["PixelPlay Arcade", "Gaming", 200],
];

export const MERCHANTS: OpsMerchant[] = MERCHANT_DEFS.map(
  ([name, cat, mdr], i) => {
    const id = `M${701 + i}`;
    return {
      id,
      name,
      cat,
      mdr,
      qr: `pl://pay/${id}`,
      fixed: null,
      acc: mkAcc(`22${i}`, `Merchant · ${name}`, "MERCHANT", "CR", id),
    };
  }
);

export const MMAP: Record<string, OpsMerchant> = {};
MERCHANTS.forEach((m) => {
  MMAP[m.id] = m;
});

export function accName(id: string): string {
  const a = ACCMAP[id];
  if (!a) return id;
  if (a.type === "USER_WALLET" && a.owner && UMAP[a.owner]) {
    return UMAP[a.owner].name;
  }
  if (a.type === "MERCHANT" && a.owner && MMAP[a.owner]) {
    return MMAP[a.owner].name;
  }
  return a.name;
}

export const TXNS: OpsTransaction[] = [];
export const TMAP: Record<string, OpsTransaction> = {};
export const WEBHOOKS: Array<{
  evt: string;
  txn: string;
  type: string;
  sig: boolean;
  at: number;
  dup: number;
}> = [];
export const CASES: FraudCase[] = [];
export const KYCS: KycSubmission[] = [];
export const ADJS: AdjustmentItem[] = [];
export const RECON: ReconState = {
  lines: [],
  exceptions: [],
  ran: 0,
  day: "",
};

function mkTxn(
  o: Partial<OpsTransaction> & {
    type: TxnType;
    fromAcc: string;
    toAcc: string;
    amount: number;
    at: number;
  }
): OpsTransaction {
  const t: OpsTransaction = {
    id: `TXN${90000001 + TXNS.length}`,
    key: uuid(),
    fee: 0,
    status: "Completed",
    reason: null,
    steps: [],
    note: "",
    ...o,
  };
  TXNS.push(t);
  TMAP[t.id] = t;
  return t;
}

/* ---------- Money Operations & Rules ---------- */
export const RULES: FraudRule[] = [
  { code: "VELOCITY", desc: "More than 5 transfers in 10 minutes", weight: 30, on: true },
  {
    code: "AMOUNT_SPIKE",
    desc: "Amount above 5× the sender's 30-day average",
    weight: 35,
    on: true,
  },
  {
    code: "NEW_PAYEE_HIGH",
    desc: "First transfer to this payee and amount over ₹10,000",
    weight: 40,
    on: true,
  },
  {
    code: "NEW_DEVICE",
    desc: "Device first seen in last 24 h and amount over ₹5,000",
    weight: 25,
    on: true,
  },
  {
    code: "GEO_MISMATCH",
    desc: "Location differs from last login by over 500 km",
    weight: 20,
    on: true,
  },
  {
    code: "MULE_PATTERN",
    desc: "Receiver is a new account with 5+ distinct senders today",
    weight: 30,
    on: true,
  },
];

export const TH = { review: 60, block: 90 };

export const REASON: Record<string, string> = {
  INSUFFICIENT_FUNDS: "Insufficient balance",
  LIMIT_EXCEEDED: "Daily limit exceeded",
  KYC_REQUIRED: "Full KYC needed to send money",
  RECEIVER_CAP_EXCEEDED: "Receiver's balance cap reached",
  BLOCKED_BY_RISK: "Blocked by fraud rules",
  REJECTED_BY_RISK: "Rejected after review",
  GATEWAY_FAILED: "Payment failed at the gateway",
  INVALID_AMOUNT: "Invalid amount",
  LOAD_LIMIT: "Monthly load limit reached",
};

export function outgoing(u: OpsUser, mins: number): OpsTransaction[] {
  return TXNS.filter(
    (t) =>
      t.fromAcc === u.acc.id &&
      t.status === "Completed" &&
      t.at <= mins &&
      (t.type === "P2P" || t.type === "Merchant")
  );
}

function score(
  u: OpsUser,
  toAcc: string,
  amt: number,
  at: number
): { score: number; hits: FraudRuleHit[] } {
  const hits: FraudRule[] = [];
  const R = (c: string) => RULES.find((r) => r.code === c && r.on);

  const recent = TXNS.filter(
    (t) =>
      t.fromAcc === u.acc.id &&
      t.type === "P2P" &&
      t.at >= at &&
      t.at <= at + 10
  ).length;
  const rVel = R("VELOCITY");
  if (rVel && recent >= 5) hits.push(rVel);

  const avg = mean(outgoing(u, 43200).map((t) => t.amount));
  const rSpike = R("AMOUNT_SPIKE");
  if (rSpike && avg && amt > avg * 5) hits.push(rSpike);

  const isNew = !TXNS.some(
    (t) =>
      t.fromAcc === u.acc.id &&
      t.toAcc === toAcc &&
      t.status === "Completed"
  );
  const rNew = R("NEW_PAYEE_HIGH");
  if (rNew && isNew && amt > 1000000) hits.push(rNew);

  return {
    score: sum(hits.map((h) => h.weight)),
    hits: hits.map((h) => ({ code: h.code, desc: h.desc, weight: h.weight })),
  };
}

function sentToday(u: OpsUser): number {
  return sum(
    TXNS.filter(
      (t) =>
        t.fromAcc === u.acc.id &&
        t.type === "P2P" &&
        ["Completed", "Under review"].includes(t.status) &&
        t.at < 1440
    ).map((t) => t.amount)
  );
}

function countToday(u: OpsUser): number {
  return TXNS.filter(
    (t) =>
      t.fromAcc === u.acc.id &&
      ["Completed", "Under review"].includes(t.status) &&
      t.at < 1440
  ).length;
}

function checkLimits(
  u: OpsUser,
  toAcc: string,
  amt: number,
  type: "P2P" | "Merchant"
): string | null {
  const T = TIERS[u.tier];
  if (!(amt > 0)) return "INVALID_AMOUNT";
  if (type === "P2P" && !T.p2pAllowed) return "KYC_REQUIRED";
  if (avail(u.acc) < amt) return "INSUFFICIENT_FUNDS";
  if (type === "P2P" && sentToday(u) + amt > T.p2p) return "LIMIT_EXCEEDED";
  if (countToday(u) >= T.count) return "LIMIT_EXCEEDED";
  const to = ACCMAP[toAcc];
  if (
    to.type === "USER_WALLET" &&
    to.owner &&
    bal(to) + amt > TIERS[UMAP[to.owner].tier].cap
  ) {
    return "RECEIVER_CAP_EXCEEDED";
  }
  return null;
}

function transferLines(
  t: OpsTransaction
): Array<{ acc: LedgerAccount; dir: NormalBalance; amt: number }> {
  if (t.type === "Merchant") {
    const net = t.amount - t.fee;
    const L: Array<{ acc: LedgerAccount; dir: NormalBalance; amt: number }> = [
      { acc: ACCMAP[t.fromAcc], dir: "DR", amt: t.amount },
      { acc: ACCMAP[t.toAcc], dir: "CR", amt: net },
    ];
    if (t.fee) L.push({ acc: FEE, dir: "CR", amt: t.fee });
    return L;
  }
  return [
    { acc: ACCMAP[t.fromAcc], dir: "DR", amt: t.amount },
    { acc: ACCMAP[t.toAcc], dir: "CR", amt: t.amount },
  ];
}

function newTransfer(
  u: OpsUser,
  toAcc: string,
  amt: number,
  type: "P2P" | "Merchant",
  at: number,
  note?: string,
  key?: string
): OpsTransaction {
  const ownerId = ACCMAP[toAcc].owner;
  const m = type === "Merchant" && ownerId ? MMAP[ownerId] : null;
  return mkTxn({
    type,
    fromAcc: u.acc.id,
    toAcc,
    amount: amt,
    fee: m ? Math.round((amt * m.mdr) / 10000) : 0,
    at,
    note: note || "",
    key: key || uuid(),
    status: "Initiated",
    steps: [],
  });
}

const SAGA = [
  "Validate request and limits",
  "Place hold on funds",
  "Fraud check",
  "Post journal to ledger",
  "Capture hold and complete",
] as const;

function relHold(t: OpsTransaction, s: "Captured" | "Released"): void {
  const h = HOLDS.find((x) => x.id === t.hold);
  if (h && h.status === "Active") h.status = s;
}

function sagaStep(t: OpsTransaction, i: number): "next" | "stop" {
  const ownerId = ACCMAP[t.fromAcc].owner!;
  const u = UMAP[ownerId];
  const st = (ok: "done" | "fail" | "held", d: string) => {
    t.steps.push({ n: SAGA[i], ok, d, at: t.at });
  };

  if (i === 0) {
    const e = checkLimits(
      u,
      t.toAcc,
      t.amount,
      t.type === "Merchant" ? "Merchant" : "P2P"
    );
    if (e) {
      t.status = "Failed";
      t.reason = e;
      st("fail", REASON[e]);
      return "stop";
    }
    st("done", "Idempotency key accepted, limits OK");
    return "next";
  }

  if (i === 1) {
    const h: HoldRecord = {
      id: rid("HLD-", 8),
      acc: t.fromAcc,
      amt: t.amount,
      status: "Active",
      txn: t.id,
      at: t.at,
    };
    HOLDS.push(h);
    t.hold = h.id;
    t.status = "Held";
    st("done", `${inr(t.amount)} reserved, expires in 15 min`);
    return "next";
  }

  if (i === 2) {
    const s = score(u, t.toAcc, t.amount, t.at);
    t.score = s.score;
    t.hits = s.hits;
    if (s.score >= TH.block) {
      relHold(t, "Released");
      t.status = "Failed";
      t.reason = "BLOCKED_BY_RISK";
      st("fail", `Score ${s.score}: blocked`);
      return "stop";
    }
    if (s.score >= TH.review) {
      t.status = "Under review";
      st("held", `Score ${s.score}: held for review`);
      CASES.push({
        id: rid("CASE-", 6),
        txn: t.id,
        score: s.score,
        hits: s.hits,
        status: "Open",
        at: t.at,
        assignee: null,
      });
      return "stop";
    }
    st("done", `Score ${s.score} (review at ${TH.review})`);
    return "next";
  }

  if (i === 3) {
    try {
      const j = post(
        t.type === "Merchant" ? "MERCHANT_PAYMENT" : "P2P_TRANSFER",
        t.id,
        transferLines(t),
        t.at,
        u.id
      );
      t.journal = j.id;
      st("done", `${j.id}: debits = credits = ${inr(t.amount)}`);
      return "next";
    } catch (e) {
      relHold(t, "Released");
      t.status = "Failed";
      t.reason = e instanceof Error ? e.message : "UNKNOWN_ERROR";
      st("fail", "Compensated: hold released");
      return "stop";
    }
  }

  if (i === 4) {
    relHold(t, "Captured");
    t.status = "Completed";
    st("done", "Both parties notified");
    return "stop";
  }

  return "stop";
}

function runSync(t: OpsTransaction, from = 0): OpsTransaction {
  for (let i = from; i < SAGA.length; i++) {
    if (sagaStep(t, i) === "stop") break;
  }
  return t;
}

function topup(u: OpsUser, amt: number, at: number): OpsTransaction {
  const gw = {
    order: rid("order_", 14),
    pay: rid("pay_", 14),
    evt: rid("evt_", 14),
  };
  const t = mkTxn({
    type: "Top-up",
    fromAcc: CLEAR.id,
    toAcc: u.acc.id,
    amount: amt,
    at,
    status: "Completed",
    gw,
  });
  const j = post(
    "TOPUP",
    t.id,
    [
      { acc: CLEAR, dir: "DR", amt },
      { acc: u.acc, dir: "CR", amt },
    ],
    at,
    "gateway-webhook"
  );
  t.journal = j.id;
  WEBHOOKS.push({
    evt: gw.evt,
    txn: t.id,
    type: "payment.captured",
    sig: true,
    at,
    dup: 0,
  });
  t.steps = [
    { n: "Payment intent created", ok: "done", d: gw.order },
    { n: "Gateway captured payment", ok: "done", d: gw.pay },
    { n: "Webhook verified", ok: "done", d: `${gw.evt}, signature OK` },
    { n: "Wallet credited", ok: "done", d: j.id },
  ];
  return t;
}

function refund(orig: OpsTransaction, at: number, amtIn?: number): OpsTransaction {
  const m = MMAP[ACCMAP[orig.toAcc].owner!];
  const amt = amtIn || orig.amount - orig.fee;
  const t = mkTxn({
    type: "Refund",
    fromAcc: orig.toAcc,
    toAcc: orig.fromAcc,
    amount: amt,
    at,
    refOf: orig.id,
    note: `Refund from ${m.name}`,
  });
  try {
    const j = post(
      "MERCHANT_REFUND",
      t.id,
      [
        { acc: m.acc, dir: "DR", amt },
        { acc: ACCMAP[orig.fromAcc], dir: "CR", amt },
      ],
      at,
      m.id
    );
    t.journal = j.id;
    orig.refunded = t.id;
    t.steps = [
      { n: "Refund requested by merchant", ok: "done", d: orig.id },
      { n: "Journal posted", ok: "done", d: j.id },
    ];
  } catch {
    t.status = "Failed";
    t.reason = "INSUFFICIENT_FUNDS";
  }
  return t;
}

function settle(day: number, at: number): void {
  const tops = TXNS.filter(
    (t) =>
      t.type === "Top-up" &&
      t.status === "Completed" &&
      Math.floor(t.at / 1440) === day
  );
  const g = sum(tops.map((t) => t.amount));
  if (!g) return;
  const f = Math.round(g * 0.02);
  const t = mkTxn({
    type: "Settlement",
    fromAcc: CLEAR.id,
    toAcc: BANK.id,
    amount: g,
    fee: f,
    at,
    note: `Gateway settlement for ${dayLab(day)}`,
  });
  const j = post(
    "GATEWAY_SETTLEMENT",
    t.id,
    [
      { acc: BANK, dir: "DR", amt: g - f },
      { acc: GWFEE, dir: "DR", amt: f },
      { acc: CLEAR, dir: "CR", amt: g },
    ],
    at,
    "recon-service"
  );
  t.journal = j.id;

  if (day === 1) {
    tops.forEach((x) =>
      RECON.lines.push({
        id: rid("SR-", 6),
        pay: x.gw!.pay,
        amt: x.amount,
        fee: Math.round(x.amount * 0.02),
        txn: x.id,
        match: "Matched",
      })
    );
    const a = RECON.lines[2];
    const b = RECON.lines[5];
    const miss = tops[tops.length - 1];
    const u = USERS[7];

    if (a) {
      a.match = "Amount mismatch";
      a.gwAmt = a.amt - 100;
    }
    if (b) {
      RECON.lines.push({ ...b, id: rid("SR-", 6), match: "Duplicate" });
    }
    RECON.lines.push({
      id: rid("SR-", 6),
      pay: rid("pay_", 14),
      amt: 150000,
      fee: 3000,
      txn: null,
      match: "Missing in ledger",
      user: u.id,
    });
    const missLine = RECON.lines.find((l) => l.txn === miss.id);
    if (missLine) missLine.match = "Missing in gateway";

    RECON.lines
      .filter((l) => l.match !== "Matched")
      .forEach((l) =>
        RECON.exceptions.push({
          id: rid("RX-", 5),
          line: l.id,
          type: l.match,
          pay: l.pay,
          amt: l.amt,
          status: "Open",
          note: "",
          detail:
            l.match === "Amount mismatch"
              ? `Gateway ${inr(l.gwAmt ?? 0)}, ledger ${inr(l.amt)}`
              : l.match === "Duplicate"
                ? "Same payment id appears twice in the file"
                : l.match === "Missing in ledger"
                  ? `Gateway captured payment for ${UMAP[l.user!].name}; no webhook received, wallet not credited`
                  : "Top-up in ledger, not in file; likely next settlement cycle",
        })
      );
    RECON.ran = at;
    RECON.day = dayLab(1);
  }
}

/* ---------- History & Live Ops Seed (runs once on module load) ---------- */
(function generate() {
  USERS.forEach((u) =>
    topup(
      u,
      (5 + Math.floor(rnd() * 26)) * 100000,
      14 * 1440 + 200 + Math.floor(rnd() * 600)
    )
  );
  [13, 9, 5, 2].forEach((d) => topup(ROHAN, 2000000, d * 1440 + 300));

  type Ev =
    | { k: "top"; at: number; u: OpsUser; amt: number }
    | { k: "p2p"; at: number; u: OpsUser; amt: number }
    | { k: "mer"; at: number; u: OpsUser; amt: number }
    | { k: "ref"; at: number }
    | { k: "set"; at: number; day: number };

  const ev: Ev[] = [{ k: "set", at: 14 * 1440 - 600, day: 14 }];
  const full = USERS.filter((u) => u.tier === "FULL");

  for (let d = 13; d >= 0; d--) {
    const base = d * 1440;
    const span =
      d === 0 ? ENGINE_NOW.getHours() * 60 + ENGINE_NOW.getMinutes() : 1440;
    const A = () =>
      base + Math.floor(rnd() * Math.max(30, span - 20)) + (d === 0 ? 5 : 0);

    for (let k = 0; k < 9; k++) {
      ev.push({
        k: "top",
        at: A(),
        u: pick(USERS),
        amt: (5 + Math.floor(rnd() * 96)) * 10000,
      });
    }
    for (let k = 0; k < 13; k++) {
      ev.push({
        k: "p2p",
        at: A(),
        u: k === 0 ? ROHAN : pick(full),
        amt: (1 + Math.floor(rnd() * 40)) * 10000 + (rnd() < 0.4 ? 5000 : 0),
      });
    }
    for (let k = 0; k < 18; k++) {
      ev.push({
        k: "mer",
        at: A(),
        u: k < 2 ? ROHAN : pick(USERS),
        amt: (4 + Math.floor(rnd() * 120)) * 2500,
      });
    }
    ev.push({ k: "ref", at: A() });
    if (d > 0) ev.push({ k: "set", at: base - 600, day: d });
  }

  ev
    .filter((e) => e.at > 0)
    .sort((a, b) => b.at - a.at)
    .forEach((e) => {
      if (e.k === "top") {
        topup(e.u, e.amt, e.at);
      } else if (e.k === "p2p") {
        let v = pick(full);
        if (v === e.u) v = full[0] === e.u ? full[1] : full[0];
        if (e.u === ROHAN && rnd() < 0.7) {
          v = full[1 + Math.floor(rnd() * 5)];
        }
        runSync(
          newTransfer(
            e.u,
            v.acc.id,
            e.amt,
            "P2P",
            e.at,
            pick([
              "Dinner split",
              "Rent share",
              "Movie tickets",
              "Books",
              "Trip fund",
              "Thanks!",
              "",
            ])
          )
        );
      } else if (e.k === "mer") {
        runSync(newTransfer(e.u, pick(MERCHANTS).acc.id, e.amt, "Merchant", e.at));
      } else if (e.k === "ref") {
        const c = TXNS.filter(
          (t) =>
            t.type === "Merchant" &&
            t.status === "Completed" &&
            t.at > e.at &&
            !t.refunded
        );
        if (c.length) refund(pick(c), e.at);
      } else if (e.k === "set") {
        settle(e.day, e.at);
      }
    });

  HOLDS.forEach((h) => {
    if (h.status === "Active") h.status = "Captured";
  });
})();

(function seedOps() {
  const rich = USERS.filter(
    (u) => u.tier === "FULL" && u !== ROHAN && avail(u.acc) > 2500000
  ).slice(0, 3);

  rich.forEach((u, i) => {
    const v = USERS[30 + i];
    const t = newTransfer(
      u,
      v.acc.id,
      [1850000, 2400000, 1275000][i],
      "P2P",
      [42, 96, 180][i],
      "Urgent"
    );
    if (sagaStep(t, 0) !== "next" || sagaStep(t, 1) !== "next") return;
    t.status = "Under review";
    t.score = 75;
    t.hits = [RULES[1], RULES[2]].map((h) => ({
      code: h.code,
      desc: h.desc,
      weight: h.weight,
    }));
    t.steps.push({ n: SAGA[2], ok: "held", d: "Score 75: held for review" });
    CASES.push({
      id: rid("CASE-", 6),
      txn: t.id,
      score: 75,
      hits: t.hits,
      status: "Open",
      at: t.at,
    });
  });

  const decided = TXNS.filter(
    (t) => t.type === "P2P" && t.status === "Completed"
  ).slice(-40, -38);
  decided.forEach((t, i) =>
    CASES.push({
      id: rid("CASE-", 6),
      txn: t.id,
      score: 65,
      hits: [
        { code: "AMOUNT_SPIKE", desc: RULES[1].desc, weight: 35 },
        { code: "GEO_MISMATCH", desc: RULES[4].desc, weight: 20 },
        { code: "NEW_DEVICE", desc: RULES[3].desc, weight: 25 },
      ].slice(0, 2 + i),
      status: "Released",
      at: t.at,
      by: "s4",
      decidedAt: t.at - 12,
    })
  );

  USERS.filter((u) => u.tier === "BASIC").forEach((u, i) => {
    const st = i < 3 ? "Submitted" : "Recommended";
    const maker = i === 3 ? "s1" : i > 3 ? "s2" : null;
    u.kyc = st;
    KYCS.push({
      id: rid("KYC-", 6),
      user: u.id,
      status: st,
      at: 60 + i * 170,
      docs: [
        ["Aadhaar", `XXXX XXXX  ${String(1000 + Math.floor(rnd() * 8999))}`],
        ["PAN", `XXXXX${String(1000 + Math.floor(rnd() * 8999))}K`],
        ["Selfie", "Liveness check passed"],
      ],
      maker,
      rec: maker ? "Approve" : null,
      makerNote: maker ? "Documents clear, name matches PAN." : "",
    });
  });

  ADJS.push({
    id: rid("ADJ-", 5),
    acc: USERS[11].acc.id,
    dir: "CR",
    amt: 25000,
    reason: "Goodwill credit: duplicate SMS fee complaint (ticket SIQ-10412)",
    maker: "s2",
    status: "Pending",
    at: 75,
  });
  ADJS.push({
    id: rid("ADJ-", 5),
    acc: USERS[4].acc.id,
    dir: "CR",
    amt: 50000,
    reason: "Cashback promo correction",
    maker: "s3",
    checker: "s1",
    status: "Approved",
    at: 2900,
  });
  const ap = ADJS[1];
  const j = post(
    "ADJUSTMENT",
    ap.id,
    [
      { acc: ADJ, dir: "DR", amt: ap.amt },
      { acc: ACCMAP[ap.acc], dir: "CR", amt: ap.amt },
    ],
    ap.at,
    "s1"
  );
  ap.journal = j.id;
})();

/* ---------- Operations Actions (return toast message) ---------- */
export function imbalance(): number {
  return sum(ACC.map((a) => a.dr)) - sum(ACC.map((a) => a.cr));
}

export function recommendKyc(
  kycId: string,
  decision: "Approve" | "Reject"
): string {
  const k = KYCS.find((x) => x.id === kycId);
  if (!k) return "Submission not found.";
  k.status = "Recommended";
  k.maker = ME.id;
  k.rec = decision;
  k.makerNote = "Reviewed in prototype.";
  return "Recommendation saved. A different supervisor must now decide.";
}

export function decideKyc(
  kycId: string,
  decision: "Approved" | "Rejected"
): string {
  const k = KYCS.find((x) => x.id === kycId);
  if (!k) return "Submission not found.";
  if (k.maker === ME.id) {
    return "Maker-checker: you cannot decide your own recommendation.";
  }
  k.status = decision;
  k.checker = ME.id;
  const u = UMAP[k.user];
  u.kyc = k.status;
  if (k.status === "Approved") u.tier = "FULL";
  return k.status === "Approved"
    ? `${u.name} upgraded to Full KYC. Customer notified.`
    : "Rejected. Customer can resubmit.";
}

export function releaseFraudCase(caseId: string): string {
  const c = CASES.find((x) => x.id === caseId);
  if (!c) return "Case not found.";
  const t = TMAP[c.txn];
  t.status = "Held";
  t.steps.push({ n: "Released by risk analyst", ok: "done", d: ME.name });
  const updatedTxn = runSync(t, 3);
  const completed: boolean = (updatedTxn.status as TxnStatus) === "Completed";
  c.status = completed ? "Released" : "Rejected";
  c.by = ME.id;
  c.decidedAt = 0;
  return completed
    ? `Released. ${updatedTxn.journal} posted and hold captured.`
    : `Could not complete: ${REASON[updatedTxn.reason || ""] || updatedTxn.reason}`;
}

export function rejectFraudCase(caseId: string): string {
  const c = CASES.find((x) => x.id === caseId);
  if (!c) return "Case not found.";
  const t = TMAP[c.txn];
  relHold(t, "Released");
  t.status = "Failed";
  t.reason = "REJECTED_BY_RISK";
  t.steps.push({
    n: "Rejected by risk analyst",
    ok: "fail",
    d: "Hold released to sender",
  });
  c.status = "Rejected";
  c.by = ME.id;
  c.decidedAt = 0;
  return "Rejected. Hold released back to the sender; no journal posted.";
}

export function escalateFraudCase(caseId: string): string {
  const c = CASES.find((x) => x.id === caseId);
  if (!c) return "Case not found.";
  c.status = "Escalated";
  c.by = ME.id;
  c.decidedAt = 0;
  return "Escalated to the risk lead. Funds stay on hold.";
}

export function runReconciliationAgain(): string {
  RECON.ran = 0;
  const m = RECON.lines.filter((l) => l.match === "Matched").length;
  const openEx = RECON.exceptions.filter((e) => e.status === "Open").length;
  return `Reconciliation re-run: ${m} of ${RECON.lines.length} lines matched, ${openEx} open exceptions.`;
}

export function resolveReconException(exId: string): string {
  const x = RECON.exceptions.find((e) => e.id === exId);
  if (!x) return "Exception not found.";
  x.status = "Resolved";
  x.note =
    x.type === "Missing in gateway"
      ? "Expected in next settlement file"
      : x.type === "Duplicate"
        ? "Duplicate line ignored; raised with gateway"
        : "Gateway fee rounding; logged with gateway";
  return "Exception resolved with a note.";
}

export function createAdjustmentFromRecon(exId: string): string {
  const x = RECON.exceptions.find((e) => e.id === exId);
  if (!x) return "Exception not found.";
  const l = RECON.lines.find((y) => y.id === x.line);
  if (!l || !l.user) return "Matching user not found.";
  const a: AdjustmentItem = {
    id: rid("ADJ-", 5),
    acc: UMAP[l.user].acc.id,
    dir: "CR",
    amt: x.amt,
    reason: `Recon ${x.id}: gateway ${x.pay} captured but wallet not credited`,
    maker: ME.id,
    status: "Pending",
    at: 0,
  };
  ADJS.push(a);
  x.status = "Resolved";
  x.note = `Adjustment ${a.id} raised, awaiting second approver`;
  return `Adjustment ${a.id} raised. Someone else must approve it.`;
}

export function approveAdjustment(adjId: string): string {
  const a = ADJS.find((x) => x.id === adjId);
  if (!a) return "Adjustment not found.";
  if (a.maker === ME.id) {
    return "Two-person rule: you cannot approve your own adjustment.";
  }
  const acc = ACCMAP[a.acc];
  try {
    const j = post(
      "ADJUSTMENT",
      a.id,
      a.dir === "CR"
        ? [
            { acc: ADJ, dir: "DR", amt: a.amt },
            { acc, dir: "CR", amt: a.amt },
          ]
        : [
            { acc, dir: "DR", amt: a.amt },
            { acc: ADJ, dir: "CR", amt: a.amt },
          ],
      0,
      ME.id
    );
    a.journal = j.id;
    a.status = "Approved";
    a.checker = ME.id;
    return `Approved. ${j.id} posted.`;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "UNKNOWN_ERROR";
    return `Cannot post: ${REASON[msg] || msg}`;
  }
}

export function rejectAdjustment(adjId: string): string {
  const a = ADJS.find((x) => x.id === adjId);
  if (!a) return "Adjustment not found.";
  a.status = "Rejected";
  a.checker = ME.id;
  return "Adjustment rejected. Nothing posted.";
}

export function raiseAdjustment(
  userId: string,
  dir: NormalBalance,
  amtPaise: number,
  reason: string
): string {
  if (!(amtPaise > 0) || !reason.trim()) {
    return "Add an amount and a reason.";
  }
  const u = UMAP[userId];
  if (!u) return "Customer wallet not found.";
  ADJS.push({
    id: rid("ADJ-", 5),
    acc: u.acc.id,
    dir,
    amt: amtPaise,
    reason: reason.trim(),
    maker: ME.id,
    status: "Pending",
    at: 0,
  });
  return "Submitted. Another approver must approve it.";
}

export function updateThreshold(
  field: "review" | "block",
  value: number
): void {
  if (value > 0) TH[field] = value;
}

export function updateRuleWeight(code: string, value: number): void {
  const r = RULES.find((x) => x.code === code);
  if (r && value >= 0) r.weight = value;
}

export function toggleRuleEnabled(code: string, enabled: boolean): string {
  const r = RULES.find((x) => x.code === code);
  if (!r) return "Rule not found.";
  r.on = enabled;
  return `${code} ${enabled ? "enabled" : "disabled"}. Logged.`;
}
