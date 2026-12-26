// App 27238 on mench.com: Login As (@LoginAs).
// A made-up account that a link opens, until a day. What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody has to try Mench as a member would and cannot be sent a code: the reviewer of an app store, say. Whoever may sign in as others (@MayLogInAs)
   makes an account that is nobody's, and a link that signs in as it.

     on the ledger   one Include link from @SignInLinks, a private field, to the account: { d, t, u, s }. A fingerprint of the word in the link and its last four
                     characters, the last day it is good for, as the site's own clock says it, and all of it signed with the site key for that account on that
                     site: a link somebody places there by hand opens nobody, and shuts nobody out. The word is shown once, to whoever made it, and is in no
                     log. A new link takes the place of the one before. One that was closed stays with no day, and one that was taken off by hand counts as
                     closed too: what it opened stays shut
     the address     /login#link=<word>. No browser sends a server what stands after #. The page says whom it opens and until when, and signs in once that is
                     pressed and not before: what looks into every link it is sent, a mail service or a preview, opens nothing
     what it opens   that one account, on the site it was made on. `stands` is asked wherever a member is known: by a sign-in, a key, an agent's connection, a
                     browser, and for what the server does in their name. Nothing goes on past the last day, and nothing that was begun before the link of
                     now: so a new link, or closing it, ends all of it at once
     what it may     as much as a new account may, however old it is (isFresh, server.js), and of the key actions none but keeping passwords (rights.js), where
                     {an administrator} said so. Nobody is merged with it (merge.js), and an administrator is never opened by a link */
const crypto = require('crypto');
const Sx = require('../say');
const born = require('../born'), pub = require('../publish'), zones = require('../zones'), together = require('../together');
const { made } = require('../memory'), { needs } = require('../rights'), { ENTITY, INCLUDE, ACTIVE } = require('../ids');

