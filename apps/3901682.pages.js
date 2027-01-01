// App 3901682 on mench.com: API (@API). The pages a phone app shows of the apps it has no part of its own for. What Mench is, in full: https://mench.com/about
'use strict';
/* Tasks, the forms of Reports and the chats between people are parts a phone app draws out of the copy of Mench it holds (3901682.phone.js). Every other app in the App Menu is a page: a list of lines this server makes of what the
   app answers the site's own pages, for whoever asks and with their rights, and the phone draws in its own way. So an app is shown on a phone by the file `apps/<its number>.onphone.js`, and the phone apps know none of them.

     POST /api/phone/page { pages: [[address, mark], …], lang, tz }  →  { pages: { address: the page, or { same: true } where its mark is the one the phone has } }

   An address is the number of the app, and what its page is opened on: "3900252?tab=ratings". Days, hours and sums are said as the phone says them (`lang`, `tz`).
   A phone keeps the pages it was given, and shows them again without a signal. Which it reads ahead is said with everything else it holds (`holds`).

     a page   { title, about, tabs: [{ name, at, on, n }], find: the address what is typed goes behind, typed, rows: [line], next: the address of the lines after these, does: [what can be done, under the page], write, wait: it is not
                read yet, and is asked for again after so many seconds, no: why there is no page }
     a line   has one of these. What only some have: `when` beside its title, `puts` the words a press puts into the box the page is written in:
                head      what stands over the lines after it, with how many they are (`n`)
                title     a line: about, more (under it), value (at its end), cover, round, at (what a press opens), fresh (not seen yet), tone ('red', 'green', 'orange', 'muted'). Of a conversation `thread` and `done` besides, as on its page
                numbers   a few numbers side by side: [{ name, value, about, at, tone }]
                bars      a few parts of a whole: [{ name, value, part: 0 to 1, about, at, tone }]
                words     words, in Markdown, `quiet` where they are said beside something
                says      a message: way ('in', 'out', or 'note' for what happened), who, when, words, photos [address]
                asks      a field of a form, by the name its answer is sent under: kind ('text', 'number', 'count', 'email', 'phone', 'date', 'one', 'some', 'yes'), title, about, need, value, choices [{ id, title, about, cover }]
                does      something that can be done: { name, to: the address of the site it is sent to, with: what is sent, main, tone, sure: asked before it is, then: 'back' or a page to go to once it is done; or at: a page it opens instead,
                          which is told what was filled in where it `carries` that }. What was filled in on the page goes with it under the names of its fields, those with a dot one inside the other: values.name
     `at`     leads to another page, or to what the phone draws itself: 'task/Hashtag', 'chat/@Ana', 'web/address'
     chat     its lines are a conversation: the page opens at its end, and `write` stands under it: { to: the number of the intent an answer goes to, text: what is there to begin with, about: how it goes out, by: what wrote that }. Words
              written there wait on the phone without a signal, as anything else done on it. `thread` is the number the conversation is known by, `done` whether it waits for nobody, `leads` what it is about, `before` the page of what
              was said earlier, and `why` why nothing can be written there

   What Mench is, in full: https://mench.com/about */
const crypto = require('crypto');
const Sx = require('../say');
const { Messages } = require('../ids').WORDS, N = Number;
const PARTS = { [Messages]: () => require('./3541686.onphone'), 3900252: () => require('./3900252.onphone'), 7929284: () => require('./7929284.onphone'), 7687070: () => require('./7687070.onphone'), 7970729: () => require('./7970729.onphone'), 7704294: () => require('./7704294.onphone'),
  3900264: () => require('./3900264.onphone'), 3900242: () => require('./3900242.onphone'), 7930776: () => require('./7930776.onphone'), 5699101: () => require('./5699101.onphone') };

