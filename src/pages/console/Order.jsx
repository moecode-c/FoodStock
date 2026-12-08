import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, PackageCheck, ClipboardCheck, Send, Ban } from 'lucide-react';
import { PageHead } from '../../layouts/ConsoleLayout.jsx';
import { Timeline } from '../../components/OrderProgress.jsx';
import { Empty, Price, StagePill } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { addressText, zoneName } from '../../store/selectors.js';
import { assignAgent, cancelOrder, markPacked, verifyOrder } from '../../store/actions.js';
import { stageOf } from '../../lib/status.js';
import { dateTime, money } from '../../lib/format.js';
import { img } from '../../lib/img.js';

export function AgentPicker({ order, onDone }) {
  const { user } = useAuth();
  const { users, orders } = useDb();
  const toast = useToast();
  const agents = users.filter((u) => u.role === 'agent' && u.active);
  const load = (id) => orders.filter((o) => o.status === 'out_for_delivery' && o.agentId === id).length;
  const lastFailed = [...order.deliveryAttempts].reverse().find((a) => a.outcome === 'failed');
  const [agentId, setAgentId] = useState(() => [...agents].sort((a, b) => load(a.id) - load(b.id))[0]?.id || '');
  return (
    <div className="assign">
      <select className="select" value={agentId} onChange={(e) => setAgentId(e.target.value)} aria-label="Delivery agent">
        {agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} · {load(a.id)} on the road{lastFailed?.agentId === a.id ? ' · last attempt' : ''}
          </option>
        ))}
      </select>
      <button
        className="btn btn--olive"
        disabled={!agentId}
        onClick={() => {
          try {
            assignAgent(order.id, agentId, user.id);
            toast(`${order.code} dispatched`);
            onDone?.();
          } catch (e) {
            toast(e.message, 'error');
          }
        }}
      >
        <Send size={15} /> {lastFailed ? 'Re-dispatch' : 'Dispatch'}
      </button>
    </div>
  );
}

