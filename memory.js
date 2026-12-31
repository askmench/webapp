// @ts-check
// https://mench.com/@4341 Interactions
// Memory: what the server has read of Mench's entities and of the lists they stand in, kept, so that a page asks the
// database nothing for them. What Mench is, in full: https://mench.com/about
'use strict';
/* kept(sql, args)     answers a question about entities and the links between two entities (what one is called, what stands
                         under it) from memory: the first who asks waits for the database, everybody after is answered at once
     kept.made(key, f)   the same for something made of such answers (the menus, the words of the site): f is run once, and
                         again only when one of the answers it read has changed
     kept.page(work)     while one page is put together, what it has asked the database once (kept.once) it does not ask
                         again: the parts of a page need the same few things, and each asks for itself

   An answer more than five minutes old is given as it is, and read again behind whoever asked. A new interaction that is about
   what an answer was made of (told by apps/4341.pulse.js) drops that answer alone, so what is renamed, placed or put in another
   order on the site shows at once, and an import that writes a thousand entities drops nothing it has no part in.

   Never for an intent, a link with an intent in it, or a count of either: those change all day, and are asked of the database. */
const { AsyncLocalStorage } = require('async_hooks');
const EVERY = 300000, IDLE = 3600000, MOST = 8000;

// every id among these values, however deep: a number, or the digits PostgreSQL sends a bigint as
const idsIn = (v, into) => {
  if (typeof v === 'number') { if (v > 0) into.add(v); } else if (typeof v === 'string') { if (/^\d{1,18}$/.test(v)) into.add(Number(v)); }
  else if (Array.isArray(v)) for (const x of v) idsIn(x, into);
  return into;
};
const wordsIn = (v, into) => { if (typeof v === 'string') into.add(v.replace(/^@/, '').toLowerCase()); else if (Array.isArray(v)) for (const x of v) wordsIn(x, into); return into; };

/**
 * @param {{ q: Mench.Query, now?: () => number, every?: number, log?: (line: string) => void }} at
 */
