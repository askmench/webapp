// @ts-check
// https://mench.com/@7883095 Key Actions
// Rights: who may take a key action of the site, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* What only some members may do is a key action: an entity under @KeyActions, such as @MayMergeEntities. Whoever an administrator placed under one may
   take it. So may whoever they placed under a superpower that gives it: a superpower (an entity under @Superpowers, born SuperpowerOf…) is for one thing,
   such as changing one's own left menu, and stands under each key action it gives. And whoever holds the superpower of Ideation (an administrator) may take
   every one of them. A link that anybody else wrote gives nothing, so nobody gives a right to themselves, and only an administrator changes who stands under
   an action or a superpower (kept). But for one: whoever an administrator gave the key action @MayGiveSuperpowers gives others the superpowers they hold themselves, and that stands while both is so (givers). An app that only some may open (one under a superpower) is opened by whoever holds that one, and by the action it
   stands under as well.

   A superpower can be given for less than that, which the value of the link that gives it says (HOW), and its number for which space:

     for one space     it holds there and in the spaces under it, and nowhere else. An administrator gives it, and whoever runs that space, to somebody who opens it, for as long as they run it. Only one whose every key action is one of
                       those that hold within a space (@HeldWithinSpaces): these are asked for with a space (within, inside, through), and what is not says nothing of any
     with a yes first  for every space or for one. A page offers what it gives, as to whoever holds it (`looks`). What is pressed there is refused here, and `lacks` says what for, so that it waits for the yes of whoever may give one
                       (apps/10957.asks.js). Once they said it, it is done as whoever asked for it, who has the superpower for just as long as that takes (spans). Only one whose every key action can wait (@CanWaitForAYes)

   Somebody who was given the same in two ways has the better of them: by themselves before with a yes first.

   Whoever signs up on a site that takes companies on (one listed under @GenieHome) starts one there, and may connect to it what it runs on. What they may do besides what everybody may is the list @WhatACompanyMayDo, an administrator's to say as the others
   are, and it holds for whoever runs such a company, for as long as they do (begun). One that was made for them elsewhere counts as well, where an administrator placed it in the list @CompaniesTakenOn.

     may(me, action)    may they? `me` as their session says them: `powers` are the actions they were given. Never through a key, an agent or a loop,
                        which do what their own member's rights say, one by one. The action is named by the handle it was born with
     needs(me, action)  the same, or a refusal: refused(), which every such gate says; no(name), where whoever runs that space may too, and noKey(), where whoever made the connection may. theirs() is what is said of who was given what
     shut(me, action, at, text)  the refusal of a gate in words of its own, with what was missing said anew; isNo(text)   is this what a gate refused with
     shutApp(me, app)   the refusal of an app that only some open: what is missing is a superpower it stands under, or one that gives the action it stands under
     shutPower(me, power, text)   the refusal of a member's own Follow of a superpower, which gives nothing: what is missing is that superpower itself, by its number, so that it can be asked for
     looking(me, only)  this press only shows what would be done: whoever has it with a yes first is answered as well
     letting(me, action, space, does)  does(...) with that member as somebody who may take this action, for just as long as it takes: what somebody said yes to. Whatever asks of them by their number there is answered so as well
     opens(me, app)     may they open this app, one that is under a superpower? By the handle it was born with
     of(id)             what a member may take, for their session: { powers, opens, first, at }. What they were given, and what everybody is who has an account: an
                        administrator placed @ActiveHumans under the action or the superpower, the list that holds them all. `first`: the actions they may take everywhere with a yes first; `at`: for each action given for one space,
                        { the space: 'one', by themselves, or 'first' }
     given(id)          the same, but for what everybody may take: what sets them apart from the others
     ways(action)       the key action and the superpowers that give it: whom something is limited to that is for those who may take it
     carried(id)        the superpowers a member holds, each with where: for what comes with one (apps/10957.skills.js)
     everyone(action)   may whoever signs up take it?
     can(id, action)    may(...) of a member by their number, where there is no session: a loop's writer
     asks(me, action)   may(...) where the server does something in a member's name and knows them by their number alone, or an administrator's own
                        key asks: `me` with no `admin` said is asked of Mench
     canOpen(id, app)   opens(...) of a member by their number
     mayAll(me)         may they take every one: an administrator. Asked only where a key action would let somebody take more than they were given
                        (who stands under a superpower or an action, a loop somebody else wrote, signing in as who was given one), and nowhere else
     who(action, space) the numbers of everybody who may take it by themselves, everywhere; and, of a space, whoever may there as well. local(action): for which spaces it was given to whom: [{ who, space }]
     held(run, id)      is this entity a superpower or a key action, or one that says whom a thing of the site is open to?
     within(me, action, place)    may they take it in a space: whoever runs it, and whoever was given it among those who open it. `place`: how they stand there, { runs, opens, id }
     inside(me, action, how, id)  the same of a space by its number, where `how` is how they stand in all of them (spaces.js, of)
     through(me, action, conn, how)   the same with what a connection brings in, { creator, spaces }: whoever made it, whoever runs a space it is shared with, and whoever was given it in one of those
     somewhere(me, action)        may they take it anywhere: in every space, or in one at the least. For a page, which then shows what it takes; each press is asked again, of the space it is about
     stance(me, actions)          how they have these, in one line, for whoever keeps what a page was told by it: it is another line once that changes
     holds(me, action)            was it given to this member, whoever acts for them now? For what everybody with an account did once, and an agent, a loop or a key of theirs did for them: each of these still does it for whoever may, and for nobody else.
     wrote(link, action, by, at, space)   SQL: whoever wrote this link could take the action in the space as they wrote it: one of `by`, who runs it, or somebody it was given to by then, for everywhere or for this space. So what they
                                  said there stands after the action was taken back, as what an administrator wrote does once they have left (spaces.js, ran). `at`: the column that says when, where that is not the number of the link
     byThen(action, space, once)  the same as a question to ask of many: (who, the number of what they wrote) → could they? `once`: only while something of theirs was carried out that somebody had said yes to
     among(action, ids, space)    those of these members it was given to: whom to tell that something waits for a yes
     mayGive(me, id)    may they give this superpower to a member: an administrator any of them, and whoever was given @MayGiveSuperpowers one they hold, but for Ideation and the ones that give this
     spacely(id), waits(id)   can this superpower be given for one space; can it be given with a yes first
     yes(me, space)     may they say yes to what somebody else asks for or does only with one: an administrator, and whoever runs the space it is for
     kept(run, id)      or the list of either, or @PrivateValues, the list of what is shown to nobody else, or a list that says whom a thing of the site is open to
                        (apps/10957.js), or @WhatAllMayDoOnANewMench (apps/5705313.first.js): who stands there is an administrator's to say
     actions()          the key actions, in their order, each with what stands under it, and powers(), the superpowers
     list(me)           the superpowers and the key actions, each with who has it: the app Superpowers (apps/10957.js). `give`: one this member may give, and `heads` one they may give in a space they run; `mine`: somebody they gave it to */
