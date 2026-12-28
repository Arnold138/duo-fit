// Les gestes de tous les jours, faits sur la vraie page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { openApp, state, free, profile, customProfile, ROOT, TODAY } from './app.mjs';

const LOG = [
  free('a', '2026-06-15', 'squat', [[5, 150, 8], [5, 150, 8.5]]),
  free('b', '2026-06-16', 'pull', [[3, 30, 8]]),
  { id: 'r', t: 1, date: TODAY, kind: 'run', title: 'Course', run: { km: 5, sec: 1500, rpe: 6 } },
];
// renderAll masque les erreurs de l'onglet Vélocité : on le dessine aussi directement.
const openEveryTab = app => {
  for (const tab of ['journal', 'stats', 'prog', 'velo', 'duo', 'profil']) {
    app.window.document.querySelector(`.tab[data-tab="${tab}"]`).click();
    app.run(`showTab("${tab}")`);
    assert.ok(app.$('s-' + tab).textContent.trim().length > 0, `onglet ${tab} vide`);
  }
  app.run('renderVelo()');
};

for (const [name, st] of [['premier lancement', undefined], ['Arnold', state(LOG)], ['profil personnalisé', state(LOG, customProfile())]]) {
  test(`l’appli s’ouvre et tous les onglets s’affichent : ${name}`, t => {
    const app = openApp({ state: st }); t.after(app.close);
    openEveryTab(app);
    assert.deepEqual(app.errors, []);
    assert.equal(app.$('welcome').hidden, st !== undefined);
  });
}

test('premier lancement : choisir Arnold charge le profil', t => {
  const app = openApp(); t.after(app.close);
  app.click('who-arnold');
  assert.equal(app.$('welcome').hidden, true);
  assert.equal(app.saved().profile.kind, 'arnold');
  assert.deepEqual(app.errors, []);
});

test('noter une série l’enregistre et l’affiche dans le Journal', t => {
  const app = openApp({ state: state() }); t.after(app.close);
  app.run('openEntry("bench"),0');
  app.type('e-w', '102.5'); app.type('e-n', '3'); app.type('e-r', '5');
  app.click('e-save');
  const [e] = app.saved().log;
  assert.equal(e.date, TODAY);
  assert.equal(e.items[0].ex, 'bench');
  assert.deepEqual(e.items[0].sets.map(s => s.slice(0, 2)), [[5, 102.5], [5, 102.5], [5, 102.5]]);
  assert.match(app.$('j-list').textContent, /Développé couché/);
  assert.deepEqual(app.errors, []);
});

test('noter une course l’enregistre', t => {
  const app = openApp({ state: state() }); t.after(app.close);
  app.run('openRun(null),0');
  app.type('rq-dist', '5'); app.type('rq-min', '25'); app.type('rq-sec', '0');
  app.click('rq-save');
  const [e] = app.saved().log;
  assert.equal(e.kind, 'run');
  assert.equal(e.run.km, 5);
  assert.equal(e.run.sec, 1500);
  assert.deepEqual(app.errors, []);
});

test('valider la séance proposée l’ajoute au journal', t => {
  const app = openApp({ state: state() }); t.after(app.close);
  app.run('openPlanSheet(), CUR.rows.forEach(r => { r.done = true; }), saveSession(), 0');
  const [e] = app.saved().log;
  assert.equal(e.kind, 'plan');
  assert.equal(e.m, 'dip');
  assert.ok(e.main.length > 0);
  assert.deepEqual(app.errors, []);
});

test('supprimer une course la marque supprimée au lieu de l’effacer', t => {
  const app = openApp({ state: state(LOG) }); t.after(app.close);
  app.run('openRun("r"),0');
  app.click('rq-del');
  const e = app.saved().log.find(x => x.id === 'r');
  assert.equal(e.del, true);
  assert.ok(e.t > 1);
});

test('un nom d’exercice ne peut pas injecter de HTML', t => {
  const ex = [{ id: 'c-x', name: '<img src=x id=pirate>', type: 'bar', e1: 50, ref: [5, 40, 8] }];
  const app = openApp({ state: state([free('x', TODAY, 'c-x', [[5, 40, 8]])], customProfile({ ex })) }); t.after(app.close);
  openEveryTab(app);
  assert.equal(app.$('pirate'), null);
});

