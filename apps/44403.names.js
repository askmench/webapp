// App 44403 on mench.com: New (@New, born @NewIdea). What Mench is, in full: https://mench.com/about
// The names in an intent that have no @ before them, found while it is written: by a rule, and by no AI model.
'use strict';
/* Who writes of Airbnb means @Airbnb. So what stands in the words by the name of an entity is offered while they are written, and what is ticked is referenced as the intent is published, in a line of its own that
   says for which words it stands:

     @Airbnb "Airbnb"         the words stay as they were written, and are the link (rich, page/intents.js)
     @TalkToGenie "Genie"     what its writer calls it. Said once, it is known: whoever wrote that is not asked again what they mean by it

   Which words are a name is not ours to say, and no list of words says it. Mench knows how each is written there (usage): one that stands in the middle of a sentence with a capital nearly every time is a name, however
   it is typed here, and one that seldom has one is a word like any other. Of that one a capital in the middle of a sentence says that it may be a name (Render), and at the start of one it says nothing.

     sure     such a name, and one entity by it, or one that is far better known than the rest: ticked
     asked    a word like any other with a capital; several entities by that name; the name of a place that is a first name too; and somebody who is told once they are named. Nothing is ticked: one press says which, or none

   Found are the entities of the kinds that stand under @FoundAsItIsTyped, and whatever its writer referenced before. Not one whose reference does more than name it: a part of the site (an app, a form, an AI model, which
   would answer), a project, which the intent would belong to, a language, which it would be written in, and a connection. And nothing that a connection brought in: that somebody is a guest is no news for a public intent.
   A word its writer said no to stays a word for them (@WordsThatStayWords). */
const mench = require('../interactions'), spaces = require('../spaces'), facts = require('./5736774.facts'), entities = require('../entities');
const { made } = require('../memory'), { same } = require('./7880057'), { MENTION, INCLUDE } = require('../ids');
const N = Number, LIST = 'FoundAsItIsTyped', WORDS = 'WordsThatStayWords', LONG = 6, SMALL = 4, DAY = 86400000;      // LONG: how many words a name has at the most, and SMALL one that is written with no capital
const MAY = require('../numbers')({ names: 'NamesFoundInAnIntent', often: 'ShareOfCapitalsInAName', seen: 'TimesAWordIsSeen', read: 'IntentsReadForWords', asked: 'NamesLookedUpAtOnce' });

