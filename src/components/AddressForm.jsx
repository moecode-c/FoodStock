import { Field } from './ui/index.jsx';
import { useDb } from '../store/store.js';

export const blankAddress = { label: 'Home', line1: '', building: '', floor: '', apartment: '', zoneId: '', notes: '' };

export default function AddressForm({ value, onChange, showLabel = true }) {
  const zones = useDb((d) => d.zones);
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form-grid">
      {showLabel && (
        <Field label="Label" hint="Home, Office, Mum’s…">
          <input className="input" value={value.label} onChange={set('label')} />
        </Field>
      )}
      <Field label="Delivery zone" className={showLabel ? '' : 'span-2'}>
        <select className="select" value={value.zoneId} onChange={set('zoneId')} required>
          <option value="">Choose a zone</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name} · EGP {z.fee}</option>)}
        </select>
      </Field>
      <Field label="Street address" className="span-2">
        <input className="input" value={value.line1} onChange={set('line1')} placeholder="14 Baghdad Street" required />
      </Field>
      <div className="form-grid form-grid--3 span-2">
        <Field label="Building"><input className="input" value={value.building} onChange={set('building')} required /></Field>
        <Field label="Floor"><input className="input" value={value.floor} onChange={set('floor')} /></Field>
        <Field label="Apartment"><input className="input" value={value.apartment} onChange={set('apartment')} /></Field>
      </div>
      <Field label="Directions for the driver" className="span-2" hint="Optional">
        <input className="input" value={value.notes} onChange={set('notes')} placeholder="Ring twice, gate code, landmark…" />
      </Field>
    </div>
  );
}
