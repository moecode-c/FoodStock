import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import ProductCard from '../../components/ProductCard.jsx';
import { Empty } from '../../components/ui/index.jsx';
import { useDb } from '../../store/store.js';

const SORTS = {
  featured: { label: 'Featured', fn: (a, b) => (b.stock > 0) - (a.stock > 0) },
  'price-asc': { label: 'Price, low to high', fn: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price, high to low', fn: (a, b) => b.price - a.price },
  name: { label: 'Name, A–Z', fn: (a, b) => a.name.localeCompare(b.name) },
};

export default function Shop() {
  const { products, categories } = useDb();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const cat = params.get('cat') || '';
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'featured';
  const inStock = params.get('stock') === '1';

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const active = useMemo(() => products.filter((p) => p.active), [products]);
  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return active
      .filter((p) => !cat || p.categoryId === cat)
      .filter((p) => !inStock || p.stock > 0)
      .filter((p) => {
        const hay = `${p.name} ${p.description} ${p.origin} ${p.sku}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .sort(SORTS[sort].fn);
  }, [active, q, cat, inStock, sort]);

  const category = categories.find((c) => c.id === cat);

  return (
    <div className="shell shop">
      <aside className="shop__side">
        <p className="eyebrow">Aisles</p>
        <ul className="shop__cats">
          <li>
            <button className={!cat ? 'active' : ''} onClick={() => set('cat', '')}>
              All products <span className="mono">{active.length}</span>
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button className={cat === c.id ? 'active' : ''} onClick={() => set('cat', c.id)}>
                {c.name} <span className="mono">{active.filter((p) => p.categoryId === c.id).length}</span>
              </button>
            </li>
          ))}
        </ul>
        <label className="checkbox shop__toggle">
          <input type="checkbox" checked={inStock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} />
          Only show what’s in stock
        </label>
      </aside>

      <section className="shop__main">
        <header className="shop__head">
          <div>
            <p className="eyebrow">{category ? 'Aisle' : 'Catalogue'}</p>
            <h1>{category ? category.name : q ? `“${q}”` : 'Everything we stock'}</h1>
            {category && <p className="muted shop__blurb">{category.blurb}</p>}
          </div>
        </header>
        <div className="shop__bar">
          <span className="mono muted">{results.length} {results.length === 1 ? 'product' : 'products'}</span>
          {q && (
            <button className="chip" onClick={() => set('q', '')}>
              Search: {q} <X size={13} />
            </button>
          )}
          <label className="shop__sort">
            <span className="muted">Sort</span>
            <select className="select" value={sort} onChange={(e) => set('sort', e.target.value === 'featured' ? '' : e.target.value)}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </label>
        </div>

        {results.length ? (
          <div className="grid">
            {results.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <Empty
            title="Nothing matches that"
            action={<Link to="/shop" className="btn btn--ghost">Clear filters</Link>}
          >
            Try a shorter search, or look in another aisle.
          </Empty>
        )}
      </section>
    </div>
  );
}
