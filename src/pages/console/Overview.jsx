import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHead } from '../../layouts/ConsoleLayout.jsx';
import { BarChart } from '../../components/Charts.jsx';
import { Price, StagePill } from '../../components/ui/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { stageOf } from '../../lib/status.js';
import { DAY, dailySeries, isSale, startOfDay } from '../../lib/metrics.js';
import { money, relative } from '../../lib/format.js';

export default function Overview() {
  const { user } = useAuth();
  const { orders, products } = useDb();
  const navigate = useNavigate();
  const today = startOfDay().getTime();
  const since = (t) => (o) => new Date(o.createdAt).getTime() >= t;

  const todays = orders.filter(since(today)).filter((o) => o.status !== 'cancelled');
  const cashToday = orders.filter((o) => isSale(o) && new Date(o.deliveredAt).getTime() >= today).reduce((a, o) => a + o.total, 0);
  const last30 = orders.filter(since(Date.now() - 30 * DAY)).filter(isSale);
  const rev30 = last30.reduce((a, o) => a + o.total, 0);
  const prev30 = orders
    .filter((o) => isSale(o) && new Date(o.createdAt).getTime() >= Date.now() - 60 * DAY && new Date(o.createdAt).getTime() < Date.now() - 30 * DAY)
    .reduce((a, o) => a + o.total, 0);
  const change = prev30 ? ((rev30 - prev30) / prev30) * 100 : 0;
  const avg = last30.length ? rev30 / last30.length : 0;

  const stages = orders.map(stageOf);
  const attention = [
    { label: 'Orders to verify', n: stages.filter((s) => s === 'pending').length, to: '/console/orders?tab=pending' },
    { label: 'Being picked', n: stages.filter((s) => s === 'preparing').length, to: '/console/orders?tab=picking' },
    { label: 'Packed, need an agent', n: stages.filter((s) => s === 'packed').length, to: '/console/deliveries' },
    { label: 'Failed attempts to re-dispatch', n: stages.filter((s) => s === 'redispatch').length, to: '/console/deliveries', bad: true },
    { label: 'Out for delivery', n: stages.filter((s) => s === 'out_for_delivery').length, to: '/console/deliveries' },
    { label: 'Products low or out of stock', n: products.filter((p) => p.active && p.stock <= p.lowStockThreshold).length, to: '/console/inventory', bad: true },
  ];

  const series = dailySeries(orders.filter(isSale), 14, (o) => o.total).map((b) => ({
    value: b.value,
    label: b.date.toLocaleDateString('en-GB', { day: 'numeric' }),
    tip: b.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    display: `EGP ${money(b.value)}`,
  }));
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  const hour = new Date().getHours();

  return (
    <>
      <PageHead eyebrow="Overview" title={`Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, ${user.name.split(' ')[0]}.`}>
        <Link to="/console/reports" className="btn btn--ghost">Full reports <ArrowRight size={15} /></Link>
      </PageHead>

      <div className="stats">
        <div><span className="eyebrow">Orders today</span><strong className="mono">{todays.length}</strong><small>{todays.filter((o) => o.status === 'pending').length} waiting to be verified</small></div>
        <div><span className="eyebrow">Cash collected today</span><strong className="mono">EGP {money(cashToday)}</strong><small>from delivered orders</small></div>
        <div>
          <span className="eyebrow">Revenue · 30 days</span>
          <strong className="mono">EGP {Math.round(rev30).toLocaleString('en')}</strong>
          <small className={change >= 0 ? 'pos' : 'neg'}>{change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(1)}% vs previous 30 days</small>
        </div>
        <div><span className="eyebrow">Average basket</span><strong className="mono">EGP {money(avg)}</strong><small>{last30.length} delivered orders</small></div>
      </div>

      <div className="ov">
        <section className="cpanel">
          <div className="cpanel__row">
            <h3 className="cpanel__h">Cash collected · last 14 days</h3>
          </div>
          <BarChart data={series} highlightLast />
        </section>
        <section className="cpanel">
          <h3 className="cpanel__h">Needs attention</h3>
          <ul className="todo">
            {attention.map((a) => (
              <li key={a.label}>
                <Link to={a.to} className={a.n === 0 ? 'is-zero' : a.bad ? 'is-bad' : ''}>
                  <span>{a.label}</span>
                  <strong className="mono">{a.n}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <h2 className="csub">Latest orders</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th className="right">Total</th><th>Stage</th></tr></thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id} className="clickable" onClick={() => navigate(`/console/orders/${o.id}`)}>
                <td className="mono">{o.code}</td>
                <td className="muted">{relative(o.createdAt)}</td>
                <td>{o.customerName}</td>
                <td className="right"><Price value={o.total} /></td>
                <td><StagePill order={o} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
