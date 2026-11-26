import { Outlet } from "react-router-dom";

function CustomerLayout() {
  return (
    <div>
      <header>
        <h1>PayLedger</h1>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default CustomerLayout;