// Les séances enregistrées ne doivent jamais se perdre : sauvegarde, fusion, synchro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openApp, state, free, profile, TODAY } from './app.mjs';

const A = free('a', '2026-06-15', 'squat', [[5, 150, 8]]);
const B = free('b', '2026-06-16', 'bench', [[5, 100, 8]]);

test('les séances et les champs inconnus sont conservés à la lecture', t => {
  const app = openApp({ state: { ...state([{ ...A, futur: 1 }]), autre: 'gardé' } }); t.after(app.close);
  const D = app.run('D');
  assert.deepEqual(D.log, [{ ...A, futur: 1 }]);
  assert.equal(D.autre, 'gardé');
  assert.equal(D.profile.fields.rpe, true, 'les réglages manquants reçoivent leur valeur par défaut');
});

test('une sauvegarde illisible ne bloque pas le démarrage', t => {
  const app = openApp({ state: '{abîmé' }); t.after(app.close);
  assert.deepEqual(app.errors, []);
  assert.deepEqual(app.run('D.log'), []);
});

test('la fusion réunit les séances des deux appareils sans doublon', t => {
  const app = openApp(); t.after(app.close);
  const merge = (a, b) => app.run(`mergeStates(${JSON.stringify(a)},${JSON.stringify(b)})`);
  assert.deepEqual(merge(state([A]), state([A, B])).log.map(e => e.id), ['a', 'b']);
  assert.deepEqual(merge(state([B]), state([A])).log.map(e => e.id), ['a', 'b'], 'triées par date');
});

test('la fusion garde la version la plus récente, dans les deux sens', t => {
  const app = openApp(); t.after(app.close);
  const merge = (a, b) => app.run(`mergeStates(${JSON.stringify(a)},${JSON.stringify(b)})`);
  const deleted = { ...A, del: true, t: 2 };
  assert.equal(merge(state([deleted]), state([A])).log[0].del, true, 'une séance supprimée ne revient pas');
  assert.equal(merge(state([A]), state([deleted])).log[0].del, true);
  const p2 = profile({ bw: 90, t: 5 });
  assert.equal(merge(state([], p2), state([])).profile.bw, 90);
  assert.equal(merge(state([]), state([], p2)).profile.bw, 90);
});

/** Faux Supabase : une ligne duofit_state en mémoire. */
function fakeSupabase(remote, { readError } = {}) {
  const sent = [];
  const table = name => {
    const q = {
      select: () => q, eq: () => q, or: () => q, not: () => q, order: () => q, limit: () => q,
      maybeSingle: async () => name !== 'duofit_state' ? { data: null, error: null } : readError ? { data: null, error: { message: readError } } : { data: remote && { data: remote }, error: null },
      upsert: async row => { if (name === 'duofit_state') sent.push(JSON.parse(JSON.stringify(row))); return { error: null }; },
      then: (ok, ko) => Promise.resolve({ data: [], error: null }).then(ok, ko),
    };
    return q;
  };
  return { sent, from: table, rpc: async () => ({ data: null, error: null }), functions: { invoke: async () => ({ data: null, error: null }) },
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'test@example.com' } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } };
}
const synced = async app => { for (let i = 0; i < 100 && !['ok', 'error'].includes(app.run('SYNC.status')); i++) await new Promise(r => setTimeout(r, 10)); };

test('la synchro réunit le téléphone et le serveur, puis renvoie le tout', async t => {
  const sb = fakeSupabase(state([B]));
  const app = openApp({ state: state([A]), supabase: sb }); t.after(app.close);
  await synced(app);
  assert.equal(app.run('SYNC.status'), 'ok');
  assert.deepEqual(app.saved().log.map(e => e.id), ['a', 'b']);
  assert.deepEqual(sb.sent.at(-1).data.log.map(e => e.id), ['a', 'b']);
});

test('si la lecture du serveur échoue, rien n’est écrasé', async t => {
  const sb = fakeSupabase(null, { readError: 'panne' });
  const app = openApp({ state: state([A]), supabase: sb }); t.after(app.close);
  await synced(app);
  assert.equal(app.run('SYNC.status'), 'error');
  assert.deepEqual(sb.sent, []);
  assert.deepEqual(app.saved().log.map(e => e.id), ['a']);
});

test('une analyse de vitesse se relit après enregistrement', t => {
  const app = openApp(); t.after(app.close);
  const rep = { v: 0.42, pk: 0.8, a: 45.5, c: 1.1, e: 1.3, w: 0.2, x: 3.5, sh: 12, p: [0, 0, 1.2, 20.4], g: true };
  const back = app.run(`VBT.unpack(JSON.parse(JSON.stringify(VBT.pack(${JSON.stringify(rep)}))))`);
  assert.deepEqual(back, rep);
});

test('la date du jour reste locale', t => {
  const app = openApp(); t.after(app.close);
  assert.equal(app.run('todayISO()'), TODAY);
  assert.equal(app.run('isoDay(new Date(2026,5,17,0,30))'), TODAY, 'juste après minuit');
});
