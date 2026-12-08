import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { PageHead, Tabs } from '../../layouts/ConsoleLayout.jsx';
import { Field, Modal, Pill } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { ROLE_LABEL, useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { createStaff, setUserActive } from '../../store/actions.js';
import { date, money } from '../../lib/format.js';

function StaffModal({ onClose }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: 'warehouse' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal
      title="Add a staff member"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn--olive"
            onClick={() => {
              try {
                const u = createStaff(f);
                toast(`${u.name} can now sign in as ${ROLE_LABEL[u.role].toLowerCase()}`);
                onClose();
              } catch (e) {
                setError(e.message);
              }
            }}
          >
            Create account
          </button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="Role" className="span-2">
          <div className="seg">
            {['warehouse', 'agent', 'admin'].map((r) => (
              <button key={r} type="button" className={f.role === r ? 'on' : ''} onClick={() => setF({ ...f, role: r })}>{ROLE_LABEL[r]}</button>
            ))}
          </div>
        </Field>
        <Field label="Full name" className="span-2"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Work email"><input className="input" type="email" value={f.email} onChange={set('email')} placeholder="name@foodstock.eg" /></Field>
        <Field label="Mobile"><input className="input mono" value={f.phone} onChange={set('phone')} placeholder="01012345678" /></Field>
        <Field label="Temporary password" hint="Share it with them in person. At least 6 characters." className="span-2">
          <input className="input" value={f.password} onChange={set('password')} />
        </Field>
      </div>
      {error && <p className="notice notice--error" style={{ marginTop: 16 }}>{error}</p>}
    </Modal>
  );
}

export default function People() {
  const { user } = useAuth();
  const { users, orders } = useDb();
  const toast = useToast();
  const [tab, setTab] = useState('staff');
  const [adding, setAdding] = useState(false);
  const staff = users.filter((u) => u.role !== 'customer');
  const customers = users.filter((u) => u.role === 'customer');

  const toggle = (u) => {
    setUserActive(u.id, !u.active);
    toast(u.active ? `${u.name} can no longer sign in` : `${u.name} is active again`);
  };

  return (
    <>
      <PageHead eyebrow="Accounts" title="People">
        {tab === 'staff' && <button className="btn btn--olive" onClick={() => setAdding(true)}><UserPlus size={16} /> Add staff</button>}
      </PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'staff', label: 'Staff', count: staff.length }, { id: 'customers', label: 'Customers', count: customers.length }]} />

      {tab === 'staff' ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Role</th><th>Email</th><th>Mobile</th><th>Since</th><th>Status</th><th /></tr></thead>
            <tbody>
              {staff.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}{u.id === user.id && <span className="muted"> · you</span>}</td>
                  <td>{ROLE_LABEL[u.role]}</td>
                  <td className="mono muted">{u.email}</td>
                  <td className="mono muted">{u.phone}</td>
                  <td className="muted">{date(u.createdAt)}</td>
                  <td>{u.active ? <Pill tone="moss">Active</Pill> : <Pill tone="rust">Deactivated</Pill>}</td>
                  <td className="right">
                    {u.id !== user.id && (
                      <button className="btn btn--ghost btn--sm" onClick={() => toggle(u)}>{u.active ? 'Deactivate' : 'Reactivate'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th className="right">Orders</th><th className="right">Spent (delivered)</th><th>Joined</th><th>Status</th><th /></tr></thead>
            <tbody>
              {customers.map((u) => {
                const mine = orders.filter((o) => o.customerId === u.id);
                const spent = mine.filter((o) => o.status === 'delivered').reduce((a, o) => a + o.total, 0);
                return (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td className="mono muted">{u.email}</td>
                    <td className="mono muted">{u.phone}</td>
                    <td className="right mono">{mine.length}</td>
                    <td className="right mono">EGP {money(spent)}</td>
                    <td className="muted">{date(u.createdAt)}</td>
                    <td>{u.active ? <Pill tone="moss">Active</Pill> : <Pill tone="rust">Blocked</Pill>}</td>
                    <td className="right"><button className="btn btn--ghost btn--sm" onClick={() => toggle(u)}>{u.active ? 'Block' : 'Unblock'}</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {adding && <StaffModal onClose={() => setAdding(false)} />}
    </>
  );
}
