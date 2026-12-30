// « Dis ta série » dans la recherche, et la récompense à deux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free } from './app.mjs';

const open = (t, log = [], p = profile()) => { const a = openApp({ state: state(log, p) }); t.after(a.close); return a; };
const q = (a, s) => a.window.document.querySelector(s);

test('dictée : les phrases de tous les jours sont comprises', t => {
  const a = open(t), P = (x, w) => { const o = a.run(`lireSerie(${JSON.stringify(x)})`); assert.ok(o, x); for (const k in w) assert.equal(o[k], w[k], `${x} : ${k}=${o[k]}`); };
  P('bench 4 séries de 5 à 100 RPE 8', { ex: 'bench', n: 4, r: 5, w: 100, rpe: 8 });
  P('bench quatre séries de cinq à cent kilos RPE huit', { ex: 'bench', n: 4, r: 5, w: 100, rpe: 8 });
  P('dips cinq fois trois soixante-douze et demi', { ex: 'dip', n: 5, r: 3, w: 72.5 });
  P('squat 200 kg 3 reps RPE 7,5', { ex: 'squat', n: 1, r: 3, w: 200, rpe: 7.5 });
  P("J'ai fait des tractions 3 séries de 5 au poids du corps", { ex: 'pull', n: 3, r: 5, w: 0 });
  P('tractions 3x5 avec 10 kg d’aide', { ex: 'pull', n: 3, r: 5, w: -10 });
  P('4x8 soulevé de terre roumain 80 kg r.p.e. 7', { ex: 'rdl', n: 4, r: 8, w: 80, rpe: 7 });
  P("J'ai couru 5,2 km en 31 minutes", { run: 1, km: 5.2, sec: 1860 });
  for (const x of ['squat', 'développé couché', 'bench 100', 'squat 3x5 à 100 et bench 3x5 à 80', 'truc 3x5 à 20', 'squat 3x5 à 100 RPE 80', '5 km', ''])
    if (x !== '5 km') assert.equal(a.run(`lireSerie(${JSON.stringify(x)})`), null, x);
});

for (const [n, p] of [['préchargé', profile()], ['perso', customProfile()]]) test(`dictée : aperçu, puis Ajouter note la série (${n})`, t => {
  const a = open(t, [], p); a.run('openSearch(),1');
  a.type('q', 'squat 3 séries de 5 à 80 RPE 8');
  assert.match(a.$('s-body').textContent, /Squat.*3 × 5.*80 kg · RPE 8/s); assert.equal(a.saved()?.log?.length || 0, 0, 'rien n’est noté avant Ajouter');
  q(a, '[data-say="add"]').click();
  assert.deepEqual(a.saved().log[0].items, [{ ex: 'squat', sets: [[5, 80, 8], [5, 80, 8], [5, 80, 8]] }]);
  a.run('openSearch(),1'); a.type('q', 'course 5 km en 30 min'); q(a, '[data-say="add"]').click();
  assert.deepEqual([a.saved().log[1].kind, a.saved().log[1].run.km, a.saved().log[1].run.sec], ['run', 5, 1800]);
  a.run('openSearch(),1'); a.type('q', 'squat'); assert.ok(q(a, '#s-body [data-pick="squat"]')); assert.equal(q(a, '[data-say]'), null);
  assert.deepEqual(a.errors, []);
});

test('dictée : charge oubliée, on reprend la dernière ; jamais fait, on demande', t => {
  const a = open(t, [free('a', '2026-06-10', 'bench', [[5, 90, 8]])]); a.run('openSearch(),1');
  a.type('q', 'bench 3x5'); assert.match(a.$('s-body').textContent, /90 kg \(comme la dernière fois\)/);
  a.type('q', 'squat 3x5'); assert.match(a.$('s-body').textContent, /manque la charge/); assert.equal(q(a, '[data-say="add"]'), null);
  q(a, '[data-say="edit"]').click(); assert.equal(a.run('openSheet'), 'sh-entry'); assert.equal(a.$('e-n').value, '3');
  a.run('openSearch(),1'); a.type('q', 'course 5 km'); q(a, '[data-say="edit"]').click(); assert.equal(a.$('rq-dist').value, '5');
});

const wk = (id, mon) => [0, 2, 4].map((n, i) => free(id + mon + i, new Date(Date.parse(mon) + n * 864e5).toISOString().slice(0, 10), 'squat', Array(5).fill([5, 60, 8])));
const duo = (t, mine, his, prize) => { const a = open(t, mine, profile({ goal: 3, ...(prize ? { prize } : {}) }));
  a.run(`DUO.st="linked",DUO.partner=sanitize(${JSON.stringify(state(his, customProfile({ goal: 3 })))}),showTab("duo"),renderDuo(),1`); return a; };

test('récompense : choisir, compter les semaines réussies à deux, sans remise à zéro', t => {
  const W = ['2026-05-18', '2026-05-25', '2026-06-01', '2026-06-08'];
  const a = duo(t, W.flatMap(w => wk('m', w)), [W[0], W[1], W[3]].flatMap(w => wk('h', w)), { t: 5, name: 'Resto', n: 4, from: '2026-05-25' });
  assert.match(q(a, '#duo-body [data-prize]').textContent, /Resto2 sur 4Encore 2 semaines/);
  q(a, '[data-prize]').click(); q(a, '[data-pzw="2"]').click(); a.click('pz-save');
  assert.equal(a.saved().profile.prize.from, '2026-05-25', 'changer le nombre garde les semaines gagnées');
  assert.match(q(a, '[data-prize]').textContent, /Gagné/);
  q(a, '[data-prize]').click(); a.type('pz-in', '<b>Spa</b>'); a.click('pz-save');
  assert.match(q(a, '[data-prize]').textContent, /<b>Spa<\/b>0 sur 4/); assert.equal(a.saved().profile.prize.from, '2026-06-15');
  q(a, '[data-prize]').click(); a.click('pz-del'); assert.match(q(a, '[data-prize]').textContent, /Choisir une récompense/);
  assert.deepEqual(a.errors, []);
});

test('récompense : la plus récente des deux compte, une donnée abîmée est ignorée', t => {
  const a = duo(t, [], [], { t: 5, name: 'Resto', n: 4, from: '2026-06-15' });
  a.run('DUO.partner.profile.prize={t:9,name:"Cinéma",n:2,from:"2026-06-15"},renderDuo(),1'); assert.match(q(a, '[data-prize]').textContent, /Cinéma/);
  a.run('DUO.partner.profile.prize={t:10,del:true},renderDuo(),1'); assert.match(q(a, '[data-prize]').textContent, /Choisir/);
  a.run('DUO.partner.profile.prize={t:11,name:3,n:"x"},renderDuo(),1'); assert.match(q(a, '[data-prize]').textContent, /Choisir/);
  assert.deepEqual(a.errors, []);
});
