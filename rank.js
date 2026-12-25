// A ranking: several models rank the same things, and the ledger holds every order.
//
// "Because all these different models are trying to rank the same eight products, one of them would first go and create
// these eight products on the Mench chain as entities, because that's what they are... then each model would simply output
// the ranks of those entities, with a number next to them... What we don't want to happen is that they each go and, at
// the same time, create different entities for the same vacuum."
//
// So a ranking is three kinds of intent under the intent that asked, each written in the Mench protocol and nothing else:
//
//   the list      one model goes first (ai.js chooses which). It reads the intent and what it shows, and names the things
//                 to rank. Each becomes an entity, made once, or is found again by its name. Its intent references @RankedThings,
//                 then each thing on a line of its own with what the intent says of it as the rest of the line, then
//                 @AIRanking with who listed them and why.
//   a ranking     every model asked ranks those same entities. Its answer ends with one line for each: the entity, a space,
//                 its place ("@DysonR2 1"). That is a mention with a value, as any intent may write: so a person may
//                 reply with an order of their own in the same lines, and theirs is read with the models'.
//   the sum-up    the model that listed answers the intent itself with every order in view. The places by average are
//                 worked out here, by arithmetic, and written under it.
//
// Nothing in this file reads the ledger or asks a service: it is handed what a model wrote, or what the ledger holds,
// and hands back what it means. ai.js does the reading and the writing.
'use strict';
const N = Number;
const MOST = Object.assign(require('./numbers')({ things: 'ThingsInARanking', name: 'CharactersInARankedName', about: 'CharactersAboutARankedThing', facts: 'CharactersOfFactsInARanking',
  handleWords: 'WordsInAHandleFromAName', handle: 'CharactersInAHandleFromAName' }), { place: 999 });

// What asks for a ranking is a reference to @AIRanking in the intent, and nothing else (ai.js). No word of the intent asks
// for one: what an intent asks of an AI is said by an entity it references, which the ledger names and anyone can see, never
// by a word this code picked.

// One line of plain words: nothing an intent would read as a reference, no line breaks, no more than `most` characters.
const plain = (v, most) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028\u2029]+/g, ' ').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, most).trim();
// What two names share when they name the same thing: their letters and digits, whatever the spacing, case and marks.
const key = name => String(name ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '');

// What a new thing's handle is made from: the first five words of its name, their letters and digits alone, forty
// characters at most. A store names a thing at length ("... with PowerBoost Charging and 30,000 Pa Suction Power"); its
// first words tell it apart, and a handle is written on every line that places it. ai.js takes the next free number
// where somebody holds the handle already.
const handleFor = name => String(name ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean).slice(0, MOST.handleWords).join('').slice(0, MOST.handle);

