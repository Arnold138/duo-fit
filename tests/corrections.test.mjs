// Trois corrections de la v1.26 : alerte de baisse et perte de poids, records sous la référence du profil, séances de reprise dans « Force mesurée ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, profile, customProfile, TODAY } from './app.mjs';

const open = (t, log, prof) => { const a = openApp({ state: state(log, prof) }); t.after(a.close); return a; };
const ago = n => new Date(Date.parse(`${TODAY}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
const PROFILES = [['préchargé', profile], ['perso', customProfile]];
const BASE = '2000-01-01';

/* ----- 1. Alerte « Performance en baisse » ----- */
for (const [n, prof] of PROFILES) for (const ex of ['pull', 'dip']) for (const lest of [20, -20]) test(`baisse : perdre du poids à lest égal n’alerte pas (${n}, ${ex}, ${lest} kg)`, t => {
  const bw = n === 'perso' ? 60 : 86, now = bw - 7;
  for (const after of [2, 3]) { // séances faites depuis la pesée
    const log = Array.from({ length: 7 }, (_, i) => free('p' + i, ago((6 - i) * 4 + 1), ex, [[5, lest, 8]]));
    const a = open(t, log, prof({ bw: now, bwh: { [BASE]: bw, [ago(after * 4 - 2)]: now } }));
    if (n === 'perso' && ex === 'dip') a.run('(D.profile.ex.push({id:"dip",name:"Dips",type:"added",e1:10,ref:[5,0,8]}), rebuild(), 0)');
    assert.deepEqual(a.run('COACH.drops'), []);
  }
});

test('baisse : perdre du poids ne cache pas une vraie baisse, en prendre n’en crée pas une', t => {
  for (const [, prof] of PROFILES) {
    const w = (lests, from, to) => open(t, lests.map((l, i) => free('p' + i, ago((lests.length - 1 - i) * 4 + 1), 'pull', [[5, l, 8]])),
      prof({ bw: to, bwh: { [BASE]: from, [ago(6)]: to } })).run('COACH.drops');
    assert.deepEqual(w([20, 20, 20, 20, 20, 10, 10], 86, 82), ['pull']);
    assert.deepEqual(w([20, 20, 20, 20, 20, 15, 15], 80, 85), []);
    assert.deepEqual(w([20, 20, 20, 20, 20, 10, 10], 86, 86), ['pull']);
  }
});

/* ----- 2. Records et référence du profil ----- */
const d = i => `2027-01-${String(i * 3 + 1).padStart(2, '0')}`;
const logOf = (ex, L) => L.map((s, i) => free('r' + i, d(i), ex, [s]));
const kinds = (t, ex, L, prof) => open(t, logOf(ex, L), prof).run(`recAll()["${ex}"].map(x=>x.kind)`);
const withRef = (ref, extra = {}) => customProfile({ ex: [{ id: 'squat', name: 'Squat', type: 'bar', e1: 123, ref, ...extra }] });

test('record : rien n’est fêté sous la référence déclarée, tout l’est au-dessus', t => {
  assert.deepEqual(kinds(t, 'squat', [[5, 80, 8], [5, 85, 8], [5, 90, 7], [5, 90, 7]], withRef([5, 100, 8])), [null, null, null, null]);
  assert.deepEqual(kinds(t, 'squat', [[5, 80, 8], [5, 100, 8], [5, 105, 8]], withRef([5, 100, 8])), [null, null, 'real']);
  assert.deepEqual(kinds(t, 'squat', [[5, 80, 8], [5, 100, 7], [5, 100, 7]], withRef([5, 100, 8])), [null, 'est', 'conf']);
  // profil préchargé : références du début 2026
  assert.deepEqual(kinds(t, 'squat', [[3, 170, 8], [3, 180, 8], [1, 220, 8]], profile()), [null, null, 'real']);
  assert.deepEqual(kinds(t, 'bench', [[1, 130, 8], [1, 140, 9]], profile()), [null, null]);
  assert.deepEqual(kinds(t, 'pull', [[3, 20, 8], [3, 25, 8]], profile()), [null, null]);
});

test('record : l’écran ne fête pas une série sous la référence, et compte pareil dans les trophées', t => {
  const go = w => { const a = open(t, logOf('squat', [[5, 80, 8]]), withRef([5, 100, 8]));
    const lbl = a.run(`(()=>{ SEL="2027-01-20"; REC=null; const p=bestBefore("squat"); D.log.push({id:"z",t:1,date:SEL,kind:"free",j:1,title:"Séance",items:[{ex:"squat",sets:[[5,${w},8]]}]}); rebuild(); renderAll(); checkRecord("squat",p); return REC&&REC.lbl; })()`);
    return [lbl, a.run('stStats(myP()).prs')]; };
  assert.deepEqual(go(90), [null, 0]);
  const [lbl, n] = go(105); assert.match(lbl, /RECORD · 5 × 105/); assert.equal(n, 1);
});

test('record : un exercice ajouté sans référence garde la règle habituelle', t => {
  assert.deepEqual(kinds(t, 'bench', [[5, 50, 8], [5, 55, 8]], withRef([5, 100, 8])), [null, 'real']);
});

test('record : un record fêté le jour de la mise en ligne reste', t => {
  for (const [p, ws] of [[withRef([5, 100, 8]), [80, 90]], [profile(), [170, 180]]]) {
    const a = open(t, ['2026-12-28', '2027-01-01'].map((x, i) => free('a' + i, x, 'squat', [[5, ws[i], 8]])), p);
    assert.equal(a.run('stStats(myP()).prs'), 1);
  }
});

test('record : une référence corrigée à la baisse ne bloque plus les records', t => {
  const a = open(t, [free('a', '2026-06-10', 'squat', [[5, 80, 8]])], withRef([5, 200, 8]));
  a.run('(openSetup(), SU.sel.squat.load=100, saveSetup(), 0)');
  a.run('([95,102.5,110].forEach((w,i)=>D.log.push({id:"n"+i,t:1,date:"2027-01-1"+i,kind:"free",j:1,items:[{ex:"squat",sets:[[5,w,8]]}]})), rebuild(), 0)');
  assert.deepEqual(a.run('recAll().squat.map(x=>x.kind)'), [null, null, 'real', 'real']);
});

test('record : référence corrigée à la baisse, une séance moins bonne qu’une ancienne n’est pas un record', t => {
  const go = (L, refh) => open(t, L.map(([day, s]) => free('r' + day, `2027-01-${day}`, 'squat', [s])), withRef([5, 100, 8], { refh })).run('recAll().squat.map(x=>x.kind)');
  const typo = { [BASE]: [5, 200, 8], '2027-01-15': [5, 100, 8] };
  assert.deepEqual(go([['05', [5, 80, 8]], ['10', [5, 150, 8]], ['20', [5, 140, 8]], ['24', [5, 140, 8]]], typo), [null, null, null, null]);
  assert.deepEqual(go([['05', [5, 80, 8]], ['10', [5, 150, 8]], ['20', [6, 135, 8]], ['24', [5, 155, 8]]], typo), [null, null, null, 'real']);
});

test('record : les séances d’avant 2027 gardent l’ancienne règle', t => {
  const a = open(t, [free('a', '2026-06-01', 'squat', [[5, 80, 8]]), free('b', '2026-06-08', 'squat', [[5, 85, 8]])], withRef([5, 100, 8]));
  assert.equal(a.run('stStats(myP()).prs'), 1);
});

test('record : relever sa référence plus tard n’efface pas les records déjà gagnés', t => {
  const a = open(t, [free('a', '2027-01-01', 'squat', [[5, 80, 8]]), free('b', '2027-01-05', 'squat', [[5, 105, 8]])], withRef([5, 100, 8]));
  const save = (load, day) => a.run(`(()=>{ const R=Date, N=new R("${day}T12:00:00").getTime(); window.Date=class extends R{ constructor(...x){ if(x.length) super(...x); else super(N); } static now(){ return N; } };
    openSetup(); SU.sel.squat.load=${load}; saveSetup(); return recAll().squat.map(x=>x.kind); })()`);
  assert.deepEqual(save(100, '2027-01-08'), [null, 'real']);
  assert.equal(a.saved().profile.ex[0].refh, undefined, 'référence inchangée : rien à dater');
  assert.deepEqual(save(120, '2027-01-08'), [null, 'real']);
  assert.deepEqual(a.saved().profile.ex[0].ref, [5, 120, 8]);
  a.run('(D.log.push({id:"c",t:1,date:"2027-01-12",kind:"free",j:1,items:[{ex:"squat",sets:[[5,110,8]]}]}), rebuild(), 0)');
  assert.deepEqual(a.run('recAll().squat.map(x=>x.kind)'), [null, 'real', null]); // sous la nouvelle référence
});

/* ----- 3. « Force mesurée » et reprise ----- */
const before = ex => [55, 51, 47, 43].map((n, i) => free('a' + i, ago(n), ex, [[5, 100, 8]])); // puis 4 semaines sans muscu
for (const [n, prof] of PROFILES) test(`force mesurée : les séances allégées d’une reprise ne comptent pas (${n})`, t => {
  const light = [14, 11, 8].map((x, i) => free('b' + i, ago(x), 'squat', [[3, 75, 5], [5, 85, i === 2 ? 7.5 : 6]]));
  const a = open(t, [...before('squat'), ...light], prof());
  assert.ok(light.every(e => a.run(`repWas("squat","${e.date}")`) > 0));
  assert.equal(a.run('mesure(TD).rows.length'), 0);
  a.run('(openBilan(), 0)'); assert.match(a.$('bl-body').textContent, /séances allégées de ta reprise ne comptent pas/);
  // sans RPE non plus
  const b = open(t, [...before('squat'), ...light.map(e => ({ ...e, items: [{ ex: 'squat', sets: [[5, 92, null]] }] }))], prof());
  assert.equal(b.run('mesure(TD).rows.length'), 0);
});

test('force mesurée : une vraie série dure pendant la reprise compte', t => {
  const a = open(t, [...before('squat'), free('b', ago(14), 'squat', [[5, 75, 6], [5, 100, 8]])], customProfile());
  assert.deepEqual(a.run('(({n,st})=>[n,st])(mesure(TD).rows[0])'), [5, 0]);
});

test('reprise : la séance allégée du jour est déjà reconnue, sans attendre le lendemain', t => {
  for (const [, prof] of PROFILES) {
    const a = open(t, [...before('squat'), free('b', TODAY, 'squat', [[3, 75, 6]])], prof());
    assert.ok(a.run('repWas("squat",TD)') > 0);
    assert.ok(Math.abs(a.run('curE1("squat")') - 123.3) < 1, 'le 1RM ne baisse pas le jour même');
    assert.equal(a.run('mesure(TD).rows[0]?.n ?? 4'), 4);
  }
});
