import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Truck, Banknote, ShieldCheck } from 'lucide-react';
import ProductCard, { StockNote } from '../../components/ProductCard.jsx';
import { Price, Stepper } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useDb } from '../../store/store.js';
import { useCart } from '../../store/selectors.js';
import { addToCart } from '../../store/actions.js';
import { img } from '../../lib/img.js';
import NotFound from './NotFound.jsx';
import { FadeImg } from '../../components/Motion.jsx';

export default function Product() {
  const { id } = useParams();
  const { products, categories } = useDb();
  const { key, lines } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const product = products.find((p) => p.id === id && p.active);
  if (!product) return <NotFound />;

  const category = categories.find((c) => c.id === product.categoryId);
  const inCart = lines.find((l) => l.productId === product.id)?.qty || 0;
  const room = Math.max(0, product.stock - inCart);
  const related = products.filter((p) => p.active && p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);

  const add = () => {
    try {
      const r = addToCart(key, product.id, Math.min(qty, room));
      toast(r.capped ? `Only ${product.stock} available. Basket updated.` : `${qty} × ${product.name} added`);
      setQty(1);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div className="shell">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/shop">Shop</Link>
        <span>/</span>
        <Link to={`/shop?cat=${category.id}`}>{category.name}</Link>
        <span>/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="pdp">
        <div className="pdp__media">
          <FadeImg key={product.id} src={img(product.image, 1100, 1000)} alt={product.name} />
        </div>
        <div className="pdp__info">
          <p className="eyebrow">{category.name}</p>
          <h1>{product.name}</h1>
          <p className="pdp__unit mono">{product.unit}</p>
          <div className="pdp__price">
            <Price value={product.price} />
            <StockNote product={product} />
          </div>
          <p className="pdp__desc">{product.description}</p>

          <div className="pdp__buy">
            <Stepper size="lg" value={qty} min={1} max={Math.max(1, room)} onChange={setQty} />
            <button className="btn btn--olive btn--lg pdp__add" onClick={add} disabled={room <= 0}>
              {product.stock <= 0 ? 'Out of stock' : room <= 0 ? 'All available stock is in your basket' : 'Add to basket'}
            </button>
          </div>
          {inCart > 0 && (
            <p className="pdp__incart">
              {inCart} in your basket · <Link to="/cart" className="btn btn--link">View basket</Link>
            </p>
          )}

          <dl className="specs">
            <div><dt>SKU</dt><dd className="mono">{product.sku}</dd></div>
            <div><dt>Origin</dt><dd>{product.origin || '—'}</dd></div>
            <div><dt>Pack</dt><dd>{product.unit}</dd></div>
            <div><dt>Aisle</dt><dd>{category.name}</dd></div>
          </dl>

          <ul className="assurances">
            <li><Truck size={17} /> Same-day delivery on orders before 6 pm</li>
            <li><Banknote size={17} /> Pay in cash when it arrives</li>
            <li><ShieldCheck size={17} /> Not right? Tell the driver and we take it back</li>
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section__head">
            <h2>More from {category.name}</h2>
            <Link to={`/shop?cat=${category.id}`} className="btn btn--link">See the aisle</Link>
          </div>
          <div className="grid">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