const N = Number, DAY = 86400000, RIGHT = 'MayLogInAs', WORD = /^[A-Za-z0-9_-]{43}$/, PASSWORDS = 'MayKeepPasswords', FACE = 'far fa-masks-theater';
const MAY = require('../numbers')({ days: 'DaysASignInLinkLasts' });
const digest = word => crypto.createHash('sha256').update('sign-in link:' + word).digest('hex'), same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };      // (by their bytes: a letter may be several)
const isDay = day => { const t = Date.parse(day + 'T00:00:00Z'); return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === day; };
const oneLine = text => String(text ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();

/* admins  who administers the site.  session  apps/4269.session.js.  sign(text)  with the site key.  freeHandle(run, name)  a handle nobody has */
module.exports = ({ admins, pool, q, session, sign, freeHandle, moved = () => {}, now = Date.now, log = () => {} }) => {
  const Say = pub.Say, zone = async () => (await zones.now(q)).site, today = async () => zones.dayIn(await zone(), now());
  const signed = (id, site, v) => sign(['sign-in link', id, N(site), v.d || '', v.t || '', v.u || ''].join('.'));
  // every account a link opens, or did: Map(id → { link: the chain that says so, at: when it was written, site, u: the last day, d, t })
  const all = () => made('the accounts a link opens', async () => {
    const out = new Map(), field = N(await born.idOf(q, 'SignInLinks').catch(() => 0)) || 0; if (!field) return out;
    for (const r of await q(`SELECT c.id, c.entity_out, c.value, c.domain, c.time, EXISTS (SELECT 1 FROM mench.links l WHERE l.id = c.id) AS live FROM mench.chains c
        WHERE c.entity_in = $1 AND c.type = $2 AND c.entity_out IS NOT NULL AND c.intent_in IS NULL AND c.intent_out IS NULL ORDER BY c.id`, [field, INCLUDE])) {
      const id = N(r.entity_out), site = N(r.domain); let v = null; try { v = JSON.parse(r.value); } catch (e) { /* not one of these */ }
      if (v && same(String(v.s || ''), await signed(id, site, v))) out.set(id, { link: N(r.id), at: new Date(r.time).getTime(), site, u: r.live ? String(v.u || '') : '', d: String(v.d || ''), t: String(v.t || '') });
    }
    return out;
  });
  const has = async id => (await all()).has(N(id)), good = (id, x, day) => x.u >= day && !admins.has(id);
  /** Is an account open to what was begun then? Always, for an account no link opens.
   * @param {number} id @param {{ since?: number, link?: string | number }} [begun] when a sign-in began, or the link on the ledger that a key or a browser is */
  async function stands(id, { since, link } = {}) {
    const x = (await all()).get(N(id)); return !x || (good(N(id), x, await today()) && (since === undefined || since > x.at) && (link === undefined || N(link) > x.link));
  }

  /* ---------- whoever has the link ---------- */
  async function whose(site, word) {
    if (!WORD.test(String(word ?? ''))) return null;
    const d = digest(word), day = await today(), [id, x] = [...await all()].find(([, x]) => x.d.length === d.length && same(x.d, d)) || []; if (!id || x.site !== N(site.id) || !good(id, x, day)) return null;
    const [u] = await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = $1`, [id]); return u ? { id, handle: u.handle, name: u.name || '@' + u.handle, cover: u.cover, day: x.u } : null;
  }
  const over = () => ({ ok: false, error: Sx('SayThisLinkOpensNothingAnyMoreAskWhoeverGaveItT7olv', "This link opens nothing any more. Ask whoever gave it to you for a new one.") });
  /** Whom it opens, and until when. Nobody is signed in by asking. body: { word } */
  async function look(site, body) { const u = await whose(site, body.word); return u ? { ok: true, name: u.name, cover: u.cover, day: u.day } : over(); }
  /** Pressed: signed in as that account */
  async function enter(site, body) {
    const u = await whose(site, body.word); if (!u) return over();
    log('[loginas] entity ' + u.id + ' was opened by its link on ' + site.host); return { ok: true, handle: u.handle, cookie: await session.begin(u.id, site) };
  }

  /* ---------- whoever makes one ---------- */
  function may(me) { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); needs(me, RIGHT); }
  /** The accounts of this site that a link opens, or did, the newest first; and the last day a new one may be good for */
  async function list(site, me) {
    may(me); const day = await today(), rows = [...await all()].filter(([, x]) => x.site === N(site.id)), known = new Map(rows.length ? (await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [rows.map(r => r[0])])).map(u => [N(u.id), u]) : []);
    return { ok: true, day, last: zones.dayIn(await zone(), now() + MAY.days * DAY), passwords: !!me.admin, rows: rows.filter(([id]) => known.has(id)).sort((a, b) => b[1].link - a[1].link).map(([id, x]) => { const u = known.get(id); return { handle: u.handle, name: u.name || '', cover: u.cover, day: x.u, ends: x.t, open: good(id, x, day) || undefined }; }) };
  }
  const oneOf = async (site, ref) => { const [u] = await q(`SELECT id, handle, name FROM mench.entities WHERE lower(handle) = lower($1)`, [String(ref ?? '').trim().replace(/^@/, '')]), x = u && (await all()).get(N(u.id)); if (!x || x.site !== N(site.id)) throw new Say(Sx('SayThatIsNotAnAccountALinkOpens', "That is not an account a link opens")); return { ...u, id: N(u.id), was: x.link }; };
  const said = async (run, site, me, field, id, v, was) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => (SELECT l.id FROM mench.links l WHERE l.id = $7))`, [site.id, me.id, INCLUDE, field, id, JSON.stringify({ ...v, s: await signed(id, site.id, v) }), was]);
  /** A link: for a new account, { name, passwords }, or in place of the one before, { entity }. body: { day } the last it is good for. The word is in the answer, and nowhere else */
  async function make(site, me, body) {
    may(me); const at = await born.idsOf(q, ['SignInLinks', PASSWORDS]), day = String(body.day ?? ''), { day: from, last } = await list(site, me), u = body.entity ? await oneOf(site, body.entity) : null, name = oneLine(body.name).slice(0, 60);
    if (!at.signinlinks) throw new Say(Sx('SayThatIsNotSetUpOnThisLedgerYet', "That is not set up on this {ledger} yet"));
    if (!u && name.length < 2) throw new Say(Sx('SayGiveTheAccountAName', "Give the account a name"));
    if (!isDay(day) || day < from || day > last) throw new Say(Sx('SayChooseALastDayFromTo4hjq', "Choose a last day from {} to {}", from, last));
    const word = crypto.randomBytes(32).toString('base64url');
    const id = await together(pool, async run => {
      const add = async (type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6) AS id`, [site.id, me.id, type, c.under ?? null, c.id ?? null, c.value ?? null]))[0].id);
      const id = u ? u.id : await add(ENTITY, { value: '@' + await freeHandle(run, name) + '\n' + FACE + '\n' + name + '\n' + Sx('SayAMadeUpAccountForTryingMenchItIsNobodys1s1o', "A made-up account, for trying {Mench}. It is nobody's.") });
      if (!u) { for (const under of new Set([ACTIVE, N(site.id)])) await add(INCLUDE, { under, id }); if (body.passwords === true && me.admin && at.maykeeppasswords) await add(INCLUDE, { under: at.maykeeppasswords, id }); }
      await said(run, site, me, at.signinlinks, id, { d: digest(word), t: word.slice(-4), u: day }, u && u.was); return id;
    });
    moved(); log('[loginas] member ' + me.id + ' made a link that opens entity ' + id + ' on ' + site.host + ' until ' + day); const [made$] = await q(`SELECT handle, name FROM mench.entities WHERE id = $1`, [id]);
    return { ok: true, word, handle: made$.handle, name: made$.name, day };
  }
  /** Closed: whoever came in by it is signed out everywhere, and it opens nothing. body: { entity, confirmed } */
  async function close(site, me, body) {
    may(me); const u = await oneOf(site, body.entity), field = await born.idOf(q, 'SignInLinks'); if (body.confirmed !== true) throw new Say(Sx('SayClosingALinkIsConfirmedFirst', "Closing a link is confirmed first"));
    await together(pool, run => said(run, site, me, field, u.id, {}, u.was)); moved(); log('[loginas] member ' + me.id + ' closed the link that opened entity ' + u.id); return { ok: true };
  }
  return { has, stands, look, enter, list, make, close };
};
Object.assign(module.exports, { PASSWORDS });
