// Ouvre le vrai index.html dans un navigateur simulé (jsdom), sans réseau.
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

process.env.TZ = 'Europe/Paris';
export const ROOT = new URL('../', import.meta.url);
const HTML = readFileSync(new URL('index.html', ROOT), 'utf8');

export const TODAY = '2026-06-17'; // un mercredi : la date est figée pour que les tests ne dépendent pas du jour
const NOW = new Date(`${TODAY}T12:00:00+02:00`).getTime();

/** state : contenu de localStorage["duofit:v1"] ; supabase : faux client pour tester la synchro. */
export function openApp({ state, supabase } = {}) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => errors.push(e.cause?.stack || e.message));

  const dom = new JSDOM(HTML, {
    url: 'https://duofit.test/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole,
    beforeParse(w) {
      const RealDate = w.Date;
      w.Date = class extends RealDate {
        constructor(...a) { if (a.length) super(...a); else super(NOW); }
        static now() { return NOW; }
      };
      // Ce que jsdom ne fournit pas
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {};
      w.Element.prototype.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
      w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {}, set: () => true });
      if (supabase) w.supabase = { createClient: () => supabase };
      if (state !== undefined) w.localStorage.setItem('duofit:v1', typeof state === 'string' ? state : JSON.stringify(state));
    },
  });

  const { window } = dom;
  const $ = id => window.document.getElementById(id);
  return {
    window, $, errors,
    /** Évalue du code dans l'appli (accès à ses const / let) et renvoie une copie simple. */
    run(code) { const v = window.eval(code); return v === undefined ? v : structuredClone(JSON.parse(JSON.stringify(v))); },
    saved: () => JSON.parse(window.localStorage.getItem('duofit:v1')),
    click(id) { $(id).click(); },
    type(id, value) { $(id).value = value; $(id).dispatchEvent(new window.Event('input', { bubbles: true })); },
    close: () => window.close(),
  };
}

export const profile = (extra = {}) => ({ kind: 'arnold', name: 'Arnold', gender: 'male', bw: 86, t: 1, ...extra });
export const customProfile = (extra = {}) => ({
  kind: 'custom', name: 'Test', gender: 'female', bw: 60, minEx: 1, maxEx: 2, t: 1,
  ex: [{ id: 'pull', name: 'Tractions', type: 'added', e1: 10, ref: [5, 0, 8] }, { id: 'squat', name: 'Squat', type: 'bar', e1: 80, ref: [5, 60, 8] }],
  ...extra,
});
export const state = (log = [], prof = profile()) => ({ v: 1, log, profile: prof });
export const free = (id, date, ex, sets, extra = {}) => ({ id, t: 1, date, kind: 'free', j: 1, title: 'Séance', items: [{ ex, sets }], ...extra });
