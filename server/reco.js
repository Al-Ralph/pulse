// Service Recommandations IA : filtrage de sécurité → scoring (objectif, préférences, affinités apprises,
// forme du jour, récupération musculaire) → composition d'une séance dosée selon le niveau et les retours.

export const CATS = ['cardio', 'force', 'hiit', 'yoga', 'mobilite'];

const X = (id, name, cat, group, int, level, equip, contra, met, mode, base, sets, tip, impact = false) =>
  ({ id, name, cat, group, int, level, equip, contra, met, mode, base, sets, tip, impact });

export const CATALOG = [
  X('marche-rapide', 'Marche rapide', 'cardio', 'full', 1, 1, 'aucun', [], 4.3, 'time', 600, 1, 'Rythme où vous pouvez parler mais pas chanter.'),
  X('footing', 'Footing léger', 'cardio', 'jambes', 2, 1, 'aucun', ['genou'], 7, 'time', 900, 1, 'Foulée courte, attaque médio-pied.', true),
  X('velo', 'Vélo d’appartement', 'cardio', 'jambes', 2, 1, 'salle', [], 6.8, 'time', 900, 1, 'Cadence 80–90 tr/min, résistance modérée.'),
  X('corde', 'Corde à sauter', 'cardio', 'full', 4, 2, 'aucun', ['genou'], 11, 'time', 60, 4, 'Petits sauts sur l’avant du pied, poignets actifs.', true),
  X('rameur', 'Rameur', 'cardio', 'full', 3, 2, 'salle', ['dos'], 7, 'time', 600, 1, 'Jambes → buste → bras, puis l’inverse au retour.'),
  X('jumping-jacks', 'Jumping jacks', 'cardio', 'full', 2, 1, 'aucun', ['genou'], 8, 'time', 45, 3, 'Réception souple, genoux légèrement fléchis.', true),
  X('montees-genoux', 'Montées de genoux', 'cardio', 'jambes', 3, 1, 'aucun', ['genou'], 8, 'time', 40, 3, 'Genoux à hauteur de hanches, bras dynamiques.', true),
  X('squat', 'Squat au poids du corps', 'force', 'jambes', 2, 1, 'aucun', ['genou'], 5, 'reps', 15, 3, 'Talons au sol, dos neutre, cuisses parallèles au sol.'),
  X('pompes', 'Pompes', 'force', 'haut', 3, 1, 'aucun', ['epaule'], 3.8, 'reps', 10, 3, 'Corps gainé en planche, coudes à 45°.'),
  X('pompes-genoux', 'Pompes sur les genoux', 'force', 'haut', 1, 1, 'aucun', ['epaule'], 3.5, 'reps', 10, 3, 'Ligne droite des genoux aux épaules.'),
  X('fentes', 'Fentes alternées', 'force', 'jambes', 3, 1, 'aucun', ['genou'], 5, 'reps', 12, 3, 'Genou avant au-dessus de la cheville.'),
  X('pont-fessier', 'Pont fessier', 'force', 'jambes', 1, 1, 'aucun', [], 3.5, 'reps', 15, 3, 'Serrez les fessiers 1 s en haut du mouvement.'),
  X('gainage', 'Gainage planche', 'force', 'core', 2, 1, 'aucun', [], 3.8, 'time', 40, 3, 'Nombril rentré, ne creusez pas le dos.'),
  X('superman', 'Superman', 'force', 'core', 1, 1, 'aucun', [], 3.5, 'reps', 12, 3, 'Levez bras et jambes sans forcer sur la nuque.'),
  X('crunch-velo', 'Crunch vélo', 'force', 'core', 2, 1, 'aucun', ['dos'], 4, 'reps', 20, 3, 'Coude vers genou opposé, lentement.'),
  X('rowing', 'Rowing haltères', 'force', 'haut', 2, 1, 'halteres', ['dos'], 5, 'reps', 12, 3, 'Tirez le coude vers la hanche, omoplates serrées.'),
  X('developpe-epaules', 'Développé épaules', 'force', 'haut', 3, 2, 'halteres', ['epaule'], 5, 'reps', 10, 3, 'Ne cambrez pas, gainage actif.'),
  X('souleve-roumain', 'Soulevé de terre roumain', 'force', 'jambes', 4, 2, 'halteres', ['dos'], 6, 'reps', 10, 4, 'Hanches vers l’arrière, dos plat, haltères près des jambes.'),
  X('goblet-squat', 'Goblet squat', 'force', 'jambes', 3, 2, 'halteres', ['genou'], 5.5, 'reps', 12, 4, 'Haltère contre la poitrine, coudes entre les genoux.'),
  X('dips', 'Dips sur chaise', 'force', 'haut', 3, 2, 'aucun', ['epaule'], 4, 'reps', 10, 3, 'Coudes vers l’arrière, descente contrôlée.'),
  X('tractions', 'Tractions', 'force', 'haut', 5, 3, 'salle', ['epaule'], 8, 'reps', 6, 4, 'Partez bras tendus, menton au-dessus de la barre.'),
  X('burpees', 'Burpees', 'hiit', 'full', 5, 2, 'aucun', ['genou', 'epaule'], 10, 'time', 30, 5, 'Rythme constant plutôt que sprint puis arrêt.', true),
  X('mountain-climbers', 'Mountain climbers', 'hiit', 'full', 4, 2, 'aucun', ['epaule'], 9, 'time', 30, 4, 'Hanches basses, genoux vers la poitrine.'),
  X('squat-saute', 'Squats sautés', 'hiit', 'jambes', 4, 2, 'aucun', ['genou'], 9, 'time', 30, 4, 'Réception silencieuse, amortissez.', true),
  X('kettlebell-swing', 'Kettlebell swing', 'hiit', 'full', 4, 2, 'salle', ['dos'], 9.8, 'reps', 15, 4, 'Le mouvement vient des hanches, pas des bras.'),
  X('shadow-boxing', 'Shadow boxing', 'hiit', 'haut', 3, 1, 'aucun', [], 7.8, 'time', 60, 3, 'Sans impact : idéal si les genoux sont sensibles.'),
  X('salutation-soleil', 'Salutation au soleil', 'yoga', 'full', 2, 1, 'aucun', [], 3.3, 'time', 300, 1, 'Synchronisez chaque mouvement avec la respiration.'),
  X('guerrier', 'Posture du guerrier II', 'yoga', 'jambes', 1, 1, 'aucun', [], 2.5, 'time', 60, 2, 'Genou avant fléchi à 90°, regard au loin.'),
  X('chien-tete-bas', 'Chien tête en bas', 'yoga', 'full', 1, 1, 'aucun', ['epaule'], 2.5, 'time', 45, 2, 'Allongez le dos avant de tendre les jambes.'),
  X('respiration', 'Respiration guidée', 'yoga', 'full', 1, 1, 'aucun', [], 1.3, 'time', 240, 1, 'Inspirez 4 s, expirez 6 s.'),
  X('mobilite-hanches', 'Mobilité des hanches', 'mobilite', 'jambes', 1, 1, 'aucun', [], 2.3, 'time', 60, 1, 'Grands cercles lents dans les deux sens.'),
  X('cercles-epaules', 'Cercles d’épaules', 'mobilite', 'haut', 1, 1, 'aucun', [], 2.3, 'time', 45, 1, 'Amplitude progressive.'),
  X('chat-vache', 'Chat-vache', 'mobilite', 'core', 1, 1, 'aucun', [], 2.3, 'time', 60, 1, 'Enroulez puis creusez le dos vertèbre par vertèbre.'),
  X('etirement-ischios', 'Étirement ischio-jambiers', 'mobilite', 'jambes', 1, 1, 'aucun', [], 2.3, 'time', 60, 1, 'Sans à-coups, 30 s par jambe.'),
];
export const BY_ID = Object.fromEntries(CATALOG.map(e => [e.id, e]));