export default function ConsoleOrder() {
  const { id } = useParams();
  const { user } = useAuth();
  const { orders, users, zones, products, warehouse } = useDb();
  const toast = useToast();
  const order = orders.find((o) => o.id === id);
  const [picked, setPicked] = useState({});
  if (!order) return <Empty title="Order not found" action={<Link className="btn btn--ghost" to="/console/orders">Back to orders</Link>} />;

  const stage = stageOf(order);
  const name = (uid) => users.find((u) => u.id === uid)?.name || '—';
  const allPicked = order.items.every((it) => picked[it.productId]);
  const run = (fn, msg) => {
    try {
      fn();
      toast(msg);
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const isAdmin = user.role === 'admin';

  return (
    <>
      <Link to="/console/orders" className="back no-print"><ArrowLeft size={15} /> Orders</Link>
      <PageHead eyebrow={`Placed ${dateTime(order.createdAt)}`} title={<span className="mono-title">{order.code}</span>}>
        <StagePill order={order} />
        <button className="btn btn--ghost" onClick={() => window.print()}><Printer size={15} /> Pick list & dispatch sheet</button>
      </PageHead>

      {/* Next action for this stage */}
      <div className="next no-print">
        {stage === 'pending' && (
          <>
            <div><strong>Verify this order</strong><span>Check the lines and address, then start picking.</span></div>
            <div className="next__btns">
              {isAdmin && <button className="btn btn--danger" onClick={() => confirm(`Cancel ${order.code}? Stock goes back on the shelf.`) && run(() => cancelOrder(order.id, user.id), 'Order cancelled')}><Ban size={15} /> Cancel</button>}
              <button className="btn btn--olive" onClick={() => run(() => verifyOrder(order.id, user.id), 'Verified. Customer sees “Preparing”.')}><ClipboardCheck size={15} /> Verify & start picking</button>
            </div>
          </>
        )}
        {stage === 'preparing' && (
          <>
            <div><strong>Pick and pack</strong><span>Tick each line as it goes in the bag. {Object.values(picked).filter(Boolean).length}/{order.items.length} picked.</span></div>
            <button className="btn btn--olive" disabled={!allPicked} onClick={() => run(() => markPacked(order.id, user.id), 'Packed. Waiting for an agent.')}><PackageCheck size={15} /> Mark as packed</button>
          </>
        )}
        {(stage === 'packed' || stage === 'redispatch') && (
          <>
            <div>
              <strong>{stage === 'redispatch' ? 'Delivery failed. Send it out again.' : 'Ready to dispatch'}</strong>
              <span>{isAdmin ? 'Assign a delivery agent.' : 'Waiting for the administrator to assign an agent.'}</span>
            </div>
            {isAdmin && <AgentPicker order={order} />}
          </>
        )}
        {stage === 'out_for_delivery' && (
          <div><strong>Out with {name(order.agentId)}</strong><span>Since {dateTime(order.assignedAt)} · collecting EGP {money(order.total)}</span></div>
        )}
        {stage === 'delivered' && <div><strong>Delivered {dateTime(order.deliveredAt)}</strong><span>Cash collected by {name(order.deliveryAttempts.at(-1)?.agentId)}.</span></div>}
        {stage === 'cancelled' && <div><strong>Cancelled {dateTime(order.cancelledAt)}</strong><span>Stock was returned to inventory.</span></div>}
      </div>

      <div className="cgrid no-print">
        <section className="cpanel">
          <h3 className="cpanel__h">Lines</h3>
          <table className="table picktable">
            <thead>
              <tr>
                {stage === 'preparing' && <th aria-label="Picked" />}
                <th>SKU</th><th>Item</th><th className="right">Qty</th><th className="right">On shelf</th><th className="right">Line total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => {
                const p = products.find((x) => x.id === it.productId);
                return (
                  <tr key={it.productId} className={picked[it.productId] ? 'is-picked' : ''}>
                    {stage === 'preparing' && (
                      <td>
                        <input type="checkbox" className="pick" aria-label={`Picked ${it.name}`} checked={!!picked[it.productId]} onChange={(e) => setPicked({ ...picked, [it.productId]: e.target.checked })} />
                      </td>
                    )}
                    <td className="mono muted">{it.sku}</td>
                    <td>
                      <span className="pitem"><img src={img(it.image, 80, 80)} alt="" />{it.name} <span className="muted mono">{it.unit}</span></span>
                    </td>
                    <td className="right mono"><strong>{it.qty}</strong></td>
                    <td className="right mono muted">{p ? p.stock : '—'}</td>
                    <td className="right"><Price value={it.price * it.qty} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <dl className="ctotals">
            <div><dt>Subtotal</dt><dd><Price value={order.subtotal} /></dd></div>
            <div><dt>Delivery</dt><dd><Price value={order.deliveryFee} /></dd></div>
            <div className="ctotals__grand"><dt>Collect in cash</dt><dd><Price value={order.total} /></dd></div>
          </dl>
        </section>
        <aside className="cstack">
          <section className="cpanel">
            <h3 className="cpanel__h">Customer</h3>
            <p><strong>{order.customerName}</strong></p>
            <p className="mono">{order.phone}</p>
            <p>{addressText(order.address)}</p>
            <p className="muted">{zoneName(zones, order.address.zoneId)}</p>
            {order.address.notes && <p className="cnote">“{order.address.notes}”</p>}
          </section>
          <section className="cpanel">
            <h3 className="cpanel__h">Handled by</h3>
            <dl className="kv">
              <div><dt>Verified</dt><dd>{order.verifiedBy ? name(order.verifiedBy) : '—'}</dd></div>
              <div><dt>Packed</dt><dd>{order.packedBy ? name(order.packedBy) : '—'}</dd></div>
              <div><dt>Agent</dt><dd>{order.agentId ? name(order.agentId) : '—'}</dd></div>
              <div><dt>Attempts</dt><dd>{order.deliveryAttempts.length}</dd></div>
            </dl>
          </section>
          <section className="cpanel">
            <h3 className="cpanel__h">History</h3>
            <Timeline order={order} users={users} />
          </section>
        </aside>
      </div>

      {/* Printable pick list & dispatch sheet */}
      <div className="sheet print-only">
        <header className="sheet__head">
          <div>
            <h1>Pick list & dispatch sheet</h1>
            <p>{warehouse.name} · {warehouse.address}</p>
          </div>
          <div className="sheet__code">
            <span className="mono">{order.code}</span>
            <span>{dateTime(order.createdAt)}</span>
          </div>
        </header>
        <table className="sheet__table">
          <thead><tr><th>✓</th><th>SKU</th><th>Item</th><th>Pack</th><th>Qty</th></tr></thead>
          <tbody>
            {order.items.map((it) => (
              <tr key={it.productId}><td className="box" /><td className="mono">{it.sku}</td><td>{it.name}</td><td>{it.unit}</td><td className="mono"><strong>{it.qty}</strong></td></tr>
            ))}
          </tbody>
        </table>
        <div className="sheet__grid">
          <div>
            <h3>Deliver to</h3>
            <p>{order.customerName} · {order.phone}</p>
            <p>{addressText(order.address)}</p>
            <p>{zoneName(zones, order.address.zoneId)}</p>
            {order.address.notes && <p>Note: {order.address.notes}</p>}
          </div>
          <div>
            <h3>Cash on delivery</h3>
            <p className="sheet__cash mono">EGP {money(order.total)}</p>
            <p>{order.items.length} lines · {order.items.reduce((a, i) => a + i.qty, 0)} units</p>
          </div>
        </div>
        <div className="sheet__sign">
          <span>Picked by</span><span>Packed by</span><span>Agent</span><span>Customer signature</span>
        </div>
      </div>
    </>
  );
}
