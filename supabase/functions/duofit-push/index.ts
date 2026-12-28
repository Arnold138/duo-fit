// Duo Fit · notifications push (web push iOS 16.4+ pour l'app ajoutée à l'écran d'accueil)
// GET  ?keys                       → clé publique VAPID (générée au premier appel, la clé privée reste en base)
// POST {mode:"cron"} + x-cron      → rappels : soir (rien de noté aujourd'hui), dimanche (plus qu'une séance), séance finie du binôme
// POST {type,text} + JWT           → message au binôme (félicitation, message écrit) ou test à soi-même
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-cron", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const b64u = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

type Vapid = { pub: string; jwk: { d: string }; cron_token: string };
let V: Vapid | null = null;
async function vapid(): Promise<Vapid> {
  if (V) return V;
  let { data } = await sb.from("duofit_vapid").select("pub,jwk,cron_token").eq("id", 1).maybeSingle();
  if (!data) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey) as JsonWebKey;
    const x = unb64u(jwk.x!), y = unb64u(jwk.y!), raw = new Uint8Array(65); raw[0] = 4; raw.set(x, 1); raw.set(y, 33);
    const tok = crypto.randomUUID() + crypto.randomUUID();
    await sb.from("duofit_vapid").upsert({ id: 1, pub: b64u(raw), jwk: { d: jwk.d }, cron_token: tok }, { onConflict: "id", ignoreDuplicates: true });
    ({ data } = await sb.from("duofit_vapid").select("pub,jwk,cron_token").eq("id", 1).single());
  }
  V = data as Vapid;
  webpush.setVapidDetails("https://arnold138.github.io/duo-fit/", V.pub, V.jwk.d);
  return V;
}

async function send(userId: string, sub: webpush.PushSubscription, payload: Record<string, unknown>) {
  try {
    await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 6 * 3600, urgency: "normal" });
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) await sb.from("duofit_push").delete().eq("user_id", userId); // abonnement expiré
    console.error("push", code, String((e as Error).message || e).slice(0, 200));
    return false;
  }
}

