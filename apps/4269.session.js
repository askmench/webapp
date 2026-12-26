// @ts-check
// App 4269 on mench.com: Login / Register (@login).
// A sign-in, kept: the cookie that says who somebody is on one site, and signing out of that site on every device.
// What Mench is, in full: https://mench.com/about
'use strict';
const crypto = require('crypto');
const together = require('../together'), born = require('../born'), pub = require('../publish');
const { made } = require('../memory');
/* mench_session   who it is, until when, since when and on which site, signed with the site key. Nothing of it is kept here: whoever
                   holds it is signed in until its time is over, or until they sign out everywhere.
   mench_known     who signed in from this browser before, signed too. It opens nothing. It only says that somebody who asks for a code is no
                   stranger to the account, so that what strangers ask for it does not count against them (apps/4269.js).
   Signing out everywhere is one link of the ledger, from @SignedOutEverywhere to the member, written by them on that site: every session begun
   on it before that link was written is over. The other sites of Mench go on as they are. */
const DAY = 86400000, KEPT = '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=';
const gone = (/** @type {string} */ name) => name + '=' + KEPT + '0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
const SESSION = /(?:^|;\s*)mench_session=((\d+)\.(\d+)(?:\.(\d+)\.(\d+))?)\.([A-Za-z0-9_-]{43})(?=;|$)/, KNOWN = /(?:^|;\s*)mench_known=(\d+)\.([A-Za-z0-9_-]{43})(?=;|$)/;
const same = (/** @type {string} */ a, /** @type {string} */ b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookiesOf = (/** @type {any} */ req) => String((req && req.headers && req.headers.cookie) || '');

/** @param {{ admins: Set<number>, kept: Mench.Query, pool: any, q: Mench.Query, sign: (text: string) => Promise<string>, given?: (id: number) => Promise<any>, letIn?: (id: number, begun: { since: number }) => Promise<boolean>, now?: () => number }} at */
module.exports = ({ admins, kept, pool, q, sign, given = async () => ({}), letIn = async () => true, now = Date.now }) => {
  // How long a sign-in lasts is the ledger's: the value on the link to @LoginCookieExpiryDays (377 days). Browsers keep a
  // cookie for 400 days at the most, and without a number on the ledger it is 30.
  const days = () => made('how long a sign-in lasts', async () => {
    const id = await born.idOf(q, 'LoginCookieExpiryDays');
    const [r] = id ? await q(`SELECT value FROM mench.links WHERE entity_out = $1 AND entity_in IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL AND value ~ '^[0-9]{1,4}$' ORDER BY id DESC LIMIT 1`, [id]) : [];
    return r && Number(r.value) >= 1 ? Math.min(Number(r.value), 400) : 30;
  }).catch(() => 30);
  /** a session begun: the cookie of it @param {number} id @param {{ id: number }} site */
  async function begin(id, site) {
    const lasts = await days() * DAY, t = now(), body = [id, t + lasts, t, Number(site.id)].join('.');
    return 'mench_session=' + body + '.' + await sign(body) + KEPT + lasts / 1000;
  }
  const known = async (/** @type {number} */ id) => 'mench_known=' + id + '.' + await sign('known.' + id) + KEPT + 400 * DAY / 1000;
  /** has this member signed in from this browser before? @param {any} req @param {number} id */
  async function knows(req, id) { const m = KNOWN.exec(cookiesOf(req)); return !!m && Number(m[1]) === Number(id) && same(await sign('known.' + m[1]), m[2]); }

  // the link that says when a member last signed out everywhere on a site: { id, at }
  const last = async (/** @type {Mench.Query} */ ask, /** @type {number} */ id, /** @type {number} */ site) => {
    const field = await born.idOf(q, 'SignedOutEverywhere'); if (!field) return null;
    const [r] = (await ask(`SELECT l.id, c.domain, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.entity_out = $2 AND l.type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC`,
      [field, id, pub.INCLUDE])).filter(x => Number(x.domain) === Number(site));
    return r ? { id: Number(r.id), at: new Date(r.time).getTime() } : null;
  };
  /** did this member sign out everywhere on this site since then? @param {number} id @param {{ id: number }} site @param {number} since */
  const over = async (id, site, since) => { const r = await last(kept, id, site.id); return !!r && since <= r.at; };
  /** who asks: the member of this site's own session, or null @param {any} req @param {{ id: number }} site */
  async function who(req, site) {
    const m = SESSION.exec(cookiesOf(req)); if (!m || !pool || Number(m[3]) < now()) return null;
    try {
      if (!same(await sign(m[1]), m[6]) || (m[5] && Number(m[5]) !== Number(site.id))) return null;
      const id = Number(m[2]), since = m[4] ? Number(m[4]) : Number(m[3]) - await days() * DAY;      // (one that does not say when it began lasts as long as every other)
      if (await over(id, site, since) || !(await letIn(id, { since }))) return null;      // (letIn: a made-up account is open for as long as its link is, apps/27238.link.js)
      const [u] = await kept(`SELECT id, handle, name, cover FROM mench.entities WHERE id = $1`, [id]);
      if (!u) return null;
      const admin = admins.has(id);      // (what somebody else was given: the key actions they may take, and the apps those open, rights.js)
      return { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin, ...(admin ? {} : await given(id)) };
    } catch (e) { console.error('[session] ' + /** @type {any} */ (e).message); return null; }
  }
  /** Signed out of this site on every device, this one too. One link for each site: a new one takes the place of the one before
   * @param {{ id: number }} site @param {{ id: number }} me */
  async function everywhere(site, me) {
    const field = await born.idOf(q, 'SignedOutEverywhere'); if (!field) return false;
    await together(pool, async run => { const was = await last(run, me.id, site.id);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_voids => $6)`, [site.id, me.id, pub.INCLUDE, field, me.id, was && was.id]); });
    return true;
  }
  return { begin, known, knows, who, over, everywhere, out: [gone('mench_session'), gone('mench_back')] };
};
