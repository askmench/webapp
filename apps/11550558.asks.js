// App 11550558 on mench.com: Genie Tests (@GenieTests). What the cases ask of the rest of the site, and of the booking systems. What Mench is, in full: https://mench.com/about
'use strict';
/* Much of it is asked as a page asks it, of this same server, so that what a case looks at is what a person sees. The booking system itself is asked through the connection that brings it in, with a question
   that changes nothing, and answers in the words of 43017.js alone: another that cannot be asked so says nothing, and the case says that it did not answer.
   "There is none" is said only where somebody said so. What did not answer fails the case (told), and what is still being read, as right after a start, makes it one that could not look (reading): both are asked again
   when the others are done (apps/3904955.js). */
const mench = require('../interactions'), zones = require('../zones'), { INCLUDE } = require('../ids'), { heard, Later } = require('./3904955.says');
const Sx = require('../say');
const N = Number, low = s => String(s || '').toLowerCase(), day = v => String(v || '').slice(0, 10);
const reading = () => new Later(Sx('SayNotLookedAtWhatTheBookingSystemsHoldIsStillB5789', "Not looked at: what the booking systems hold is still being read"));
/** What the store of the homes says, once it is read @template T @param {T} got @returns {NonNullable<T>} */
const read = got => { if (!got || /** @type {any} */ (got).loading) throw reading(); return /** @type {any} */ (got); };
const soon = (p, ms, other = null) => Promise.race([Promise.resolve(p).catch(() => other), new Promise(done => { const t = setTimeout(() => done(other), ms); if (t.unref) t.unref(); })]);

/* x: { q, now, ids (born.js, idsOf), get (asks this server, apps/3904955.js), tree, portfolio, cleanings (7691979.js), tasks, inbox (3541686.js), stay (7966811.js), pms (3900164.js), spaces, agents (the store of 7694826.js), as: a member by their number, ways: how somebody is reached, apps: the pages
   there are, sites: every site, runs: whether a member may run every space } */
