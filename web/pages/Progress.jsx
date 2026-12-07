import { useEffect, useState } from 'react';
import { ResponsiveContainer, ComposedChart, BarChart, LineChart, Area, Line, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { Plus, Star } from 'lucide-react';
import { api, Loader, Top, fmtDay, nf } from '../ui.jsx';

const short = d => fmtDay(d, { day: 'numeric', month: 'short' });
const axis = { stroke: '#5c6270', fontSize: 12, tickLine: false, axisLine: false };
const Tip = ({ active, payload, label, unit }) => active && payload?.length ? (
  <div className="tt"><div className="muted">{short(label)}</div>{payload.filter(p => p.value != null).map(p => <div key={p.dataKey}><b>{typeof p.value === 'number' ? p.value.toLocaleString('fr-FR') : p.value}</b> {unit}{p.dataKey === 'forecast' && ' (prévision)'}</div>)}</div>
) : null;
const DIFF = { trop_facile: 'Trop facile', ok: 'Parfait', trop_dur: 'Trop dur' };
const TYPES = [['weight', 'Poids (kg)'], ['hr_rest', 'FC repos (bpm)'], ['sleep', 'Sommeil (h)'], ['steps', 'Pas'], ['calories', 'Calories actives']];

function AddMetric({ onAdded }) {
  const [m, setM] = useState({ type: 'weight', value: '' });
  const [msg, setMsg] = useState('');
  const submit = async e => {
    e.preventDefault();
    try {
      const r = await api('/metrics', { method: 'POST', body: { items: [{ ...m, day: new Date().toISOString().slice(0, 10) }] } });
      setMsg(r.rejected.length ? `Refusé : ${r.rejected[0].reason}` : 'Mesure enregistrée ✓');
      if (r.accepted) { setM({ ...m, value: '' }); onAdded(); }
    } catch (x) { setMsg(x.message); }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <div className="field" style={{ flex: '1 1 160px' }}><label htmlFor="mt">Mesure</label>
        <select id="mt" className="input" value={m.type} onChange={e => setM({ ...m, type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div className="field" style={{ flex: '1 1 120px' }}><label htmlFor="mv">Valeur du jour</label><input id="mv" className="input" type="number" step="any" required value={m.value} onChange={e => setM({ ...m, value: e.target.value })} /></div>
      <button className="btn primary" style={{ height: 46 }}><Plus size={18} /> Ajouter</button>
      {msg && <p className="small" style={{ width: '100%', color: msg.startsWith('Refusé') ? 'var(--coral)' : 'var(--lime)' }} role="status">{msg}</p>}
    </form>
  );
}

export default function Progress({ user }) {
  const [days, setDays] = useState(30);
  const [d, setD] = useState(null);
  const [n, setN] = useState(0);
  useEffect(() => { api('/progress?days=' + days).then(setD); }, [days, n]);
  if (!d) return <Loader />;
  const { series: s } = d;
  const weight = [...s.weight.map(x => ({ day: x.day, value: x.value })), ...d.forecast.slice(1).map(x => ({ day: x.day, forecast: x.value }))];
  if (d.forecast[0]) { const t = weight.find(x => x.day === d.forecast[0].day); if (t) t.forecast = d.forecast[0].value; }
  const stepsGoal = user.profile.stepsGoal || 8000;
  const avg = arr => { const v = arr.map(x => x.value).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

  return (
    <>
      <Top title="Progrès" sub="Vos tendances et l’historique de vos séances" right={
        <div className="seg" role="tablist">{[[30, '30 j'], [90, '90 j']].map(([v, l]) => <button key={v} role="tab" aria-selected={days === v} className={days === v ? 'on' : ''} onClick={() => setDays(v)}>{l}</button>)}</div>
      } />
      <div className="dash rise">
        <section className="card span-8">
          <div className="card-h"><h2>Poids & prévision</h2><span className="small dim">régression linéaire</span></div>
          <div className="kpis">
            <div><span className="small muted">Tendance</span><b style={{ color: d.regression?.perWeek < 0 ? 'var(--lime)' : 'var(--text)' }}>{d.regression ? `${d.regression.perWeek > 0 ? '+' : ''}${d.regression.perWeek} kg/sem` : '—'}</b></div>
            <div><span className="small muted">Fiabilité (R²)</span><b>{d.regression?.r2 ?? '—'}</b></div>
            {d.target && <div><span className="small muted">Objectif {d.target} kg</span><b>{d.eta ? fmtDay(d.eta, { day: 'numeric', month: 'short', year: 'numeric' }) : 'tendance inverse'}</b></div>}
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={weight} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
              <defs><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38d6ff" stopOpacity=".35" /><stop offset="1" stopColor="#38d6ff" stopOpacity="0" /></linearGradient></defs>
              <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
              <XAxis dataKey="day" tickFormatter={short} minTickGap={30} {...axis} />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} tickFormatter={v => Math.round(v)} {...axis} />
              <Tooltip content={<Tip unit="kg" />} />
              {d.target && <ReferenceLine y={d.target} stroke="#d4ff3a" strokeDasharray="4 4" label={{ value: 'objectif', fill: '#d4ff3a', fontSize: 11, position: 'insideTopRight' }} />}
              <Area dataKey="value" stroke="#38d6ff" strokeWidth={2.5} fill="url(#gw)" connectNulls dot={false} />
              <Line dataKey="forecast" stroke="#d4ff3a" strokeWidth={2} strokeDasharray="6 5" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </section>

        <section className="card span-4">
          <div className="card-h"><h2>Ajouter une mesure</h2></div>
          <p className="small muted" style={{ marginBottom: 14 }}>Chaque valeur est contrôlée (plages plausibles) avant d’être prise en compte.</p>
          <AddMetric onAdded={() => setN(n + 1)} />
          <div className="kpis" style={{ marginTop: 22 }}>
            <div><span className="small muted">Pas moyens</span><b>{avg(s.steps) ? nf(avg(s.steps)) : '—'}</b></div>
            <div><span className="small muted">Sommeil moyen</span><b>{avg(s.sleep)?.toFixed(1) ?? '—'} h</b></div>
          </div>
        </section>

        <section className="card span-6">
          <div className="card-h"><h2>Pas quotidiens</h2><span className="small dim">objectif {nf(stepsGoal)}</span></div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={s.steps} margin={{ top: 6, right: 6, left: -6, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
              <XAxis dataKey="day" tickFormatter={short} minTickGap={30} {...axis} />
              <YAxis tickFormatter={v => `${v / 1000}k`} {...axis} />
              <Tooltip content={<Tip unit="pas" />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
              <ReferenceLine y={stepsGoal} stroke="#d4ff3a" strokeDasharray="4 4" />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>{s.steps.map(x => <Cell key={x.day} fill={x.value >= stepsGoal ? '#d4ff3a' : '#2c313c'} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="card span-6">
          <div className="card-h"><h2>FC au repos</h2><span className="small dim">bpm · plus bas = meilleure forme</span></div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={s.hr_rest} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
              <XAxis dataKey="day" tickFormatter={short} minTickGap={30} {...axis} />
              <YAxis domain={['dataMin - 3', 'dataMax + 3']} {...axis} />
              <Tooltip content={<Tip unit="bpm" />} />
              <Line dataKey="value" stroke="#ff5d5d" strokeWidth={2.5} dot={false} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </section>

        <section className="card span-6">
          <div className="card-h"><h2>Sommeil</h2><span className="small dim">heures par nuit</span></div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={s.sleep} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
              <XAxis dataKey="day" tickFormatter={short} minTickGap={30} {...axis} />
              <YAxis domain={[0, 10]} {...axis} />
              <Tooltip content={<Tip unit="h" />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
              <ReferenceLine y={7} stroke="#a78bfa" strokeDasharray="4 4" />
              <Bar dataKey="value" fill="#a78bfa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="card span-6">
          <div className="card-h"><h2>Volume d’entraînement</h2><span className="small dim">minutes par semaine</span></div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={d.weekly} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
              <XAxis dataKey="week" tickFormatter={short} {...axis} />
              <YAxis {...axis} />
              <Tooltip content={<Tip unit="min" />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
              <Bar dataKey="minutes" fill="#d4ff3a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="card span-12">
          <div className="card-h"><h2>Historique des séances</h2><span className="small dim">{d.workouts.length} séances</span></div>
          {d.workouts.length ? (
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Date</th><th>Séance</th><th>Durée</th><th>Calories</th><th>FC moy.</th><th>Note</th><th>Ressenti</th><th>XP</th></tr></thead>
              <tbody>{d.workouts.map(w => (
                <tr key={w.id}>
                  <td style={{ textTransform: 'capitalize' }}>{fmtDay(w.day)}</td><td>{w.title}</td><td>{w.durationMin} min</td><td>{w.kcal} kcal</td>
                  <td>{w.avgHr ? `${w.avgHr} bpm` : '—'}</td>
                  <td><span style={{ color: 'var(--amber)' }}>{Array.from({ length: w.rating }, (_, k) => <Star key={k} size={13} fill="currentColor" />)}</span></td>
                  <td className="muted">{DIFF[w.difficulty]}</td><td style={{ color: 'var(--lime)' }}>+{w.xp}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <p className="muted">Aucune séance pour l’instant. Lancez celle du jour depuis l’accueil !</p>}
        </section>
      </div>
    </>
  );
}
