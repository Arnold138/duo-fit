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
  assert.equal(sets.length, 1, 'la montée reste à part des séries de travail'); assert.equal(e.items[0].wu.length, 1, 'seule la montée cochée est notée'); assert.equal(sets[0][3], 185);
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

const start = (t, p, log = squats(4)) => { const a = open(t, log, p); q(a, '[data-pgm="squat"]').click(); a.click('plan-go'); return a; };
const quit = a => q(a, '#sh-plan [data-close]').click();

for (const [n, p] of PROFILES) test(`quitter la séance : on demande, rien n’est perdu (${n})`, t => {
  const a = start(t, p); q(a, '[data-rk="0"]').click(); q(a, '[data-rk="1"]').click(); q(a, '[data-ck="0"]').click();
  for (const fermer of [() => quit(a), () => a.click('scrim')]) {
    fermer(); assert.equal(a.$('pl-ask').hidden, false); assert.match(a.$('pl-ask').textContent, /3 séries validées/); assert.equal(a.run('openSheet'), 'sh-plan');
    q(a, '[data-ask="stay"]').click(); assert.equal(a.$('pl-ask').hidden, true); assert.equal(a.run('curN()'), 3);
  }
  quit(a); q(a, '[data-ask="pause"]').click(); assert.equal(a.run('openSheet'), null);
  assert.match(a.$('pg-cur').textContent, /Reprendre ma séance · 3 séries/);
  const avant = a.run('JSON.stringify([CUR.rows.map(r=>[r.load,r.reps,r.rpe,r.done]),CUR.ramp])');
  a.run('CUR=null,1'); a.click('cur-go'); // comme si l’iPhone avait fermé l’appli
  assert.equal(a.run('JSON.stringify([CUR.rows.map(r=>[r.load,r.reps,r.rpe,r.done]),CUR.ramp])'), avant);
  q(a, '[data-feel="Fatigué"]').click(); assert.equal(a.run('curN()'), 3);
  a.click('pl-save'); assert.equal(a.$('pg-cur').textContent, ''); assert.equal(a.window.localStorage.getItem('duofit:cur'), null);
  assert.deepEqual(a.errors, []);
});

test('quitter la séance : sans rien de validé, pas de question ; supprimer efface vraiment', t => {
  const a = start(t, profile()); quit(a); assert.equal(a.run('openSheet'), null);
  a.click('plan-go'); q(a, '[data-ck="0"]').click(); quit(a); q(a, '[data-ask="drop"]').click();
  assert.equal(a.run('openSheet'), null); assert.equal(a.$('pg-cur').textContent, ''); assert.equal(a.run('live().filter(e=>e.date===todayISO()).length'), 0);
});

test('séance en pause : celle d’un autre profil ou illisible ne revient pas', t => {
  const a = start(t, profile()); q(a, '[data-ck="0"]').click();
  const o = JSON.parse(a.window.localStorage.getItem('duofit:cur'));
  for (const x of [{ k: 'custom' }, { all: 3 }]) { a.window.localStorage.setItem('duofit:cur', JSON.stringify({ ...o, ...x })); assert.equal(a.run('curGet()'), null); }
});

for (const [n, p] of PROFILES) test(`chaque kilo validé compte, montée comprise, sans toucher au 1RM (${n})`, t => {
  const a = start(t, p), k = a.run('CUR.ramp.length'); for (let i = 0; i < k; i++) q(a, `[data-rk="${i}"]`).click();
  q(a, '[data-ck="0"]').click();
  const R = a.run('[...CUR.ramp,CUR.rows[0]].map(r=>[r.reps,r.load])'), kg = R.reduce((s, [r, l]) => s + r * l, 0);
  assert.match(a.$('pl-sum').textContent.replace(/\s/g, ''), new RegExp(`${k + 1}sériesvalidées·${Math.round(kg)}kg`));
  a.click('pl-save');
  const T = a.run('dayTot(todayISO())'); assert.equal(T.ton, kg); assert.equal(T.sets, k + 1); assert.equal(T.reps, R.reduce((s, x) => s + x[0], 0));
  assert.equal(a.run('exHist("squat").pop().ton'), kg); assert.equal(a.run('pWeek(myP()).ton-weekTonnage()'), 0);
  const [e1, vol] = a.run('[curE1("squat"),weekSetsByGroup().Jambes]');
  a.run('live().forEach(e=>(e.items||[]).forEach(i=>{ delete i.wu; })),rebuild(),1'); assert.deepEqual(a.run('[curE1("squat"),weekSetsByGroup().Jambes]'), [e1, vol]);
  assert.deepEqual(a.errors, []);
});

