import { useEffect, useState } from 'react';
import { checkBackendHealth } from './api';
import { useTheme } from './ThemeContext';

export function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      className={`sh-theme-toggle${compact ? ' is-compact' : ''}`}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode (Sandal & Navy)' : 'Switch to dark mode (Midnight Navy)'}
    >
      <span className="sh-theme-thumb" aria-hidden="true">
        <i className={`bi ${isDark ? 'bi-moon-stars-fill' : 'bi-sun-fill'}`} />
      </span>
      <span className="sh-theme-label">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}

const MATRIX_MODES = {
  MATCH: {
    label: 'AI JOB MATCH',
    value: '96%',
    sub: 'SKILL & ROLE ALIGNMENT',
    pattern: [
      1,0,0,0,1, 0,1,1,1,0, 1,1,1,1,1,
      1,1,0,1,1, 1,0,0,0,1, 0,0,1,0,0,
      1,0,1,0,1, 1,1,1,1,1, 0,0,1,0,0,
      1,0,0,0,1, 1,0,0,0,1, 0,0,1,0,0,
      1,0,0,0,1, 1,0,0,0,1, 0,0,1,0,0,
    ],
  },
  ATS: {
    label: 'RESUME ATS',
    value: '92/100',
    sub: 'PARSING & STRUCTURE',
    pattern: [
      0,1,1,1,0, 1,1,1,1,1, 0,1,1,1,1,
      1,0,0,0,1, 0,0,1,0,0, 1,0,0,0,0,
      1,1,1,1,1, 0,0,1,0,0, 0,1,1,1,0,
      1,0,0,0,1, 0,0,1,0,0, 0,0,0,0,1,
      1,0,0,0,1, 0,0,1,0,0, 1,1,1,1,0,
    ],
  },
  INTERVIEW: {
    label: 'MOCK COACH',
    value: 'LIVE',
    sub: 'AUDIO · VIDEO · TEXT',
    pattern: [
      1,1,1,1,1, 0,1,1,1,0, 1,0,0,0,1,
      0,0,1,0,0, 1,0,0,0,1, 1,1,0,1,1,
      0,0,1,0,0, 1,0,0,0,1, 1,0,1,0,1,
      0,0,1,0,0, 1,0,0,0,1, 1,0,0,0,1,
      1,1,1,1,1, 0,1,1,1,0, 1,0,0,0,1,
    ],
  },
};

export function DotMatrixKit() {
  const [activeKey, setActiveKey] = useState('MATCH');
  const [tick, setTick] = useState(0);
  const current = MATRIX_MODES[activeKey];

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % 15), 420);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="sh-dot-matrix-kit" aria-label="Dot Matrix UI Kit V1">
      <div className="sh-dm-header">
        <div>
          <span className="sh-dm-tag">DOT MATRIX UI KIT · V1</span>
          <h3>Live Recruitment Telemetry</h3>
        </div>
        <div className="sh-dm-tabs" role="tablist">
          {Object.keys(MATRIX_MODES).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeKey === key}
              className={`sh-dm-tab${activeKey === key ? ' is-active' : ''}`}
              onClick={() => setActiveKey(key)}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="sh-dm-body">
        <div className="sh-dm-grid" aria-hidden="true">
          {current.pattern.map((lit, index) => {
            const pulse = (index + tick) % 11 === 0;
            return (
              <span
                key={index}
                className={`sh-dm-dot${lit ? ' is-lit' : ''}${pulse && lit ? ' is-pulse' : ''}`}
              />
            );
          })}
        </div>

        <div className="sh-dm-readout">
          <span className="sh-dm-label">{current.label}</span>
          <strong className="sh-dm-value">{current.value}</strong>
          <span className="sh-dm-sub">{current.sub}</span>
          <div className="sh-dm-bars" aria-hidden="true">
            {[68, 92, 78, 96, 84, 90].map((h, idx) => (
              <span key={idx} style={{ height: `${((h + tick * 4) % 45) + 45}%` }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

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
          )) : <p style={{ padding: '14px 16px', margin: 0, fontSize: '0.86rem' }}>No matching actions.</p>}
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
