// App 44403 on mench.com: New (@New, born @NewIdea). What Mench is, in full: https://mench.com/about
// The names in an intent that have no @ before them, found while it is written: by a rule, and by no AI model.
'use strict';
/* Who writes of Airbnb means @Airbnb. So what stands in the words by the name of an entity is offered while they are written, and what is ticked is referenced as the intent is published, in a line of its own that
   says for which words it stands:

     @Airbnb "Airbnb"         the words stay as they were written, and are the link (rich, page/intents.js)
     @TalkToGenie "Genie"     what its writer calls it. Said once, it is known: whoever wrote that is not asked again what they mean by it

   Which words are a name is not ours to say, and no list of words says it. Mench knows how each is written there (usage): one that stands in the middle of a sentence with a capital nearly every time is a name, however
   it is typed here, and one that seldom has one is a word like any other. Of that one a capital in the middle of a sentence says that it may be a name (Render), and at the start of one it says nothing.

     sure     such a name, and the entity whose handle it is, where no other goes by it or that one is far better known: ticked
     asked    a word like any other with a capital; several entities by that name; the name of a place that is a first name too; and somebody who is told once they are named. Nothing is ticked: one press says which, or none
     nothing  where the one with that very handle is left out, no other by that name is offered: August is the month, and not the town nor the locks. Nor is one word that only a band or somebody known goes by (@FoundByTwoWordsOrMore): Thursday

   Found are the entities of the kinds that stand under @FoundAsItIsTyped, and whatever its writer referenced before. Not one whose reference does more than name it: a part of the site (an app, a form, an AI model, which
   would answer), a project, which the intent would belong to, a language, which it would be written in, and a connection. And nothing that a connection brought in: that somebody is a guest is no news for a public intent.
   A home its writer looks after is found by its nickname, in what is kept to a project that has it: what it is called is for those who work there.
   A word its writer said no to stays a word for them (@WordsThatStayWords), each in a link of its own. */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), spaces = require('../spaces'), facts = require('./5736774.facts'), entities = require('../entities');
const together = require('../together'), { made } = require('../memory'), { same } = require('./7880057'), { MENTION, INCLUDE } = require('../ids');
const N = Number, LIST = 'FoundAsItIsTyped', LONGER = 'FoundByTwoWordsOrMore', WORDS = 'WordsThatStayWords', LONG = 6, SMALL = 4, DAY = 86400000;      // LONG: how many words a name has at the most, and SMALL one that is written with no capital
const MAY = require('../numbers')({ names: 'NamesFoundInAnIntent', often: 'ShareOfCapitalsInAName', seen: 'TimesAWordIsSeen', read: 'IntentsReadForWords', asked: 'NamesLookedUpAtOnce', words: 'WordsAMemberKeeps', far: 'TimesBetterKnownToBeMeant' });

