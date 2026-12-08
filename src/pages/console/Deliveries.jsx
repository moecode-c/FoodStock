import { Link } from 'react-router-dom';
import { PageHead } from '../../layouts/ConsoleLayout.jsx';
import { AgentPicker } from './Order.jsx';
import { Pill, Price } from '../../components/ui/index.jsx';
import { useDb } from '../../store/store.js';
import { zoneName } from '../../store/selectors.js';
import { stageOf } from '../../lib/status.js';
import { dateTime, initials, money, relative } from '../../lib/format.js';

export default function Deliveries() {
  const { orders, users, zones } = useDb();
  const agents = users.filter((u) => u.role === 'agent');
  const ready = orders
    .filter((o) => ['packed', 'redispatch'].includes(stageOf(o)))
    .sort((a, b) => (stageOf(b) === 'redispatch') - (stageOf(a) === 'redispatch') || a.packedAt.localeCompare(b.packedAt));
  const road = orders.filter((o) => o.status === 'out_for_delivery');
  const attempts = orders
    .flatMap((o) => o.deliveryAttempts.map((a) => ({ ...a, order: o })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);
  const name = (id) => users.find((u) => u.id === id)?.name || '—';

  return (
    <>
      <PageHead eyebrow="Dispatch" title="Deliveries" />

      <h2 className="csub csub--first">Ready to dispatch <span className="mono muted">{ready.length}</span></h2>
      {ready.length === 0 ? (
        <p className="muted cempty">Nothing waiting. Packed orders appear here for you to assign.</p>
      ) : (
        <ul className="dlist">
          {ready.map((o) => {
            const failed = stageOf(o) === 'redispatch';
            const last = [...o.deliveryAttempts].reverse().find((a) => a.outcome === 'failed');
            return (
              <li key={o.id} className={`dcard ${failed ? 'dcard--failed' : ''}`}>
                <div className="dcard__main">
                  <Link to={`/console/orders/${o.id}`} className="mono dcard__code">{o.code}</Link>
                  <span>{o.customerName} · {zoneName(zones, o.address.zoneId)}</span>
                  <span className="muted">
                    {failed ? <>Failed {relative(last.at)}: “{last.note}”</> : <>Packed {relative(o.packedAt)} by {name(o.packedBy)}</>}
                  </span>
                </div>
                <Price value={o.total} />
                <AgentPicker order={o} />
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="csub">On the road</h2>
      <div className="agents">
        {agents.map((a) => {
          const mine = road.filter((o) => o.agentId === a.id);
          return (
            <section key={a.id} className="cpanel agent">
              <header className="agent__head">
                <span className="side__avatar mono">{initials(a.name)}</span>
                <span>
                  <strong>{a.name}</strong>
                  <span className="muted mono">{a.phone}</span>
                </span>
                {!a.active ? <Pill tone="rust">Inactive</Pill> : <Pill tone={mine.length ? 'olive' : undefined}>{mine.length ? `${mine.length} out` : 'Free'}</Pill>}
              </header>
              {mine.length > 0 && (
                <ul className="agent__list">
                  {mine.map((o) => (
                    <li key={o.id}>
                      <Link to={`/console/orders/${o.id}`} className="mono">{o.code}</Link>
                      <span className="muted">{zoneName(zones, o.address.zoneId)}</span>
                      <span className="mono">EGP {money(o.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <h2 className="csub">Recent delivery attempts</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>When</th><th>Order</th><th>Agent</th><th>Outcome</th><th>Note</th></tr></thead>
          <tbody>
            {attempts.map((a, i) => (
              <tr key={i}>
                <td className="mono muted">{dateTime(a.at)}</td>
                <td><Link to={`/console/orders/${a.order.id}`} className="mono">{a.order.code}</Link></td>
                <td>{name(a.agentId)}</td>
                <td>{a.outcome === 'delivered' ? <Pill tone="moss">Delivered</Pill> : <Pill tone="rust">Failed</Pill>}</td>
                <td className="muted">{a.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
