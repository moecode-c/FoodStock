// Every change to the data goes through these functions. They stand in for a
// backend API: swap their bodies for fetch() calls and the UI stays the same.
import { commit, getDb } from './store.js';
import { now, uid } from './ids.js';
import { moneyText } from '../lib/format.js';

export class StockError extends Error {
  constructor(problems) {
    super('Some items are no longer available in the quantity you asked for.');
    this.problems = problems; // [{ productId, name, wanted, available }]
  }
}

function mutate(fn) {
  const draft = structuredClone(getDb());
  const result = fn(draft);
  commit(draft);
  return result;
}

const fail = (msg) => {
  throw new Error(msg);
};

const findUser = (d, id) => d.users.find((u) => u.id === id);
const findOrder = (d, id) => d.orders.find((o) => o.id === id) || fail('Order not found.');
const findProduct = (d, id) => d.products.find((p) => p.id === id) || fail('Product not found.');

function notify(d, userIds, title, body, link) {
  const at = now();
  for (const userId of new Set(userIds)) {
    d.notifications.unshift({ id: uid('n'), userId, title, body, link, at, read: false });
  }
  d.notifications = d.notifications.slice(0, 400);
}
const idsByRole = (d, ...roles) => d.users.filter((u) => roles.includes(u.role) && u.active).map((u) => u.id);

function checkLowStock(d, product, before) {
  if (product.stock <= product.lowStockThreshold && before > product.lowStockThreshold) {
    notify(
      d,
      idsByRole(d, 'admin', 'warehouse'),
      product.stock === 0 ? `${product.name} is out of stock` : `${product.name} is running low`,
      `${product.stock} left (reorder at ${product.lowStockThreshold}). SKU ${product.sku}.`,
      '/console/inventory',
    );
  }
}

/* ---------------- Auth & accounts ---------------- */

const normEmail = (e) => String(e || '').trim().toLowerCase();

export function authenticate(email, password) {
  const user = getDb().users.find((u) => normEmail(u.email) === normEmail(email));
  if (!user || user.password !== password) fail('That email and password don’t match an account.');
  if (!user.active) fail('This account has been deactivated. Contact the store admin.');
  return user;
}

function validateAccount(d, { name, email, phone, password }, exceptId) {
  if (!name?.trim()) fail('Enter a name.');
  if (!/^\S+@\S+\.\S+$/.test(normEmail(email))) fail('Enter a valid email address.');
  if (d.users.some((u) => u.id !== exceptId && normEmail(u.email) === normEmail(email))) fail('An account with that email already exists.');
  if (phone !== undefined && !/^01[0125]\d{8}$/.test(String(phone).replace(/\s/g, ''))) fail('Enter an Egyptian mobile number, e.g. 01012345678.');
  if (password !== undefined && String(password).length < 6) fail('Use at least 6 characters for the password.');
}

export function register({ name, email, phone, password }) {
  return mutate((d) => {
    validateAccount(d, { name, email, phone, password });
    const user = {
      id: uid('u'), role: 'customer', name: name.trim(), email: normEmail(email),
      password, phone: phone.replace(/\s/g, ''), addresses: [], active: true, createdAt: now(),
    };
    d.users.push(user);
    notify(d, [user.id], 'Welcome to FoodStock', 'Your account is ready. Delivery is cash on delivery across Cairo.', '/shop');
    return user;
  });
}

export function createStaff({ name, email, phone, password, role }) {
  if (!['admin', 'warehouse', 'agent'].includes(role)) fail('Pick a role.');
  return mutate((d) => {
    validateAccount(d, { name, email, phone, password });
    const user = {
      id: uid('u'), role, name: name.trim(), email: normEmail(email), password,
      phone: phone.replace(/\s/g, ''), addresses: [], active: true, createdAt: now(),
    };
    d.users.push(user);
    return user;
  });
}

export function updateProfile(userId, { name, phone }) {
  return mutate((d) => {
    const u = findUser(d, userId);
    validateAccount(d, { name, email: u.email, phone }, userId);
    u.name = name.trim();
    u.phone = phone.replace(/\s/g, '');
  });
}

export function changePassword(userId, current, next) {
  return mutate((d) => {
    const u = findUser(d, userId);
    if (u.password !== current) fail('Your current password is not right.');
    if (String(next).length < 6) fail('Use at least 6 characters for the new password.');
    u.password = next;
  });
}

export function setUserActive(userId, active) {
  return mutate((d) => {
    findUser(d, userId).active = active;
  });
}

