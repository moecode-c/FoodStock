import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Field, Logo } from '../../components/ui/index.jsx';
import { homeFor, ROLE_LABEL, useAuth } from '../../store/auth.jsx';
import { useDb } from '../../store/store.js';
import { img } from '../../lib/img.js';

const AUTH_IMG = 'https://images.unsplash.com/photo-1542838132-92c53300491e';
const DEMO_ORDER = ['admin', 'warehouse', 'agent', 'customer'];

export function AuthShell({ children }) {
  return (
    <div className="auth">
      <div className="auth__form">
        <Link to="/" className="auth__logo"><Logo /></Link>
        <div className="auth__inner">{children}</div>
        <p className="auth__foot muted">Demo storefront · data lives in your browser</p>
      </div>
      <div className="auth__art" aria-hidden="true">
        <img src={img(AUTH_IMG, 1000, 1400)} alt="" />
        <blockquote>
          “Every order is picked by hand and checked against the date before it leaves the cold room.”
          <cite className="mono">Warehouse floor, Obour</cite>
        </blockquote>
      </div>
    </div>
  );
}

export default function Login() {
  const { user, signIn, signInAs } = useAuth();
  const users = useDb((d) => d.users);
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const from = location.state?.from;

  if (user) return <Navigate to={from && (user.role === 'customer' || from.startsWith('/console')) ? from : homeFor(user)} replace />;

  const go = (u) => navigate(from && (u.role === 'customer' || from.startsWith('/console')) ? from : homeFor(u), { replace: true });

  const submit = (e) => {
    e.preventDefault();
    try {
      go(signIn(email, password));
    } catch (err) {
      setError(err.message);
    }
  };

  const demo = DEMO_ORDER.map((role) => users.find((u) => u.role === role && u.active)).filter(Boolean);

  return (
    <AuthShell>
      <p className="eyebrow">Sign in</p>
      <h1>Welcome back.</h1>
      <form className="auth__fields" onSubmit={submit} noValidate>
        <Field label="Email">
          <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <button className="btn btn--olive btn--lg btn--block" type="submit">Sign in <ArrowRight size={17} /></button>
      </form>
      <p className="auth__switch">
        New here? <Link to="/register" state={location.state} className="btn btn--link">Create a customer account</Link>
      </p>

      <div className="demo">
        <p className="eyebrow">Demo accounts · one click</p>
        <ul>
          {demo.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => {
                  signInAs(u);
                  go(u);
                }}
              >
                <span className="demo__role">{ROLE_LABEL[u.role]}</span>
                <span className="demo__who">{u.name}</span>
                <span className="mono demo__cred">{u.email} · {u.password}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </AuthShell>
  );
}
