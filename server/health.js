// Service Analyse santé : validation des mesures capteurs, forme du jour, régression, insights.
import { rng, dayKey } from './reco.js';

export const RANGES = { hr_rest: [30, 120], steps: [0, 100000], calories: [0, 10000], sleep: [0, 24], weight: [25, 350] };
const LABEL = { hr_rest: 'FC repos', steps: 'Pas', calories: 'Calories', sleep: 'Sommeil', weight: 'Poids' };

export function validateMetric(m) {
  if (!m || !RANGES[m.type]) return 'type de mesure inconnu';
  const v = Number(m.value);
  if (m.value === '' || m.value === null || !Number.isFinite(v)) return `${LABEL[m.type]} : valeur non numérique`;
  const [a, b] = RANGES[m.type];
  if (v < a || v > b) return `${LABEL[m.type]} ${v} hors plage plausible [${a}–${b}]`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.day || '') || isNaN(Date.parse(m.day))) return 'date invalide';
  if (Date.parse(m.day) > Date.now() + 864e5) return 'date dans le futur';
  return null;
}

// Simule ce que renverraient Google Fit / HealthKit pour `days` jours.
export function generateMetrics(p, days, end = new Date(), seed = 1, startWeight = p.weightKg) {
  const r = rng(seed), g = () => (r() + r() + r() - 1.5) * 2; // ≈ loi normale(0, 1)
  const drift = { perte_poids: -0.06, muscle: 0.025, endurance: -0.02 }[p.goal] ?? -0.01;
  const out = [];
  let w = startWeight;
  for (let i = days - 1; i >= 0; i--) {
    const day = dayKey(end.getTime() - i * 864e5);
    const weekend = [0, 6].includes(new Date(day).getUTCDay());
    const partial = i === 0 ? Math.min(1, Math.max(0.15, end.getHours() / 21)) : 1; // journée en cours
    const steps = Math.round(Math.max(800, (weekend ? 6500 : 8800) + g() * 2600) * partial);
    w += drift + g() * 0.15;
    out.push(
      { type: 'steps', day, value: steps },
      { type: 'calories', day, value: Math.round(steps * 0.045 + 150 * partial + r() * 150) },
      { type: 'sleep', day, value: +(7.1 + g() * 0.8).toFixed(1) },
      { type: 'hr_rest', day, value: Math.round((p.restingHr || 65) + g() * 2.5) },
      { type: 'weight', day, value: +w.toFixed(1) },
    );
  }
  if (r() < 0.7) out.push({ type: 'hr_rest', day: dayKey(end), value: 250 }); // artefact capteur réaliste : doit être rejeté
  return out;
}

const sorted = (metrics, type) => metrics.filter(m => m.type === type).sort((a, b) => (a.day < b.day ? -1 : 1));

export function series(metrics, type, days, now = new Date()) {
  const by = Object.fromEntries(sorted(metrics, type).map(m => [m.day, m.value]));
  return Array.from({ length: days }, (_, i) => {
    const day = dayKey(now.getTime() - (days - 1 - i) * 864e5);
    return { day, value: by[day] ?? null };
  });
}

export function readiness(metrics, workouts, p, now = new Date()) {
  const today = dayKey(now), factors = [];
  let score = 100;
  const hr = sorted(metrics, 'hr_rest');
  const hrToday = hr.find(m => m.day === today)?.value;
  const past = hr.filter(m => m.day < today).slice(-14).map(m => m.value).sort((a, b) => a - b);
  if (hrToday && past.length >= 3) {
    const d = hrToday - past[Math.floor(past.length / 2)];
    if (d > 2) { score -= (d - 2) * 6; factors.push({ tone: 'bad', text: `FC repos +${d} bpm vs. votre médiane` }); }
    else factors.push({ tone: 'good', text: `FC repos stable (${hrToday} bpm)` });
  }
  const s = metrics.find(m => m.type === 'sleep' && m.day === today)?.value;
  if (s != null) {
    if (s < 7) { score -= (7 - s) * 10; factors.push({ tone: 'bad', text: `Nuit courte : ${s} h de sommeil` }); }
    else factors.push({ tone: 'good', text: `Bonne nuit : ${s} h de sommeil` });
  }
  const load = workouts.filter(w => now - new Date(w.date) < 48 * 3600e3).reduce((t, w) => t + w.durationMin * w.avgInt, 0);
  if (load > 4.5 * p.minutesPerSession) { score -= 15; factors.push({ tone: 'bad', text: 'Charge d’entraînement élevée sur 48 h' }); }
  if (!factors.length) factors.push({ tone: 'info', text: 'Synchronisez un appareil pour affiner ce score' });
  score = Math.round(Math.min(100, Math.max(15, score)));
  return { score, label: score >= 75 ? 'Optimale' : score >= 50 ? 'Correcte' : 'À ménager', factors };
}

