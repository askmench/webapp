// App 3541686 on mench.com: Messages (@Messages). What one entity did that concerns another: a task given, a reply, a payment, a follow.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written to make one of these. Each is the interaction that did it, read from Mench's history and not from what stands today: so a line stays where it is
   once it was read, and when what it says was taken back since, which it then says. Who may read the intent it is about is asked each time it is shown.

   What it is called here, and which interaction says it. Which of them make a conversation new, and which are only shown in it, two lists on Mench say
   (@ActionsThatCount, @ActionsOnlyShown): moving one from the one to the other is all it takes, and one that stands in neither is not shown. A third (@ActionsThatAsk) says which
   of those that count do so whoever did it: any other does only where a person did, and not an AI model, an agent, a loop or the site by itself
     task      gave them a task                      +@, or an older _@ (given.js), at an intent that references @todo
     sign      asks them to sign                     any other reference to them, where the intent asks for a signature
     mention   named them                            any other reference to them. Not a message of a chat, nor a view of Messages, nor what a connection brought in, nor what an AI model read for them, nor what an AI feature kept
     reply     answered an intent of theirs          or commented on a task that is theirs to do. One that names them too is told once, as this
     closed    finished or called off a task         that they wrote or do (what @CompletedTasks lists); state: set it to anything else
     handed    gave a task they wrote to another     or took it
     moved     put another due date on such a task
     placed    placed them in a space                left: took them out; asks: asked to join one they run
     free      put a task in a space they are in     that nobody has. It belongs to that space's conversation
               or was the last who had a task there and left it, or was taken off (`said`: off; let: a loop did it, so that whoever wants it takes it). Of a task that is in no space, its writer is told
               or says that it is still free         as the agent of a site does when it starts soon (`said`: still; apps/3897375.free.js)
     changed   changed the words of an intent      of several changes of theirs within an hour the first. What another of these lines says (a date, whose task it is) is no change of its words
     shelved   archived one                        removed: took one off Mench, which is told by its title. A site, a connection and an AI model do none of the three for anybody to hear of
     follow, like, paid
     trouble   an AI model stopped answering them, or its maker offers it no more (apps/3467924.misses.js)
     loop      a loop of theirs did something        loopfail: could not do its work, where the run before could (apps/3904406.run.js)
     sides     a connection: a value they changed was changed at its app too, and they are asked which stands (3900164.both.js)
     erase     asked to be erased, and wrote for a space they run: what is still needed there is to be kept before that day (apps/7663199.erase.js)
     erasing   asks to be erased, and waits for the yes of whoever may give it
   A line is told by the first interaction that made it (`firsts`): a name that only moved in its intent, and one a merge carried over, are written again under a new
   number, and nobody is told of them twice. */
const mench = require('../interactions');
const { may } = require('../rights');
const { INCLUDE, FOLLOW, PAID, MENTION, INCLUDES_ANY, LIKE, REMOVAL, INTENT, LISTED_INTENT: LISTED } = require('../ids'), limits = require('../limits');
const born = require('../born'), given = require('../given'), spaces = require('../spaces'), { ROLE } = spaces, { made } = require('../memory');
// what a link said before in other words, and says again since: nothing happened that anybody is told of
const anew = () => `EXISTS (SELECT 1 FROM mench.interactions o WHERE o.id = c.replaces AND o.entity_in = c.entity_in AND o.entity_out = c.entity_out AND ${ROLE.same('c.value', 'o.value')})`;
const { SAID } = require('./3895805.tally');      // (the line of an answer that says whose key paid for it names somebody, and tells them nothing: what somebody else asked with it they see where they lent it)
const harness = require('./5705434'), failures = require('./5706136'), { saysFor, wasPut, putOn, firstId } = require('../listed');      // an intent on a list: a task on that of its state
const { CHOICE, ANSWERS } = require('../readers'), { WHEN } = require('../listorder');
const N = Number, ids$ = list => `'{${[...list].map(N).filter(Boolean).join(',')}}'::bigint[]`;
const AT = a => `${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`, BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;      // a reference of an intent to an entity; a link between two entities
const SHOWS = require('../numbers')({ words: 'CharactersShownOfAnAction', loop: 'CharactersShownOfALoopRun' });
const titleOf = r => String(r.said || '').split('\n')[1] || '';      // (of an intent that was taken off Mench: the first of its words, as they last stood)
const KEEP = 600000;                                          // how long what was read for a member is added to, before it is read whole again