/* ---------- pure ---------- */
const WORD = /[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}_&+.'’-]*[\p{L}\p{N}\p{M}+])?/gu;
// what is no word of its writer's: code, addresses, whatever is referenced already, and a line that begins with a reference
const NOT = [/```[^]*?(?:```|$)/g, /`[^`\n]*`/g, /\b(?:https?:\/\/|www\.)\S+/gi, /[^\s@]+@[^\s@]+\.\w+/g, /^[ \t]*[^\w\s]{0,3}[@#][A-Za-z0-9].*$/gm, /(?:^|(?<=[\s(\[{"']))[+\-!?:;.,|=_~^*]{0,3}[@#][A-Za-z0-9][A-Za-z0-9._]*/gm];
const masked = text => NOT.reduce((t, rx) => t.replace(rx, m => m.replace(/[^\n]/g, '\u0001')), String(text || ''));
const upper = w => /^\p{Lu}/u.test(w), letters = w => (w.match(/\p{L}/gu) || []).length;
/* The words of a text, line by line, each { w, at, mid: it stands in the middle of a sentence, so that a capital says something, loud: nearly all of its line is in capitals }. Where nearly every long word of a line begins with one, as in a headline, none says anything; in a list of names, with its commas, each does */
function wordsOf(text) {
  const out = []; let from = 0;
  for (const line of masked(text).split('\n')) {
    const all = [...line.matchAll(WORD)].map(m => ({ w: m[0], at: from + m.index, before: line.slice(0, m.index) })), long = all.slice(1).filter(x => letters(x.w) > 3), headline = long.length > 1 && long.filter(x => !upper(x.w)).length <= long.length * 0.2 && line.split(',').length < 3;
    const ls = (line.match(/\p{L}/gu) || []).length, loud = ls > 7 && (line.match(/\p{Lu}/gu) || []).length > ls * 0.7;
    out.push(all.map((x, i) => ({ w: x.w, at: x.at, loud, mid: !headline && !loud && i > 0 && /[\p{L}\p{N},)’'&/][ \t]+$/u.test(x.before), next: i > 0 && /^[ \t]$/.test(line.slice(all[i - 1].at - from + all[i - 1].w.length, x.at - from)) }))); from += line.length + 1;
  }
  return out;
}
const plainly = w => w.replace(/['’]s$/i, '').toLowerCase();
/* How much one word says that it is a name: 3 it is one, 2 it may be one (a word like any other, with a capital in the middle of a sentence), 1 nobody has seen it, and it stands at the start, 0 it is none. share(word): how often it has a capital in the
   middle of a sentence, of all the times it stands there; undefined where it was seen too seldom to say */
function saysName(x, share) {
  const s = share(plainly(x.w)); if (!x.loud && letters(x.w) && (/[\p{Ll}\p{N}]\p{Lu}/u.test(x.w) || /\p{N}/u.test(x.w) || /\p{L}\.\p{L}/u.test(x.w))) return 3;      // GitHub, LOFT-5, GPT-6, airbnb.com
  if (s !== undefined && s >= MAY.often / 100) return 3; if (x.loud || !upper(x.w)) return 0; return x.mid ? (s === undefined ? 3 : 2) : s === undefined ? 1 : 0;
}
/* The stretches of a text that may be a name, the longest first: [{ says: as it is written, name: as it is looked up, at, end, how: 3, 2 or 1, n: of how many words }]. One of several words begins and ends with a capital, a number or a name, and
   what stands between is that or a short word: Bank of Canada, iPhone 16. Written all small it is looked for too where one of them is a name: talk to genie */
function stretches(text, share) {
  const out = [];
  for (const line of wordsOf(text)) { const how = line.map(x => saysName(x, share)), big = line.map((x, k) => (!x.loud && upper(x.w)) || !letters(x.w) || (how[k] === 3 && !x.loud && x.w !== x.w.toLowerCase())), cap = line.map(x => !x.loud && upper(x.w));
    for (let i = 0; i < line.length; i++) for (let j = i; j < Math.min(line.length, i + LONG) && (j === i || line[j].next); j++) {
      const of = line.slice(i, j + 1), end = line[j].at + line[j].w.length, says = text.slice(of[0].at, end).replace(/['’]s$/i, ''), at = [...of.keys()].map(k => i + k), some = at.some(k => how[k] === 3);
      const is = i === j ? how[i] : at.some(k => cap[k]) ? (big[i] || how[i] === 3) && (big[j] || how[j] === 3) && at.every(k => big[k] || how[k] === 3 || letters(line[k].w) < 4) && (some || at.some(k => k > i && cap[k] && line[k].mid) || (at.some(k => how[k] === 1) && at.some(k => !letters(line[k].w)))) ? 3 : 0 : some && of.length <= SMALL ? 3 : 0;
      if (!is || letters(says) < (i === j && /^\p{L}+$/u.test(says) ? 3 : 2)) continue; const one = { says, name: says, at: of[0].at, end: of[0].at + says.length, how: is, n: of.length }; out.push(one);
      const site = i === j && /^([\p{L}\p{N}-]{3,})\.\p{L}{2,}$/u.exec(says); if (site) out.push({ ...one, name: site[1] });      // airbnb.com is Airbnb, where nothing goes by the whole of it
    } }
  return out.sort((a, b) => b.n - a.n || b.how - a.how || a.at - b.at);
}
/* What each stretch is taken to be, each once and none inside another: [{ says, of: [entity], on }]. of(stretch): the entities by that name, the likeliest first, each { id, known: how well known, the smaller the better, used: its writer referenced it
   before, tells: naming it tells somebody }; first(word): is it somebody's first name too; meant(says): the one its writer meant by these words before; no(says): they said that these stay words */
function decide(list, { of, first = () => false, meant = () => null, no = () => false }) {
  const taken = [], seen = new Set(), ids = new Set(), out = [];
  for (const s of list) {
    if (taken.some(t => s.at < t.end && t.at < s.end)) continue; const before = meant(s.says), all = of(s), here = before ? [before, ...all.filter(e => e.id !== before.id)] : all; if (!here.length) continue; taken.push(s);
    const k = same(s.says); if (seen.has(k) || no(s.says) || ids.has(here[0].id)) continue; seen.add(k); const [a, b] = here;
    const alone = !b || (a.used && !b.used) || (!!a.known && (!b.known || b.known >= a.known * 2)), on = !a.tells && (!!before || (s.how !== 2 && alone && !(s.n === 1 && !a.used && first(s.says)))); ids.add(a.id);
    out.push({ says: s.says, at: s.at, of: here.slice(0, 3), on });
  }
  return out.sort((a, b) => a.at - b.at);
}

/* q: a read;  things: the entity behind a name (apps/7880057.js);  parts(ids): which are parts of the site (apps/7723776.context.js);  people(ids): which have an account;  languages(): the numbers of the languages;  connections(): those of the connections */
module.exports = ({ q, things, parts, people, languages, connections, idsOf, now = Date.now, log = () => {} }) => {
  const at = async () => { const k = await idsOf(q, [LIST, WORDS, 'KnownPeople', 'ActiveMembers', 'PMSGuests', 'Guests']); return { list: N(k[LIST.toLowerCase()]) || 0, words: N(k[WORDS.toLowerCase()]) || 0, known: N(k.knownpeople) || 0, folk: [k.knownpeople, k.activemembers, k.pmsguests, k.guests].map(N).filter(Boolean) }; };
  /* How each word is written on Mench, as its newest intents have it: word → the share of capitals. One that is seen seldom is not among them. It takes the database a second or two, and changes with the months: so it is read once
     a day, behind whoever asks. Until it was read the first time a capital alone says what is a name */
  const held = { at: 0, map: new Map(), busy: null };
  const read = async () => new Map((await q(`SELECT x.w, x.big::float8 / x.n AS share FROM (SELECT lower(m[1]) AS w, count(*) AS n, count(*) FILTER (WHERE m[1] ~ '^[[:upper:]]') AS big
      FROM (SELECT regexp_matches(left(b.body, 4000), '(?<=[[:lower:],] )([[:alpha:]]{3,30})', 'g') AS m FROM (SELECT p.body FROM mench.active_intents p WHERE p.body IS NOT NULL ORDER BY p.id DESC LIMIT ${Math.floor(MAY.read)}) b) y GROUP BY 1) x WHERE x.n >= ${Math.floor(MAY.seen)}`)).map(r => [r.w, N(r.share)]));
  const usage = () => { if (!held.busy && now() - held.at > DAY) held.busy = read().then(map => { Object.assign(held, { map, at: now(), busy: null }); }, e => { Object.assign(held, { at: now() - DAY + 600000, busy: null }); log('[new] how words are written was not read: ' + String(e && e.message).slice(0, 160)); }); return held.map; };
  // the lists whose entities are found, each kind with those under it where the link that places it says 2
  const kinds = () => made('the kinds of entity found as they are typed', async () => {
    const { list } = await at(); if (!list) return []; const top = await entities.under(q, list), deep = top.filter(k => N(k.value) > 1).map(k => k.id);
    return [...top.map(k => k.id), ...(deep.length ? (await mench.links(q, { entity_type: INCLUDE, entity_in: deep, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)) : [])];
  });

  /** The names in `text` for whoever writes it: [{ says, of: [{ h, t, c, a: its first line, tells }], on }]. `had`: the numbers of what the text references already */
  async function found(me, text, had = []) {
    if (!me || !me.id || me.viaKey || me.viaLoop) return []; const k = await at(); if (!k.list) return [];
    const how = usage(), share = w => how.get(w), list = stretches(text, share), names = [...new Map(list.map(s => [same(s.name), s.name])).values()].slice(0, MAY.asked); if (!names.length) return [];
    const hits = await things.found(names.map(name => ({ name })), { me }), byName = new Map(names.map((name, i) => [same(name), hits[i]])), ids = [...new Set(hits.flat().map(u => u.id))].filter(id => !had.includes(id)); if (!ids.length) return [];
    const p = await spaces.now(), [part, human, said, set, tongues, linked] = await Promise.all([parts(ids), people(ids), kinds(), mench.links(q, { entity_type: INCLUDE, entity_out: ids, entity_in: mench.SOME, alone: true }, 'l.entity_out AS id, l.entity_in AS list'), languages(), connections()]);
    const under = new Set(said), lists = new Map(); for (const r of set) lists.set(N(r.id), [...(lists.get(N(r.id)) || []), N(r.list)]);
    const rank = await facts.rank(q, 'u'), more = new Map((await mench.entities(q, { id: ids, given: { me: N(me.id) } }, `u.id, ${rank} AS known, EXISTS (SELECT 1 FROM (SELECT x.entity_creator FROM mench.active_links x WHERE x.entity_in = u.id AND x.entity_type = ${MENTION} AND x.intent_in IS NOT NULL ORDER BY x.id DESC LIMIT 500) y WHERE y.entity_creator = :me) AS used`)).map(r => [N(r.id), { known: N(r.known) || 0, used: !!r.used }]));
    const mates = new Set([...p.byId.values()].filter(t => t.people.has(N(me.id))).flatMap(t => [...t.people.keys()]));
    const fits = u => { const m = more.get(u.id); if (!m || (part.has(u.id) && !(lists.get(u.id) || []).some(l => under.has(l))) || p.byId.has(u.id) || tongues.has(u.id) || linked.has(u.id) || u.id === N(me.id)) return null;
      const tells = human.has(u.id); if (tells ? !(mates.has(u.id) || m.used) : !(m.used || (lists.get(u.id) || []).some(l => under.has(l)))) return null; return { id: u.id, h: u.handle, t: u.name, c: u.cover, a: u.says, ...m, tells: tells || undefined }; };
    const of = s => (byName.get(same(s.name)) || []).map(fits).filter(Boolean).sort((a, b) => Number(b.used) - Number(a.used) || (a.known || Infinity) - (b.known || Infinity));
    const live = list.filter(s => of(s).length); if (!live.length) return []; const single = [...new Set(live.filter(s => s.n === 1).map(s => s.says.toLowerCase()))];
    const [first, meant, no] = await Promise.all([firstNames(single, k), before(me, live.map(s => s.says), ids), stay(me, k)]);
    return decide(live, { of, first: w => first.has(w.toLowerCase()), meant: w => { const id = meant.get(w.toLowerCase()); return (id && of({ name: w }).find(e => e.id === id)) || null; }, no: w => no.has(w.toLowerCase()) })
      .slice(0, MAY.names).map(x => ({ says: x.says, on: x.on || undefined, of: x.of.map(e => ({ h: e.h, t: e.t, c: e.c, a: e.a || undefined, tells: e.tells })) }));
  }
  // which of these words somebody has for a first name: one of a few people or guests whose name begins with it
  async function firstNames(words, k) {
    if (!words.length || !k.folk.length) return new Set();
    return new Set((await q(`SELECT w.w FROM unnest($1::text[]) AS w(w) WHERE EXISTS (SELECT 1 FROM (SELECT u.id FROM mench.active_entities u WHERE lower(coalesce(u.name, '')) LIKE replace(replace(w.w, '%', ''), '_', '') || ' %' LIMIT 60) x
      JOIN mench.active_links l ON l.entity_out = x.id AND l.entity_in = ANY($2::bigint[]) AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL)`, [words, k.folk])).map(r => r.w));
  }
  // what their writer meant by these words before: words → the number of the entity. Each such reference says for which words it stands
  async function before(me, words, ids) {
    const rows = await mench.links(q, { entity_type: MENTION, entity_in: ids, intent_in: mench.SOME, entity_creator: me.id, value: [...new Set(words.flatMap(w => ['"' + w + '"', '"' + w.toLowerCase() + '"']))] }, 'l.entity_in AS id, lower(btrim(l.value, \'"\')) AS says', 'l.id'); return new Map(rows.map(r => [r.says, N(r.id)]));
  }
  // the words this member said no to
  const stay = async (me, k) => new Set(k.words ? (await mench.links(q, { entity_type: INCLUDE, entity_in: k.words, entity_out: me.id, alone: true, value: mench.SOME }, 'l.value')).map(r => String(r.value).toLowerCase()) : []);
  return { found, usage, kinds, ready: () => { usage(); return held.busy; } };
};
Object.assign(module.exports, { stretches, wordsOf, saysName, decide, LIST, WORDS });
