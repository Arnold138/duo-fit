// L'onglet Vélocité : un exercice à la fois, le reste dans « Tous les chiffres ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, customProfile } from './app.mjs';

const rep = (v, sh = 14) => [Math.round(v * 1000), 60, 350, 90, 140, 40, 30, sh, 'i0'.repeat(24)];
let n = 0;
const film = (date, ex, w, rpe, vs) => ({ id: 'f' + ++n, t: 1, date, kind: 'free', j: 1, title: 'Séance', items: [{ ex, sets: [[vs.length, w, rpe, null, { t: 2, id: 'v' + n, fps: 60, q: .98, cal: 'disc', cm: 45, r: vs.map(v => rep(v)) }]] }] });
const BENCH = [film('2026-05-28', 'bench', 100, 7, [.46, .44, .41]), film('2026-06-04', 'bench', 110, 8, [.36, .33, .29]), film('2026-06-08', 'bench', 100, 6.5, [.49, .47, .45]), film('2026-06-11', 'bench', 120, 8.5, [.27, .22]), film('2026-06-15', 'bench', 110, 8, [.39, .36, .31])];
const DIP = film('2026-06-13', 'dip', 40, 8, [.52, .47, .41]);
const text = (app, id) => app.$(id).textContent.replace(/\s+/g, ' ');

test('vélocité : la dernière série filmée est au compteur, une touche par rep', t => {
  const app = openApp({ state: state([...BENCH, DIP]) }); t.after(app.close);
  app.run('renderVelo()');
  assert.equal(app.$('ve-nm').textContent, 'Développé couché');
  assert.match(text(app, 've-sub'), /110 kg · 3 reps/);
  assert.equal(app.$('ve-v').textContent, '0,39');
  app.window.document.querySelector('[data-ver="2"]').click();
  assert.equal(app.$('ve-v').textContent, '0,31');
  assert.match(app.$('ve-r').textContent, /RPE ≈ 8/);
  assert.deepEqual(app.errors, []);
});

test('vélocité : « Tous les chiffres » garde les infos retirées de l’écran', t => {
  const app = openApp({ state: state([...BENCH, DIP]) }); t.after(app.close);
  app.run('renderVelo()');
  app.window.document.querySelector('[data-vemore]').click();
  const d = text(app, 've-det');
  for (const x of [/Vitesse par charge/, /120 kg/, /\+0,03/, /vers 14 cm de montée/, /RPE 7 ≈ 0,/, /point faible/]) assert.match(d, x);
  app.window.HTMLMediaElement.prototype.pause = () => {}; // absent de jsdom
  app.window.document.querySelector('[data-vela]').click();
  assert.equal(app.run('openSheet'), 'sh-vbt');
  assert.deepEqual(app.errors, []);
});

test('vélocité : changer d’exercice ; sans formule connue, pas de RPE inventé', t => {
  const app = openApp({ state: state([...BENCH, DIP]) }); t.after(app.close);
  app.run('renderVelo()');
  app.click('ve-ex');
  app.window.document.querySelector('[data-veo^="dip"]').click();
  assert.match(app.$('ve-nm').textContent, /Dips/);
  assert.equal(app.$('ve-r').textContent, 'm/s');
  assert.doesNotMatch(app.$('ve-body').innerHTML, /NaN|undefined|RPE \d/);
});

test('vélocité : une seule rep, profil personnalisé, puis aucune vidéo', t => {
  const app = openApp({ state: state([film('2026-06-15', 'squat', 80, null, [.4])], customProfile()) }); t.after(app.close);
  app.run('renderVelo()');
  assert.equal(app.$('ve-v').textContent, '0,40');
  assert.equal(app.window.document.querySelector('[data-ver]'), null);
  assert.doesNotMatch(app.$('ve-body').innerHTML, /NaN|undefined/);
  app.run('D.log.forEach(e=>{e.del=true}); rebuild(); renderVelo()');
  assert.equal(app.$('ve-nm').textContent, 'Vélocité');
  assert.equal(app.$('ve-ex').disabled, true);
  assert.match(text(app, 've-body'), /Filme une série/);
  assert.deepEqual(app.errors, []);
});
