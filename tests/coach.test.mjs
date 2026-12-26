// Tableau RPE, effet de la fatigue et types de séance (force, hypertrophie, mixte).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, customProfile } from './app.mjs';

let app;
before(() => { app = openApp({ state: state() }); });
after(() => app.close());

// Tableau RTS (Mike Tuchscherer), recopié en entier : une ligne par nombre de répétitions, RPE 10 → 6 par demi-point.
const TABLE = {
  1: [100, 97.8, 95.5, 93.9, 92.2, 90.7, 89.2, 87.8, 86.3],
  2: [95.5, 93.9, 92.2, 90.7, 89.2, 87.8, 86.3, 85, 83.7],
  3: [92.2, 90.7, 89.2, 87.8, 86.3, 85, 83.7, 82.4, 81.1],
  4: [89.2, 87.8, 86.3, 85, 83.7, 82.4, 81.1, 79.9, 78.6],
  5: [86.3, 85, 83.7, 82.4, 81.1, 79.9, 78.6, 77.4, 76.2],
  6: [83.7, 82.4, 81.1, 79.9, 78.6, 77.4, 76.2, 75.1, 73.9],
  7: [81.1, 79.9, 78.6, 77.4, 76.2, 75.1, 73.9, 72.3, 70.7],
  8: [78.6, 77.4, 76.2, 75.1, 73.9, 72.3, 70.7, 69.4, 68],
  9: [76.2, 75.1, 73.9, 72.3, 70.7, 69.4, 68, 66.7, 65.3],
  10: [73.9, 72.3, 70.7, 69.4, 68, 66.7, 65.3, 64, 62.6],
  11: [70.7, 69.4, 68, 66.7, 65.3, 64, 62.6, 61.3, 59.9],
  12: [68, 66.7, 65.3, 64, 62.6, 61.3, 59.9, 58.6, 57.4],
};
const P = (a, id, l, st) => a.run(`prescribe("${id}",{F:{lvl:${l},t:FT[${l}],why:[]},style:${st ? `"${st}"` : 'undefined'}})`);
const MOVES = ['dip', 'pull', 'squat', 'bench', 'deadlift'];

test('tableau RPE : les 108 cases, de 1 à 12 répétitions et de RPE 10 à 6', () => {
  for (const [r, row] of Object.entries(TABLE)) row.forEach((pct, i) =>
    assert.equal(app.run(`pctRTS(${r},${10 - i / 2})`), pct, `${r} rép. à RPE ${10 - i / 2}`));
});

test('squat de départ : 3 répétitions à RPE 7 = 83,7 % de 241 kg, soit 200 kg', () => {
  const B = app.run('prescribe("squat")');
  assert.deepEqual([B.top.reps, B.top.rpe, B.top.load], [3, 7, 200]);
});

test('profil personnalisé : la base suit la série de référence avec le bon tableau, sans modifier le profil', t => {
  const c = openApp({ state: state([], customProfile()) }); t.after(c.close);
  assert.ok(Math.abs(c.run('cE1("squat")') - 60 / 0.811) < 0.1);
  assert.equal(c.run('cInfo("squat").e1'), 80);
});

test('fatigue : la charge baisse en plus du RPE, pour tous les mouvements et tous les types', t => {
  const c = openApp({ state: state([], customProfile()) }); t.after(c.close);
  for (const [a, ids] of [[app, MOVES], [c, ['pull', 'squat']]]) for (const id of ids) for (const st of ['force', 'hyper', 'mixte']) {
    const [n, f, e] = [3, 2, 1].map(l => P(a, id, l, st)), w = `${id} ${st}`;
    assert.ok(f.top.rpe < n.top.rpe, `${w} : RPE`);
    assert.ok(f.top.load < n.top.load, `${w} : top set ${f.top.load} / ${n.top.load}`);
    assert.ok(e.top.load <= f.top.load, `${w} : épuisé ${e.top.load} / ${f.top.load}`);
    assert.ok(f.bo.load < n.bo.load, `${w} : back-offs`);
    if (n.ex && f.ex) assert.ok(f.ex.load < n.ex.load, `${w} : volume`);
  }
});

test('fatigue annoncée pendant la séance : les séries restantes baissent, celles déjà faites ne bougent pas', t => {
  const a = openApp({ state: state() }); t.after(a.close);
  a.run('openPlanSheet(), 0');
  const before = a.run('CUR.rows');
  a.run('(CUR.rows[0].done=true, setSheetFeel("Fatigué"), 0)');
  const after = a.run('CUR.rows');
  assert.equal(after[0].load, before[0].load);
  assert.ok(after.slice(1).every((r, i) => r.load < before[i + 1].load));
  a.run('(setSheetFeel("Normal"), 0)');
  assert.deepEqual(a.run('CUR.rows.map(r=>r.load)'), before.map(r => r.load));
});

test('types : la force est plus lourde, l’hypertrophie a plus de répétitions, tout tient en 45 min', () => {
  for (const id of MOVES) {
    const [f, h, m] = ['force', 'hyper', 'mixte'].map(s => P(app, id, 3, s));
    assert.ok(f.top.load > h.top.load && f.top.reps <= 3 && h.top.reps >= 8, id);
    assert.ok(m.top.reps <= 3 && m.bo.reps >= 6, id);
    for (const B of [f, h, m]) assert.ok(B.min >= 25 && B.min <= 45, `${id} ${B.style} : ${B.min} min`);
  }
});

test('types : ils tournent d’après les séances faites, notées dans le Journal ou dans le Programme', t => {
  const st = (log, id) => { const a = openApp({ state: state(log) }); t.after(a.close); return a.run(`nextStyle("${id}")`); };
  const s = (date, ex, reps, extra) => free(date + ex, date, ex, [[reps, 100, 7]], extra);
  assert.equal(st([], 'squat'), 'force');
  assert.equal(st([s('2026-06-10', 'squat', 3), s('2026-06-12', 'pull', 6)], 'squat'), 'hyper');
  assert.equal(st([s('2026-06-10', 'squat', 8), s('2026-06-12', 'pull', 3)], 'squat'), 'mixte');
  assert.equal(st([s('2026-06-10', 'squat_hb', 6), s('2026-06-12', 'pull', 8)], 'squat'), 'force'); // une variante compte
  assert.equal(st([s('2026-06-12', 'pull', 3)], 'squat'), 'hyper'); // jamais deux fois de suite le même type
});

test('valider une séance enregistre son type et laisse les anciennes séances intactes', t => {
  const old = free('a', '2026-06-10', 'squat', [[5, 150, 7.5, 120]], { note: 'ok' });
  const a = openApp({ state: state([old]) }); t.after(a.close);
  a.run('(PK.style="hyper", renderPlan(), openPlanSheet(), CUR.rows.forEach(r=>{ r.done=true; }), saveSession(), 0)');
  const log = a.saved().log;
  assert.deepEqual(log.find(e => e.id === 'a'), old);
  assert.equal(log.find(e => e.kind === 'plan').style, 'hyper');
  assert.deepEqual(a.errors, []);
});
