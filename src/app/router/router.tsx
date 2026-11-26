import { createBrowserRouter, Navigate } from "react-router-dom";

import { ROUTES } from "./routes";

import CustomerLayout from "../../layouts/CustomerLayout/CustomerLayout";
import OperationsLayout from "../../layouts/OperationsLayout/OperationsLayout";

import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import WalletPage from "../pages/WalletPage";
import TransactionsPage from "../pages/TransactionsPage";
import StatementsPage from "../pages/StatementsPage";
import ProfilePage from "../pages/ProfilePage";
import NotFoundPage from "../pages/NotFoundPage";

import OperationsDashboardPage from "../pages/OperationsDashboardPage";
import OperationsTransactionsPage from "../pages/OperationsTransactionsPage";

export const router = createBrowserRouter([
  {
    path: ROUTES.AUTH.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.AUTH.REGISTER,
    element: <RegisterPage />,
  },

  {
    path: "/",
    element: <CustomerLayout />,
    children: [
      {
        index: true,
        element: <Navigate to={ROUTES.CUSTOMER.WALLET} replace />,
      },
      {
        path: ROUTES.CUSTOMER.WALLET,
        element: <WalletPage />,
      },
      {
        path: ROUTES.CUSTOMER.TRANSACTIONS,
        element: <TransactionsPage />,
      },
      {
        path: ROUTES.CUSTOMER.STATEMENTS,
        element: <StatementsPage />,
      },
      {
        path: ROUTES.CUSTOMER.PROFILE,
        element: <ProfilePage />,
      },
    ],
  },

  {
    path: "/ops",
    element: <OperationsLayout />,
    children: [
      {
        index: true,
        element: <Navigate to={ROUTES.OPERATIONS.DASHBOARD} replace />,
      },
      {
        path: "dashboard",
        element: <OperationsDashboardPage />,
      },
      {
        path: "transactions",
        element: <OperationsTransactionsPage />,
      },
    ],
  },

  {
    path: "*",
    element: <NotFoundPage />,
  },
]);