const mench = require('./interactions');
const Sx = require('./say');
const born = require('./born'), { made } = require('./memory'), { UNDER } = require('./listorder');
const { INCLUDE, FOLLOW, HUMANS, MENCH, LISTED_INTENT: LISTED } = require('./ids'), spaces = require('./spaces'), named = require('./named');
// How somebody was given one, where it is not for everything they do and by themselves: the value of the link that gives it. Its number is the space it is for. And what became of something that waited for a yes (apps/10957.asks.js)
const HOW = named({ one: 'GivenForOneSpace', first: 'GivenWithAYesFirst' }), STANDS = named({ approved: 'ActionApproved', declined: 'ActionDeclined', done: 'ActionCarriedOut', refused: 'ActionNotTaken' });
const TAKES = require('./numbers')({ yes: ['MinutesAYesTakes', 60000] });      // how long what somebody said yes to may take to be carried out
const N = Number, LENT = 'maykeeppasswords', GIVES = 'MayGiveSuperpowers', IDEATION = 'superpowerofideation', OPEN = ['opentoeveryone', 'opentomembers', 'opentomembershere', 'opentopeople'], LISTS = ['superpowers', 'keyactions', 'privatevalues', 'whatallmaydoonanewmench', 'heldwithinspaces', 'canwaitforayes', 'whatacompanymaydo', 'companiestakenon', ...OPEN];
const low = (/** @type {string} */ h) => String(h || '').toLowerCase(), BETWEEN = 'l.intent_in IS NULL AND l.intent_out IS NULL';

/** @typedef {{ id: number, admin?: boolean, viaKey?: any, viaLoop?: any, powers?: string[], opens?: string[], first?: string[], at?: Record<string, Record<string, string>>, looks?: boolean, lacks?: { action: string, space: number, waits: boolean, app?: string, power?: number } } | null | undefined} Me */
// a space and those above it that reach into it: what was given for one of these holds in it
const lineOf = (/** @type {any} */ id) => { const p = spaces.held(), out = []; for (let t = p.byId.get(N(id)); t; t = t.closed ? null : p.byId.get(t.up)) out.push(N(t.id)); return out.length ? out : [N(id)]; };
/** how somebody has an action, in a space where one is asked about: 'one', by themselves, 'first', with a yes first, or '' @param {Me} me @param {string} action @param {any} [space] */
const has = (me, action, space) => {
  const a = low(action); if (!me || me.viaKey || me.viaLoop) return ''; if (me.powers && me.powers.includes(a)) return 'one';
  const at = me.at && me.at[a], here = at && space ? lineOf(space).map(id => at[id]).filter(Boolean) : []; return here.includes('one') ? 'one' : here.length || (me.first && me.first.includes(a)) ? 'first' : '';
};
// ...and whether that is enough. What takes a yes first is offered on a page and refused to whoever presses it. What was missing last is kept on the session of this request (`lacks`), with whether it waits for a yes or is to be asked for
const enough = (/** @type {Me} */ me, /** @type {string} */ action, /** @type {any} */ space = 0) => {
  const how = has(me, action, space); if (!me || how === 'one' || (how && me.looks)) return !!how;
  if (!me.viaKey && !me.viaLoop) me.lacks = { action: low(action), space: N(space) || 0, waits: !!how }; return false;
};
/** @param {Me} me @param {string} action */
const may = (me, action) => !!me && (mayAll(me) || enough(me, action));
/** @param {Me} me */
const mayAll = me => !!me && me.admin === true;
/** @param {Me} me @param {string} app */
const opens = (me, app) => !!me && (mayAll(me) || (!me.viaKey && !me.viaLoop && !!me.opens && me.opens.includes(low(app))));
/** @param {Me} me @param {string} action @param {{ id?: any, runs?: any, opens?: any } | null | undefined} place */
const within = (me, action, place) => !!place && (!!place.runs || (!!place.opens && !!me && (mayAll(me) || enough(me, action, place.id))));
/** @param {Me} me @param {string} action @param {{ runs: Set<number>, opens: Set<number> }} how @param {any} id */
const inside = (me, action, how, id) => within(me, action, { id, runs: how.runs.has(N(id)), opens: how.opens.has(N(id)) });
/** @param {Me} me @param {string} action @param {{ creator?: any, own?: boolean, spaces?: any[] } | null | undefined} conn @param {{ boss?: boolean, runs: Set<number>, opens: Set<number> }} how */
const through = (me, action, conn, how) => !!me && !!conn && (!!conn.own || N(conn.creator) === N(me.id) || !!how.boss || (conn.spaces || []).some(w => inside(me, action, how, w)));
/** @param {Me} me @param {string} action */
const somewhere = (me, action) => !!me && (may(me, action) || (!me.viaKey && !me.viaLoop && Object.values((me.at || {})[low(action)] || {}).some(how => how === 'one' || !!me.looks)));
/** @param {Me} me @param {string[]} actions */
const stance = (me, actions) => (!me ? '' : mayAll(me) ? 'all' : actions.map(a => [has(me, a), ...Object.entries((!me.viaKey && !me.viaLoop && (me.at || {})[low(a)]) || {}).map(x => x.join(':'))].join()).join(';'));
/* What an app asks of somebody who is not the one asking: whether they could do this when they wrote what stands there. Said by the rights of this server, once it has started (spans, below); before that, and in the test of an
   app, nobody was given anything */
