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
                words     words, in Markdown, `quiet` where they are said beside something. In these, and in what is said and written anywhere here, an address that begins with / is one of the site: /@Handle of an entity, /Hashtag of an intent
                says      a message: way ('in', 'out', or 'note' for what happened), who, when, words, photos [address]
                yesno     something that waits for a yes or a no of whoever reads it, by its `title`, `about` and `more`: { of: the number of the intent that asks, under: that of the intent it stands under, said: 'yes' or 'no', words: theirs with it }
                card      an intent, by its title: who wrote it, with `face` and `when`, its `text`, photos and films [address], `press`: { of: its number, likes, saves, liked, saved }, at, and `whole` on the page of its own
                asks      a field of a form, by the name its answer is sent under: kind ('text', 'number', 'count', 'email', 'phone', 'date', 'one', 'some', 'yes'), title, about, need, value, choices [{ id, title, about, cover }]
                does      something that can be done: { name, to: the address of the site it is sent to, with: what is sent, main, tone, sure: asked before it is, then: 'back' or a page to go to once it is done; or at: a page it opens instead,
                          which is told what was filled in where it `carries` that }. What was filled in on the page goes with it under the names of its fields, those with a dot one inside the other: values.name
     `at`     leads to another page, or to what the phone draws itself: 'task/Hashtag', 'chat/@Ana', 'form/the number of an app/the number of the first intent of a form', 'web/address'
     slides   in place of lines: intents that fill the screen one after another, each as a `card` is, with `walk` where it leads on (44172.onphone.js). walk: one of these trees whole: { root, steps, done }
     chat     its lines are a conversation: the page opens at its end, and `write` stands under it: { to: the number of the intent an answer goes to, or who: the number of whom the words are for, text: what is there to begin with, about: how
              it goes out, by: what wrote that, names: what every word written there names besides, [{ entity_in }, { intent_out }] }. Words written there wait on the phone without a signal, as anything else done on it. `thread` is the number the conversation is known by, `done` whether it waits for nobody, `leads` what it is about, `before` the page of what
              was said earlier, and `why` why nothing can be written there

   What Mench is, in full: https://mench.com/about */
const crypto = require('crypto');
const Sx = require('../say');
const Mench = require('../engine/mench');
const { Messages, Search } = require('../ids').WORDS, N = Number, DAY_PLAN = 11663436, INTENT = 5736771, ENTITY = 5736774, SLIDE = 44172, YES_OR_NO = 7756197;
const PARTS = { [Messages]: () => require('./3541686.onphone'), 3900252: () => require('./3900252.onphone'), 7929284: () => require('./7929284.onphone'), 7687070: () => require('./7687070.onphone'), 7970729: () => require('./7970729.onphone'), 7704294: () => require('./7704294.onphone'),
  3900264: () => require('./3900264.onphone'), 3900242: () => require('./3900242.onphone'), 7930776: () => require('./7930776.onphone'), 5699101: () => require('./5699101.onphone'), [DAY_PLAN]: () => require('./11663436.onphone'),
  [INTENT]: () => require('./5736771.onphone'), [ENTITY]: () => require('./5736774.onphone'), [SLIDE]: () => require('./44172.onphone'), 3897349: () => require('./3897349.onphone'), [Search]: () => require('./7256.onphone'), 44349: () => require('./44349.onphone'), [YES_OR_NO]: () => require('./7756197.onphone') };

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

