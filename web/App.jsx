import { useEffect, useState, lazy, Suspense } from 'react';
import { LayoutDashboard, CalendarDays, ChartLine, Trophy, UserRound, Flame } from 'lucide-react';
import { api, Loader, Logo } from './ui.jsx';
import Auth from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Plan from './pages/Plan.jsx';
const Progress = lazy(() => import('./pages/Progress.jsx')); // recharts (~400 kB) chargé seulement sur Progrès
import Rewards from './pages/Rewards.jsx';
import Profile from './pages/Profile.jsx';
import Workout from './pages/Workout.jsx';

const PAGES = [
  ['dashboard', 'Aujourd’hui', LayoutDashboard, Dashboard],
  ['plan', 'Programme', CalendarDays, Plan],
  ['progress', 'Progrès', ChartLine, Progress],
  ['rewards', 'Récompenses', Trophy, Rewards],
  ['profile', 'Profil', UserRound, Profile],
];

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = chargement
  const [page, setPage] = useState('dashboard');
  const [session, setSession] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem('token')) return setUser(null);
    api('/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return <Loader />;
  if (!user) return <Auth onAuth={setUser} />;
  if (!user.profile) return <Onboarding onDone={setUser} />;

  const Page = PAGES.find(p => p[0] === page)[3];
  const go = p => { setPage(p); window.scrollTo(0, 0); };
  return (
    <div className="app">
      <nav className="side" aria-label="Navigation principale">
        <Logo />
        {PAGES.map(([id, label, Icon]) => (
          <button key={id} className={'nav' + (page === id ? ' on' : '')} onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}>
            <Icon size={20} />{label}
          </button>
        ))}
        <div className="side-foot">
          <Flame size={16} className="flame" style={{ verticalAlign: -3 }} /> <b>Astuce</b>
          <p className="muted" style={{ marginTop: 4 }}>Notez chaque séance : l’IA ajuste votre programme à chaque retour.</p>
        </div>
      </nav>
      <main key={page + refresh}>
        <Suspense fallback={<Loader />}><Page user={user} setUser={setUser} start={setSession} go={go} /></Suspense>
      </main>
      {session && <Workout session={session} onClose={done => { setSession(null); if (done) setRefresh(r => r + 1); }} />}
    </div>
  );
}
