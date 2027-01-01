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

     may(me, action)    may they? `me` as their session says them: `powers` are the actions they were given. Never through a key, an agent or a loop,
                        which do what their own member's rights say, one by one. The action is named by the handle it was born with
     needs(me, action)  the same, or a refusal: refused(), which every such gate says; no(name), where whoever runs that space may too, and noKey(), where whoever made the connection may. theirs() is what is said of who was given what
     opens(me, app)     may they open this app, one that is under a superpower? By the handle it was born with
     of(id)             what a member may take, for their session: { powers, opens }. What they were given, and what everybody is who has an account: an
                        administrator placed @ActiveHumans under the action or the superpower, the list that holds them all
     given(id)          the same, but for what everybody may take: what sets them apart from the others
     everyone(action)   may whoever signs up take it?
     can(id, action)    may(...) of a member by their number, where there is no session: a loop's writer
     asks(me, action)   may(...) where the server does something in a member's name and knows them by their number alone, or an administrator's own
                        key asks: `me` with no `admin` said is asked of Mench
     canOpen(id, app)   opens(...) of a member by their number
     mayAll(me)         may they take every one: an administrator. Asked only where a key action would let somebody take more than they were given
                        (who stands under a superpower or an action, a loop somebody else wrote, signing in as who was given one), and nowhere else
     who(action)        the numbers of everybody who may take it
     held(run, id)      is this entity a superpower or a key action, or one that says whom a thing of the site is open to?
     within(me, action, place)    may they take it in a space: whoever runs it, and whoever was given it among those who open it. `place`: how they stand there, { runs, opens }
     inside(me, action, how, id)  the same of a space by its number, where `how` is how they stand in all of them (spaces.js, of)
     through(me, action, conn, how)   the same with what a connection brings in, { creator, spaces }: whoever made it, whoever runs a space it is shared with, and whoever was given it in one of those
     holds(me, action)            was it given to this member, whoever acts for them now? For what everybody with an account did once, and an agent, a loop or a key of theirs did for them: each of these still does it for whoever may, and for nobody else.
     wrote(link, action, by)      SQL: whoever wrote this link could take the action in the space as they wrote it: one of `by`, who runs it, or somebody it was given to by then. So what they said there stands after the
                                  action was taken back, as what an administrator wrote does once they have left (spaces.js, ran)
     byThen(action)               the same as a question to ask of many: (who, the number of what they wrote) → could they?
     among(action, ids)           those of these members it was given to: whom to tell that something waits for a yes
     mayGive(me, id)    may they give this superpower to a member: an administrator any of them, and whoever was given @MayGiveSuperpowers one they hold, but for Ideation and the ones that give this
     kept(run, id)      or the list of either, or @PrivateValues, the list of what is shown to nobody else, or a list that says whom a thing of the site is open to
                        (apps/10957.js), or @WhatAllMayDoOnANewMench (apps/5705313.first.js): who stands there is an administrator's to say
     actions()          the key actions, in their order, each with what stands under it, and powers(), the superpowers
     list(me)           the superpowers and the key actions, each with who has it: the app Superpowers (apps/10957.js). `give`: one this member may give, `mine`: somebody they gave it to */
const mench = require('./interactions');
const Sx = require('./say');
const born = require('./born'), { made } = require('./memory'), { UNDER } = require('./listorder');
const { INCLUDE, FOLLOW, HUMANS, MENCH } = require('./ids');
const N = Number, LENT = 'maykeeppasswords', GIVES = 'MayGiveSuperpowers', IDEATION = 'superpowerofideation', OPEN = ['opentoeveryone', 'opentomembers', 'opentomembershere', 'opentopeople'], LISTS = ['superpowers', 'keyactions', 'privatevalues', 'whatallmaydoonanewmench', ...OPEN];
const low = (/** @type {string} */ h) => String(h || '').toLowerCase(), BETWEEN = 'l.intent_in IS NULL AND l.intent_out IS NULL';

