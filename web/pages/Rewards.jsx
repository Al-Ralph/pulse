import { useEffect, useState } from 'react';
import { Flame, Medal, Lock, Footprints, Timer, Dumbbell } from 'lucide-react';
import { api, Loader, Top, Ring, nf } from '../ui.jsx';

export default function Rewards() {
  const [g, setG] = useState(null);
  useEffect(() => { api('/game').then(setG); }, []);
  if (!g) return <Loader />;
  const pct = ((g.xp - g.levelFloor) / (g.levelNext - g.levelFloor)) * 100;
  const earned = g.badges.filter(b => b.earned).length;
  const goals = [
    [Footprints, 'Pas', g.today.steps, g.today.stepsGoal, nf(g.today.steps) + ' / ' + nf(g.today.stepsGoal)],
    [Timer, 'Minutes actives', g.today.activeMin, g.today.activeGoal, `${g.today.activeMin} / ${g.today.activeGoal} min`],
    [Dumbbell, 'Séance du jour', +g.today.workoutDone, 1, g.today.workoutDone ? 'Faite ✓' : 'À faire'],
  ];
  return (
    <>
      <Top title="Récompenses" sub={`${earned} badge${earned > 1 ? 's' : ''} sur ${g.badges.length} · +25 XP par jour où l’objectif de pas est atteint`} />
      <div className="dash rise">
        <section className="card hero span-8" style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
          <Ring value={pct} max={100} size={150} stroke={12} label={`Niveau ${g.level}`}><span className="small muted">Niveau</span><b className="num" style={{ fontSize: 48 }}>{g.level}</b></Ring>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h2 style={{ fontSize: 34, margin: '0 0 14px' }}>{nf(g.xp)} XP</h2>
            <div className="bar" style={{ height: 10 }}><i style={{ width: pct + '%' }} /></div>
            <p className="small muted" style={{ marginTop: 8 }}>Encore {nf(g.levelNext - g.xp)} XP pour le niveau {g.level + 1}</p>
            <div className="kpis" style={{ marginTop: 20 }}>
              <div><span className="small muted">Séances</span><b>{g.totalWorkouts}</b></div>
              <div><span className="small muted">Minutes</span><b>{nf(g.totalMinutes)}</b></div>
              <div><span className="small muted">Kcal en séance</span><b>{nf(g.totalKcal)}</b></div>
            </div>
          </div>
        </section>
        <section className="card span-4" style={{ textAlign: 'center', display: 'grid', placeItems: 'center', gap: 6 }}>
          <Flame size={64} className="flame" fill="rgba(255,181,71,.25)" />
          <b className="num" style={{ fontSize: 56 }}>{g.streak}</b>
          <span className="muted">jour{g.streak > 1 ? 's' : ''} actif{g.streak > 1 ? 's' : ''} d’affilée</span>
          <span className="pill" style={{ marginTop: 8 }}>Record : {g.bestStreak} jours</span>
          <p className="small dim" style={{ marginTop: 6 }}>Un jour est actif si vous faites une séance ou atteignez votre objectif de pas.</p>
        </section>
        <section className="card span-4">
          <div className="card-h"><h2>Objectifs du jour</h2></div>
          {goals.map(([I, l, v, m, txt]) => (
            <div className="goal-row" key={l}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span><I size={16} style={{ verticalAlign: -3, marginRight: 8 }} className="muted" />{l}</span><span className="small muted">{txt}</span></div>
              <div className="bar"><i style={{ width: Math.min(100, (v / m) * 100) + '%' }} /></div>
            </div>
          ))}
        </section>
        <section className="card span-8">
          <div className="card-h"><h2>Badges</h2></div>
          <div className="badges">
            {g.badges.map(b => (
              <div key={b.id} className={'badge' + (b.earned ? ' earned' : '')}>
                <span className="medal">{b.earned ? <Medal size={26} /> : <Lock size={22} />}</span>
                <b>{b.name}</b><span>{b.desc}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