/* ---------- pure ---------- */
const said = s => String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();      // a name as it is said: Montréal is montreal, LOFT-5 is loft 5, and Black Rock is not BlackRock
const WORD = /[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}_&+.'’-]*[\p{L}\p{N}\p{M}+])?/gu;
// what is no word of its writer's: code, addresses, whatever is referenced already, and a line that begins with a reference
const NOT = [/```[^]*?(?:```|$)/g, /`[^`\n]*`/g, /\b(?:https?:\/\/|www\.)\S+/gi, /[^\s@]+@[^\s@]+\.\w+/g, /^[ \t]*[^\w\s]{0,3}[@#][A-Za-z0-9].*$/gm, /(?:^|(?<=[\s(\[{"']))[+\-!?:;.,|=_~^*]{0,3}[@#][A-Za-z0-9][A-Za-z0-9._]*/gm];
const masked = text => NOT.reduce((t, rx) => t.replace(rx, m => m.replace(/[^\n]/g, '\u0001')), String(text || ''));
const upper = w => /^\p{Lu}/u.test(w), letters = w => (w.match(/\p{L}/gu) || []).length;
/* The words of a text, line by line, each { w, at, mid: it stands in the middle of a sentence, so that a capital says something, loud: nearly all of its line is in capitals }. Where every word of a line that has three letters or more begins with one, as in a headline, none says anything; in a list of names, with its commas, each does */
function wordsOf(text) {
  const out = []; let from = 0;
  for (const line of masked(text).split('\n')) {
    const all = [...line.matchAll(WORD)].map(m => ({ w: m[0], at: from + m.index, before: line.slice(0, m.index) })), long = all.slice(1).filter(x => letters(x.w) > 2), headline = long.length > 2 && long.every(x => upper(x.w)) && line.split(',').length < 3;
    const ls = (line.match(/\p{L}/gu) || []).length, loud = ls > 7 && (line.match(/\p{Lu}/gu) || []).length > ls * 0.7;
    out.push(all.map((x, i) => ({ w: x.w, at: x.at, loud, mid: !headline && !loud && i > 0 && /[\p{L}\p{N},)’'&/][ \t]+$/u.test(x.before), next: i > 0 && /^[ \t]$/.test(line.slice(all[i - 1].at - from + all[i - 1].w.length, x.at - from)) }))); from += line.length + 1;
  }
  return out;
}
/* The words of a text alone, for a place that shows nothing but words (the list of Messages, an email): without the lines that say for which of them an entity stands, as their reader is not shown them either (page/meant.js) */
const STANDS = /^[ \t]*@[A-Za-z0-9]{1,80}[ \t]+"([^"\n[\]]{1,120})"[ \t]*$/;
function wordsAlone(text) { const lines = String(text || '').split('\n'), rest = lines.filter(l => !STANDS.test(l)).join('\n'); return lines.filter(l => { const m = STANDS.exec(l); return !m || !rest.includes(m[1]); }).join('\n'); }
const plainly = w => w.replace(/['’]s$/i, '').toLowerCase();
/* How much one word says that it is a name: 3 it is one, 2 it may be one (a word like any other, with a capital in the middle of a sentence), 1 nobody has seen it, and it stands at the start, 0 it is none. share(word): how often it has a capital in the
   middle of a sentence, of all the times it stands there; undefined where it was seen too seldom to say */
function saysName(x, share) {
  const s = share(plainly(x.w)); if (!x.loud && letters(x.w) && (/[\p{Ll}\p{N}]\p{Lu}/u.test(x.w) || /\p{N}/u.test(x.w) || /\p{L}\.\p{L}/u.test(x.w))) return 3;      // GitHub, LOFT-5, GPT-6, airbnb.com
  if (s !== undefined && s >= MAY.often / 100) return 3; if (x.loud || !upper(x.w)) return 0; return x.mid ? (s === undefined ? 3 : 2) : s === undefined ? 1 : 0;
}
/* The stretches of a text that may be a name, the longest first: [{ says: as it is written, name: as it is looked up, at, end, how: 3, 2 or 1, n: of how many words, part: one word of several that stand there as one name, as Rock does in Black Rock City }]. One of several words begins and ends with a capital, a number or a name, and
   what stands between is that or a short word: Bank of Canada, iPhone 16. Written all small it is looked for too where one of them is a name: talk to genie */
function stretches(text, share) {
  const out = [];
  for (const line of wordsOf(text)) { const how = line.map(x => saysName(x, share)), beside = k => k >= 0 && k < line.length && !line[k].loud && upper(line[k].w) && (k > 0 || how[k] === 3), big = line.map((x, k) => (!x.loud && upper(x.w)) || !letters(x.w) || (how[k] === 3 && !x.loud && x.w !== x.w.toLowerCase())), cap = line.map(x => !x.loud && upper(x.w));
    for (let i = 0; i < line.length; i++) for (let j = i; j < Math.min(line.length, i + LONG) && (j === i || line[j].next); j++) {
      const of = line.slice(i, j + 1), end = line[j].at + line[j].w.length, says = text.slice(of[0].at, end).replace(/['’]s$/i, ''), at = [...of.keys()].map(k => i + k), some = at.some(k => how[k] === 3);
      const is = i === j ? how[i] : at.some(k => cap[k]) ? (big[i] || how[i] === 3) && (big[j] || how[j] === 3) && at.every(k => big[k] || how[k] === 3 || letters(line[k].w) < 4) && (some || at.some(k => k > i && cap[k] && line[k].mid) || (at.some(k => how[k] === 1) && at.some(k => !letters(line[k].w)))) ? 3 : 0 : some && of.length <= SMALL ? 3 : 0;
      if (!is || letters(says) < (i === j && /^\p{L}+$/u.test(says) ? 3 : 2)) continue; const one = { says, name: says, at: of[0].at, end: of[0].at + says.length, how: is, n: of.length, part: (i === j && ((line[i].next && beside(i - 1)) || (i + 1 < line.length && line[i + 1].next && beside(i + 1)))) || undefined }; out.push(one);
      const site = i === j && /^([\p{L}\p{N}-]{3,})\.\p{L}{2,}$/u.exec(says); if (site) out.push({ ...one, name: site[1] });      // airbnb.com is Airbnb, where nothing goes by the whole of it
    } }
  return out.sort((a, b) => b.n - a.n || b.how - a.how || a.at - b.at);
}
/* The homes that stand in a text by their nickname, whatever its words have between them there: LOFT-5 is loft 5 too, and "5658 Elizabeth - Unit 3" has a line in the middle. One that is a single word without a number is found as any other name is.
   homes: [{ id, h, t: the nickname }] */
function homesIn(text, homes) {
  const t = masked(text), out = [];
  for (const home of homes) { const w = String(home.t || '').match(/[\p{L}\p{N}]+/gu) || []; if (w.length < 2 && !/\p{N}/u.test(w[0] || '')) continue;
    const m = new RegExp('(?<![\\p{L}\\p{N}@#])' + w.join('[^\\p{L}\\p{N}\\n"\\[\\]]{1,3}') + '(?![\\p{L}\\p{N}])', 'iu').exec(t); if (m) out.push({ says: m[0], name: home.t, at: m.index, end: m.index + m[0].length, how: 3, n: w.length, home }); }
  return out;
}
/* What each stretch is taken to be, each once and none inside another: [{ says, of: [entity], on }]. of(stretch): the entities by that name, the likeliest first, each { id, known: how well known, the smaller the better, used: its writer referenced it
   before, tells: naming it tells somebody, plain: its handle is that very name }; first(word): is it somebody's first name too; meant(says): the one its writer meant by these words before; no(says): they said that these stay words */
function decide(list, { of, first = () => false, meant = () => null, no = () => false }) {
  const taken = [], seen = new Set(), ids = new Set(), out = [];
  for (const s of list) {
    if (taken.some(t => s.at < t.end && t.at < s.end)) continue; const before = meant(s.says), all = of(s), here = before ? [before, ...all.filter(e => e.id !== before.id)] : all; if (!here.length) continue; taken.push(s);
    const k = same(s.says); if (seen.has(k) || no(s.says) || ids.has(here[0].id)) continue; seen.add(k); const [a, b] = here;
    const alone = !b || (a.used && !b.used) || (!!a.known && (!b.known || b.known >= a.known * MAY.far)), on = !a.tells && (!!before || (s.how !== 2 && !!(a.plain || a.used) && alone && !(s.n === 1 && !a.used && first(s.says)))); ids.add(a.id);
    if (!on && s.part && !a.used && !a.tells) continue;      // (a part of a longer name nobody here goes by is no question)
    out.push({ says: s.says, at: s.at, of: here.slice(0, 3), on });
  }
  return out.sort((a, b) => a.at - b.at);
}

/* q: a read;  things: the entity behind a name (apps/7880057.js);  parts(ids): which are parts of the site (apps/7723776.context.js);  people(ids): which have an account;  languages(): the numbers of the languages;  connections(): those of the connections;
   homes(me): the homes around a member, each { at: the projects its connection is shared with, all: its listings, { id, h, t } } (apps/3900242.homes.js);  room(me): how many entities they may name in an intent, as a new account names few;  pool, pub: for what is written;  behind(work): work nobody waits for (server.js) */
module.exports = ({ q, pool, pub = {}, things, parts, people, languages, connections, homes = async () => [], room = async () => Infinity, idsOf, now = Date.now, behind = work => work(), log = () => {} }) => {
  const at = async () => { const k = await idsOf(q, [LIST, LONGER, WORDS, 'KnownPeople', 'ActiveMembers', 'PMSGuests', 'Guests']); return { list: N(k[LIST.toLowerCase()]) || 0, long: N(k[LONGER.toLowerCase()]) || 0, words: N(k[WORDS.toLowerCase()]) || 0, known: N(k.knownpeople) || 0, folk: [k.knownpeople, k.activemembers, k.pmsguests, k.guests].map(N).filter(Boolean) }; };
  /* How each word is written on Mench, as its newest intents have it: word → the share of capitals. One that is seen seldom is not among them. It takes the database a second or two, and changes with the months: so it is read once
     a day, behind whoever asks. Until it was read the first time, a second or two after the server began, nothing is found */
  const held = { at: 0, map: new Map(), busy: null };
  const read = async () => new Map((await q(`SELECT x.w, x.big::float8 / x.n AS share FROM (SELECT lower(m[1]) AS w, count(*) AS n, count(*) FILTER (WHERE m[1] ~ '^[[:upper:]]') AS big
      FROM (SELECT regexp_matches(left(b.body, 4000), '(?<=[[:lower:],] )([[:alpha:]]{3,30})', 'g') AS m FROM (SELECT p.body FROM mench.active_intents p WHERE p.body IS NOT NULL ORDER BY p.id DESC LIMIT ${Math.floor(MAY.read)}) b) y GROUP BY 1) x WHERE x.n >= ${Math.floor(MAY.seen)}`)).map(r => [r.w, N(r.share)]));
  const usage = () => { if (!held.busy && now() - held.at > DAY) held.busy = behind(read).then(map => { Object.assign(held, { map, at: now(), busy: null }); }, e => { Object.assign(held, { at: now() - DAY + 600000, busy: null }); log('[new] how words are written was not read: ' + String(e && e.message).slice(0, 160)); }); return held.map; };
  // the lists whose entities are found, each kind with those under it where the link that places it says 2 (all), and the ones of which one word says nothing (two)
  const kinds = () => made('the kinds of entity found as they are typed', async () => {
    const { list, long } = await at(); if (!list) return { all: [], two: [] }; const [top, two] = await Promise.all([entities.under(q, list), long ? entities.under(q, long) : []]), deep = top.filter(k => N(k.value) > 1).map(k => k.id);
    return { two: two.map(k => N(k.id)), all: [...top.map(k => N(k.id)), ...(deep.length ? (await mench.links(q, { entity_type: INCLUDE, entity_in: deep, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)) : [])] };
  });

  // the homes of a member where a text is kept to a project that has them: the one a home came in for, one under it or one above it. `alone`: nobody but its writer reads it, so each of their homes is one
  async function homesOf(me, kept, p, alone = false) {
    const near = (a, b) => a === b || spaces.above(p, a).includes(b) || spaces.above(p, b).includes(a), rows = alone || kept.length ? await homes(me).catch(() => []) || [] : [];
    return [...new Map(rows.filter(x => alone || kept.every(k => (x.at || []).some(at => near(N(at), k)))).flatMap(x => x.all).map(y => [N(y.id), { id: N(y.id), h: y.h, t: y.t, cover: '', used: true }])).values()];
  }
  /** The names in `text` for whoever writes it: [{ says, of: [{ h, t, cover, a: its first line, tells }], on }]. `had`: the numbers of what the text references already; `kept`: those of the projects it is kept to; `alone`: its writer
      alone reads it, as what they ask an AI model in Messages */
  async function found(me, text, had = [], kept = [], alone = false) {
    if (!me || !me.id || me.viaKey || me.viaLoop) return []; const k = await at(); if (!k.list) return [];
    const how = usage(), share = w => how.get(w); if (!held.at) return []; const p = await spaces.now(), plain = stretches(text, share), names = [...new Map(plain.map(s => [same(s.name), s.name])).values()].slice(0, MAY.asked);
    const [hits, mine] = await Promise.all([names.length ? things.found(names.map(name => ({ name })), { me }) : [], homesOf(me, kept.map(N).filter(id => p.byId.has(id)), p, alone === true)]), homeBy = new Map(mine.map(y => [same(y.t), y])), list = [...homesIn(text, mine), ...plain].sort((a, b) => b.n - a.n || b.how - a.how || a.at - b.at);
    const byName = new Map(names.map((name, i) => [same(name), hits[i]])), ids = [...new Set(hits.flat().map(u => u.id))].filter(id => !had.includes(id)); if (!list.length || (!ids.length && !mine.length)) return [];
    const [part, human, list$, set, tongues, linked] = await Promise.all([parts(ids), people(ids), kinds(), mench.links(q, { entity_type: INCLUDE, entity_out: ids, entity_in: mench.SOME, alone: true }, 'l.entity_out AS id, l.entity_in AS list'), languages(), connections()]);
    const under = new Set(list$.all), two = new Set(list$.two), lists = new Map(); for (const r of set) lists.set(N(r.id), [...(lists.get(N(r.id)) || []), N(r.list)]);
    const rank = await facts.rank(q, 'u'), more = new Map((await mench.entities(q, { id: ids, given: { me: N(me.id) } }, `u.id, ${rank} AS known, EXISTS (SELECT 1 FROM (SELECT x.entity_creator FROM mench.active_links x WHERE x.entity_in = u.id AND x.entity_type = ${MENTION} AND x.intent_in IS NOT NULL ORDER BY x.id DESC LIMIT 500) y WHERE y.entity_creator = :me) AS used`)).map(r => [N(r.id), { known: N(r.known) || 0, used: !!r.used }]));
    const mates = new Set([...p.byId.values()].filter(t => t.people.has(N(me.id))).flatMap(t => [...t.people.keys()]));
    const fits = u => { const m = more.get(u.id); if (!m || inner(u) || p.byId.has(u.id) || linked.has(u.id) || u.id === N(me.id)) return null;
      const tells = human.has(u.id); if (tells ? !(mates.has(u.id) || m.used) : !(m.used || (lists.get(u.id) || []).some(l => under.has(l)))) return null; return { id: u.id, h: u.handle, t: u.name, cover: u.cover, a: u.says, ...m, tells: tells || undefined }; };
    // what it may be of the entities by that name, as the top of this file says: what goes by it today, as it is typed or by its handle; nothing else where the one with that very handle is left out; one word only of a kind that one word says; and a word like any other only where one has that very handle, and then the others by that name with it, since whoever writes may mean those
    const inner = u => tongues.has(u.id) || (part.has(u.id) && !(lists.get(u.id) || []).some(l => under.has(l))), long = u => { const l = (lists.get(u.id) || []).filter(x => under.has(x)); return l.length > 0 && l.every(x => two.has(x)); };
    const of = s => {
      const k = same(s.name), typed = said(s.name), hits = (byName.get(k) || []).filter(u => said(u.name) === typed || u.handle.toLowerCase() === s.name.toLowerCase() || (same(u.handle) === k && same(u.name) !== k)), main = hits.find(u => same(u.handle) === k), shut = !!main && !fits(main), home = s.home || homeBy.get(k), open = !shut && (s.how === 3 || (!!main && !!fits(main)));
      const may = hits.map(u => { const e = fits(u); return e && (e.used || (open && !(s.n === 1 && long(u)))) ? { ...e, plain: u === main } : null; }).filter(Boolean);
      return [...(home && !had.includes(home.id) ? [home] : []), ...may.sort((a, b) => Number(b.used) - Number(a.used) || (a.known || Infinity) - (b.known || Infinity))];
    };
    const live = list.filter(s => of(s).length); if (!live.length) return []; const single = [...new Set(live.filter(s => s.n === 1 && s.how !== 2 && !of(s)[0].used).map(s => s.says.toLowerCase()))];
    const [first, meant, no] = await Promise.all([firstNames(single, k), before(me, live.map(s => s.says), ids), stay(me, k)]);
    return decide(live, { of, first: w => first.has(w.toLowerCase()), meant: w => { const id = meant.get(w.toLowerCase()); return (id && of({ name: w }).find(e => e.id === id)) || null; }, no: w => no.has(w.toLowerCase()) })
      .slice(0, Math.max(0, Math.min(MAY.names, await room(me) - had.length))).map(x => ({ says: x.says, on: x.on || undefined, of: x.of.map(e => ({ h: e.h, t: e.t, cover: e.cover, a: e.a || undefined, tells: e.tells })) }));
  }
  // which of these words somebody has for a first name: one of a few people or guests whose name begins with it
  async function firstNames(words, k) {
    const all = words.filter(w => /^[\p{L}\p{M}'’-]{2,40}$/u.test(w)); if (!all.length || !k.folk.length) return new Set();      // (each word in a question of its own, so that the index of the names answers it)
    return new Set((await q(all.map((w, i) => `SELECT $${i + 2}::text AS w WHERE EXISTS (SELECT 1 FROM mench.active_entities u WHERE lower(coalesce(u.name, '')) LIKE $${i + 2} || ' %' AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_out = u.id AND l.entity_in = ANY($1::bigint[]) AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL))`).join(' UNION ALL '), [k.folk, ...all])).map(r => r.w));
  }
  // what their writer meant by these words before: words → the number of the entity. Each such reference says for which words it stands
  async function before(me, words, ids) {
    if (!ids.length) return new Map(); const rows = await mench.links(q, { entity_type: MENTION, entity_in: ids, intent_in: mench.SOME, entity_creator: me.id, if: 'lower(l.value) = ANY(:said::text[])', given: { said: [...new Set(words.map(w => '"' + w.toLowerCase() + '"'))] } }, 'l.entity_in AS id, lower(btrim(l.value, \'"\')) AS says', 'l.id'); return new Map(rows.map(r => [r.says, N(r.id)]));
  }
  // the words this member said no to
  const stay = async (me, k) => new Set(k.words ? (await mench.links(q, { entity_type: INCLUDE, entity_in: k.words, entity_out: me.id, alone: true, value: mench.SOME }, 'l.value')).map(r => String(r.value).toLowerCase()) : []);
  /* POST /api/names { text, space, alone }: the names in what is written in another box than the window New, such as a new task of that project, or with `alone` what only its writer reads;  { stays: 'Render' }: a word that stays a word for this member from now on, and with off: true no longer */
  async function act(site, me, body = {}) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); const k = await at();
    if (body.stays === undefined) { const text = String(body.text || '').slice(0, pub.MOST.text), p = await spaces.now(), t = [...p.byId.values()].find(x => x.handle.toLowerCase() === String(body.space || '').replace(/^@/, '').toLowerCase()); return { ok: true, names: await found(me, text, (await pub.parse(q, text)).refs.filter(r => r.sign === '@' && r.node).map(r => N(r.node.id)), t ? [t.id] : [], body.alone === true) }; }
    const word = String(body.stays || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120), mine = k.words && word ? await mench.links(q, { entity_type: INCLUDE, entity_in: k.words, entity_out: me.id, alone: true }, 'l.id, l.value', 'l.id') : [], had = mine.filter(l => l.value === word); if (!k.words || !word) throw new pub.Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    if (body.off === true) { if (had.length) await together(pool, run => mench.takeBack(run, site.id, me.id, had.map(l => N(l.id)))); return { ok: true }; }
    if (!had.length && mine.length < MAY.words) await together(pool, run => mench.write(run, site.id, me.id, INCLUDE, { entity_in: k.words, entity_out: me.id, value: word })); return { ok: true };
  }
  return { found, act, usage, kinds, ready: () => { usage(); return held.busy; } };
};
Object.assign(module.exports, { stretches, homesIn, wordsOf, wordsAlone, saysName, decide, said, LIST, LONGER, WORDS });
