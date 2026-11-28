import { NavLink, Outlet } from "react-router-dom";
import { ROUTES } from "../../app/router/routes";

const navigation = [
  { label: "Wallet", path: ROUTES.CUSTOMER.WALLET },
  { label: "Transactions", path: ROUTES.CUSTOMER.TRANSACTIONS },
  { label: "Statements", path: ROUTES.CUSTOMER.STATEMENTS },
  { label: "Profile", path: ROUTES.CUSTOMER.PROFILE },
];

function CustomerLayout() {
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-lg px-4 py-3 text-sm font-medium transition ${
      isActive
        ? "bg-blue-600 text-white"
        : "text-gray-600 hover:bg-gray-100"
    }`;

  return (
    <div className="min-h-screen">
      <header className="border-b px-4 py-4 sm:px-6">
        <h1 className="text-xl font-semibold">PayLedger</h1>
      </header>

      {/* Mobile Navigation */}
      <nav className="flex gap-2 overflow-x-auto border-b p-3 md:hidden">
        {navigation.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={navLinkClass}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex min-h-[calc(100vh-65px)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r p-4 md:block">
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* Page Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default CustomerLayout;