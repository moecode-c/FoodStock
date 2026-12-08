import { useMemo } from 'react';
import { useDb } from './store.js';
import { useAuth } from './auth.jsx';

export const cartKeyFor = (user) => (user && user.role === 'customer' ? user.id : 'guest');

export function useCart() {
  const { user } = useAuth();
  const key = cartKeyFor(user);
  const cart = useDb((d) => d.carts[key]);
  const products = useDb((d) => d.products);
  return useMemo(() => {
    const lines = (cart || [])
      .map((l) => ({ ...l, product: products.find((p) => p.id === l.productId) }))
      .filter((l) => l.product);
    const count = lines.reduce((a, l) => a + l.qty, 0);
    const subtotal = lines.reduce((a, l) => a + l.qty * l.product.price, 0);
    return { key, lines, count, subtotal };
  }, [cart, products, key]);
}

export function useNotifications() {
  const { user } = useAuth();
  const all = useDb((d) => d.notifications);
  return useMemo(() => {
    const mine = user ? all.filter((n) => n.userId === user.id) : [];
    return { items: mine, unread: mine.filter((n) => !n.read).length };
  }, [all, user]);
}

export const zoneName = (zones, id) => zones.find((z) => z.id === id)?.name || id;

export const addressText = (a) =>
  [a.line1, a.building && `Bldg ${a.building}`, a.floor && `Floor ${a.floor}`, a.apartment && `Apt ${a.apartment}`]
    .filter(Boolean)
    .join(', ');
