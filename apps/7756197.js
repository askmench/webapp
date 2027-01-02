// App 7756197 on mench.com: Yes or No (@YesOrNo). A question that waits for somebody's yes or no. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever cannot decide something asks. A question is an intent that names @YesOrNo on a line of its own and is kept to whoever is to say (`;@Ann`). It is no task, which asks the same of each of its steps (apps/3897375.js). A loop asks so what its work leaves to its writer
   (apps/3904406.run.js), an AI agent what it may not decide by itself, and anybody who writes such an intent. It waits in At Work, which the email of a day counts, under its loop and on its own page, with a Yes and a No, and room for words.

     what they say   a List Intent of theirs on @YesOrNoYes or @YesOrNoNo, at the question, within the intent of theirs that it stands under, with their words as its value. Saying the other one takes its place
     who may ask     they themselves (an agent of theirs writes as them), whoever writes under an intent of theirs (a loop, and the AI model it asked), and whoever is in a project with them. What anybody else writes asks nothing of them
     once            what was asked under an intent, whether it was answered or not, is not asked there again

     of       which of these intents ask for a yes or a no: Map(id → { kind: 'yesno', say: 'yes' | 'no', words, of }), with what the others said who were asked too. Who reads it and was not asked, which the one who asks is, has `none` and what each said
     under    what was asked of them under one of their intents, the newest first, and `asked` the same under any of them, by one who asks or with one answer
     waits    what they have not answered yet: a line of At Work for each intent of theirs it stands under
     say      their yes, their no, or neither
     put      asks them something under an intent of theirs, as `by`: the AI model that cannot decide, or the app. With `refs` it references what it asks about, so Mench says which those were
     said     whoever asked is told the moment they answer, where it has said how (`said`): a loop does at once what was asked for
     heard    what everybody said who was asked: Map(id → [{ id, handle, name, say, words, at }])
     told     the same in words, for an AI model that is shown them */