module.exports = x => {
  const { q } = x, now = x.now || Date.now, ids = x.ids;
  const entity = async who => (await mench.entities(q, typeof who === 'number' ? { id: who } : { named: String(who).replace(/^@/, '') }, 'id, handle, name, cover'))[0] || null;
  const included = async id => (await mench.links(q, { entity_in: id, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out')).map(l => N(l.entity_out));
  // somebody as the site knows them when they ask for something: a member, or one who has no account yet and would be one tomorrow
  const person = async who => { const u = await entity(who); return u && ((await x.as(N(u.id))) || { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover || '', admin: false }); };
  // the sites on which an agent welcomes whoever comes (7694826.greet.js), and the agents that do
  const welcomes = async () => { const at = await ids(['AgentThatWelcomes']), list = N(at.agentthatwelcomes) || 0, agents = list ? await included(list) : [];
    const all = await x.sites(), on = agents.length ? new Set((await mench.links(q, { entity_in: agents, entity_type: INCLUDE, entity_out: all.map(s => N(s.id)), alone: true }, 'entity_out')).map(l => N(l.entity_out))) : new Set(); return { agents, sites: all.filter(s => s.host && on.has(N(s.id))) }; };
  // what a page reads, asked for as a member: what it was told, or an error where it was told nothing
  const told = async (path, me) => { const at = path.split('?')[0], r = heard(await x.get(path, { me }), at); if (r.status !== 200 || !r.data) throw new Error(at + ': ' + r.status); return read(r.data); };
  // the connections that bring in stays, as Connectors shows them to this member
  const sources = async me => { const r = await told('/api/pms', me), all = r.connections || []; if (r.ready === false || all.some(c => c.reads && !c.totals)) throw reading(); const rows = all.filter(c => c.totals && c.totals.reservations > 0), at = rows.length ? await mench.entities(q, { named: rows.map(c => c.handle) }, 'id, handle') : [], of = new Map(at.map(u => [low(u.handle), N(u.id)]));
    return rows.map(c => ({ id: of.get(low(c.handle)), handle: c.handle, updates: !!c.updates, checked: c.checked })).filter(c => c.id); };
  const asking = async (c, work) => soon((async () => work(await x.pms.clientFor(c.id)))(), 12000);
  return {
    q, now, ids, get: x.get, tasks: x.tasks, portfolio: x.portfolio, cleanings: x.cleanings, spaces: () => x.spaces.now(), tree: x.tree, room: () => null,
    /** what every case of a run goes by: the day it is, the site the company of the homes signs in at, and which entities are connections */
    async prepare(m) {
      const { agents, sites } = await welcomes(), shape = await x.spaces.now(), at = await ids(['PMSConnections']), clock = await zones.now(q); m.today = zones.dayIn(clock.site, now()); m.agents = agents; m.sites = sites;
      const mine = await x.spaces.of(m.me), own = sites.filter(s => shape.byId.has(N(s.id)) && mine.runs.has(N(s.id))); m.home = own.find(s => x.spaces.under(shape, N(s.id), true).length) || own[0] || sites[0] || await x.site(); m.host = m.home.host;
      m.conns = new Set(await included(N(at.pmsconnections) || 0));
    },
    /** what this server answers somebody who asks for it at the address of their company */
    as: async (m, who, path) => { const me = await person(who); return me ? x.get(path, { me, host: m.host }) : null; },
    reachable: async who => { const u = await entity(who), w = u && await x.ways(N(u.id)); return !!w && w.emails.length + w.phones.length > 0; },
    /** whoever is in the space of the company or one below it, as Mench knows them, and no agent: [{ id, handle, name }] */
    people: async m => { const shape = await x.spaces.now(), top = N(m.home.id), { of } = await x.agents.held(), all = [...new Set([top, ...x.spaces.under(shape, top, true).map(N)].flatMap(id => [...((shape.byId.get(id) || {}).people || new Map()).keys()].map(N)))].filter(id => !of.has(id));
      return all.length ? (await mench.entities(q, { id: all }, 'id, handle, name')).map(u => ({ id: N(u.id), handle: u.handle, name: u.name })) : []; },
    runs: async id => { const s = await x.spaces.of({ id }); return s.boss || s.runs.size > 0; },
    /** whether every space somebody is in is one of these, and they run none */
    onlyIn: async (id, among) => { const s = await x.spaces.of({ id }); return !s.boss && !s.runs.size && [...s.in.keys()].every(t => among.has(t)); },
    /** the pages of these apps, by the handles they were born with: their address, and what they read */
    pathsOf: async born => { const at = await ids(born), by = new Map((await x.apps()).map(a => [low(a.handle), a])), rows = await mench.entities(q, { id: Object.values(at).map(N) }, 'id, handle'); return rows.map(u => by.get(low(u.handle))).filter(Boolean).map(a => ({ path: a.path, data: a.data })); },
    /** the stays ahead that name a building alone, or a listing that is no home */
    unhoused: async me => read(await x.portfolio.parked(me, { wait: 15000 })).rows.filter(b => b.state === 'parked'),
    homesOf: async (me, handle) => { const r = read(await x.portfolio.person(me, handle)); return (r.owns || r.listings || []).map(l => l.h); },
    sources,
    /** the stays that changed last, as the booking system has them: [{ code, in, out, sure, at }], or null where it did not say */
    changed: (c, n) => asking(c, async client => { const r = await client.get('/reservations', { limit: n, sort: '-lastUpdatedAt', fields: 'confirmationCode status checkInDateLocalized checkOutDateLocalized lastUpdatedAt' }), rows = r && (r.results || r.data); if (!Array.isArray(rows)) return null;
      return rows.map(b => ({ code: String(b.confirmationCode || ''), in: day(b.checkInDateLocalized), out: day(b.checkOutDateLocalized), sure: b.status === 'confirmed', at: Date.parse(b.lastUpdatedAt) || 0 })); }),
    /** the homes the booking system has: { n: how many, lacks: those this connection never brought in }, or null */
    homesThere: c => asking(c, async client => { const found = []; for (let skip = 0; skip < 2000; skip += 100) { const r = await client.get('/listings', { limit: 100, skip, fields: '_id active' }), rows = r && r.results; if (!Array.isArray(rows)) return null; found.push(...rows.filter(l => l.active !== false).map(l => String(l._id))); if (rows.length < 100) break; }
      const at = await ids(['Listings']), had = new Set((await mench.links(q, { entity_in: N(at.listings), entity_creator: c.id, entity_type: INCLUDE, alone: true, if: `split_part(l.value, E'\\n', 1) = ANY(:found::text[])`, given: { found } }, `split_part(l.value, E'\\n', 1) AS id`)).map(l => l.id)); return { n: found.length, lacks: found.filter(id => !had.has(id)).length }; }),
    /** the conversations whose guest wrote last: [{ time }] */
    /** which entities an AI model is told of where an intent of this member references this one alone: a Set of their numbers (apps/7723776.context.js, of) */
    packageOf: async (me, id) => new Set((await x.context.of({ me, p: { id: 0 }, them: { who: [N(me.id)] }, drafted: [N(id)], asker: false })).entities.map(e => N(e.id))),
    waiting: async (m, me) => { const b = read(await x.inbox.list(m.home, me, { kind: 'Conversations', order: 'oldest' })); if (b.waiting) throw reading(); return (b.threads || []).map(t => ({ time: t.time })); },
    /** the link of one stay whose space has pages for its guests: its word, or null */
    guestPage: async me => { const p = read(await x.stay.page(me)), row = p.on && (p.rows || []).find(r => r.link); return row ? { word: String(row.link).replace(/^.*#/, '') } : null; },
    openStay: async word => { const [stay, secret] = String(word).split(/\.(.*)/); const r = heard(await x.get('/api/gueststay', { method: 'POST', body: { stay, word: secret, link: word } }), '/api/gueststay'); return !!(r.status === 200 && r.data && r.data.ok && !r.data.over); },
    /** the loops that reference an app of the homes, with how the last run of each went */
    loops: async me => { const rows = (await told('/api/loops', me)).loops || [], homes = N((await ids(['AppsProperties'])).appsproperties) || 0, apps = homes ? await included(homes) : []; if (!rows.length || !apps.length) return [];
      const on = new Set((await mench.links(q, { with: { p: 'intent_in' }, entity_in: apps, entity_out: mench.NONE, intent_out: mench.NONE, 'p.hashtag': rows.map(l => l.hashtag) }, 'p.hashtag')).map(l => low(l.hashtag)));
      return rows.filter(l => on.has(low(l.hashtag)) && !l.paused).map(l => { const last = (l.views || [])[0]; return { hashtag: l.hashtag, trouble: !!last && last.state === 'trouble', why: last ? last.said : '' }; }); },
    /** each payroll of the last weeks: what it says it pays, and what the parts of each person come to */
    payrolls: async me => { const out = []; for (const done of ['', '&done=1']) { for (const p of ((await told('/api/payroll?view=all' + done, me)).rows || []).slice(0, 4)) { const d = await told('/api/payroll?space=' + encodeURIComponent(p.space.handle) + '&start=' + p.start, me), said = d.totals || {}, sum = {};
      for (const s of d.sheet || []) { const b = s.breakdown || {}; for (const part of [b.hourly, (b.fixed || {}).paid, (b.back || {}).paid, (b.added || {}).paid, (b.off || {}).paid]) for (const [cur, v] of Object.entries(part || {})) sum[cur] = (sum[cur] || 0) + N(v); }
      for (const cur of new Set([...Object.keys(said), ...Object.keys(sum)])) out.push({ hashtag: p.hashtag || p.start, sum: sum[cur] || 0, said: N(said[cur]) || 0 }); if (!Object.keys(said).length && !Object.keys(sum).length) out.push({ hashtag: p.hashtag || p.start, sum: 0, said: 0 }); } } return out; },
    /** the fee of the month that is going on, in each currency: what it says, and what its homes come to */
    fee: async me => { const r = await told('/api/geniebilling', me), m = (r.months || []).find(m => m.when === 'this'); if (!m || !Object.keys(m.totals || {}).length) return null; const off = Object.entries(m.totals).map(([cur, t]) => ({ cur, said: N(t.fee), sum: (r.props || []).reduce((n, p) => n + (N((p.fee || {})[cur]) || 0), 0) })).sort((a, b) => Math.abs(b.said - b.sum) - Math.abs(a.said - a.sum))[0];
      return { month: m.name, homes: (r.props || []).length, rate: r.rates && r.rates.commission, ...off }; },
    /** the agents the one that welcomes works with, by what its intents name: each by itself, or the group of agents it stands in. And whether an intent says how each works */
    agents: async m => { const { of } = await x.agents.held(), map = await x.agents.every(), named = [...new Set(m.agents.flatMap(a => ((map.get(a) || {}).names || []).map(n => n.id)))], groups = await x.agents.within(named), its = new Set([...named, ...[...groups.values()].filter(g => g.agents).flatMap(g => g.apps)].filter(id => of.has(id) && !m.agents.includes(id)));
      return [...its].map(id => ({ handle: of.get(id).handle, stands: ((map.get(id) || {}).own || []).length > 0 })); }
  };
};
module.exports.read = read;
