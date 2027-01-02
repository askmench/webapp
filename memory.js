// @ts-check
// https://mench.com/@4341 Interactions
// Memory: what the server has read of Mench, kept, so that nothing is asked of the database twice, and let go of the moment
// Mench changes. What Mench is, in full: https://mench.com/about
'use strict';
/* kept(sql, args)     answers a question about entities and the links between two entities (what one is called, what stands
                         under it) from memory: the first who asks waits for the database, everybody after is answered at once
     kept.made(key, f)   the same for something made of what Mench holds (the menus, the words of the site, what a member
                         paid today): f is run once, and again only when something it was made of has changed
     kept.page(work)     while one page is put together, what it has asked the database once (kept.once) it does not ask
                         again: the parts of a page need the same few things, and each asks for itself

   Nothing here goes by the clock. Before anything kept is handed out, what was written since is told (`told`: apps/4341.pulse.js, asked once a second at the
   most, and at once by whoever wrote something themselves), and drops what it touches. What was dropped is read anew for the first who asks, and whoever comes
   meanwhile waits for that answer: what it said before is handed to nobody any more, or somebody who may no longer do something could for as long as that is kept. What drops which:

     an answer about entities      where an entity it holds, or asked for, was written, or a link of the list it asked for was made or taken back. What is renamed, placed or
                                   put in another order on the site shows at once, and an import that writes a thousand entities drops nothing it has no part in
     something made of these       where one of its answers was dropped and says something else now
     something made of intents     where anything at all was written. An intent, or a link with an intent in it, is asked of the database each time such a thing is made, and
                                   whether an interaction changes what it says cannot be told from the question. What says how it follows, with any of these, is such a
                                   thing, and nothing it asks is kept beside it:
                                   `of`: what it is about, as numbers of entities and intents, or f(what was made) that gives them (null: anything). Then only an interaction that one of these wrote,
                                   that names one of these or is about an intent one of them wrote drops it, and one that names what its questions asked for by number or were answered with (who wrote
                                   that does not matter: the owner's own number is in many an answer)
                                   `not`: what its questions ask for by number, and whose every doing it does not follow: a connection, which writes all that it brings in
                                   `behind`: what takes long to make is handed out as it was while it is made anew, which is begun no sooner than twenty times as long after the last as that one took
                                   `long`: that, and what `of` says, holds only where it took longer than LONG milliseconds. What was made more quickly is dropped by anything that is written, and
                                   whoever asks waits for it: how many a list holds, which is a thousandth of a second here and seconds there
                                   `lasts`: what the clock itself changes (what was paid in the last day, a snooze that ends) is made again once it is this old, in milliseconds, or f(what was made)
                                   `seen`: the members whose views it counts, or f(what was made) that gives them. A view is told to nothing else (SEEN_ONLY, apps/4341.pulse.js)
                                   `names`: f(what was made) that gives every number it follows, in place of `of`: then only an interaction that names one of these drops it, and neither who wrote that nor what its
                                   questions asked for is looked at. For a list whose questions go by much that changes all day and says nothing new in it, such as the state of every task there is. With it
                                   `shows`: f(what was made) that gives the entities whose name or picture it shows. One of these that is written anew drops it, and a link that names one does not.
                                   Whatever else was kept and it was made of drops it as ever: what changes more often than the list it is for is read apart (`apart`)

   And all of it is read again behind whoever asks once it is five minutes old, should anything ever not have been told. */
const { AsyncLocalStorage } = require('async_hooks'), { ENTITY, INTENT } = require('./ids');
const EVERY = 300000, IDLE = 3600000, MOST = 8000, RESTS = 20, LONG = 200;

// every id among these values, however deep: a number, or the digits PostgreSQL sends a bigint as
const idsIn = (v, into) => {
  if (typeof v === 'number') { if (v > 0) into.add(v); } else if (typeof v === 'string') { if (/^\d{1,18}$/.test(v)) into.add(Number(v)); }
  else if (Array.isArray(v)) for (const x of v) idsIn(x, into);
  return into;
};
const wordsIn = (v, into) => { if (typeof v === 'string') into.add(v.replace(/^@/, '').toLowerCase()); else if (Array.isArray(v)) for (const x of v) wordsIn(x, into); return into; };
const named = /** @param {string} sql */ sql => (sql.match(/\b\d{3,18}\b/g) || []).map(Number);      // the ids a question says in its own words