/** @typedef {{ id: number, admin?: boolean, viaKey?: any, viaLoop?: any, powers?: string[], opens?: string[] } | null | undefined} Me */
/** @param {Me} me @param {string} action */
const may = (me, action) => !!me && (mayAll(me) || (!me.viaKey && !me.viaLoop && !!me.powers && me.powers.includes(low(action))));
/** @param {Me} me */
const mayAll = me => !!me && me.admin === true;
/** @param {Me} me @param {string} app */
const opens = (me, app) => !!me && (mayAll(me) || (!me.viaKey && !me.viaLoop && !!me.opens && me.opens.includes(low(app))));
/** @param {Me} me @param {string} action @param {{ runs?: any, opens?: any } | null | undefined} place */
const within = (me, action, place) => !!place && (!!place.runs || (!!place.opens && may(me, action)));
/** @param {Me} me @param {string} action @param {{ runs: Set<number>, opens: Set<number> }} how @param {any} id */
const inside = (me, action, how, id) => within(me, action, { runs: how.runs.has(N(id)), opens: how.opens.has(N(id)) });
/** @param {Me} me @param {string} action @param {{ creator?: any, own?: boolean, spaces?: any[] } | null | undefined} conn @param {{ boss?: boolean, runs: Set<number>, opens: Set<number> }} how */
const through = (me, action, conn, how) => !!me && !!conn && (!!conn.own || N(conn.creator) === N(me.id) || !!how.boss || (conn.spaces || []).some(w => inside(me, action, how, w)));
/* What an app asks of somebody who is not the one asking: whether they could do this when they wrote what stands there. Said by the rights of this server, once it has started (spans, below); before that, and in the test of an
   app, nobody was given anything */
/** @type {{ spans: (action: string) => Promise<{ who: number, from: number, to: number }[]>, who: (action: string) => Promise<number[]>, can: (id: number, action: string) => Promise<boolean> } | null} */ let stands = null;
const spansOf = async (/** @type {string} */ action) => (stands ? stands.spans(action) : []), ids$ = (/** @type {Iterable<any>} */ list) => `'{${[...list].map(N).filter(Boolean).join(',')}}'::bigint[]`;
/** @param {string} l @param {string} action @param {Iterable<any>} by @param {string} [at] the column that says when: an intent's is its `version`, so that a change counts as of its own day */
const wrote = async (l, action, by, at = l + '.id') => { const was = await spansOf(action), runs = `${l}.entity_creator = ANY(${ids$(by)})`;
  return !was.length ? runs : `(${runs} OR EXISTS (SELECT 1 FROM (VALUES ${was.map(x => `(${N(x.who)}::bigint, ${N(x.from)}::bigint, ${N(x.to)}::bigint)`).join(', ')}) gv(who, a, b) WHERE gv.who IN (${l}.entity_creator, ${HUMANS}) AND ${at} > gv.a AND (gv.b = 0 OR ${at} < gv.b)))`; };
/** @param {string} action @returns {Promise<(who: any, at: any) => boolean>} */
const byThen = async action => { const was = await spansOf(action); return (who, at) => was.some(x => (x.who === N(who) || x.who === HUMANS) && N(at) > x.from && (!x.to || N(at) < x.to)); };
/** @param {string} action @param {Iterable<number>} ids @returns {Promise<number[]>} */
const among = async (action, ids) => { const all = stands ? await stands.who(action) : []; return [...ids].filter(id => all.includes(N(id))); };
const refused = () => Sx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are"), no = (/** @type {string} */ name) => Sx('SayOnlyWhoeverRunsDoesThatAndMembersWhoWereGive9mqy', "Only whoever runs {} does that, and {members} who were given it. {Superpowers} says who they are", name),
  noKey = () => Sx('SayOnlyWhoeverMadeTheConnectionOrRunsASpaceItIs7cmn', "Only whoever made the {connection} or runs {a space} it is shared with does that, and {members} who were given it. {Superpowers} says who they are"), theirs = () => Sx('SayWhoHoldsASuperpowerOrMayTakeAKeyActionIsAnAd5ldt', "Who holds {a superpower} or may take a key action is {an administrator}'s to say. {Members} who were given that give the {superpowers} they hold themselves");
