import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { Field, Modal, Pill, Price } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { saveProduct, setProductActive } from '../../store/actions.js';
import { img } from '../../lib/img.js';

const BLANK = { name: '', sku: '', categoryId: '', price: '', unit: '', stock: '0', lowStockThreshold: '10', image: '', origin: '', description: '' };

function ProductModal({ initial, onClose }) {
  const { user } = useAuth();
  const categories = useDb((d) => d.categories);
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = () => {
    try {
      saveProduct({ ...f, stock: Number(f.stock), lowStockThreshold: Number(f.lowStockThreshold) }, user.id);
      toast(f.id ? 'Product updated' : 'Product added to the catalogue');
      onClose();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Modal
      wide
      title={f.id ? `Edit · ${initial.name}` : 'New product'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--olive" onClick={save}>{f.id ? 'Save changes' : 'Add product'}</button>
        </>
      }
    >
      <div className="pform">
        <div className="pform__img">
          {f.image ? <img src={img(f.image, 400, 400)} alt="" /> : <span className="muted">No image</span>}
        </div>
        <div className="form-grid">
          <Field label="Name" className="span-2"><input className="input" value={f.name} onChange={set('name')} /></Field>
          <Field label="SKU"><input className="input mono" value={f.sku} onChange={set('sku')} placeholder="FV-123" /></Field>
          <Field label="Aisle">
            <select className="select" value={f.categoryId} onChange={set('categoryId')}>
              <option value="">Choose…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Price (EGP)"><input className="input mono" inputMode="decimal" value={f.price} onChange={set('price')} /></Field>
          <Field label="Pack / unit"><input className="input" value={f.unit} onChange={set('unit')} placeholder="1 kg" /></Field>
          <Field label="Stock on hand"><input className="input mono" inputMode="numeric" value={f.stock} onChange={set('stock')} /></Field>
          <Field label="Reorder at"><input className="input mono" inputMode="numeric" value={f.lowStockThreshold} onChange={set('lowStockThreshold')} /></Field>
          <Field label="Origin"><input className="input" value={f.origin} onChange={set('origin')} /></Field>
          <Field label="Image URL" hint="Paste an images.unsplash.com link or any image URL."><input className="input" value={f.image} onChange={set('image')} /></Field>
          <Field label="Description" className="span-2"><textarea className="textarea" value={f.description} onChange={set('description')} /></Field>
        </div>
      </div>
      {error && <p className="notice notice--error" style={{ marginTop: 16 }}>{error}</p>}
    </Modal>
  );
}

export default function Products() {
  const { products, categories } = useDb();
  const toast = useToast();
  const [tab, setTab] = useState('active');
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);

  const rows = products
    .filter((p) => (tab === 'active' ? p.active : !p.active))
    .filter((p) => !cat || p.categoryId === cat)
    .filter((p) => !q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.sku.localeCompare(b.sku));

  return (
    <>
      <PageHead eyebrow="Catalogue" title="Products">
        <label className="csearch">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or SKU" />
        </label>
        <button className="btn btn--olive" onClick={() => setEditing({ ...BLANK })}><Plus size={16} /> New product</button>
      </PageHead>
      <div className="tabbar">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'active', label: 'Listed', count: products.filter((p) => p.active).length },
            { id: 'archived', label: 'Archived', count: products.filter((p) => !p.active).length },
          ]}
        />
        <select className="select tabbar__filter" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by aisle">
          <option value="">All aisles</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>SKU</th><th>Product</th><th>Aisle</th><th className="right">Price</th><th className="right">Stock</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="clickable" onClick={() => setEditing({ ...p, price: String(p.price), stock: String(p.stock), lowStockThreshold: String(p.lowStockThreshold) })}>
                <td className="mono muted">{p.sku}</td>
                <td><span className="pitem"><img src={img(p.image, 80, 80)} alt="" />{p.name} <span className="muted mono">{p.unit}</span></span></td>
                <td className="muted">{categories.find((c) => c.id === p.categoryId)?.name}</td>
                <td className="right"><Price value={p.price} /></td>
                <td className="right mono">{p.stock}</td>
                <td>{p.active ? <Pill tone="moss">Listed</Pill> : <Pill>Archived</Pill>}</td>
                <td className="right" onClick={(e) => e.stopPropagation()}>
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => {
                      setProductActive(p.id, !p.active);
                      toast(p.active ? `${p.name} archived and hidden from the shop` : `${p.name} is listed again`);
                    }}
                  >
                    {p.active ? 'Archive' : 'Restore'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="table-empty">No products here.</p>}
      </div>
      {editing && <ProductModal initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