/** @typedef {{ who: number, from: number, to: number, at?: number, once?: boolean }} Span `at`: the space it was given for, where it was for one. `once`: for as long as something was carried out that somebody had said yes to */
/** @type {{ spans: (action: string) => Promise<Span[]>, who: (action: string, space?: any) => Promise<number[]>, can: (id: number, action: string) => Promise<boolean> } | null} */ let stands = null;
const spansOf = async (/** @type {string} */ action, /** @type {any} */ space = 0) => { const all = stands ? await stands.spans(action) : [], line = space ? lineOf(space) : []; return all.filter(x => !x.at || line.includes(N(x.at))); }, ids$ = (/** @type {Iterable<any>} */ list) => `'{${[...list].map(N).filter(Boolean).join(',')}}'::bigint[]`;
/** @param {string} l @param {string} action @param {Iterable<any>} by @param {string} [at] the column that says when: an intent's is its `version`, so that a change counts as of its own day @param {any} [space] */
const wrote = async (l, action, by, at = l + '.id', space = 0) => { const was = await spansOf(action, space), runs = `${l}.entity_creator = ANY(${ids$(by)})`;
  return !was.length ? runs : `(${runs} OR EXISTS (SELECT 1 FROM (VALUES ${was.map(x => `(${N(x.who)}::bigint, ${N(x.from)}::bigint, ${N(x.to)}::bigint)`).join(', ')}) gv(who, a, b) WHERE gv.who IN (${l}.entity_creator, ${HUMANS}) AND ${at} > gv.a AND (gv.b = 0 OR ${at} < gv.b)))`; };
