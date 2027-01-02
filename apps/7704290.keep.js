// App 7704290 on mench.com: Skills (@Skill). What somebody learned, kept as a skill in one press. What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody finds out that the hot water of a home needs five minutes, and writes so under a cleaning. Whoever cleans there next never reads it. One press keeps it as a skill of that home:

     what         an intent with its words, which references @Skill, every listing of the home and whatever else what was pressed is about. So whoever works on that home reads it: in the window of each of its tasks, in its
                  Home File, and told to them by an AI model that is asked about it
     of what      the home and the project that what was pressed names, or else the nearest intent it answers: an update of a task says no home, and its task does
     by whom      anybody who is in a project. Where they may not write a skill there (apps/10957.made.js) they suggest it: it references @ProposedSkill in place of @Skill, and waits for whoever runs the project as any skill
                  somebody else wrote for it does (decide, 7704290.js)
     guests       are told nothing of it by Genie AI (@NotForGuests), until whoever keeps it says that they may know. Then it is kept to the project Genie AI answers for as well
     who reads it a skill goes no further than its project (spaces.js), and a home is worked on in several. So it is kept to those under it as well that have tasks about that home and read what was pressed already, or, where
                  whoever keeps it says so (`*`), to every one of theirs that has
     where from   a List Intent on @SkillKeptFrom ties it to what was pressed. It does not answer that: an answer to an AI model asks it once more

   One press is enough where what was pressed says it in a line, is about one home and is kept to one project whose people all read it already. Else whoever pressed is asked for what is missing (`ask`): nothing is opened to more
   people without somebody saying so, and what was said to a guest or by one is no skill as it stands.

   What nobody pressed is offered (`worth`): of what people wrote in Tasks under the tasks of a home in the last days, what is long enough to say something, asks nothing, is no answer to a step, and was neither kept nor passed over
   (@NotWorthKeeping). What a loop or an AI agent wrote there in somebody's name is not theirs. Fixed rules say which, so it takes no AI. */
