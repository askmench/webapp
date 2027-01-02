// App 3904406 on mench.com: Loops (@Loops). What the nightly check of the code (apps/3904406.codecheck.js) takes out of the tray: the lines Mench holds by now. What Mench is, in full: https://mench.com/about
'use strict';
/* A change of the code lays in the tray what Mench does not hold yet (tray.js), and the server writes it at its next start. From then on the line says the same twice, on Mench and in the code, until somebody
   takes it out. The check does that each night, for the lines that can be judged one by one:

     which     a line of the tray as the repository has it that stands, word for word, in the tray this server started with, so that it was laid here; and that Mench holds, by what a start itself goes by
               (registry.js and skills.js, each asked with `dry`): an entity with every place it was given, a link, two taken apart, a place or a value that moved, and words of an entity or of an intent said anew
     never     what waits for somebody (waits, his), the texts, whom a name comes from, what a list leaves out, what was merged, a skill or an intent that is laid whole, an entity named after another,
               a line one thing of which Mench does not hold, and whatever is written over several lines. Those stay for whoever laid them
     how       line by line, as the file is written. A comment with nothing left under it goes too. What is left is read as a program again, and has to hold what the tray held, less those lines

   A line the server started with that Mench does not hold is said: it was laid and did not arrive, which somebody has to look at.

   GitHub tries what a loop changed before any of it goes live, and lets nobody take a line out of the tray on their own word (tools/trial.js). So it asks this server which it holds, GET /api/tray/held: the sums of
   those lines and nothing of what they say, for anybody, kept ten minutes. */