/* Whether a question reads intents: an intent itself, a link with one in it, or an interaction that may name one. Read from its words: each table of links in it has to say that there is
   no intent (`alone`, interactions.js), or that it is asked for what was written of entities (their births, their names). A record asked for by its number is of that entity alone. Which intent was born
   with a hashtag (born.intentsOf) never changes either, and one that nobody has found yet is looked for again every five minutes. */
const RECORD = /\bmench\.(?:interactions|active_links)\s+(?:AS\s+)?(\w+)\s+(?:WHERE|ON)\s+\1\.id\s*=/gi, NONE = /(?:\b\w+\.)?\bintent_(?:in|out)\s+IS\s+NULL\b/gi, OF_ENTITIES = new RegExp('\\bentity_type = ' + ENTITY + '\\b', 'g'), BIRTHS = new RegExp('\\bFROM mench\\.interactions bc WHERE [^]*\\) c\\s+WHERE c\\.entity_type = ' + INTENT + ' AND c\\.intent_in IS NOT NULL AND c\\.entity_in IS NULL AND c\\.entity_out IS NULL AND c\\.intent_out IS NULL GROUP BY 1$'), seen = new Map();
const intents = /** @param {string} sql @returns {boolean} */ sql => {
  let is = seen.get(sql); if (is !== undefined) return is;
  const tables = (sql.replace(RECORD, '').match(/\bmench\.(?:active_links|interactions)\b/gi) || []).length, alone = (sql.match(/\bintent_in\s+IS\s+NULL\b/gi) || []).length + (sql.match(OF_ENTITIES) || []).length;
  is = !BIRTHS.test(sql) && (/\bmench\.active_intents\b/i.test(sql) || /\bintent_(?:in|out)\b/i.test(sql.replace(NONE, '')) || tables > alone); if (seen.size > 5000) seen.clear(); seen.set(sql, is); return is;
};

/**
 * @param {{ q: Mench.Query, now?: () => number, every?: number, told?: () => any, aside?: (work: () => Promise<any>) => Promise<any>, log?: (line: string) => void }} at      aside: runs what is made behind whoever asked, which is no longer their own doing (server.js: it goes through no connection they wait for)
 */
