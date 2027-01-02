// App 3897375 on mench.com: Tasks (@tasks). What makes tasks by itself, and the space its tasks go to. What Mench is, in full: https://mench.com/about
'use strict';
/* A task that nobody typed is made by an app or by a loop: a booking that has no home, a test that fails, what a review found, a home whose stock is to be counted, the cleaning of a
   checkout. What makes tasks stands under @WhatMakesTasks, each an entity, in Mench's order: the app, or what a loop that makes them references.

   Where its tasks go is the maker's own to say where it has a way to: a form says it in the intent of its app (@AppGoesTo, apps/7938657.js), a cleaning by the Cleaning Task Group of its
   home (apps/7691979.checkout.js), tasks for payouts and disputes by the space their loop is kept to. One setting above them all cannot be: a maker that looks for its task in the space it
   chose would make it again at every run. So a maker ASKS here, itself, and only those that do can be told (ASKS): whoever runs a space says, under the cog of Tasks, to which of their
   spaces the tasks of such a maker go. That is an intent of theirs that references @WhereMadeTasksGo, the maker and the space, kept to the space on top of that one, so every company
   says it for itself. Where nobody said it, the maker goes by what it did before.

     of(born, me, said)               the space a new task of the maker born so goes to: { id, handle }, or null where nothing says it. Of the company of `said`, the space the maker
                                      would choose itself, or, where it chooses none, of the first company its writer is in that said one
     list(me)                         for the window behind the cog: { makers: [{ h, t, cover, says, asks, to: [{ h, t, top }] }], spaces: [{ h, t, level }] the ones its reader runs }
     say(site, me, { maker, space })  sends the tasks of a maker to a space its reader runs, in place of what their company said before; { maker, from } takes back what sends them to `from` */
