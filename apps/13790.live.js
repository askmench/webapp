// @ts-check
// App 13790 on mench.com: Sheet (@sheet). What is new in a sheet since its reader read it, so that an open one follows Mench.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A sheet that is open, that of an intent (13790.js) or the Editor of Listings (3900242.editor.js), asks again and again what is new, with the mark of what it shows (`since`). The question waits here until something is,
   or until `wait` seconds went by. Then it gives the lines that say something else, the ones that came and went, the order they stand in where that is another, and what stands over them where that changed (`head`). So what somebody
   changes on one screen stands on every other about a second later, and as long as nothing changes next to nothing is sent.

   What a sheet says is read once for one reader, and kept until something it was made of is written on Mench (made, memory.js): the database is asked again only then, however many pages ask. While it is written to all the time, a
   question that waits has it read no sooner than eight times as long after the last reading as that one took. Nobody is given less than what stood as they asked: whoever wrote something themselves asks with an older mark, and waits for
   nothing. Of what was given before only the signs of its lines are kept, those of the last few marks. Where a mark is not known here, because it is an old one or this server has just begun, the answer is the whole sheet. */
const { createHash } = require('crypto'), { made } = require('../memory');
const sign = (/** @type {any} */ v) => createHash('sha1').update(JSON.stringify(v) || '').digest('base64url').slice(0, 14);
const MARKS = 6, SHEETS = 400, LONGEST = 25, RESTS = 8;       // how many marks of one sheet are known, of how many sheets, how many seconds a question waits at the most, and how long a sheet rests between two readings, as so many times what the last one took

/** @typedef {{ s: any, at: string, head: string, lines: Map<any, string> }} Signed what a sheet says, its mark, and the signs of what stands over it and of each line */
/**
 * @param {{ beat?: number, now?: () => number, rest?: (ms: number) => Promise<any>, stopping?: () => boolean, keep?: typeof made }} [with$] beat: how often it is looked at while a question waits; stopping: whether this server is asked to go
 */
module.exports = ({ beat = 1000, now = Date.now, rest = ms => new Promise(done => { setTimeout(done, ms); }), stopping = () => false, keep = made } = {}) => {
  // each sheet that was read: the mark of its last reading, when that ended and how long it took; and the signs of what was given, by its mark
  /** @type {Map<string, { at: string, read: number, took: number, marks: Map<string, { head: string, lines: Map<any, string> }> }>} */ const sheets = new Map();
  /** @param {any} s @param {(row: any) => any} id @returns {Signed} */
  function signed(s, id) {
    if (!s || !Array.isArray(s.rows)) return { s, at: '', head: '', lines: new Map() };      // (no sheet: nothing by that name, not theirs to open, or still being read)
    const { rows, ...over } = s, head = sign(over), lines = new Map(rows.map((/** @type {any} */ r) => [id(r), sign(r)])); return { s, at: sign([head, ...lines]), head, lines };
  }
  /** @param {string} key @param {() => Promise<any>} read @param {(row: any) => any} id */
  async function readOf(key, read, id) {
    const began = now(), v = signed(await read(), id), ended = now(), had = sheets.get(key); sheets.delete(key); if (!v.at) return v;
    sheets.set(key, { at: v.at, read: ended, took: ended - began, marks: had ? had.marks : new Map() }); for (const k of sheets.keys()) if (sheets.size > SHEETS) sheets.delete(k); else break; return v;
  }
  /**
   * @param {string} key what is the same for whoever may see the same: the sheet, its reader and what they may do
   * @param {() => Promise<any>} read the whole sheet: { rows, … }
   * @param {{ id: (row: any) => any, of?: (s: any) => any[], keeps?: (s: any) => boolean, since?: string | null, wait?: any, gone?: () => boolean }} how id: what a line is known by; of: what the sheet is about, beyond all it asked Mench for (memory.js);
   *   keeps: whether it is kept as it is; gone: whether whoever asked has left
   */
  async function open(key, read, { id, of = () => [], keeps = () => true, since = '', wait = 0, gone = () => false }) {
    const from = now(), most = Math.max(0, Math.min(LONGEST, Number(wait) || 0)) * 1000, over = () => now() - from >= most || stopping() || gone(), rests = () => { const x = sheets.get(key); return !!x && x.at === since && now() - x.read < x.took * RESTS; };
    /** @type {Signed} */ let v;
    for (;;) {
      while (since && rests() && !over()) await rest(beat);
      v = await keep('sheet ' + key, () => readOf(key, read, id), { of: (/** @type {Signed} */ x) => (x.at ? of(x.s) : null), lasts: (/** @type {Signed} */ x) => (x.at && keeps(x.s) ? Infinity : 0) });
      if (!since || v.at !== since || over()) break; await rest(beat);
    }
    if (!v.at) return v.s; const sheet = sheets.get(key), marks = sheet ? sheet.marks : new Map(), had = since ? marks.get(since) : undefined;
    marks.delete(v.at); marks.set(v.at, { head: v.head, lines: v.lines }); for (const k of marks.keys()) if (marks.size > MARKS) marks.delete(k); else break;
    if (v.at === since) return { ok: true, at: v.at, since, same: true }; const { rows, ...head } = v.s; if (!had) return { ok: true, at: v.at, ...v.s };
    const order = [...v.lines.keys()], left = [...had.lines.keys()].filter(k => !v.lines.has(k));
    return { ok: true, at: v.at, since, rows: rows.filter((/** @type {any} */ r) => had.lines.get(id(r)) !== v.lines.get(id(r))), gone: left.length ? left : undefined, order: order.join() === [...had.lines.keys()].join() ? undefined : order, head: had.head === v.head ? undefined : head };
  }
  return { open, sheets };
};