test('hors ligne : les fichiers mis en cache existent et la version de Supabase correspond', () => {
  const sw = readFileSync(new URL('sw.js', ROOT), 'utf8'), html = readFileSync(new URL('index.html', ROOT), 'utf8');
  const files = [...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(files.includes('index.html'));
  for (const f of files) {
    if (f.startsWith('https://')) assert.ok(html.includes(f), `${f} n’est plus utilisé par index.html`);
    else assert.ok(existsSync(new URL(f, ROOT)), `${f} manque`);
  }
  const icons = JSON.parse(readFileSync(new URL('manifest.webmanifest', ROOT), 'utf8')).icons;
  for (const i of icons) assert.ok(existsSync(new URL(i.src, ROOT)), `${i.src} manque`);
});

test('barre d’onglets : cachée quand la page bouge, de retour à l’arrêt, rangée sans contact', async t => {
  const app = openApp({ state: state(LOG) }); t.after(app.close);
  const w = app.window, bar = w.document.querySelector('.tabbar'), page = app.$('s-journal');
  const hid = () => bar.classList.contains('hid'), wait = ms => new Promise(r => setTimeout(r, ms));
  const move = y => { page.scrollTop = y; page.dispatchEvent(new w.Event('scroll')); };
  app.run('(BAR.rest=40, BAR.idle=250, 0)');
  assert.equal(hid(), false);
  move(0); move(80);
  assert.equal(hid(), true);
  await wait(120);
  assert.equal(hid(), false);
  await wait(350);
  assert.equal(hid(), true);
  w.dispatchEvent(new w.Event('touchend'));
  await wait(120);
  assert.equal(hid(), false);
  assert.deepEqual(app.errors, []);
});

test('barre d’onglets : revient même si Duo se recharge pendant que le doigt fait défiler', async t => {
  const app = openApp({ state: state(LOG) }); t.after(app.close);
  const w = app.window, bar = w.document.querySelector('.tabbar'), page = app.$('s-duo');
  const hid = () => bar.classList.contains('hid'), wait = ms => new Promise(r => setTimeout(r, ms));
  const move = y => { page.scrollTop = y; page.dispatchEvent(new w.Event('scroll')); };
  app.run('(BAR.rest=40, showTab("duo"), 0)');
  await wait(60);
  const card = app.$('duo-body').firstElementChild;
  card.dispatchEvent(new w.Event('touchstart', { bubbles: true }));
  move(0); move(80);
  app.run('(renderDuo(), 0)'); // les données du binôme arrivent : la carte sous le doigt est remplacée
  assert.equal(card.isConnected, false);
  await wait(120);
  assert.equal(hid(), true, 'le doigt est encore posé');
  card.dispatchEvent(new w.Event('touchend', { bubbles: true })); // le navigateur l’envoie à la carte d’origine
  await wait(120);
  assert.equal(hid(), false);
  assert.deepEqual(app.errors, []);
});

const PARTNER = state([
  free('p1', '2026-06-15', 'squat', [[6, 50, 8], [6, 50, 8], [6, 50, 8], [6, 50, 8], [6, 50, 8]]),
  { id: 'p2', t: 2, date: '2026-06-16', kind: 'run', title: 'Course', run: { km: 5.2, sec: 1872 } },
], profile({ kind: 'custom', name: 'Léa <b>', gender: 'female', bw: 60, goal: 2, ex: [], troLog: [{ k: 'pr:1', id: 'pr', d: '2026-06-10', name: 'Nouveau record', lbl: '', ic: 'star', tier: 0 }] }));
const openDuo = (t, log) => {
  const app = openApp({ state: state(log, profile({ goal: 3 })) }); t.after(app.close);
  app.run(`(showTab("duo"), DUO.st="linked", DUO.partner=sanitize(${JSON.stringify(PARTNER)}), renderDuo(), 0)`);
  return app;
};
const SETS = [[5, 100, 8], [5, 100, 8], [5, 100, 8], [5, 100, 8], [5, 100, 8]];

test('Duo relié : les anneaux comptent chacun sur son objectif et disent ce qu’il manque', t => {
  const app = openDuo(t, [free('a1', '2026-06-15', 'bench', SETS)]);
  const nums = [...app.$('duo-body').querySelectorAll('svg text')].map(x => x.textContent);
  assert.deepEqual(nums, ['1/3', '2/2']);
  assert.match(app.$('duo-body').textContent, /Il te manque 2 séances/);
  assert.equal(app.$('tro-wrap').textContent, '');
  assert.equal(app.$('duo-more').hidden, false);
  assert.equal(app.$('duo-body').querySelector('.dr-p b b'), null, 'le nom saisi reste du texte');
  assert.deepEqual(app.errors, []);
});

test('Duo relié : la semaine réussie s’affiche quand les deux objectifs sont atteints', t => {
  const app = openDuo(t, ['2026-06-15', '2026-06-16', '2026-06-17'].map((d, i) => free('a' + i, d, 'bench', SETS)));
  assert.match(app.$('duo-body').textContent, /Semaine Duo réussie/);
  assert.deepEqual(app.errors, []);
});

test('Duo relié : fiches, options, fil et Bravo gardent toutes les infos', t => {
  const app = openDuo(t, [free('a1', '2026-06-15', 'bench', SETS)]), body = app.$('duo-body');
  body.querySelector('[data-dp="pa"]').click();
  const card = app.$('duop-body').textContent;
  assert.match(card, /1\s?500kg soulevés/); assert.match(card, /5,2km courus/); assert.match(card, /Ses niveaux/); assert.match(card, /Jokers/);
  app.$('duo-more').click();
  assert.ok(app.$('duo-reload') && app.$('duo-leave'));
  app.$('duo-conv').click();
  assert.equal(app.run('openSheet'), 'sh-conv');
  app.$('conv-fil').click();
  const fil = app.$('fil-body'), day = d => fil.querySelector(`[data-fd="${d}"]`);
  assert.equal(fil.querySelectorAll('.fil-d').length, 7);
  assert.match(day('2026-06-15').textContent, /Tous les deux/);
  assert.equal(day('2026-06-18').disabled, true);
  day('2026-06-15').click();
  assert.equal(fil.querySelectorAll('.fd').length, 2);
  fil.querySelector('[data-rx="c"]').click();
  assert.ok(app.saved().profile.kudos['s:2026-06-15']);
  assert.equal(app.saved().profile.kd['s:2026-06-15'], 'c');
  assert.equal(fil.querySelector('[data-rx="c"]').getAttribute('aria-pressed'), 'true');
  app.$('fil-back').click();
  fil.querySelector('[data-fw="-7"]').click();
  day('2026-06-10').click(); // un trophée sans séance reste consultable
  assert.match(fil.textContent, /Nouveau record/);
  assert.deepEqual(app.errors, []);
});

test('conversation : muscu, course et trophées d’un même jour tiennent dans une seule carte', t => {
  const app = openDuo(t, [free('a1', '2026-06-15', 'bench', SETS)]);
  app.run(`(DUO.partner.log.push({id:"p3",t:3,date:"2026-06-15",kind:"run",title:"Course",run:{km:3,sec:1000}}), DUO.partner.profile.troLog=["a","b","c"].map(k=>({k,id:k,d:"2026-06-15",name:"T"+k,lbl:"",ic:"star",tier:0})), renderDuo(), 0)`);
  app.$('duo-conv').click();
  const cards = [...app.$('conv-body').querySelectorAll('.cv-c:not(.me)')].filter(c => /Squat/.test(c.textContent));
  assert.equal(cards.length, 1);
  assert.match(cards[0].textContent, /3 km/); assert.match(cards[0].textContent, /Ta.*Tb.*Tc/);
  assert.equal(cards[0].querySelectorAll('[data-rx]').length, 4);
  assert.deepEqual(app.errors, []);
});

test('conversation : écrire, lire sans injection, puis supprimer sans effacer l’entrée', t => {
  const app = openDuo(t, [free('a1', '2026-06-15', 'bench', SETS)]), body = app.$('conv-body');
  app.run(`(localStorage.setItem("duofit:conv", Date.now()-1000), DUO.partner.profile.talk=[{id:"m1",t:Date.now()-1,x:"<img src=x> salut"}], renderDuo(), 0)`);
  assert.equal(app.$('tab-duo').classList.contains('new'), true);
  app.$('duo-conv').click();
  assert.equal(app.$('tab-duo').classList.contains('new'), false);
  assert.equal(body.querySelector('img'), null); assert.match(body.textContent, /<img src=x> salut/);
  app.type('conv-i', 'Bien joué');
  app.$('conv-f').dispatchEvent(new app.window.Event('submit', { cancelable: true, bubbles: true }));
  assert.equal(app.saved().profile.talk[0].x, 'Bien joué'); assert.equal(app.$('conv-i').value, '');
  body.querySelector('[data-msg]').click(); body.querySelector('[data-mdel]').click();
  assert.doesNotMatch(body.textContent, /Bien joué/);
  assert.equal(app.saved().profile.talk[0].del, 1);
  assert.deepEqual(app.errors, []);
});

test('conversation : la fusion de deux appareils garde tous les messages et les suppressions', t => {
  const app = openApp({ state: state(LOG) }); t.after(app.close);
  const mk = (t0, talk) => state([], profile({ t: t0, talk }));
  const got = app.run(`mergeStates(${JSON.stringify(mk(5, [{ id: 'a', t: 1, x: 'un' }, { id: 'b', t: 2, x: 'deux' }]))}, ${JSON.stringify(mk(9, [{ id: 'a', t: 1, x: '', del: 1, u: 8 }, { id: 'c', t: 3, x: 'trois' }]))}).profile.talk`);
  assert.deepEqual(got.map(m => [m.id, !!m.del]), [['a', true], ['b', false], ['c', false]]);
});
