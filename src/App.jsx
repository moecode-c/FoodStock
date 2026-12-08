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

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<StoreLayout />}>
              <Route index element={<Home />} />
              <Route path="shop" element={<Shop />} />
              <Route path="product/:id" element={<Product />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