const memory = ({ q, now = Date.now, every = EVERY, told = () => {}, aside = work => work(), log = () => {} }) => {
  /** @type {Map<string, any>} */ const held = new Map();
  /** @type {Map<string, any>} */ const things = new Map();
  const reading = new AsyncLocalStorage(), counts = { asked: 0, read: 0, dropped: 0, made: 0 };
  // What is being made here, if anything: what it asks is what it is made of, until it is made. What it sets off goes on by itself, and so does what is told of new interactions, which is asked outside of it: noted as
  // parts of it, two things would be made of one another, and looked through without end
  const making = () => { const by = reading.getStore(); return by && !by.over ? by : undefined; }, heard = () => reading.run(undefined, told);
  let tidied = now(), turn = 1;                                              // moves whenever anything here is dropped or says something else: what was found whole at this turn is whole still

  async function ask(h, sql, args) {
    counts.read++; h.heard = [];
    const rows = await q(sql, args), text = JSON.stringify(rows);
    if (h.text !== text) { h.rev++; turn++; h.text = text; h.rows = rows; h.has = new Set(); for (const r of rows) for (const k in r) idsIn(r[k], h.has); }
    h.at = now(); if (!h.stale && h.heard.some(changes => touches(h, changes))) drop(h); h.heard = [];      // (what was written while it was asked may be about something it holds only now, and may not be in it yet)
    return rows;
  }
  // is one of these changes about what this question asked for, or holds?
  const touches = (h, changes) => changes.some(([a, b, name]) => { const at = Number(a) || 0, out = Number(b) || 0; return !out ? h.has.has(at) || h.asks.has(at) || (!!name && h.words.has(String(name).replace(/^@/, '').toLowerCase())) : !!h.links && (h.asks.has(at) || h.asks.has(out) || (h.links > 1 && h.has.has(at))); });
  const drop = h => { h.stale = true; turn++; counts.dropped++; };
  /** @type {any} */
  const kept = async (sql, args = []) => {
    await heard();
    const key = sql + '\u0000' + JSON.stringify(args), t = now(); let h = held.get(key);
    counts.asked++;
    if (!h) {
      if (held.size >= MOST) tidy(t);
      h = { rows: null, text: '', rev: 0, at: 0, used: t, busy: null, anew: false, heard: [], has: new Set(), asks: idsIn(args, new Set(named(sql))), words: wordsIn(args, new Set()), links: (sql.match(/mench\.active_links|FROM mench\.interactions c\b/g) || []).length };      // (`links`: how many times it asks which entities stand under which, of what stands today or of every record there ever was (interactions.js, interactions); a birth, born.js, is no such question)
      held.set(key, h);
    }
    h.used = t;
    const by = making();
    if (h.busy && (h.anew || h.stale)) await h.busy;      // (it is being asked anew: what it said before is handed to nobody meanwhile, and what it says then is right for whoever came, unless something was written since it was asked)
    if (!h.rows || h.stale) { if (!h.busy) h.busy = (async () => { h.stale = false; h.anew = true; try { return await ask(h, sql, args); } catch (e) { h.stale = true; if (!h.rows) held.delete(key); throw e; } finally { h.anew = false; h.busy = null; } })(); await h.busy; }
    else if (t - h.at > every) { if (!h.busy) h.busy = ask(h, sql, args).catch(e => log('not read again, and answered as it was: ' + String(e && e.message).slice(0, 160))).finally(() => { h.busy = null; }); if (by && by.wait) await h.busy; }
    if (by && !by.from.has(h)) by.from.set(h, h.rev);
    return h.rows.map(r => ({ ...r }));
  };
  // a question that only reads, and is answered the same however often it is asked
  const reads = /** @param {string} sql */ sql => /^\s*(SELECT|WITH)\b/.test(sql) && !/mench\.append|advisory|nextval|setval|random\(|FOR UPDATE/.test(sql);
  /** How every module asks the database. While something is being made, what it asks about entities is kept, and what it asks about intents is asked afresh and noted: it follows these too
      @param {string} sql @param {any[]} [args] @returns {Promise<any[]>} */
  kept.asks = (sql, args = []) => {
    const by = making(); if (!by || !reads(sql)) return kept.once(sql, args); if (!by.how && !intents(sql)) return kept(sql, args);
    by.intents = true; const { near } = by; if (near) { idsIn(args, near); for (const id of named(sql)) near.add(id); }
    return q(sql, args).then(rows => { if (near) for (const r of rows) for (const k in r) idsIn(r[k], near); return rows; });
  };
  // One page: its questions, each with when it was asked. Two seconds long, so that what waits for Mench to change (an
  // open page's own line to the server) goes on seeing it change; and anything the page writes ends it (kept.wrote).
  const page = new AsyncLocalStorage();
  /** @template T @param {() => T} work @returns {T} */
  kept.page = work => page.run(new Map(), work);
  kept.wrote = () => { const p = page.getStore(); if (p) p.clear(); };
  /** @param {string} sql @param {any[]} [args] */
  kept.once = (sql, args = []) => {
    const p = page.getStore(); if (!p || !reads(sql)) return q(sql, args);
    const key = sql + '\u0000' + JSON.stringify(args), t = now(), had = p.get(key), copy = /** @param {any[]} rows */ rows => rows.map(r => ({ ...r }));
    if (had && t - had.at < 2000) return had.rows.then(copy);
    if (p.size > 1000) p.clear();
    const rows = q(sql, args); p.set(key, { at: t, rows }); rows.catch(() => p.delete(key));
    return rows.then(copy);
  };
  // what nobody asked for in an hour goes; and the oldest, should that not be enough. (What was made of something that goes is made again: nothing would drop it any more)
  function tidy(t) {
    tidied = t;
    const goes = (all, k, h) => { all.delete(k); h.stale = true; turn++; };
    for (const all of [held, things]) { for (const [k, h] of all) if (t - h.used > IDLE && !h.busy) goes(all, k, h);
      if (all.size >= MOST) for (const [k, h] of [...all].sort((a, b) => a[1].used - b[1].used).slice(0, MOST / 4)) goes(all, k, h); }
  }

  const meet = (a, b) => { const [few, many] = a.size < b.size ? [a, b] : [b, a]; for (const x of few) if (many.has(x)) return true; return false; };
  // Does something that was written drop it? [what the new interactions name, who wrote them and the intents they are about], null: more than can be told
  const drops = (m, told$) => !told$ || !m.near || meet(m.near, told$[0]) || meet(m.whose, told$[0]) || meet(m.whose, told$[1]);
  // Nothing it was made of says something else now. (What is made of something that is handed out as it was goes on with that, and has it made anew)
  const past = m => m.ends !== null && (!m.ends || now() - m.at > m.ends);      // (`lasts`: its time is over, or it is not kept at all)
  function whole(m) {
    if (m.stale || m.looking) return false; if (m.turn === turn && now() < m.next) return true; let sure = true; m.looking = true;      // (`looking`: made of itself, which would never be found out)
    try { for (const [x, rev] of m.from) { if (x.rev !== rev) return false; if (x.from ? !whole(x) || past(x) : x.stale || x.anew) { if (!x.behind || x.ends === 0) return false; x.again(); sure = false; } } } finally { m.looking = false; }
    if (sure) m.turn = turn; return true;
  }
  /** @template T @param {string} key @param {() => Promise<T>} make @param {Follows<T>} [how] @returns {Promise<T>} */
  kept.made = async (key, make, how) => {
    await heard(); const { of = null, not = null, long = false, behind = long, lasts = null, seen: eyes = null, names = null, shows = null } = how || {};
    const outer = making(), t = now(), give = m => { if (outer && !outer.from.has(m)) outer.from.set(m, m.rev); return m.value; };      // what this was made of, what is made of this is made of too
    let m = things.get(key); if (things.size >= MOST || t - tidied > IDLE / 6) tidy(t);
    if (!m) things.set(key, m = { value: undefined, rev: 0, from: new Map(), near: null, whose: new Set(), shows: null, follows: !!how, intents: false, stale: false, heard: [], looked: false, turn: 0, next: 0, ends: null, at: 0, tried: 0, took: 0, used: t, fed: t, busy: null, looking: false, behind, brief: false, again: () => {} });
    // made in the background it waits for what it reads to be read again; made while somebody waits, it takes that as it is
    const run = wait => { const by = { from: new Map(), near: of ? new Set() : null, intents: !!how, how: !!how, wait, over: false }, began = now(); m.heard = []; m.looked = false; m.tried = began;
      return m.busy = reading.run(by, async () => make()).finally(() => { by.over = true; }).then(value => { const its = names && new Set([...names(value)].map(Number)), ids = typeof of === 'function' ? of(value) : of; if (by.near) for (const id of not || []) by.near.delete(Number(id)); const brief = long && now() - began <= LONG; counts.made++; turn++;
        Object.assign(m, { value, brief, behind: behind && !brief, ends: lasts === null ? null : typeof lasts === 'function' ? lasts(value) : lasts, seen: eyes ? new Set([...(typeof eyes === 'function' ? eyes(value) : eyes)].map(Number)) : null, rev: m.rev + 1, from: by.from, near: its || (ids && !brief ? by.near : null), whose: idsIn([...(ids || [])], new Set()), shows: shows && new Set([...shows(value)].map(Number)), intents: by.intents, turn: 0, at: now(), took: now() - began, next: Math.min(...[...by.from.keys()].filter(x => x.from).map(x => Math.min(x.next, x.ends === null ? Infinity : x.at + x.ends))) }); m.stale = (m.intents && m.heard.some(x => drops(m, x) || (!!m.shows && meet(m.shows, x[0])))) || (!!m.seen && m.looked); }).finally(() => { m.busy = null; if (!m.rev && things.get(key) === m) things.delete(key); }); };
    const soon = () => { if (!m.busy) aside(() => run(true)).catch(e => log(key + ' was not made again: ' + String(e && e.message).slice(0, 160))); };
    m.again = () => { if (now() - m.tried >= m.took * RESTS) soon(); }; m.used = t; if (t - m.fed > 60000) { m.fed = t; for (const [h] of m.from) h.used = t; }
    if (m.rev && m.ends !== 0 && whole(m)) { const old = t - m.at; if (old > every || (m.behind && m.ends !== null && old > m.ends)) soon(); if (m.behind || m.ends === null || old <= m.ends) return give(m); m.stale = true; turn++; }
    const say$ = what => { if (key === 'the superpowers') console.log('[probe] ' + Date.now() + ' superpowers ' + what + ' rev=' + m.rev + ' mturn=' + m.turn + ' turn=' + turn + ' busy=' + !!m.busy + ' stale=' + m.stale + ' from=' + [...m.from].map(([x, rev]) => (x.from ? 'm' : 'h') + rev + '/' + x.rev + (x.stale ? 's' : '') + (x.anew ? 'a' : '') + (x.busy ? 'b' : '')).join(',')); };
    say$('is not whole');
    if (m.rev && m.ends !== 0 && m.behind) { m.again(); return give(m); }
    if (m.busy) { say$('waits for the one being made'); await m.busy; if (whole(m)) { say$('whole after waiting'); return give(m); } }
    say$(m.busy ? 'waits for another being made' : 'is made anew'); await (m.busy || run(false)); say$('was made'); return give(m);
  };
  /**
   * What new interactions are about, as apps/4341.pulse.js tells it: [an entity, null, the handle it now has] for an entity written or
   * renamed, [an entity, an entity] for a link between two that was made or taken back. null: more than can be told.
   * @param {[number, number | null, (string | null)?][] | null} changes
   */
  kept.changed = changes => {
    if (!changes) { turn++; for (const h of held.values()) h.stale = true; for (const m of things.values()) if (m.shows) m.stale = true; counts.dropped += held.size; return; }
    const anew = new Set(changes.filter(c => !c[1]).map(c => Number(c[0])));
    if (anew.size) for (const m of things.values()) if (m.shows && !m.stale && meet(m.shows, anew)) { m.stale = true; turn++; counts.dropped++; }
    const was$ = counts.dropped; for (const h of held.values()) { if (h.busy) h.heard.push(changes); if (!h.stale && touches(h, changes)) drop(h); }
    if (changes.some(c => c[1])) console.log('[probe] ' + Date.now() + ' memory told ' + JSON.stringify(changes).slice(0, 200) + ' dropped=' + (counts.dropped - was$) + ' turn=' + turn);
  };
  /** What new interactions name, and who wrote them and the intents they are about, each as a list of numbers: what is made of intents is dropped by these. null: more than can be told
      @param {number[] | null} names @param {number[]} [wrote] */
  kept.touched = (names, wrote = []) => {
    const told$ = names && [new Set(names.map(Number)), new Set(wrote.map(Number))];
    for (const [key, m] of things) { if (m.busy) m.heard.push(told$); if (m.intents && !m.stale && drops(m, told$)) { m.stale = true; turn++; counts.dropped++; if (m.brief && !m.busy) things.delete(key); } }      // (what is being made may have read what stood before this: looked at once it is made. And what is quickly made is not even remembered)
  };
  /** Which members looked at something: what counts their views (`seen`) is dropped. null: it may be anybody @param {number[] | null} ids */
  kept.saw = ids => { const all = ids && new Set(ids.map(Number)); for (const m of things.values()) { if (m.busy) m.looked = true; if (m.seen && !m.stale && (!all || meet(m.seen, all))) { m.stale = true; turn++; counts.dropped++; } } };
  /** What is asked in `work` is no part of what is being made: that it says something else some day drops nothing @template T @param {() => Promise<T>} work @returns {Promise<T>} */
  kept.apart = work => reading.run(undefined, work);
  /** everything is read afresh: after a merge, or a fork. What takes long to make is handed out as it was meanwhile, and rests, as ever @param {string} [key] one made thing alone */
  kept.forget = key => { turn++; if (key) { const m = things.get(key); if (m) { m.stale = true; things.delete(key); } } else { for (const all of [held, things]) for (const h of all.values()) h.stale = true; held.clear(); for (const [k, m] of things) if (!m.follows) things.delete(k); } };
  kept.counts = () => ({ ...counts, held: held.size, things: things.size });
  kept.things = () => [...things].map(([key, m]) => ({ key, intents: m.intents, near: m.near ? m.near.size : null, took: m.took, made: m.rev, behind: m.behind }));
  return kept;
};
/** @template T @typedef {{ of?: Iterable<any> | ((value: T) => Iterable<any> | null) | null, not?: Iterable<any>, behind?: boolean, long?: boolean, lasts?: number | ((value: T) => number), seen?: Iterable<any> | ((value: T) => Iterable<any>), names?: (value: T) => Iterable<any>, shows?: (value: T) => Iterable<any> }} Follows what drops what was made of intents */

/* The server has one memory, and any module may ask it: `made(key, make)`. Where there is none (a test, a script) a thing is
   made each time it is asked for. */
/** @type {any} */ let one = null;
/** @template T @param {string} key @param {() => Promise<T>} make @param {Follows<T>} [how] @returns {Promise<T>} */
const made = (key, make, how) => one ? one.made(key, make, how) : make();
const forget = /** @param {string} key */ key => { if (one) one.forget(key); };
/** @template T @param {() => Promise<T>} work @returns {Promise<T>} */
const apart = work => one ? one.apart(work) : work();
/** A sign that is another one once anything about these was written, for what keeps itself up to date by its own means @param {string} key @param {Iterable<any>} of @returns {Promise<symbol>} */
const sign = (key, of) => made(key, async () => Symbol(key), { of });
const use = kept => (one = kept);
module.exports = Object.assign(memory, { made, apart, forget, sign, use, intents });
