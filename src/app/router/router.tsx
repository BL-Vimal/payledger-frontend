/* eslint-disable react-refresh/only-export-components */
import { createBrowserRouter, useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import LoginPage from "../../features/auth/pages/LoginPage";
import RegisterPage from "../../features/auth/pages/RegisterPage";
import OpsAdjustmentsPage from "../../features/operations/pages/OpsAdjustmentsPage";
import OpsDashboardPage from "../../features/operations/pages/OpsDashboardPage";
import OpsFraudPage from "../../features/operations/pages/OpsFraudPage";
import OpsKycPage from "../../features/operations/pages/OpsKycPage";
import OpsLedgerPage from "../../features/operations/pages/OpsLedgerPage";
import OpsReconciliationPage from "../../features/operations/pages/OpsReconciliationPage";
import OpsSettingsPage from "../../features/operations/pages/OpsSettingsPage";
import OpsTransactionsPage from "../../features/operations/pages/OpsTransactionsPage";
import AddMoneyPage from "../../features/wallet/pages/AddMoneyPage";
import PayMerchantPage from "../../features/wallet/pages/PayMerchantPage";
import ProfilePage from "../../features/wallet/pages/ProfilePage";
import SendMoneyPage from "../../features/wallet/pages/SendMoneyPage";
import TransactionsPage from "../../features/wallet/pages/TransactionsPage";
import WalletPage from "../../features/wallet/pages/WalletPage";
import CustomerLayout from "../../layouts/CustomerLayout/CustomerLayout";
import OperationsLayout from "../../layouts/OperationsLayout/OperationsLayout";
import { PrivateRoute, RootRedirect } from "./PrivateRoute";
import { ROUTES } from "./routes";

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
    </div>
  );
}

function NotFoundPage() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate(ROUTES.AUTH.LOGIN, { replace: true });
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <div className="text-center">
        <h1 className="m-0 text-4xl font-bold">404</h1>
        <p className="mt-2 mb-0 text-sm" style={{ color: "var(--ink-2)" }}>
          Page not found
        </p>
        {isAuthenticated && (
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-4 rounded-md border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: "var(--line-2)",
              backgroundColor: "var(--surface)",
              color: "var(--ink)",
            }}
          >
            Sign out
          </button>
        )}
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: ROUTES.ROOT,
    element: <RootRedirect />,
  },

  // Public auth routes (accessible to anyone)
  {
    path: ROUTES.AUTH.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.AUTH.REGISTER,
    element: <RegisterPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },

  // Protected Customer routes
  {
    element: <PrivateRoute allowedRoles={["CUSTOMER"]} />,
    children: [
      {
        element: <CustomerLayout />,
        children: [
          {
            path: ROUTES.CUSTOMER.WALLET,
            element: <WalletPage />,
          },
          {
            path: ROUTES.CUSTOMER.ADD_MONEY,
            element: <AddMoneyPage />,
          },
          {
            path: ROUTES.CUSTOMER.SEND_MONEY,
            element: <SendMoneyPage />,
          },
          {
            path: ROUTES.CUSTOMER.PAY_MERCHANT,
            element: <PayMerchantPage />,
          },
          {
            path: ROUTES.CUSTOMER.TRANSACTIONS,
            element: <TransactionsPage />,
          },
          {
            path: ROUTES.CUSTOMER.STATEMENTS,
            element: <PlaceholderPage title="Statements" />,
          },
          {
            path: ROUTES.CUSTOMER.PROFILE,
            element: <ProfilePage />,
          },
        ],
      },
    ],
  },

  // Protected Operations routes
  {
    element: <PrivateRoute allowedRoles={["OPERATIONS"]} />,
    children: [
      {
        element: <OperationsLayout />,
        children: [
          {
            path: ROUTES.OPERATIONS.DASHBOARD,
            element: <OpsDashboardPage />,
          },
          {
            path: ROUTES.OPERATIONS.TRANSACTIONS,
            element: <OpsTransactionsPage />,
          },
          {
            path: ROUTES.OPERATIONS.KYC,
            element: <OpsKycPage />,
          },
          {
            path: ROUTES.OPERATIONS.FRAUD,
            element: <OpsFraudPage />,
          },
          {
            path: ROUTES.OPERATIONS.RECONCILIATION,
            element: <OpsReconciliationPage />,
          },
          {
            path: ROUTES.OPERATIONS.LEDGER,
            element: <OpsLedgerPage />,
          },
          {
            path: ROUTES.OPERATIONS.ADJUSTMENTS,
            element: <OpsAdjustmentsPage />,
          },
          {
            path: ROUTES.OPERATIONS.SETTINGS,
            element: <OpsSettingsPage />,
          },
        ],
      },
    ],
  },

  // Catch-all route
  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
