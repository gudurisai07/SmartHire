import { useEffect, useState } from 'react';
import { checkBackendHealth } from './api';

export function ConnectionBadge() {
  const [status, setStatus] = useState('checking');
  const [latency, setLatency] = useState(null);
  const [detail, setDetail] = useState('Checking backend health…');

  useEffect(() => {
    let active = true;
    checkBackendHealth(12000).then((result) => {
      if (!active) return;
      if (result.ok) {
        setStatus('online');
        setLatency(result.latencyMs);
        setDetail(`Backend online (${result.latencyMs}ms)`);
      } else {
        setStatus('offline');
        setDetail(result.error || 'Backend unreachable');
      }
    });
    return () => { active = false; };
  }, []);

  return (
    <span
      className={`sh-conn-pill${status === 'online' ? ' is-online' : status === 'offline' ? ' is-offline' : ''}`}
      title={detail}
      role="status"
    >
      <span className="sh-conn-dot" aria-hidden="true" />
      {status === 'online' ? `API online${latency != null ? ` · ${latency}ms` : ''}` : status === 'offline' ? 'API unreachable' : 'Checking API…'}
    </span>
  );
}

export function ToastIsland({ message, tone = 'success', onClose }) {
  if (!message) return null;
  return (
    <div className={`sh-toast-island is-${tone}`} role="status" aria-live="polite" onClick={onClose}>
      <span className="sh-toast-dot" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function CommandPalette({ open, onClose, actions = [] }) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;
  const filtered = actions.filter((item) =>
    `${item.label} ${item.hint || ''}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="sh-cmd-backdrop" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sh-cmd-panel" role="dialog" aria-modal="true" aria-label="Quick command palette">
        <input
          className="sh-cmd-input"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'Enter' && filtered[0]) {
              filtered[0].run();
              onClose();
            }
          }}
          placeholder="Jump to a page or action…"
        />
        <div className="sh-cmd-list">
          {filtered.length ? filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sh-cmd-item"
              onClick={() => { item.run(); onClose(); }}
            >
              <span><i className={`bi ${item.icon || 'bi-arrow-right-short'}`} aria-hidden="true" style={{ marginRight: 8 }} />{item.label}</span>
              {item.hint && <small>{item.hint}</small>}
            </button>
          )) : <p style={{ padding: '14px 16px', margin: 0, color: '#8d97be', fontSize: '0.86rem' }}>No matching actions.</p>}
        </div>
      </div>
    </div>
  );
}

export function RadialContextDial({ actions = [] }) {
  const [open, setOpen] = useState(false);
  if (!actions.length) return null;
  return (
    <div className="sh-radial-wrap" aria-label="Quick actions dial">
      {open && (
        <div className="sh-radial-menu">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="sh-radial-item"
              onClick={() => { setOpen(false); action.run(); }}
            >
              <i className={`bi ${action.icon || 'bi-lightning-charge'}`} aria-hidden="true" />
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`sh-radial-trigger${open ? ' is-open' : ''}`}
        aria-label={open ? 'Close quick actions' : 'Open quick actions'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <i className="bi bi-plus-lg" aria-hidden="true" />
      </button>
    </div>
  );
}
