// Seed data comes from the JSON files in src/data. The browser can't write to
// those files, so the first load copies them into localStorage and every change
// after that is saved there. resetDb() goes back to the JSON seed.
import seedUsers from '../data/users.json';
import seedCategories from '../data/categories.json';
import seedProducts from '../data/products.json';
import seedOrders from '../data/orders.json';
import seedMeta from '../data/meta.json';

export const DB_KEY = 'foodstock:db:v1';
const DAY = 86400e3;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

// Move every timestamp in the seed forward so the newest seed order is from today.
// Without this the dashboard and reports would go stale as time passes.
function shiftDates(value, ms) {
  if (typeof value === 'string' && ISO.test(value)) return new Date(new Date(value).getTime() + ms).toISOString();
  if (Array.isArray(value)) return value.map((v) => shiftDates(v, ms));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shiftDates(v, ms)]));
  }
  return value;
}

export function seedDb() {
  const anchor = new Date(seedMeta.seedAnchor).getTime();
  const shift = Math.max(0, Math.floor((Date.now() - anchor) / DAY)) * DAY;
  return {
    version: 1,
    users: shiftDates(seedUsers, shift),
    categories: seedCategories,
    products: shiftDates(seedProducts, shift),
    orders: shiftDates(seedOrders, shift),
    zones: seedMeta.zones,
    warehouse: seedMeta.warehouse,
    carts: {},
    notifications: [],
    stockLog: [],
  };
}

export function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      if (db && db.version === 1) return db;
    }
  } catch {
    /* fall through to seed */
  }
  const db = seedDb();
  saveDb(db);
  return db;
}

export function saveDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.error('FoodStock: could not save to localStorage', e);
  }
}

export function resetDb() {
  const db = seedDb();
  saveDb(db);
  return db;
}
