// AI actions: an AI app a member asks in an intent acts through the apps that member connected. apps/5700030.js and apps/3303.js
// know how each service is asked and what may be done there; apps/3900164.js keeps the connection; apps/3467924.js asks the model; this
// file is everything in between, and has no table of its own.
//
//   who            the member who made the connection, and nobody else: an intent acts through a connection only when
//                  its writer is that member. The intent names the connection (or something it keeps) and an AI app the
//                  member has given their own key. Mench pays for no AI: every question of every round is the member's
//   what it may    what the member said the connection may do with that kind of thing, as for every connection (apps/3900164.js):
//                  at none nothing is offered, at read the model reads, at read and write it may also propose a change
//   reading        is done at once. The model answers with the actions it wants in place of its answer; each is
//                  carried out, what it found is put before the model, and it is asked again: a few rounds at most,
//                  then it has to answer. What it read is passed to the model and kept for that member: an intent for each
//                  reading, written as the connection it came through, which they alone read (`kept`), unless they chose
//                  that nothing is kept (@AIKeepsWhatItReads). The answer is tied to it as to all it was told
//                  (apps/7723776.context.js, @AITold). It references no connection, so no later question is told it by itself
//   a change       is never carried out because a model asked for it. It is looked up, said in one line with the
//                  lines that would go and come, and kept as a proposal at the answer, each thing that is said of it a private
//                  link of its own, written by the model that proposed it (apps/5699954.kept.js). The answer's lead references
//                  @PMSActions on a line for each proposal, which is how a page knows to ask
//   approving      the member who asked reads the proposal on the answer and approves or declines it, signed in on the
//                  site: never through an API key, an agent or a schedule. Their yes is written before anything is done, by
//                  one server while no other may (apps/6172865.claims.js); then it is carried out with the connection's
//                  credentials, and what came of it is written as the connection: carried out, or not taken by the service,
//                  with what it said. A proposal is carried out once, and only while the service still holds what it was shown
//                  against (apps/3303.js). One a server was cut off at says that nobody knows whether it was done
//   secrets        nothing here opens a credential: apps/3900164.js hands this file a way to ask. A service's secret values (an
//                  environment variable's) never reach this file at all (apps/5700030.js)
//   an app's own   actions are written in its file (apps/5700030.js, apps/3303.js). An MCP server's are its tools, which differ
//                  from one connection to the next: its app reads them from the server when an intent asks (`actsFor`,
//                  apps/5707023.js). An intent that names tools a connection keeps is offered those tools and no others
//   a rental day   what may be done at Guesty, PriceLabs and Twilio needs to know whose booking it is and which home a name means:
//                  those actions are in apps/5699954.hosts.js (`beside`), and go through the functions the member's own press goes through.
//                  What they read is about guests, so they are offered in no intent that everybody reads (`everybody`), as is what a
//                  connector described on Mench looks up (`guests`, apps/3900164.said.js): nothing here knows what that is about
//   Mench itself   is an app nobody has to connect: its member's homes, guests, tasks and dates (apps/5699954.lookin.js), what the page of an app
//                  says (apps/5699954.pages.js), and what may be changed there once they say yes (apps/5699954.doing.js). It is offered where
//                  nobody but that member reads the answer. An intent that names one of those apps is told at once what may be done there; any
//                  other may open it, as it may open a connection it does not name. A loop may use it too, where it names it. What is
//                  proposed there is kept as at a connection, on the entity of the member who asked
//   a loop         asks with nobody there. Through a connection it does nothing, but where it asks an agent and its writer alone reads
//                  the answer: that one may read through what it works with, as when it is asked by hand, and changes nothing there
//   an agent       (apps/7694826.js) looks into the apps its own intents name, and may ask another agent within its answer (`consult`,
//                  apps/3467924.js): that one is told what it is for and opens what its own intents name, and what it reads and proposes
//                  counts as the first one's (`within`)
//   what a model is told   is on Mench, each instruction a skill (skills.js): the rules for acting, what a connection
//                  holds and offers, what an action came to, and what each action does and needs, one skill for one action
//   what an action is of   is said by that skill too, by what it references, each by itself: the apps it belongs to (@Reservations), or,
//                  at a connection, the kind of record whose permission it goes by. One of @InEveryAnswer is offered whatever is
//                  asked, and one of @Agents to an agent alone. One that references none of these is offered to nobody. What it may be
//                  given are the lines of the skill. The code has only what it does: `run` for a reading; for a change `plan`, which looks
//                  it up and proposes it, and then `run`, so nothing written on Mench makes one of the other
'use strict';
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { PmsError } = require('./43017');
const skill = require('../skills').reads({
  TellAnAIYourConnections: { needs: 'member', may: 'outside, alone, more, keys', lists: { connections: 'connection, name?, service, space?, waiting, only brings in, of another, reads, nothing to change?, proposes, held, reads or proposes?, nothing' } },
  ActThroughAConnection: { needs: 'member, connections, may open', may: 'several, most actions, most rounds, most opened, most lines, day, hour, zone, days it waits', holds: ['"actions"', '"do"', '"on"', '"with"', '"open"'] },
  ShowWhatAConnectionHolds: { needs: 'connection, failed, holds', may: 'service, member, read only, short count', lists: { actions: 'action, changes, does', 'actions.takes': 'what, optional, means', 'short?': 'one, changes?' } },
  KeepTheWebAndAppsApart: { lines: { 'web first': 'member', 'apps first': 'member' } },
  SayWhatAnActionCameTo: { lines: { 'found so far': 'dropped?', 'one action': 'round?, action, connection, given?', 'act again': '', 'last round': '', 'cut short': 'most?', 'not reached': '', 'not read': 'why', 'open already': '', 'none to open': 'member?, name, others?', 'opened enough': 'most?', 'not opened': '',
    'open it first': 'name', 'not named': 'member?, name, others', 'read only': 'member?', 'no such action': 'others', 'proposed enough': 'most?', proposed: 'member?', 'done at once': 'member?', 'not done': '', 'tool failed': '', 'tool silent': '', 'tool untold': '', 'tool takes more': 'others' } }
});
const came = (as, values) => skill.line('SayWhatAnActionCameTo', as, values), problem = (as, values) => JSON.stringify({ problem: came(as, values) });

const naming = require('./7697939');
const { inert, oneLine } = require('./7663199');          // a text made safe to stand in an intent: no sign in it references anything
const born = require('../born'), { INCLUDE, MENTION } = require('../ids'), { UNDER } = require('../listorder');
const EVERY = 'ineveryanswer', AGENTS = 'customagents', FIRST = 'LookedIntoFirst', MARKS = new Set([EVERY, 'pmsactions', ...Object.values(require('./7748583').births('SkillEffects')).map(h => h.toLowerCase())]);      // what a skill says beside the apps it is of
const LIST = 'pmsactions', SAYS = require('../named')({ read: 'ReadThroughAConnection' }, { marks: true }), N = Number;            // what the reference of what was read says, before the action it was read with
const keeping = require('./5699954.kept'), { STANDS, PART, lastDay, endsAt, isDay } = keeping, zones = require('../zones'), { given } = require('../facts'), alone = (held = new Set()) => ({ take: async n => !held.has(n) && !!held.add(n), free: async n => held.delete(n) });      // (alone: where one server is all there is)
const tellsOf = a => (a && a.is && skill.has(a.is) ? N(skill.held(a.is).id) || 0 : 0);      // the intent that tells an AI what this action does
const MOST = require('../numbers')({ rounds: 'RoundsOfActionsInAnAnswer', each: 'ActionsInOneRound', found: 'CharactersFoundByAnAction', kept: 'CharactersKeptOfAllActions',
  proposals: 'ChangesProposedInAnAnswer', shown: 'LinesShownOfAChange', line: 'ConnectionsNamedToAModel', open: 'ConnectionsAnAnswerKnows',
  opened: 'ConnectionsOpenedInAnAnswer', whole: 'ActionsToldInFull', days: 'DaysAProposalWaits' });      // how far one answer may go before it has to answer