const mench = require('../interactions'), spaces = require('../spaces'), { REPLY, NEXT, MENTION, INCLUDES_ANY, LISTED_INTENT: LISTED } = require('../ids');
const Sx = require('../say');
const memory = require('../memory');
const { begins } = require('./3897375.said'), { leads, quiet } = require('./3541686.remember');
const MOST = require('../numbers')({ name: 'CharactersInTheNameOfASkill', words: 'CharactersInHowASkillAnswers', things: 'EntitiesToldOfAnIntent', offers: 'UpdatesOfferedAsSkills', lately: ['DaysAnUpdateIsOfferedAsASkill', 86400000], tells: 'WordsAnUpdateNeedsToBeOfferedAsASkill' });
const N = Number, BORN = { skill: 'Skill', idea: 'ProposedSkill', shut: 'NotForGuests', from: 'SkillKeptFrom', passed: 'NotWorthKeeping', todo: 'todo', app: 'tasks' };
const low = h => String(h ?? '').replace(/^[@#]/, '').trim().toLowerCase(), REF_LINE = /^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+([ \t].*)?$/;
/** A text in one line, without the sign a name leaves off: what two texts that say the same have alike. Pure @param {any} s */
const flat = s => String(s || '').replace(/\s+/g, ' ').replace(/[\s.,;:]+$/, '').trim();

/** The intent a skill is kept as: its name, which is the first it says, all of it below where it says more, and what it references, a line each. Pure
    @param {{ words: string, kind: string, about: string[], shut?: string, ends?: string, at: string[] }} w by the handles of today @param {number} most how long a name may be */
function written({ words, kind, about, shut = '', ends = '', at }, most) {
  const all = words.trim(), name = begins(all, most);
  return [name, ...(name === flat(all) ? [] : ['', all]), '', '@' + kind, ...about.map(h => '@' + h), ...(shut ? ['@' + shut] : []), ...(ends ? [ends] : []), ...at.map(h => ';@' + h)].join('\n');
}
/** Whether what somebody wrote under a task may be worth keeping: as many words as @WordsAnUpdateNeedsToBeOfferedAsASkill says, or more, that ask nothing. What only references something says nothing. Pure @param {string} text @returns {string} its words, or '' */
function tells(text) {
  const words = String(text || '').split('\n').filter(l => !REF_LINE.test(l)).join('\n').trim(); return !/[?？]\s*$/.test(words) && (words.match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu) || []).length >= MOST.tells ? words : '';
}

/** What a guest wrote in what a connection brought in, such as a review: without the fields it holds, its title and the line that says when and from where it came (3900164.pmsimport.js), which are the connection's. Pure @param {string} text */
function guestSaid(text) { const all = String(text || '').split('\n'), words = all.filter(l => !REF_LINE.test(l) && !/^\[[←→•] .*\]$/.test(l)); return (words.length < all.length ? words.slice(1) : words).join('\n').trim(); }

/** A skill as it is shown beside a task: { name, says: what it says below that, without saying its name once more }. A name that was cut short gives way to the whole of it. Pure @param {{ name: string, when?: string, how?: string }} s */
function shown({ name, when = '', how = '' }) {
  const text = [when, how].filter(Boolean).join('\n').trim(), cut = name.endsWith('…'), first = cut ? name.slice(0, -1) : name; if (!text.startsWith(first)) return { name, says: text || undefined };
  return cut ? { name: text } : { name, says: text.slice(first.length).replace(/^[\s.,;:]+/, '') || undefined };
}

/* said(site, me, w)  what was pressed, as its reader is told it: { id, words } (apps/3541686.remember.js, message)   made(list, me, ids)  what was made of some intents and stands on a list (the same)
   homes  apps/3900242.homes.js   brings()  the types of link by which an intent is about something, and those that keep it to a project (apps/7723776.context.js)   parts(ids)  which entities are the site's own and say nothing of an intent (the same)
   people(ids), robots(), imported(handle)  which entities are people, which are AI models and agents, and whether a connection brought one in   called(me, rows)  what something a connection brought in is called to a member
   may(me, ids)  whether this member writes skills in one of these projects   place(me, id)  a project as the skills know it, and decides(me, it) whether they say yes or no there (7704290.js)   approvers(it)  who does
   ofHome(me, ids)  the skills that hold at a home (7704290.js)   until(field, day, at)  the line that says until when it holds (apps/7723776.until.js)   opens(me)  in SQL, whether a member may open the intent `p`   guard  who may not be named (social.guard)
   bodies(rows, me)  the words of some intents as a member reads them   remove  an intent of theirs taken away   tell(id, what)  somebody's phone is told   page()  the address of the skills that wait for a yes */
module.exports = ({ q, pool, pub, born, Say, Refuse, said, made, homes, brings, parts = async () => new Set(), people = async () => new Set(), robots = async () => new Set(), imported = () => false, called = async () => new Map(), readers, may, place, decides, approvers = async () => [], ofHome = async () => [], until = async () => '', opens, guard = async () => {}, bodies, remove, tell = () => {}, page = async () => '' }) => {
  const ids = async () => { const at = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); };
  const person = me => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Refuse(Sx('SayOnlyAPersonSignedInOnTheSiteAddsASkill', "Only a person signed in on the {site} adds {a skill}")); };
  const own = me => ({ who: [N(me.id)], limits: '', stop: 0, far: false }), all = async me => ((await homes.of(me)) || { rows: [] }).rows;
  const face = u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover || '' });

  /** The homes and the projects an intent names, or else the nearest one it answers, and whatever else these are about: { homes, at, names: [ids] }, each as far as this member reads it @param {any} me @param {number} id */
  async function around(me, id) {
    const t = await brings(), p = await spaces.now(), rows = await all(me), seen = new Set(), out = { homes: [], at: [], names: [] };
    for (let at = [id], step = 0; at.length && step < 8 && !(out.homes.length && out.at.length); step++) {
      const reads = await readers.tells(own(me), at); at = at.filter(x => reads.has(x) && !seen.has(x)); for (const x of at) seen.add(x); if (!at.length) break;
      const links = await mench.links(q, { intent_in: at, entity_type: [...t.about, ...t.kept], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `(coalesce(l.value, '') = '' OR l.value LIKE '"%')` }, 'l.entity_in AS id, l.entity_type AS type', 'l.id'), names = links.map(r => N(r.id)), about = links.filter(r => t.about.map(N).includes(N(r.type))).map(r => N(r.id));      // (a field and its value say something of that intent alone, and whom it is kept to says nothing of what it is about)
      if (!out.homes.length) out.homes = rows.filter(x => x.all.some(y => names.includes(N(y.id)))); if (!out.at.length) out.at = [...new Set(names.filter(x => p.byId.has(x)))]; out.names.push(...new Set(about.filter(x => !p.byId.has(x) && !out.names.includes(x))));
      at = (await mench.links(q, { intent_in: at, entity_type: REPLY, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out AS id', 'l.id', 20)).map(r => N(r.id));
    }
    return out;
  }
  // of those, what a skill of a home is about besides: no person, no stay or guest, and nothing by which the site works
  async function related(me, names, its) {
    const K = await ids(), shut = new Set([...its.flatMap(x => x.all.map(y => N(y.id))), ...await robots(), ...(await pub.languages(q)).byId.keys(), ...Object.values(K), ...Object.values(spaces.held().ids), me.id].map(N)), some = names.filter(id => !shut.has(id)); if (!some.length) return [];
    const [rows, own$, folk] = await Promise.all([mench.entities(q, { id: some }, 'id, handle, name, cover'), parts(some), people(some)]);
    return rows.filter(u => !own$.has(N(u.id)) && !folk.has(N(u.id)) && !imported(u.handle)).sort((a, b) => some.indexOf(N(a.id)) - some.indexOf(N(b.id))).slice(0, MOST.things);
  }

  /** Those of these projects whose people work on a home, by the tasks there that name it: [ids] @param {{ all: { id: any }[] }[]} its @param {number[]} among */
  async function working(its, among) {
    const t = await brings(), { todo } = await ids(), bare = l => `${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`; if (!its.length || !among.length || !todo) return [];
    return (await q(`SELECT DISTINCT s.entity_in AS id FROM mench.active_links h JOIN mench.active_links k ON k.intent_in = h.intent_in AND k.entity_in = $2 AND k.entity_type = ${MENTION} AND ${bare('k')} JOIN mench.active_links s ON s.intent_in = h.intent_in AND s.entity_in = ANY($3::bigint[]) AND s.entity_type = ANY($4::bigint[]) AND ${bare('s')}
      WHERE h.entity_in = ANY($1::bigint[]) AND h.entity_type = ${MENTION} AND h.intent_in IS NOT NULL AND ${bare('h')}`, [its.flatMap(x => x.all.map(y => N(y.id))), todo, among, [...t.about, ...t.kept]])).map(r => N(r.id)).sort((a, b) => among.indexOf(a) - among.indexOf(b));
  }
  // whether everybody in a project reads an intent already
  const readBy = async (me, space, id) => (await readers.tells(await readers.everyone({ by: N(me.id), limits: INCLUDES_ANY + ':' + space + ':' }), [id])).has(id);

  /** POST /api/skills/keep { message, thread, before, or home: one of theirs, where nothing was pressed but that, words, about: [handles], space: a project, or '*' for every one that works on that home, guests, holds, day, blank: what was learned there is still to be written, no: it is not worth keeping, forget }
      → { ok, hashtag, name, home, space, waits: the projects where somebody says yes to it first }, or { ok, had: it is one already, mine, by }, or what is asked for (`ask`; `said`: what a guest wrote in a review, to be read beside it) @param {any} site @param {any} me @param {any} w */
  async function keep(site, me, w = {}) {
    person(me); const K = await ids(); if (!K.skill || !K.from) throw new Say(Sx('SaySkillsAreNotReadyOnThisSiteYet', "{Skills} are not ready on this {site} yet"));
    const house = w.home ? await homes.one(me, w.home) : null; if (w.home && !house) throw new Say(Sx('SayThatIsNoHomeYouLookAfter', "That is no home you look after"));
    const m = house ? { id: 0, words: '' } : await said(site, me, w), id = N(m.id), had = id ? await made(K.from, me, [id]) : [], mine = had.find(x => x.mine);
    if (w.forget) { if (mine) await remove(site, me, mine); return { ok: true }; }
    if (w.no) { if (K.passed && !(await mench.links(q, { entity_type: LISTED, entity_out: K.passed, intent_in: id }, '1', '', 1)).length) await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: K.passed, intent_in: id }); return { ok: true }; }
    const typed = pub.clean(String(w.words ?? '')).replace(/\r\n?/g, '\n').trim(); if (had.length && !typed && !w.blank) { const x = mine || had[0]; return { ok: true, had: true, hashtag: x.tag, mine: !!mine || undefined, by: x.by }; }
    const p = await spaces.now(), how = await spaces.of(me), theirs = (await spaces.told(me)).filter(t => how.opens.has(t.id) && ![t.id, ...spaces.above(p, t.id)].some(x => p.byId.get(x).archived)), open = new Set(theirs.map(t => t.id));
    if (!theirs.length) throw new Refuse(Sx('SayYouAreInNoSpaceThatCouldKeepASkill', "You are in no {space} that could keep {a skill}"));
    const it = house ? { homes: [house], at: [], names: [] } : await around(me, id), genie = it.homes.flatMap(x => x.at).find(x => open.has(x)) || 0, near = it.at.filter(x => open.has(x)), at$ = near.length ? near : genie ? [genie] : [];
    const every = w.space === '*', wanted = w.space && !every ? spaces.find(p, w.space) : null; if (w.space && !every && !(wanted && open.has(wanted.id))) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const at = wanted ? wanted.id : at$.length === 1 ? at$[0] : 0, whole = String(m.words || '').trim(), brief = begins(whole, MOST.name) === flat(whole);
    const bots = await robots(), [from] = id ? await mench.intents(q, { with: { u: 'entity_creator' }, id }, 'p.entity_creator AS by, u.handle') : [], folk = !!from && !imported(from.handle) && (await people([N(from.by)])).has(N(from.by)), review = !w.thread && !!from && !folk && !bots.has(N(from.by)), guest = !!w.thread || review;      // (guest: it was said to a guest, or by one. review: by one, and a connection brought it in)
    const wider = !!at && !!id && !(await readBy(me, at, id));      // somebody in that project does not read what was pressed: what they are to read of it is written by hand
    if (!typed && (w.blank || guest || !at || !whole || !brief || wider || it.homes.length !== 1)) {
      // (off: a channel or a pattern that a connection named is no choice of anybody. It is offered, and not ticked)
      const things = await related(me, it.names, it.homes), names = things.length ? await called(me, things) : new Map(), works = await working(it.homes, [...open]);
      return { ok: false, ask: true, words: w.blank || review ? '' : whole.slice(0, MOST.words), said: review && !w.blank ? guestSaid(whole).slice(0, MOST.words) || undefined : undefined, wider: (wider && !w.blank) || undefined, guests: genie ? p.byId.get(genie).name : undefined, tells: (!!genie && !!w.thread) || undefined, space: at || at$[0] ? p.byId.get(at || at$[0]).handle : '',
        about: [...it.homes.map(x => ({ handle: x.h, name: x.t, cover: '', home: true })), ...things.map(u => ({ ...face(u), name: names.get(N(u.id)) || face(u).name, off: guest || undefined }))],
        spaces: theirs.map(t => ({ handle: t.handle, name: t.name, level: spaces.above(p, t.id).filter(x => open.has(x)).length })), every: works.length > 1 ? works.map(x => p.byId.get(x).name) : undefined };
    }
    if (!at && !every) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const words = typed || whole; if (words.length < 3) throw new Say(Sx('SaySayItInAFewWords', "Say it in a few words")); if (words.length > MOST.words) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MOST.words.toLocaleString('en-US')));

    // what it is about: what was chosen, or what was found, and every home its words name. Of a home each of its listings, so that it holds whichever of them a guest booked
    const wants = Array.isArray(w.about) ? w.about.map(low).filter(h => /^[a-z0-9_]{1,60}$/.test(h)).slice(0, MOST.things) : [...it.homes.map(x => low(x.h)), ...(await related(me, it.names, it.homes)).map(u => low(u.handle))];
    const { found, keeps } = await leads(q, pub, words, opens(me), wants); for (const u of found) if (bots.has(N(u.id))) keeps.delete('@' + low(u.handle));      // (an AI model its words name is a name there, and is asked nothing)
    const rows = await all(me), named = pub.namesIn(words, '@'), its = rows.filter(x => x.all.some(y => found.some(u => N(u.id) === N(y.id)))), listings = its.flatMap(x => x.all.map(y => y.h)), rest = found.filter(u => wants.includes(low(u.handle)) && !named.has(low(u.handle)) && !bots.has(N(u.id)) && !listings.some(h => low(h) === low(u.handle))).map(u => u.handle);
    const guests = w.guests && its.length ? its.flatMap(x => x.at).find(x => open.has(x)) || 0 : 0, works = every ? await working(its, [...open]) : await working(its, spaces.under(p, at).filter(x => open.has(x))), more = every ? works : (await Promise.all(works.map(async x => (id && !wider && (await readBy(me, x, id)) ? x : 0)))).filter(Boolean);
    const places = [...new Set([at || at$[0], ...more, guests].filter(Boolean))]; if (!places.length) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); const kind = (await may(me, places)) || !K.idea ? K.skill : K.idea, names = new Map((await mench.entities(q, { id: [kind, K.shut].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const text = written({ words: quiet(words, keeps), kind: names.get(kind), about: [...listings, ...rest], shut: guests ? '' : names.get(K.shut), ends: w.holds ? await until(w.holds, w.day, places[0]) : '', at: places.map(x => p.byId.get(x).handle) }, MOST.name); await guard(me, text, null);
    const done = await pub.publishTogether(pool, async (write, run) => { const r = await write({ site, me, text, closed: true }); if (id) await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: K.from, intent_in: N(r.id), intent_out: id }); return r; });

    // where somebody says yes to it first they are told, and where nobody has to, whoever said it is told what became of their words
    const name = begins(words, MOST.name), stands = await Promise.all(places.map(x => place(me, x))), waits = stands.filter(x => !decides(me, x)), to = waits.length ? await page() : '';
    const whom = new Map(); for (const x of waits) for (const who of await approvers(x)) if (who !== N(me.id)) whom.set(who, [...(whom.get(who) || []), x.name]);
    for (const [who, of] of whom) tell(who, { title: Sx('SayANewSkillWaitsForYourYes', "A new {skill} waits for your yes"), body: name + ' · ' + of.join(', '), to, tag: 'skill' + done.id });
    const by = !waits.length && folk && N(from.by) !== N(me.id) && (await readers.tells({ who: [N(from.by)], limits: '', stop: 0, far: false }, [N(done.id)])).has(N(done.id)) ? N(from.by) : 0;
    if (by) tell(by, { title: Sx('SayWhatYouWroteIsASkillNow', "What you wrote is {a skill} now"), body: name + (its.length === 1 ? ' · ' + its[0].t : ''), to: '/' + done.hashtag, tag: 'skill' + done.id });
    return { ok: true, hashtag: done.hashtag, name, home: its.length === 1 ? its[0].t : undefined, space: { handle: p.byId.get(places[0]).handle, name: p.byId.get(places[0]).name }, waits: waits.length ? waits.map(x => x.name) : undefined };
  }

  /** What is known at the home some entities are, for the window of a task about it: { home: what it is called, its: [{ tag, name, says }] }. Nothing where they are no home this member looks after @param {any} me @param {number[]} ids */
  async function at(me, ids) {
    const rows = (await all(me)).filter(x => x.all.some(y => ids.includes(N(y.id)))); if (!rows.length) return undefined;
    return { home: rows.length === 1 ? rows[0].t : undefined, its: (await ofHome(me, rows.flatMap(x => x.all.map(y => N(y.id))))).map(s => ({ tag: s.tag, ...shown(s) })) };
  }

  /** These rows, each with the skill that was kept of its intent (`skill`, its hashtag) @template T @param {any} me @param {T[]} rows @param {string} [key] what holds the hashtag of one @returns {Promise<T[]>} */
  async function told(me, rows, key = 'hashtag') {
    const K = await ids(), tags = rows.map(r => r[key]).filter(Boolean); if (!me || !K.from || !tags.length) return rows;
    const at = new Map((await mench.intents(q, { named: tags }, 'p.id, p.hashtag')).map(r => [low(r.hashtag), N(r.id)])), of = new Map((await made(K.from, me, [...at.values()])).reverse().map(x => [x.of, x.tag]));
    for (const r of rows) { const tag = of.get(at.get(low(r[key]))); if (tag) r.skill = tag; } return rows;
  }

  /** What people wrote of late under the tasks of homes, in the projects whose skills this member decides on, that may be worth keeping: [{ hashtag, words, by, time, home, task: { hashtag, title } }], the newest first @param {any} me */
  async function worth(me) {
    if (!me || me.viaKey) return []; const K = await ids(), rows = K.from && K.passed && K.todo && K.app ? await all(me) : [], of = new Map(rows.flatMap(x => x.all.map(y => [N(y.id), x.t]))), p = await spaces.now(), how = await spaces.of(me), mine = []; if (!of.size) return [];
    for (const x of how.opens) if (!p.byId.get(x).archived && decides(me, { id: x, runs: how.runs.has(x), opens: true })) mine.push(x); if (!mine.length) return [];
    const [since] = await mench.interactions(q, { time: { over: new Date(Date.now() - MOST.lately) } }, 'id', 'time', 1); if (!since) return [];
    const t = await brings(), is = (a, at) => `EXISTS (SELECT 1 FROM mench.active_links ${a} WHERE ${a}.intent_in = ${at} AND ${a}.entity_in = :todo AND ${a}.entity_type = ${MENTION} AND ${a}.entity_out IS NULL AND ${a}.intent_out IS NULL)`, on = (list, at, col) => `NOT EXISTS (SELECT 1 FROM mench.active_links n WHERE n.${col} = ${at} AND n.entity_out = :${list} AND n.entity_type = ${LISTED})`;
    const found = await mench.links(q, { with: { p: 'intent_in', c: 'p.id', u: 'p.entity_creator', p2: 'intent_out' }, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, id: { from: N(since.id) }, 'p.body': mench.SOME, 'c.entity_app': K.app, given: { todo: K.todo, from: K.from, passed: K.passed, homes: [...of.keys()], mine, types: [...t.about, ...t.kept] },
      if: `${is('a', 'l.intent_out')} AND NOT ${is('b', 'l.intent_in')} AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_type = ${NEXT} AND x.intent_out IS NOT NULL) AND ${on('from', 'l.intent_in', 'intent_out')} AND ${on('passed', 'l.intent_in', 'intent_in')} AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_out AND s.entity_in = ANY(:mine::bigint[]) AND s.entity_type = ANY(:types::bigint[]) AND s.entity_out IS NULL AND s.intent_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = l.intent_out AND g.entity_in = ANY(:homes::bigint[]) AND g.entity_type = ${MENTION} AND g.entity_out IS NULL AND g.intent_out IS NULL)` },
      `p.id, p.hashtag, p.body, p.entity_creator AS creator, c.time, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, p2.id AS task, p2.hashtag AS at, p2.body AS says, p2.entity_creator AS made`, 'p.id DESC', MOST.offers * 4);
    const folk = found.length ? await people([...new Set(found.map(r => N(r.creator)))]) : new Set(), theirs = found.filter(r => folk.has(N(r.creator))); if (!theirs.length) return [];
    const [read, tasks, where] = await Promise.all([bodies(theirs, me), bodies([...new Map(theirs.map(r => [N(r.task), { id: r.task, hashtag: r.at, body: r.says, creator: r.made }])).values()], me), mench.links(q, { intent_in: [...new Set(theirs.map(r => N(r.task)))], entity_in: [...of.keys()], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id DESC')]);
    const texts = [...read.values(), ...tasks.values()].filter(Boolean), names = await pub.lookup(q, texts, []), plain = (from, id) => pub.named(String(from.get(String(id)) ?? from.get(N(id)) ?? ''), names), home = new Map(where.map(l => [N(l.intent_in), of.get(N(l.entity_in))])), out = [];
    for (const r of theirs) { const words = tells(plain(read, r.id)); if (words && out.length < MOST.offers) out.push({ hashtag: r.hashtag, words, by: { handle: r.handle, name: r.name, cover: r.cover }, time: r.time, home: home.get(N(r.task)), task: { hashtag: r.at, title: plain(tasks, r.task).split('\n')[0].trim() || '#' + r.at } }); }
    return out;
  }
  /** How many of these there are (At Work, apps/7887041.js): handed out as it was while it is counted anew, and what they keep or pass over themselves counts at once @param {any} me */
  const OFFERS = 'skills offered: ', offered = (/** @type {any} */ me) => memory.made(OFFERS + me.id, async () => (await worth(me)).length, { of: [me.id], behind: true });
  const heard = async (/** @type {any} */ site, /** @type {any} */ me, /** @type {any} */ w) => { try { return await keep(site, me, w); } finally { if (me) memory.forget(OFFERS + me.id); } };
  return { keep: heard, told, worth, offered, at };
};
Object.assign(module.exports, { written, tells, guestSaid, shown });
