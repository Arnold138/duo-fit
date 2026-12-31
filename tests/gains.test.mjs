// Gains mesurés, bilan sur 28 jours, records, courbes et poids de corps daté (v1.25).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, profile, customProfile, TODAY } from './app.mjs';

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} devrait valoir environ ${b}`);
const open = (t, log, prof) => { const a = openApp({ state: state(log, prof) }); t.after(a.close); return a; };
const ago = n => new Date(Date.parse(`${TODAY}T12:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
const weekly = (n, sets, ex = 'squat', skip = 0) => Array.from({ length: n - skip }, (_, i) => free(`${ex}${i}`, ago((n - 1 - i) * 7 + 1), ex, sets(i)));
const bilanTxt = a => { a.run('(openBilan(), 0)'); return a.$('bl-body').textContent.replace(/\s+/g, ' '); };

test('force mesurée : mêmes charges pendant 8 semaines = stable, même si l’appli prévoit un gain', t => {
  const a = open(t, weekly(8, () => [[5, 60, 8], [5, 60, 8]]), customProfile());
  assert.ok(a.run('bilan(TD).fG') > 0.05);
  assert.equal(a.run('mesure(TD).rows[0].st'), 0);
  assert.match(bilanTxt(a), /Force mesurée.*Squat.*Stable.*Prévu/);
});

test('force mesurée : la hausse et la baisse sont chiffrées, une mauvaise séance ne les renverse pas', t => {
  const up = i => [[5, i === 6 ? 60 : 60 + 1.5 * i, 8]];
  const [r] = open(t, weekly(8, up), customProfile()).run('mesure(TD).rows');
  assert.equal(r.st, 1); near(r.kg, 10.5 / 0.811, 1.5);
  assert.equal(open(t, weekly(8, i => [[5, 80 - 1.5 * i, 8]]), customProfile()).run('mesure(TD).rows[0].st'), -1);
});

test('force mesurée : gros écart mais séances irrégulières = à confirmer, jamais « stable »', t => {
  const w = [60, 72, 58, 75, 62, 78];
  const a = open(t, weekly(6, i => [[5, w[i], 8]]), customProfile());
  const [r] = a.run('mesure(TD).rows');
  assert.equal(r.st, 0); assert.ok(Math.abs(r.pct) >= 3);
  assert.match(bilanTxt(a), /Squat.*À confirmer/);
});

test('force mesurée : pas assez de séances, on dit ce qu’il manque', t => {
  const a = open(t, weekly(2, () => [[5, 60, 8]]), customProfile());
  assert.equal(a.run('mesure(TD).rows.length'), 0);
  assert.match(bilanTxt(a), /Il faut 4 séances.*Squat : 2 séances/);
  assert.match(bilanTxt(open(t, [], customProfile())), /Il faut 4 séances/);
});

test('force mesurée : sans RPE, la tendance marche aussi', t => {
  const [r] = open(t, weekly(8, i => [[5, 60 + 1.5 * i, null]]), customProfile()).run('mesure(TD).rows');
  assert.equal(r.st, 1);
});

test('muscle : même gain en pourcentage pour une femme et un homme', t => {
  const log = weekly(4, () => Array(6).fill([8, 60, 8]));
  const g = gender => open(t, log, customProfile({ gender, bw: 70 })).run('(({mPct,mKg})=>({mPct,mKg}))(bilan(TD))');
  const f = g('female'), m = g('male');
  near(f.mPct, m.mPct, 1e-9); assert.ok(f.mKg < m.mKg);
});

test('bilan : une semaine sans séance ne remet pas à zéro, quatre semaines oui', t => {
  const log = weekly(5, () => Array(5).fill([5, 60, 8]), 'squat', 1), a = open(t, log, customProfile({ yrs: 0 }));
  const b = a.run('bilan(TD)');
  assert.equal(b.sets.length, 0); assert.ok(b.mPct > 0.05 && b.fG > 0.05);
  assert.match(bilanTxt(a), /Pause de 8 jours/);
  const old = open(t, [free('a', ago(40), 'squat', [[5, 60, 8]])], customProfile());
  assert.match(bilanTxt(old), /Aucun gain estimé/);
});

test('bilan : un pratiquant très avancé et régulier est en maintien, pas à « aucun gain »', t => {
  const a = open(t, weekly(4, () => [[5, 60, 8]]), customProfile({ yrs: 4 }));
  const txt = bilanTxt(a);
  assert.match(txt, /Prise de muscle.*Maintien/);
});

test('courbe : une séance légère sans RPE ne fait plus chuter la courbe ni la forme', t => {
  const a = open(t, [free('a', ago(20), 'squat', [[5, 100, 8]]), free('b', ago(13), 'squat', [[5, 100, 8]]), free('c', ago(6), 'squat', [[5, 70, null]])], customProfile());
  assert.deepEqual(a.run('cvHist("squat").map(x=>x.date)'), [ago(20), ago(13)]);
  a.run('(openCurve("squat"), 0)');
  assert.match(a.$('cv-body').textContent, /123 kg/);
  assert.match(a.$('cv-body').textContent, /Séances3/); // la séance compte toujours
});

