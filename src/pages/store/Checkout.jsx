import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Banknote, Check } from 'lucide-react';
import AddressForm, { blankAddress } from '../../components/AddressForm.jsx';
import { Price } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useCart, addressText, zoneName } from '../../store/selectors.js';
import { useDb } from '../../store/store.js';
import { placeOrder, saveAddress, setCartQty, StockError } from '../../store/actions.js';
import { img } from '../../lib/img.js';

export default function Checkout() {
  const { user } = useAuth();
  const { key, lines, subtotal } = useCart();
  const zones = useDb((d) => d.zones);
  const navigate = useNavigate();
  const toast = useToast();
  const saved = user.addresses || [];
  const [choice, setChoice] = useState(saved[0]?.id || 'new');
  const [draft, setDraft] = useState(blankAddress);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [stockProblems, setStockProblems] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!lines.length && !busy) return <Navigate to="/cart" replace />;

  const address = choice === 'new' ? draft : saved.find((a) => a.id === choice);
  const zone = zones.find((z) => z.id === address?.zoneId);
  const fee = zone?.fee || 0;

  const submit = (e) => {
    e.preventDefault();
    setError('');
    setStockProblems(null);
    try {
      setBusy(true);
      let target = address;
      if (choice === 'new' && remember) {
        target = saveAddress(user.id, draft);
        setChoice(target.id);
      }
      const order = placeOrder(user.id, { address: target });
      toast(`Order ${order.code} placed`);
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    } catch (err) {
      setBusy(false);
      if (err instanceof StockError) setStockProblems(err.problems);
      else setError(err.message);
    }
  };

  const fixBasket = () => {
    for (const p of stockProblems) setCartQty(key, p.productId, p.available);
    navigate('/cart');
  };

  return (
    <div className="shell page">
      <div className="page__head">
        <h1 className="page__title">Checkout</h1>
        <Link to="/cart" className="btn btn--link">Back to basket</Link>
      </div>

      <form className="checkout" onSubmit={submit}>
        <section className="steps">
          {stockProblems && (
            <div className="notice notice--error stock-problems" role="alert">
              <strong>Some items sold out while you were shopping.</strong>
              <ul>
                {stockProblems.map((p) => (
                  <li key={p.productId}>
                    {p.name}: you asked for {p.wanted}, {p.available === 0 ? 'none left' : `only ${p.available} left`}
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn--sm" onClick={fixBasket}>Update my basket</button>
            </div>
          )}

          <fieldset className="step">
            <legend><span className="mono">01</span> Delivery address</legend>
            {saved.length > 0 && (
              <div className="choices">
                {saved.map((a) => (
                  <label key={a.id} className={`choice ${choice === a.id ? 'choice--on' : ''}`}>
                    <input type="radio" name="addr" checked={choice === a.id} onChange={() => setChoice(a.id)} />
                    <span className="choice__body">
                      <strong>{a.label}</strong>
                      <span>{addressText(a)}</span>
                      <span className="muted">{zoneName(zones, a.zoneId)}</span>
                    </span>
                    {choice === a.id && <Check size={16} className="choice__tick" />}
                  </label>
                ))}
                <label className={`choice ${choice === 'new' ? 'choice--on' : ''}`}>
                  <input type="radio" name="addr" checked={choice === 'new'} onChange={() => setChoice('new')} />
                  <span className="choice__body"><strong>A different address</strong></span>
                </label>
              </div>
            )}
            {choice === 'new' && (
              <div className="step__form">
                <AddressForm value={draft} onChange={setDraft} />
                <label className="checkbox" style={{ marginTop: 14 }}>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Save this address to my account
                </label>
              </div>
            )}
            <p className="step__phone muted">We’ll call <span className="mono">{user.phone}</span> if the driver can’t find you.</p>
          </fieldset>

          <fieldset className="step">
            <legend><span className="mono">02</span> Payment</legend>
            <div className="choice choice--on choice--static">
              <Banknote size={20} />
              <span className="choice__body">
                <strong>Cash on delivery</strong>
                <span className="muted">Pay the driver when your order arrives. Please have the exact amount ready if you can.</span>
              </span>
              <Check size={16} className="choice__tick" />
            </div>
          </fieldset>
          {error && <p className="notice notice--error" role="alert">{error}</p>}
        </section>

        <aside className="summary">
          <h3>Your order</h3>
          <ul className="summary__lines">
            {lines.map(({ product: p, qty }) => (
              <li key={p.id}>
                <img src={img(p.image, 96, 96)} alt="" />
                <span><span className="mono">{qty} ×</span> {p.name}</span>
                <Price value={p.price * qty} />
              </li>
            ))}
          </ul>
          <dl>
            <div><dt>Subtotal</dt><dd><Price value={subtotal} /></dd></div>
            <div>
              <dt>Delivery{zone ? ` · ${zone.name}` : ''}</dt>
              <dd>{zone ? <Price value={fee} /> : <span className="muted">choose a zone</span>}</dd>
            </div>
            <div className="summary__total"><dt>Pay on delivery</dt><dd><Price value={subtotal + fee} /></dd></div>
          </dl>
          <button className="btn btn--olive btn--lg btn--block" type="submit" disabled={busy}>
            Place order
          </button>
          <p className="summary__note">Stock is checked again when you place the order.</p>
        </aside>
      </form>
    </div>
  );
}
