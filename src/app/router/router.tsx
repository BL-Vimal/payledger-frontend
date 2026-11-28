import { createBrowserRouter, Navigate } from "react-router-dom";
import WalletPage from "../../features/wallet/pages/WalletPage";
import CustomerLayout from "../../layouts/CustomerLayout/CustomerLayout";
import { ROUTES } from "./routes";

export const router = createBrowserRouter([
  {
    path: ROUTES.ROOT,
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
  },
]);