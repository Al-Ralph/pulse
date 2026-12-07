import { useState } from 'react';
import { RefreshCw, LogOut, ShieldCheck, Brain, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api, Top, CAT } from '../ui.jsx';
import Onboarding from './Onboarding.jsx';

const DEVICES = [
  ['google_fit', 'Google Fit', 'G', '#4285f4'],
  ['apple_health', 'Apple Santé', 'A','#ff375f'],
  ['garmin', 'Garmin Connect', 'G', '#007cc3'],
  ['fitbit', 'Fitbit', 'F', '#00b0b9'],
];
const ago = iso => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`;
};

export default function Profile({ user, setUser }) {
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState(null);

  const sync = async source => {
    setBusy(source); setResult(null);
    try {
      const r = await api('/devices/sync', { method: 'POST', body: { source } });
      setResult(r);
      setUser(await api('/me'));
    } catch (e) { setResult({ error: e.message }); } finally { setBusy(''); }
  };
  const logout = async () => { try { await api('/auth/logout', { method: 'POST' }); } catch { /* déjà déconnecté */ } localStorage.removeItem('token'); location.reload(); };
  const f = user.adapt?.intensityFactor ?? 1;

  return (
    <>
      <Top title="Profil" sub={user.email} right={<button className="btn line" onClick={logout}><LogOut size={16} /> Déconnexion</button>} />
      <div className="dash rise">
        <section className="card span-7">
          <div className="card-h"><h2>Appareils connectés</h2><span className="small dim">simulation des API</span></div>
          <div className="devices">
            {DEVICES.map(([id, name, letter, color]) => (
              <div className="device" key={id}>
                <div className="device-h">
                  <span className="device-logo" style={{ background: color }}>{letter}</span>
                  <div><b>{name}</b><div className="small muted">{user.devices?.[id] ? `Synchro ${ago(user.devices[id])}` : 'Non connecté'}</div></div>
                </div>
                <button className="btn sm ghost" onClick={() => sync(id)} disabled={!!busy}>
                  <RefreshCw size={14} className={busy === id ? 'spin' : ''} /> {user.devices?.[id] ? 'Synchroniser' : 'Connecter'}
                </button>
              </div>
            ))}
          </div>
          {result && (
            <div style={{ marginTop: 16 }} role="status">
              {result.error ? <p className="err">{result.error}</p> : <>
                <p style={{ display: 'flex', gap: 8, alignItems: 'center' }}><CheckCircle2 size={18} color="var(--lime)" /> {result.source} : {result.accepted} mesures importées</p>
                {result.rejected.map(r => <p key={r.index} className="small" style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--amber)', marginTop: 6 }}><AlertTriangle size={16} /> Rejetée par la validation : {r.reason}</p>)}
              </>}
            </div>
          )}
        </section>

        <section className="card span-5">
          <div className="card-h"><h2><Brain size={18} style={{ verticalAlign: -3, marginRight: 6 }} color="var(--lime)" />Ce que l’IA a appris</h2></div>
          <p className="small muted" style={{ marginBottom: 6 }}>Volume d’entraînement personnalisé</p>
          <p><b className="num" style={{ fontSize: 30 }}>{Math.round(f * 100)} %</b> <span className="small muted">{f > 1.02 ? 'vous progressez, séances renforcées' : f < 0.98 ? 'séances allégées selon vos retours' : 'calibrage standard'}</span></p>
          <p className="small muted" style={{ margin: '18px 0 10px' }}>Affinités par type d’exercice (d’après vos notes)</p>
          <div style={{ display: 'grid', gap: 10 }}>
            {Object.entries(CAT).map(([id, c]) => {
              const a = user.adapt?.affinity?.[id] || 0;
              return (
                <div className="aff" key={id}>
                  <span>{c.label}</span>
                  <div className="aff-bar"><i style={{ background: c.color, left: a >= 0 ? '50%' : `${50 + a * 50}%`, width: `${Math.abs(a) * 50}%` }} /></div>
                  <span className="small muted" style={{ textAlign: 'right' }}>{a > 0 ? '+' : ''}{a.toFixed(2)}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card span-12">
          <div className="card-h"><h2>Objectifs & préférences</h2><span className="small dim">l’IA recalcule votre programme à l’enregistrement</span></div>
          <Onboarding edit initial={user.profile} onDone={setUser} />
        </section>

        <section className="card span-12" style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <ShieldCheck size={22} color="var(--lime)" style={{ flex: 'none' }} />
          <p className="small muted">Vos données de santé restent sur ce serveur. Les mots de passe sont hachés (scrypt) et chaque mesure de capteur est validée avant d’être utilisée.</p>
        </section>
      </div>
    </>
  );
}
