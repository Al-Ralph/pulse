import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, save } from './db.js';
import { CATS, GOALS, BY_ID, TRAINING_DAYS, buildSession, todaySession, weeklyPlan, adaptFromFeedback, dayKey, hash, rng } from './reco.js';
import { RANGES, validateMetric, generateMetrics, readiness, series, weightTrend, insights } from './health.js';
import { gamify, notifications } from './gamification.js';

const PROD = process.argv.includes('--prod');
const PORT = Number(process.env.PORT) || 5180; // pas 5173 : port Vite par défaut souvent déjà pris
const app = express();
app.use(express.json({ limit: '1mb' }));

const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 64).toString('hex');
const pub = ({ passHash, salt, ...u }) => u;
const bad = (res, error, code = 400) => res.status(code).json({ error });
const newSession = userId => { const t = crypto.randomBytes(32).toString('hex'); db.sessions[t] = { userId, at: Date.now() }; return t; };
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

// ───────── Service Utilisateurs ─────────
function createUser({ email, password, name, id = crypto.randomUUID() }) {
  const salt = crypto.randomBytes(16).toString('hex');
  const u = { id, email, name, salt, passHash: hashPw(password, salt), profile: null, adapt: { intensityFactor: 1, affinity: {} }, devices: {}, createdAt: new Date().toISOString() };
  db.users.push(u);
  return u;
}

app.post('/api/auth/register', (req, res) => {
  const { email = '', password = '', name = '' } = req.body || {};
  const mail = String(email).toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(mail)) return bad(res, 'Adresse email invalide');
  if (String(password).length < 6) return bad(res, 'Mot de passe : 6 caractères minimum');
  if (!String(name).trim()) return bad(res, 'Prénom requis');
  if (db.users.some(u => u.email === mail)) return bad(res, 'Un compte existe déjà avec cet email', 409);
  const u = createUser({ email: mail, password, name: String(name).trim().slice(0, 40) });
  const token = newSession(u.id);
  save();
  res.json({ token, user: pub(u) });
});

app.post('/api/auth/login', (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const u = db.users.find(x => x.email === String(email).toLowerCase().trim());
  const ok = u && crypto.timingSafeEqual(Buffer.from(hashPw(password, u.salt), 'hex'), Buffer.from(u.passHash, 'hex'));
  if (!ok) return bad(res, 'Email ou mot de passe incorrect', 401);
  const token = newSession(u.id);
  save();
  res.json({ token, user: pub(u) });
});

const tokenOf = req => (req.headers.authorization || '').replace(/^Bearer /, '');
function auth(req, res, next) {
  const s = db.sessions[tokenOf(req)];
  req.user = s && db.users.find(u => u.id === s.userId);
  if (!req.user) return bad(res, 'Session expirée', 401);
  next();
}
const ready = (req, res, next) => (req.user.profile ? next() : bad(res, 'Profil à compléter', 409));

app.post('/api/auth/logout', auth, (req, res) => { delete db.sessions[tokenOf(req)]; save(); res.json({ ok: true }); });
app.get('/api/me', auth, (req, res) => res.json(pub(req.user)));

const NUM = {
  age: ['Âge', 13, 100], heightCm: ['Taille', 120, 230], weightKg: ['Poids', 30, 300], targetWeightKg: ['Poids cible', 30, 300],
  level: ['Niveau', 1, 3], daysPerWeek: ['Séances/semaine', 1, 7], minutesPerSession: ['Durée de séance', 10, 120],
  restingHr: ['FC repos', 35, 110], stepsGoal: ['Objectif de pas', 1000, 40000],
};
const OPTIONAL = { targetWeightKg: undefined, restingHr: 65, stepsGoal: 8000 };
const LISTS = { preferences: CATS, equipment: ['halteres', 'salle'], injuries: ['genou', 'dos', 'epaule'] };
function cleanProfile(b = {}) {
  const p = {};
  for (const [k, [label, a, z]] of Object.entries(NUM)) {
    if (b[k] === undefined || b[k] === null || b[k] === '') {
      if (!(k in OPTIONAL)) throw new Error(`${label} requis`);
      if (OPTIONAL[k] !== undefined) p[k] = OPTIONAL[k];
      continue;
    }
    const v = Number(b[k]);
    if (!Number.isFinite(v) || v < a || v > z) throw new Error(`${label} : entre ${a} et ${z}`);
    p[k] = v;
  }
  if (!GOALS.includes(b.goal)) throw new Error('Choisissez un objectif');
  p.goal = b.goal;
  p.sex = ['h', 'f', 'autre'].includes(b.sex) ? b.sex : 'autre';
  for (const [k, allowed] of Object.entries(LISTS)) p[k] = (Array.isArray(b[k]) ? b[k] : []).filter(x => allowed.includes(x));
  return p;
}
app.put('/api/me/profile', auth, (req, res) => {
  try { req.user.profile = cleanProfile(req.body); } catch (e) { return bad(res, e.message); }
  save();
  res.json(pub(req.user));
});

