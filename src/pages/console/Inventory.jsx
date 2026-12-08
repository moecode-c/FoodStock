import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { Field, Modal, Pill } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { adjustStock } from '../../store/actions.js';
import { dateTime } from '../../lib/format.js';
import { img } from '../../lib/img.js';

const REASONS = ['Delivery received', 'Count correction', 'Damaged', 'Expired', 'Returned by customer'];

export function stockState(p) {
  if (p.stock <= 0) return { id: 'out', label: 'Out', tone: 'rust' };
  if (p.stock <= p.lowStockThreshold) return { id: 'low', label: 'Low', tone: 'amber' };
  return { id: 'ok', label: 'OK', tone: 'moss' };
}

function AdjustModal({ product, onClose }) {
  const { user } = useAuth();
  const toast = useToast();
  const [dir, setDir] = useState('in');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [error, setError] = useState('');
  const n = Math.abs(parseInt(qty, 10) || 0);
  const after = product.stock + (dir === 'in' ? n : -n);

  const save = () => {
    try {
      adjustStock(product.id, dir === 'in' ? n : -n, reason, user.id);
      toast(`${product.name}: stock now ${after}`);
      onClose();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Modal
      title={`Adjust stock · ${product.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--olive" onClick={save} disabled={!n}>Save adjustment</button>
        </>
      }
    >
      <div className="adjust">
        <div className="seg" role="radiogroup">
          <button className={dir === 'in' ? 'on' : ''} onClick={() => { setDir('in'); setReason(REASONS[0]); }}>Add stock</button>
          <button className={dir === 'out' ? 'on' : ''} onClick={() => { setDir('out'); setReason('Damaged'); }}>Remove stock</button>
        </div>
        <div className="form-grid">
          <Field label="Units">
            <input className="input mono" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} autoFocus />
          </Field>
          <Field label="Reason">
            <select className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
        </div>
        <p className="adjust__calc mono">
          {product.stock} {dir === 'in' ? '+' : '−'} {n} = <strong className={after < 0 ? 'neg' : ''}>{after}</strong> {product.unit}
        </p>
        {error && <p className="notice notice--error">{error}</p>}
      </div>
    </Modal>
  );
}

export default function Inventory() {
  const { products, categories, stockLog, users } = useDb();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [adjusting, setAdjusting] = useState(null);

  const active = useMemo(() => products.filter((p) => p.active), [products]);
  const rows = active
    .filter((p) => tab === 'all' || stockState(p).id === tab)
    .filter((p) => !q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.stock / Math.max(1, a.lowStockThreshold) - b.stock / Math.max(1, b.lowStockThreshold));
  const units = active.reduce((a, p) => a + p.stock, 0);
  const value = active.reduce((a, p) => a + p.stock * p.price, 0);
  const name = (id) => users.find((u) => u.id === id)?.name || '—';
  const pname = (id) => products.find((p) => p.id === id)?.name || 'Removed product';

  return (
    <>
      <PageHead eyebrow="Single warehouse · Obour" title="Inventory">
        <label className="csearch">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or SKU" />
        </label>
      </PageHead>

      <div className="stats stats--3">
        <div><span className="eyebrow">Units on hand</span><strong className="mono">{units.toLocaleString('en')}</strong></div>
        <div><span className="eyebrow">Stock value at retail</span><strong className="mono">EGP {Math.round(value).toLocaleString('en')}</strong></div>
        <div><span className="eyebrow">Need reordering</span><strong className="mono">{active.filter((p) => stockState(p).id !== 'ok').length} lines</strong></div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'all', label: 'All', count: active.length },
          { id: 'low', label: 'Low', count: active.filter((p) => stockState(p).id === 'low').length },
          { id: 'out', label: 'Out of stock', count: active.filter((p) => stockState(p).id === 'out').length },
        ]}
      />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>SKU</th><th>Product</th><th>Aisle</th><th className="right">On hand</th><th className="right">Reorder at</th><th>Level</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const st = stockState(p);
              const pct = Math.min(100, (p.stock / Math.max(1, p.lowStockThreshold * 3)) * 100);
              return (
                <tr key={p.id}>
                  <td className="mono muted">{p.sku}</td>
                  <td><span className="pitem"><img src={img(p.image, 80, 80)} alt="" />{p.name} <span className="muted mono">{p.unit}</span></span></td>
                  <td className="muted">{categories.find((c) => c.id === p.categoryId)?.name}</td>
                  <td className="right mono"><strong>{p.stock}</strong></td>
                  <td className="right mono muted">{p.lowStockThreshold}</td>
                  <td><span className={`meter meter--${st.id}`}><span style={{ width: `${pct}%` }} /></span></td>
                  <td><Pill tone={st.tone}>{st.label}</Pill></td>
                  <td className="right">
                    <button className="btn btn--ghost btn--sm" onClick={() => setAdjusting(p)}><SlidersHorizontal size={14} /> Adjust</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="table-empty">No products match.</p>}
      </div>

      <h2 className="csub">Stock movements</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>When</th><th>Product</th><th className="right">Change</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {stockLog.slice(0, 40).map((s) => (
              <tr key={s.id}>
                <td className="mono muted">{dateTime(s.at)}</td>
                <td>{pname(s.productId)}</td>
                <td className={`right mono ${s.delta > 0 ? 'pos' : 'neg'}`}>{s.delta > 0 ? `+${s.delta}` : `−${-s.delta}`}</td>
                <td>{s.reason}</td>
                <td className="muted">{name(s.by)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!stockLog.length && <p className="table-empty">No movements yet. Orders, adjustments and product edits are logged here.</p>}
      </div>
      {adjusting && <AdjustModal product={products.find((p) => p.id === adjusting.id)} onClose={() => setAdjusting(null)} />}
    </>
  );
}
