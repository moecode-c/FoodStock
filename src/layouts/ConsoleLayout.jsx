import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid, ClipboardList, Truck, Package, Boxes, BarChart3, Users, Store, LogOut, Menu, X, Route as RouteIcon,
} from 'lucide-react';
import { Logo } from '../components/ui/index.jsx';
import NotificationBell from '../components/NotificationBell.jsx';
import { ROLE_LABEL, useAuth } from '../store/auth.jsx';
import { useDb } from '../store/store.js';
import { initials } from '../lib/format.js';

function useCounts() {
  const orders = useDb((d) => d.orders);
  const products = useDb((d) => d.products);
  const { user } = useAuth();
  return {
    queue: orders.filter((o) => o.status === 'pending' || (o.status === 'preparing' && !o.packedAt)).length,
    dispatch: orders.filter((o) => o.status === 'preparing' && o.packedAt).length,
    low: products.filter((p) => p.active && p.stock <= p.lowStockThreshold).length,
    mine: orders.filter((o) => o.status === 'out_for_delivery' && o.agentId === user?.id).length,
  };
}

const NAV = {
  admin: [
    { to: '/console', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/console/orders', label: 'Orders', icon: ClipboardList, count: 'queue' },
    { to: '/console/deliveries', label: 'Deliveries', icon: Truck, count: 'dispatch' },
    { to: '/console/products', label: 'Products', icon: Package },
    { to: '/console/inventory', label: 'Inventory', icon: Boxes, count: 'low' },
    { to: '/console/reports', label: 'Reports', icon: BarChart3 },
    { to: '/console/people', label: 'People', icon: Users },
  ],
  warehouse: [
    { to: '/console/orders', label: 'Order queue', icon: ClipboardList, count: 'queue' },
    { to: '/console/inventory', label: 'Inventory', icon: Boxes, count: 'low' },
    { to: '/console/products', label: 'Products', icon: Package },
  ],
  agent: [{ to: '/console/my-deliveries', label: 'My deliveries', icon: RouteIcon, count: 'mine' }],
};

export default function ConsoleLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const counts = useCounts();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className={`console ${open ? 'console--open' : ''}`}>
      <aside className="side no-print">
        <div className="side__top">
          <Link to={NAV[user.role][0].to}><Logo /></Link>
          <span className="side__tag mono">Console</span>
        </div>
        <nav className="side__nav" aria-label="Console">
          {NAV[user.role].map(({ to, label, icon: Icon, end, count }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={17} strokeWidth={1.75} />
              <span>{label}</span>
              {count && counts[count] > 0 && <span className="side__count mono">{counts[count]}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side__foot">
          <Link to="/" className="side__store"><Store size={16} /> View storefront</Link>
          <div className="side__me">
            <span className="side__avatar mono">{initials(user.name)}</span>
            <span className="side__who">
              <strong>{user.name}</strong>
              <span>{ROLE_LABEL[user.role]}</span>
            </span>
            <button
              className="icon-btn"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => {
                signOut();
                navigate('/login');
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="console__main">
        <header className="ctop no-print">
          <button className="icon-btn ctop__menu" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="ctop__date mono">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <div className="ctop__right">
            <NotificationBell />
          </div>
        </header>
        <main className="console__body">
          <div key={location.pathname} className="route-fade">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export function PageHead({ eyebrow, title, children }) {
  return (
    <div className="chead">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {children && <div className="chead__actions">{children}</div>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className="mono">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
