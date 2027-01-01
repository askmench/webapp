// @ts-check
// App 4269 on mench.com: Login / Register (@login).
// A sign-in, kept: the cookie that says who somebody is on one site, and signing out of that site on every device.
// What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('../interactions');
const crypto = require('crypto');
const together = require('../together'), born = require('../born'), pub = require('../publish');
const { made } = require('../memory');
/* mench_session   who it is, until when, since when and on which site, signed with the site key. Nothing of it is kept here: whoever
                   holds it is signed in until its time is over, or until they sign out everywhere.
   mench_known     who signed in from this browser before, signed too. It opens nothing. It only says that somebody who asks for a code is no
                   stranger to the account, so that what strangers ask for it does not count against them (apps/4269.js).
   Signing out everywhere is one link of Mench, from @SignedOutEverywhere to the member, written by them on that site: every session begun
   on it before that link was written is over. The other sites of Mench go on as they are. */
const DAY = 86400000, KEPT = '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=';
const gone = (/** @type {string} */ name) => name + '=' + KEPT + '0; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
const SESSION = /(?:^|;\s*)mench_session=((\d+)\.(\d+)(?:\.(\d+)\.(\d+))?)\.([A-Za-z0-9_-]{43})(?=;|$)/, KNOWN = /(?:^|;\s*)mench_known=(\d+)\.([A-Za-z0-9_-]{43})(?=;|$)/;
const same = (/** @type {string} */ a, /** @type {string} */ b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookiesOf = (/** @type {any} */ req) => String((req && req.headers && req.headers.cookie) || '');

/** @param {{ admins: Set<number>, kept: Mench.Query, pool: any, q: Mench.Query, sign: (text: string) => Promise<string>, given?: (id: number) => Promise<any>, letIn?: (id: number, begun: { since: number }) => Promise<boolean>, now?: () => number }} at */
module.exports = ({ admins, kept, pool, q, sign, given = async () => ({}), letIn = async () => true, now = Date.now }) => {
  // How long a sign-in lasts is Mench's: the value on the link to @LoginCookieExpiryDays (377 days). Browsers keep a
  // cookie for 400 days at the most, and without a number on Mench it is 30.
  const days = () => made('how long a sign-in lasts', async () => {
    const id = await born.idOf(q, 'LoginCookieExpiryDays');
    const [r] = id ? await mench.links(q, { entity_out: id, entity_in: mench.SOME, alone: true, value: { match: '^[0-9]{1,4}$' } }, 'value', 'id DESC', 1) : [];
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
    const [r] = (await mench.links(ask, { with: { c: 'id' }, entity_in: field, entity_out: id, entity_type: pub.INCLUDE, alone: true }, 'l.id, c.entity_domain AS domain, c.time', 'l.id DESC')).filter(x => Number(x.domain) === Number(site));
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
      const [u] = await mench.entities(kept, { id }, 'id, handle, name, cover');
      if (!u) return null;
      const admin = admins.has(id);      // (what somebody else was given: the key actions they may take, and the apps those open, rights.js)
      return { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin, ...(admin ? {} : await given(id)) };
    } catch (e) { console.error('[session] ' + /** @type {any} */ (e).message); return null; }
  }
  /** What tells this sign-in from any other, and opens nothing. A page is sent with it, so that it begins from what the browser kept of this very sign-in (page/begin.js) @param {any} req */
  const mark = req => { const m = SESSION.exec(cookiesOf(req)); return m ? crypto.createHash('sha256').update('a page of ' + m[1] + '.' + m[6]).digest('base64url').slice(0, 16) : ''; };
  /** Signed out of this site on every device, this one too. One link for each site: a new one takes the place of the one before
   * @param {{ id: number }} site @param {{ id: number }} me */
  async function everywhere(site, me) {
    const field = await born.idOf(q, 'SignedOutEverywhere'); if (!field) return false;
    await together(pool, async run => { const was = await last(run, me.id, site.id);
      await mench.write(run, site.id, me.id, pub.INCLUDE, { entity_in: field, entity_out: me.id, replaces: was && was.id }); });
    return true;
  }
  return { begin, known, knows, who, mark, over, everywhere, out: [gone('mench_session'), gone('mench_back')] };
};