function ctx(user, now = new Date()) {
  const metrics = db.metrics.filter(m => m.userId === user.id);
  const workouts = db.workouts.filter(w => w.userId === user.id);
  const profile = { ...user.profile, id: user.id };
  const r = readiness(metrics, workouts, profile, now);
  return { now, metrics, workouts, profile, r, reco: { profile, adapt: user.adapt, history: workouts, readiness: r.score } };
}

// ───────── Service Recommandations ─────────
app.get('/api/dashboard', auth, ready, (req, res) => {
  const c = ctx(req.user), game = gamify(c.workouts, c.metrics, c.profile, c.now);
  const latest = t => c.metrics.filter(m => m.type === t).sort((a, b) => (a.day < b.day ? -1 : 1)).at(-1) ?? null;
  res.json({
    readiness: c.r,
    session: todaySession(c.reco, c.now, Number(req.query.variant) || 0),
    game,
    insights: insights(c),
    notifications: notifications({ game, r: c.r, workouts: c.workouts, now: c.now }),
    latest: Object.fromEntries(Object.keys(RANGES).map(t => [t, latest(t)])),
    hasData: c.metrics.length > 0,
  });
});
app.get('/api/plan', auth, ready, (req, res) => { const c = ctx(req.user); res.json(weeklyPlan(c.reco, c.now)); });
app.get('/api/game', auth, ready, (req, res) => { const c = ctx(req.user); res.json(gamify(c.workouts, c.metrics, c.profile, c.now)); });

function recordWorkout(u, exs, { title, durationMin, rating, difficulty, avgHr = null }, date = new Date()) {
  const avgInt = mean(exs.map(e => e.int));
  const w = {
    id: crypto.randomUUID(), userId: u.id, date: date.toISOString(), day: dayKey(date), title: String(title || 'Séance').slice(0, 80),
    exercises: exs.map(e => e.id), cats: [...new Set(exs.map(e => e.cat))], durationMin: Math.round(durationMin),
    kcal: Math.round((mean(exs.map(e => e.met)) * u.profile.weightKg * durationMin) / 60), avgInt: +avgInt.toFixed(1),
    rating, difficulty, avgHr, xp: Math.round(durationMin * (1 + avgInt / 2)) + 20,
  };
  db.workouts.push(w);
  // l'affinité n'apprend que du corps de séance (intensité ≥ 2), pas de l'échauffement/retour au calme communs à toutes
  u.adapt = adaptFromFeedback(u.adapt, exs.filter(e => e.int >= 2).map(e => e.cat), rating, difficulty);
  return w;
}

