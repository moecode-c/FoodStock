import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '../store/selectors.js';
import { useAuth } from '../store/auth.jsx';
import { markNotificationsRead } from '../store/actions.js';
import { relative } from '../lib/format.js';

export default function NotificationBell({ align = 'right' }) {
  const { user } = useAuth();
  const { items, unread } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="bell" ref={ref}>
      <button className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => setOpen((o) => !o)}>
        <Bell size={19} />
        {unread > 0 && <span className="bell__dot mono">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className={`bell__panel bell__panel--${align}`}>
          <div className="bell__head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button className="btn btn--link" onClick={() => markNotificationsRead(user.id)}>Mark all read</button>
            )}
          </div>
          <div className="bell__list">
            {items.length === 0 && <p className="bell__empty">Nothing yet. Updates about orders and stock show up here.</p>}
            {items.slice(0, 30).map((n) => (
              <Link
                key={n.id}
                to={n.link || '#'}
                className={`bell__item ${n.read ? '' : 'bell__item--unread'}`}
                onClick={() => {
                  markNotificationsRead(user.id, [n.id]);
                  setOpen(false);
                }}
              >
                <span className="bell__title">{n.title}</span>
                <span className="bell__body">{n.body}</span>
                <span className="bell__time mono">{relative(n.at)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
