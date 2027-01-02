// @ts-check
// The app layer: every view that loads is an app, and every interaction names the app it was made through. What runs by the
// clock has one too: Loops is the app of all that a loop does.
//
// Three things live here, and nothing else in the code has to think about them:
//
//   1. The app in hand: which app the work now running belongs to. A request names it (the page or the window in front
//      of its member, said by the site's own page), a job with no page behind it is started as one (Loops, Connectors,
//      Genie Billing, the API), and everything either starts, awaited or not, stays that app's until it ends. An answer
//      an AI writes to an intent is the doing of the app the intent was written in; what a loop asks is the doing of Loops.
//      Kept with AsyncLocalStorage, so no function passes it to the next.
//      Some apps act for a member in the member's own browser (@AppsThatActForAMember: Claude Code). What such a request does is all that app's
//      doing, whichever page or window of the site it goes through, until it is answered. A run of a loop it starts is the doing of Loops all the same.
//
//   2. The stamp: every `mench.append(...)` the server sends to the database goes out as `mench.append_via(<app>, ...)`, and every `mench.takedown(...)`
//      as `mench.takedown_via(<app>, ...)` (db/schema.sql), so each interaction says the app it was written through. No writer has to remember to say it and none
//      can forget: it is done where statements leave for the database (track), whatever module wrote them. What no app
//      started is the server's own doing (stands): its start, the words of the site, a timer. So no interaction is without one.
//      What was done before it could be written, on a phone without signal, carries the moment it was done as well
//      (`when`, apps/3901682.phone.js): it leaves as `mench.append_at(<moment>, <app>, ...)`, until that piece of work has ended.
//
//   3. The directory: the entities placed under @apps, and @apps itself (the app that lists them), found by the handle
//      each was born with or the one it has today.
//
// The app says where an interaction came from. It is never a reason to refuse one, and it opens nothing: what a member may do
// is decided as it always was, by who they are. A page can say any app it likes; one that is not an app counts as none.
'use strict';
const mench = require('../interactions');
const { AsyncLocalStorage } = require('node:async_hooks');
const { made } = require('../memory'), { BORN, idOf: bornAs } = require('../born');
const ACTING = 'AppsThatActForAMember';                     // the list of them on Mench

const N = Number;
const hand = new AsyncLocalStorage();

/* ---------- 1. the app in hand ---------- */
const idOf = app => { const id = N(app); return Number.isSafeInteger(id) && id > 0 ? id : 0; };
// The app that stands for what no app started: what the server does by itself, from its start on (@BackgroundView, said once by server.js)
let own = 0;
const stands = app => { own = idOf(app); };
// (`does`: what one piece of work, a request or a job, has written that it has not been told of yet: mine, below)
const LOOSE = { wrote: false }, does = () => (hand.getStore() || {}).does || LOOSE, held = () => (does() === LOOSE ? { wrote: false } : does());
// run `work` as the doing of one app; everything it starts is that app's too. `null`: of none, for what defines the functions a stamp is written into.
// In a request of an app that acts for its member it is that one's, unless `always`
const as = (app, work, always = false) => { const s = hand.getStore(); return hand.run({ app: app === null ? 0 : idOf(app) || own, acting: always || app === null ? undefined : s && s.acting, does: held() }, work); };
// the rest of what is running now (a request, once it is known which app it came from) is that app's. `acts`: that app acts for its member. Gives what ends that: called once the request is answered,
// so that what it left running goes by the app it belongs to
const enter = (app, acts = false) => { const acting = acts && idOf(app) ? { app: idOf(app) } : undefined; hand.enterWith({ app: idOf(app) || own, acting, does: held() }); return () => { if (acting) acting.app = 0; }; };
const now = () => { const s = hand.getStore(); return !s ? own : (s.acting && s.acting.app) || s.app; };
// is the work in hand done by an app that acts for its member, and not by themselves?
const acting = () => { const s = hand.getStore(); return !!(s && s.acting && s.acting.app); };
// run `work` as what was done in an app at a moment that has passed ('2026-12-31T17:00:00.000Z'). What it leaves running after its end is of now, as everything else is
const when = async (at, app, work) => { const then = { app: idOf(app) || own, at: new Date(at).toISOString(), acting: undefined, does: held() }; try { return await hand.run(then, work); } finally { then.at = ''; } };
// the moment of what is being done: that one, or now
const moment = () => { const s = hand.getStore(); return (s && s.at) || new Date().toISOString(); };

