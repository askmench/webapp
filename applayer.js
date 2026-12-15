// @ts-check
// The app layer (Shervin, 12 December 2026): "Apps are used for everything on Mench. Every single view that loads needs
// to be an app ... any transaction that gets logged on the Menchain could also be mapped to a specific app that
// triggered that transaction or initiated it. For example, loops, which represent cron jobs, might be the app that
// initiates certain transactions every time it runs a loop."
//
// Three things live here, and nothing else in the code has to think about them:
//
//   1. The app in hand: which app the work now running belongs to. A request names it (the page or the window in front
//      of its member, said by the site's own page), a job with no page behind it is started as one (Loops, Connectors,
//      Genie Billing, the API), and everything either starts, awaited or not, stays that app's until it ends. An answer
//      an AI writes to a post is the doing of the app the post was written in; what a loop asks is the doing of Loops.
//      Kept with AsyncLocalStorage, so no function passes it to the next.
//
//   2. The stamp: every `mench.append(...)` the server sends to the database goes out as `mench.append_via(<app>, ...)`
//      (db/schema.sql), so each chain says the app it was written through. No writer has to remember to say it and none
//      can forget: it is done where statements leave for the database (track), whatever module wrote them. With no app in
//      hand, a statement goes out as it was written and its chains carry 0: the server's own start (the registry, the
//      words of the site) is the one place that happens.
//
//   3. The directory: the users placed under @apps, and @apps itself (the app that lists them), found by the handle
//      each was born with or the one it has today. Read again when the ledger moves.
//
// The app says where a chain came from. It is never a reason to refuse one, and it opens nothing: what a member may do
// is decided as it always was, by who they are. A page can say any app it likes; one that is not an app counts as none.
'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');

const N = Number;
const hand = new AsyncLocalStorage();
let on = false;                                             // the ledger takes mench.append_via (db/app.js): until it does, nothing is stamped

/* ---------- 1. the app in hand ---------- */
const idOf = app => { const id = N(app); return Number.isSafeInteger(id) && id > 0 ? id : 0; };
// run `work` as the doing of one app; everything it starts is that app's too
const as = (app, work) => hand.run({ app: idOf(app) }, work);
// the rest of what is running now (a request, once it is known which app it came from) is that app's
const enter = app => hand.enterWith({ app: idOf(app) });
const now = () => { const s = hand.getStore(); return s ? s.app : 0; };

/* ---------- 2. the stamp ---------- */
const CALL = /\bmench\.append\s*\(/g;
// a statement as it leaves: each append in it names the app. One that already goes through append_via is left as it is.
function stamp(text, app) {
  const id = idOf(app);
  return id && typeof text === 'string' && text.includes('mench.append') ? text.replace(CALL, 'mench.append_via(' + id + ', ') : text;
}
const MARK = Symbol('mench.app');
function through(target) {                                  // a pool, or a connection taken from one
  if (!target || target[MARK]) return target;
  const send = target.query.bind(target);
  target.query = (text, ...rest) => {
    const app = on ? now() : 0;
    if (app) {
      if (typeof text === 'string') text = stamp(text, app);
      else if (text && typeof text.text === 'string' && Object.getPrototypeOf(text) === Object.prototype) text = { ...text, text: stamp(text.text, app) };
    }
    return send(text, ...rest);
  };
  target[MARK] = true;
  return target;
}
// Every statement this pool sends, itself or through a connection taken from it, carries the app in hand.
function track(pool) {
  through(pool);
  const connect = pool.connect.bind(pool);
  pool.connect = (...given) => given.length ? connect(...given) : connect().then(through);      // (with a callback: the pool's own use, whose statement was stamped on its way in)
  return pool;
}

/* ---------- 3. the directory ---------- */
// { q, home, include, key }: how to ask the ledger, the id of @apps, the type that places a user under another, and
// what says the ledger has moved (the pulse)
function directory({ q, home, include, key }) {
  let memo = { key: null, born: new Map(), handle: new Map(), ids: new Set(), list: [] }, busy = null;
  const BORN = `lower(substr(split_part((SELECT bc.value FROM mench.chains bc WHERE bc.id = u.id), E'\\n', 1), 2))`;
  async function read() {
    const k = await key();
    if (memo.key === k) return memo;
    if (!busy) busy = (async () => {
      try {
        const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, ${BORN} AS born FROM mench.users u
          WHERE u.id = $1 OR EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = u.id AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL) ORDER BY u.id`, [home, include]);
        const list = rows.map(r => ({ id: N(r.id), handle: r.handle, name: r.name, born: r.born || '' }));
        memo = { key: k, born: new Map(list.filter(a => a.born).map(a => [a.born, a.id])), handle: new Map(list.map(a => [a.handle.toLowerCase(), a.id])), ids: new Set(list.map(a => a.id)), list };
      } catch (e) { /* the ledger did not answer: what was read before stands */ }
      busy = null;
      return memo;
    })();
    return busy;
  }
  // An app by a name, or by its id: its id, or 0 when that is not an app. The code names an app by the handle it was born
  // with (a renamed app is still found), so that is looked at first; an address names it by the handle it has today
  // (`address`: that one first), since a handle given up by one app can since have been taken by another.
  async function find(name, address = false) {
    const d = await read(), s = String(name ?? '').trim().replace(/^@/, '').toLowerCase();
    if (!s) return 0;
    if (/^\d{1,18}$/.test(s)) return d.ids.has(N(s)) ? N(s) : 0;
    return (address ? d.handle.get(s) || d.born.get(s) : d.born.get(s) || d.handle.get(s)) || 0;
  }
  // The app a request came from. What the page says first (the app in front: a window over a page is the window's).
  // Failing that, the page it was sent from: an app's address is its handle, a profile's starts with @, any other is a
  // post's hashtag, and the home page has none. `named`: what those three are called, by the handles they were born with.
  async function ofRequest(req, named = {}) {
    const said = await find(String(req.headers['x-mench-app'] || '').slice(0, 120));
    if (said || !req.headers.referer) return said;
    let path = '';
    try { path = decodeURIComponent(new URL(String(req.headers.referer), 'http://x').pathname); } catch (e) { return 0; }
    const first = path.replace(/^\/+/, '').split('/')[0];
    if (!first) return find(named.home || 'home');
    if (first[0] === '@') return find(named.profile || 'profile');
    return (await find(first, true)) || find(named.post || 'post');
  }
  return { read, find, ofRequest, forget: () => { memo.key = null; } };
}

module.exports = { as, enter, now, stamp, track, through, directory, ready: yes => { on = yes !== false; }, isReady: () => on };
