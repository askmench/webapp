// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). PMS Importer (@PMSImporter): a member connects the
// property management systems they use, and what those hold is brought onto Mench. This file is Mench's side of it; how
// one PMS is asked is a file of its own (apps/43017.js). Nothing here has a table of its own: a connection, its credentials and
// its token are entities and links like everything else.
//
//   @PMSApps          the PMSs, in Mench's order. Every app can be connected. One is spoken to by an adapter this code has for the handle
//                     it was born with (apps/43017.js for @Guesty), or by what an intent says of how it is asked (3900164.said.js). An app with
//                     neither is given the second as somebody connects it: it is built then, and they are connected with what they typed (3900164.builds.js)
//   @PMSCredentials   what a PMS asks for. A PMS lists the fields it needs under itself, in the order they are asked; the
//                     value of that link is the question in that PMS's own words, and where its answer is found. One that lists
//                     nothing it needs, and has no adapter yet, asks what any app gives (@WhatAnyAppGives): a key, two of them, an address
//   a connection      an entity the member makes ("Guesty Canada"), placed under @Connections and under its PMS. A member
//                     has as many as they like, several of one PMS or of different ones
//   its credentials   the value of the link that places the connection under each field, a private value
//                     (@PrivateValues). Never sent to a browser, never logged
//   its token         what the PMS gives for the credentials, kept the same way under @PMSAccessToken and used until it
//                     ends, so a server that restarts does not ask for another
//   its account       which account of the PMS it signs in to, by its number there, kept under @PMSAccount, with a fingerprint so the
//                     same account is not connected twice by one member. What it is called there is a link of its own, on the field of
//                     an account's name, said by the connection as its import says it. A PMS with no adapter cannot say which account its
//                     credentials open, so there the blind index is of the credentials themselves, on the first of them
//   removing one      takes back its place on the lists, its credentials and its token. The entity stays, and so does everything
//                     it imported: an import is written as the connection, which is how each data point says where it came from
//   a preview         counts what a connection holds, kind by kind (@PMSObjects), which fields the account really fills,
//                     and about how many entities and links bringing each kind in would write. It writes nothing, and keeps
//                     the names of fields only, never a value
//   an import         always after a preview: it brings in the kinds left ticked there, in full (apps/3900164.pmsimport.js writes them,
//                     as the connection). Only when a member starts one; one a server restart cut short is gone on with
//   what it brought   counted on Mench each time it is shown, and each import's own report is kept on the connection
//   its site          a connection belongs to the site it was made on (the domain of its own first interaction), for good, and
//                     is placed under that site's entity, as a member who signs up there is. Its member sees and manages
//                     it from every site they sign in on: wherever a preview, an import,
//                     an update, a schedule or a removal is asked for, it is written on the connection's own site, and
//                     what an import creates is placed under that site's entity (apps/3900164.pmsimport.js), so that site shares
//                     authority over it. A preview counts those links with the rest
//   its company       a connection imports for a company: an entity found by its name and
//                     chosen when the connection is made, required before anything is previewed or brought in, and kept
//                     once something was. The member must belong to it. The connection is placed under it, and which of
//                     the entities above it is its company is said by its link under @PMSCompanyOf, whose number is that
//                     entity's id. What an import creates is placed under the connection alone: the connection is what sits under the site, the company and its member (apps/3900164.pmsimport.js)
//   who belongs       a member belongs to a company when the company's side placed them under it: an Include link from
//                     the company to the member written by whoever runs it or made the company's entity. A
//                     link a member wrote themself (signing up on a site writes one) does not count. Whoever made the
//                     company's entity belongs to it too
//   who reads         the member who made a connection, and the members who belong to its company: they see what it
//                     brought in and open it, and nothing else. They do not see its credentials, and cannot preview,
//                     import, update, schedule or remove it. This holds while the app itself is still for some
//   an update         the same kinds as the last import, without a preview: when the member presses Update, or by itself
//                     when the member placed the connection under an option of @PMSUpdateSchedule (every hour, every day).
//                     A run with nothing changed writes nothing
//
//   a pricing tool    prices the listings of a PMS and has none of its own (PriceLabs, apps/3904545.js).
//                     Its connection is made, previewed, imported and updated like any other, but it makes no entity: each
//                     listing it holds is written on the listing a PMS connection of the same company already brought
//                     in, found by the PMS's own id for it. One that no such connection holds is left out, and named
//   its settings      the few things such a tool is steered by (a listing's base, minimum and maximum price, and whether
//                     it sends prices to the PMS) are asked for when they are needed, and changed from here: the change
//                     is shown old beside new, and sent only when whoever may connect apps confirms it there. Then the tool is
//                     read again and Mench takes what it holds; and each value they approved is a link of their own, from
//                     @PMSChanges to the listing, as whatever else is changed at an app from here (apps/3900164.changes.js)
//
//   a messaging app   holds phone numbers, and what is said through them (Twilio, apps/42935.js; WhatsApp, apps/20382.js). Its connection is made, previewed, imported and updated like any other: its numbers are
//                     objects, and what was said is a thread for each person a number talked with. Sending, the calls its
//                     service makes to Mench, and which numbers are answered here are apps/3541686.messaging.js, which writes through
//                     `take` below: one record, written as a whole run would write it. Read and write, for such an app,
//                     is what lets a text, a call or an answer be sent, and a number be switched over (`sends`)
//
// Who: the member who made a connection. While @PMSImporter sits under a superpower, whoever was given @MayConnectApps (rights.js); unlink it there
// and every member may connect their own.
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const often = require('../often');
const together = require('../together');
const { made, forget } = require('../memory'), rights = require('../rights');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const { BORN, idsOf, idOf, OWNER } = require('../born');
const spaces = require('../spaces'), { ROLE } = spaces;      // which spaces a member opens, and with them the connections shared with those; and what a link says of who is in one
const { PmsError } = require('./43017');
const entities = require('../entities');                // an option by every name it was ever called
const M = require('./3900164.pmsmodel');
const { DEPTHS } = require('./7723776.context');   // the choices of @ContextDepth: also how much an agent is told
const sides = require('./3900164.both'), Changes = require('./3900164.changes'), { marksIn, marksSaid } = Changes, Waits = require('./3900164.waits'), { LOOK } = require('./3900164.instep'), servers$ = require('./5707023.servers'), Said = require('./3900164.said'), Builds = require('./3900164.builds'), { KEEPER } = require('./3900164.keeps');
const crypto = require('crypto');
const N = Number;
const ID = require('../ids'), { INCLUDE, REMOVAL, ENTITY, FOLLOW, NEXT, CHOOSE, MENTION } = ID;
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const LISTS = ['PMSImporter', 'PMSApps', 'PMSConnections', 'PMSCredentials', 'PMSObjects', 'PMSAccessToken', 'PMSAccount', 'PMSAccountName', 'PMSCompanyOf', 'ConnectorGroups', 'PMSPriceChanges', 'PMSChanges', 'PMSChangedFrom', 'PMSHoldsInstead', 'PMSSaidOfAChange', 'PMSWhyChanged', 'PMSWebhook', 'PMSHowFarBack', 'ConnectorPermissions', 'ConnectorNone', 'ConnectorRead', 'ConnectorReadWrite', 'PMSLines', 'PMSActions', 'Workspaces', 'PMSCallsWaiting', ...require('./3900164.doing').LISTS, 'LeftToDelete', 'AppServers', 'WhereAKeyIsMade', 'PMSKeeper', 'KeptByNobody', 'LeavesWithAllOfIt', 'PMSTrouble', 'ConnectorAddress', 'ConnectorBuilding', 'ConnectorDrafted', 'ConnectorNotBuilt', 'WhatAnyAppGives', 'SiteOfItsMaker', 'NeverTakenByWhatIsBuilt'];
const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');      // a name a PMS goes by, brought to its letters: how a pricing tool's word for a PMS meets Mench's
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const PLAIN = /(id|username|domain|scope)$/;                 // a field born with such a handle is typed in the open (an account's number, a sign-in name, an address); every other one as a password. All are kept alike, as private values

// Which fields a kind really fills: for each path, how many of the sample's objects hold something there. Only names and
// counts leave this function. A key that is an id or a number stands for all such keys.
const keyName = k => /^[0-9a-f]{24}$/i.test(k) ? '{id}' : /^\d+$/.test(k) ? '{n}' : String(k).slice(0, 60);
function coverage(rows, most = 300) {
  const seen = new Map();
  for (const row of rows || []) {
    const mine = new Set();
    const walk = (v, path, depth) => {
      if (v === null || v === undefined || v === '') return;
      if (Array.isArray(v)) { if (!v.length) return; mine.add(path + '[]'); if (depth < 4) for (const x of v.slice(0, 25)) if (x && typeof x === 'object') walk(x, path + '[]', depth + 1); return; }
      if (typeof v === 'object') { const keys = Object.keys(v); if (!keys.length) return; if (path) mine.add(path); if (depth < 5) for (const k of keys) walk(v[k], path ? path + '.' + keyName(k) : keyName(k), depth + 1); return; }
      mine.add(path || '(value)');
    };
    walk(row, '', 0);
    for (const p of mine) seen.set(p, (seen.get(p) || 0) + 1);
  }
  return [...seen].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, most).map(([path, filled]) => ({ path, filled }));
}

/* Whether the report of a run is written. Of one the clock started that changed nothing and went well it is not (`quiet`), unless the last one there is says that it failed: that would go on being what is known of the connection. `last`: what that one says */
/** What a connection may do with a kind its member was not asked about: nothing, but where its app brings nothing in and its account is all there is. That one was connected to be looked at, and what would
    change something there waits for a yes of its member each time (apps/5699954.js). `asked`: whether there is a kind to be asked about; `changes`: whether something can be changed there. Pure */
const unasked = (kinds, born, asked, changes) => (born === 'PMSAccount' && !asked && kinds.some(k => k.born === born) ? (changes ? 'write' : 'read') : 'none');
const reported = (run, quiet, last) => !quiet || !!run.interactions || run.state !== 'done' || run.kinds.some(k => k.state !== 'done') || (last || {}).state === 'failed';

/* ---------- what is changed here of what a PMS keeps ---------- */
const KEPT = require('../numbers')({ most: 'CharactersInAnImportedField' });      // as long as what an import keeps of a field: a longer one would lose its end here
// whether a value is one its field takes: what is said where it is not, else ''
const fitsPms = (f, name, v) => {
  if (v === '') return f.must ? Sx('SayCannotBeLeftEmpty7qsc', "{} cannot be left empty", name) : '';
  if (f.is === 'time') return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? '' : Sx('SayIsATimeOfDaySuchAs16006i5s', "{} is a time of day, such as 16:00", name);
  if (f.is === 'whole') return /^\d{1,5}$/.test(v) ? '' : Sx('SayIsAWholeNumber8te6', "{} is a whole number", name);
  if (f.is === 'number') return (f.key[0] === '@' ? /^-?\d{1,15}(\.\d{1,6})?$/ : /^\d{1,7}(\.\d{1,2})?$/).test(v) ? '' : Sx('SayIsANumberSuchAs120Or119504fhk', "{} is a number, such as 120 or 119.50", name);
  if (f.is === 'date') return /^\d{4}-(0\d|1[0-2])-([0-2]\d|3[01])/.test(v) ? '' : Sx('SayIsADaySuchAs202701315c8t', "{} is a day, such as 2027-01-31", name);
  return v.length > KEPT.most ? Sx('SayIsCharactersAtMost92y1', "{} is {} characters at most", name, KEPT.most.toLocaleString('en-US')) : '';
};
/* What a change of one thing comes to: { set, from }, with nothing in them where there is none to send, and `nos`, [{ field, no }], what does not fit and why. `can`: what may be changed of it (writable); `was`:
   field → what its connection holds, of a list the entities on it; `olds`: the changes of it that still wait, were refused or ask, the oldest first. This one takes them in (`takes`): it says again what they set
   and it does not, and what was there before them. list = [{ field: a field's id, name, to }] */
function merged(can, was, olds, list) {
  const set = {}, from = {}, nos = [], lists = new Map([...can].filter(([, f]) => f.is === 'marks').map(([id, f]) => [f.key, { id, said: '', mine: '' }]));
  for (const it of list) {
    const f = can.get(N(it.field)); if (!f) continue;
    if (f.is === 'marks') { lists.get(f.key).mine = String(it.to || ''); continue; }
    const to = String(it.to ?? '').replace(/\r/g, '').trim(), no = fitsPms(f, it.name || f.key, to);
    if (no) nos.push({ field: N(it.field), no }); else { set[f.key] = to; from[f.key] = was.get(N(it.field)) || ''; }
  }
  const own = new Set(Object.keys(set)), takes = olds.filter(old => old.state !== 'asks' || Object.keys(old.both || {}).every(k => own.has(k)));      // (one that asks which of two values stands goes on asking, unless this one says what each of them is to be)
  for (const old of takes) for (const [k, v] of Object.entries(old.set || {})) if (lists.has(k)) lists.get(k).said += ' ' + v;
    else if (!(k in set)) { set[k] = v; from[k] = (old.from || {})[k] || ''; } else if (old.state === 'waiting') from[k] = (old.from || {})[k] ?? from[k];
  for (const k of Object.keys(set)) if (String(set[k]) === String(from[k])) { delete set[k]; delete from[k]; }      // changed back to what the PMS holds: nothing to send
  for (const [k, l] of lists) { const on = was.get(l.id) || new Set(), now = [...marksIn(l.said + ' ' + l.mine)].filter(([id, comes]) => comes !== on.has(id)); if (now.length) set[k] = marksSaid(now); }
  return { set, from, nos, takes };
}

const HOUR = require('../numbers')({ searches: 'SearchesOfAnImportAnHour', tries: 'ConnectionsTriedAnHour', begins: 'SignInsBegunAnHour', previews: 'PreviewsAnHour', imports: 'ImportsStartedAnHour',
  runs: 'RunsOfAScheduleAnHour', fields: 'ImportsOfFieldsAnHour', afresh: 'ListingsReadAfreshAnHour', asked: 'ListingsAskedAboutAnHour',
  prices: 'PriceChangesAnHour', changes: 'ChangesSentToAConnectionAnHour' });
const TYPED = require('../numbers')({ name: 'CharactersInAName' });      // how long what is typed may be: its window says the same
const READS = require('../numbers')({ rest: 'MinutesBetweenReadsOfTheRest', grace: ['MinutesAMissedReadIsMadeUp', 60000], glance: ['MinutesBetweenLooksAtListings', 60000],
  lost: 'MissingRecordsAskedForAtOnce', again: 'TimesASyncIsTakenUpAgain' });
const ROOM = require('../numbers')({ call: ['LargestCallOfAConnectionInMB', 1048576] }), MAIL = require('../numbers')({ back: ['DaysOfEmailReadBack', 86400000] });
module.exports = ({ pool, q, pub, sitekey, keys, freeHandle, asks = async (me, action) => rights.may(me, action), who: whoMay, everyone = async action => false, madeUp = async id => false, adapters = [], task = null, settled = null, reads = { who: async () => null, write: async () => ({ error: '' }) }, errands = null, letsIn = async () => {}, tell = null, told = async () => {}, log = () => {}, now = Date.now, moved = () => {}, home = 0, every = 0, speed = 1, siteOf = async () => null, claims = undefined, spaceOrder = async () => (await spaces.now()).tops, hookBase = '', syncs = true, saidBase = '', repo = '', lends = async () => null, keeps = async () => '', limits = [] }) => {
  const { Say, Refuse } = pub;
  const begins = often(Infinity, { now });                   // sign-ins begun an hour by one member: each may ask an app's maker for a place among its applications
  const tries = often(Infinity, { now });                    // pairs tried an hour by one member: a wrong pair is not guessed at
  const looks = often(Infinity, { now });                    // previews an hour by one member: each costs the PMS a few hundred requests
  const runs = new Map();                                    // connection id → its preview or its import as far as it has come. A preview is in memory only: it writes nothing
  const starts = often(Infinity, { now });                   // imports started an hour by one member
  const engine = require('./3900164.pmsimport')({ pool, q, pub, sitekey, keys, freeHandle, log, moved }), places = require('./3900164.places'), fromList = require('./3900164.named'), Several = require('./3900164.several');
  const doing = require('./3900164.doing')({ q, write: work => write(work), kinds: async () => (await engine.ids()).kind, now, log });      // how each connection is doing, as Mench holds it
  const Drop = require('./3900164.drop'), dropping = Drop({ q, write: work => write(work), at: () => ids(), kinds: async () => (await engine.ids()).kind, now, log, over: id => { forget(broughtIn(id)); moved(); },      // what a connection brought in of one kind, deleted because its member asked
    makers: async id => { const at = await ids(), conn = await connById(at, id); return conn ? { site: N(conn.site), all: [conn.id, ...await kinOf({ id: conn.creator }, at, conn)].map(N) } : null; } });
  const sayValue = require('./3900164.pmsimport').say;      // a value as an import writes it (trimmed, a list joined)
  const leaving = require('./3900164.leaves')({ q, write: work => write(work), home: () => N(home), limits, kinds: async () => [...(await engine.ids()).kind.values()], log });      // what goes with a connection that was removed
  // The member's earlier connections to the same account as this one, removed since: found by the account's blind index, which stays on a removed connection. One whose things are on their way out is met no more.
  const kinOfEach = async (at, conns) => { const out = new Map(conns.map(c => [N(c.id), []]));
    if (at.pmsaccount && conns.length) for (const r of await q(`SELECT DISTINCT m.id AS conn, c.id FROM unnest($2::bigint[], $4::bigint[]) m(id, maker) JOIN mench.active_links mine ON mine.entity_in = $1 AND mine.entity_out = m.id AND mine.entity_type = $3 AND mine.num IS NOT NULL AND ${LIVE('mine')}
      JOIN mench.active_links a ON a.entity_in = mine.entity_in AND a.num = mine.num AND a.entity_type = $3 AND ${LIVE('a')} AND a.entity_out <> m.id JOIN mench.active_entities c ON c.id = a.entity_out AND c.entity_creator = m.maker
      WHERE NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = $5 AND x.entity_out = c.id AND x.entity_type = $3 AND ${LIVE('x')}) ORDER BY 1, 2`, [at.pmsaccount, conns.map(c => N(c.id)), INCLUDE, conns.map(c => N(c.maker || c.creator)), at.leaveswithallofit || 0])) out.get(N(r.conn)).push(N(r.id));
    return out; };
  const kinOf = async (me, at, conn) => (await kinOfEach(at, [{ id: conn.id, creator: conn.maker || me.id }])).get(N(conn.id));
  // what a connection brought in, counted on Mench. (An import writes thousands of them: what was counted last is given meanwhile. `whole`: once it is over, it is counted for whoever asks)
  const broughtIn = id => 'what the connection ' + id + ' brought in', totalsOf = (id, whole = false) => { if (whole) forget(broughtIn(id)); return made(broughtIn(id), () => engine.totals(id), { of: [id], behind: true }); };
  // the kinds, as Mench names them: the entities under @PMSObjects, by the handles they were born with
  const kindsNamed = async at => at.pmsobjects ? mench.links(q, { with: { u: 'entity_out' }, entity_in: at.pmsobjects, entity_type: INCLUDE, alone: true }, WORD('u'), listOrder.UNDER('l')) : [];
  // the connectors that have no program of their own: each described by an intent (3900164.said.js)
  const said = Said({ q, home: () => N(home), approvers: async () => (whoMay ? whoMay('MayApproveConnectors') : []), programs: b => ((adapters.find(a => a.on && a.born.toLowerCase() === b) || {}).kinds || []).map(k => k.born).filter(k => k !== 'PMSAccount'), base: saidBase, log, now });
  const adapterFor = u => adapters.find(a => a.born.toLowerCase() === u.born || a.born.toLowerCase() === String(u.handle).toLowerCase()) || null;
  const word = u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' });
  const kindBorn = u => Object.keys(M.KINDS).find(k => k.toLowerCase() === u.born) || u.born;
  const WORD = a => `${a}.id, ${a}.handle, ${BORN(a)} AS born, ${a}.name, coalesce(${a}.cover, '') AS cover, split_part(coalesce(${a}.bio, ''), E'\\n', 1) AS about`;

  // The entities this file reads by the handles they were born with: { handle in lower case: id }. Empty until registry.js has written them.
  const ids = () => idsOf(q, LISTS);
  // While the app sits under a superpower it is for whoever may take the key action @MayConnectApps (rights.js); Mench says so, not this code.
  async function gated(app) {
    return !!app && (await mench.links(q, { with: { u: 'entity_in' }, entity_out: app, entity_type: INCLUDE, alone: true, if: `${BORN('u')} LIKE 'superpowerof%'` }, '1', '', 1)).length > 0;
  }
  const allowed = async (me, at) => !!me && (await asks(me, 'MayConnectApps') || !(await gated(at.pmsimporter)));

  // The categories of the connectors (AI agents, PMS, email, hospitality finance, and more to come): the lists Mench places under
  // @ConnectorGroups, in its order (apps/3900164.connectors.js), the AI agents first, since they do the most. Before that list is
  // written, and wherever it holds nothing, @PMSApps alone.
  async function groups(at) {
    const rows = at.connectorgroups ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.connectorgroups, entity_type: INCLUDE, alone: true }, WORD('u'), listOrder.UNDER('l')) : [];
    return rows.length ? [...rows].sort((a, b) => (b.born === 'aimodels') - (a.born === 'aimodels')) : at.pmsapps ? await mench.entities(q, { id: at.pmsapps }, WORD('u')) : [];
  }
  // Whether an entity is one of the apps the groups list: its own page lists the member's connections to it (the profile
  // says so, so the page asks for them there alone; pages that took seconds).
  async function isPms(id) {
    const at = await ids();
    if (!at.pmsapps) return false;
    const lists = (await groups(at)).map(g => N(g.id));
    return lists.length > 0 && (await mench.links(q, { entity_in: lists, entity_out: N(id), entity_type: INCLUDE, alone: true }, '1', '', 1)).length > 0;
  }
  // The apps as Mench lists them, group by group, each with the fields it asks for and whether this code can
  // speak to it. An app two groups list is the first one's.
  const pmss = async at => { if (!at.pmsapps) return []; const { stamp, by: described } = await said.all(); return made('the apps a connection is made to' + (stamp ? ', with those described: ' + stamp : ''), async () => {
    const lists = await groups(at), order = new Map(lists.map((g, i) => [N(g.id), i])), seen = new Set();
    const rows = (await mench.links(q, { with: { u: 'entity_out' }, entity_in: lists.map(g => g.id), entity_type: INCLUDE, alone: true }, `l.entity_in AS list, ${WORD('u')}`, listOrder.UNDER('l')))
      .sort((a, b) => order.get(N(a.list)) - order.get(N(b.list))).filter(r => !seen.has(N(r.id)) && seen.add(N(r.id)))
      .map(r => ({ ...r, group: lists[order.get(N(r.list))].handle }));
    const fields = rows.length && at.pmscredentials ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: rows.map(r => r.id), entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = :pmscredentials AND s.entity_out = l.entity_out AND s.entity_type = :include AND ${LIVE('s')})`, given: { pmscredentials: at.pmscredentials, include: INCLUDE } }, `l.entity_in AS pms, l.value AS says, ${WORD('u')}`, listOrder.UNDER('l')) : [];
    // every field a key is typed in: one that a description on Mench names is asked for, though nobody listed it under that app
    const typedIn = described.size && at.pmscredentials ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.pmscredentials, entity_type: INCLUDE, alone: true }, WORD('u')) : [];
    // what an app is asked that has no connector yet and lists nothing it needs: what any app gives, each question worded with its name
    const any = rows.length && at.whatanyappgives ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.whatanyappgives, entity_type: INCLUDE, alone: true }, `l.value AS says, ${WORD('u')}`, listOrder.UNDER('l')) : [];
    // where each app has a site of its maker's own: where whoever connects it looks for a key
    const homes = new Map(rows.length && at.siteofitsmaker ? (await mench.links(q, { entity_in: at.siteofitsmaker, entity_out: rows.map(r => r.id), entity_type: INCLUDE, entity_creator: [N(home), N(await idOf(q, OWNER))].filter(Boolean), alone: true }, 'l.entity_out AS id, l.value', 'l.id DESC')).map(x => [N(x.id), String(x.value || '').trim()]) : []);      // (of several the one that was said first)
    // where each app makes its keys: the page the window opens (written by the site itself, or by whoever made this Mench: a member types what they find there)
    const pages = new Map(rows.length && at.whereakeyismade ? (await mench.links(q, { entity_in: at.whereakeyismade, entity_out: rows.map(r => r.id), entity_type: INCLUDE, entity_creator: [N(home), N(await idOf(q, OWNER))].filter(Boolean), value: { like: 'https://%' }, alone: true }, 'l.entity_out AS id, l.value', 'l.id')).map(x => [N(x.id), String(x.value).trim()]) : []);
    // an app nothing here is written for, with a server of its own for AI models, is spoken to as one: what it asks for is worded as @MCPServer words it (apps/5707023.servers.js)
    const own = rows.find(r => (adapterFor(r) || {}).served), servers = own ? await servers$.read(q, at.appservers, N(home), rows.filter(r => !adapterFor(r)).map(r => N(r.id))) : new Map();
    return rows.map(r => {
      const has = adapterFor(r), own$ = has && !has.on ? has : null, d = own$ ? null : described.get(N(r.id)), s = has || d ? null : servers.get(N(r.id)), serves = s && s.way && s.way !== 'shut' ? way => adapterFor(own).served(r.name || r.handle, s.address, way) : null, adapter = own$ || (d && said.adapterOf(d, { ...word(r), born: r.born }, has && has.on)) || (serves && serves(s.way)), listed = fields.filter(f => N(f.pms) === N(serves ? own.id : r.id));
      // a question as this PMS words it: the first line of the link that lists the field under the PMS, then where the answer is found. Without one, the field's own name and description
      // (a third line, "optional": an answer that may be left empty, as everything an app asks before its connector is built is)
      const ask = f => { const [label, where, how] = String(f.says || '').replace(/\{\}/g, r.name || r.handle).split('\n'); return { ...word(f), born: f.born, name: oneLine(label, 60) || f.name || f.handle, about: oneLine(where, 240) || f.about || '', ...(String(how || '').trim() === 'optional' ? { optional: true } : {}) }; };
      // with no connector yet: what it says itself that it needs, else what any app gives. `mustSignIn`: its maker gives no key of an account by itself, so it is most likely signed in to
      if (!adapter) { const own = listed.map(f => ({ ...ask(f), key: f.born, secret: !PLAIN.test(f.born) })), must = own.filter(a => !a.optional), rest = any.filter(f => !must.some(a => a.id === N(f.id))).map(f => ({ ...ask(f), key: f.born, secret: !PLAIN.test(f.born), most: Said.LETTERS }));
        const signs = !must.length && !own.some(a => a.born === 'pmsapikey') && own.some(a => a.born === 'pmsusername'), pair = a => a.born === 'clientid' || a.born === 'clientsecret';
        // (there the two halves of an application made there come first, and a key is what it may give in their place)
        const gives = !signs ? rest : [...rest.filter(pair).map(a => ({ ...a, optional: undefined })), ...rest.filter(a => !pair(a)).map(a => ({ ...a, optional: true }))];
        return { ...word(r), group: r.group, adapter: null, asks: must.length ? [...must, ...rest.filter(a => a.optional)] : gives.length ? gives : own, any: (!must.length && rest.length > 0) || undefined, where: '', site: homes.get(N(r.id)) || '', mustSignIn: signs || undefined }; }
      // with an adapter: the fields it needs, each as Mench names it. One Mench does not list leaves the PMS unconnectable
      // (a link written while the app could only be asked for says "optional" and words the question for that: once the app is built, the field's own name and description stand, and only the adapter says what may be left empty)
      const built = f => { const x = ask(f); if (x.optional) { delete x.optional; x.name = f.name || f.handle; x.about = f.about || ''; } return x; };
      const app = adapter => { const asks = adapter.asks.map(a => { const f = listed.find(x => x.born === a.born.toLowerCase()) || (adapter.said && typedIn.find(x => x.born === a.born.toLowerCase())); return f ? { ...built(f), ...(a.name ? { name: oneLine(a.name, 60), about: oneLine(a.about, 240) } : {}), key: a.key, secret: a.secret === undefined ? !PLAIN.test(f.born) : !!a.secret, ...(a.set ? { set: a.set } : {}), ...(a.optional ? { optional: true } : {}), ...(N(a.most) > 0 ? { most: N(a.most) } : {}) } : null; });
        return { ...word(r), group: r.group, adapter: asks.every(Boolean) ? adapter : null, asks: asks.every(Boolean) ? asks : [], where: adapter.where || '', page: pages.get(N(r.id)) || '', steps: adapter.steps || [] }; };
      return serves ? { ...app(adapter), theirs: app(serves('')) } : app(adapter);      // (`theirs`: as the connections to it have it, whatever a new one is asked for today)
    });
  }); };
  // The connections a member made that are still on the list, newest last, each with the PMS that lists it.
  async function connectionsOf(me, at, all) {
    if (!me || !at.pmsconnections || !all.length) return [];
    const rows = await q(`${CONNS(at)} AND ${KEEPS(at)} = $4 ORDER BY c.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), me.id, at.pmscompanyof || 0]);
    return rows.map(r => connOf(r, all));
  }
  // A connection as Mench holds it: its PMS, when it was made, the site it belongs to (the domain of its own first
  // interaction) and the company it imports for (the number of its link under @PMSCompanyOf, written by whoever made it).
  // (`creator` is whoever keeps it: apps/3900164.keeps.js)
  const KEEPS = at => KEEPER('c', at.pmskeeper, home), CONNS = at => `SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, ${KEEPS(at)} AS creator, c.entity_creator AS maker, p.entity_in AS pms, (SELECT bc.time FROM mench.interactions bc WHERE bc.id = c.id) AS since, (SELECT bc.entity_domain FROM mench.interactions bc WHERE bc.id = c.id) AS site,
      (SELECT k.num FROM mench.active_links k WHERE k.entity_in = $5 AND k.entity_out = c.id AND k.entity_creator = ${KEEPS(at)} AND k.entity_type = $2 AND ${LIVE('k')} ORDER BY k.id LIMIT 1) AS company,
      ARRAY(SELECT k.num FROM mench.active_links k WHERE k.entity_in = $5 AND k.entity_out = c.id AND k.entity_creator = ${KEEPS(at)} AND k.entity_type = $2 AND ${LIVE('k')} ORDER BY k.id) AS companies
    FROM mench.active_links l JOIN mench.active_entities c ON c.id = l.entity_out JOIN mench.active_links p ON p.entity_out = c.id AND p.entity_in = ANY($3::bigint[]) AND p.entity_type = $2 AND ${LIVE('p')}
    WHERE l.entity_in = $1 AND l.entity_type = $2 AND ${LIVE('l')}`;
  const connOf = (r, all) => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, creator: N(r.creator), maker: N(r.maker), since: r.since, site: N(r.site) || home, company: N(r.company) || 0, spaces: [...new Set((r.companies || []).map(N).filter(Boolean))], pms: (p => (p && p.theirs) || p)(all.find(p => p.id === N(r.pms))) });
  // the spaces a connection belongs to: every one it was given, without its maker, who stands for a connection that is theirs alone
  const spacesOf = c => (c.spaces || []).filter(id => id && id !== c.creator);
  // The connections other members made that this member may read: those shared with a space they open (spaces.js).
  async function sharedWith(me, at, all) {
    if (!me || !at.pmsconnections || !at.pmscompanyof || !all.length) return [];
    const { opens } = await spaces.of(me); if (!opens.size) return [];
    const rows = await q(`SELECT x.* FROM (${CONNS(at)} AND ${KEEPS(at)} <> $4) x WHERE EXISTS (SELECT 1 FROM unnest(x.companies) w(id) WHERE w.id <> x.creator AND w.id = ANY($6::bigint[])) ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), me.id, at.pmscompanyof, [...opens]]);
    return rows.map(r => connOf(r, all));
  }
  // The connections shared with a space this member is in, or with one above it, whoever made them: which homes a form may ask them for (apps/3900242.homes.js). What
  // came through one that is shared above them is not theirs to read, and nothing of it is handed to them from here.
  async function around(me) {
    const at = await ids(); if (!me || !at.pmsconnections || !at.pmscompanyof) return []; const near = (await spaces.told(me)).map(t => t.id), all = near.length ? await pmss(at) : []; if (!all.length) return [];
    const list = (await q(`SELECT x.* FROM (${CONNS(at)}) x WHERE EXISTS (SELECT 1 FROM unnest(x.companies) w(id) WHERE w.id <> x.creator AND w.id = ANY($4::bigint[])) ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), near, at.pmscompanyof])).map(r => connOf(r, all)), kin = await kinOfEach(at, list);
    return list.map(c => ({ id: c.id, creator: c.creator, spaces: spacesOf(c), kin: kin.get(c.id) || [] }));
  }
  // The connections a member reads what was brought in of (every conversation in Messages, whatever entity it came by):
  // the ones they made, and the ones of the companies they belong to. Each with the earlier connections to the same
  // account, removed since, whose intents it took up.
  async function readable(me) {
    const at = await ids();
    if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), list = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)], kin = await kinOfEach(at, list), out = [];
    for (const c of list)
      out.push({ id: c.id, handle: c.handle, name: c.name, cover: c.cover, creator: c.creator, site: c.site, own: c.creator === me.id, company: N(c.company) || 0, spaces: c.spaces || [], app: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover, group: c.pms.group || '', born: (c.pms.adapter && c.pms.adapter.born) || '', lines: (c.pms.adapter && c.pms.adapter.lines) || undefined } : null, kin: kin.get(c.id) || [] });
    return out;
  }
  // Who reads what this connection brought in: whoever made it, and whoever a space it is shared with opens for. By their numbers
  async function readBy(connId) {
    const at = await ids(), conn = await connById(at, connId); if (!conn) return []; const all = await spaces.now(), out = new Set([conn.creator]);
    for (const w of spacesOf(conn)) { const t = all.byId.get(w); if (t) for (const id of new Set([...t.people.keys(), ...spaces.over(all, w).keys()].map(N))) if (!out.has(id) && (await spaces.of({ id })).opens.has(w)) out.add(id); }
    return [...out];
  }
  // Every connection a member may read, with what each is given, for the line an AI is told of them (apps/5699954.js, lineFor). Nothing of a credential, an account or an
  // address is read here: the name the member gave it, the service, the spaces it imports for, and the permission on each
  // kind. [{ id, handle, name, creator, own, spaces, ready, adapter, kinds: Map(born → 'none' | 'read' | 'write'), names: Map(born → name) }]. `of`: each that is to bring in this kind says too what it still
  // `waits` for (waitsFor), and what is `wrong` with it, as its line in Connectors does
  async function overview(me, { of = '' } = {}) {
    const at = await ids();
    if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), named = await kindsNamed(at), names = new Map(named.map(u => [kindBorn(u), u.name || u.handle])), out = [];
    const list = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)].slice(0, 60), said = await permsOfEach(at, list).catch(() => new Map());
    for (const c of list) {
      const adapter = (c.pms && c.pms.adapter) || null, perms = (adapter && said.get(c.id)) || new Map();
      out.push({ id: c.id, handle: c.handle, name: c.name, creator: c.creator, own: c.creator === me.id, spaces: (c.spaces || []).filter(w => w !== c.creator), ready: !!(adapter && c.company), service: c.pms ? c.pms.name : '', app: c.pms ? c.pms.id : 0, adapter,
        kinds: new Map([...perms].map(([born, v]) => [born, v.perm])), names, ...(of && (perms.get(of) || { perm: 'none' }).perm !== 'none' ? { waits: await waitsFor(at, c), wrong: trouble.says(c) } : {}) });
    }
    return out;
  }
  // What has to be done before anything comes in through a connection, by whoever made it: 'signin', to sign in at its app's maker; 'finish', to give an answer that is missing; '' where nothing has
  async function waitsFor(at, c) {
    const adapter = c.pms && c.pms.adapter; if (!adapter || !at.pmsaccount || await openOf(q, c, at.pmsaccount)) return ''; if (!adapter.signin || adapter.signin.some) return 'finish';
    const lent = await lentFor(c.pms, c.site, c.id), asks = c.pms.asks.filter(a => !a.optional && !a.set && !(lent && lent[a.key])).map(a => N(a.id)), had = new Set((asks.length ? await mench.links(q, { entity_in: asks, entity_out: c.id, entity_type: INCLUDE, alone: true }, 'entity_in') : []).map(r => N(r.entity_in))); return asks.every(id => had.has(id)) ? 'signin' : 'finish';
  }
  // The PMS connections a pricing tool's connection writes on: every connection still on the list that imports for the
  // same company through an adapter that makes its own objects, whoever in the company made it. Each with its PMS, the
  // names that PMS goes by, and the account it signs in to there. One whose account cannot be opened is passed over.
  async function sourcesOf(at, all, conn) {
    if (!conn.company || !at.pmsconnections || !at.pmscompanyof || !at.pmsaccount) return [];
    const rows = await q(`SELECT x.* FROM (${CONNS(at)}) x WHERE x.company = $4 AND x.id <> $6 ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), conn.company, at.pmscompanyof, conn.id]), out = [];
    for (const c of rows.map(r => connOf(r, all))) {
      if (!c.pms || !c.pms.adapter || c.pms.adapter.adopts) continue;
      const account = await accountOf(c);
      if (account) out.push({ id: c.id, handle: c.handle, name: c.name, pmsId: c.pms.id, account, names: [...new Set([c.pms.adapter.born, c.pms.handle, c.pms.name].map(plain).filter(Boolean))] });
    }
    return out;
  }
  // for an app with no listings of its own: what the listings those connections brought in hold in some fields (3900164.said.js)
  const holdingOf = (at, conn) => async keys => said.holding(await sourcesOf(at, await pmss(at), conn), await engine.ids(), keys);
  // Entities as the page names them: { id → { handle, name, cover } }.
  const entitiesSaid = async list => { const ids = [...new Set(list.map(N).filter(Boolean))]; return new Map((ids.length ? await mench.entities(q, { id: ids }, `id, handle, name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }])); };
  // A site as the page names it: its entity's handle, name and cover, and the address it answers at.
  // As Mench names it, with the address Mench gives it; the site a request came in on stands in when Mench has no such site.
  const siteSaid = async (id, known) => { const s = (await siteOf(id).catch(() => null)) || (known && N(known.id) === id ? known : null); return s ? { handle: s.handle || '', name: s.name || s.handle || '', cover: s.cover || '', host: s.host || '' } : { handle: '', name: Sx('SayAnotherSite12vb', "another {site}"), cover: '', host: '' }; };
  // What a connection holds of its service (what was typed, its token, what the calls of the service are signed with) is locked before it is written, and opened as it is used
  const shut = async (conn, text) => sitekey.lock(await keys(), conn, text), opened = async (conn, value) => sitekey.unlock(await keys(), conn, value);
  // Of all that connections ever held of their services, on any interaction, what lies there as it reads: [{ id, whose, value }]. Whatever ever stood under @PMSCredentials is asked for, the secret of
  // their calls, the four fields a site's own services had before there were connections, and the follows of AI models that held a key then (whose value is a list of them, each `k`)
  const BEFORE = [ID.OLD_TWILIO_TOKEN, ID.OLD_TWILIO_SID, ID.OLD_PAYPAL_SECRET, ID.OLD_PAYPAL_ID];
  const bare = async run => { const at = await ids(), asked = at.pmscredentials ? (await mench.interactions(run, { entity_in: at.pmscredentials, entity_type: INCLUDE, entity_out: mench.SOME }, 'DISTINCT entity_out AS id')).map(r => N(r.id)) : [];
    const open = { value: { unlike: sitekey.LOCKED + '%', over: '' }, entity_out: mench.SOME }, what = 'id, entity_out AS whose, value';
    return [...await mench.interactions(run, { ...open, entity_type: INCLUDE, entity_in: [...asked, at.pmsaccesstoken, at.pmswebhook].filter(Boolean), if: `EXISTS (SELECT 1 FROM mench.interactions x WHERE x.entity_in = :list AND x.entity_out = c.entity_out AND x.entity_type = :include)`, given: { list: at.pmsconnections || 0, include: INCLUDE } }, what),
      ...await mench.interactions(run, { ...open, entity_in: BEFORE, entity_type: { not: [FOLLOW] } }, what), ...await mench.interactions(run, { ...open, entity_type: FOLLOW, if: `c.value LIKE '%"k":"%'` }, what)]; };
  const openOf = async (run, conn, field) => {                // the latest value a connection holds under a field. Null when there is none, or none that opens
    const [l] = await mench.links(run, { entity_in: field, entity_out: conn.id, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'id, value', 'id + 0 DESC', 1), text = l ? await opened(conn.id, l.value) : null;
    return text === null ? null : { link: N(l.id), text };
  };
  // which account of its app a connection signs in to, by its number there; '' where none is kept, or none opens
  const accountOf = async conn => { const { pmsaccount } = await ids(), a = pmsaccount ? await openOf(q, conn, pmsaccount) : null; return a ? a.text : ''; };
  // what it is called there: said by the connection itself, where no import has said it yet
  const calledThere = async (run, site, at, id, name) => { const text = oneLine(name, 120); if (at.pmsaccountname && text && !(await mench.links(run, { entity_in: at.pmsaccountname, entity_out: id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) await add(run, site, id, INCLUDE, { entity_in: at.pmsaccountname, entity_out: id, value: text }); };
  // the same of several connections, each under a field of its own, in one question: [[connection, field]] → Map(connection → text)
  const openOfEach = async list => { const field = new Map(list.filter(([, f]) => f)), out = new Map(); for (const l of field.size ? await mench.links(q, { entity_in: [...new Set(field.values())], entity_out: [...field.keys()], entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.entity_in, l.entity_out, l.value', 'l.id') : []) if (N(l.entity_in) === field.get(N(l.entity_out))) out.set(N(l.entity_out), l.value);
    for (const [id, value] of out) { const text = await opened(id, value); if (text === null) out.delete(id); else out.set(id, text); } return out; };

  async function write(work) {
    const out = await together(pool, work);
    moved(); return out;
  }
  const add = async (run, site, by, type, c) => await mench.write(run, site.id, by, type, { entity_in: c.entity_in, entity_out: c.entity_out, num: c.num, value: c.value, replaces: c.replaces });

  // The kinds a connection holds something of, as Mench names them, each with how many.
  const named$ = (t, named) => named.filter(k => t.kinds[kindBorn(k)] > 0).map(k => ({ handle: k.handle, name: k.name || k.handle, cover: k.cover || '', n: t.kinds[kindBorn(k)], opens: ['object', 'intent'].includes((M.KINDS[kindBorn(k)] || {}).as) }));
  /* The services among the apps (apps/6287.js), for whoever looks, each with its group, the skill by which an AI model works in it (`skill`), and how many connections to it this member reads (`n`), with how many of theirs ask for
     something: to be signed in to, a space, another key, or a reading that failed (`bad`). `building`: how it is asked is found out as they connect it. `may`: they may connect one. `only`: one app alone, by its handle, or those of a Set of numbers.
     For the server itself: `adapter`, and `held`, the app each connection is to */
  // how the connectors stand that these connections wait for: Map(the app's number → what 3900164.builds.js says of it)
  const standsOf = async (conns, may = false) => { const by = new Map(); for (const c of conns) if (c.pms && !c.pms.adapter) by.set(c.pms.id, [...(by.get(c.pms.id) || []), c]); return builds.stands([...by].map(([id, waits]) => ({ id, conns: waits })), may); };
  async function catalog(me, only = '') {
    const at = await ids(); if (!at.pmsimporter || !at.pmsapps) return { may: false, groups: [], list: [], held: new Map() };
    const all = await pmss(at), may = await allowed(me, at), mine = may ? await connectionsOf(me, at, all) : [], theirs = me ? await sharedWith(me, at, all).catch(() => []) : [];
    const live = mine.filter(c => c.pms && c.pms.adapter).map(c => c.id), opened$ = new Set(live.length && at.pmsaccount ? (await mench.links(q, { entity_in: at.pmsaccount, entity_out: live, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'DISTINCT entity_out AS id')).map(r => N(r.id)) : []);
    const stuck = c => !opened$.has(c.id) || !c.company || (runs.get(c.id) || {}).state === 'failed', held = new Map(), n = new Map(), bad = new Map(), stands$ = await standsOf(mine).catch(() => new Map());
    for (const c of [...mine, ...theirs]) if (c.pms) { held.set(c.id, c.pms.id); n.set(c.pms.id, (n.get(c.pms.id) || 0) + 1); }
    // (one whose app has no connector yet asks for its member where that could not be built, waits for another key, or for an AI model that can build it)
    for (const c of mine) if (c.pms && (c.pms.adapter ? stuck(c) : ['failed', 'key', 'ai'].includes((stands$.get(c.pms.id) || {}).state))) bad.set(c.pms.id, (bad.get(c.pms.id) || 0) + 1);
    return { may, held, groups: (await groups(at)).map(g => ({ handle: g.handle, name: g.name || g.handle, models: g.born === 'aimodels' || undefined })),
      list: all.filter(p => !only || (typeof only === 'string' ? p.handle.toLowerCase() === only.toLowerCase() : only.has(p.id))).map(p => ({ id: p.id, handle: p.handle, name: p.name, cover: p.cover, about: p.about, group: p.group, adapter: p.adapter, skill: (p.adapter && p.adapter.skill) || undefined, acts: !!(p.adapter && (p.adapter.acts || p.adapter.actsFor)),
        building: (n.has(p.id) && builds.jobs.has(p.id)) || undefined, n: n.get(p.id) || undefined, bad: bad.get(p.id) || undefined })) };
  }
  // The services a member is connected to, by a connection of their own or by one of a space they are in, however it stands: the numbers of their entities
  async function linked(me) {
    const at = await ids(); if (!me || !at.pmsimporter || !at.pmsapps) return new Set(); const all = await pmss(at), [mine, theirs] = await Promise.all([allowed(me, at).then(may => (may ? connectionsOf(me, at, all) : [])), sharedWith(me, at, all).catch(() => [])]);
    return new Set([...mine, ...theirs].filter(c => c.pms).map(c => c.pms.id));
  }
  // What a connection can be made to today, for whoever looks at the site before they have an account (Genie Home, apps/7970506.js): the groups, and every service Mench speaks to. `open`: whoever signs up may connect one
  async function shelf() {
    const at = await ids(); if (!at.pmsimporter || !at.pmsapps) return { open: false, groups: [], list: [] };
    return { open: !(await gated(at.pmsimporter)) || await everyone('MayConnectApps'), groups: (await groups(at)).map(g => ({ handle: g.handle, name: g.name || g.handle, models: g.born === 'aimodels' || undefined })), list: (await pmss(at)).filter(p => p.adapter).map(p => ({ handle: p.handle, name: p.name, cover: p.cover, about: p.about, group: p.group })) };
  }
  // What the page opens with: may this member use it, the PMSs, and their own connections. Never a credential. `only`: one app alone, by its handle, with the connections to it; or '*', the connections and the apps they are to
  async function state(site, me, only = '') {
    const at = await ids();
    if (!at.pmsimporter || !at.pmsapps) return { ok: true, ready: false, allowed: false, pmss: [], connections: [] };
    const all = (await pmss(at)).filter(p => !only || only === '*' || p.handle.toLowerCase() === only.toLowerCase()), may = await allowed(me, at);
    // every connection the member made, on whichever site this is asked: the ones that belong to this site first. Each says the site it belongs to. And what the companies the member belongs to brought in through other
    // members' connections: read, and nothing more. Not kept behind the app's own gate
    const [every$, theirs, offered, how] = await Promise.all([may ? connectionsOf(me, at, all) : [], me ? sharedWith(me, at, all).catch(() => []) : [], kindsNamed(at), spaces.of(me)]), { opens } = how;
    const mine = [...every$.filter(c => c.site === site.id), ...every$.filter(c => c.site !== site.id)], sited = new Map(await Promise.all([...new Set([...mine, ...theirs].map(c => c.site))].map(async id => [id, await siteSaid(id, site)])));
    const called = await entitiesSaid([...mine, ...theirs].flatMap(c => [c.company, c.creator, ...(c.spaces || [])]));
    // Everything below is asked of all of them at once, or kept for as long as Mench says the same: asked of one connection after another, it took seconds to open the page.
    // (`texts`: what tells each apart, the account's name as its app gave it, or, where the app cannot be asked yet, the first answer that was typed in the open)
    const live$ = c => !!(c.pms && c.pms.adapter), tells = c => (live$(c) ? at.pmsaccount : ((c.pms ? c.pms.asks : []).find(x => !x.secret && x.born !== 'connectorrequestscope') || {}).id), each = [...mine, ...theirs], own = mine.map(c => c.id), of$ = (list, work, none) => (list.length ? work().catch(() => none) : none);
    const [texts, names, stood, totals, named, going, permsEach, counted, plan, set, hooked, open$, depths] = await Promise.all([openOfEach(each.map(c => [c.id, N(tells(c))])), openOfEach(each.filter(live$).map(c => [c.id, at.pmsaccountname])), of$(each, () => doing.all(at), new Map()), Promise.all(each.map(async c => [c.id, await totalsOf(c.id).catch(() => null)])).then(list => new Map(list)), offered,
      of$(own, () => dropping.under(), new Map()), of$(own, () => permsOfEach(at, mine.filter(live$)), new Map()), of$(own, () => engine.customCounts(own), new Map()), of$(own, () => engine.schedules(), { options: [] }), of$(own, () => engine.scheduled(own), []),
      of$(at.pmswebhook ? own : [], async () => new Set((await mench.links(q, { entity_in: at.pmswebhook, entity_out: own, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id))), new Set()), of$(at.pmschanges ? mine.filter(c => live$(c) && c.pms.adapter.writes) : [], () => changes.open(q, at), []),
      Promise.all(mine.filter(c => live$(c) && c.pms.adapter.asked).map(async c => [c.id, await toldOf(c).catch(() => 0)])).then(list => new Map(list))]);
    const sum$ = t => (t ? { properties: t.properties, people: t.people, reservations: t.reservations, intents: t.intents || 0, kinds: named$(t, named) } : null), last$ = id => { const { last } = stood.get(id) || {}; return last ? { at: last.at, state: last.state } : null; };
    const shared = theirs.map(c => ({ handle: c.handle, name: c.name, cover: c.cover, since: c.since, account: names.get(c.id) || '', pms: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover } : null, site: sited.get(c.site),
      spaces: spacesOf(c).filter(id => opens.has(N(id))).map(id => called.get(id)).filter(Boolean), by: called.get(c.creator) || null, totals: sum$(totals.get(c.id)), last: last$(c.id), lines: (!!(c.pms && c.pms.adapter && c.pms.adapter.lines) && picks(me, c, how)) || undefined }));
    const accounts = new Map(), brought = new Map(), readsOf = new Map(), unfinished = new Set();
    for (const c of mine) {
      const live = live$(c), a = texts.get(c.id), t = totals.get(c.id), { under, whole } = stood.get(c.id) || {}, ad = live ? c.pms.adapter : null; accounts.set(c.id, !a ? '' : live ? names.get(c.id) || '' : oneLine(a, 120)); if (live && !a && !(ad.signin && !ad.signin.some)) unfinished.add(c.id);      // (asked for before its app could be connected)
      // what it does with each kind its app holds: none, read, or read and write; how many of it Mench holds; how often it is read whole, and whether its app calls about it
      const perms = permsEach.get(c.id) || new Map();
      const elements = live ? offers(ad).map(k => { const u = named.find(x => x.born === k.born.toLowerCase()); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '', perm: (perms.get(k.born) || {}).perm || 'none', sends: mayChange(ad, k.born), answers: (mayChange(ad, k.born) && !!M.KINDS[k.born].thread) || undefined, n: t ? N(t.kinds[k.born]) || 0 : 0, goes: (going.get(c.id) || new Set()).has(k.born) || undefined, drops: Drop.drops(k.born) || undefined, opens: ['object', 'intent'].includes(M.KINDS[k.born].as), every: instep.looksAt(c.id, ad, k.born) ? instep.every() : paceOf(ad, k.born), looked: instep.looksAt(c.id, ad, k.born) || undefined, calls: !!(ad.one && ad.one[k.born] && (ad.hooks || ad.poll)), arrives: M.KINDS[k.born].arrives || undefined } : null; }).filter(Boolean) : undefined;
      if (live) readsOf.set(c.id, offers(ad).filter(k => reading((perms.get(k.born) || {}).perm)).map(k => k.born));
      const fieldKinds = live ? offers(ad).filter(k => (M.KINDS[k.born] || {}).as === 'field') : [], own$ = counted.get(c.id) || {}, last = last$(c.id), on = set.find(x => x.conn === c.id);
      brought.set(c.id, { custom: fieldKinds.length ? fieldKinds.map(k => ({ born: k.born, n: N(own$[k.born]) || 0, perm: (perms.get(k.born) || {}).perm || 'none' })) : undefined, totals: sum$(t),
        last, cut: !!under && !runs.has(c.id), updates: !!((last || whole) && live), checked: whole ? new Date(whole).toISOString() : null, elements, settled: live ? perms.size > 0 : undefined, every: on ? on.option.handle : '', told: depths.get(c.id) });      // (cut: a mark with no run, an import that was given up on)
    }
    // both ways: whether the PMS calls when something changes, how many calls came today and on the day before, and what was changed here that the PMS has not taken
    const both = new Map(await Promise.all(mine.map(async c => {
      const ad = live$(c) ? c.pms.adapter : {}, hk = ad.hooks || ad.poll, stands$ = readsOf.has(c.id) ? await instep.says(at, c, readsOf.get(c.id)) : {}; if (!hk && !ad.writes) return [c.id, stands$];
      const asks = !!(ad.poll && !ad.hooks), ch = state => open$.filter(x => x.c === c.id && x.state === state).length, came = hk && !asks ? await doing.calls(at, c) : { today: 0, before: 0, last: mailAsked.get(c.id) || 0 };      // (asks: a mailbox is asked for what is new, a PMS calls when something changes)
      return [c.id, { calls: hk ? { can: true, ...(asks ? { asks: true, mail: !!ad.poll.mail } : ad.hooks.press ? { press: true, hand: !!ad.hooks.hand } : {}), on: hooked.has(c.id), count: came.today, before: came.before, last: came.last ? new Date(came.last).toISOString() : null } : undefined,
        changes: ad.writes ? { waiting: ch('waiting'), refused: ch('refused'), asks: ch('asks') || undefined } : undefined, ...stands$ }];
    })));
    // whom each serves: how many people read it, and who could take it over if whoever keeps it were gone. And what is wrong with one, and whether anybody keeps it
    const stands = new Map(), all$ = await spaces.now(), read$ = c => { const out = new Set([c.creator]); for (const w of spacesOf(c)) { const t = all$.byId.get(w); if (t) for (const id of [...t.people.keys(), ...spaces.over(all$, w).keys()]) out.add(N(id)); } return out.size; };
    for (const c of [...mine, ...theirs]) { const heirs = await keeping.runners(c); stands.set(c.id, { people: read$(c), heirs, wrong: trouble.says(c), alone: keeping.says(c) }); }
    const heirs$ = await entitiesSaid([...stands.values()].flatMap(x => x.heirs.slice(0, 6))), stand$ = c => { const { heirs, ...x } = stands.get(c.id); return { ...x, heirs: heirs.length, heir: heirs.slice(0, 6).map(id => heirs$.get(id)).filter(Boolean) }; };
    for (const x of shared) { const c = theirs.find(y => y.handle === x.handle), t = c && stands.get(c.id); if (t) { x.alone = t.alone; x.wrong = t.wrong; x.take = (t.alone && me && !me.viaKey && may && (t.heirs.includes(me.id) || (await spaces.of(me)).boss)) || undefined; } }
    // the connections to a server that asks for a sign-in only of its own accord: which of them were signed in to
    const some = mine.filter(c => c.pms && c.pms.adapter && c.pms.adapter.signin && c.pms.adapter.signin.some).map(c => c.id), signedAt = new Set(some.length ? (await mench.links(q, { entity_in: at.pmsaccesstoken, entity_out: some, entity_type: INCLUDE, alone: true }, 'DISTINCT entity_out AS id')).map(r => N(r.id)) : []);
    const told = only === '*' ? all.filter(p => mine.some(c => c.pms && c.pms.id === p.id)) : all;
    // how what is being built stands, for whoever waits for it; and what an app asks now, where its connector waits for another key or it is the one this is about, with who of its member's would build it
    const built = await standsOf(mine, !!me && !me.viaKey && await asks(me, 'MayApproveConnectors')).catch(e => { log('[pms] how the connectors being built stand was not read: ' + String(e && e.message).slice(0, 160)); return new Map(); });
    const one = only && only !== '*' && told.length === 1 && !told[0].adapter ? told[0].id : 0, by = one && may && !me.viaKey ? await builds.whoWould(me).catch(() => null) : null;
    for (const [i, p] of told.entries()) if (!p.adapter && (p.id === one || (built.get(p.id) || {}).state === 'key')) told[i] = await askedNow(p).catch(() => p);
    // of one that waits to be finished: which of the answers it asks for are kept already, and never what one says
    const signs$ = c => !!(c.pms && c.pms.adapter && c.pms.adapter.signin && !c.pms.adapter.signin.some && !accounts.get(c.id)), left = mine.filter(c => c.pms && (unfinished.has(c.id) || signs$(c) || (built.get(c.pms.id) || {}).state === 'key')), fields = new Map(told.flatMap(p => p.asks.map(a => [a.id, a.handle]))), had$ = new Map();
    if (left.length && fields.size) for (const r of await mench.links(q, { entity_in: [...fields.keys()], entity_out: left.map(c => c.id), entity_type: INCLUDE, alone: true }, 'entity_in, entity_out')) had$.set(N(r.entity_out), [...(had$.get(N(r.entity_out)) || []), fields.get(N(r.entity_in))]);
    // what nobody has to type here, since the site lends it: { the app's number: its answers }
    const lent$ = new Map(); for (const p of told) if (p.adapter && p.adapter.does && p.adapter.does.includes('signin')) { const l = await lentFor(p, N(site.id)); if (l) lent$.set(p.id, l); }
    const asked = (p, a) => !(lent$.get(p.id) || {})[a.key];
    for (const c of left) if (signs$(c) && c.pms.asks.some(a => !a.optional && !a.set && asked(c.pms, a) && !(had$.get(c.id) || []).includes(a.handle))) unfinished.add(c.id);      // (it is signed in to once nothing is missing)
    const came = me ? cameBack.get(me.id) : null; if (came && now() - came.at >= 30000) cameBack.delete(me.id);      // back from a sign-in at an app's maker: what came of it, for the half minute after
    return { ok: true, ready: true, allowed: may, signedIn: !!me, ...(came && now() - came.at < 30000 ? { came: { ok: came.ok, say: came.say, connection: came.connection, at: came.at } } : {}), gated: await gated(at.pmsimporter), site: await siteSaid(site.id, site), shared, schedules: plan.options.map(o => ({ handle: o.handle, name: o.name, cover: o.cover })),
      // the groups, each as Mench names it, with its apps in Mench's order: the page shows a dropdown for each (born:
      // what the group was born as, by which the page knows @AIModels, whose models are the AI apps)
      groups: (await groups(at)).map(g => ({ handle: g.handle, born: g.born, name: g.name || g.handle, cover: g.cover || '', about: g.about || '', apps: told.filter(p => p.group === g.handle).map(p => p.handle) })),
      pmss: told.map(p => ({ handle: p.handle, name: p.name, cover: p.cover, about: p.about, group: p.group, connectable: p.asks.length > 0 || !!(p.adapter && p.adapter.keyless), reads: !!p.adapter, open: (p.adapter && p.adapter.keyless) || undefined, adopts: (p.adapter && p.adapter.adopts) || undefined, said: (p.adapter && p.adapter.said) || undefined, sentTo: (p.adapter && p.adapter.hosts && !p.adapter.keyless && p.adapter.hosts) || undefined, own: (p.adapter && p.adapter.own) || undefined, build: built.get(p.id), ...(p.adapter ? {} : { site: p.site || undefined, first: true, any: p.any, by: p.id === one ? by : undefined, sentTo: p.sentTo, mustSignIn: p.mustSignIn, returns: returnTo() }), where: p.where, page: p.page || undefined, steps: p.steps && p.steps.length ? p.steps : undefined, paste: (p.adapter && p.adapter.paste) || undefined, example: (p.adapter && p.adapter.example) || undefined,
        // an app the member signs in to at its maker (a mailbox at Google): the address its maker sends them back to, which its application has to list (none where the sign-in is begun by a question, as at Plaid); how far back it may be asked to go, in days, and whether it reads what is ahead too
        ...(p.adapter && p.adapter.signin && !p.adapter.signin.some ? { signs: true, lent: lent$.has(p.id) || undefined, returns: p.adapter.signin.begin || lent$.has(p.id) ? undefined : returnTo(), back: p.adapter.back || undefined, backFor: (p.asks.find(a => a.key === p.adapter.backFor) || {}).handle, ahead: p.adapter.ahead || undefined, mail: !!(p.adapter.poll && p.adapter.poll.mail) } : {}),
        // one with a server of its own that signs its members in: with an application of the member's, where it takes no other
        ...(p.adapter && ['signin', 'own'].includes(p.adapter.own) ? { signs: true, lent: lent$.has(p.id) || undefined, returns: p.adapter.own === 'own' && !lent$.has(p.id) ? returnTo() : undefined } : {}),
        // a messaging app: how far back its texts and calls may be asked for, and that its numbers can be answered on Mench (apps/3541686.messaging.js)
        ...(p.adapter && !p.adapter.signin && p.adapter.back ? { back: p.adapter.back } : {}), ...(p.adapter && p.adapter.lines ? { lines: p.adapter.lines } : {}),
        // what can be chosen before a preview: every kind its adapter reads but the account itself, which is always brought in
        kinds: p.adapter ? offers(p.adapter).map(k => { const u = offered.find(x => x.born === k.born.toLowerCase()); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '', sends: mayChange(p.adapter, k.born), answers: (mayChange(p.adapter, k.born) && !!M.KINDS[k.born].thread) || undefined, every: paceOf(p.adapter, k.born), calls: !!(p.adapter.one && p.adapter.one[k.born] && (p.adapter.hooks || p.adapter.poll)) } : null; }).filter(Boolean) : undefined, asks: p.asks.filter(a => !a.set && asked(p, a)).map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, secret: a.secret, optional: a.optional || undefined, most: a.most || undefined })) })),
      connections: mine.map(c => ({ handle: c.handle, name: c.name, cover: c.cover, since: c.since, account: accounts.get(c.id) || '', reads: !!(c.pms && c.pms.adapter), lines: (c.pms && c.pms.adapter && c.pms.adapter.lines) || undefined, perf: counts(c) || undefined, signs: !!(c.pms && c.pms.adapter && c.pms.adapter.signin && (!c.pms.adapter.signin.some || signedAt.has(c.id))) || undefined, signin: (!!(c.pms && c.pms.adapter && c.pms.adapter.signin && !accounts.get(c.id)) && !unfinished.has(c.id)) || undefined, finish: unfinished.has(c.id) || undefined, kept: had$.get(c.id), site: sited.get(c.site), here: c.site === site.id, company: called.get(c.company) || null, spaces: spacesOf(c).map(id => called.get(id)).filter(Boolean), pms: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover } : null, ...(c.pms && built.has(c.pms.id) ? { build: built.get(c.pms.id) } : {}), run: brief(runs.get(c.id)), ...stand$(c), ...brought.get(c.id), ...(both.get(c.id) || {}) })) };
  }

  /* ---------- the company a connection imports for ---------- */
  // An entity that can stand as a company: not something an import made (an opaque object), not a connection, not the member.
  const OPAQUE = `^S[0-9a-f]{14}$`;
  const COMPANY_OK = (u, me, conns) => `${u}.handle !~ '${OPAQUE}' AND ${u}.id <> ${me} AND NOT EXISTS (SELECT 1 FROM mench.active_links cx WHERE cx.entity_in = ${conns} AND cx.entity_out = ${u}.id AND cx.entity_type = ${INCLUDE})`;
  const searches = often(Infinity, { now });
  // Spaces by name, for the window that connects: with nothing typed, the ones the member opens, as they stand in Spaces; typed, any entity that can stand as a space, theirs first
  async function companies(site, me, text) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    if (!searches(me.id, HOUR.searches)) throw new Say(Sx('SayThatIsALotOfSearchesInOneHourTryAgainALittle6652', "That is a lot of searches in one hour. Try again a little later"));
    const typed = oneLine(String(text || '').replace(/^@/, ''), 60), p = await spaces.now(), { opens, boss } = await spaces.of(me), starts = await asks(me, 'MayStartSpaces');      // (an entity of theirs becomes a space by being chosen: for whoever may start one)
    const COLS = `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about`;
    const line = (list, out = []) => { for (const id of list) { if (opens.has(id) && !p.byId.get(id).archived) out.push(id); line(p.byId.get(id).kids, out); } return out; }, theirs = typed.length < 2 ? line(await spaceOrder(me)).slice(0, 30) : [];
    const rows = typed.length < 2 ? (theirs.length ? await mench.entities(q, { id: theirs, given: { theirs } }, `${COLS}, true AS belongs`, 'array_position(:theirs::bigint[], u.id)') : [])
      : await mench.entities(q, { if: `${COMPANY_OK('u', ':me', ':pmsconnections')} AND (lower(coalesce(u.name, '')) LIKE :x OR lower(u.handle) LIKE :x)`, given: { me: me.id, pmsconnections: at.pmsconnections, x: '%' + typed.toLowerCase().replace(/[%_\\]/g, m => '\\' + m) + '%', x2: [...opens], starts, x3: [...p.byId.keys()], x4: typed.toLowerCase(), x5: typed.toLowerCase().replace(/[%_\\]/g, m => '\\' + m) + '%' } }, `${COLS}, (u.id = ANY(:x2::bigint[]) OR (:starts::boolean AND u.entity_creator = :me AND u.id <> ALL(:x3::bigint[]))) AS belongs`, `(lower(coalesce(u.name, '')) = :x4 OR lower(u.handle) = :x4) DESC, (lower(coalesce(u.name, '')) LIKE :x5 OR lower(u.handle) LIKE :x5) DESC, length(coalesce(u.name, u.handle)), u.id`, 40);
    // the ones the member opens first; whoever runs every space may choose any, and is placed under it; anyone else only their own
    const out = rows.map(u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover, about: oneLine(u.about, 160), belongs: u.belongs === true, can: u.belongs === true || boss }));
    // with nothing typed, the member's personal space first: a connection made for it is read by them alone
    const [self] = typed.length < 2 ? await mench.entities(q, { id: me.id }, `handle, coalesce(cover, '') AS cover`) : [];
    const personal = self ? [{ handle: self.handle, name: Sx('SayPersonalJustYou2egs', "Personal: just you"), cover: self.cover, about: Sx('SayYourOwnSpaceWhatThisConnectionBringsInIsRead5z94', "Your own {space}: what this {connection} brings in is read by you alone"), belongs: true, can: true, personal: true }] : [];
    return { ok: true, typed, companies: [...personal, ...out.filter(c => c.belongs), ...out.filter(c => !c.belongs)].slice(0, typed.length < 2 ? 31 : 10) };
  }
  // The company a member asks for, checked: a space they open, or, for whoever may start one, an entity of theirs that stands as one from then on. Whoever
  // runs every space and does not open it is placed under it when it is chosen (`place`), which is theirs to do for anyone.
  async function companyFor(me, at, handle) {
    const want = String(handle || '').replace(/^@/, '').trim();
    if (!want) throw new Say(Sx('SayChooseTheSpaceThisConnectionImportsFor', "Choose the {space} this {connection} imports for"));
    const [u] = await mench.entities(q, { if: `CASE WHEN lower(:want) = 'personal' THEN u.id = :me ELSE lower(u.handle) = lower(:want) END`, given: { want, me: me.id, pmsconnections: at.pmsconnections } }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator, ${COMPANY_OK('u', ':me', ':pmsconnections')} AS fits`);
    if (!u) throw new Say(Sx('SayNoEntityIsCalled2wx3', "No {entity} is called @{}", want.slice(0, 60)));
    if (N(u.id) === me.id) return { id: me.id, handle: u.handle, name: u.name || u.handle, cover: u.cover, personal: true, place: false };      // your personal space: read by you alone
    if (!u.fits) throw new Say(Sx('SayCannotStandAsASpace7dnk', "@{} cannot stand as {a space}", u.handle));
    const p = await spaces.now(), how = await spaces.of(me), is = p.byId.has(N(u.id)), theirs = is ? how.opens.has(N(u.id)) : N(u.creator) === me.id;
    if (!is && !(await asks(me, 'MayStartSpaces'))) throw new Refuse(rights.refused());
    if (!theirs && !how.boss) throw new Say(Sx('SayYouDoNotBelongToWhoeverRunsItPlacesYouUnderI13h4', "You do not belong to @{}. Whoever runs it places you under it first", u.handle));
    return { id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover, place: !theirs };
  }
  // The links that say a connection imports for a company: the connection under the company (unless the company is its
  // site's own entity, where it already is), which of them is its company, and the member under the company where whoever runs
  // every space was not yet. Inside the change that makes the connection, or one of its own.
  async function companyLinks(run, site, me, at, conn, company) {
    if (company.place) await add(run, site, me.id, INCLUDE, { entity_in: company.id, entity_out: me.id, value: ROLE.member });      // who runs every space and did not belong yet: placed under it by their own hand, which is what counts for anyone (and said in words, which is what counts under a site's entity)
    if (!(await mench.links(run, { entity_in: company.id, entity_out: conn, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) await add(run, site, me.id, INCLUDE, { entity_in: company.id, entity_out: conn });
    await add(run, site, me.id, INCLUDE, { entity_in: at.pmscompanyof, entity_out: conn, num: company.id });
    // and under the member who made it: with its site and its company, the three a connection is linked to
    if (!(await mench.links(run, { entity_in: me.id, entity_out: conn, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) await add(run, site, me.id, INCLUDE, { entity_in: me.id, entity_out: conn });
  }
  // Choose the company of a connection made before one was asked for, or change it while the connection has brought nothing in.
  async function setCompany(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (!at.pmscompanyof) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(Sx('SayWaitForWhatIsUnderWayToFinishFirst', "Wait for what is under way to finish first"));
    const company = await companyFor(me, at, body.company);
    if (conn.company === company.id) return { ok: true, connection: conn.handle, company: { handle: company.handle, name: company.name, cover: company.cover } };
    if (conn.company) { const t = await engine.totals(conn.id); if (Object.values(t.kinds).some(n => n > 0)) throw new Say(Sx('SayThisConnectionHasAlreadyImportedForItsSpaceS4zrv', "This {connection} has already imported for its {space}. Share it with more {spaces} in {Spaces}")); }
    await write(async run => {
      for (const l of await mench.links(run, { entity_out: conn.id, entity_type: INCLUDE, alone: true, if: '(l.entity_in = :pmscompanyof OR (l.entity_in = :x AND l.entity_in <> :site))', given: { pmscompanyof: at.pmscompanyof, x: conn.company || 0, site: conn.site } }, 'l.id', 'l.id')) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
      await companyLinks(run, own, me, at, conn.id, company);
    });
    log('[pms] member ' + me.id + ' set the company of connection ' + conn.id + ' to entity ' + company.id + (company.place ? ', and was placed under it' : ''));
    return { ok: true, connection: conn.handle, company: { handle: company.handle, name: company.name, cover: company.cover }, placed: company.place || undefined };
  }

  /* ---------- the spaces a connection belongs to ---------- */
  // A link under @PMSCompanyOf for each, the first being the one it imports for. Whoever opens one of them reads the
  // connection (sharedWith, above; which spaces a member opens is spaces.js). Taken out of the last, it is its maker's own again.
  // The spaces of a connection, by who made it: { do: 'place', connection, spaces, confirmed } all at once, or one: { do: 'share' |
  // 'unshare', connection, space, confirmed }
  async function shareWith(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    // The spaces of a connection, all at once, from its own line in Connectors. `spaces`: every space it is to belong to, by handle;
    // none makes it its maker's alone. By who made it, into spaces they belong to. A space it leaves is asked about first
    // (`leaves`), with who that is for: how many can no longer read what it brings in (`lost`), by name where its maker sees them
    // in a space they open (`names`), and whether every site uses it through the home site's space (`platform`)
    if (body.do === 'place') {
      const { at, conn, own } = await mine(me, body.connection), p = await spaces.now(), { opens, boss } = await spaces.of(me), now$ = new Set(spacesOf(conn).map(N)), want = new Map();
      for (const h of new Set((Array.isArray(body.spaces) ? body.spaces : []).slice(0, 300).map(x => String(x || '').replace(/^@/, '').trim().toLowerCase()).filter(Boolean))) {
        const t = spaces.find(p, h);
        if (!t) throw new Say(Sx('SayThatIsNotASpace', "That is not {a space}"));
        if (!now$.has(t.id) && !opens.has(t.id)) throw new Say(Sx('SayYouDoNotBelongToThatSpace', "You do not belong to that {space}"));
        want.set(t.id, t);
      }
      const into = [...want.values()].filter(t => !now$.has(t.id)), out = [...now$].filter(id => !want.has(id)), leaves = [...(await entitiesSaid(out)).values()];
      if (!into.length && !out.length) return { ok: true, already: true };
      const reads = async ids => new Set([...(await spaces.readers([...ids], { only: true })).keys()].filter(id => id !== me.id)), was = await reads(now$), will = await reads(want.keys()), lost = [...was].filter(id => !will.has(id)), gained = [...will].filter(id => !was.has(id)).length;
      if (out.length && body.confirmed !== true) {
        const seen = new Set([...opens].flatMap(id => [...p.byId.get(id).people.keys()])), named = lost.filter(id => boss || seen.has(id)).slice(0, 5);
        return { ok: false, leaves, lost: lost.length, names: [...(await entitiesSaid(named)).values()].map(u => u.name), platform: (out.includes(N(home)) && await asks(me, 'MayChooseSiteConnections') && await assigned(me, conn).catch(() => false)) || undefined };
      }
      await write(async run => {
        const has = await mench.links(run, { entity_in: at.pmscompanyof, entity_out: conn.id, entity_creator: conn.creator, entity_type: INCLUDE, alone: true }, 'id, num', 'id');
        for (const t of into) if (!has.some(l => N(l.num) === t.id)) await companyLinks(run, own, me, at, conn.id, { id: t.id, place: false });
        for (const l of has.filter(l => out.includes(N(l.num)) || (want.size && N(l.num) === me.id))) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });      // out of these, and no longer its maker's alone once it is in one
        for (const id of out.filter(id => id !== conn.site)) for (const l of await mench.links(run, { entity_in: id, entity_out: conn.id, entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'id', 'id')) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
        if (!want.size && !has.some(l => N(l.num) === me.id)) await add(run, own, me.id, INCLUDE, { entity_in: at.pmscompanyof, entity_out: conn.id, num: me.id });      // in no space now: its maker's own
      });
      log('[spaces] member ' + me.id + ' placed connection ' + conn.id + (into.length ? ' in ' + into.map(t => t.id).join(', ') : '') + (out.length ? ' and took it out of ' + out.join(', ') : ''));
      const every = into.some(t => t.id === N(home)) || out.includes(N(home)) ? await tellHome(me, conn, want.has(N(home))) : '';
      return { ok: true, spaces: want.size, gained, lost: lost.length, ...(every ? { every } : {}) };
    }
    const on = body.do === 'share', { at, conn, own } = await mine(me, body.connection), w = /^@?personal$/i.test(String(body.space || '').trim()) ? { id: me.id } : spaces.find(await spaces.now(), body.space);
    if (!w) throw new Say(Sx('SayThatIsNotASpace', "That is not {a space}"));
    if (on && w.id !== me.id && !(await spaces.of(me)).opens.has(w.id)) throw new Say(Sx('SayYouDoNotBelongToThatSpace', "You do not belong to that {space}"));      // (out of a space they have left, their own connection is still theirs to take)
    if (!on && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
    await write(async run => {
      const has = await mench.links(run, { entity_in: at.pmscompanyof, entity_out: conn.id, entity_creator: conn.creator, entity_type: INCLUDE, alone: true }, 'id, num', 'id');
      if (on) {
        if (has.some(l => N(l.num) === w.id)) return;
        await companyLinks(run, own, me, at, conn.id, { id: w.id, place: false });
        for (const l of has.filter(l => N(l.num) === me.id)) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });      // shared now: no longer its maker's alone
        return;
      }
      const out = has.filter(l => N(l.num) === w.id);
      if (!out.length) return;
      for (const l of out) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
      if (w.id !== conn.site) for (const l of await mench.links(run, { entity_in: w.id, entity_out: conn.id, entity_type: INCLUDE, entity_creator: me.id, alone: true }, 'id', 'id')) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
      if (has.length === out.length) await add(run, own, me.id, INCLUDE, { entity_in: at.pmscompanyof, entity_out: conn.id, num: me.id });      // in no space now: its maker's own
    });
    log('[spaces] member ' + me.id + (on ? ' shared' : ' took') + ' connection ' + conn.id + (on ? ' with' : ' out of') + ' space ' + w.id);
    if (w.id === N(home)) await tellHome(me, conn, on);
    return { ok: true };
  }

  // Connect: the pair is tried with the PMS, and only when it is accepted is the connection written, with the pair as private
  // values. A new connection goes to one or more spaces, or to none. `spaces` is the list ticked: the first is the one the
  // connection imports for, and it is shared with each of the others as the Workspaces page would share it. Every one is asked
  // about before anything is tried or written. An empty list is the member's personal space.
  async function connect(site, me, body = {}) {
    if (!Array.isArray(body.spaces)) return connectOne(site, me, body);
    let every = ''; const picked = [...new Set(body.spaces.slice(0, 12).map(h => String(h || '').replace(/^@/, '').trim().toLowerCase()).filter(h => h && h !== 'personal'))];
    const at = await ids(), rest = [];
    if (me) for (const h of picked.slice(1)) rest.push(await companyFor(me, at, h));
    const out = await connectOne(site, me, { ...body, company: picked[0] || 'personal' });
    if (picked.length && out && out.ok && out.connection) {
      const { conn, own } = await mine(me, out.connection);
      if (rest.length) {
        await write(async run => { for (const w of rest) if (!w.personal && !(conn.spaces || []).includes(w.id)) await companyLinks(run, own, me, at, conn.id, w); });
        log('[spaces] member ' + me.id + ' made connection ' + conn.id + ' for ' + (1 + rest.length) + ' spaces');
      }
      if ((conn.spaces || []).includes(N(home)) || rest.some(w => w.id === N(home))) every = await tellHome(me, conn, true);
    }
    return out && out.ok ? { ...out, ...(every ? { every } : {}), spaces: [...(picked.length ? [out.company] : []), ...rest.map(w => w.handle)].filter(Boolean) } : out;
  }
  /* One application at Google for everybody here (apps/3900164.siteuses.js, signin): what an app asks for that whoever connects it need not type, by the name each question has for the code, or null where the site lends nothing for it. It is read from
     the connection that lends it each time and kept with no other, so taking it back, or giving it a new key, holds for everybody at once. `but`: a connection that is itself the one that lends */
  const LENT = ['clientId', 'clientSecret'], lentFor = async (pms, siteId, but = 0) => {
    if (!pms || !pms.adapter || !(pms.adapter.does || []).includes('signin')) return null; const from = await lends(siteId).catch(e => { log('[pms] which application the site lends was not read: ' + String(e && e.message).slice(0, 160)); return null; }); if (!from || !from.pms || from.id === but) return null;
    const out = {}; for (const a of from.pms.asks) if (LENT.includes(a.key)) { const v = await openOf(q, from, a.id); if (v) out[a.key] = v.text; } return LENT.every(k => out[k]) ? out : null;
  };
  // What was typed for an app, by the name each question has for the code. (`set`: Mench says that one; `lent`: what nobody has to type here, which is not among the answers)
  function answers(pms, body, lent = null) {
    const typed = body.values && typeof body.values === 'object' ? body.values : {}, creds = {};
    for (const a of pms.asks) { if (a.set) { creds[a.key] = a.set; continue; } const v = String(typed[a.handle] ?? typed[a.handle.toLowerCase()] ?? '').trim(); if (!v) { if (a.optional || pms.any || (lent && lent[a.key])) continue; throw new Say(Sx('SayEnterThe2oiu', "Enter the {}", a.name)); } if (v.length > (a.most || 400)) throw new Say(Sx('SayTheIsTooLong0gk4', "The {} is too long", a.name)); if (/[\u0000-\u001f\u007f]/.test(v)) throw new Say(Sx('SayTheHoldsSomethingThatCannotBeTypedPasteItAga9q2g', "The {} holds something that cannot be typed: paste it again", a.name)); creds[a.key] = v; }
    return creds;
  }
  // A connection that waited and is finished now (`finish`): what was typed of it before counts where nothing is typed in its place, since some keys are shown once and never again
  async function withKept(me, pms, body) {
    if (!body.finish || body.renew) return body; const { conn } = await mine(me, body.finish), had = await typedOf(conn), typed = body.values && typeof body.values === 'object' ? body.values : {};
    return { ...body, values: { ...Object.fromEntries(pms.asks.filter(a => had[a.born] !== undefined).map(a => [a.handle, had[a.born]])), ...Object.fromEntries(Object.entries(typed).filter(([, v]) => String(v ?? '').trim())) } };
  }
  /* The keys as their app takes them: { token, account }. The window tries them as they are pasted, and connecting a moment later asks nothing twice: some apps give out few tokens a day. Held
     in memory for ten minutes, and found by a print of what was typed, never by the words themselves */
  const taken = new Map(), PRINT = crypto.randomBytes(32), printOf = (me, pms, creds) => crypto.createHmac('sha256', PRINT).update(JSON.stringify([me.id, pms.id, pms.asks.map(a => creds[a.key] ?? null)])).digest('hex');
  async function opened$(me, pms, creds) {
    const key = printOf(me, pms, creds), had = taken.get(key); if (had && now() - had.at < 600000) return had;
    if (!tries(me.id, HOUR.tries)) throw new Say(Sx('SayThatIsALotOfTriesInOneHourTryAgainALittleLat1ixg', "That is a lot of tries in one hour. Try again a little later"));
    const token = await pms.adapter.issue(creds), client = pms.adapter.open({ lane: 'connect:' + me.id + ':' + now(), token: token.token, ...(pms.adapter.creds ? { creds } : {}) }), got = { token, client, account: await pms.adapter.account(client), at: now() };
    for (const [k, v] of taken) if (now() - v.at > 600000) taken.delete(k); taken.set(key, got); return got;
  }
  const refusedBy = e => (e instanceof PmsError ? new Say(e.kind === 'refused' ? Sx('SayThisPairMayNotReadTheAccount7kgu', "{}: this pair may not read the account", e.message) : e.message) : e);
  // the member's own connection to this very account, found by the blind index, among the connections still on the list
  const already = async (run, at, pms, me, account, but = 0) => { const blind = sitekey.blind(await keys(), at.pmsaccount, pms.id + ':' + account.id);
    const [had] = await run(`SELECT c.handle, (SELECT bc.entity_domain FROM mench.interactions bc WHERE bc.id = c.id) AS site FROM mench.active_links a JOIN mench.active_entities c ON c.id = a.entity_out AND ${KEEPS(at)} = $3
        WHERE a.entity_in = $1 AND a.num = $2 AND a.entity_type = $4 AND a.entity_out <> $6 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $5 AND l.entity_out = c.id AND l.entity_type = $4 AND ${LIVE('l')}) LIMIT 1`, [at.pmsaccount, blind, me.id, INCLUDE, at.pmsconnections, but]);
    return { blind, had: had || null }; };
  // what a connection is called where its member typed nothing: as its account goes, or as its app; the second one of that name by its number
  async function nameFor(me, at, all, pms, account = null) {
    const had = new Set((await connectionsOf(me, at, all)).map(c => c.name.toLowerCase())), goes = oneLine(account && !pms.adapter.own ? account.name : '', 50), base = goes.length > 1 && !/^\S{24,}$/.test(goes) ? goes : pms.name;
    for (let i = 1; ; i++) { const name = i > 1 ? base + ' ' + i : base; if (!had.has(name.toLowerCase())) return name; }
  }
  /* The window asks as the keys are pasted: do they work, and whose are they? Nothing is written. Gives { account, name: what the connection would be called, n, what: how much of its first kind it holds },
     { signin: true } where it asks for a sign-in instead, or { had }: this account is connected already */
  async function tryKeys(site, me, body) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(); if (!at.pmsaccount || !(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), want = String(body.pms || '').replace(/^@/, '').toLowerCase(), pms = all.find(p => p.handle.toLowerCase() === want);
    if (!pms || !pms.adapter || (pms.adapter.signin && !pms.adapter.signin.some)) throw new Say(Sx('SayThatIsNotOneOfTheAppsListedHere', "That is not one of the {apps} listed here"));
    const creds = answers(pms, await withKept(me, pms, body)), wrong = pms.adapter.looksRight(creds); if (wrong) throw new Say(wrong);
    let got; try { got = await opened$(me, pms, creds); } catch (e) { if (e instanceof PmsError && e.door !== undefined) return { ok: true, signin: true }; throw refusedBy(e); }
    const { had } = await already(q, at, pms, me, got.account), first = pms.adapter.kinds.find(k => k.read && M.KINDS[k.born] && (M.KINDS[k.born].as === 'object' || M.KINDS[k.born].either));
    let holds = null; if (first && got.holds === undefined) try { holds = await first.read(got.client); } catch (e) { if (!(e instanceof PmsError)) throw e; } if (got.holds === undefined) got.holds = holds && holds.exact !== false && N(holds.total) >= 0 ? N(holds.total) : null;
    const named = first && got.holds !== null ? (await kindsNamed(at)).find(u => u.born === first.born.toLowerCase()) : null;
    return { ok: true, account: oneLine(got.account.name, 120), name: await nameFor(me, at, all, pms, got.account), ...(named ? { n: got.holds, what: named.name || named.handle } : {}), ...(had && !body.renew ? { had: { handle: had.handle, on: await onSite(had, site) } } : {}) };
  }
  // A connection nobody keeps, taken over by whoever runs one of its spaces: everything it brought in stays, and it is theirs from then on
  async function toTake(me, handle) {
    const at = await ids(); if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), want = String(handle || '').replace(/^@/, '').toLowerCase(), conn = (await sharedWith(me, at, all)).find(c => c.handle.toLowerCase() === want);
    if (!conn || !at.pmskeeper || !(await keeping.read(at, [conn.id])).size || !(await keeping.runners(conn)).includes(me.id) && !(await spaces.of(me)).boss) throw new Refuse(keeping.refused());
    return { at, conn, own: { id: conn.site } };
  }
  // It is theirs: said by the site itself, and what whoever kept it said of it (its spaces, what it may do) is said again by them
  async function takenOver(run, at, conn, me) {
    const own = { id: conn.site }, perms = await permsOf(at, conn, run);
    await add(run, { id: N(home) }, N(home), INCLUDE, { entity_in: at.pmskeeper, entity_out: conn.id, num: me.id });
    for (const l of [...await mench.links(run, { entity_in: [at.pmskeeper], entity_out: conn.id, entity_type: INCLUDE, entity_creator: N(home), num: { not: me.id }, alone: true }, 'id', 'id'), ...await mench.links(run, { entity_in: at.keptbynobody, entity_out: conn.id, entity_type: INCLUDE, entity_creator: N(home), alone: true }, 'id', 'id')]) await add(run, { id: N(home) }, N(home), REMOVAL, { replaces: N(l.id) });
    for (const w of [conn.company, ...(conn.spaces || [])].filter((w, i, a) => w && w !== conn.creator && a.indexOf(w) === i)) await add(run, own, me.id, INCLUDE, { entity_in: at.pmscompanyof, entity_out: conn.id, num: w });
    for (const [born, p] of perms) { const u = (await kindsNamed(at)).find(x => x.born === born.toLowerCase()); if (u) await add(run, own, me.id, INCLUDE, { entity_in: optionId(at, p.perm), entity_out: conn.id, num: N(u.id) }); }
  }
  async function takeOver(site, me, body) {
    const { at, conn } = await toTake(me, body.connection), pms = conn.pms, signs = !!(pms && pms.adapter && pms.adapter.signin && (await openOf(q, conn, at.pmsaccesstoken)));
    if (!signs) return connectOne(site, me, { ...body, pms: (await pmss(at)).find(p => p.id === pms.id).handle, renew: conn.handle, take: true });
    await write(run => takenOver(run, at, conn, me)); accounts.delete(conn.id); await keeping.taken(conn); log('[pms] member ' + me.id + ' took connection ' + conn.id + ' over from member ' + conn.creator);
    return signin(site, me, body);                           // and signs in themselves: until they have, it goes on with the sign-in it had
  }
  async function connectOne(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections || !at.pmsaccesstoken || !at.pmsaccount || !at.pmscompanyof) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), want = String(body.pms || '').replace(/^@/, '').toLowerCase(), pms = await askedNow(all.find(p => p.handle.toLowerCase() === want));
    if (!pms) throw new Say(Sx('SayThatIsNotOneOfTheAppsListedHere', "That is not one of the {apps} listed here"));
    if (!pms.asks.length && !(pms.adapter && pms.adapter.keyless)) throw new Say(Sx('SayCannotBeConnectedYet2t1g', "@{} cannot be connected yet", pms.handle));
    // one connected before its connector was built is finished where it stands, under the name, the site and the spaces it has (`finish`: its handle). And one there is takes new keys (`renew`), of whoever
    // keeps it, or of whoever takes it over: it has to be the same account, so that what it brought in goes on being its own
    const again = !!body.renew, held = again ? await (body.take ? toTake : mine)(me, body.renew) : body.finish ? await mine(me, body.finish) : null, on = held ? held.conn : null;
    if (on && ((!pms.adapter && again) || !on.pms || on.pms.id !== pms.id || (!again && await openOf(q, on, at.pmsaccount)))) throw new Say(Sx('SayNeedsNothingMoreToBeConnected7j55', "@{} needs nothing more to be connected", on.handle));
    if (on) site = held.own;
    const typed = on ? on.name : oneLine(body.name, TYPED.name), lent = await lentFor(pms, N(site.id), on ? on.id : 0), creds = answers(pms, await withKept(me, pms, body), lent);
    const company = on ? { id: on.company } : await companyFor(me, at, body.company);      // whom it imports for: asked before anything is tried or written
    // nobody has connected it before: its connector is built now, with what was typed, and this connection and every other one that waits are connected once it is there (3900164.builds.js)
    if (!pms.adapter) {
      if (!body.open && !pms.asks.some(a => a.born !== 'connectorrequestscope' && creds[a.key] !== undefined)) throw new Say(Sx('SayPasteWhatGaveYouAKeyOrTheTwoValuesItGaveInst4f5c', "Paste what {} gave you: a key, or the two values it gave instead", pms.name));
      const waits = (await connsTo(p => p.id === pms.id)).length, stood = (await building.standing()).get(pms.id);
      const kept = await keep(site, me, at, pms, typed || await nameFor(me, at, all, { ...pms, adapter: {} }), creds, company, null, on); moved();
      // the first who asks for it, or the first since it could not be built: whoever may approve connectors is told who asked, for what, and who builds it
      if (tell && tell.requested && (!waits || (stood && stood.state === 'failed'))) builds.whoWould(me).then(who => tell.requested(site, { by: { id: me.id, handle: me.handle }, app: { handle: pms.handle, name: pms.name, about: pms.about }, connection: kept.connection, need: oneLine(creds.connectorrequestscope, 400), who })).catch(e => log('[pms] nobody was told that @' + pms.handle + ' was asked for: ' + String(e && e.message).slice(0, 160)));
      builds.turn().catch(e => log('[pms] what was asked for was not looked at: ' + String(e && e.message).slice(0, 160)));
      return { ...kept, building: true };
    }
    // what it may do with each kind its app holds: said with the rest, before anything is tried. A kind not named is none
    const given = !again && optionsOf(at).size === 3 ? await wanted(at, pms, body.permissions, true, creds) : new Map();
    if (pms.adapter.signin && !pms.adapter.signin.some) return signinStart(site, me, at, pms, typed || await nameFor(me, at, all, pms), creds, company, body, given, on, undefined, lent);
    const wrong = pms.adapter.looksRight(creds);
    if (wrong) throw new Say(wrong);
    // a messaging app also asks how far back its texts and calls are to be brought in: a day, a week or a month
    const days = N(body.back);
    if (!again && goesBack(pms.adapter, creds) && (!pms.adapter.back.includes(days) || !at.pmshowfarback)) throw new Say(BACK());
    let token, account;
    try { ({ token, account } = await opened$(me, pms, creds)); }
    catch (e) { if (e instanceof PmsError && e.door !== undefined && pms.adapter.signin) return signinStart(site, me, at, pms, typed || await nameFor(me, at, all, pms), creds, company, body, given, on, e.door, lent);      // it takes nothing without a sign-in: begun there now
      throw refusedBy(e); }
    if (again) { const was = await accountOf(on), one = id => (pms.adapter.keyed ? String(id).split('#')[0] : String(id));
      if (was && one(was) !== one(account.id)) throw new Say(Sx('SayTheseOpenAnotherAccountAndThisConnectionIsTo5g2u', "These open another {} account, {}, and this {connection} is to {}. Connect the other one as {a connection} of its own", pms.name, oneLine(account.name, 120), ((await openOf(q, on, at.pmsaccountname)) || { text: was }).text)); }
    if (pms.adapter.keyless) account = { ...account, id: account.id + ' ' + company.id };      // what is open to everyone is one account for each space it is read for
    const name = typed || await nameFor(me, at, all, pms, account);
    const made = await write(async run => {
      const { blind, had } = await already(run, at, pms, me, account, on ? on.id : 0);      // one account of a PMS, one connection for a member
      if (had) throw new Say(Sx('SayThisAccountIsAlreadyConnectedAs794r', "This {} account is already connected, as {}", pms.name, await onSite(had, site)));
      if (body.take) await takenOver(run, at, on, me);
      const { id, handle } = await seat(run, site, me, at, pms, name, company, on, again);
      for (const a of pms.asks) if (creds[a.key] !== undefined) await add(run, site, me.id, INCLUDE, { entity_in: a.id, entity_out: id, value: await shut(id, creds[a.key]) });      // an answer that may be left empty is kept only where it was given
      // a service that takes the key itself on every request gives no token: its key is not kept a second time
      if (!pms.adapter.keyed) await add(run, site, me.id, INCLUDE, { entity_in: at.pmsaccesstoken, entity_out: id, value: await shut(id, JSON.stringify({ t: token.token, u: token.until })) });
      await add(run, site, me.id, INCLUDE, { entity_in: at.pmsaccount, entity_out: id, num: blind, value: String(account.id) }); await calledThere(run, site, at, id, account.name);
      await sayHosts(run, site, me, at, id, pms);
      if (!again) await setPerms(run, site, me.id, at, id, on ? await permsOf(at, on, run) : new Map(), given);
      if (!again && goesBack(pms.adapter, creds)) await add(run, site, me.id, INCLUDE, { entity_in: at.pmshowfarback, entity_out: id, num: days });
      return { id, handle };
    });
    taken.delete(printOf(me, pms, creds)); accounts.delete(made.id); trouble.right({ id: made.id }); if (body.take) await keeping.taken(on);
    log('[pms] member ' + me.id + (body.take ? ' took connection ' + made.id + ' over from member ' + on.creator : again ? ' gave connection ' + made.id + ' new keys' : ' connected @' + pms.handle + ' as @' + made.handle + ' (entity ' + made.id + ') on site ' + site.id + ', for company ' + company.id + ': ' + ([...given].filter(([, v]) => v !== 'none').map(([k, v]) => k + ' ' + v).join(', ') || 'nothing to read yet')));
    // connected is in step: what it was given to read is brought in at once, and kept up by itself from then on
    let run = null;
    try { const conn = await connById(at, made.id), kinds = conn ? (await lastKinds(at, conn)).kinds : []; if (kinds.length && !(again && (runs.get(made.id) || {}).state === 'running')) run = begin(site, me, at, conn, kinds, 0, ...(again ? ['update'] : [])); }
    catch (e) { log('[pms] the first reading of connection ' + made.id + ' did not start: ' + String(e && e.message).slice(0, 160)); }
    { const t = setTimeout(() => { sync().catch(() => {}); }, 2000); if (t.unref) t.unref(); }      // and its app's calls are switched on without waiting for the clock's next look
    return { ok: true, connection: made.handle, name, pms: pms.handle, account: oneLine(account.name, 120), reads: true, site: site.handle, company: company.handle, run: brief(run) };
  }

  // Where a connection is written: an entity of its own, placed on the lists. Or, for one asked for before its connector was built (`on`), the
  // entity it has already, whose earlier answers give way to the ones typed now.
  async function seat(run, site, me, at, pms, name, company, on, again = false) {
    if (on) {
      const before = again || !at.pmscredentials ? [] : (await mench.links(run, { entity_in: at.pmscredentials, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id')).map(r => N(r.id));      // (what was typed as it was asked for may be more than its connector takes)
      const old = [...before, ...pms.asks.map(a => a.id), at.pmsaccesstoken, at.pmsaccount, again ? 0 : at.pmshowfarback].filter(Boolean);
      for (const l of await mench.links(run, { entity_out: on.id, entity_type: INCLUDE, entity_in: old, alone: true }, 'l.id', 'l.id')) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) });
      return { id: on.id, handle: on.handle };
    }
    const handle = await freeHandle(run, name), cover = /^https?:/i.test(pms.cover) || !pms.cover ? picture('PictureOfAConnector') : pms.cover;
    const id = await add(run, site, me.id, ENTITY, { value: '@' + handle + '\n' + cover + '\n' + name + '\n' + Sx('SayAAccountConnectedToMenchWhatItImportsIsWritt97e7', "A {} account connected to {Mench}. What it imports is written as this {entity}.", pms.name) });
    await add(run, site, me.id, INCLUDE, { entity_in: at.pmsconnections, entity_out: id });
    await add(run, site, me.id, INCLUDE, { entity_in: pms.id, entity_out: id });
    await add(run, site, me.id, INCLUDE, { entity_in: site.id, entity_out: id });      // under the site it was made on, as a member who signs up there is: the site it will import for
    await add(run, site, me.id, FOLLOW, { entity_in: pms.id, entity_out: me.id });                // the member follows the PMS once for each connection to it: two accounts, two follows
    await companyLinks(run, site, me, at, id, company);                            // and under the company it imports for
    return { id, handle };
  }

  // "@Host, on Talk To Genie": a connection that was found, and its site where that is another than the one asked on
  const onSite = async (had, site) => N(had.site) && N(had.site) !== site.id ? Sx('SayOn6ctw', "@{}, on {}", had.handle, (await siteSaid(N(had.site))).name) : '@' + had.handle;
  // A connection that cannot be tried yet: what was typed is kept on it, exactly as it is on one that can, and nothing is sent anywhere. Either its app has no connector yet, and is given one now, or its member has to sign in at
  // the app's maker first (`more`). The same answers are not kept twice by one member: found by a blind index of them, on the first field's link. `on`: a connection there is, whose answers give way to these.
  async function keep(site, me, at, pms, name, creds, company, more = null, on = null) {
    if (more ? !begins(me.id, HOUR.begins) : !tries(me.id, HOUR.tries)) throw new Say(Sx('SayThatIsALotOfTriesInOneHourTryAgainALittleLat1ixg', "That is a lot of tries in one hour. Try again a little later"));
    // (the index sits on the first answer given: where every answer may be left empty, that need not be the first one asked)
    const k = await keys(), first = pms.asks.find(a => creds[a.key] !== undefined) || null, blind = first ? sitekey.blind(k, first.id, pms.id + ':' + pms.asks.map(a => creds[a.key] ?? '').join('\n')) : null;
    const made = await write(async run => {
      // with nothing typed there is nothing to tell two requests apart: a member asks for an app once that way
      const [had] = first ? await run(`SELECT c.handle, (SELECT bc.entity_domain FROM mench.interactions bc WHERE bc.id = c.id) AS site FROM mench.active_links a JOIN mench.active_entities c ON c.id = a.entity_out AND ${KEEPS(at)} = $3
        WHERE a.entity_in = $1 AND a.num = $2 AND a.entity_type = $4 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $5 AND l.entity_out = c.id AND l.entity_type = $4 AND ${LIVE('l')}) LIMIT 1`, [first.id, blind, me.id, INCLUDE, at.pmsconnections])
        : await run(`SELECT c.handle, (SELECT bc.entity_domain FROM mench.interactions bc WHERE bc.id = c.id) AS site FROM mench.active_links p JOIN mench.active_entities c ON c.id = p.entity_out AND ${KEEPS(at)} = $2
        WHERE p.entity_in = $1 AND p.entity_type = $3 AND ${LIVE('p')} AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $4 AND l.entity_out = c.id AND l.entity_type = $3 AND ${LIVE('l')})
          AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_in = ANY($5::bigint[]) AND a.entity_out = c.id AND a.entity_type = $3 AND ${LIVE('a')}) LIMIT 1`, [pms.id, me.id, INCLUDE, at.pmsconnections, pms.asks.map(a => a.id)]);
      if (had && !pms.adapter && !(on && had.handle === on.handle)) throw new Say(Sx('SayYouAreConnectingAlreadyAs2irf', "You are connecting {} already, as {}", pms.name, await onSite(had, site)));
      // (an app signed in to at its maker may open several accounts with one client ID and secret, a mailbox each: there, the account the sign-in opens is what must not be connected twice, and oauthBack looks at that)
      if (had && pms.adapter && !pms.adapter.signin) throw new Say(Sx('SayTheseCredentialsAreAlreadyConnectedAs9wbk', "These {} {credentials} are already connected, as {}", pms.name, await onSite(had, site)));
      const { id, handle } = await seat(run, site, me, at, pms, name, company, on);
      for (const a of pms.asks) if (creds[a.key] !== undefined) await add(run, site, me.id, INCLUDE, { entity_in: a.id, entity_out: id, num: a === first ? blind : null, value: await shut(id, creds[a.key]) });
      if (more) await more(run, id);
      return { id, handle };
    });
    log('[pms] member ' + me.id + ' connected @' + pms.handle + ' as @' + made.handle + ' (entity ' + made.id + '): ' + Object.keys(creds).length + ' answers kept, ' + (more ? 'to be signed in to at its maker' : 'its connector is built first') + ', on site ' + site.id + ', for company ' + company.id);
    return { ok: true, connection: made.handle, name, pms: pms.handle, account: '', reads: false, site: site.handle, company: company.handle, ...(more ? { id: made.id } : {}) };
  }

  // What somebody who may approve connectors chose in the task about an address that nothing proves (3900164.builds.js): asked after every choice they make anywhere (the server's /api/step), so null at once for any other intent
  async function decide(site, me, intent) {
    if (!String(intent || '').trim() || !(await asks(me, 'MayApproveConnectors'))) return null;
    const of = await builds.decide(me, intent); if (of) { moved(); } return of;
  }
  /* An app with no connector whose text is there and waits for a key that opens it is asked what that text asks for, in its words */
  async function askedNow(pms) {
    if (!pms || pms.adapter) return pms; const b = (await building.standing()).get(pms.id), k = b && b.state === 'look' && b.lines[0] === 'key' ? builds.kept(b) : null; if (!k || !k.text) return pms;
    const { d } = await building.take(k.text, { ...b.app }), at = await ids(), of = d.needs.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.pmscredentials, entity_type: INCLUDE, alone: true }, WORD('u')) : [];
    const asks$ = d.needs.map(b => { const f = of.find(x => x.born === b), w = d.questions[b] || {}; return f ? { ...word(f), born: b, key: b, name: oneLine(w.name || f.name || f.handle, 60), about: oneLine(w.about || (w.name ? '' : f.about) || '', 240), secret: !PLAIN.test(b), most: Said.LETTERS } : null; }).filter(Boolean);
    return asks$.length ? { ...pms, asks: asks$, any: undefined, mustSignIn: !!d.signin || undefined, steps: d.steps, sentTo: Said.hostsOf(d) } : pms;
  }
  // Everybody whose connection waited for its connector is connected with what they typed, as the window would do it. What is left for them to do is said on its line: [{ id: whose, connection, how, why }]
  async function finishAll(app) {
    const at = await ids(), out = [];
    for (const c of await connsTo(p => p.id === app.id && !!p.adapter)) {
      const me = { id: c.creator }, own = { id: c.site }, a = c.pms.adapter, every$ = Object.fromEntries(offers(a).map(k => [k.born, 'read'])); let how = 'connected', why = '';
      try {
        if (await openOf(q, c, at.pmsaccount)) { if ((await doing.last(at, c.id).catch(() => null)) || (runs.get(c.id) || {}).state === 'running') continue; const { kinds } = await lastKinds(at, c); if (kinds.length) begin(own, me, at, c, kinds, 0); }
        else { const had = await typedOf(c), values = Object.fromEntries(c.pms.asks.filter(x => had[x.born] !== undefined).map(x => [x.handle, had[x.born]])); if (c.pms.asks.some(x => !x.optional && values[x.handle] === undefined)) how = 'lacks';
          else if (a.signin) { how = 'signin'; await write(async run => { await sayHosts(run, own, me, at, c.id, c.pms); await setPerms(run, own, me.id, at, c.id, await permsOf(at, c, run), await wanted(at, c.pms, every$, true)); }); }
          else await connectOne(own, me, { pms: c.pms.handle, finish: c.handle, values, permissions: every$ }); }
      } catch (e) { how = 'key'; why = String((e && e.message) || '').slice(0, 300); if (!(e instanceof Say) && !(e instanceof PmsError)) log('[pms] connection ' + c.id + ' could not be finished: ' + why); }
      out.push({ id: c.creator, connection: c.handle, name: c.name, how, why });
    }
    return out;
  }
  // what was typed for a connection, by the field it was typed in
  async function typedOf(conn) {
    const at = await ids(), fields = at.pmscredentials ? new Map((await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.pmscredentials, entity_type: INCLUDE, alone: true }, `u.id, ${BORN('u')} AS born`)).map(r => [N(r.id), String(r.born).toLowerCase()])) : new Map(), out = {};
    for (const l of fields.size ? await mench.links(q, { entity_in: [...fields.keys()], entity_out: conn.id, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.entity_in, l.value', 'l.id') : []) { const v = await opened(conn.id, l.value); if (v !== null) out[fields.get(N(l.entity_in))] = v; }
    return out;
  }

  /* ---------- an app the member signs in to at its maker: a mailbox at Google ---------- */
  // Its client ID and secret are typed and kept as any app's answers are; then the member is sent to its maker to sign
  // in, and comes back with a code that is exchanged for a token to read with and one to renew it with. Nothing of the
  // account's own password is ever seen. A mailbox also asks how far back to go: a day, a week or a month.
  const BACK = () => Sx('SaySayHowFarBackToGo', "Say how far back to go");
  // whether it has to be said: of an app that brings in what came since a day, and, where that is only one of the things it can be asked for (`backFor`, the answer it hangs on), only once that is asked for
  const goesBack = (adapter, creds) => !!adapter.back && (!adapter.backFor || creds[adapter.backFor] !== undefined);
  // One return address for every site: an app's maker is given this server's own address, whichever site the member
  // started on, so one application at the maker serves them all. The site they started on is carried in the signed
  // state, and the server sends them on to it (server.js), where they are signed in.
  const returnTo = () => String(hookBase).replace(/\/+$/, '') + '/api/pms/oauth';
  const startedAt = async state => { const st = await stateOf(await ids(), state); return st && /^https?:\/\/[a-z0-9.:-]{1,80}$/.test(String(st.o || '')) ? String(st.o) : ''; };
  // what the member carries to the maker and back: which connection and who, signed, good for a quarter of an hour
  const stateFor = async (at, connId, me, origin) => { const body = Buffer.from(JSON.stringify({ c: N(connId), m: me.id, t: now(), o: String(origin || '') })).toString('base64url'); return body + '.' + sitekey.blind(await keys(), at.pmsconnections, 'oauth:' + body); };
  const stateOf = async (at, state) => { const [body, sig] = String(state || '').split('.'); if (!body || !sig || sig !== String(sitekey.blind(await keys(), at.pmsconnections, 'oauth:' + body))) return null; try { const j = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); return j && N(j.c) && N(j.m) && now() - N(j.t) < 900000 ? j : null; } catch (e) { return null; } };
  const credsOf = async conn => { const creds = {}, lent = await lentFor(conn.pms, conn.site, conn.id); for (const a of conn.pms.asks) { const v = await openOf(q, conn, a.id); if (!v) { if (lent && lent[a.key]) creds[a.key] = lent[a.key]; if (a.optional || creds[a.key]) continue; throw new Say(Sx('SayThisConnectionsCredentialsCanNoLongerBeOpene3v57', "This {connection}'s {credentials} can no longer be opened. Remove it and connect again")); } creds[a.key] = v.text; } return creds; };
  /* Most are signed in to at one address, the same for everybody (`url`). A server of somebody's own is asked first where that is (`begin`), and what has to be held until its member is
     back is kept where the token will be: `w`, beside a token there is already. What the token is renewed with is kept with it: `s`. Where the maker makes a page for each sign-in, that page is made
     once the state it sends them back with is known: `url` then gives { url, waits } (`sentTo`) */
  const clientOfSite = async () => { const where = String(hookBase).replace(/\/+$/, ''), about = { client_name: (await siteSaid(N(home))).name, client_uri: where, redirect_uris: [returnTo()], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', application_type: 'web' }; return { id: where + '/api/pms/client.json', about }; };
  const inWords = async work => { try { return await work(); } catch (e) { if (e instanceof PmsError) throw new Say(e.message); throw e; } };
  // (an app whose own server turns out to let in only applications it was told of: written for whoever comes next, and said)
  const beginAt = async (pms, creds, more) => (pms.adapter.signin.begin ? inWords(async () => { try { return await pms.adapter.signin.begin(creds, { ...more, redirect: returnTo(), client: await clientOfSite() }); }
    catch (e) { if (!(e instanceof PmsError) || !e.stranger || pms.adapter.own !== 'signin') throw e; await letsIn(pms.id, 'own').catch(() => {}); throw new PmsError(Sx('SaySignsInOnlyApplicationsItKnowsOpenThisWindow349e', "{} signs in only applications it knows. Open this window again: it asks for the client ID of one you make there", pms.name), { kind: 'pair' }); } }) : null);
  const heldOf = async (at, conn) => { const v = await openOf(q, conn, at.pmsaccesstoken); try { return v ? JSON.parse(v.text) : null; } catch (e) { return null; } };
  const holds = async (run, site, by, at, connId, value) => { for (const l of await mench.links(run, { entity_in: at.pmsaccesstoken, entity_out: connId, entity_type: INCLUDE, alone: true }, 'id', 'id')) await add(run, site, by, REMOVAL, { replaces: N(l.id) }); await add(run, site, by, INCLUDE, { entity_in: at.pmsaccesstoken, entity_out: connId, value: await shut(connId, JSON.stringify(value)) }); };
  const sentTo = async (site, me, at, connId, begun, state, held = null) => { const to = await inWords(() => begun.url(state)); if (to.waits || held) await write(run => holds(run, site, me.id, at, connId, { ...(held || {}), w: to.waits || begun.waits })); return to.url || to; };
  async function signinStart(site, me, at, pms, name, creds, company, body, want = new Map(), on = null, door = undefined, lent = null) {
    const full = lent ? { ...lent, ...creds } : creds, wrong = pms.adapter.looksRight(full);      // (only what was typed is kept with the connection)
    if (wrong) throw new Say(wrong);
    const days = N(body.back);
    if (goesBack(pms.adapter, creds) && (!pms.adapter.back.includes(days) || !at.pmshowfarback)) throw new Say(BACK());
    const begun = await beginAt(pms, full, { door, days, member: me.id });         // before anything is written: one that cannot be begun leaves nothing behind
    const made = await keep(site, me, at, pms, name, creds, company, async (run, id) => { await sayHosts(run, site, me, at, id, pms); if (begun && begun.waits) await holds(run, site, me.id, at, id, { w: begun.waits }); if (goesBack(pms.adapter, creds)) await add(run, site, me.id, INCLUDE, { entity_in: at.pmshowfarback, entity_out: id, num: days }); await setPerms(run, site, me.id, at, id, on ? await permsOf(at, on, run) : new Map(), want); }, on);
    const { id, ...said } = made, state = await stateFor(at, id, me, body.origin);
    return { ...said, reads: true, signin: begun ? await sentTo(site, me, at, id, begun, state) : pms.adapter.signin.url(full, returnTo(body.origin), state) };
  }
  // The same for a connection that was made and never signed in to, or whose sign-in its maker stopped taking.
  async function signin(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayAMailboxIsSignedInToByAMemberSignedInOnTheSi88y5', "A mailbox is signed in to by {a member} signed in on the {site}"));
    if (!conn.pms || !conn.pms.adapter || !conn.pms.adapter.signin) throw new Say(Sx('SayThisConnectionIsNotOneThatIsSignedInTo', "This {connection} is not one that is signed in to"));
    const lent = await lentFor(conn.pms, conn.site, conn.id); for (const a of conn.pms.asks) if (!a.optional && !(lent && lent[a.key]) && !(await openOf(q, conn, a.id))) return { ok: true, connection: conn.handle, needs: conn.pms.handle, name: conn.name };      // asked for before its connector was built: what its app asks for is still to be typed
    const held = (conn.pms.adapter.signin.begin && (await heldOf(at, conn))) || {}, since = await backOf(at, conn), begun = await beginAt(conn.pms, await credsOf(conn), { had: held, days: since ? Math.ceil((now() - since) / 86400000) : undefined, member: me.id });
    if (begun) return { ok: true, connection: conn.handle, signin: await sentTo({ id: conn.site }, me, at, conn.id, begun, await stateFor(at, conn.id, me, body.origin), held) };
    const was = await accountOf(conn);      // signed in before: its maker is told which account, so that one is offered
    return { ok: true, connection: conn.handle, signin: conn.pms.adapter.signin.url(await credsOf(conn), returnTo(body.origin), await stateFor(at, conn.id, me, body.origin), was) };
  }
  // The member is back from the maker. Gives which connection to show them, and the app it is to; what came of it is kept for half a minute
  // and said with the list of their connections (state), never carried in an address anyone could write. The page says it once.
  const cameBack = new Map();
  async function oauthBack(site, me, query) {
    try { return await signedBack(site, me, query); }
    catch (e) {                                               // something of the server's own: the member is still told it did not work
      log('[pms] a sign-in could not be finished: ' + String(e && e.message).slice(0, 160));
      const say = Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment");
      if (me && me.id) cameBack.set(me.id, { ok: false, say: String(say), connection: '', at: now() });
      return { ok: false, say, connection: '' };
    }
  }
  async function signedBack(site, me, query) {
    const at = await ids(), back = (ok, say, conn = null) => { const handle = conn ? conn.handle : ''; if (me && me.id) { if (cameBack.size > 5000) cameBack.clear(); cameBack.set(me.id, { ok, say: String(say), connection: handle, at: now() }); } return { ok, say, connection: handle, app: conn && conn.pms ? conn.pms.handle : '' }; };
    const st = await stateOf(at, query.state);
    if (!st) return back(false, Sx('SayThatSignInCouldNotBeFollowedBackToAConnectio292b', "That sign-in could not be followed back to {a connection}, or took more than a quarter of an hour. Start it again from the {connection}"));
    if (!me || me.id !== N(st.m) || me.viaKey) return back(false, Sx('SaySignInToMenchAsTheMemberWhoMadeTheConnection55lw', "Sign in to {Mench} as the {member} who made the {connection}, then start the sign-in again"));
    const conn = await connById(at, st.c);
    if (!conn || conn.creator !== me.id || !conn.pms || !conn.pms.adapter || !conn.pms.adapter.signin) return back(false, Sx('SayThatConnectionIsNoLongerThere', "That {connection} is no longer there"));
    if (query.error || !query.code) return back(false, Sx('SayTheSignInWasNotFinishedAtTheConnectionIsKept9erl', "The sign-in was not finished at {}. The {connection} is kept: sign in from its line when you are ready", conn.pms.name), conn);
    const own = { id: conn.site }, adapter = conn.pms.adapter;
    let got, account;
    const creds = await credsOf(conn), kept = await heldOf(at, conn);
    try { got = await adapter.signin.exchange(creds, String(query.code).slice(0, 2000), returnTo(st.o), { waits: kept && kept.w, iss: String(query.iss || '').slice(0, 400) }); account = await adapter.account(adapter.open({ lane: 'connect:' + me.id + ':' + now(), token: got.token, creds })); }
    catch (e) { if (e instanceof PmsError) { trouble.wrong(conn, e, true); await trouble.keep(at, conn).catch(x => log('[pms] what the sign-in of connection ' + conn.id + ' came to was not kept: ' + String(x && x.message).slice(0, 160))); log('[pms] the sign-in of connection ' + conn.id + ' at @' + conn.pms.handle + ' was not finished (' + (e.kind || '') + (e.status ? ' ' + e.status : '') + '): ' + String(e.message).slice(0, 200)); } if (e instanceof PmsError || e instanceof Say) return back(false, e.message, conn); throw e; }
    // signed in again: it has to be the account this connection was made for, or two mailboxes would be written as one
    const wasId = await accountOf(conn);
    if (wasId && wasId !== account.id) log('[pms] the sign-in of connection ' + conn.id + ' at @' + conn.pms.handle + ' was not finished: it was to another account than the one this connection reads');
    if (wasId && wasId !== account.id) return back(false, Sx('SayThisConnectionReadsAndTheSignInWasToSignInAs1nve', "This {connection} reads {}, and the sign-in was to {}. Sign in as {}, or connect the other one as {a connection} of its own", wasId, oneLine(account.name, 120), wasId), conn);
    const refresh = got.refresh || (kept && kept.r) || '';
    // (an app whose token does not run out gives none to renew it with: `lasts` says its sign-in is kept as it is, for as long as its maker takes it)
    if (!refresh && !adapter.signin.lasts) log('[pms] the sign-in of connection ' + conn.id + ' at @' + conn.pms.handle + ' was not finished: its app gave nothing to renew it with');
    if (!refresh && !adapter.signin.lasts) return back(false, Sx('SayGaveNoWayToKeepReadingAfterThisSignInInYourG9b4m', "{} gave no way to keep reading after this sign-in. In your {Google} account, take this application's access away, then sign in again", conn.pms.name), conn);
    const k = await keys(), blind = sitekey.blind(k, at.pmsaccount, conn.pms.id + ':' + account.id);
    try {
      await write(async run => {
        // one account, one connection for a member: found by the blind index, among the connections still on the list
        const [dup] = await run(`SELECT c.handle FROM mench.active_links a JOIN mench.active_entities c ON c.id = a.entity_out AND ${KEEPS(at)} = $3 WHERE a.entity_in = $1 AND a.num = $2 AND a.entity_type = $4 AND a.entity_out <> $6 AND ${LIVE('a')}
          AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = $5 AND l.entity_out = c.id AND l.entity_type = $4 AND ${LIVE('l')}) LIMIT 1`, [at.pmsaccount, blind, me.id, INCLUDE, at.pmsconnections, conn.id]);
        if (dup) throw new Say(Sx('SayThisAccountIsAlreadyConnectedAs31k8', "This {} account is already connected, as @{}", conn.pms.name, dup.handle));
        for (const l of await mench.links(run, { entity_in: [at.pmsaccesstoken, at.pmsaccount], entity_out: conn.id, entity_type: INCLUDE, alone: true }, 'id', 'id')) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
        await add(run, own, me.id, INCLUDE, { entity_in: at.pmsaccesstoken, entity_out: conn.id, value: await shut(conn.id, JSON.stringify({ t: got.token, u: got.until, r: refresh, ...(got.keep ? { s: got.keep } : {}) })) });
        await add(run, own, me.id, INCLUDE, { entity_in: at.pmsaccount, entity_out: conn.id, num: blind, value: String(account.id) }); await calledThere(run, own, at, conn.id, account.name);
        // new mail comes by itself from now on: asked for once a minute. Switched off and on again from the connection's line
        if (adapter.poll && at.pmswebhook && !(await mench.links(run, { entity_in: at.pmswebhook, entity_out: conn.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length)
          await add(run, own, me.id, INCLUDE, { entity_in: at.pmswebhook, entity_out: conn.id, value: await shut(conn.id, JSON.stringify({ poll: true })) });
      });
    } catch (e) { if (e instanceof Say) { log('[pms] the sign-in of connection ' + conn.id + ' at @' + conn.pms.handle + ' was not finished: that account is another connection of this member already'); return back(false, e.message, conn); } throw e; }
    accounts.delete(conn.id); moved(); await trouble.mended(at, conn).catch(x => log('[pms] what was wrong with connection ' + conn.id + ' was not taken back: ' + String(x && x.message).slice(0, 160)));
    log('[pms] member ' + me.id + ' signed connection ' + conn.id + ' in at @' + conn.pms.handle);
    // and what it holds since the day the member chose is brought in at once: that is what connecting a mailbox asks for
    // (one whose connector was just built, and never tried, is tried with this sign-in first, and what it holds is brought in after that)
    const had$ = runs.get(conn.id), tries$ = adapter.said ? await builds.signedIn({ id: conn.pms.id, handle: conn.pms.handle, born: conn.pms.born || conn.pms.handle, name: conn.pms.name, about: conn.pms.about }, conn).catch(e => { log('[pms] the connector for @' + conn.pms.handle + ' was not tried: ' + String(e && e.message).slice(0, 160)); return false; }) : false;
    if (tries$) return back(true, Sx('SayYouAreSignedInAtItIsTriedNowAndThenWhatItHol2o22', "You are signed in at {}. It is tried now, and then what it holds is brought in", conn.pms.name), conn);
    if (conn.company && !(had$ && had$.state === 'running')) {
      const { kinds } = await lastKinds(at, conn);      // what its member gave it to read
      if (kinds.length) begin(own, me, at, conn, kinds, 0);
    }
    // (a mailbox is told of its mail; any other app signed in to at its maker, of what it holds)
    return back(true, adapter.poll && adapter.poll.mail ? Sx('SayIsConnectedItsMailIsBeingBroughtInAndNewMail18be', "{} is connected. Its mail is being brought in, and new mail will follow by itself", oneLine(account.name, 120))
      : Sx('SayIsConnectedWhatItHoldsIsBeingBroughtInAndItS5ym6', "{} is connected. What it holds is being brought in, and it stays in step by itself", oneLine(account.name, 120)), conn);
  }
  // How far back a connection reads from: the moment its member said, less that many days. 0 where none was said.
  const backOf = async (at, conn) => { const [l] = at.pmshowfarback ? await mench.links(q, { entity_in: at.pmshowfarback, entity_out: conn.id, entity_type: INCLUDE, alone: true }, 'l.num, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time', 'l.id + 0 DESC', 1) : []; return l && N(l.num) > 0 ? new Date(l.time).getTime() - N(l.num) * 86400000 : 0; };

  // One of the member's own connections, by its handle, with its PMS. Refused for anyone else.
  // Its member reaches it from any site. `own` is the site it belongs to: whatever is written for it is written there.
  async function mine(me, handle) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), want = String(handle || '').replace(/^@/, '').toLowerCase(), conn = (await connectionsOf(me, at, all)).find(c => c.handle.toLowerCase() === want);
    if (!conn) throw new Say(Sx('SayThatIsNotOneOfYourConnections', "That is not one of your {connections}"));
    return { at, conn, own: { id: conn.site } };
  }

  /* A connection with phone numbers, for whoever says who answers them: one they made, or one shared with a space they run, or are in where they were given that (the key action @MayChooseWhoAnswersThePhone, rights.js). `as`: whoever made it, whose agents
     answer there; `lent`: it is somebody else's, and nothing but who answers is theirs to say */
  const ANSWERS = 'MayChooseWhoAnswersThePhone', picks = (me, c, how) => spacesOf(c).some(id => rights.inside(me, ANSWERS, how, id));
  async function phonesOf(me, handle) {
    const at = await ids(), want = String(handle || '').replace(/^@/, '').toLowerCase(), c = me && !me.viaKey ? (await sharedWith(me, at, await pmss(at))).find(x => x.creator !== N(me.id) && x.handle.toLowerCase() === want) : null;
    if (c && !picks(me, c, await spaces.of(me))) throw new Refuse(rights.shut(me, ANSWERS, spacesOf(c), rights.noKey()));
    return c ? { conn: c, own: { id: c.site }, as: { id: c.creator }, lent: true } : { ...await mine(me, handle), as: me, lent: false };
  }

  // The connection's token: the one kept on Mench while it lasts, otherwise a new one for its credentials,
  // kept in the old one's place. `renew` is the same without looking at what is kept, for a token the PMS stopped taking.
  const asking = new Map();                                   // one request for a token at a time for a connection: a pair has few a day
  async function tokenOf(site, me, at, conn, fresh = false) {
    if (asking.has(conn.id)) return asking.get(conn.id);
    const work = (async () => {
      const had = conn.pms.adapter.keyed && !conn.pms.adapter.signin ? null : await heldOf(at, conn);
      if (conn.pms.adapter.keyed && !(had && had.s)) {         // the key itself is what the service takes: read from where it is kept each time, and kept nowhere else (a server that was signed in to has a token, kept and renewed as any)
        return (await conn.pms.adapter.issue(await credsOf(conn))).token;
      }
      if (!fresh && had && had.t && N(had.u) > now()) return String(had.t);
      const creds = await credsOf(conn); let got; try { got = await conn.pms.adapter.issue(creds, had); } catch (e) { if (e instanceof PmsError) { trouble.wrong(conn, e); throw new Say(e.message); } throw e; }
      const renews = got.refresh || (had && had.r) || '';      // a sign-in at the app's maker is renewed with a token of its own, kept beside the one that reads
      await write(run => holds(run, site, me.id, at, conn.id, { t: got.token, u: got.until, ...(renews ? { r: renews } : {}), ...(got.keep ? { s: got.keep } : {}), ...(had && had.w ? { w: had.w } : {}) }));
      log('[pms] a new token for connection ' + conn.id);
      return got.token;
    })();
    asking.set(conn.id, work);
    try { return await work; } finally { asking.delete(conn.id); }
  }
  // A way to ask the connection's PMS: its own lane (one for the account, whoever runs it), its kept token, renewed once if refused.
  async function clientOf(site, me, at, conn) {
    if (!conn.pms || !conn.pms.adapter) throw new Say(Sx('SayCannotBeAskedYet13k0', "@{} cannot be asked yet", (conn.pms ? conn.pms.handle : conn.handle)));
    if (conn.pms.adapter.hosts && !conn.pms.adapter.keyless && !(await sameHosts(at, conn))) { const e = new PmsError(Sx('SayIsAskedAtAnotherAddressNowGiveItsKeyAgainIfI6c40', "{} is asked at another address now: {}. Give its key again if it is to go there", conn.pms.name, conn.pms.adapter.hosts.join(', ')), { kind: 'pair' }); trouble.wrong(conn, e); throw e; }
    const token = await tokenOf(site, me, at, conn), account = await accountOf(conn);
    return conn.pms.adapter.open({ lane: conn.pms.id + ':' + (account || conn.id), token, renew: () => tokenOf(site, me, at, conn, true), ...(conn.pms.adapter.creds ? { creds: await credsOf(conn) } : {}) });
  }

  // Where a described connector sends a key: to the hosts whoever connected it was shown as they typed it, and to no other. Said of the connection by whoever gave the key, a link for each; a host its description names
  // since is one they have to give the key for again. (`before`: where an app's keys went before that was said at all)
  const hostsSaid = (run, at, conn) => mench.links(run, { entity_in: at.connectoraddress, entity_out: conn.id, entity_type: INCLUDE, alone: true }, 'id, value', 'id');
  const sameHosts = async (at, conn) => { const said = (await hostsSaid(q, at, conn)).map(l => l.value), had = new Set(said.length ? said : conn.pms.adapter.before || []); return conn.pms.adapter.hosts.every(h => had.has(h)); };
  const sayHosts = async (run, site, me, at, id, pms) => { const hosts = pms.adapter.hosts; if (!hosts || !at.connectoraddress) return; const had = await hostsSaid(run, at, { id });
    for (const l of had) if (!hosts.includes(l.value)) await add(run, site, me.id, REMOVAL, { replaces: N(l.id) }); for (const value of hosts) if (!had.some(l => l.value === value)) await add(run, site, me.id, INCLUDE, { entity_in: at.connectoraddress, entity_out: id, value }); };

  // Remove a connection: off the lists, its credentials and token taken back. What it brought in stays, unless whoever removes it says that it goes too (`all`, 3900164.leaves.js);
  // the entity that wrote it stays in any case. Asked once more before it is done, as every removal is.
  async function remove(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(r.what === 'import' ? Sx('SayStopItsImportFirst', "Stop its import first") : Sx('SayWaitForItsPreviewToFinishFirst', "Wait for its preview to finish first"));
    if (body.confirmed !== true) throw new Say(Sx('SayRemovingAConnectionHasToBeConfirmed', "Removing {a connection} has to be confirmed"));
    const why = await keeps(conn.id); if (why) throw new Say(why);      // (what only it can still do for others: apps/7694826.price.js)
    const goes = body.all === true ? [conn.id, ...await kinOf(me, at, conn)] : [];
    if (goes.length) {
      if (me.viaKey || !at.leaveswithallofit) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
      if (await leaving.weigh(goes) > leaving.most) throw new Say(Sx('SayItBroughtInMoreThanOneRemovalMayTakeWithItLi5nqi', "It brought in more than one removal may take with it ({} {links}). Remove it alone, and what it brought in stays", leaving.most.toLocaleString('en')));
    }
    if (conn.pms && conn.pms.adapter && conn.pms.adapter.hooks && !me.viaKey) await live(site, me, { connection: conn.handle, on: false }).catch(e => log('[pms] the calls of connection ' + conn.id + ' were not switched off at its app: ' + String(e && e.message).slice(0, 120)));
    const places = [...optionsOf(at).keys(), ...(await toldLinks(conn)).choices.filter(Boolean), ...(at.pmswebhook ? [at.pmswebhook] : []), ...(at.pmslines ? [at.pmslines] : []), ...(at.connectoraddress ? [at.connectoraddress] : []), at.pmsaccesstoken, at.pmsconnections, conn.site, ...(at.pmscompanyof ? [at.pmscompanyof] : []), ...(conn.company ? [conn.company] : []), ...(conn.pms ? [conn.pms.id] : []), me.id];      // what it brought in stays under its site and its company; the connection itself leaves them
    const takenBack = await write(async run => {
      // its place on the two lists and under its site, its token, and whatever it holds under a field @PMSCredentials lists
      const links = await mench.links(run, { entity_out: conn.id, entity_type: INCLUDE, alone: true, if: `(l.entity_in = ANY(:places::bigint[]) OR EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = :x AND s.entity_out = l.entity_in AND s.entity_type = :include AND ${LIVE('s')}))`, given: { places, x: at.pmscredentials || 0, include: INCLUDE } }, 'l.id', 'l.id');
      for (const l of links) await add(run, own, me.id, REMOVAL, { replaces: N(l.id) });
      // and one of the member's follows of the PMS: the newest, one for each connection
      const [f] = conn.pms ? await mench.links(run, { entity_in: conn.pms.id, entity_out: me.id, entity_creator: me.id, entity_type: FOLLOW, alone: true }, 'l.id', 'l.id + 0 DESC', 1) : [];
      if (f) await add(run, own, me.id, REMOVAL, { replaces: N(f.id) });
      if (goes.length) await leaving.begin(run, at, goes, me.id);
      return links.length;
    });
    runs.delete(conn.id);
    log('[pms] member ' + me.id + ' removed connection @' + conn.handle + ' (entity ' + conn.id + '): ' + takenBack + ' links removed, what it brought in ' + (goes.length ? 'goes too' : 'stays'));
    if (goes.length) leaving.go(at).catch(e => log('[pms] what connection ' + conn.id + ' brought in was not taken away, and is tried again in a minute: ' + String(e && e.message).slice(0, 160)));
    return { ok: true, removed: conn.handle, takenBack, leaving: goes.length || undefined };
  }

  /* ---------- the preview ---------- */
  const brief = r => r ? { what: r.what, how: r.how || undefined, state: r.state, started: r.started, finished: r.finished || null, done: r.kinds.filter(k => k.state !== 'waiting' && k.state !== 'reading').length, of: r.kinds.length, requests: r.requests, interactions: r.interactions || 0,
    stopping: !!r.stop && r.state === 'running' || undefined, again: r.again || undefined, error: r.error || '' } : null;
  const NOT = { refused: () => Sx('SayNotOfferedToThisAccount', "Not offered to this account"), missing: () => Sx('SayThisAccountHasNoSuchList', "This account has no such list"), busy: () => Sx('SayThePMSKeptRefusingForBeingAskedTooOften7l5h', "The {PMS} kept refusing for being asked too often"), network: () => Sx('SayThePMSDidNotAnswer22qm', "The {PMS} did not answer"), pair: () => Sx('SayThePMSNoLongerAcceptsThisConnection51u8', "The {PMS} no longer accepts this {connection}") };      // each read when it is said, so it follows Mench
  // what an import creates is placed under its connection alone; the connection is under its site, its company and its member
  const holdersOf = conn => [conn.id];
  const NEEDS = () => Sx('SayChooseTheSpaceThisConnectionImportsForFirst', "Choose the {space} this {connection} imports for first");
  async function preview(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its {credentials} are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This {connection}'s {PMS} cannot be asked yet"));
    if (!conn.company) throw new Say(NEEDS());
    const had = runs.get(conn.id);
    if (had && had.state === 'running') { if (had.what === 'import') throw new Say(Sx('SayAnImportIsUnderWayAPreviewCanFollowIt1c0q', "An import is under way. A preview can follow it")); return { ok: true, connection: conn.handle, run: brief(had) }; }
    if (!looks(me.id, HOUR.previews)) throw new Say(Sx('SayThatIsALotOfPreviewsInOneHourTryAgainALittle5dev', "That is a lot of previews in one hour. Try again a little later"));
    // the kinds, as Mench names them: the entities under @PMSObjects that the adapter knows how to read, in the adapter's order
    const named = await kindsNamed(at), ready = (await engine.ids()).ready;
    const chosen = Array.isArray(body.kinds) ? new Set(body.kinds.slice(0, 60).map(h => String(h).replace(/^@/, '').toLowerCase())) : null;
    // a kind can be imported when the adapter gives it a shape and Mench holds the model it is written into
    const kinds = conn.pms.adapter.kinds.map(k => { const u = named.find(x => x.born === k.born.toLowerCase()); return { read: k.read, shape: k.shape, born: k.born, ...(u ? word(u) : { handle: k.born, name: k.born, cover: '', about: '' }), state: 'waiting', total: null, exact: true, sampled: 0, note: '', fields: [],
      can: !!(ready && k.shape && k.pull && M.KINDS[k.born]), have: 0, est: null, required: (M.KINDS[k.born] || {}).as === 'self' || undefined }; })
      // the kinds the member chose before the preview; the account itself is always read. None given: every kind
      .filter(k => !chosen || k.required || chosen.has(k.handle.toLowerCase()));
    if (chosen && !kinds.some(k => !k.required)) throw new Say(Sx('SayTickAtLeastOneThingToPreview', "Tick at least one thing to preview"));
    const run = { what: 'preview', state: 'running', started: new Date(now()).toISOString(), finished: null, by: me.id, connection: conn.handle, requests: 0, limited: 0, error: '', kinds };
    runs.set(conn.id, run);
    (async () => {
      try {
        const client = await clientOf(own, me, at, conn), spent = client.spent(), account = await conn.pms.adapter.account(client), have = await engine.totals(conn.id).catch(() => ({ kinds: {} }));
        // what this connection brought in that it does not hold yet itself: the next run places those under it, one link each
        const holders = holdersOf(conn), late = await engine.unplaced(conn.id, holders).catch(() => ({})), who = await entitiesSaid(holders);
        run.holders = holders.map(h => ({ ...(who.get(h) || { handle: '', name: '', cover: '' }), as: 'connection' }));
        // what an earlier connection to this same account brought in is taken up, not written again: its objects are not new entities
        const elder = {}; for (const id of await kinOf(me, at, conn).catch(() => [])) { const t = await engine.totals(id).catch(() => ({ kinds: {} })); for (const [b, n] of Object.entries(t.kinds)) elder[b] = Math.max(elder[b] || 0, N(n) || 0); }
        for (const k of kinds) {
          k.state = 'reading';
          try {
            const got = await k.read(client, { account, since: await backOf(at, conn), holding: holdingOf(at, conn) });
            Object.assign(k, { state: 'read', total: N(got.total) || 0, exact: got.exact !== false, sampled: (got.sample || []).length, note: got.note || '', fields: coverage(got.sample) });
            // a pricing tool makes no entity: what it would write is links on the listings a PMS connection of its company brought in. How many of
            // its listings are among those is counted here, and the ones that are not are named, since they will be left out
            if (k.can && conn.pms.adapter.adopts) {
              const recs = (got.weigh || got.sample || []).map(raw => { try { return k.shape(raw, { account }); } catch (e) { return null; } }).filter(Boolean), from = await sourcesOf(at, await pmss(at), conn), fit = await engine.fits(from, k.born, recs);
              const w = recs.filter((rec, i) => fit.met[i]).map(rec => engine.weigh(k.born, rec)), per = w.length ? w.reduce((n, x) => n + (x.links || 0), 0) / w.length : 0;      // what the ones that are met would write: the rest write nothing
              k.have = N(have.kinds[k.born]) || 0;
              // the links that place a listing under a holder of the run that the member's connections have not placed it under yet
              const mineAll = [conn.id, ...(await connectionsOf(me, at, await pmss(at))).map(x => x.id)], objs = [...new Set(fit.objects)];
              const under = objs.length ? await mench.links(q, { entity_in: holders, entity_out: objs, entity_creator: mineAll, entity_type: INCLUDE, alone: true, by: '1' }, 'l.entity_in AS h, count(DISTINCT l.entity_out) AS n') : [];
              const held = holders.map(h => Math.max(0, objs.length - (N((under.find(r => N(r.h) === h) || {}).n) || 0)));
              k.est = { entities: 0, intents: 0, links: Math.round(per * Math.max(0, fit.matched - k.have)) + held.reduce((a, b) => a + b, 0), held };
              k.matched = fit.matched; k.left = fit.missing.length; k.missing = fit.missing.slice(0, 60);
              const through = from.filter(x => fit.through[x.id]).map(x => '@' + x.handle);
              k.note = !from.length ? Sx('SayNoPMSConnectionOfThisSpaceCanBeMatchedYetImp8bo4', "No {PMS} {connection} of this {space} can be matched yet: import its {PMS} first, then preview again")
                : (!fit.matched ? Sx('SayNoneOfTheIsAListingAlreadyOnMench2k96', "None of the {} is {a listing} already on {Mench}", k.total)
                  : fit.matched === 1 ? Sx('Say1OfIsAListingAlreadyOnMenchThrough56qv', "1 of {} is {a listing} already on {Mench}, through {}", k.total, through.join(', '))
                  : Sx('SayOfAreListingsAlreadyOnMenchThrough28p6', "{} of {} are {listings} already on {Mench}, through {}", fit.matched, k.total, through.join(', ')))
                  + (k.left === 1 ? '; ' + Sx('Say1IsNotAndIsLeftOut77u6', "1 is not, and is left out") : k.left ? '; ' + Sx('SayAreNotAndAreLeftOut0mmn', "{} are not, and are left out", k.left) : '');
            }
            // about what bringing this kind in would write: what the ones read come to, each weighed as the import writes it, for as many as are not there yet
            else if (k.can) {
              const w = (got.weigh || got.sample || []).map(raw => { try { return engine.weigh(k.born, k.shape(raw, { account })); } catch (e) { return null; } }).filter(x => x && (x.entities || x.links)), left = Math.max(0, k.total - (N(have.kinds[k.born]) || 0));
              k.have = N(have.kinds[k.born]) || 0;
              const avg = key => w.length ? w.reduce((n, x) => n + (x[key] || 0), 0) / w.length : 0, fresh = Math.max(0, k.total - Math.max(k.have, elder[k.born] || 0));
              // `held`: for each holder, in the order of `run.holders`, the links that place under it every entity this kind would make and every one brought in earlier that it does not hold yet. They are part of `links`
              const made = Math.round(avg('held') * fresh), held = holders.map(h => made + (N((late[k.born] || {})[h]) || 0));
              k.est = { entities: Math.round(avg('entities') * fresh), intents: Math.round(avg('intents') * fresh), links: Math.round(avg('links') * left) + held.reduce((a, b) => a + b, 0), held };
            }
          } catch (e) {
            if (!(e instanceof PmsError)) throw e;
            Object.assign(k, { state: e.kind === 'refused' || e.kind === 'missing' ? 'refused' : 'failed', note: NOTE(e) });
            if (e.kind === 'pair' || e.kind === 'busy') throw e;            // no use going on: the rest would fail the same way
          }
          const s = client.spent(); run.requests = s.requests - spent.requests; run.limited = s.limited - spent.limited;
        }
        run.state = 'done';
      } catch (e) {
        run.state = 'failed'; run.error = e instanceof Say || e instanceof PmsError ? e.message : Sx('SayThePreviewStoppedOnAnError', "The preview stopped on an error");
        if (!(e instanceof Say) && !(e instanceof PmsError)) log('[pms] preview of connection ' + conn.id + ' stopped: ' + String(e && e.message).slice(0, 200));
        for (const k of kinds) if (k.state === 'waiting' || k.state === 'reading') k.state = 'waiting';
      }
      run.finished = new Date(now()).toISOString();
      // what the log keeps: counts and the names of fields, never a value, so the import can be fitted to what the account really fills
      log('[pms] preview of connection ' + conn.id + ' by member ' + me.id + ' ' + run.state + ' after ' + run.requests + ' requests: ' + kinds.map(k => k.born + ' ' + (k.state === 'read' ? (k.exact ? '' : 'at least ') + k.total : k.state)).join(', '));
      for (const k of kinds) if (k.fields.length) log('[pms] fields of ' + k.born + ' (' + k.sampled + ' read): ' + k.fields.map(f => f.path + ' ' + f.filled).join(', ').slice(0, 6000));
    })();
    return { ok: true, connection: conn.handle, run: brief(run) };
  }

  /* ---------- the import ---------- */
  // Always after a preview: what the preview read and the member left ticked is brought in, in full. body: { connection,
  // kinds: [the handles left ticked] }
  async function importNow(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its {credentials} are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This {connection}'s {PMS} cannot be asked yet"));
    const had = runs.get(conn.id);
    if (had && had.state === 'running') throw new Say(had.what === 'import' ? Sx('SayAnImportIsAlreadyUnderWay', "An import is already under way") : Sx('SayWaitForThePreviewToFinishFirst', "Wait for the preview to finish first"));
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeOfItsSettingsIsBeingSentRightNowTryAg4rh2', "A change of its settings is being sent right now. Try again in a moment"));
    if (!conn.company) throw new Say(NEEDS());
    if (!had || had.what !== 'preview' || had.state !== 'done') throw new Say(Sx('SayPreviewFirstAnImportBringsInWhatItsPreviewSh580a', "Preview first: an import brings in what its preview shows"));
    const ticked = new Set((Array.isArray(body.kinds) ? body.kinds : []).slice(0, 60).map(h => String(h).replace(/^@/, '').toLowerCase()));
    const picked = had.kinds.filter(k => k.can && k.state === 'read' && (k.required || ticked.has(k.handle.toLowerCase())));      // the account itself is always brought in
    if (!picked.some(k => !k.required)) throw new Say(Sx('SayTickAtLeastOneThingToImport', "Tick at least one thing to import"));
    if (!starts(me.id, HOUR.imports)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
    { const perms = await permsOf(at, conn), up = new Map(picked.filter(k => M.KINDS[k.born] && M.KINDS[k.born].as !== 'self' && !reading((perms.get(k.born) || {}).perm)).map(k => [k.born, 'read']));      // an import started by hand gives the connection those kinds to read
      if (perms.size && up.size) await write(async run => setPerms(run, { id: conn.site }, me.id, at, conn.id, await permsOf(at, conn, run), up)); }
    const run = begin(site, me, at, conn, picked.map(k => ({ born: k.born, handle: k.handle, name: k.name, cover: k.cover, about: k.about, total: k.total, exact: k.exact })), 0);
    return { ok: true, connection: conn.handle, run: brief(run) };
  }
  /* ---------- what a connection takes part in, thing by thing ----------
     Connecting is the one thing a member does: from then on the connection keeps itself in step ("in step by itself",
     below). What it takes part in is said for each kind of thing its app holds (listings, bookings, guests…), by
     placing the connection under one of the three options of @ConnectorPermissions, once for each kind. The number
     of that link is the kind's own entity:
       @ConnectorNone        nothing of this kind is read or sent: it does not sync at all
       @ConnectorRead        what the app holds is brought in and kept in step. Nothing is sent to the app
       @ConnectorReadWrite   the same, and what is changed on Mench is sent to the app. Offered only for a kind this
                             code can change there (a listing at Guesty, a listing's prices at PriceLabs)
     There is no sending without reading: what was sent is read back. The links are written by the connection's member
     when it is made, and changed by them at any time. A kind with no link is not taken part in. The account itself is
     always read. */
  const PERMS = ['none', 'read', 'write'];
  const optionsOf = at => new Map([[N(at.connectornone), 'none'], [N(at.connectorread), 'read'], [N(at.connectorreadwrite), 'write']].filter(([id]) => id));
  const optionId = (at, perm) => perm === 'write' ? at.connectorreadwrite : perm === 'read' ? at.connectorread : at.connectornone;
  const reading = p => p === 'read' || p === 'write';
  // what this code can change at the app. (`sends`: a messaging app, which changes no record of a kind and sends through it: a text, a call, where a number answers. apps/3541686.messaging.js)
  const mayChange = (adapter, born) => !!(adapter && ((adapter.writes && adapter.writes[born]) || (adapter.sends && adapter.sends[born]) || (adapter.settings && born === 'Listings')));
  const offers = adapter => adapter ? adapter.kinds.filter(k => k.pull && k.shape && M.KINDS[k.born] && M.KINDS[k.born].as !== 'self') : [];      // the kinds a member decides about
  // What a connection's member said of each kind: Map(born → { perm, link }). Empty for one made before this was asked, until settle() has carried it over.
  const permsOf = async (at, conn, run = q) => (await permsOfEach(at, [conn], run)).get(conn.id);
  // the same of several, in one question: Map(connection → what was said of each kind)
  async function permsOfEach(at, conns, run = q) {
    const out = new Map(conns.map(c => [c.id, new Map()])), opts = optionsOf(at), kinds = new Map(conns.map(c => [c.id, offers(c.pms && c.pms.adapter)])), by = new Map(conns.filter(c => kinds.get(c.id).length).map(c => [c.id, c]));
    if (opts.size < 3 || !by.size) return out;
    const born$ = new Map((await kindsNamed(at)).map(u => [N(u.id), u.born]));
    for (const r of await mench.links(run, { entity_in: [...opts.keys()], entity_out: [...by.keys()], entity_type: INCLUDE, entity_creator: [...new Set([...by.values()].map(c => c.creator))], num: mench.SOME, alone: true }, 'l.id, l.entity_in AS option, l.entity_out AS conn, l.entity_creator AS creator, l.num', 'l.id')) {
      const c = by.get(N(r.conn)), k = c && c.creator === N(r.creator) && kinds.get(c.id).find(x => x.born.toLowerCase() === born$.get(N(r.num)));      // (its own member's word, and nobody else's)
      if (k) out.get(c.id).set(k.born, { perm: opts.get(N(r.option)), link: N(r.id) });
    }
    return out;
  }
  // How much an agent is told of what an intent sent to it names (apps/5707369.a2aout.js): the words alone until its member chooses one of the
  // choices of @ContextDepth for the connection. Kept as the connection placed under that choice, by whoever keeps it.
  async function toldLinks(conn, run = q) {
    const at = await idsOf(q, DEPTHS), choices = DEPTHS.map(h => N(at[h]) || 0), some = choices.filter(Boolean);
    const rows = some.length ? await mench.links(run, { entity_in: some, entity_out: conn.id, entity_type: INCLUDE, entity_creator: conn.creator, alone: true }, 'l.id, l.entity_in AS choice', 'l.id') : [];
    return { choices, rows };
  }
  const toldOf = async conn => { const { choices, rows } = await toldLinks(conn), last = rows[rows.length - 1]; return last ? choices.indexOf(N(last.choice)) + 1 : 0; };      // 0: the words alone. 1 to 3: how far (context.of, depth)
  // What a member asks for, read: { a kind's handle: 'none' | 'read' | 'write' } → Map(born → perm). With `every`, a kind not named is none. With `creds`, what was typed, so is one that hangs on an answer
  // (`answer`) that was not given: nothing of it is there to read
  async function wanted(at, pms, set, every = false, creds = null) {
    const kinds = offers(pms.adapter), named = await kindsNamed(at), out = new Map(), typed = set && typeof set === 'object' ? Object.entries(set).slice(0, 80).map(([k, v]) => [String(k).replace(/^@/, '').toLowerCase(), String(v || '').toLowerCase()]) : [];
    for (const k of kinds) {
      if (creds && k.answer && creds[k.answer] === undefined) { out.set(k.born, 'none'); continue; }
      const u = named.find(x => x.born === k.born.toLowerCase()), hit = typed.find(([h]) => h === k.born.toLowerCase() || (u && h === String(u.handle).toLowerCase()));
      if (!hit) { if (every) out.set(k.born, 'none'); continue; }
      if (!PERMS.includes(hit[1])) throw new Say(Sx('SaySayWhatItMayDoWithNoneReadOrReadAndWrite2nm7', "Say what it may do with {}: none, read, or read and write", u ? u.name || u.handle : k.born));
      if (hit[1] === 'write' && !mayChange(pms.adapter, k.born)) throw new Say(Sx('SayCannotBeChangedAtFromMenchYetChooseReadOrNon9jtp', "{} cannot be changed at {} from {Mench} yet: choose {Read} or {None} for it", u ? u.name || u.handle : k.born, pms.name));
      out.set(k.born, hit[1]);
    }
    return out;
  }
  // Written under Mench's writer: for each kind whose say changes, the link that said the old one is taken back and one is written under the new option.
  async function setPerms(run, own, by, at, connId, had, want) {
    const named = await kindsNamed(at), turned = [];
    for (const [born, perm] of want) {
      const was = had.get(born), kind = named.find(u => u.born === born.toLowerCase());
      if (!kind || !optionId(at, perm) || (was && was.perm === perm)) continue;
      if (was) await add(run, own, by, REMOVAL, { replaces: was.link });
      await add(run, own, by, INCLUDE, { entity_in: optionId(at, perm), entity_out: connId, num: N(kind.id) });
      turned.push({ born, perm, was: was ? was.perm : '' });
    }
    return turned;
  }
  // The member changes what their connection does with a kind, or with several. body: { connection, set: { a kind's handle: 'none' | 'read' | 'write' } }
  // A kind newly given to read is brought in at once; one taken away is left as it stands on Mench and no longer read or sent.
  async function permit(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayWhatAConnectionMayReadAndChangeIsSaidByAMemb3i5c', "What {a connection} may read and change is said by {a member} signed in on the {site}, not through a key"));
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its {credentials} are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This {connection}'s {PMS} cannot be asked yet"));
    if (body.told !== undefined) return tell(me, conn, own, body.told);
    if (optionsOf(at).size < 3) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const want = await wanted(at, conn.pms, body.set);
    if (!want.size) throw new Say(Sx('SaySayWhatItMayDoNoneReadOrReadAndWrite4e0m', "Say what it may do: none, read, or read and write"));
    if (!(await permsOf(at, conn)).size) await settle(at, conn);      // made before this was asked: carried over first, so one answer does not stand for all the rest
    const turned = await write(async run => setPerms(run, own, me.id, at, conn.id, await permsOf(at, conn, run), want));
    if (turned.length) {
      log('[pms] member ' + me.id + ' set connection ' + conn.id + ': ' + turned.map(t => t.born + ' ' + (t.was || 'unsaid') + ' to ' + t.perm).join(', '));
      for (const t of turned) if (reading(t.perm) && !reading(t.was)) unread.add(conn.id + ':' + t.born);      // never read through this connection: read now, not at its next turn of the clock
      sync().catch(e => log('[pms] the connections were not looked at: ' + String(e && e.message).slice(0, 160)));
    }
    const now$ = await permsOf(at, conn);
    return { ok: true, connection: conn.handle, set: Object.fromEntries([...now$].map(([born, v]) => [born, v.perm])), changed: turned.length };
  }
  // Everything it brought in of a kind it reads no more, deleted: whoever made it says so, with how many there are, since nothing brings them back (3900164.drop.js)
  async function drop(site, me, body) {
    const { at, conn } = await mine(me, body.connection), want = String(body.kind || '').replace(/^@/, '').toLowerCase(), u = (await kindsNamed(at)).find(x => x.born === want || String(x.handle).toLowerCase() === want);
    if (me.viaKey) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const born$ = u && [...(await engine.ids()).kind.keys()].find(k => k.toLowerCase() === u.born); if (!born$ || !Drop.drops(born$) || !at.lefttodelete) throw new Say(Sx('SayThatCannotBeDeletedByItself', "That cannot be deleted by itself"));
    if (reading(((await permsOf(at, conn)).get(born$) || {}).perm)) throw new Say(Sx('SaySetToNoneFirstOrTheyAreReadInAgain0d0r', "Set {} to {None} first, or they are read in again", u.name || u.handle));
    const n = await dropping.count(conn.id, born$); if (!n || N(body.confirmed) !== n) return { ok: !n, n, again: !!n || undefined };
    log('[pms] member ' + me.id + ' has the ' + n + ' ' + born$ + ' that connection ' + conn.id + ' brought in deleted'); await dropping.ask(conn.site, me.id, conn.id, born$); moved(); return { ok: true, n };
  }
  // The member says how much an agent of theirs is told. level: 0 for the words alone, 1 to 3 for a choice of @ContextDepth
  async function tell(me, conn, own, level) {
    if (!conn.pms.adapter.asked) throw new Say(Sx('SayOnlyAnAgentIsToldWhatAnIntentNames', "Only {an agent} is told what {an intent} names"));
    const want = Number(level), { choices } = await toldLinks(conn);
    if (!Number.isInteger(want) || want < 0 || want > choices.length || (want && !choices[want - 1])) throw new Say(Sx('SaySayHowMuchItIsToldTheWordsAloneOrOneOfTheCho1uuo', "Say how much it is told: the words alone, or one of the choices"));
    await write(async run => {
      const { rows } = await toldLinks(conn, run);
      for (const r of rows) await add(run, own, me.id, REMOVAL, { replaces: N(r.id) });
      if (want) await add(run, own, me.id, INCLUDE, { entity_in: choices[want - 1], entity_out: conn.id });
    });
    log('[pms] member ' + me.id + ' set what connection ' + conn.id + ' is told: ' + want);
    return { ok: true, connection: conn.handle, told: want };
  }
  // The kinds a connection reads: the account itself and every kind its member gave it to read, as Mench names them
  // now and as its adapter reads them. For a connection made before this was asked and not carried over yet (settle),
  // the kinds its last import brought in, as before.
  async function lastKinds(at, conn) {
    const adapter = conn.pms && conn.pms.adapter, named = await kindsNamed(at);
    if (!adapter) return { kinds: [] };
    const said = b => { const u = named.find(x => x.born === b.toLowerCase()); return { born: b, ...(u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' } : { handle: b, name: b, cover: '', about: '' }), total: null, exact: true }; };
    const perms = await permsOf(at, conn);
    if (perms.size) {
      const read = adapter.kinds.filter(x => x.pull && x.shape && M.KINDS[x.born] && (M.KINDS[x.born].as === 'self' || reading((perms.get(x.born) || {}).perm)));
      return { kinds: read.some(x => M.KINDS[x.born].as !== 'self') ? read.map(x => said(x.born)) : [], perms };
    }
    return { kinds: (await broughtBy(at, conn)).filter(b => M.KINDS[b] && adapter.kinds.some(x => x.born === b && x.pull && x.shape)).map(said), perms };
  }
  // the kinds an import of it ever read, by their births
  const broughtBy = async (at, conn) => [...new Set([...(await doing.readOf(at, conn.id)).keys(), ...((await doing.last(at, conn.id)) || { births: [] }).births])];
  // A conversation or a review a connection still holds as one intent, as it was brought in before threads: its first intent says of no message when it was sent.
  async function oneApiece(connId, born) {
    const E = await engine.ids(), kind = E.kind && E.kind.get(born), said = E.field && E.field.get('MessageAt'), part = (E.field && E.field.get('PartNumber')) || 0;
    if (!kind || !said) return false;
    return (await mench.links(q, { entity_in: kind, entity_type: MENTION, entity_creator: connId, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, if: 'NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = l.intent_in AND a.entity_in = :said AND a.entity_type = :mention AND a.entity_out IS NULL AND a.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = l.intent_in AND x.entity_in = :part AND x.entity_type = :mention AND x.entity_out IS NULL AND x.intent_out IS NULL)', given: { said, mention: MENTION, part } }, '1', '', 1)).length > 0;
  }
  // A connection made before permissions were asked for is carried over once, in its member's name: what its last import
  // brought in it goes on reading, what could be changed at its app from Mench still can be, and the rest is none. Its
  // conversations and reviews are left at none where it still holds them one intent each: reading them again rewrites
  // every one as a thread, so that begins when its member gives the kind to read, not by itself.
  async function settle(at, conn) {
    const adapter = conn.pms && conn.pms.adapter, kinds = offers(adapter);
    if (!kinds.length || optionsOf(at).size < 3) return 0;
    const had = new Set(await broughtBy(at, conn).catch(() => [])), want = new Map(), held = [];
    for (const k of kinds) {
      let perm = had.has(k.born) ? (mayChange(adapter, k.born) && !((adapter.writes || {})[k.born] || {}).on ? 'write' : 'read') : 'none';
      if (perm !== 'none' && M.KINDS[k.born].thread && await oneApiece(conn.id, k.born).catch(() => false)) { perm = 'none'; held.push(k.born); }
      want.set(k.born, perm);
    }
    const turned = await write(async run => (await permsOf(at, conn, run)).size ? [] : setPerms(run, { id: conn.site }, conn.creator, at, conn.id, new Map(), want));
    if (turned.length) log('[pms] connection ' + conn.id + ' was carried over to permissions for member ' + conn.creator + ': ' + turned.filter(t => t.perm !== 'none').map(t => t.born + ' ' + t.perm).join(', ') + (held.length ? '. Left at none until its member says, since they are still one intent each: ' + held.join(', ') : ''));
    return turned.length;
  }
  /* ---------- Map custom fields ----------
     Two maps to a connection: the custom fields of its reservations, and those of its listings. Each field as the PMS names it,
     with the @handle of the entity it is mapped to beside it, and the fields of the member's other connections mapped to the same
     entity. A field is mapped to another by the connection's member, signed in on the site; what this connection's records hold in
     it moves with it. */
  // One listing's custom fields, Guesty beside Mench. For each connection of the member's that keeps the listing: what the PMS
  // answers now by each of its routes, what Mench holds, and which of the two differ. Reads only; `fix` writes the listing
  // again from what the PMS answered, as a call from the PMS about it would.
  async function auditCustom(site, me, handle, fix = false) {
    if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInOnTheSiteToCompareAListingWithItsPMS3hyu', "Sign in on the {site} to compare {a listing} with its {PMS}"));
    const at = await ids(), all = await pmss(at), [u] = await mench.entities(q, { named: String(handle || '').replace(/^@/, '').trim().slice(0, 80) }, 'id, handle');
    if (!u) throw new Say(Sx('SayNotFound', "Not found"));
    const keepers = new Set((await engine.keepers(u.id, 'Listings')).map(N)), out = [];
    for (const conn of (await connectionsOf(me, at, all)).filter(c => keepers.has(N(c.id)) && c.pms && c.pms.adapter && c.pms.adapter.audit && c.pms.adapter.audit.Listings)) {
      const pmsId = await engine.pmsIdOf(conn.id, 'Listings', u.id);
      if (!pmsId) continue;
      const { kinds } = await lastKinds(at, conn), client = await clientOf({ id: conn.site }, { id: conn.creator }, at, conn), ctx = await ctxOf(conn, client, kinds);
      const g = await conn.pms.adapter.audit.Listings(client, ctx, pmsId), fields = (await Promise.all(M.CUSTOM.Listings.map(ck => engine.customMap(conn.id, ck)))).flatMap(x => x.fields);
      const held = await engine.valuesOf(conn.id, u.id, fields.map(f => f.entity.id)), byId = new Map(fields.map(f => [String(f.id), f]));
      const api = new Map(((g.api || {}).rows || []).map(x => [x.id, x])), doc = new Map(((g.doc || {}).rows || []).map(x => [x.id, x])), defs = new Map(((g.defs || {}).rows || []).map(x => [String(x.id), x]));
      const rows = [...new Set([...byId.keys(), ...api.keys(), ...doc.keys()])].map(id => {
        const f = byId.get(id), d = defs.get(id), a = api.get(id), l = doc.get(id);
        const pmsNow = sayValue(a ? a.value : undefined), pmsDoc = sayValue(l ? l.value : undefined), mench = f ? String(held.get(N(f.entity.id)) || '') : '';
        // Guesty cuts a long text short in a listing's own copy of it: that copy counts for the audit only where the whole text is not given
        const want = g.api && g.api.error ? pmsDoc : pmsNow, inherited = !(g.api && g.api.error) && pmsNow === '' && pmsDoc !== '';
        return { id, name: (f && f.name) || (a && a.name) || (d && d.name) || '', kind: d ? d.object : '', entity: f ? f.entity.handle : '', pms: pmsNow, pmsListing: pmsDoc, mench,
          state: !f ? (want !== '' || pmsDoc !== '' ? 'not mapped' : 'no value') : want === mench ? (want === '' ? (inherited ? 'from its multi-unit' : 'empty') : 'same') : want === '' ? 'only on Mench' : mench === '' ? 'missing on Mench' : pmsNow === '' && mench.startsWith(pmsDoc.replace(/(\.\.\.|…)$/, '')) ? 'same' : 'differs' };
      }).sort((x, y) => listOrder.names(x.name, y.name));
      // every other field an import writes of a listing (active, listed, its channels' status, its prices ...): how each stands, without its value
      let standard = [];
      if (g.raw) {
        const kindL = conn.pms.adapter.kinds.find(k => k.born === 'Listings'), recL = kindL ? kindL.shape(g.raw, ctx) : null, E = await engine.ids();
        const keys = M.keysOf('Listings').filter(k => !M.partKeys('Listings').has(k) && N(E.field.get(k))), have = await engine.valuesOf(conn.id, u.id, keys.map(k => N(E.field.get(k))));      // (its fields; the lists it chooses from, its tags and amenities, are not values)
        if (recL) standard = keys.map(key => { const f = N(E.field.get(key)), p = sayValue((recL.fields || {})[key]), m = f ? String(have.get(f) || '') : '';
          return { key, state: !f ? 'no field' : p === m ? (p === '' ? 'empty' : 'same') : p === '' ? 'only on Mench' : m === '' ? 'missing on Mench' : 'differs' }; });
      }
      let wrote = null;
      if (fix && (standard.some(r => ['missing on Mench', 'differs', 'only on Mench'].includes(r.state)) || rows.some(r => ['missing on Mench', 'differs', 'only on Mench'].includes(r.state) || (r.state === 'not mapped' && r.kind === 'listing')))) {
        const run = runs.get(conn.id);
        if ((run && run.state === 'running') || changing.has(conn.id)) wrote = { waited: true };
        else { const kind = conn.pms.adapter.kinds.find(k => k.born === 'Listings'), raw = await conn.pms.adapter.one.Listings(client, ctx, pmsId), rec = raw && kind ? kind.shape(raw, ctx) : null;
          if (rec) { await fieldsFirst(at, conn, { id: conn.creator }, client, ctx, kinds, 'Listings', [rec]); const res = await writeOne(at, conn, { id: conn.creator }, 'Listings', [rec], kinds, '', true); wrote = { interactions: res.interactions, changed: !!(res.changed || res.made) }; log('[pms] member ' + me.id + ' had one listing of connection ' + conn.id + ' read again after an audit: ' + res.interactions + ' interactions'); } }
      }
      out.push({ connection: conn.handle, name: conn.name, pms: conn.pms.name, pmsId, nickname: g.nickname, title: g.title, type: g.type, parent: g.parent,
        routes: { values: g.api && g.api.error ? g.api.error : 'ok (' + ((g.api || {}).rows || []).length + ', ' + ((g.api || {}).shape || '') + ')', listing: g.doc && g.doc.error ? g.doc.error : 'ok (' + ((g.doc || {}).rows || []).length + ')', fields: g.defs && g.defs.error ? g.defs.error : 'ok (' + ((g.defs || {}).rows || []).length + ')' },
        reads: kinds.some(k => k.born === 'ListingCustomFields'), fields: rows, standard, wrote });
    }
    return { ok: true, listing: u.handle, connections: out };
  }
  async function customFields(site, me, handle) {
    if (!String(handle || '').trim()) return customFieldsAll(site, me);
    const { at, conn } = await mine(me, handle), adapter = conn.pms && conn.pms.adapter;
    if (!adapter) throw new Say(Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This {connection}'s {PMS} cannot be asked yet"));
    const kinds = offers(adapter).filter(k => (M.KINDS[k.born] || {}).as === 'field');
    if (!kinds.length) throw new Say(Sx('SayHasNoCustomFieldsToMap92of', "{} has no {custom fields} to map", conn.pms.name));
    const perms = await permsOf(at, conn), named = await kindsNamed(at), all = await pmss(at), others = new Map((await connectionsOf(me, at, all)).map(c => [N(c.id), c]));
    const out = [];
    for (const k of [...kinds].sort((a, b) => (a.born === 'ReservationCustomFields' ? 0 : 1) - (b.born === 'ReservationCustomFields' ? 0 : 1))) {      // bookings first, as he named them
      const u = named.find(x => x.born === k.born.toLowerCase()), m = await engine.customMap(conn.id, k.born);
      const also = new Map();
      for (const x of m.shared) { const c = others.get(x.conn); (also.get(x.entity) || also.set(x.entity, []).get(x.entity)).push(c ? { connection: c.handle, name: c.name, field: x.name } : { other: true }); }
      out.push({ born: k.born, handle: u ? u.handle : k.born, name: u ? u.name || u.handle : k.born, perm: (perms.get(k.born) || {}).perm || 'none', of: M.KINDS[k.born].of,
        fields: m.fields.map(f => ({ ...f, also: (also.get(f.entity.id) || []).reduce((a, x) => x.other ? (a.find(y => y.other) ? a.map(y => y.other ? { ...y, n: y.n + 1 } : y) : [...a, { other: true, n: 1 }]) : [...a, x], []) })).sort((a, b) => listOrder.names(a.name, b.name)),
        choices: m.choices });
    }
    return { ok: true, connection: conn.handle, name: conn.name, pms: conn.pms.name, mine: N(conn.creator) === N(me.id), running: !!(runs.get(conn.id) && runs.get(conn.id).state === 'running'), kinds: out };
  }
  // Every custom field of every PMS connection the member made, in one list. For each kind, one row an entity: the entity, and each
  // connection's field mapped to it, with what the PMS calls it and how many records hold a value in it. A field is changed
  // from its own connection's list.
  async function customFieldsAll(site, me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), conns = (await connectionsOf(me, at, all)).filter(c => c.pms && c.pms.adapter && offers(c.pms.adapter).some(k => (M.KINDS[k.born] || {}).as === 'field'));
    const named = await kindsNamed(at), kinds = new Map();
    for (const c of conns) {
      const perms = await permsOf(at, c);
      for (const k of offers(c.pms.adapter).filter(x => (M.KINDS[x.born] || {}).as === 'field')) {
        const u = named.find(x => x.born === k.born.toLowerCase());
        const kind = kinds.get(k.born) || kinds.set(k.born, { born: k.born, handle: u ? u.handle : k.born, name: u ? u.name || u.handle : k.born, of: M.KINDS[k.born].of, entities: new Map(), fields: 0, conns: [] }).get(k.born);
        const m = await engine.customMap(c.id, k.born);
        kind.conns.push({ connection: c.handle, name: c.name, pms: c.pms.name, perm: (perms.get(k.born) || {}).perm || 'none', fields: m.fields.length });
        for (const f of m.fields) {
          const row = kind.entities.get(f.entity.id) || kind.entities.set(f.entity.id, { entity: f.entity, type: f.type, fields: [] }).get(f.entity.id);
          row.fields.push({ connection: c.handle, connectionName: c.name, pms: c.pms.name, id: f.id, name: f.name, values: f.values });
          kind.fields++;
        }
      }
    }
    const order = b => b === 'ReservationCustomFields' ? 0 : 1;      // bookings first, as he named them
    return { ok: true, all: true, connections: conns.map(c => ({ connection: c.handle, name: c.name, pms: c.pms.name })),
      kinds: [...kinds.values()].sort((a, b) => order(a.born) - order(b.born)).map(k => ({ born: k.born, handle: k.handle, name: k.name, of: k.of, fields: k.fields, conns: k.conns,
        entities: [...k.entities.values()].map(r => ({ ...r, values: r.fields.reduce((s, x) => s + x.values, 0) })).sort((a, b) => b.fields.length - a.fields.length || listOrder.names(a.entity.name, b.entity.name)) })) };
  }
  // body: { connection, kind: ReservationCustomFields | ListingCustomFields, field: its id at the PMS, to: a field entity's handle, or 'new' }
  async function mapCustom(site, me, body) {
    const { conn } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayCustomFieldsAreMappedByAMemberSignedInOnTheS8ikb', "{Custom fields} are mapped by {a member} signed in on the {site}, not through a key"));
    if (N(conn.creator) !== N(me.id)) throw new Refuse(Sx('SayOnlyTheMemberWhoMadeMapsItsFields33la', "Only the {member} who made {} maps its fields", conn.name));
    const born = String(body.kind || ''), spec = M.KINDS[born];
    if (!spec || spec.as !== 'field' || !conn.pms || !conn.pms.adapter || !offers(conn.pms.adapter).some(k => k.born === born)) throw new Say(Sx('SayChooseReservationOrListingFields', "Choose {reservation} or {listing} fields"));
    const r = runs.get(conn.id);
    if ((r && r.state === 'running') || changing.has(conn.id)) throw new Say(Sx('SayIsSyncingRightNowMapTheFieldOnceItIsDone50qy', "{} is syncing right now. Map the field once it is done", conn.name));
    let to = 'new';
    if (String(body.to || '') !== 'new') {
      const want = String(body.to || '').replace(/^@/, '').toLowerCase(), m = await engine.customMap(conn.id, born), u = m.choices.find(x => String(x.handle).toLowerCase() === want);
      if (!u) throw new Say(Sx('SayChooseAFieldOfTheSameKindOrAnEntityOfItsOwn9d8d', "Choose a field of the same kind, or {an entity} of its own"));
      to = u.id;
    }
    changing.add(conn.id);
    let got;
    try { got = await engine.remapCustom({ site: N(conn.site) || site.id, by: N(me.id), conn: N(conn.id), born, field: String(body.field || ''), to }); }
    finally { changing.delete(conn.id); }
    if (got.why === 'missing') throw new Say(Sx('SayHasNoSuchField7yum', "{} has no such field", conn.name));
    if (got.why === 'same') throw new Say(Sx('SayItIsMappedToThatEntityAlready', "It is mapped to that {entity} already"));
    if (got.why === 'notfield') throw new Say(Sx('SayChooseAFieldOfTheSameKindOrAnEntityOfItsOwn9d8d', "Choose a field of the same kind, or {an entity} of its own"));
    if (got.why === 'taken') throw new Say(Sx('SayOfThisConnectionIsMappedToThatEntityAlreadyO0n2h', "{} of this {connection} is mapped to that {entity} already. One {entity} holds one field of {a connection}, so its values stay apart", got.other || ''));
    const said = await entitiesSaid([got.from, got.to]), a = said.get(got.from), b = said.get(got.to);
    log('[pms] member ' + me.id + ' mapped a ' + (spec.of === 'Reservations' ? 'booking' : 'listing') + ' field of connection ' + conn.id + ' from @' + (a ? a.handle : got.from) + ' to @' + (b ? b.handle : got.to) + ': ' + got.moved + ' values moved');
    return { ok: true, from: a ? a.handle : '', to: b ? { handle: b.handle, name: b.name || b.handle } : null, moved: got.moved };
  }
  // Update: what changed in the PMS since the last import, for the same kinds, without a preview.
  async function update(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its {credentials} are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This {connection}'s {PMS} cannot be asked yet"));
    const had = runs.get(conn.id);
    if (had && had.state === 'running') throw new Say(had.what === 'import' ? Sx('SayItIsBeingBroughtInRightNow', "It is being brought in right now") : Sx('SayWaitForThePreviewToFinishFirst', "Wait for the preview to finish first"));
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeOfItsSettingsIsBeingSentRightNowTryAg4rh2', "A change of its settings is being sent right now. Try again in a moment"));
    if (!conn.company) throw new Say(NEEDS());
    const { kinds, perms } = await lastKinds(at, conn);
    if (!kinds.length) throw new Say(perms && perms.size ? Sx('SayNothingIsSetToSyncGiveSomethingReadUnderWhat0qez', "Nothing is set to sync: give something {Read} under What it syncs") : Sx('SayImportFirstAnUpdateBringsInWhatChangedSince0t6w', "Import first: an update brings in what changed since"));
    if (conn.pms.adapter.signin && !(await openOf(q, conn, at.pmsaccount))) throw new Say(Sx('SaySignInAtFirst2dq2', "Sign in at {} first", conn.pms.name));
    if (!starts(me.id, HOUR.imports)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
    log('[pms] member ' + me.id + ' pressed Sync on connection ' + conn.id + ': ' + kinds.length + ' kinds');
    return { ok: true, connection: conn.handle, run: brief(begin(site, me, at, conn, kinds, 0, 'update')) };
  }
  // A loop that names connections (server.js loopRun; what keeps a connection up to date is a loop intent on Mench, and its
  // runs are the loop's own log). Each connection among `entities` that the loop's writer made is updated as the writer, for the
  // kinds of its last import. Gives what is said of each at once: [{ handle, started, said }]; `done(handle, said)` is called
  // when a run that started has ended, with what it came to.
  async function loop(site, me, entities, done = null, from = null) {      // from: the loop intent ({ id, hashtag })
    const at = await ids(), out = [];
    if (!me || !at.pmsimporter || !at.pmsconnections || !entities.length || !(await allowed(me, at))) return out;
    const all = await pmss(at), mine$ = (await connectionsOf(me, at, all)).filter(c => entities.map(N).includes(c.id));
    for (const conn of mine$) {
      let why = '';
      const had = runs.get(conn.id);
      if (!conn.pms || !conn.pms.adapter) why = Sx('SayItCannotBeReadFromYet2lj6', "it cannot be read from yet");
      else if (had && had.state === 'running') why = had.what === 'import' ? Sx('SayItIsBeingBroughtInRightNow3un0', "it is being brought in right now") : Sx('SayItsPreviewIsUnderWay40q7', "its preview is under way");
      else if (changing.has(conn.id)) why = Sx('SayAChangeIsBeingSentThroughItRightNow90oo', "a change is being sent through it right now");
      else if (!conn.company) why = Sx('SayItHasNoSpaceYet3qsw', "it has no {space} yet");
      const kinds = why ? [] : (await lastKinds(at, conn)).kinds;
      if (!why && !kinds.length) why = Sx('SayNothingWasImportedThroughItYet1jxf', "nothing was imported through it yet");
      if (!why && !starts(me.id, HOUR.runs)) why = Sx('SayThatIsALotOfRunsInOneHour8kxf', "that is a lot of runs in one hour");
      if (why) { out.push({ handle: conn.handle, started: false, said: Sx('SayWasNotUpdated20pc', "@{} was not updated: {}", conn.handle, why) }); continue; }
      let sentFirst = { sent: 0, waiting: 0 }; try { sentFirst = await sendWaiting(conn.id); } catch (e) { /* said by the clock's own try */ }
      // how it ended is told in words and in numbers: the loop's view says what was added or changed, or nothing (apps/3904406.js)
      begin({ id: conn.site }, me, at, conn, kinds, 0, 'loop', null, async (told, ran) => {
        const n = key => N(told[key]) || 0, bad = told.kinds.filter(k => k.state !== 'done').map(k => k.born);
        const did = [Sx('SayNew704c', "{} new", n('made')), Sx('SayChanged1gge', "{} changed", n('changed')), n('gone') && Sx('SayGone6yhr', "{} gone", n('gone')), n('failed') && Sx('SayNotWritten34we', "{} not written", n('failed')), Sx('SayInteractions0bxd', "{} {interactions}", n('interactions')), Sx('SayRequests7fy5', "{} requests", n('requests'))].filter(Boolean).join(', ') + (bad.length ? Sx('SayNotFinished4esg', ". Not finished: {}", bad.slice(0, 6).join(', ')) : '');
        if (done) await done(conn.handle, told.state === 'done' ? Sx('SayUpdated6pr4', "@{} updated: {}", conn.handle, did) : Sx('SayWasNotUpdatedToTheEnd343d', "@{} was not updated to the end: {}", conn.handle, did),
          { state: told.state, made: n('made'), changed: n('changed'), gone: n('gone'), intents: n('intents'), failed: n('failed'), interactions: n('interactions'), bad, error: told.state === 'failed' && ran && ran.error ? String(ran.error) : '' });
      }, from);
      out.push({ handle: conn.handle, started: true, sent: N(sentFirst.sent) || 0, waiting: N(sentFirst.waiting) || 0, said: [sentFirst.sent || sentFirst.waiting ? Sx('SayChangesSentTo18n9', "{} changes sent to @{}", sentFirst.sent, conn.handle) : '', sentFirst.waiting ? Sx('SayStillWaiting2si9', "{} still waiting", sentFirst.waiting) : '', Sx('SayUpdating7mfq', "updating @{}", conn.handle)].filter(Boolean).join(', ') });
    }
    return out;
  }
  // The schedule of a connection: its member places it under an option of @PMSUpdateSchedule, or takes it back. body: { connection, every: an option's handle, or nothing }
  async function schedule(site, me, body) {
    const { conn, own } = await mine(me, body.connection), plan = await engine.schedules(), want = String(body.every || '').replace(/^@/, '').toLowerCase();
    const option = want ? plan.options.find(o => o.handle.toLowerCase() === want) : null;
    if (want && !option) throw new Say(Sx('SayThatIsNotOneOfTheSchedules', "That is not one of the schedules"));
    await engine.setSchedule(own.id, me.id, conn.id, option ? option.id : 0);
    moved();
    log('[pms] member ' + me.id + ' set connection ' + conn.id + ' to update ' + (option ? option.born.replace('pmsupdate', '') : 'only when asked'));
    return { ok: true, connection: conn.handle, every: option ? option.handle : '' };
  }
  // By itself, for the connections a member placed under a schedule: when the last run ended longer ago than the option says.
  // As the member who set it, for the kinds of the last import. One that is running, or was never imported, is passed over.
  let looked = 0;                                             // when the schedule was last looked at, while the server runs
  async function tick() {
    looked = now();
    dropping.go().catch(e => log('[pms] what is to be deleted waits: ' + String(e && e.message).slice(0, 160)));
    sendAllWaiting().catch(e => log('[pms] what waits to be sent was not looked at: ' + String(e && e.message).slice(0, 160)));
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections) return 0;
    let n = 0;
    for (const s of await engine.scheduled()) {
      try {
        if ((runs.has(s.conn) && runs.get(s.conn).state === 'running') || changing.has(s.conn)) continue;
        const last = Math.max(await doing.lastRead(at, s.conn), new Date(((await doing.last(at, s.conn)) || {}).at || 0).getTime());
        if (!last || now() - last < s.option.every / (speed > 0 ? speed : 1)) continue;      // `speed` is 1 but in a check, where an hour passes in seconds
        const me = { id: s.by }, all = await pmss(at), conn = (await connectionsOf(me, at, all)).find(c => c.id === s.conn);
        if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await keeping.goes(conn))) continue;
        const { kinds } = await lastKinds(at, conn);
        if (!kinds.length) continue;
        begin({ id: conn.site }, me, at, conn, kinds, 0, 'schedule'); n++;      // on the site the connection belongs to, as every run of it is
      } catch (e) { log('[pms] a scheduled update did not start: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }
  /* ---------- in step by itself ----------
     A connection is not updated by its member, and how often is not theirs to choose. It is decided here, to stay as
     close to live as each app allows without wearing out the app's allowance for being asked, or this server:
       at once      where the app calls when something changes (Guesty: a booking, a message, a guest, a listing, a
                    task), its calls are switched on by themselves and what a call names is read within seconds. A
                    mailbox is asked for new mail once a minute (pollAll)
       read whole   every kind is also read whole on a clock: that is how a kind no call tells of stays current (a
                    review, a night blocked by hand, the lists an account is set up with), and how a call that was
                    lost is made up for. PACE says how often, in minutes: reviews and blocked nights every hour;
                    bookings, conversations and tasks every two; the rest, which changes little or is long to read,
                    every six. A pricing tool, read in two requests, every hour (its adapter's own `pace`)
     What that costs on the two accounts production holds (one whole reading of every kind took 959 and 1,280
     requests): about 130 and 300 requests an hour, of the 5,000 an hour Guesty allows an account, and about five
     minutes of reading in the hour.
     Whose turn it is, and what a new server is told of what the one before it had read, is 3900164.turns.js. The kinds of
     one connection that are due together are read in one run. One such run at a time for the whole server, beside the
     proof of another connection at the most, and none while two runs of any kind are under way. One that changed nothing
     writes nothing. */
  const PACE = require('../numbers')({ GuestReviews: 'MinutesBetweenReadsOfReviews', PMSBlocks: 'MinutesBetweenReadsOfBlockedNights', Reservations: 'MinutesBetweenReadsOfReservations',
  Conversations: 'MinutesBetweenReadsOfConversations', PMSTasks: 'MinutesBetweenReadsOfPMSTasks' });
  const quick = speed > 0 ? speed : 1;                       // 1 but in a check, where an hour passes in seconds
  // every change here within a minute, and proven once a day: the look and the proof
  // what is wrong with a connection, and who keeps it: each asks somebody by a task, where something is to be done (apps/3900164.trouble.js, apps/3900164.keeps.js)
  const says$ = list => async (conn, x) => (errands ? errands$.ask((await ids())[list], conn, x) : ''), over = (list, text) => async conn => (errands ? errands$.end((await ids())[list], conn, text()) : '');
  const errands$ = errands && require('./3900164.trouble').tasks({ q, home: () => N(home), ...errands });
  const trouble = require('./3900164.trouble')({ q, write: f => write(f), home: () => N(home), now, log, settle: over('pmstrouble', () => Sx('SayItWorksAgain8b2g', "It works again.")), ask: async (conn, b) => says$('pmstrouble')(conn, { to: [conn.creator, ...await keeping.runners(conn, true)],
    title: b.how === 'signin' ? Sx('SaySignInToAgain4vbm', "Sign in to {} again", conn.name) : b.how === 'key' ? Sx('SayGiveANewKey27jm', "Give {} a new key", conn.name) : Sx('SayHasNotAnsweredForAWhile8ohf', "{} has not answered for a while", conn.name),
    says: [Sx('SayNothingNewComesInFromItWhatCameBeforeIsStill2ah7', "Nothing new comes in from it: {}. What came before is still here.", b.says.replace(/[.\s]+$/, '')), b.how === 'signin' ? Sx('SayOpenItInConnectorsAndPressSignInAgain5qv0', "Open it in {Connectors} and press {[Sign in again]}.") : b.how === 'key' ? Sx('SayOpenItInConnectorsAndTypeTheNewKey8oy1', "Open it in {Connectors} and type the new key.") : Sx('SayItIsAskedAgainByItselfIfIsWellTakeTheConnect0fmw', "It is asked again by itself. If {} is well, take the {connection} away and connect it anew.", conn.pms ? conn.pms.name : conn.name), Sx('SayThisTaskIsFinishedByItselfOnceItWorksAgain21ia', "This {task} is finished by itself once it works again.")] }) });
  const keeping = require('./3900164.keeps')({ q, write: f => write(f), home: () => N(home), now, log, may: async me => allowed(me, await ids()), settle: over('keptbynobody', () => Sx('SaySomebodyKeepsItAgain48rf', "Somebody keeps it again.")), task: async (conn, people, days) => says$('keptbynobody')(conn, { to: people, due: new Date(now() + days * 86400000).toISOString().slice(0, 10),
    title: Sx('SayTakeOver0h3e', "Take over {}", conn.name), says: [Sx('SayWhoeverKeptItIsInNoneOfItsSpacesAnyMoreItGoe9rrf', "Whoever kept it is in none of its {spaces} any more. It goes on working for {} days, and then it stops.", days), Sx('SayOpenItInConnectorsAndPressTakeItOverYouTypeA4r3h', "Open it in {Connectors} and press Take it over. You type a key of your own, or sign in, and everything it brought in stays."), Sx('SayThisTaskIsFinishedByItselfOnceSomebodyDid2agx', "This {task} is finished by itself once somebody did.")] }) });
  const INSTEP = require('./3900164.instep'), instep = INSTEP({ fared: (conn, e) => (e ? trouble.wrong(conn, e) : trouble.right(conn)), q, doing, kinds: async (at, conn) => (await lastKinds(at, conn)).kinds, client: (conn, me, at) => clientOf({ id: conn.site }, me, at, conn),
    read: (...a) => readSoon(...a), soon: (...a) => again(...a), waits: (...a) => waits(...a), ours: e => e instanceof Say, faster: quick, log, now });
  const paceOf = (adapter, born) => N(adapter && adapter.pace && adapter.pace[born]) || PACE[born] || READS.rest;
  const turns = require('./3900164.turns')({ grace: () => READS.grace, quick, now });
  // by connection and kind: the kinds given to read and not read yet. By connection: when its app was last asked to call; whether it was carried over
  const unread = new Set(), triedLive = new Map(), carried = new Set();
  let looking = false;
  // the fields an operator added to bookings, by a connection that reads those of listings; the blocked nights, by one that reads bookings; how booked the listings are, by one that reads those
  const ALONG = { ReservationCustomFields: 'ListingCustomFields', PMSBlocks: 'Reservations', PMSOccupancies: 'Listings' };
  // An app's calls, or a mailbox's minute, switched on by themselves, as the connection's member. A try the app refused is made again an hour later. Not at an app that keeps no bookings and is described on Mench (`press`): nothing is set up in
  // somebody's account there before they switch it on
  async function liveOn(at, conn, me, reads) {
    const adapter = conn.pms.adapter; if (adapter.hooks && adapter.hooks.press) return;
    if (!at.pmswebhook || !(adapter.hooks ? adapter.hooks.always || reads.some(k => adapter.one && adapter.one[k.born]) : adapter.poll)) return;
    if ((await mench.links(q, { entity_in: at.pmswebhook, entity_out: conn.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length) return;
    if (now() - (triedLive.get(conn.id) || 0) < 3600000 / quick) return;
    triedLive.set(conn.id, now());
    if (adapter.signin && !(await openOf(q, conn, at.pmsaccount))) return;      // not signed in to at its maker yet
    try { await live({ id: conn.site }, me, { connection: conn.handle, on: true }); }
    catch (e) { log('[pms] the calls of connection ' + conn.id + ' could not be switched on at @' + conn.pms.handle + ', to be tried again in an hour: ' + String(e && e.message).slice(0, 160)); }
  }
  // Looked at once a minute: every connection that reads something, on whichever site it was made. Gives how many runs it started.
  async function sync() {
    if (looking) return 0;
    looking = true;
    let n = 0;
    try {
      const at = await ids(); leaving.go(at).catch(e => log('[pms] what goes with a removed connection was not taken away, and is tried again in a minute: ' + String(e && e.message).slice(0, 160)));
      if (!at.pmsimporter || !at.pmsconnections || optionsOf(at).size < 3) return 0;
      const all = await pmss(at), apps = all.filter(p => p.adapter);
      if (!apps.length) return 0;
      const rows = await q(`SELECT x.* FROM (${CONNS(at)}) x WHERE x.pms = ANY($4::bigint[]) ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), apps.map(p => p.id), at.pmscompanyof || 0]);
      await keeping.look(at, rows.map(r => connOf(r, all))).catch(e => log('[pms] who keeps the connections was not looked at: ' + String(e && e.message).slice(0, 160)));
      await trouble.look(at, rows.map(r => connOf(r, all))).catch(e => log('[pms] what is wrong with the connections was not looked at: ' + String(e && e.message).slice(0, 160)));
      const come = [];
      for (const conn of rows.map(r => connOf(r, all))) {
        try {
          const me = { id: conn.creator }, adapter = conn.pms && conn.pms.adapter;
          if (!adapter || !conn.company || !(await keeping.goes(conn))) continue;
          let perms = await permsOf(at, conn);
          if (!perms.size) { if (carried.has(conn.id)) continue; carried.add(conn.id); await settle(at, conn); perms = await permsOf(at, conn); }
          // a kind that came later goes along with the one it belongs to: a connection that reads the one reads the other too, written
          // once as its member, who may turn it off like any other
          for (const [born$, with$] of Object.entries(ALONG)) {
            if (perms.has(born$) || !reading((perms.get(with$) || {}).perm) || !offers(adapter).some(k => k.born === born$)) continue;
            const turned = await write(async run => setPerms(run, { id: conn.site }, conn.creator, at, conn.id, await permsOf(at, conn, run), new Map([[born$, 'read']])));
            if (turned.length) { unread.add(conn.id + ':' + born$); perms = await permsOf(at, conn); log('[pms] connection ' + conn.id + ' reads ' + born$ + ' from now on, as it reads ' + with$); }
          }
          const reads = offers(adapter).filter(k => reading((perms.get(k.born) || {}).perm));
          if (reads.length || (adapter.hooks && adapter.hooks.always)) await liveOn(at, conn, me, reads);
          if (!reads.length) continue;
          const r = runs.get(conn.id);
          if (adapter.looks && !(r && r.state === 'running' && !QUIET.has(r.how)) && !(adapter.signin && !(await openOf(q, conn, at.pmsaccount)))) instep.look(at, conn, me, reads).catch(e => log('[pms] connection ' + conn.id + ' was not asked what changed: ' + String(e && e.message).slice(0, 160)));
          if ((r && r.state === 'running') || changing.has(conn.id)) continue;
          if (adapter.glance && reads.some(k => k.born === 'Listings') && !glancing.has(conn.id) && !(adapter.signin && !(await openOf(q, conn, at.pmsaccount)))) {
            if (!lastGlance.has(conn.id)) lastGlance.set(conn.id, now() - (READS.glance - 120000) / quick);
            if (now() - lastGlance.get(conn.id) >= READS.glance / quick) {
              lastGlance.set(conn.id, now()); glancing.add(conn.id);
              lastKinds(at, conn).then(l => glance(at, conn, me, l.kinds)).catch(e => { if (!(e instanceof Say)) log('[pms] the listings of connection ' + conn.id + ' were not looked at: ' + String(e && e.message).slice(0, 160)); }).finally(() => glancing.delete(conn.id));
            }
          }
          const whole = await doing.readOf(at, conn.id), due = reads.filter(k => unread.has(conn.id + ':' + k.born) || (!instep.looksAt(conn.id, adapter, k.born) && !instep.awaits(conn.id, adapter, k.born) && turns.due(conn.id, k.born, paceOf(adapter, k.born), (whole.get(k.born) || {}).from)));
          const proof = due.length ? null : await instep.due(at, conn, reads);      // the proof of the day: one kind at a time
          if (proof) due.push(proof);
          if (due.length) come.push({ conn, due, proof, first: due.some(k => unread.has(conn.id + ':' + k.born)), size: due.reduce((n, k) => n + ((whole.get(k.born) || {}).read || 0), 0) });
        } catch (e) { log('[pms] connection ' + conn.id + ' was not looked at: ' + String(e && e.message).slice(0, 160)); }
      }
      // those whose turn has come, one after the other (apps/3900164.instep.js, inOrder)
      for (const { conn, due, proof, first } of INSTEP.inOrder(come)) {
        try {
          const me = { id: conn.creator }, adapter = conn.pms.adapter;
          if (!INSTEP.room([...runs.values()], proof ? 'proof' : 'sync')) continue;      // it stays due, and is started at a later look
          if (adapter.signin && !(await openOf(q, conn, at.pmsaccount))) continue;      // not signed in to at its maker yet
          const { kinds } = await lastKinds(at, conn);
          const pick = kinds.filter(k => (M.KINDS[k.born] || {}).as === 'self' || due.some(d => d.born === k.born));
          if (!pick.some(k => (M.KINDS[k.born] || {}).as !== 'self')) continue;
          if (proof) instep.trying(conn, proof.born);
          begin({ id: conn.site }, me, at, conn, pick, 0, first ? '' : proof ? 'proof' : 'sync'); n++;      // what was never read through it is an import, kept track of across a restart; the rest is quiet
        } catch (e) { log('[pms] connection ' + conn.id + ' was not looked at: ' + String(e && e.message).slice(0, 160)); }
      }
      await doing.count(at);
    } finally { looking = false; }
    return n;
  }
  // New mail (once a mailbox is connected, its new mail comes as it arrives). A mailbox that is live is asked once a
  // minute which threads hold mail since the last look; each of those is read and written by itself, and only the emails
  // Mench lacks are written. After a restart it looks an hour back; what Mench holds is never written twice.
  // Before its first import has brought anything in, there is nothing to follow yet.
  const polled = new Map(), polling = new Set(), mailSeen = new Map(), mailAsked = new Map();      // (mailAsked: when it last answered)
  async function pollAll(at) {
    if (!at.pmswebhook) return;
    const all = await pmss(at), apps = all.filter(p => p.adapter && p.adapter.poll && p.adapter.one);
    if (!apps.length) return;
    const rows = await q(`SELECT x.* FROM (${CONNS(at)}) x WHERE x.pms = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.active_links h WHERE h.entity_in = $6 AND h.entity_out = x.id AND h.entity_type = $2 AND ${LIVE('h')})`, [at.pmsconnections, INCLUDE, all.map(p => p.id), apps.map(p => p.id), at.pmscompanyof || 0, at.pmswebhook]);
    for (const conn of rows.map(r => connOf(r, all))) {
      const r = runs.get(conn.id), last = polled.get(conn.id) || 0;
      // while an import runs the mailbox is not asked; the look after it goes back to when the import began, so mail that arrived meanwhile is not missed
      if (r && r.state === 'running' && r.what === 'import') { const began = new Date(r.started).getTime(); if (began > 0 && (!last || began < last)) polled.set(conn.id, began); continue; }
      if (polling.has(conn.id) || (r && r.state === 'running') || !conn.company || now() - last < 0.8 * conn.pms.adapter.poll.every / (speed > 0 ? speed : 1)) continue;      // (a little under its period, so a clock that fires a moment early does not skip a look)
      polling.add(conn.id);
      pollOne(at, conn, last).catch(e => { if (!(e instanceof Say) && !(e instanceof PmsError)) log('[pms] new mail of connection ' + conn.id + ' was not looked for: ' + String(e && e.message).slice(0, 160)); }).finally(() => polling.delete(conn.id));
    }
  }
  async function pollOne(at, conn, last) {
    const me = { id: conn.creator }, own = { id: conn.site }, adapter = conn.pms.adapter, started = now();
    polled.set(conn.id, started);
    if (!(await keeping.goes(conn))) return;
    const { kinds } = await lastKinds(at, conn), born = Object.keys(adapter.one)[0];
    if (!kinds.some(k => k.born === born)) return;                // what it looks for is a kind its member did not give it to read (a phone account read for its numbers alone)
    const client = await clientOf(own, me, at, conn), ctx = await ctxOf(conn, client, kinds), kind = adapter.kinds.find(k => k.born === born);
    // the first look since the server started goes back to the newest email Mench holds of it (so many days at the most, MAIL), so a server that was down for a while misses nothing
    const from = last || Math.max(started - MAIL.back, Math.min(started - 3600000, (await engine.newest(conn.id)) * 1000 || started));
    const ids$ = await adapter.poll.changed(client, Math.floor((from - 600000) / 1000));
    mailAsked.set(conn.id, now());
    let threads = 0, interactions = 0, held = [];
    const flush = async () => { const some = held.filter(x => !instep.later(conn.id, born, x.rec.id, started)); held = []; if (!some.length) return; const res = await writeOne(at, conn, me, born, some.map(x => x.rec), kinds);
      if (mailSeen.size > 20000) mailSeen.clear();
      for (const x of some) mailSeen.set(x.key, x.stamp); threads += some.length; interactions += res.interactions; };
    const gone = async id => { if (await goneOne(at, conn, me, client, kinds, { born, id, gone: true, sure: true, event: 'its list of changes' })) threads++; };
    let news = false;
    for (const t of ids$) {
      const id = String(t && typeof t === 'object' ? t.id : t), listed = t && typeof t === 'object' && t.stamp ? String(t.stamp) : '', key = conn.id + ':' + id;
      if (listed && mailSeen.get(key) === listed) continue;      // read at an earlier look, and nothing has come since: not asked for again
      news = true;
      if (instep.later(conn.id, born, id, started)) continue;          // changed from here since this look began: written already, as it is now
      if (t && t.gone) { await gone(id); mailSeen.set(key, listed); continue; }      // removed there, as its list says
      const raw = await adapter.one[born](client, ctx, id), rec = raw && kind ? kind.shape(raw, ctx) : null;
      if (!rec || (!listed && mailSeen.get(key) === rec.stamp)) continue;
      held.push({ key, rec, stamp: listed || rec.stamp });
      if (held.length >= (N(adapter.poll.batch) || 1)) await flush();
    }
    await flush();
    if (ids$.lost && news) for (const id of ids$.lost(await engine.idsHeld([conn.id, ...await kinOf(me, at, conn)], born))) await gone(id);      // what Mench holds that the app has under another id now
    for (const b of ids$.again || []) unread.add(conn.id + ':' + b);      // read whole at the clock's next turn
    if (interactions) log('[pms] new ' + (adapter.lines ? 'texts and calls' : adapter.poll.mail ? 'mail' : 'changes') + ' for connection ' + conn.id + ': ' + threads + ' read, ' + interactions + ' interactions written');
  }
  const NOTE = e => NOT[e.kind] ? NOT[e.kind]() : e.status ? Sx('SayCouldNotBeRead1uyd', "Could not be read ({})", e.status) : Sx('SayCouldNotBeRead', "Could not be read");
  // Start an import, or take one up again after a restart. That it is under way is said on the connection until it ends (3900164.doing.js).
  // `how`: '' for an import after a preview, 'update' when its member pressed Update, 'schedule' when it started by itself.
  // `cut`: one a restart cut short, when it `began` at first and the kinds it has still to read (`births`). The others among `kinds` it had read by then, and they are not read again.
  const QUIET = new Set(['schedule', 'loop', 'sync', 'proof']);
  function begin(site, me, at, conn, kinds, tries, how = '', cut = null, after = null, from = null) {      // from: the loop whose run started it ({ id, hashtag }): what it brings in answers that loop
    site = { id: conn.site || site.id };                      // every run of a connection is written on the site it belongs to, whoever starts it and however
    const order = M.ORDER.filter(b => kinds.some(k => k.born === b)), quiet = QUIET.has(how), began = (cut && cut.began) || now();      // a run a loop or the clock started is not said to be under way, nor how it ended when nothing changed: a loop keeps its own log
    const run = { what: 'import', how, state: 'running', started: new Date(began).toISOString(), finished: null, by: me.id, connection: conn.handle, requests: 0, limited: 0, interactions: 0, error: '', stop: false, again: tries || 0,
      kinds: order.map(b => ({ ...kinds.find(k => k.born === b), state: 'waiting', read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, left: 0, interactions: 0, note: '' })) };
    runs.set(conn.id, run);
    if (conn.pms && conn.pms.adapter) for (const k of run.kinds) { turns.begins(conn.id, k.born); unread.delete(conn.id + ':' + k.born); }      // read now, however it was started: not read again before its next turn
    (async () => {
      let c = null, reading$ = now();                          // (when the kind it is at was begun: what is read on its own from then on is newer than what its list says)
      try {
        // (one the clock started and a restart cut short is simply started again when it is next due)
        if (!quiet) await doing.begins(at, conn, me.id, { how, began, tries: tries || 0, births: cut ? cut.births : run.kinds.map(k => k.born) });
        const all = await pmss(at), client = await clientOf(site, me, at, conn), spent = client.spent(), account = await conn.pms.adapter.account(client), its = await accountOf(conn);
        // What a record holds follows what the connection reads, not which of its kinds this run happens to read. A run of some
        // kinds (the clock's, or a kind given to read later) has to write a record exactly as a run of all of them does: a choice
        // among the other kinds (a booking's channel, a listing's tags) is otherwise taken for left out by its member, and every
        // record that has one is written again each time the two kinds of run alternate (110,000 interactions in two turns of the
        // clock, for nothing).
        const wanted = new Set([...run.kinds.map(k => k.born), ...(await lastKinds(at, conn).then(l => l.kinds.map(k => k.born)).catch(() => []))]);
        for (const k of besideOf(conn, wanted)) wanted.add(k);
        { const hs = holdersOf(conn), who = await entitiesSaid(hs); run.holders = hs.map(h => ({ ...(who.get(h) || { handle: '', name: '', cover: '' }), as: 'connection' })); }
        c = await engine.open({ site, me, conn, company: conn.company, pmsId: conn.pms.id, account: its || account.id, others: (await connectionsOf(me, at, all)).map(x => x.id), kin: await kinOf(me, at, conn), state: run, wanted,
          turn: fn => inTurn(conn.id, fn), leave: (born, id) => instep.later(conn.id, born, id, reading$),
          adopt: conn.pms.adapter.adopts ? await sourcesOf(at, all, conn) : null });      // a pricing tool writes on the listings its company's PMS connections brought in, and makes none
        if (c && from && from.hashtag) c.loop = { id: N(from.id) || 0, hashtag: String(from.hashtag) };      // what a loop's run brings in answers the loop
        // `known` and `held`: what Mench already holds of a record, and `proven` when a kind was last read whole and compared, so an adapter need not ask the PMS again for what takes a request of its own
        // (a conversation's messages; and, in a run taken up after a restart, a listing's custom fields)
        // `resumed` is for a first import alone: there a listing Mench holds was written by this same import before the restart, whole.
        // In a sync or an update every listing is held already, so taking one for read would leave all of them unread after a restart
        // (every push restarts the server, and a sync cut short went on without asking Guesty for one listing)
        // `began`: when an import a restart cut short began, and what Mench holds by now was written by it
        const whole = await doing.readOf(at, conn.id);
        const ctx = { account, since: await backOf(at, conn), proven: born => (whole.get(born) || { from: 0 }).from, began: cut ? began : 0, custom: wanted.has('ListingCustomFields'), resumed: !how && !!cut, known: (born, id, stamp) => engine.known(c, born, id, stamp), held: (born, id) => engine.has(c, born, id), holding: holdingOf(at, conn),
          cut: (born, n) => { const row = run.kinds.find(k => k.born === born); if (row) row.note = Sx('SayTheFirstWereBroughtIn9ip0', "The first {} were brought in", n.toLocaleString('en')); } };      // (a list that goes on past what one is read for: @RowsOfADescribedList)
        for (const row of run.kinds) {
          const kind = conn.pms.adapter.kinds.find(k => k.born === row.born);
          if (run.stop) throw new engine.Stop();
          // a kind this same import read whole before the server restarted is not read again: what it came to is on Mench
          if (cut && !cut.births.includes(row.born)) { const x = whole.get(row.born) || {}; Object.assign(row, { state: 'done', read: x.read || 0, made: x.new || 0, changed: x.put || 0, failed: x.failed || 0, gone: x.gone || 0, left: x.left || 0, note: Sx('SayBroughtInBeforeTheServerRestarted', "Brought in before the server restarted") }); continue; }
          row.state = 'reading';
          try {
            const from = reading$ = now(), pages = (async function* () { for await (const raws of kind.pull(client, ctx)) yield (raws || []).map(raw => { try { return kind.shape(raw, ctx); } catch (e) { row.failed++; return null; } }).filter(Boolean); })();
            await engine.kind(c, row.born, row, pages);
            if (c.unmet.length) row.missing = c.unmet.splice(0);      // what a pricing tool holds that no PMS connection of its company brought in: left out, and named to its member
            row.state = 'done';
            if ((M.KINDS[row.born] || {}).as !== 'self') await instep.proved(at, conn, row, from).catch(e => log('[pms] what the whole reading of connection ' + conn.id + ' came to was not kept: ' + String(e && e.message).slice(0, 120)));      // (the account itself is read with every run, and nothing is known by it)
          } catch (e) {
            if (e instanceof engine.Stop) throw e;
            if (e instanceof PmsError) { if (e.kind !== 'refused' && e.kind !== 'missing') trouble.wrong(conn, e); Object.assign(row, { state: e.kind === 'refused' || e.kind === 'missing' ? 'refused' : 'failed', note: NOTE(e) }); if (e.kind === 'pair' || e.kind === 'busy') throw e; }
            else { row.state = 'failed'; row.note = Sx('SayStoppedOnAnErrorWhatItWroteStays0o35', "Stopped on an error. What it wrote stays"); log('[pms] import of connection ' + conn.id + ', ' + row.born + ' stopped: ' + String(e && e.message).slice(0, 160)); }
          }
          const s = client.spent(); run.requests = s.requests - spent.requests; run.limited = s.limited - spent.limited; run.interactions = c.interactions;
          moved();
        }
        run.state = 'done'; if (run.kinds.every(k => k.state !== 'failed')) trouble.right(conn);
      } catch (e) {
        if (e instanceof engine.Stop) run.state = 'stopped';
        else { if (e instanceof PmsError) trouble.wrong(conn, e); run.state = 'failed'; run.error = e instanceof Say || e instanceof PmsError ? e.message : Sx('SayTheImportStoppedOnAnErrorWhatItWroteStays66yt', "The import stopped on an error. What it wrote stays");
          if (!(e instanceof Say) && !(e instanceof PmsError)) log('[pms] import of connection ' + conn.id + ' stopped: ' + String(e && e.message).slice(0, 160)); }
        for (const k of run.kinds) if (k.state === 'reading') k.state = run.state === 'stopped' ? 'stopped' : 'failed';
      }
      run.finished = new Date(now()).toISOString(); if (c) run.interactions = c.interactions;
      const sum = key => run.kinds.reduce((n, k) => n + (k[key] || 0), 0);
      const told = { state: run.state, by: me.id, site: site.id, company: conn.company, how: how || undefined, started: run.started, finished: run.finished, requests: run.requests, interactions: run.interactions, made: sum('made'), matched: sum('matched'), changed: sum('changed'), same: sum('same'), failed: sum('failed'), gone: sum('gone'), placed: sum('placed'), intents: sum('intents') || undefined,
        kinds: run.kinds.map(k => ({ born: k.born, state: k.state, read: k.read, made: k.made, matched: k.matched, changed: k.changed, same: k.same, failed: k.failed, gone: k.gone, placed: k.placed || undefined, intents: k.intents || undefined, left: k.left || undefined, interactions: k.interactions, note: k.note || undefined })) };
      // of a run by the clock that changed nothing and went well it is said what was read and when, and not how it ended (reported)
      try { const last = quiet ? await doing.last(at, conn.id).catch(() => null) : null; if (!quiet) await doing.over(at, conn, me.id); if (reported(run, quiet, last)) await doing.ended(at, conn, run); } catch (e) { log('[pms] how a reading of connection ' + conn.id + ' ended was not written: ' + String(e && e.message).slice(0, 160)); }
      try { run.totals = await totalsOf(conn.id, true); } catch (e) { run.totals = null; }
      moved();
      { const t = setTimeout(() => { sendWaiting(conn.id).catch(() => {}); }, 1500); if (t.unref) t.unref(); }      // what was changed on Mench while it ran is sent, and read back
      if (c && run.state === 'done') try { checkLost(conn, [...c.lost].filter(([born]) => run.kinds.some(k => k.born === born && k.state === 'done'))); } catch (e) { log('[pms] what the lists of connection ' + conn.id + ' left out was not asked for: ' + String(e && e.message).slice(0, 160)); }
      if (tell && tell.read) tell.read(site, me, new Set(run.kinds.filter(k => k.state === 'done').map(k => k.born)));      // what a reading sets off (apps/7931624.js)
      if (after) { try { await after(told, run); } catch (e) { log('[pms] what followed the run of connection ' + conn.id + ' did not go through: ' + String(e && e.message).slice(0, 160)); } }
      log('[pms] ' + (how === 'schedule' ? 'scheduled update' : how === 'sync' ? 'sync' : how === 'proof' ? 'proof' : how === 'loop' ? 'update by a loop' : how === 'update' ? 'update' : 'import') + ' of connection ' + conn.id + ' by member ' + me.id + ' on site ' + site.id + ' for company ' + conn.company + ' ' + run.state + ' after ' + run.requests + ' requests and ' + run.interactions + ' interactions, ' + sum('placed') + ' links to its holders: ' + run.kinds.map(k => k.born + ' ' + k.state + ' read ' + k.read + ', new ' + k.made + ', matched ' + k.matched + ', changed ' + k.changed + ', same ' + k.same + (k.failed ? ', failed ' + k.failed : '') + (k.left ? ', left out ' + k.left : '')).join('; '));
    })();
    return run;
  }
  // Stop an import where it stands: it ends after the part it is writing.
  async function stop(site, me, body) {
    const { conn } = await mine(me, body.connection), r = runs.get(conn.id);
    if (!r || r.what !== 'import' || r.state !== 'running') throw new Say(Sx('SayNoImportIsUnderWay', "No import is under way"));
    r.stop = true;
    return { ok: true, connection: conn.handle, run: brief(r) };
  }
  // After a restart: an import that was under way goes on by itself. Every push to main restarts the server, so a long
  // import may be cut short many times: it goes on for as long as each go writes something, and is left to its member
  // after two goes in a row that wrote nothing (a fault that stops it at the same place each time).
  async function resume() {
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections) return 0;
    let n = 0;
    for (const id of await doing.under(at)) {
      try {
        const kept = runs.has(id) ? null : await doing.underWay(at, id), of = kept && await connById(at, id); if (!of) continue;
        // did it write anything since it was last begun?
        const tries = (await mench.interactions(q, { entity_creator: id, id: { over: kept.link } }, '1', '', 1)).length ? 1 : kept.tries + 1;
        if (tries > READS.again) {
          // a first import waits for its member. An update does not: what it had left is read at each kind's next turn of the clock, and it is said to be
          // over, so the connection is not shown as troubled for a run the restarts of a busy day cut short
          if (kept.how) { await doing.over(at, of, kept.by).catch(() => {}); log('[pms] the ' + kept.how + ' of connection ' + id + ' was cut short ' + READS.again + ' times by restarts: what it had left is read at its next turn of the clock'); }
          else log('[pms] the import of connection ' + id + ' was cut short ' + READS.again + ' times without writing anything: left for its member to start again');
          continue;
        }
        const me = { id: kept.by }, all = await pmss(at), conn = (await connectionsOf(me, at, all)).find(c => c.id === id);
        if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await keeping.goes(conn))) continue;
        const whole = await doing.readOf(at, id), kinds = (await lastKinds(at, conn)).kinds.filter(k => kept.births.includes(k.born) || (whole.get(k.born) || { from: 0 }).from >= kept.began);
        if (!kinds.length) continue;
        begin({ id: conn.site }, me, at, conn, kinds, tries, kept.how, kept); n++;
        log('[pms] the import of connection ' + id + ' goes on after a restart');
      } catch (e) { log('[pms] an import was not taken up again: ' + String(e && e.message).slice(0, 160)); }
    }
    dropping.go().catch(e => log('[pms] what is to be deleted waits: ' + String(e && e.message).slice(0, 160)));      // and what a restart cut short of a deletion
    sendAllWaiting().catch(e => log('[pms] what waits to be sent was not looked at: ' + String(e && e.message).slice(0, 160)));      // or of a change on its way to a PMS: the clock first looks some minutes after a start, which on a day of many updates never came
    return n;
  }
  // The schedule's clock: looked at every few minutes while the server runs. Started once, when the server has started.
  let clock = null;
  // New mail has a clock of its own: the schedule is looked at every few minutes, a live mailbox every minute.
  let mailClock = null, syncClock = null;
  const lookForMail = () => ids().then(at => (at.pmsimporter && at.pmsconnections ? pollAll(at) : null)).catch(e => log('[pms] new mail was not looked for: ' + String(e && e.message).slice(0, 160)));
  const setClock = () => { if (clock) clearInterval(clock); clock = setInterval(() => { tick().catch(e => log('[pms] the schedule was not looked at: ' + String(e && e.message).slice(0, 160))); }, every); if (clock.unref) clock.unref(); };
  // How often that is stands on Mench (@JobConnections, apps/6172865.js): the clock is set again where it changed, and first set where the server has asked for it
  let asked$ = false;
  function pace(ms) { if (ms === every && clock) return; const was = every; every = ms; if (clock) { if (was !== ms) setClock(); } else if (asked$) watch(); }
  function watch() {
    asked$ = true; if (clock || !(every > 0)) return;
    setClock();
    const each = Math.min(...adapters.filter(a => a.poll && a.poll.every > 0).map(a => a.poll.every));
    if (isFinite(each)) { mailClock = setInterval(lookForMail, Math.max(1000, Math.min(every, each / (speed > 0 ? speed : 1)))); if (mailClock.unref) mailClock.unref(); }
    // in step by itself: every connection is looked at once a minute, and a few seconds after the server starts
    if (syncs) { const look = () => { takeCalls().catch(e => log('[pms] the calls a server before this one kept were not looked for: ' + String(e && e.message).slice(0, 160))); sync().catch(e => log('[pms] the connections were not looked at: ' + String(e && e.message).slice(0, 160))); };
      syncClock = setInterval(look, Math.max(1000, 60000 / quick)); if (syncClock.unref) syncClock.unref(); const soon = setTimeout(look, 5000); if (soon.unref) soon.unref(); }
  }
  // What a connection brought in of one kind, opened for the member it belongs to, thirty at a time.
  // Read by the member who made the connection, and by the members who belong to the company it imports for.
  async function objects(site, me, handle, kind, skip) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), all = await pmss(at), named = await kindsNamed(at), want = String(handle || '').replace(/^@/, '').toLowerCase();
    // the member's own connections while the app is open to them, and those of the companies they belong to
    const readable = [...((await allowed(me, at)) ? await connectionsOf(me, at, all) : []), ...(await sharedWith(me, at, all))], conn = readable.find(c => c.handle.toLowerCase() === want);
    if (!conn) throw new Refuse(Sx('SayThatIsNotAConnectionYouCanRead', "That is not {a connection} you can read"));
    const u = named.find(k => k.handle.toLowerCase() === String(kind || '').replace(/^@/, '').toLowerCase());
    if (!u) throw new Say(Sx('SayNoSuchKind', "No such kind"));
    if ((M.KINDS[kindBorn(u)] || {}).shut && conn.creator !== me.id) { const how = await spaces.of(me); if (!how.boss && !(conn.spaces || []).some(w => how.runs.has(N(w)))) throw new Refuse(Sx('SayOnlyWhoeverMadeTheConnectionAndWhoeverRunsAS6evk', "Only whoever made the {connection}, and whoever runs {a space} it is shared with, opens this")); }
    const got = await engine.browse(conn.id, readable.map(c => c.id), kindBorn(u), N(skip) || 0, []);
    // the listings of a pricing tool's connection can have their settings asked for and changed, by the member who made the connection
    const sets = !!(conn.creator === me.id && conn.pms && conn.pms.adapter && conn.pms.adapter.settings && kindBorn(u) === 'Listings' && (await allowed(me, at)));
    return { ok: true, connection: conn.handle, site: await siteSaid(conn.site, site), kind: { handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }, ...got, sets: sets || undefined };
  }

  /* ---------- how booked a pricing tool's listings are ----------
     "All the listings that have the tag Superhost Management and are actively being synced on PriceLabs, ordered by their
     occupancy over the next 30 days, low to high, across both connections, with their status as their Mench entities say."
     Read from Mench: each of the member's pricing tool connections counts them once a day (PMSOccupancies, a part of its
     listings), each number a link of its own on the listing. Asked anew, they are read at the pricing tool at once, by the
     same reading. Each stands beside what the PMS calls the listing, whether the PMS has it active and listed, and the tags
     the PMS gave it. A tag matches when the pricing tool or the PMS gave it, by its letters, whatever their case. A listing
     no PMS connection brought in has nothing on Mench to say it of: how many there are is said with the connection. Read by
     the member who made the connections, while the app is open to them. */
  const BOOKED = 'PMSOccupancies', PRICED = ['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'Currency', 'PricingGroup'];
  const counts = c => !!(c.pms && c.pms.adapter && c.pms.adapter.kinds.some(k => k.born === BOOKED)), occAsked = often(Infinity, { now });      // (occAsked: how often in an hour one member has them read anew)
  // What each of these connections holds on the things it wrote on, in these fields: [{ obj, conn, said: { field: text } }]
  async function heldIn(conns, keys) {
    const E = await engine.ids(), of = new Map(keys.map(k => [N(E.field.get(k)), k]).filter(x => x[0])), by = new Map(conns.map(c => [c.id, c])), seen = new Map();
    for (const l of by.size && of.size ? (await fromList.said(q, E.lists, [...of.keys()], { entity_creator: [...by.keys()], entity_out: mench.SOME })).filter(l => l.value !== null).reverse() : []) {
      const key = l.obj + ' ' + l.creator, x = seen.get(key) || seen.set(key, { obj: l.obj, conn: by.get(l.creator), said: {} }).get(key); x.said[of.get(l.field)] = String(l.value);
    }
    return [...seen.values()];
  }
  async function occupancy(site, me, query = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(rights.refused());
    const all = await pmss(at), conns = (await connectionsOf(me, at, all)).filter(counts);
    if (!conns.length) throw new Say(Sx('SayNoneOfYourConnectionsIsToAPricingToolThatSay4iig', "None of your {connections} is to a pricing tool that says how booked its {listings} are"));
    const E = await engine.ids();
    if (!E.ready) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const tag = oneLine(query.tag, 80), want = plain(tag), syncing = !['0', 'false', 'no'].includes(String(query.syncing ?? '').toLowerCase()), fresh = ['1', 'true', 'yes'].includes(String(query.fresh ?? '').toLowerCase());
    if (fresh && !occAsked(me.id, HOUR.afresh)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    const perConn = [], from = [], sources = new Set();
    for (const conn of conns) {
      const row = { handle: conn.handle, name: conn.name, cover: conn.cover, app: conn.pms.name, read: 0, met: 0, adjusted: false, at: null, error: '' };
      perConn.push(row);
      if (!conn.company) { row.error = NEEDS(); continue; }
      // what its member said it may do with these numbers: one told to leave them alone (none) says nothing of them here either
      const { kinds, perms } = await lastKinds(at, conn);
      if (perms.size && !reading((perms.get(BOOKED) || perms.get('Listings') || {}).perm)) { row.error = Sx('SayItsOccupancyNumbersAreSetToNoneGiveThemReadT807x', "Its occupancy numbers are set to none: give them read to see them here"); continue; }
      const under = runs.get(conn.id), busy = !!(under && under.state === 'running'), its = kinds.filter(k => ['PMSAccount', 'Listings', BOOKED].includes(k.born));
      if (fresh && !busy && its.some(k => k.born === BOOKED)) begin({ id: conn.site }, me, at, conn, its, 0, 'sync');
      const came = (await doing.readOf(at, conn.id)).get(BOOKED), r = runs.get(conn.id); row.reading = !!(r && r.state === 'running' && r.kinds.some(k => k.born === BOOKED && ['waiting', 'reading'].includes(k.state))) || undefined;
      if (came) Object.assign(row, { read: came.read, met: came.read - came.left, at: new Date(came.at).toISOString() });
      from.push(conn); for (const x of await sourcesOf(at, all, conn)) sources.add(x.id);
    }
    if (query.only === 'reading') return { ok: true, reading: perConn.some(x => x.reading) };
    const read = await heldIn(from, [...M.KINDS[BOOKED].keys, ...PRICED]), n$ = v => (v === undefined || v === '' || !Number.isFinite(N(v)) ? null : N(v));
    for (const row of perConn) row.adjusted = read.some(x => x.conn.handle === row.handle && x.said.OccupancyAdjusted === shown(true));
    // what the PMS connections hold on those listings: what each is called, whether it is active and listed, and its tags
    const objs = [...new Set(read.map(x => x.obj))], keepers = [...sources];
    const handles = new Map(objs.length ? (await mench.entities(q, { id: objs }, 'id, handle')).map(u => [N(u.id), u.handle]) : []);
    const pmsTags = new Map(), tagChoice = E.choice.get('ListingTags');
    if (objs.length && tagChoice && keepers.length) for (const r of await mench.links(q, { with: { u: 'entity_in' }, entity_out: objs, entity_creator: keepers, entity_type: INCLUDE, value: mench.NONE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.entity_in = :tagChoice AND t.entity_out = l.entity_in AND t.entity_type = :include AND ${LIVE('t')})`, given: { tagChoice, include: INCLUDE } }, 'DISTINCT l.entity_out AS obj, u.name')) {
      const list = pmsTags.get(N(r.obj)) || []; if (r.name && !list.includes(r.name)) list.push(String(r.name)); pmsTags.set(N(r.obj), list);
    }
    const keys = ['Nickname', 'Title', 'Active', 'Listed'], fieldIds = keys.map(k => E.field.get(k)).filter(Boolean), said = new Map();
    if (objs.length && keepers.length && fieldIds.length) {
      const links = await mench.links(q, { entity_out: objs, entity_in: fieldIds, entity_creator: keepers, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in AS field, l.entity_out AS obj, l.entity_creator AS creator, l.value', 'l.id DESC');
      const byObj = new Map(); for (const l of links) { const list = byObj.get(N(l.obj)) || []; list.push(l); byObj.set(N(l.obj), list); }
      for (const [obj, list] of byObj) {
        const opened = await engine.opens(keepers, obj, list), out = {};
        for (const l of list) { const k = keys[fieldIds.indexOf(N(l.field))], v = opened.get(String(l.id)); if (k && v && out[k] === undefined) out[k] = v.value; }      // the newest of each
        said.set(obj, out);
      }
    }
    // every tag met, with how many listings have it, so a tag can be chosen; then the ones asked for, from the least booked up
    const tagsSeen = new Map(), note = (name, from) => { const k = plain(name); if (!k) return; const t = tagsSeen.get(k) || { name, pricing: 0, pms: 0 }; t[from]++; tagsSeen.set(k, t); };
    const rows = read.map(({ obj, conn, said: r }) => {
      const s = said.get(obj) || {}, theirs = pmsTags.get(obj) || [], own = String(r.PricingTags || '').split(', ').filter(Boolean);
      for (const t of own) note(t, 'pricing'); for (const t of theirs) note(t, 'pms');
      const by = want ? { pricing: own.some(t => plain(t) === want), pms: theirs.some(t => plain(t) === want) } : null;
      return { connection: conn.handle, app: conn.pms.name, listing: { handle: handles.get(obj) || '', title: s.Nickname || s.Title || '', active: s.Active || '', listed: s.Listed || '' },
        tags: own, pmsTags: theirs, tagged: by ? (by.pricing && by.pms ? 'both' : by.pricing ? 'pricing' : by.pms ? 'pms' : '') : undefined,
        syncing: r.PriceSync === shown(true), hidden: r.PricingHidden === shown(true), adjusted: r.OccupancyAdjusted === shown(true), occupancy: n$(r.OccupancyNext30), market: n$(r.OccupancyMarket30), occupancy7: n$(r.OccupancyNext7), market7: n$(r.OccupancyMarket7), mpi: n$(r.OccupancyIndex30),
        lastBooked: r.OccupancyLastBooked || null, pickup7: n$(r.OccupancyPickup7), pickup30: n$(r.OccupancyPickup30), base: n$(r.BasePrice), min: n$(r.MinPrice), max: n$(r.MaxPrice), recommended: n$(r.RecommendedBasePrice), currency: r.Currency || '',
        pushedAt: r.PricesPushedAt || null, group: r.PricingGroup || '' };
    });
    const list = rows.filter(x => (!want || x.tagged) && (!syncing || x.syncing))
      .sort((a, b) => (a.occupancy === null) - (b.occupancy === null) || (a.occupancy ?? 0) - (b.occupancy ?? 0) || (a.market ?? 0) - (b.market ?? 0) || (a.listing.title || a.listing.handle).localeCompare(b.listing.title || b.listing.handle));
    // the fields the page names its columns by, as Mench names them
    const named = await entitiesSaid(['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'Active', 'Listed', 'Currency', 'PricingGroup'].map(k => E.field.get(k)).concat([tagChoice]));
    const fields = {}; for (const k of ['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'Active', 'Listed', 'Currency', 'PricingGroup']) { const u = named.get(E.field.get(k)); if (u) fields[k] = u; }
    if (named.get(tagChoice)) fields.ListingTags = named.get(tagChoice);
    // what the log keeps: counts, never a listing, a value or the tag asked for
    log('[pms] member ' + me.id + ' read how booked ' + rows.length + ' listings are through ' + conns.length + ' pricing tool connections' + (fresh ? ', afresh' : '') + ': ' + list.length + ' shown' + (want ? ', by a tag' : '') + (syncing ? ', syncing only' : ''));
    return { ok: true, tag, syncing, connections: perConn, total: rows.length, shown: list.length, rows: list, fields,
      tags: [...tagsSeen.values()].sort((a, b) => (b.pricing + b.pms) - (a.pricing + a.pms) || a.name.localeCompare(b.name)).slice(0, 300) };
  }

  /* ---------- a pricing tool's settings: asked for when they are needed, changed once whoever may connect apps, or change prices, approves ---------- */
  // Each night's price stays in the pricing tool. What it is steered by (a listing's base, minimum and maximum price, and
  // whether it sends prices to the PMS) is read when it is needed and changed from here.
  //   body: { connection, listing }                     what the tool holds for this listing right now. Nothing is written
  //         { ..., set: { BasePrice, MinPrice, ... } }   the change, old beside new. Nothing is sent and nothing is written
  //         { ..., set, seen, confirmed: true }          sent, by whoever may connect apps, signed in on the site, and only when
  //                                                      the tool still holds what the change was shown against (`seen`).
  //                                                      Then the tool is read again, Mench takes what it holds through
  //                                                      the path an update takes, and each value they approved is written as a link of
  //                                                      the member's own from @PMSChanges to the listing
  const sends = often(Infinity, { now }), asked = often(Infinity, { now });      // changes sent, and listings asked about, an hour by one member: each costs the tool a request
  const changing = new Set();                                 // the connections a change is being sent through right now: no import or update of one starts until it is written
  const shown = v => v === undefined || v === null ? '' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v);
  // The changes somebody confirmed of these listings at a pricing tool, the newest first: who, when, and what of it changed. Where the tool did not take one, what it holds instead
  async function priced(list, app) {
    const names = await entitiesSaid(list.flatMap(x => x.lines.map(l => l.field))), called = id => (names.get(id) || {}).name || '@' + id;
    return list.map(x => ({ ...x, lines: x.lines.slice(0, 8).map(l => (!l.field ? l.words : l.how !== 'refused' ? goes(called(l.field), l.from, l.words)
      : l.holds !== undefined ? Sx('SayWasAskedForAndHolds8brw', "{}: {} was asked for, and {} holds {}", called(l.field), l.words, app, l.holds || Sx('SayNothing4bon', "nothing")) : Sx('SayWasAskedForAndCouldNotBeReadAfterwards8pmj', "{}: {} was asked for, and {} could not be read afterwards", called(l.field), l.words, app))) }));
  }
  const TOLD$ = ['taken', 'refused'], approvedOf = async (at, conn, obj) => priced(await changes.before(q, at, obj, 12, { conns: [N(conn.id)], how: TOLD$ }), conn.pms.name);
  // ...of every pricing tool this member reads: Map(the listing's id → [{ id, at, lines, nights: some nights of it, and none of its settings }])
  async function pricesChanged(me, objs) {
    const at = await ids(), out = new Map(); if (!me || !at.pmsconnections || !objs.length) return out;
    const all = await pmss(at), tools = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)].filter(isTool); if (!tools.length) return out;
    const list = await changes.before(q, at, objs, Infinity, { conns: tools.map(c => N(c.id)), how: TOLD$ }), nights = new Set(list.filter(x => x.lines.every(l => !l.field)).map(x => x.id));
    for (const { obj, id, at: when, lines } of await priced(list, tools[0].pms.name)) out.set(obj, [...(out.get(obj) || []), { id, at: when, lines, nights: nights.has(id) || undefined }]);
    return out;
  }
  async function settings(site, me, body) {
    const { at, conn, own, as, lent } = await toolFor(me, body.connection), tool = conn.pms && conn.pms.adapter && conn.pms.adapter.settings;
    if (!tool) throw new Say(conn.pms ? Sx('SayHasNothingThatIsChangedFromHere57qw', "{} has nothing that is changed from here", conn.pms.name) : Sx('SayThisAppHasNothingThatIsChangedFromHere', "This {app} has nothing that is changed from here"));
    if (!conn.company) throw new Say(NEEDS());
    const E = await engine.ids();
    if (!E.ready || !at.pmschanges) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const held = await engine.holds(conn.id, 'Listings', String(body.listing || '').replace(/^@/, '').slice(0, 80));
    if (!held) throw new Say(Sx('SayThatIsNotAListingThisConnectionHasBroughtIn', "That is not {a listing} this {connection} has brought in"));
    if (!asked(me.id, HOUR.asked)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    const said = e => e.message + (e.said ? ': ' + e.said : ''), client = await clientOf(own, as, at, conn);
    const ask = async () => { try { return await tool.read(client, held.id); } catch (e) { if (e instanceof PmsError) throw new Say(said(e)); throw e; } };
    const rec = await ask();
    if (!rec) throw new Say(Sx('SayNoLongerHoldsThisListing5nis', "{} no longer holds this {listing}", conn.pms.name));
    // every field the tool holds for the listing, as Mench names it; the ones it lets be changed say what they are
    const named = await entitiesSaid([...E.field.values()]), word$ = k => { const u = named.get(E.field.get(k)) || {}; return { key: k, handle: u.handle || '', name: u.name || k, cover: u.cover || '' }; };
    const holding = r => [...new Set([...tool.fields.map(f => f.key), ...Object.keys(r.fields || {})])].filter(k => E.field.get(k) && (tool.fields.some(f => f.key === k) || shown(r.fields[k]) !== ''))
      .map(k => ({ ...word$(k), value: shown(r.fields[k]), sets: (tool.fields.find(f => f.key === k) || {}).is || undefined }));
    const sender = sendsPrices(me, lent);            // who may send a change: whoever may connect apps, or was given the prices, signed in on the site. A key prepares one, and no more
    const base = { ok: true, connection: conn.handle, app: conn.pms.name, listing: held.handle, may: sender, holds: holding(rec) };
    if (!body.set || typeof body.set !== 'object') return { ...base, changes: await approvedOf(at, conn, held.obj) };
    // what is asked for: only what this tool lets be changed, each read as what it is
    const want = {};
    for (const f of tool.fields) {
      const v = body.set[f.key];
      if (v === undefined || v === null || v === '') continue;
      if (f.is === 'flag') { if (![true, false, 'Yes', 'No'].includes(v)) throw new Say(Sx('SayIsYesOrNo8u5s', "{} is {Yes} or {No}", (word$(f.key).name))); want[f.key] = v === true || v === 'Yes'; }
      else { const n = typeof v === 'number' ? v : /^\d{1,7}(\.\d{1,2})?$/.test(String(v).trim()) ? N(String(v).trim()) : NaN; if (!Number.isFinite(n) || n <= 0 || n > 9999999) throw new Say(Sx('SayIsAPriceAboveZeroSuchAs180Or179507fsr', "{} is a price above zero, such as 180 or 179.50", (word$(f.key).name))); want[f.key] = Math.round(n * 100) / 100; }
    }
    const review = tool.fields.filter(f => want[f.key] !== undefined && shown(want[f.key]) !== shown(rec.fields[f.key])).map(f => ({ ...word$(f.key), from: shown(rec.fields[f.key]), to: shown(want[f.key]) }));
    const wrong = review.length ? tool.wrong({ ...rec.fields, ...want }) : '';
    if (wrong) throw new Say(wrong);
    if (body.confirmed !== true) return { ...base, review };
    // sending it: who may, on the site, to what was shown
    if (me.viaKey) throw new Refuse(Sx('SayAChangeIsConfirmedSignedInOnTheSiteNotThroug1ohy', "A change is confirmed signed in on the {site}, not through a key"));
    { const perms = await permsOf(at, conn); if (perms.size && (perms.get('Listings') || {}).perm !== 'write') throw new Say(Sx('SayThisConnectionOnlyReadsFromOpenItsDetailsInC39iu', "This {connection} only reads from {}. Open its details in {Connectors} and choose {Read} and write first", conn.pms.name)); }
    if (!sender) throw new Refuse(rights.shut(me, PRICING, spacesOf(conn)));
    if (!review.length) throw new Say(Sx('SayNothingWouldChangeAlreadyHoldsThis5eo7', "Nothing would change: {} already holds this", conn.pms.name));
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(Sx('SayWaitForWhatIsUnderWayOnThisConnectionToFinis7r5w', "Wait for what is under way on this {connection} to finish first"));
    const seen = body.seen && typeof body.seen === 'object' ? body.seen : null;
    if (!seen || review.some(c => String(seen[c.key] ?? '') !== c.from)) throw new Say(Sx('SayHoldsSomethingElseNowThanWhatWasShownLookAtT4ob8', "{} holds something else now than what was shown. Look at the change again", conn.pms.name));
    if (!sends(me.id, HOUR.prices)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const what = {}; for (const f of tool.fields) if (review.some(c => c.key === f.key)) what[f.as] = want[f.key];
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeIsAlreadyBeingSentThroughThisConnecti56l6', "A change is already being sent through this {connection}. Try again in a moment"));
    changing.add(conn.id);
    try {
      // said before it is sent, so that the log holds it even where the server stops before Mench does: who, how many settings, and never a value
      log('[pms] member ' + me.id + ' is sending a change of ' + review.length + ' settings of one listing to @' + conn.pms.handle + ' through connection ' + conn.id);
      let sent;
      try { sent = await tool.write(client, held.id, what); }
      catch (e) { if (e instanceof PmsError) throw new Say(e.kind === 'network' ? Sx('SayDidNotAnswerItMayOrMayNotHaveTakenTheChangeO1bvp', "{} did not answer. It may or may not have taken the change: open this again to see what it holds now", conn.pms.name) : said(e)); throw e; }
      // read again: Mench takes what the tool holds, not what was asked for
      let after = null; try { after = await tool.read(client, held.id); } catch (e) { if (!(e instanceof PmsError)) throw e; }
      const took = [], kept = [];
      for (const c of review) { const has = after ? shown(after.fields[c.key]) : ''; (after && has === c.to ? took : kept).push({ ...c, holds: has }); }
      // what was approved, on Mench as the member's own links: each value that changed, and each that was asked for and not taken, with what the tool holds instead
      const was = (list, k) => Object.fromEntries(list.map(c => [c.key, c[k]])), of = (list, state, more = {}) => (list.length ? [{ now: { c: conn.id, obj: held.obj, state, set: was(list, 'to'), from: was(list, 'from'), ...more } }] : []);
      const wrote = await write(run => changes.put(run, own, me.id, at, [...of(took, 'taken'), ...of(kept, 'refused', after ? { both: was(kept, 'holds') } : {})]));
      let interactions = 0;
      if (after) {
        const all = await pmss(at), account = (await accountOf(conn)) || (await conn.pms.adapter.account(client)).id;
        const c = await engine.open({ site: own, me: as, conn, company: conn.company, pmsId: conn.pms.id, account, others: (await connectionsOf(as, at, all)).map(x => x.id), kin: await kinOf(as, at, conn), state: null, wanted: new Set(['Listings']),
          adopt: conn.pms.adapter.adopts ? await sourcesOf(at, all, conn) : null });
        await engine.kind(c, 'Listings', { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, interactions: 0 }, (async function* () { yield [after]; })());
        interactions = c.interactions;
      }
      log('[pms] member ' + me.id + ' sent a change of ' + review.length + ' settings of one listing to @' + conn.pms.handle + ' through connection ' + conn.id + ': ' + took.length + ' taken, ' + kept.length + ' not' + (sent.errors.length ? ', ' + sent.errors.length + ' refused in words' : '') + ', ' + (interactions + wrote) + ' interactions');
      return { ...base, holds: after ? holding(after) : base.holds, sent: true, took, kept, errors: sent.errors, unread: !after || undefined, changes: await approvedOf(at, conn, held.obj) };
    } finally { changing.delete(conn.id); }
  }
  /* ---------- for Pace Report (apps/7930787.js) ---------- */
  const TOLD = { BasePrice: 'base', MinPrice: 'min', MaxPrice: 'max', RecommendedBasePrice: 'recommended', PriceSync: 'sync', PricesPushedAt: 'sent', Currency: 'cur', PricingGroup: 'group' }, PRICES = ['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice'];
  const isTool = c => !!(c.pms && c.pms.adapter && c.pms.adapter.settings), PRICING = 'MayChangePrices', prices = (me, c, how) => spacesOf(c).some(id => rights.inside(me, PRICING, how, id)), sendsPrices = (me, lent) => !me.viaKey && (lent || rights.may(me, 'MayConnectApps') || rights.may(me, PRICING));
  /* The connection of a pricing tool, for whoever changes prices through it: one they made, or one shared with a space they run, or are in where they were given that (@MayChangePrices). `as`: with whose rights the tool is asked,
     and what it holds is written down: whoever made it. `lent`: it is somebody else's */
  async function toolFor(me, handle) {
    const at = await ids(), want = String(handle || '').replace(/^@/, '').toLowerCase(), c = me ? (await sharedWith(me, at, await pmss(at))).find(x => x.handle.toLowerCase() === want) : null;
    if (c && !prices(me, c, await spaces.of(me))) throw new Refuse(rights.shut(me, PRICING, spacesOf(c), rights.noKey()));
    return c ? { at, conn: c, own: { id: c.site }, as: { id: c.creator }, lent: true } : { ...await mine(me, handle), as: me, lent: false };
  }
  /* The prices a pricing tool holds for the listings a PMS brought in, as an import keeps them on Mench: Map(the listing's id → { conn, app, mine, base, min, max, recommended, sync, sent, cur,
     group }), of the connections this member reads. `mine`: they made that connection, and so may ask the tool through it; `lent`: they were given its prices to change. A listing two tools hold is told by the one that sends its prices */
  async function pricesOf(me) {
    const at = await ids(), out = new Map(); if (!me || !at.pmsconnections) return out;
    const all = await pmss(at), how = await spaces.of(me), conns = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)].filter(isTool); if (!conns.length || !(await engine.ids()).ready) return out;
    for (const { obj, conn, said } of await heldIn(conns, Object.keys(TOLD))) {
      const x = Object.fromEntries(Object.entries(said).map(([k, v]) => [TOLD[k], PRICES.includes(k) ? N(v) || null : k === 'PriceSync' ? v === shown(true) : v]));
      if (!out.has(obj) || (x.sync && !out.get(obj).sync)) out.set(obj, { conn: conn.handle, app: conn.pms.name, mine: conn.creator === me.id, lent: (conn.creator !== me.id && prices(me, conn, how)) || undefined, ...x });
    }
    return out;
  }
  // What the pricing tools say of the market of these listings (`wanted`: a set of their ids), through the connections this member made: Map(id → { next7, next30, next90, last30, rate, atMinimum })
  async function marketOf(me, wanted) {
    const at = await ids(), all = await pmss(at), out = new Map(), sends = new Set(), trouble = [];
    const tools = (await connectionsOf(me, at, all)).filter(c => isTool(c) && c.company), had = new Map((await heldIn(tools, ['PriceSync', 'OccupancyMarket7', 'OccupancyMarket30'])).map(x => [x.conn.id + ' ' + x.obj, x.said]));
    for (const conn of tools) {
      try {
        const client = await clientOf({ id: conn.site }, me, at, conn);
        for (const [pid, { obj: id }] of await engine.heldOf(conn.id, 'Listings')) {
          const x = had.get(conn.id + ' ' + id) || {}, sync = x.PriceSync === shown(true), where = conn.pms.adapter.whereOf(pid); if (!where || !wanted.has(id) || (out.has(id) && (sends.has(id) || !sync))) continue;
          const said = client.metrics ? await client.metrics(where) : null, num = v => (v === undefined || v === '' ? undefined : N(v)); if (sync) sends.add(id);
          out.set(id, Object.fromEntries(Object.entries({ next7: num(x.OccupancyMarket7), next30: num(x.OccupancyMarket30), ...(said || {}) }).filter(([, v]) => v !== undefined && v !== null)));
        }
      } catch (e) { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; trouble.push(conn.name + ': ' + e.message + (e.said ? ' (' + e.said + ')' : '')); }
    }
    return { said: out, trouble };
  }
  // The tool that prices a listing, through a connection this member made: { conn, own, client, held }. `listing`: its handle
  async function toolOf(me, connection, listing) {
    const { at, conn, own, as, lent } = await toolFor(me, connection); if (!isTool(conn) || !conn.company) throw new Say(NEEDS());
    const held = await engine.holds(conn.id, 'Listings', String(listing || '').replace(/^@/, '').slice(0, 80)); if (!held) throw new Say(Sx('SayThatIsNotAListingThisConnectionHasBroughtIn', "That is not {a listing} this {connection} has brought in"));
    const where = conn.pms.adapter.whereOf(held.id); if (!where) throw new Say(Sx('SayThatIsNotAListingThisConnectionHasBroughtIn', "That is not {a listing} this {connection} has brought in"));
    return { at, conn, own, held, where, lent, client: await clientOf(own, as, at, conn) };
  }
  // What each night of a listing costs from one day to another, as its pricing tool says now: { nights: [{ day, price, stay, demand, shut }], currency, why }
  async function nightly(me, connection, listing, from, to) {
    const { client, where } = await toolOf(me, connection, listing); if (!client.prices) return { nights: [], currency: '', why: '' };
    if (!asked(me.id, HOUR.asked)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    try { return await client.prices(where, from, to); } catch (e) { if (e instanceof PmsError) throw new Say(e.message + (e.said ? ': ' + e.said : '')); throw e; }
  }
  /* Single nights of a listing changed at its pricing tool, in two steps, as its settings are: first what it would be, then, confirmed, sent. body: { connection, listing,
     nights: [{ day, pct, stay }], reason, confirmed }: so much less or more than the price the tool works out, and the shortest stay. A night that has a price or a rule of its own there stays as
     it is (`own`), and one at the lowest price the listing may have cannot cost less (`low`): of such a one only the shortest stay changes. Gives { app, may, nights: [{ day, pct, stay, price,
     after }], own, low, min, currency }, and `sent`: how many the tool took */
  async function nights(site, me, body) {
    const { at, conn, own, held, where, client, lent } = await toolOf(me, body.connection, body.listing), app = conn.pms.name, sender = sendsPrices(me, lent), say = e => new Say(e.message + (e.said ? ': ' + e.said : ''));
    if (!client.override) throw new Say(Sx('SayHasNothingThatIsChangedFromHere57qw', "{} has nothing that is changed from here", app));
    const want = (Array.isArray(body.nights) ? body.nights : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(String(x.day))).map(x => ({ day: String(x.day), pct: Math.max(-75, Math.min(300, Math.round(N(x.pct) || 0))), stay: Math.max(0, Math.min(60, Math.round(N(x.stay) || 0))) })).filter(x => x.pct || x.stay).sort((a, b) => a.day < b.day ? -1 : 1);
    if (!want.length) throw new Say(Sx('SayNoNightIsLeftToChange', "No night is left to change"));
    if (!asked(me.id, HOUR.asked)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    const from = want[0].day, to = want[want.length - 1].day; let kept, costs, rec;
    try { kept = await client.overridden(where, from, to); rec = await conn.pms.adapter.settings.read(client, held.id); costs = await client.prices(where, from, to).catch(e => { if (e instanceof PmsError) return { nights: [], currency: '' }; throw e; }); } catch (e) { if (e instanceof PmsError) throw say(e); throw e; }
    const price = new Map(costs.nights.map(x => [x.day, x.price])), min = N(rec && rec.fields && rec.fields.MinPrice) || 0, free = want.filter(x => !kept.has(x.day));
    const at$ = x => { const p = price.get(x.day), after = p && x.pct ? Math.max(x.pct < 0 ? Math.min(min, p) : 0, Math.round(p * (1 + x.pct / 100))) : p; return p && x.pct && after === p ? { ...x, pct: 0, price: p, after: p, low: true } : { ...x, price: p, after }; }, all = free.map(at$), left = all.filter(x => x.pct || x.stay);
    const out = { ok: true, connection: conn.handle, app, listing: held.handle, may: sender, nights: left, own: want.length - free.length, low: all.filter(x => x.low).length || undefined, min: min || undefined, currency: costs.currency };
    if (body.confirmed !== true) return out;
    if (me.viaKey) throw new Refuse(Sx('SayAChangeIsConfirmedSignedInOnTheSiteNotThroug1ohy', "A change is confirmed signed in on the {site}, not through a key"));
    if (!sender) throw new Refuse(rights.shut(me, PRICING, spacesOf(conn)));
    { const perms = await permsOf(at, conn); if (perms.size && (perms.get('Listings') || {}).perm !== 'write') throw new Say(Sx('SayThisConnectionOnlyReadsFromOpenItsDetailsInC39iu', "This {connection} only reads from {}. Open its details in {Connectors} and choose {Read} and write first", app)); }
    if (!left.length) throw new Say(Sx('SayNoNightIsLeftToChange', "No night is left to change"));
    if (!sends(me.id, HOUR.prices)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeIsAlreadyBeingSentThroughThisConnecti56l6', "A change is already being sent through this {connection}. Try again in a moment"));
    changing.add(conn.id);
    try {
      log('[pms] member ' + me.id + ' is sending a change of ' + left.length + ' nights of one listing to @' + conn.pms.handle + ' through connection ' + conn.id);
      let took; try { took = await client.override(where, left.map(({ day, pct, stay }) => ({ day, pct, stay })), oneLine(body.reason, 120)); }
      catch (e) { if (e instanceof PmsError) throw e.kind === 'network' ? new Say(Sx('SayDidNotAnswerItMayOrMayNotHaveTakenTheChangeO1bvp', "{} did not answer. It may or may not have taken the change: open this again to see what it holds now", app)) : say(e); throw e; }
      const n = took.size || left.length, next = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
      // each stretch of nights that changes alike, with what changes of it: its price, or its shortest stay (words, since no field of the listing is changed)
      const spans = k => { const out = []; for (const x of left.filter(y => y[k])) { const l = out[out.length - 1]; if (l && l.v === x[k] && next(l.z) === x.day) l.z = x.day; else out.push({ a: x.day, z: x.day, v: x[k] }); } return out.map(l => l.a + (l.z === l.a ? '' : ' … ' + l.z) + ': ' + (k === 'pct' ? (l.v > 0 ? '+' : '−') + Math.abs(l.v) + '%' : Sx('SayShortestStay4trk', "shortest stay {}", l.v))); };
      if (at.pmschanges) await write(run => changes.put(run, own, me.id, at, [{ now: { c: conn.id, obj: held.obj, state: 'taken', set: {}, from: {}, words: [...spans('pct'), ...spans('stay')] } }]));
      log('[pms] member ' + me.id + ' sent a change of ' + left.length + ' nights to @' + conn.pms.handle + ': ' + took.size + ' said to be taken');
      return { ...out, sent: n };
    } finally { changing.delete(conn.id); }
  }
  // For the editor of an entity (apps/31912.js, apps/42145.js). What an import keeps is an entity like any other, placed under its
  // kind, so the editor shows the kind's dynamic profile; its values are private values, and are shown
  // here for a reader who may read that connection: the member who made it, and the members of its company.
  //   links: the entity's links under its profile's fields, [{ id, field, creator, value }]
  //   gives  { values: { link id → { value, by: the connection's handle } }, kept: null | { born, by: [{ handle, name, pms }] } }
  // `kept` says the entity is one an import keeps: its profile is then read here and changed in the PMS, since a change made
  // only here would be written over by the next update. Any other entity gets nothing from this, in two short questions.
  // links: the values the profile holds, [{ id, field, creator, value }]. Gives { values: link id → { value, by } for what the
  // reader's connections wrote, hidden: the links another connection wrote, which this reader does not read, kept }.
  async function profileOf(me, objId, links) {
    const out = { values: new Map(), hidden: new Set(), kept: null };
    if (!me || !objId) return out;
    const at = await ids();
    if (!at.pmsconnections) return out;
    const born = await engine.bornOf(objId).catch(() => null);
    const isConn = born ? false : (await mench.links(q, { entity_in: at.pmsconnections, entity_out: N(objId), entity_type: INCLUDE, alone: true }, '1', '', 1)).length > 0;
    if (!born && !isConn) return out;
    const all = await pmss(at), may = [...(await connectionsOf(me, at, all)), ...(await sharedWith(me, at, all))];
    const got = links.length && may.length ? await engine.opens(may.map(c => c.id), objId, links) : new Map();
    const writers = [...new Set(links.map(l => N(l.creator)))], mayIds = new Set(may.map(c => N(c.id)));
    const conns = writers.length ? new Set((await mench.links(q, { entity_in: at.pmsconnections, entity_out: writers, entity_type: INCLUDE, alone: true }, 'entity_out')).map(r => N(r.entity_out))) : new Set();
    for (const l of links) if (conns.has(N(l.creator)) && !mayIds.has(N(l.creator))) out.hidden.add(String(l.id));
    const by = [...new Set([...got.values()].map(v => v.by))].map(id => may.find(c => c.id === id)).filter(Boolean);
    for (const [link, v] of got) out.values.set(link, { value: v.value, by: (may.find(c => c.id === v.by) || {}).handle || '' });
    if (born) out.kept = { born, by: by.map(c => ({ handle: c.handle, name: c.name, pms: c.pms ? c.pms.name : '' })) };
    // what its reader may change here and have sent to the PMS: the reader made a connection that keeps it, signed in on the
    // site, and the PMS's adapter can write the field. And what they changed that has not been taken yet
    if (born && !me.viaKey && (await allowed(me, at))) {
      const keep = await engine.keepers(objId, born), conn = (await connectionsOf(me, at, all)).find(c => keep.includes(c.id) && c.company);
      const can = conn ? await writable(conn, born) : new Map();
      if (conn && can.size) {
        out.kept.conn = conn.handle; out.kept.pms = conn.pms.name; out.kept.writes = [...can.keys()];
        out.kept.pending = new Map();
        for (const ch of await changesOf(at, conn.id, objId)) for (const [key, to] of Object.entries(ch.set || {})) { const id = [...can].find(([, f]) => f.key === key); if (id && !out.kept.pending.has(id[0])) out.kept.pending.set(id[0], { to: String(to), state: ch.state, error: ch.e || '', sent: !!ch.s, task: ch.t || '' }); }
      }
    }
    return out;
  }

  /* ---------- both ways ----------
     Mench to the PMS. A value changed here on something a connection keeps is written on the interaction first, as its member's:
     a link from @PMSChanges to the thing for each value, which says that it waits, through which connection, what it is to
     be, and beside it what it was (apps/3900164.changes.js). It is sent to the PMS in the same moment; the PMS is read again,
     and Mench takes what it holds through the path an import takes. Then it says that it was taken. A PMS that does not
     answer leaves it waiting, to be sent again when a run of the connection ends, when a loop names the connection, and every
     few minutes; one that refuses it leaves it as not taken, with what the PMS said. Sent by a member signed in on the site who
     made the connection, never through a key.
     The PMS to Mench. Its member switches live updates on: the PMS is given an address of this connection's own to call,
     and the key it signs its calls with is kept on the connection, a private value, under @LiveUpdates. A call that is signed
     right is answered at once; the record it names is then read from the PMS and written as an import writes it, so a
     call that comes twice, or late, changes nothing. A loop that names the connection still reads everything again. */
  const changes = Changes({ engine });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /* what a connection's adapter can change of a kind at its PMS: { field id → { key, is, must } }. Of the custom fields it has, each is a key of its own (@ and the number of its entity); of its tags and of
     its amenities there is one, the list they stand on, whose change says which come and which go (`marks`) */
  async function writable(conn, born) {
    const w = conn.pms && conn.pms.adapter && conn.pms.adapter.writes && conn.pms.adapter.writes[born];
    if (!w) return new Map();
    { const perms = await permsOf(await ids(), conn); if (perms.size && (perms.get(born) || {}).perm !== 'write') return new Map(); }      // given to read and no more: nothing of it is open to change here
    const E = await engine.ids(), { as, choice } = M.KINDS[born];
    if (as === 'field') return new Map((await engine.fieldsHeld(conn.id, born)).map(f => [f.entity, { key: '@' + f.entity, is: f.type === 'decimal' ? 'number' : f.type === 'date' ? 'date' : 'words' }]));
    return new Map((as === 'option' ? [[E.choice.get(choice), { key: born, is: 'marks' }]] : w.fields.map(f => [E.field.get(f.key), f])).filter(([id]) => id));
  }
  // The changes of a connection that wait, were not taken or ask which value stands, the oldest first; of one thing when `objId` is given
  const changesOf = (at, connId, objId = 0, states = Changes.OPEN) => changes.open(q, at, { obj: objId, conn: connId, states });
  /* The listings of a connection somebody else made are changed by whoever runs a space it is shared with, and whoever is in one and was given that (rights.js), who needs not be one who may connect apps: all of a listing (@MayChangeListings),
     what its page says (@MayChangeListingContent) or its custom fields alone (@MayChangeListingFields). `part`: the part it is about, none for what its page says. What it may change there stays its maker's to say */
  const LENDS = { Listings: 'MayChangeListingContent', ListingCustomFields: 'MayChangeListingFields' }, actsOf = part => [LENDS[part || 'Listings'], 'MayChangeListings'].filter(Boolean), lent = (me, c, how, part) => actsOf(part).some(a => spacesOf(c).some(id => rights.inside(me, a, how, id)));
  // ...and whether a change that waits is still theirs to make as it is sent (`ids`: the links that say it): of whoever made the connection, while they may connect apps; of anybody else, a part of a listing of it that they are lent, or were for this once, with somebody's yes
  async function stillMay(at, conn, by, whole, part, ids) {
    if (by === conn.creator) return allowed({ id: by }, at); if (whole !== 'Listings') return false; const how = await spaces.of({ id: by });
    for (const id of spacesOf(conn)) { if (how.runs.has(N(id))) return true; if (how.opens.has(N(id))) for (const a of actsOf(part)) if ((await asks({ id: by }, a)) || (await rights.among(a, [by], id)).length || (await rights.byThen(a, id, true))(by, ids[0])) return true; }
    return false;
  }
  const through = (keep, list) => list.find(c => keep.includes(c.id) && c.company);
  // The connection of this member through which a thing is changed, and what may be changed of it. `part`: a part of the record's kind that the change is of (its licenses, its custom fields, its tags), sent and read back as that part
  async function changer(me, objId, part, sheet = false) {      // (sheet: asked from the Editor, where somebody may change what another member's connection keeps)
    if (!me || me.viaKey) throw new Refuse(Sx('SayWhatAPMSKeepsIsChangedByAMemberSignedInOnThe0e6q', "What {a PMS} keeps is changed by {a member} signed in on the {site}, not through a key"));
    const at = await ids(), whole = await engine.bornOf(objId), all = await pmss(at), born = !part ? whole : whole && partOf(part, all) === whole ? part : '', how = await spaces.of(me), theirs = sheet && whole === 'Listings' && born ? (await sharedWith(me, at, all)).filter(c => lent(me, c, how, born)) : [];
    if (!born || !at.pmschanges || !(theirs.length || await allowed(me, at))) throw new Say(Sx('SayThisCannotBeChangedFromHere', "This cannot be changed from here"));
    const keep = await engine.keepers(objId, whole), conn = through(keep, await connectionsOf(me, at, all)) || through(keep, theirs), can = conn ? await writable(conn, born) : new Map();
    if (conn && !can.size && ((conn.pms.adapter || {}).writes || {})[born]) throw new Say(Sx('SayMayOnlyReadThisGiveItReadAndWriteInItsSettin2478', "@{} may only read this: give it {Read and write} in its settings first", conn.handle));
    if (!conn || !can.size) throw new Say(Sx('SayOnlyTheMemberWhoMadeItsConnectionChangesThis', "Only the {member} who made its {connection} changes this"));
    return { at, conn, can, whole, born };
  }
  // the kind a part stands on: a license's is the listing it is of, and so is that of a listing's custom fields, tags and amenities (`on`, an adapter's writes)
  const partOf = (part, all) => { const k = M.KINDS[part], on = all.map(p => p.adapter && p.adapter.writes && p.adapter.writes[part] && p.adapter.writes[part].on).find(Boolean); return !k ? '' : k.as === 'part' ? k.of : on || ''; };
  // what the connection holds of these things now, for merged(): thing → { field → text, or the entities on a list }
  async function holdsNow(conn, can, born, objIds) {
    const list = [...can].find(([, f]) => f.is === 'marks'); if (!list) return engine.valuesHeld(conn.id, objIds, [...can.keys()]);
    const { on } = await engine.optionsHeld(conn.id, M.KINDS[born].choice, objIds); return new Map(objIds.map(id => [id, new Map([[list[0], on.get(N(id)) || new Set()]])]));
  }
  const isOf = (o, whole, born) => (o.k || '') === (born === whole ? '' : born);
  // what a member's change of one thing comes to on Mench, for changes.put: what waits from now on, in the place of what waited before
  const waiting$ = (conn, whole, born, objId, { set, from, takes }) => ({ now: { c: conn.id, obj: N(objId), state: 'waiting', set, from, ...(born !== whole ? { k: born } : {}) }, was: takes });
  // sent in a moment, once what was written stands; and a task that asked which of two values stands is finished where this change says it
  function soon(conn, own, me, takes) {
    const answered = takes.filter(o => o.state === 'asks' && o.t).map(o => o.t);
    if (answered.length && settled) { const t = setTimeout(() => { for (const tag of answered) settled(own, me, tag).catch(e => log('[pms] the task #' + tag + ' was answered but not set to finished: ' + String(e && e.message).slice(0, 160))); }, 300); if (t.unref) t.unref(); }
    for (const ms of [700, 7000]) { const t = setTimeout(() => { sendWaiting(conn.id).catch(e => log('[pms] the changes of connection ' + conn.id + ' were not sent: ' + String(e && e.message).slice(0, 160))); }, ms); if (t.unref) t.unref(); }
  }
  const tooMany = () => new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
  // Inside the transaction that saves the entity (apps/42145.js save): list = [{ field: a field's id, name, to }]. Gives the interactions written.
  async function record(run, site, me, objId, list, part = '') {
    const { at, conn, can, whole, born } = await changer(me, objId, part), some = list.filter(it => can.has(N(it.field))).slice(0, 40), own = { id: conn.site }; if (!some.length) return 0;
    const olds = (await changesOf(at, conn.id, objId)).filter(o => isOf(o, whole, born)), to = merged(can, (await holdsNow(conn, can, born, [N(objId)])).get(N(objId)) || new Map(), olds, some);
    if (to.nos.length) throw new Say(to.nos[0].no);
    if (!sends(me.id, HOUR.changes)) throw tooMany();
    const interactions = await changes.put(run, own, me.id, at, [waiting$(conn, whole, born, objId, to)]);
    soon(conn, own, me, to.takes);
    log('[pms] member ' + me.id + ' changed ' + Object.keys(to.set).length + ' fields of one ' + born + ' of connection ' + conn.id + ': written, waiting to be sent');
    return interactions;
  }
  /* Many things of one connection at once, as Editor asks (apps/3900242.editor.js): things = Map(thing → [{ field, name, to }]), all of one kind and one part. All of it is looked at before any is written,
     and where one value does not fit, none is; it is sent once all is written. `dry`: only looked at. Gives [{ id, set, from, nos }], what each comes to */
  async function recordAll(me, things, part = '', dry = false) {
    const objIds = [...things.keys()].map(N); if (!objIds.length) return [];
    const { at, conn, can, whole, born } = await changer(me, objIds[0], part, true), held = new Set((await mench.links(q, { entity_in: (await engine.ids()).kind.get(whole), entity_out: objIds, entity_creator: conn.id, entity_type: INCLUDE, num: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)));
    if (objIds.some(id => !held.has(id))) throw new Say(Sx('SayOnlyTheMemberWhoMadeItsConnectionChangesThis', "Only the {member} who made its {connection} changes this"));
    const olds = (await changesOf(at, conn.id)).filter(o => isOf(o, whole, born)), was = await holdsNow(conn, can, born, objIds), own = { id: conn.site };
    const all = objIds.map(id => ({ id, ...merged(can, was.get(id) || new Map(), olds.filter(o => o.obj === id), things.get(id)) })), work = all.filter(x => x.takes.length || Object.keys(x.set).length);
    if (dry || all.some(x => x.nos.length)) return all;
    if (!sends(me.id, HOUR.changes, work.length)) throw tooMany();
    for (let i = 0; i < work.length; i += 50) await write(run => changes.put(run, own, me.id, at, work.slice(i, i + 50).map(x => waiting$(conn, whole, born, x.id, x))));
    soon(conn, own, me, work.flatMap(x => x.takes));
    log('[pms] member ' + me.id + ' changed ' + all.filter(x => Object.keys(x.set).length).length + ' ' + born + ' of connection ' + conn.id + ' at once: written, waiting to be sent');
    return all;
  }
  // What a kind's shapes are given, for one record read on its own: the account, and whether custom fields are brought in.
  const accounts = new Map();
  async function ctxOf(conn, client, kinds) {
    let a = accounts.get(conn.id);
    if (!a || now() - a.at > 3600000) { a = { at: now(), account: await conn.pms.adapter.account(client) }; if (accounts.size > 500) accounts.clear(); accounts.set(conn.id, a); }
    return { account: a.account, since: 0, custom: kinds.some(k => k.born === 'ListingCustomFields'), resumed: false, known: async () => 'new', held: async () => false, holding: async keys => holdingOf(await ids(), conn)(keys) };
  }
  // One record, read on its own, written as a whole run would write it. Gives the counts of that.
  // One at a time for a connection, in the order they were asked for: a text that arrives by a call and by the next look
  // at once is written once, by whichever came first. A whole run writes in the same line, a few records at a time, so what is read on
  // its own waits for a moment and never for the run; and the run leaves alone whatever was written this way since it began.
  const writing = new Map();
  function inTurn(connId, fn) {
    const work = (writing.get(connId) || Promise.resolve()).then(fn), mark = work.then(() => {}, () => {}).then(() => { if (writing.get(connId) === mark) writing.delete(connId); });
    writing.set(connId, mark);
    return work;
  }
  // The choices that come with the lists of an app that is described on Mench: it has no list of its channels to let in by itself
  const besideOf = (conn, births) => { const of = (conn.pms && conn.pms.adapter && conn.pms.adapter.along) || {}; return [...births].flatMap(b => of[b] || []); };
  // `gone`: the id of a record its PMS no longer has, marked so instead of written. `quiet`: what was changed here is read back, which is no news (apps/3900164.pmsimport.js, onNews)
  function writeOne(at, conn, me, born, recs, kinds, gone = '', quiet = false) {
    return inTurn(conn.id, () => writeNow(at, conn, me, born, recs, kinds, gone, quiet));
  }
  async function writeNow(at, conn, me, born, recs, kinds, gone = '', quiet = false) {
    const own = { id: conn.site }, all = await pmss(at), account = await accountOf(conn);
    if (!account) throw new Say(Sx('SayThisConnectionsAccountCanNoLongerBeOpened6ota', "This {connection}'s account can no longer be opened"));
    const c = await engine.open({ site: own, me, conn, company: conn.company, pmsId: conn.pms.id, account, others: (await connectionsOf(me, at, all)).map(x => x.id), kin: await kinOf(me, at, conn), state: null, wanted: new Set([...kinds.map(k => k.born), born, ...besideOf(conn, kinds.map(k => k.born))]), few: true, quiet });
    if (gone) { const got = await engine.markGone(c, born, gone, new Date(now()).toISOString()); if (got.interactions) { moved(); } return got; }
    const row = { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, intents: 0, interactions: 0 };
    await engine.kind(c, born, row, (async function* () { yield recs; })());
    moved();
    return { ...row, interactions: c.interactions };
  }
  const connById = async (at, id) => { const all = await pmss(at); const rows = await q(`SELECT x.* FROM (${CONNS(at)}) x WHERE x.id = $4`, [at.pmsconnections, INCLUDE, all.map(p => p.id), N(id), at.pmscompanyof || 0]); return rows[0] ? connOf(rows[0], all) : null; };
  /* ---------- what a messaging app is written and asked through (apps/3541686.messaging.js) ---------- */
  // A connection still on the list, by its id, with its app: for a call its service makes to Mench, and for an answer a
  // member of its company sends. Null when it is gone, has no adapter or no company, or its member may no longer use the app.
  async function reach(connId) {
    const at = await ids(), conn = at.pmsconnections ? await connById(at, connId) : null;
    if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await keeping.goes(conn))) return null;
    return { at, conn, own: { id: conn.site }, me: { id: conn.creator } };
  }
  // Every connection on the list whose app is read by this adapter (`born`, as apps/20326.js says), whoever made it: { id, handle, name, creator, company, site, pms }
  const ofApp = bornAs => connsTo(p => !!p.adapter && p.adapter.born === bornAs);
  // ...and the apps whose connections can do something for a site itself: 'texts', 'email', 'files' or 'payments' (apps/3900164.siteuses.js)
  const does = what => adapters.filter(a => (a.does || []).includes(what)).map(a => a.born);
  async function connsTo(which) {
    const at = await ids(); if (!at.pmsconnections) return [];
    const all = (await pmss(at)).filter(which); if (!all.length) return [];
    const rows = await q(`${CONNS(at)} AND $4::bigint IS NULL ORDER BY c.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), null, at.pmscompanyof || 0]);
    return rows.map(r => connOf(r, all));
  }
  /* ---------- an app somebody connects that has no connector yet, built (apps/3900164.builds.js) ---------- */
  const building = Builds.onMench({ q, write: f => write(f), add: (...a) => add(...a), home: () => N(home), ids, said, conns: which => connsTo(which), typed: conn => typedOf(conn), who: whoMay, repo, now,
    // what a connection that is signed in is asked with; and what the listings of the same spaces hold, for an app that is asked about them
    signed: async conn => { const at = await ids(), c = await connById(at, conn.id), me = { id: c.creator }, own = { id: c.site }; return { token: await tokenOf(own, me, at, c), renew: () => tokenOf(own, me, at, c, true), creds: await credsOf(c) }; },
    holding: conn => async keys => { const at = await ids(); return said.holding(await sourcesOf(at, await pmss(at), conn), await engine.ids(), keys); },
    need: async conn => (await typedOf(conn)).connectorrequestscope || '',
    // (the newest one of somebody who may, unless its token was refused: whoever keeps it was asked for another then)
    keeper: async any => { const may = (await whoMay('MayApproveConnectors')).map(N); return (await ofApp('ClaudeCode')).filter(c => c.company && may.includes(c.creator) && (any || (trouble.says(c) || { how: 'wait' }).how === 'wait')).pop() || null; },
    client: conn => clientFor(conn.id), fared: (conn, e) => (e ? trouble.wrong(conn, e) : trouble.right(conn)), reads,
    create: async (text, options) => { const made = errands && await errands.as((site, me) => errands.create(site, me, { private: true, text }, { options })); return (made && made.hashtag) || ''; },
    publish: async (text, was) => { const [u] = await mench.entities(q, { id: (await ids()).pmsimporter }, 'handle'), [old] = was ? await mench.intents(q, { named: was, entity_creator: N(home) }, 'id') : [], r = await pub.publish(pool, q, { site: { id: N(home) }, me: { id: N(home), admin: true }, text: text + '\n\n@' + u.handle, language: 'en', trusted: true, ...(old ? { edit: N(old.id) } : {}) }); moved(); return r.hashtag; } });
  const builds = Builds({ ...building, finish: app => finishAll(app), tell: async x => { if (tell && tell.built) await tell.built(x); }, changed: () => { moved(); }, claim: claims, log, now });
  /* ---------- the description of an app, read beside its program once a day (apps/3900164.beside.js) ---------- */
  const readsBeside = require('./3900164.beside')({ q, write: work => write(work), model: () => engine.ids(), said, now, log, program: b => adapters.find(a => a.born.toLowerCase() === String(b || '').toLowerCase()) || null, conns: which => connsTo(which), client: conn => clientFor(conn.id),
    held: async conn => heldOf(await ids(), conn), creds: conn => credsOf(conn), asked: async conn => (await hostsSaid(q, await ids(), conn)).map(l => l.value), around: async conn => { const at = await ids(); return { since: await backOf(at, conn), holding: holdingOf(at, conn) }; }, stopped: async conn => !!trouble.says(conn) || await madeUp(conn.creator) || await madeUp(conn.maker) });      // (a connection of the demo is made up: its keys are nobody's, and its app is asked nothing)
  // A connection in the home site's space may be the one every site uses, for its email, files or texts. Which one that is stands in apps/3900164.siteuses.js, so this file only
  // tells whoever listens (server.js) that one was placed in that space, or taken out: answered with what every site could use it for and does not yet, which its member is then
  // asked. Never in the way of the sharing itself. Told neither (`on` left out), it answers whether every site uses this one now.
  let assigned = async () => false;
  const onHome = fn => { assigned = fn; };
  const tellHome = async (me, conn, on) => { if (!N(home) || !(await asks(me, 'MayChooseSiteConnections'))) return ''; try { return await assigned(me, conn, on); } catch (e) { log('[spaces] connection ' + conn.id + ' was ' + (on ? 'assigned to' : 'taken out of') + ' the home space, and the home site was not told: ' + String(e && e.message).slice(0, 160)); } };
  // The spaces that stand from the start, and who belongs to them: Mench, TalkToGenie and Superhost Management. Each is placed under @Spaces where it is not yet, and each member is placed under each with a link
  // that says `member`. Written as `by` (who may run every space), once: a second start finds every link there and writes
  // nothing.
  async function stand(site, { spaces = [], members = [], by = '' } = {}) {
    const at = await ids();
    if (!at.workspaces || !spaces.length) return 0;
    const find = async h => (await mench.entities(q, { if: typeof h === 'number' ? 'id = :h' : 'lower(handle) = lower(:h)', given: { h } }, 'id, handle', 'id', 1))[0];
    const who = by ? await find(by) : null, bosses = await whoMay('MayRunEverySpace');
    if (!who || !bosses.map(N).includes(N(who.id))) { log('[spaces] the standing spaces were not written: @' + by + ' may not run every space on this Mench'); return 0; }
    const ps = (await Promise.all(spaces.map(find))).filter(Boolean), ms = (await Promise.all(members.map(find))).filter(Boolean);
    const placed = (run, p) => mench.links(run, { entity_in: at.workspaces, entity_out: p.id, entity_type: INCLUDE, alone: true }, '1', '', 1);
    const member = (run, p, m) => mench.links(run, { entity_in: p.id, entity_out: m.id, entity_type: INCLUDE, entity_creator: bosses, alone: true, if: ROLE.is('l.value', 'member') }, '1', '', 1);
    // read first, outside Mench's lock: a start that has nothing to write does not wait for it
    let lacking = false;
    for (const p of ps) { if (!(await placed(q, p)).length) lacking = true; for (const m of ms) if (!lacking && !(await member(q, p, m)).length) lacking = true; if (lacking) break; }
    if (!lacking) return 0;
    let made = 0; const wrote = new Set();
    await write(async run => {
      for (const p of ps) {
        if (!(await placed(run, p)).length) { await add(run, site, N(who.id), INCLUDE, { entity_in: at.workspaces, entity_out: N(p.id) }); made++; wrote.add(p.handle); }
        for (const m of ms) if (!(await member(run, p, m)).length) { await add(run, site, N(who.id), INCLUDE, { entity_in: N(p.id), entity_out: N(m.id), value: ROLE.member }); made++; wrote.add(p.handle); }
      }
    });
    if (made) log('[spaces] the standing spaces: ' + [...wrote].map(h => '@' + h).join(', ') + ' with ' + ms.map(m => '@' + m.handle).join(', ') + ', ' + made + ' links written as @' + who.handle + ' (' + ps.length + ' spaces stand in all)');
    return made;
  }
  // A way to ask that connection's service, with its own credentials.
  const clientFor = async connId => { const r = await reach(connId); if (!r) throw new Say(Sx('SayThatConnectionCanNoLongerBeAsked', "That {connection} can no longer be asked")); return clientOf(r.own, r.me, r.at, r.conn); };
  // One record of a kind, written as a whole run would write it: a text that just arrived, an answer that was just sent.
  // Only for a kind its member gave the connection to read: a kind at none is not written, however it arrives.
  // One at a time for a connection, in the order they came. Gives the counts of what was written, or null.
  async function take(connId, born, recs) {
    const id = N(connId), r = await reach(id);
    if (!r || !M.KINDS[born] || !r.conn.pms.adapter.kinds.some(k => k.born === born)) return null;
    for (let n = 0; n < 3600; n++) { const run = runs.get(id); if (!run || run.state !== 'running' || run.what !== 'import' || QUIET.has(run.how)) break; await new Promise(res => { const t = setTimeout(res, 500); if (t.unref) t.unref(); }); }      // an import its member started writes the same threads: it is waited for
    const { kinds } = await lastKinds(r.at, r.conn);
    if (!kinds.some(k => k.born === born)) return null;
    for (const rec of recs || []) if (rec && rec.id) instep.touch(id, born, rec.id);
    return writeOne(r.at, r.conn, r.me, born, recs, kinds);
  }
  // What a connection's member said it may do with one kind: 'none', 'read' or 'write' (read and write)
  const permOf = async (connId, born) => { const r = await reach(connId); if (!r) return 'none'; const p = (await permsOf(r.at, r.conn)).get(born), ad = r.conn.pms && r.conn.pms.adapter; return p ? p.perm : ad ? unasked(ad.kinds, born, offers(ad).length > 0, mayChange(ad, born)) : 'none'; };
  // The value a connection keeps under one of this file's lists, and a way to replace it: what apps/3541686.messaging.js keeps
  // of the numbers answered on Mench. `by` writes it (the member who switched something); `num` is a blind index to find it by.
  const keptOf = async (connId, list) => { const at = await ids(); return at[list] ? openOf(q, { id: N(connId) }, at[list]) : null; };
  async function keep$(site, by, connId, list, text, num = null) {
    const at = await ids();
    if (!at[list]) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    return write(async run => {
      const k = await keys();
      for (const l of await mench.links(run, { entity_in: at[list], entity_out: N(connId), entity_type: INCLUDE, alone: true }, 'id', 'id')) await add(run, site, by, REMOVAL, { replaces: N(l.id) });
      if (text !== null && text !== undefined) await add(run, site, by, INCLUDE, { entity_in: at[list], entity_out: N(connId), num: num === null ? null : sitekey.blind(k, at[list], String(num)), value: String(text) });
    });
  }
  // The connection whose kept value under a list was given this blind index: the one a call to Mench names by its address.
  // every connection that keeps something under this list
  const holding = async list => { const at = await ids(); return at[list] ? (await mench.links(q, { entity_in: at[list], entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT l.entity_out AS id', '1')).map(r => N(r.id)) : []; };
  async function foundBy(list, num) {
    const at = await ids();
    if (!at[list] || !at.pmsconnections) return 0;
    const [r] = await mench.links(q, { entity_in: at[list], num: sitekey.blind(await keys(), at[list], String(num)), entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_in = :pmsconnections AND c.entity_out = l.entity_out AND c.entity_type = :include AND ${LIVE('c')})`, given: { pmsconnections: at.pmsconnections, include: INCLUDE } }, 'l.entity_out AS id', 'l.id DESC', 1);
    return r ? N(r.id) : 0;
  }
  // What is being brought in at this moment for a member: [{ handle, at }] (a preview is waited for on the page that asked for it)
  const underWayOf = me => [...runs.values()].filter(r => r.state === 'running' && r.what === 'import' && N(r.by) === N(me.id)).map(r => ({ handle: r.connection, at: new Date(r.started).getTime() }));
  // Is a preview or an import of a connection under way?
  const busy = connId => { const r = runs.get(N(connId)); return !!r && r.state === 'running'; };
  /* For Editor (apps/3900242.editor.js), which changes many listings at once: the connections whose listings may be changed at their PMS, the member's own and those shared with them, each with what its member
     gave it to do with a listing's own fields and with each part of it (`perm`: none, read or write), and what may be changed of each now (`can`, as writable gives it: nothing where it is not `own`, nor one of the parts they are `lent`) */
  async function editing(me) {
    const at = await ids(); if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), own = await connectionsOf(me, at, all), how = await spaces.of(me), shared = (await sharedWith(me, at, all)).filter(x => !own.some(o => o.id === x.id)), out = [];
    if (!(await allowed(me, at)) && !shared.some(c => Object.keys(LENDS).some(b => lent(me, c, how, b)))) return [];
    for (const c of [...own, ...shared]) {
      const w = c.pms && c.pms.adapter && c.pms.adapter.writes, parts = Object.keys(w || {}).filter(b => b === 'Listings' || w[b].on === 'Listings'); if (!parts.includes('Listings')) continue;
      const perms = await permsOf(at, c), mine$ = own.some(o => o.id === c.id) && !me.viaKey && !!c.company, lent$ = mine$ || me.viaKey || !c.company ? [] : parts.filter(b => lent(me, c, how, b)), may$ = mine$ || lent$.length > 0, r = runs.get(c.id);      // (own: they made it, and say what it may do; may: they change listings through it)
      out.push({ id: c.id, handle: c.handle, name: c.name || c.handle, pms: c.pms.name, own: mine$, may: may$, lent: lent$, running: !!(r && r.state === 'running'), perm: Object.fromEntries(parts.map(b => [b, (perms.get(b) || {}).perm || 'none'])),
        can: new Map(may$ ? await Promise.all(parts.filter(b => mine$ || lent$.includes(b)).map(async b => [b, await writable(c, b)])) : []), fields: w.Listings.fields });
    }
    return out;
  }
  // what waits to be sent through a connection, what its PMS did not take, and what asks which of two values stands: [{ links, obj, by, part, set, state, error, task }]
  const waitsOf = async connId => (await changesOf(await ids(), N(connId))).map(o => ({ links: o.links, obj: o.obj, by: o.by, part: o.k || '', set: o.set || {}, state: o.state, error: o.e || '', task: o.t || '' }));
  // What the PMS did not take is let go, and what it holds stands: the refused changes a member made of these things
  async function letGo(site, me, connId, objIds) {
    const want = new Set(objIds.map(N)), gone = (await waitsOf(connId)).filter(o => o.state === 'refused' && o.by === N(me.id) && want.has(o.obj)); if (gone.length) await write(run => mench.takeBack(run, site.id, me.id, gone.flatMap(o => o.links)));
    return gone.length;
  }
  /* Send what waits for a connection. What the PMS holds is asked first (both sides, below), each change is sent, the PMS is read again, and Mench given what it holds. Several are taken together, since a
     PMS may tell of many records in one answer (`reads`); one line at a time for a connection */
  const sending = new Set(), after = new Set(), tried = new Map(), TOGETHER = 10;      // (after: asked for while its changes were being sent, so it looks once more)
  async function sendWaiting(connId) {
    connId = N(connId);
    if (sending.has(connId)) { after.add(connId); return { sent: 0, waiting: 0 }; }
    sending.add(connId);
    const out = { sent: 0, waiting: 0, refused: 0 };
    try {
      const at = await ids(); if (!at.pmschanges || !at.pmsconnections) return out;
      const list = await changesOf(at, connId, 0, ['waiting']); if (!list.length) return out;
      tried.set(connId, now());
      const conn = await connById(at, connId); if (!conn || !conn.pms || !conn.pms.adapter || !conn.company) return out;
      const own = { id: conn.site }, { kinds } = await lastKinds(at, conn), perms = await permsOf(at, conn), writes = conn.pms.adapter.writes || {}, name = '@' + conn.pms.handle;
      const stands = (ch, state, more = {}) => ({ now: { c: connId, obj: ch.obj, ...(ch.k ? { k: ch.k } : {}), set: ch.set, from: ch.from, state, ...more }, was: [ch] }), rewrite = (ch, state, more) => write(run => changes.put(run, own, ch.by, at, [stands(ch, state, more)], { still: true }));      // how one stands from now on, unless its member changed it anew meanwhile
      let client = null, ctx = null; const maker = { id: conn.creator };      // (asked with the keys of whoever made the connection, and written as a reading of theirs is)
      /* What the PMS holds of some of them right now, as an import brings it in: change → { raw, rec }, null where it gives none, and nothing for one it could not be asked of. `custom`: with the custom fields,
         which take a question for each record */
      const readNow = async (some, custom) => {
        const got = new Map(), c = { ...ctx, custom: ctx.custom && custom };
        for (const back of new Set(some.filter(x => x.w.read).map(x => x.back))) {
          const kind = conn.pms.adapter.kinds.find(k => k.born === back), of = some.filter(x => x.back === back), ids$ = [...new Set(of.map(x => x.id))], many = (writes[back] || {}).reads; if (!kind) continue;
          for (const id of ids$) instep.touch(connId, back, id);
          const quiet = e => { if (!(e instanceof PmsError)) throw e; return undefined; }, raws = many && ids$.length > 1 ? await many(client, c, ids$).catch(quiet) || new Map() : new Map();      // (one its answer leaves out is asked for by itself)
          for (const id of ids$) { const raw = raws.has(id) ? raws.get(id) : await of[0].w.read(client, c, id).catch(quiet); if (raw !== undefined) for (const x of of) if (x.id === id) got.set(x, raw ? { raw, rec: kind.shape(raw, c) } : null); }
        }
        return got;
      };
      for (let i = 0; i < list.length; i += TOGETHER) {
        const ready = [];
        for (const ch of list.slice(i, i + TOGETHER)) {
          const part = ch.k && M.KINDS[ch.k] && (M.KINDS[ch.k].as === 'part' || (writes[ch.k] || {}).on) ? ch.k : '', born = part || await engine.bornOf(ch.obj), w = born && writes[born], whole = w && (w.on || (M.KINDS[born] && M.KINDS[born].of) || born);
          if (!w || !(await stillMay(at, conn, ch.by, whole, ch.k, ch.links))) { await rewrite(ch, 'refused', { e: Sx('SayOnlyTheMemberWhoMadeTheConnectionChangesThis', "Only the {member} who made the {connection} changes this") }); out.refused++; continue; }
          if (perms.size && (perms.get(born) || {}).perm !== 'write') { out.waiting++; continue; }      // given to read and no more since the change was made: it waits, and is not sent
          const back = w.on || born, id = await engine.pmsIdOf(connId, whole, ch.obj);
          if (!id) { await rewrite(ch, 'refused', { e: Sx('SayTheConnectionNoLongerKeepsThis', "The {connection} no longer keeps this") }); out.refused++; continue; }
          ready.push({ ch, born, w, back, id: String(id), fields: M.KINDS[born].as === 'field' });
        }
        if (!ready.length) continue;
        if (!client) try { client = await clientOf(own, maker, at, conn); ctx = await ctxOf(conn, client, kinds); } catch (e) { client = null; out.waiting += ready.length; continue; }
        const held = new Map([...await readNow(ready.filter(x => !x.fields), false), ...await readNow(ready.filter(x => x.fields), true)]), mine = new Map((ready.some(x => x.fields) ? await engine.fieldsHeld(connId, ready.find(x => x.fields).born) : []).map(f => [String(f.id), '@' + f.entity])), went = [];
        // what the PMS holds in the fields a change is of, by an answer of readNow; null where it is of a list, whose words say what comes and what goes
        const holds = (x, is) => !is || marksIn(x.ch.set[x.born]).size ? null : x.fields ? Object.fromEntries((is.rec.custom || []).map(v => [mine.get(String(v.id)), v.value])) : is.rec.fields;
        for (const x of ready) {
          const { ch, born, w, id } = x, is = held.get(x);
          if (w.read && is === undefined) { out.waiting++; continue; }
          // both sides: what the PMS holds in these fields right now. One somebody changed there since it was changed here is not written
          // over: nothing is sent, Mench takes theirs, and whoever changed it here says which of the two stands (apps/3900164.both.js). What comes to a list or goes from it takes nothing of anybody's away
          const has = holds(x, is), both = has ? sides.elsewhere(ch, has) : {};
          if (Object.keys(both).length) {
            const said = await calledOf(Object.keys(both)), t = await both$.ask(conn, ch, both, k => said.get(k) || k).catch(e => { log('[pms] who changed one ' + born + ' of connection ' + connId + ' on both sides was not asked: ' + String(e && e.message).slice(0, 160)); return ''; });
            await rewrite(ch, 'asks', { both, t }); out.asks = (out.asks || 0) + 1;
            const whole = kinds.length ? (await readNow([x], true)).get(x) : null; if (whole) await writeOne(at, conn, maker, x.back, [whole.rec], kinds, '', true).catch(() => null);
            log('[pms] ' + Object.keys(both).length + ' fields of one ' + born + ' of connection ' + connId + ' were changed at ' + name + ' too: nothing is sent, and member ' + ch.by + ' is asked which stands' + (t ? ' (#' + t + ')' : ''));
            continue;
          }
          try { if (w.on) await w.send(client, id, await asItSays(conn, born, ch.set), ctx, is && is.raw); else await w.send(client, id, ch.set); went.push(x); }
          catch (e) {
            if (!(e instanceof PmsError)) throw e;
            const gone = e.status >= 400 && e.status < 500 && e.status !== 429 && e.status !== 401 && e.status !== 408, why = (e.said || e.message || '').slice(0, 200);
            if (gone) { await rewrite(ch, 'refused', { e: why }); out.refused++; log('[pms] a change of one ' + born + ' was not taken by ' + name + ' through connection ' + connId + ' (' + (e.status || e.kind) + ')'); }
            else { if (why !== (ch.e || '')) await rewrite(ch, 'waiting', { e: why }); out.waiting++; }      // the same trouble again is not written again
          }
        }
        if (!went.length) continue;
        // sent. While a run of the connection is under way Mench waits for it to end: the change is marked sent, and read back then
        const r = runs.get(connId), later = (r && r.state === 'running' && !QUIET.has(r.how)) || changing.has(connId) || !kinds.length;
        const now$ = later ? new Map() : await readNow(went, true).catch(e => { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; return new Map(); });
        // A field it said yes to and holds as it was: read once more a moment later, since some answer before they have it, and then said to whoever changed it
        const not = x => { const has = holds(x, now$.get(x)); return has ? sides.unmoved(x.ch, has) : []; }, slow = went.filter(x => not(x).length);
        if (slow.length) { await sleep(4000 / quick); for (const [x, is] of await readNow(slow, true).catch(() => new Map())) now$.set(x, is); }
        for (const back of new Set(went.map(x => x.back))) {
          const of = went.filter(x => x.back === back), recs = [...new Map(of.filter(x => now$.get(x)).map(x => [x.id, now$.get(x).rec])).values()]; let res = null;
          if (recs.length) try { res = await writeOne(at, conn, maker, back, recs, kinds, '', true); } catch (e) { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; }
          for (const { ch } of of.filter(x => !res || !now$.get(x))) { if (!ch.s || (later && ch.e)) await rewrite(ch, 'waiting', { s: true }); out.waiting++; }      // taken by the PMS, not read back yet: tried again
          const done = res ? of.filter(x => now$.get(x)) : []; if (!done.length) continue;
          const says = Sx('SaySaidYesToThisAndStillHoldsWhatWasThereBefore1zz7', "{} said yes to this, and still holds what was there before", name), how = x => { const no = not(x), yes = Object.keys(x.ch.set).filter(k => !no.includes(k)); return no.length ? [stands(sides.part(x.ch, yes), 'taken'), stands(sides.part(x.ch, no), 'refused', { e: says })] : [stands(x.ch, 'taken')]; };
          // (each written as whoever changed it: some are of somebody the listings are lent to)
          const said = await write(async run => { let n = 0; for (const by of new Set(done.map(x => x.ch.by))) n += await changes.put(run, own, by, at, done.filter(x => x.ch.by === by).flatMap(how), { still: true }); return n; }), no = done.filter(x => not(x).length).length;
          out.sent += done.length - no; out.refused += no; moved(); if (no) log('[pms] ' + no + ' of the next were answered with yes, and what was there before still stands');
          log('[pms] ' + (done.length === 1 ? 'a change of ' + Object.keys(done[0].ch.set).length + ' fields of one ' + done[0].born : done.length + ' changes') + ' by member ' + done[0].ch.by + (done.length === 1 ? ' was' : ' were') + ' taken by ' + name + ' through connection ' + connId + ' and read back: ' + (res.interactions + said) + ' interactions');
        }
      }
      moved();
      return out;
    } finally { sending.delete(connId); if (after.delete(connId)) setImmediate(() => { sendWaiting(connId).catch(() => {}); }); }
  }
  // A change as its PMS is told of it: a custom field by the id its PMS gave it, and what comes to a list and what goes, each by every name it was ever called
  async function asItSays(conn, born, set) {
    if (M.KINDS[born].as === 'field') { const at = new Map((await engine.fieldsHeld(conn.id, born)).map(f => ['@' + f.entity, f.id])); return Object.fromEntries(Object.entries(set).filter(([k]) => at.has(k)).map(([k, v]) => [at.get(k), v])); }
    const now = marksIn(set[born]), ids = [...now.keys()], today = await entitiesSaid(ids), ever = await entities.called(q, ids), of = comes => ids.filter(id => now.get(id) === comes).map(id => [...new Set([(today.get(id) || {}).name, ...(ever.get(id) || [])].filter(Boolean))]).filter(x => x.length);
    return { add: of(true), drop: of(false) };
  }
  // what the fields of a change are called: its keys → their names
  async function calledOf(keys) { const E = await engine.ids(), at = k => k[0] === '@' ? N(k.slice(1)) : N(E.field.get(k) || E.choice.get((M.KINDS[k] || {}).choice)), said = await entitiesSaid(keys.map(at).filter(Boolean)); return new Map(keys.map(k => [k, (said.get(at(k)) || {}).name || k])); }
  // A field changed on both sides: who changed it here is asked which of the two stands, and their choice is followed (apps/3900164.both.js)
  const both$ = sides({ q, write, changes, engine, entitiesSaid: list => entitiesSaid(list), task, moved, log, send: connId => { const t = setTimeout(() => { sendWaiting(connId).catch(() => {}); }, 300); if (t.unref) t.unref(); } });
  const whichStands = async (site, me, intent) => both$.decide(await ids(), connById, site, me, intent);
  /* What a member changed at an app from here in one go, taken by it already (a booking given other nights, apps/3900264.change.js), as the member: { facts: [{ field: the model's word for it, '' where it has
     none, name, from, to }], words: [what else there is to say], why } */
  const goes = (name, from, to) => name + ': ' + (from ? from + ' → ' : '') + (to || Sx('SayNothing4bon', "nothing"));
  async function changedTo(way, me, objId, { facts = [], words = [], why = '' }) {
    const at = await ids(), E = await engine.ids(), set = {}, from = {}, rest = []; if (!at.pmschanges) return 0;
    for (const f of [...facts, ...(why ? [{ field: at.pmswhychanged ? '@' + at.pmswhychanged : '', name: Sx('SayWhy', "Why"), from: '', to: why }] : [])]) if (f.field && Changes.fieldId(E, f.field)) { set[f.field] = f.to; from[f.field] = f.from; } else rest.push(goes(f.name, f.from, f.to));
    const n = await write(run => changes.put(run, { id: way.site }, me.id, at, [{ now: { c: way.id, obj: N(objId), state: 'taken', set, from, words: [...rest, ...words] } }])); moved(); return n;
  }
  // and what was changed so before, the newest first: [{ id, at, by, lines: "Title: this → that" }]
  async function changed$(objId, most = 8) {
    const list = await changes.before(q, await ids(), objId, most), names = await entitiesSaid(list.flatMap(x => x.lines.map(l => l.field))), called = id => (names.get(id) || {}).name || '@' + id;
    return list.map(x => ({ ...x, lines: x.lines.slice(0, 12).map(l => (!l.field ? l.words : l.mark ? (l.mark === 'comes' ? '+' : '−') + called(l.field) : goes(called(l.field), l.from, l.words))) }));
  }
  // What waits for any connection is sent again: asked by the clock, at most once in ten minutes for a connection.
  async function sendAllWaiting() {
    const at = await ids(); if (!at.pmschanges || !at.pmsconnections) return 0;
    if (!(await mench.links(q, { entity_in: at.pmschanges, entity_type: INCLUDE, alone: true, if: Changes.STATE.at('l.value', 'waiting', 'sent') }, '1', '', 1)).length) return 0;
    let n = 0;
    for (const r of await mench.links(q, { entity_in: at.pmsconnections, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id', 'l.entity_out')) {
      if (now() - (tried.get(N(r.id)) || 0) < 600000) continue;
      try { n += (await sendWaiting(N(r.id))).sent; } catch (e) { log('[pms] the changes of connection ' + r.id + ' were not sent: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }

  /* live updates: the PMS calls when something changes there */
  // body: { connection, on }. Switched on and off by the member who made the connection. Of an app that is set up by hand what they do there is given back (`hand`), with the address it is to call, which is this connection's alone, and what it is to
  // sign its calls with. Asked for again while it is on, the same is given
  async function live(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection), hk = conn.pms && conn.pms.adapter && conn.pms.adapter.hooks, poll = conn.pms && conn.pms.adapter && conn.pms.adapter.poll;
    if (poll && !hk) {      // a mailbox: asked once a minute for new mail while this link stands (tick)
      if (!at.pmswebhook) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
      if (me.viaKey) throw new Refuse(Sx('SayLiveUpdatesAreSwitchedByAMemberSignedInOnThe4vdz', "Live updates are switched by {a member} signed in on the {site}"));
      const had = await openOf(q, conn, at.pmswebhook), on = body.on !== false;
      if (on && !had) await write(async run => { await add(run, own, me.id, INCLUDE, { entity_in: at.pmswebhook, entity_out: conn.id, value: await shut(conn.id, JSON.stringify({ poll: true })) }); });
      if (!on && had) await write(run => add(run, own, me.id, REMOVAL, { replaces: had.link }));
      if (on !== !!had) { moved(); log('[pms] member ' + me.id + ' switched live updates ' + (on ? 'on' : 'off') + ' for connection ' + conn.id); }
      return { ok: true, connection: conn.handle, live: on };
    }
    if (!hk) throw new Say(conn.pms ? Sx('SayCannotCallMenchYet3xht', "{} cannot call {Mench} yet", conn.pms.name) : Sx('SayThisAppCannotCallMenchYet6n1c', "This {app} cannot call {Mench} yet"));
    if (!at.pmswebhook) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!conn.company) throw new Say(NEEDS);
    if (me.viaKey) throw new Refuse(Sx('SayLiveUpdatesAreSwitchedByAMemberSignedInOnThe4vdz', "Live updates are switched by {a member} signed in on the {site}"));
    const had = await openOf(q, conn, at.pmswebhook), said = e => new Say(e.message + (e.said ? ': ' + e.said : '')), byHand = j => (hk.hand ? { hand: { app: conn.pms.name, says: hk.hand, address: hookBase + '/api/pms/hook/' + j.token, ...(hk.shared ? { secret: j.secret } : {}) } } : {});
    let client; try { client = await clientOf(own, me, at, conn); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
    if (body.on === false) {
      if (had) { let j = {}; try { j = JSON.parse(had.text); } catch (e) { j = {}; }
        try { if (j.id) await hk.off(client, j.id); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
        await write(run => add(run, own, me.id, REMOVAL, { replaces: had.link })); moved();
        log('[pms] member ' + me.id + ' switched live updates off for connection ' + conn.id); }
      return { ok: true, connection: conn.handle, live: false };
    }
    if (had) { let j = null; try { j = JSON.parse(had.text); } catch (e) { j = null; } return { ok: true, connection: conn.handle, live: true, ...(j && j.token ? byHand(j) : {}) }; }
    const token = crypto.randomBytes(24).toString('hex');
    let got; try { got = await hk.on(client, hookBase + '/api/pms/hook/' + token); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
    await write(async run => { const k = await keys();
      await add(run, own, me.id, INCLUDE, { entity_in: at.pmswebhook, entity_out: conn.id, num: sitekey.blind(k, at.pmswebhook, token), value: await shut(conn.id, JSON.stringify({ id: got.id, secret: got.secret, token, ev: crypto.createHash('sha256').update(hk.events.join(' ')).digest('hex').slice(0, 12) })) }); });
    moved();
    log('[pms] member ' + me.id + ' switched live updates on for connection ' + conn.id + ': @' + conn.pms.handle + ' calls for ' + hk.events.length + ' kinds of change');
    return { ok: true, connection: conn.handle, live: true, ...byHand({ token, secret: got.secret }) };
  }
  // What a connection brought in before Mench held what it names has its place from the next start of the server on: a currency or a language that stands as a word (apps/3900164.named.js), and
  // whoever lives in a city or a country Mench holds by now (apps/3900164.places.js). So is what was written in one text before its field came to hold each thing by itself (apps/3900164.several.js). A few hundred at a time with a
  // rest between, since every app that shows these things reads them again
  async function settled$() {
    const at = await ids(), E = await engine.ids(); if (!at.pmsconnections || !E.ready) return 0;
    const field = k => N(E.field.get(k)) || 0, how = { write: work => together(pool, work), add: require('./3900164.pmsimport').addMany, rest: () => new Promise(done => { setTimeout(done, 1000 / quick).unref(); }) }, s = await fromList.sweep({ q, lists: E.lists, ...how }); let laid = 0;
    if (s.placed) log('[pms] ' + s.placed + ' currencies and languages that stood as a word were placed under what they name: ' + s.interactions + ' interactions' + (s.left.size ? '. ' + [...s.left.values()].reduce((n, x) => n + x, 0) + ' name nothing Mench holds, in ' + s.left.size + ' words: ' + [...s.left.keys()].slice(0, 12).map(w => w.slice(0, 20)).join(', ') : ''));
    const numbered = new Set(Object.values(M.KINDS).filter(k => k.numbered).flatMap(k => k.keys.map(field))), p = await Several.part({ q, several: new Map([...E.several].filter(([f]) => !numbered.has(f))), ...how });      // (what its adapter numbers is written anew as it is read)
    if (p.parted) log('[pms] ' + p.parted + ' texts that said several things say each in a link of its own: ' + p.interactions + ' interactions');
    for (const [id, people] of await places.unlaid(q, Object.keys(M.KINDS).filter(k => M.KINDS[k].people).map(k => N(E.kind.get(k))).filter(Boolean), field('Country'))) { const conn = await connById(at, id); if (conn) laid += await places.lay(q, { site: conn.site, by: id, kin: await kinOf({ id: conn.creator }, at, conn), field, ...how }, people); }
    if (laid) log('[pms] whoever lives in a place Mench holds was laid in it: ' + laid + ' interactions');
    return s.interactions + p.interactions + laid;
  }
  // The calls a connection was switched on for, when the site has come to follow more of them since: the subscription it has at
  // its PMS is given the ones asked for now, by itself, once.
  // Kept beside its key (`ev`), so they are not asked for again. And one the PMS holds no more (it may end one whose calls it could not
  // deliver for days) is taken back here, so that the next look at the connection makes a new one (liveOn): asked at each start.
  async function freshCalls() {
    const at = await ids(); let n = 0;
    if (!at.pmswebhook || !at.pmsconnections) return 0;
    for (const l of await mench.links(q, { entity_in: at.pmswebhook, entity_type: INCLUDE, num: mench.SOME, value: mench.SOME, alone: true }, 'l.id, l.entity_out AS conn, l.num, l.value', 'l.id')) {
      let j = null; try { j = JSON.parse(await opened(l.conn, l.value)); } catch (e) { j = null; }
      const conn = j && j.id && j.token ? await connById(at, l.conn) : null, hk = conn && conn.company && conn.pms && conn.pms.adapter && conn.pms.adapter.hooks;
      if (!hk || !hk.again) continue;
      const ev = crypto.createHash('sha256').update(hk.events.join(' ')).digest('hex').slice(0, 12);
      if (!(await keeping.goes(conn))) continue;
      try {
        const client = await clientOf({ id: conn.site }, { id: conn.creator }, at, conn), held = await hk.again(client, j.id, hookBase + '/api/pms/hook/' + j.token, j.ev === ev);
        if (held === null) { log('[pms] the calls of connection ' + conn.id + ' were left as they are: @' + conn.pms.handle + ' holds that subscription for another address'); continue; }
        if (!held) { await write(run => add(run, { id: conn.site }, conn.creator, REMOVAL, { replaces: N(l.id) })); triedLive.delete(conn.id); moved(); n++; log('[pms] @' + conn.pms.handle + ' holds the subscription of connection ' + conn.id + ' no more: a new one is made'); continue; }
        if (j.ev === ev) continue;
        await write(async run => { await add(run, { id: conn.site }, conn.creator, REMOVAL, { replaces: N(l.id) }); await add(run, { id: conn.site }, conn.creator, INCLUDE, { entity_in: at.pmswebhook, entity_out: conn.id, num: l.num, value: await shut(conn.id, JSON.stringify({ ...j, ev })) }); });
        moved(); n++;
        log('[pms] @' + conn.pms.handle + ' now calls connection ' + conn.id + ' for ' + hk.events.length + ' kinds of change, deletions among them');
      } catch (e) { log('[pms] the calls of connection ' + conn.id + ' were not widened: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }
  // A call from a PMS: the HTTP status to answer with. A call signed right is answered at once; what it names is read and written afterwards.
  const hookSeen = new Map(), hookLine = new Map(), hookStop = { at: 0 };
  // whose address was called: its connection, what its app's calls lead to, and what they are signed with. Null for an address nobody was given
  async function calledAt(token) {
    const at = await ids();
    if (!at.pmswebhook || !/^[0-9a-f]{48}$/.test(String(token))) return null;
    const k = await keys(), [l] = await mench.links(q, { entity_in: at.pmswebhook, num: sitekey.blind(k, at.pmswebhook, token), entity_type: INCLUDE, alone: true }, 'l.entity_out AS conn, l.value', 'l.id DESC', 1);
    if (!l) return null;
    let j = null; try { j = JSON.parse(sitekey.unlock(k, l.conn, l.value)); } catch (e) { j = null; }
    if (!j || j.token !== token) return null;
    const conn = await connById(at, l.conn), hk = conn && conn.pms && conn.pms.adapter && conn.pms.adapter.hooks;
    return hk ? { conn, hk, j } : null;
  }
  // `body`: what reads the call as it was sent, up to so many bytes. A call to a connection's own address may be large (a listing's whole calendar);
  // one to an address nobody was given is read no further than any other body
  async function hook(token, headers, body$) {
    const to = await calledAt(token);
    let raw; try { raw = await (to ? body$(ROOM.call) : body$()); }
    catch (e) { if (!e || e.status !== 413) return 400; if (to) log('[pms] a call from @' + to.conn.pms.handle + ' to connection ' + to.conn.id + ' was larger than ' + Math.round(ROOM.call / 104857.6) / 10 + ' MB: refused'); return to ? 413 : 404; }
    if (!to) return 404;
    const { conn, hk, j } = to, id = await hk.signed(j.secret, headers, raw, j);
    if (!id) { log('[pms] a call to connection ' + conn.id + ' was not signed by @' + conn.pms.handle + ': refused'); return 401; }
    if (hookStop.at) return 503;                               // this server was asked to stop: the PMS sends the call again in a few seconds, to the one that follows
    if (hookSeen.has(id)) return 200;                          // the same call, sent again
    if (hookSeen.size > 20000) hookSeen.clear();
    hookSeen.set(id, now());
    let body; try { body = JSON.parse(raw); } catch (e) { return 400; }
    const event = String((body && (body.event || body.event_type)) || '').slice(0, 60);
    doing.called(conn).catch(e => log('[pms] a call to connection ' + conn.id + ' was not counted: ' + String(e && e.message).slice(0, 160)));
    // (what is that large is said once while the server runs, so it is known what an app sends)
    if (raw.length > 512000 && !lookSaid.has(conn.id + ' large ' + event)) { lookSaid.add(conn.id + ' large ' + event); log('[pms] a call from @' + conn.pms.handle + ' (' + event + ') to connection ' + conn.id + ' holds ' + Math.round(raw.length / 104857.6) / 10 + ' MB'); }
    if (hk.tells) { const x = hk.tells(body); if (x) told(conn, x).catch(e => log('[pms] a call from @' + conn.pms.handle + ' (' + event + ') was not followed: ' + String(e && e.message).slice(0, 160))); return 200; }      // about something that is no record of the connection's (PayPal: an invoice)
    const what = hk.route(body);
    if (!what.length) { const why = conn.id + ':' + (what.why || ''); if (!what.why || !lookSaid.has(why)) log('[pms] a call from @' + conn.pms.handle + ' (' + event + ') to connection ' + conn.id + ' names nothing that is read: ' + (what.why ? 'it is with an ' + what.why + ', and only what is said with guests is brought in' : Object.keys(body || {}).slice(0, 12).join(', '))); lookSaid.add(why); return 200; }
    const line = hookLine.get(conn.id) || { items: new Map(), busy: false }; hookLine.set(conn.id, line);
    for (const { wait, ...w } of what) if (wait) again(conn.id, { ...w, event }, wait); else if (line.items.size < 5000) line.items.set(w.born + ':' + (w.id || JSON.stringify(w.hint || {})), { ...w, event });      // (`wait`: what its PMS changes by itself a moment after)
    if (!line.busy) drain(conn.id).catch(e => log('[pms] the calls to connection ' + conn.id + ' were not followed: ' + String(e && e.message).slice(0, 160)));
    return 200;
  }
  async function drain(connId) {
    const line = hookLine.get(connId); if (!line || line.busy) return;
    line.busy = true;
    try {
      while (line.items.size) {
        const r = runs.get(connId);
        if ((r && r.state === 'running' && !QUIET.has(r.how)) || changing.has(connId) || sending.has(connId)) { await sleep(10000 / quick); continue; }      // (what an import its member started has passed is read when it ends)
        if (hookStop.at) return;                               // asked to stop: what waits is kept for the server that follows (keepCalls)
        const [key, item] = line.items.entries().next().value; line.items.delete(key);
        line.now = item;
        try { await readOne(connId, item); } catch (e) { log('[pms] a call (' + item.event + ') about one ' + item.born + ' of connection ' + connId + ' was not followed: ' + String(e && e.message).slice(0, 160)); }
        finally { if (!hookStop.at) line.now = null; }
      }
    } finally { line.busy = false; }
  }
  // One record a member just made at the app through this connection (a booking, apps/3900264.reserve.js): read on its own and written
  // as a call from the app about it would be, in the same line, so a run under way is waited for and nothing is written twice.
  // With `now` it is not put in that line but read and written at once, and can be waited for: what a member changes in a calendar from here
  // (apps/44349.events.js) shows as soon as they saved it. A run or a look that began before may hold it as it was, and leaves it alone.
  // (when each record was last read on its own is kept by apps/3900164.instep.js, with the look and the proof)
  const waits = (connId, born, id) => { const line = hookLine.get(N(connId)); return !!line && (line.items.has(born + ':' + id) || !!(line.now && line.now.born === born && String(line.now.id) === String(id))); };
  function readSoon(connId, born, id, hint = {}, event = 'made on Mench', more = {}) {
    if (more.now) {
      instep.touch(connId, born, id);
      return readOne(N(connId), { born, id: String(id), hint, event, ...more }).catch(e => log('[pms] what was made through connection ' + N(connId) + ' was not read back: ' + String(e && e.message).slice(0, 160)));
    }
    const key = N(connId), line = hookLine.get(key) || { items: new Map(), busy: false }; hookLine.set(key, line);
    if (id && line.items.size < 5000 && !line.items.has(born + ':' + id)) line.items.set(born + ':' + id, { born, id: String(id), hint, event, ...more });
    if (!line.busy) drain(key).catch(e => log('[pms] what was made through connection ' + key + ' was not read back: ' + String(e && e.message).slice(0, 160)));
  }
  // A look at a connection's listings between syncs. The PMS calls when a listing changes, but a call can be lost, and not every
  // change makes it call; a whole read of the listings comes every six hours. In between, every ten minutes, the PMS's own list
  // of listings is read (a few requests) and each listing is compared, field by field, with what Mench holds of it: one that
  // differs, in a field of its own or in a custom field, or that Mench does not hold yet, is read again on its own, in the
  // same line a call's record is read in (its tags, amenities, channels, types, owners and multi-unit are compared as well).
  // Nothing is written by the look itself. A listing that still differs after it was read again for what the list shows is not
  // read a second time for it: it is left to the next sync.
  const LOOKED = 'a look at the listings', lastGlance = new Map(), glancing = new Set(), glanced = new Map(), lookSaid = new Set();
  async function glance(at, conn, me, kinds) {
    const adapter = conn.pms.adapter, look = adapter.glance && adapter.glance.Listings, kind = adapter.kinds.find(k => k.born === 'Listings');
    if (!look || !kind || !kinds.some(k => k.born === 'Listings')) return 0;
    const held = await engine.heldOf(conn.id, 'Listings');
    if (!held.size) return 0;                                  // nothing brought in yet: the import's to do
    const client = await clientOf({ id: conn.site }, me, at, conn), ctx = await ctxOf(conn, client, kinds), E = await engine.ids();
    const fid = new Map(M.keysOf('Listings').filter(k => !M.partKeys('Listings').has(k)).map(k => [k, N(E.field.get(k))]).filter(x => x[1]));
    const marks = new Map(); for (const ck of M.CUSTOM.Listings) if (kinds.some(k => k.born === ck)) for (const [id, u] of await engine.customEntities(conn.id, ck)) marks.set(id, u);
    // its tags, amenities, channels and types, its owners and its multi-unit
    const apart = await engine.placesOf(conn.id, 'Listings', kinds.map(k => k.born));
    const changed = [], why = new Map(), said = k => why.set(k, (why.get(k) || 0) + 1), which = [], homes = [];
    let seen = 0;
    for await (const rows of look(client, ctx)) for (const raw of rows || []) {
      let rec = null; try { rec = kind.shape(raw, ctx); } catch (e) { rec = null; }
      if (!rec || rec.unchanged || rec.id === undefined || rec.id === null || rec.id === '') continue;
      seen++;
      const h = held.get(String(rec.id)), mine = f => (h && h.values.get(f)) || []; if (h) homes.push(N(h.obj));
      let differs = '', ofList = false;                      // ofList: a value only the list's copy shows, which can lag behind what the listing holds
      if (!h) differs = 'new';
      else {
        for (const [key, f] of fid) { const v = (rec.fields || {})[key], text = sayValue(v), its = mine(f), chosen = E.lists.at(f, text), way = E.several.get(f);
          if (way) { if (its.length === 1 && its[0] === text) continue; const all = Several.split(way, text).map(x => x.text); if (all.length === its.length && all.every((t, i) => t === its[i])) continue; differs = key; break; }      // (several things of one, each by itself and in their order)
          if (text !== '' ? !its.includes(text) && !(chosen && chosen.length === its.length && chosen.every(id => its.includes('@' + id))) : its.length > 0) { differs = key; break; } }
        if (!differs && marks.size) {
          // a room of a multi-unit shows its multi-unit's values among its own: one of those is no change of its own
          const up = ((rec.links || {}).Listings || []).find(Boolean), parent = up ? held.get(String(up)) : null, doc = new Map((rec.custom || []).map(x => [String(x.id), sayValue(x.value)]));
          for (const [id, u] of marks) {
            const text = doc.get(id) || '', own = mine(u), inherited = !!parent && text !== '' && (parent.values.get(u) || []).includes(text);
            if (up ? ((own.length > 0 && !own.includes(text)) || (text !== '' && !own.includes(text) && !inherited && !!parent)) : (text !== '' ? !own.includes(text) : own.length > 0)) { differs = 'a custom field'; ofList = true; break; }
          }
        }
        if (!differs || ofList) { const at$ = apart(rec, h.obj); if (at$) { differs = at$; ofList = false; } }
      }
      if (!differs) continue;
      const key = conn.id + ':' + rec.id, sig = crypto.createHash('sha256').update(JSON.stringify([rec.fields || {}, rec.custom || [], rec.options || {}, rec.links || {}])).digest('hex').slice(0, 16);
      if (glanced.get(key) === sig) continue;
      if (glanced.size > 20000) glanced.clear();
      glanced.set(key, sig);
      // What the list's copy of a custom field says is checked with the values the listing itself holds, one request: only one
      // that differs there is a change. (else such copies would be found "different" again after every restart)
      if (ofList && adapter.glance.custom) {
        const held$ = new Map((await adapter.glance.custom(client, rec.id).catch(e => { if (e instanceof PmsError && e.kind !== 'pair' && e.kind !== 'busy') return []; throw e; })).map(x => [String(x.id), sayValue(x.value)]));
        if ([...marks].every(([id, u]) => { const text = held$.get(id) || '', own = mine(u); return text !== '' ? own.includes(text) : own.length === 0; })) continue;
      }
      changed.push(String(rec.id)); said(differs); if (h && which.length < 5) which.push(h.obj);
    }
    for (const id of changed.slice(0, 80)) readSoon(conn.id, 'Listings', id, {}, LOOKED);
    if (changed.length) log('[pms] a look at the ' + seen + ' listings of connection ' + conn.id + ' found ' + changed.length + ' that differ from what Mench holds (' + [...why].map(([k, n]) => k + ' ' + n).join(', ') + (which.length ? '; entity ' + which.join(', ') + (changed.length > which.length ? ' ...' : '') : '') + '): ' + Math.min(80, changed.length) + ' are read again');
    else if (!lookSaid.has(conn.id)) log('[pms] a look at the ' + seen + ' listings of connection ' + conn.id + ': each as Mench holds it. They are looked at every ten minutes; only a look that finds a change is said from here on');
    // the first look after a start lays each home in its city, as a whole reading does at its end: one that a restart cut short did not come to that
    if (!lookSaid.has(conn.id)) { const n = await places.lay(q, { site: conn.site, by: N(conn.id), kin: await kinOf(me, at, conn), field: k => N(E.field.get(k)) || 0, write, add: require('./3900164.pmsimport').addMany }, homes); if (n) log('[pms] homes of connection ' + conn.id + ' were laid in their city, their province or their country: ' + n + ' interactions'); }
    lookSaid.add(conn.id);
    return changed.length;
  }
  // A record read on its own that holds a value in a field its connection has not met (its operator added the field at the PMS
  // since the fields were last read): the fields are read first, one request, so the value has an entity to be written from. Else such a value would be passed over, and the record's fingerprint would say it had been written (apps/3900164.pmsimport.js, print).
  // An id the PMS defines for none of the kinds such a record may hold is asked about once while the server runs.
  function again(connId, item, wait) {
    const line = hookLine.get(connId) || { items: new Map(), busy: false }; hookLine.set(connId, line);
    const key = item.born + ':' + (item.id || JSON.stringify(item.hint || {})), next = { ...item, tries: (item.tries || 0) + 1 };
    line.later = line.later || new Map(); line.later.set(key, next);
    const t = setTimeout(() => { if (hookStop.at || !line.later.delete(key)) return; if (!line.items.has(key)) line.items.set(key, next); if (!line.busy) drain(connId).catch(() => {}); }, wait / quick);
    if (t.unref) t.unref();
  }
  // The calls that wait when the server is asked to stop (every push restarts it): those behind a run under way, the one being
  // read, and those to be asked for again. Each is a link of its own from @PMSCallsWaiting to its connection, written as its member
  // (apps/3900164.waits.js). The server that follows takes them up, and takes the links back: at its start, and once a minute after it,
  // since the one before is asked to stop only when the next one answers already.
  async function keepCalls() {
    hookStop.at = now();
    const at = await ids();
    await doing.count(at, true).catch(e => log('[pms] how often the connections were called was not kept: ' + String(e && e.message).slice(0, 160)));
    if (!at.pmscallswaiting) return 0;
    let n = 0; const { kind } = await engine.ids();
    for (const [connId, line] of hookLine) {
      const items = [...(line.now ? [line.now] : []), ...line.items.values(), ...(line.later ? line.later.values() : [])].slice(0, 400)
        .filter(w => !w.check && !w.raw && kind.get(w.born));        // (what a whole read left out is found again by the next one, and what a look brought by the next look)
      if (!items.length) continue;
      const conn = await connById(at, connId);
      if (!conn) continue;
      await write(run => mench.writeAll(run, conn.site, conn.creator, items.map(w => ({ type: INCLUDE, entity_in: at.pmscallswaiting, entity_out: conn.id, value: Waits.said(N(kind.get(w.born)), w) }))));
      n += items.length; line.items.clear(); if (line.later) line.later.clear();
    }
    if (n) log('[pms] ' + n + ' calls that were waiting are kept for the server that follows');
    return n;
  }
  async function takeCalls() {
    const at = await ids(), left = { entity_in: at.pmscallswaiting, entity_type: INCLUDE, alone: true }; if (!at.pmscallswaiting || hookStop.at) return 0;
    const from = await mench.links(q, { ...left, entity_out: mench.SOME, by: 'l.entity_out' }, 'l.entity_out'); if (!from.length) return 0;
    let n = 0; const waits = [], kinds = new Map([...(await engine.ids()).kind].map(([k, id]) => [N(id), k]));
    for (const { entity_out: connId } of from) {
      const conn = await connById(at, N(connId)), links = await write(async run => {      // (read and taken back in one change: of two servers, one has them)
        const all = await mench.links(run, { ...left, entity_out: connId }, 'l.id, l.entity_creator AS creator, l.value', 'l.id'); if (all.length) await mench.takeBack(run, conn ? conn.site : 0, N(all[0].creator), all.map(l => N(l.id))); return all; });
      if (!conn) continue;
      const line = hookLine.get(conn.id) || { items: new Map(), busy: false }; hookLine.set(conn.id, line);
      for (const w of links.map(l => Waits.heard(kinds, l.value))) if (w && line.items.size < 5000) { line.items.set(w.born + ':' + (w.id || JSON.stringify(w.hint)), w); n++; }
      if (!line.busy) waits.push(drain(conn.id).catch(e => log('[pms] the calls kept for connection ' + conn.id + ' were not followed: ' + String(e && e.message).slice(0, 160))));
    }
    if (n) log('[pms] ' + n + ' calls the server before this one had kept are taken up');
    // they are read before any run is taken up again (server.js calls this first): a run under way holds every call of its
    // connection back until it ends, and on a day of many restarts a long run was never done. A minute at the most.
    if (waits.length) await Promise.race([Promise.all(waits), sleep(60000 / quick)]);
    return n;
  }
  const notFields = new Map();
  async function fieldsFirst(at, conn, me, client, ctx, kinds, born, recs) {
    const its = (M.CUSTOM[born] || []).map(ck => ({ ck, dk: conn.pms.adapter.kinds.find(k => k.born === ck) })).filter(({ ck, dk }) => dk && dk.pull && dk.shape && kinds.some(k => k.born === ck));
    const seen = its.length ? [...new Set(recs.flatMap(r => (r && r.custom) || []).filter(x => x && sayValue(x.value) !== '').map(x => String(x.id)))] : [];
    if (!seen.length) return;
    const known = new Set((await Promise.all(its.map(x => engine.customIds(conn.id, x.ck)))).flatMap(x => [...(x || [])])), key = conn.id + ':' + born, skip = notFields.get(key) || new Set();
    const news = seen.filter(id => !known.has(id) && !skip.has(id)), met = new Set();
    if (!news.length) return;
    for (const { ck, dk } of its) {
      const defs = [];
      for await (const page of dk.pull(client, ctx)) for (const raw of page || []) { const d = dk.shape(raw, ctx); if (d) defs.push(d); }
      const defined = new Set(defs.map(d => String(d.id))), mine = news.filter(id => defined.has(id));
      if (!mine.length) continue;
      for (const id of mine) met.add(id);
      const res = await writeOne(at, conn, me, ck, defs, kinds);
      log('[pms] one ' + born + ' of connection ' + conn.id + ' held a value in a field not read yet: its ' + ck + ' were read first, ' + res.interactions + ' interactions');
    }
    for (const id of news) if (!met.has(id)) skip.add(id);
    if (notFields.size > 500) notFields.clear();
    notFields.set(key, skip);
  }
  async function readOne(connId, item) {
    const at = await ids(), conn = await connById(at, connId);
    if (!conn || !conn.pms || !conn.pms.adapter || !conn.company) return;
    const me = { id: conn.creator }, kind = conn.pms.adapter.kinds.find(k => k.born === item.born), read = conn.pms.adapter.one && conn.pms.adapter.one[item.born];
    if (!kind || !(read || item.gone || item.check || item.raw) || !(await keeping.goes(conn))) return;
    if (item.id) instep.touch(connId, item.born, item.id);
    const { kinds } = await lastKinds(at, conn);
    if (!kinds.some(k => k.born === item.born)) return;      // a kind its member left out of the import stays out
    const client = await clientOf({ id: conn.site }, me, at, conn), ctx = await ctxOf(conn, client, kinds);
    // a call about a booking's money names the booking by its id alone, and the list that carries its money is asked by its code:
    // the code is the one Mench holds for it
    let hint = item.hint || {};
    if (item.born === 'Reservations' && item.id && !hint.code && !hint.createdAt) {
      const obj = await engine.objOf(connId, 'Reservations', item.id), f = obj ? N((await engine.ids()).field.get('ConfirmationCode')) : 0;
      const code = f ? (await engine.valuesOf(connId, obj, [f])).get(f) : '';
      if (code) hint = { ...hint, code: String(code) };
    }
    if (item.gone || item.check) return goneOne(at, conn, me, client, kinds, item);
    if (item.beside) for (const id of await besides(connId, item.id)) readSoon(connId, item.born, id, {}, item.event);
    hint = { ...hint, last: (item.tries || 0) >= 2, tried: [] };
    let raw = item.raw || null;                              // (a look can bring the record itself)
    if (!raw) try { raw = await read(client, ctx, item.id, hint); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; }
    // what the PMS cannot give yet (a booking made a second ago is not in its lists at once) is asked for again, after 20 seconds
    // and then after two minutes, before it is left to the next update
    if (!raw && (item.tries || 0) < 2) return again(connId, item, item.tries ? 120000 : 20000);
    if (!raw) {
      // one it no longer holds at all: deleted there since it called
      if (item.id && item.born !== 'Reservations' && await goneOne(at, conn, me, client, kinds, { ...item, check: true })) return;
      log('[pms] a call from @' + conn.pms.handle + ' (' + item.event + ') named one ' + item.born + ' of connection ' + connId + ' that could not be read on its own' + (hint.tried.length ? ' (asked by ' + hint.tried.join(', ') + ')' : '') + ': left to the next update'); return;
    }
    const rec = kind.shape(raw, ctx); if (!rec) return;
    const about = await aboutFirst(at, conn, me, client, ctx, kinds, item.born, rec);
    await fieldsFirst(at, conn, me, client, ctx, kinds, item.born, [rec]);
    const res = await writeOne(at, conn, me, item.born, [rec], kinds, '', item.event === 'made on Mench');
    if (res.interactions && item.id && ![LOOK, LOOKED, 'made on Mench'].includes(item.event)) instep.told(connId, item.born, item.id);      // (a call that was right: the looks that follow have to list it)
    log((item.event === 'made on Mench' ? '[pms] one ' + item.born + ' made on Mench through connection ' + connId + ' was read back from @' + conn.pms.handle : item.event === LOOKED || item.event === LOOK ? '[pms] one ' + item.born + ' of connection ' + connId + ' that a look found changed was read again from @' + conn.pms.handle : '[pms] a call from @' + conn.pms.handle + ' (' + item.event + ') about one ' + item.born + ' of connection ' + connId) + ': ' + (res.made ? 'new' : res.changed || res.intents ? 'changed' : 'the same') + ', ' + res.interactions + ' interactions'
      + (res.made && hint.tried.length > 1 ? ', found by ' + hint.tried[hint.tried.length - 1] : '') + (about.length ? '; ' + about.join(', ') + ' it names read first' : ''));
  }
  // The listings that say they are blocked by the bookings of this one, by the ids their PMS gives them all: two listings of one home, each
  // blocked while the other is booked. A booking of the one has just changed, so the calendars of the others are read again with its own.
  async function besides(connId, id) {
    const E = await engine.ids(), from = N(E.field.get('BlockedListing')), kind = N(E.kind.get('Listings')); if (!from || !kind || !id) return [];
    const some = (await mench.links(q, { entity_in: from, entity_creator: N(connId), entity_type: INCLUDE, value: String(id), alone: true }, 'DISTINCT l.entity_out AS id')).map(r => N(r.id)); if (!some.length) return [];
    return (await mench.links(q, { entity_in: kind, entity_out: some, entity_creator: N(connId), entity_type: INCLUDE, num: mench.SOME, alone: true }, `DISTINCT split_part(l.value, E'\\n', 1) AS id`, '1', 20)).map(r => r.id).filter(x => x && x !== String(id));
  }
  // What a record names and Mench does not hold yet is read and written before it, so it is tied to it from the start (a new guest's first question names a booking, and that booking a guest, that no call has told of yet). Two
  // steps deep and a few records at the most: what is left over is tied by the next whole read, as before.
  async function aboutFirst(at, conn, me, client, ctx, kinds, born, rec, deep = 0) {
    const adapter = conn.pms.adapter, out = [];
    for (const target of ['Listings', 'Guests', 'Reservations']) {
      const read = adapter.one && adapter.one[target], kind = adapter.kinds.find(k => k.born === target), rel = (M.KINDS[born] || {}).rel || {};
      if (!read || !kind || !rel[target] || rel[target].over || target === born || !kinds.some(k => k.born === target)) continue;
      for (const id of [...new Set(((rec.links || {})[target] || []).filter(Boolean).map(String))].slice(0, 3)) {
        if (await engine.objOf(conn.id, target, id)) continue;
        let raw = null; try { raw = await read(client, ctx, id, { tried: [] }); } catch (e) { if (!(e instanceof PmsError) || e.kind === 'pair' || e.kind === 'busy') throw e; }
        const more = raw && kind.shape(raw, ctx); if (!more) continue;
        if (deep < 1) out.push(...await aboutFirst(at, conn, me, client, ctx, kinds, target, more, deep + 1));
        await fieldsFirst(at, conn, me, client, ctx, kinds, target, [more]);
        instep.touch(conn.id, target, more.id);
        const res = await writeOne(at, conn, me, target, [more], kinds);
        if (res.made || res.matched) out.push('one ' + target);
      }
    }
    return out;
  }
  // A record its PMS says it deleted (a call), or that a whole read of its kind left out (`check`). The PMS is asked for it by its id
  // first, and one it still gives is left as it is: a call that came late, a record brought back, a list that leaves something out
  // for a reason of its own. One a list left out is marked only where the PMS answers that it has none; a call it signed is taken
  // at its word where the answer says neither. Gives whether the record is marked.
  const stillThere = new Map();
  async function goneOne(at, conn, me, client, kinds, item) {
    const ask = conn.pms.adapter.there && conn.pms.adapter.there[item.born], key = conn.id + ':' + item.born + ':' + item.id;
    if (!item.id || (item.check && !ask)) return false;
    const is = ask && !item.sure ? await ask(client, item.id) : false;
    if (is === true || (is === undefined && !item.gone)) {
      // still given a moment after the call: asked again, as any other call is
      if (item.gone && (item.tries || 0) < 2) { again(conn.id, item, item.tries ? 120000 : 20000); return false; }
      if (item.gone) log('[pms] a call from @' + conn.pms.handle + ' (' + item.event + ') said one ' + item.born + ' of connection ' + conn.id + ' was deleted, and it is still there: left as it is');
      if (stillThere.size > 20000) stillThere.clear();
      stillThere.set(key, now());
      return false;
    }
    const res = await writeOne(at, conn, me, item.born, null, kinds, String(item.id));
    if (res.marked) log('[pms] one ' + item.born + ' of connection ' + conn.id + ' that @' + conn.pms.handle + ' no longer has is marked as deleted there (' + (item.event || 'asked by its id') + '): ' + res.interactions + ' interactions');
    return res.marked > 0 || res.was;
  }
  // After a whole read: the records Mench holds that the PMS's list left out are asked for by their id, some of them each time,
  // at random, so a long list of them is worked through however often the server restarts. One found there is not asked for again for
  // twenty hours. Only of the kinds the PMS can be asked about.
  function checkLost(conn, lost) {
    const can = (conn.pms.adapter.there) || {}; let n = 0;
    for (const [born, ids$] of lost || []) {
      if (!can[born]) continue;
      const open$ = ids$.filter(id => !(stillThere.get(conn.id + ':' + born + ':' + id) > now() - 20 * 36e5));
      for (let i = open$.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [open$[i], open$[j]] = [open$[j], open$[i]]; }
      const some = open$.slice(0, READS.lost); n += some.length;
      for (const id of some) readSoon(conn.id, born, id, {}, 'left out of a whole read', { check: true });
      if (some.length) log('[pms] ' + ids$.length + ' ' + born + ' of connection ' + conn.id + ' were not in the list @' + conn.pms.handle + ' gave: ' + some.length + ' are asked for by their id');
    }
    return n;
  }
  // The preview as far as it has come, for the member who owns the connection.
  /** GET /api/pms/beside?connection=: how the description of its app stands beside its program, kind by kind, for whoever made the connection. beside: null where it has none beside a program */
  async function standsBeside(site, me, handle) {
    const { conn } = await mine(me, handle), b = await readsBeside.shown(conn); if (!b) return { ok: true, connection: conn.handle, beside: null };
    const E = await engine.ids(), who = await entitiesSaid([...b.kinds.flatMap(k => [E.kind.get(k.born), ...(k.parts || [])]), ...b.lacks.map(k => E.kind.get(k))]), said = id => (who.get(N(id)) || { handle: '', name: '' });
    return { ok: true, connection: conn.handle, beside: { ...b, kinds: b.kinds.map(k => ({ ...k, ...said(E.kind.get(k.born)), ...(k.parts ? { parts: k.parts.map(id => said(id)) } : {}) })), lacks: b.lacks.map(k => said(E.kind.get(k))) } };
  }
  async function report(site, me, handle) {
    const { conn } = await mine(me, handle), r = runs.get(conn.id);
    if (!r) return { ok: true, connection: conn.handle, run: null, kinds: [] };
    // a run that has just ended may not have counted what the connection now holds yet: it is counted here then
    const held = r.what === 'import' && r.state !== 'running' ? r.totals || await engine.totals(conn.id).catch(() => null) : null;
    const t = held ? { properties: held.properties, people: held.people, reservations: held.reservations, intents: held.intents || 0 } : undefined;
    return { ok: true, connection: conn.handle, name: conn.name, run: brief(r), totals: t, site: await siteSaid(conn.site, site), holders: r.holders || [],
      kinds: r.what === 'import' ? r.kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover, about: k.about, state: k.state, total: k.total, exact: k.exact, read: k.read, made: k.made, matched: k.matched, changed: k.changed, same: k.same, failed: k.failed, gone: k.gone, placed: k.placed || 0, intents: k.intents || 0, left: k.left || 0, missing: k.missing || undefined, interactions: k.interactions, note: k.note,
          opens: ['object', 'intent'].includes((M.KINDS[k.born] || {}).as) }))
        : r.kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover, about: k.about, state: k.state, total: k.total, exact: k.exact, sampled: k.sampled, note: k.note, fields: k.fields, can: k.can, have: k.have, est: k.est, required: k.required, matched: k.matched, left: k.left || undefined, missing: k.missing || undefined })) };
  }

  // For Mench Tests (apps/3904955.js): is the model whole, when was the schedule last looked at, and does any connection's last
  // import stand stopped on an error or cut short. Handles and states only: nothing a connection holds.
  async function health() {
    const at = await ids(), E = await engine.ids(), out = { ready: !!E.ready, lacks: E.lacks || [], connections: 0, running: 0, troubled: [], looked, every };
    if (!at.pmsconnections) return out;
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.pmsconnections, entity_type: INCLUDE, alone: true }, 'u.id, u.handle', 'u.id');
    out.connections = rows.length;
    for (const c of rows) {
      const r = runs.get(N(c.id));
      if (r && r.state === 'running') { if (r.what === 'import') out.running++; continue; }
      const cut = await doing.underWay(at, N(c.id)).catch(() => null), last = cut ? null : await doing.last(at, N(c.id)).catch(() => null);
      if (cut) out.troubled.push({ handle: c.handle, cut: true, why: Sx('SayItsImportWasCutShortAndHasNotBeenTakenUpAgai9grj', "its import was cut short and has not been taken up again") });      // (cut: a server that is still starting takes it up as its start ends)
      else if (last && last.state === 'failed') out.troubled.push({ handle: c.handle, why: Sx('SayItsLastImportStoppedOnAnError3ijm', "its last import stopped on an error") });
    }
    return out;
  }

  /* ---------- licenses ----------
     "The only way you want to allow the entity to set the license is if you can sync it back to the PMS." A listing's license is
     a part of the listing (PMSLicenses), with its own None, Read, or Read and write on each connection. Licenses shows it as
     the PMS holds it, and lets it be changed only through a connection given Read and write whose PMS takes such a change
     (its adapter's writes.PMSLicenses), sent there as any change is (record, sendWaiting). Elsewhere it is read only, and
     changed at the PMS: Synchronize reads every listing's license again through each connection that reads them. */
  const LICENSES = 'PMSLicenses';
  // the member's connections whose PMS holds licenses, own and shared: { id, handle, name, pms, perm, writes, can, own, running }
  async function licenseConns(me) {
    const at = await ids(); if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), own = await connectionsOf(me, at, all), shared = await sharedWith(me, at, all), out = [];
    for (const c of [...own, ...shared.filter(x => !own.some(o => o.id === x.id))]) {
      const ad = c.pms && c.pms.adapter; if (!ad || !offers(ad).some(k => k.born === LICENSES)) continue;
      const perm = ((await permsOf(at, c).catch(() => new Map())).get(LICENSES) || {}).perm || 'none', mine$ = own.some(o => o.id === c.id), r = runs.get(c.id);
      const can = mine$ && !me.viaKey && perm === 'write' && mayChange(ad, LICENSES), keys = can && ad.writes && ad.writes[LICENSES] ? ad.writes[LICENSES].fields.map(f => f.key) : [];
      out.push({ id: c.id, handle: c.handle, name: c.name || c.handle, pms: c.pms.name, perm, writes: mayChange(ad, LICENSES), can, keys,
        own: mine$, running: !!(r && r.state === 'running'), page: !!(ad.pages && (ad.pages.PMSLicenses || ad.pages.Listings)) });
    }
    return out;
  }
  // The license page of each of these listings at its PMS, through a connection that brought it in: Map(object → address)
  async function licensePages(me, connId, objIds) {
    const at = await ids(), out = new Map(); if (!me || !objIds.length) return out;
    const all = await pmss(at), c = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)].find(x => x.id === N(connId)), ad = c && c.pms && c.pms.adapter, kindId = (await engine.ids()).kind.get('Listings');
    const page = ad && ad.pages && (ad.pages.PMSLicenses || ad.pages.Listings);      // its license page where the PMS has one, else the listing's own
    if (!page || !kindId) return out;
    for (const r of await mench.links(q, { entity_in: kindId, entity_out: objIds.map(N), entity_creator: c.id, entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id')) {
      const id = String(r.value || '').split('\n')[0]; if (id) out.set(N(r.entity_out), page(id));
    }
    return out;
  }
  // Synchronize: every license read again now, through each of the member's own connections that reads them (a light read:
  // a few requests for all the listings). One under way already is left to finish. Gives { started, busy, off }.
  async function licenseSync(site, me) {
    if (!me || me.viaKey) throw new Refuse(Sx('SayLicensesAreSynchronizedByAMemberSignedInOnTh9par', "{Licenses} are synchronized by {a member} signed in on the {site}, not through a key"));
    const at = await ids(), all = await pmss(at), out = { started: [], busy: [], off: [] };
    if (!(await allowed(me, at))) return out;
    for (const conn of await connectionsOf(me, at, all)) {
      const ad = conn.pms && conn.pms.adapter; if (!ad || !offers(ad).some(k => k.born === LICENSES) || !conn.company) continue;
      const { kinds } = await lastKinds(at, conn), pick = kinds.filter(k => k.born === LICENSES || (M.KINDS[k.born] || {}).as === 'self');
      if (!pick.some(k => k.born === LICENSES)) { out.off.push(conn.handle); continue; }
      const had = runs.get(conn.id);
      if ((had && had.state === 'running') || changing.has(conn.id)) { out.busy.push(conn.handle); continue; }
      if (!starts(me.id, HOUR.fields)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
      begin({ id: conn.site }, me, at, conn, pick, 0, 'sync'); out.started.push(conn.handle);
    }
    log('[pms] member ' + me.id + ' synchronized licenses: ' + (out.started.join(', ') || 'none started') + (out.busy.length ? '; under way: ' + out.busy.join(', ') : ''));
    return out;
  }
  // A listing's license changed from Licenses, where its connection may (licenseConns can): written as a change waiting to be
  // sent, then sent. set: { a field's key → its new value }.
  async function licenseChange(site, me, objId, set) {
    const E = await engine.ids(), list = Object.entries(set || {}).map(([key, to]) => ({ field: E.field.get(key), name: key, to })).filter(x => x.field);
    if (!list.length) return 0;
    return write(run => record(run, site, me, objId, list, LICENSES));
  }
  const licensing = { conns: licenseConns, pages: licensePages, sync: licenseSync, change: licenseChange };
  /* Where each of these listings is at its PMS, for one part of it: each PMS's adapter says where a kind of record lives
     there (its pages, by the kind's born handle), and the listing's id at that PMS is what the connection that brought it
     in wrote. `kind`: the part asked for (ListingCustomFields); where a PMS has no page of its own for it, the listing's
     page. Through the member's connections, own and shared.
     Gives Map(listing → { url, pms, connection, own: true where the PMS has a page for that part }). */
  // `of`: the kind the objects are (a listing's page for a listing kind of page, as its custom fields; a booking's own page)
  async function listingPages(me, kind, objIds, of = 'Listings') {
    const at = await ids(), out = new Map(); if (!me || !objIds.length || !at.pmsconnections) return out;
    const all = await pmss(at), kindId = (await engine.ids()).kind.get(of); if (!kindId) return out;
    const own = await connectionsOf(me, at, all), conns = [...own, ...(await sharedWith(me, at, all)).filter(x => !own.some(o => o.id === x.id))];
    for (const c of conns) {
      const ad = c.pms && c.pms.adapter, page = ad && ad.pages && (ad.pages[kind] || (of === 'Listings' ? ad.pages.Listings : null)); if (!page) continue;
      const left = objIds.map(N).filter(id => !out.has(id)); if (!left.length) break;
      for (const r of await mench.links(q, { entity_in: kindId, entity_out: left, entity_creator: c.id, entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id')) {
        const id = String(r.value || '').split('\n')[0].trim(); if (id && !out.has(N(r.entity_out))) out.set(N(r.entity_out), { url: page(id), pms: c.pms.name, connection: c.handle, own: !!ad.pages[kind] });
      }
    }
    return out;
  }
  /* Records read again from their PMS, now, and written as a call from it would be (Unassign): `objs` [{ id: the entity it
     is on Mench, code: a booking's confirmation code, which Guesty's list is narrowed by }], each read through a
     connection of the member's that keeps it. What its PMS no longer gives is `gone`. A connection whose import is running
     is passed over: it reads them itself. { read, changed, gone: [ids], skipped } */
  async function reread(me, born, objs) {
    const at = await ids(), out = { read: 0, changed: 0, gone: [], skipped: 0 };
    if (!me || !objs.length || !at.pmsconnections) return out;
    const all = await pmss(at), kindId = N((await engine.ids()).kind.get(born)); if (!kindId) return out;
    if (!(await allowed(me, at))) return out;
    const own = await connectionsOf(me, at, all), conns = [...own, ...(await sharedWith(me, at, all)).filter(x => !own.some(o => o.id === x.id))];
    const want = new Map(objs.map(o => [N(o.id), o])), done = new Set();
    for (const c of conns) {
      const ad = c.pms && c.pms.adapter; if (!ad || !ad.one || !ad.one[born]) continue;
      const left = [...want.keys()].filter(id => !done.has(id)); if (!left.length) break;
      const rows = await mench.links(q, { entity_in: kindId, entity_out: left, entity_creator: c.id, entity_type: INCLUDE, num: mench.SOME, alone: true }, 'l.entity_out, l.value', 'l.id');
      if (!rows.length) continue;
      const run = runs.get(c.id); if ((run && run.state === 'running') || changing.has(c.id)) { out.skipped += rows.length; continue; }
      const { kinds } = await lastKinds(at, c); if (!kinds.some(k => k.born === born)) continue;
      const client = await clientOf({ id: c.site }, { id: c.creator }, at, c), ctx = await ctxOf(c, client, kinds), kind = ad.kinds.find(k => k.born === born);
      for (const r of rows) {
        const id = N(r.entity_out), pmsId = String(r.value || '').split('\n')[0].trim(), o = want.get(id) || {};
        if (!pmsId || done.has(id)) continue;
        done.add(id);
        const raw = await ad.one[born](client, ctx, pmsId, { code: o.code || '' });
        if (!raw) { out.gone.push(id); continue; }
        const rec = kind ? kind.shape(raw, ctx) : null; if (!rec) continue;
        const res = await writeOne(at, c, { id: c.creator }, born, [rec], kinds);
        out.read++; if (res && res.interactions) out.changed++;
      }
    }
    return out;
  }
  // What this site says of itself to whoever signs its members in: the document at the address that is its client ID there (apps/5707023.signin.js)
  const clientDocument = async () => { const c = await clientOfSite(); return { client_id: c.id, ...c.about }; };
  return { isPms, around, linked, clientDocument, keysGo: Said.KEYS, refusal: said.refusal, bringing: what => adapters.filter(a => a.kinds.some(k => k.born === what)).map(a => a.born),
    customFields, tryKeys, takeOver, pace, mapCustom, auditCustom, keepCalls, takeCalls, freshCalls, settled: settled$, licensing, listingPages, editing, waitsOf, letGo, readBy, recordAll, reread, shareWith, catalog, shelf, state, decide, connect, remove, permit, drop, sync, preview, report, coverage, importNow, stop, resume, objects, occupancy, update, schedule, tick, watch, companies, setCompany, settings, pricesOf, pricesChanged, marketOf, nightly, nights, health, profileOf, loop, record, sendWaiting, whichStands, changedTo, changed: changed$, live, hook, readSoon, builds: () => builds.turn(), again: async (site, me, body) => { const { conn } = await mine(me, body.connection); if (!conn.pms || conn.pms.adapter) return { ok: true }; await builds.again(conn.pms.id); return { ok: true }; }, building: builds, readable, overview, engine, signin, oauthBack, startedAt,
    mine, phonesOf, reach, clientFor, ofApp, does, stand, onHome, take, permOf, toldOf, keptOf, accountOf: id => accountOf({ id: N(id) }), keep: keep$, bare, shut, holding, foundBy, busy, hookBase, underWayOf, adapterOf: conn => (conn && conn.pms && conn.pms.adapter) || null, wentBack: () => engine.wentBack(), beside: o => readsBeside.turn(o), standsBeside };
};
module.exports.coverage = coverage;
Object.assign(module.exports, { merged, marksIn, reported, unasked });
module.exports.LISTS = LISTS;