/* ---------- 2. the stamp ---------- */
const CALL = /\bmench\.append\s*\(/g, DOWN = /\bmench\.takedown\s*\(/g, written = says => says.includes('mench.append') || says.includes('mench.takedown');
// a statement as it leaves: each append in it names the app, and each takedown. One that already goes through append_via is left as it is.
function stamp(text, app, at = '') {
  const id = idOf(app);
  return (id || at) && typeof text === 'string' && written(text) ? text.replace(CALL, at ? "mench.append_at('" + at + "', " + (id || 'NULL') + ', ' : 'mench.append_via(' + id + ', ').replace(DOWN, 'mench.takedown_via(' + (id || 'NULL') + ', ') : text;
}
const MARK = Symbol('mench.app');
let wrote = () => {}, stood = () => {};                     // told of every statement that is not a reading, as it leaves (memory.js: what a page has read before it writes is read again after), and once it stands (apps/4341.pulse.js: what is new is asked for again)
/** whether the piece of work in hand wrote something since it last asked this: what it reads from memory then has to know of it (memory.js, told) */
const mine = () => { const d = does(), is = d.wrote; d.wrote = false; return is; };
/** whether a statement writes: what reads is a SELECT (or a WITH) that calls none of the functions Mench is written with @param {any} says */
const writes = says => !/^\s*(SELECT|WITH)\b/.test(says) || written(says);
function through(target) {                                  // a pool, or a connection taken from one
  if (!target || target[MARK]) return target;
  const send = target.query.bind(target);
  target.query = (text, ...rest) => {
    const app = now(), at = (hand.getStore() || {}).at, says = typeof text === 'string' ? text : text && text.text || '';
    const change = writes(says), d = does(); if (change) wrote();
    if (app || at) {
      if (typeof text === 'string') text = stamp(text, app, at);
      else if (text && typeof text.text === 'string' && Object.getPrototypeOf(text) === Object.prototype) text = { ...text, text: stamp(text.text, app, at) };
    }
    const sent = send(text, ...rest); if (change && sent && typeof sent.then === 'function') sent.then(() => { d.wrote = true; stood(); }, () => {});
    return sent;
  };
  target[MARK] = true;
  return target;
}
// Every statement this pool sends, itself or through a connection taken from it, carries the app in hand.
function track(pool, told) {
  if (told) ({ wrote = wrote, stood = stood } = told);
  through(pool);
  const connect = pool.connect.bind(pool);
  pool.connect = (...given) => given.length ? connect(...given) : connect().then(through);      // (with a callback: the pool's own use, whose statement was stamped on its way in)
  return pool;
}

/* ---------- 3. the directory ---------- */
// { q, home, include }: how to ask Mench, the id of @apps, and the type that places an entity under another
function directory({ q, home, include }) {
  const read = () => made('the apps, by name', async () => {
    const rows = await mench.entities(q, { if: '(u.id = :home OR EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = :home AND l.entity_out = u.id AND l.entity_type = :include AND l.intent_in IS NULL AND l.intent_out IS NULL))', given: { home, include } }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, ${BORN('u')} AS born`, 'u.id');
    const list = rows.map(r => ({ id: N(r.id), handle: r.handle, name: r.name, born: r.born || '' })), act = await bornAs(q, ACTING);
    const its = act ? await mench.links(q, { entity_in: act, entity_type: include, alone: true }, 'l.entity_out AS id, l.value') : [], acts = new Set(its.map(r => N(r.id))), browsers = its.map(r => String(r.value || '').trim()).filter(Boolean);
    return { acts, browsers, born: new Map(list.filter(a => a.born).map(a => [a.born, a.id])), handle: new Map(list.map(a => [a.handle.toLowerCase(), a.id])), ids: new Set(list.map(a => a.id)), list };
  });
  // An app by a name, or by its id: its id, or 0 when that is not an app. The code names an app by the handle it was born
  // with (a renamed app is still found), so that is looked at first; an address names it by the handle it has today
  // (`address`: that one first), since a handle given up by one app can since have been taken by another.
  async function find(name, address = false) {
    const d = await read(), s = String(name ?? '').trim().replace(/^@/, '').toLowerCase();
    if (!s) return 0;
    if (/^\d{1,18}$/.test(s)) return d.ids.has(N(s)) ? N(s) : 0;
    return (address ? d.handle.get(s) || d.born.get(s) : d.born.get(s) || d.handle.get(s)) || 0;
  }
  // whether an app acts for its member: all that a request of it does is its doing
  const acts = async app => (await read()).acts.has(N(app));
  // whether this is the browser such an app looks at pages with, which says so with every request ('Claude/20.1 Chrome/156'): the link that places the app in the list says how it calls itself. What is opened there was looked at by nobody
  const looks = async agent => { const says = ' ' + String(agent || ''); return says.length > 1 && (await read()).browsers.some(b => says.includes(' ' + b + '/')); };
  // The app a request came from. What the page says first (the app in front: a window over a page is the window's).
  // Failing that, the page it was sent from: an app's address is its handle, a profile's starts with @, any other is an
  // intent's hashtag, and the home page has none. `named`: what those three are called, by the handles they were born with.
  async function ofRequest(req, named = {}) {
    const said = await find(String(req.headers['x-mench-app'] || '').slice(0, 120));
    if (said || !req.headers.referer) return said;
    let path = '';
    try { path = decodeURIComponent(new URL(String(req.headers.referer), 'http://x').pathname); } catch (e) { return 0; }
    const first = path.replace(/^\/+/, '').split('/')[0];
    if (!first) return find(named.home || 'home');
    if (first[0] === '@') return find(named.profile || 'profile');
    return (await find(first, true)) || find(named.intent || 'post');
  }
  return { read, find, acts, looks, ofRequest };
}

module.exports = { as, enter, now, acting, when, moment, mine, stands, stamp, track, through, writes, directory };
