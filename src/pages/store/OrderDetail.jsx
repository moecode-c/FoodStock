import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import OrderProgress, { Timeline } from '../../components/OrderProgress.jsx';
import { Price, StatusPill } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { addressText, zoneName } from '../../store/selectors.js';
import { cancelOrder } from '../../store/actions.js';
import { dateTime, moneyText } from '../../lib/format.js';
import { img } from '../../lib/img.js';
import NotFound from './NotFound.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { orders, zones, users } = useDb();
  const toast = useToast();
  const order = orders.find((o) => o.id === id && o.customerId === user.id);
  if (!order) return <NotFound />;
  const agent = users.find((u) => u.id === order.agentId);

  const cancel = () => {
    if (!confirm(`Cancel order ${order.code}?`)) return;
    try {
      cancelOrder(order.id, user.id);
      toast(`Order ${order.code} cancelled`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div className="shell page">
      {params.get('placed') && order.status === 'pending' && (
        <div className="placed">
          <CheckCircle2 size={22} />
          <div>
            <strong>Thanks, your order is in.</strong>
            <span>Have {moneyText(order.total)} ready in cash. We’ll notify you as it moves through the warehouse.</span>
          </div>
        </div>
      )}
      <div className="page__head">
        <div>
          <p className="eyebrow">Placed {dateTime(order.createdAt)}</p>
          <h1 className="page__title mono-title">{order.code}</h1>
        </div>
        <StatusPill status={order.status} />
      </div>

      <OrderProgress order={order} />

      {order.status === 'out_for_delivery' && agent && (
        <p className="notice notice--info od__agent">
          {agent.name} is on the way · <span className="mono">{agent.phone}</span>
        </p>
      )}
      {order.deliveryAttempts.some((a) => a.outcome === 'failed') && order.status === 'preparing' && (
        <p className="notice notice--warn od__agent">We couldn’t deliver on the last attempt. Your order is back at the warehouse and will be sent out again shortly.</p>
      )}

      <div className="od">
        <section>
          <h3 className="od__h">Items</h3>
          <ul className="od__items">
            {order.items.map((it) => (
              <li key={it.productId}>
                <img src={img(it.image, 120, 120)} alt="" />
                <span className="od__info">
                  <Link to={`/product/${it.productId}`}>{it.name}</Link>
                  <span className="mono muted">{it.unit} · {it.qty} × EGP {it.price.toFixed(2)}</span>
                </span>
                <Price value={it.price * it.qty} />
              </li>
            ))}
          </ul>
          <dl className="od__totals">
            <div><dt>Subtotal</dt><dd><Price value={order.subtotal} /></dd></div>
            <div><dt>Delivery · {zoneName(zones, order.address.zoneId)}</dt><dd><Price value={order.deliveryFee} /></dd></div>
            <div className="od__grand"><dt>{order.status === 'delivered' ? 'Paid in cash' : 'Pay on delivery'}</dt><dd><Price value={order.total} /></dd></div>
          </dl>
        </section>
        <aside className="od__side">
          <div className="od__block">
            <h3 className="od__h">Deliver to</h3>
            <p>{order.customerName}</p>
            <p>{addressText(order.address)}</p>
            <p>{zoneName(zones, order.address.zoneId)}</p>
            {order.address.notes && <p className="muted">“{order.address.notes}”</p>}
            <p className="mono">{order.phone}</p>
          </div>
          <div className="od__block">
            <h3 className="od__h">Payment</h3>
            <p>Cash on delivery</p>
          </div>
          <div className="od__block">
            <h3 className="od__h">History</h3>
            <Timeline order={order} />
          </div>
          {order.status === 'pending' && (
            <button className="btn btn--danger btn--block" onClick={cancel}>Cancel order</button>
          )}
        </aside>
      </div>
    </div>
  );
}
