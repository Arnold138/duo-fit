// Onglet Programme : le corps, le mouvement et le top set à l'écran, tout le reste rangé dans la feuille.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, profile, customProfile, free } from './app.mjs';

const open = (t, st) => { const app = openApp({ state: st }); t.after(app.close); app.window.eval('showTab("prog")'); return app; };
const q = (app, s) => app.window.document.querySelector(s);
const lit = app => [...new Set([...app.window.document.querySelectorAll('#plan path.on')].map(p => p.dataset.m))].sort();

test('corps : les muscles du mouvement choisi s’allument, et le dos se montre pour les tractions', t => {
  const c = open(t, state([], profile()));
  q(c, '[data-pgm="bench"]').click();
  assert.ok(lit(c).includes('Pectoraux'));
  q(c, '[data-pgm="pull"]').click();
  assert.ok(lit(c).includes('Dos'));
  assert.ok(!lit(c).includes('Pectoraux'));
  assert.equal(q(c, '#plan h2').textContent, c.run('planBlocks().list[0].nm'));
  q(c, '[data-pgside]').click(); // de face, le dos ne se voit plus
  assert.match(q(c, '[data-pgside]').getAttribute('aria-label'), /face/);
  assert.deepEqual(c.errors, []);
});

test('rien de perdu : la feuille montre échauffement, back-offs, volume, accessoires et e1RM', t => {
  const c = open(t, state([], profile()));
  q(c, '[data-pgo="menu"]').click();
  q(c, '#pg-body [data-pgo="all"]').click();
  const txt = c.$('pg-body').textContent;
  for (const k of ['Échauffement', 'Top set', 'Back-offs', 'Volume', 'Accessoires', 'e1RM actuel', 'Cycle']) assert.ok(txt.includes(k), k);
  c.click('pg-back');
  assert.equal(c.$('pg-ttl').textContent, 'Programme');
});

test('curseur de forme : épuisé baisse la charge et le dit, le choix est gardé pour la journée', t => {
  const c = open(t, state([], profile()));
  q(c, '[data-pgm="squat"]').click();
  const kg = () => parseFloat(q(c, '#plan .pg-w').textContent.replace(',', '.'));
  const avant = kg();
  const corps = q(c, '#plan svg');
  c.type('pg-r', 1);
  assert.ok(kg() < avant);
  assert.equal(c.$('pg-fn').textContent, 'Épuisé');
  const ecart = String(avant - kg()).replace('.', ',');
  assert.ok(c.$('pg-e').textContent.includes(`−${ecart} kg au top set`), c.$('pg-e').textContent);
  assert.match(c.$('pg-e').textContent, /séries? en moins/);
  assert.equal(q(c, '#plan svg'), corps); // le corps n'est pas redessiné : sa couleur glisse
  assert.equal(c.run('planBlocks().F.lvl'), 1);
  assert.equal(JSON.parse(c.window.localStorage.getItem('duofit:feel')).l, 1);
  c.type('pg-r', 3);
  assert.equal(kg(), avant);
  assert.match(c.$('pg-e').textContent, /sans changement/);
});

test('douleur forte : le mouvement bloqué le dit et ne propose pas de charge', t => {
  const c = open(t, state([{ id: 'd', t: 1, date: '2026-06-17', kind: 'pain', pain: { zone: 'Épaules', lvl: 9 } }], profile()));
  q(c, '[data-pgm="bench"]').click();
  assert.match(q(c, '#plan').textContent, /Pas aujourd'hui/);
  assert.equal(c.$('plan-go').disabled, true);
});

test('changer : ajouter un mouvement en plus, puis revenir à la séance prévue', t => {
  const c = open(t, state([], profile()));
  const prevu = c.run('planBlocks().list[0].id');
  q(c, '[data-pgo="menu"]').click();
  q(c, '#pg-body [data-pgo="chg"]').click();
  q(c, '#pg-body [data-pmode="add"]').click();
  q(c, '#pg-body [data-pick="deadlift"]').click();
  assert.deepEqual(c.run('planBlocks().list.map(b=>b.id)'), [prevu, 'deadlift']);
  assert.match(q(c, '#plan .pg-m').textContent, /Lombaires|Fessiers/);
  q(c, '#pg-body [data-preset]').click();
  assert.deepEqual(c.run('planBlocks().list.map(b=>b.id)'), [prevu]);
});

test('profil personnalisé : corps de femme, ses mouvements seulement, course comprise', t => {
  const c = open(t, state([free('a', '2026-06-15', 'pull', [[5, 5, 8]])], customProfile()));
  assert.deepEqual([...c.window.document.querySelectorAll('[data-pgm]')].map(b => b.dataset.pgm), ['pull', 'squat', '__run']);
  assert.equal(q(c, '#plan svg').getAttribute('viewBox'), c.run('BMV[PG.key.slice(0,2)]'));
  assert.equal(c.run('PG.key[0]'), 'f');
  q(c, '[data-pgm="__run"]').click();
  assert.match(c.$('plan-go').textContent, /course/);
  assert.deepEqual(c.errors, []);
});
