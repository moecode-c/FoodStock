import { useEffect } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { money } from '../../lib/format.js';
import { STAGE_LABEL, STAGE_TONE, STATUS_LABEL, STATUS_TONE, stageOf } from '../../lib/status.js';

export function Price({ value, className = '' }) {
  return (
    <span className={`price ${className}`}>
      <span className="price__cur">EGP</span>
      {money(value)}
    </span>
  );
}

export function Pill({ tone, children, plain }) {
  return <span className={`pill ${tone ? `pill--${tone}` : ''} ${plain ? 'pill--plain' : ''}`}>{children}</span>;
}

export function StatusPill({ status }) {
  return <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>;
}

export function StagePill({ order }) {
  const stage = stageOf(order);
  return <Pill tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</Pill>;
}

export function Stepper({ value, onChange, min = 0, max = Infinity, size }) {
  return (
    <div className={`stepper ${size === 'lg' ? 'stepper--lg' : ''}`}>
      <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={14} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={14} />
      </button>
    </div>
  );
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field__label">{label}</span>}
      {children}
      {error ? <span className="field__error">{error}</span> : hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Logo({ light }) {
  return (
    <span className={`logo ${light ? 'logo--light' : ''}`}>
      <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="6" fill="currentColor" />
        <path d="M10 23V9h12v3h-8.5v3H20v3h-6.5v5z" fill="var(--logo-fg, #f3efe6)" />
      </svg>
      <span className="logo__word">FoodStock</span>
    </span>
  );
}
