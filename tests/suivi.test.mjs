// Le programme suit les séances du Journal, et une vidéo analysée est enregistrée sans rien toucher.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, customProfile, TODAY } from './app.mjs';

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} devrait valoir environ ${b}`);
const open = (t, log, prof) => { const a = openApp({ state: state(log, prof) }); t.after(a.close); return a; };

test('charges : la base est remplacée par les séances du Journal, moyenne des 3 dernières', t => {
  const s = [['2026-06-01', 140], ['2026-06-05', 150], ['2026-06-09', 160], ['2026-06-13', 155]];
  const a = open(t, s.map(([d, w]) => free(d, d, 'squat', [[5, w, 8]])));
  near(a.run('curE1("squat")'), 155 / 0.811, 0.3); // (150 + 160 + 155) / 3
  assert.ok(a.run('prescribe("squat").top.load') < 180);
  near(open(t, []).run('curE1("squat")'), 241, 0.01);
});

test('charges : même suivi pour un profil créé', t => {
  const a = open(t, [free('a', '2026-06-10', 'squat', [[5, 70, 8]])], customProfile());
  near(a.run('curE1("squat")'), 70 / 0.811, 0.1);
});

test('charges : une variante proche compte avec son coefficient, la ligne principale passe avant', t => {
  near(open(t, [free('a', '2026-06-10', 'squat_hb', [[5, 141, 8]])]).run('curE1("squat")'), 141 / 0.811 / 0.94, 0.2);
  const e = free('a', '2026-06-10', 'bench', [[5, 100, 8]]); e.items.push({ ex: 'bench_larsen', sets: [[3, 140, 8]] });
  near(open(t, [e]).run('curE1("bench")'), 100 / 0.811, 0.1);
});

test('charges : une série sans RPE, ou très facile, ne fait jamais baisser la base', t => {
  assert.equal(open(t, [free('a', '2026-06-10', 'squat', [[8, 60, null]])]).run('curE1("squat")'), 241);
  assert.equal(open(t, [free('a', '2026-06-10', 'squat', [[5, 60, 5]])]).run('curE1("squat")'), 241);
  assert.ok(open(t, [free('a', '2026-06-10', 'squat', [[3, 240, null]])]).run('curE1("squat")') > 241);
});

test('rotation et cycle : une séance du Journal compte comme une séance du Programme', t => {
  const a = open(t, [free('a', '2026-06-10', 'dip', [[5, 60, 8]]), free('b', '2026-06-12', 'pull', [[5, 20, 8]])]);
  assert.equal(a.run('mainId()'), 'squat');
  assert.equal(a.run('cycCounts().dip'), 1);
});

/** Simule une vidéo : 3 répétitions de 40 cm, 60 images par seconde (2 mm par pixel). */
const film = (a, { ex = 'bench', w = 100, cm = 40 } = {}) => a.run(`(vbPlay=()=>{}, vbNew("${ex}",null,todayISO()), VB.vid=null, VB.w=${w}, VB.off=new Set(), VB.mode="disc", VB.mpp=.002,
  VB.pts=Array.from({length:60*9},(_,i)=>{ const t=i/60; return {t,x:300,y:300+${cm / 0.4}*Math.cos(2*Math.PI*t/3)}; }), vbCalc(), 0)`);
const sets = a => a.saved().log.filter(e => !e.del).flatMap(e => e.items.flatMap(i => i.sets));

test('vidéo : les données sont enregistrées dès la fin de l’analyse, même si on ferme aussitôt', t => {
  const a = open(t, []); film(a);
  a.run('(sheet(null), 0)');
  const [e] = a.saved().log, s = e.items[0].sets[0];
  assert.deepEqual([e.date, e.items[0].ex, s[1], s[4].r.length], [TODAY, 'bench', 100, s[0]]);
  assert.ok(s[0] >= 2 && s[4].r.length >= 2);
});

test('vidéo : corriger la charge, le RPE ou le jour met à jour la même série, sans doublon', t => {
  const a = open(t, []); film(a);
  a.window.document.querySelector('[data-vbw="2.5"]').click();
  a.window.document.querySelector('[data-vbp="8"]').click();
  assert.equal(sets(a).length, 1);
  assert.deepEqual(sets(a)[0].slice(1, 3), [102.5, 8]);
  const d = a.$('vb-day'); d.value = '2026-06-16'; d.dispatchEvent(new a.window.Event('change', { bubbles: true }));
  const log = a.saved().log.filter(e => !e.del);
  assert.deepEqual(log.map(e => e.date), ['2026-06-16']);
  assert.equal(sets(a).length, 1);
});

test('vidéo : la série déjà notée est complétée, et « Ne pas garder » la rend comme avant', t => {
  const a = open(t, []); film(a); const n = sets(a)[0][0]; a.close();
  const old = [n, 100, 7, 120], b = open(t, [free('a', TODAY, 'bench', [old])]); film(b);
  assert.equal(sets(b).length, 1);
  assert.deepEqual(sets(b)[0].slice(0, 4), old);
  assert.ok(sets(b)[0][4]);
  b.window.document.querySelector('[data-vbno]').click();
  assert.deepEqual(sets(b), [old]);
});

test('vidéo : une mesure douteuse est gardée mais ne sert pas aux comparaisons', t => {
  const a = open(t, []); film(a, { cm: 80 }); // 80 cm de montée au bench : impossible
  assert.equal(a.run('VB.sk'), 'chk');
  assert.equal(sets(a)[0][4].k, 1);
  a.run('(VB.vid=null, 0)');
  assert.equal(a.run('vbHist().length'), 0);
});
