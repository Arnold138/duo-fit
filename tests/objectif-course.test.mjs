// Objectif de course : durée, paliers, séances, place dans la semaine, écran, synchro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile as prof0, customProfile, free, TODAY } from './app.mjs';

const day = n => new Date(Date.parse(TODAY + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const profile = x => prof0({ goal: 6, ...x }); // 6 séances par semaine : 3 courses possibles
const course = (n, km, sec, type) => ({ id: `r${n}`, t: 1, date: day(n), kind: 'run', title: 'Course', run: { km, sec, rpe: 6, type } });
const S = (kg, reps = 3, rpe = 8) => [[reps, kg, rpe]];
const goal = (x = {}) => ({ t: 1, km: 10, sec: 2700, n: 3, d: day(0), ...x });
const open = (t, log, prof) => { const app = openApp({ state: state(log, prof) }); t.after(app.close); app.window.eval('showTab("prog")'); return app; };
const q = (app, s) => app.window.document.querySelector(s);
const base = [course(20, 10, 2910), course(10, 9.1, 3300, 'Sortie longue')]; // 10 km en 48:30
const B = app => app.run('planBlocks().list[0]');

test('sans objectif de course : ni course imposée, ni séance de fractionné', t => {
  const c = open(t, [...base, free('b', day(1), 'bench', S(100))], profile());
  assert.notEqual(c.run('mainId()'), '__run');
  c.window.eval('PK.pick="__run";renderPlan()');
  assert.equal(B(c).parts, undefined);
  assert.match(B(c).txt, /^Footing 35-45 min/);
});

test('fractionné complet : échauffement, répétitions, allure, récupération, retour au calme', t => {
  const c = open(t, [...base, free('b', day(1), 'bench', S(100))], profile({ aimRun: goal() }));
  assert.equal(c.run('mainId()'), '__run');
  const b = B(c), txt = c.$('pg-q').textContent;
  assert.equal(b.rt, 'F');
  for (const w of ['15 min', '5 × 400 m', '4:33 /km', '2 min de trot', '10 min']) assert.ok(txt.includes(w), w + ' absent : ' + txt);
  assert.match(c.$('pg-hero').textContent, /1:49 chacun/);
  assert.equal(b.min, 42);
  assert.match(c.$('pg-aim').textContent, /10 km en 45:00.*48:30.*47:00/s);
  c.window.eval('openProg("all")');
  assert.match(c.$('pg-body').textContent, /5 × 400 m/);
});

test('fatigué, épuisé, douleur ou peu de temps : pas de séance rapide', t => {
  const log = [...base, free('b', day(1), 'bench', S(100))], p = profile({ aimRun: goal() });
  const c = open(t, log, p);
  for (const l of [2, 1]) { c.window.eval(`TODAY.lvl=${l};renderPlan()`); assert.equal(B(c).rt, 'E'); assert.equal(B(c).parts, undefined); assert.match(c.$('pg-e').textContent, /Fractionné reporté/); }
  c.window.eval('TODAY.lvl=3;TMAX=20;renderPlan()');
  assert.equal(B(c).rt, 'E'); assert.ok(B(c).min <= 20);
  c.window.eval('TMAX=30;renderPlan()');
  assert.equal(B(c).rt, 'F'); assert.ok(B(c).min <= 30);
  const pain = lvl => ({ id: 'p', t: 1, date: day(0), kind: 'pain', pain: { zone: 'Genoux', lvl } });
  assert.equal(B(open(t, [...log, pain(4)], p)).rt, 'E');
  assert.notEqual(open(t, [...log, pain(8)], p).run('mainId()'), '__run');
});

test('jambes et fractionné : jamais la veille ni le lendemain', t => {
  const p = profile({ aimRun: goal() });
  const c = open(t, [...base, free('s', day(1), 'squat', S(170))], p);
  assert.equal(c.run('mainId()'), '__run');
  assert.notEqual(B(c).rt, 'F');
  const old = [free('s', day(9), 'squat', S(170)), free('b', day(5), 'bench', S(100)), free('d', day(4), 'dip', S(30)), free('u', day(3), 'pull', S(30))];
  assert.equal(open(t, [...base, ...old], profile()).run('mainId()'), 'squat');
  assert.equal(open(t, [...base, ...old, course(1, 7, 2500, 'Fractionné')], p).run('mainId()'), 'bench');
  assert.equal(open(t, [...base, ...old, course(1, 7, 2500, 'Tempo')], p).run('mainId()'), 'squat');
  const g = profile({ aimRun: goal(), aim: { t: 1, id: 'squat', kg: 220, n: 2, d: day(20) } });
  assert.notEqual(open(t, [...base, ...old, course(1, 7, 2500, 'Fractionné')], g).run('mainId()'), 'squat');
});

test('sortie longue : jamais plus de 10 % de plus que la plus longue des 30 derniers jours', t => {
  const c = open(t, [course(20, 8, 2600), course(3, 6, 2300, 'Fractionné'), free('b', day(1), 'bench', S(100))], profile({ aimRun: goal({ n: 2 }) }));
  assert.equal(B(c).rt, 'L');
  assert.equal(B(c).km, 8.8);
});

test('débutant : footings et sortie longue, pas de fractionné avant 5 km', t => {
  const p = profile({ aimRun: goal({ km: 5, sec: 1500 }) });
  const c = open(t, [course(4, 3, 1200), free('b', day(1), 'bench', S(100))], p);
  assert.ok(['E', 'L'].includes(B(c).rt));
  assert.ok(B(c).km <= 3.3);
  c.run('openAim(false,true),0');
  assert.match(c.$('aim-body').textContent, /atteint 5 km/);
  assert.doesNotMatch(c.$('aim-body').textContent, /NaN|undefined|null/);
  const v = open(t, [], p);
  v.run('openAim(false,true),0');
  assert.match(v.$('aim-body').textContent, /Note une course d'au moins 1,5 km/);
  assert.doesNotMatch(v.$('aim-body').textContent + v.$('plan').textContent, /NaN|undefined|null|Infinity/);
});

for (const [nom, prof, mus] of [['deux objectifs', profile({ goal: 5, aim: { t: 1, id: 'bench', kg: 150, n: 2, d: day(0) } }), true], ['deux sorties', profile({ goal: 4 }), true], ['quatre sorties', profile({ goal: 6 }), true], ['perso sans muscu', customProfile({ ex: [] }), false]])
  test(`simulation de 10 semaines, ${nom} : types variés, tous faits, la muscu garde sa place`, t => {
    const n = nom === 'deux sorties' ? 2 : nom === 'quatre sorties' ? 4 : 3, c = open(t, base, { ...prof, aimRun: goal({ n }) });
    const L = c.run(`(()=>{ const R=Date; let now=R.now(); const o=[]; window.Date=class extends R{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
      const gaps={2:[1,2,2,2],3:[1,1,2,1,2],4:[1,1,1,1,1,2]}[${n}]; COACH.mode="go";
      for(let w=0;w<10;w++) for(const g of gaps){ now+=g*864e5; const m=mainId(), b=planBlocks({lvl:3,t:FT[3],why:[]}).list[0]; o.push({m,rt:b.rt||null,km:b.km||0,d:now/864e5,leg:m!=="__run"&&isLeg(m),max:(runCap()||{}).max||0});
        D.log.push(m==="__run"?{id:"s"+now,t:now,date:todayISO(),kind:"run",run:{km:Math.round(b.km*10)/10,sec:Math.round(b.sec),type:RTT[b.rt]}}:{id:"s"+now,t:now,date:todayISO(),kind:"free",j:1,items:[{ex:m,sets:[[3,m==="bench"?117.5:m==="squat"?170:30,8]]}]}); rebuild(); }
      return o; })()`);
    const r = L.filter(x => x.rt), txt = L.map(x => x.rt || x.m).join(' ');
    r.forEach((x, i) => { if (i && x.rt !== 'E') assert.notEqual(x.rt, r[i - 1].rt, txt); assert.ok(x.km <= x.max * 1.1 + 0.01, `${x.km} km`); });
    L.forEach((x, i) => { const y = L[i - 1]; if (y && x.d - y.d < 1.5) assert.ok(!(x.rt === 'F' && y.leg) && !(y.rt === 'F' && x.leg), txt); });
    for (const k of n === 4 ? ['F', 'S', 'L', 'E'] : ['F', 'S', 'L']) assert.ok(r.filter(x => x.rt === k).length >= 3, `${k} trop rare : ${txt}`);
    if (mus) { assert.ok(r.length <= L.length / 2 + 1, txt); for (const m of ['bench', 'dip', 'pull', 'squat']) assert.ok(L.filter(x => x.m === m).length >= 3, `${m} trop rare : ${txt}`); }
    for (let i = 0; i < L.length; i++) assert.ok(L.filter(x => x.rt && (mus || x.rt !== 'E') && x.d <= L[i].d && x.d > L[i].d - 6.5).length <= n, txt);
  });

test('durée : plus longue pour plus vite, moins de sorties ou plus loin ; paliers décroissants', t => {
  const c = open(t, base, profile());
  const m = (sec, n) => c.run(`raMonths(bestVdot(todayISO(),90),vdot(10,${sec}),${n},1)`);
  assert.ok(m(2700, 3) < m(2600, 3)); assert.ok(m(2700, 3) < m(2700, 2));
  assert.equal(c.run('raMonths(50,45,3,1)'), 0);
  assert.ok(c.run('raEnd(42.195)') > c.run('raEnd(21.0975)'));
  for (const [e, s] of [[2910, 2700], [1500, 1490], [20000, 12000], [6000, 5940]]) {
    const L = c.run(`raSteps(${e},${s})`);
    assert.equal(L.at(-1), s); assert.ok(L.length <= 4); [e, ...L].reduce((a, b) => (assert.ok(b < a, String(L)), b));
  }
  // un 10 km amélioré de 2,9 à 6,2 % en 15 semaines (coureurs de loisir) : la fourchette couvre ce rythme
  const pct = f => c.run(`(()=>{ let V=bestVdot(todayISO(),90); const a=predT(V,10); for(let i=0;i<15/4.35;i+=.05) V*=1+raG(V)*.91*${f}*.05; return (1-predT(V,10)/a)*100; })()`);
  assert.ok(pct(.55) < 3.5 && pct(1.25) > 5 && pct(1.25) < 8, `${pct(.55)} à ${pct(1.25)} %`);
});

test('créer, modifier et retirer depuis l’écran, sans toucher à l’objectif de force', t => {
  const c = open(t, base, profile({ aim: { t: 1, id: 'bench', kg: 150, n: 2, d: day(3) } }));
  q(c, '[data-aim]').click(); q(c, '[data-aimtab="run"]').click();
  q(c, '[data-rakm="5"]').click(); q(c, '[data-rakm="10"]').click();
  c.type('ra-a', '45'); c.type('ra-b', '00'); q(c, '[data-ran="3"]').click();
  assert.match(c.$('aim-pv').textContent, /\d+ à \d+ mois/);
  c.click('aim-save');
  assert.deepEqual((({ km, sec, n, d }) => ({ km, sec, n, d }))(c.saved().profile.aimRun), { km: 10, sec: 2700, n: 3, d: TODAY });
  assert.equal(c.saved().profile.aim.kg, 150);
  assert.match(c.$('pg-aim').textContent, /10 km en 45:00/); assert.match(c.$('pg-aim').textContent, /150/);
  q(c, '[data-aimedit]').click(); q(c, '[data-rast="-1"]').click(); assert.equal(c.run('AIM.sec'), 2670); q(c, '[data-rast="1"]').click(); assert.equal(c.run('AIM.sec'), 2700);
  c.type('ra-a', '50'); assert.equal(c.$('aim-save').disabled, true); c.type('ra-a', '20'); assert.equal(c.$('aim-save').disabled, true); c.type('ra-a', ''); c.type('ra-b', ''); assert.equal(c.$('aim-save').disabled, true);
  q(c, '[data-rakm="21.0975"]').click(); c.type('ra-a', '1'); c.type('ra-b', '40'); assert.equal(c.run('AIM.sec'), 6000); c.click('aim-save');
  assert.match(c.$('aim-body').textContent, /Semi en 1:40:00/);
  q(c, '[data-aimdel]').click();
  assert.equal(c.saved().profile.aimRun.del, true); assert.equal(c.run('aimOf().kg'), 150); assert.equal(c.run('raOf()'), null);
  assert.deepEqual(c.errors, []);
});

test('atteint : à la distance et à l’allure visées, après la création', t => {
  const d = (...r) => open(t, [...base, ...r], profile({ aimRun: goal({ d: day(5) }) })).run('raOf().done');
  assert.equal(d(course(2, 10, 2690)), day(2));
  assert.equal(d(course(2, 10.1, 2725)), day(2)); // un peu plus long, même allure
  assert.equal(d(course(2, 9, 2400)), null); assert.equal(d(course(2, 10, 2710)), null); assert.equal(d(course(6, 10, 2600)), null);
  const c = open(t, [...base, course(2, 10, 2690)], profile({ aimRun: goal({ d: day(5) }) }));
  assert.match(c.$('pg-aim').textContent, /Atteint/); assert.equal(c.run('planBlocks().list[0].parts||null'), null);
});

test('noter la séance du plan : type et distance prévus déjà remplis', t => {
  const c = open(t, [...base, free('b', day(1), 'bench', S(100))], profile({ aimRun: goal() }));
  const km = B(c).km; c.click('plan-go');
  assert.equal(c.run('RN.type'), 'Fractionné'); assert.equal(+c.$('rq-dist').value, Math.round(km * 10) / 10);
  c.click('rq-save');
  assert.equal(c.saved().log.at(-1).run.type, 'Fractionné');
  assert.notEqual(c.run('mainId()'), '__run');
  c.run('openRun(null),0'); // saisie ordinaire : rien n'est imposé
  assert.equal(c.run('RN.type'), null);
});

test('objectif abîmé ou course retirée du profil : ignoré ; synchro : le plus récent gagne', t => {
  for (const x of ['x', {}, goal({ km: 7 }), goal({ sec: 'a' }), goal({ n: 9 }), goal({ d: '<b>' }), { t: 1, del: true }]) { const c = open(t, base, profile({ aimRun: x })); assert.equal(c.run('raOf()'), null); assert.deepEqual(c.errors, []); }
  assert.equal(open(t, base, customProfile({ run: false, aimRun: goal() })).run('raOf()'), null);
  const c = open(t, base, profile());
  const m = c.run(`mergeStates({v:1,log:[],profile:{t:9,aimRun:{t:2,km:5}}},{v:1,log:[],profile:{t:3,aimRun:{t:8,km:10}}}).profile.aimRun.km`);
  assert.equal(m, 10);
});

test('mouvement « En plus » d’une course : ses séries restent à l’écran, sans fractionné le même jour que les jambes', t => {
  const c = open(t, [...base, free('b', day(1), 'bench', S(100))], profile({ aimRun: goal() }));
  c.window.eval('PK.add=["dip"];renderPlan()');
  assert.equal(B(c).rt, 'F'); assert.match(c.$('pg-q').textContent, /5 × 400 m/); assert.match(c.$('pg-q').textContent, /Top set.*RPE/);
  c.window.eval('PK.add=["squat"];renderPlan()');
  assert.notEqual(B(c).rt, 'F'); assert.match(c.$('pg-q').textContent, /Top set.*RPE/);
});

test('fractionné impossible à cause des jambes, sortie longue juste avant : seuil, pas une deuxième sortie longue', t => {
  const c = open(t, [course(20, 10, 2910), course(11, 7, 2500, 'Fractionné'), course(7, 7, 2500, 'Tempo'), course(4, 9, 3300, 'Sortie longue'), free('s', day(1), 'squat', S(170))], profile({ aimRun: goal({ n: 2 }) }));
  assert.equal(B(c).rt, 'S');
});

test('courses notées sans type : le plan avance quand même, et les jambes restent protégées', t => {
  const log = [...base, free('s', day(9), 'squat', S(170)), free('b', day(5), 'bench', S(100)), free('d', day(4), 'dip', S(30)), free('u', day(3), 'pull', S(30))], p = profile({ aimRun: goal({ d: day(8) }) });
  assert.notEqual(open(t, [...log, course(1, 6.9, 2450)], p).run('mainId()'), 'squat');
  const c = open(t, [...log, course(3, 6.9, 2450), free('b2', day(1), 'bench', S(100))], p);
  assert.equal(B(c).rt, 'S');
  c.run('openRun(null),0'); assert.equal(c.run('RN.opt.type'), true);
  for (const n of [2, 3, 4]) {
    const a = open(t, base, profile({ aimRun: goal({ n }) })), ks = a.run(`(()=>{ const R=Date; let now=R.now(); const o=[]; window.Date=class extends R{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
      for(let i=0;i<40;i++){ now+=(i%3?1:2)*864e5; const m=mainId(), b=planBlocks({lvl:3,t:FT[3],why:[]}).list[0]; if(b.rt) o.push(b.rt); D.log.push(b.rt?{id:"s"+now,t:now,date:todayISO(),kind:"run",run:{km:Math.round(b.km*10)/10,sec:Math.round(b.sec),type:null}}:{id:"s"+now,t:now,date:todayISO(),kind:"free",j:1,items:[{ex:m,sets:[[3,30,8]]}]}); rebuild(); } return o; })()`);
    for (const k of ['F', 'S', 'L']) assert.ok(ks.filter(x => x === k).length >= 2, `${n} sorties : ${ks.join(' ')}`);
  }
});

test('fractionné et seuil : jamais plus longs que la sortie longue permise, même rapide ou lent', t => {
  const c = open(t, base, profile());
  for (const V of [25, 30, 38, 45, 55]) for (const L of [5, 5.5, 7, 10, 20]) for (const n of [2, 3, 4]) for (const rt of ['F', 'S']) {
    const b = c.run(`raBlock("${rt}",{km:10,sec:2700,n:${n}},${V},${L},45)`);
    assert.ok(b.km <= L + 0.01, `${rt} VDOT ${V}, ${L} km : ${b.km}`);
  }
});

test('durée et volume : tiennent compte des séances vraiment possibles', t => {
  const span = g => open(t, base, profile({ goal: g, aimRun: goal({ n: 4 }) })).run('raMonths(41.5,45.3,raN(raOf()),1)');
  assert.ok(span(2) > span(4) && span(4) > span(6));
});

test('petit footing sans type : ne compte ni comme fractionné ni comme seuil', t => {
  const p = profile({ aimRun: goal({ d: day(16) }) }), L = course(16, 9.1, 3300, 'Sortie longue');
  const c = open(t, [base[0], L, ...[12, 8, 4].map(n => course(n, 3.3, 1200)), free('b', day(1), 'bench', S(100))], p);
  assert.equal(B(c).rt, 'F');
  const legs = [free('s', day(9), 'squat', S(170)), free('b', day(5), 'bench', S(100)), free('d', day(4), 'dip', S(30)), free('u', day(3), 'pull', S(30))];
  assert.equal(open(t, [base[0], L, ...legs, course(1, 2.5, 960)], p).run('mainId()'), 'squat');
});

test('course « En plus » ou après la muscu : le type du plan est prérempli', t => {
  const c = open(t, [...base, free('b', day(1), 'bench', S(100))], profile({ aimRun: goal() }));
  c.window.eval('PK.add=["dip"];openPlanSheet()'); assert.equal(c.run('CUR.run.rt'), 'F');
  c.window.eval('PK.pick="dip";PK.add=["__run"];openPlanSheet()'); assert.equal(c.run('CUR.run.rt'), 'E');
  c.window.eval('openRun(null,CUR.run)'); assert.equal(c.run('RN.type'), 'Footing');
});

test('seuil sans type un peu plus long que la plus longue sortie : compte comme seuil', t => {
  const log = [course(20, 5, 1680), course(14, 4.4, 1560, 'Fractionné'), course(8, 5.5, 2000, 'Sortie longue'), course(4, 6, 2040), free('b', day(1), 'bench', S(100))];
  assert.equal(B(open(t, log, profile({ aimRun: goal({ km: 21.0975, sec: 6600, n: 2, d: day(14) }) }))).rt, 'L');
});

test('vrai fractionné raccourci, noté sans type : compte comme fractionné, pas de squat le lendemain', t => {
  const legs = [free('s', day(9), 'squat', S(170)), free('b', day(5), 'bench', S(100)), free('d', day(4), 'dip', S(30)), free('u', day(3), 'pull', S(30))];
  const a = open(t, [course(20, 10, 2910, 'Footing'), course(10, 9.1, 3300, 'Sortie longue'), ...legs, course(1, 5.1, 1680)], profile({ aimRun: goal({ d: day(25) }) }));
  assert.equal(a.run('raRuns().at(-1).rt'), 'F'); assert.equal(a.run('mainId()'), 'bench');
  const b = open(t, [course(20, 5, 1400, 'Footing'), course(14, 5.5, 1900, 'Sortie longue'), ...legs, course(1, 4.4, 1440)], profile({ aimRun: goal({ km: 21.0975, sec: 6600, d: day(25) }) }));
  assert.equal(b.run('raRuns().at(-1).rt'), 'F'); assert.equal(b.run('mainId()'), 'bench');
});
