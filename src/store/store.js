// A tiny external store. Components read it with useDb(); actions in
// actions.js produce the next state and commit() saves and broadcasts it.
// Other tabs pick up changes through the 'storage' event, so a customer tab
// and a warehouse tab stay in step.
import { useSyncExternalStore } from 'react';
import { DB_KEY, loadDb, resetDb, saveDb } from './db.js';

let db = loadDb();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export const getDb = () => db;

export function commit(next) {
  db = next;
  saveDb(db);
  emit();
}

export function resetAll() {
  db = resetDb();
  emit();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY && e.newValue) {
      try {
        db = JSON.parse(e.newValue);
        emit();
      } catch {
        /* ignore */
      }
    }
  });
}

function subscribe(l) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useDb(selector = (d) => d) {
  return selector(useSyncExternalStore(subscribe, getDb, getDb));
}