export function linreg(pts) { // moindres carrés ordinaires sur [x, y]
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; }
  if (!sxx) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy ? (sxy * sxy) / (sxx * syy) : 1 };
}

export const weightTrend = (metrics, days, now) => {
  const pts = series(metrics, 'weight', days, now).filter(x => x.value != null);
  if (pts.length < 3) return null;
  const x0 = Date.parse(pts[0].day);
  const reg = linreg(pts.map(x => [(Date.parse(x.day) - x0) / 864e5, x.value]));
  return reg && { ...reg, x0 };
};

const avg = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);

export function insights({ metrics, workouts, profile: p, r, now }) {
  const out = [];
  const t = weightTrend(metrics, 30, now);
  if (t) {
    const wk = t.slope * 7, txt = `${wk > 0 ? '+' : ''}${wk.toFixed(2)} kg/semaine`;
    if (p.goal === 'perte_poids') out.push(wk < -0.05
      ? { tone: 'good', icon: 'trend', text: `Poids : ${txt} sur 30 jours — rythme sain pour votre objectif.` }
      : { tone: 'warn', icon: 'trend', text: `Poids stable (${txt}). L’IA augmente la part de cardio et de HIIT.` });
    else if (p.goal === 'muscle') out.push(wk > 0.05
      ? { tone: 'good', icon: 'trend', text: `Poids : ${txt} — prise de masse en cours.` }
      : { tone: 'warn', icon: 'trend', text: `Poids : ${txt}. Pensez à un léger surplus calorique et protéique.` });
    else out.push({ tone: 'info', icon: 'trend', text: `Tendance du poids : ${txt} sur 30 jours.` });
  }
  const goal = p.stepsGoal || 8000;
  const steps = avg(series(metrics, 'steps', 8, now).slice(0, 7).map(x => x.value).filter(v => v != null));
  if (steps != null) out.push(steps >= goal
    ? { tone: 'good', icon: 'steps', text: `${Math.round(steps).toLocaleString('fr-FR')} pas/jour en moyenne : objectif tenu cette semaine.` }
    : { tone: 'warn', icon: 'steps', text: `${Math.round(steps).toLocaleString('fr-FR')} pas/jour en moyenne (objectif ${goal.toLocaleString('fr-FR')}). Une marche de 15 min après le repas comble l’écart.` });
  const sleep = avg(series(metrics, 'sleep', 7, now).map(x => x.value).filter(v => v != null));
  if (sleep != null) out.push(sleep >= 7
    ? { tone: 'good', icon: 'sleep', text: `Sommeil moyen ${sleep.toFixed(1)} h : récupération optimale.` }
    : { tone: 'warn', icon: 'sleep', text: `Sommeil moyen ${sleep.toFixed(1)} h : visez 7 h+, la récupération musculaire en dépend.` });
  const monday = dayKey(now.getTime() - ((now.getUTCDay() + 6) % 7) * 864e5);
  const done = workouts.filter(w => w.day >= monday).length;
  out.push({ tone: done >= p.daysPerWeek ? 'good' : 'info', icon: 'calendar', text: `${done}/${p.daysPerWeek} séances réalisées cette semaine.` });
  if (r.score < 50) out.unshift({ tone: 'warn', icon: 'heart', text: 'Votre corps montre des signes de fatigue : la séance du jour a été allégée.' });
  return out;
}