const FITS = { path: 300, line: 320 };      // as many letters of where a change goes, and of each of its lines, as a proposal keeps and shows. What is longer is cut, so what has to be read whole is held to these where it is planned (3900164.teaches.js)
const LINES = require('../numbers')({ most: 'LinesInATableOfAnAnswer' });

// The JSON object a model's reply holds, or null: with or without a fence around it.
function objectIn(raw) {
  const bare = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = bare.indexOf('{'), b = bare.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { const j = JSON.parse(bare.slice(a, b + 1)); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch (e) { return null; }
}
// The actions a reply asks for, or null when it is an answer: [{ do, on, with, until: the last day a change is of use on, where it says one }].
function wantsOf(raw) {
  const j = objectIn(raw);
  if (!j || !Array.isArray(j.actions) || !j.actions.length || j.title || j.summary) return null;
  return j.actions.filter(a => a && typeof a === 'object' && typeof a.do === 'string').slice(0, MOST.each).map(a => ({ do: a.do.trim().toLowerCase(), on: typeof a.on === 'string' ? a.on.trim().replace(/^@/, '').toLowerCase() : '', with: a.with && typeof a.with === 'object' && !Array.isArray(a.with) ? a.with : {}, ...(isDay(a.until) ? { until: String(a.until).trim().slice(0, 10) } : {}) }));
}
// What an action found, as it is put before a model: no longer than a model should be handed at once.
const cut = found => { const s = JSON.stringify(found); return s.length <= MOST.found ? s : JSON.stringify({ cut_short: came('cut short', { most: MOST.found }), found: s.slice(0, MOST.found) }); };
// The same as a person reads it: each thing under its name, with every value it holds
const inLines = (v, pad = '') => (Array.isArray(v) ? v.flatMap((x, i) => (x && typeof x === 'object' ? inLines(x, pad + '   ').map((l, j) => (j ? l : pad + (i + 1) + '. ' + l.trimStart())) : [pad + '- ' + x]))
  : v && typeof v === 'object' ? Object.entries(v).filter(([, x]) => x !== null && x !== undefined && x !== '').flatMap(([k, x]) => (typeof x === 'object' ? [pad + k + ':', ...inLines(x, pad + '   ')] : [pad + k + ': ' + String(x).split('\n').join('\n' + pad + '   ')]))
  : [pad + String(v ?? '').split('\n').join('\n' + pad)]);
// A line of an intent that says what was proposed: plain words, nothing an intent would read as a reference.
const plain = s => String(s || '').replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 180);
/** An answer without the lines that say what it proposed (`rows`, as `asked` gives them), for where each is said by itself. Pure @param {string} text @param {any[]} [rows] */
const unsaid = (text, rows) => { const says = new Set((rows || []).map(a => plain(a.says))); return says.size ? String(text || '').split('\n').filter(l => !says.has(l.trim().replace(/^@\w+ +/, ''))).join('\n').trim() : text; };
/** What became of each, as whoever goes on from that answer is told it. Pure @param {any[]} rows */
const became = rows => rows.map(a => ({ says: a.says, done: a.state === 'done', refused: a.state === 'refused', declined: a.state === 'declined', waits: a.state === 'waiting', passed: a.state === 'over', came: a.said }));

// What an AI is told of its member's connections before it is asked to do anything through one: a line for each, then what to
// do when what is asked cannot be done. `reads`: the intent is its writer's alone to read, so a connection it does not name may
// be opened. `keys`: the AI keys shared with a space the intent names. Pure.
function lineText(member, list, { more = 0, outside = false, reads = false, keys = [] } = {}) {
  const said = l => l.join(', '), named = c => c.name && c.name.toLowerCase() !== String(c.handle).toLowerCase() ? c.name : '';
  return skill('TellAnAIYourConnections', { member, outside, alone: reads, more: more > 0 ? more : 0, keys: keys.join('; '), connections: list.map(c => {
    const does = c.ready && c.acts && c.own, some = does && (c.reads.length || c.proposes.length), one = { connection: c.handle, name: named(c), service: c.service, space: c.space };
    return does ? { ...one, reads: said(c.reads), 'nothing to change': !c.proposes.length, proposes: said(c.proposes), held: said(c.held), 'reads or proposes': some, nothing: !some && !c.held.length }
      : { ...one, waiting: !c.ready, 'only brings in': c.ready && !c.acts, 'of another': c.ready && c.acts && !c.own }; }) });
}

// An error nobody counted on goes to the log by its kind, and to a model as "it did not answer": its words may hold what a service sent
const kindOf = e => String((e && (e.code || e.name)) || 'Error').slice(0, 40);