function validateAddress(a) {
  if (!a.line1?.trim()) fail('Enter the street address.');
  if (!a.building?.trim()) fail('Enter the building number.');
  if (!a.zoneId) fail('Pick a delivery zone.');
}

export function saveAddress(userId, address) {
  validateAddress(address);
  return mutate((d) => {
    const u = findUser(d, userId);
    const clean = {
      id: address.id || uid('a'), label: address.label?.trim() || 'Home', line1: address.line1.trim(),
      building: address.building.trim(), floor: address.floor?.trim() || '', apartment: address.apartment?.trim() || '',
      zoneId: address.zoneId, notes: address.notes?.trim() || '',
    };
    const i = u.addresses.findIndex((a) => a.id === clean.id);
    if (i >= 0) u.addresses[i] = clean;
    else u.addresses.push(clean);
    return clean;
  });
}

export function removeAddress(userId, addressId) {
  return mutate((d) => {
    const u = findUser(d, userId);
    u.addresses = u.addresses.filter((a) => a.id !== addressId);
  });
}

/* ---------------- Cart ---------------- */
// Carts are keyed by user id; signed-out shoppers use the 'guest' cart,
// which is merged into the account's cart on sign-in.

export function addToCart(cartKey, productId, qty = 1) {
  return mutate((d) => {
    const p = findProduct(d, productId);
    const cart = (d.carts[cartKey] ||= []);
    const line = cart.find((l) => l.productId === productId);
    const wanted = (line?.qty || 0) + qty;
    const capped = Math.min(wanted, p.stock);
    if (capped <= 0) fail(`${p.name} is out of stock.`);
    if (line) line.qty = capped;
    else cart.push({ productId, qty: capped });
    return { capped: capped < wanted, qty: capped };
  });
}

export function setCartQty(cartKey, productId, qty) {
  return mutate((d) => {
    const cart = d.carts[cartKey] || [];
    const p = findProduct(d, productId);
    if (qty <= 0) d.carts[cartKey] = cart.filter((l) => l.productId !== productId);
    else {
      const line = cart.find((l) => l.productId === productId);
      if (line) line.qty = Math.min(qty, Math.max(p.stock, 0)) || qty;
    }
  });
}

export function removeFromCart(cartKey, productId) {
  return setCartQty(cartKey, productId, 0);
}

export function mergeGuestCart(userId) {
  const guest = getDb().carts.guest;
  if (!guest?.length) return;
  mutate((d) => {
    const cart = (d.carts[userId] ||= []);
    for (const g of d.carts.guest) {
      const line = cart.find((l) => l.productId === g.productId);
      if (line) line.qty += g.qty;
      else cart.push({ ...g });
    }
    d.carts.guest = [];
  });
}

/* ---------------- Orders ---------------- */

export function placeOrder(userId, { address, notes }) {
  validateAddress(address);
  return mutate((d) => {
    const user = findUser(d, userId);
    const cart = d.carts[userId] || [];
    if (!cart.length) fail('Your basket is empty.');

    // Stock check (sequence diagram steps 6–7). If anything is short, stop and
    // let the customer edit the basket (flowchart: "Notify & edit cart items").
    const problems = [];
    for (const line of cart) {
      const p = d.products.find((x) => x.id === line.productId);
      if (!p || !p.active || p.stock < line.qty) {
        problems.push({ productId: line.productId, name: p?.name || 'Removed item', wanted: line.qty, available: p && p.active ? p.stock : 0 });
      }
    }
    if (problems.length) throw new StockError(problems);

    const zone = d.zones.find((z) => z.id === address.zoneId);
    const items = cart.map((line) => {
      const p = findProduct(d, line.productId);
      return { productId: p.id, sku: p.sku, name: p.name, unit: p.unit, image: p.image, price: p.price, qty: line.qty };
    });
    const subtotal = items.reduce((a, it) => a + it.price * it.qty, 0);
    const at = now();
    const seq = d.orders.reduce((m, o) => Math.max(m, Number(o.code.slice(3)) || 0), 10000) + 1;

    // Save the order and deduct stock (step 8).
    for (const it of items) {
      const p = findProduct(d, it.productId);
      const before = p.stock;
      p.stock -= it.qty;
      d.stockLog.unshift({ id: uid('s'), productId: p.id, delta: -it.qty, reason: `Order FS-${seq}`, by: userId, at });
      checkLowStock(d, p, before);
    }
    const order = {
      id: uid('o'), code: `FS-${seq}`, customerId: userId, customerName: user.name, phone: user.phone,
      items, subtotal, deliveryFee: zone.fee, total: subtotal + zone.fee, paymentMethod: 'COD',
      address: {
        line1: address.line1.trim(), building: address.building.trim(), floor: address.floor || '',
        apartment: address.apartment || '', zoneId: address.zoneId, notes: (notes ?? address.notes ?? '').trim(),
      },
      status: 'pending', createdAt: at,
      timeline: [{ status: 'pending', at, by: userId, note: 'Order placed · cash on delivery' }],
      verifiedBy: null, verifiedAt: null, packedBy: null, packedAt: null,
      agentId: null, assignedAt: null, deliveryAttempts: [], deliveredAt: null, cancelledAt: null,
    };
    d.orders.push(order);
    d.carts[userId] = [];

    // Send the order for preparation (step 9).
    notify(d, idsByRole(d, 'warehouse', 'admin'), `New order ${order.code}`,
      `${items.length} lines · ${moneyText(order.total)} · ${zone.name}`, `/console/orders/${order.id}`);
    notify(d, [userId], `Order ${order.code} received`,
      `We’ll start picking it shortly. Pay ${moneyText(order.total)} in cash on delivery.`, `/orders/${order.id}`);
    return order;
  });
}

