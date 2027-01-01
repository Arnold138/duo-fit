// Ouvre la vraie appli dans Chromium au format iPhone, pour les deux types de profil, et passe sur chaque écran et chaque panneau.
// Usage : node .claude/verificateur/parcours.mjs [dossier des captures]
// Réseau coupé et données inventées : jamais de vraies données, jamais Supabase.
// Playwright est déjà dans l'environnement Claude ; il n'est pas une dépendance du dépôt.
import { createRequire } from 'node:module';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = process.argv[2] || '/tmp/duofit-parcours';
mkdirSync(OUT, { recursive: true });

const NOW = new Date('2026-06-17T12:00:00+02:00'), DAY = 864e5;
const iso = n => new Date(NOW.getTime() - n * DAY).toISOString().slice(0, 10); // midi : pas de décalage de jour
const free = (n, ex, sets) => ({ id: `f${n}${ex}`, t: 1, date: iso(n), kind: 'free', j: 1, title: 'Séance', items: [{ ex, sets }] });
const run = (n, km, sec) => ({ id: `r${n}`, t: 1, date: iso(n), kind: 'run', title: 'Course', run: { km, sec, rpe: 5 } });
const S = (n, reps, kg, rpe) => Array.from({ length: n }, () => [reps, kg, rpe, 180]);

const film = (n, ex, kg, rpe, v, k) => { const e = free(n, ex, [[v.length, kg, rpe, null, { t: 2, id: `v${n}`, fps: 60, q: .98, cal: 'disc', cm: 45, r: v.map(x => [Math.round(x * 1000), 60, 350, 90, 140, 40, 30, 14, 'i0'.repeat(24)]), ...(k ? { k } : {}) }]]); e.id = `v${n}`; return e; };

const ARNOLD = { v: 1, profile: { kind: 'arnold', name: 'Arnold', gender: 'male', bw: 86, age: 30, height: 178, goal: 4, t: 1, aim: { t: 1, id: 'bench', kg: 140, n: 2, d: iso(20) }, aimRun: { t: 1, km: 10, sec: 2880, n: 3, d: iso(20) } }, log: [
  ...[30, 23, 16, 9].map((n, i) => free(n, 'squat', S(4, 5, 170 + i * 5, 8))), ...[28, 21, 14, 7].map((n, i) => free(n, 'bench', S(4, 4, 105 + i * 2.5, 8))),
  ...[26, 12, 5].map(n => free(n, 'pull', S(3, 3, 30, 8))), ...[25, 11, 2].map(n => free(n, 'dip', S(3, 4, 70, 8))), run(3, 6, 1980), free(0, 'bench', S(3, 5, 105, 8)),
  film(18, 'squat', 160, 7, [.46, .43, .4]), film(4, 'squat', 170, 8, [.38, .35, .31]), film(13, 'dip', 40, 8, [.52, .47, .41])] };
const PERSO = { v: 1, profile: { kind: 'custom', name: 'Camille', gender: 'female', bw: 58, age: 28, height: 165, goal: 2, minEx: 1, maxEx: 2, run: true, t: 1,
  ex: [{ id: 'pull', name: 'Tractions', type: 'added', e1: 5, ref: [5, 0, 8] }, { id: 'squat', name: 'Squat', type: 'bar', e1: 75, ref: [8, 55, 8] }, { id: 'rdl', name: 'RDL', type: 'bar', e1: 80, ref: [8, 60, 8] }] },
  log: [...[24, 17, 10].map((n, i) => free(n, 'squat', S(4, 8, 50 + i * 2.5, 7.5))), ...[20, 6].map(n => free(n, 'rdl', S(3, 8, 60, 7.5))), free(4, 'pull', S(3, 4, 0, 8)), run(8, 5, 1860), run(1, 5.2, 1900), film(3, 'squat', 50, 7.5, [.6, .57, .5, .46, .4])] };
const VIERGE = { v: 1, profile: PERSO.profile, log: [] };

