import { createBrowserRouter, Navigate } from "react-router-dom";
 feature/Wallet_Home_Page
import WalletPage from "../../features/wallet/pages/WalletPage";
import CustomerLayout from "../../layouts/CustomerLayout/CustomerLayout";
import { ROUTES } from "./routes";
=======
import { ROUTES } from "./routes";

import ProtectedRoute from "./guards/ProtectedRoute";
import RoleGuard from "./guards/RoleGuard";

import CustomerLayout from "../../layouts/CustomerLayout/CustomerLayout";
import OperationsLayout from "../../layouts/OperationsLayout/OperationsLayout";

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold">404</h1>
        <p className="mt-2">Page not found</p>
      </div>
    </div>
  );
}
 dev

export const router = createBrowserRouter([
  {
    path: ROUTES.ROOT,
feature/Wallet_Home_Page
    element: <Navigate to={ROUTES.CUSTOMER.WALLET} replace />,
  },
  {
    element: <CustomerLayout />,
    children: [
      {
        path: ROUTES.CUSTOMER.WALLET,
        element: <WalletPage />,
      },
    ],
=======
    element: <Navigate to={ROUTES.AUTH.LOGIN} replace />,
  },

  // Public routes
  {
    path: ROUTES.AUTH.LOGIN,
    element: <PlaceholderPage title="Login" />,
  },
  {
    path: ROUTES.AUTH.REGISTER,
    element: <PlaceholderPage title="Register" />,
  },

  // Customer routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RoleGuard allowedRole="CUSTOMER" />,
        children: [
          {
            element: <CustomerLayout />,
            children: [
              {
                path: ROUTES.CUSTOMER.WALLET,
                element: <PlaceholderPage title="Wallet" />,
              },
              {
                path: ROUTES.CUSTOMER.TRANSACTIONS,
                element: <PlaceholderPage title="Customer Transactions" />,
              },
              {
                path: ROUTES.CUSTOMER.STATEMENTS,
                element: <PlaceholderPage title="Statements" />,
              },
              {
                path: ROUTES.CUSTOMER.PROFILE,
                element: <PlaceholderPage title="Profile" />,
              },
            ],
          },
        ],
      },
    ],
  },

  // Operations routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RoleGuard allowedRole="OPERATIONS" />,
        children: [
          {
            element: <OperationsLayout />,
            children: [
              {
                path: ROUTES.OPERATIONS.DASHBOARD,
                element: <PlaceholderPage title="Operations Dashboard" />,
              },
              {
                path: ROUTES.OPERATIONS.TRANSACTIONS,
                element: <PlaceholderPage title="Operations Transactions" />,
              },
              {
                path: ROUTES.OPERATIONS.KYC,
                element: <PlaceholderPage title="KYC Management" />,
              },
              {
                path: ROUTES.OPERATIONS.FRAUD,
                element: <PlaceholderPage title="Fraud Management" />,
              },
              {
                path: ROUTES.OPERATIONS.RECONCILIATION,
                element: <PlaceholderPage title="Reconciliation" />,
              },
              {
                path: ROUTES.OPERATIONS.LEDGER,
                element: <PlaceholderPage title="Ledger" />,
              },
              {
                path: ROUTES.OPERATIONS.ADJUSTMENTS,
                element: <PlaceholderPage title="Adjustments" />,
              },
              {
                path: ROUTES.OPERATIONS.SETTINGS,
                element: <PlaceholderPage title="Operations Settings" />,
              },
            ],
          },
        ],
      },
    ],
  },

  // Catch-all route
  {
    path: "*",
    element: <NotFoundPage />,
 dev
  },
]);