app.get('/api/workouts', auth, (req, res) => res.json(db.workouts.filter(w => w.userId === req.user.id).sort((a, b) => (a.date < b.date ? 1 : -1))));
app.post('/api/workouts', auth, ready, (req, res) => {
  const { title, completed, durationMin, rating, difficulty, avgHr } = req.body || {};
  const exs = [...new Set(Array.isArray(completed) ? completed : [])].map(id => BY_ID[id]).filter(Boolean);
  const dur = Number(durationMin), rate = Number(rating), hr = avgHr ? Number(avgHr) : null;
  if (!exs.length) return bad(res, 'Terminez au moins un exercice');
  if (!(dur >= 1 && dur <= 240)) return bad(res, 'Durée : entre 1 et 240 min');
  if (![1, 2, 3, 4, 5].includes(rate)) return bad(res, 'Donnez une note de 1 à 5');
  if (!['trop_facile', 'ok', 'trop_dur'].includes(difficulty)) return bad(res, 'Indiquez votre ressenti');
  if (hr !== null && !(hr >= 40 && hr <= 220)) return bad(res, 'FC moyenne : entre 40 et 220 bpm');
  const u = req.user, c0 = ctx(u), g0 = gamify(c0.workouts, c0.metrics, c0.profile);
  const had = new Set(g0.badges.filter(b => b.earned).map(b => b.id));
  const workout = recordWorkout(u, exs, { title, durationMin: dur, rating: rate, difficulty, avgHr: hr });
  save();
  const c1 = ctx(u), game = gamify(c1.workouts, c1.metrics, c1.profile);
  res.json({ workout, game, levelUp: game.level > g0.level, newBadges: game.badges.filter(b => b.earned && !had.has(b.id)), adapt: u.adapt });
});

// ───────── Service Analyse santé ─────────
function ingest(user, items, source) {
  const rejected = [];
  let accepted = 0;
  items.slice(0, 5000).forEach((m, index) => {
    const reason = validateMetric(m);
    if (reason) return rejected.push({ index, reason });
    // shortcut: recherche linéaire ; index (userId,type,day) nécessaire au-delà de ~100k mesures
    const old = db.metrics.find(x => x.userId === user.id && x.type === m.type && x.day === m.day);
    if (old) Object.assign(old, { value: Number(m.value), source });
    else db.metrics.push({ userId: user.id, type: m.type, day: m.day, value: Number(m.value), source });
    accepted++;
  });
  const w = db.metrics.filter(m => m.userId === user.id && m.type === 'weight').sort((a, b) => (a.day < b.day ? -1 : 1)).at(-1);
  if (w && user.profile) user.profile.weightKg = w.value; // le moteur calcule les kcal avec le poids le plus récent
  return { accepted, rejected };
}

app.post('/api/metrics', auth, (req, res) => {
  if (!Array.isArray(req.body?.items)) return bad(res, 'items[] requis');
  const r = ingest(req.user, req.body.items, 'manuel');
  save();
  res.json(r);
});

const SOURCES = { google_fit: 'Google Fit', apple_health: 'Apple Santé', garmin: 'Garmin Connect', fitbit: 'Fitbit' };
app.post('/api/devices/sync', auth, ready, (req, res) => {
  const source = req.body?.source;
  if (!SOURCES[source]) return bad(res, 'Source inconnue');
  const u = req.user, now = new Date(), today = dayKey(now);
  const mine = db.metrics.filter(m => m.userId === u.id);
  const have = new Set(mine.map(m => m.type + m.day));
  // shortcut: simulation des API Google Fit / HealthKit (pas d'OAuth) ; brancher les vrais SDK en production.
  const raw = generateMetrics(u.profile, 14, now, hash(u.id + now.getTime()), u.profile.weightKg)
    .filter(m => !have.has(m.type + m.day) || (m.day === today && m.type !== 'weight'));
  const r = ingest(u, raw, source);
  u.devices = { ...u.devices, [source]: now.toISOString() };
  save();
  res.json({ ...r, source: SOURCES[source] });
});

