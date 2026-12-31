// @ts-check
// App 3901691 on mench.com: API Keys (@APIKeys). A key that opens Mench for a program, for an agent or for a browser, and what is said of it.  What Mench is, in full: https://mench.com/about
'use strict';
/* A key is a link from the list it stands on (@APIKeys, @BrowserConnections) to the member whose it is. Its number is a fingerprint, by which it is found when it is sent. Mench never holds the key itself. Whatever else is
   said of it is a link of its own, from what is said to the same member, its number the link the key is, and a key that is revoked takes all of it along:

     name      @KeyName         what its member calls it
     may       @KeyMay          what it may do, by the entity that says so: one of @APIScopes
     ends      @KeyEnds         its last four characters, to tell it from another
     address   @KeyAddress      the only address it opens, where an agent signed in for it (7694841.oauth.js)
     back      @KeyReturnsTo    where that agent sent its member back to, by which Mench tells whose it is (@AgentReturns)
     signs     @KeySigns        the open half of what a connected browser signs its questions with (7722704.js)
     day       @KeyLastUsed     the day it was last used, which the privacy policy says is kept (#PrivacyWhatWeKeep)

   All of them stand under @PrivateValues: nobody else is shown what they say. The value of the key's own link is a digest of the key together with what it opens (SEALED), which opens nothing by itself: so a key of which
   somebody changed one of those by hand opens nothing any more. */
