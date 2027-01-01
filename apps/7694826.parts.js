// App 7694826 on mench.com: Agents (@CustomAgents). What an agent is made of for whoever asks it: taken on, changed and left out.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Everything that guides an agent is shared, and nothing of it is ever copied. Whoever takes an agent on, for themselves or for a project they run, goes by what its maker wrote, as it stands that day, and makes it their own by three
   links that Mench has for anything:

     taken on     a Follow: the person or the project follows the agent
     left out     a Block from the person or the project to a part, an intent, whose value names the agent: they are answered without it
     changed      an intent of their own that says it is right in the place of the part (!#part) and references the agent. A project's is kept to that project, and written by whoever runs it

   An agent can follow another agent too: it was begun from it. It goes by whatever that one goes by, and leaves out or changes any part of it in the same way, by the intents and the links of whoever made it.

   Whoever is nearest counts: the person, then the project, then the agent, then the one it was begun from. Only a rule from above always holds (apps/10430366.js): nobody leaves one out here. Which project it is: the one the question
   stands in, and of a question that stands in none the one project of theirs that took the agent on or made a part of it its own, where there is exactly one.

   A part that its writer changed after somebody put their own in its place is `newer`: whoever did sees both, and keeps theirs or takes the new one. That they keep theirs is said by the number of the link between the two, the version
   they saw (keep). */
const mench = require('../interactions'), { made } = require('../memory'), spaces = require('../spaces'), together = require('../together');
const Sx = require('../say');
const { kindIn } = require('./7723776.guides'), { FOLLOW, BLOCK, MENTION, WARNING } = require('../ids');
const N = Number, MOST = require('../numbers')({ far: 'AgentsOneIsBegunFrom' }), NONE = Object.freeze({ project: 0, off: new Set(), swaps: new Map(), more: [], aside: new Set(), from: [], by: new Set() });

/* q, pool        the database
   among(ids)     which of these entities are agents: a Set;  speaks(id): whose words are its own: [ids]
   kinds()        what makes an intent a goal, a rule, a skill or a loop (apps/7723776.guides.js)
   own(ids)       the intents each of these agents goes by, by whoever speaks for it: Map(id → [ids])
   LIMITS         the types of link that keep an intent to some */
module.exports = ({ q, pool, among, speaks, kinds, own = async () => new Map(), LIMITS = [], Say, Refuse }) => {
  const isOf = id => '@' + N(id);      // a Block that leaves a part out of an agent names it
  // the version of a part that was seen by whoever put theirs in its place: the number of the link, where they said that they keep theirs; else theirs was written after it (a number below the part's own is the place of the line among others)
  const seenOf = (l, version) => (N(l.num) >= N(l.intent_out) ? N(l.num) : version);
  /** The agents this one was begun from, the nearest first: [ids] @param {number} id */
  const from = id => made('what agent ' + N(id) + ' was begun from', async () => {
    const out = []; for (let now = N(id); now && out.length < MOST.far;) { const up = (await mench.links(q, { entity_type: FOLLOW, entity_out: now, entity_in: mench.SOME, alone: true, if: `coalesce(l.value, '') = ''` }, 'l.entity_in', 'l.id')).map(l => N(l.entity_in)).filter(x => x !== N(id) && !out.includes(x)), its = up.length ? await among(up) : new Set(); now = up.find(x => its.has(x)) || 0; if (now) out.push(now); }
    return out;
  }, { of: ids => [N(id), ...ids] });
  /** Who took it on: [ids] of people and projects, whoever they are @param {number} id */
  const taken = async id => (await mench.links(q, { entity_type: FOLLOW, entity_in: N(id), entity_out: mench.SOME, alone: true, if: `coalesce(l.value, '') = ''` }, 'l.id, l.entity_out', 'l.id')).map(l => ({ link: N(l.id), who: N(l.entity_out) }));

  /** How many took each of these on, and which of them this member did, or a project they open: { n: Map(agent → how many), mine: Set } @param {number[]} ids @param {any} me */
  async function held(ids, me) {
    if (!ids.length) return { n: new Map(), mine: new Set() }; const n = new Map((await mench.links(q, { entity_type: FOLLOW, entity_in: ids, entity_out: mench.SOME, alone: true, if: `coalesce(l.value, '') = ''`, by: 'l.entity_in' }, 'l.entity_in AS id, count(DISTINCT l.entity_out)::int AS n')).map(r => [N(r.id), N(r.n)]));
    const who = me && n.size ? [N(me.id), ...spaces.stand(await spaces.now(), N(me.id)).opens] : []; return { n, mine: new Set((who.length ? await mench.links(q, { entity_type: FOLLOW, entity_in: [...n.keys()], entity_out: who, alone: true, if: `coalesce(l.value, '') = ''` }, 'DISTINCT l.entity_in AS id') : []).map(r => N(r.id))) };
  }

  /* What was made of it by a person and by the projects they open: { rows: [{ id, version, kind, at: whose it is (their id, or a project's), part: what it stands in the place of, seen: the version of that it was written for, link }],
     off: [{ id: the part, at, link }], follows: [the projects of theirs, and themselves, that took it on] } */
  async function making(agent, me) {
    const p = await spaces.now(), how = spaces.stand(p, N(me.id)), open = [...new Set([...how.opens, ...how.runs])], line = [N(agent.id), ...await from(agent.id)], k = await kinds(), all = Object.values(k).flat(), writers = [...new Set([N(me.id), ...open.flatMap(id => [...spaces.runners(p, id)])])];
    const found = (await mench.links(q, { with: { p: 'intent_in' }, entity_in: line, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': writers, if: `coalesce(l.value, '') = '' AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = ANY(:all::bigint[]) AND k.entity_type = ${MENTION} AND k.entity_out IS NULL AND k.intent_out IS NULL OFFSET 0)`, given: { all } }, 'DISTINCT p.id, p.version, p.body, p.entity_creator AS creator', 'p.id')).map(r => ({ id: N(r.id), version: N(r.version), creator: N(r.creator), kind: (kindIn(r.body, k) || {}).kind })).filter(r => r.kind);
    const ids = found.map(r => r.id), [limits, against, off, follows] = await Promise.all([ids.length ? mench.links(q, { intent_in: ids, entity_type: LIMITS, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in') : [],
      ids.length ? mench.links(q, { entity_type: WARNING, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.id, l.intent_in, l.intent_out, l.num', 'l.id') : [],
      mench.links(q, { entity_type: BLOCK, entity_in: [N(me.id), ...open], intent_out: mench.SOME, entity_out: mench.NONE, intent_in: mench.NONE, value: line.map(isOf) }, 'l.id, l.entity_in, l.intent_out', 'l.id'), taken(agent.id)]), kept = new Map();
    for (const l of limits) kept.set(N(l.intent_in), [...(kept.get(N(l.intent_in)) || []), N(l.entity_in)]); const place = new Map(against.map(l => [N(l.intent_in), l])), mine = new Set([N(me.id), ...open]);
    // whose each is: a project's, where whoever runs it wrote it and kept it to that; else its writer's own
    const rows = found.map(r => { const in$ = (kept.get(r.id) || []).filter(id => p.byId.has(id)), s = in$.find(id => how.opens.has(id) && spaces.runners(p, id).has(r.creator)), l = place.get(r.id); return { id: r.id, version: r.version, kind: r.kind, at: s || (r.creator === N(me.id) ? N(me.id) : 0), part: l ? N(l.intent_out) : 0, seen: l ? seenOf(l, r.version) : 0, link: l ? N(l.id) : 0 }; }).filter(r => r.at);
    return { rows, off: off.map(l => ({ id: N(l.intent_out), at: N(l.entity_in), link: N(l.id) })), follows: follows.filter(x => mine.has(x.who)) };
  }
  /* What it is made of for one who asks it: { project, off: Set of the parts left out, swaps: Map(a part → { id, seen }: what stands in its place), more: [the intents it goes by besides its maker's],
     aside: Set of what was made of it for another project, or for nobody here, from: [the agents it was begun from], by: Set }.
     asked: the projects the question stands in; only: one scope alone, for its page (their own id, or a project's) */
  async function of(agent, me, asked = [], only = 0) {
    const line = await from(agent.id), theirs = line.length ? await own(line) : new Map(); if (!me) return { ...NONE, from: line, more: [...theirs.values()].flat(), by: new Set((await Promise.all(line.map(speaks))).flat().map(N)) };
    const { rows, off, follows } = await making(agent, me), p = await spaces.now(), stands = asked.map(N).flatMap(id => [id, ...spaces.above(p, id)]), use = [...new Set([...rows.map(r => r.at), ...off.map(x => x.at), ...follows.map(x => x.who)])].filter(id => id !== N(me.id));
    const project = only ? (only === N(me.id) ? 0 : only) : stands.length ? stands.find(id => use.includes(id)) || 0 : use.length === 1 ? use[0] : 0, mine = [...(project ? [project] : []), ...(only && project ? [] : [N(me.id)])], holds = x => mine.includes(x.at), near = (a, b) => mine.indexOf(a.at) - mine.indexOf(b.at);
    // what whoever made it changed of the one it was begun from stands for everybody who asks it
    const made$ = line.length ? await base(agent, line) : { off: [], rows: [] }, swaps = new Map(), gone = new Set([...made$.off, ...off.filter(holds).map(x => x.id)]);
    for (const r of [...made$.rows, ...rows.filter(holds).sort(near)]) if (r.part && r.kind !== 'rule') swaps.set(r.part, { id: r.id, seen: r.seen, at: r.at });      // (the nearest last, which is the one that counts)
    const own$ = rows.filter(r => holds(r) && !r.part && r.kind === 'skill').map(r => r.id);
    return { project, off: gone, swaps, more: [...new Set([...[...theirs.values()].flat(), ...own$])], aside: new Set(rows.filter(r => !holds(r)).map(r => r.id)), from: line, by: new Set((await Promise.all(line.map(speaks))).flat().map(N)), rows, follows };
  }
  // what the maker of an agent left out and changed of the ones it was begun from
  async function base(agent, line) {
    const by = (await speaks(agent.id)).map(N), k = await kinds(), off = (await mench.links(q, { entity_type: BLOCK, entity_in: N(agent.id), intent_out: mench.SOME, entity_out: mench.NONE, intent_in: mench.NONE }, 'l.intent_out')).map(l => N(l.intent_out));
    const found = (await mench.links(q, { with: { p: 'intent_in' }, entity_in: N(agent.id), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': by, if: `coalesce(l.value, '') = ''` }, 'DISTINCT p.id, p.version, p.body', 'p.id')).map(r => ({ id: N(r.id), version: N(r.version), kind: (kindIn(r.body, k) || {}).kind })).filter(r => r.kind), of = new Map(found.map(r => [r.id, r]));
    const rows = found.length ? (await mench.links(q, { entity_type: WARNING, intent_in: [...of.keys()], intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out, l.num', 'l.id')).map(l => ({ ...of.get(N(l.intent_in)), at: N(agent.id), part: N(l.intent_out), seen: seenOf(l, of.get(N(l.intent_in)).version) })) : []; return { off, rows };
  }

  /* ---------- what somebody does with it ---------- */
  // for whom: themselves, or a project they run
  async function whom(me, handle) {
    const h = String(handle || '').replace(/^@/, '').trim().toLowerCase(); if (!h || h === String(me.handle || '').toLowerCase()) return { id: N(me.id), name: me.name || me.handle, you: true };
    const p = await spaces.now(), s = spaces.find(p, h); if (!s || !spaces.runners(p, s.id).has(N(me.id))) throw new Refuse(Sx('SayOnlyWhoeverRunsThatSpaceDecidesThisForIt', "Only whoever runs that {space} decides this for it")); return { id: s.id, name: s.name, you: false };
  }
  // one link of these ends and this value stands from now on, or none: 1 where that took a change
  const stands = (site, me, type, ends, value, on) => together(pool, async run => {
    const had = (await mench.links(run, { entity_type: type, entity_in: mench.SOME, ...ends, ...(ends.intent_out ? { entity_out: mench.NONE, intent_in: mench.NONE } : { alone: true }), if: `coalesce(l.value, '') = :said`, given: { said: value || '' } }, 'l.id', 'l.id')).map(l => N(l.id)); if (on ? had.length === 1 : !had.length) return 0;
    if (on && !had.length) await mench.write(run, site.id, me.id, type, { ...ends, value }); else await mench.takeBack(run, site.id, me.id, on ? had.slice(1) : had); return 1; });
  /** Takes an agent on for somebody, or no longer @param {any} site @param {any} me @param {{ id: number }} agent @param {string} handle @param {boolean} on */
  async function adopt(site, me, agent, handle, on) { const w = await whom(me, handle); return stands(site, me, FOLLOW, { entity_in: N(agent.id), entity_out: w.id }, null, on); }
  /** Leaves a part out for somebody, or takes it in again @param {number} part */
  async function leave(site, me, agent, handle, part, out) {
    const w = await whom(me, handle), [l] = await mench.intents(q, { id: N(part) }, 'id, body, entity_creator AS creator'), kind = l ? (kindIn(l.body, await kinds()) || {}).kind : null; if (!l) throw new Say(Sx('SayThatPartIsNoLongerThere', "That part is no longer there"));
    if (kind === 'rule' && N(l.creator) !== N(me.id)) throw new Say(Sx('SayARuleFromAboveAlwaysHolds', "{A rule} from above always holds"));
    return stands(site, me, BLOCK, { entity_in: w.id, intent_out: N(part) }, isOf(agent.id), out);
  }
  /** Theirs stays in the place of a part that was changed since: they saw that version of it @param {number} ownId @param {number} part */
  async function keep(site, me, ownId, part) {
    const [l] = await mench.links(q, { entity_type: WARNING, intent_in: N(ownId), intent_out: N(part), entity_in: mench.NONE, entity_out: mench.NONE, entity_creator: N(me.id) }, 'l.id', 'l.id', 1), [x] = await mench.intents(q, { id: N(part) }, 'version'); if (!l || !x) throw new Say(Sx('SayThatPartIsNoLongerThere', "That part is no longer there"));
    return together(pool, run => mench.write(run, site.id, me.id, WARNING, { intent_in: N(ownId), intent_out: N(part), num: N(x.version), replaces: N(l.id) }));
  }
  return { of, from, taken, held, adopt, leave, keep, whom };
};