test('top set coché sans la montée : elle est sautée, donc pas comptée ; on peut la cocher après', t => {
  const a = start(t, profile()); q(a, '[data-ck="0"]').click();
  assert.equal(a.run('curWu().length'), 0); assert.equal(q(a, '[data-rk="0"]').getAttribute('aria-pressed'), 'false');
  q(a, '[data-rk="0"]').click(); assert.equal(a.run('curWu().length'), 1);
  q(a, '[data-ck="0"]').click(); a.run('sheet(null),1');
});

test('montée seule : elle est quand même enregistrée', t => {
  const a = start(t, profile()); const e1 = a.run('curE1("squat")'); q(a, '[data-rk="0"]').click(); a.click('pl-save');
  const T = a.run('dayTot(todayISO())'); assert.equal(T.sets, 1); assert.ok(T.ton > 0); assert.equal(a.run('curE1("squat")'), e1);
});

test('vidéo d’une série : elle reste avec la série, sans doublon, et la séance continue', t => {
  const a = start(t, profile()); q(a, '[data-ck="0"]').click(); q(a, '[data-rs="vid"]').click();
  assert.equal(a.run('openSheet'), 'sh-vbt'); assert.ok(a.run('RS.end') > 0, 'le repos continue');
  const load = a.run('CUR.rows[0].load'); assert.equal(a.run('VB.w'), load); assert.match(a.$('vb-panel').textContent, /Squat · Top set/);
  a.run(`(vbPlay=()=>{}, VB.off=new Set(), VB.mode="disc", VB.mpp=.002, VB.q={fps:60,q:.98}, VB.pts=[{t:0,x:1,y:1}],
    VB.reps=[0,1,2].map(i=>({v:.4,pv:.6,rom:.6,tc:1,te:1,tp:.3,dx:.01,path:[],t0:i,t1:i+1,gap:0})), VB.step="result", VB.sk="ok", vbPut(), 1)`);
  assert.equal(a.run('live().filter(e=>e.date===todayISO()).length'), 0, 'rien au journal avant la fin');
  q(a, '#sh-vbt [data-close]').click(); assert.equal(a.run('openSheet'), 'sh-plan'); assert.match(a.$('pl-body').textContent, /Vidéo ✓/);
  a.click('pl-save'); const s = a.saved().log.filter(e => e.date === '2026-06-17').flatMap(e => e.items).flatMap(i => i.sets);
  assert.equal(s.length, 1); assert.equal(s[0][1], load); assert.equal(s[0][4].r.length, 3); assert.deepEqual(a.errors.filter(e => !/Not implemented: HTMLMediaElement/.test(e)), []);
});

for (const [n, p] of PROFILES) test(`séance enregistrée ou supprimée : un champ qui perd le curseur ensuite ne la fait pas revenir (${n})`, t => {
  for (const fin of ['pl-save', 'drop']) {
    const a = start(t, p); q(a, '[data-ck="0"]').click(); const el = a.$('pl-r-0');
    if (fin === 'drop') { quit(a); q(a, '[data-ask="drop"]').click(); } else a.click(fin);
    el.value = '4'; el.dispatchEvent(new a.window.Event('change', { bubbles: true }));
    assert.equal(a.window.localStorage.getItem('duofit:cur'), null); a.run('renderPlan(),1'); assert.equal(a.$('pg-cur').textContent, ''); assert.deepEqual(a.errors, []);
  }
});

