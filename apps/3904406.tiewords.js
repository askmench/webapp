// @ts-check
// App 3904406 on mench.com: Loops (@Loops). The words that its part which ties what belongs together works with (apps/3904406.ties.js): messages written from one template, questions asked
// again, and what an AI model answers. What Mench is, in full: https://mench.com/about
'use strict';
const GAP = '…', N = Number;
// the days and months by name, as an English calendar calls them: a date differs from one message to the next like a number does
const DATES = (() => { const out = new Set(), say = (/** @type {Date} */ d, /** @type {any} */ how) => out.add(d.toLocaleDateString('en-US', { ...how, timeZone: 'UTC' }).toLowerCase());
  for (let i = 0; i < 12; i++) for (const how of ['short', 'long']) { say(new Date(Date.UTC(2024, i, 15)), { month: how }); say(new Date(Date.UTC(2024, 0, 1 + i)), { weekday: how }); } return out; })();
/** a word without what stands around it @param {string} w */
const bare = w => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** how many letters a line has @param {string} l */
const letters = l => l.replace(/[^\p{L}]/gu, '').length;
/** The lines of a message with what differs from one reader to the next left open: addresses, numbers, days, and the names of who is in the conversation. A short name of a day or a month is a word as well ("may", "sun"): it is a day only beside a number or another one
    @param {any} text @param {Set<string>} names @returns {string[]} */
const open = (text, names) => String(text || '').split('\n').map(l => { const ws = l.replace(/https?:\/\/\S+|\S+@\S+\.\w+/gi, GAP).split(/\s+/), bs = ws.map(bare), day = (/** @type {number} */ i) => /\d/.test(bs[i] || '') || DATES.has(bs[i]);
  return ws.map((w, i) => (bs[i] && (/\d/.test(bs[i]) || names.has(bs[i]) || (DATES.has(bs[i]) && (bs[i].length > 5 || day(i - 1) || day(i + 1)))) ? GAP : w)).join(' ').replace(/…(?:[^\p{L}\p{N}]*…)+/gu, GAP).trim(); }).filter(Boolean);
/** the words of names, each by itself @param {any[]} all */
const wordsOf = all => new Set(all.flatMap(n => String(n || '').split(/[\s,]+/)).map(bare).filter(w => w.length > 1));
/** the words that stand in more than half of these @param {Set<string>[]} sets @returns {string[]} */
const common = sets => { const n = new Map(); for (const s of sets) for (const w of s) n.set(w, (n.get(w) || 0) + 1); return sets.length > 3 ? [...n].filter(([, k]) => k > sets.length / 2).map(([w]) => w) : []; };
/** the beginning of a line, no longer than so many characters and never cut within a word @param {string} l @param {number} most */
const start = (l, most) => (l.length <= most ? l : l.slice(0, most).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') + GAP);

/** Messages gathered by the template they were written from. Two are of one where the lines they share, by length, are most of what either says. A line counts once it stands in as many conversations as a template takes: so each message is seen first, and
    then each is placed. The server is asked for other things meanwhile, which is why whoever gathers goes through them in pieces
    @param {{ least: number, alike: number }} how least: in how many conversations; alike: how much of them is the same, from 0 to 1 @param {{ id: number, lines: string[] }[]} [known] the templates there are */
function gather({ least, alike }, known = []) {
  const talks = new Map(), heads = /** @type {any[]} */ ([]), by = new Map(), met = new Map(), size = (/** @type {Iterable<string>} */ ls) => { let n = 0; for (const l of ls) n += l.length; return n; };
  const head = (/** @type {number} */ id, /** @type {Set<string>} */ keep, /** @type {any} */ first) => { const h = { id, first, keep, size: size(keep), of: /** @type {number[]} */ ([]), talks: new Set() }; heads.push(h); for (const l of keep) { const had = by.get(l); if (had) had.push(h); else by.set(l, [h]); } return h; };
  for (const k of known) head(k.id, new Set(k.lines), null);
  return {
    see(/** @type {{ talk: number, lines: string[] }} */ x) { for (const l of x.lines) { const had = talks.get(l); if (!had) talks.set(l, new Set([x.talk])); else if (had.size < least) had.add(x.talk); } },
    place(/** @type {{ id: number, talk: number, lines: string[] }} */ x) {
      const keep = new Set(x.lines.filter(l => by.has(l) || (talks.get(l) || []).size >= least)), all = size(keep); if (!all) return; const key = [...keep].join('\n'); let h = met.get(key);
      if (!h) { const same = new Map(); let most = 0; for (const l of keep) for (const k of by.get(l) || []) same.set(k, (same.get(k) || 0) + l.length); for (const [k, n] of same) { const part = n / Math.max(all, k.size); if (part > most) { most = part; h = k; } } if (most < alike) h = head(0, keep, x); met.set(key, h); }
      h.of.push(x.id); h.talks.add(x.talk); },
    /** each with its messages; id is 0 for a new one, and first the message it was seen in first @returns {{ id: number, first: any, keep: Set<string>, of: number[], talks: Set<number> }[]} */
    sets: () => heads.filter(h => h.of.length && (h.id || h.talks.size >= least)) };
}
/** the same of a few at once @param {{ id: number, talk: number, lines: string[] }[]} items @param {{ least: number, alike: number }} how @param {{ id: number, lines: string[] }[]} [known] */
const gathered = (items, how, known) => { const g = gather(how, known); items.forEach(g.see); items.forEach(g.place); return g.sets(); };

/** a word as a dictionary has it, in the singular @param {string} w */
const single = w => w.toLowerCase().replace(/[^a-z]/g, '').replace(/ies$/, 'y').replace(/(ch|sh|x|ss)es$/, '$1').replace(/([^s])s$/, '$1');
/** the words of a name, each in the singular @param {string} s */
const words = s => s.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^A-Za-z]+/).map(single).filter(Boolean);
/** Of which kind a thing is by its name: the number of the kind whose name it ends with, from 1 on, and 0 where that is none, or where the name of another stands in it too: a table booking is a booking. A kind may have two names: "Contacts and Customers"
    @param {string[]} kinds @returns {(title: string) => number} */