// the JSON a model wrote, or null: it may stand in a code fence, or between words
function read(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim(), bare = words.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = bare.indexOf('{'), b = bare.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { const j = JSON.parse(bare.slice(a, b + 1)); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch (e) { return null; }
}

// The things a model listed: [{ name, about, facts, handle }], each once, twelve at most, in the order it gave them.
// `handle` is set only where the model says the intent itself names that thing with an @handle; ai.js checks it against
// the entities the intent really references. A thing needs a name with a letter or a digit in it.
function thingsOf(raw) {
  const j = typeof raw === 'string' ? read(raw) : raw, list = j && Array.isArray(j.things) ? j.things : [], seen = new Set(), out = [];
  for (const x of list) {
    if (!x || typeof x !== 'object') continue;
    const name = plain(x.name, MOST.name), k = key(name);
    if (k.length < 2 || seen.has(k)) continue;
    seen.add(k);
    const handle = String(x.handle ?? '').trim().replace(/^@/, '');
    out.push({ name, about: plain(x.about, MOST.about), facts: plain(x.facts, MOST.facts), handle: /^[A-Za-z0-9]{1,60}$/.test(handle) && /[A-Za-z]/.test(handle) ? handle : '' });
    if (out.length >= MOST.things) break;
  }
  return out;
}

// The order a model gave: [{ handle, n }] with n from 1, for the handles that are on the list, each once, in its order.
// `handles`: the things' handles as the ledger has them. A name the list does not hold is passed over; so is a
// second mention of one. A model may write a handle with its @, or the thing's own name: `names` (handle → name).
function ranksOf(raw, handles, names = {}) {
  const j = typeof raw === 'string' ? read(raw) : raw, given = j && Array.isArray(j.ranks) ? j.ranks : [];
  const byLow = new Map(handles.map(h => [String(h).toLowerCase(), h])), byName = new Map(Object.entries(names).map(([h, n]) => [key(n), h]).filter(([k]) => k));
  const seen = new Set(), out = [];
  for (const x of given) {
    const said = String((x && typeof x === 'object' ? x.handle ?? x.thing ?? x.name : x) ?? '').trim().replace(/^@/, '');
    const h = byLow.get(said.toLowerCase()) || byName.get(key(said));
    if (!h || seen.has(h)) continue;
    seen.add(h);
    out.push({ handle: h, n: out.length + 1 });
  }
  return out;
}

// What a model says of things that were chosen already. `given`: [{ id, handle, name }], the entities an intent references
// that are things on the ledger: its writer chose them before publishing (ai.js: readDraft), so they are the set, every
// one of them and no other. The model that goes first is asked for an entry for each, with its handle; it may name one
// by its name instead, or by a shorter or longer form of that name. Each given thing is handed back in its own order
// with the facts of the entry that is plainly its own: the same handle; else the same name, whatever its spacing and
// case; else the one entry whose name holds its name or is held by it, where that fits no other. An entry adds no
// thing and is used once. A thing the model said nothing of keeps its place, with no facts.
// An intent references more than the things it asks to rank: the shop that sells them, their maker, a place. The reading
// before publishing makes each of those an entity as well, so the model that goes first may say of an entry that it is
// not one of the things to rank ("ranked": false): that entity is handed back with `ranked: false` and no facts, and the
// run leaves it out. Only an entry that is plainly a given thing's own can say so, and a set is two things at least:
// where fewer would be left, nothing is left out.
function factsFor(raw, given) {
  const j = typeof raw === 'string' ? read(raw) : raw, list = j && Array.isArray(j.things) ? j.things.filter(x => x && typeof x === 'object') : [];
  const said = list.map(x => ({ handle: String(x.handle ?? '').trim().replace(/^@/, '').toLowerCase(), k: key(x.name), facts: plain(x.facts, MOST.facts), out: x.ranked === false || /^(false|no)$/i.test(String(x.ranked ?? '').trim()), used: false }));
  const out = (given || []).map(g => ({ id: g.id, handle: g.handle, name: g.name || g.handle, facts: null, hk: String(g.handle).toLowerCase(), k: key(g.name || g.handle) }));
  const give = (o, e) => { e.used = true; o.facts = e.facts; o.out = e.out; };
  for (const o of out) { const e = said.find(s => !s.used && (s.handle === o.hk || (s.k && s.k === o.hk))); if (e) give(o, e); }
  for (const o of out) if (o.facts === null && o.k) { const e = said.find(s => !s.used && s.k === o.k); if (e) give(o, e); }
  // (how much of a name an entry shares with a thing: the length of the shorter where one holds the other, six characters or more; the entry that shares most with a thing is its own where that thing shares most with it, and neither is a tie)
  const over = (o, s) => o.k.length > 5 && s.k.length > 5 && (s.k.includes(o.k) || o.k.includes(s.k)) ? Math.min(o.k.length, s.k.length) : 0;
  const top = (list, score) => { const by = list.map(x => [x, score(x)]).filter(p => p[1] > 0).sort((p, r) => r[1] - p[1]); return by.length && (by.length === 1 || by[0][1] > by[1][1]) ? by[0][0] : null; };
  for (const o of out) if (o.facts === null) {
    const e = top(said.filter(s => !s.used), s => over(o, s));
    if (e && top(out.filter(x => x.facts === null), x => over(x, e)) === o) give(o, e);
  }
  const left = out.filter(o => o.out).length, keep = out.length - left > 1;
  return out.map(o => o.out && keep ? { id: o.id, handle: o.handle, name: o.name, facts: '', made: false, ranked: false } : { id: o.id, handle: o.handle, name: o.name, facts: o.facts || '', made: false });
}

// A place an intent wrote for a thing: the whole value of the mention is a whole number from 1. Anything else (a price,
// a sentence, "1 of 8") is not a place. Returns the number, or null.
const placeOf = value => { const m = /^\s*(\d{1,3})\s*$/.exec(String(value ?? '')); const n = m ? N(m[1]) : 0; return n >= 1 && n <= MOST.place ? n : null; };

// The table of a ranking. things: [{ id, ... }] in the list's order. columns: [{ ..., ranks: Map(thing id → place) }].
// Each thing is given the places each column gave it (null where one gave none), how many ranked it, and its average
// place. The order is by average place, lowest first; of equals, the one placed first more often, then the one with the
// better best place, then the list's own order. Two things with the same average and the same record share a place
// (1, 2, 2, 4). A thing nobody ranked comes last and has no place.
function tableOf(things, columns) {
  const rows = things.map((t, at) => {
    const got = columns.map(c => { const n = c.ranks instanceof Map ? c.ranks.get(t.id) : (c.ranks || {})[t.id]; return Number.isFinite(N(n)) && N(n) >= 1 ? N(n) : null; });
    const had = got.filter(n => n !== null), mean = had.length ? had.reduce((a, b) => a + b, 0) / had.length : null;
    return { ...t, at, ranks: got, count: had.length, mean, firsts: had.filter(n => n === 1).length, best: had.length ? Math.min(...had) : null };
  });
  const same = (a, b) => a.mean !== null && b.mean !== null && Math.abs(a.mean - b.mean) < 1e-9 && a.firsts === b.firsts && a.best === b.best;
  rows.sort((a, b) => (a.mean === null) - (b.mean === null) || (a.mean ?? 0) - (b.mean ?? 0) || b.firsts - a.firsts || (a.best ?? 0) - (b.best ?? 0) || a.at - b.at);
  let place = 0;
  rows.forEach((r, i) => { if (r.mean === null) { r.place = null; return; } place = i && same(rows[i - 1], r) ? rows[i - 1].place : i + 1; r.place = place; });
  return rows.map(({ at, firsts, best, ...r }) => ({ ...r, mean: r.mean === null ? null : Math.round(r.mean * 100) / 100 }));
}
// an average place as it is said: one decimal, always ("1.0", "2.5"), so it is never read as a place itself
const meanSays = mean => (Math.round(N(mean) * 10) / 10).toFixed(1);

// @AIRanking referenced with no AI app beside it: every app its writer connected ranks, as with @AllAIAgents. `apps`: the
// AI apps and commands as ai.apps() lists them; `refs`: the ids of the entities the intent references; `rankId`: @AIRanking;
// `named`: how many versions of an app the intent names itself. A command that only says something beside an AI app
// (`beside`: @DeepThinking and the like) is no AI app beside it, so "@AIRanking @DeepThinking" still asks them all.
const alone = (apps, refs, rankId, named = 0) => !N(named) && !(apps || []).some(a => a.id !== rankId && !a.beside && refs.includes(a.id));

module.exports = { MOST, plain, key, handleFor, factsFor, read, thingsOf, ranksOf, placeOf, tableOf, meanSays, alone };
