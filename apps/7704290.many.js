// App 7704290 on mench.com: Skills (@Skill). The skills of the apps, however many there are: how many each app has, and any part of them, by their app or by what somebody types.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A skill is an intent that references the entity of Skills (apps/7704290.js). Most of them say what can be done with an app, and reference that app beside. An import writes a hundred thousand of those in a day, so none
   of them is read whole to answer a guest or to draw a page. Here is what is kept of them: how many each app has, and which of all the skills are NOT an app's. Those are few, and apps/7704290.js reads them as it always did.

     an app's       it references an app by itself (a connector, a view, an agent everybody may ask), names no space, does not come with Genie (@GenieSkillSet), and everybody may read it. Those of an agent are what it is made of (apps/7694826.store.js)
     of a tab       an app that is a tab of another is a part of it: its skills are that one's (`at`)
     its effect     what using it comes to: it references one of what @SkillEffects holds (it only reads, it changes something, or it deletes), for whoever is to be asked before it is used
     in place       whoever runs Mench wrote it, or the site itself, or whoever made the app. What anybody else writes for an app waits for a yes, as a skill for a space does (`own` holds it)

   All of it is one question, of half a second where there are a hundred and fifty thousand. It is asked once, and again every ten minutes behind whoever reads. In between, each reading looks at what was written since,
   which takes a millisecond: only the links that are newer than the last one looked at. So a new skill counts, and answers a guest, at once.

   A part of them is asked of the database as it is needed, fifty at a time: those of one app by their names, or whichever hold the words somebody typed. A word that is the name of an app narrows them to that app: "slack
   message" is every skill of Slack with a message in it, and those come first, since the whole name of Slack was typed. And of an app that is named, whatever works on the kind of thing that was typed is found too (`worksOn`):
   "quickbooks invoice" holds Create a Bill. */
const mench = require('../interactions'), born = require('../born'), { made, sign } = require('../memory');
const { onList } = require('../listed'), { MENTION, INCLUDE } = require('../ids'), EFFECTS = require('./7748583').births('SkillEffects');
const N = Number, low = v => String(v || '').toLowerCase();
const WHOLE = 600000, FEW = 4000;                            // how often all of it is counted again, whatever was written, and how many are looked through for some words
const PART = 50;

/** The words somebody typed, as the database looks for them: each begins a word of the text. '' where nothing was typed that could be one. Pure */
const wordsOf = text => (low(text).match(/[\p{L}\p{N}]+/gu) || []).slice(0, 8), asked = words => words.map(w => w + ':*').join(' & ');
/** Which apps the words name, and which words are left: { apps: [ids], rest }. Those that hold the most of the words among their own, as long as they hold the same ones. null where none is named. Pure
    @param {string[]} words @param {{ id: number, words: string[] }[]} apps */
function namesOf(words, apps) {
  let most = 0, key = '', out = null;
  for (const a of apps) {
    const its = words.filter(w => w.length > 2 && a.words.includes(w)), k = its.join(' '); if (!its.length || its.length < most) continue;
    if (its.length > most) { most = its.length; key = k; out = { apps: [], rest: words.filter(w => !its.includes(w)) }; } if (k === key) out.apps.push(a.id);
  }
  return out;
}
/** The apps whose whole name was typed, whatever else was, and the words that are left: { apps: [ids], rest }. Of "google calendar event" it is Google Calendar, and neither Google nor Calendar. null where there is none. Pure
    @param {string[]} words @param {{ id: number, handle: string, name: string }[]} apps */
function wholeOf(words, apps) {
  let most = 0, out = null;
  for (const a of apps) {
    const its = wordsOf(a.name), says = its.length && its.every(w => words.includes(w)) ? its : words.includes(low(a.handle)) ? [low(a.handle)] : []; if (!says.length || says.length < most) continue;
    const rest = words.filter(w => !says.includes(w)); if (says.length > most) { most = says.length; out = { apps: [], rest }; } if (out && String(rest) === String(out.rest)) out.apps.push(a.id);
  }
  return out;
}

/* q           asks the database;  kinds: the entities a skill references (ids);  spaces: every space there is, what says that a skill comes with Genie, and what says that it is only proposed: one that names any of them is no app's (ids);  makers: whose skills for an app are in place (ids);  over: Map(an app that is a tab of another → that one)
   worksOn       of some words, the kinds of thing they name, which skills are tied to (apps/3904406.tied.js): { list, kinds: [ids], rest: the words that are left }, or null
   pub, LIMITS   how a title is read of an intent's words, and which types of link keep an intent to some */