/** Days, hours, sums and numbers as a phone says them @param {any} [lang] @param {any} [tz] */
function speaks(lang, tz) {
  const fits = (/** @type {() => any} */ f, /** @type {any} */ or) => { try { return f(); } catch (e) { return or; } }, l = fits(() => Intl.getCanonicalLocales(String(lang || 'en'))[0], 'en') || 'en', z = fits(() => new Intl.DateTimeFormat('en', { timeZone: String(tz || 'UTC') }).resolvedOptions().timeZone, 'UTC');
  const by = (/** @type {any} */ o, zone = 'UTC') => new Intl.DateTimeFormat(l, { timeZone: zone, ...o }), noon = (/** @type {any} */ d) => new Date(String(d).slice(0, 10) + 'T12:00:00Z'), today = (at = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: z }).format(at), year = today().slice(0, 4);
  const day = (/** @type {any} */ d, long = false) => { if (!d) return ''; const at = noon(d); return isNaN(+at) ? String(d) : by({ weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', ...(String(d).slice(0, 4) === year ? {} : { year: 'numeric' }) }).format(at); };
  const n = (/** @type {any} */ v) => (v === null || v === undefined || v === '' ? '–' : N(v).toLocaleString(l)), money = (/** @type {any} */ v, /** @type {any} */ cur) => { const x = N(v) || 0; return fits(() => new Intl.NumberFormat(l, { style: 'currency', currency: String(cur || 'USD').toUpperCase(), maximumFractionDigits: Math.abs(x) >= 1000 || Number.isInteger(x) ? 0 : 2 }).format(x), x + ' ' + cur); };
  return { n, money, day, today, lang: l, tz: z, hour: (/** @type {any} */ h) => (h ? by({ hour: 'numeric', minute: '2-digit' }).format(new Date('2000-01-01T' + String(h).padStart(5, '0') + ':00Z')) : ''), month: (/** @type {any} */ m) => by({ month: 'short', year: 'numeric' }).format(noon(m + '-01')),
    days: (/** @type {any} */ a, /** @type {any} */ b) => (a && b ? fits(() => by({ day: 'numeric', month: 'short', ...(String(b).slice(0, 4) === year ? {} : { year: 'numeric' }) }).formatRange(noon(a), noon(b)), day(a) + ' – ' + day(b)) : day(a || b)),
    ago: (/** @type {any} */ t) => { const at = new Date(t); return !t || isNaN(+at) ? '' : today(at) === today() ? by({ hour: 'numeric', minute: '2-digit' }, z).format(at) : by({ day: 'numeric', month: 'short', ...(today(at).slice(0, 4) === year ? {} : { year: 'numeric' }) }, z).format(at); } };
}
/** an address of a page: the number of its app, and what it is opened on @param {any} id @param {Record<string, any>} [on] */
const address = (id, on = {}) => { const s = new URLSearchParams(Object.entries(on).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false).map(([k, v]) => [k, String(v)])).toString(); return id + (s ? '?' + s : ''); };

/* read(path, site, me, args)   what the address of the site answers that somebody, as GET /api/<path> does: an object, { error } where it does not.  menu(list)  what stands in a list on Mench: [{ key, name, cover, about }].  called(handle born with)  an entity as it is called: { name, cover, id }.  numberOf(hashtag)  the number of an intent, numbersOf(hashtags)  those of several: Map(hashtag → number).  more: what a page needs beside these, by the app that gives it: inventory(me), agent(site), lead(site, body, from).  pub: publish.js */
module.exports = ({ read, menu, called, numberOf, numbersOf, pub, more = {}, log = () => {} }) => {
  const mark = (/** @type {any} */ page) => crypto.createHash('sha1').update(JSON.stringify(page)).digest('base64url').slice(0, 12);
  /** One page, for whoever asks: nobody signed in is shown the pages that need no account @param {any} site @param {any} me @param {string} at @param {any} say */
  async function page(site, me, at, say, from = '') {
    const [id, asked = ''] = String(at || '').slice(0, 600).split('?'), a = Object.fromEntries(new URLSearchParams(asked)), part = PARTS[id] && PARTS[id](); if (!part || (!me && !part.anybody)) return { no: me ? Sx('SayNoSuchAddress', "No such address") : Sx('SaySignInFirst', "Sign in first") };
    const c = { site, me, a, from, more, ...say, to: address, here: (/** @type {any} */ on) => address(id, on), menu, called, numberOf, numbersOf, read: (/** @type {string} */ path, args = {}) => read(path, site, me, args),
      /** the page to show in place of one whose app did not answer, or is still reading; null where it did @param {any} r @param {string} [title] */
      not: (r, title = '') => (!r || r.signin ? { title, no: Sx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") } : r.loading || r.preparing || (r.late && !r.ok) ? { title, rows: [{ words: Sx('SayStillBeingRead6f4u', "Still being read…"), quiet: true }], wait: 4 } : r.error || r.ok === false ? { title, no: r.error || Sx('SayNotFound', "Not found") } : null) };
    try { return await (me ? part : part.anybody)(c); } catch (e) { if (e instanceof pub.Say || e instanceof pub.Refuse) return { no: e.message }; throw e; }
  }
  /** POST /api/phone/page @param {any} site @param {any} me @param {any} body */
  async function pages(site, me, body = {}, from = '') {
    if (me && (me.viaKey || me.viaLoop)) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const asked = (Array.isArray(body.pages) ? body.pages : []).filter((/** @type {any} */ x) => Array.isArray(x) && typeof x[0] === 'string').slice(0, 24), say = speaks(body.lang, body.tz), out = /** @type {Record<string, any>} */ ({});
    for (let i = 0; i < asked.length; i += 4) await Promise.all(asked.slice(i, i + 4).map(async ([at, had]) => { const p = await page(site, me, at, say, from).catch(e => { log('[phone] the page ' + String(at).split('?')[0] + ' was not made: ' + String((e && e.message) || e).slice(0, 200)); return { no: Sx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; }), m = mark(p); out[at] = had && had === m ? { same: true } : { ...p, mark: m }; }));
    return { ok: true, pages: out };
  }
  /** what somebody who has not signed in is offered: the pages of a site that need no account @param {any} site */
  const doors = site => require('./5699101.onphone').doors((/** @type {string} */ k) => read('leadpage', site, null, { of: k }));
  return { pages, page, doors, has: (/** @type {any} */ id) => !!PARTS[id] };
};
Object.assign(module.exports, { PARTS, speaks, address });
