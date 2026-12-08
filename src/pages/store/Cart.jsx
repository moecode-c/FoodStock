import { Link, useNavigate } from 'react-router-dom';
import { Trash2, AlertTriangle } from 'lucide-react';
import { Empty, Price, Stepper } from '../../components/ui/index.jsx';
import { useCart } from '../../store/selectors.js';
import { useAuth } from '../../store/auth.jsx';
import { removeFromCart, setCartQty } from '../../store/actions.js';
import { useDb } from '../../store/store.js';
import { img } from '../../lib/img.js';
import { plural } from '../../lib/format.js';

export default function Cart() {
  const { key, lines, count, subtotal } = useCart();
  const { user } = useAuth();
  const zones = useDb((d) => d.zones);
  const navigate = useNavigate();
  const problems = lines.filter((l) => !l.product.active || l.product.stock < l.qty);
  const minFee = Math.min(...zones.map((z) => z.fee));

  const fixAll = () => {
    for (const l of problems) setCartQty(key, l.productId, l.product.active ? l.product.stock : 0);
  };

  if (!lines.length) {
    return (
      <div className="shell page">
        <h1 className="page__title">Basket</h1>
        <Empty title="Your basket is empty" action={<Link to="/shop" className="btn btn--olive">Start shopping</Link>}>
          Add a few things and they’ll wait here until you check out.
        </Empty>
      </div>
    );
  }

  return (
    <div className="shell page">
      <div className="page__head">
        <h1 className="page__title">Basket</h1>
        <span className="mono muted">{plural(count, 'item')}</span>
      </div>

      <div className="checkout">
        <section>
          {problems.length > 0 && (
            <div className="notice notice--warn cart__notice">
              <AlertTriangle size={16} />
              <span>
                {problems.length === 1 ? 'One item has' : `${problems.length} items have`} less stock than you asked for.
              </span>
              <button className="btn btn--sm btn--ghost" onClick={fixAll}>Adjust to what’s available</button>
            </div>
          )}
          <ul className="lines">
            {lines.map(({ product: p, qty }) => {
              const short = !p.active || p.stock < qty;
              return (
                <li key={p.id} className={`line ${short ? 'line--short' : ''}`}>
                  <Link to={`/product/${p.id}`} className="line__img">
                    <img src={img(p.image, 200, 200)} alt="" />
                  </Link>
                  <div className="line__info">
                    <Link to={`/product/${p.id}`} className="line__name">{p.name}</Link>
                    <span className="mono muted line__unit">{p.unit} · <Price value={p.price} /></span>
                    {short && (
                      <span className="line__warn">
                        {p.stock <= 0 || !p.active ? 'Out of stock. Remove it to continue.' : `Only ${p.stock} available.`}
                      </span>
                    )}
                  </div>
                  <Stepper value={qty} min={1} max={Math.max(p.stock, qty)} onChange={(q) => setCartQty(key, p.id, q)} />
                  <Price value={p.price * qty} className="line__total" />
                  <button className="icon-btn" aria-label={`Remove ${p.name}`} onClick={() => removeFromCart(key, p.id)}>
                    <Trash2 size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
          <Link to="/shop" className="btn btn--link">Keep shopping</Link>
        </section>

        <aside className="summary">
          <h3>Summary</h3>
          <dl>
            <div><dt>Subtotal</dt><dd><Price value={subtotal} /></dd></div>
            <div><dt>Delivery</dt><dd className="muted">from EGP {minFee}, set by zone</dd></div>
            <div className="summary__total"><dt>Estimated total</dt><dd><Price value={subtotal + minFee} /></dd></div>
          </dl>
          {user && user.role !== 'customer' ? (
            <p className="notice notice--info">You’re signed in as staff. Sign in with a customer account to place orders.</p>
          ) : (
            <button
              className="btn btn--olive btn--lg btn--block"
              disabled={problems.length > 0}
              onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}
            >
              {user ? 'Checkout' : 'Sign in to check out'}
            </button>
          )}
          <p className="summary__note">Payment is cash on delivery. Nothing is charged now.</p>
        </aside>
      </div>
    </div>
  );
}
