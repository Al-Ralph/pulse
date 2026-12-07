import { useState } from 'react';
import { Brain, HeartPulse, Watch, Flame, ArrowRight, Play } from 'lucide-react';
import { api, Logo } from '../ui.jsx';

const FEATS = [
  [Brain, 'Séances générées et expliquées par l’IA'],
  [HeartPulse, 'Forme du jour calculée depuis vos capteurs'],
  [Watch, 'Google Fit, Apple Santé, Garmin, Fitbit'],
  [Flame, 'Séries, niveaux et badges pour tenir'],
];

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (path, body) => {
    setBusy(true); setErr('');
    try {
      const r = await api(path, { method: 'POST', body });
      localStorage.setItem('token', r.token);
      onAuth(r.user);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const submit = e => { e.preventDefault(); send(mode === 'login' ? '/auth/login' : '/auth/register', f); };
  const set = k => e => setF({ ...f, [k]: e.target.value });

  return (
    <div className="auth">
      <section className="auth-hero rise">
        <Logo />
        <h1>Un coach IA qui s’adapte à <em>votre</em> corps, chaque jour.</h1>
        <p>Pulse analyse votre fréquence cardiaque, votre sommeil et vos retours pour composer la séance idéale : ni trop facile, ni risquée.</p>
        <ul className="feats">{FEATS.map(([I, t]) => <li key={t}><I size={20} />{t}</li>)}</ul>
      </section>
      <section className="auth-form">
        <form className="card rise" onSubmit={submit}>
          <h2>{mode === 'login' ? 'Bon retour' : 'Créer votre compte'}</h2>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Connexion</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Inscription</button>
          </div>
          {mode === 'register' && (
            <div className="field"><label htmlFor="name">Prénom</label><input id="name" className="input" value={f.name} onChange={set('name')} autoComplete="given-name" required /></div>
          )}
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" className="input" value={f.email} onChange={set('email')} autoComplete="email" required /></div>
          <div className="field"><label htmlFor="pw">Mot de passe</label><input id="pw" type="password" className="input" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required /></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn primary lg block" disabled={busy}>{mode === 'login' ? 'Se connecter' : 'Commencer'} <ArrowRight size={18} /></button>
          <div className="or">ou</div>
          <button type="button" className="btn ghost lg block" disabled={busy} onClick={() => send('/auth/login', { email: 'demo@pulse.app', password: 'demo1234' })}>
            <Play size={16} /> Explorer avec le compte démo
          </button>
          <p className="small dim" style={{ textAlign: 'center' }}>45 jours de données de capteurs simulées</p>
        </form>
      </section>
    </div>
  );
}