export function cancelOrder(orderId, byUserId) {
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'pending') fail('Only pending orders can be cancelled.');
    const at = now();
    for (const it of o.items) {
      const p = d.products.find((x) => x.id === it.productId);
      if (p) {
        p.stock += it.qty;
        d.stockLog.unshift({ id: uid('s'), productId: p.id, delta: it.qty, reason: `Cancelled ${o.code}`, by: byUserId, at });
      }
    }
    o.status = 'cancelled';
    o.cancelledAt = at;
    const by = findUser(d, byUserId);
    o.timeline.push({ status: 'cancelled', at, by: byUserId, note: by?.role === 'customer' ? 'Cancelled by customer' : `Cancelled by ${by?.name}` });
    notify(d, idsByRole(d, 'warehouse', 'admin'), `${o.code} was cancelled`, 'Stock has been returned to the shelves.', `/console/orders/${o.id}`);
    if (byUserId !== o.customerId) notify(d, [o.customerId], `Order ${o.code} was cancelled`, 'Contact us if this is unexpected.', `/orders/${o.id}`);
  });
}

export function verifyOrder(orderId, byUserId) {
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'pending') fail('This order has already been picked up.');
    const at = now();
    o.status = 'preparing';
    o.verifiedBy = byUserId;
    o.verifiedAt = at;
    o.timeline.push({ status: 'preparing', at, by: byUserId, note: 'Order verified, picking started' });
    notify(d, [o.customerId], `${o.code} is being prepared`, 'Our warehouse team is picking your items.', `/orders/${o.id}`);
  });
}

export function markPacked(orderId, byUserId) {
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'preparing' || o.packedAt) fail('This order can’t be marked as packed.');
    const at = now();
    o.packedBy = byUserId;
    o.packedAt = at;
    o.timeline.push({ status: 'packed', at, by: byUserId, note: 'Packed and ready for dispatch' });
    notify(d, idsByRole(d, 'admin'), `${o.code} is ready to dispatch`, 'Assign a delivery agent.', '/console/deliveries');
  });
}

export function assignAgent(orderId, agentId, byUserId) {
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'preparing' || !o.packedAt) fail('Only packed orders can be dispatched.');
    const agent = findUser(d, agentId);
    if (!agent || agent.role !== 'agent' || !agent.active) fail('Pick an active delivery agent.');
    const at = now();
    o.status = 'out_for_delivery';
    o.agentId = agentId;
    o.assignedAt = at;
    o.timeline.push({ status: 'out_for_delivery', at, by: byUserId, note: `Assigned to ${agent.name}` });
    notify(d, [agentId], `New delivery: ${o.code}`, `${moneyText(o.total)} to collect · ${d.zones.find((z) => z.id === o.address.zoneId)?.name}`, `/console/my-deliveries`);
    notify(d, [o.customerId], `${o.code} is out for delivery`, `${agent.name} is on the way. Have ${moneyText(o.total)} ready in cash.`, `/orders/${o.id}`);
  });
}