const memory = ({ q, now = Date.now, every = EVERY, log = () => {} }) => {
  /** @type {Map<string, any>} */ const held = new Map();
  /** @type {Map<string, any>} */ const things = new Map();
  const reading = new AsyncLocalStorage(), counts = { asked: 0, read: 0, dropped: 0 };

  async function ask(h, sql, args) {
    counts.read++;
    const rows = await q(sql, args), text = JSON.stringify(rows);
    if (h.text !== text) { h.rev++; h.text = text; h.rows = rows; h.has = new Set(); for (const r of rows) for (const k in r) idsIn(r[k], h.has); }
    h.at = now();
    return rows;
  }
  /** @type {any} */
  const kept = async (sql, args = []) => {
    const key = sql + '\u0000' + JSON.stringify(args), t = now(); let h = held.get(key);
    counts.asked++;
    if (!h) {
      if (held.size >= MOST) tidy(t);
      h = { rows: null, text: '', rev: 0, at: 0, used: t, busy: null, has: new Set(), asks: idsIn(args, new Set((sql.match(/\b\d{3,18}\b/g) || []).map(Number))), words: wordsIn(args, new Set()), links: (sql.match(/mench\.active_links|FROM mench\.interactions c\b/g) || []).length };      // (`links`: how many times it asks which entities stand under which, of what stands today or of every record there ever was (interactions.js, interactions); a birth, born.js, is no such question)
      held.set(key, h);
    }
    h.used = t;
    const by = reading.getStore();
    if (!h.rows || h.stale) { if (!h.busy) h.busy = (async () => { h.stale = false; try { return await ask(h, sql, args); } catch (e) { h.stale = true; if (!h.rows) held.delete(key); throw e; } finally { h.busy = null; } })(); await h.busy; }
    else if (t - h.at > every) { if (!h.busy) h.busy = ask(h, sql, args).catch(e => log('not read again, and answered as it was: ' + String(e && e.message).slice(0, 160))).finally(() => { h.busy = null; }); if (by && by.wait) await h.busy; }
    if (by && !by.of.has(h)) by.of.set(h, h.rev);
    return h.rows.map(r => ({ ...r }));
  };
  // a question that only reads, and is answered the same however often it is asked
  const reads = /** @param {string} sql */ sql => /^\s*(SELECT|WITH)\b/.test(sql) && !/mench\.append|advisory|nextval|setval|random\(|FOR UPDATE/.test(sql);
  /** is this asked while something is being made of Mench's entities, and a reading? then it is kept @param {string} sql */
  kept.here = sql => !!reading.getStore() && reads(sql);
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
  // what nobody asked for in an hour goes; and the oldest, should that not be enough
  function tidy(t) {
    for (const all of [held, things]) { for (const [k, h] of all) if (t - h.used > IDLE && !h.busy) all.delete(k);
      if (all.size >= MOST) for (const [k] of [...all].sort((a, b) => a[1].used - b[1].used).slice(0, MOST / 4)) all.delete(k); }
  }

  /** @template T @param {string} key @param {() => Promise<T>} make @returns {Promise<T>} */
  kept.made = async (key, make) => {
    const outer = reading.getStore(), pass = m => { if (outer) for (const [h, rev] of m.of) if (!outer.of.has(h)) outer.of.set(h, rev); return m.value; };      // what this was made of, what is made of this is made of too
    const m = things.get(key), whole = !!m && !!m.of && [...m.of].every(([h, rev]) => h.rev === rev && !h.stale);
    // made in the background it waits for what it reads to be read again; made while somebody waits, it takes that as it is
    if (!m && things.size >= MOST) tidy(now());
    const run = wait => { const t = things.get(key) || { value: null, of: null, at: 0, used: now(), busy: null }, by = { of: new Map(), wait };
      t.busy = reading.run(by, make).then(value => { Object.assign(t, { value, of: by.of, at: now() }); }).finally(() => { t.busy = null; if (!t.of) things.delete(key); });
      things.set(key, t); return t.busy.then(() => t); };
    if (m) m.used = now();
    if (whole) { const t = now(); for (const [h] of m.of) h.used = t; if (t - m.at > every && !m.busy) run(true).catch(e => log(key + ' was not made again: ' + String(e && e.message).slice(0, 160))); return pass(m); }
    if (m && m.busy) { await m.busy; return pass(m); }
    return pass(await run(false));
  };
  /**
   * What new interactions are about, as apps/4341.pulse.js tells it: [an entity, null, the handle it now has] for an entity written or
   * renamed, [an entity, an entity] for a link between two that was made or taken back. null: more than can be told.
   * @param {[number, number | null, (string | null)?][] | null} changes
   */
  kept.changed = changes => {
    if (!changes) { for (const h of held.values()) h.stale = true; counts.dropped += held.size; return; }
    for (const h of held.values()) if (!h.stale) for (const [a, b, name] of changes) {
      const at = Number(a) || 0, out = Number(b) || 0;
      if (!out ? h.has.has(at) || h.asks.has(at) || (name && h.words.has(String(name).replace(/^@/, '').toLowerCase())) : h.links && (h.asks.has(at) || h.asks.has(out) || (h.links > 1 && h.has.has(at)))) { h.stale = true; counts.dropped++; break; }
    }
  };
  /** everything is read afresh: after a merge, or a fork @param {string} [key] one made thing alone */
  kept.forget = key => { if (key) things.delete(key); else { held.clear(); things.clear(); } };
  kept.counts = () => ({ ...counts, held: held.size, made: things.size });
  return kept;
};

/* The server has one memory, and any module may ask it: `made(key, make)`. Where there is none (a test, a script) a thing is
   made each time it is asked for. */
/** @type {any} */ let one = null;
/** @template T @param {string} key @param {() => Promise<T>} make @returns {Promise<T>} */
const made = (key, make) => one ? one.made(key, make) : make();
const use = kept => (one = kept);
module.exports = Object.assign(memory, { made, use });
