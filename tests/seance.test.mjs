// Reprise après une coupure, temps compté, séance guidée, repère de distance.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free } from './app.mjs';

const day = n => new Date(Date.UTC(2026, 5, 17 - n)).toISOString().slice(0, 10);
const open = (t, log, p) => { const a = openApp({ state: state(log, p) }); t.after(a.close); a.window.eval('showTab("prog")'); return a; };
const q = (a, s) => a.window.document.querySelector(s);
const squats = (gap, n = 6) => Array.from({ length: n }, (_, i) => free('s' + i, day(gap + i * 4), 'squat', [[5, 100, 8], [5, 95, 8]]));
const plan = (a, id = 'squat') => a.run(`prescribe("${id}",{style:"force"})`);
const PROFILES = [['préchargé', profile()], ['perso', customProfile()]];

for (const [n, p] of PROFILES) test(`reprise : plus la coupure est longue, plus la charge baisse (${n})`, t => {
  const [j3, j20, j21, j35, j70] = [3, 20, 21, 35, 70].map(g => plan(open(t, squats(g), p)));
  assert.equal(j20.top.load, j3.top.load, 'sous 3 semaines, rien ne change');
  assert.ok(j3.top.load > j21.top.load && j21.top.load > j35.top.load && j35.top.load > j70.top.load);
  assert.ok(j70.top.load >= j3.top.load * .65 && j70.top.load <= j3.top.load * .75);
  assert.ok(j70.bo.load <= j70.top.load && j70.top.rpe >= 5 && j70.top.rpe < j3.top.rpe);
  assert.ok(j70.why.some(w => /Reprise après 10 semaines/.test(w)));
});

test('reprise : retour à la charge normale en 5 séances au plus, sans faire baisser le 1RM', t => {
  const old = squats(60), full = plan(open(t, squats(3, 10), profile())), seen = [];
  for (let k = 0; k <= 4; k++) { // k séances légères déjà faites depuis le retour
    const back = Array.from({ length: k }, (_, i) => free('b' + i, day((k - i) * 3), 'squat', [[3, 75, 5]]));
    const a = open(t, [...old, ...back], profile()), B = plan(a);
    seen.push(B.top.load); assert.ok(Math.abs(a.run('curE1("squat")') - 123.3) < 1); assert.notEqual(a.run('COACH.mode'), 'deload');
  }
  assert.ok(seen.every((x, i) => !i || x >= seen[i - 1]), seen.join());
  assert.equal(seen[4], full.top.load, seen.join());
  assert.ok(seen[0] < full.top.load);
});

test('reprise : pas pour un nouveau profil, ni après une course seule, et jamais d’aide imposée aux tractions', t => {
  assert.equal(open(t, [], customProfile()).run('REP.cut'), 0);
  const run = { id: 'r', t: 1, date: day(2), kind: 'run', title: 'Course', run: { km: 5, sec: 1800 } };
  assert.ok(open(t, [...squats(40), run], profile()).run('REP.cut') > 0);
  const pull = [0, 1, 2].map(i => free('p' + i, day(65 + i * 4), 'pull', [[5, 5, 8]]));
  assert.ok(plan(open(t, pull, customProfile()), 'pull').top.load >= 0);
});

for (const [n, p] of PROFILES) test(`peu de temps : 20 et 30 min tiennent, le top set garde sa charge (${n})`, t => {
  const a = open(t, squats(4), p);
  for (const id of ['squat', 'pull']) for (const st of ['force', 'hyper', 'mixte']) {
    const at = m => a.run(`prescribe("${id}",{style:"${st}",max:${m}})`), [b45, b30, b20] = [45, 30, 20].map(at);
    assert.ok(b30.min <= 30 && b20.min <= 20, `${id} ${st} ${b30.min} ${b20.min}`);
    assert.deepEqual(b20.top, b45.top); assert.ok(b20.bo.sets >= 1);
  }
  q(a, '[data-tm="20"]').click();
  assert.equal(q(a, '[data-tm="20"]').getAttribute('aria-pressed'), 'true');
  assert.match(a.$('pg-e').textContent, /20 min/);
  assert.equal(JSON.parse(a.window.localStorage.getItem('duofit:time')).m, 20);
  assert.ok(parseInt(q(a, '#plan .pg-s').textContent.split('·')[1]) <= 20);
  assert.deepEqual(a.errors, []);
});

test('repère de distance : +10 % de la plus longue sortie sur 30 jours, rien sans vraie sortie', t => {
  const r = (id, n, km, x = {}) => ({ id, t: 1, date: day(n), kind: 'run', title: 'Course', run: { km, sec: km * 380 }, ...x });
  const cap = l => open(t, l, customProfile()).run('runCap()');
  assert.deepEqual(cap([r('a', 3, 5.2), r('b', 6, 3), r('c', 45, 10), r('d', 5, 9, { del: true })]), { max: 5.2, cap: 5.7 });
  assert.equal(cap([]), null); assert.equal(cap([r('a', 3, 2)]), null);
  const a = open(t, [r('a', 3, 5.2)], customProfile()); q(a, '[data-pgm="__run"]').click();
  assert.match(a.$('plan').textContent, /5,7 km max/);
});

