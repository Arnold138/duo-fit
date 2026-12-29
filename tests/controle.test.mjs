// Erreurs trouvées par le contrôle complet de l'appli (v1.23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free, TODAY } from './app.mjs';

const open = (t, st) => { const app = openApp({ state: st }); t.after(app.close); return app; };
const q = (app, s) => app.window.document.querySelector(s);
const text = (app, id) => app.$(id).textContent.replace(/\s+/g, ' ');
const put = (app, id, v) => app.type(id, v);
const ARNOLD = state([free('a', '2026-06-08', 'squat', [[5, 185, 8]])], profile());

test('accessoires : séries, reps et RPE partout, rappelés pendant la séance', t => {
  const app = open(t, ARNOLD);
  app.run('(PK.pick="squat", PK.style="force", showTab("prog"), renderPlan(), openProg("all"), 0)');
  assert.match(text(app, 'pg-body'), /Leg curl 3×10 @8/);
  assert.match(text(app, 'pg-q'), /Leg curl.*3 × 10RPE 8/);
  app.run('(openPlanSheet(), 0)');
  assert.match(text(app, 'pl-body'), /Leg curl 3×10 @8/);
  app.run('(TODAY.lvl=1, renderPlan(), 0)');
  assert.doesNotMatch(text(app, 'pg-q'), /RPE 8/, 'épuisé : l’effort des accessoires baisse aussi');
});

test('échauffement du squat : la montée suit le top set du jour', t => {
  for (const st of [ARNOLD, state([], customProfile())]) {
    const app = open(t, st);
    const r = app.run('(()=>{ PK.pick="squat"; const B=planBlocks().list[0]; return { top:B.top.load, w:warmOf("squat",B.top) }; })()');
    const kg = [...r.w.split('montée')[1].matchAll(/× ([\d,]+)/g)].map(m => parseFloat(m[1].replace(',', '.')));
    assert.ok(kg.length >= 1, r.w);
    assert.ok(kg.every((x, i) => x < r.top && x >= 20 && (!i || x > kg[i - 1])), `${r.w} pour un top set à ${r.top}`);
  }
});

