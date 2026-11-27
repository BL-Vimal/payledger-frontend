import { Outlet } from "react-router-dom";

function CustomerLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b px-6 py-4">
        <h1 className="text-xl font-semibold">PayLedger</h1>
      </header>

      <div className="flex min-h-[calc(100vh-65px)]">
        <aside className="w-64 border-r p-4">
          <nav>
            <p>Customer Navigation</p>
          </nav>
        </aside>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default CustomerLayout;