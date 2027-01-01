// App 3904406 on mench.com: Loops (@Loops). Its part that ties what belongs together (@WhatBelongsTogether). What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @WhatBelongsTogether says, by links, what one thing on Mench has to do with another where no link says it yet: as its writer, on their key, and of what they may read themselves. How many of each kind one run does stands behind that
   reference, and where it says none, all there are. So the first run does what there is, and each night what is new.

     what              its link: it stands on a list (listed.js)                                    how that is found
     a review          none of these: it references its stay, as every other one does               the only stay it can be of (apps/3900176.js, reviewsOf)
     what a guest      @FirstSaidIn: the review, for what it complains of, at their message         an AI model reads what that guest wrote before
     complained of
     a message that    @SentFromTemplate: at the template                                           by its lines (apps/3904406.tiewords.js). A template is an intent of its own, for whoever reads the messages, made once as many
     went out by itself                                                                             conversations as @ConversationsOfATemplate hold the same words
     a skill of an app @WorksOn: for the kind of thing it works on, of @PMSObjects or @KindsOfThings by the name of that kind, where what the app calls it ends with it, else an AI model
     a task            @IsAbout: for the home its words name. @CauseOfATask: at the message or the  by what the home is called, and by an AI model
                       review behind it, or for the stay it is of
     an AI's answer    @IsAbout: for what it is about. @DoneByATask: a step one leaves, at the task an AI model names it, and Mench holds an entity of that name (apps/7880057.js)
     a question        @IsAbout. @SameQuestion: at the first one that asked the same                an AI model; by its words

   Whatever was looked at and belongs to nothing stands on the list alone, so nobody is asked of it again. An AI model writes what it found, and this app the rest. Each piece is written as it is found, so a run that is cut off goes on where it was.

   What somebody took off as not right (apps/3904406.tied.js) is never made again: it is told to the AI model before it is asked of others (#GoByWhatWasTakenOff), and every skill of that name that stands under the same wrong kind is looked at once more. */
const mench = require('../interactions'), together = require('../together'), { onList } = require('../listed'), entities = require('../entities'), { ANSWERS } = require('../readers'), pub = require('../publish');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const W = require('./3904406.tiewords'), { LISTS, SAID } = require('./3904406.tied'), facts = require('./5736774.facts'), { KIND } = require('./4592'), RT = require('./3900252.ratings'), talk = require('./3541686'), { inert } = require('./7663199');      // (inert: no sign in what somebody wrote references anything)
const { INCLUDE, MENTION, NEXT, REPLY, LISTED_INTENT: LISTED, SINGLE, MULTI, TEXT, DATE, NUMBER, URL: ADDRESS, FILE, FILE_AND_TEXT } = require('../ids');
const skill = require('../skills').reads({ SayWhatEachSkillWorksOn: { needs: 'kinds' }, FindWhereAGuestFirstSaidIt: {}, FindTheHomeATaskNames: { needs: 'homes' }, FindWhatIsBehindATask: {}, NameWhatEachIsAbout: {}, SayWhichAppEachTextIsAbout: { needs: 'apps' }, FindTheTaskThatDoesAStep: { needs: 'tasks' }, GoByWhatWasTakenOff: { lists: { links: 'one, never' } } });
const TIES = require('../numbers')({ least: 'ConversationsOfATemplate', once: 'QuestionsOnLinksAtOnce', names: 'NamesInAQuestionOnLinks', chars: 'CharactersInAQuestionOnLinks', run: ['MinutesOfARunOfLinks', 60000], back: 'DaysBeforeATask', again: 'DaysOfMessagesReadAgain', dollars: 'DollarsOfARunOfLinks', wrong: 'CorrectionsToldOfLinks' });
const N = Number, DAY = 86400000, NONE = mench.NONE, SOME = mench.SOME, ALIKE = 0.6, AT_ONCE = 250, OLDER = '2026-12-01';
const breathe = () => new Promise(r => setImmediate(r)), long = lines => lines.filter(l => W.letters(l) >= 12);      // (the lines of a message that say something)
const day = v => String(v || '').slice(0, 10), line = (v, most) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, most), titleOf = body => line(String(body || '').split('\n').find(l => l.trim() && !/^[^\w]{0,2}[@#]\w+/.test(l.trim())) || '', 200);
const plain = (body, most) => line(String(body || '').split('\n').filter(l => !/^\s*[^\w\s]{0,2}[@#]\w+(\s+(\S+|"[^"]*"))?\s*$/.test(l)).join(' '), most);      // the words of an intent, without the lines that only reference something
const sentAt = body => { const m = /\[[←→•]?\s*(\d{4}-\d\d-\d\d) (\d\d:\d\d)/.exec(String(body || '')); return m ? Date.parse(m[1] + 'T' + m[2] + ':00Z') : 0; };      // when a message was sent, as the line that opens it says

/* ai: asks an AI model; things: the entity a name is of; engine: what a connection brought in; portfolio, tasks: a member's homes and tasks; tied: what is tied already (apps/3904406.tied.js); home(): the site itself; readable(id): SQL, whether that member may read the intent p; limits: the types of link that limit one */
module.exports = ({ q, pool, born, ai, things, engine, portfolio, tasks, tied, home, readable, limits, stopping = () => false, now = Date.now, log = () => {} }) => {
  const idsOf = async () => { const at = await born.idsOf(q, ['WhatBelongsTogether', 'Loops', 'PMSObjects', 'KindsOfThings', 'AppThings', 'Listings', 'Reads', 'Changes', 'Deletes', 'Decision', 'StepToTake', 'OpenQuestion', 'todo', 'MENCH', 'Skill', 'apps', ...Object.values(LISTS)]), id = h => N(at[h.toLowerCase()]) || 0;
    return { its: id('WhatBelongsTogether'), app: id('Loops'), kinds: id('PMSObjects'), things: id('KindsOfThings'), other: id('AppThings'), homes: id('Listings'), does$: ['Reads', 'Changes', 'Deletes'].map(id).filter(Boolean), steps: ['Decision', 'StepToTake', 'OpenQuestion'].map(id).filter(Boolean), todo: id('todo'), site: id('MENCH'), skill: id('Skill'), apps: id('apps'), ...Object.fromEntries(Object.entries(LISTS).map(([k, h]) => [k, id(h)])) }; };
  const over = c => !!c.why || stopping() || now() > c.until || c.cost >= TIES.dollars, lacks = (p, list) => `NOT EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = ${p}.id AND ${onList('w', list)})`, bare = l => `${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`;
  /** Each of a list, so many at a time, until the run is over */
  const each = async (c, list, work) => { const left = [...list]; await Promise.all(Array.from({ length: TIES.once }, async () => { while (left.length && !over(c)) await work(left.shift()); })); };
  let busy = false;                                            // (one run at a time)
  const OF = { SayWhatEachSkillWorksOn: 'works', FindWhereAGuestFirstSaidIt: 'first', FindTheHomeATaskNames: 'about', FindWhatIsBehindATask: 'cause', NameWhatEachIsAbout: 'about', SayWhichAppEachTextIsAbout: 'about', FindTheTaskThatDoesAStep: 'does' };      // which list each of them answers for
  /** One question to the AI model of the run, with what was taken off of such answers as not right: answered a line each, a Map, or null where it gave none. Three that gave none end the run */
  async function ask(c, key, text, says = {}) {
    if (!c.model) { c.why = Sx('SayConnectAnAIModelWithYourOwnKeyFirstSomeLinks15qe', "connect {an AI model} with your own key first: some links are found with it"); return null; }
    const r = await ai.converse(c.site, c.me, { app: c.model.app.handle, model: c.model.model || '', work: c.loop, system: [skill(key, says), corrected(c, c.k[OF[key]])].filter(Boolean).join('\n\n'), text });
    if (r.error) { if (r.rest || r.gone || r.guard || ++c.missed >= 3) c.why = r.error; return null; }
    c.by = r.by; c.cost += N(r.cost) || 0; c.took.push(r.lines || []); c.asked++; const got = W.pairs(r.text); if (!got.size && ++c.missed >= 3) c.why = Sx('SayTheAIModelsAnswersCouldNotBeReadThreeTimesOv9x9j', "The {AI model}'s answers could not be read three times over"); return got.size ? got : null;
  }
  const corrected = (c, list) => { const links = c.wrong.filter(x => x.list === list && x.name).slice(0, TIES.wrong).map(x => ({ one: line(x.title, 100), never: line(x.name, 100) })); return links.length ? skill('GoByWhatWasTakenOff', { links }) : ''; };
  const keyOf = l => [N(l.entity_out), N(l.intent_in), N(l.entity_in) || '', N(l.intent_out) || ''].join();
  /** These links written, by whoever found them, each once, and none that somebody took off: how many of them say something, and not only that it was looked at */
  async function put(c, by, rows, says = r => r.entity_in || r.intent_out) {
    rows = rows.map(r => (c.never.has(keyOf(r)) ? { entity_out: r.entity_out, intent_in: r.intent_in, entity_in: r.entity_out === c.k.first ? r.entity_in : undefined, replaces: r.replaces } : r));
    let n = 0; for (let i = 0; i < rows.length; i += AT_ONCE) await together(pool, async run => {
      const some = rows.slice(i, i + AT_ONCE), key = l => keyOf(l) + (l.value || ''), had = new Set((await mench.links(run, { entity_type: LISTED, entity_out: [...new Set(some.map(r => r.entity_out))], intent_in: some.map(r => r.intent_in) }, 'entity_out, intent_in, entity_in, intent_out, value')).map(key));
      const fresh = some.filter(r => r.replaces || (!had.has(key(r)) && had.add(key(r)))); await mench.writeAll(run, c.site.id, by, fresh.map(r => ({ type: LISTED, ...r }))); n += fresh.filter(says).length; });
    return n;
  }

  /* ---------- reviews, and what they complain of ---------- */
  async function reviews(c) {
    const all = await portfolio.reviewsOf(c.me); c.reviews = all || []; let n = 0;
    for (const r of c.reviews.filter(r => !r.stay && r.only).slice(0, c.most)) { if (over(c)) break; if (await together(pool, run => engine.lined(run, c.site.id, r.by, r.intent, '@' + r.only, true))) { n++; r.stay = r.only; } }
    c.reviewsLeft = c.reviews.filter(r => !r.stay).length; return n;
  }
  /** What the guests of these stays wrote to the host: Map(stay → [{ id, at, words }]), the oldest first */
  async function wrote(c, stays) {
    const out = new Map(), kind = N((await engine.ids()).kind.get('Conversations')), keepers = c.keepers || (c.keepers = await portfolio.keepersOf(c.me)); if (!kind || !stays.length) return out;
    const heads = await mench.links(q, { entity_type: MENTION, entity_in: stays, intent_in: SOME, entity_out: NONE, intent_out: NONE, entity_creator: keepers, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = :kind AND k.entity_type = ${MENTION} AND ${bare('k')})`, given: { kind } }, 'l.entity_in AS stay, l.intent_in AS head'), ids = [...new Set(heads.map(h => N(h.head)))]; if (!ids.length) return out;
    const of = new Map(); for (const m of await q(`SELECT t.head, t.id, p.body FROM (SELECT l.intent_out AS head, l.intent_in AS id FROM mench.active_links l WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = ${REPLY} AND l.num > 1000000000 UNION ALL SELECT h, h FROM unnest($1::bigint[]) AS h) t JOIN mench.active_intents p ON p.id = t.id WHERE p.entity_creator <> ALL($2::bigint[])`, [ids, keepers])) {
      const x = talk.read(m.body); if (x.way === 'in' && x.words.length > 2) { const l = of.get(N(m.head)) || of.set(N(m.head), []).get(N(m.head)); l.push({ id: N(m.id), at: sentAt(m.body), words: x.words }); } }
    for (const h of heads) out.set(N(h.stay), [...(out.get(N(h.stay)) || []), ...(of.get(N(h.head)) || [])].sort((a, b) => a.at - b.at || a.id - b.id)); return out;
  }
  async function complaints(c) {
    const list = c.k.first, said = new Set((await mench.links(q, { entity_type: LISTED, entity_out: list, entity_in: SOME }, 'intent_in, entity_in')).map(l => l.intent_in + ' ' + l.entity_in)), todo = c.reviews.filter(r => r.stay).map(r => ({ ...r, complaints: r.complaints.filter(z => !said.has(r.intent + ' ' + z.p)) })).filter(r => r.complaints.length).slice(0, c.most); let n = 0;
    const words = new Map(); for (let i = 0; i < todo.length && !over(c); i += 400) for (const [k, v] of await wrote(c, [...new Set(todo.slice(i, i + 400).map(r => r.stay))])) words.set(k, v);
    const had = r => (words.get(r.stay) || []).filter(m => m.at <= r.at).slice(-60), silent = todo.filter(r => !had(r).length); if (over(c)) return n;
    await put(c, c.k.app, silent.flatMap(r => r.complaints.map(z => ({ entity_out: list, entity_in: z.p, intent_in: r.intent })))); const told = todo.filter(r => had(r).length), text = r => r.complaints.map(z => z.name + z.why).join('').length + had(r).reduce((t, m) => t + Math.min(300, m.words.length) + 24, 0);
    await each(c, W.parts(told, text, { chars: TIES.chars, most: 6 }), async some => {
      const z$ = [], m$ = [], shown = some.map((r, i) => [Sx('SayStayFrom8r2i', "Stay {}, from {}", i + 1, r.from || day(new Date(r.at).toISOString())), ...r.complaints.map(z => 'c' + z$.push({ r, z }) + ': ' + z.name + ': ' + line(z.why, 300)), ...had(r).map(m => m$.push(m) + ': [' + new Date(m.at).toISOString().slice(0, 16).replace('T', ' ') + '] ' + line(m.words, 300))].join('\n')).join('\n\n');
      const got = await ask(c, 'FindWhereAGuestFirstSaidIt', shown); if (!got) return;
      n += await put(c, c.by.id, z$.map(({ r, z }, i) => { const v = got.get('c' + (i + 1)), m = m$[W.pick(v, m$.length) - 1]; return v === undefined ? null : { entity_out: list, entity_in: z.p, intent_in: r.intent, intent_out: m && had(r).includes(m) ? m.id : undefined }; }).filter(Boolean), r => r.intent_out);
    });
    return n;
  }

  /* ---------- messages that went out by themselves ---------- */
  /** What a connection sent in these conversations and no template is said of: [{ id, talk, lines }], the lines with what differs left open */
  async function sentIn(c, conn, heads, held) {
    const rows = await q(`SELECT t.head, t.id, p.entity_creator AS by, p.body, ${lacks('p', '$2')} AS bare FROM (SELECT l.intent_out AS head, l.intent_in AS id FROM mench.active_links l WHERE l.intent_out = ANY($1::bigint[]) AND l.entity_type = ${REPLY} AND l.num > 1000000000 UNION ALL SELECT h, h FROM unnest($1::bigint[]) AS h) t JOIN mench.active_intents p ON p.id = t.id`, [heads, c.k.template]), by = new Map(), items = [];
    for (const r of rows) { const x = talk.read(r.body), h = N(r.head), l = by.get(h) || by.set(h, { who: [], out: [] }).get(h); l.who.push(x.who, x.title); if (N(r.by) === conn && x.way === 'out' && r.bare && x.words.length > 20) l.out.push({ id: N(r.id), words: x.words }); }
    if (!held.common) held.common = W.common([...by.values()].map(l => W.wordsOf(l.who)));      // (what most conversations say there, such as "Guest" and "Conversation with", is nobody's name)
    for (const [h, l] of by) { const names = W.wordsOf(l.who); for (const w of held.common) names.delete(w); for (const m of l.out) items.push({ id: m.id, talk: h, lines: W.open(m.words, names).map(t => { const had = held.get(t); if (had) return had; held.set(t, t); return t; }) }); await breathe(); }      // (the same words are kept once)
    return items;
  }
  async function templates(c) {
    const list = c.k.template, kind = N((await engine.ids()).kind.get('Conversations')), keepers = c.keepers || (c.keepers = await portfolio.keepersOf(c.me)), began = Math.floor(now() / 1000); c.made = 0; let n = 0; if (!kind) return 0;
    for (const conn of keepers) {
      if (over(c)) break; const known = (await q(`SELECT p.id, p.body FROM mench.active_intents p WHERE p.id IN (SELECT DISTINCT l.intent_out FROM mench.active_links l WHERE ${onList('l', '$1')} AND l.intent_out IS NOT NULL) AND p.entity_creator = $2`, [list, conn])).map(p => ({ id: N(p.id), lines: long(String(p.body).replace(/\u2060/g, '').split('\n\n').slice(1).join('\n').split('\n').map(l => l.trim())) }));
      // all of them once, and from then on only what came since: the loop stands on the list @WhatBelongsTogether for the connection, by the time of the last run that went through all there was
      const [was] = await mench.links(q, { entity_type: LISTED, entity_out: c.k.its, entity_in: conn, intent_in: c.loop, intent_out: NONE }, 'id, num', 'id DESC', 1), since = Math.max(1000000000, was ? N(was.num) - TIES.again * 86400 : 0);
      const heads = (await mench.links(q, { entity_in: kind, entity_type: MENTION, entity_creator: conn, intent_in: mench.SOME, if: `${bare('l')} AND EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_out = l.intent_in AND t.entity_type = ${REPLY} AND t.num > :since)`, given: { since } }, 'DISTINCT l.intent_in AS id', '1 DESC')).map(r => N(r.id)).slice(0, c.most);
      const items = [], held = new Map(), set = W.gather({ least: TIES.least, alike: ALIKE }, known), short = x => ({ ...x, lines: long(x.lines) });
      for (let i = 0; i < heads.length && !over(c); i += 100) items.push(...await sentIn(c, conn, heads.slice(i, i + 100), held)); if (over(c)) break;
      for (const go of [set.see, set.place]) for (let i = 0; i < items.length; i++) { go(short(items[i])); if (i % 250 === 249) await breathe(); }
      const text = new Map(items.map(x => [x.id, x.lines]));
      for (const s of set.sets()) {
        if (over(c)) break; let id = s.id;
        if (!id) { const lines = text.get(s.first.id).map(l => (s.keep.has(l) || W.letters(l) < 12 ? l : W.GAP)).filter((l, i, all) => l !== W.GAP || all[i - 1] !== W.GAP), [u] = await mench.entities(q, { id: conn }, 'handle');
          const made = await together(pool, run => pub.writeOne(run, { site: home(), me: { id: conn, admin: true }, text: inert(W.start([...s.keep][0], 90)) + '\n;@' + u.handle + '\n\n' + inert(lines.join('\n')).slice(0, 4000), language: 'en' })); if (!made.limited) throw new Error('a template would have been open to everybody'); id = N(made.id); c.made++; }
        n += await put(c, c.k.app, s.of.map(m => ({ entity_out: list, intent_in: m, intent_out: id })));
      }
      if (!over(c) && c.most === Infinity) await mench.write(q, c.site.id, c.k.app, LISTED, { entity_out: c.k.its, entity_in: conn, intent_in: c.loop, num: began, replaces: was ? N(was.id) : undefined });
    }
    return n;
  }

  /* ---------- what each skill of an app works on ---------- */
  /** The kinds of things it can be: what connections bring in, but for the one that holds whatever is none of the others, and what else apps have (@KindsOfThings). Each with what its description says it covers */
  const kindsOf = async c => (await Promise.all([c.k.kinds, c.k.things].map(id => entities.under(q, id)))).flat().filter(k => k.id !== c.k.other).map(k => ({ id: k.id, name: k.name, about: line(String(k.about || '').split(/(?<=\.)\s/)[0], 140) }));
  async function skills(c) {
    const list = c.k.works, kinds = await kindsOf(c), at = new Map(kinds.map((k, i) => [k.id, i + 1])), known = new Map(); let n = 0, after = 0, seen = 0, does = null; if (!kinds.length || !c.k.does$.length) return 0;
    // what was of no kind is looked at once more where a kind is newer than that: it may be of this one. And so is what was of a kind that stands here no longer
    const newest = Math.max(...kinds.map(k => k.id)), stands = (l, from) => `${onList(l, '$1')} AND (${l}.entity_in = ANY('{${[...at.keys()]}}'::bigint[]) OR (${l}.entity_in IS NULL AND ${l}.value IS NULL AND ${l}.id > ${from}))`, named = W.naming(kinds.map(k => k.name)), says = { kinds: kinds.map((k, i) => (i + 1) + ': ' + k.name + (k.about ? ': ' + k.about : '')).join('\n') };
    // one that somebody took off is looked at once more too, and so is every other skill of that name which a loop placed under the same kind: one press puts all of them right
    const off = c.wrong.filter(x => x.list === list && x.whom).map(x => ({ ...x, title: line(x.title, 90) })), bars = new Set(off.map(x => x.title.toLowerCase() + ' ' + x.whom)), barred = (title, k) => !!k && bars.has(title.toLowerCase() + ' ' + kinds[k - 1].id);
    const like = off.length ? (await q(`SELECT l.intent_in AS id FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in JOIN unnest($2::bigint[], $3::text[]) AS x(kind, title) ON x.kind = l.entity_in AND x.title = lower(left(btrim(split_part(p.body, E'\\n', 1)), 90)) WHERE ${onList('l', '$1')}`, [list, off.map(x => x.whom), off.map(x => x.title.toLowerCase())])).map(r => N(r.id)) : [];
    // what the skills that are tied already are done to: another that is done to the same works on the same, and nobody is asked of it
    const heard = async () => { const all = await q(`SELECT left(btrim(split_part(p.body, E'\\n', 1)), 90) AS title, min(l.entity_in) AS kind FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE ${stands('l', '$2')} AND p.entity_creator = $3 AND p.id <> ALL($4::bigint[]) GROUP BY 1`, [list, newest, c.k.site, like]), begins = new Map();
      const through = async see => { for (let i = 0; i < all.length; i += 4000) { all.slice(i, i + 4000).forEach(see); await breathe(); } };      // (a hundred thousand names: the server is asked for other things meanwhile)
      await through(r => { const [w] = W.words(r.title); if (w) begins.set(w, (begins.get(w) || 0) + 1); }); does = W.doing(begins, all.length);
      await through(r => { const t = W.thing(r.title, does); if (!known.get(t)) known.set(t, at.get(N(r.kind)) || 0); }); for (const x of off) { const t = W.thing(x.title, does); if (known.get(t) === at.get(x.whom)) known.delete(t); } };
    while (!over(c) && seen < c.most) {
      const rows = (await q(`SELECT p.id, p.body, (SELECT w.id FROM mench.active_links w WHERE w.intent_in = p.id AND ${onList('w', '$1')} AND w.value IS NULL LIMIT 1) AS was FROM mench.active_intents p WHERE p.id > $2 AND p.entity_creator = $3 AND EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_in = ANY($4::bigint[]) AND r.entity_type = ${MENTION} AND ${bare('r')})
        AND (p.id = ANY($7::bigint[]) OR NOT EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND ${stands('w', '$5')})) ORDER BY p.id LIMIT $6`, [list, after, c.k.site, c.k.does$, newest, Math.min(4000, c.most - seen), like])).map(r => ({ id: N(r.id), title: line(titleOf(r.body), 90), was: N(r.was) || undefined })); if (!rows.length) break; after = rows[rows.length - 1].id; seen += rows.length;
      if (!does) await heard();
      const by = new Map(); for (const r of rows) { const t = W.thing(r.title, does), l = by.get(t); if (l) l.push(r); else by.set(t, [r]); }
      const write = async (who, pairs) => { n += await put(c, who, pairs.flatMap(([t, k]) => by.get(t).map(r => ({ entity_out: list, intent_in: r.id, entity_in: k && !barred(r.title, k) ? kinds[k - 1].id : undefined, replaces: r.was })))); };
      // one whose name ends with that of a kind, and holds no other, is of that kind: "List contacts"
      for (const [t, all] of by) if (!known.has(t)) { const k = named(all[0].title); if (k && !barred(all[0].title, k)) known.set(t, k); }
      const met = [...by.keys()].filter(t => known.has(t)); if (met.length) await write(c.k.app, met.map(t => [t, known.get(t)]));
      await each(c, W.parts([...by.keys()].filter(t => !known.has(t)), t => by.get(t)[0].title.length + 6, { chars: TIES.chars, most: TIES.names }), async some => {
        const got = await ask(c, 'SayWhatEachSkillWorksOn', some.map((t, i) => (i + 1) + ': ' + by.get(t)[0].title).join('\n'), says); if (!got) return;
        const pairs = some.map((t, i) => [t, got.has(String(i + 1)) ? W.pick(got.get(String(i + 1)), kinds.length) : -1]).filter(([, k]) => k >= 0); for (const [t, k] of pairs) known.set(t, k); await write(c.by.id, pairs); });
    }
    return n;
  }

  /* ---------- tasks ---------- */
  async function works(c) {
    const got = await tasks.list(c.site, c.me), all = (Array.isArray(got) ? got : got.tasks || []).filter(t => t.author && N(t.author.id) === c.me.id && !t.archived); if (!all.length) return 0; let n = 0;
    const bodies = new Map((await mench.intents(q, { id: all.map(t => t.id) }, 'id, body')).map(p => [N(p.id), p.body])), links = await mench.links(q, { intent_in: all.map(t => t.id) }, 'intent_in, entity_in, entity_out, intent_out, entity_type AS type'), of = (t, f) => links.filter(l => N(l.intent_in) === N(t.id) && f(l));
    const book = await portfolio.checkouts(c.me, { from: day(new Date(now()).toISOString()), to: day(new Date(now()).toISOString()), all: true }); if (!book) return 0;
    const homes = [...new Map(book.listings.map(l => [line(l.nickname || l.title, 80), l.id])).entries()].filter(([name]) => name), isHome = new Set(book.listings.map(l => l.id)), named = new Map();
    for (const t of all) { const l = of(t, l => isHome.has(N(l.entity_in)))[0]; if (l) named.set(N(t.id), N(l.entity_in)); }
    // the home a task only names in words
    const noHome = all.filter(t => !named.has(N(t.id)) && !of(t, l => N(l.entity_out) === c.k.about).length).slice(0, c.most), says = { homes: homes.map(([name], i) => (i + 1) + ': ' + name).join('\n') };
    if (homes.length) await each(c, W.parts(noHome, () => 200, { chars: TIES.chars, most: 60 }), async some => { const a = await ask(c, 'FindTheHomeATaskNames', some.map((t, i) => 't' + (i + 1) + ': ' + line(t.title, 120) + ' | ' + plain(String(bodies.get(N(t.id)) || '').split('\n').slice(1).join('\n'), 120)).join('\n'), says); if (!a) return;
      const rows = some.map((t, i) => { const v = a.get('t' + (i + 1)), h = homes[W.pick(v, homes.length) - 1]; if (h) named.set(N(t.id), h[1]); return v === undefined ? null : { entity_out: c.k.about, intent_in: N(t.id), entity_in: h ? h[1] : undefined }; }).filter(Boolean); n += await put(c, c.by.id, rows); });
    // what is behind a task at a home: a stay around its day, what those guests wrote before, a review of that home
    const stays = await portfolio.stays(c.me), open = all.filter(t => named.has(N(t.id)) && !of(t, l => N(l.entity_out) === c.k.cause || (N(l.type) === REPLY && l.intent_out)).length && !of(t, l => stays && stays.stays.some(s => s.id === N(l.entity_in))).length).slice(0, c.most); if (!stays || over(c)) return n;
    const back = TIES.back * DAY, near = new Map(open.map(t => { const h = stays.home(named.get(N(t.id))) || named.get(N(t.id)), at = Date.parse(t.time), due = Date.parse(t.start || t.due || t.time); return [t, { at, due, h, s: stays.stays.filter(s => s.home === h && Date.parse(s.in) <= Math.max(at, due) + DAY && Date.parse(s.out) >= Math.min(at, due) - back) }]; }));
    const wrote$ = await wrote(c, [...new Set([...near.values()].flatMap(x => x.s.map(s => s.id)))]), homeOf = new Map(stays.stays.map(s => [s.id, s.home])), ways = t => { const x = near.get(t), inTime = at => at <= x.at + DAY && at >= x.at - back; return [...x.s.map(s => ({ entity: s.id, says: Sx('SayTheStayFromTo8bw1', "the stay from {} to {}", s.in, s.out) })), ...x.s.flatMap(s => (wrote$.get(s.id) || []).filter(m => inTime(m.at)).map(m => ({ intent: m.id, says: Sx('SayAGuestWroteOn8nr0', "{a guest} wrote on {}: {}", day(new Date(m.at).toISOString()), line(m.words, 200)) }))), ...(c.reviews || []).filter(r => homeOf.get(r.stay) === x.h && inTime(r.at) && r.complaints.length).map(r => ({ intent: r.intent, says: Sx('SayAReviewOf7jnn', "{a review} of {}: {}", day(new Date(r.at).toISOString()), line(r.complaints.map(z => z.why).join('; '), 200)) }))].slice(0, 40); };
    const may = open.map(t => ({ t, w: ways(t) })); await put(c, c.k.app, may.filter(x => !x.w.length).map(x => ({ entity_out: c.k.cause, intent_in: N(x.t.id) })));
    await each(c, W.parts(may.filter(x => x.w.length), x => 300 + x.w.reduce((a, w) => a + w.says.length + 6, 0), { chars: TIES.chars, most: 12 }), async some => { const w$ = [], text = some.map((x, i) => ['t' + (i + 1) + ': ' + line(x.t.title, 140) + ' | ' + Sx('SayWrittenOn11n3', "written on {}", day(x.t.time)) + (x.t.due ? ', ' + Sx('SayDue7pum', "due {}", day(x.t.due)) : '') + ' | ' + plain(String(bodies.get(N(x.t.id)) || '').split('\n').slice(1).join('\n'), 240), ...x.w.map(w => w$.push({ x, w }) + ': ' + w.says)].join('\n')).join('\n\n');
      const a = await ask(c, 'FindWhatIsBehindATask', text); if (!a) return; n += await put(c, c.by.id, some.map((x, i) => { const v = a.get('t' + (i + 1)), f = w$[W.pick(v, w$.length) - 1], w = f && f.x === x ? f.w : null; return v === undefined ? null : { entity_out: c.k.cause, intent_in: N(x.t.id), entity_in: w && w.entity ? w.entity : undefined, intent_out: w && w.intent ? w.intent : undefined }; }).filter(Boolean)); });
    return n;
  }

  /* ---------- what an answer or a question is about ---------- */
  /** Of what goes by a name: what everybody knows is meant, also where the site has a use for it (LinkedIn, Washington), and a field of a form or of an app never is */
  const wellKnown = async ids => { const lists = ids.length ? await facts.kinds(q) : []; return new Set((lists.length ? await mench.links(q, { entity_in: lists, entity_out: ids, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id') : []).map(r => N(r.id))); };
  const fields = async () => new Set((await mench.links(q, { entity_in: Object.keys(KIND).map(N), entity_out: SOME, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)));
  /** What each of these is about, as an AI model names it and Mench has an entity of that name. rows: [{ ids, text }] */
  async function about(c, rows, how) {
    let n = 0; if (!rows.length) return n; const never = await fields(); await each(c, W.parts(rows, r => r.text.length + 8, how), async some => { const got = await ask(c, 'NameWhatEachIsAbout', some.map((r, i) => (i + 1) + ': ' + r.text).join('\n')); if (!got) return;
      const names = some.map((r, i) => String(got.get(String(i + 1)) || '').split(/\s*[;|]\s*/).map(x => line(x.replace(/^["“]|["”.]$/g, ''), 80)).filter(x => x && !/^[\d\W]+$/.test(x)).slice(0, 3)), flat = [...new Set(names.flat())], at = new Map(); for (let i = 0; i < flat.length; i += 40) { const lot = flat.slice(i, i + 40), hits = await things.pick(lot.map(name => ({ name })), { me: c.me, never, fine: wellKnown }); lot.forEach((x, j) => at.set(x, hits[j] ? N(hits[j].id) : 0)); }
      n += await put(c, c.by.id, some.flatMap((r, i) => (!got.has(String(i + 1)) ? [] : r.ids.flatMap(id => { const of = [...new Set(names[i].map(x => at.get(x)).filter(Boolean))]; return of.length ? of.map(e => ({ entity_out: c.k.about, intent_in: id, entity_in: e })) : [{ entity_out: c.k.about, intent_in: id }]; })))); });
    return n;
  }
  async function answers(c) {
    const by = (await mench.links(q, { with: { p: 'intent_in' }, entity_type: ANSWERS, intent_out: mench.SOME, if: '(l.num IS NULL OR l.num < 1000000000)' }, 'DISTINCT p.entity_creator AS id')).map(r => N(r.id)), models = (await ai.modelsAmong(by)).map(m => m.id); let n = 0; if (!models.length) return 0;
    // one that references what it answers references too says by itself what it is about: such as what the work of a loop took, which is written under that loop every night
    const said = `EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_links o ON o.intent_in = r.intent_out AND o.entity_type = ${MENTION} AND ${bare('o')} JOIN mench.active_links m ON m.intent_in = p.id AND m.entity_type = ${MENTION} AND ${bare('m')} AND m.entity_in = o.entity_in WHERE r.intent_in = p.id AND r.entity_type = ANY($2::bigint[]))`;
    const rows = await q(`SELECT p.id, p.body FROM mench.active_intents p WHERE p.entity_creator = ANY($1::bigint[]) AND length(p.body) > 200 AND ${readable(c.me.id)} AND EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_type = ANY($2::bigint[]) AND r.intent_out IS NOT NULL) AND NOT ${said} AND ${lacks('p', '$3')} ORDER BY p.id DESC LIMIT $4`, [models, ANSWERS, c.k.about, Math.min(c.most, 20000)]);
    n += await about(c, rows.map(r => ({ ids: [N(r.id)], text: plain(r.body, 900) })), { chars: TIES.chars, most: 12 }); if (over(c)) return n;
    // a step one leaves, and the task that does it
    const steps = c.k.steps.length ? await q(`SELECT p.id, p.body FROM mench.active_intents p WHERE EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = ANY($1::bigint[]) AND s.entity_type = ${MENTION} AND ${bare('s')}) AND NOT EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = $2 AND ${bare('t')}) AND ${readable(c.me.id)} AND ${lacks('p', '$3')} ORDER BY p.id LIMIT $4`, [c.k.steps, c.k.todo, c.k.does, Math.min(c.most, 2000)]) : []; if (!steps.length) return n;
    const got = await tasks.list(c.site, c.me), all = (Array.isArray(got) ? got : got.tasks || []).slice(0, 400), says = { tasks: all.map((t, i) => (i + 1) + ': ' + line(t.title, 110)).join('\n') }; if (!all.length) return n;
    await each(c, W.parts(steps, () => 260, { chars: TIES.chars, most: 40 }), async some => { const a = await ask(c, 'FindTheTaskThatDoesAStep', some.map((p, i) => 's' + (i + 1) + ': ' + plain(p.body, 240)).join('\n'), says); if (!a) return;
      n += await put(c, c.by.id, some.map((p, i) => { const v = a.get('s' + (i + 1)), t = all[W.pick(v, all.length) - 1]; return v === undefined ? null : { entity_out: c.k.does, intent_in: N(p.id), intent_out: t ? N(t.id) : undefined }; }).filter(Boolean)); });
    return n;
  }
  const INPUTS = [TEXT, DATE, NUMBER, ADDRESS, FILE, FILE_AND_TEXT, SINGLE, MULTI], openTo = `NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY('{${limits.join(',')}}'::bigint[]))`;
  async function questions(c) {
    // the same question, asked again in another form: the first one that asked it
    const all = (await mench.intents(q, { if: `${openTo} AND EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = ANY(:inputs::bigint[]) AND a.entity_type = ${MENTION} AND ${bare('a')})`, given: { inputs: INPUTS } }, 'p.id, p.body', 'p.id')).map(r => ({ id: N(r.id), says: W.asked(titleOf(r.body)) })).filter(r => r.says.length > 3), first = new Map(); for (const r of all) if (!first.has(r.says)) first.set(r.says, r.id);
    const had = new Set((await mench.links(q, { entity_type: LISTED, entity_out: c.k.same }, 'intent_in')).map(l => N(l.intent_in))); let n = await put(c, c.k.app, all.filter(r => first.get(r.says) !== r.id && !had.has(r.id)).slice(0, c.most).map(r => ({ entity_out: c.k.same, intent_in: r.id, intent_out: first.get(r.says) }))); if (over(c)) return n;
    // what the questions of older forms, and what there is to choose at them, are about
    const rows = await q(`SELECT p.id, p.body FROM mench.active_intents p JOIN mench.interactions i ON i.id = p.id WHERE i.time < $1::timestamptz AND ${openTo} AND EXISTS (SELECT 1 FROM mench.active_links x WHERE (x.intent_in = p.id OR x.intent_out = p.id) AND x.entity_type = ${NEXT}) AND ${lacks('p', '$2')} ORDER BY p.id LIMIT $3`, [OLDER, c.k.about, Math.min(c.most, 30000)]), by = new Map();
    for (const r of rows) { const t = line(titleOf(r.body), 140), k = t.toLowerCase(); if (by.has(k)) by.get(k).ids.push(N(r.id)); else by.set(k, { ids: [N(r.id)], text: t || '-' }); }
    return n + await about(c, [...by.values()], { chars: TIES.chars, most: TIES.names });
  }

  /** Which app each text of About is about that names no entity by itself: of all there is under the intent About begins with, to the last */
  async function texts(c) {
    const root = await born.tagOf(q, 'about'), apps = (c.k.apps && root ? await entities.under(q, c.k.apps) : []).map(u => ({ id: u.id, says: u.name + (u.about ? ': ' + line(u.about.split(/(?<=\.)\s/)[0], 110) : '') })); let n = 0; if (!apps.length) return n;
    const rows = await q(`WITH RECURSIVE t(id) AS (SELECT p.id FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1) UNION SELECT l.intent_out FROM t JOIN mench.active_links l ON l.intent_in = t.id AND l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL)
      SELECT p.id, p.body FROM t JOIN mench.active_intents p ON p.id = t.id WHERE ${openTo} AND NOT EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_in <> ALL($2::bigint[]) AND ${bare('r')}) AND ${lacks('p', '$3')} ORDER BY p.id LIMIT $4`, [root, [c.k.skill, c.k.site].filter(Boolean), c.k.about, Math.min(c.most, 2000)]), says = { apps: apps.map((a, i) => (i + 1) + ': ' + a.says).join('\n') };
    await each(c, W.parts(rows, () => 420, { chars: TIES.chars, most: 40 }), async some => { const a = await ask(c, 'SayWhichAppEachTextIsAbout', some.map((p, i) => (i + 1) + ': ' + titleOf(p.body) + ' | ' + plain(String(p.body).split('\n').slice(1).join('\n'), 240)).join('\n'), says); if (!a) return;
      n += await put(c, c.by.id, some.flatMap((p, i) => { const v = a.get(String(i + 1)), its = [...new Set(String(v || '').split(/[;,\s]+/).map(x => W.pick(x, apps.length)).filter(Boolean))].slice(0, 2); return v === undefined ? [] : its.length ? its.map(k => ({ entity_out: c.k.about, intent_in: N(p.id), entity_in: apps[k - 1].id })) : [{ entity_out: c.k.about, intent_in: N(p.id) }]; })); });
    return n;
  }

  const WORKS = [
    ['reviews', reviews, n => (n === 1 ? Sx('Say1ReviewNamesItsStayNow5dxn', "1 {review} names its stay now") : Sx('SayReviewsNameTheirStayNow08gg', "{} {reviews} name their stay now", n))],
    ['complaints', complaints, n => (n === 1 ? Sx('Say1ComplaintLeadsToTheMessageThatSaidItFirst6dmr', "1 complaint leads to the message that said it first") : Sx('SayComplaintsLeadToTheMessageThatSaidThemFirst8ggk', "{} complaints lead to the message that said them first", n))],
    ['templates', templates, n => (n === 1 ? Sx('Say1AutomaticMessageLeadsToItsTemplate4h3g', "1 automatic message leads to its template") : Sx('SayAutomaticMessagesLeadToTheirTemplate3a0z', "{} automatic messages lead to their template", n))],
    ['tasks', works, n => (n === 1 ? Sx('Say1TaskSaysItsHomeOrWhatIsBehindIt238w', "1 {task} says its home or what is behind it") : Sx('SayTimesATaskSaysItsHomeOrWhatIsBehindIt2e48', "{} times {a task} says its home or what is behind it", n))],
    ['answers', answers, n => (n === 1 ? Sx('Say1LinkFromAnAIsAnswerToWhatItIsAbout2mog', "1 link from an AI's answer to what it is about") : Sx('SayLinksFromAnswersOfAIsToWhatTheyAreAbout70k2', "{} links from answers of AIs to what they are about", n))],
    ['questions', questions, n => (n === 1 ? Sx('Say1LinkFromAQuestionOfAFormToWhatItIsAboutOrTo35e3', "1 link from a question of a form to what it is about, or to the same one in another") : Sx('SayLinksFromQuestionsOfFormsToWhatTheyAreAboutO2hez', "{} links from questions of forms to what they are about, or to the same one in another", n))],
    ['texts', texts, n => (n === 1 ? Sx('Say1LinkFromATextOfMenchToTheAppItIsAbout7f6c', "1 link from a text of {Mench} to the app it is about") : Sx('SayLinksFromTextsOfMenchToTheAppsTheyAreAbout9egu', "{} links from texts of {Mench} to the apps they are about", n))],
    ['skills', skills, n => (n === 1 ? Sx('Say1SkillOfAnAppSaysWhatItWorksOn4umg', "1 {skill} of an app says what it works on") : Sx('SaySkillsOfAppsSayWhatTheyWorkOn9j2b', "{} {skills} of apps say what they work on", n))]];
  /** One run: { found, trouble } @param {any} site @param {any} me @param {{ intent: number, hashtag: string }} loop @param {any} model who is asked: { app, model } */
  async function run(site, me, loop, model) {
    const k = await idsOf(); if (!k.its || Object.keys(LISTS).some(x => !k[x]) || busy) return { found: [], trouble: [] };
    const [said] = await mench.links(q, { intent_in: loop.intent, entity_in: k.its, entity_out: NONE, intent_out: NONE }, 'value'), c = { site, me, k, model, loop: loop.intent, most: parseInt(said && said.value, 10) || Infinity, until: now() + TIES.run, cost: 0, asked: 0, missed: 0, took: [], why: '', by: null, reviews: null, wrong: await tied.wrong(me, 5000), never: new Set() }, found = [], trouble = []; for (const x of c.wrong) c.never.add(keyOf({ entity_out: x.list, intent_in: x.intent, entity_in: x.whom, intent_out: x.at })); busy = true;
    try {
      for (const [key, work, says] of WORKS) { if (over(c)) break; if (!c.reviews && key !== 'reviews') c.reviews = []; try { const n = await work(c); if (n) found.push(says(n)); log('[ties] ' + key + ': ' + n + (key === 'templates' ? ' of ' + c.made + ' new templates' : key === 'reviews' ? ', and ' + c.reviewsLeft + ' of ' + c.reviews.length + ' name none' : '') + '; asked ' + c.asked + ' times so far, $' + c.cost.toFixed(4)); } catch (e) { log('[ties] ' + key + ' was not done: ' + String((e && e.stack) || e).slice(0, 400)); trouble.push(Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time") + ' (' + key + ')'); } }
      if (c.why) trouble.push(c.why); await note(c, loop, found);
    } finally { busy = false; }
    return { found, trouble };
  }
  /** What the run took, as an intent of the model that was asked, under the loop and for its writer alone */
  async function note(c, loop, found) {
    if (!c.by || !c.took.length) return; const [its] = await mench.entities(q, { id: c.k.its }, 'handle, name'), [who] = await mench.entities(q, { id: c.me.id }, 'handle'), types = await pub.types(q), reply = types.byId.get(ANSWERS[0]); if (!its || !who || !reply) return;
    const text = [its.name || its.handle, found.join('. ') || Sx('SayNothingNewBelongsTogether0n6w', "Nothing new belongs together."), '', '@' + its.handle, ...RT.addLines(c.took), (reply.prefix || '') + reply.sign + loop.hashtag, ';@' + who.handle].join('\n');
    try { if (pub.isLimited(await pub.parse(q, text))) await pub.publish(pool, q, { site: c.site, me: { id: c.by.id, admin: false }, text, trusted: true }); } catch (e) { log('[ties] what it took was not written: ' + String(e && e.message).slice(0, 160)); }
  }

  return { run };
};