const vm = require('vm'), crypto = require('crypto');
const mench = require('../interactions'), ID = require('../ids');
const Sx = require('../say');
const MOST = require('../numbers')({ lines: 'LinesTakenOutOfTheTrayAtOnce' });
const N = Number, KEPT = 600000, PARTS = ['entities', 'links', 'apart', 'moved', 'changes'], sumOf = (part, x) => crypto.createHash('sha256').update(part + ' ' + JSON.stringify(x)).digest('hex').slice(0, 32), OPENS = /^ {2}(?:\/\*\*.*?\*\/ )?([a-z]+): \[\s*$/, ENDS = /^ {2}\],?\s*$/, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** What a line of the tray lays by itself: the things on it, or null where it is no whole line of them (a comment, nothing, or a part of something longer) @param {string} line */
function onLine(line) {
  if (!line.trim() || /^\s*\/\//.test(line)) return null;
  try { const all = vm.runInNewContext('[' + line + '\n]', { ID }, { timeout: 100 }); return Array.isArray(all) && all.length && all.every(x => x && typeof x === 'object') ? JSON.parse(JSON.stringify(all)) : null; } catch (e) { return null; }
}
/** The lines of a tray, each with the part it stands in and what it lays: [{ text, part, lays, note: a comment }] @param {string} words */
function linesOf(words) {
  let part = '';
  return words.split('\n').map(text => { const opens = OPENS.exec(text); if (opens) { part = opens[1]; return { text, part: '', lays: null, note: false }; } if (part && ENDS.test(text)) { part = ''; return { text, part: '', lays: null, note: false }; }
    return { text, part, lays: PARTS.includes(part) ? onLine(text) : null, note: !!part && /^\s*\/\//.test(text) }; });
}
/** The tray without these lines, and without the comments that had nothing but them under it @param {ReturnType<typeof linesOf>} lines @param {Set<number>} out */
function without(lines, out) {
  const gone = new Set(out);
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].note || (i && lines[i - 1].note)) continue;      // (the first line of a comment: what stands under it goes as far as the next comment, or the end of its part)
    let end = i; while (end + 1 < lines.length && lines[end + 1].note) end++;
    let under = 0, left = 0; for (let j = end + 1; j < lines.length && lines[j].part === lines[i].part && !lines[j].note; j++) { if (!lines[j].text.trim()) continue; under++; if (!gone.has(j)) left++; }
    if (under && !left) for (let j = i; j <= end; j++) gone.add(j);
  }
  return lines.filter((l, i) => !gone.has(i)).map(l => l.text).join('\n');
}

/* q, born          asks the database; the handles things were born with
   own()            the tray this server started with: { raw: as it is written, laid: the same with every term said as Mench calls it that day }
   lays(what)       whether Mench lacks something of these (registry.js, dry): { missing }
   says(changes)    how many of these changes of intents would still be said anew (skills.js, dry) */
module.exports = ({ q, born, own, lays, says }) => {
  const idOf = async h => (typeof h === 'number' ? h : N((await born.idsOf(q, [h]))[String(h).toLowerCase()]) || 0);
  // whether Mench holds what one thing of the tray lays, each by what a start goes by, and nothing of it is left open: true, false, or null where that is not judged here
  const both = async (x, what) => !!(await idOf(x[0])) && !!(await idOf(x[1])) && !(await lays(what)).missing;
  const HOLDS = {
    entities: async u => { if (!u.handle || u.named) return null; const it = await idOf(u.handle); if (!it || (await lays({ entities: [u] })).missing) return false;
      for (const [p] of u.under || []) { const up = await idOf(p); if (!up || !(await mench.interactions(q, { entity_type: ID.INCLUDE, entity_in: up, entity_out: it, alone: true }, 'c.id', '', 1)).length) return false; } return true; },
    links: x => both(x, { links: [x] }), apart: x => both(x, { apart: [x] }), moved: x => both(x, { moved: [x] }),
    changes: async c => (c.to ? null : c.handle ? !!(await idOf(c.handle)) && !(await lays({ changes: [c] })).missing : c.intent ? (await born.intentsOf(q, [c.intent])).has(String(c.intent).toLowerCase()) && !(await says([c])) : null) };
  /** The tray of the repository without what Mench holds → { words: what is left of it, or '' where nothing goes, out: how many lines went, names: what the first of them laid, lost: what this server started with and Mench does not hold } @param {string} words */
  async function emptied(words) {
    const { raw, laid } = await own(), lines = linesOf(words), out = new Set(), names = [], lost = [], known = new Map();
    const nameOf = x => (Array.isArray(x) ? x.slice(0, 2).map(String).join(' under ') : String(x.handle || x.intent || '')), holds = async (part, i) => { const k = part + ':' + i; if (!known.has(k)) known.set(k, await HOLDS[part](laid[part][i]).catch(() => null)); return known.get(k); };
    for (const [n, line] of lines.entries()) {
      if (!line.lays || out.size >= MOST.lines) continue;
      const at = line.lays.map(x => (raw[line.part] || []).findIndex(y => same(x, y))); if (at.some(i => i < 0)) continue;      // (one this server did not start with: it is not laid yet)
      const held = []; for (const i of at) held.push(await holds(line.part, i));
      if (held.every(h => h === true)) { out.add(n); names.push(...line.lays.map(nameOf)); } else lost.push(...line.lays.filter((x, j) => held[j] === false).map(nameOf));
    }
    if (!out.size) return { words: '', out: 0, names: [], lost };
    const next = without(lines, out), was = load(words), now = load(next);
    // what is left is the tray still: each part holds what it held, in its order, less what went
    const went = k => [...out].filter(n => lines[n].part === k).flatMap(n => lines[n].lays);
    if (!was || !now || Object.keys(was).some(k => !same(now[k], Array.isArray(was[k]) ? less(was[k], went(k)) : was[k]))) return { words: '', out: 0, names: [], lost, why: Sx('SayWhatWasLeftOfItDidNotReadAsTheTrayLessThoseL5168', "what was left of it did not read as the tray less those lines") };
    return { words: next, out: out.size, names, lost };
  }
  /** Which things of the tray this server started with Mench holds, each by its sum: for whoever has to be sure before a line goes (tools/trial.js) */
  let kept = { at: 0, said: /** @type {Promise<any> | null} */ (null) };
  function held() {
    if (kept.said && Date.now() - kept.at < KEPT) return kept.said;
    const said = (async () => { const { raw, laid } = await own(), out = []; for (const part of PARTS) for (const [i, x] of (raw[part] || []).entries()) if ((await HOLDS[part](laid[part][i]).catch(() => null)) === true) out.push(sumOf(part, x)); return { ok: true, held: out }; })();
    kept = { at: Date.now(), said }; said.catch(() => { if (kept.said === said) kept = { at: 0, said: null }; }); return said;
  }
  return { emptied, held };
};
/** A list less these things, one of it for each of them: a thing that is laid twice and taken out once stays once @param {any[]} list @param {any[]} gone */
function less(list, gone) { const left = [...list]; for (const y of gone) { const i = left.findIndex(x => same(x, y)); if (i >= 0) left.splice(i, 1); } return left; }
// What a tray takes from a file beside it (`...genie.entities`) reads as nothing here: it can be read, spread and called, and lays nothing. So a tray that is made of several files is held to its own lines, which are
// the only ones that go
const nothing = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.iterator ? function* () {} : k === 'toJSON' ? () => undefined : k === Symbol.toPrimitive ? () => '' : nothing()), apply: () => nothing(), construct: () => nothing() });
/** A tray as its words say it, or null where they are no program: what it names of the code is given as the code has it (ids.js, born.js) @param {string} words */
function load(words) {
  try { const m = { exports: {} }; vm.runInNewContext(words, { module: m, exports: m.exports, require: name => (name === './ids' ? ID : name === './born' ? require('../born') : nothing()) }, { timeout: 2000 }); return JSON.parse(JSON.stringify(m.exports)); } catch (e) { return null; }
}
Object.assign(module.exports, { onLine, linesOf, without, load, less, sumOf, PARTS });
