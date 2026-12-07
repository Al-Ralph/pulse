import { useEffect, useState, useRef } from 'react';
import { Sparkles, Timer, Flame, Zap, HeartPulse, Play, RefreshCw, ChevronDown, Check, Bell, Moon, Scale, Footprints, TrendingUp, CalendarDays, Rocket, Clock, Watch, Info } from 'lucide-react';
import { api, Loader, Ring, Top, CAT, dose, nf, allEx } from '../ui.jsx';

const ICONS = { trend: TrendingUp, steps: Footprints, sleep: Moon, calendar: CalendarDays, heart: HeartPulse, rocket: Rocket, clock: Clock, flame: Flame };
const readSeen = () => { try { return JSON.parse(localStorage.getItem('seenNotifs') || '[]'); } catch { return []; } };

function NotifBell({ items }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const ref = useRef();
  const unread = items.filter(n => !seen.includes(n.id)).length;
  useEffect(() => {
    const close = e => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, []);
  const toggle = () => {
    setOpen(!open);
    const ids = [...new Set([...seen, ...items.map(n => n.id)])].slice(-100);
    setSeen(ids);
    try { localStorage.setItem('seenNotifs', JSON.stringify(ids)); } catch { /* stockage indisponible */ }
  };
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="icon-btn" onClick={toggle} aria-label={`Notifications (${unread} non lues)`} aria-expanded={open}>
        <Bell size={20} />{unread > 0 && <span className="notif-count">{unread}</span>}
      </button>
      {open && (
        <ul className="notif-pop">
          {items.length ? items.map(n => { const I = ICONS[n.icon] || Info; return <li key={n.id}><span className="insight-ic tone-info"><I size={16} /></span>{n.text}</li>; })
            : <li className="muted">Rien de nouveau. Continuez comme ça !</li>}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard({ user, start, go }) {
  const [d, setD] = useState(null);
  const [variant, setVariant] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setBusy(true);
    api('/dashboard?variant=' + variant).then(setD).catch(e => setErr(e.message)).finally(() => setBusy(false));
  }, [variant]);

  if (err) return <p className="err">{err}</p>;
  if (!d) return <Loader />;
  const { readiness: r, session: s, game: g, latest } = d;
  const rColor = r.score >= 75 ? 'var(--lime)' : r.score >= 50 ? 'var(--amber)' : 'var(--coral)';
  const ex = allEx(s);
  const hour = new Date().getHours();

  return (
    <>
      <Top title={`${hour < 18 ? 'Bonjour' : 'Bonsoir'} ${user.name.split(' ')[0]}`} sub={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())} right={<NotifBell items={d.notifications} />} />
      {!d.hasData && (
        <div className="banner"><span><Watch size={18} style={{ verticalAlign: -4, marginRight: 8 }} />Synchronisez un appareil pour des recommandations basées sur vos vraies données.</span>
          <button className="btn sm primary" onClick={() => go('profile')}>Connecter</button></div>
      )}
      <div className="dash rise">
        <section className="card hero span-8" aria-busy={busy}>
          <div className="hero-h">
            <h2>{s.title}</h2>
            <span className="tag"><Sparkles size={14} /> Générée par l’IA</span>
          </div>
          <div className="meta">
            <span className="pill"><Timer size={14} />{s.durationMin} min</span>
            <span className="pill"><Flame size={14} />≈ {s.kcal} kcal</span>
            <span className="pill"><Zap size={14} />Intensité {s.intensity}/5</span>
            <span className="pill"><HeartPulse size={14} />Zone {s.hrZone.low}–{s.hrZone.high} bpm</span>
          </div>
          <div className="ex-list">
            {ex.slice(0, 6).map(e => <div className="ex-row" key={e.id}><i className="dot" style={{ background: CAT[e.cat].color }} /><b>{e.name}</b><span>{dose(e)}</span></div>)}
            {ex.length > 6 && <div className="ex-row muted small">+ {ex.length - 6} autres exercices</div>}
          </div>
          <details className="why">
            <summary><ChevronDown size={16} /> Pourquoi cette séance ?</summary>
            <ul>{s.reasons.map(t => <li key={t}><Check size={14} />{t}</li>)}</ul>
          </details>
          <div className="actions">
            <button className="btn primary lg" onClick={() => start(s)}><Play size={18} fill="currentColor" /> Commencer</button>
            <button className="btn ghost lg" onClick={() => setVariant(v => v + 1)} disabled={busy}><RefreshCw size={18} className={busy ? 'spin' : ''} /> Autre proposition</button>
          </div>
        </section>

        <section className="card span-4" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="card-h" style={{ width: '100%' }}><h2>Forme du jour</h2><span className="pill" style={{ color: rColor }}>{r.label}</span></div>
          <Ring value={r.score} max={100} size={168} stroke={14} color={rColor} label={`Forme du jour ${r.score} sur 100`}>
            <span className="num score">{r.score}</span><span className="small muted">/ 100</span>
          </Ring>
          <ul className="factors">{r.factors.map(f => <li key={f.text}><i className="dot" style={{ background: f.tone === 'good' ? 'var(--lime)' : f.tone === 'bad' ? 'var(--amber)' : 'var(--cyan)' }} />{f.text}</li>)}</ul>
        </section>

        <section className="card span-5">
          <div className="card-h"><h2>Activité du jour</h2>{g.today.workoutDone && <span className="pill" style={{ color: 'var(--lime)' }}><Check size={14} /> Séance faite</span>}</div>
          <div className="rings3">
            {[
              ['Pas', g.today.steps, g.today.stepsGoal, 'var(--lime)', nf(g.today.steps), `/ ${nf(g.today.stepsGoal)}`],
              ['Min. actives', g.today.activeMin, g.today.activeGoal, 'var(--cyan)', g.today.activeMin, `/ ${g.today.activeGoal}`],
              ['Calories', g.today.kcal, 600, 'var(--coral)', nf(g.today.kcal), 'kcal'],
            ].map(([l, v, m, c, big, small]) => (
              <div key={l}>
                <Ring value={v} max={m} size={104} stroke={9} color={c} label={`${l} : ${big} ${small}`}><b className="num" style={{ fontSize: 19 }}>{big}</b><span className="dim" style={{ fontSize: 11 }}>{small}</span></Ring>
                <div className="ring-lbl">{l}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card span-4">
          <div className="card-h"><h2>Biométrie</h2><span className="small dim">{latest.weight?.source?.replace('_', ' ') || ''}</span></div>
          {[
            [HeartPulse, 'FC au repos', latest.hr_rest?.value, 'bpm', 'var(--coral)'],
            [Moon, 'Sommeil', latest.sleep?.value, 'h', 'var(--violet)'],
            [Scale, 'Poids', latest.weight?.value, 'kg', 'var(--cyan)'],
          ].map(([I, l, v, u, c]) => (
            <div className="vital" key={l}>
              <span className="vital-ic" style={{ background: `color-mix(in srgb, ${c} 14%, transparent)`, color: c }}><I size={18} /></span>
              <span className="muted" style={{ flex: 1 }}>{l}</span>
              <span><b>{v ?? '—'}</b> <span className="small muted">{v != null && u}</span></span>
            </div>
          ))}
        </section>

        <section className="card span-3">
          <div className="card-h"><h2>Progression</h2><button className="btn sm ghost" onClick={() => go('rewards')}>Badges</button></div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
            <span className="lvl-badge">{g.level}</span>
            <div><b className="num" style={{ fontSize: 20 }}>Niveau {g.level}</b><div className="small muted">{nf(g.xp)} XP</div></div>
          </div>
          <div className="bar"><i style={{ width: `${((g.xp - g.levelFloor) / (g.levelNext - g.levelFloor)) * 100}%` }} /></div>
          <p className="small muted" style={{ marginTop: 8 }}>{nf(g.levelNext - g.xp)} XP avant le niveau {g.level + 1}</p>
          <p style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}><Flame size={20} className="flame" /><b className="num" style={{ fontSize: 20 }}>{g.streak}</b> <span className="muted">jour{g.streak > 1 ? 's' : ''} de série</span></p>
        </section>

        <section className="card span-12">
          <div className="card-h"><h2>Analyse de l’IA</h2><span className="small dim">Mise à jour à chaque synchronisation</span></div>
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {d.insights.map(i => { const I = ICONS[i.icon] || Info; return <div className="insight" key={i.text}><span className={'insight-ic tone-' + i.tone}><I size={16} /></span>{i.text}</div>; })}
          </div>
        </section>
      </div>
    </>
  );
}
