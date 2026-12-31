'use strict';
/* What several AI models answered to one intent, side by side. What Mench is, in full: https://mench.com/about

   By arithmetic, with no model asked, from what each answer says of itself (apps/7880038.js):
     things   what the answers name, each with its place in every answer that puts the best first. One more of them name comes before one fewer do,
              then the better average place
     first    what they put first, and how many of them
     ideas    every idea of theirs, with its kind, the entity it speaks of and whose it is: so the reasons for and against one thing stand together
   With one press of whoever asked (lineUp), one small model of theirs reads the titles alone, and says which of them say the same.

   What it said is an intent by that model, for whoever may read the answers, so it is paid for once:

     The same thoughts in 3 answers
     2 of 3: The market pays for one day                a line for each thought more than one of them says
     @Shervin @AskedWithOwnKey
     @LinedUp
     @InputTokens 640                                   and what it took

   What it is about is said by links (listed.js), so that it is no reply to an idea and leads to none: on the list @LinedUp stand, each within that intent, the intent that was answered, and every idea that says the same as another, with the
   number of the thought they share. So whoever opens an idea finds where it was lined up.

   The newest answer of a model counts, and none its reader may not open. Answers that came since the last lining up are said, and lined up at the
   next press. Which model is asked follows the rules of @Auto: the lowest cost of the member's own that is good enough. */
const mench = require('../interactions');
const standard = require('./7880038'), { same } = require('./7880057'), naming = require('./7697939'), { meanSays } = require('./5710276'), born = require('../born');
const Sx = require('../say');                                   // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ LineUpWhatAnswersSay: { needs: 'lines', may: 'answers, question', holds: ['"same"'], both: true } });

const { REPLY, NEXT, MENTION, LISTED_INTENT: LISTED } = require('../ids');
const together = require('../together');
const N = Number, BORN = 'LinedUp', MOST = require('../numbers')({ answers: 'AnswersSideBySide', ideas: 'IdeasSideBySide', things: 'ThingsSideBySide', asked: 'IdeasComparedByAModel' });

/* ---------- what needs no database ---------- */
// Two names that are no entity are one where they say the same words, whatever small ones stand between: "a cleaning schedule that follows the bookings"
const key = name => naming.titleTag(name).toLowerCase() || same(name);
/* The things several answers name, as the table of a ranking holds them. `answers`: [{ ranked, named: [{ id, name, … }] }], in their order. Back comes
   { things: [{ …face, ranks: [place | 0 (named, in no order) | null], count, mean, place }], ones: how many only one of them names, first: [{ at, n }],
   of: how many put the best first }. `at`: the place in `things` */
function tableOf(answers) {
  const all = new Map();
  answers.forEach((a, i) => a.named.forEach((x, n) => { const k = x.id || key(x.name); if (!k) return; const t = all.get(k) || { face: x, ranks: answers.map(() => null) }; if (t.ranks[i] === null) t.ranks[i] = a.ranked ? n + 1 : 0; all.set(k, t); }));
  const rows = [...all.values()].map((t, at) => { const got = t.ranks.filter(n => n > 0); return { ...t.face, ranks: t.ranks, count: t.ranks.filter(n => n !== null).length, mean: got.length ? got.reduce((a, b) => a + b, 0) / got.length : null, at }; })
    .sort((a, b) => b.count - a.count || (a.mean === null) - (b.mean === null) || (a.mean ?? 0) - (b.mean ?? 0) || a.at - b.at);
  const things = rows.filter(t => t.count > 1).slice(0, MOST.things), like = (a, b) => a.count === b.count && a.mean === b.mean;
  things.forEach((t, i) => { t.place = i && like(things[i - 1], t) ? things[i - 1].place : i + 1; });
  return { things, ones: rows.length - things.length, of: answers.filter(a => a.ranked && a.named.length).length, first: things.map((t, at) => ({ at, n: t.ranks.filter(n => n === 1).length })).filter(x => x.n).sort((a, b) => b.n - a.n) };
}
const shortest = titles => titles.slice().sort((a, b) => a.length - b.length)[0] || '';      // of several that say the same, the one that says it in the fewest letters
// What the model said, read: the groups of lines that say the same, each line in one group at the most: [[place in the list]]
function groupsOf(raw, count) {
  const j = standard.read(raw), seen = new Set(), out = []; if (!j || !Array.isArray(j.same)) return null;
  for (const g of j.same) { const own = [...new Set((Array.isArray(g) ? g : []).map(N))].filter(n => Number.isInteger(n) && n >= 1 && n <= count && !seen.has(n)); if (own.length > 1) { for (const n of own) seen.add(n); out.push(own.map(n => n - 1)); } }
  return out;
}