test('échauffement des tractions : pas de poids du corps sec quand le top set est assisté', t => {
  const app = open(t, state([], customProfile()));
  assert.match(app.run('warmOf("pull",{load:-7.5})'), /plus d'aide/);
  assert.match(app.run('warmOf("pull",{load:20})'), /au poids du corps/);
});

test('top set corrigé après coup : les back-offs suivent, sans série en trop ni en moins', t => {
  const app = open(t, ARNOLD), ck = () => q(app, '[data-ck="0"]').click(), bo = () => app.run('CUR.rows.filter(r=>r.bo).map(r=>r.load)');
  app.run('(PK.pick="squat", openPlanSheet(), 0)');
  const n = bo().length;
  ck(); ck(); put(app, 'pl-l-0', '40'); put(app, 'pl-p-0', '10'); ck();
  assert.ok(bo().every(x => x <= 40), String(bo()));
  assert.ok(bo().length < n);
  const target = app.run('CUR.rows[0].target');
  ck(); put(app, 'pl-l-0', '150'); put(app, 'pl-p-0', String(target)); ck();
  assert.equal(bo().length, n, 'les séries retirées à tort reviennent');
  assert.ok(bo().every(x => x > 100 && x <= 150), String(bo()));
  q(app, '[data-del="1"]').click(); // une série retirée à la main ne revient pas
  ck(); put(app, 'pl-l-0', '145'); ck();
  assert.equal(bo().length, n - 1);
});

test('back-off changé à la main : gardé quand le top set est corrigé', t => {
  const app = open(t, ARNOLD), ck = () => q(app, '[data-ck="0"]').click();
  app.run('(PK.pick="squat", openPlanSheet(), 0)');
  ck(); put(app, 'pl-l-1', '92.5'); ck(); put(app, 'pl-l-0', '150'); ck();
  assert.equal(app.run('CUR.rows[1].load'), 92.5);
});

test('récap du Programme : la poubelle demande confirmation, annule et supprime', t => {
  const app = open(t, state([], profile()));
  app.run('(openPlanSheet(), CUR.rows.forEach(r=>r.done=true), saveSession(), 0)');
  q(app, '#recap [data-delentry]').click();
  q(app, '#recap [data-delno]').click();
  assert.equal(q(app, '#recap [data-delok]'), null);
  q(app, '#recap [data-delentry]').click();
  q(app, '#recap [data-delok]').click();
  assert.equal(app.saved().log[0].del, true);
  assert.equal(app.$('recap').hidden, true);
});

test('profil : plus de réglage sans effet, les valeurs enregistrées restent', t => {
  const app = open(t, state([], customProfile()));
  assert.doesNotMatch(text(app, 'p-who'), /exercices par séance/);
  app.run('(openSetup(), 0)');
  assert.doesNotMatch(text(app, 'su-body'), /Maximum d'exercices/);
  assert.equal(app.saved().profile.maxEx, 2);
});

test('allure : jamais 60 secondes', t => {
  const app = open(t, state());
  assert.equal(app.run('paceStr(1798,5)'), '6:00');
  assert.equal(app.run('paceStr(1500,5)'), '5:00');
});

test('1RM : le même dans Profil et dans la courbe', t => {
  const app = open(t, state([free('s', TODAY, 'squat', [[8, 55, 7.5]])], customProfile()));
  const kg = Math.round(app.run('exHist("squat")[0].e1'));
  assert.match(text(app, 'p-lifts'), new RegExp(`1RM ≈ ${kg} kg`));
});

test('Stats : jours comptés une fois, même série de semaines et même objectif que Duo', t => {
  const app = open(t, state([free('1', '2026-06-15', 'bench', [[5, 100, 8]]), free('2', '2026-06-15', 'squat', [[5, 100, 8]]), free('3', TODAY, 'dip', [[5, 20, 8]])], profile({ goal: 4 })));
  app.run('(renderStats(), renderHeat(), 0)');
  const s = text(app, 'st-streak');
  assert.match(s, /4 séances ou plus/);
  assert.match(s, /2 ?séances ?ce mois-ci/);
  assert.match(s, new RegExp(`^${app.run('stStats(myP()).streak')} ?sem`));
});

test('saisie : un nouvel exercice part de la série déclarée dans le profil', t => {
  const app = open(t, state([], customProfile()));
  app.run('(openEntry("squat"), 0)');
  assert.deepEqual(['e-w', 'e-r'].map(i => +app.$(i).value), [60, 5]);
});

test('français : « Séance d’Arnold », « Séance de Camille »', t => {
  const app = open(t, state());
  assert.equal(app.run('deNom("Arnold")'), "d'Arnold");
  assert.equal(app.run('deNom("Élodie")'), "d'Élodie");
  assert.equal(app.run('deNom("Camille")'), 'de Camille');
  assert.equal(app.run('deNom("Yanis")'), 'de Yanis');
  assert.equal(app.run('deNom("Yves")'), "d'Yves");
});

test('vélocité : « Tracé de la barre » ouvre la série affichée, pas une mesure à vérifier', t => {
  const rep = v => [Math.round(v * 1000), 60, 350, 90, 140, 40, 30, 14, 'i0'.repeat(24)];
  const film = (id, date, w, k) => ({ id, t: 1, date, kind: 'free', j: 1, title: 'Séance', items: [{ ex: 'squat', sets: [[3, w, 8, null, { t: 2, id: 'v' + id, fps: 60, q: .98, cal: 'disc', cm: 45, r: [.38, .35, .31].map(rep), ...(k ? { k: 1 } : {}) }]] }] });
  const app = open(t, state([film('x', '2026-06-13', 170), film('y', '2026-06-15', 160, 1)]));
  app.window.HTMLMediaElement.prototype.pause = () => {};
  app.run('(renderVelo(), 0)');
  q(app, '[data-vemore]').click(); q(app, '[data-vela]').click();
  assert.equal(app.run('VB.saved.id'), 'vx');
  assert.deepEqual(app.errors, []);
});

const change = (app, id, v) => { app.type(id, v); app.$(id).dispatchEvent(new app.window.Event('change', { bubbles: true })); };
const sheet = (t, st, code = '') => { const app = open(t, st); app.run(`(PK.pick="squat", ${code} openPlanSheet(), 0)`); return app; };
const bos = app => app.run('CUR.rows.filter(r=>r.bo).map(r=>[r.load,r.rpe])');

test('top set corrigé sans le décocher : les back-offs changent aussitôt à l’écran', t => {
  const app = sheet(t, ARNOLD);
  q(app, '[data-ck="0"]').click();
  change(app, 'pl-l-0', '100');
  assert.ok(+app.$('pl-l-1').value < 100, app.$('pl-l-1').value);
  q(app, '[data-ck="1"]').click();
  assert.equal(app.run('CUR.rows[1].done'), true);
  assert.ok(bos(app).every(([l]) => l < 100));
});

test('top set corrigé trop dur, puis série affichée cochée : ce qui est fait compte', t => {
  const app = sheet(t, ARNOLD), n = bos(app).length;
  q(app, '[data-ck="0"]').click();
  change(app, 'pl-p-0', '10');
  q(app, `[data-ck="${n}"]`).click();
  assert.equal(app.run('CUR.rows.filter(r=>r.bo&&r.done).length'), 1);
  assert.equal(bos(app).length, app.run('CUR.view.filter(r=>r.bo).length'));
});

test('ressenti « Épuisé » puis top set corrigé : les back-offs ne remontent pas', t => {
  const app = sheet(t, ARNOLD);
  q(app, '[data-ck="0"]').click();
  const haut = app.run('CUR.rows[0].load');
  q(app, '[data-feel="Épuisé"]').click();
  const avant = bos(app);
  q(app, '[data-ck="0"]').click(); app.type('pl-l-0', String(haut - 5)); q(app, '[data-ck="0"]').click();
  bos(app).forEach(([l, r], i) => { assert.ok(l <= avant[i][0], `${l} > ${avant[i][0]}`); assert.equal(r, avant[i][1]); });
});

test('back-off bonus : un seul, et il ne revient pas une fois supprimé', t => {
  const app = sheet(t, ARNOLD), n = bos(app).length, rpe = app.run('CUR.rows[0].target');
  app.type('pl-p-0', String(rpe - 1.5)); q(app, '[data-ck="0"]').click();
  assert.equal(bos(app).length, n + 1);
  q(app, `[data-ck="${n + 1}"]`).click();
  change(app, 'pl-l-0', '150'); q(app, '[data-ck="1"]').click();
  assert.equal(bos(app).length, n + 1);
  q(app, `[data-del="${n + 1}"]`).click();
  change(app, 'pl-l-0', '145'); q(app, '[data-ck="1"]').click();
  assert.equal(bos(app).length, n);
});

test('back-off changé à la main : ce n’est pas lui qu’on retire quand le top set est trop dur', t => {
  const app = sheet(t, ARNOLD), n = bos(app).length;
  app.type(`pl-l-${n}`, '92.5'); app.type('pl-p-0', '10'); q(app, '[data-ck="0"]').click();
  assert.ok(bos(app).length < n);
  assert.ok(bos(app).some(([l]) => l === 92.5));
});

test('accessoires : ceux d’un mouvement retiré disparaissent de la feuille', t => {
  const app = sheet(t, ARNOLD, 'PK.add=["pull"],');
  assert.match(text(app, 'pl-body'), /Curl 3|Curl 2|Rowing buste/);
  q(app, '[data-delg="pull"]').click();
  assert.doesNotMatch(text(app, 'pl-body'), /Rowing buste/);
});

test('Profil : le niveau et le 1RM affichés viennent du même calcul', t => {
  const app = open(t, state([free('s', TODAY, 'squat', [[12, 60, 6]])], customProfile()));
  const b = app.run('(b=>({v:b.value,n:nextLevelThreshold(b.score,b.t)}))(bestLifts().squat.ev)');
  assert.ok(!b.n || b.n.value > b.v, JSON.stringify(b));
});

test('back-off bonus : top set corrigé puis geste direct sur la ligne du bonus', t => {
  for (const geste of ['rien', 'cocher', 'supprimer', 'saisir', 'aller-retour']) {
    const app = sheet(t, ARNOLD), n = bos(app).length, b = n + 1, rpe = app.run('CUR.rows[0].target');
    const bonus = () => app.run('CUR.rows.filter(r=>r.bonus).map(r=>[r.load,r.done])');
    app.type('pl-p-0', String(rpe - 1.5)); q(app, '[data-ck="0"]').click();
    if (geste === 'aller-retour') { change(app, 'pl-p-0', String(rpe)); change(app, 'pl-p-0', String(rpe - 1.5)); }
    change(app, 'pl-l-0', '120');
    const kg = +app.$(`pl-l-${b}`).value;
    assert.ok(kg <= 120, `${geste} : ${kg}`);
    if (geste === 'cocher' || geste === 'aller-retour') { q(app, `[data-ck="${b}"]`).click(); assert.deepEqual(bonus(), [[kg, true]], geste); }
    if (geste === 'supprimer') { q(app, `[data-del="${b}"]`).click(); assert.deepEqual(bonus(), []); }
    if (geste === 'saisir') { app.type(`pl-l-${b}`, '30'); q(app, '[data-ck="1"]').click(); assert.deepEqual(bonus(), [[30, false]]); }
  }
});

test('ressenti remonté pendant la séance : jamais de back-off plus lourd que le top set fait', t => {
  const app = sheet(t, ARNOLD, 'TODAY.lvl=1,');
  q(app, '[data-ck="0"]').click();
  const top = app.run('CUR.rows[0].load');
  q(app, '[data-feel="Au top"]').click();
  assert.ok(bos(app).every(([l]) => l <= top), `${bos(app)} pour ${top}`);
});
