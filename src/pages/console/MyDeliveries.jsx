import { useState } from 'react';
import { Phone, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { Field, Modal, Pill } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { addressText, zoneName } from '../../store/selectors.js';
import { markDelivered, markFailedAttempt } from '../../store/actions.js';
import { startOfDay } from '../../lib/metrics.js';
import { dateTime, money, relative } from '../../lib/format.js';

const REASONS = ['Customer not answering the phone', 'Nobody at the address', 'Wrong or incomplete address', 'Customer refused the order', 'Building or gate closed'];

function FailModal({ order, onClose }) {
  const { user } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [other, setOther] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal
      title={`Couldn’t deliver ${order.code}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Back</button>
          <button
            className="btn btn--danger"
            onClick={() => {
              try {
                markFailedAttempt(order.id, user.id, reason === 'other' ? other : reason);
                toast('Logged. The order goes back to dispatch.');
                onClose();
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            Log failed attempt
          </button>
        </>
      }
    >
      <div className="reasons">
        {REASONS.map((r) => (
          <label key={r} className={`choice ${reason === r ? 'choice--on' : ''}`}>
            <input type="radio" checked={reason === r} onChange={() => setReason(r)} /> <span className="choice__body">{r}</span>
          </label>
        ))}
        <label className={`choice ${reason === 'other' ? 'choice--on' : ''}`}>
          <input type="radio" checked={reason === 'other'} onChange={() => setReason('other')} /> <span className="choice__body">Something else</span>
        </label>
        {reason === 'other' && (
          <Field label="What happened?"><input className="input" value={other} onChange={(e) => setOther(e.target.value)} autoFocus /></Field>
        )}
      </div>
      <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>The admin will reschedule it and the customer is told we’ll try again.</p>
      {error && <p className="notice notice--error" style={{ marginTop: 12 }}>{error}</p>}
    </Modal>
  );
}

export default function MyDeliveries() {
  const { user } = useAuth();
  const { orders, zones } = useDb();
  const toast = useToast();
  const [tab, setTab] = useState('road');
  const [failing, setFailing] = useState(null);
  const today = startOfDay().getTime();

  const mine = orders.filter((o) => o.status === 'out_for_delivery' && o.agentId === user.id).sort((a, b) => a.assignedAt.localeCompare(b.assignedAt));
  const history = orders
    .flatMap((o) => o.deliveryAttempts.filter((a) => a.agentId === user.id).map((a) => ({ ...a, order: o })))
    .sort((a, b) => b.at.localeCompare(a.at));
  const doneToday = history.filter((h) => h.outcome === 'delivered' && new Date(h.at).getTime() >= today);
  const toCollect = mine.reduce((a, o) => a + o.total, 0);
  const collected = doneToday.reduce((a, h) => a + h.order.total, 0);

  return (
    <>
      <PageHead eyebrow={user.name} title="My deliveries" />
      <div className="stats">
        <div><span className="eyebrow">On the road</span><strong className="mono">{mine.length}</strong></div>
        <div><span className="eyebrow">Cash to collect</span><strong className="mono">EGP {money(toCollect)}</strong></div>
        <div><span className="eyebrow">Delivered today</span><strong className="mono">{doneToday.length}</strong></div>
        <div><span className="eyebrow">Collected today</span><strong className="mono">EGP {money(collected)}</strong></div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'road', label: 'Assigned to me', count: mine.length }, { id: 'history', label: 'History', count: history.length }]} />

      {tab === 'road' &&
        (mine.length === 0 ? (
          <p className="muted cempty">No deliveries assigned right now. New ones show up here and in your notifications.</p>
        ) : (
          <div className="runs">
            {mine.map((o, i) => (
              <article key={o.id} className="run">
                <header className="run__head">
                  <span className="run__no mono">{String(i + 1).padStart(2, '0')}</span>
                  <span className="mono run__code">{o.code}</span>
                  <span className="muted">assigned {relative(o.assignedAt)}</span>
                </header>
                <div className="run__body">
                  <div className="run__who">
                    <strong>{o.customerName}</strong>
                    <a href={`tel:${o.phone}`} className="run__phone"><Phone size={14} /> <span className="mono">{o.phone}</span></a>
                  </div>
                  <p className="run__addr"><MapPin size={15} /> {addressText(o.address)} · <strong>{zoneName(zones, o.address.zoneId)}</strong></p>
                  {o.address.notes && <p className="cnote">“{o.address.notes}”</p>}
                  <p className="muted run__items">{o.items.map((it) => `${it.qty} × ${it.name}`).join(', ')}</p>
                </div>
                <footer className="run__foot">
                  <div className="run__cash">
                    <span className="eyebrow">Collect in cash</span>
                    <strong className="mono">EGP {money(o.total)}</strong>
                  </div>
                  <div className="run__btns">
                    <button className="btn btn--ghost" onClick={() => setFailing(o)}><XCircle size={16} /> Couldn’t deliver</button>
                    <button
                      className="btn btn--olive"
                      onClick={() => {
                        if (!confirm(`Confirm ${o.code} delivered and EGP ${money(o.total)} collected?`)) return;
                        try {
                          markDelivered(o.id, user.id);
                          toast(`${o.code} delivered`);
                        } catch (e) {
                          toast(e.message, 'error');
                        }
                      }}
                    >
                      <CheckCircle2 size={16} /> Delivered · cash collected
                    </button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        ))}

      {tab === 'history' && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>When</th><th>Order</th><th>Customer</th><th>Outcome</th><th>Note</th></tr></thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={i}>
                  <td className="mono muted">{dateTime(h.at)}</td>
                  <td className="mono">{h.order.code}</td>
                  <td>{h.order.customerName}</td>
                  <td>{h.outcome === 'delivered' ? <Pill tone="moss">Delivered</Pill> : <Pill tone="rust">Failed</Pill>}</td>
                  <td className="muted">{h.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!history.length && <p className="table-empty">No deliveries yet.</p>}
        </div>
      )}
      {failing && <FailModal order={failing} onClose={() => setFailing(null)} />}
    </>
  );
}
