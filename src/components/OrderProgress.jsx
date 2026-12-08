import { Check } from 'lucide-react';
import { STATUSES, STATUS_LABEL } from '../lib/status.js';
import { dateTime } from '../lib/format.js';

// The four customer-facing stages, with the time each was reached.
export default function OrderProgress({ order }) {
  const reached = (status) => {
    if (status === 'pending') return order.createdAt;
    if (status === 'preparing') return order.verifiedAt;
    if (status === 'out_for_delivery') return order.status === 'out_for_delivery' || order.status === 'delivered' ? order.assignedAt || [...order.timeline].reverse().find((t) => t.status === 'out_for_delivery')?.at : null;
    if (status === 'delivered') return order.deliveredAt;
    return null;
  };
  const current = STATUSES.indexOf(order.status);

  if (order.status === 'cancelled') {
    return (
      <div className="progress progress--cancelled">
        <p>This order was cancelled on {dateTime(order.cancelledAt)}. Nothing is owed.</p>
      </div>
    );
  }

  return (
    <ol className="progress">
      {STATUSES.map((s, i) => {
        const state = i < current || order.status === 'delivered' ? 'done' : i === current ? 'now' : 'next';
        const at = state !== 'next' ? reached(s) : null;
        return (
          <li key={s} className={`progress__step progress__step--${state}`} style={{ '--i': i }}>
            <span className="progress__dot">{state === 'done' ? <Check size={13} strokeWidth={3} /> : <span />}</span>
            <span className="progress__label">{STATUS_LABEL[s]}</span>
            <span className="progress__time mono">{at ? dateTime(at) : '—'}</span>
          </li>
        );
      })}
    </ol>
  );
}

export const TIMELINE_LABEL = {
  pending: 'Order placed',
  preparing: 'Verified · preparing',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  failed_attempt: 'Delivery attempt failed',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function Timeline({ order, users }) {
  const name = (id) => users?.find((u) => u.id === id)?.name;
  return (
    <ol className="timeline">
      {[...order.timeline].reverse().map((t, i) => (
        <li key={i} className={`timeline__item timeline__item--${t.status}`}>
          <span className="timeline__time mono">{dateTime(t.at)}</span>
          <span className="timeline__what">
            <strong>{TIMELINE_LABEL[t.status] || t.status}</strong>
            <span>{t.note}{users && name(t.by) ? ` · ${name(t.by)}` : ''}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
