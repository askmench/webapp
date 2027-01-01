// App 3904406 on mench.com: Loops (@Loops). Its part that asks which of two holds (@WhichOneHolds). What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody writes that check-in is at four, and half a year before they wrote that it is at three. Each stands for itself, and an AI model goes by whichever it is told. A loop that references @WhichOneHolds finds such two, as its writer and on their key, and
   asks them which one holds: in At Work, with both side by side. Until they say so neither gives way, and no AI model is told that the two disagree (apps/3904406.tied.js, holds).

     what it looks at   what its writer wrote, the newest first, that stands by itself and says something an AI model may be told. No task, no step of one and no loop; no reply and no question to an AI model, but a decision is one of them whatever it answers,
                        until a later one takes its place (apps/7880042.js); nothing that references an entity of the list @NotCompared, such as an update of the site, a law or what was asked in a chat; no skill of an app; and none the code goes by
                        (skills.js, needed), which is changed by its words alone
     beside what        the older ones of them nearest to it, by the words and the entities the two share and few others have (near): nobody is asked of two that have nothing to do with one another. For whoever may change any intent what the site itself
                        wrote is among the older ones
     who tells          an AI model that is shown how each begins (#FindWhatCannotBothHold), and the same one once more, shown the two alone with all their words
     what is kept       on the list @Contradicts, for its writer: each that was looked at, by the number its words had, so that it is looked at again once they change and never before; and from the newer to the older each two that cannot both hold, with why

   What they said both hold is asked of again only once one of the two changes. A question is taken back where one of the two changed since: it asked about other words. And where the instruction the model goes by says something else since (#FindWhatCannotBothHold),
   the model is asked once more of each question that still waits, and takes back what it no longer finds. */
const mench = require('../interactions'), together = require('../together'), { onList } = require('../listed'), { ANSWERS } = require('../readers'), pub = require('../publish'), { keysOf } = require('./7697939'), { needed, version } = require('../skills');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const W = require('./3904406.tiewords'), asking = require('./3904406.asks'), { SAID } = require('./3904406.tied'), { inert } = require('./7663199');      // (inert: no sign in what a model wrote references anything)
const { MENTION, NEXT, INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const skill = require('../skills').reads({ FindWhatCannotBothHold: {} });
const HOW = require('../numbers')({ beside: 'OlderOnesComparedWith', each: 'CharactersOfEachCompared', whole: 'CharactersToldOfAnIntentOfAnEntity', chars: 'CharactersInAQuestionOnLinks', dollars: 'DollarsToFindWhatContradicts', most: 'PairsAskedOfAtOnce' });
const N = Number, LEAST = 0.15, LETTERS = 12, SENTENCE = 16, OLDER = '2026-12-01';      // LEAST: how near two stand that are asked about, from 0 to 1. LETTERS: what has fewer says nothing that could hold. OLDER: what was brought in from before this Mench holds nothing today
const breathe = () => new Promise(r => setImmediate(r)), pair = (a, b) => Math.min(a, b) + ' ' + Math.max(a, b), day = t => new Date(t).toISOString().slice(0, 10);

/** Beside each of `some` the older ones nearest to it, the nearest first: the fewer have a word, the more it counts that two of them do. Pure
    @param {any[]} all each { id, at: the number of its words, keys: Set } @param {any[]} some @param {number} most @param {(a: any, b: any) => boolean} [not] two that nobody is asked about @returns {Promise<Map<any, any[]>>} */
async function near(all, some, most, not = () => false) {
  const has = new Map(), out = new Map(); for (const x of all) for (const w of x.keys) { const l = has.get(w); if (l) l.push(x); else has.set(w, [x]); } let n = 0;
  const weighs = new Map([...has].map(([w, l]) => [w, Math.log(1 + all.length / l.length) ** 2])), size = new Map(all.map(x => [x, Math.sqrt([...x.keys].reduce((t, w) => t + weighs.get(w), 0)) || 1]));
  for (const x of some) {
    const both = new Map(); for (const w of x.keys) for (const y of has.get(w) || []) if (y.at < x.at) both.set(y, (both.get(y) || 0) + weighs.get(w));
    const got = [...both].map(([y, t]) => ({ y, alike: t / (size.get(x) * size.get(y)) })).filter(g => g.alike >= LEAST && !not(x, g.y));
    out.set(x, got.sort((a, b) => b.alike - a.alike || b.y.at - a.y.at).slice(0, most).map(g => g.y)); if (++n % 5 === 0) await breathe();
  }
  return out;
}

/* ai: asks an AI model, and says which entities are AI models (modelsAmong); can(id, action): whether that member was given an action; gone(): what gives way already (apps/3904406.tied.js); past(): what holds no more, by what it says itself (apps/7723776.until.js); home(): the site itself; asOf(): the number of the words the model is asked by; readable(id): SQL, whether that member may read the intent p */
module.exports = ({ q, pool, born, ai, can, gone, past = async () => new Map(), asOf = () => version('FindWhatCannotBothHold'), home, readable, stopping = () => false, now = Date.now, log = () => {} }) => {
  const { begin, over, each, ask, note } = asking({ q, pool, ai, stopping, now, log }); let busy = false;      // (one run at a time)
  const over$ = async () => new Map([...await gone(), ...await past()]);      // what holds no more, by another's word or by its own
  const idsOf = async () => { const at = await born.idsOf(q, ['WhichOneHolds', 'Contradicts', 'NotCompared', 'Loops', 'todo', 'Decision', 'Reads', 'Changes', 'Deletes']), id = h => N(at[h.toLowerCase()]) || 0, out = id('NotCompared') ? await mench.links(q, { entity_type: INCLUDE, entity_in: id('NotCompared'), entity_out: mench.SOME, alone: true }, 'l.entity_out AS id') : [];
    return { its: id('WhichOneHolds'), list: id('Contradicts'), app: id('Loops'), decided: id('Decision'), away: [id('todo'), id('Loops')].filter(Boolean), out: [...['Reads', 'Changes', 'Deletes'].map(id).filter(Boolean), ...out.map(r => N(r.id))] }; };
  const plain = l => `${l}.entity_type = ${MENTION} AND ${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`, leads = l => `${l}.entity_in IS NULL AND ${l}.entity_out IS NULL`, says = (id, on) => `EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = ${id} AND d.entity_in = ${on} AND ${plain('d')})`;

  /** What this member may decide about, as they read it: [{ id, tag, mine: whether they wrote it, at: the number of its words, time, title, text, keys }] */
  async function told(me, k) {
    const [from] = await mench.interactions(q, { time: { over: new Date(OLDER) } }, 'id', 'time', 1), by = [me.id, ...(await can(me.id, 'MayChangeIntents') ? [N(home().id)] : [])]; if (!from) return [];
    const rows = await q(`WITH RECURSIVE t(id) AS (SELECT l.intent_in FROM mench.active_links l JOIN mench.active_intents a ON a.id = l.intent_in AND a.entity_creator = ANY($1::bigint[]) WHERE l.entity_in = ANY($3::bigint[]) AND ${plain('l')}
        UNION SELECT l.intent_out FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND ${leads('l')})
      SELECT p.id, p.version, p.hashtag, p.body, v.time, $7::bigint IN (p.entity_creator, v.entity_creator) AS mine, (SELECT array_agg(DISTINCT a.entity_creator) FROM mench.active_links r JOIN mench.active_intents a ON a.id = r.intent_in WHERE r.intent_out = p.id AND r.entity_type = ANY($4::bigint[]) AND ${leads('r')}) AS answered
      FROM mench.active_intents p JOIN mench.interactions v ON v.id = p.version WHERE p.entity_creator = ANY($1::bigint[]) AND p.version >= $2 AND p.body IS NOT NULL AND ${readable(me.id)} AND NOT EXISTS (SELECT 1 FROM t WHERE t.id = p.id)
        AND NOT ${says('p.id', 'ANY($5::bigint[])')}
        AND CASE WHEN ${says('p.id', '$6')} THEN NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_out = p.id AND r.intent_in > p.id AND r.entity_type = ANY($4::bigint[] || ${NEXT}::bigint) AND ${leads('r')} AND ${says('r.intent_in', '$6')}) ELSE NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.intent_out IS NOT NULL AND r.entity_type = ANY($4::bigint[]) AND ${leads('r')}) END ORDER BY p.version`, [by, N(from.id), k.away, ANSWERS, k.out, k.decided, me.id]);
    const models = new Set((await ai.modelsAmong([...new Set(rows.flatMap(r => (r.answered || []).map(N)))])).map(m => N(m.id))), less = await over$(), some = rows.filter(r => !(r.answered || []).some(id => models.has(N(id))) && !less.has(N(r.id)) && !needed(N(r.id))), names = some.length ? await pub.lookup(q, some.map(r => r.body), []) : null;
    return some.map(r => { const body = pub.named(r.body, names), text = W.plain(body, HOW.whole); return { id: N(r.id), tag: r.hashtag, mine: r.mine, at: N(r.version), time: r.time, title: W.titleOf(body), text, keys: new Set([...keysOf(text), ...[...String(r.body).matchAll(/@(\d+)(?!\d)/g)].map(m => '@' + m[1])]) }; }).filter(x => W.letters(x.text) >= LETTERS);
  }
  /** What the list says for this member: { seen: Map(intent → { id, at }), open: [{ id, intent, at }], both: [{ id, intent, at }] } */
  async function stands(me, k) {
    const rows = (await q(`SELECT l.id, l.intent_in AS intent, l.intent_out AS at, l.num, ${SAID.is('l.value', 'wrong')} AS both, w.intent_out AS was FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id LEFT JOIN mench.interactions w ON w.id = c.replaces WHERE ${onList('l', '$1')} AND l.entity_in = $2 AND l.intent_in IS NOT NULL`, [k.list, me.id]));
    return { seen: new Map(rows.filter(r => !r.at && !r.both).map(r => [N(r.intent), { id: N(r.id), at: N(r.num) }])), open: rows.filter(r => r.at).map(r => ({ id: N(r.id), intent: N(r.intent), at: N(r.at) })), both: rows.filter(r => r.both && r.was).map(r => ({ id: N(r.id), intent: N(r.intent), at: N(r.was) })) };
  }

  /** One run: { found, trouble } @param {any} site @param {any} me @param {{ intent: number, hashtag: string }} loop @param {any} model who is asked: { app, model } */
  async function run(site, me, loop, model) {
    const k = await idsOf(); if (!k.its || !k.list || busy) return { found: [], trouble: [] }; busy = true;
    try {
      const c = begin(site, me, loop, model, HOW.dollars), all = await told(me, k), by = new Map(all.map(x => [x.id, x])), { seen, open, both } = await stands(me, k), since = l => !by.has(l.intent) || !by.has(l.at) || Math.max(by.get(l.intent).at, by.get(l.at).at) > l.id; let n = 0, looked = 0;
      const old = open.filter(since); if (old.length) await mench.takeBack(q, site.id, k.app, old.map(l => l.id));
      const never = new Set([...open, ...both].filter(l => !since(l)).map(l => pair(l.intent, l.at))), heads = all.filter(x => x.mine && (seen.get(x.id) || {}).at !== x.at).reverse(), beside = await near(all, heads, HOW.beside, (x, y) => never.has(pair(x.id, y.id)));
      const keep = (some, hits = []) => together(pool, async run => { await mench.writeAll(run, site.id, k.app, some.map(x => ({ type: LISTED, entity_out: k.list, entity_in: me.id, intent_in: x.id, num: x.at, replaces: (seen.get(x.id) || {}).id })));
        if (hits.length) await mench.writeAll(run, site.id, c.by.id, hits.map(h => ({ type: LISTED, entity_out: k.list, entity_in: me.id, intent_in: h.x.id, intent_out: h.y.id, value: inert(h.why) }))); looked += some.length; n += hits.length; });
      const says = (no, x, most) => no + ' (' + day(x.time) + '): ' + W.start(x.text, most), why = (got, no) => { const v = got.get(no) || ''; return W.letters(v) >= SENTENCE ? W.line(v, 400) : ''; };
      const alone$ = (x, y) => ask(c, skill('FindWhatCannotBothHold'), says(1, x, HOW.whole) + '\n' + says('c1', y, HOW.whole));      // the two alone, with all their words
      // the model goes by other words than when it found these: of each that still waits it is asked once more
      let freed = 0; await each(c, open.filter(l => !since(l) && l.id < asOf()), async l => { const got = await alone$(by.get(l.intent), by.get(l.at)), is = got && why(got, 'c1'); if (!got) return; if (!is) freed++;
        await (is ? mench.writeAll(q, site.id, c.by.id, [{ type: LISTED, entity_out: k.list, entity_in: me.id, intent_in: l.intent, intent_out: l.at, value: inert(is), replaces: l.id }]) : mench.takeBack(q, site.id, c.by.id, [l.id])); });
      const alone = heads.filter(x => !beside.get(x).length); for (let i = 0; i < alone.length; i += 250) await keep(alone.slice(i, i + 250));
      await each(c, W.parts(heads.filter(x => beside.get(x).length), x => [x, ...beside.get(x)].reduce((t, y) => t + Math.min(HOW.each, y.text.length) + 20, 0), { chars: HOW.chars, most: 12 }), async some => {
        const c$ = [], got = await ask(c, skill('FindWhatCannotBothHold'), some.map((x, i) => [says(i + 1, x, HOW.each), ...beside.get(x).map(y => says('c' + c$.push({ x, y }), y, HOW.each))].join('\n')).join('\n\n')); if (!got) return;
        const hits = [], open = new Set(); for (const [i, p] of c$.entries()) if (why(got, 'c' + (i + 1))) { const sure = await alone$(p.x, p.y); if (!sure) open.add(p.x); else if (why(sure, 'c1')) hits.push({ ...p, why: why(sure, 'c1') }); }
        const done = some.filter((x, i) => !open.has(x) && (got.has(String(i + 1)) || c$.some((p, j) => p.x === x && got.has('c' + (j + 1))))); await keep(done, hits.filter(h => done.includes(h.x)));
      });
      log('[holds] member ' + me.id + ': ' + looked + ' of ' + heads.length + ' new or changed looked at, among ' + all.length + '; ' + n + ' contradict an older one, ' + (old.length + freed) + ' questions taken back; asked ' + c.asked + ' times, $' + c.cost.toFixed(4));
      const found = n ? [n === 1 ? Sx('Say1ThingYouWroteContradictsAnOlderOneAtWorkAsk2hcd', "1 thing you wrote contradicts an older one: {At Work} asks which one holds") : Sx('SayThingsYouWroteContradictAnOlderOneAtWorkAsks33ym', "{} things you wrote contradict an older one: {At Work} asks which one holds", n)] : [];
      await note(c, loop, k.its, found[0] || Sx('SayNothingNewContradictsAnythingOlder4x96', "Nothing new contradicts anything older.")); return { found, trouble: c.why ? [c.why] : [] };
    } finally { busy = false; }
  }

  /** What waits for a member's word, the newest first and no more at once than Mench says: a line of At Work each, { kind: 'holds', link, why, at, two: [{ hashtag, title, text, day }], first, more: how many wait behind it } @param {any} me */
  async function waits(me) {
    if (!me || !me.id || me.viaKey) return []; const k = await idsOf(); if (!k.list) return []; const less = await over$();
    const rows = (await q(`SELECT l.id, l.value AS why, i.time, l.intent_in AS a, l.intent_out AS b FROM mench.active_links l JOIN mench.interactions i ON i.id = l.id JOIN mench.active_intents a ON a.id = l.intent_in JOIN mench.active_intents b ON b.id = l.intent_out
      WHERE ${onList('l', '$1')} AND l.entity_in = $2 AND greatest(a.version, b.version) < l.id ORDER BY l.id DESC`, [k.list, me.id])).filter(r => !less.has(N(r.a)) && !less.has(N(r.b))), first = rows.slice(0, HOW.most), ids = [...new Set(first.flatMap(r => [N(r.a), N(r.b)]))]; if (!ids.length) return [];
    const at = await q(`SELECT p.id, p.hashtag, p.body, v.time FROM mench.active_intents p JOIN mench.interactions v ON v.id = p.version WHERE p.id = ANY($1::bigint[]) AND ${readable(me.id)}`, [ids]), names = at.length ? await pub.lookup(q, at.map(r => r.body), []) : null;
    const of = new Map(at.map(r => { const body = pub.named(r.body, names), title = W.titleOf(body), text = W.plain(body, 1e6); return [N(r.id), { hashtag: r.hashtag, title: title || '#' + r.hashtag, text: W.start(text.startsWith(title) ? text.slice(title.length).trim() : text, 320), day: day(r.time) }]; }));
    return first.filter(r => of.has(N(r.a)) && of.has(N(r.b))).map((r, i, all) => ({ kind: 'holds', link: N(r.id), why: String(r.why || ''), at: new Date(r.time).getTime(), two: [of.get(N(r.a)), of.get(N(r.b))], first: i === 0 || undefined, more: (i === all.length - 1 && rows.length - first.length) || undefined }));
  }
  return { run, waits };
};
Object.assign(module.exports, { near });