const mench = require('../interactions'), pub = require('../publish'), spaces = require('../spaces'), W = require('./3904406.tiewords'), { ANSWERS } = require('../readers'), { onLists } = require('../listed'), { inert } = require('./7663199');      // (inert: no sign in what a model wrote references anything)
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { MENTION, INCLUDES_ANY, LISTED_INTENT: LISTED } = require('../ids');
const MOST = require('../numbers')({ shown: 'QuestionsShownAtOnce', words: 'CharactersSaidWithAYesOrNo' });
const N = Number, BORN = { is: 'YesOrNo', yes: 'YesOrNoYes', no: 'YesOrNoNo', todo: 'todo' };
const bare = l => `${l}.entity_type = ${MENTION} AND ${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`;
/** What a question says below its title, each line as it was written, without those that only reference something @param {string} body */
const below = body => { const lines = String(body || '').split('\n').filter(l => !/^\s*[^\w\s]{0,2}[@#]\w+(\s+(\S+|"[^"]*"))?\s*$/.test(l)), i = lines.findIndex(l => l.trim()); return lines.slice(i + 1).join('\n').replace(/\n{3,}/g, '\n\n').trim(); };
/** The words of somebody, as the value of a link holds them @param {any} v */
const kept = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, MOST.words);

/* q, pool, born     asks the database, a connection of its own to write an intent with, and the handles things were born with
   Say, Refuse       what a refusal is thrown as
   said              told of each yes and no, with the question: (site, me, { id, tag, of, by, say }). What it does is done after the answer is written, and never keeps the answer from being so */
module.exports = ({ q, pool, born, Say = Error, Refuse = Error, said = null }) => {
  const at = async () => { const ids = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h.toLowerCase()]) || 0])); };
  /** What asks this member something, the newest first: [{ id, tag, by, up: what it stands under, of: the intent of theirs above it, time, link, say, words }] @param {any} me @param {number[] | null} [ids] of these alone */
  async function all(me, ids = null) {
    const k = await at(); if (!me || !me.id || !k.is || !k.yes || !k.no || (ids && !ids.length)) return [];
    const rows = await q(`WITH RECURSIVE y AS (SELECT p.id, p.hashtag, p.entity_creator AS by FROM mench.active_links m JOIN mench.active_intents p ON p.id = m.intent_in WHERE m.entity_in = $1 AND ${bare('m')} AND coalesce(m.value, '') = '' AND ($3::bigint[] IS NULL OR p.id = ANY($3::bigint[]))
          AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = $2 AND w.entity_type = ${INCLUDES_ANY} AND w.entity_out IS NULL AND w.intent_out IS NULL)
          AND NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $4 AND ${bare('t')})),
        up AS (SELECT y.id AS it, y.id AS at, 0 AS d FROM y UNION SELECT up.it, l.intent_out, up.d + 1 FROM up JOIN mench.active_links l ON l.intent_in = up.at AND l.entity_type = ANY($5::bigint[]) AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL WHERE up.d < 3)
      SELECT y.id, y.hashtag, y.by, i.time, (SELECT u.at FROM up u WHERE u.it = y.id AND u.d = 1 LIMIT 1) AS up, (SELECT u.at FROM up u JOIN mench.active_intents a ON a.id = u.at AND a.entity_creator = $2 WHERE u.it = y.id AND u.d > 0 ORDER BY u.d LIMIT 1) AS of, s.id AS link, s.entity_out AS say, s.value AS words
      FROM y JOIN mench.interactions i ON i.id = y.id LEFT JOIN LATERAL (SELECT s.id, s.entity_out, s.value FROM mench.active_links s WHERE s.intent_in = y.id AND s.entity_in = $2 AND ${onLists('s', '$6::bigint[]')} ORDER BY s.id DESC LIMIT 1) s ON true ORDER BY y.id DESC`, [k.is, N(me.id), ids, k.todo, ANSWERS, [k.yes, k.no]]);
    const far = rows.some(r => N(r.by) !== N(me.id) && !r.of), mates = far ? spaces.mates(await spaces.now(), N(me.id)) : new Map();
    return rows.filter(r => N(r.by) === N(me.id) || r.of || mates.has(N(r.by))).map(r => ({ id: N(r.id), tag: r.hashtag, by: N(r.by), up: N(r.up) || 0, of: N(r.of) || 0, time: r.time, link: N(r.link) || 0, say: !r.link ? '' : N(r.say) === k.yes ? 'yes' : 'no', words: String(r.words || '') }));
  }
  /** the same with what each says: title and text @param {any[]} list */
  async function read(list) {
    const rows = list.length ? await mench.intents(q, { id: list.map(x => x.id) }, 'id, body') : [], names = rows.length ? await pub.lookup(q, rows.map(r => r.body), []) : null, by = new Map(rows.map(r => [N(r.id), pub.named(r.body, names)]));
    return list.map(x => ({ ...x, title: W.titleOf(by.get(x.id)) || '#' + x.tag, text: below(by.get(x.id)) }));
  }
  const stands = x => ({ kind: 'yesno', say: x.say || undefined, words: x.words || undefined }), line = x => ({ hashtag: x.tag, title: x.title, text: x.text || undefined, at: new Date(x.time).getTime(), left: stands(x) });
  /** Most intents ask nothing, and their words say so: only those that name @YesOrNo are looked up @param {any} me @param {{ id: number, text: string }[]} list */
  async function of(me, list) {
    const k = await at(), names = new RegExp('(?:^|\\n)[ \\t]*@' + k.is + '[ \\t\\r]*(?:\\n|$)'), ids = !me || !me.id || !k.is ? [] : list.filter(x => names.test(x.text)).map(x => N(x.id)); if (!ids.length) return new Map();
    const mine = new Map(me.viaKey ? [] : (await all(me, ids)).map(x => [x.id, stands(x)])), every = await heard(ids), out = new Map();
    for (const id of ids) { const its = mine.get(id), others = (every.get(id) || []).filter(x => me.viaKey || x.id !== N(me.id)); if (its || others.length) out.set(id, { ...(its || { kind: 'yesno', none: true }), of: others.length ? others : undefined }); }
    return out;
  }
  /** @param {any} me @param {{ of?: number, by?: number, say?: string }} [which] */
  const asked = async (me, which = {}) => read((await all(me)).filter(x => Object.entries(which).every(([k, v]) => x[k] === v)));
  /** @param {any} me @param {number} intent */
  const under = (me, intent) => asked(me, { of: N(intent) });
  /** The same as a page shows it: { open, said }, each a list of { hashtag, title, text, at, left } @param {any} me @param {number} intent */
  const shown = async (me, intent) => { const list = await under(me, intent); return list.length ? { open: list.filter(x => !x.say).reverse().map(line), said: list.filter(x => x.say).map(line) } : undefined; };
  /** @param {any} me */
  async function waits(me) {
    if (!me || !me.id || me.viaKey) return []; const by = new Map();
    for (const x of (await all(me)).filter(x => !x.say).reverse()) { const key = x.of ? 'i' + x.of : 'u' + x.by; (by.get(key) || by.set(key, []).get(key)).push(x); }
    const some = new Map((await read([...by.values()].flatMap(l => l.slice(0, MOST.shown)))).map(x => [x.id, x]));
    return [...by.values()].map(l => ({ kind: 'yesno', ...(l[0].of ? { intent: l[0].of } : {}), who: l[l.length - 1].by, at: new Date(l[l.length - 1].time).getTime(), its: l.slice(0, MOST.shown).map(x => line(some.get(x.id))), more: l.length > MOST.shown ? l.length - MOST.shown : undefined }));
  }
  /** POST /api/yesorno { intent: its hashtag, say: 'yes', 'no', or '' for neither, words } @param {any} site @param {any} me @param {any} body */
  async function say(site, me, body = {}) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const k = await at(), tag = String(body.intent || '').replace(/^#/, ''), want = ['yes', 'no'].includes(body.say) ? body.say : '', words = want ? kept(body.words) : '';
    const [p] = /^[A-Za-z0-9]{1,55}$/.test(tag) ? await mench.intents(q, { named: tag }, 'id') : [], [x] = p ? await all(me, [N(p.id)]) : []; if (!x) throw new Say(Sx('SayThatIsNotThereToBeDecided', "That is not there to be decided"));
    if (want === x.say && words === x.words) return { ok: true, say: want, interactions: 0 };
    if (want) await mench.write(q, site.id, me.id, LISTED, { entity_in: N(me.id), entity_out: k[want], intent_in: x.id, intent_out: x.of || null, value: words || null, replaces: x.link || null }); else await mench.takeBack(q, site.id, me.id, x.link);
    if (said && want) Promise.resolve().then(() => said(site, me, { id: x.id, tag: x.tag, of: x.of, by: x.by, say: want })).catch(e => console.error('[yesorno] what follows the ' + want + ' to #' + x.tag + ' was not done: ' + String(e && e.message).slice(0, 200)));
    return { ok: true, say: want, interactions: 1 };
  }
  /** Asks them something, unless the same was asked under that intent before → its hashtag, or '' @param {any} site @param {any} me who is to say
      @param {{ by: number, of: number, under: string, title: string, text?: string, like?: (x: any) => boolean, refs?: number[] }} o by: who asks; of: the intent of theirs; under: the hashtag of what the question stands under, that intent or something under it; like: whether one that was asked is the same, where its title does not say so;
      refs: the entities it asks about, each referenced on a line of its own */
  async function put(site, me, { by, of: its, under: tag, title, text = '', like, refs = [] }) {
    const k = await at(), head = inert(W.line(title, 200)), same = W.asked(head); if (!k.is || !k.yes || !k.no || !same || (await under(me, its)).some(like || (x => W.asked(x.title) === same))) return '';
    const about = [...new Set(refs.map(N))].filter(id => id && id !== k.is && id !== N(me.id)), names = new Map((await mench.entities(q, { id: [N(me.id), k.is, ...about] }, 'id, handle')).map(u => [N(u.id), u.handle])), reply = (await pub.types(q)).byId.get(ANSWERS[0]); if (!reply || !names.has(N(me.id)) || !names.has(k.is)) return '';
    const words = [head, inert(String(text || '').trim()), '', ...about.filter(id => names.has(id)).map(id => '@' + names.get(id)), '@' + names.get(k.is), (reply.prefix || '') + reply.sign + tag, ';@' + names.get(N(me.id))].join('\n'); if (!pub.isLimited(await pub.parse(q, words))) return '';      // (a question is for whoever is asked, and for nobody else to read)
    return (await pub.publish(pool, q, { site, me: { id: by, admin: false }, text: words, trusted: true })).hashtag;
  }
  /** @param {number[]} ids */
  async function heard(ids) {
    const k = await at(), out = new Map(); if (!ids.length || !k.is || !k.yes || !k.no) return out;
    for (const r of await q(`SELECT p.id, u.id AS who, u.handle, u.name, s.entity_out AS say, s.value AS words, i.time FROM mench.active_links m JOIN mench.active_intents p ON p.id = m.intent_in JOIN mench.active_links w ON w.intent_in = p.id AND w.entity_type = ${INCLUDES_ANY} AND w.entity_out IS NULL AND w.intent_out IS NULL JOIN mench.active_entities u ON u.id = w.entity_in
        LEFT JOIN mench.active_links s ON s.intent_in = p.id AND s.entity_in = u.id AND ${onLists('s', '$3::bigint[]')} LEFT JOIN mench.interactions i ON i.id = s.id
      WHERE m.entity_in = $1 AND ${bare('m')} AND p.id = ANY($2::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $4 AND ${bare('t')}) ORDER BY p.id, s.id`, [k.is, ids.map(N), [k.yes, k.no], k.todo])) {
      const list = out.get(N(r.id)) || out.set(N(r.id), []).get(N(r.id)), x = { id: N(r.who), handle: r.handle, name: r.name || r.handle, say: !r.say ? '' : N(r.say) === k.yes ? 'yes' : 'no', words: r.words || undefined, at: r.time || undefined }, had = list.findIndex(y => y.id === x.id);
      if (had < 0) list.push(x); else list[had] = x; }      // (of two, the newer one holds)
    return out;
  }
  /** Map(id → a line: whose yes or no it waits for, or what they said and when) @param {number[]} ids */
  async function told(ids) {
    const line$ = x => { const day = x.at ? new Date(x.at).toISOString().slice(0, 10) : ''; return (!x.say ? Sx('SayItWaitsForTheYesOrNoOf0rav', "It waits for the yes or no of @{}", x.handle) : x.say === 'yes' ? Sx('SaySaidYesToItOn4m6d', "@{} said yes to it on {}", x.handle, day) : Sx('SaySaidNoToItOn0qld', "@{} said no to it on {}", x.handle, day)) + (x.words ? ': ' + inert(x.words) : ''); };
    return new Map([...await heard(ids)].map(([id, list]) => [id, { line: list.map(line$).join('. ') }]));
  }
  return { of, asked, under, shown, waits, say, put, heard, told };
};
Object.assign(module.exports, { BORN, below });