test('courbe : les points sont placés à leur date', t => {
  const a = open(t, [free('a', ago(60), 'squat', [[5, 80, 8]]), free('b', ago(50), 'squat', [[5, 90, 8]]), free('c', ago(0), 'squat', [[5, 100, 8]])], customProfile());
  a.run('(openCurve("squat"), 0)');
  const xs = a.$('cv-body').querySelector('.cv-ln').getAttribute('d').split('C').slice(1).map(c => +c.trim().split(' ')[2].split(',')[0]);
  near(xs[0], 8 + 326 / 6, 1); near(xs[1], 334, 1);
});

const recs = (a, id = 'squat') => a.run(`recAll()["${id}"].map(x=>x.kind)`);
test('records : réel si jamais fait, à confirmer si seul le RPE change, confirmé à la deuxième séance', t => {
  const d = i => `2027-01-${String(i).padStart(2, '0')}`, log = L => L.map((s, i) => free(`r${i}`, d(i + 1), 'squat', [s]));
  assert.deepEqual(recs(open(t, log([[5, 100, 8], [5, 105, 8]]), customProfile())), [null, 'real']);
  assert.deepEqual(recs(open(t, log([[5, 100, 8], [5, 100, 7], [5, 100, 7]]), customProfile())), [null, 'est', 'conf']);
  assert.deepEqual(recs(open(t, log([[5, 100, 8], [5, 100, 7], [5, 100, 8]]), customProfile())), [null, 'est', null]);
  assert.deepEqual(recs(open(t, log([[5, 100, 8], [1, 110, 8]]), customProfile())), [null, 'real']); // charge jamais soulevée
});

test('records : les trophées gagnés avant cette version restent', t => {
  const a = open(t, [free('a', '2026-06-01', 'squat', [[5, 100, 8]]), free('b', '2026-06-08', 'squat', [[5, 100, 7]])], customProfile());
  assert.equal(a.run('stStats(myP()).prs'), 1);
});

test('poids de corps : changer son poids ne réécrit pas les anciennes séances', t => {
  const a = open(t, [free('a', '2026-06-01', 'pull', [[5, 20, 8]])], profile());
  const snap = () => a.run('({ton:dayTot("2026-06-01").ton, e1:exHist("pull")[0].e1, prog:e1Of("pull"), st:stStats(myP()).ton})');
  const before = snap();
  a.type('p-bw', '80');
  assert.deepEqual(snap(), before);
  assert.equal(before.ton, 530);
  assert.deepEqual([a.run('bwAt("2026-06-01")'), a.run(`bwAt("${TODAY}")`), a.saved().profile.bw], [86, 80, 80]);
});

test('poids de corps : les pesées des deux appareils sont réunies', t => {
  const a = open(t, []), p = (t, bwh, bw) => JSON.stringify({ v: 1, log: [], profile: { t, bw, bwh } });
  const m = a.run(`mergeStates(${p(5, { '2026-06-01': 84 }, 84)}, ${p(9, { '2026-06-10': 83 }, 83)}).profile`);
  assert.deepEqual(m.bwh, { '2026-06-01': 84, '2026-06-10': 83 }); assert.equal(m.bw, 83);
});

test('poids de corps : un nouveau profil ne garde pas le poids par défaut', t => {
  const a = open(t, [], customProfile()); a.type('p-bw', '62');
  assert.deepEqual(a.saved().profile.bwh, { [TODAY]: 62 });
  assert.equal(a.run('bwAt("2026-01-01")'), 62);
});

test('records : égaler le 1RM à confirmer fête le record une seule fois', t => {
  const a = open(t, [free('a', '2027-01-05', 'squat', [[5, 100, 8]]), free('b', '2027-01-12', 'squat', [[5, 100, 7]])], customProfile());
  const add = () => a.run(`(()=>{ SEL="2027-01-19"; REC=null; const p=bestBefore("squat"); let e=D.log.find(x=>x.id==="c"); if(!e) D.log.push(e={id:"c",t:1,date:SEL,kind:"free",j:1,title:"Séance",items:[{ex:"squat",sets:[]}]});
    e.items[0].sets.push([5,100,7]); rebuild(); renderAll(); checkRecord("squat",p); return REC&&REC.lbl; })()`);
  assert.match(add(), /RECORD CONFIRMÉ · \+/);
  assert.equal(add(), null);
});

test('courbe : sans aucun RPE, toutes les séances restent sur la courbe', t => {
  const w = [100, 97, 94, 91, 88, 85, 82, 79];
  const a = open(t, weekly(8, i => [[5, w[i], null]]), customProfile());
  assert.equal(a.run('cvHist("squat").length'), 8);
  a.run('(openCurve("squat"), 0)');
  assert.doesNotMatch(a.$('cv-body').textContent, /Note au moins/);
});

test('force mesurée : séries trop longues ou trop faciles, on dit ce qui manque sans les compter', t => {
  for (const s of [[12, 60, 8], [5, 60, 5]]) {
    const txt = bilanTxt(open(t, weekly(8, () => [s]), customProfile()));
    assert.match(txt, /10 reps au plus, à RPE 6 ou plus/); assert.doesNotMatch(txt, /Squat : 8 séances/);
  }
});