/* q, pub: a read, and the names. bodies(rows, me): the words of these intents as this member may read them. ai: { quiet(), says, smallest(me, chars, ask),
   aside(…), keeps(me, p) } (apps/3467924.js) */
module.exports = ({ q, pool, pub, bodies, ai, log = () => {} }) => {
  // The newest answer of each model to an intent, with every idea it leads to, as `me` may read them: { answers, ideas, kinds, names } or null under two
  async function read(me, id, { among = null } = {}) {
    const kinds = await standard.kindsOf(q); if (!kinds.length) return null;
    const rows = await q(`SELECT * FROM (SELECT DISTINCT ON (a.entity_creator) a.id, a.hashtag, a.body, a.entity_creator AS creator, a.version FROM mench.active_links l JOIN mench.active_intents a ON a.id = l.intent_in WHERE l.intent_out = $1 AND l.entity_type = ${REPLY} AND l.entity_in IS NULL AND l.entity_out IS NULL AND a.body IS NOT NULL
        AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = a.id AND s.entity_in IS NOT NULL AND s.entity_out IS NULL AND s.intent_out IS NULL AND s.value = ANY($2::text[]))${among ? ' AND a.hashtag = ANY($3::text[])' : ''} ORDER BY a.entity_creator, a.id DESC) x ORDER BY x.id LIMIT ${MOST.answers}`, [id, [...ai.says], ...(among ? [among] : [])]); if (rows.length < 2) return null;
    const under = await q(`WITH RECURSIVE t(id, top, d) AS (SELECT l.intent_out, l.intent_in, 1 FROM mench.active_links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL
        UNION SELECT l.intent_out, t.top, t.d + 1 FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL WHERE t.d < ${standard.MOST.deep})
      SELECT DISTINCT ON (b.id) b.id, t.top, b.hashtag, b.body, b.entity_creator AS creator, b.version FROM t JOIN mench.active_intents b ON b.id = t.id JOIN mench.active_intents a ON a.id = t.top AND a.entity_creator = b.entity_creator WHERE b.body IS NOT NULL ORDER BY b.id LIMIT ${MOST.ideas}`, [rows.map(r => r.id)]);
    const open = await bodies([...rows, ...under], me), words = r => { const b = open.get(String(r.id)) ?? open.get(N(r.id)); return b === null || b === undefined ? '' : String(b); }, ids = new Set(kinds.map(k => k.id)), own = { quiet: await ai.quiet(), says: ai.says };
    const said = r => { const t = words(r), p = t ? standard.partsOf(t, ids, own) : null; return p && { r, id: N(r.id), hashtag: r.hashtag, title: t.split('\n').find(l => l.trim()) || '', kind: kinds.findIndex(k => k.id === p.kind), about: p.about, named: p.named }; };
    const answers = rows.map(said).filter(Boolean).map(a => ({ ...a, by: N(a.r.creator), ranked: kinds[a.kind].ranked, named: a.about ? [a.about] : a.named })); if (answers.length < 2) return null;
    const at = new Map(answers.map((a, i) => [a.id, i])), ideas = under.filter(r => at.has(N(r.top))).map(r => { const x = said(r); return x && { ...x, by: at.get(N(r.top)) }; }).filter(Boolean);
    const names = await pub.lookup(q, [...answers, ...ideas].flatMap(x => [x.title, ...x.named.map(n => (n.id ? '@' + n.id : ''))]), answers.map(a => a.by));
    return { kinds, names, answers, ideas: [...answers.map((a, i) => ({ ...a, by: i, about: null, lead: true })), ...ideas] };
  }
  // The last lining up of an intent's answers that `me` may read: { id, hashtag, by, groups: [[an idea's id]], version } or null
  async function last(me, id) {
    const type = (await born.idsOf(q, [BORN]))[BORN.toLowerCase()]; if (!type) return null;
    const rows = await mench.links(q, { with: { p: 'intent_out' }, entity_type: LISTED, entity_out: type, intent_in: id, num: mench.NONE }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version', 'p.id DESC', 1); if (!rows.length) return null;
    const open = await bodies(rows, me), t = open.get(String(rows[0].id)) ?? open.get(N(rows[0].id)); if (!t) return null;
    const groups = new Map(); for (const l of await mench.links(q, { entity_type: LISTED, entity_out: type, intent_out: rows[0].id, num: mench.SOME }, 'l.intent_in, l.num', 'l.num, l.id')) groups.set(N(l.num), [...(groups.get(N(l.num)) || []), N(l.intent_in)]);
    return { id: N(rows[0].id), hashtag: rows[0].hashtag, by: N(rows[0].creator), groups: [...groups.values()] };
  }
  // What lines them up (`line`) is tied to the intent that was answered and to the ideas of each thought, in the name of the model that said it
  const tie = (site, type, line, id, groups, by) => together(pool, run => mench.writeAll(run, site.id, by, [{ type: LISTED, entity_out: type, intent_in: id, intent_out: line }, ...groups.flatMap((g, n) => g.map(x => ({ type: LISTED, entity_out: type, intent_in: x, intent_out: line, num: n + 1 })))]));
  /* What was said by numbers in the words of such an intent ("@LinedUp 7875953 7875957") is said by links too: once, as the site starts. Its words stay as they are. Gives how many */
  async function renew(site) {
    const type = (await born.idsOf(q, [BORN]))[BORN.toLowerCase()], of = new Map(); if (!type) return 0;
    for (const l of await mench.links(q, { entity_type: MENTION, entity_in: type, intent_in: mench.SOME, value: mench.SOME, if: `NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.entity_type = ${LISTED} AND t.entity_out = l.entity_in AND t.intent_out = l.intent_in)` }, 'l.intent_in, l.value', 'l.id')) { const ids = String(l.value).trim().split(/\s+/).map(N); if (ids.every(x => x > 0)) of.set(N(l.intent_in), [...(of.get(N(l.intent_in)) || []), ids]); }
    const there = new Set((of.size ? await mench.intents(q, { id: [...new Set([...of.values()].flat(2))] }, 'id') : []).map(r => N(r.id))), by = new Map((of.size ? await mench.intents(q, { id: [...of.keys()] }, 'id, entity_creator AS creator') : []).map(r => [N(r.id), N(r.creator)]));
    for (const [line, all] of of) { const asked = all.find(g => g.length === 1); if (asked && there.has(asked[0]) && by.has(line)) await tie(site, type, line, asked[0], all.filter(g => g.length > 1).map(g => g.filter(x => there.has(x))).filter(g => g.length > 1), by.get(line)); }
    return of.size;
  }
  const face = (names, x) => { const u = x.id ? names.un.get(x.id) : null; return { handle: u ? u.handle : '', name: u ? u.name || u.handle : x.name, cover: (u && u.cover) || '' }; };
  /* As the page of the intent shows it, or null where there are not two answers to lay side by side. `ranking`: its table, where the intent asked for one, which
     stands in place of this one's; `mine`: may this reader press? */
  async function of(me, id, { ranking = null, mine = false } = {}) {
    const got = await read(me, id, ranking ? { among: ranking.columns.map(c => c.hashtag) } : {}); if (!got) return null;
    const { kinds, names, answers, ideas } = got, t = ranking ? { things: [], ones: 0, of: 0, first: [] } : tableOf(answers), at = new Map(ideas.map((x, i) => [x.id, i])), line = await last(me, id), placed = new Map(t.things.map((x, i) => [x.id || key(x.name), i]));
    const about = x => (!x.about ? undefined : { ...face(names, x.about), at: placed.get(x.about.id || key(x.about.name)) });
    if (!t.things.length && !line && ideas.length < 3) return null;
    const newer = line ? answers.filter(a => a.id > line.id).length : 0, press = mine && !me.viaKey && !me.viaLoop && ideas.length > 2 && (!line || newer) ? await ai.smallest(me, asks(got).length, false).catch(() => null) : null;
    return { columns: answers.map(a => ({ hashtag: a.hashtag, ...face(names, { id: a.by }) })), things: t.things.map(({ id: of, name, says, at: from, ...x }) => ({ ...face(names, { id: of, name }), ...x, mean: x.mean === null ? null : meanSays(x.mean) })), ones: t.ones || undefined, first: t.first, of: t.of,
      kinds: kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover })), ideas: ideas.map(x => ({ hashtag: x.hashtag, title: pub.named(x.title, names).trim(), kind: x.kind, by: x.by, about: about(x), lead: x.lead || undefined })),
      same: line ? { hashtag: line.hashtag, ...face(await pub.lookup(q, [], [line.by]), { id: line.by }), newer, groups: line.groups.map(g => g.map(x => at.get(x)).filter(i => i !== undefined)).filter(g => g.length > 1) } : undefined,
      press: press ? { name: press.name, cost: press.cost } : undefined };
  }
  // the titles as the model is shown them, a line each, with whose they are: never what stands under them
  const asks = ({ kinds, names, answers, ideas }) => ideas.slice(0, MOST.asked).map((x, i) => (i + 1) + '. (' + (x.by + 1) + ') ' + kinds[x.kind].name + (x.about ? ', ' + face(names, x.about).name : '') + ': ' + pub.named(x.title, names).trim()).join('\n');
  /* One press: the titles are read by the smallest model of whoever asked that is good enough, and what it says is kept. Nothing is asked again
     while no answer came since. Only for who wrote the intent, signed in on the site */
  async function lineUp(site, me, tag, ranking = async () => null) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first"));
    const [p] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '') }, 'id, hashtag, body, entity_creator AS creator');
    if (!p || N(p.creator) !== N(me.id)) throw new pub.Say(Sx('SayOnlyWhoWroteAnIntentLinesUpItsAnswers', "Only who wrote {an intent} lines up its answers"));
    const table = await ranking(p.id), got = await read(me, N(p.id), table ? { among: table.columns.map(c => c.hashtag) } : {}), had = got && await last(me, N(p.id));
    if (!got) throw new pub.Say(Sx('SayThereAreNoTwoAnswersToLineUpYet', "There are no two answers to line up yet"));
    if (!had || got.answers.some(a => a.id > had.id)) {
      const lines = asks(got), who = await ai.smallest(me, lines.length, true); if (!who) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItReadsTh7hb4', "Connect {an AI model} with your own key first: it reads the titles"));
      const type = (await born.idsOf(q, [BORN]))[BORN.toLowerCase()], [mark] = type ? await mench.entities(q, { id: type }, 'handle') : [], count = Math.min(got.ideas.length, MOST.asked); let groups = [];
      const told = skill.both('LineUpWhatAnswersSay', { answers: got.answers.length, question: pub.named(String(p.body || '').split('\n').find(l => l.trim()) || '', await pub.lookup(q, [p.body], [])), lines });
      const done = await ai.aside(site, me, { system: told.system, text: told.text, app: who.app.handle, model: who.h.model, title: Sx('SayTheSameThoughtsInAnswers8zcd', "The same thoughts in {} answers", got.answers.length), limits: await ai.keeps(me, p),
        reshape: raw => { const said = groupsOf(raw, count); groups = said || []; return !said ? '' : groups.map(g => Sx('SayOf8xj0', "{} of {}: {}", new Set(g.map(i => got.ideas[i].by)).size, got.answers.length, shortest(g.map(i => pub.named(got.ideas[i].title, got.names).trim())))).join('\n') || Sx('SayNoTwoAnswersSayTheSameThing1wkp', "No two answers say the same thing."); },
        more: () => (mark ? ['@' + mark.handle] : []) });
      const [line] = type && done ? await mench.intents(q, { named: done.hashtag }, 'id, entity_creator AS creator') : []; if (line) await tie(site, type, N(line.id), N(p.id), groups.map(g => g.map(i => got.ideas[i].id)), N(line.creator));
      log('[agree] ' + got.answers.length + ' answers were lined up for member ' + me.id + ' by ' + who.h.model + ': ' + groups.length + ' thoughts in more than one');
    }
    return { ok: true, agree: await of(me, N(p.id), { ranking: table, mine: true }) || undefined };
  }
  return { of, lineUp, renew };
};
Object.assign(module.exports, { BORN, tableOf, groupsOf });