app.get('/api/progress', auth, ready, (req, res) => {
  const c = ctx(req.user), days = Math.min(365, Math.max(7, Number(req.query.days) || 30));
  const s = Object.fromEntries(Object.keys(RANGES).map(t => [t, series(c.metrics, t, days, c.now)]));
  const t = weightTrend(c.metrics, days, c.now), tgt = c.profile.targetWeightKg ?? null;
  let forecast = [], eta = null;
  if (t) {
    const todayX = (Date.parse(dayKey(c.now)) - t.x0) / 864e5;
    forecast = Array.from({ length: 29 }, (_, i) => ({ day: dayKey(c.now.getTime() + i * 864e5), value: +(t.intercept + t.slope * (todayX + i)).toFixed(1) }));
    const cur = forecast[0].value;
    if (tgt && Math.abs(t.slope) > 1e-3 && Math.sign(tgt - cur) === Math.sign(t.slope)) {
      const d = (tgt - cur) / t.slope;
      if (d < 730) eta = dayKey(c.now.getTime() + d * 864e5);
    }
  }
  const monday = Date.parse(dayKey(c.now.getTime() - ((c.now.getUTCDay() + 6) % 7) * 864e5));
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const a = monday - (7 - i) * 7 * 864e5, z = a + 7 * 864e5;
    const ws = c.workouts.filter(w => Date.parse(w.day) >= a && Date.parse(w.day) < z);
    return { week: dayKey(a), minutes: ws.reduce((m, w) => m + w.durationMin, 0), count: ws.length };
  });
  res.json({
    series: s, forecast, eta, target: tgt, weekly,
    regression: t && { perWeek: +(t.slope * 7).toFixed(2), r2: +t.r2.toFixed(2) },
    workouts: [...c.workouts].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 50),
  });
});

app.use('/api', (req, res) => bad(res, 'Route inconnue', 404));
app.use((err, req, res, next) => (req.path.startsWith('/api') ? bad(res, 'Requête invalide') : next(err)));

// ───────── Compte démo (45 jours d'historique) ─────────
function seedDemo() {
  if (db.users.some(u => u.email === 'demo@pulse.app')) return;
  const u = createUser({ id: 'demo', email: 'demo@pulse.app', password: 'demo1234', name: 'Alex' });
  u.profile = {
    age: 32, sex: 'autre', heightCm: 176, weightKg: 85, targetWeightKg: 78, level: 2, daysPerWeek: 4, minutesPerSession: 35,
    restingHr: 61, stepsGoal: 8000, goal: 'perte_poids', preferences: ['cardio', 'hiit'], equipment: ['halteres'], injuries: ['genou'],
  };
  const now = new Date();
  ingest(u, generateMetrics(u.profile, 45, now, 42, 85.5), 'google_fit');
  u.devices = { google_fit: now.toISOString() };
  const r = rng(7);
  for (let i = 44; i >= 1; i--) {
    const date = new Date(now.getTime() - i * 864e5);
    if (!TRAINING_DAYS[4].includes((date.getUTCDay() + 6) % 7) || r() < 0.2) continue;
    date.setHours(r() < 0.3 ? 7 : 18, 30, 0, 0);
    const history = db.workouts.filter(w => w.userId === u.id);
    const focus = ['full', 'jambes', 'haut', 'core'][history.length % 4];
    const s = buildSession({ profile: { ...u.profile, id: u.id }, adapt: u.adapt, history, readiness: 80, date, focus, variant: history.length % 3 });
    const exs = [...s.warmup, ...s.main, ...s.cooldown].map(e => BY_ID[e.id]);
    const diff = r() < 0.12 ? 'trop_dur' : r() < 0.3 ? 'trop_facile' : 'ok';
    // Alex adore le HIIT et aime moins le renforcement : l'IA doit l'apprendre de ses notes
    const cats = s.main.map(e => e.cat), share = c => cats.filter(x => x === c).length / cats.length;
    const rating = Math.min(5, Math.max(1, Math.round(3 + 4 * (share('hiit') + share('cardio') / 2 - share('force')) + (r() - 0.5))));
    recordWorkout(u, exs, { title: s.title, durationMin: s.durationMin, rating, difficulty: diff, avgHr: 125 + Math.round(r() * 30) }, date);
  }
  save();
  console.log('Compte démo créé : demo@pulse.app / demo1234');
}
seedDemo();

// ───────── Front-end ─────────
if (PROD) {
  const dist = fileURLToPath(new URL('../dist', import.meta.url));
  app.use(express.static(dist));
  app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)), server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, () => console.log(`\n  Pulse · Coach IA prêt → http://localhost:${PORT}\n  Démo : demo@pulse.app / demo1234\n`));
