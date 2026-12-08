import { createContext, useCallback, useContext, useState } from 'react';
import { authenticate, mergeGuestCart } from './actions.js';
import { useDb } from './store.js';

// The session lives in sessionStorage, so each tab can be signed in as a
// different role (handy for demoing customer + warehouse side by side).
// localStorage keeps the last session so a new tab opens signed in.
const SESSION_KEY = 'foodstock:session';

function readSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [userId, setUserId] = useState(readSession);
  const user = useDb((d) => d.users.find((u) => u.id === userId && u.active) || null);

  const signIn = useCallback((email, password) => {
    const u = authenticate(email, password);
    sessionStorage.setItem(SESSION_KEY, u.id);
    localStorage.setItem(SESSION_KEY, u.id);
    if (u.role === 'customer') mergeGuestCart(u.id);
    setUserId(u.id);
    return u;
  }, []);

  const signInAs = useCallback((u) => {
    sessionStorage.setItem(SESSION_KEY, u.id);
    localStorage.setItem(SESSION_KEY, u.id);
    if (u.role === 'customer') mergeGuestCart(u.id);
    setUserId(u.id);
  }, []);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    setUserId(null);
  }, []);

  return <AuthContext.Provider value={{ user, signIn, signInAs, signOut }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const homeFor = (user) => {
  if (!user) return '/';
  if (user.role === 'customer') return '/shop';
  if (user.role === 'agent') return '/console/my-deliveries';
  if (user.role === 'warehouse') return '/console/orders';
  return '/console';
};

export const ROLE_LABEL = {
  customer: 'Customer',
  admin: 'Administrator',
  warehouse: 'Warehouse',
  agent: 'Delivery agent',
};
