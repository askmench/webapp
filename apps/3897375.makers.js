// App 3897375 on mench.com: Tasks (@tasks). What makes tasks by itself, and the space its tasks go to. What Mench is, in full: https://mench.com/about
'use strict';
/* A task that nobody typed is made by an app or by a loop: a booking that has no home, a test that fails, what a review found, a home whose stock is to be counted, the cleaning of a
   checkout. What makes tasks stands under @WhatMakesTasks, each an entity, in Mench's order: the app, or what a loop that makes them references.

   Where its tasks go is the maker's own to say where it has a way to: a form says it in the intent of its app (@AppGoesTo, apps/7938657.js), a cleaning by the Cleaning Task Group of its
   home (apps/7691979.checkout.js), tasks for payouts and disputes by the space their loop is kept to. One setting above them all cannot be: a maker that looks for its task in the space it
   chose would make it again at every run. So a maker ASKS here, itself, and only those that do can be told (ASKS).

   Whoever runs a space says it for that space, behind the gear of Tasks: the tasks such a maker makes there go to that space or to one under it. That is an intent of theirs that
   references @WhereMadeTasksGo, the maker and the space the tasks go to, and is kept to the space it is said for (;@). As with what tasks go by (apps/3897375.rules.js) it holds there and in every
   space under it, where whoever runs that space wrote it, and of several the one of the nearest space counts. So a company says it once, and a branch of it otherwise for itself. Where
   nothing says it, the maker goes by what it did before.

     of(born, me, said)                    the space a new task of the maker born so goes to: { id, handle }, or null where nothing says it. `said`: the space the maker would choose itself, or
                                           the one its task is near: what the nearest space from there upwards says. With none, what the nearest one says from each space its writer is in, and
                                           where none does, what the spaces say that they open: where these all send it to one space, that one, and where they differ, nothing
     list(me, space, site)                 for the window behind the gear: { in: { h, t }, spaces: [{ h, t, level }] the ones its reader runs, as the tree has them, under: the same of `in`
                                           and those under it, makers: [{ h, t, cover, says, asks, to: { h, t }, above: { h, t, by } what a space above says, where this one says nothing,
                                           loop: of one a loop does and that is turned on here, { h: the loop, '' where none does it yet, space: the one it would be kept to } }] }.
                                           `space`: the one it is read for, which its reader runs. Otherwise that of the site, or the first they run
     say(site, me, { in, maker, space })   the tasks a maker makes in `in` go to `space` from now on: `in` itself or one under it, run by its reader. With no `space`, what `in` said is taken back */
