import { Outlet } from "react-router-dom";

function OperationsLayout() {
  return (
    <div>
      <header>
        <h1>PayLedger Operations</h1>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default OperationsLayout;