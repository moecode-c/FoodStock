import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './store/auth.jsx';
import { ToastProvider } from './components/Toasts.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route path="*" element={<p className="shell">FoodStock</p>} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