export function markDelivered(orderId, agentId) {
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'out_for_delivery' || o.agentId !== agentId) fail('This delivery isn’t assigned to you.');
    const at = now();
    o.status = 'delivered';
    o.deliveredAt = at;
    o.deliveryAttempts.push({ at, outcome: 'delivered', agentId, note: `Cash collected: ${moneyText(o.total)}` });
    o.timeline.push({ status: 'delivered', at, by: agentId, note: 'Delivered, cash collected' });
    notify(d, [o.customerId], `${o.code} was delivered`, 'Thanks for shopping with FoodStock.', `/orders/${o.id}`);
    notify(d, idsByRole(d, 'admin'), `${o.code} delivered`, `${moneyText(o.total)} collected by ${findUser(d, agentId).name}.`, `/console/orders/${o.id}`);
  });
}

export function markFailedAttempt(orderId, agentId, reason) {
  if (!reason?.trim()) fail('Say why the delivery failed.');
  return mutate((d) => {
    const o = findOrder(d, orderId);
    if (o.status !== 'out_for_delivery' || o.agentId !== agentId) fail('This delivery isn’t assigned to you.');
    const at = now();
    o.deliveryAttempts.push({ at, outcome: 'failed', agentId, note: reason.trim() });
    o.timeline.push({ status: 'failed_attempt', at, by: agentId, note: `Delivery attempt failed: ${reason.trim()}` });
    // Back to the warehouse shelf until the admin re-dispatches it.
    o.status = 'preparing';
    o.agentId = null;
    o.assignedAt = null;
    notify(d, idsByRole(d, 'admin'), `Delivery failed: ${o.code}`, `${reason.trim()}. Reschedule or re-assign.`, '/console/deliveries');
    notify(d, [o.customerId], `We missed you: ${o.code}`, 'Our agent couldn’t complete the delivery. We’ll try again soon.', `/orders/${o.id}`);
  });
}

/* ---------------- Products & inventory ---------------- */

export function saveProduct(data, byUserId) {
  const price = Number(data.price);
  const stock = Number(data.stock);
  const low = Number(data.lowStockThreshold);
  if (!data.name?.trim()) fail('Enter a product name.');
  if (!data.sku?.trim()) fail('Enter a SKU.');
  if (!data.categoryId) fail('Pick a category.');
  if (!(price > 0)) fail('Price must be more than zero.');
  if (!Number.isInteger(stock) || stock < 0) fail('Stock must be a whole number, zero or more.');
  if (!Number.isInteger(low) || low < 0) fail('Reorder level must be a whole number, zero or more.');
  if (!data.unit?.trim()) fail('Enter a unit, e.g. 1 kg.');
  return mutate((d) => {
    const sku = data.sku.trim().toUpperCase();
    if (d.products.some((p) => p.sku === sku && p.id !== data.id)) fail(`SKU ${sku} is already used.`);
    const clean = {
      name: data.name.trim(), sku, categoryId: data.categoryId, price: Math.round(price * 100) / 100,
      unit: data.unit.trim(), lowStockThreshold: low, image: data.image?.trim() || '',
      origin: data.origin?.trim() || '', description: data.description?.trim() || '',
    };
    if (data.id) {
      const p = findProduct(d, data.id);
      const before = p.stock;
      if (stock !== p.stock) {
        d.stockLog.unshift({ id: uid('s'), productId: p.id, delta: stock - p.stock, reason: 'Edited in product form', by: byUserId, at: now() });
      }
      Object.assign(p, clean, { stock });
      checkLowStock(d, p, before);
      return p;
    }
    const p = { id: uid('p'), ...clean, stock, active: true, createdAt: now() };
    d.products.push(p);
    if (stock) d.stockLog.unshift({ id: uid('s'), productId: p.id, delta: stock, reason: 'Opening stock', by: byUserId, at: now() });
    return p;
  });
}

export function setProductActive(productId, active) {
  return mutate((d) => {
    findProduct(d, productId).active = active;
  });
}

export function adjustStock(productId, delta, reason, byUserId) {
  const n = Number(delta);
  if (!Number.isInteger(n) || n === 0) fail('Enter a whole number other than zero.');
  if (!reason?.trim()) fail('Give a reason for the adjustment.');
  return mutate((d) => {
    const p = findProduct(d, productId);
    if (p.stock + n < 0) fail(`Only ${p.stock} in stock; can’t remove ${-n}.`);
    const before = p.stock;
    p.stock += n;
    d.stockLog.unshift({ id: uid('s'), productId, delta: n, reason: reason.trim(), by: byUserId, at: now() });
    d.stockLog = d.stockLog.slice(0, 1000);
    checkLowStock(d, p, before);
  });
}

/* ---------------- Notifications ---------------- */

export function markNotificationsRead(userId, ids) {
  return mutate((d) => {
    for (const n of d.notifications) if (n.userId === userId && (!ids || ids.includes(n.id))) n.read = true;
  });
}
