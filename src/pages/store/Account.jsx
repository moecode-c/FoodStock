import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import AddressForm, { blankAddress } from '../../components/AddressForm.jsx';
import { Field, Modal } from '../../components/ui/index.jsx';
import { useToast } from '../../components/Toasts.jsx';
import { useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { addressText, zoneName } from '../../store/selectors.js';
import { changePassword, removeAddress, saveAddress, updateProfile } from '../../store/actions.js';
import { date } from '../../lib/format.js';

export default function Account() {
  const { user, signOut } = useAuth();
  const zones = useDb((d) => d.zones);
  const orderCount = useDb((d) => d.orders.filter((o) => o.customerId === user.id).length);
  const toast = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [editing, setEditing] = useState(null);
  const [addrError, setAddrError] = useState('');

  const run = (fn, ok) => {
    try {
      fn();
      toast(ok);
      return true;
    } catch (e) {
      toast(e.message, 'error');
      return false;
    }
  };

  return (
    <div className="shell page">
      <div className="page__head">
        <div>
          <p className="eyebrow">Customer since {date(user.createdAt)} · {orderCount} orders</p>
          <h1 className="page__title">Account</h1>
        </div>
        <button
          className="btn btn--ghost"
          onClick={() => {
            signOut();
            navigate('/');
          }}
        >
          Sign out
        </button>
      </div>

      <div className="acct">
        <section className="acct__sec">
          <h3>Details</h3>
          <form
            className="acct__form"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => updateProfile(user.id, profile), 'Details saved');
            }}
          >
            <Field label="Full name"><input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
            <Field label="Email" hint="Contact the store to change your email."><input className="input" value={user.email} disabled /></Field>
            <Field label="Mobile number"><input className="input mono" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            <button className="btn" type="submit">Save details</button>
          </form>
        </section>

        <section className="acct__sec">
          <div className="acct__head">
            <h3>Addresses</h3>
            <button className="btn btn--ghost btn--sm" onClick={() => { setAddrError(''); setEditing({ ...blankAddress }); }}>
              <Plus size={15} /> Add address
            </button>
          </div>
          {user.addresses.length === 0 && <p className="muted">No saved addresses yet. You can add one here or at checkout.</p>}
          <ul className="addr">
            {user.addresses.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>{a.label}</strong>
                  <span>{addressText(a)}</span>
                  <span className="muted">{zoneName(zones, a.zoneId)}{a.notes ? ` · ${a.notes}` : ''}</span>
                </div>
                <div className="addr__actions">
                  <button className="icon-btn" aria-label="Edit address" onClick={() => { setAddrError(''); setEditing({ ...a }); }}><Pencil size={15} /></button>
                  <button
                    className="icon-btn"
                    aria-label="Delete address"
                    onClick={() => confirm(`Delete “${a.label}”?`) && run(() => removeAddress(user.id, a.id), 'Address deleted')}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="acct__sec">
          <h3>Password</h3>
          <form
            className="acct__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (run(() => changePassword(user.id, pw.current, pw.next), 'Password changed')) setPw({ current: '', next: '' });
            }}
          >
            <Field label="Current password"><input className="input" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
            <Field label="New password" hint="At least 6 characters."><input className="input" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <button className="btn" type="submit">Change password</button>
          </form>
        </section>
      </div>

      {editing && (
        <Modal
          title={editing.id ? 'Edit address' : 'New address'}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button className="btn btn--ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button
                className="btn btn--olive"
                onClick={() => {
                  try {
                    saveAddress(user.id, editing);
                    toast('Address saved');
                    setEditing(null);
                  } catch (e) {
                    setAddrError(e.message);
                  }
                }}
              >
                Save address
              </button>
            </>
          }
        >
          <AddressForm value={editing} onChange={setEditing} />
          {addrError && <p className="notice notice--error" style={{ marginTop: 16 }}>{addrError}</p>}
        </Modal>
      )}
    </div>
  );
}
