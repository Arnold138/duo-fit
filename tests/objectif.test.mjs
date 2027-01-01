// Objectif de force : durée, paliers, choix du mouvement, écran, synchro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free, TODAY } from './app.mjs';

const day = n => new Date(Date.parse(TODAY + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const S = (kg, reps = 3, rpe = 8) => [[reps, kg, rpe]];
const aim = (x = {}) => ({ t: 1, id: 'bench', kg: 150, n: 2, d: day(0), ...x });
const open = (t, log, prof) => { const app = openApp({ state: state(log, prof) }); t.after(app.close); app.window.eval('showTab("prog")'); return app; };
const q = (app, s) => app.window.document.querySelector(s);
// Les quatre mouvements faits, le couché il y a `b` jours
const four = (b, others = [2, 4, 6]) => [free('b', day(b), 'bench', S(117.5)), ...['dip', 'pull', 'squat'].map((m, i) => free(m, day(others[i]), m, S(m === 'squat' ? 170 : 30)))];

test('sans objectif : la rotation ne change pas', t => {
  const c = open(t, four(3), profile());
  assert.equal(c.run('mainId()'), 'squat');
  assert.match(c.$('pg-aim').textContent, /Fixer un objectif/);
});

test('objectif : le mouvement visé revient quand c’est son tour', t => {
  assert.equal(open(t, four(3), profile({ aim: aim() })).run('mainId()'), 'bench'); // 3 jours après, un autre mouvement entre-temps
  assert.equal(open(t, four(2, [1, 4, 6]), profile({ aim: aim() })).run('mainId()'), 'squat'); // trop tôt pour 2 par semaine
  assert.match(open(t, four(3), profile({ aim: aim() })).$('pg-aim').textContent, /Séance \d\/2/);
  assert.equal(open(t, four(3, [4, 5, 6]), profile({ aim: aim() })).run('mainId()'), 'squat'); // jamais deux séances de suite
  assert.equal(open(t, four(3), profile({ aim: aim({ n: 1 }) })).run('mainId()'), 'squat');
  assert.equal(open(t, four(5, [0, 4, 6]), profile({ aim: aim({ id: 'deadlift', kg: 250 }) })).run('mainId()'), 'deadlift'); // hors rotation d'habitude
});

test('pas son tour : il passe après les autres, même s’il est le plus ancien', t => {
  const c = open(t, four(6, [1, 2, 3]), profile({ aim: aim({ n: 1 }) }));
  assert.equal(c.run('mainId()'), 'squat');
});

test('douleur bloquante : l’objectif ne force pas le mouvement', t => {
  const pain = { id: 'p', t: 1, date: day(0), kind: 'pain', pain: { zone: 'Épaules', lvl: 8 } };
  const c = open(t, [...four(4), pain], profile({ aim: aim() }));
  assert.equal(c.run('mainId()'), 'squat');
  c.run('openAim(),0');
  assert.doesNotMatch(c.$('aim-body').textContent, /NaN|undefined/);
  assert.match(c.$('aim-body').textContent, /en pause/);
});

test('simulation de 8 semaines : environ 2 séances visées par semaine, les autres mouvements gardent la moitié', t => {
  const c = open(t, four(3), profile({ goal: 4, aim: aim() }));
  const n = c.run(`(()=>{ const R=Date; let now=R.now(); const o={}; window.Date=class extends R{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
    for(let w=0;w<8;w++) for(const g of [1,1,2,3]){ now+=g*864e5; const m=mainId(); o[m]=(o[m]||0)+1; D.log.push({id:"s"+now,t:now,date:todayISO(),kind:"free",j:1,items:[{ex:m,sets:[[3,m==="bench"?117.5:m==="squat"?170:30,8]]}]}); rebuild(); }
    return o; })()`);
  assert.ok(n.bench >= 12 && n.bench <= 16, JSON.stringify(n));
  for (const m of ['dip', 'pull', 'squat']) assert.ok(n[m] >= 4, JSON.stringify(n));
});

test('durée : une fourchette, plus longue pour plus lourd, plus de pratique ou moins de séances', t => {
  const c = open(t, four(3), profile({ aim: aim() }));
  const m = (kg, n, yrs, f = 1) => c.run(`(D.profile.yrs=${yrs},aimMonths("bench",135,${kg},aimPace({id:"bench",n:${n}}),${f}))`);
  assert.ok(m(150, 2, 2) > m(140, 2, 2));
  assert.ok(m(150, 1, 2) > m(150, 2, 2));
  assert.ok(m(150, 2, 3) > m(150, 2, 2));
  assert.ok(m(150, 2, 2, 0.6) > m(150, 2, 2, 1));
  // 15 kg avec 2 séances sur 4 : la fourchette contient le rythme de compétiteurs (10,5 à 12,8 kg par an, soit 14 à 17 mois)
  c.run('D.profile.goal=4');
  const [vite, lent] = [m(150, 2, 2, 1.25), m(150, 2, 2, 0.65)];
  assert.ok(vite > 10 && vite < 17 && lent > 17, `${vite} à ${lent}`);
  assert.equal(m(130, 2, 2), 0);
  assert.match(c.run('aimSpan("bench",135,150,aimPace({id:"bench",n:2}))'), /^\d+ à \d+ (mois|ans)$/);
  assert.match(c.run('aimSpan("bench",135,300,aimPace({id:"bench",n:2}))'), /plus de 5 ans/);
});

test('paliers : croissants, ronds, quatre au plus, l’objectif à la fin', t => {
  const c = open(t, [], profile());
  assert.deepEqual(c.run('aimSteps("bench",134.6,150)'), [140, 145, 150]);
  for (const [e, kg] of [[60, 200], [100, 101], [-20, 10], [47.3, 52.5], [0, 2.5]]) {
    const L = c.run(`aimSteps("bench",${e},${kg})`);
    assert.ok(L.length <= 4 && L.at(-1) === kg && L[0] > e, `${e} → ${kg} : ${L}`);
    L.forEach((v, i) => i && assert.ok(v > L[i - 1]));
  }
});

test('créer, modifier et retirer un objectif depuis l’écran', t => {
  const c = open(t, four(3), profile());
  q(c, '[data-aim]').click();
  q(c, '#aim-body [data-aimid="bench"]').click();
  c.type('aim-kg', '100');
  assert.ok(c.$('aim-save').disabled);
  assert.match(c.$('aim-pv').textContent, /Vise plus haut/);
  c.type('aim-kg', '');
  assert.ok(c.$('aim-save').disabled);
  c.type('aim-kg', '150');
  assert.ok(!c.$('aim-save').disabled);
  q(c, '[data-aimme="0"]').click(); // progression simple ; la méthode par phases est testée dans methode.test.mjs
  c.click('aim-save');
  const a = c.saved().profile.aim;
  assert.deepEqual([a.id, a.kg, a.n, a.d], ['bench', 150, 2, TODAY]);
  const txt = c.$('aim-body').textContent.replace(/\u00a0/g, ' ');
  for (const k of ['150 kg', 'Durée estimée', 'Tes séances types', 'Force', 'Hypertrophie', 'Mixte', 'RPE', 'puis']) assert.ok(txt.includes(k), k);
  assert.match(c.$('pg-aim').textContent, /150\s?kg/);
  q(c, '[data-aimdel]').click();
  assert.equal(c.saved().profile.aim.del, true);
  assert.match(c.$('pg-aim').textContent, /Fixer un objectif/);
  assert.deepEqual(c.errors, []);
});

test('profil perso : lest sans le poids du corps, sous l’assistance aussi', t => {
  const p = customProfile({ aim: aim({ id: 'pull', kg: 20 }) });
  const c = open(t, [free('a', day(9), 'pull', S(0)), free('b', day(5), 'pull', S(2.5)), free('s', day(1), 'squat', S(60))], p);
  assert.match(c.$('pg-aim').textContent, /\+20\s?kg/);
  c.run('openAim(),0');
  assert.match(c.$('aim-body').textContent, /sans ton poids du corps/);
  assert.doesNotMatch(c.$('aim-body').textContent, /NaN|undefined|Infinity/);
  const d = open(t, [free('a', day(5), 'pull', S(-25))], customProfile({ ex: [{ id: 'pull', name: 'Tractions', type: 'added', e1: -20, ref: [3, -25, 8] }], aim: aim({ id: 'pull', kg: 0 }) }));
  d.run('openAim(),0');
  assert.doesNotMatch(d.$('aim-body').textContent, /NaN|undefined|Infinity/);
});

test('atteint : seulement quand la charge est soulevée, après la création', t => {
  const old = open(t, [free('a', day(30), 'bench', S(150, 1, 9)), ...four(3)], profile({ aim: aim({ d: day(10) }) }));
  assert.equal(old.run('aimOf().done'), null);
  const c = open(t, [...four(3), free('z', day(1), 'bench', S(150, 1, 10))], profile({ aim: aim({ d: day(10) }) }));
  assert.equal(c.run('aimOf().done'), day(1));
  assert.match(c.$('pg-aim').textContent, /Atteint/);
  assert.equal(c.run('mainId()'), 'squat'); // la rotation normale reprend
});

test('objectif atteint aujourd’hui : la carte le dit, et le suivant vise plus haut que la charge soulevée', t => {
  const c = open(t, [...four(3), free('z', day(0), 'bench', S(150, 1, 10))], profile({ aim: aim({ d: day(10) }) }));
  assert.equal(c.$('plan').hidden, true); // séance du jour faite
  assert.ok(!c.$('pg-aim').closest('[hidden]'));
  assert.match(c.$('pg-aim').textContent, /Atteint/);
  c.run('openAim(true),0');
  assert.equal(c.$('aim-ttl').textContent, 'Nouvel objectif');
  assert.ok(+c.$('aim-kg').value > 150);
  c.type('aim-kg', '150');
  assert.ok(c.$('aim-save').disabled);
});

test('types : tous les mouvements font les trois, force comprise, sans répéter la dernière séance', t => {
  const R = { force: 3, hyper: 9, mixte: 6 }, K = Object.keys(R), c = open(t, [], profile({ aim: aim() }));
  const jeu = (pas, n, deb) => c.run(`(()=>{ const R0=window.Date, N0=R0.now(); let now=N0; const o=[]; window.Date=class extends R0{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
    D.log=${JSON.stringify(deb)}; D.profile.goal=${pas.length}; D.profile.aim={t:1,id:"bench",kg:190,n:${n},d:"${day(0)}"}; rebuild();
    try{ for(let i=0;i<48;i++){ now+=${JSON.stringify(pas)}[i%${pas.length}]*864e5; const B=planBlocks().list[0]; o.push([B.id,B.style]); D.log.push({id:"s"+i,t:now,date:todayISO(),kind:"plan2",style:B.style,ex:[{id:B.id,style:B.style}],items:[{ex:B.id,sets:[[B.top.reps,B.top.load,B.top.rpe]]}]}); rebuild(); } } finally{ window.Date=R0; }
    return o; })()`);
  // Départs tirés parmi les types possibles des quatre mouvements, dont ceux qui bloquaient la force (couché 3, squat 9, traction 6, dips 6)
  const deps = [['force', 'hyper', 'mixte', 'mixte'], ['force', 'hyper', 'force', 'mixte'], ['hyper', 'force', 'mixte', 'force'], ['mixte', 'mixte', 'force', 'hyper'], [K[0], K[0], K[1], K[2]], [K[1], K[2], K[0], K[0]], [K[2], K[1], K[1], K[0]]];
  for (const [pas, n] of [[[1, 1, 1, 1, 1, 2], 2], [[2, 2, 3], 1], [[2, 2, 3], 2], [[1, 2, 2, 2], 2], [[3, 4], 1], [[1, 1, 1, 2, 2], 3]]) for (const d of deps) {
    const o = jeu(pas, n, ['bench', 'squat', 'pull', 'dip'].map((m, i) => free('d' + i, day(i + 1), m, [[R[d[i]], m === 'squat' ? 150 : m === 'bench' ? 100 : 20, 8]])));
    for (const m of ['bench', 'squat', 'pull', 'dip']) for (const k of K) assert.ok(o.some(([a, s]) => a === m && s === k), `${m} sans ${k} : ${pas} / ${n} / ${d}\n${o.filter(x => x[0] === m).map(x => x[1])}`);
    assert.ok(o.filter(([a, s]) => a === 'bench' && s === 'force').length >= o.filter(([a]) => a === 'bench').length / 5, `force trop rare : ${pas} / ${n} / ${d}`);
    o.forEach(([, s], i) => i && assert.notEqual(s, o[i - 1][1]));
  }
});

test('séance du jour déjà faite : le plan ne dit plus « Aujourd’hui »', t => {
  const c = open(t, [free('s', day(0), 'squat', S(170)), free('b', day(4), 'bench', S(117.5)), free('p', day(2), 'pull', S(30)), free('d', day(3), 'dip', S(40))], profile({ aim: aim() }));
  assert.equal(c.run('mainId()'), 'bench');
  c.run('openAim(),0');
  assert.doesNotMatch(c.$('aim-body').textContent, /Aujourd'hui/);
  assert.doesNotMatch(c.$('pg-aim').textContent, /Séance \d/);
});

test('charge soulevée aujourd’hui : refusée comme nouvel objectif', t => {
  const c = open(t, [...four(3), free('z', day(0), 'bench', S(150, 1, 10))], profile());
  c.run('openAim(true),0');
  q(c, '#aim-body [data-aimid="bench"]').click();
  c.type('aim-kg', '150');
  assert.ok(c.$('aim-save').disabled);
  c.type('aim-kg', '155');
  assert.ok(!c.$('aim-save').disabled);
});

test('durée : une progression mesurée plus rapide raccourcit la fourchette', t => {
  const m = pas => { const c = open(t, [35, 28, 21, 14, 7, 1].map((n, i) => free('b' + n, day(n), 'bench', S(105 + i * pas))), profile({ goal: 4, aim: aim() }));
    return c.run('(p=>[p.k,aimMonths("bench",130,150,p,1)])(aimPace(aimOf()))'); };
  const a = m(0.75), b = m(1.25), d = m(2.5);
  assert.deepEqual([a[0], b[0], d[0]], ['up', 'up', 'up']);
  assert.ok(a[1] > b[1] && b[1] > d[1], `${a} ${b} ${d}`);
});

test('synchro : l’objectif le plus récent gagne, même si le profil de l’autre appareil est plus récent', t => {
  const c = open(t, [], profile());
  const r = c.run(`mergeStates({v:1,log:[],profile:{t:5,aim:{t:5,id:"bench",kg:150,n:2,d:"2026-06-01"}}},{v:1,log:[],profile:{t:9,bw:80}}).profile`);
  assert.equal(r.aim.kg, 150);
  assert.equal(r.bw, 80);
  assert.equal(c.run(`mergeStates({v:1,log:[],profile:{t:9,aim:{t:5,id:"bench",kg:150,n:2,d:"2026-06-01"}}},{v:1,log:[],profile:{t:7,aim:{t:7,del:true}}}).profile.aim.del`), true);
});

test('objectif abîmé ou mouvement retiré du profil : ignoré sans erreur', t => {
  for (const a of ['x', { t: 1 }, aim({ kg: 'abc' }), aim({ n: 9 }), aim({ id: 'inconnu' }), aim({ d: null })]) {
    const c = open(t, four(3), profile({ aim: a }));
    assert.equal(c.run('aimOf()'), null);
    assert.equal(c.run('mainId()'), 'squat');
    assert.deepEqual(c.errors, []);
  }
});

test('ancien record : la force déjà acquise revient plus vite, seulement jusqu’à ce record', t => {
  const log = [20, 14, 8, 2].map(n => free('b' + n, day(n), 'bench', S(117.5)));
  const c = open(t, log, profile({ goal: 4, aim: aim({ pr: 150 }) }));
  const m = (pr, kg = 150, n = 2, f = 1) => c.run(`aimMonths("bench",136,${kg},{...aimPace({id:"bench",n:${n},pr:${pr}}),c:1},${f})`);
  assert.ok(m(150) < m('null') / 2); assert.ok(m(150, 150, 1) > m(150)); assert.ok(m(145) > m(150) && m(145) < m('null'));
  assert.ok(Math.abs((m(150, 160) - m(150)) - (m(150, 160) - m(150, 150))) < 1e-9);
  assert.ok(m(150, 160) > m(150) + 5); // au-delà du record : rythme normal
  assert.ok(m(150, 150, 2, 1.25) > 3 && m(150, 150, 2, .65) < 9, `${m(150, 150, 2, 1.25)} à ${m(150, 150, 2, .65)}`);
  assert.equal(c.run('aimPace({id:"bench",n:2,pr:100}).pr'), null); // déjà dépassé : sans effet
  c.run('openAim(),0'); assert.match(c.$('aim-body').textContent, /déjà soulevé 150/);
});

test('ancien record : trouvé dans le journal, pour n’importe quel mouvement et profil', t => {
  const c = open(t, [free('o', day(300), 'squat', S(90, 1, 9)), ...[20, 9, 2].map(n => free('s' + n, day(n), 'squat', S(60, 5, 8)))], customProfile({ aim: aim({ id: 'squat', kg: 90, n: 1 }) }));
  assert.equal(c.run('aimPace(aimOf()).pr'), 90);
  const d = open(t, [free('p', day(2), 'pull', S(5, 5, 8))], customProfile({ aim: aim({ id: 'pull', kg: 30, n: 1, pr: 30 }) }));
  assert.equal(d.run('aimPace(aimOf()).pr'), 30); assert.ok(d.run('aimMonths("pull",curE1("pull"),30,aimPace(aimOf()),1)') > 0);
});

test('ancien record : saisi, gardé, effacé depuis l’écran ; valeur absurde refusée', t => {
  const c = open(t, four(3), profile({ goal: 4, aim: aim() }));
  q(c, '[data-aim]').click(); q(c, '[data-aimedit]').click();
  const avant = c.$('aim-pv').textContent; c.type('aim-pr', '152,5'.replace(',', '.')); assert.notEqual(c.$('aim-pv').textContent, avant);
  c.click('aim-save'); assert.equal(c.saved().profile.aim.pr, 152.5);
  q(c, '[data-aimedit]').click(); assert.equal(c.$('aim-pr').value, '152.5');
  c.type('aim-pr', '5000'); assert.equal(c.$('aim-save').disabled, true); c.type('aim-pr', ''); c.click('aim-save');
  assert.equal('pr' in c.saved().profile.aim, false); assert.deepEqual(c.errors, []);
});

test('régularité : séances faites sur 4 semaines, et durée à ce rythme', t => {
  const log = [25, 11].map(n => free('b' + n, day(n), 'bench', S(117.5))), p = x => profile({ goal: 4, aim: aim({ pr: 150, ...x }) });
  const c = open(t, log, p({ d: day(28) })); c.run('openAim(),0');
  assert.match(c.$('aim-body').textContent, /4 dernières semaines2\/8 séances/); assert.match(c.$('aim-body').textContent, /À ce rythme : .*mois/);
  const n = open(t, log, p({ d: day(5) })); n.run('openAim(),0'); assert.doesNotMatch(n.$('aim-body').textContent, /dernières semaines/); // trop tôt pour juger
  const z = open(t, [], p({ d: day(28) })); z.run('openAim(),0'); assert.match(z.$('aim-body').textContent, /0\/8/); assert.doesNotMatch(z.$('aim-body').textContent, /NaN|undefined/);
});

test('ancien record : ne rallonge jamais la durée (débutant, progression rapide)', t => {
  const c = open(t, [20, 13, 6].map(n => free('b' + n, day(n), 'bench', S(60, 5, 8))), profile({ goal: 4 }));
  for (const yrs of [0, 1, 2, 3, 4]) for (const k of [1, 3]) for (const pr of [76, 85, 90, 120]) for (const f of [.65, 1.25]) {
    const m = x => c.run(`(D.profile.yrs=${yrs},aimMonths("bench",74,90,{...aimPace({id:"bench",n:2,pr:${x}}),c:${k}},${f}))`);
    assert.ok(m(pr) <= m('null') + .05, `${yrs} ${k} ${pr} ${f} : ${m(pr)} contre ${m('null')}`);
  }
});

test('régularité : suivre Programme à la lettre n’est jamais compté comme irrégulier', t => {
  for (const [g, gaps] of [[2, [3, 4]], [3, [2, 2, 3]], [4, [1, 2, 1, 3]], [5, [1, 1, 2, 1, 2]]]) for (const n of [1, 2, 3]) {
    const c = open(t, four(3), profile({ goal: g, aim: aim({ n }) }));
    const r = c.run(`(()=>{ const R=Date; let now=R.now(); window.Date=class extends R{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
      for(let w=0;w<6;w++) for(const g of ${JSON.stringify(gaps)}){ now+=g*864e5; const m=mainId(); D.log.push({id:"s"+now,t:now,date:todayISO(),kind:"free",j:1,items:[{ex:m,sets:[[3,m==="bench"?117.5:m==="squat"?170:30,8]]}]}); rebuild(); } return aimReg(aimOf()); })()`);
    assert.doesNotMatch(r, /À ce rythme|La durée compte/, `${g} séances, ${n} visées : ${r}`);
  }
});

test('référence du couché corrigée : 150 et non 145, pour ce profil seulement', t => {
  const c = open(t, four(3), profile({ aim: aim() }));
  assert.deepEqual(c.run('recRefs("bench").map(x=>x.set).filter(Boolean)'), [[1, 150]]);
  assert.equal(c.run('SEED.bench.v'), c.run('Math.round(150/(pctRTS(1,9.5)/100)*.92)')); // même calcul que les autres bases : 8 % de reprise
  assert.equal(c.run('aimOf().done'), null); // la référence de 2025 n'atteint pas l'objectif d'aujourd'hui
  const k = open(t, [], customProfile());
  assert.equal(k.run('planMoves().ids.some(id=>recRefs(id).some(x=>x.set&&x.set[1]===150))'), false);
});