test('vélocité : le max du jour garde le poids de corps du jour filmé', t => {
  const a = open(t, [free('a', ago(5), 'pull', [[5, 30, 8]])], profile());
  const m = () => a.run(`vbMax("pull",null,.5,[5,30,8],"${ago(5)}")`), before = m();
  assert.ok(before); a.type('p-bw', '74'); assert.deepEqual(m(), before);
});

test('poids de corps : la dernière pesée gagne même si l’autre appareil a changé son profil après', t => {
  const a = open(t, []), p = (t, bwh, bw) => JSON.stringify({ v: 1, log: [], profile: { t, bw, bwh } });
  const x = p(5, { '2000-01-01': 86, '2026-06-10': 80 }, 80), y = p(9, undefined, 86);
  assert.equal(a.run(`mergeStates(${x}, ${y}).profile.bw`), 80); assert.equal(a.run(`mergeStates(${y}, ${x}).profile.bw`), 80);
});

test('courbe : noter un RPE de temps en temps ne vide pas la courbe', t => {
  for (const prof of [customProfile(), profile()]) {
    const mix = rated => weekly(10, i => [[5, 60 + i, rated(i) ? 8 : null]]);
    for (const rated of [i => i === 9, i => i === 0, i => i % 3 === 0]) assert.equal(open(t, mix(rated), prof).run('cvHist("squat").length'), 10);
  }
});

test('courbe : un niveau durablement plus bas finit par s’afficher', t => {
  const a = open(t, weekly(8, i => [[5, i < 4 ? 100 : 75, null]]), customProfile());
  assert.deepEqual(a.run('exHist("squat").map(x=>x.low)'), [false, false, false, false, true, true, false, false]);
});

test('force mesurée : nombre de séances et durée parlent des mêmes séances', t => {
  const [r] = open(t, weekly(8, i => [[5, 60 + i, i > 3 ? 8 : null]]), customProfile()).run('mesure(TD).rows');
  assert.deepEqual([r.n, r.weeks], [4, 3]);
});

test('courbe : RPE noté une fois sur trois, séries longues ou faciles, aucune séance écartée', t => {
  for (const prof of [customProfile(), profile()]) for (const ex of ['squat', 'pull']) for (const [r, p] of [[10, 7], [5, 6], [10, 6], [8, 7]])
    assert.equal(open(t, weekly(10, i => [[r, (ex === 'squat' ? 60 : 0) + i, i % 3 ? null : p]], ex), prof).run(`cvHist("${ex}").length`), 10, `${ex} ${r}@${p}`);
});

test('courbe : reprise plus légère après quatre semaines sans le mouvement, affichée tout de suite', t => {
  const log = [free('a', ago(50), 'squat', [[5, 100, null]]), free('b', ago(43), 'squat', [[5, 100, null]]), free('c', ago(8), 'squat', [[5, 75, null]]), free('d', ago(1), 'squat', [[5, 80, null]])];
  assert.equal(open(t, log, customProfile()).run('cvHist("squat").length'), 4);
});

test('force mesurée : quelques séances avec RPE rapprochées n’effacent pas des semaines sans RPE', t => {
  const near4 = (d, w) => [0, 3, 6, 9].map(i => free(`r${i}`, ago(d - i), 'squat', [[5, w, 8]]));
  const a = [...Array.from({ length: 6 }, (_, i) => free(`n${i}`, ago(52 - i * 7), 'squat', [[5, 60 + i, null]])), ...near4(9, 66)];
  const b = [...near4(52, 60), ...Array.from({ length: 6 }, (_, i) => free(`n${i}`, ago(36 - i * 7), 'squat', [[5, 61 + i, null]]))];
  for (const log of [a, b]) assert.equal(open(t, log, customProfile()).run('mesure(TD).rows[0].st'), 1);
});

test('force mesurée : 4 séances trop rapprochées, on dit que c’est la durée qui manque', t => {
  const log = [0, 3, 6, 9].map(i => free(`r${i}`, ago(i), 'squat', [[5, 60, 8]]));
  assert.match(bilanTxt(open(t, log, customProfile())), /Squat : 4 séances utilisables sur 9 jours/);
});

test('force mesurée : une séance légère sur deux ne cache pas la progression', t => {
  const a = open(t, weekly(8, i => [[5, i % 2 ? 40 : 60 + 2 * i, null]]), customProfile());
  assert.equal(a.run('mesure(TD).rows[0].st'), 1);
});

test('forme : tractions avec aide, moins d’aide n’est pas une baisse, plus d’aide en est une', t => {
  for (const prof of [customProfile(), profile()]) {
    const drops = w => open(t, weekly(10, i => [[5, w(i), 8]], 'pull'), prof).run('coachState()');
    assert.doesNotMatch(JSON.stringify(drops(i => -20 + i)), /baisse/i);
    assert.match(JSON.stringify(drops(i => -11 - 2 * i)), /baisse/i);
  }
});