module.exports = ({ q, LIMITS, OPEN, GRANTED, CARD, present, people, social, menu, aiSets, stops = async () => [], runs = async () => [] }) => {
  // the references that put somebody on an intent, and the ones among them that give a task (given.js)
  const MARKS = () => [MENTION, ...limits.of({ by: 'entity', out: false }), ...given.TYPES()], GIVES = given.WORKS;      // (GIVES('l'): the link gives a task; GIVES('c', 'entity_type') of an interaction)
  const known = () => made('what Messages reads of what was done', async () => {
    const STATES = require('./3900164.pmsmodel').TASK.states, at = await born.idsOf(q, ['todo', 'DueDate', ...STATES, 'CompletedTasks', 'AgreementSign', 'PMSMessageAt', 'PMSRecordPrint', 'PMSActions', 'MessagesViews', 'AIFeatures', 'ActionsThatCount', 'FailedAnswer', 'ToBeErased', 'AsksToBeErased', 'LostByErasing', 'PMSChanges', 'ToldNobodyHasIt', 'Loops', 'ArchivedTasks', 'ActionIntentChanged']);
    const under = async id => (id ? await mench.links(q, { entity_in: id, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out AS id') : []).map(r => N(r.id));
    const states = STATES.map(s => N(at[s.toLowerCase()])).filter(Boolean), done = (await under(at.completedtasks)).filter(id => states.includes(id)), [first] = at.actionsthatcount ? await mench.interactions(q, { id: at.actionsthatcount }, 'floor(extract(epoch FROM time))::bigint AS s') : [];
    return { todo: N(at.todo) || 0, due: N(at.duedate) || 0, states, done: done.length ? done : states.slice(2), sign: N(at.agreementsign) || 0, brought: [at.pmsmessageat, at.pmsrecordprint, at.pmsactions, at.messagesviews].map(N).filter(Boolean), kept: await under(at.aifeatures),
      since: N(at.actionsthatcount) || 0, sinceAt: first ? N(first.s) : 0, missed: N(at.failedanswer) || 0, erased: N(at.tobeerased) || 0, asksErased: N(at.askstobeerased) || 0, lost: N(at.lostbyerasing) || 0, changes: N(at.pmschanges) || 0, told: N(at.toldnobodyhasit) || 0, loops: N(at.loops) || 0, archive: N(at.archivedtasks) || 0, heard: N(at.actionintentchanged) || 0 };
  });
  /** Which kinds count as new, which of those whoever did it, and which are only shown, as Mench lists them today */
  const levels = async () => { const of = async h => new Set((((await menu(h)) || {}).kids || []).map(x => x.key).filter(Boolean)); return { counts: await of('ActionsThatCount'), asks: await of('ActionsThatAsk'), shows: await of('ActionsOnlyShown') }; };

  /* What was done after an interaction, one question for each way it is said. `$1` the member, `$2` that interaction, `$3` who else: by them toward the member, or `mine`, by the
     member toward them. With nobody named it is anybody else. Gives { id, kind, line: who wrote that interaction, by, whom, intent, about, said, how: its type } */
  function questions(k, { mine, named, run, erases = false, table = 'mench.interactions' }) {
    const them = col => (named ? `${col} = ANY($3::bigint[])` : `(${col} <> $1 AND $3::bigint[] IS NULL)`), did = col => (mine ? `${col} = $1` : them(col)), to = col => (mine ? them(col) : `${col} = $1`), and = '\n        AND ';
    const task = at => `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = ${at} AND t.entity_in = ${k.todo} AND ${AT('t')})`, theirs = at => `EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = ${at} AND ${to('g.entity_in')} AND ${GIVES('g')} AND ${AT('g')})`;
    const ask = (kind, { line = 'c.entity_creator', by = 'c.entity_creator', whom, intent = 'NULL', about = 'NULL', val = 'NULL' }, from, ...where) => `SELECT c.id, '${kind}' AS kind, ${line} AS line, ${by} AS by, ${whom} AS whom, ${intent}::bigint AS intent, ${about}::bigint AS about, ${val}::text AS said, c.entity_type AS how FROM ${from} WHERE c.id > $2${and}${where.join(and)}`;
    const answer = `c.entity_type = ANY(${ids$(ANSWERS)}) AND c.entity_in IS NULL AND c.entity_out IS NULL AND NOT coalesce(${WHEN('c')}, false)`;      // (a message a connection brought in answers the first of its thread, with the second it was sent)
    const out = [
      ask('named', { by: 'p.entity_creator', whom: 'c.entity_in', intent: 'c.intent_in' }, `${table} c JOIN mench.active_intents p ON p.id = c.intent_in`, to('c.entity_in'), `c.entity_type = ANY(${ids$(MARKS())})`, AT('c'), `${SAID.is('c.value', 'paid')} IS NOT TRUE`, mine ? 'c.entity_creator = $1' : `c.entity_creator <> $1 AND (${them('c.entity_creator')} OR ${them('p.entity_creator')})`),
      ask('reply', { line: 'r.entity_creator', by: 'r.entity_creator', whom: 'o.entity_creator', intent: 'c.intent_in', about: 'c.intent_out' }, `mench.active_intents o JOIN ${table} c ON c.intent_out = o.id JOIN mench.active_intents r ON r.id = c.intent_in`, to('o.entity_creator'), answer, did('r.entity_creator')),
      ask('reply', { line: 'r.entity_creator', by: 'r.entity_creator', whom: 'o.whom', intent: 'c.intent_in', about: 'c.intent_out' }, `(SELECT DISTINCT g.intent_in AS id, g.entity_in AS whom FROM mench.active_links g WHERE ${to('g.entity_in')} AND ${GIVES('g')} AND ${AT('g')} OFFSET 0) o JOIN ${table} c ON c.intent_out = o.id JOIN mench.active_intents r ON r.id = c.intent_in`, answer, did('r.entity_creator')),
      ask('like', { by: 'c.entity_in', whom: 'o.entity_creator', about: 'c.intent_out' }, `mench.active_intents o JOIN ${table} c ON c.intent_out = o.id`, to('o.entity_creator'), `c.entity_type = ${LIKE} AND c.entity_out IS NULL AND c.intent_in IS NULL`, did('c.entity_in')),
      ask('follow', { by: 'c.entity_out', whom: 'c.entity_in' }, `${table} c`, to('c.entity_in'), `c.entity_type = ${FOLLOW} AND ${BARE('c')}`, did('c.entity_out')),
      ask('paid', { by: 'c.entity_in', whom: 'p.entity_creator', intent: 'c.intent_in', val: `split_part(c.value, E'\\n', 1)` }, `${table} c JOIN mench.active_intents p ON p.id = c.intent_in`, to('p.entity_creator'), `c.entity_type = ${PAID} AND c.value ~ E'^[A-Z]{3} [0-9.]+\\nINV'`, did('c.entity_in')),      // (the earlier platform's payments name no invoice of PayPal's, and are not told)
      ask('placed', { whom: 'c.entity_out', about: 'c.entity_in', val: 'c.value' }, `${table} c`, to('c.entity_out'), `c.entity_type = ${INCLUDE} AND ${BARE('c')} AND ${ROLE.is('c.value', 'member', 'admin')} AND NOT ${anew()}`, did('c.entity_creator'), `c.entity_in = ANY(${ids$(spaces.held().byId.keys())})`),
      ask('left', { by: 'v.entity_creator', whom: 'c.entity_out', about: 'c.entity_in' }, `mench.interactions w JOIN ${table} v ON v.replaces = w.id AND v.entity_type = ${REMOVAL} JOIN LATERAL (SELECT v.id, v.entity_creator, v.entity_type, w.entity_out, w.entity_in) c ON true`, to('w.entity_out'), `w.entity_type = ${INCLUDE} AND ${BARE('w')} AND ${ROLE.is('w.value', 'member', 'admin')}`, did('v.entity_creator'), `w.entity_in = ANY(${ids$(spaces.held().byId.keys())})`)];
    // what somebody did to an intent of another: told from the day Mench has a name for it, and never what a site wrote itself
    if (k.heard) {
      const by = `${did('c.entity_creator')}${and}c.entity_creator <> c.entity_domain${and}c.id > ${k.heard}`, said = v => `regexp_replace(${v}, E'\\n(@${k.due}( [^\\n]*)?|[+_]@[0-9]+)(?=\\n|$)', '', 'g')`, version = a => `${a}.entity_type = ${INTENT} AND ${a}.entity_in IS NULL AND ${a}.intent_out IS NULL`, of = `${table} c JOIN mench.active_intents p ON p.id = c.intent_in`;
      out.push(ask('changed', { whom: 'p.entity_creator', intent: 'p.id' }, `${of} JOIN mench.interactions w ON w.id = c.replaces`, to('p.entity_creator'), version('c'), by, `${said('w.value')} IS DISTINCT FROM ${said('c.value')}`, `NOT EXISTS (SELECT 1 FROM mench.interactions o WHERE o.intent_in = c.intent_in AND ${version('o')} AND o.entity_creator = c.entity_creator AND o.id < c.id AND o.id > ${k.heard} AND o.time > c.time - interval '1 hour')`),
        ask('removed', { whom: 'b.entity_creator', val: 'w.value' }, `${table} c JOIN mench.interactions w ON w.id = c.replaces AND w.entity_type = ${INTENT} JOIN mench.interactions b ON b.id = coalesce(w.intent_in, w.id)`, to('b.entity_creator'), `c.entity_type = ${REMOVAL}`, by));
      if (k.archive) out.push(ask('shelved', { whom: 'p.entity_creator', intent: 'p.id' }, of, to('p.entity_creator'), `c.entity_type = ${LISTED} AND c.entity_out = ${k.archive} AND c.intent_out = c.intent_in`, by));
    }
    if (run.length || (mine && named)) out.push(ask('asks', { by: 'c.entity_out', whom: 'c.entity_in', about: 'c.entity_in' }, `${table} c`, mine ? 'c.entity_in = ANY($3::bigint[])' : `c.entity_in = ANY(${ids$(run)})`, `c.entity_type = ${INCLUDE} AND ${BARE('c')} AND ${ROLE.is('c.value', 'join')} AND c.entity_creator = c.entity_out AND NOT ${anew()}`, did('c.entity_out')));
    // (the spaces that lose something were written with the request, a link for each. What is read here says them behind its day)
    const loses = `mench.interactions s WHERE s.entity_in = ${k.lost} AND s.entity_out = c.entity_out AND s.entity_type = ${INCLUDE} AND ${BARE('s')} AND s.id > c.id AND ${same('s', 'c')}`;
    if (run.length && k.erased && k.lost) out.push(ask('erase', { line: 'c.entity_out', by: 'c.entity_out', whom: '$1::bigint', val: `c.value || (SELECT string_agg(' ' || s.value, '' ORDER BY s.id) FROM ${loses})` }, `${table} c`, `c.entity_in = ${k.erased} AND c.entity_type = ${INCLUDE} AND ${BARE('c')} AND EXISTS (SELECT 1 FROM ${loses} AND s.value = ANY('{${run.map(id => '@' + N(id)).join(',')}}'::text[]))`, did('c.entity_out')));
    if (erases && k.asksErased) out.push(ask('erasing', { line: 'c.entity_out', by: 'c.entity_out', whom: '$1::bigint', val: 'c.value' }, `${table} c`, `c.entity_in = ${k.asksErased} AND c.entity_type = ${INCLUDE} AND ${BARE('c')}`, did('c.entity_out')));
    // (the task that asks which of two values stands is on the list of changes for the thing, the connection it goes through its number: apps/3900164.changes.js)
    if (k.changes && !mine && !named) out.push(ask('sides', { line: 'c.num', by: 'c.num', whom: '$1::bigint', intent: 'c.intent_in' }, `${table} c`, `c.entity_type = ${LISTED} AND c.entity_out = ${k.changes} AND c.entity_in IS NOT NULL AND c.intent_in IS NOT NULL AND c.num IS NOT NULL AND c.entity_creator = $1 AND $3::bigint[] IS NULL`));
    if (k.todo && k.states.length) out.push(ask('state', { whom: 'p.entity_creator', intent: 'c.intent_in', about: putOn('c') }, `${table} c JOIN mench.active_intents p ON p.id = c.intent_in`, `${wasPut('c', ids$(k.states))} AND c.intent_out = c.intent_in`, did('c.entity_creator'), `(${to('p.entity_creator')} OR ${theirs('c.intent_in')})`),
      ask('handed', { whom: 'p.entity_creator', intent: 'c.intent_in', about: 'c.entity_in' }, `${table} c JOIN mench.active_intents p ON p.id = c.intent_in`, `${GIVES('c', 'entity_type')} AND c.entity_in IS NOT NULL AND ${AT('c')}`, to('p.entity_creator'), did('c.entity_creator'), `NOT ${to('c.entity_in')} AND ${task('c.intent_in')}`, 'NOT EXISTS (SELECT 1 FROM mench.interactions o WHERE o.id = c.replaces AND o.entity_in = c.entity_in)'));
    if (k.todo && k.due) out.push(ask('moved', { whom: 'p.entity_creator', intent: 'c.intent_in', val: 'c.value' }, `${table} c JOIN mench.active_intents p ON p.id = c.intent_in JOIN mench.interactions o ON o.id = c.replaces AND o.entity_in = c.entity_in AND o.value IS DISTINCT FROM c.value`, `c.entity_in = ${k.due} AND ${AT('c')} AND c.value ~ '^\\d{4}-\\d\\d-\\d\\d'`, did('c.entity_creator'), `(${to('p.entity_creator')} OR ${theirs('c.intent_in')})`, task('c.intent_in')));
    return out;
  }
  /* All of these as one question, of what was written since a moment ago (`news`): it begins at the few new interactions that can concern a member, which are those about an intent, those that name them or one of
     these (`near`: what they run), and those that take something back. An import, which writes thousands of links between entities, leaves nothing to look at */
  const lately = (all, near) => `WITH news AS MATERIALIZED (SELECT c.* FROM mench.interactions c WHERE c.id > $2 AND (num_nonnulls(c.intent_in, c.intent_out) > 0 OR c.entity_in = $1 OR c.entity_out = $1 OR c.entity_type = ${REMOVAL} OR c.entity_in = ANY(${ids$(near.filter(Boolean))})))\n(`
    + all.join(')\nUNION ALL (') + ')';
  /* The tasks in these spaces that nobody has: those somebody else put there and gave to nobody as they wrote them, one line each; and those whose last member left it or was taken off, a
     line each time that happens; and those the agent of their site says are still free, a line each time it does. Every interaction has a moment of its own, so what one change wrote is what the same writer wrote within a few seconds of it (`same`) */
  const same = (a, b) => `${a}.entity_creator = ${b}.entity_creator AND ${a}.time < ${b}.time + interval '5 seconds'`;
  const freeOnes = (k, me, since, places) => { const task = `t.entity_in = ${k.todo} AND ${AT('t')}`, holds = (a, by) => `${a}.intent_in = p.id AND ${GIVES(a, 'entity_type')} AND ${a}.entity_in IS NOT NULL AND ${AT(a)}${by ? ' AND ' + by : ''}`;
    return !k.todo ? [] : Promise.all([places.length ? q(`SELECT DISTINCT ON (c.intent_in) c.id, 'free' AS kind, p.entity_creator AS line, p.entity_creator AS by, NULL::bigint AS whom, c.intent_in AS intent, c.entity_in AS about, NULL::text AS said, c.entity_type AS how
        FROM mench.active_links t JOIN mench.active_intents p ON p.id = t.intent_in JOIN mench.interactions c ON c.intent_in = p.id AND c.entity_in = ANY($3::bigint[]) AND ${AT('c')} AND c.id > $2
        WHERE ${task} AND p.entity_creator <> $1 AND NOT EXISTS (SELECT 1 FROM mench.interactions g JOIN mench.interactions b ON b.id = p.id WHERE ${holds('g', same('g', 'b'))}) ORDER BY c.intent_in, c.id`, [me.id, since, places]) : [],
      q(`SELECT v.id, 'free' AS kind, v.entity_creator AS line, v.entity_creator AS by, w.entity_in AS whom, p.id AS intent, s.entity_in AS about, CASE WHEN v.entity_app = ${k.loops} THEN 'let' ELSE 'off' END AS said, w.entity_type AS how
        FROM mench.active_links t JOIN mench.active_intents p ON p.id = t.intent_in LEFT JOIN LATERAL (SELECT l.entity_in FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = ANY($3::bigint[]) AND ${AT('l')} ORDER BY l.id LIMIT 1) s ON true
          JOIN mench.interactions w ON ${holds('w')} JOIN mench.interactions v ON v.replaces = w.id AND v.entity_type = ${REMOVAL} AND v.id > $2 AND v.entity_creator <> $1
        WHERE ${task} AND (s.entity_in IS NOT NULL OR p.entity_creator = $1)
          AND NOT EXISTS (SELECT 1 FROM mench.interactions g WHERE ${holds('g', `(g.id < v.id OR ${same('g', 'v')})`)} AND NOT EXISTS (SELECT 1 FROM mench.interactions z WHERE z.replaces = g.id AND (z.id < v.id OR ${same('z', 'v')})))      -- (somebody else had it still, or was given it in the same change)
          AND NOT EXISTS (SELECT 1 FROM mench.interactions g JOIN mench.interactions z ON z.replaces = g.id AND z.entity_type = ${REMOVAL} AND z.id > v.id AND ${same('z', 'v')} WHERE ${holds('g')})      -- (of several who were taken off at once, the last)`, [me.id, since, places]),
      k.told && places.length ? q(`SELECT c.id, 'free' AS kind, c.entity_creator AS line, c.entity_creator AS by, NULL::bigint AS whom, c.intent_in AS intent, s.entity_in AS about, 'still' AS said, c.entity_type AS how
        FROM mench.active_links c JOIN LATERAL (SELECT l.entity_in FROM mench.active_links l WHERE l.intent_in = c.intent_in AND l.entity_in = ANY($2::bigint[]) AND ${AT('l')} ORDER BY l.id LIMIT 1) s ON true
        WHERE c.entity_type = ${LISTED} AND c.entity_out = ${k.told} AND c.id > $1 AND c.value IS NULL`, [since, places]) : []]).then(x => x.flat()); };      // (one with a value was said as somebody left it, which is a line already)

  /* What decides how a line reads, of each of these intents: { by, refs: which of the entities that matter here it references, to: whom it is limited to with ;@, more: limited otherwise too,
     told: a message of a thread, choice: a part of a question, may: this member may read it } */
  async function facts(me, list) {
    if (!list.length) return new Map(); const k = await known(), matter = [k.todo, k.sign, ...k.brought, ...k.kept].filter(Boolean);
    const its = (what, where, a = 'l') => `ARRAY(SELECT ${what} FROM mench.active_links ${a} WHERE ${a}.intent_in = p.id AND ${AT(a)} AND ${a}.entity_in IS NOT NULL AND ${where})`;
    return new Map((await mench.intents(q, { id: list, given: { limits: LIMITS, me: me.id, x: may(me, 'MayOpenLimitedIntents') } }, `p.id, p.entity_creator AS creator, ${its('l.entity_in', `l.entity_in = ANY(${ids$(matter)})`)} AS refs, ${its('l.entity_in', `l.entity_type = ${INCLUDES_ANY}`)} AS "to", ${CHOICE('p')} AS choice, (p.entity_creator = :me OR :x OR ${OPEN.replace('$L', ':limits')} OR ${GRANTED('p', ':me', me.id)}) AS may, EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ANY(${ids$(LIMITS.filter(t => t !== INCLUDES_ANY))})) AS more, EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_type = ANY(${ids$(ANSWERS)}) AND ${WHEN('w')}) AS told`)).map(r => [N(r.id), { by: N(r.creator), refs: r.refs.map(N), to: [...new Set(r.to.map(N))], more: r.more, told: r.told, choice: r.choice, may: r.may }]));
  }
  /** An intent of a chat: limited to its writer and somebody else, and to nobody otherwise. `models`: the entities that write as an AI model */
  const isChat = (f, models) => !!f && !f.more && f.to.length > 1 && (f.to.includes(f.by) || models.has(f.by));

  // What was read, as lines: what is no line of its own is left out, and each is said once
  async function settle(me, rows, { mine = false, had = new Set() } = {}) {
    const k = await known(), models = new Map((await aiSets()).flatMap(s => s.ids.map(id => [N(id), N(s.app.id)]))), all = rows.map(r => ({ ...r, id: N(r.id), line: N(r.line), by: N(r.by), whom: N(r.whom) || 0, intent: N(r.intent) || 0, about: N(r.about) || 0, how: N(r.how) }));
    const f = await facts(me, [...new Set(all.flatMap(r => [r.intent, ['like', 'reply'].includes(r.kind) ? r.about : 0]).filter(Boolean))]), answers = new Set(all.filter(r => r.kind === 'reply').map(r => r.intent)), out = [];
    // an AI model names whoever asked in every answer and in every idea of one: that is the answer, which stands among the messages. What it says of them to somebody else is a mention
    const said = all.filter(r => r.kind === 'named' && models.has(r.by) && !answers.has(r.intent)).map(r => r.intent), else$ = new Set(said.length ? (await q(`SELECT DISTINCT l.intent_in AS id FROM mench.active_links l JOIN mench.active_intents o ON o.id = l.intent_out AND o.entity_creator <> $2 WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_type = ANY(${ids$(ANSWERS)}) AND l.entity_in IS NULL`, [said, me.id])).map(r => N(r.id)) : []);
    for (const r of all) {
      const p = r.intent ? f.get(r.intent) : null, on = r.about && ['like', 'reply'].includes(r.kind) ? f.get(r.about) : null;
      if (r.intent && (!p || !p.may || p.choice || p.told || p.refs.some(x => k.brought.includes(x) || k.kept.includes(x)) && r.kind !== 'state')) continue;
      if (r.kind === 'like' && (!on || !on.may)) continue;
      if (['changed', 'shelved', 'removed'].includes(r.kind) && models.has(r.by)) continue;
      if (mine && models.has(r.whom) && ['named', 'reply'].includes(r.kind)) continue;      // (what they asked it: a message)
      if (r.kind === 'named') {
        const task = !!p && p.refs.includes(k.todo), gives = given.works({ type: r.how, id: r.id });
        if (isChat(p, models)) continue;                    // (a task sent to a chat is a message of it)
        if (task && gives) { r.kind = 'task'; r.by = r.line; } else if (answers.has(r.intent) || (models.has(r.by) && !else$.has(r.intent))) continue; else r.kind = p.refs.includes(k.sign) ? 'sign' : 'mention';
        if (mine ? r.by !== me.id : r.by === me.id) continue;
      }
      if (r.kind === 'reply' && (isChat(p, models) || models.has(r.by))) continue;      // an answer inside a chat is the message it is, and so is an AI model's
      if (r.kind === 'state' && k.done.includes(r.about)) r.kind = 'closed';
      out.push(r);
    }
    const first = await firsts(out.filter(r => r.kind !== 'moved').map(r => r.id)), told = [];      // (a date that moved is told by the interaction that says it now: each says something the one before it did not)
    for (const r of out.map(r => ({ ...r, id: first.get(r.id) || r.id })).sort((a, b) => a.id - b.id)) {
      const once = ['task', 'sign', 'mention', 'reply', 'free'].includes(r.kind) && !['off', 'let', 'still'].includes(r.said) ? (r.kind === 'task' ? 'task' : 'said') + r.intent + ':' + r.whom : r.kind + r.id; if (had.has(once)) continue; had.add(once);
      const { how, line, ...x } = r; told.push(x);
    }
    return told;
  }
  // The first interaction that made each of these: an edit that puts a line above a name writes that name's link again, and so does a merge with every link of the one it takes in (which is an entity
  // no more). A link that takes the place of one to somebody else is news
  async function firsts(list) {
    return new Map((list.length ? await q(`WITH RECURSIVE back AS (SELECT c.id AS last, c.id, c.replaces, c.intent_in, c.entity_in FROM mench.interactions c WHERE c.id = ANY($1::bigint[]) AND c.replaces IS NOT NULL AND c.entity_type <> ${REMOVAL} AND c.intent_in IS NOT NULL
        UNION ALL SELECT b.last, c.id, c.replaces, c.intent_in, c.entity_in FROM back b JOIN mench.interactions c ON c.id = b.replaces WHERE c.intent_in IS NOT DISTINCT FROM b.intent_in AND num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out) > 1
          AND (c.entity_in IS NOT DISTINCT FROM b.entity_in OR NOT EXISTS (SELECT 1 FROM mench.active_entities e WHERE e.id = c.entity_in)))
      SELECT last, min(id) AS first FROM back GROUP BY last`, [list]) : []).map(r => [N(r.last), N(r.first)]));
  }

  /* Everything others did that concerns a member, the oldest first. What was read is kept, and only what Mench holds since is read the next time; every ten minutes it is read whole again,
     since who may read what changes too. (Interactions are written one after another, so none before the newest one read is still to come) */
  const held = new Map();
  async function toward(me) {
    const [tip] = await mench.interactions(q, {}, 'max(id) AS id'), upto = N(tip && tip.id), erases = may(me, 'MayEraseEntities'), was = held.get(me.id), had = was && was.erases === erases ? was : undefined, t = Date.now();      // (given that right, or without it from now on: read whole)
    if (had && had.upto === upto && t - had.at < KEEP) return had.list;
    if (had && had.busy) return had.busy;
    const whole = !had || t - had.at >= KEEP, from = whole ? { at: t, upto: 0, list: [], had: new Set(), erases } : had;
    const work = (async () => {
      const k = await known(), how = await spaces.of(me), run = [...how.runs].filter(id => !how.boss || how.in.has(id)), places = [...new Set([...how.in].flatMap(([id, role]) => [id, ...(role === 'admin' ? spaces.under(spaces.held(), id) : [])]))], since = from.upto;
      const read = await Promise.all([...(since ? [questions(k, { mine: false, named: false, run, erases, table: 'news' })].map(all => lately(all, [...run, k.erased, k.asksErased])) : questions(k, { mine: false, named: false, run, erases })).map(sql => q(sql, [me.id, since, null])), freeOnes(k, me, since, places)]);
      const own = [...(await stops(me)).filter(x => x.why !== 'gone' && x.first > since).map(x => ({ id: x.first, kind: 'trouble', by: x.app, said: x.why, times: x.times, name: x.name })), ...[...(k.missed ? await mench.links(q, { with: { c: 'id' }, intent_in: mench.NONE, if: saysFor('l', ':list', ':me') + ' AND ' + harness.WHY.at('l.value', 'gone'), given: { list: k.missed, me: me.id, ...await failures.given(q) } }, `${firstId('c')} AS id, l.num AS by, l.value, ${failures.MODEL} AS model`, '1 DESC') : [])
        .reduce((/** @type {Map<string, any>} */ first, r) => { const { model } = failures.read(r); return first.set(r.by + ' ' + model, { id: N(r.id), kind: 'trouble', by: N(r.by), said: 'gone', name: model }); }, new Map()).values()].filter(x => x.id > since),
        ...(await runs(me, since))];
      const list = [...from.list, ...await settle(me, read.flat(), { had: from.had }), ...own.filter(x => !from.had.has(x.kind + x.id) && from.had.add(x.kind + x.id)).map(x => ({ whom: me.id, intent: 0, about: 0, ...x }))].sort((a, b) => a.id - b.id);
      held.delete(me.id); if (held.size >= 200) held.delete(held.keys().next().value); held.set(me.id, { at: from.at, upto, list, had: from.had, erases });      // (whoever asked longest ago is forgotten first)
      return list;
    })();
    if (had) had.busy = work; else held.set(me.id, { ...from, busy: work });
    try { return await work; } catch (e) { held.delete(me.id); throw e; }
  }
  /** What a member did that concerns one of these entities, the oldest first. A space's: whom they placed in it, and that they asked to join */
  async function byMe(me, them) {
    const k = await known(), of = (await spaces.now()).byId, places = them.filter(id => of.has(id)), rows = (await Promise.all(questions(k, { mine: true, named: true, run: [] }).map(sql => q(sql, [me.id, 0, them])))).flat();
    if (places.length) rows.push(...await mench.interactions(q, { entity_creator: me.id, entity_in: places, entity_type: INCLUDE, alone: true, entity_out: { not: me.id }, if: `${ROLE.is('c.value', 'member', 'admin')} AND NOT ${anew()}` }, `c.id, 'placed' AS kind, c.entity_creator AS line, c.entity_creator AS by, c.entity_out AS whom, NULL::bigint AS intent, c.entity_in AS about, c.value AS said, c.entity_type AS how`));
    return settle(me, rows.filter(r => !(places.includes(N(r.whom)) && ['named', 'follow'].includes(r.kind))), { mine: true });      // (an intent kept to a space names it: that is where it stands, and nothing done to it)
  }

  /* These lines as the page shows them: { id, kind, at, mine, by, to, intent, yours, ws, state, now, day, spaces, sum, role, model, why, times, said, open: it still waits for this member's word, gone: it was taken back since } */
  async function cards(me, list) {
    if (!list.length) return [];
    const k = await known(), of = spaces.held().byId, onTask = list.filter(r => ['task', 'free', 'handed', 'moved', 'closed', 'state'].includes(r.kind)).map(r => r.intent), like = list.filter(r => r.kind === 'like'), follow = list.filter(r => r.kind === 'follow'), us = [...new Set(follow.flatMap(r => [r.by, r.whom]))];
    const read = [...new Set(list.flatMap(r => [r.intent, ['reply', 'like'].includes(r.kind) ? r.about : 0]).filter(Boolean))], who = [...new Set(list.flatMap(r => [r.by, r.whom, ['handed', 'placed', 'left', 'asks', 'free', 'state', 'closed'].includes(r.kind) ? r.about : 0, ...(r.kind === 'removed' ? titleOf(r).match(/(?<=@)\d+/g) || [] : []).map(N)]).filter(Boolean))];
    const asked = list.filter(r => ['erase', 'erasing', 'sides'].includes(r.kind)), how = asked.some(r => r.kind === 'erase') ? await spaces.of(me) : null;
    const [shown, names, times, has, stands, likes, follows, requests, ends] = await Promise.all([read.length ? mench.intents(q, { id: read }, CARD).then(rows => present(rows)) : [], people(who), mench.interactions(q, { id: list.map(r => r.id) }, 'id, time'),
      onTask.length ? mench.links(q, { intent_in: onTask, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: GIVES('l') }, 'l.intent_in, l.entity_in', 'l.id') : [],
      onTask.length ? mench.links(q, { entity_type: LISTED, entity_out: k.states, intent_in: onTask, if: 'l.intent_out = l.intent_in' }, 'DISTINCT ON (l.intent_in) l.intent_in, l.entity_out AS state', 'l.intent_in, l.id DESC') : [],
      like.length ? mench.links(q, { entity_type: LIKE, intent_out: like.map(r => r.about), entity_in: like.map(r => r.by) }, 'entity_in, intent_out') : [],
      us.length ? mench.links(q, { entity_type: FOLLOW, entity_in: us, entity_out: us, alone: true }, 'entity_in, entity_out') : [], stillAsked(asked), answered(list.filter(r => r.kind === 'erasing'))]);
    const card = new Map(shown.map(c => [N(c.id), c])), at = new Map(times.map(r => [N(r.id), r.time])), hands = new Map(), now = new Map(stands.map(r => [N(r.intent_in), N(r.state)])), pair = (a, b) => a + ':' + b, liked = new Set(likes.map(r => pair(N(r.entity_in), N(r.intent_out)))), followed = new Set(follows.map(r => pair(N(r.entity_in), N(r.entity_out))));
    for (const r of has) (hands.get(N(r.intent_in)) || hands.set(N(r.intent_in), []).get(N(r.intent_in))).push(N(r.entity_in));
    const states = await people([...new Set([...now.values()])]), face = id => { const u = names.get(id); return u ? { handle: u.handle, name: u.name, cover: u.cover } : undefined; }, called = id => { const u = states.get(id) || names.get(id); return u ? u.name : ''; };
    // an intent by its title, and what follows it in plain words: the lines that only name whom it is for or what it is of are left out
    const words = t => String(t || '').split('\n').filter(l => l.trim() && !/^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+(\s(\S*|"[^"]*"))?\s*$/.test(l)).join(' ').replace(/\s+/g, ' ').trim();
    const said = id => { const c = card.get(id); return c ? { hashtag: c.hashtag, title: c.title || '', words: c.closed ? undefined : words(c.text).slice(0, SHOWS.words) || undefined, closed: !!c.closed || undefined } : undefined; };
    return list.map(r => { const x = { id: r.id, kind: r.kind, at: at.get(r.id) || null, mine: r.by === me.id || undefined, by: face(r.by), to: r.whom && r.whom !== me.id ? face(r.whom) : undefined, intent: r.intent ? said(r.intent) : undefined }, t = of.get(r.about), held = hands.get(r.intent) || [];
      if (['reply', 'like'].includes(r.kind)) x.yours = said(r.about);
      if (['placed', 'left', 'asks', 'free'].includes(r.kind)) x.ws = t ? { handle: t.handle, name: t.name } : undefined;
      if (r.kind === 'task' || r.kind === 'free') { x.now = k.done.includes(now.get(r.intent)) ? called(now.get(r.intent)) : undefined; if (r.kind === 'task' && !held.includes(r.whom)) x.gone = true; }
      if (r.kind === 'free') { if (r.said === 'off') x.off = r.whom === r.by ? 'self' : r.whom === me.id ? 'you' : 'other'; else if (r.said === 'let' || r.said === 'still') x[r.said] = true; x.taken = held.length ? face(held[0]) || (await$(held[0])) : undefined; x.open = !held.length && !x.now || undefined; }
      if (r.kind === 'closed' || r.kind === 'state') x.state = called(r.about);
      if (r.kind === 'handed') x.whom = face(r.about);
      if (r.kind === 'moved') x.day = String(r.said || '').slice(0, 16);
      if (r.kind === 'paid') x.sum = String(r.said || '');
      if (r.kind === 'placed') { x.role = ROLE.of(r.said); if (t && !t.people.has(r.whom)) x.gone = true; }
      if (r.kind === 'asks') x.open = !!t && t.asking.includes(r.by) && !x.mine || undefined;
      if (r.kind === 'like' && !liked.has(pair(r.by, r.about))) x.gone = true;
      if (r.kind === 'follow' && !followed.has(pair(r.whom, r.by))) x.gone = true;
      if (r.kind === 'erase') { Object.assign(x, { day: String(r.said || '').slice(0, 10), spaces: [...String(r.said || '').matchAll(/ @(\d+)/g)].map(m => N(m[1])).filter(id => of.has(id) && how.runs.has(id) && (!how.boss || how.in.has(id))).map(id => '@' + of.get(id).handle) }); if (!requests.has(r.id)) x.gone = true; }
      if (r.kind === 'sides') x.open = requests.has(r.id) || undefined;
      if (r.kind === 'erasing') { x.open = requests.has(r.id) || undefined; if (!x.open) { x.said = ends.get(r.id) || undefined; if (!x.said) x.gone = true; } }
      if (r.kind === 'trouble') Object.assign(x, { why: r.said, model: r.name || '', times: r.times });
      if (r.kind === 'removed') x.said = titleOf(r).replace(/@(\d+)/g, (m, id) => '@' + ((names.get(N(id)) || {}).handle || id)).slice(0, SHOWS.words);
      if (r.kind === 'loop' || r.kind === 'loopfail') x.said = String(r.said || '').slice(0, SHOWS.loop);
      return x; });
    function await$(id) { const u = states.get(id); return u ? { handle: u.handle, name: u.name, cover: u.cover } : { handle: '', name: '' }; }
  }
  // which of these requests to be erased, and of these questions about two values, stand: the others were taken back, done or answered
  const stillAsked = async list => new Set(list.length ? (await mench.links(q, { id: list.map(x => x.id) }, 'id')).map(r => N(r.id)) : []);
  // what became of requests that waited for a yes: 'yes', where one that has a day took its place, 'no' where somebody else took it back
  const answered = async list => new Map(list.length ? (await mench.interactions(q, { with: { c2: 'replaces' }, replaces: list.map(x => x.id) }, `c.replaces AS id, CASE WHEN c.entity_type <> ${REMOVAL} THEN 'yes' WHEN c.entity_creator <> c2.entity_out THEN 'no' ELSE '' END AS said`)).map(r => [N(r.id), r.said]) : []);
  return { toward, byMe, cards, levels, known, facts, isChat, questions, lately, stillAsked };
};
