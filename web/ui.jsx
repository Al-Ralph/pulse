import { Activity } from 'lucide-react';

const token = () => localStorage.getItem('token');

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token() && { Authorization: `Bearer ${token()}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token()) { localStorage.removeItem('token'); location.reload(); }
  if (!res.ok) throw new Error(data.error || 'Erreur serveur');
  return data;
}

export const CAT = {
  cardio: { label: 'Cardio', color: 'var(--coral)' },
  force: { label: 'Force', color: 'var(--lime)' },
  hiit: { label: 'HIIT', color: 'var(--amber)' },
  yoga: { label: 'Yoga', color: 'var(--violet)' },
  mobilite: { label: 'Mobilité', color: 'var(--cyan)' },
};

export const fmtDur = s => (s < 60 ? `${s} s` : s % 60 && s < 300 ? `${Math.floor(s / 60)} min ${s % 60}` : `${Math.round(s / 60)} min`);
export const dose = e => (e.mode === 'reps' ? `${e.sets} × ${e.value} reps` : e.sets > 1 ? `${e.sets} × ${e.value} s` : fmtDur(e.value));
export const fmtDay = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', o);
export const nf = n => Math.round(n).toLocaleString('fr-FR');
export const allEx = s => [...s.warmup, ...s.main, ...s.cooldown];

export function Ring({ value, max, size = 120, stroke = 10, color = 'var(--lime)', children, label }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--s3)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

export const Chip = ({ on, onClick, children }) => (
  <button type="button" className={'chip' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}>{children}</button>
);

export const Loader = () => <div className="loader" aria-label="Chargement"><i /></div>;

export const Logo = () => (
  <div className="logo"><span className="logo-mark"><Activity size={20} strokeWidth={2.6} /></span><div>Pulse<small>Coach IA</small></div></div>
);

export const Top = ({ title, sub, right }) => (
  <header className="top"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{right}</header>
);

export const CatBar = ({ items }) => (
  <div className="catbar">{items.map((e, i) => <i key={i} style={{ flex: e.seconds, background: CAT[e.cat].color }} />)}</div>
);