const crypto = require('crypto'), mench = require('../interactions'), born = require('../born'), together = require('../together'), siteKey = require('../sitekey'), { INCLUDE } = require('../ids');
const { SCOPES } = require('./3901682');
const N = Number, SAID = { name: 'KeyName', may: 'KeyMay', ends: 'KeyEnds', address: 'KeyAddress', back: 'KeyReturnsTo', signs: 'KeySigns', day: 'KeyLastUsed' };
/** @typedef {{ name?: string, may?: string, ends?: string, address?: string, back?: string, signs?: string, day?: string }} Said */
const SEALED = /** @type {const} */ (['may', 'address', 'back', 'signs']), sha = (/** @type {string} */ s) => crypto.createHash('sha256').update(s).digest('hex');
/** what a key is remembered and found by @param {string} token */
const digestOf = token => sha(String(token));
/** what its link says: the key, and what it opens @param {string} token @param {Said} says */
const sealOf = (token, says) => sha([token, ...SEALED.map(k => says[k] || '')].join('\n'));
const same = (/** @type {string} */ a, /** @type {string} */ b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
/** where each stands, and the entity of what a key may do; one Mench does not hold is not said @param {Mench.Query} q */
async function known(q) {
  const at = await born.idsOf(q, [...Object.values(SAID), ...SCOPES.map(s => s[1])]), of = (/** @type {string} */ h) => N(at[h.toLowerCase()]) || 0;
  return { lists: new Map(Object.entries(SAID).map(([k, h]) => /** @type {[string, number]} */ ([k, of(h)])).filter(x => x[1])), may: new Map(SCOPES.map(([k, h]) => /** @type {[string, number]} */ ([k, of(h)])).filter(x => x[1])) };
}
/** Can a key be made here? Not before Mench holds all that is said of one @param {Mench.Query} q */
const ready = async q => { const { lists, may } = await known(q); return lists.size === Object.keys(SAID).length && may.size === SCOPES.length; };
/** What is said of the keys of a member: Map(a key's link → what is said of it) @param {Mench.Query} q @param {any} member @param {any} [key] of one alone @returns {Promise<Map<string, Said>>} */
async function said(q, member, key) {
  const { lists, may } = await known(q), is = new Map([...lists].map(([k, id]) => [id, k])), can = new Map([...may].map(([k, id]) => ['@' + id, k])), out = new Map(); if (!is.size) return out;
  for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: [...is.keys()], entity_out: member, num: key === undefined ? mench.SOME : key, alone: true }, 'l.entity_in, l.num, l.value', 'l.id')) {
    const k = is.get(N(l.entity_in)), of = out.get(String(l.num)) || {}, v = String(l.value || ''); of[k] = k === 'may' ? can.get(v) || '' : v; out.set(String(l.num), of); }
  return out;
}
const facts = (/** @type {any} */ { lists, may }, /** @type {any} */ member, /** @type {any} */ key, /** @type {Record<string, any>} */ says) => Object.entries(says).filter(([k, v]) => lists.has(k) && v).map(([k, v]) => ({ type: INCLUDE, entity_in: lists.get(k), entity_out: member, num: N(key), value: k === 'may' ? '@' + may.get(v) : String(v) }));
/** Something said of a key, from now on. Gives how many interactions that took: none where it was said already @param {Mench.Query} q @param {any} site @param {any} member @param {any} key @param {Said} says */
const say = async (q, site, member, key, says) => mench.facts(q, site, member, facts(await known(q), member, key, says), { num: true });
/** A new key of a member, on this list, with what is said of it, all of it or none. `open`: what it begins with @param {any} pool @param {{ site: any, member: any, list: any, keys: any, open: string, says: Said }} key @returns {Promise<{ token: string, id: number }>} */
async function make(pool, { site, member, list, keys, open, says }) {
  const token = open + crypto.randomBytes(32).toString('base64url');
  const id = await together(pool, async run => { const made = await mench.write(run, site, member, INCLUDE, { entity_in: list, entity_out: member, num: siteKey.blind(keys, list, digestOf(token)), value: sealOf(token, says) }); await mench.writeAll(run, site, member, facts(await known(run), member, made, { ...says, ends: token.slice(-4) })); return made; });
  return { token, id };
}
/** Whose this key is, with what is said of it, or null @param {Mench.Query} q @param {any} list @param {any} keys @param {string} token @returns {Promise<{ id: number, member: number, says: Said } | null>} */
async function whose(q, list, keys, token) {
  for (const r of list ? await mench.links(q, { entity_in: list, num: siteKey.blind(keys, list, digestOf(token)), entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.id, l.entity_out AS member, l.value', 'l.id', 8) : []) {
    const says = (await said(q, r.member, r.id)).get(String(r.id)) || {}; if (same(String(r.value || ''), sealOf(token, says))) return { id: N(r.id), member: N(r.member), says }; }
  return null;
}
/** The keys of a member on this list, the newest first: [{ id, time, says }] @param {Mench.Query} q @param {any} list @param {any} member @param {number} [most] */
async function held(q, list, member, most = 50) {
  const rows = list ? await mench.links(q, { with: { c: 'id' }, entity_in: list, entity_out: member, entity_type: INCLUDE, alone: true }, 'l.id, c.time', 'l.id DESC', most) : [], of = rows.length ? await said(q, member) : new Map();
  return rows.map(r => ({ id: String(r.id), time: r.time, says: /** @type {Said} */ (of.get(String(r.id)) || {}) }));
}
/** A key revoked, with all that is said of it; its link, or 0 where it is none of theirs @param {any} pool @param {Mench.Query} q @param {{ site: any, member: any, list: any, id: any }} key @returns {Promise<number>} */
async function drop(pool, q, { site, member, list, id }) {
  const [l] = list && /^\d{1,18}$/.test(String(id)) ? await mench.links(q, { id: String(id), entity_in: list, entity_out: member, entity_type: INCLUDE, alone: true }, 'id') : []; if (!l) return 0;
  await together(pool, async run => { const { lists } = await known(run), its = lists.size ? await mench.links(run, { entity_type: INCLUDE, entity_in: [...lists.values()], entity_out: member, num: l.id, alone: true }, 'id') : []; await mench.takeBack(run, site, member, [l.id, ...its.map(x => x.id)]); });
  return N(l.id);
}
module.exports = { SAID, digestOf, ready, said, say, make, whose, held, drop };
