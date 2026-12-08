import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Field } from '../../components/ui/index.jsx';
import { AuthShell } from './Login.jsx';
import { homeFor, useAuth } from '../../store/auth.jsx';
import { register } from '../../store/actions.js';

export default function Register() {
  const { user, signInAs } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  if (user) return <Navigate to={homeFor(user)} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    try {
      const u = register(form);
      signInAs(u);
      navigate(location.state?.from || '/shop', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthShell>
      <p className="eyebrow">Create account</p>
      <h1>Shop the warehouse.</h1>
      <p className="muted auth__lede">A customer account lets you check out, save addresses and track every order.</p>
      <form className="auth__fields" onSubmit={submit} noValidate>
        <Field label="Full name">
          <input className="input" autoComplete="name" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Email">
          <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Mobile number" hint="The driver calls this number. Egyptian mobile, 11 digits.">
          <input className="input mono" inputMode="tel" autoComplete="tel" placeholder="01012345678" value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="Password" hint="At least 6 characters.">
          <input className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button className="btn btn--olive btn--lg btn--block" type="submit">Create account <ArrowRight size={17} /></button>
      </form>
      <p className="auth__switch">
        Already have an account? <Link to="/login" state={location.state} className="btn btn--link">Sign in</Link>
      </p>
      <p className="muted auth__note">Staff accounts are created by the store administrator.</p>
    </AuthShell>
  );
}
