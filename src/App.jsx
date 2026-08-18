import { HashRouter, Routes, Route } from "react-router-dom";
import { StoreProvider } from "./store/StoreContext";
import Gate from "./apps/gate/Gate";
import CustomerApp from "./apps/customer/CustomerApp";
import KDSApp from "./apps/kds/KDSApp";
import WaiterApp from "./apps/waiter/WaiterApp";
import CashierApp from "./apps/cashier/CashierApp";
import ManagerApp from "./apps/manager/ManagerApp";

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Gate />} />
          <Route path="/m/:tableId" element={<CustomerApp />} />
          <Route path="/kds" element={<KDSApp />} />
          <Route path="/waiter" element={<WaiterApp />} />
          <Route path="/cashier" element={<CashierApp />} />
          <Route path="/manager" element={<ManagerApp />} />
          <Route path="*" element={<Gate />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}