/** @param {Me} me @param {string} action @returns {Promise<boolean>} */
const holds = async (me, action) => !!me && (may(me, action) || (!!stands && await stands.can(N(me.id), action)));
/** @param {Me} me @param {string} action */
const needs = (me, action) => { if (!may(me, action)) throw new (require('./publish').Refuse)(refused()); };

/** @param {{ q: Mench.Query, admins: Set<number>, realPeople?: (ids: number[]) => Promise<{ human: Set<number> }>, lent?: (id: number) => Promise<boolean> }} at */
const rights = ({ q, admins, realPeople = async ids => ({ human: new Set(ids) }), lent = async () => false }) => {
  const FIELDS = `u.id, lower(${born.BORN('u')}) AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`;
  /** the entities placed under a list, in its order, each once whoever placed it there @param {number} list */
  const under = async list => (list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, FIELDS, UNDER('l')) : []).map(u => ({ ...u, id: N(u.id) })).filter((u, i, all) => all.findIndex(x => x.id === u.id) === i);
  /** who stands under these, or follows them: [{ link, at, id, by }] @param {number[]} ids */
  const below = async ids => (ids.length ? await mench.links(q, { entity_in: ids, entity_type: [INCLUDE, FOLLOW], entity_out: mench.SOME, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator', 'l.id') : []).map(l => ({ link: N(l.id), at: N(l.entity_in), id: N(l.entity_out), by: N(l.creator) }));
  // what stands under each of these and who placed it there, an app by the handle it was born with. `ours`: the site itself did, or whoever made this Mench
  const holding = async (/** @type {any[]} */ all) => {
    const rows = await below(all.map(a => a.id)), at = all.length ? await born.idsOf(q, ['apps', born.OWNER]) : {}, apps = new Map(all.length ? (await under(N(at.apps) || 0)).map(a => [a.id, a.born]) : []);
    return all.map(a => ({ ...a, under: rows.filter(r => r.at === a.id).map(r => ({ link: r.link, id: r.id, by: r.by, ours: r.by === MENCH || r.by === N(at[born.OWNER]), app: apps.get(r.id) || '' })) }));
  };
  // the key actions, and the superpowers, each with what stands under it. Read from memory (memory.js), and again when one of them changes
  const actions = () => made('the key actions', async () => holding(await under(N(await born.idOf(q, 'KeyActions').catch(() => 0)) || 0)));
  const powers = () => made('the superpowers', async () => holding((await under(N(await born.idOf(q, 'Superpowers').catch(() => 0)) || 0)).filter(p => p.born.startsWith('superpowerof'))));
  // what an administrator placed under one of them, which ends with their being one. And whether a superpower gives an action. (Ideation gives them all, and stands under none)
  // (`more`: whom else's word on a superpower counts, givers)
  const placed = (/** @type {any} */ a, /** @type {Map<number, Set<number>> | null} */ more = null) => a.under.filter((/** @type {any} */ x) => admins.has(x.by) || (!!more && x.id !== HUMANS && !!more.get(a.id)?.has(x.by))), gives = (/** @type {any} */ p, /** @type {any} */ a) => p.born !== IDEATION && a.under.some(x => x.id === p.id && (x.ours || admins.has(x.by)));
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
  /** @param {number} id @param {number[]} [as] whom an action is given to that they may take: themselves, or everybody @returns {Promise<{ powers?: string[], opens?: string[] }>} */
  async function given(id, as = [N(id)]) {
    const more = await givers(), has = (/** @type {any} */ a) => placed(a, more).some((/** @type {any} */ x) => as.includes(x.id)), holds = (await powers()).filter(p => p.born !== IDEATION && has(p)), had = (await actions()).filter(a => has(a) || holds.some(p => gives(p, a))); if (!had.length && !holds.length) return {};
    const only = await lent(id), mine = only ? had.filter(a => a.born === LENT) : had; if (only && !mine.length) return {};      // (lent: a made-up account that a link opens, apps/27238.link.js, keeps passwords and may do nothing else)
    return { powers: mine.map(a => a.born), opens: [...new Set([...mine, ...(only ? [] : holds)].flatMap(a => a.under.map(x => x.app)).filter(Boolean))] };
  }
  const of = (/** @type {number} */ id) => given(id, [N(id), HUMANS]);
  const everyone = async (/** @type {string} */ action) => { const all = await powers(); return (await actions()).some(a => a.born === low(action) && takers(a, all).some(x => x.id === HUMANS)); };
  /** @param {number} id @param {string} action */
  const can = async (id, action) => admins.has(N(id)) || ((await of(id)).powers || []).includes(low(action));
  /** @param {Me} me @param {string} action */
  const asks = async (me, action) => !!me && (may(me, action) || admins.has(N(me.id)) || (me.admin === undefined && await can(me.id, action)));
  /** @param {number} id @param {string} app */
  const canOpen = async (id, app) => admins.has(N(id)) || ((await of(id)).opens || []).includes(low(app));
  /** @param {string} action */
  const who = async action => {
    const all = await powers(), more = await givers(), out = new Set(admins);
    for (const a of await actions()) if (a.born === low(action)) for (const { id } of takers(a, all, more)) if (id !== HUMANS && (a.born === LENT || !(await lent(id)))) out.add(id);      // (by name: what everybody may take is asked with `everyone`)
    return [...out];
  };
  /* Everybody this action was given to, by itself or with a superpower that gives it, now or before, by an administrator or by whoever could give that superpower then: [{ who, from, to: the interactions that gave it and took it back, 0 where it stands }] */
  const turns = (/** @type {number[]} */ ids, /** @type {number[]} */ by) => made('who was given ' + ids + ' by ' + by + ', and when', async () => (await mench.interactions(q, { entity_in: ids, entity_type: [INCLUDE, FOLLOW], entity_creator: by, entity_out: mench.SOME, alone: true }, 'c.entity_in AS at, c.entity_creator AS by, c.entity_out AS who, c.id AS a, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS b'))
    .map((/** @type {any} */ r) => ({ at: N(r.at), by: N(r.by), who: N(r.who), from: N(r.a), to: N(r.b) || 0 })), { of: ids, not: by });
  // what two stretches share, of each of some with each of others
  const shared = (/** @type {any[]} */ some, /** @type {any[]} */ others) => some.flatMap(x => others.map(y => ({ ...x, from: Math.max(x.from, y.from), to: x.to && y.to ? Math.min(x.to, y.to) : x.to || y.to }))).filter(x => !x.to || x.to > x.from);
  /** @type {(action: string) => Promise<{ who: number, from: number, to: number }[]>} */
  const spans = async action => {
    const acts = await actions(), a = acts.find(x => x.born === low(action)), all = a ? await powers() : [], by = [...admins]; if (!a || !by.length) return [];
    const from = [a, ...all.filter(p => gives(p, a))], not = new Set([...all.map(p => p.id), ...from.flatMap(x => x.under.filter((/** @type {any} */ y) => y.app).map((/** @type {any} */ y) => y.id))]);
    const out = [...await turns(from.map(x => x.id), by)].filter(x => !not.has(x.who)), act = acts.find(x => x.born === low(GIVES)), some = act && a !== act ? givable(all, act).filter(p => from.includes(p)).map(p => p.id) : [], could = some.length ? (await spans(GIVES)).filter(x => !admins.has(x.who)) : [];
    // those of whoever could give it, for as long as they could and had it themselves: round by round, since each of these may have given it on
    const theirs = could.length ? (await turns(some, [...new Set(could.map(x => x.who))])).filter((/** @type {any} */ x) => x.who !== HUMANS && !not.has(x.who)) : [], key = (/** @type {any} */ x) => [x.at, x.who, x.from, x.to].join(), had = new Set(out.map(key));
    for (let anew = theirs.length > 0; anew;) { anew = false; for (const g of theirs) for (const x of shared(shared([g], could.filter(c => c.who === g.by)), out.filter(h => h.at === g.at && h.who === g.by))) if (!had.has(key(x))) { had.add(key(x)); out.push(x); anew = true; } }
    return out.map(({ who, from, to }) => ({ who, from, to }));
  };
  /** @param {Mench.Query} run @param {number} id @param {string[]} [lists] */
  const held = async (run, id, lists = []) => (await mench.entities(run, { id, if: `(${born.BORN('u')} LIKE 'superpowerof%' OR ${born.BORN('u')} = ANY(:lists) OR EXISTS (SELECT 1 FROM mench.active_links l JOIN mench.active_entities k ON k.id = l.entity_in WHERE l.entity_out = u.id AND l.entity_type = :include AND ${BETWEEN} AND ${born.BORN('k')} = ANY(:over)))`, given: { lists, include: INCLUDE, over: ['keyactions', ...OPEN] } }, '1')).length > 0;
  /** @param {Mench.Query} run @param {number} id */
  const kept = (run, id) => held(run, id, LISTS);
  /* What the app Superpowers shows: { powers: [{ …, all: it is Ideation, gives: the numbers of the key actions it gives }], actions: [{ …, from: the numbers of the superpowers that give it }] },
     each with its face, the apps it opens, and whom it was given to by itself (`people`: everybody first, where everybody was, `all`) */
  async function list(/** @type {Me} */ me = null) {
    const all = await powers(), acts = await actions(), more = await givers(), each = [...all, ...acts], ideation = (/** @type {any} */ a) => a.born === IDEATION;
    const to = (/** @type {any} */ a) => (ideation(a) ? a.under.filter(x => x.id !== HUMANS) : placed(a, more)).filter((/** @type {any} */ x) => !x.app && !all.some(p => p.id === x.id)), its = (/** @type {any} */ a) => (ideation(a) ? [] : a.under.filter(x => x.app));      // (what stands under Ideation besides is what is shut to everybody else)
    const { human } = await realPeople([...new Set(each.flatMap(to).map(x => x.id))]), faces = new Map((each.length ? await mench.entities(q, { id: [...human, HUMANS, ...each.flatMap(its).map(x => x.id)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
    const who = (/** @type {any} */ a) => to(a).filter((x, i, l) => faces.has(x.id) && (x.id === HUMANS || human.has(x.id)) && l.findIndex(y => y.id === x.id) === i).sort((x, y) => N(y.id === HUMANS) - N(x.id === HUMANS)).map(x => ({ ...faces.get(x.id), link: String(x.link), all: x.id === HUMANS || undefined, mine: (!!me && x.by === N(me.id)) || undefined }));
    const face = (/** @type {any} */ a) => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about).split('\n')[0], people: who(a), apps: its(a).map(x => faces.get(x.id)).filter(Boolean) });
    const free = new Set(); for (const p of all) if (me && !ideation(p) && await mayGive(me, p.id)) free.add(p.id);
    return { powers: all.map(p => ({ ...face(p), all: ideation(p) || undefined, give: free.has(p.id) || undefined, gives: acts.filter(a => gives(p, a)).map(a => a.id) })), actions: acts.map(a => ({ ...face(a), from: all.filter(p => gives(p, a)).map(p => p.id) })) };
  }
  stands = { spans, who, can };
  return { may, mayAll, needs, opens, refused, no, noKey, theirs, given, of, everyone, can, asks, canOpen, who, held, kept, mayGive, list, actions, powers, spans };
};
/** In a test of another file: whom these key actions were given to, { mayapproveexpenses: [{ who, from, to: the interactions that gave it and took it back }] }; nobody anything, where it is left out @param {Record<string, { who: number, from: number, to: number }[]>} [all] */
const stub = all => { stands = all ? { spans: async a => all[low(a)] || [], who: async a => (all[low(a)] || []).filter(x => !x.to).map(x => N(x.who)), can: async (id, a) => (all[low(a)] || []).some(x => !x.to && N(x.who) === N(id)) } : null; };
module.exports = Object.assign(rights, { may, mayAll, needs, opens, within, inside, through, holds, wrote, byThen, among, refused, no, noKey, theirs, stub });