const GOAL_W = {
  perte_poids: { cardio: 1, hiit: 0.9, force: 0.6, yoga: 0.2, mobilite: 0.2 },
  muscle: { force: 1.1, hiit: 0.5, cardio: 0.25, yoga: 0.2, mobilite: 0.2 },
  endurance: { cardio: 1.1, hiit: 0.8, force: 0.4, yoga: 0.2, mobilite: 0.2 },
  forme: { cardio: 0.7, force: 0.7, hiit: 0.6, yoga: 0.5, mobilite: 0.3 },
  souplesse: { yoga: 1.1, mobilite: 0.9, force: 0.35, cardio: 0.3, hiit: 0.1 },
};
export const GOALS = Object.keys(GOAL_W);
const ZONES = { perte_poids: [0.6, 0.7], muscle: [0.5, 0.7], endurance: [0.65, 0.8], forme: [0.6, 0.75], souplesse: [0.4, 0.55] };
const FOCUS = ['full', 'jambes', 'haut', 'core'];
export const TRAINING_DAYS = { 1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
const TITLES = { cardio: 'Cardio brûle-graisse', force: 'Renforcement musculaire', hiit: 'HIIT express', yoga: 'Yoga & récupération', mobilite: 'Mobilité & souplesse' };
const FOCUS_LABEL = { full: 'corps complet', jambes: 'bas du corps', haut: 'haut du corps', core: 'gainage' };
const GOAL_LABEL = { perte_poids: 'perte de poids', muscle: 'prise de muscle', endurance: 'endurance', forme: 'remise en forme', souplesse: 'souplesse' };
const CAT_LABEL = { cardio: 'cardio', force: 'renforcement', hiit: 'HIIT', yoga: 'yoga', mobilite: 'mobilité' };
const INJ_LABEL = { genou: 'les genoux', dos: 'le dos', epaule: 'les épaules' };

// shortcut: jours en UTC, peut décaler d'un jour entre minuit et 1 h en France ; passer au fuseau utilisateur si besoin.
export const dayKey = d => new Date(d).toISOString().slice(0, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const weekIdx = d => (new Date(d).getUTCDay() + 6) % 7; // lundi = 0

export function rng(seed) { // mulberry32 : aléatoire reproductible (même jour → même séance)
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = s => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

const hasEquip = (p, e) => e === 'aucun' || p.equipment?.includes(e) || (e === 'halteres' && p.equipment?.includes('salle'));

export function hrZone(p) { // formule de Tanaka + méthode de Karvonen
  const max = Math.round(208 - 0.7 * p.age), rest = p.restingHr || 65, [lo, hi] = ZONES[p.goal] || ZONES.forme;
  return { max, low: Math.round(rest + lo * (max - rest)), high: Math.round(rest + hi * (max - rest)) };
}

export function buildSession({ profile: p, adapt = {}, history = [], readiness = 80, date = new Date(), focus = null, variant = 0 }) {
  const level = p.level || 1, factor = adapt.intensityFactor || 1;
  const recovery = readiness < 50;
  const lowImpact = p.weightKg / (p.heightCm / 100) ** 2 >= 30 || p.age >= 60;
  const target = (level + 1) * factor * (readiness < 70 ? 0.85 : 1);
  const maxInt = recovery ? 2 : Math.min(Math.round(target + 1), p.age >= 60 ? 3 : 5);
  const w = GOAL_W[recovery ? 'souplesse' : p.goal];

  const reasons = [];
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => CAT_LABEL[c]).join(' et ');
  reasons.push(recovery ? `Forme du jour ${readiness}/100 : séance douce pour bien récupérer` : `Objectif ${GOAL_LABEL[p.goal]} : priorité au ${top}`);
  if (p.preferences?.length) reasons.push(`Vos préférences (${p.preferences.map(c => CAT_LABEL[c]).join(', ')}) sont favorisées`);
  if (p.injuries?.length) reasons.push(`Exercices sollicitant ${p.injuries.map(i => INJ_LABEL[i]).join(', ')} exclus`);
  if (lowImpact) reasons.push('Sauts et impacts exclus pour protéger vos articulations');
  if (Math.abs(factor - 1) > 0.02) reasons.push(`Volume ajusté à ${Math.round(factor * 100)} % d’après vos retours`);
  if (!recovery && readiness < 70) reasons.push(`Intensité modérée : forme du jour ${readiness}/100`);

  const t = new Date(date).getTime();
  const within = h => history.filter(x => { const d = t - new Date(x.date).getTime(); return d >= 0 && d < h * 3600e3; }).flatMap(x => x.exercises);
  const recent = new Set(within(48));
  const sore = new Set(within(24).map(id => BY_ID[id]).filter(e => e?.cat === 'force').map(e => e.group));
  if (sore.size) reasons.push('Muscles travaillés hier mis au repos');

  const pool = CATALOG.filter(e => e.level <= level && hasEquip(p, e.equip) && e.int <= maxInt
    && !e.contra.some(c => p.injuries?.includes(c)) && !(lowImpact && e.impact));
  const r = rng(hash(`${p.id}|${dayKey(date)}|${variant}`));
  const jitter = Object.fromEntries(CATALOG.map(e => [e.id, r() * (variant ? 0.9 : 0.4)]));
  const score = e => w[e.cat] + (p.preferences?.includes(e.cat) ? 0.4 : 0) + (adapt.affinity?.[e.cat] || 0) * 0.5
    - 0.25 * Math.abs(e.int - target) - (recent.has(e.id) ? 0.3 : 0) - (e.cat === 'force' && sore.has(e.group) ? 0.4 : 0)
    + (focus && e.group === focus ? 0.35 : 0) + jitter[e.id];

  const k = (0.8 + 0.2 * level) * factor * (recovery ? 0.7 : 1);
  const dose = e => {
    const value = e.mode === 'reps' ? Math.max(4, Math.round(e.base * k)) : Math.max(20, Math.round((e.base * k) / 5) * 5);
    const rest = e.int >= 4 ? 45 : e.int >= 2 ? 30 : 15;
    const { id, name, cat, group, int, mode, tip, met, sets } = e;
    return { id, name, cat, group, int, mode, tip, met, sets, value, rest, seconds: sets * (mode === 'reps' ? value * 3 : value) + (sets - 1) * rest };
  };
  const byJitter = (a, b) => jitter[b.id] - jitter[a.id];
  const warmup = pool.filter(e => e.cat === 'mobilite').sort(byJitter).slice(0, 2).map(dose);
  const used = new Set(warmup.map(e => e.id));
  const cooldown = pool.filter(e => ['yoga', 'mobilite'].includes(e.cat) && e.int === 1 && !used.has(e.id)).sort(byJitter).slice(0, 1).map(dose);
  cooldown.forEach(e => used.add(e.id));

  const sum = arr => arr.reduce((s, e) => s + e.seconds, 0);
  let budget = (recovery ? Math.min(20, p.minutesPerSession) : p.minutesPerSession) * 60 - sum(warmup) - sum(cooldown);
  const main = [], catN = {}, groupN = {};
  const allowMobility = recovery || p.goal === 'souplesse';
  while (budget > 60) {
    const cands = pool.filter(e => !used.has(e.id) && (allowMobility || e.cat !== 'mobilite'))
      .map(e => ({ e, s: score(e) - 0.35 * (catN[e.cat] || 0) - 0.15 * (groupN[e.group] || 0) }))
      .sort((a, b) => b.s - a.s);
    if (!cands.length) break;
    const { e } = cands[0];
    used.add(e.id);
    let d = dose(e);
    if (d.seconds > budget + 60) {
      if (d.mode !== 'time' || d.sets !== 1) continue; // trop long et non raccourcissable
      const v = Math.max(60, Math.round(budget / 5) * 5);
      d = { ...d, value: v, seconds: v };
    }
    main.push(d);
    budget -= d.seconds;
    catN[e.cat] = (catN[e.cat] || 0) + 1;
    groupN[e.group] = (groupN[e.group] || 0) + 1;
  }

  const items = [...warmup, ...main, ...cooldown];
  const seconds = sum(items);
  const dom = Object.entries(catN).sort((a, b) => b[1] - a[1])[0]?.[0] || 'mobilite';
  return {
    date: dayKey(date),
    title: recovery ? 'Récupération active' : TITLES[dom] + (focus ? ` · ${FOCUS_LABEL[focus]}` : ''),
    recovery, focus,
    durationMin: Math.round(seconds / 60),
    kcal: Math.round(items.reduce((s, e) => s + (e.met * p.weightKg * e.seconds) / 3600, 0)),
    intensity: +(main.reduce((s, e) => s + e.int, 0) / (main.length || 1)).toFixed(1),
    hrZone: hrZone(p),
    warmup, main, cooldown, reasons,
  };
}

const focusFor = (p, idx) => {
  const train = TRAINING_DAYS[p.daysPerWeek] || TRAINING_DAYS[3];
  if (!train.includes(idx) || p.goal === 'souplesse') return { training: train.includes(idx), focus: null };
  return { training: true, focus: FOCUS[train.filter(i => i < idx).length % FOCUS.length] };
};

export function todaySession(ctx, now = new Date(), variant = 0) {
  const { training, focus } = focusFor(ctx.profile, weekIdx(now));
  const s = buildSession({ ...ctx, date: now, focus, variant });
  if (!training) s.reasons.unshift('Jour de repos dans votre programme : séance optionnelle');
  return s;
}

export function weeklyPlan(ctx, now = new Date()) {
  const today = weekIdx(now), monday = now.getTime() - today * 864e5;
  return Array.from({ length: 7 }, (_, i) => {
    if (i === today) return { ...todaySession(ctx, now), today: true, rest: !focusFor(ctx.profile, i).training };
    const date = new Date(monday + i * 864e5);
    const { training, focus } = focusFor(ctx.profile, i);
    if (!training) return { date: dayKey(date), rest: true, title: 'Repos actif', tip: 'Marche de 30 min et 10 min de mobilité.' };
    return buildSession({ ...ctx, date, focus, readiness: 80 });
  });
}

// Évaluation continue : le ressenti ajuste le volume, la note ajuste l'affinité par catégorie.
export function adaptFromFeedback(prev = {}, cats, rating, difficulty) {
  const f = clamp((prev.intensityFactor ?? 1) * ({ trop_dur: 0.94, trop_facile: 1.05 }[difficulty] || 1), 0.6, 1.5);
  const affinity = { ...prev.affinity };
  // moyenne mobile vers (note - 3) / 2 ∈ [-1, 1], pondérée par la part de chaque catégorie dans la séance
  for (const c of new Set(cats)) {
    const share = cats.filter(x => x === c).length / cats.length, a = affinity[c] || 0;
    affinity[c] = +(a + 0.3 * share * ((rating - 3) / 2 - a)).toFixed(2);
  }
  return { intensityFactor: +f.toFixed(3), affinity };
}
