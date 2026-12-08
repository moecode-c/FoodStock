import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { Price, StagePill } from '../../components/ui/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { zoneName } from '../../store/selectors.js';
import { stageOf } from '../../lib/status.js';
import { relative } from '../../lib/format.js';

const TABS = [
  { id: 'pending', label: 'To verify', match: (s) => s === 'pending' },
  { id: 'picking', label: 'Picking', match: (s) => s === 'preparing' },
  { id: 'ready', label: 'Packed', match: (s) => s === 'packed' || s === 'redispatch' },
  { id: 'out', label: 'Out for delivery', match: (s) => s === 'out_for_delivery' },
  { id: 'delivered', label: 'Delivered', match: (s) => s === 'delivered' },
  { id: 'cancelled', label: 'Cancelled', match: (s) => s === 'cancelled' },
  { id: 'all', label: 'All', match: () => true },
];

export default function ConsoleOrders() {
  const { user } = useAuth();
  const { orders, zones } = useDb();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab')) ? params.get('tab') : 'pending';
  const [q, setQ] = useState('');

  const withStage = useMemo(() => orders.map((o) => ({ ...o, stage: stageOf(o) })), [orders]);
  const current = TABS.find((t) => t.id === tab);
  const rows = withStage
    .filter((o) => current.match(o.stage))
    .filter((o) => !q || `${o.code} ${o.customerName} ${o.phone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (['pending', 'picking'].includes(tab) ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));

  return (
    <>
      <PageHead eyebrow={user.role === 'warehouse' ? 'Warehouse' : 'Fulfilment'} title={user.role === 'warehouse' ? 'Order queue' : 'Orders'}>
        <label className="csearch">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order code, customer, phone" />
        </label>
      </PageHead>
      <Tabs
        value={tab}
        onChange={(id) => setParams({ tab: id }, { replace: true })}
        tabs={TABS.map((t) => ({ ...t, count: withStage.filter((o) => t.match(o.stage)).length }))}
      />
      {['pending', 'picking'].includes(tab) && rows.length > 0 && (
        <p className="chint">Oldest first. Work from the top.</p>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Placed</th>
              <th>Customer</th>
              <th>Zone</th>
              <th className="right">Lines</th>
              <th className="right">Total (COD)</th>
              <th>Stage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="clickable" onClick={() => navigate(`/console/orders/${o.id}`)}>
                <td className="mono">{o.code}</td>
                <td className="muted">{relative(o.createdAt)}</td>
                <td>{o.customerName}</td>
                <td className="muted">{zoneName(zones, o.address.zoneId)}</td>
                <td className="right mono">{o.items.length}</td>
                <td className="right"><Price value={o.total} /></td>
                <td><StagePill order={o} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="table-empty">Nothing here right now.</p>}
      </div>
    </>
  );
}
