import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/store.css';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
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
