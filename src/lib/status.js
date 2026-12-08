// Customer-facing lifecycle from the spec: Pending → Preparing → Out for Delivery → Delivered.
// Staff also see the internal stage (packed / awaiting re-dispatch).
export const STATUSES = ['pending', 'preparing', 'out_for_delivery', 'delivered'];

export const STATUS_LABEL = {
  pending: 'Pending',
  preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STATUS_TONE = {
  pending: 'amber',
  preparing: 'slate',
  out_for_delivery: 'olive',
  delivered: 'moss',
  cancelled: 'rust',
};

// Finer stage for staff screens.
export function stageOf(order) {
  if (order.status === 'preparing' && order.packedAt) {
    return order.deliveryAttempts?.some((a) => a.outcome === 'failed') ? 'redispatch' : 'packed';
  }
  return order.status;
}

export const STAGE_LABEL = {
  ...STATUS_LABEL,
  packed: 'Packed · awaiting agent',
  redispatch: 'Failed attempt · re-dispatch',
};

export const STAGE_TONE = {
  ...STATUS_TONE,
  packed: 'slate',
  redispatch: 'rust',
};
