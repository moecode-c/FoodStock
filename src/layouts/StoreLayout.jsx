import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag, User, LayoutDashboard, Menu, X } from 'lucide-react';
import { Logo } from '../components/ui/index.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import { useAuth } from '../store/auth.jsx';
import { useCart } from '../store/selectors.js';
import { resetAll, useDb } from '../store/store.js';

function SearchBox({ onDone }) {
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const navigate = useNavigate();
  useEffect(() => {
    setQ(params.get('q') || '');
  }, [params]);
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
        onDone?.();
      }}
    >
      <Search size={16} aria-hidden="true" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tomatoes, rice, coffee…" aria-label="Search products" />
    </form>
  );
}

export default function StoreLayout() {
  const { user } = useAuth();
  const { count } = useCart();
  const categories = useDb((d) => d.categories);
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [bump, setBump] = useState(false);
  const lastCount = useRef(count);
  useEffect(() => {
    if (count > lastCount.current) {
      setBump(false);
      const t = requestAnimationFrame(() => setBump(true));
      lastCount.current = count;
      return () => cancelAnimationFrame(t);
    }
    lastCount.current = count;
    return undefined;
  }, [count]);
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  return (
    <div className="store">
      <div className="topline no-print">
        <div className="shell topline__inner">
          <span>Cash on delivery across Cairo</span>
          <span className="topline__sep" aria-hidden="true">·</span>
          <span>Order before 6 pm, delivered today</span>
        </div>
      </div>
      <header className="masthead no-print">
        <div className="shell masthead__inner">
          <button className="icon-btn masthead__menu" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" aria-label="FoodStock home"><Logo /></Link>
          <nav className="masthead__nav" aria-label="Main">
            <NavLink to="/shop" end className={({ isActive }) => (isActive && !location.search.includes('cat=') ? 'active' : '')}>
              Shop all
            </NavLink>
            {categories.slice(0, 4).map((c) => (
              <NavLink key={c.id} to={`/shop?cat=${c.id}`} className={() => (location.search === `?cat=${c.id}` ? 'active' : '')}>
                {c.name.split(' & ')[0]}
              </NavLink>
            ))}
          </nav>
          <div className="masthead__search"><SearchBox /></div>
          <div className="masthead__actions">
            {user && user.role !== 'customer' && (
              <Link to="/console" className="btn btn--ghost btn--sm"><LayoutDashboard size={15} /> Console</Link>
            )}
            {user && <NotificationBell />}
            <Link to={user ? (user.role === 'customer' ? '/account' : '/console') : '/login'} className="icon-btn" aria-label="Account">
              <User size={19} />
            </Link>
            <Link
              to="/cart"
              className={`basket ${bump ? 'basket--bump' : ''}`}
              onAnimationEnd={() => setBump(false)}
              aria-label={`Basket, ${count} items`}
            >
              <ShoppingBag size={18} />
              <span className="basket__label">Basket</span>
              <span className="basket__count mono">{count}</span>
            </Link>
          </div>
        </div>
        {open && (
          <div className="drawer">
            <SearchBox onDone={() => setOpen(false)} />
            <Link to="/shop">Shop all</Link>
            {categories.map((c) => <Link key={c.id} to={`/shop?cat=${c.id}`}>{c.name}</Link>)}
            <Link to="/orders">My orders</Link>
            <Link to={user ? '/account' : '/login'}>{user ? 'Account' : 'Sign in'}</Link>
          </div>
        )}
      </header>

      <main className="store__main">
        <div key={location.pathname} className={location.pathname === '/' ? '' : 'route-fade'}>
          <Outlet />
        </div>
      </main>

      <footer className="footer no-print">
        <div className="shell footer__grid">
          <div className="footer__brand">
            <Logo />
            <p>Groceries from one warehouse in Obour City, packed by hand and paid for at your door.</p>
          </div>
          <div>
            <p className="eyebrow">Shop</p>
            {categories.map((c) => <Link key={c.id} to={`/shop?cat=${c.id}`}>{c.name}</Link>)}
          </div>
          <div>
            <p className="eyebrow">Your account</p>
            <Link to="/orders">Orders & tracking</Link>
            <Link to="/account">Addresses</Link>
            <Link to="/cart">Basket</Link>
            <Link to="/login">Staff sign-in</Link>
          </div>
          <div>
            <p className="eyebrow">Warehouse</p>
            <p>Plot 17, Industrial Zone<br />Obour City, Cairo</p>
            <p className="mono">Daily · 08:00–22:00</p>
          </div>
        </div>
        <div className="shell footer__base">
          <span>© {new Date().getFullYear()} FoodStock. A demo storefront; no real orders are placed.</span>
          <button
            className="btn btn--link"
            onClick={() => {
              if (confirm('Reset all demo data back to the JSON seed? Orders, accounts and stock changes made in this browser will be lost.')) {
                resetAll();
                window.location.assign(import.meta.env.BASE_URL);
              }
            }}
          >
            Reset demo data
          </button>
        </div>
      </footer>
    </div>
  );
}
