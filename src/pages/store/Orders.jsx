import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Empty, Price, StatusPill } from '../../components/ui/index.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { date, plural } from '../../lib/format.js';
import { img } from '../../lib/img.js';

export default function Orders() {
  const { user } = useAuth();
  const orders = useDb((d) => d.orders)
    .filter((o) => o.customerId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const past = orders.filter((o) => ['delivered', 'cancelled'].includes(o.status));

  const List = ({ items }) => (
    <ul className="olist">
      {items.map((o) => (
        <li key={o.id}>
          <Link to={`/orders/${o.id}`} className="orow">
            <span className="orow__code mono">{o.code}</span>
            <span className="orow__thumbs">
              {o.items.slice(0, 4).map((it) => <img key={it.productId} src={img(it.image, 80, 80)} alt="" />)}
              {o.items.length > 4 && <span className="mono">+{o.items.length - 4}</span>}
            </span>
            <span className="orow__meta">
              <span>{date(o.createdAt)}</span>
              <span className="muted">{plural(o.items.reduce((a, i) => a + i.qty, 0), 'item')}</span>
            </span>
            <StatusPill status={o.status} />
            <Price value={o.total} className="orow__total" />
            <ArrowRight size={16} className="orow__go" />
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="shell page">
      <div className="page__head">
        <h1 className="page__title">Your orders</h1>
        <span className="mono muted">{plural(orders.length, 'order')}</span>
      </div>
      {!orders.length ? (
        <Empty title="No orders yet" action={<Link to="/shop" className="btn btn--olive">Start shopping</Link>}>
          When you place an order you can follow it here, from the warehouse to your door.
        </Empty>
      ) : (
        <>
          {open.length > 0 && (
            <section className="ogroup">
              <h2 className="eyebrow">On the way</h2>
              <List items={open} />
            </section>
          )}
          {past.length > 0 && (
            <section className="ogroup">
              <h2 className="eyebrow">Past orders</h2>
              <List items={past} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
