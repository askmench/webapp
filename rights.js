// @ts-check
// https://mench.com/@7883095 Key Actions
// Rights: who may take a key action of the site, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* What only some members may do is a key action: an entity under @KeyActions, such as @MayMergeEntities. Whoever an administrator placed under one may
   take it, and whoever holds the superpower of Ideation (an administrator) may take every one of them. A link that anybody else wrote gives nothing, so
   nobody gives a right to themselves, and only an administrator changes who stands under an action or a superpower (kept). An app that only
   some may open (one under a superpower) is opened by the action it stands under as well.

     may(me, action)    may they? `me` as their session says them: `powers` are the actions they were given. Never through a key, an agent or a loop,
                        which do what their own member's rights say, one by one. The action is named by the handle it was born with
     needs(me, action)  the same, or a refusal: refused(), which every such gate says. theirs() is what is said of who was given what
     opens(me, app)     may they open this app, one that is under a superpower? By the handle it was born with
     of(id)             what a member may take, for their session: { powers, opens }. What they were given, and what everybody is who has an account: an
                        administrator placed @ActiveHumans under the action, the list that holds them all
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
                        (apps/10957.js): who stands there is an administrator's to say
     actions()          the key actions, in their order, each with what stands under it
     list()             the superpowers and the key actions, each with who has it: the app Superpowers (apps/10957.js) */
const mench = require('./interactions');
const Sx = require('./say');
const born = require('./born'), { made } = require('./memory'), { UNDER } = require('./listorder');
const { INCLUDE, FOLLOW, HUMANS } = require('./ids');
const N = Number, LENT = 'maykeeppasswords', IDEATION = 'superpowerofideation', OPEN = ['opentoeveryone', 'opentomembers', 'opentomembershere', 'opentopeople'], LISTS = ['superpowers', 'keyactions', 'privatevalues', ...OPEN];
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
  // the key actions, each with what stands under it and who placed it there. Read from memory (memory.js), and again when one of them changes
  const actions = () => made('the key actions', async () => {
    const all = await under(N(await born.idOf(q, 'KeyActions').catch(() => 0)) || 0), rows = await below(all.map(a => a.id)), apps = new Map(all.length ? (await under(N(await born.idOf(q, 'apps').catch(() => 0)) || 0)).map(a => [a.id, a.born]) : []);
    return all.map(a => ({ ...a, under: rows.filter(r => r.at === a.id).map(r => ({ link: r.link, id: r.id, by: r.by, app: apps.get(r.id) || '' })) }));
  });
  /** @param {number} id @param {number[]} [as] whom an action is given to that they may take: themselves, or everybody @returns {Promise<{ powers?: string[], opens?: string[] }>} */
  async function given(id, as = [N(id)]) {
    const all = (await actions()).filter(a => a.under.some(x => as.includes(x.id) && admins.has(x.by))), mine = all.length && await lent(id) ? all.filter(a => a.born === LENT) : all; if (!mine.length) return {};      // (lent: a made-up account that a link opens, apps/27238.link.js, keeps passwords and may do nothing else)
    return { powers: mine.map(a => a.born), opens: [...new Set(mine.flatMap(a => a.under.map(x => x.app)).filter(Boolean))] };
  }
  const of = (/** @type {number} */ id) => given(id, [N(id), HUMANS]);
  const everyone = async (/** @type {string} */ action) => (await actions()).some(a => a.born === low(action) && a.under.some(x => x.id === HUMANS && admins.has(x.by)));
  /** @param {number} id @param {string} action */
  const can = async (id, action) => admins.has(N(id)) || ((await of(id)).powers || []).includes(low(action));
  /** @param {Me} me @param {string} action */
  const asks = async (me, action) => !!me && (may(me, action) || admins.has(N(me.id)) || (me.admin === undefined && await can(me.id, action)));
  /** @param {number} id @param {string} app */
  const canOpen = async (id, app) => admins.has(N(id)) || ((await of(id)).opens || []).includes(low(app));
  /** @param {string} action */
  const who = async action => {
    const all = (await actions()).filter(a => a.born === low(action)).flatMap(a => a.under.filter(x => admins.has(x.by) && !x.app && x.id !== HUMANS).map(x => x.id)), out = new Set(admins);      // (by name: what everybody may take is asked with `everyone`)
    for (const id of all) if (low(action) === LENT || !(await lent(id))) out.add(id);
    return [...out];
  };
  /** @param {Mench.Query} run @param {number} id @param {string[]} [lists] */
  const held = async (run, id, lists = []) => (await mench.entities(run, { id, if: `(${born.BORN('u')} LIKE 'superpowerof%' OR ${born.BORN('u')} = ANY(:lists) OR EXISTS (SELECT 1 FROM mench.active_links l JOIN mench.active_entities k ON k.id = l.entity_in WHERE l.entity_out = u.id AND l.entity_type = :include AND ${BETWEEN} AND ${born.BORN('k')} = ANY(:over)))`, given: { lists, include: INCLUDE, over: ['keyactions', ...OPEN] } }, '1')).length > 0;
  /** @param {Mench.Query} run @param {number} id */
  const kept = (run, id) => held(run, id, LISTS);
  async function list() {
    const at = await born.idsOf(q, ['Superpowers', 'KeyActions']), powers = (await under(N(at.superpowers) || 0)).filter(p => p.born.startsWith('superpowerof')), all = await actions(), holding = await below(powers.map(p => p.id));
    const taken = all.map(a => a.under.filter(x => admins.has(x.by) && !x.app)), { human } = await realPeople([...new Set([...holding, ...taken.flat()].map(x => x.id))]), apps = all.flatMap(a => a.under.filter(x => x.app).map(x => x.id));
    const faces = new Map((human.size + apps.length + taken.flat().length ? await mench.entities(q, { id: [...human, ...apps, HUMANS] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }]));
    const people = (/** @type {{ link: number, id: number }[]} */ list) => list.filter((x, i) => human.has(x.id) && faces.has(x.id) && list.findIndex(y => y.id === x.id) === i).map(x => ({ ...faces.get(x.id), link: String(x.link) }));
    const face = (/** @type {any} */ e) => ({ id: e.id, handle: e.handle, name: e.name, cover: e.cover, about: String(e.about).split('\n')[0] });
    return { powers: powers.map(p => ({ ...face(p), all: p.born === IDEATION || undefined, people: people(holding.filter(h => h.at === p.id)) })),
      actions: all.map((a, i) => ({ ...face(a), people: [...taken[i].filter(x => x.id === HUMANS && faces.has(x.id)).slice(0, 1).map(x => ({ ...faces.get(x.id), link: String(x.link), all: true })), ...people(taken[i])], apps: a.under.filter(x => x.app && faces.has(x.id)).map(x => faces.get(x.id)) })) };
  }
  return { may, mayAll, needs, opens, refused, theirs, given, of, everyone, can, asks, canOpen, who, held, kept, list, actions };
};
module.exports = Object.assign(rights, { may, mayAll, needs, opens, refused, theirs });
