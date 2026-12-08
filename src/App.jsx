import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/store.css';
import './styles/console.css';
import './styles/motion.css';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './store/auth.jsx';
import { ToastProvider } from './components/Toasts.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import StoreLayout from './layouts/StoreLayout.jsx';
import Home from './pages/store/Home.jsx';
import Shop from './pages/store/Shop.jsx';
import Product from './pages/store/Product.jsx';
import NotFound from './pages/store/NotFound.jsx';
import Cart from './pages/store/Cart.jsx';
import Checkout from './pages/store/Checkout.jsx';
import RequireRole from './components/RequireRole.jsx';
import Login from './pages/store/Login.jsx';
import Register from './pages/store/Register.jsx';
import Orders from './pages/store/Orders.jsx';
import OrderDetail from './pages/store/OrderDetail.jsx';
import Account from './pages/store/Account.jsx';
import ConsoleLayout from './layouts/ConsoleLayout.jsx';
import ConsoleOrders from './pages/console/Orders.jsx';
import ConsoleOrder from './pages/console/Order.jsx';
import Inventory from './pages/console/Inventory.jsx';
import Products from './pages/console/Products.jsx';
import Overview from './pages/console/Overview.jsx';
import Deliveries from './pages/console/Deliveries.jsx';
import People from './pages/console/People.jsx';
import MyDeliveries from './pages/console/MyDeliveries.jsx';
import Reports from './pages/console/Reports.jsx';
import { homeFor, useAuth } from './store/auth.jsx';

function ConsoleHome() {
  const { user } = useAuth();
  return user.role === 'admin' ? <Overview /> : <Navigate to={homeFor(user)} replace />;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="console" element={<RequireRole roles={['admin', 'warehouse', 'agent']}><ConsoleLayout /></RequireRole>}>
              <Route index element={<ConsoleHome />} />
              <Route path="orders" element={<RequireRole roles={['admin', 'warehouse']}><ConsoleOrders /></RequireRole>} />
              <Route path="orders/:id" element={<RequireRole roles={['admin', 'warehouse']}><ConsoleOrder /></RequireRole>} />
              <Route path="inventory" element={<RequireRole roles={['admin', 'warehouse']}><Inventory /></RequireRole>} />
              <Route path="products" element={<RequireRole roles={['admin', 'warehouse']}><Products /></RequireRole>} />
              <Route path="deliveries" element={<RequireRole roles={['admin']}><Deliveries /></RequireRole>} />
              <Route path="reports" element={<RequireRole roles={['admin']}><Reports /></RequireRole>} />
              <Route path="people" element={<RequireRole roles={['admin']}><People /></RequireRole>} />
              <Route path="my-deliveries" element={<RequireRole roles={['agent']}><MyDeliveries /></RequireRole>} />
              <Route path="*" element={<Navigate to="/console" replace />} />
            </Route>
            <Route element={<StoreLayout />}>
              <Route index element={<Home />} />
              <Route path="shop" element={<Shop />} />
              <Route path="product/:id" element={<Product />} />
              <Route path="cart" element={<Cart />} />
              <Route path="checkout" element={<RequireRole roles={['customer']}><Checkout /></RequireRole>} />
              <Route path="orders" element={<RequireRole roles={['customer']}><Orders /></RequireRole>} />
              <Route path="orders/:id" element={<RequireRole roles={['customer']}><OrderDetail /></RequireRole>} />
              <Route path="account" element={<RequireRole roles={['customer']}><Account /></RequireRole>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
