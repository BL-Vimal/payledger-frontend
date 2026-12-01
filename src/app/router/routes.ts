export const ROUTES = {
  ROOT: "/",

  AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
  },

  CUSTOMER: {
    WALLET: "/wallet",
    ADD_MONEY: "/wallet/add",
    SEND_MONEY: "/wallet/send",
    TRANSACTIONS: "/transactions",
    STATEMENTS: "/statements",
    PROFILE: "/profile",
  },

  OPERATIONS: {
    DASHBOARD: "/ops/dashboard",
    TRANSACTIONS: "/ops/transactions",
    KYC: "/ops/kyc",
    FRAUD: "/ops/fraud",
    RECONCILIATION: "/ops/reconciliation",
    LEDGER: "/ops/ledger",
    ADJUSTMENTS: "/ops/adjustments",
    SETTINGS: "/ops/settings",
  },
} as const;