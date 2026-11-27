import { Outlet } from "react-router-dom";

function OperationsLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b px-6 py-4">
        <h1 className="text-xl font-semibold">PayLedger Operations</h1>
      </header>

      <div className="flex min-h-[calc(100vh-65px)]">
        <aside className="w-64 border-r p-4">
          <nav>
            <p>Operations Navigation</p>
          </nav>
        </aside>

        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default OperationsLayout;