const mench = require('../interactions'), entities = require('../entities'), born = require('../born'), spaces = require('../spaces'), limits = require('../limits'), { made } = require('../memory'), { MENTION } = require('../ids');
const Sx = require('../say');
const N = Number, low = h => String(h || '').replace(/^[@#]/, '').trim().toLowerCase(), LIST = 'WhatMakesTasks', GOES = 'WhereMadeTasksGo';
// the makers that ask where their tasks go, by the handles they were born with: apps/7703989.js, apps/3900252.ratingsread.js (Reviews, which was born @Channels), apps/7929284.js, apps/3900176.js
const ASKS = ['Unassigned', 'Channels', 'Inventory', 'ChannelTask'];
/** Of what was said for a maker, what holds at a space: what the nearest space says, from it upwards. Pure @param {any} p what spaces.now() gives @param {{ of: number }[]} its the newest first @param {number} at */
const nearest = (p, its, at) => { for (const id of [N(at), ...spaces.above(p, N(at))]) { const x = its.find(r => r.of === id); if (x) return x; } return null; };
/** A space, or one under it. Pure @param {any} p @param {number} id @param {number} of */
const within = (p, id, of) => N(id) === N(of) || spaces.above(p, N(id)).includes(N(of));
/** What says where the tasks of a maker go, as the intent it is kept as: its first line, and what it references, a line each. Pure @param {{ maker: { handle: string, name: string }, to: { handle: string, name: string }, of: { handle: string, name: string }, marker: string }} w by the handles of today */
const written = ({ maker, to, of, marker }) => [to.handle === of.handle ? Sx('SayKeepTheTasksThatMakesInThere68mk', "Keep the {tasks} that {} makes in {} there", maker.name, of.name) : Sx('SaySendTheTasksThatMakesInTo6r6b', "Send the {tasks} that {} makes in {} to {}", maker.name, of.name, to.name), '', '@' + marker, '@' + maker.handle, '@' + to.handle, ';@' + of.handle].join('\n');

/** `order`: the spaces at the top of a member's list, in the order they gave them in Spaces; `remove`: takes an intent of theirs away; `loops`: what makers a loop does and who has it on, { the handle a maker was born with, in small letters → { loop, space } } (apps/3904529.tasks.js, kept) @param {{ q: any, pool?: any, pub: any, remove: (site: any, me: any, rule: { id: number, h: string }) => Promise<any>, order?: (me: any) => Promise<number[]>, loops?: (me: any) => Promise<Record<string, { loop: string, space?: any }>> }} x */
module.exports = ({ q, pool, pub, remove, order = async () => [], loops = async () => ({}) }) => {
  const { Say, Refuse } = pub;
  // what makes tasks: the entities under the list, in its order. While Mench holds none it is asked again a minute later: the list may be laid after the first who asks
  const makers = () => made('what makes tasks', async () => (((await entities.tree(q, LIST, 1)) || {}).kids || []).map(k => ({ id: N(k.id), handle: k.handle, name: k.name || k.handle, cover: k.cover || '', bio: k.bio || '', born: String(k.born || '') })), { lasts: v => (v.length ? null : 60000) });
  // what was said: [{ id, tag, maker, to, of }], an intent each, the newest first: the maker, the space its tasks go to, and the space that says so, which is the one the intent is kept to.
  // One that names no maker of the list or no space, that sends them out of the space it is kept to, or that was not written by whoever ran that space, says nothing
  const rules = () => made('where made tasks go', async () => {
    const at = N((await born.idsOf(q, [GOES]))[low(GOES)]) || 0; if (!at) return { at, all: [] };
    const its = (await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: at, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'p.id, p.hashtag, p.version, p.entity_creator AS creator', 'p.id DESC')).map(r => ({ id: N(r.id), tag: r.hashtag, by: N(r.creator), version: N(r.version) })); if (!its.length) return { at, all: [] };
    const refs = await mench.links(q, { intent_in: its.map(x => x.id), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in AS id, l.entity_in AS e, l.entity_type AS type', 'l.id'), p = await spaces.now(), known = new Set((await makers()).map(m => m.id)), keeps = new Set(limits.lets().map(N)), all = [];
    for (const x of its) {
      const mine = refs.filter(r => N(r.id) === x.id), names = mine.filter(r => N(r.type) === MENTION).map(r => N(r.e)), maker = names.find(e => known.has(e)) || 0, to = names.find(e => p.byId.has(e) && !known.has(e)) || 0, of = mine.filter(r => keeps.has(N(r.type))).map(r => N(r.e)).find(e => p.byId.has(e)) || 0;
      if (maker && to && of && within(p, to, of) && (await spaces.ran(of))(x.by, x.version)) all.push({ id: x.id, tag: x.tag, maker, to, of });
    }
    return { at, all };
  }, { of: v => [v.at, ...v.all.map(x => x.id)], lasts: v => (v.at ? null : 60000) });      // (it follows what names the marker or one of these intents; a Mench that does not hold the marker yet is asked again a minute later)
  // those of one maker that can be gone by today: neither the space that says it nor the one it sends to is put away
  const standing = (p, all, m) => all.filter(x => x.maker === m.id && [x.to, x.of].every(id => p.byId.has(id) && !p.byId.get(id).archived));

  async function of(handle, me, said = 0) {
    const { all } = await rules(); if (!all.length || !me) return null;
    const m = (await makers()).find(x => low(x.born) === low(handle)), p = await spaces.now(), its = m ? standing(p, all, m) : []; if (!its.length) return null;
    let x = null;
    if (N(said) && p.byId.has(N(said))) x = nearest(p, its, said);
    else { const how = spaces.stand(p, N(me.id)), up = [...new Set([...how.in.keys()].map(id => nearest(p, its, id)).filter(Boolean))], found = up.length ? up : its.filter(r => how.opens.has(r.of)); if (new Set(found.map(r => r.to)).size === 1) [x] = found; }
    const to = x && p.byId.get(x.to);
    return to ? { id: to.id, handle: to.handle } : null;
  }

  // the spaces somebody runs, as the tree has them in Tasks and in Spaces: their own order first, each before those under it. And the one they read or say this for
  async function theirs(me, space, site) {
    const p = await spaces.now(), { runs } = spaces.stand(p, N(me.id)), line = [], been = new Set(), walk = id => { const t = p.byId.get(N(id)); if (!t || been.has(t.id)) return; been.add(t.id); line.push(t); t.kids.forEach(walk); };
    for (const id of [...(await order(me).catch(() => [])), ...p.tops]) walk(id);
    const all = line.filter(t => !t.archived && runs.has(t.id));
    if (!all.length) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceSaysWhereTheTasksGoThat4qjd', "Only whoever runs {a space} says where the {tasks} go that nobody typed"));
    const named = space ? spaces.find(p, low(space)) : null, want = named && all.includes(named) ? named : null, home = site ? p.byId.get(N(site.id)) : null;
    return { p, runs, all, want, at: want || (home && all.includes(home) ? home : all[0]) };
  }

  async function list(me, space = '', site = null) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const { p, runs, all: run, at } = await theirs(me, space, site), { all } = await rules(), by = await loops(me).catch(() => ({})), named = t => ({ h: t.handle, t: t.name });
    const level = (t, from = 0) => spaces.above(p, t.id).filter(id => runs.has(id)).length - from, deep = level(at);
    return { ok: true, in: named(at), spaces: run.map(t => ({ ...named(t), level: level(t) })), under: run.filter(t => within(p, t.id, at.id)).map(t => ({ ...named(t), level: level(t, deep) })),
      makers: (await makers()).map(m => { const asks = ASKS.some(h => low(h) === low(m.born)), its = asks ? standing(p, all, m) : [], own = its.find(x => x.of === at.id), up = own ? null : nearest(p, its, at.id), l = by[low(m.born)];
        return { h: m.handle, t: m.name, cover: m.cover, says: m.bio, asks: asks || undefined, loop: l ? { h: l.loop, space: l.space } : undefined, to: own ? named(p.byId.get(own.to)) : undefined, above: up ? { ...named(p.byId.get(up.to)), by: p.byId.get(up.of).name } : undefined }; }) };
  }

  async function say(site, me, body = {}) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const { p, all: run, want: at } = await theirs(me, body.in, null), m = (await makers()).find(x => low(x.handle) === low(body.maker)), to = body.space ? spaces.find(p, low(body.space)) : null;
    if (!m || !ASKS.some(h => low(h) === low(m.born))) throw new Say(Sx('SayThatDoesNotAskWhereItsTasksGo', "That does not ask where its {tasks} go"));
    if (!at || (body.space && !(to && run.includes(to) && within(p, to.id, at.id)))) throw new Refuse(Sx('SayOnlyWhoeverRunsASpaceSaysWhereTheTasksGoThat4qjd', "Only whoever runs {a space} says where the {tasks} go that nobody typed"));
    const { at: marks, all } = await rules(), had = all.filter(x => x.maker === m.id && x.of === at.id), [marker] = marks ? await mench.entities(q, { id: marks }, 'handle') : [];
    if (!marker) throw new Say(Sx('SayThisMenchDoesNotHoldThatYetTryAgainInAMinute5dby', "This {Mench} does not hold that yet. Try again in a minute"));
    if (!to) { for (const x of had) await remove(site, me, { id: x.id, h: x.tag }); return list(me, at.handle); }
    const text = written({ maker: m, to, of: at, marker: marker.handle });
    await pub.publishTogether(pool, async write => { await write({ site, me: { id: me.id }, text, closed: true, ...(had.length ? { edit: String(had[0].id) } : {}) }); });
    for (const x of had.slice(1)) await remove(site, me, { id: x.id, h: x.tag });      // (a space says it once for each maker)
    return list(me, at.handle);
  }
  return { of, list, say };
};
Object.assign(module.exports, { nearest, within, written, ASKS });