function naming(kinds) {
  const names = kinds.flatMap((k, i) => k.split(/\s*(?:,|&|\band\b)\s*/).map(n => ({ i, w: words(n) })).filter(n => n.w.length));
  return title => { const ws = words(String(title || '')), hits = []; for (const n of names) for (let a = 0; a + n.w.length <= ws.length; a++) if (n.w.every((w, j) => ws[a + j] === w)) hits.push({ i: n.i, a, end: a + n.w.length });
    const of = new Set(hits.filter(h => !hits.some(o => o !== h && o.end - o.a > h.end - h.a && o.a <= h.a && o.end >= h.end)).map(h => h.i)); return of.size === 1 && hits.some(h => h.end === ws.length) ? [...of][0] + 1 : 0; };      // (a longer name counts before the one within it: a phone number is no number)
}
/** what a question asks, so that the same one is known again in another form: its words, without signs and numbers @param {any} title */
const asked = title => String(title || '').toLowerCase().replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
/** The words that so many names of skills begin with that they say what is done, and not to what: "Get", "List". Each begins more than one name in a thousand
    @param {Map<string, number>} begins how many names begin with each word @param {number} names how many there are */
const doing = (begins, names) => new Set([...begins].filter(([, n]) => n > 2 && n * 1000 > names).map(([w]) => w));
/** What a skill is done to, by its name: the same for "Get invoice" and "Delete invoices" @param {string} title @param {Set<string>} does what such names begin with */
const thing = (title, does) => { const all = words(title), some = all.filter(w => w.length > 1), ws = some.length > 1 ? some : all; return (ws.length > 1 && does.has(ws[0]) && (ws.length > 2 || !does.has(ws[1])) ? ws.slice(1) : ws).join(' ') || title.toLowerCase(); };      // (a company search is a search of companies, and no search of everything)
/** What a model answers a line each, "12: 7": Map('12' → '7') @param {any} said @returns {Map<string, string>} */
const pairs = said => new Map(String(said || '').split('\n').map(l => /^\W*([a-z]?\d+)\s*[:=)-]\s*(.+?)\s*$/i.exec(l)).filter(m => !!m).map(m => [m[1].toLowerCase(), m[2]]));
/** the number in such an answer, of as many as there are; 0 where it names none of them @param {any} v @param {number} most */
const pick = (v, most) => { const n = N((/\d+/.exec(String(v || '')) || [])[0]); return n >= 1 && n <= most ? n : 0; };
/** a list in questions no longer than so many characters, and no more than so many at once @template T @param {T[]} list @param {(x: T) => number} long @param {{ chars: number, most: number }} how @returns {T[][]} */
function parts(list, long, { chars, most }) { const out = /** @type {any[][]} */ ([]); let now = /** @type {any[]} */ ([]), n = 0; for (const x of list) { const l = long(x); if (now.length && (n + l > chars || now.length >= most)) { out.push(now); now = []; n = 0; } now.push(x); n += l; } return now.length ? [...out, now] : out; }

/** words in one line, and no more than so many characters of them @param {any} v @param {number} most */
const line = (v, most) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, most);
/** the first line of an intent that says something, and does not only reference @param {any} body */
const titleOf = body => line(String(body || '').split('\n').find(l => l.trim() && !/^[^\w]{0,2}[@#]\w+/.test(l.trim())) || '', 200);
/** the words of an intent, without the lines that only reference something @param {any} body @param {number} most */
const ONLY = /^\s*[^\w\s]{0,2}[@#]\w+(\s+(\S+|"[^"]*"))?\s*$/, plain = (body, most) => line(String(body || '').split('\n').filter(l => !ONLY.test(l)).join(' '), most);
/** ...and the same line by line, as it was written: where one sentence ends and the next begins @param {any} body @param {number} most */
const laid = (body, most) => String(body || '').split('\n').filter(l => l.trim() && !ONLY.test(l)).map(l => l.replace(/\s+/g, ' ').trim()).join('\n').slice(0, most);
module.exports = { GAP, line, titleOf, plain, laid, letters, open, wordsOf, common, start, gather, gathered, naming, words, doing, thing, asked, pairs, pick, parts };
