// @ts-check
// https://mench.com/@7883095 Key Actions
// Rights: who may take a key action of the site, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* What only some members may do is a key action: an entity under @KeyActions, such as @MayMergeEntities. Whoever an administrator placed under one may
   take it. So may whoever they placed under a superpower that gives it: a superpower (an entity under @Superpowers, born SuperpowerOf…) is for one thing,
   such as changing one's own left menu, and stands under each key action it gives. And whoever holds the superpower of Ideation (an administrator) may take
   every one of them. A link that anybody else wrote gives nothing, so nobody gives a right to themselves, and only an administrator changes who stands under
   an action or a superpower (kept). An app that only some may open (one under a superpower) is opened by whoever holds that one, and by the action it
   stands under as well.

     may(me, action)    may they? `me` as their session says them: `powers` are the actions they were given. Never through a key, an agent or a loop,
                        which do what their own member's rights say, one by one. The action is named by the handle it was born with
     needs(me, action)  the same, or a refusal: refused(), which every such gate says. theirs() is what is said of who was given what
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
     kept(run, id)      or the list of either, or @PrivateValues, the list of what is shown to nobody else, or a list that says whom a thing of the site is open to
                        (apps/10957.js), or @WhatAllMayDoOnANewMench (apps/5705313.first.js): who stands there is an administrator's to say
     actions()          the key actions, in their order, each with what stands under it, and powers(), the superpowers
     list()             the superpowers and the key actions, each with who has it: the app Superpowers (apps/10957.js) */
const mench = require('./interactions');
const Sx = require('./say');
const born = require('./born'), { made } = require('./memory'), { UNDER } = require('./listorder');
const { INCLUDE, FOLLOW, HUMANS, MENCH } = require('./ids');
const N = Number, LENT = 'maykeeppasswords', IDEATION = 'superpowerofideation', OPEN = ['opentoeveryone', 'opentomembers', 'opentomembershere', 'opentopeople'], LISTS = ['superpowers', 'keyactions', 'privatevalues', 'whatallmaydoonanewmench', ...OPEN];
const low = (/** @type {string} */ h) => String(h || '').toLowerCase(), BETWEEN = 'l.intent_in IS NULL AND l.intent_out IS NULL';

/** @typedef {{ id: number, admin?: boolean, viaKey?: any, viaLoop?: any, powers?: string[], opens?: string[] } | null | undefined} Me */
/** @param {Me} me @param {string} action */
const may = (me, action) => !!me && (mayAll(me) || (!me.viaKey && !me.viaLoop && !!me.powers && me.powers.includes(low(action))));
/** @param {Me} me */
const mayAll = me => !!me && me.admin === true;
/** @param {Me} me @param {string} app */
const opens = (me, app) => !!me && (mayAll(me) || (!me.viaKey && !me.viaLoop && !!me.opens && me.opens.includes(low(app))));
const refused = () => Sx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are"), theirs = () => Sx('SayWhoHoldsASuperpowerOrMayTakeAKeyActionIsAnAd7zhd', "Who holds {a superpower} or may take a key action is {an administrator}'s to say");
/** @param {Me} me @param {string} action */
const needs = (me, action) => { if (!may(me, action)) throw new (require('./publish').Refuse)(refused()); };

