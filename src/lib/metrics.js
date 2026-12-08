export const DAY = 86400e3;
export const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const dayKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Revenue is counted when cash is collected (order delivered).
export const isSale = (o) => o.status === 'delivered';

export function dailySeries(orders, days, value, dateOf = (o) => o.createdAt) {
  const start = startOfDay(new Date(Date.now() - (days - 1) * DAY));
  const buckets = Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    return { key: dayKey(d.toISOString()), date: d, value: 0 };
  });
  const index = Object.fromEntries(buckets.map((b, i) => [b.key, i]));
  for (const o of orders) {
    const at = dateOf(o);
    if (!at) continue;
    const i = index[dayKey(at)];
    if (i !== undefined) buckets[i].value += value(o);
  }
  return buckets;
}