// Une séance compte si ≥ 5 séries de muscu, ou ≥ 2 km / 15 min de course (même règle que l'app)
type Entry = { date: string; t?: number; del?: boolean; kind?: string; run?: { km: number; sec: number }; items?: { ex?: string; sets?: unknown[] }[] };
function dayOk(log: Entry[], d: string) {
  let sets = 0, km = 0, sec = 0;
  for (const e of log) {
    if (e.del || e.date !== d || e.kind === "pain") continue;
    if (e.kind === "run" && e.run) { km += +e.run.km || 0; sec += +e.run.sec || 0; }
    else for (const it of e.items || []) sets += (it.sets || []).length;
  }
  return { any: sets > 0 || km > 0, ok: sets >= 5 || km >= 2 || sec >= 900 };
}
function local(tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}`, wd: p.weekday };
}
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mins = (hm: string) => +hm.slice(0, 2) * 60 + +hm.slice(3, 5);

// Une seule notification par jour pour la séance du binôme : muscu, course et trophées réunis, 30 min après la dernière série notée.
const QUIET = 30 * 60e3, LATE = 6 * 3600e3;
type Row = { user_id: string; sub: webpush.PushSubscription; last_partner: string | null };
async function partnerDone(r: Row, today: string) {
  const { data: duo } = await sb.from("duofit_duo").select("user_a,user_b").or(`user_a.eq.${r.user_id},user_b.eq.${r.user_id}`).not("user_b", "is", null).limit(1).maybeSingle();
  if (!duo) return false;
  const pid = duo.user_a === r.user_id ? duo.user_b : duo.user_a;
  const { data: st } = await sb.from("duofit_state").select("data").eq("user_id", pid).gte("updated_at", new Date(Date.now() - LATE).toISOString()).maybeSingle();
  if (!st) return false;
  const log: Entry[] = st.data?.log || [], pr = st.data?.profile || {};
  for (const d of [today, addDays(today, -1)]) { // hier aussi : une séance finie juste avant minuit
    if (r.last_partner && r.last_partner >= d) return false;
    const L = log.filter((e) => !e.del && e.date === d && e.kind !== "pain");
    const age = Date.now() - Math.max(0, ...L.map((e) => +(e.t || 0)));
    if (!dayOk(L, d).any || age > LATE) continue;
    if (age < QUIET) return false; // séance en cours
    const { data: mine } = await sb.from("duofit_push").update({ last_partner: d }).eq("user_id", r.user_id).or(`last_partner.is.null,last_partner.lt.${d}`).select("user_id");
    if (!mine?.length) return false; // déjà envoyée
    const names: string[] = pr.day?.d === d && Array.isArray(pr.day.x) ? pr.day.x.map(String) : [];
    const nEx = new Set(L.flatMap((e) => (e.items || []).filter((i) => i.sets?.length).map((i) => i.ex))).size, km = L.reduce((a, e) => a + (+(e.run?.km || 0)), 0);
    const what = names.length ? names.slice(0, 3).join(", ") + (names.length > 3 ? ` et ${names.length - 3} de plus` : "")
      : [nEx ? `${nEx} exercice${nEx > 1 ? "s" : ""}` : "", km ? `${km.toFixed(1).replace(".", ",")} km de course` : ""].filter(Boolean).join(" et ");
    const tro = (pr.troLog || []).filter((x: { d?: string }) => x?.d === d).length;
    return await send(r.user_id, r.sub, { title: `${nameOf(pr)} a fini sa séance`, body: `${what}.${tro ? ` ${tro} trophée${tro > 1 ? "s" : ""}.` : ""}`.slice(0, 180), tag: "session", url: "./#duo" });
  }
  return false;
}
const nameOf = (pr: { name?: string; kind?: string }) => String(pr.name || (pr.kind === "arnold" || !pr.kind ? "Arnold" : "Ton binôme")).slice(0, 40);

async function cron() {
  const { data: rows } = await sb.from("duofit_push").select("user_id,sub,tz,remind,prefs,last_evening,last_sunday,last_partner");
  let sent = 0;
  for (const r of rows || []) {
    let L; try { L = local(r.tz || "Europe/Paris"); } catch { L = local("Europe/Paris"); }
    const now = mins(L.hm), prefs = r.prefs || {};
    if (prefs.partner !== false) { try { if (await partnerDone(r, L.date)) sent++; } catch (e) { console.error("partnerDone", e); } } // ne bloque jamais les rappels
    const wantEvening = prefs.evening !== false && r.last_evening !== L.date && now >= mins(r.remind) && now < mins(r.remind) + 120;
    const wantSunday = prefs.sunday !== false && L.wd === "Sun" && r.last_sunday !== L.date && now >= 18 * 60 && now < 21 * 60;
    if (!wantEvening && !wantSunday) continue;
    const { data: st } = await sb.from("duofit_state").select("data").eq("user_id", r.user_id).maybeSingle();
    const log: Entry[] = (st?.data?.log) || [];
    if (wantEvening) {
      await sb.from("duofit_push").update({ last_evening: L.date }).eq("user_id", r.user_id);
      if (!dayOk(log, L.date).any && await send(r.user_id, r.sub, { title: "Duo Fit", body: "Tu t'es entraîné aujourd'hui ? Pense à noter ta séance.", tag: "evening", url: "./" })) sent++;
    }
    if (wantSunday) {
      await sb.from("duofit_push").update({ last_sunday: L.date }).eq("user_id", r.user_id);
      const goal = Math.max(2, Math.min(6, +(st?.data?.profile?.goal) || 3));
      let n = 0; for (let i = 0; i < 7; i++) if (dayOk(log, addDays(L.date, -i)).ok) n++;
      if (n === goal - 1 && await send(r.user_id, r.sub, { title: "Duo Fit", body: `Plus qu'une séance pour valider ta semaine (${n}/${goal}).`, tag: "sunday", url: "./" })) sent++;
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const v = await vapid();
    const url = new URL(req.url);
    if (req.method === "GET" && url.searchParams.has("keys")) return json({ publicKey: v.pub });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    const body = await req.json().catch(() => ({}));
    if (body.mode === "cron") {
      if (req.headers.get("x-cron") !== v.cron_token) return json({ error: "forbidden" }, 403);
      return json({ sent: await cron() });
    }
    // Message déclenché par un utilisateur connecté
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await sb.auth.getUser(jwt);
    const me = u?.user?.id; if (!me) return json({ error: "auth" }, 401);
    const type = String(body.type || ""); if (!["session", "trophy", "kudos", "msg", "test"].includes(type)) return json({ error: "type" }, 400);
    if (type === "session" || type === "trophy") return json({ ok: false, reason: "grouped" }); // anciennes versions de l'app : réunis par partnerDone
    const text = String(body.text || "").replace(/[\u0000-\u001f]/g, " ").slice(0, 140);
    // anti-spam : 100 messages par jour et par utilisateur
    const today = new Date().toISOString().slice(0, 10);
    const { data: rate } = await sb.from("duofit_push_rate").select("day,n").eq("user_id", me).maybeSingle();
    const n = rate && rate.day === today ? rate.n : 0;
    if (n >= 100) return json({ error: "rate" }, 429);
    await sb.from("duofit_push_rate").upsert({ user_id: me, day: today, n: n + 1 });
    if (type === "test") {
      const { data: mine } = await sb.from("duofit_push").select("sub").eq("user_id", me).maybeSingle();
      if (!mine) return json({ error: "nosub" }, 404);
      return json({ ok: await send(me, mine.sub, { title: "Duo Fit", body: "Notifications activées ✓", tag: "test", url: "./" }) });
    }
    const { data: duo } = await sb.from("duofit_duo").select("user_a,user_b").or(`user_a.eq.${me},user_b.eq.${me}`).not("user_b", "is", null).maybeSingle();
    if (!duo) return json({ ok: false, reason: "nopartner" });
    const partner = duo.user_a === me ? duo.user_b : duo.user_a;
    const { data: ps } = await sb.from("duofit_push").select("sub,prefs").eq("user_id", partner).maybeSingle();
    if (!ps) return json({ ok: false, reason: "partner_off" });
    if ((ps.prefs || {}).social === false) return json({ ok: false, reason: "muted" });
    const { data: st } = await sb.from("duofit_state").select("data").eq("user_id", me).maybeSingle();
    const name = nameOf(st?.data?.profile || {});
    return json({ ok: await send(partner, ps.sub, { title: name, body: text, tag: "talk", url: "./#duo" }) });
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