test('supprimer la série de travail au Journal garde les kilos de la montée', t => {
  const a = start(t, profile()); q(a, '[data-rk="0"]').click(); q(a, '[data-rk="1"]').click(); q(a, '[data-ck="0"]').click(); a.click('pl-save');
  const w = a.run('dayItems(todayISO())[0].wu.reduce((s,x)=>s+x.r*x.w,0)'); assert.ok(w > 0);
  a.run('delGroup(dayItems(todayISO())[0].groups[0]),1'); assert.equal(a.run('dayTot(todayISO()).ton'), w);
  a.run('addSets("squat",null,1,[5,100,8]),1'); assert.equal(a.run('dayTot(todayISO()).ton'), w + 500); assert.equal(a.run('dayTot(todayISO()).sets'), 3);
  assert.equal(a.run('recAll().squat.pop().e1'), a.run('e1Any("squat",100,5,8,todayISO())'));
});

for (const [n, p] of PROFILES) test(`séance en pause oubliée : notée à sa vraie date au retour, une seule fois (${n})`, t => {
  const a = start(t, p); q(a, '[data-rk="0"]').click(); q(a, '[data-ck="0"]').click(); const kg = a.run('rowTon(CUR.ramp[0])+rowTon(CUR.rows[0])');
  quit(a); q(a, '[data-ask="pause"]').click();
  const recule = h => { const o = JSON.parse(a.window.localStorage.getItem('duofit:cur')); a.window.localStorage.setItem('duofit:cur', JSON.stringify({ ...o, d: day(1), t: o.t - h * 36e5 })); };
  recule(1); a.run('curOld(),renderPlan(),1'); assert.match(a.$('pg-cur').textContent, /Reprendre/, 'passé minuit : on peut encore reprendre');
  recule(12); a.run('curOld(),curOld(),renderPlan(),1'); assert.equal(a.$('pg-cur').textContent, '');
  assert.equal(a.run(`dayTot("${day(1)}").ton`), kg); assert.equal(a.run('dayTot(todayISO()).ton'), 0); assert.deepEqual(a.errors, []);
});

test('montée seule, sans historique : ni record ni niveau', t => {
  const a = start(t, profile(), []); q(a, '[data-rk="0"]').click(); a.click('pl-save');
  assert.ok(a.run('dayTot(todayISO()).ton') > 0); assert.equal(a.run('(recAll().squat||[]).length'), 0);
});

for (const [n, p] of PROFILES) test(`séance en pause la veille : jamais écrasée par celle du jour, même si un panneau était resté ouvert (${n})`, t => {
  for (const geste of ['fermer', 'commencer']) {
    const a = start(t, p); q(a, '[data-ck="0"]').click(); quit(a); q(a, '[data-ask="pause"]').click(); a.run('openTrophies(),1');
    const o = JSON.parse(a.window.localStorage.getItem('duofit:cur')); a.window.localStorage.setItem('duofit:cur', JSON.stringify({ ...o, d: day(1), t: o.t - 12 * 36e5 }));
    a.run('curOld(),1'); if (geste === 'fermer') a.run('closeSheet(),1'); else a.run('openSheet=null,1');
    a.click('plan-go'); q(a, '[data-ck="0"]').click();
    assert.equal(a.run(`dayTot("${day(1)}").sets`), 1); assert.equal(JSON.parse(a.window.localStorage.getItem('duofit:cur')).d, day(0)); assert.deepEqual(a.errors, []);
    a.run('sheet(null),1');
  }
});

test('montée seule : aucun niveau dans le Duo', t => {
  const a = start(t, profile(), []); q(a, '[data-rk="0"]').click(); a.click('pl-save'); assert.equal(a.run('pLevels(myP()).length'), 0);
});