module.exports = ({ q, pub, kinds, spaces, makers, over = async () => new Map(), worksOn = async () => null, LIMITS, now = Date.now, log = () => {} }) => {
  /** Every entity that is an app: what stands in a group of the connectors or of the agents, the AI apps and the views, but for the entities of the skills themselves: [{ id, handle, name, words, at: the app its skills are counted for: the one it is a tab of, or itself }] */
  const apps = () => made('the entities that are apps', async () => {
    const at = await born.idsOf(q, ['ConnectorGroups', 'AgentGroups', 'AIApps', 'apps']), of = async list => (list.length ? (await mench.links(q, { entity_in: list, entity_type: INCLUDE, alone: true }, 'DISTINCT entity_out AS id')).map(r => N(r.id)) : []);
    const groups = await of([at.connectorgroups, at.agentgroups].map(N).filter(Boolean)), not = new Set(await kinds()), tabs = await over(), ids = [...new Set(await of([...groups, at.aiapps, at.apps].map(N).filter(Boolean)))].filter(id => !not.has(id));
    return ids.length ? (await mench.entities(q, { id: ids }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, words: [...new Set([...wordsOf(u.name), low(u.handle)])], at: tabs.get(N(u.id)) || N(u.id) })) : [];
  });
  /** what using a skill can come to: Map(the number of the entity that says it → what the code calls it) */
  const effects = () => made('what using a skill comes to', async () => { const at = await born.idsOf(q, Object.values(EFFECTS)); return new Map(Object.entries(EFFECTS).filter(([, h]) => at[low(h)]).map(([k, h]) => [N(at[low(h)]), k])); });
  // a link by which an intent references an entity by itself
  const PLAIN = a => `${a}.entity_type = ${MENTION} AND ${a}.intent_in IS NOT NULL AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL AND coalesce(${a}.value, '') = ''`;
  // Every skill there is, or those that became one after the link `from`, each put where it belongs: `counts` [[an app, how many of its skills are in place]], `own` the others, `n` how many are an app's, `older` those that
  // were an intent already when it was looked last, `top` the newest link there is and `last` the newest intent. (After an import there are a hundred thousand of them where the database expects
  // five, and it would compare each with each. So it is told how: the links of each skill by themselves, OFFSET 0, and what is left out by NOT IN, which it looks up in memory)
  const SURVEY = from => `WITH k AS MATERIALIZED (SELECT l.intent_in AS id, min(l.entity_creator) AS by FROM ${from ? '(SELECT * FROM mench.active_links WHERE id > $8 OFFSET 0)' : 'mench.active_links'} l WHERE l.entity_in = ANY($1::bigint[]) AND ${PLAIN('l')} GROUP BY 1),
      a AS MATERIALIZED (SELECT DISTINCT k.id, its.app, k.by FROM k CROSS JOIN LATERAL (SELECT l.entity_in AS app FROM mench.active_links l WHERE l.intent_in = k.id AND l.entity_in = ANY($2::bigint[]) AND ${PLAIN('l')} OFFSET 0) its),
      no AS MATERIALIZED (SELECT k.id FROM k WHERE EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = k.id AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND (l.entity_type = ANY($3::bigint[]) OR l.entity_in = ANY($4::bigint[])) OFFSET 0)),
      x AS MATERIALIZED (SELECT DISTINCT a.id, coalesce(m.at, a.app) AS app FROM a JOIN mench.active_entities e ON e.id = a.app LEFT JOIN unnest($6::bigint[], $7::bigint[]) AS m(app, at) ON m.app = a.app WHERE (a.by = ANY($5::bigint[]) OR a.by = e.entity_creator) AND a.id NOT IN (SELECT no.id FROM no))
    SELECT (SELECT json_agg(json_build_array(y.app, y.n)) FROM (SELECT app, count(*) AS n FROM x GROUP BY 1) y) AS counts, (SELECT count(DISTINCT id) FROM x) AS n, (SELECT array_agg(k.id) FROM k WHERE k.id NOT IN (SELECT x.id FROM x)) AS own,
      ${from ? '(SELECT array_agg(k.id) FROM k WHERE k.id <= $9)' : 'NULL'} AS older, (SELECT max(id) FROM mench.active_links) AS top, (SELECT max(id) FROM mench.active_intents) AS last`;
  const args = async () => { const list = await apps(), tabs = list.filter(a => a.at !== a.id); return [await kinds(), list.map(a => a.id), LIMITS, await spaces(), await makers(), tabs.map(a => a.id), tabs.map(a => a.at)]; };
  let held = null, busy = null, news = null;
  async function read(h = null) {
    const a = await args(); if (!a[0].length) return { counts: new Map(), n: 0, own: [], older: [], top: 0, last: 0 };
    const [r] = await q(SURVEY(!!h), h ? [...a, h.top, h.last] : a); return { counts: new Map((r.counts || []).map(([id, n]) => [N(id), N(n)])), n: N(r.n), own: (r.own || []).map(N), older: r.older || [], top: N(r.top), last: N(r.last) };
  }
  const whole = () => (busy = busy || (async () => { const t = now(), r = await read(); held = { ...r, own: new Set(r.own), whole: now(), took: now() - t, stale: false, sign: held && held.sign }; if (now() - t > 2000) log('[skills] the skills of the apps were counted in ' + (now() - t) + ' ms'); })().finally(() => { busy = null; }));
  // What became a skill since the last look: how many. One that was an intent before may have been another app's, or counted already: then all of it is counted again, soon
  const fresh = () => (news = news || (async () => {
    const h = held, r = await read(h); if (held !== h) return 1;
    if (r.older.length) h.stale = true; else { for (const [id, n] of r.counts) h.counts.set(id, (h.counts.get(id) || 0) + n); h.n += r.n; } for (const id of r.own) h.own.add(id);
    Object.assign(h, { top: Math.max(h.top, r.top), last: Math.max(h.last, r.last) }); return r.n + r.own.length;
  })().finally(() => { news = null; }));
  /** { counts: Map(an app → how many skills it has in place), n: how many there are of all apps, own: Set(the skills that are no app's, or wait for a yes) }, as it is now. Counting all of it takes seconds, what is new since no
      time. Where something was written of a skill and none is new, one was taken back, or is another app's from now on: then all of it is counted again behind whoever asks, which rests as what takes long does (memory.js) */
  async function look() {
    const now$ = await sign('whether a skill was written or taken back', await kinds()); if (!held) await whole(); else if (held.sign !== now$ && !(await fresh())) held.stale = true;
    held.sign = now$; const old = now() - held.whole; if (old > WHOLE || (held.stale && old > held.took * 20)) whole().catch(e => log('[skills] the skills of the apps were not counted again: ' + String(e && e.message).slice(0, 160)));
    return held;
  }

  /* ---------- a part of them ---------- */
  const NAME = `to_tsvector('simple', mench.words(p.hashtag) || ' ' || lower(p.hashtag) || ' ' || coalesce(${pub.TITLE_INDEXED('p.body')}, ''))`, TEXT = `to_tsvector('simple', coalesce(p.body, ''))`;
  // An intent (p) that is a skill of one of these apps, in place, that everybody may read. (Asked of each by itself: OFFSET 0 keeps the database from going through every skill there is first)
  const OF = (list, $) => `EXISTS (SELECT 1 FROM mench.active_links k JOIN mench.active_links a ON a.intent_in = k.intent_in JOIN mench.active_entities e ON e.id = a.entity_in WHERE k.intent_in = p.id AND k.entity_in = ANY(${$.kind}::bigint[]) AND ${PLAIN('k')} AND a.entity_in = ANY(${list}::bigint[]) AND ${PLAIN('a')} AND (k.entity_creator = ANY(${$.by}::bigint[]) OR k.entity_creator = e.entity_creator) OFFSET 0)
      AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL AND (x.entity_type = ANY(${$.limits}::bigint[]) OR x.entity_in = ANY(${$.spaced}::bigint[])) OFFSET 0)`;
  /** Fifty of them, from the place `from` on: { rows: [{ id, hashtag, body, apps: [the ids of its apps], effect: what using it comes to, where it says so }], more, n: how many there are, cut: at least }. `of`: the apps they are to be of (ids), every app where it is null; `words`: what somebody
      typed, '' for all of them, by name
      @param {{ of?: number[] | null, words?: string, from?: number, most?: number }} x */
  async function part({ of = null, words = '', from = 0, most = PART }) {
    const typed = wordsOf(words), list = await apps(), its$ = a => !of || of.includes(a.at) || of.includes(a.id), [[kind, all, limits, spaced, by], comes] = await Promise.all([args(), effects()]), within = of ? list.filter(its$).map(a => a.id) : all; if (!within.length || !kind.length || (!typed.length && !of)) return { rows: [], more: false, n: 0 };
    const sent = [], put = v => '$' + sent.push(v), $ = { kind: put(kind), all: put(all), limits: put(limits), spaced: put(spaced), by: put(by) }, open = OF(put(within), $), byName = `lower(coalesce(${pub.TITLE_INDEXED('p.body')}, p.hashtag))`;
    const say = `p.id, p.hashtag, p.body, ARRAY(SELECT DISTINCT a.entity_in FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = ANY(${$.all}::bigint[]) AND ${PLAIN('a')}) AS apps, (SELECT min(a.entity_in) FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = ANY(${put([...comes.keys()])}::bigint[]) AND ${PLAIN('a')}) AS effect, count(*) OVER () AS n`, cut = () => `OFFSET ${put(from)} LIMIT ${put(most + 1)}`;
    let sql;
    if (!typed.length) sql = `SELECT ${say} FROM mench.active_intents p WHERE p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = ANY(${put(within)}::bigint[]) AND ${PLAIN('a')}) AND ${open} ORDER BY ${byName}, p.id ${cut()}`;
    else {
      // first those of an app whose whole name was typed, whose own name holds the rest; then those whose name holds every word (of them those whose title does: a hashtag says the app too); then those of an app of which some word was
      // typed; then those of a named app that work on a kind of thing that was typed, whatever they are called ("Create a bill" of invoices); then whichever say them anywhere. What makes an intent a skill stands in its words, as a number, so the index gives skills alone
      const those = list.filter(its$), holds = (text, says) => `${text} @@ to_tsquery('simple', ${put(says)})`, mark = '(' + kind.join(' | ') + ')';
      const theirs = (its, rank) => (its ? [`(SELECT p.id, ${rank} AS rank FROM mench.active_intents p WHERE p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = ANY(${put(its.apps)}::bigint[]) AND ${PLAIN('a')})${its.rest.length ? ' AND ' + holds(NAME, asked(its.rest)) : ''} LIMIT ${FEW})`] : []);
      const named = of ? { apps: within, rest: typed } : wholeOf(typed, those) || namesOf(typed, those), on = named && named.rest.length ? await worksOn(named.rest) : null;
      const tied = on ? [`(SELECT p.id, 1.5 AS rank FROM mench.active_intents p WHERE p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = ANY(${put(named.apps)}::bigint[]) AND ${PLAIN('a')}) AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND ${onList('w', put(on.list))} AND w.entity_in = ANY(${put(on.kinds)}::bigint[]))${on.rest.length ? ' AND ' + holds(NAME, asked(on.rest)) : ''} LIMIT ${FEW})`] : [];
      const hits = [...tied, ...theirs(wholeOf(typed, those), 4), `(SELECT p.id, 3 AS rank FROM mench.active_intents p WHERE ${holds(NAME, asked(typed))} AND ${holds(TEXT, mark)} LIMIT ${FEW})`, ...theirs(namesOf(typed, those), 2),
        `(SELECT p.id, 1 AS rank FROM mench.active_intents p WHERE ${holds(TEXT, mark + ' & ' + asked(typed))} LIMIT ${FEW})`];
      sql = `WITH hit AS MATERIALIZED (${hits.join(' UNION ALL ')}), fit AS MATERIALIZED (SELECT p.id, p.rank FROM (SELECT id, max(rank) AS rank FROM hit GROUP BY 1) p WHERE ${open})
        SELECT ${say}, (SELECT max(y.n) >= ${FEW} FROM (SELECT count(*) AS n FROM hit GROUP BY rank) y) AS cut FROM fit JOIN mench.active_intents p ON p.id = fit.id ORDER BY fit.rank DESC, (${holds(`to_tsvector('simple', ${byName})`, asked(typed))}) DESC, length(${byName}), ${byName}, p.id ${cut()}`;
    }
    const rows = await q(sql, sent); return { rows: rows.slice(0, most).map(r => ({ id: N(r.id), hashtag: r.hashtag, body: String(r.body || ''), apps: (r.apps || []).map(N), effect: comes.get(N(r.effect)) })), more: rows.length > most, n: rows.length ? N(rows[0].n) : 0, ...(rows.length && rows[0].cut ? { cut: true } : {}) };
  }
  return { apps, look, part };
};
Object.assign(module.exports, { wordsOf, asked, namesOf, wholeOf, PART });
