import { useEffect, useMemo, useState } from 'react';
import { X, Play, Pause, Check, SkipForward, Lightbulb, Star, Trophy, Medal, Sparkles, ArrowLeft } from 'lucide-react';
import { api, CAT, dose, allEx } from '../ui.jsx';

const beep = () => {
  try {
    const a = new AudioContext(), o = a.createOscillator(), g = a.createGain();
    o.frequency.value = 880; g.gain.value = 0.15; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.25);
  } catch { /* audio indisponible */ }
};
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const PHASE = { warmup: 'Échauffement', main: 'Corps de séance', cooldown: 'Retour au calme' };

export default function Workout({ session, onClose }) {
  const items = useMemo(() => ['warmup', 'main', 'cooldown'].flatMap(k => session[k].map(e => ({ ...e, phase: PHASE[k] }))), [session]);
  const [i, setI] = useState(0);
  const [set, setSet] = useState(0);
  const [left, setLeft] = useState(0);
  const [run, setRun] = useState(false);
  const [done, setDone] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const [stage, setStage] = useState('go'); // go → feedback → result
  const [fb, setFb] = useState({ rating: 0, difficulty: '', avgHr: '', durationMin: 1 });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const e = items[i];

  useEffect(() => { if (stage !== 'go') return; const t = setInterval(() => setElapsed(x => x + 1), 1000); return () => clearInterval(t); }, [stage]);
  useEffect(() => { setSet(0); setLeft(e.mode === 'time' ? e.value : 0); setRun(false); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!run) return; const t = setInterval(() => setLeft(l => l - 1), 1000); return () => clearInterval(t); }, [run]);
  useEffect(() => { if (run && left <= 0) { setRun(false); beep(); finishSet(); } }); // fin du chrono d'une série

  const next = completed => {
    const d = completed ? [...new Set([...done, e.id])] : done;
    setDone(d);
    if (i + 1 < items.length) setI(i + 1);
    else { setFb(f => ({ ...f, durationMin: Math.max(1, Math.round(elapsed / 60)) })); setStage('feedback'); }
  };
  const finishSet = () => {
    if (set + 1 >= e.sets) return next(true);
    setSet(set + 1);
    setLeft(e.mode === 'time' ? e.value : 0);
  };
  const quit = () => { if (!done.length || confirm('Quitter la séance ? Votre progression sera perdue.')) onClose(false); };
  useEffect(() => {
    document.body.style.overflow = 'hidden'; // la page derrière ne défile pas sous le lecteur
    return () => { document.body.style.overflow = ''; };
  }, []);
  useEffect(() => {
    const esc = x => x.key === 'Escape' && stage === 'go' && quit();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  });

  const submit = async () => {
    setErr('');
    try {
      setRes(await api('/workouts', { method: 'POST', body: { title: session.title, completed: done, ...fb } }));
      setStage('result');
    } catch (x) { setErr(x.message); }
  };

  if (stage === 'result') return (
    <div className="player"><div className="player-body"><div className="player-card rise">
      <Trophy size={56} color="var(--amber)" />
      <h2>Séance terminée !</h2>
      <div className="result-xp">+{res.workout.xp} XP</div>
      <p className="muted">{res.workout.durationMin} min · {res.workout.kcal} kcal · niveau {res.game.level}</p>
      {res.levelUp && <div className="badge-new"><Sparkles color="var(--lime)" /><div><b>Niveau {res.game.level} atteint !</b><div className="small muted">Continuez sur votre lancée.</div></div></div>}
      {res.newBadges.map(b => <div className="badge-new" key={b.id}><Medal color="var(--amber)" /><div><b>Badge débloqué : {b.name}</b><div className="small muted">{b.desc}</div></div></div>)}
      <div className="tip"><Sparkles size={18} color="var(--lime)" style={{ flex: 'none' }} />
        <span>L’IA a pris en compte votre retour : volume des prochaines séances réglé à <b>{Math.round(res.adapt.intensityFactor * 100)} %</b>.</span></div>
      <button className="btn primary lg" onClick={() => onClose(true)}>Retour au tableau de bord</button>
    </div></div></div>
  );

  if (stage === 'feedback') return (
    <div className="player"><div className="player-body"><div className="player-card rise">
      <h2>Comment c’était ?</h2>
      <p className="muted">{done.length} exercice{done.length > 1 ? 's' : ''} terminé{done.length > 1 ? 's' : ''} sur {items.length}. Vos réponses entraînent l’IA.</p>
      <div className="stars" role="radiogroup" aria-label="Note de la séance">
        {[1, 2, 3, 4, 5].map(n => <button key={n} role="radio" aria-checked={fb.rating === n} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} className={n <= fb.rating ? 'on' : ''} onClick={() => setFb({ ...fb, rating: n })}><Star size={38} fill="currentColor" /></button>)}
      </div>
      <div className="diff">
        {[['trop_facile', 'Trop facile'], ['ok', 'Parfait'], ['trop_dur', 'Trop dur']].map(([v, l]) => (
          <button key={v} className={'chip' + (fb.difficulty === v ? ' on' : '')} aria-pressed={fb.difficulty === v} style={{ justifyContent: 'center' }} onClick={() => setFb({ ...fb, difficulty: v })}>{l}</button>
        ))}
      </div>
      <div className="form-grid" style={{ width: '100%' }}>
        <div className="field"><label htmlFor="dur">Durée (min)</label><input id="dur" type="number" min="1" max="240" className="input" value={fb.durationMin} onChange={x => setFb({ ...fb, durationMin: x.target.value })} /></div>
        <div className="field"><label htmlFor="hr">FC moyenne (optionnel)</label><input id="hr" type="number" min="40" max="220" className="input" placeholder="bpm" value={fb.avgHr} onChange={x => setFb({ ...fb, avgHr: x.target.value })} /></div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="player-actions">
        <button className="btn ghost lg" onClick={() => onClose(false)}>Abandonner</button>
        <button className="btn primary lg" disabled={!fb.rating || !fb.difficulty} onClick={submit}><Check size={18} /> Enregistrer</button>
      </div>
    </div></div></div>
  );

  return (
    <div className="player" role="dialog" aria-modal="true" aria-label="Séance en cours">
      <div className="player-top">
        <button className="icon-btn" onClick={quit} aria-label="Quitter la séance"><X size={20} /></button>
        <div className="bar"><i style={{ width: `${(i / items.length) * 100}%` }} /></div>
        <span className="num" style={{ fontVariantNumeric: 'tabular-nums' }}>{mmss(elapsed)}</span>
      </div>
      <div className="player-body">
        <div className="player-card rise" key={i}>
          <h2>{e.name}</h2>
          <p className="meta-line"><i className="dot" style={{ background: CAT[e.cat].color, display: 'inline-block', marginRight: 8 }} />{e.phase} · exercice {i + 1} sur {items.length}</p>
          <div className="big-num" aria-live="polite">{e.mode === 'time' ? mmss(left) : `${e.value}`}</div>
          <p className="muted">{e.mode === 'reps' ? 'répétitions' : 'chrono'} · série {Math.min(set + 1, e.sets)} sur {e.sets}{e.sets > 1 && ` · repos ${e.rest} s`}</p>
          {e.sets > 1 && <div className="sets">{Array.from({ length: e.sets }, (_, k) => <i key={k} className={k < set ? 'on' : ''} />)}</div>}
          <div className="tip"><Lightbulb size={18} color="var(--amber)" style={{ flex: 'none' }} />{e.tip}</div>
          <div className="player-actions">
            {i > 0 && <button className="btn ghost lg" onClick={() => setI(i - 1)} aria-label="Exercice précédent"><ArrowLeft size={18} /></button>}
            {e.mode === 'time'
              ? <button className="btn primary lg" onClick={() => setRun(!run)}>{run ? <><Pause size={18} /> Pause</> : <><Play size={18} fill="currentColor" /> {left < e.value ? 'Reprendre' : 'Démarrer'}</>}</button>
              : <button className="btn primary lg" onClick={finishSet}><Check size={18} /> Série terminée</button>}
            <button className="btn line lg" onClick={() => next(true)}><Check size={18} /> Valider l’exercice</button>
            <button className="btn ghost lg" onClick={() => next(false)} aria-label="Passer l’exercice"><SkipForward size={18} /></button>
          </div>
          {items[i + 1] && <p className="next-up">Ensuite : {items[i + 1].name} · {dose(items[i + 1])}</p>}
        </div>
      </div>
    </div>
  );
}