module.exports = ({ q, pool, pms, pub, ours = null, beside = {}, clock = async () => ({}), claim = alone(), declined = null, log = () => {}, now = Date.now }) => {      // declined: what a member said no to before (apps/5699954.declined.js); ours: Mench itself, as an app (apps/5699954.lookin.js); clock: the day, the hour and the zone that what is looked up goes by (zones.js, tell); beside: more actions of an app, by the name its adapter was born with (apps/5699954.hosts.js)
  const Say = pub.Say;                                       // something to tell the member, not a fault
  const theirs = new Set(Object.values(beside).flat()), ofGuests = { has: a => !!a.guests || theirs.has(a) }, held = c => Sx('SayWhatHoldsIsAboutYourGuestsSoItIsLookedAtAndC1zch', "What @{} holds is about your {guests}, so it is looked at and changed only in {an intent} that not everybody reads. Choose who may read this one, and ask again", c.conn.handle);
  const LIVE = a => `NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = ${a}.id)`;
  const kept = keeping({ q, pool });
  // What an action is of, as its skill says it, and whether it changes something. The tools of an MCP server and what a described connector looks up say their kind themselves
  const refsOf = a => (a.is && skill.has(a.is) ? skill.names(a.is) : []), isOf = (a, b) => refsOf(a).some(x => x.born === b), appsOf = a => refsOf(a).filter(x => !MARKS.has(x.born)).map(x => x.id), alters = a => typeof a.plan === 'function';
  const kindsOf = (adapter, a) => (a.kind ? [a.kind] : ((adapter && adapter.kinds) || []).map(k => k.born).filter(b => isOf(a, b.toLowerCase())));
  const actsOf = adapter => (adapter ? [...(Array.isArray(adapter.acts) ? adapter.acts : []), ...(beside[adapter.born] || (beside.described ? beside.described(adapter) : []))] : []);
  const entity = async id => (await mench.entities(q, { id: N(id) }, 'id, handle, name'))[0] || null;
  const listEntity = async at => at[LIST] ? entity(at[LIST]) : null;

  // The connections of its writer that an intent names: by the connection itself, or by something a connection keeps.
  // Each with its app's adapter and what its member said it may do with each kind. Only a connection that member made.
  async function named(me, intentId, among = null) {            // among: only these of them, by id (an agent's: apps/7694826.js)
    if (!me || !me.id || (among && !among.size)) return [];
    const refs = await mench.links(q, { intent_in: N(intentId), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: LIVE('l') }, 'DISTINCT l.entity_in AS id', '', 60);
    const out = new Map();
    for (const { id } of refs) {
      let r = await pms.reach(N(id)).catch(() => null), thing = 0;
      if (!r) {      // not a connection: something one keeps. An import places what it brings in under its connection, in the connection's own name (apps/3900164.pmsimport.js); a member may place something under a connection of theirs too
        const over = await mench.links(q, { entity_out: N(id), entity_type: INCLUDE, if: `(l.entity_creator = l.entity_in OR l.entity_creator = :me) AND l.entity_in <> l.entity_out AND ${LIVE('l')}`, given: { me: N(me.id) } }, 'DISTINCT l.entity_in AS id', '', 12);
        for (const o of over) { r = await pms.reach(N(o.id)).catch(() => null); if (r) { thing = N(id); break; } }
      }
      if (!r || N(r.conn.creator) !== N(me.id) || (among && !among.has(N(r.conn.id)))) continue;
      if (out.has(N(r.conn.id))) { if (thing) out.get(N(r.conn.id)).things.push(thing); continue; }
      const c = await dealings(r); if (!c) continue;
      if (thing) c.things.push(thing);
      out.set(N(r.conn.id), c);
    }
    // or by a tool of its service, which is an intent the connection wrote. Any other intent of a connection (a message, a task) names no connection: it is what was said or is to be done
    for (const p of await mench.links(q, { with: { p: 'intent_out' }, intent_in: N(intentId), entity_in: mench.NONE, entity_out: mench.NONE, if: LIVE('l') }, 'DISTINCT p.id, p.entity_creator AS creator', '', 60)) {
      const r = N(p.creator) === N(me.id) ? null : await pms.reach(N(p.creator)).catch(() => null); if (!r || N(r.conn.id) !== N(p.creator) || N(r.conn.creator) !== N(me.id) || (among && !among.has(N(r.conn.id)))) continue;
      const c = out.get(N(r.conn.id)) || await dealings(r); if (c && (await toolsAmong(c, [N(p.id)])).length) { c.things.push(N(p.id)); out.set(N(r.conn.id), c); }
    }
    return [...out.values()];
  }
  // What the service of a connection calls the tools among these things it keeps
  async function toolsAmong(c, things) {
    const out = []; if (!things.length || !pms.engine || typeof pms.engine.pmsIdOf !== 'function') return out;
    for (const kind of c.adapter.actKinds || []) for (const t of things.slice(0, 24)) { const id = await pms.engine.pmsIdOf(c.conn.id, kind, t).catch(() => ''); if (id) out.push(String(id)); }
    return out;
  }
  // One connection as an answer deals with it: what it is given for each kind its actions are of. Null where an AI can do
  // nothing through it: its app has no actions, or its member gave it none of them.
  // (an app whose actions are its service's own, an MCP server's tools, says the kinds they are of, and is asked for them only once an answer is being written)
  async function dealings(r) {
    const adapter = pms.adapterOf(r.conn), own = !!(adapter && typeof adapter.actsFor === 'function');
    if (!own && !actsOf(adapter).length) return null;
    const may = new Map();
    for (const kind of new Set(own ? adapter.actKinds || [] : actsOf(adapter).flatMap(a => kindsOf(adapter, a)))) may.set(kind, await pms.permOf(r.conn.id, kind));
    if (![...may.values()].some(p => p === 'read' || p === 'write')) return null;
    return { conn: r.conn, own: r.own, at: r.at, adapter, may, things: [], acts: own ? null : actsOf(adapter) };
  }
  /* Mench itself, as this member has it: dealt with as a connection of theirs. What may be done there goes by its apps, the ones each action's skill references: those `intent` names and those the agent that answers works with
     (`agent.names`), beside what any answer may use (@InEveryAnswer); where none is named, the look-ups of the apps under @LookedIntoFirst. A change is offered of an app that is named alone, and what is an agent's own
     (@Agents) to an agent. `named`: it is told at once, and not to be opened first. `site`: the one they are on; `consult`: how another agent is asked within this answer */
  const everyAct = () => (ours ? [...ours.acts, ...(ours.more || [])] : []), looks = () => everyAct().filter(a => !alters(a));      // (looks: what may be looked up on Mench, for what is looked up through another of them: apps/3898679.views.js)
  // the apps looked into where none is named, in the order of Mench: [{ id, name }]
  const first = async () => { const id = N(await born.idOf(q, FIRST)) || 0; return id ? (await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: INCLUDE, alone: true }, "u.id, coalesce(nullif(u.name, ''), u.handle) AS name", UNDER('l'))).map(r => ({ id: N(r.id), name: r.name })) : []; };
  async function itself(me, site, { intent = 0, agent = null, consult = null } = {}) {
    if (!ours || !me || !me.id) return null;
    const all = everyAct(), at = await born.idsOf(q, [ours.born, 'PMSActions', 'SavedViews', 'MessagesViews']), home = await entity(at[ours.born.toLowerCase()] || 0); if (!home) return null;
    const usual = (await first()).map(x => x.id), of = new Map(all.map(a => [a, appsOf(a)])), ids = [...new Set([...usual, ...[...of.values()].flat()])].filter(Boolean), asked = new Set(intent ? (await mench.links(q, { intent_in: N(intent), entity_type: MENTION, entity_in: [...ids, N(home.id)], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.entity_in AS id')).map(r => N(r.id)) : []);
    // (an intent that names a view, which is an intent itself, names what reads one: apps/3898679.views.js)
    const lists = [at.savedviews, at.messagesviews].map(N).filter(Boolean); if (intent && lists.length && (await mench.links(q, { intent_in: N(intent), intent_out: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links v WHERE v.intent_in = l.intent_out AND v.entity_type = ${MENTION} AND v.entity_in = ANY(:lists::bigint[]))`, given: { lists } }, 'l.id', 'l.id', 1)).length) asked.add(N(at.savedviews));
    const works = new Set(((agent && agent.names) || []).map(x => N(x.id)).filter(id => ids.includes(id))), has = a => of.get(a).some(id => asked.has(id) || works.has(id)), own = !!(agent && agent.store);
    const acts = all.filter(a => (isOf(a, AGENTS) ? !!agent && (!a.asks || !!consult) : alters(a) ? has(a) : isOf(a, EVERY) || has(a) || (!works.size && !own && of.get(a).some(id => usual.includes(id)))));
    return { self: true, named: asked.size > 0 || works.size > 0 || own, conn: { id: N(home.id), handle: home.handle, name: home.name, creator: N(me.id) }, own: { id: N((site && site.id) || home.id) }, at, adapter: ours, may: new Map(), things: [], works, acts, client: { me, site, agent, consult } };
  }
  // The connections of a member's own that an AI could act through and that this intent does not name: what it may open
  // itself where its member's AI Settings tell every answer their connections (@AIConnectionsLine). At most twelve.
  async function openable(me, not = new Set(), among = null) {      // among: only these of them, by id
    if (!me || !me.id || typeof pms.overview !== 'function') return [];
    const out = [];
    for (const o of (await pms.overview(me).catch(() => [])).filter(x => x.own && x.ready && !not.has(N(x.id)) && (!among || among.has(N(x.id)))).slice(0, 40)) {
      const r = await pms.reach(N(o.id)).catch(() => null); if (!r || N(r.conn.creator) !== N(me.id)) continue;
      const c = await dealings(r); if (c) out.push(c);
      if (out.length >= MOST.open) break;
    }
    return out;
  }
  /* The connections line. One line for each connection: the name its member gave it, the service, and what an AI may do
     through it, read from the permission on each kind its actions are of. Never a credential, an account or an address.
       spaces      the spaces the intent names: a connection that imports for one is marked as that space's and stands first,
                  and one somebody else made is listed only then (nobody acts through a connection that is not theirs)
       readOnly   its member's AI Settings say an AI proposes no change (@AIActions)
       outside    said to an app outside Mench (Context Server): what is connected, with nothing it could do from there
     { text, n, chars, list: [{ handle, name, service, reads, proposes, held, space, own }] } or null where there is none */
  async function lineFor(me, { spaces = [], readOnly = false, outside = false, reads = false, keys = [], among = null } = {}) {      // keys: the AI keys shared with a space the intent names, each in a few words
    if (!me || !me.id || typeof pms.overview !== 'function') return null;
    const named = new Map((spaces || []).map(t => [N(t.id), t])), list = [], us = reads && !outside && !among && ours && await ours.has(me) ? await itself(me).catch(() => null) : null;
    if (us) { list.push({ id: us.conn.id, handle: us.conn.handle, name: plain(us.conn.name), service: plain(ours.who), reads: (await first()).map(x => plain(x.name)), proposes: [], held: [], space: '', own: true, ready: true, acts: true }); }
    for (const o of await pms.overview(me).catch(() => [])) {
      const space = o.spaces.map(id => named.get(N(id))).find(Boolean) || null;
      if ((!o.own && !space) || (among && !among.has(N(o.id)))) continue;      // somebody else's, for a space this intent does not name; or not one the agent that answers may use
      const adapter = o.adapter, own = !!(adapter && typeof adapter.actsFor === 'function'), acts = own ? [] : actsOf(adapter);
      const kinds = [...new Set(own ? adapter.actKinds || [] : acts.flatMap(a => kindsOf(adapter, a)))], nameOf = k => String(o.names.get(k) || k).replace(/[@#]/g, '').slice(0, 40);
      const reads = [], proposes = [], held = [];
      for (const k of kinds) { const p = o.kinds.get(k) || 'none', changes = own || acts.some(a => alters(a) && kindsOf(adapter, a).includes(k)), looks = own || acts.some(a => !alters(a) && kindsOf(adapter, a).includes(k));
        if (p === 'none') { held.push(nameOf(k)); continue; }
        if (looks) reads.push(nameOf(k));
        if (changes && p === 'write' && !readOnly) proposes.push(nameOf(k)); }
      list.push({ id: N(o.id), handle: o.handle, name: plain(o.name), service: plain(o.service || (adapter && adapter.who) || ''), reads, proposes, held, space: space ? space.handle : '', own: o.own, ready: o.ready, acts: kinds.length > 0 });
    }
    if (!list.length && !keys.length) return null;
    list.sort((a, b) => (b.space ? 1 : 0) - (a.space ? 1 : 0) || (b.own ? 1 : 0) - (a.own ? 1 : 0));
    const shown = list.slice(0, MOST.line), text = lineText(me.handle, shown, { more: list.length - shown.length, outside, reads, keys });
    return { text, n: list.length + keys.length, chars: text.length, list: shown };
  }
  // What an action of an app does and may be given, as its own skill says it (an MCP server's tools say it themselves): each line of the skill whose name the code reads. One whose skill
  // was taken away is not offered: null.
  function told1(c, a) {
    const s = a.is ? (skill.has(a.is) ? skill.action(a.is, a.takes, c.adapter.sizes) : null) : { words: a.tells, takes: new Map(Object.entries(a.takes || {}).map(([k, v]) => [k.replace(/\?$/, ''), v])) };
    return s && { action: a.key, changes: alters(a), does: s.words, takes: (Array.isArray(a.takes) ? a.takes : Object.keys(a.takes || {})).map(k => ({ what: k.replace(/\?$/, ''), optional: k.endsWith('?') })).filter(t => s.takes.has(t.what)).map(t => ({ ...t, means: s.takes.get(t.what) })) };
  }
  // What an AI model can do in a service, as the page of its app says it (apps/6287.js): [{ does, changes, tag, name }], `tag` and `name` of the intent that tells it. An MCP server's tools are its own, and are not known before it is connected
  const listOf = adapter => (adapter ? actsOf(adapter) : []).map(a => ({ a, t: told1({ adapter }, a) })).filter(x => x.t).map(({ a, t }) => ({ does: t.does, changes: t.changes, ...(a.is ? { tag: skill.held(a.is).hashtag, name: skill.held(a.is).title } : {}) }));
  const offered = c => (c.acts || []).filter(a => { const of = c.self ? [] : kindsOf(c.adapter, a), may = k => { const p = c.may.get(k); return p === 'write' || (!alters(a) && p === 'read'); }; return (c.self || (of.length > 0 && of.every(may))) && told1(c, a); });
  // The actions of a connection whose app reads them from its service: asked for now. Where the intent names things the
  // connection keeps that are such actions (what an import wrote of an MCP server's tools), only those are offered.
  async function actsNow(c) {
    try {
      const client = await pms.clientFor(c.conn.id), only = await toolsAmong(c, c.things);
      c.only = only;
      return await c.adapter.actsFor(client, { only });
    } catch (e) {
      if (!(e instanceof PmsError) && !(e instanceof Say)) log('[acts] the actions of connection ' + c.conn.id + ' could not be read: ' + kindOf(e));
      c.failed = e instanceof PmsError || e instanceof Say ? e.message : came('not reached');
      return [];
    }
  }

  // what an action plans, as it is proposed: what would be done and how it is said, the lines that come and go, and the last day it is of use on
  const planned = async (act, plan, until = '') => ({ on: String(plan.on || '').slice(0, 200), act: act.key, says: String(plan.says || '').replace(/\s+/g, ' ').trim().slice(0, 400), shows: (Array.isArray(plan.shows) ? plan.shows : []).slice(0, 12).map(s => ({ path: String(s.path || '').slice(0, FITS.path), what: String(s.what || ''), lines: (Array.isArray(s.lines) ? s.lines : []).slice(0, MOST.shown).map(l => String(l).slice(0, FITS.line)) })),
    with: plan.with, until: lastDay({ until, its: plan.until, with: plan.with, stays: act.stays }, await zones.today(q, 0, now()), MOST.days), tells: tellsOf(act) });
  // One answer's dealings with the connections its intent names: what the model is told, what it asked for and found, and
  // what it proposed. `signs` is said on what it proposes at a service that keeps a message (a commit, a pull request).
  async function acting(me, intent, { model = '', signs = '', readOnly = false, open = null, among = null, site = null, alone = false, everybody = false, agent = null, consult = null, within = null, web = false, asked = '' } = {}) {      // asked: the words of the question: what has to do with them is told in full      // web: the agent that answers works with the web, and may look things up there      // agent: who answers, with the entities its intents name (`names`); consult: how it asks another agent; within: the answer it is asked in, where it is that other one      // everybody: this intent is read by everybody, and so is its answer      // site: where they asked it; alone: a loop asks, with nobody there to say yes: Mench itself where it names it, and what the agent it asks works with (`among`), to read and never to change anything      // among: the connections it may use, where an agent answers whose maker chose them      // readOnly: its member's AI Settings say an AI reads through a connection and proposes nothing (@AIActions)
    // open: their AI Settings tell every answer their connections (@AIConnectionsLine), so a model may open one the intent does not
    // name: { reads } says whether this intent is its writer's alone to read. Only then: an answer others read is never built on
    // what a model chose to read through a connection its writer did not name. { mench }: it was told of something that stands on Mench, such as an earlier talk, and may open that
    const conns = alone ? [] : await named(me, intent.id, among);
    const others = open && open.reads && (!alone || (agent && among)) ? await openable(me, new Set(conns.map(c => N(c.conn.id))), among).catch(() => []) : [];
    // (Mench itself: told at once where the intent names one of its apps, and to be opened where the member has something there; a loop has to name it)
    const us = open && open.reads && (!among || (agent && agent.names)) ? await itself(me, site, { intent: intent.id, agent, consult }).catch(() => null) : null; if (us && us.acts.length) { if (us.named && !web) conns.unshift(us); else if (web || (!alone && !among && (open.mench || await ours.has(me)))) others.unshift(us); }      // (an agent that works with the web has that open first, and may open Mench in its place: the two are never read in one answer)
    if (!conns.length && !others.length) return null;
    // how far an agent may go in the app an action is of, as its member said (apps/7694826.goes.js): 'ask' where nothing is said, and of an action of several apps the more careful
    const goes = (c, a) => { const said = agent && agent.goes && agent.goes.size ? (c.self ? appsOf(a) : [c.app]).map(id => agent.goes.get(id)) : []; return ['look', 'draft', 'do'].find(w => said.includes(w)) || 'ask'; };
    const offer = c => offered(c).filter(a => !((readOnly || (alone && !c.self)) && alters(a)) && !(alters(a) && ['look', 'draft'].includes(goes(c, a))) && !(everybody && ofGuests.has(a)));      // what it may do through a connection: what the connection is given and, read only, nothing that changes anything
    const told = [], found = [], proposed = within ? within.parts.proposed : [], reads = within ? within.parts.reads : [], heard = new Set();      // heard: what it proposed in this answer that its member declined before, and was told so
    // Of Mench itself, which can be asked dozens of things, those are told in full that share words with the question, some of them; the others in a line each, by what they are called and what they are given. A model asks for the words
    // of one where the line does not say enough (`how`)
    const titleOf = a => plain((a.is && skill.has(a.is) ? skill.held(a.is).title : '') || a.key.replace(/_/g, ' '));
    const inFull = (c, can) => { if (!c.self || can.length <= MOST.whole) return can; const want = naming.keysOf(asked), score = a => { const t = naming.keysOf(titleOf(a) + ' ' + a.key.replace(/_/g, ' ')), w = naming.keysOf((told1(c, a) || {}).does || ''); return [...want].reduce((n, k) => n + (t.has(k) ? 2 : w.has(k) ? 1 : 0), 0); };
      return can.map((a, i) => ({ a, i, n: score(a) })).filter(x => x.n > 1).sort((x, y) => y.n - x.n || x.i - y.i).slice(0, MOST.whole).map(x => x.a); };
    // what a model is told of one connection: what it holds, and what may be done through it
    const describe = async c => {
      if (!c.acts) c.acts = await actsNow(c); if (!c.self && agent && agent.goes && agent.goes.size && c.app === undefined) c.app = N(await born.idOf(q, c.adapter.born).catch(() => 0)) || 0;
      const of = { connection: c.conn.handle, service: c.adapter.whoIn || c.adapter.who, member: me.handle };
      if (everybody && !c.failed && (c.acts || []).some(a => ofGuests.has(a))) c.failed = held(c);
      if (c.failed) return skill('ShowWhatAConnectionHolds', { ...of, failed: String(c.failed).slice(0, 300) });
      let holds = [];
      try { holds = c.adapter.holds ? await c.adapter.holds(await pms.clientFor(c.conn.id), { only: c.only || [] }) : []; } catch (e) { holds = [came('not read', { why: e instanceof PmsError || e instanceof Say ? e.message : came('not reached') })]; }
      const can = offer(c), full = inFull(c, can), rest = can.filter(a => !full.includes(a));
      return skill('ShowWhatAConnectionHolds', { ...of, holds: holds.map(h => '  ' + h).join('\n'), actions: full.map(a => told1(c, a)), ...(rest.length ? { 'short count': rest.length, short: rest.map(a => ({ one: a.key + '(' + told1(c, a).takes.map(x => x.what + (x.optional ? '?' : '')).join(', ') + '): ' + titleOf(a), changes: alters(a) })) } : {}), 'read only': (c.acts || []).some(alters) && !can.some(alters) });
    };
    for (const c of conns) told.push(await describe(c));
    const listed = l => l.map(c => '@' + c.conn.handle).join(', ');
    // (a model knows of no clock but its maker's, for which it is tomorrow already while the evening's guests arrive)
    const { day = '', hour = '', zone = '' } = await clock().catch(() => ({}));
    const rules = skill('ActThroughAConnection', { member: me.handle, day, hour, zone, connections: told.join('\n\n'), several: conns.length > 1 ? conns.length : '', 'most actions': MOST.each, 'most rounds': MOST.rounds, 'may open': listed(others), 'most opened': MOST.opened, 'most lines': LINES.most, 'days it waits': MOST.days });
    const byHandle = h => conns.length === 1 && !h ? conns[0] : conns.find(c => c.conn.handle.toLowerCase() === h) || null;
    let round = 0, over = false, opened = 0, shut = false;      // shut: it read the web, so nothing is opened or done through a connection any more in this answer (apps/3467924.js)
    return {
      parts: { proposed, reads }, holds: () => conns.length > 0, shut() { shut = true; },      // holds: whether it is told what a connection holds, one the intent names or one it opened
      rules, conns: conns.length, opens: others.length,      // conns: the connections the intent names; opens: those it may open besides
      /* What has been found so far, as the next question says it: one part for each round, in their order. What one question held stands in the next as it was, and what is new comes after it, so that a maker that keeps
         a question for some minutes reads it from there, at a fraction of its price. `out`: how a text leaves here, with what is masked in it */
      turns(out = (/** @type {string} */ t) => t) {
        if (!found.length) return [];
        const all = found.map(f => ({ round: f.round, says: came('one action', { round: f.round, action: f.do, connection: f.on, given: JSON.stringify(f.with).slice(0, 300) }) + '\n' + f.found })); let size = all.reduce((n, x) => n + x.says.length, 0), dropped = 0;
        while (size > MOST.kept && all.length > 1) { size -= all[0].says.length; all.shift(); dropped++; }      // the oldest go first, when there is more than a model should be handed
        const rounds = [...new Set(all.map(x => x.round))], last = rounds.length - 1;
        return rounds.map((n, i) => ({ text: out([...(i ? [] : [came('found so far', { dropped })]), ...all.filter(x => x.round === n).map(x => x.says), came(over && i === last ? 'last round' : 'act again')].join('\n\n')), turn: true, cache: i === last }));
      },
      wants: raw => (over ? null : wantsOf(raw)),
      // One round: every action it asked for, in order. A reading is carried out; a change is looked up and kept to propose.
      async round(wants) {
        round++;
        for (const w of wants) {
          const c = byHandle(w.on), act = c ? offer(c).find(a => a.key === w.do) : null, note = { round, do: w.do, on: c ? c.conn.handle : w.on || '?', with: w.with };
          if (shut) { found.push({ ...note, found: JSON.stringify({ problem: skill.line('KeepTheWebAndAppsApart', 'web first', { member: me.handle }) }) }); continue; }
          if (w.do === 'open') {                               // a connection the intent does not name, opened by the model: told as a named one is, and acted through from the next round
            const o = others.find(x => x.conn.handle.toLowerCase() === w.on);
            if (c) { found.push({ ...note, found: problem('open already') }); continue; }
            if (!o) { found.push({ ...note, found: problem('none to open', { member: me.handle, name: w.on || '', others: listed(others) }) }); continue; }
            if (opened >= MOST.opened) { found.push({ ...note, found: problem('opened enough', { most: MOST.opened }) }); continue; }
            opened++; others.splice(others.indexOf(o), 1); conns.push(o);
            found.push({ ...note, on: o.conn.handle, found: await describe(o).catch(() => came('not opened')) });
            continue;
          }
          if (w.do === 'how' && c) {                          // what some of its actions do and take, in full
            const want = String(w.with.what || '').split(/[\s,;]+/).map(x => x.toLowerCase()).filter(Boolean), list = offer(c).filter(a => want.includes(a.key)).map(a => { const t = told1(c, a); return { action: t.action, does: t.does, with: Object.fromEntries(t.takes.map(x => [x.what + (x.optional ? '?' : ''), x.means])) }; });
            found.push({ ...note, found: list.length ? cut(list) : problem('no such action', { others: offer(c).map(a => a.key).join(', ') }) }); continue;
          }
          if (!c) { const shut = others.find(x => x.conn.handle.toLowerCase() === w.on);
            found.push({ ...note, found: shut ? problem('open it first', { name: shut.conn.handle }) : problem('not named', { member: me.handle, name: w.on || '', others: listed(conns) }) }); continue; }
          if (!act) { const known = (c.acts || []).find(a => a.key === w.do); found.push({ ...note, found: known && everybody && ofGuests.has(known) ? JSON.stringify({ problem: held(c) }) : known ? problem('read only', { member: me.handle }) : problem('no such action', { others: offer(c).map(a => a.key).join(', ') }) }); continue; }
          try {
            const client = c.client || await pms.clientFor(c.conn.id);
            if (!alters(act)) { const got = { ...note, read: c, found: cut(await act.run(client, w.with, { me, site, conn: c.conn, agent })) }; found.push(got); reads.push(got); continue; }
            if (proposed.length >= MOST.proposals) { found.push({ ...note, found: problem('proposed enough', { most: MOST.proposals }) }); continue; }
            const plan = await act.plan(client, w.with, { signs, me, site, conn: c.conn, agent, named: async (kind, words) => (beside.named ? beside.named(me, c.conn, kind, words) : null) });
            // (what its member declined before is no proposal any more, whichever model made it, unless it is proposed once more by one that was told so)
            const no = declined ? await declined.before(me, { tells: tellsOf(act), tool: act.key, with: plan.with }).catch(() => null) : null; if (no && !heard.has(no.key)) { heard.add(no.key); found.push({ ...note, found: JSON.stringify({ problem: no.says }) }); continue; }
            proposed.push({ conn: c.self ? N(me.id) : c.conn.id, own: c.own, app: c.adapter.born, who: c.adapter.who, handle: c.conn.handle, ...await planned(act, plan, w.until), keep: !!act.keeps, now: !!c.self && !!act.soon && !me.viaKey && goes(c, act) === 'do' });
            found.push({ ...note, found: JSON.stringify({ proposed: plan.says, mind: came(proposed[proposed.length - 1].now ? 'done at once' : 'proposed', { member: me.handle }) }) });
          } catch (e) {
            if (!(e instanceof PmsError)) log('[acts] ' + act.key + ' through connection ' + c.conn.id + ' failed: ' + kindOf(e));
            found.push({ ...note, found: e instanceof PmsError ? JSON.stringify({ problem: e.said ? Sx('SaySaid3pxy', "{} ({} said: {})", e.message, c.adapter.who, String(e.said).slice(0, 200)) : e.message }) : problem('not done') });
          }
        }
        if (round >= MOST.rounds) over = true;
        log('[acts] ' + (model || 'a model') + ' acted for member ' + me.id + ' on intent ' + intent.id + ', round ' + round + ': ' + wants.map(w => w.do).join(', '));      // which actions, never what they were given or found
      },
      proposed: () => proposed.length,
      /* What it read, kept within the change `run` is part of: an intent for each reading, written as the connection it came through and limited to the member who asked. It references
         @PMSActions, as @ReadThroughAConnection with the action. As apps/7723776.context.js notes what an answer was told: [{ intent, chars }], in the order it was read */
      async kept(run, site, title) {
        const read = reads, list = read.length ? await listEntity(read[0].read.at) : null, out = []; if (!list) return out;
        for (const { read: c, ...f } of read) {
          const given = Object.values(f.with).filter(x => x !== null && typeof x !== 'object').map(plain).filter(Boolean).join(', '), name = plain(f.do.replace(/_/g, ' '));
          const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: N(c.conn.id), admin: false }, text: [name.charAt(0).toUpperCase() + name.slice(1) + (given ? ': ' + oneLine(given, 100) : ''), ';@' + N(me.id), '@' + N(list.id) + ' ' + SAYS.say('read', f.do.replace(/[@#\s]/g, '-')), '',
            inert(Sx('SayReadInByOnFor88ls', "Read in {} by {} on {}, for “{}”.", c.adapter.who, plain(model), new Date(now()).toISOString().slice(0, 10), plain(title))), '', inert(inLines(JSON.parse(f.found)).join('\n'))].join('\n') });
          if (!res.limited) throw new Error('What was read through a connection was not limited to its member');      // never written in the open by mistake: the whole change is taken back
          out.push({ intent: N(res.id), chars: f.found.length });
        }
        return out;
      },
      // The lines its lead carries: one for each proposal, a reference to @PMSActions and what was proposed in plain words.
      async lines() { if (!proposed.length) return []; const u = await listEntity(conns[0].at); return u ? proposed.map(p => '@' + u.handle + ' ' + plain(p.says)) : []; },
      // The proposals kept, once the answer that carries them is published: written by the model, at that answer
      async keep(by, answer) {
        let n = 0; const soon = [];
        for (const p of proposed) {
          n++;
          try { await kept.keep(N(p.own.id), N(by.id), { answer: N(answer.id), conn: N(p.conn), n, says: p.says, tells: p.tells, tool: p.act, about: p.on, with: p.with, changes: p.shows, until: p.until }); if (p.now) soon.push(n); }
          catch (e) { log('[acts] a proposal of intent ' + answer.id + ' was not kept: ' + kindOf(e)); }
        }
        if (n) log('[acts] ' + n + (n === 1 ? ' proposal is' : ' proposals are') + ' kept for member ' + me.id + ' on intent ' + answer.id + ', by entity ' + by.id);
        for (const i of soon) await decide(me, { intent: answer.id, n: i, approve: true, site, itself: N(agent ? agent.id : by.id) }).catch(e => log('[acts] what was to be done at once on intent ' + answer.id + ' was not: ' + kindOf(e)));
        return n - soon.length - proposed.filter(p => p.keep).length;      // how many of them wait for a yes: what is only worth remembering waits for nobody
      }
    };
  }

  // Where a proposal is kept: the connection it goes through, or, of what is changed on Mench itself, the entity of the member who asked. { conn, own, self }, or null where it is not this member's
  async function placeOf(id, me) {
    if (ours && N(id) === N(me.id)) { const home = await entity((await born.idsOf(q, [ours.born]))[ours.born.toLowerCase()] || 0); return home && { self: true, own: { id: N(home.id) }, conn: { id: N(me.id), handle: home.handle, creator: N(me.id) } }; }
    const r = await pms.reach(id).catch(() => null); return r && N(r.conn.creator) === N(me.id) ? r : null;
  }
  const nameOf = p => 'action:' + [p.answer, p.conn, p.n].join(':'), unknown = who => Sx('SayDidNotAnswerSoItIsNotKnownWhetherThisWasDone1oxm', "{} did not answer, so it is not known whether this was done. Look there before asking again", who);
  const whoOf = r => (r.self ? ours : pms.adapterOf(r.conn) || {}).who || '@' + r.conn.handle;
  // The proposals a reader may see on these intents: Map(intent id → [{ n, state, stands, connection, says, shows, by, can, said, at, rule }]), `stands` what Mench calls that state. One whose time passed while nobody decided it is
  // `over` (5699954.kept.js): it asks for nobody any more, and is approved by a yes that says so. `rule`: what was made of the reason it was declined for. `keep`: it is something worth remembering (`keeps` of its action), for good,
  // for a week or until the last day it holds (`until`), and nobody is reminded of it: what it says, what it is about ('' of its reader) and which project would read it ('' for nobody else)
  // A proposal shows to the member who made its connection, and to nobody else: what it would change is theirs.
  const isIt = (a, p) => alters(a) && (p.tells ? tellsOf(a) === p.tells : a.key === p.tool);      // which action a proposal is of
  const worth = (p, reader) => { const [title = '', ...more] = String((given(p.with) || {}).text || '').split('\n'), own = h => String(h).toLowerCase() === String(reader.handle).toLowerCase(), at = s => (more.filter(l => l.startsWith(s)).pop() || '').slice(s.length).trim(), of = at('@'), reads = at(';@');
    return { title: title || p.says, more: more.filter(l => l.trim() && !/^;?@\w/.test(l)).join(' '), of: own(of) ? '' : p.about || of, reads: own(reads) ? '' : reads, until: p.until || undefined }; };
  async function asked(reader, intentIds) {
    const out = new Map(), ids = [...new Set((intentIds || []).map(N).filter(Boolean))];
    if (!reader || !reader.id || !ids.length) return out;
    const places = new Map(), names = new Map(), past = await over$(), all = await kept.of(ids).catch(() => []), made = all.some(p => p.rule) ? new Map((await mench.intents(q, { id: all.map(p => p.rule).filter(Boolean) }, 'p.id, p.hashtag')).map(r => [N(r.id), r.hashtag])) : new Map();
    for (const p of all) {
      if (!places.has(p.conn)) places.set(p.conn, await placeOf(p.conn, reader));
      const r = places.get(p.conn); if (!r) continue;
      if (!names.has(p.by)) names.set(p.by, await entity(p.by));
      const m = names.get(p.by), list = out.get(p.answer) || out.set(p.answer, []).get(p.answer);
      if (past(p)) p.state = 'over';
      // (its member said yes, and nothing says what came of it: it is being carried out, by whichever server holds it, or was cut off)
      if (p.state === 'approved' && await claim.take(nameOf(p)).catch(() => false)) { await claim.free(nameOf(p)).catch(() => {}); p.state = 'refused'; p.said = unknown(whoOf(r)); }
      list.push({ n: p.n, state: p.state, stands: p.state === 'over' ? Sx('SayItsTimeHasPassed', "Its time has passed") : STANDS.name(p.state), connection: r.conn.handle, says: p.says, shows: p.changes.map(c => ({ ...c, is: PART.name(c.what) })), by: m ? { handle: m.handle, name: m.name || m.handle } : null, can: p.state === 'waiting', said: p.said, at: p.at, rule: made.get(p.rule), ...(r.self && (everyAct().find(a => isIt(a, p)) || {}).keeps ? { keep: worth(p, reader) } : {}) });
    }
    return out;
  }

  // Every proposal that waits for this member, whichever answer carries it: Map(intent → its rows, as above), the newest answer first
  async function waiting(reader) {
    const ids = reader && reader.id ? await kept.waiting(N(reader.id), { since: now() - MOST.days * 86400000, today: await zones.today(q, 0, now()) }) : [], all = await asked(reader, ids);
    return new Map(ids.map(id => [id, (all.get(id) || []).filter(x => x.can && !x.keep)]).filter(([, list]) => list.length));
  }
  // whether nobody decided a proposal before its time was over, by the clock of the site
  async function over$() { const { site: zone } = await zones.now(q); return p => p.state === 'waiting' && endsAt(p, MOST.days, day => zones.startOf(day, zone)) <= now(); }
  // one proposal of an answer, and where it is kept
  async function oneOf(me, intent, n) { if (!me || !me.id) throw new Say(Sx('SaySignInFirst', "Sign in first")); for (const p of await kept.of([N(intent)])) if (p.n === N(n)) { const r = await placeOf(p.conn, me); if (r) return { p, r }; } throw new Say(Sx('SayThatProposalIsNotThere', "That proposal is not there")); }
  /** One a member declined: { answer, by: who proposed it, says, with, said: why, rule: what was made of that, because(words, rule, run) }, the last of which says why, with their word on it and as private as that is (5699954.why.js) @param {any} me @param {any} w */
  async function no(me, { intent, n }) {
    const { p, r } = await oneOf(me, intent, n); if (p.state !== 'declined') throw new Say(Sx('SayOnlyAChangeYouDeclinedHasAReason', "Only a change you declined has a reason"));
    return { answer: p.answer, by: p.by, says: p.says, with: given(p.with), said: p.said, rule: p.rule, because: (words, rule, run) => kept.stand(r.own.id, me.id, p, 'declined', words, { rule, run }) };
  }
  // The member who asked approves or declines one proposal of an answer. Approved, it is carried out now. One whose time is over is approved only by whoever says that they want it all the same (`late`)
  // `holds`: of what is to be remembered, for how long: 'week', or 'day', until the last day it holds as the model that proposes it says it; for good where nothing is said
  async function decide(me, { intent, n, approve, late = false, site = null, holds = '', itself: agent = 0 }) {      // itself: the agent that carries it out without a press, as this member said it may
    const find = () => oneOf(me, intent, n), { p: first } = await find(); if (!(await claim.take(nameOf(first)))) throw new Say(Sx('SayThisProposalIsBeingCarriedOutRightNow', "This proposal is being carried out right now"));
    try {
      const { p, r } = await find();                         // as it stands now that nobody else decides it
      if (p.state !== 'waiting') throw new Say(p.state === 'declined' ? Sx('SayThisProposalWasDeclined', "This proposal was declined") : Sx('SayThisProposalWasDealtWithAlready', "This proposal was dealt with already"));
      if (!approve) { await kept.stand(r.own.id, me.id, p, 'declined'); log('[acts] member ' + me.id + ' declined proposal ' + p.n + ' of intent ' + p.answer); return { ok: true, state: 'declined', stands: STANDS.name('declined') }; }
      if (!late && !agent && (await over$())(p)) return { ok: false, state: 'over', stands: Sx('SayItsTimeHasPassed', "Its time has passed"), error: Sx('SayItsTimeHasPassedApproveItOnceMoreIfYouStillW97f4', "Its time has passed. Approve it once more if you still want it") };
      const adapter = r.self ? ours : pms.adapterOf(r.conn);
      let all = r.self ? everyAct() : actsOf(adapter);
      if (adapter && typeof adapter.actsFor === 'function') { try { all = await adapter.actsFor(await pms.clientFor(r.conn.id), { key: p.tool }); } catch (e) { if (e instanceof PmsError) throw new Say(e.message); throw e; } }
      const act = all.find(a => isIt(a, p));
      if (!act) throw new Say(Sx('SayThisCanNoLongerBeDoneFromHere', "This can no longer be done from here"));
      const may = r.self ? ['write'] : await Promise.all(kindsOf(adapter, act).map(k => pms.permOf(r.conn.id, k))); if (!may.length || may.some(x => x !== 'write')) throw new Say(Sx('SayThisConnectionReadsAndDoesNotChangeAnythingI3mbj', "This {connection} reads and does not change anything. In {Connectors}, give it {Read and write} for this, then approve again"));
      const until = !act.keeps ? '' : holds === 'day' ? p.until : holds === 'week' ? keeping.dayAfter(await zones.today(q, 0, now()), 7) : '', client = r.self ? { me, site } : await pms.clientFor(r.conn.id); let state = 'done', said = '';
      await kept.stand(r.own.id, agent || me.id, p, 'approved');
      try { const did = await act.run(client, given(p.with), { me, site, conn: r.conn, until, answer: p.answer }); said = [did && did.said, did && did.address].filter(Boolean).join(' '); if (did && did.read && !r.self && pms.readSoon) pms.readSoon(r.conn.id, did.read.born, did.read.id); }      // (what it changed is read back)
      catch (e) {
        // one that got no answer may have been taken all the same: it is not sent again, and the member is told to look
        if (!(e instanceof PmsError)) { await kept.stand(r.own.id, r.conn.id, p, 'refused', unknown(whoOf(r))); throw e; }
        state = 'refused'; said = e.kind === 'network' ? unknown(whoOf(r)) : e.message + (e.said ? ' (' + String(e.said).slice(0, 200) + ')' : '');
      }
      await kept.stand(r.own.id, r.conn.id, p, state, said.slice(0, 600));
      log('[acts] ' + (agent ? 'agent ' + agent + ' did at once, for member ' + me.id + ',' : 'member ' + me.id + ' approved') + ' proposal ' + p.n + ' of intent ' + p.answer + ' (' + act.key + ' through connection ' + r.conn.id + '): ' + (state === 'done' ? 'carried out' : 'not taken'));
      return { ok: true, state, stands: STANDS.name(state), said };
    } finally { await claim.free(nameOf(first)).catch(() => {}); }
  }
  /* What an answer hands over beside its words, each a proposal like any other (apps/7723776.learned.js): `rows`, what the action `key` of Mench itself is given for each, with the last day it is of use on, where it has one; `by`: who proposes it.
     One that cannot be proposed, or that this member declined before, is left out. Gives how many are kept */
  async function handOver(me, site, { by, answer, key, rows }) {
    const act = everyAct().find(a => a.key === key), us = act && await itself(me, site); if (!us) return 0;
    let n = Math.max(0, ...(await kept.of([N(answer)])).map(p => p.n)), made = 0;      // (a number each, among all that answer proposes: by it one is decided)
    for (const { until = '', ...w } of rows) try {
      const plan = await act.plan(us.client, w, { me, site, conn: us.conn }), p = await planned(act, plan, until); if (declined && await declined.before(me, { tells: p.tells, tool: p.act, with: p.with })) continue;
      await kept.keep(N(us.own.id), N(by), { answer: N(answer), conn: N(me.id), n: ++n, says: p.says, tells: p.tells, tool: p.act, about: p.on, with: p.with, changes: p.shows, until: p.until }); made++;
    } catch (e) { if (!(e instanceof PmsError)) log('[acts] what answer ' + answer + ' handed over was not kept: ' + kindOf(e)); }
    return made;
  }
  /* What an agent can change, for the page where its member says how far it may go: [{ id, handle, name, cover, outside }], the apps of Mench its intents name and then the services of the connections it may use, each once
     `uses`: those connections, by id */
  async function changes(me, agent, uses) {
    const out = new Map(), us = await itself(me, null, { agent }).catch(() => null), add = (id, outside) => { if (id && !out.has(id)) out.set(id, outside); }; for (const a of (us && us.acts) || []) if (alters(a) && !isOf(a, AGENTS)) { const its = appsOf(a), works = its.filter(id => us.works.has(id)); for (const id of works.length ? works : its) add(id, false); }
    for (const c of uses && uses.size ? await openable(me, new Set(), uses).catch(() => []) : []) if ((c.own && c.adapter.actsFor ? [...c.may.values()] : actsOf(c.adapter).filter(alters).flatMap(a => kindsOf(c.adapter, a).map(k => c.may.get(k)))).includes('write')) add(N(await born.idOf(q, c.adapter.born).catch(() => 0)), true);
    const of = new Map((out.size ? await mench.entities(q, { id: [...out.keys()] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), u])); return [...out].filter(([id]) => of.has(id)).map(([id, outside]) => ({ id, handle: of.get(id).handle, name: of.get(id).name, cover: of.get(id).cover, outside }));
  }
  return { acting, asked, waiting, decide, no, handOver, changes, named, lineFor, listOf, openable, looks, Say, LIST };
};
module.exports.objectIn = objectIn;
module.exports.wantsOf = wantsOf;
module.exports.MOST = MOST;
module.exports.FITS = FITS;
Object.assign(module.exports, { lineText, unsaid, became });
module.exports.inLines = inLines;
module.exports.SAYS = SAYS;
