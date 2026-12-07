import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSession, adaptFromFeedback, BY_ID } from './reco.js';
import { validateMetric, linreg, readiness } from './health.js';
import { gamify } from './gamification.js';

const P = { id: 't', age: 30, heightCm: 175, weightKg: 75, level: 2, goal: 'perte_poids', daysPerWeek: 3, minutesPerSession: 30, restingHr: 60, preferences: [], equipment: [], injuries: [] };
const all = s => [...s.warmup, ...s.main, ...s.cooldown];

test('blessure au genou : aucun exercice contre-indiqué', () => {
  const s = buildSession({ profile: { ...P, injuries: ['genou'] } });
  assert.ok(all(s).length > 0);
  assert.ok(all(s).every(e => !BY_ID[e.id].contra.includes('genou')));
});

test('durée de séance proche du temps disponible', () => {
  const s = buildSession({ profile: P });
  assert.ok(s.durationMin >= 20 && s.durationMin <= 36, `durée ${s.durationMin}`);
});

test('forme basse : mode récupération, intensité ≤ 2', () => {
  const s = buildSession({ profile: P, readiness: 40 });
  assert.equal(s.recovery, true);
  assert.ok(s.main.every(e => e.int <= 2));
});

test('IMC ≥ 30 : pas d’exercice à impact', () => {
  const s = buildSession({ profile: { ...P, weightKg: 110, level: 3 } });
  assert.ok(all(s).every(e => !BY_ID[e.id].impact));
});

test('feedback « trop dur » réduit le volume, bonne note augmente l’affinité', () => {
  const a = adaptFromFeedback({ intensityFactor: 1, affinity: {} }, ['cardio'], 5, 'trop_dur');
  assert.equal(a.intensityFactor, 0.94);
  assert.equal(a.affinity.cardio, 0.3);
  const low = adaptFromFeedback(a, ['cardio'], 1, 'ok');
  assert.ok(low.affinity.cardio < a.affinity.cardio && low.affinity.cardio >= -1);
});

test('validation des mesures capteurs', () => {
  assert.equal(validateMetric({ type: 'hr_rest', value: 60, day: '2026-01-01' }), null);
  assert.match(validateMetric({ type: 'hr_rest', value: 250, day: '2026-01-01' }), /hors plage/);
  assert.ok(validateMetric({ type: 'steps', value: 'abc', day: '2026-01-01' }));
  assert.ok(validateMetric({ type: 'steps', value: 10, day: '2999-01-01' }));
});

test('régression linéaire', () => {
  const r = linreg([[0, 1], [1, 3], [2, 5]]);
  assert.equal(r.slope, 2);
  assert.equal(r.r2, 1);
});

test('forme du jour baisse si FC repos élevée et nuit courte', () => {
  const now = new Date('2026-03-10T10:00:00Z');
  const m = ['2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09'].map(day => ({ type: 'hr_rest', day, value: 60 }));
  m.push({ type: 'hr_rest', day: '2026-03-10', value: 70 }, { type: 'sleep', day: '2026-03-10', value: 5 });
  assert.ok(readiness(m, [], P, now).score < 50);
});

test('série de jours actifs', () => {
  const now = new Date('2026-03-10T10:00:00Z');
  const w = ['2026-03-08', '2026-03-09', '2026-03-10'].map(day => ({ day, date: day + 'T18:00:00Z', xp: 50, kcal: 200, durationMin: 30, cats: [] }));
  const g = gamify(w, [], P, now);
  assert.equal(g.streak, 3);
  assert.equal(g.xp, 150);
});