/** the words of an intent without the lines that only name somebody or something @param {any} text */
const plain = text => String(text || '').split('\n').filter(l => !/^\s*[+\-!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_.]+\s*$/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
/** the same as they are read on a phone: every reference in them that names something there is leads to its page, by an address of the site, as on the site itself (#LetEveryHandleLeadToItsEntity). What stands in code is left as it is
    @param {any} text @param {string[]} [known] the names that are known, as the site says them with an intent */
const withLinks = (text, known) => { const has = new Set((known || []).map(k => String(k).split(' ')[0].toLowerCase())); return Mench.tokenize(plain(text)).map((/** @type {any} */ l) => (l.code ? l.raw : l.segs.map((/** @type {any} */ s) => (!s.ref ? s.text : has.has((s.sign + s.name).toLowerCase()) ? '[' + s.prefix + s.sign + s.name + '](/' + (s.sign === '@' ? '@' : '') + s.name + ')' : s.prefix + s.sign + s.name)).join(''))).join('\n'); };
/** an intent as the site tells it, as a line @param {any} c @param {any} p @param {any} [on] what its reader liked and saved */
function card(c, p, on) {
  const files = (p.files || []).filter((/** @type {any} */ f) => f.url), id = N(p.id);
  return { card: p.title || '', who: p.author && p.author.name || undefined, face: p.author && p.author.cover || undefined, when: c.ago(p.time), text: p.closed ? Sx('SayPrivate', "Private") : withLinks(p.text, p.known) || undefined, photos: files.filter((/** @type {any} */ f) => !['video', 'audio', 'document'].includes(f.kind)).map((/** @type {any} */ f) => f.url), films: files.filter((/** @type {any} */ f) => f.kind === 'video').map((/** @type {any} */ f) => f.url),
    press: on && p.counts ? { of: id, likes: N(p.counts.likes) || 0, saves: N(p.counts.saves) || 0, liked: on.liked.has(id) || undefined, saved: on.saved.has(id) || undefined } : undefined, at: address(INTENT, { intent: p.hashtag }) };
}

/* read(path, site, me, args, from)   what the address of the site answers that somebody, who asks from there, as GET /api/<path> does: an object, { error } where it does not.  menu(list)  what stands in a list on Mench: [{ key, name, cover, about }].  called(handle born with)  an entity as it is called: { name, cover, id }.  numberOf(hashtag)  the number of an intent, numbersOf(hashtags)  those of several: Map(hashtag → number).  more: what a page needs beside these, by the app that gives it: inventory(me), lead(site, body, from), what the chats with AI models are made of (3541686.onphone.js, asks), what a reader liked and saved (44172.onphone.js, asks), the apps whose page is said on Mench (7938657.onphone.js, asks), and what waits for a yes or a no (7756197.onphone.js, asks).  pub: publish.js */
module.exports = ({ read, menu, called, numberOf, numbersOf, pub, more = {}, log = () => {} }) => {
  const mark = (/** @type {any} */ page) => crypto.createHash('sha1').update(JSON.stringify(page)).digest('base64url').slice(0, 12);
  /** One page, for whoever asks: nobody signed in is shown the pages that need no account @param {any} site @param {any} me @param {string} at @param {any} say */
  async function page(site, me, at, say, from = '') {
    const [id, asked = ''] = String(at || '').slice(0, 600).split('?'), a = Object.fromEntries(new URLSearchParams(asked)), part = PARTS[id] ? PARTS[id]() : more.said && more.said(N(id)) ? require('./7938657.onphone') : null; if (!part || (!me && !part.anybody)) return { no: me ? Sx('SayNoSuchAddress', "No such address") : Sx('SaySignInFirst', "Sign in first") };
    const c = { id: N(id), site, me, a, from, more, ...say, to: address, plain, words: withLinks, here: (/** @type {any} */ on) => address(id, on), menu, called, numberOf, numbersOf, read: (/** @type {string} */ path, args = {}) => read(path, site, me, args, from),
      /** intents as lines, each with what its reader liked and saved @param {any[]} list */
      cards: async list => { const on = me && list.length ? await more.pressed(me, list.map(p => N(p.id))) : null; return list.map(p => card(c, p, on)); },
      /** the line that asks the agent of the site about what a page is of, "@Loft5": nothing where it answers them nothing here @param {string} about */
      asks: async about => { const g = await more.agent(site, me).catch(() => null); return g && { title: Sx('SayAskAboutThis1fh2', "Ask {} about this", g.name), cover: g.cover || undefined, at: address(Messages, { with: g.handle, about }) }; },
      /** the page to show in place of one whose app did not answer, or is still reading; null where it did @param {any} r @param {string} [title] */
      not: (r, title = '') => (r && r.signin ? { title, no: Sx('SaySignInFirst', "Sign in first") } : !r ? { title, no: Sx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") } : r.loading || r.preparing || (r.late && !r.ok) ? { title, rows: [{ words: Sx('SayStillBeingRead6f4u', "Still being read…"), quiet: true }], wait: 4 } : r.error || r.ok === false ? { title, no: r.error || Sx('SayNotFound', "Not found") } : null) };
    try { return await (me ? part : part.anybody)(c); } catch (e) { if (e instanceof pub.Say || e instanceof pub.Refuse) return { no: e.message }; throw e; }
  }
  /** POST /api/phone/page @param {any} site @param {any} me @param {any} body */
  async function pages(site, me, body = {}, from = '') {
    if (me && (me.viaKey || me.viaLoop)) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const asked = (Array.isArray(body.pages) ? body.pages : []).filter((/** @type {any} */ x) => Array.isArray(x) && typeof x[0] === 'string').slice(0, 24), say = speaks(body.lang, body.tz), out = /** @type {Record<string, any>} */ ({});
    for (let i = 0; i < asked.length; i += 4) await Promise.all(asked.slice(i, i + 4).map(async ([at, had]) => { const p = await page(site, me, at, say, from).catch(e => { log('[phone] the page ' + String(at).split('?')[0] + ' was not made: ' + String((e && e.message) || e).slice(0, 200)); return { no: Sx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") }; }), m = mark(p); out[at] = had && had === m ? { same: true } : { ...p, mark: m }; }));
    return { ok: true, pages: out };
  }
  /** What stands beside the parts a phone draws itself, by the number of the app: what waits for a yes or a no (`asks`: the app it stands beside), the day's homes in their order beside Tasks (`plan`: { app, days, mark }, for whoever has a task at a home), beside the team in Messages the conversations with guests (`waits`: how many wait, and each with a mark of how it
      stands) and the chats with AI models, which are the one with the agent of the site where there is no other. That agent can be asked from a task too (`agent`). `holds`: the pages that are read ahead, and with `walks` the trees somebody saved. In an address {today} is the day it is on the phone @param {any} site @param {any} me @param {any} has */
  async function beside(site, me, { chats, waits, plan, walks, asks }) {
    const r = chats ? await more.stand(site, me).catch((/** @type {any} */ e) => { log('[phone] the chats with AI models were not read: ' + String((e && e.message) || e).slice(0, 200)); return null; }) : null, g = r && r.agent, to = g && address(Messages, { with: g.handle }), q$ = asks && more.unsaid ? await more.unsaid(me).catch((/** @type {any} */ e) => { log('[phone] what waits for a yes or a no was not read: ' + String((e && e.message) || e).slice(0, 200)); return null; }) : null, [guests, ai, days, yn] = await Promise.all([waits && called('Guests'), r && r.others && called('MessagesWithAI'), plan && called('DayPlan'), q$ && called('YesOrNo')]), kept = walks ? await more.kept(me) : [];
    const all = [...(waits ? [{ name: guests.name, at: address(Messages), n: waits.n || undefined }] : []), ...(r && r.others ? [{ name: ai.name, at: address(Messages, { ai: 1 }), n: r.n || undefined }] : g ? [{ name: g.name, at: to, n: r.n || undefined }] : [])];
    const own = { ...(all.length ? { [Messages]: all } : {}) }, put = (/** @type {any} */ app, /** @type {any} */ x) => { own[app] = [...(own[app] || []), x]; }; if (plan && days.name) put(plan.app, { name: days.name, at: DAY_PLAN + '?day={today}' }); if (q$ && yn.name) put(asks, { name: yn.name, at: address(YES_OR_NO), n: q$.n || undefined });
    return { also: own, agent: g ? { name: g.name, cover: g.cover || undefined, at: to } : undefined,
      holds: [...(q$ ? [[address(YES_OR_NO), q$.mark]] : []), ...(plan ? plan.days.map((/** @type {string} */ d) => [address(DAY_PLAN, { day: d }), plan.mark]) : []), ...(waits ? waits.holds.map((/** @type {any[]} */ [tag, how]) => [address(Messages, { thread: tag }), how]) : []), ...(g ? [[to, r.mark]] : []), ...kept.map((/** @type {any[]} */ [tag, how]) => [address(SLIDE, { walk: tag }), how])] };
  }
  /** the apps of a menu that need no account, where the first of them needs none: whoever has not signed in may look around in these @param {any[]} menu */
  const open = menu => { const free = menu.filter(a => PARTS[a.id] ? !!PARTS[a.id]().anybody && !PARTS[a.id]().doors : !!(more.said && more.said(a.id))); return free.length && free[0] === menu[0] ? free : []; };
  /** what somebody who has not signed in is offered: the pages of a site that need no account @param {any} site */
  const doors = site => require('./5699101.onphone').doors((/** @type {string} */ k) => read('leadpage', site, null, { of: k }));
  return { pages, page, doors, beside, open, has: (/** @type {any} */ id) => !!PARTS[id] || !!(more.said && more.said(N(id))) };
};
Object.assign(module.exports, { PARTS, speaks, address, plain, words: withLinks, card, INTENT, ENTITY, SLIDE });