const mench = require('../interactions'), entities = require('../entities'), born = require('../born'), spaces = require('../spaces'), { made } = require('../memory'), { MENTION } = require('../ids');
const Sx = require('../say');
const N = Number, low = h => String(h || '').replace(/^[@#]/, '').trim().toLowerCase(), LIST = 'WhatMakesTasks', GOES = 'WhereMadeTasksGo';
// the makers that ask where their tasks go, by the handles they were born with: apps/7703989.js, apps/3900252.ratingsread.js, apps/7929284.js, apps/3900176.js
const ASKS = ['Unassigned', 'Reviews', 'Inventory', 'ChannelTask'];
/** The space on top of one: itself where nothing stands above it. Pure @param {any} p what spaces.now() gives @param {number} id */
const topOf = (p, id) => { const up = spaces.above(p, N(id)); return up.length ? N(up[up.length - 1]) : N(id); };
/** What says where the tasks of a maker go, as the intent it is kept as: its first line, and what it references, a line each. Pure @param {{ maker: { handle: string, name: string }, to: { handle: string, name: string }, top: string, marker: string }} w by the handles of today */
const written = ({ maker, to, top, marker }) => [Sx('SaySendTheTasksThatMakesTo1cka', "Send the {tasks} that {} makes to {}", maker.name, to.name), '', '@' + marker, '@' + maker.handle, '@' + to.handle, ';@' + top].join('\n');

module.exports = ({ q, pool, pub, remove }) => {
  const { Say, Refuse } = pub;
  // what makes tasks: the entities under the list, in its order. While Mench holds none it is asked again a minute later: the list may be laid after the first who asks
  const makers = () => made('what makes tasks', async () => (((await entities.tree(q, LIST, 1)) || {}).kids || []).map(k => ({ id: N(k.id), handle: k.handle, name: k.name || k.handle, cover: k.cover || '', bio: k.bio || '', born: String(k.born || '') })), { lasts: v => (v.length ? null : 60000) });
  // what was said: [{ id, tag, maker, space }], an intent each, the oldest first. One that names no maker of the list, or no space there is, says nothing
  const rules = () => made('where made tasks go', async () => {
    const at = N((await born.idsOf(q, [GOES]))[low(GOES)]) || 0; if (!at) return { at, all: [] };
    const its = (await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: at, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'p.id, p.hashtag', 'p.id')).map(r => ({ id: N(r.id), tag: r.hashtag })); if (!its.length) return { at, all: [] };
    const refs = await mench.links(q, { entity_type: MENTION, intent_in: its.map(x => x.id), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in AS id, l.entity_in AS e', 'l.id'), p = await spaces.now(), known = new Set((await makers()).map(m => m.id));
    return { at, all: its.map(x => { const es = refs.filter(r => N(r.id) === x.id).map(r => N(r.e)), space = p.byId.get(es.find(e => p.byId.has(e) && !known.has(e)) || 0); return { ...x, maker: es.find(e => known.has(e)) || 0, space: space && !space.archived ? space.id : 0 }; }).filter(x => x.maker && x.space) };
  }, { of: v => [v.at, ...v.all.map(x => x.id)], lasts: v => (v.at ? null : 60000) });      // (it follows what names the marker or one of these intents; a Mench that does not hold the marker yet is asked again a minute later)

  async function of(handle, me, said = 0) {
    const { all } = await rules(); if (!all.length || !me) return null;
    const m = (await makers()).find(x => low(x.born) === low(handle)), its = m ? all.filter(x => x.maker === m.id) : []; if (!its.length) return null;
    const p = await spaces.now(), home = N(said) && p.byId.has(N(said)) ? topOf(p, said) : 0, mine = home ? [home] : [...new Set([...spaces.stand(p, N(me.id)).opens].map(id => topOf(p, id)))];
    const x = its.find(r => mine.includes(topOf(p, r.space))), to = x && p.byId.get(x.space);
    return to ? { id: to.id, handle: to.handle } : null;
  }

  async function list(me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const p = await spaces.now(), { runs } = spaces.stand(p, N(me.id)), mine = [...runs].map(id => p.byId.get(id)).filter(t => t && !t.archived), tops = new Set(mine.map(t => topOf(p, t.id)));
    if (!mine.length) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceSaysWhereTheTasksGoThat4qjd', "Only whoever runs {a space} says where the {tasks} go that nobody typed"));
    const { all } = await rules(), order = (await spaces.told(me)).map(t => p.byId.get(t.id)).filter(t => mine.includes(t)), named = t => ({ h: t.handle, t: t.name });      // (in the order Spaces shows them)
    return { ok: true, makers: (await makers()).map(m => ({ h: m.handle, t: m.name, cover: m.cover, says: m.bio, asks: ASKS.some(h => low(h) === low(m.born)) || undefined,
      to: all.filter(x => x.maker === m.id && tops.has(topOf(p, x.space))).map(x => ({ ...named(p.byId.get(x.space)), top: p.byId.get(topOf(p, x.space)).name })) })),
    spaces: order.map(t => ({ ...named(t), level: spaces.above(p, t.id).filter(id => runs.has(id)).length })) };
  }

  async function say(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const p = await spaces.now(), { runs } = spaces.stand(p, N(me.id)), m = (await makers()).find(x => low(x.handle) === low(body.maker)), here = h => { const t = spaces.find(p, low(h)); return t && !t.archived && runs.has(t.id) ? t : null; };
    if (!m || !ASKS.some(h => low(h) === low(m.born))) throw new Say(Sx('SayThatDoesNotAskWhereItsTasksGo', "That does not ask where its {tasks} go"));
    const to = body.space ? here(body.space) : null, from = body.from ? here(body.from) : null; if (!to && !from) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceSaysWhereTheTasksGoThat4qjd', "Only whoever runs {a space} says where the {tasks} go that nobody typed"));
    const { at, all } = await rules(), top = topOf(p, (to || from).id), had = all.filter(x => x.maker === m.id && topOf(p, x.space) === top), [marker] = at ? await mench.entities(q, { id: at }, 'handle') : [];
    if (!marker) throw new Say(Sx('SayThisMenchDoesNotHoldThatYetTryAgainInAMinute5dby', "This {Mench} does not hold that yet. Try again in a minute"));
    if (!to) { for (const x of had.filter(x => x.space === from.id)) await remove(site, me, { id: x.id, h: x.tag }); return list(me); }
    const text = written({ maker: m, to, top: p.byId.get(top).handle, marker: marker.handle });
    await pub.publishTogether(pool, async write => { await write({ site, me: { id: me.id }, text, closed: true, ...(had.length ? { edit: String(had[0].id) } : {}) }); });
    for (const x of had.slice(1)) await remove(site, me, { id: x.id, h: x.tag });      // (a company says it once for each maker)
    return list(me);
  }
  return { of, list, say };
};
Object.assign(module.exports, { topOf, written, ASKS });
