import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { BarChart, HBars, Stack } from '../../components/Charts.jsx';
import { Pill } from '../../components/ui/index.jsx';
import { useDb } from '../../store/store.js';
import { stockState } from './Inventory.jsx';
import { DAY, dailySeries, isSale } from '../../lib/metrics.js';
import { date, money } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { STATUS_LABEL } from '../../lib/status.js';

const RANGES = [
  { id: 7, label: '7 days' },
  { id: 30, label: '30 days' },
  { id: 60, label: '60 days' },
];
const egp = (v) => `EGP ${Math.round(v).toLocaleString('en')}`;
const STATUS_COLOR = { pending: '#c9a65a', preparing: '#7d93a8', out_for_delivery: '#56663b', delivered: '#3d4a2a', cancelled: '#c47a64' };

function Kpis({ items }) {
  return (
    <div className="stats">
      {items.map((k) => (
        <div key={k.label}>
          <span className="eyebrow">{k.label}</span>
          <strong className="mono">{k.value}</strong>
          {k.note && <small>{k.note}</small>}
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const { orders, products, categories, zones, users } = useDb();
  const [tab, setTab] = useState('sales');
  const [days, setDays] = useState(30);
  const from = Date.now() - days * DAY;
  const inRange = useMemo(() => orders.filter((o) => new Date(o.createdAt).getTime() >= from), [orders, from]);
  const sales = inRange.filter(isSale);
  const revenue = sales.reduce((a, o) => a + o.total, 0);
  const fees = sales.reduce((a, o) => a + o.deliveryFee, 0);

  const byProduct = useMemo(() => {
    const m = new Map();
    for (const o of sales) for (const it of o.items) {
      const r = m.get(it.productId) || { name: it.name, sku: it.sku, units: 0, revenue: 0 };
      r.units += it.qty;
      r.revenue += it.qty * it.price;
      m.set(it.productId, r);
    }
    return [...m.entries()].map(([id, r]) => ({ id, ...r, categoryId: products.find((p) => p.id === id)?.categoryId })).sort((a, b) => b.revenue - a.revenue);
  }, [sales, products]);

  const byAisle = categories
    .map((c) => ({ label: c.name, value: byProduct.filter((p) => p.categoryId === c.id).reduce((a, p) => a + p.revenue, 0) }))
    .sort((a, b) => b.value - a.value);
  const byZone = zones
    .map((z) => ({ label: z.name, value: sales.filter((o) => o.address.zoneId === z.id).reduce((a, o) => a + o.total, 0) }))
    .sort((a, b) => b.value - a.value);

  const dayLabel = (b) => ({
    label: b.date.toLocaleDateString('en-GB', { day: 'numeric', month: days > 14 ? 'short' : undefined }),
    tip: b.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
  });
  const revSeries = dailySeries(sales, days, (o) => o.total).map((b) => ({ value: b.value, ...dayLabel(b), display: `EGP ${money(b.value)}` }));
  const orderSeries = dailySeries(inRange, days, () => 1).map((b) => ({ value: b.value, ...dayLabel(b), display: `${b.value} orders` }));

  const statusCounts = ['pending', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => ({
    label: STATUS_LABEL[s], value: inRange.filter((o) => o.status === s).length, color: STATUS_COLOR[s],
  }));
  const cancelled = inRange.filter((o) => o.status === 'cancelled').length;
  const attempts = inRange.flatMap((o) => o.deliveryAttempts);
  const failed = attempts.filter((a) => a.outcome === 'failed').length;
  const leadHours = sales.map((o) => (new Date(o.deliveredAt) - new Date(o.createdAt)) / 3600e3);
  const avgLead = leadHours.length ? leadHours.reduce((a, b) => a + b, 0) / leadHours.length : 0;
  const agents = users
    .filter((u) => u.role === 'agent')
    .map((a) => {
      const mine = attempts.filter((x) => x.agentId === a.id);
      const ok = mine.filter((x) => x.outcome === 'delivered').length;
      const cash = sales.filter((o) => o.deliveryAttempts.some((x) => x.agentId === a.id && x.outcome === 'delivered')).reduce((s, o) => s + o.total, 0);
      return { name: a.name, ok, failed: mine.length - ok, cash, rate: mine.length ? (ok / mine.length) * 100 : 0 };
    });

  const active = products.filter((p) => p.active);
  const stockValue = active.reduce((a, p) => a + p.stock * p.price, 0);
  const aisleStock = categories
    .map((c) => ({ label: c.name, value: active.filter((p) => p.categoryId === c.id).reduce((a, p) => a + p.stock * p.price, 0) }))
    .sort((a, b) => b.value - a.value);
  const attention = active.filter((p) => stockState(p).id !== 'ok').sort((a, b) => a.stock - b.stock);

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (tab === 'sales') {
      downloadCsv(`foodstock-sales-${days}d-${stamp}.csv`, [
        ['SKU', 'Product', 'Units sold', 'Revenue (EGP)'],
        ...byProduct.map((p) => [p.sku, p.name, p.units, p.revenue.toFixed(2)]),
      ]);
    } else if (tab === 'orders') {
      downloadCsv(`foodstock-orders-${days}d-${stamp}.csv`, [
        ['Order', 'Placed', 'Customer', 'Zone', 'Status', 'Lines', 'Subtotal', 'Delivery fee', 'Total', 'Payment'],
        ...inRange.map((o) => [o.code, o.createdAt, o.customerName, zones.find((z) => z.id === o.address.zoneId)?.name, STATUS_LABEL[o.status], o.items.length, o.subtotal.toFixed(2), o.deliveryFee.toFixed(2), o.total.toFixed(2), o.paymentMethod]),
      ]);
    } else {
      downloadCsv(`foodstock-inventory-${stamp}.csv`, [
        ['SKU', 'Product', 'Aisle', 'Unit', 'On hand', 'Reorder at', 'Status', 'Price', 'Stock value'],
        ...active.map((p) => [p.sku, p.name, categories.find((c) => c.id === p.categoryId)?.name, p.unit, p.stock, p.lowStockThreshold, stockState(p).label, p.price.toFixed(2), (p.stock * p.price).toFixed(2)]),
      ]);
    }
  };

  return (
    <div className="reports">
      <PageHead eyebrow={`Generated ${date(new Date().toISOString())}`} title="Reports">
        {tab !== 'inventory' && (
          <div className="seg no-print">
            {RANGES.map((r) => <button key={r.id} className={days === r.id ? 'on' : ''} onClick={() => setDays(r.id)}>{r.label}</button>)}
          </div>
        )}
        <button className="btn btn--ghost no-print" onClick={exportCsv}><Download size={15} /> CSV</button>
        <button className="btn btn--ghost no-print" onClick={() => window.print()}><Printer size={15} /> Print</button>
      </PageHead>
      <div className="no-print">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'sales', label: 'Sales' }, { id: 'orders', label: 'Orders' }, { id: 'inventory', label: 'Inventory' }]} />
      </div>
      <p className="print-title print-only">{tab === 'inventory' ? 'Inventory report · today' : `${tab === 'sales' ? 'Sales' : 'Orders'} report · last ${days} days`}</p>

      {tab === 'sales' && (
        <>
          <Kpis items={[
            { label: 'Revenue (cash collected)', value: egp(revenue), note: `last ${days} days` },
            { label: 'Delivered orders', value: sales.length },
            { label: 'Average basket', value: egp(sales.length ? revenue / sales.length : 0) },
            { label: 'Delivery fees', value: egp(fees), note: `${((fees / (revenue || 1)) * 100).toFixed(1)}% of revenue` },
          ]} />
          <section className="cpanel rblock">
            <h3 className="cpanel__h">Revenue per day</h3>
            <BarChart data={revSeries} format={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(Math.round(v)))} />
          </section>
          <div className="rgrid">
            <section className="cpanel"><h3 className="cpanel__h">Revenue by aisle</h3><HBars data={byAisle} format={egp} /></section>
            <section className="cpanel"><h3 className="cpanel__h">Revenue by zone</h3><HBars data={byZone} format={egp} /></section>
          </div>
          <h2 className="csub">Best sellers</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>SKU</th><th>Product</th><th className="right">Units</th><th className="right">Revenue</th><th className="right">Share</th></tr></thead>
              <tbody>
                {byProduct.slice(0, 12).map((p, i) => (
                  <tr key={p.id}>
                    <td className="mono muted">{String(i + 1).padStart(2, '0')}</td>
                    <td className="mono muted">{p.sku}</td>
                    <td>{p.name}</td>
                    <td className="right mono">{p.units}</td>
                    <td className="right mono">EGP {money(p.revenue)}</td>
                    <td className="right mono muted">{((p.revenue / (revenue - fees || 1)) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!byProduct.length && <p className="table-empty">No delivered orders in this period.</p>}
          </div>
        </>
      )}

      {tab === 'orders' && (
        <>
          <Kpis items={[
            { label: 'Orders placed', value: inRange.length, note: `last ${days} days` },
            { label: 'Cancelled', value: cancelled, note: `${((cancelled / (inRange.length || 1)) * 100).toFixed(1)}% of orders` },
            { label: 'Failed attempts', value: failed, note: `${((failed / (attempts.length || 1)) * 100).toFixed(1)}% of attempts` },
            { label: 'Order to door', value: `${avgLead.toFixed(1)} h`, note: 'average, delivered orders' },
          ]} />
          <section className="cpanel rblock">
            <h3 className="cpanel__h">Status of orders placed in this period</h3>
            <Stack data={statusCounts} />
          </section>
          <section className="cpanel rblock">
            <h3 className="cpanel__h">Orders per day</h3>
            <BarChart data={orderSeries} format={(v) => String(Math.round(v * 10) / 10)} />
          </section>
          <h2 className="csub">Delivery agents</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Agent</th><th className="right">Delivered</th><th className="right">Failed</th><th className="right">Success rate</th><th className="right">Cash collected</th></tr></thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.name}>
                    <td>{a.name}</td>
                    <td className="right mono">{a.ok}</td>
                    <td className="right mono">{a.failed}</td>
                    <td className="right mono">{a.rate.toFixed(0)}%</td>
                    <td className="right mono">EGP {money(a.cash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'inventory' && (
        <>
          <Kpis items={[
            { label: 'Listed products', value: active.length },
            { label: 'Units on hand', value: active.reduce((a, p) => a + p.stock, 0).toLocaleString('en') },
            { label: 'Stock value at retail', value: egp(stockValue) },
            { label: 'Low or out of stock', value: attention.length, note: `${active.filter((p) => p.stock <= 0).length} out of stock` },
          ]} />
          <section className="cpanel rblock">
            <h3 className="cpanel__h">Stock value by aisle</h3>
            <HBars data={aisleStock} format={egp} />
          </section>
          <h2 className="csub">Reorder list</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>SKU</th><th>Product</th><th className="right">On hand</th><th className="right">Reorder at</th><th className="right">Suggested order</th><th>Status</th></tr></thead>
              <tbody>
                {attention.map((p) => (
                  <tr key={p.id}>
                    <td className="mono muted">{p.sku}</td>
                    <td>{p.name} <span className="muted mono">{p.unit}</span></td>
                    <td className="right mono">{p.stock}</td>
                    <td className="right mono muted">{p.lowStockThreshold}</td>
                    <td className="right mono">{Math.max(0, p.lowStockThreshold * 3 - p.stock)}</td>
                    <td><Pill tone={stockState(p).tone}>{stockState(p).label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!attention.length && <p className="table-empty">Everything is above its reorder level.</p>}
          </div>
        </>
      )}
    </div>
  );
}
