// Service Motivation : XP, niveaux, séries, badges, objectifs du jour et notifications.
import { dayKey } from './reco.js';

const BADGES = [
  ['premier-pas', 'Premier pas', 'Terminer une première séance', s => s.total >= 1],
  ['regulier', 'Régulier', '5 séances terminées', s => s.total >= 5],
  ['acharne', 'Acharné', '20 séances terminées', s => s.total >= 20],
  ['serie-3', 'En feu', '3 jours actifs d’affilée', s => s.best >= 3],
  ['serie-7', 'Inarrêtable', '7 jours actifs d’affilée', s => s.best >= 7],
  ['kcal-1000', 'Fournaise', '1 000 kcal brûlées en séance', s => s.kcal >= 1000],
  ['kcal-5000', 'Volcan', '5 000 kcal brûlées en séance', s => s.kcal >= 5000],
  ['pas-10k', '10 000 pas', '10 000 pas en une journée', s => s.maxSteps >= 10000],
  ['zen', 'Esprit zen', '3 séances incluant du yoga', s => s.yoga >= 3],
  ['matinal', 'Lève-tôt', 'Une séance avant 8 h', s => s.early],
];

export function gamify(workouts, metrics, p, now = new Date()) {
  const goal = p.stepsGoal || 8000, today = dayKey(now);
  const stepsBy = Object.fromEntries(metrics.filter(m => m.type === 'steps').map(m => [m.day, m.value]));
  const goalDays = Object.keys(stepsBy).filter(d => stepsBy[d] >= goal);
  const active = new Set([...workouts.map(w => w.day), ...goalDays]);
  const xp = workouts.reduce((s, w) => s + (w.xp || 0), 0) + goalDays.length * 25;
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  // série en cours : depuis aujourd'hui, ou depuis hier si aujourd'hui n'est pas encore actif
  let streak = 0;
  for (let t = now.getTime() - (active.has(today) ? 0 : 864e5); active.has(dayKey(t)); t -= 864e5) streak++;
  let best = 0, run = 0, prev = null;
  for (const d of [...active].sort()) { run = prev && Date.parse(d) - Date.parse(prev) === 864e5 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const todayW = workouts.filter(w => w.day === today);
  const s = {
    total: workouts.length, best, kcal: workouts.reduce((a, w) => a + w.kcal, 0),
    maxSteps: Math.max(0, ...Object.values(stepsBy)), yoga: workouts.filter(w => w.cats?.includes('yoga')).length,
    early: workouts.some(w => new Date(w.date).getHours() < 8),
  };
  return {
    xp, level, levelFloor: 100 * (level - 1) ** 2, levelNext: 100 * level ** 2, streak, bestStreak: best,
    totalWorkouts: s.total, totalKcal: s.kcal, totalMinutes: workouts.reduce((a, w) => a + w.durationMin, 0),
    badges: BADGES.map(([id, name, desc, f]) => ({ id, name, desc, earned: f(s) })),
    today: {
      steps: stepsBy[today] || 0, stepsGoal: goal,
      activeMin: todayW.reduce((a, w) => a + w.durationMin, 0), activeGoal: 30,
      kcal: (metrics.find(m => m.type === 'calories' && m.day === today)?.value || 0) + todayW.reduce((a, w) => a + w.kcal, 0),
      workoutDone: todayW.length > 0,
    },
  };
}

export function notifications({ game, r, workouts, now = new Date() }) {
  const out = [], d = dayKey(now);
  const last = workouts.map(w => w.date).sort().at(-1);
  const idle = last ? Math.floor((now - new Date(last)) / 864e5) : null;
  if (idle === null) out.push({ id: 'start', icon: 'rocket', text: 'Lancez votre première séance recommandée : moins de 30 minutes !' });
  else if (idle >= 2) out.push({ id: `idle-${d}`, icon: 'clock', text: `${idle} jours sans séance : 15 minutes suffisent pour relancer la machine.` });
  if (r.score < 50) out.push({ id: `recup-${d}`, icon: 'heart', text: `Forme du jour ${r.score}/100 : priorité à la récupération aujourd’hui.` });
  const { steps, stepsGoal } = game.today;
  if (steps < stepsGoal && steps >= 0.6 * stepsGoal) out.push({ id: `pas-${d}`, icon: 'steps', text: `Plus que ${(stepsGoal - steps).toLocaleString('fr-FR')} pas pour votre objectif du jour.` });
  if (game.streak >= 3) out.push({ id: `serie-${d}`, icon: 'flame', text: `Série de ${game.streak} jours actifs. Ne la cassez pas !` });
  if (!game.today.workoutDone && now.getHours() >= 17 && idle !== null && idle < 2) out.push({ id: `rappel-${d}`, icon: 'clock', text: 'Votre séance du jour vous attend.' });
  return out;
}
