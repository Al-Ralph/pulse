import { useEffect, useState } from 'react';
import { Timer, Flame, Play, Coffee, Check, Zap } from 'lucide-react';
import { api, Loader, Top, CAT, CatBar, dose, fmtDay, allEx } from '../ui.jsx';

export default function Plan({ start }) {
  const [plan, setPlan] = useState(null);
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/plan').then(p => { setPlan(p); setOpen(p.findIndex(d => d.today)); }).catch(e => setErr(e.message)); }, []);
  if (err) return <p className="err">{err}</p>;
  if (!plan) return <Loader />;
  const train = plan.filter(d => !d.rest);
  const sel = plan[open];
  return (
    <>
      <Top title="Programme de la semaine" sub={`${train.length} séances · ${train.reduce((s, d) => s + d.durationMin, 0)} min au total`} />
      <div className="week rise">
        {plan.map((d, i) => (
          <button key={d.date} className={`card day${d.today ? ' today' : ''}${d.rest && !d.today ? ' rest' : ''}`} style={{ textAlign: 'left', outline: open === i ? '1px solid var(--line2)' : 0 }} onClick={() => setOpen(i)} aria-pressed={open === i}>
            <span className="small" style={{ color: d.today ? 'var(--lime)' : 'var(--muted)', fontWeight: 600, textTransform: 'capitalize' }}>{d.today ? 'Aujourd’hui' : fmtDay(d.date)}</span>
            {d.rest && !d.today ? (
              <><Coffee size={22} className="dim" /><strong className="day-title">{d.title}</strong><span className="small muted">{d.tip}</span></>
            ) : (
              <>
                <strong className="day-title">{d.title}</strong>
                <CatBar items={allEx(d)} />
                <span className="small muted"><Timer size={13} style={{ verticalAlign: -2 }} /> {d.durationMin} min · <Flame size={13} style={{ verticalAlign: -2 }} /> {d.kcal} kcal</span>
                <span className="day-ex">{d.main.slice(0, 4).map(e => <span key={e.id}>{e.name}</span>)}{d.main.length > 4 && <span className="dim">+{d.main.length - 4}</span>}</span>
              </>
            )}
          </button>
        ))}
      </div>
      {sel && !(sel.rest && !sel.today) && (
        <section className="card detail rise" key={open}>
          <div className="card-h" style={{ flexWrap: 'wrap' }}>
            <div><h2 style={{ fontSize: 24 }}>{sel.title}</h2><p className="meta-line" style={{ marginTop: 4, textTransform: 'capitalize' }}>{sel.today ? 'Aujourd’hui' : fmtDay(sel.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
            <button className="btn primary" onClick={() => start(sel)}><Play size={16} fill="currentColor" /> Lancer cette séance</button>
          </div>
          <div className="chips" style={{ marginBottom: 16 }}>
            <span className="pill"><Timer size={14} />{sel.durationMin} min</span>
            <span className="pill"><Flame size={14} />≈ {sel.kcal} kcal</span>
            <span className="pill"><Zap size={14} />Intensité {sel.intensity}/5</span>
          </div>
          {[['Échauffement', sel.warmup], ['Corps de séance', sel.main], ['Retour au calme', sel.cooldown]].map(([t, list]) => (
            <div key={t} style={{ marginBottom: 14 }}>
              <p className="small muted" style={{ fontWeight: 600, marginBottom: 4 }}>{t}</p>
              <div className="ex-list">{list.map(e => <div className="ex-row" key={e.id}><i className="dot" style={{ background: CAT[e.cat].color }} /><b>{e.name}</b><span className="small dim" style={{ minWidth: 70 }}>{CAT[e.cat].label}</span><span>{dose(e)}</span></div>)}</div>
            </div>
          ))}
          <div className="why"><ul>{sel.reasons.map(r => <li key={r}><Check size={14} />{r}</li>)}</ul></div>
        </section>
      )}
    </>
  );
}