const TABS = ['journal', 'prog', 'stats', 'velo', 'duo', 'profil'];
// [nom, code qui ouvre le panneau, identifiant attendu]
const SHEETS = [
  ['recherche', 'openSearch()', 'sh-search'], ['saisie-muscu', 'openEntry("squat")', 'sh-entry'], ['saisie-course', 'openRun(null)', 'sh-runq'],
  ['niveau', 'openLevel("squat",80)', 'sh-lvl'], ['courbe', 'openCurve("squat")', 'sh-curve'], ['resume', 'renderSummary(), sheet("sh-sum")', 'sh-sum'], ['bilan', 'openBilan()', 'sh-bilan'],
  ['calendrier', 'openMonth()', 'sh-cal'], ['recap-mois', 'openRecap()', 'sh-rc'], ['trophees', 'openTrophies()', 'sh-trophies'],
  ['prog-menu', 'openProg("menu")', 'sh-prog'], ['prog-toute', 'openProg("all")', 'sh-prog'], ['prog-changer', 'openProg("chg")', 'sh-prog'], ['prog-forme', 'openProg("form")', 'sh-prog'],
  ['objectif', 'openAim()', 'sh-aim'], ['objectif-methode', 'D.profile.aim={t:2,id:planMoves().ids[0],kg:200,n:4,d:todayISO(),m:{d:todayISO(),b:todayISO(),v:varsOf(planMoves().ids[0]).slice(0,2)}}, renderAll(), openAim()', 'sh-aim'], ['objectif-methode-modifier', 'openAim(true)', 'sh-aim'], ['objectif-modifier', 'openAim(true)', 'sh-aim'], ['objectif-course', 'openAim(false, true)', 'sh-aim'], ['objectif-course-modifier', 'openAim(true, true)', 'sh-aim'],
  ['seance', 'PK.pick="squat", openPlanSheet()', 'sh-plan'], ['seance-repos', 'PK.pick="squat", openPlanSheet(), document.querySelector("#pl-body [data-ck]").click()', 'sh-plan'], ['velo-chiffres', 'showTab("velo"), (document.querySelector("[data-vemore]") || document.body).click(), sheet("sh-velo")', 'sh-velo'], ['video', 'sheet("sh-vbt")', 'sh-vbt'],
  ['dictee', 'openSearch(), document.getElementById("q").value="bench 4 séries de 5 à 100 RPE 8", renderSearch()', 'sh-search'], ['duo-recompense', 'openPrize()', 'sh-prize'], ['duo-fiche', 'openDuoP("pa")', 'sh-duop'], ['duo-conversation', 'openConv()', 'sh-conv'], ['duo-fil', 'openFil()', 'sh-fil'], ['duo-options', 'openDuoO()', 'sh-duoo'],
  ['questionnaire', 'openSetup()', 'sh-setup'],
];
const MIME = { '.html': 'text/html', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const problems = [];

const browser = await chromium.launch();
async function visit(name, state, partner) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url()), p = join(ROOT, u.pathname === '/' ? 'index.html' : u.pathname.slice(1));
    if (u.host !== 'duofit.test' || !existsSync(p)) return r.abort();
    return r.fulfill({ body: readFileSync(p), contentType: MIME[extname(p)] || 'application/octet-stream' });
  });
  const page = await ctx.newPage();
  const say = m => problems.push(`${name} · ${m}`);
  let where = 'ouverture';
  page.on('pageerror', e => say(`${where} : ERREUR ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) say(`${where} : console ${m.text()}`); });
  await page.clock.setFixedTime(NOW);
  if (state) await page.addInitScript(s => localStorage.setItem('duofit:v1', s), JSON.stringify(state));
  await page.goto('https://duofit.test/');
  const js = c => page.evaluate(code => { (0, eval)(code); }, c);
  const check = async root => { for (const t of await page.evaluate(sel => {
      const r = document.querySelector(sel), out = [], W = innerWidth; if (!r) return ['introuvable'];
      const txt = r.innerText || ''; if (!txt.trim()) out.push('écran vide');
      const bad = txt.match(/\b(NaN|undefined|null|Infinity)\b|\[object/); if (bad) out.push(`texte cassé « ${bad[0]} »`);
      for (const e of [r, ...r.querySelectorAll('.sheet-body')]) if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) out.push(`la page glisse de côté (${e.scrollWidth} px pour ${e.clientWidth})`);
      const scrolls = e => { for (let p = e.parentElement; p && p !== r.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p !== r) return true; return false; };
      for (const e of r.querySelectorAll('*')) { const b = e.getBoundingClientRect(); if (b.width && b.height && !e.closest('svg') && getComputedStyle(e).pointerEvents !== 'none' && (b.right > W + 1.5 || b.left < -1.5) && !scrolls(e)) { out.push(`dépasse de l'écran : <${e.tagName.toLowerCase()} class="${e.className}"> ${(e.textContent || '').trim().slice(0, 40)}`); break; } }
      const T = [...r.querySelectorAll('.vg svg text, .vst b')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent, g.getBoundingClientRect()]; });
      T.forEach(([a, x], i) => T.slice(i + 1).forEach(([b, y]) => { if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) out.push(`textes superposés : « ${a} » et « ${b} »`); }));
      return out; }, root)) say(`${where} : ${t}`); };
  const shot = async n => { await page.screenshot({ path: join(OUT, `${name}-${n}.png`) }); };
  if (!state) { where = 'accueil'; await page.waitForTimeout(500); await check('#welcome'); await shot('accueil'); await ctx.close(); return; }
  if (partner) await js(`DUO.st="linked"; DUO.partner=sanitize(${JSON.stringify(partner)}); renderDuo()`);
  for (const t of TABS) { where = `onglet ${t}`; await js(`showTab("${t}")`); await page.waitForTimeout(900); await check(`#s-${t}`); await shot(t);
    const more = await page.evaluate(id => { const e = document.getElementById(id); const m = e.scrollHeight - e.clientHeight; if (m > 40) e.scrollTop = m; return m > 40; }, `s-${t}`);
    if (more) { await page.waitForTimeout(500); await shot(t + '-bas'); await page.evaluate(id => { document.getElementById(id).scrollTop = 0; }, `s-${t}`); } }
  for (const [n, code, id] of SHEETS) { if (n.startsWith('duo-') && !partner) continue;
    where = `panneau ${n}`;
    try { await js(code); await page.waitForTimeout(900);
      const open = await page.evaluate(() => openSheet); if (open !== id) say(`${where} : ${id} attendu, ${open} ouvert`); else { await check('#' + id); await shot('p-' + n); }
    } catch (e) { say(`${where} : ERREUR ${e.message.split('\n')[0]}`); }
    await js('sheet(null)'); await page.waitForTimeout(350); }
  await ctx.close();
}
// Les quatre visites sont indépendantes : on les fait en même temps.
await Promise.all([visit('premier-lancement', null), visit('arnold', ARNOLD, PERSO), visit('perso', PERSO, ARNOLD), visit('perso-vierge', VIERGE)]);
await browser.close();
console.log(problems.length ? `${problems.length} point(s) à regarder :\n- ${problems.join('\n- ')}` : 'Aucune erreur, aucun débordement.');
console.log(`Captures : ${OUT}`);
process.exitCode = problems.length ? 1 : 0;