for (const [n, p] of PROFILES) test(`séance guidée : cocher lance le repos, le repos réel est gardé avec la série (${n})`, t => {
  const a = open(t, squats(4), p); q(a, '[data-pgm="squat"]').click(); a.click('plan-go');
  const top = a.run('CUR.rows[0].load'), ramp = a.run('CUR.ramp');
  assert.ok(ramp.length >= 3 && ramp.every((r, i) => r.load < top && (!i || r.load > ramp[i - 1].load)), JSON.stringify(ramp));
  q(a, '[data-rk="0"]').click();
  assert.equal(a.$('pl-rest').hidden, false); assert.match(a.$('pl-rest').textContent, /Montée 2/);
  q(a, '[data-rs="go"]').click(); assert.equal(a.$('pl-rest').hidden, true);
  q(a, '[data-ck="0"]').click();
  assert.match(a.$('pl-rest').textContent, /Back-off 1/);
  assert.equal(a.run('RS.tot'), a.run('CUR.rows[0].rs'));
  a.run('RS.beg-=185000,1'); q(a, '[data-rs="min"]').click(); q(a, '[data-rs="go"]').click();
  assert.equal(a.run('CUR.rows[0].rest'), 185);
  a.click('pl-save');
  const e = a.saved().log.find(x => x.kind.startsWith('plan')), sets = e.items[0].sets;
  assert.equal(sets.length, 1, 'la montée n’est pas notée'); assert.equal(sets[0][3], 185);
  assert.equal(a.run('RS.end'), 0); assert.deepEqual(a.errors, []);
});

test('séance guidée : pas de repos après la dernière série, décocher arrête le repos', t => {
  const a = open(t, squats(4), profile()); q(a, '[data-pgm="squat"]').click(); a.click('plan-go');
  q(a, '[data-ck="0"]').click(); q(a, '[data-rs="min"]').click(); q(a, '[data-ck="0"]').click();
  assert.equal(a.$('pl-rest').hidden, true);
  a.run('CUR.rows.slice(0,-1).forEach(r=>{r.done=true}),CUR.ramp.forEach(r=>{r.done=true}),renderPlanSheet(),1');
  [...a.window.document.querySelectorAll('[data-ck]')].pop().click();
  assert.equal(a.$('pl-rest').hidden, true); a.run('sheet(null),1');
});

test('montée : elle suit le top set quand le ressenti ou la charge changent', t => {
  const a = open(t, squats(4), profile()); a.run('PK.style="force",1'); q(a, '[data-pgm="squat"]').click(); a.click('plan-go');
  const ok = () => { const [top, L] = a.run('[CUR.rows[0].load,CUR.ramp.map(r=>r.load)]'); assert.ok(L.length && L.every(x => x < top), `${L} / ${top}`); return L; };
  const avant = ok(); q(a, '[data-feel="Épuisé"]').click(); assert.notDeepEqual(ok(), avant);
  a.$('pl-l-0').value = '60'; a.$('pl-l-0').dispatchEvent(new a.window.Event('change', { bubbles: true })); ok();
  assert.doesNotMatch(a.$('pl-ramp').textContent, /× 9\d/);
  const k = a.run('CUR.ramp.length') - 1; q(a, `[data-rk="${k}"]`).click();
  assert.match(a.$('pl-rest').textContent, /Top set/, 'une montée sautée ne revient pas');
});

for (const [n, p] of PROFILES) test(`top set fait comme prévu : les back-offs prévus ne bougent pas (${n})`, t => {
  for (const gap of [3, 25, 40, 70]) for (const st of ['force', 'hyper', 'mixte']) for (const id of ['squat', 'pull']) {
    const l = [...squats(gap, 3), ...[0, 1].map(i => free('p' + i, day(gap + 1 + i * 4), 'pull', [[5, 10, 8]]))];
    const a = open(t, l, p); a.run(`PK.pick="${id}",PK.style="${st}",openPlanSheet(),1`);
    const bo = () => a.run('CUR.rows.filter(r=>r.bo).map(r=>r.load)'), avant = bo();
    q(a, '#pl-body [data-ck="0"]').click(); assert.deepEqual(bo(), avant, `${id} ${st} ${gap} j`); a.run('sheet(null),1');
  }
});

test('reprise : un mouvement pas encore refait depuis la coupure reste allégé', t => {
  const old = [free('d', day(90), 'dip', [[3, 60, 8]]), free('s', day(88), 'squat', [[5, 100, 8]])];
  const back = ['squat', 'bench', 'pull', 'squat', 'bench'].map((x, i) => free('b' + i, day(15 - i * 3), x, [[5, 40, 6]]));
  const a = open(t, [...old, ...back], profile());
  assert.equal(a.run('repCut("squat")'), 0); assert.equal(a.run('repCut("dip")'), .15);
  assert.ok(plan(a, 'dip').rep);
});

test('repos : cocher la série suivante sans toucher « Je commence » garde quand même le repos', t => {
  const a = open(t, squats(4), profile()); a.run('PK.pick="squat",openPlanSheet(),1');
  q(a, '#pl-body [data-ck="0"]').click(); a.run('RS.beg-=200000,1'); q(a, '#pl-body [data-ck="1"]').click();
  const r = a.run('CUR.rows[0].rest'); assert.ok(r >= 120 && r < 200, String(r)); a.run('sheet(null),1');
});

test('course : la phrase suit « Mon temps »', t => {
  const a = open(t, [], customProfile({ run: true })); q(a, '[data-pgm="__run"]').click(); q(a, '[data-tm="20"]').click(); a.type('pg-r', 5);
  assert.match(a.$('pg-e').textContent, /raccourcie à 20 min/); assert.doesNotMatch(a.$('plan').textContent, /lignes droites/);
});
