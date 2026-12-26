// Les calculs dont dépendent les charges proposées.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, customProfile, TODAY } from './app.mjs';

let app;
before(() => { app = openApp({ state: state() }); });
after(() => app.close());
const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} devrait valoir environ ${b}`);

test('1RM estimé', () => {
  assert.equal(app.run('e1rm(200,1,10)'), 200);
  near(app.run('e1rm(100,5,10)'), 116.7, 0.1);
  assert.equal(app.run('pctRTS(1,10)'), 100);
  near(app.run('e1Any("squat",200,1,8)'), 200 / 0.922, 3); // RPE 8 sur 1 rép. ≈ 92 % du max
});

test('les mouvements lestés comptent le poids du corps, les barres non', () => {
  assert.equal(app.run('e1Any("dip",50,1,10)'), 50);
  const pct = app.run('pctRTS(5,8)') / 100;
  near(app.run('e1Any("dip",50,5,8)'), (86 + 50) / pct - 86, 0.01);
  near(app.run('e1Any("squat",150,5,8)'), 150 / pct, 0.01);
  assert.equal(app.run('setLoad("pull",20)'), 106);
  assert.equal(app.run('setLoad("squat",100)'), 100);
});

test('un meilleur résultat donne un meilleur niveau', () => {
  const s = l => app.run(`evaluate("squat","male",86,${l},1,10).score`);
  assert.ok(s(100) < s(150) && s(150) < s(220));
});

test('course : VDOT connu et temps prédit cohérent', () => {
  near(app.run('vdot(5,20*60)'), 49.8, 0.2); // table de Daniels : 5 km en 20:00
  near(app.run('predT(vdot(5,1200),5)'), 1200, 1);
  assert.equal(app.run('paceStr(1500,5)'), '5:00');
});

test('la rotation avance d’un mouvement après chaque séance du programme', t => {
  const plan = (id, date, m, load) => ({ id, t: 1, date, kind: 'plan', m, title: m, target: 7, topReps: 1, topRpe: 7, feel: 'Normal', main: [[1, load, 7]], items: [{ ex: m, sets: [[1, load, 7]] }] });
  assert.equal(app.run('mainId()'), 'dip');
  const next = openApp({ state: state([plan('p1', '2026-06-15', 'dip', 90)]) }); t.after(next.close);
  assert.equal(next.run('mainId()'), 'pull');
});

test('la séance proposée a des charges réalistes et arrondies', () => {
  const B = app.run('prescribe("squat")');
  assert.ok(B.top.load > 150 && B.top.load < 241, `top set à ${B.top.load} kg pour un max de 241`);
  assert.equal(B.top.load % 5, 0);
  assert.ok(B.top.rpe <= 8);
});

test('une douleur forte met en pause les exercices concernés, pas les autres', t => {
  const pain = openApp({ state: state([{ id: 'd', t: 1, date: TODAY, kind: 'pain', pain: { zone: 'Genoux', lvl: 9 } }]) }); t.after(pain.close);
  assert.equal(pain.run('prescribe("squat").block'), true);
  assert.ok(!pain.run('prescribe("bench").block'));
});

test('profil personnalisé : une séance est proposée parmi ses exercices', t => {
  const c = openApp({ state: state([], customProfile()) }); t.after(c.close);
  assert.ok(['pull', 'squat'].includes(c.run('planBlocks().list[0].id')));
});

test('semaine validée au nombre de séances visé', t => {
  const sets = Array(5).fill([5, 100, 8]);
  const log = ['2026-06-15', '2026-06-16', '2026-06-17'].map((d, i) => free('s' + i, d, 'squat', sets));
  const wk = openApp({ state: state(log) }); t.after(wk.close);
  const st = wk.run('stStats(D)');
  assert.equal(st.cur.n, 3);
  assert.equal(st.cur.ok, true);
  assert.equal(st.ton, 3 * 5 * 5 * 100);
});