/** @param {string} action @param {any} [space] @param {boolean} [once] @returns {Promise<(who: any, at: any) => boolean>} */
const byThen = async (action, space = 0, once = false) => { const was = (await spansOf(action, space)).filter(x => !once || x.once); return (who, at) => was.some(x => (x.who === N(who) || x.who === HUMANS) && N(at) > x.from && (!x.to || N(at) < x.to)); };
/** @param {string} action @param {Iterable<number>} ids @param {any} [space] @returns {Promise<number[]>} */
const among = async (action, ids, space = 0) => { const all = stands ? await stands.who(action, space) : []; return [...ids].filter(id => all.includes(N(id))); };
// (the three sentences every gate refuses with. What was said is kept for a while, so that whoever answers the press knows a refusal of a gate from any other: isNo)
const nos = /** @type {Set<string>} */ (new Set()), no$ = (/** @type {string} */ text) => { nos.delete(text); nos.add(text); if (nos.size > 300) nos.delete(/** @type {string} */ (nos.values().next().value)); return text; }, isNo = (/** @type {any} */ text) => nos.has(String(text));
const refused = () => no$(Sx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are")), no = (/** @type {string} */ name) => no$(Sx('SayOnlyWhoeverRunsDoesThatAndMembersWhoWereGive9mqy', "Only whoever runs {} does that, and {members} who were given it. {Superpowers} says who they are", name)),
  noKey = () => no$(Sx('SayOnlyWhoeverMadeTheConnectionOrRunsASpaceItIs7cmn', "Only whoever made the {connection} or runs {a space} it is shared with does that, and {members} who were given it. {Superpowers} says who they are")), theirs = () => Sx('SayWhoHoldsASuperpowerOrMayTakeAKeyActionIsAnAd5ldt', "Who holds {a superpower} or may take a key action is {an administrator}'s to say. {Members} who were given that give the {superpowers} they hold themselves");
/** What a gate says in words of its own, or after it asked for many things at once: what is missing is said on the session anew. `at`: the spaces it would be enough in, if it is about one. `action`: where each of several would do, the one they have with a yes first, or the first of them
 @param {Me} me @param {string | string[]} action @param {any} [at] @param {string} [text] @returns {string} */
const shut = (me, action, at, text) => {
  const ids = /** @type {any[]} */ ([]).concat(at || []).map(N).filter(Boolean), some = /** @type {string[]} */ ([]).concat(action).flatMap(a => [...ids, 0].map(space => ({ action: low(a), space, waits: has(me, a, space) === 'first' })));
  if (me && !me.viaKey && !me.viaLoop) me.lacks = some.find(x => x.waits) || some[0]; return text ? no$(text) : refused();
};
/** @param {Me} me @param {string} app by the handle it was born with @returns {string} */
const shutApp = (me, app) => { if (me && !me.viaKey && !me.viaLoop) me.lacks = { action: '', space: 0, waits: false, app: low(app) }; return refused(); };
/** @param {Me} me @param {any} power @param {string} text what the refusal says @returns {string} */
const shutPower = (me, power, text) => { if (me && !me.viaKey && !me.viaLoop) me.lacks = { action: '', space: 0, waits: false, power: N(power) }; return no$(text); };
/** A press that only shows what would be done, such as the first step of a window of two: it is answered to whoever may do it with a yes first, too. `only`: whether this one is that @param {Me} me @param {boolean} [only] @returns {any} */
const looking = (me, only = true) => { if (me && only) me.looks = true; return me; };
/* What somebody said yes to is done as whoever asked for it, who may take that action while it is, and nowhere but there. What is done then asks `me`, or asks by their number, and hears the same */
const once = new (require('async_hooks').AsyncLocalStorage)(), lets = (/** @type {any} */ id, /** @type {string} */ action, /** @type {any} */ space = 0) => { const x = /** @type {any} */ (once.getStore()); return !!x && x.id === N(id) && x.action === low(action) && (!x.space || (!!space && lineOf(space).includes(x.space))); };
/** @template T @param {{ id: number, powers?: string[], at?: any }} me @param {string} action @param {any} space @param {(me: any) => Promise<T>} does @returns {Promise<T>} */
const letting = (me, action, space, does) => { const a = low(action), at = N(space) || 0; return once.run({ id: N(me.id), action: a, space: at }, () => does({ ...me, ...(at ? { at: { ...me.at, [a]: { ...(me.at || {})[a], [at]: 'one' } } } : { powers: [...(me.powers || []), a] }) })); };
/** @param {Me} me @param {string} action @returns {Promise<boolean>} */
const holds = async (me, action) => !!me && (may(me, action) || (!!stands && await stands.can(N(me.id), action)));
/** @param {Me} me @param {string} action */
const needs = (me, action) => { if (!may(me, action)) throw new (require('./publish').Refuse)(refused()); };

/** @param {{ q: Mench.Query, admins: Set<number>, realPeople?: (ids: number[]) => Promise<{ human: Set<number> }>, lent?: (id: number) => Promise<boolean> }} at */
const rights = ({ q, admins, realPeople = async ids => ({ human: new Set(ids) }), lent = async () => false }) => {
  const FIELDS = `u.id, lower(${born.BORN('u')}) AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`;
  /** the entities placed under a list, in its order, each once whoever placed it there @param {number} list */
  const under = async list => (list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, FIELDS, UNDER('l')) : []).map(u => ({ ...u, id: N(u.id) })).filter((u, i, all) => all.findIndex(x => x.id === u.id) === i);
  /** who stands under these, or follows them: [{ link, at, id, by, how, space }] @param {number[]} ids */
  const below = async ids => (ids.length ? await mench.links(q, { entity_in: ids, entity_type: [INCLUDE, FOLLOW], entity_out: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.num, l.value', 'l.id') : []).map(l => ({ link: N(l.id), at: N(l.entity_in), id: N(l.entity_out), by: N(l.creator), ...howOf(l) }));
  const howOf = (/** @type {any} */ l) => { const how = HOW.of(l.value); return { how, space: how ? N(l.num) || 0 : 0 }; };
  // what stands under each of these and who placed it there, an app by the handle it was born with. `ours`: the site itself did, or whoever made this Mench
  const holding = async (/** @type {any[]} */ all) => {
    const rows = await below(all.map(a => a.id)), at = all.length ? await born.idsOf(q, ['apps', born.OWNER]) : {}, apps = new Map(all.length ? (await under(N(at.apps) || 0)).map(a => [a.id, a.born]) : []);
    return all.map(a => ({ ...a, under: rows.filter(r => r.at === a.id).map(r => ({ link: r.link, id: r.id, by: r.by, how: r.how, space: r.space, ours: r.by === MENCH || r.by === N(at[born.OWNER]), app: apps.get(r.id) || '' })) }));
  };
  // the key actions, and the superpowers, each with what stands under it. Read from memory (memory.js), and again when one of them changes
  const actions = () => made('the key actions', async () => holding(await under(N(await born.idOf(q, 'KeyActions').catch(() => 0)) || 0)));
  const powers = () => made('the superpowers', async () => holding((await under(N(await born.idOf(q, 'Superpowers').catch(() => 0)) || 0)).filter(p => p.born.startsWith('superpowerof'))));
  // what an administrator placed under one of them, which ends with their being one. And whether a superpower gives an action. (Ideation gives them all, and stands under none)
  // (`more`: whom else's word on a superpower counts, givers)
  const counts = (/** @type {any} */ a, /** @type {any} */ x, /** @type {Map<number, Set<number>> | null} */ more) => admins.has(x.by) || (!!more && x.id !== HUMANS && !!more.get(a.id)?.has(x.by));
  const placed = (/** @type {any} */ a, /** @type {Map<number, Set<number>> | null} */ more = null) => a.under.filter((/** @type {any} */ x) => !x.how && counts(a, x, more)), gives = (/** @type {any} */ p, /** @type {any} */ a) => p.born !== IDEATION && a.under.some(x => x.id === p.id && !x.how && (x.ours || admins.has(x.by)));
  /* Whom one was given to for less than everything: for one space, which whoever runs that space gives as well, or with a yes first. Nobody but people, one by one. What names a space that is none any more holds nowhere. `p`: the spaces as they stand */
  const lesser = (/** @type {any} */ a, /** @type {Map<number, Set<number>> | null} */ more = null, /** @type {any} */ p = spaces.held()) => (a.born === IDEATION ? [] : a.under.filter((/** @type {any} */ x) => x.how && x.id !== HUMANS && !x.app && (x.space ? p.byId.has(x.space) : x.how === 'first') && (counts(a, x, more) || (!!x.space && spaces.runners(p, x.space).has(x.by)))));
  /** whom an action was given to, by itself or with a superpower that gives it @param {any} a @param {any[]} all the superpowers @param {Map<number, Set<number>> | null} [more] */
  const takers = (a, all, more = null) => [a, ...all.filter(p => gives(p, a))].flatMap(x => placed(x, more)).filter(x => !x.app && !all.some(p => p.id === x.id));
  /* Whose word on a superpower counts besides an administrator's: that of whoever was given @MayGiveSuperpowers, on those they hold themselves, while both is so, but for Ideation and the ones that give this. Worked out from what the administrators gave
     on, so that two who gave one another something hold nothing by that alone. Map(superpower → Set(who)), or null while nobody but an administrator was given it */
  const givable = (/** @type {any[]} */ all, /** @type {any} */ act) => all.filter(p => p.born !== IDEATION && !gives(p, act));
  const givers = async () => {
    const all = await powers(), act = (await actions()).find(a => a.born === low(GIVES)), may$ = act ? takers(act, all).map(x => x.id).filter(id => !admins.has(id)) : []; if (!may$.length) return null;
    const some = givable(all, act), out = /** @type {Map<number, Set<number>>} */ (new Map(some.map(p => [p.id, new Set()])));
    for (let anew = true; anew;) { anew = false; for (const p of some) for (const { id } of placed(p, out)) { const by = /** @type {Set<number>} */ (out.get(p.id)); if (id !== HUMANS && !by.has(id) && (may$.includes(id) || may$.includes(HUMANS)) && !(await lent(id))) { by.add(id); anew = true; } } }
    return out;
  };
  const mayGive = async (/** @type {Me} */ me, /** @type {any} */ id) => mayAll(me) || (!!me && may(me, GIVES) && !!(await givers())?.get(N(id))?.has(N(me.id)));
  /* Does this member run a company that was started on a site which takes companies on, or that an administrator took on there (@CompaniesTakenOn)? And what whoever does may do there */
  const hosts = () => made('the sites that take companies on', async () => { const list = N((await born.idsOf(q, ['GenieHome'])).geniehome) || 0; return new Map((list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, `u.id, coalesce(nullif(u.name, ''), u.handle) AS name`, UNDER('l')) : []).map(r => [N(r.id), String(r.name)])); });
  const begun = async (/** @type {any} */ id) => {
    const sites = await hosts(); if (!sites.size) return false;
    const p = await spaces.now(), taken = await listed('CompaniesTakenOn'); return [...p.byId.values()].some(t => (sites.has(t.on) || taken.has(t.id)) && !t.up && !t.site && !t.archived && t.people.get(N(id)) === 'admin');
  };
  const company = () => listed('WhatACompanyMayDo');
  /** @param {number} id @param {number[]} [as] whom an action is given to that they may take: themselves, or everybody @param {Set<number>} [also] the actions they may take besides @returns {Promise<{ powers?: string[], opens?: string[], first?: string[], at?: Record<string, Record<string, string>> }>} */
  async function given(id, as = [N(id)], also = new Set()) {
    const more = await givers(), has = (/** @type {any} */ a) => placed(a, more).some((/** @type {any} */ x) => as.includes(x.id)), all = await powers(), acts = await actions(), holds = all.filter(p => p.born !== IDEATION && has(p)), had = acts.filter(a => has(a) || also.has(a.id) || holds.some(p => gives(p, a)));
    const now$ = [...all, ...acts].some(a => a.under.some((/** @type {any} */ x) => x.space && as.includes(x.id))) ? await spaces.now() : undefined, part = (/** @type {any} */ a) => lesser(a, more, now$).filter((/** @type {any} */ x) => as.includes(x.id)), some = all.some(p => part(p).length) || acts.some(a => part(a).length); if (!had.length && !holds.length && !some) return {};
    const only = await lent(id), mine = only ? had.filter(a => a.born === LENT) : had; if (only && !mine.length) return {};      // (lent: a made-up account that a link opens, apps/27238.link.js, keeps passwords and may do nothing else)
    const first = /** @type {string[]} */ ([]), at = /** @type {Record<string, Record<string, string>>} */ ({}), [there, can$] = some && !only ? await Promise.all([spacely$(), waits$()]) : [new Set(), new Set()];      // (only what Mench lists can be given for less: a page that shows something would show it without a yes)
    if (some && !only) for (const a of acts) if (!had.includes(a)) for (const x of [a, ...all.filter(p => gives(p, a))].flatMap(part).filter((/** @type {any} */ x) => (!x.space || there.has(a.id)) && (x.how !== 'first' || can$.has(a.id)))) if (!x.space) { if (!first.includes(a.born)) first.push(a.born); } else { const to = at[a.born] = at[a.born] || {}; if (to[x.space] !== 'one') to[x.space] = x.how; }
    // (an app that stands under one of them opens to whoever has it in any of these ways: what it takes there is asked again, of the space it is about, or waits for a yes)
    const whole$ = (/** @type {any} */ x, /** @type {Set<number>} */ of) => { const its = acts.includes(x) ? [x] : acts.filter(a => gives(x, a)); return its.length > 0 && its.every(a => of.has(a.id)); }, less = some && !only ? [...all, ...acts].filter(x => part(x).some((/** @type {any} */ y) => (!y.space || whole$(x, there)) && (y.how !== 'first' || whole$(x, can$)))) : [];
    return { powers: mine.map(a => a.born), opens: [...new Set([...mine, ...(only ? [] : [...holds, ...less])].flatMap(a => a.under.map(x => x.app)).filter(Boolean))], ...(first.length ? { first } : {}), ...(Object.keys(at).length ? { at } : {}) };
  }
  const of = async (/** @type {number} */ id) => given(id, [N(id), HUMANS], await begun(id) ? await company() : undefined);
  /** The superpowers a member holds, as everybody does or as they were given, with a yes first too: Map(its number → { all: everywhere, at: the spaces it holds in }). Ideation is not among them: it is every one of them @param {any} id @returns {Promise<Map<number, { all: boolean, at: number[] }>>} */
  const carried = async id => {
    const more = await givers(), p = await spaces.now(), out = new Map(), under = (/** @type {number} */ t) => [...p.byId.keys()].map(N).filter(x => lineOf(x).includes(t));
    for (const s of await powers()) { const its = s.born === IDEATION ? [] : [...placed(s, more), ...lesser(s, more, p)].filter(x => x.id === N(id) || x.id === HUMANS); if (its.length) out.set(s.id, { all: its.some(x => !x.space), at: [...new Set(its.flatMap(x => (x.space ? under(x.space) : [])))] }); }
    return out;
  };
  /** A key action and the superpowers that give it: whoever stands under one of these may take it. For what is limited to them, such as a report @param {string} action @returns {Promise<number[]>} */
  const ways = async action => { const all = await powers(), a = (await actions()).find(x => x.born === low(action)); return a ? [a.id, ...all.filter(p => gives(p, a)).map(p => p.id)] : []; };
  const everyone = async (/** @type {string} */ action) => { const all = await powers(); return (await actions()).some(a => a.born === low(action) && takers(a, all).some(x => x.id === HUMANS)); };
  /** @param {number} id @param {string} action */
  const can = async (id, action) => admins.has(N(id)) || lets(id, action) || ((await of(id)).powers || []).includes(low(action));
  /** @param {Me} me @param {string} action */
  const asks = async (me, action) => !!me && (may(me, action) || admins.has(N(me.id)) || (me.admin === undefined && await can(me.id, action)));
  /** @param {number} id @param {string} app */
  const canOpen = async (id, app) => admins.has(N(id)) || ((await of(id)).opens || []).includes(low(app));      // (whoever has it with a yes first opens it as well: what was let through opens nothing more)
  /** @param {string} action @param {any} [space] */
  const who = async (action, space = 0) => {
    const all = await powers(), more = await givers(), out = new Set(admins), there = space ? await spacely$() : new Set(), line = space ? lineOf(space) : [], now = /** @type {any} */ (once.getStore()); if (now && lets(now.id, action, space)) out.add(now.id);
    for (const a of await actions()) if (a.born === low(action)) for (const { id } of [...takers(a, all, more), ...(there.has(a.id) ? lent$(a, all, more).filter(x => line.includes(x.space)) : [])]) if (id !== HUMANS && (a.born === LENT || !(await lent(id)))) out.add(id);      // (by name: what everybody may take is asked with `everyone`)
    if (low(action) === 'mayruneveryspace') console.log('[probe] ' + Date.now() + ' who may run every one: ' + [...out].join(',') + ' under Project Running: ' + JSON.stringify(((all.find((/** @type {any} */ p) => p.born === 'superpowerofprojectrunning') || {}).under || []).map((/** @type {any} */ u) => u.id)));
    return [...out];
  };
  // whom an action was given to for one space and by themselves there, by itself or with a superpower that gives it; and the same of an action by its name, for whoever asks of every space (spaces.js)
  const lent$ = (/** @type {any} */ a, /** @type {any[]} */ all, /** @type {Map<number, Set<number>> | null} */ more, /** @type {any} */ p = undefined) => [a, ...all.filter(x => gives(x, a))].flatMap(x => lesser(x, more, p)).filter(x => x.space && x.how === 'one');
  const local = async (/** @type {string} */ action, /** @type {any} */ p = undefined) => { const all = await powers(), more = await givers(), there = await spacely$(); return (await actions()).filter(a => a.born === low(action) && there.has(a.id)).flatMap(a => lent$(a, all, more, p)).map(x => ({ who: x.id, space: x.space })); };      // (p: the spaces as they are being read, for who reads them: spaces.js)
  /* Everybody this action was given to, by itself or with a superpower that gives it, now or before, by an administrator or by whoever could give that superpower then: [{ who, from, to: the interactions that gave it and took it back, 0 where it stands }] */
  const turns = (/** @type {number[]} */ ids, /** @type {number[]} */ by) => made('who was given ' + ids + ' by ' + by + ', and when', async () => (await mench.interactions(q, { entity_in: ids, entity_type: [INCLUDE, FOLLOW], entity_creator: by, entity_out: mench.SOME, alone: true }, 'c.entity_in AS at, c.entity_creator AS by, c.entity_out AS who, c.value, c.id AS a, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS b'))
    .filter((/** @type {any} */ r) => !HOW.of(r.value)).map((/** @type {any} */ r) => ({ at: N(r.at), by: N(r.by), who: N(r.who), from: N(r.a), to: N(r.b) || 0 })), { of: ids, not: by });
  /* ...and for one space: by an administrator, by whoever ran that space as they gave it, or by whoever gives that superpower now. What was written there while they had it stands, as what whoever ran the space wrote does */
  const turnsIn = async (/** @type {number[]} */ ids) => {
    const rows = await made('who was given ' + ids + ' for one space, and when', async () => (await mench.interactions(q, { entity_in: ids, entity_type: [INCLUDE, FOLLOW], entity_out: mench.SOME, alone: true, value: HOW.all('one'), num: mench.SOME }, 'c.entity_in AS at, c.entity_creator AS by, c.entity_out AS who, c.num, c.id AS a, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS b'))
      .map((/** @type {any} */ r) => ({ power: N(r.at), by: N(r.by), who: N(r.who), at: N(r.num), from: N(r.a), to: N(r.b) || 0 })), { of: ids }), more = rows.length ? await givers() : null, ran = new Map(); for (const space of new Set(rows.map((/** @type {any} */ r) => r.at))) ran.set(space, await spaces.ran(space));
    return rows.filter((/** @type {any} */ r) => admins.has(r.by) || ran.get(r.at)(r.by, r.from) || !!more?.get(r.power)?.has(r.by)).map((/** @type {any} */ r) => ({ who: r.who, from: r.from, to: r.to, at: r.at }));
  };
  /* ...and for as long as something of theirs was carried out that somebody had said yes to (apps/10957.asks.js): from that yes to what became of it. One that never came to an end, as where the server stopped in between, is over after a while */
  const let$ = async (/** @type {number} */ id) => {
    const list = N((await born.idsOf(q, ['WaitsForAYesStands'])).waitsforayesstands) || 0, rows = list ? await made('what was carried out of ' + id + ' with a yes', async () => (await mench.links(q, { with: { p: 'intent_in', c: 'id' }, entity_type: LISTED, entity_out: list, entity_in: id }, 'l.id, l.intent_in AS ask, l.num, l.value, l.entity_creator AS by, p.entity_creator AS who, c.time', 'l.id'))
      .map((/** @type {any} */ r) => ({ id: N(r.id), ask: N(r.ask), at: N(r.num) || 0, how: STANDS.of(r.value), by: N(r.by), who: N(r.who), time: new Date(r.time).getTime() })), { of: [list, id] }) : [], out = /** @type {Span[]} */ ([]), ran = new Map();
    for (const r of rows) { if (r.how !== 'approved') continue; if (r.at && !ran.has(r.at)) ran.set(r.at, await spaces.ran(r.at)); if (!admins.has(r.by) && !(r.at && ran.get(r.at)(r.by, r.id))) continue;
      const end = rows.find((/** @type {any} */ x) => x.ask === r.ask && x.id > r.id), to = end ? end.id : Date.now() - r.time < TAKES.yes ? 0 : r.id; out.push({ who: r.who, from: r.id, to, once: true, ...(r.at ? { at: r.at } : {}) }); }
    return out;
  };
  // what two stretches share, of each of some with each of others
  const shared = (/** @type {any[]} */ some, /** @type {any[]} */ others) => some.flatMap(x => others.map(y => ({ ...x, from: Math.max(x.from, y.from), to: x.to && y.to ? Math.min(x.to, y.to) : x.to || y.to }))).filter(x => !x.to || x.to > x.from);
  /** @type {(action: string) => Promise<Span[]>} */
  const spans = async action => {
    const acts = await actions(), a = acts.find(x => x.born === low(action)), all = a ? await powers() : [], by = [...admins]; if (!a || !by.length) return [];
    if (!(await spacely$()).has(a.id)) return plainly(acts, a, all, by);
    const [whole, part, once] = await Promise.all([plainly(acts, a, all, by), turnsIn([a, ...all.filter(p => gives(p, a))].map(x => x.id)), let$(a.id)]); return [...whole, ...part, ...once];
  };
  const plainly = async (/** @type {any[]} */ acts, /** @type {any} */ a, /** @type {any[]} */ all, /** @type {number[]} */ by) => {
    const from = [a, ...all.filter(p => gives(p, a))], not = new Set([...all.map(p => p.id), ...from.flatMap(x => x.under.filter((/** @type {any} */ y) => y.app).map((/** @type {any} */ y) => y.id))]);
    const out = [...await turns(from.map(x => x.id), by)].filter(x => !not.has(x.who)), act = acts.find(x => x.born === low(GIVES)), some = act && a !== act ? givable(all, act).filter(p => from.includes(p)).map(p => p.id) : [], could = some.length ? (await spans(GIVES)).filter(x => !admins.has(x.who)) : [];
    // those of whoever could give it, for as long as they could and had it themselves: round by round, since each of these may have given it on
    const theirs = could.length ? (await turns(some, [...new Set(could.map(x => x.who))])).filter((/** @type {any} */ x) => x.who !== HUMANS && !not.has(x.who)) : [], key = (/** @type {any} */ x) => [x.at, x.who, x.from, x.to].join(), had = new Set(out.map(key));
    for (let anew = theirs.length > 0; anew;) { anew = false; for (const g of theirs) for (const x of shared(shared([g], could.filter(c => c.who === g.by)), out.filter(h => h.at === g.at && h.who === g.by))) if (!had.has(key(x))) { had.add(key(x)); out.push(x); anew = true; } }
    return out.map(({ who, from, to }) => ({ who, from, to }));
  };
  /* The key actions that hold within a space, those that can wait for a yes, and what whoever runs a company may do that was started on a site which takes them on: each a list on Mench, where an administrator's word counts, the site's own and that of whoever made this Mench. A superpower can be given for one space, or with a yes first, where that is so of every key action it gives */
  const listed = (/** @type {string} */ list) => made('the key actions of ' + list, async () => { const at = await born.idsOf(q, [list, born.OWNER]), id = N(at[low(list)]) || 0; return new Set(id ? (await mench.links(q, { entity_in: id, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, entity_creator: [MENCH, N(at[born.OWNER]) || MENCH, ...admins] }, 'l.entity_out')).map(x => N(x.entity_out)) : []); }), spacely$ = () => listed('HeldWithinSpaces'), waits$ = () => listed('CanWaitForAYes');
  const whole = async (/** @type {any} */ id, /** @type {Set<number>} */ of) => { const all = await powers(), p = all.find(x => x.id === N(id)), its = p ? (await actions()).filter(a => gives(p, a)) : (await actions()).filter(a => a.id === N(id)); return its.length > 0 && its.every(a => of.has(a.id)); };
  const spacely = async (/** @type {any} */ id) => whole(id, await spacely$()), waits = async (/** @type {any} */ id) => whole(id, await waits$());
  /** may they say yes to what somebody else does only with one? @param {Me} me @param {any} [space] */
  const yes = async (me, space = 0) => !!me && !me.viaKey && !me.viaLoop && (mayAll(me) || (!!space && (await spaces.of(me)).runs.has(N(space))));
  /** @param {Mench.Query} run @param {number} id @param {string[]} [lists] */
  const held = async (run, id, lists = []) => (await mench.entities(run, { id, if: `(${born.BORN('u')} LIKE 'superpowerof%' OR ${born.BORN('u')} = ANY(:lists) OR EXISTS (SELECT 1 FROM mench.active_links l JOIN mench.active_entities k ON k.id = l.entity_in WHERE l.entity_out = u.id AND l.entity_type = :include AND ${BETWEEN} AND ${born.BORN('k')} = ANY(:over)))`, given: { lists, include: INCLUDE, over: ['keyactions', ...OPEN] } }, '1')).length > 0;
  /** @param {Mench.Query} run @param {number} id */
  const kept = (run, id) => held(run, id, LISTS);
  /* What the app Superpowers shows: { powers: [{ …, all: it is Ideation, gives: the numbers of the key actions it gives }], actions: [{ …, from: the numbers of the superpowers that give it }] },
     each with its face, the apps it opens, and whom it was given to by itself (`people`: everybody first, where everybody was, `all`; `first`: with a yes first; `in`: for that space alone, which whoever opens it is told and nobody else).
     `begun`: whoever runs a company that was started on one of these sites, by their names, may take it too. `give`: this member may give it, for everything they do, and in a space they run where it says `one`; `waits`: it can be given with a yes first; `yours`: they may change how somebody has it, or take it back; `own`: how they have it themselves */
  async function list(/** @type {Me} */ me = null) {
    const all = await powers(), acts = await actions(), more = await givers(), each = [...all, ...acts], ideation = (/** @type {any} */ a) => a.born === IDEATION, p = await spaces.now(), how = await spaces.of(me), [within$, can$, company$, sites] = await Promise.all([spacely$(), waits$(), company(), hosts()]);
    const tells = (/** @type {any} */ x) => mayAll(me) || (!!me && x.id === N(me.id)) || !x.space || how.opens.has(x.space) || how.runs.has(x.space);
    const to = (/** @type {any} */ a) => [...(ideation(a) ? a.under.filter(x => x.id !== HUMANS) : placed(a, more)), ...lesser(a, more).filter(tells)].filter((/** @type {any} */ x) => !x.app && !all.some(p => p.id === x.id)), its = (/** @type {any} */ a) => (ideation(a) ? [] : a.under.filter(x => x.app));      // (what stands under Ideation besides is what is shut to everybody else)
    const { human } = await realPeople([...new Set(each.flatMap(to).map(x => x.id))]), faces = new Map((each.length ? await mench.entities(q, { id: [...human, HUMANS, ...each.flatMap(its).map(x => x.id)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
    const at = (/** @type {any} */ x) => { const t = x.space && p.byId.get(x.space); return t ? { handle: t.handle, name: t.name } : undefined; }, sorts = (/** @type {any} */ x) => [N(x.id !== HUMANS), N(!!x.space), N(x.how === 'first')].join('');
    const who = (/** @type {any} */ a) => to(a).filter((x, i, l) => faces.has(x.id) && (x.id === HUMANS || human.has(x.id)) && l.findIndex(y => y.id === x.id && y.space === x.space && (y.how !== 'first' || x.how === 'first')) === i).sort((x, y) => sorts(x).localeCompare(sorts(y)))
      .map(x => ({ ...faces.get(x.id), link: String(x.link), all: x.id === HUMANS || undefined, first: x.how === 'first' || undefined, in: at(x), mine: (!!me && x.by === N(me.id)) || undefined, yours: (!!x.how && (mayAll(me) || (!!me && x.by === N(me.id)) || (!!x.space && how.runs.has(x.space)))) || undefined }));
    const gave = new Map(all.map(p => [p.id, acts.filter(a => gives(p, a)).map(a => a.id)])), whole$ = (/** @type {any} */ a, /** @type {Set<number>} */ of) => { const its = gave.get(a.id) || [a.id]; return its.length > 0 && its.every(id => of.has(id)); }, heads = how.runs.size > 0;
    const face = (/** @type {any} */ a) => { const people = who(a), own = me ? people.filter(x => x.all || faces.get(N(me.id))?.handle === x.handle) : [];
      return { id: a.id, born: a.born, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about).split('\n')[0], people, begun: (whole$(a, company$) && [...sites.values()].join(', ')) || undefined, apps: its(a).map(x => faces.get(x.id)).filter(Boolean), one: whole$(a, within$) || undefined, waits: whole$(a, can$) || undefined, own: own.some(x => !x.in && !x.first) ? 'one' : own.length ? 'first' : undefined }; };
    const free = new Set(); for (const p of all) if (me && !ideation(p) && await mayGive(me, p.id)) free.add(p.id);
    return { powers: all.map(p => ({ ...face(p), all: ideation(p) || undefined, give: free.has(p.id) || undefined, heads: (heads && !ideation(p) && whole$(p, within$)) || undefined, gives: gave.get(p.id) })), actions: acts.map(a => ({ ...face(a), from: all.filter(p => gives(p, a)).map(p => p.id) })) };
  }
  stands = { spans, who, can };
  return { may, mayAll, needs, opens, refused, no, noKey, shut, shutApp, shutPower, isNo, looking, letting, theirs, given, of, carried, ways, everyone, can, asks, canOpen, who, local, held, kept, mayGive, spacely, waits, yes, list, actions, powers, spans };
};
/** In a test of another file: whom these key actions were given to, { mayapproveexpenses: [{ who, from, to: the interactions that gave it and took it back, at: the one space it was given for }] }; nobody anything, where it is left out @param {Record<string, Span[]>} [all] */
const stub = all => { stands = all ? { spans: async a => all[low(a)] || [], who: async (a, space = 0) => (all[low(a)] || []).filter(x => !x.to && (!x.at || (!!space && lineOf(space).includes(N(x.at))))).map(x => N(x.who)), can: async (id, a) => (all[low(a)] || []).some(x => !x.to && !x.at && N(x.who) === N(id)) } : null; };
module.exports = Object.assign(rights, { HOW, STANDS, IDEATION, may, mayAll, needs, opens, within, inside, through, holds, wrote, byThen, among, refused, no, noKey, shut, shutApp, shutPower, looking, letting, somewhere, stance, isNo, theirs, stub });