/** @param {{ q: Mench.Query, admins: Set<number>, realPeople?: (ids: number[]) => Promise<{ human: Set<number> }>, lent?: (id: number) => Promise<boolean> }} at */
const rights = ({ q, admins, realPeople = async ids => ({ human: new Set(ids) }), lent = async () => false }) => {
  const FIELDS = `u.id, lower(${born.BORN('u')}) AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about`;
  /** the entities placed under a list, in its order @param {number} list */
  const under = async list => (list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, FIELDS, UNDER('l')) : []).map(u => ({ ...u, id: N(u.id) }));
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
  const placed = (/** @type {any} */ a) => a.under.filter(x => admins.has(x.by)), gives = (/** @type {any} */ p, /** @type {any} */ a) => p.born !== IDEATION && a.under.some(x => x.id === p.id && (x.ours || admins.has(x.by)));
  /** whom an action was given to, by itself or with a superpower that gives it @param {any} a @param {any[]} all the superpowers */
  const takers = (a, all) => [a, ...all.filter(p => gives(p, a))].flatMap(placed).filter(x => !x.app && !all.some(p => p.id === x.id));
  /** @param {number} id @param {number[]} [as] whom an action is given to that they may take: themselves, or everybody @returns {Promise<{ powers?: string[], opens?: string[] }>} */
  async function given(id, as = [N(id)]) {
    const has = (/** @type {any} */ a) => placed(a).some(x => as.includes(x.id)), holds = (await powers()).filter(p => p.born !== IDEATION && has(p)), had = (await actions()).filter(a => has(a) || holds.some(p => gives(p, a))); if (!had.length && !holds.length) return {};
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
    const all = await powers(), out = new Set(admins);
    for (const a of await actions()) if (a.born === low(action)) for (const { id } of takers(a, all)) if (id !== HUMANS && (a.born === LENT || !(await lent(id)))) out.add(id);      // (by name: what everybody may take is asked with `everyone`)
    return [...out];
  };
  /** @param {Mench.Query} run @param {number} id @param {string[]} [lists] */
  const held = async (run, id, lists = []) => (await mench.entities(run, { id, if: `(${born.BORN('u')} LIKE 'superpowerof%' OR ${born.BORN('u')} = ANY(:lists) OR EXISTS (SELECT 1 FROM mench.active_links l JOIN mench.active_entities k ON k.id = l.entity_in WHERE l.entity_out = u.id AND l.entity_type = :include AND ${BETWEEN} AND ${born.BORN('k')} = ANY(:over)))`, given: { lists, include: INCLUDE, over: ['keyactions', ...OPEN] } }, '1')).length > 0;
  /** @param {Mench.Query} run @param {number} id */
  const kept = (run, id) => held(run, id, LISTS);
  /* What the app Superpowers shows: { powers: [{ …, all: it is Ideation, gives: the numbers of the key actions it gives }], actions: [{ …, from: the numbers of the superpowers that give it }] },
     each with its face, the apps it opens, and whom it was given to by itself (`people`: everybody first, where everybody was, `all`) */
  async function list() {
    const all = await powers(), acts = await actions(), each = [...all, ...acts], ideation = (/** @type {any} */ a) => a.born === IDEATION;
    const to = (/** @type {any} */ a) => (ideation(a) ? a.under.filter(x => x.id !== HUMANS) : placed(a)).filter(x => !x.app && !all.some(p => p.id === x.id)), its = (/** @type {any} */ a) => (ideation(a) ? [] : a.under.filter(x => x.app));      // (what stands under Ideation besides is what is shut to everybody else)
    const { human } = await realPeople([...new Set(each.flatMap(to).map(x => x.id))]), faces = new Map((each.length ? await mench.entities(q, { id: [...human, HUMANS, ...each.flatMap(its).map(x => x.id)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
    const who = (/** @type {any} */ a) => to(a).filter((x, i, l) => faces.has(x.id) && (x.id === HUMANS || human.has(x.id)) && l.findIndex(y => y.id === x.id) === i).sort((x, y) => N(y.id === HUMANS) - N(x.id === HUMANS)).map(x => ({ ...faces.get(x.id), link: String(x.link), all: x.id === HUMANS || undefined }));
    const face = (/** @type {any} */ a) => ({ id: a.id, handle: a.handle, name: a.name, cover: a.cover, about: String(a.about).split('\n')[0], people: who(a), apps: its(a).map(x => faces.get(x.id)).filter(Boolean) });
    return { powers: all.map(p => ({ ...face(p), all: ideation(p) || undefined, gives: acts.filter(a => gives(p, a)).map(a => a.id) })), actions: acts.map(a => ({ ...face(a), from: all.filter(p => gives(p, a)).map(p => p.id) })) };
  }
  return { may, mayAll, needs, opens, refused, theirs, given, of, everyone, can, asks, canOpen, who, held, kept, list, actions, powers };
};
module.exports = Object.assign(rights, { may, mayAll, needs, opens, refused, theirs });
