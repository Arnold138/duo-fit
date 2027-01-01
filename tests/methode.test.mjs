// Méthode par phases d'un objectif de force : rôles, phases, séances en plus, bilan du mois, synchro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free, TODAY } from './app.mjs';

const day = n => new Date(Date.parse(TODAY + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const me = (x = {}, m = {}) => ({ t: 1, id: 'bench', kg: 150, n: 4, d: day(0), m: { d: day(0), b: day(0), v: ['bench_larsen', 'bench_p3'], ...m }, ...x });
const open = (t, log, prof) => { const app = openApp({ state: state(log, prof) }); t.after(app.close); app.window.eval('showTab("prog")'); return app; };
const q = (a, s) => a.window.document.querySelector(s);
const base = [free('b', day(3), 'bench', [[3, 117.5, 8]]), free('p', day(2), 'pull', [[3, 30, 8]]), free('s', day(4), 'squat', [[3, 180, 8]]), free('d', day(5), 'dip', [[3, 60, 8]])];
const sortie = a => { a.run('openSheet&&sheet(null),1'); };
// Avance dans le temps : une séance complète à chaque date proposée par l'appli
const SIM = `(weeks,gaps)=>{ const R=Date; let now=R.now(); const o=[]; window.Date=class extends R{ constructor(...a){ if(a.length) super(...a); else super(now); } static now(){ return now; } };
  for(let w=0;w<weeks;w++) for(const g of gaps){ now+=g*864e5; rebuild(); const L=planBlocks().list.filter(B=>!B.block&&!B.run); o.push({w,L:L.map(B=>({id:B.id,role:B.role||null,rid:B.rid||null,add:!!B.add,min:B.min,n:nSets(B),top:B.top,pre:B.pre,mid:B.mid,bo:B.bo,st:B.style}))});
    L.forEach((B,i)=>D.log.push({id:"s"+now+i,t:now+i,date:todayISO(),kind:"plan2",ex:[{id:B.rid||B.id,style:B.style,role:B.role,...(B.auto?{more:1}:{})}],items:[{ex:B.rid||B.id,sets:[...(B.pre||[]),B.top,...(B.mid||[]),B.bo].map(x=>[x.reps,x.load,x.rpe])}]})); } rebuild(); return o; }`;

test('sans méthode : rien ne change', t => {
  const a = open(t, base, profile({ aim: { t: 1, id: 'bench', kg: 150, n: 2, d: day(0) } }));
  assert.equal(a.run('planBlocks().list[0].role??null'), null); assert.ok(a.run('planBlocks().list.every(B=>!B.pre&&!B.mid)')); assert.equal(a.run('meN(aimOf())'), 2);
});

test('méthode sur 18 semaines : 3 séances puis 4, chaque rôle revient, les reps baissent et la charge monte', t => {
  const a = open(t, base, profile({ goal: 5, aim: me() })), o = a.run(`(${SIM})(18,[1,1,2,1,2])`);
  const B = o.flatMap(x => x.L.filter(y => y.id === 'bench').map(y => ({ w: x.w, ...y })));
  const par = [...Array(18)].map((_, w) => B.filter(x => x.w === w).length);
  assert.ok(par.slice(0, 2).every(n => n <= 3), par.join()); assert.ok(par.slice(2, 16).every(n => n >= 3 && n <= 4), par.join()); assert.ok(par.slice(3, 15).filter(n => n === 4).length >= 8, par.join());
  for (const r of ['S', 'V', 'A', 'B']) assert.ok(B.filter(x => x.w < 16 && x.role === r).length >= 8, r + ' ' + B.map(x => x.role).join(''));
  const V = w => B.find(x => x.role === 'V' && !x.add && x.w >= w); assert.deepEqual([V(0), V(4), V(10)].map(x => x.top.reps), [7, 6, 3]); assert.ok(V(0).top.load < V(10).top.load);
  for (const x of o) { assert.ok(x.L.reduce((s, y) => s + y.min, 0) <= 53, JSON.stringify(x.L.map(y => y.min))); for (const m of ['dip', 'pull', 'squat']) assert.ok(o.some(y => y.L[0].id === m)); }
  for (const x of B) { for (const s of [...(x.pre || []), ...(x.mid || []), x.bo]) assert.ok(s.load > 0 && s.rpe >= 5.5 && s.rpe <= 10); assert.ok(x.bo.load <= x.top.load); if (x.add) assert.ok(x.role !== 'S' && x.n <= 4, x.n); }
  let prev = null; let rep = 0; o.forEach(x => { if (x.L[0].st === prev) rep++; prev = x.L[0].st; }); assert.equal(rep, 0, `types répétés : ${rep}/${o.length}`);
  assert.deepEqual(a.errors, []);
});

test('premier jour : simple lourd complet, charges cohérentes avec le max', t => {
  const a = open(t, base, profile({ aim: me({}, { d: day(1), b: day(1) }) })); a.run('PK.pick="bench",1');
  const P = a.run('(r=>prescribe("bench",{F:{lvl:3,t:FT[3],why:[]},role:roleFor(aimOf(),false,r)}))({k:"S"})'), e = a.run('curE1("bench")');
  assert.deepEqual([P.top.reps, P.top.rpe, P.mid.length, P.bo.sets], [1, 8, 2, 2]); assert.ok(Math.abs(P.top.load / e - .92) < .02); assert.ok(P.mid[0].load < P.mid[1].load && P.mid[1].load < P.top.load);
  const V = a.run('(r=>prescribe("bench",{F:{lvl:3,t:FT[3],why:[]},role:roleFor(aimOf(),false,r)}))({k:"A",rid:"bench_larsen"})'); assert.ok(V.top.load < P.top.load); assert.equal(V.rid, 'bench_larsen');
});

test('fatigue, douleur, reprise, débutant : la méthode s’allège ou laisse la place', t => {
  const a = open(t, base, profile({ aim: me() })), at = (l, r = '{k:"V"}') => a.run(`prescribe("bench",{F:{lvl:${l},t:FT[${l}],why:[]},role:roleFor(aimOf(),false,${r})})`);
  const tot = B => a.run(`nSets(${JSON.stringify(B)})`); assert.ok(tot(at(1)) < tot(at(3))); assert.ok(at(1).top.rpe < at(3).top.rpe && at(1).top.load < at(3).top.load);
  const pain = { id: 'x', t: 1, date: day(0), kind: 'pain', pain: { zone: 'Épaules', lvl: 5 } }, d = open(t, [...base, pain], profile({ aim: me() }));
  assert.equal(d.run('prescribe("bench",{role:roleFor(aimOf())}).role??null'), null); assert.equal(d.run('planBlocks().list.filter(B=>B.auto).length'), 0);
  const c = open(t, [free('b', day(3), 'bench', [[8, 40, 8]])], customProfile({ yrs: 0, ex: [{ id: 'bench', name: 'Développé couché', type: 'bar', e1: 50, ref: [8, 40, 8] }, { id: 'squat', name: 'Squat', type: 'bar', e1: 75, ref: [8, 55, 8] }], aim: me({ kg: 60, n: 3 }) }));
  for (const r of ['{k:"S"}', '{k:"V"}', '{k:"A",rid:"bench_larsen"}']) { const B = c.run(`prescribe("bench",{role:roleFor(aimOf(),false,${r})})`); assert.ok([B.top, B.bo, ...(B.pre || []), ...(B.mid || [])].every(x => x.reps >= 5 && x.rpe <= 8), r); }
});

test('séance d’une variante : notée sous son nom avec son rôle, elle compte pour l’objectif et le max', t => {
  const a = open(t, base, profile({ aim: me() })); a.run('roleFor=()=>({k:"A",rid:"bench_larsen",P:mePhase(aimOf()),vol:0,exv:null}),PK.pick="bench",openPlanSheet(),1');
  assert.equal(a.$('pl-ttl').textContent, 'Larsen press'); assert.ok(a.run('CUR.ramp.length') > 2); assert.deepEqual(a.run('CUR.rows.map(r=>r.nm)'), ['Top set', 'Série 2', 'Série 3', 'Back-off 1']);
  a.$('pl-p-0').value = '9'; q(a, '[data-ck="0"]').click(); assert.deepEqual(a.run('CUR.rows.map(r=>r.nm)'), ['Top set', 'Série 2', 'Série 3', 'Back-off 1'], 'l’ordre ne bouge pas');
  q(a, '[data-ck="1"]').click(); q(a, '[data-feel="Fatigué"]').click(); assert.ok(a.run('CUR.rows[2].load') <= a.run('CUR.rows[0].load')); a.click('pl-save');
  const e = a.saved().log.find(x => x.date === TODAY); assert.equal(e.items[0].ex, 'bench_larsen'); assert.equal(e.ex[0].role, 'A');
  assert.ok(a.run('aimDays("bench").mine').includes(TODAY)); assert.deepEqual(a.run('roleHist(aimOf())'), [{ k: '*', rid: 'bench_larsen' }]); assert.deepEqual(a.errors, []);
});

test('séance en plus : courte, affichée, et retirée d’un toucher pour la journée', t => {
  const log = [...base.filter(x => x.id !== 'b'), free('b', day(1), 'bench', [[3, 117.5, 8]])];
  const a = open(t, log, profile({ goal: 4, aim: me({}, { d: day(30), b: day(2) }) })), L = a.run('planBlocks().list.map(B=>[B.id,!!B.auto])');
  const on = L.find(x => x[1]); if (L[0][0] === 'dip') return assert.equal(on, undefined);
  assert.equal(on[0], 'bench'); assert.match(a.$('pg-q').textContent, /court/); a.run('openProg("chg"),1'); q(a, '[data-rmadd="bench"]').click(); assert.equal(a.run('planBlocks().list.length'), 1); sortie(a);
});

test('bilan du mois : une seule chose change, et plus de repos quand la force baisse', t => {
  const bilan = (f, n = 3, v) => { const log = []; for (let i = 0; i < 24; i++) { const d = 60 - Math.round(i * 2.5); const kg = f(d); if (kg) log.push(free('b' + i, day(d), 'bench', [[3, kg, 8]])); }
    const a = open(t, log, profile({ goal: 6, aim: me({ n, d: day(57), ...(v ? {} : {}) }, { d: day(57), b: day(57), ...(v ? { v } : {}) }) })); a.run('openAim(),1'); assert.match(a.$('aim-body').textContent, /Bilan du mois/); assert.doesNotMatch(a.$('aim-body').textContent, /undefined|NaN/); return a.run('(J=>[J.cut,J.vol,J.sw,J.L.map(x=>x.w)])(meAdj(aimOf()))'); };
  const up = bilan(d => 110 + (60 - d) * .2); assert.deepEqual(up.slice(0, 3), [0, 0, 0]); assert.equal(up[3].at(-1), 'up');
  const flat = bilan(() => 110); assert.ok(flat[1] >= 1 && flat[0] + flat[1] + flat[2] <= 2, JSON.stringify(flat));
  const down = bilan(d => 120 - (60 - d) * .25); assert.ok(down[0] >= 1, JSON.stringify(down));
  const rare = bilan(d => d % 10 === 0 ? 110 : 0); assert.ok(rare[3].includes('miss'), JSON.stringify(rare));
});

test('écran : méthode, 4 séances et variantes se choisissent, se gardent, et s’enlèvent', t => {
  const a = open(t, base, profile({ goal: 5 })); a.run('openAim(true),1'); q(a, '[data-aimid="bench"]').click(); a.$('aim-kg').value = '150'; a.$('aim-kg').dispatchEvent(new a.window.Event('input', { bubbles: true }));
  q(a, '[data-aimn="4"]').click(); assert.match(a.$('aim-nn').textContent, /pas obligatoire/); q(a, '[data-aimv="bench_p3"]').click(); q(a, '[data-aimv="bench_spoto"]').click(); a.click('aim-save');
  const A = a.saved().profile.aim; assert.equal(A.n, 4); assert.deepEqual(A.m.v, ['bench_larsen', 'bench_spoto']); assert.match(a.$('aim-body').textContent, /Volume, semaine 1 sur 4/); assert.match(a.$('aim-body').textContent, /Premier bilan/);
  q(a, '[data-aimedit]').click(); q(a, '[data-aimme="0"]').click(); assert.equal(q(a, '[data-aimn="4"]'), null); a.click('aim-save'); assert.equal(a.saved().profile.aim.m, undefined); assert.equal(a.saved().profile.aim.n, 3); assert.deepEqual(a.errors, []);
});

test('objectif déjà créé : la méthode se propose, sans s’imposer', t => {
  const a = open(t, base, profile({ aim: { t: 1, id: 'bench', kg: 150, n: 2, d: day(9) } })); a.run('openAim(),1'); q(a, '[data-aimedit="me"]').click(); q(a, '[data-aimn="4"]').click(); a.click('aim-save');
  const A = a.saved().profile.aim; assert.equal(A.d, day(9)); assert.deepEqual(A.m, { d: TODAY, b: TODAY, v: ['bench_larsen', 'bench_p3'] });
});

test('profil perso : les séances complètes restent, lourd et volume compris, les courtes s’ajoutent', t => {
  const ex = [{ id: 'bench', name: 'Développé couché', type: 'bar', e1: 50, ref: [8, 40, 8] }, { id: 'squat', name: 'Squat', type: 'bar', e1: 75, ref: [8, 55, 8] }, { id: 'pull', name: 'Tractions', type: 'added', e1: -12, ref: [5, -20, 8] }];
  const log = [free('b', day(3), 'bench', [[8, 40, 8]]), free('s', day(4), 'squat', [[8, 55, 8]])];
  for (const [k, goal, n, gaps] of [[2, 2, 3, [3, 4]], [2, 3, 3, [2, 2, 3]], [2, 4, 4, [1, 2, 2, 2]], [3, 3, 4, [2, 2, 3]], [2, 5, 3, [1, 1, 2, 1, 2]], [3, 5, 4, [1, 1, 2, 1, 2]]]) {
    const a = open(t, log, customProfile({ yrs: goal === 3 ? 0 : 3, goal, ex: ex.slice(0, k), aim: me({ kg: 100, n }) })), o = a.run(`(${SIM})(10,${JSON.stringify(gaps)})`), nm = [k, goal, n].join();
    const F = o.filter(x => x.L[0].id === 'bench'), N = r => F.filter(x => x.L[0].role === r).length; assert.ok(F.length >= o.length * .35, `${nm} complètes : ${F.length}/${o.length}`); assert.ok(Math.min(N('S'), N('V')) >= 4, `${nm} lourd ${N('S')}, volume ${N('V')}`);
    assert.ok(o.flatMap(x => x.L).filter(x => x.role === 'A').length >= 4, nm + ' variante'); if (k + goal !== 7 || n !== 3) assert.ok(o.filter(x => x.L.length > 1).length >= 4, nm + ' séances courtes'); assert.ok(o.every((x, i) => !i || x.L[0].st !== o[i - 1].L[0].st), nm + ' type répété'); assert.deepEqual(a.errors, []); }
});

test('fatigué choisi pendant la séance : la séance courte s’allège aussi, et se note comme courte', t => {
  const a = open(t, [free('b', day(2), 'bench', [[3, 117.5, 8]]), free('p', day(1), 'pull', [[3, 30, 8]]), free('s', day(4), 'squat', [[3, 180, 8]]), free('d', day(5), 'dip', [[3, 60, 8]])], profile({ goal: 4, aim: me({}, { d: day(30), b: day(2) }) }));
  a.run('PK.pick="squat",renderPlan(),openPlanSheet(),1'); const L = () => a.run('CUR.rows.filter(r=>r.more).map(r=>r.load)'), n = L(); assert.ok(n.length >= 3); const feel = f => { q(a, `[data-feel="${f}"]`).click(); return L(); };
  const f = feel('Fatigué'); assert.ok(f.every((x, i) => x < n[i]), f.join()); const e = feel('Épuisé'); assert.ok(e.every((x, i) => x <= f[i]) && e[0] < f[0], e.join()); assert.deepEqual(feel('Normal'), n);
  const i = a.run('CUR.rows.findIndex(r=>r.more)'); q(a, `[data-ck="${i}"]`).click(); a.click('pl-save'); assert.ok(a.saved().log.some(x => x.date === TODAY && (x.more || (x.ex || []).some(y => y.more)))); assert.equal(a.run('aimDays("bench").full.at(-1)'), day(2)); assert.deepEqual(a.errors, []);
});

test('fatigué choisi pendant une séance complète : chaque série baisse, aucune approche au-dessus du top set', t => {
  for (const [role, n, aim] of [['{k:"V"}', 4], ['{k:"S"}', 4], ['{k:"S"}', 2], ['{k:"A",rid:"bench_larsen"}', 4], [null, 2]]) {
    const a = open(t, base, profile({ goal: 4, aim: role ? me({ n }) : undefined })); if (role) a.run(`window.__rf=roleFor,roleFor=(A,s)=>__rf(A,s,${role}),1`); a.run('PK.pick="bench",renderPlan(),openPlanSheet(),1');
    const L = () => a.run('CUR.rows.map(r=>[r.nm,r.load,r.target])'), feel = f => { q(a, `[data-feel="${f}"]`).click(); return L(); }, N = L(), F = feel('Fatigué'), E = feel('Épuisé');
    F.forEach((x, i) => { assert.ok(x[1] < N[i][1], `${role} ${n} ${x[0]} : ${N[i][1]} puis ${x[1]}`); assert.ok(E[i][1] <= x[1], `${role} ${x[0]} épuisé`); });
    for (const S of [F, E]) { const top = S.find(x => x[0] === 'Top set')[1]; for (const x of S) assert.ok(/^Développé|^Larsen|^Tempo|^Spoto/.test(x[0]) || x[1] <= top, `${role} ${x[0]} ${x[1]} > ${top}`); }
    assert.deepEqual(feel('Normal'), N); assert.deepEqual(a.errors, []); }
});

test('séance commencée fatigué puis épuisé : l’approche ne dépasse pas le top set', t => {
  for (const kg of [35, 37.5, 40, 42.5, 45, 50]) { const a = open(t, [free('b', day(3), 'bench', [[5, kg, 8]])], customProfile({ yrs: 3, goal: 4, ex: [{ id: 'bench', name: 'Développé couché', type: 'bar', e1: 50, ref: [8, 40, 8] }], aim: me({ kg: 100 }) }));
    a.run('window.__rf=roleFor,roleFor=(A,s)=>__rf(A,s,{k:"V"}),window.__pb=planBlocks,planBlocks=(F,...x)=>__pb(F||{lvl:2,t:FT[2],why:[]},...x),PK.pick="bench",openPlanSheet(),1'); q(a, '[data-feel="Épuisé"]').click();
    const L = a.run('CUR.rows.map(r=>r.load)'), top = a.run('CUR.rows.find(r=>r.top).load'); assert.ok(L.every(x => x <= top), kg + ' : ' + L); assert.deepEqual(a.errors, []); }
});

test('séance courte faite seule : elle compte comme la dernière séance, son type n’est pas répété', t => {
  const more = { id: 'm', t: 9, date: day(1), kind: 'plan2', ex: [{ id: 'bench_larsen', style: 'mixte', role: 'A', more: 1 }], items: [{ ex: 'bench_larsen', sets: [[2, 110, 8]] }] };
  const a = open(t, [...base, more], profile({ goal: 5, aim: me({}, { d: day(9), b: day(9) }) })); for (const m of ['dip', 'squat', 'pull']) assert.notEqual(a.run(`nextStyle("${m}")`), 'mixte', m);
});

test('mouvement sans variante et données abîmées : pas d’erreur', t => {
  for (const x of [{ id: 'dip', kg: 120, m: { d: day(0), b: day(0), v: ['bench_larsen'] } }, { m: { d: 'x' } }, { m: 3 }, { m: { d: day(0), b: day(0) } }]) { const a = open(t, base, profile({ aim: me(x) })); a.run('renderPlan(),openAim(),1'); assert.doesNotMatch(a.$('aim-body').textContent, /undefined|NaN/); assert.deepEqual(a.errors, []); }
});
