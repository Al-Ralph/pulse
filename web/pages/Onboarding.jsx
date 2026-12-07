import { useState } from 'react';
import { Flame, Dumbbell, Wind, Sparkles, Leaf, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { api, Chip, Logo, CAT } from '../ui.jsx';

const GOALS = [
  ['perte_poids', 'Perdre du poids', Flame, 'Brûler des graisses durablement'],
  ['muscle', 'Prendre du muscle', Dumbbell, 'Gagner en force et en masse'],
  ['endurance', 'Endurance', Wind, 'Améliorer le cardio et le souffle'],
  ['forme', 'Remise en forme', Sparkles, 'Bouger mieux au quotidien'],
  ['souplesse', 'Souplesse & bien-être', Leaf, 'Mobilité, yoga, détente'],
];
const LEVELS = [[1, 'Débutant', 'Je reprends ou je débute'], [2, 'Intermédiaire', 'Je m’entraîne régulièrement'], [3, 'Avancé', 'Je m’entraîne intensément']];
const EQUIP = [['halteres', 'Haltères'], ['salle', 'Salle de sport']];
const INJ = [['genou', 'Genoux'], ['dos', 'Dos'], ['epaule', 'Épaules']];
const DEFAULT = { goal: '', sex: 'autre', age: 30, heightCm: 170, weightKg: 70, targetWeightKg: '', restingHr: 65, stepsGoal: 8000, level: 1, daysPerWeek: 3, minutesPerSession: 30, preferences: [], equipment: [], injuries: [] };

export default function Onboarding({ onDone, initial, edit = false }) {
  const [f, setF] = useState({ ...DEFAULT, ...initial, targetWeightKg: initial?.targetWeightKg ?? '' });
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setSaved(false); };
  const toggle = (k, v) => set(k, f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]);
  const num = (k, label, unit, min, max) => (
    <div className="field">
      <label htmlFor={k}>{label}{unit && ` (${unit})`}</label>
      <input id={k} type="number" className="input" min={min} max={max} value={f[k]} onChange={e => set(k, e.target.value)} />
    </div>
  );

  const sections = [
    <div className="section" key="goal">
      {edit && <h3>Objectif</h3>}
      <div className="goal-grid">
        {GOALS.map(([id, t, I, d]) => (
          <button type="button" key={id} className={'goal' + (f.goal === id ? ' on' : '')} aria-pressed={f.goal === id} onClick={() => set('goal', id)}>
            <I size={24} /><b>{t}</b><span>{d}</span>
          </button>
        ))}
      </div>
    </div>,
    <div className="section" key="body">
      {edit && <h3>Profil physique</h3>}
      <div className="form-grid">
        {num('age', 'Âge', 'ans', 13, 100)}
        <div className="field"><label htmlFor="sex">Sexe</label>
          <select id="sex" className="input" value={f.sex} onChange={e => set('sex', e.target.value)}>
            <option value="f">Femme</option><option value="h">Homme</option><option value="autre">Non précisé</option>
          </select>
        </div>
        {num('heightCm', 'Taille', 'cm', 120, 230)}
        {num('weightKg', 'Poids', 'kg', 30, 300)}
        {num('targetWeightKg', 'Poids cible', 'kg, optionnel', 30, 300)}
        {num('restingHr', 'FC au repos', 'bpm', 35, 110)}
        {num('stepsGoal', 'Objectif de pas', '/jour', 1000, 40000)}
      </div>
    </div>,
    <div key="rhythm">
      <div className="section">
        <h3>Votre niveau</h3>
        <div className="goal-grid">
          {LEVELS.map(([v, t, d]) => (
            <button type="button" key={v} className={'goal' + (f.level === v ? ' on' : '')} aria-pressed={f.level === v} onClick={() => set('level', v)}><b>{t}</b><span>{d}</span></button>
          ))}
        </div>
      </div>
      <div className="section">
        <h3>Séances par semaine</h3>
        <div className="range-row"><input type="range" min="1" max="7" value={f.daysPerWeek} onChange={e => set('daysPerWeek', +e.target.value)} aria-label="Séances par semaine" /><b>{f.daysPerWeek}×</b></div>
      </div>
      <div className="section">
        <h3>Durée d’une séance</h3>
        <div className="chips">{[...new Set([15, 20, 30, 45, 60, +f.minutesPerSession])].sort((a, b) => a - b).map(m => <Chip key={m} on={+f.minutesPerSession === m} onClick={() => set('minutesPerSession', m)}>{m} min</Chip>)}</div>
      </div>
    </div>,
    <div key="prefs">
      <div className="section">
        <h3>Ce que vous aimez</h3>
        <div className="chips">{Object.entries(CAT).map(([id, c]) => <Chip key={id} on={f.preferences.includes(id)} onClick={() => toggle('preferences', id)}><i className="dot" style={{ background: c.color }} />{c.label}</Chip>)}</div>
      </div>
      <div className="section">
        <h3>Équipement disponible</h3>
        <div className="chips"><Chip on>Poids du corps</Chip>{EQUIP.map(([id, l]) => <Chip key={id} on={f.equipment.includes(id)} onClick={() => toggle('equipment', id)}>{l}</Chip>)}</div>
      </div>
      <div className="section">
        <h3>Zones sensibles ou blessures</h3>
        <p className="small muted">L’IA exclura les exercices qui les sollicitent.</p>
        <div className="chips">{INJ.map(([id, l]) => <Chip key={id} on={f.injuries.includes(id)} onClick={() => toggle('injuries', id)}>{l}</Chip>)}</div>
      </div>
    </div>,
  ];
  const TITLES = [['Quel est votre objectif ?', 'Il oriente toutes les recommandations.'], ['Parlez-nous de vous', 'Pour calculer vos zones cardiaques et doser l’effort.'], ['Votre rythme', 'L’IA construit votre semaine autour.'], ['Vos préférences', 'Pour des séances que vous aurez envie de faire.']];

  const save = async () => {
    setBusy(true); setErr('');
    try { onDone(await api('/me/profile', { method: 'PUT', body: f })); setSaved(true); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  if (edit) return (
    <div>
      {sections}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary" onClick={save} disabled={busy}>{saved ? <><Check size={18} /> Enregistré</> : 'Enregistrer et recalculer mon programme'}</button>
    </div>
  );

  const last = step === sections.length - 1;
  return (
    <div className="onb rise">
      <Logo />
      <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={sections.length} aria-valuenow={step + 1} aria-label={`Étape ${step + 1} sur ${sections.length}`}>{sections.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <h1>{TITLES[step][0]}</h1>
      <p className="muted" style={{ marginBottom: 26 }}>{TITLES[step][1]}</p>
      {sections[step]}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="onb-nav">
        <button className="btn ghost" onClick={() => setStep(step - 1)} style={{ visibility: step ? 'visible' : 'hidden' }}><ArrowLeft size={18} /> Retour</button>
        <button className="btn primary lg" disabled={busy || (step === 0 && !f.goal)} onClick={() => (last ? save() : setStep(step + 1))}>
          {last ? 'Générer mon programme' : 'Continuer'} <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
