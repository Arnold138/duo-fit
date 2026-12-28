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
