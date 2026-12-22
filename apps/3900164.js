// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter), as it was named on 15 December 2026. Until then this file was pms.js.
// PMS Importer (@PMSImporter): a member connects the property management systems they use, and what those hold is
// brought onto the ledger (Shervin, 8 December 2026). This file is the ledger's side of it; how one PMS is asked is a
// file of its own (apps/43017.js). Nothing here has a table of its own: a connection, its credentials and its token are
// users and links like everything else.
//
//   @PMSApps          the PMSs, in the ledger's order. Every one that lists what it asks for can be connected. One is
//                     read from as well (previewed, imported, updated) when this code has an adapter for the handle
//                     it was born with: apps/43017.js for @Guesty. The others keep their credentials, as private values, until theirs is built
//   @PMSCredentials   what a PMS asks for. A PMS lists the fields it needs under itself, in the order they are asked; the
//                     value of that link is the question in that PMS's own words, and where its answer is found
//   a connection      a user the member makes ("Guesty Canada"), placed under @PMSConnections and under its PMS. A member
//                     has as many as they like, several of one PMS or of different ones
//   its credentials   the value of the link that places the connection under each field, a private value
//                     (@PrivateValues). Never sent to a browser, never logged
//   its token         what the PMS gives for the credentials, kept the same way under @PMSAccessToken and used until it
//                     ends, so a server that restarts does not ask for another
//   its account       which account of the PMS it signs in to, kept under @PMSAccount, with a fingerprint so the same
//                     account is not connected twice by one member. A PMS with no adapter cannot say which account its
//                     credentials open, so there the blind index is of the credentials themselves, on the first of them
//   removing one      voids its place on the lists, its credentials and its token. The user stays, and so does everything
//                     it imported: an import is written as the connection, which is how each data point says where it came from
//   a preview         counts what a connection holds, kind by kind (@PMSObjects), which fields the account really fills,
//                     and about how many users and links bringing each kind in would write. It writes nothing, and keeps
//                     the names of fields only, never a value
//   an import         always after a preview: it brings in the kinds left ticked there, in full (apps/3900164.pmsimport.js writes them,
//                     as the connection). Only when a member starts one; one a server restart cut short is gone on with
//   what it brought   counted on the ledger each time it is shown, and each import's own report is kept on the connection
//   its site          a connection belongs to the site it was made on (the domain of its own first chain), for good, and
//                     is placed under that site's user, as a member who signs up there is. Its member sees and manages
//                     it from every site they sign in on (Shervin, 8 December, 8:21 pm): wherever a preview, an import,
//                     an update, a schedule or a removal is asked for, it is written on the connection's own site, and
//                     what an import creates is placed under that site's user (apps/3900164.pmsimport.js), so that site shares
//                     authority over it. A preview counts those links with the rest
//   its company       a connection imports for a company (Shervin, 8 December, 8:35 pm): a user found by its name and
//                     chosen when the connection is made, required before anything is previewed or brought in, and kept
//                     once something was. The member must belong to it. The connection is placed under it, and which of
//                     the users above it is its company is said by its link under @PMSCompanyOf, whose number is that
//                     user's id. What an import creates is placed under the connection alone (Shervin, 9 December,
//                     2:44 am): the connection is what sits under the site, the company and its member (apps/3900164.pmsimport.js)
//   who belongs       a member belongs to a company when the company's side placed them under it: an Include link from
//                     the company to the member written by an administrator or by whoever made the company's user. A
//                     link a member wrote themself (signing up on a site writes one) does not count. Whoever made the
//                     company's user belongs to it too
//   who reads         the member who made a connection, and the members who belong to its company: they see what it
//                     brought in and open it, and nothing else. They do not see its credentials, and cannot preview,
//                     import, update, schedule or remove it. This holds while the app itself is still for administrators
//   an update         the same kinds as the last import, without a preview: when the member presses Update, or by itself
//                     when the member placed the connection under an option of @PMSUpdateSchedule (every hour, every day).
//                     A run with nothing changed writes nothing
//
//   a pricing tool    prices the listings of a PMS and has none of its own (PriceLabs, apps/3904545.js; Shervin, 9 December).
//                     Its connection is made, previewed, imported and updated like any other, but it makes no user: each
//                     listing it holds is written on the listing a PMS connection of the same company already brought
//                     in, found by the PMS's own id for it. One that no such connection holds is left out, and named
//   its settings      the few things such a tool is steered by (a listing's base, minimum and maximum price, and whether
//                     it sends prices to the PMS) are asked for when they are needed, and changed from here: the change
//                     is shown old beside new, and sent only when an administrator confirms it there. Then the tool is
//                     read again and the ledger takes what it holds; and the administrator's approval is a link of their
//                     own, from @PMSPriceChanges to the listing, whose value says what changed
//
//   a messaging app   holds phone numbers, and what is said through them (Twilio, apps/42935.js; WhatsApp, apps/20382.js; Shervin,
//                     9 December). Its connection is made, previewed, imported and updated like any other: its numbers are
//                     objects, and what was said is a thread for each person a number talked with. Sending, the calls its
//                     service makes to Mench, and which numbers are answered here are apps/3541686.messaging.js, which writes through
//                     `take` below: one record, written as a whole run would write it. Read and write, for such an app,
//                     is what lets a text, a call or an answer be sent, and a number be switched over (`sends`)
//
// Who: the member who made a connection. While @PMSImporter sits under a superpower, only administrators; unlink it there
// and every member may connect their own.
'use strict';
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const { BORN, idsOf } = require('../born');
const { PmsError } = require('./43017');
const M = require('./3900164.pmsmodel');
const crypto = require('crypto');
const N = Number;
const INCLUDE = 4230, VOID = 44395, USER = 12274, FOLLOW = 3453406;
const NEXT = 4228, CHOOSE = 7712;                            // what a post leads to, and what a member picked of it: a task that is a form is read by these
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
// Teams under teams, in SQL (Shervin, 18 December 2026, 5:50 am: "whenever a user is added to a team, they get to access all
// the subteams ... when you go to a parent, you can see all the members of all the teams"). A team and every team above
// it (TEAMS_UP), or under it (TEAMS_DOWN), as a set of ids: `x` is the team (a column or a parameter), `sub` the id of the
// type @SubTeam. `teamTree.sub` is that id once the ledger holds it (0 before: then nothing is under anything). The same tree
// says who a note kept to a team opens to (teams.js).
const { tree: teamTree } = require('../teams');
const TEAMS_UP = (x, sub) => `(WITH RECURSIVE tu(id, n) AS (SELECT (${x})::bigint, 0 UNION ALL SELECT s.user_in, tu.n + 1 FROM tu JOIN mench.links s ON s.user_out = tu.id AND s.type = ${Number(sub)} AND s.user_in IS NOT NULL AND ${LIVE('s')} WHERE tu.n < 5) SELECT id FROM tu)`;
const TEAMS_DOWN = (x, sub) => `(WITH RECURSIVE td(id, n) AS (SELECT (${x})::bigint, 0 UNION ALL SELECT s.user_out, td.n + 1 FROM td JOIN mench.links s ON s.user_in = td.id AND s.type = ${Number(sub)} AND s.user_out IS NOT NULL AND ${LIVE('s')} WHERE td.n < 5) SELECT id FROM td)`;
const LISTS = ['PMSImporter', 'PMSApps', 'PMSConnections', 'PMSCredentials', 'PMSObjects', 'PMSAccessToken', 'PMSAccount', 'PMSCompanyOf', 'ConnectorGroups', 'PMSPriceChanges', 'PMSChanges', 'PMSWebhook', 'PMSHowFarBack', 'ConnectorPermissions', 'ConnectorNone', 'ConnectorRead', 'ConnectorReadWrite', 'PMSLines', 'PMSActions', 'ConnectorRequests', 'ConnectorApproved', 'ConnectorDeclined', 'Workspaces', 'WorkspaceNow', 'ProjectCurrency', 'ProjectLanguage', 'PMSCallsWaiting', 'SubTeam'];
const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');      // a name a PMS goes by, brought to its letters: how a pricing tool's word for a PMS meets the ledger's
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

module.exports = ({ pool, q, pub, sitekey, keys, freeHandle, admins = new Set(), adapters = [], task = null, tell = null, log = () => {}, now = Date.now, moved = () => {}, home = 0, domains = 0, every = 300000, speed = 1, siteOf = async () => null, hookBase = 'https://mench.com', syncs = true, isMember = async () => true }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const tries = new Map();                                   // pairs tried an hour by one member: a wrong pair is not guessed at
  const within = (map, id, most) => { const t = now(), had = (map.get(id) || []).filter(x => t - x < 3600000); if (had.length >= most) return false; if (map.size > 5000) map.clear(); map.set(id, [...had, t]); return true; };
  const looks = new Map();                                   // previews an hour by one member: each costs the PMS a few hundred requests
  const runs = new Map();                                    // connection id → its preview or its import as far as it has come. A preview is in memory only: it writes nothing
  const starts = new Map();                                  // imports started an hour by one member
  const checked = new Map();                                 // connection id → when its last run ended, while the server runs: a run by the schedule that changed nothing leaves no report behind
  const engine = require('./3900164.pmsimport')({ pool, q, pub, sitekey, keys, freeHandle, log, moved });
  const sayValue = require('./3900164.pmsimport').say;      // a value as an import writes it (trimmed, a list joined)
  const totalsMemo = new Map();                              // what a connection brought in, counted on the ledger, kept a minute
  // The member's earlier connections to the same account as this one, removed since: found by the account's blind index, which stays on a removed connection.
  const kinOfEach = async (at, conns) => { const out = new Map(conns.map(c => [N(c.id), []]));
    if (at.pmsaccount && conns.length) for (const r of await q(`SELECT DISTINCT m.id AS conn, c.id FROM unnest($2::bigint[], $4::bigint[]) m(id, maker) JOIN mench.links mine ON mine.user_in = $1 AND mine.user_out = m.id AND mine.type = $3 AND mine.num IS NOT NULL AND ${LIVE('mine')}
      JOIN mench.links a ON a.user_in = mine.user_in AND a.num = mine.num AND a.type = $3 AND ${LIVE('a')} AND a.user_out <> m.id JOIN mench.users c ON c.id = a.user_out AND c.creator = m.maker ORDER BY 1, 2`, [at.pmsaccount, conns.map(c => N(c.id)), INCLUDE, conns.map(c => N(c.creator))])) out.get(N(r.conn)).push(N(r.id));
    return out; };
  const kinOf = async (me, at, conn) => (await kinOfEach(at, [{ id: conn.id, creator: me.id }])).get(N(conn.id));
  const totalsOf = async id => { const had = totalsMemo.get(id); if (had && now() - had.at < 60000) return had.data; const data = await engine.totals(id); if (totalsMemo.size > 500) totalsMemo.clear(); totalsMemo.set(id, { at: now(), data }); return data; };
  // the kinds, as the ledger names them: the users under @PMSObjects, by the handles they were born with
  const kindsNamed = async at => at.pmsobjects ? q(`SELECT ${WORD('u')} FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [at.pmsobjects, INCLUDE]) : [];
  const adapterFor = u => adapters.find(a => a.born.toLowerCase() === u.born || a.born.toLowerCase() === String(u.handle).toLowerCase()) || null;
  const word = u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' });
  const kindBorn = u => Object.keys(M.KINDS).find(k => k.toLowerCase() === u.born) || u.born;
  const WORD = a => `${a}.id, ${a}.handle, ${BORN(a)} AS born, ${a}.name, coalesce(${a}.cover, '') AS cover, split_part(coalesce(${a}.bio, ''), E'\\n', 1) AS about`;

  // The users this file reads by the handles they were born with: { handle in lower case: id }. Empty until registry.js has written them.
  const ids = async () => { const at = await idsOf(q, LISTS); teamTree.sub = N(at.subteam) || 0; return at; };      // (and which type puts a team under a team, for BELONGS below and for server.js)
  // While the app sits under a superpower it is for administrators; the ledger says so, not this code.
  async function gated(app) {
    return !!app && (await q(`SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = $1 AND x.type = $2 AND ${LIVE('x')} AND ${BORN('g')} LIKE 'superpowerof%' LIMIT 1`, [app, INCLUDE])).length > 0;
  }
  const allowed = async (me, at) => !!me && (admins.has(me.id) || !(await gated(at.pmsimporter)));

  // The groups of apps (Shervin, 9 December: PMS apps, email apps, hospitality finance apps, and more to come, each
  // behind a dropdown of its own): the lists the ledger places under @ConnectorGroups, in its order (apps/3900164.connectors.js).
  // Before that list is written, and wherever it holds nothing, @PMSApps alone.
  async function groups(at) {
    const rows = at.connectorgroups ? await q(`SELECT ${WORD('u')} FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [at.connectorgroups, INCLUDE]) : [];
    return rows.length ? rows : at.pmsapps ? await q(`SELECT ${WORD('u')} FROM mench.users u WHERE u.id = $1`, [at.pmsapps]) : [];
  }
  // Whether a user is one of the apps the groups list: its own page lists the member's connections to it (the profile
  // says so, so the page asks for them there alone; Shervin, 18 December 2026, 5:28 am, pages that took seconds).
  async function isPms(id) {
    const at = await ids();
    if (!at.pmsapps) return false;
    const lists = (await groups(at)).map(g => N(g.id));
    return lists.length > 0 && (await q(`SELECT 1 FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [lists, N(id), INCLUDE])).length > 0;
  }
  // The apps as the ledger lists them, group by group, each with the fields it asks for and whether this code can
  // speak to it. An app two groups list is the first one's.
  const pmss = async at => !at.pmsapps ? [] : made('the apps a connection is made to', async () => {
    const lists = await groups(at), order = new Map(lists.map((g, i) => [N(g.id), i])), seen = new Set();
    const rows = (await q(`SELECT l.user_in AS list, ${WORD('u')} FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [lists.map(g => g.id), INCLUDE]))
      .sort((a, b) => order.get(N(a.list)) - order.get(N(b.list))).filter(r => !seen.has(N(r.id)) && seen.add(N(r.id)))
      .map(r => ({ ...r, group: lists[order.get(N(r.list))].handle }));
    const fields = rows.length && at.pmscredentials ? await q(`SELECT f.user_in AS pms, f.value AS says, ${WORD('x')} FROM mench.links f JOIN mench.users x ON x.id = f.user_out
      WHERE f.user_in = ANY($1::bigint[]) AND f.type = $2 AND ${LIVE('f')} AND EXISTS (SELECT 1 FROM mench.links s WHERE s.user_in = $3 AND s.user_out = f.user_out AND s.type = $2 AND ${LIVE('s')})
      ORDER BY ${ledgerOrder.UNDER('f')}`, [rows.map(r => r.id), INCLUDE, at.pmscredentials]) : [];
    // the apps somebody has asked for, each on @ConnectorRequests with the task that reviews it
    const asked = new Set(rows.length && at.connectorrequests ? (await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')}`, [at.connectorrequests, INCLUDE])).map(x => N(x.id)) : []);
    // and what an administrator decided of it: approved (its connector is being built) or declined
    const under = async list => new Set(rows.length && list ? (await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')}`, [list, INCLUDE])).map(x => N(x.id)) : []);
    const approved = await under(at.connectorapproved), declined = await under(at.connectordeclined);
    return rows.map(r => {
      const adapter = adapterFor(r), listed = fields.filter(f => N(f.pms) === N(r.id));
      // a question as this PMS words it: the first line of the link that lists the field under the PMS, then where the answer is found. Without one, the field's own name and description
      // (a third line, "optional": an answer that may be left empty, as everything an app asks before its connector is built is)
      const ask = f => { const [label, where, how] = String(f.says || '').split('\n'); return { ...word(f), born: f.born, name: oneLine(label, 60) || f.name || f.handle, about: oneLine(where, 240) || f.about || '', ...(String(how || '').trim() === 'optional' ? { optional: true } : {}) }; };
      if (!adapter) return { ...word(r), group: r.group, adapter: null, asked: asked.has(N(r.id)), approved: approved.has(N(r.id)), declined: declined.has(N(r.id)) && !asked.has(N(r.id)), asks: listed.map(f => ({ ...ask(f), key: f.born, secret: !PLAIN.test(f.born) })), where: '' };      // kept until this PMS can be read: what the ledger lists is what is asked
      // with an adapter: the fields it needs, each as the ledger names it. One the ledger does not list leaves the PMS unconnectable
      // (a link written while the app could only be asked for says "optional" and words the question for that: once the app is built, the field's own name and description stand, and only the adapter says what may be left empty)
      const built = f => { const x = ask(f); if (x.optional) { delete x.optional; x.name = f.name || f.handle; x.about = f.about || ''; } return x; };
      const asks = adapter.asks.map(a => { const f = listed.find(x => x.born === a.born.toLowerCase()); return f ? { ...built(f), key: a.key, secret: !!a.secret, ...(a.optional ? { optional: true } : {}), ...(N(a.most) > 0 ? { most: N(a.most) } : {}) } : null; });
      return { ...word(r), group: r.group, adapter: asks.every(Boolean) ? adapter : null, asks: asks.every(Boolean) ? asks : [], where: adapter.where || '' };
    });
  });
  // The connections a member made that are still on the list, newest last, each with the PMS that lists it.
  async function connectionsOf(me, at, all) {
    if (!me || !at.pmsconnections || !all.length) return [];
    const rows = await q(`${CONNS} AND c.creator = $4 ORDER BY c.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), me.id, at.pmscompanyof || 0]);
    return rows.map(r => connOf(r, all));
  }
  // A connection as the ledger holds it: its PMS, when it was made, the site it belongs to (the domain of its own first
  // chain) and the company it imports for (the number of its link under @PMSCompanyOf, written by whoever made it).
  const CONNS = `SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, c.creator, p.user_in AS pms, (SELECT bc.time FROM mench.chains bc WHERE bc.id = c.id) AS since, (SELECT bc.domain FROM mench.chains bc WHERE bc.id = c.id) AS site,
      (SELECT k.num FROM mench.links k WHERE k.user_in = $5 AND k.user_out = c.id AND k.creator = c.creator AND k.type = $2 AND ${LIVE('k')} ORDER BY k.id LIMIT 1) AS company,
      ARRAY(SELECT k.num FROM mench.links k WHERE k.user_in = $5 AND k.user_out = c.id AND k.creator = c.creator AND k.type = $2 AND ${LIVE('k')} ORDER BY k.id) AS companies
    FROM mench.links l JOIN mench.users c ON c.id = l.user_out JOIN mench.links p ON p.user_out = c.id AND p.user_in = ANY($3::bigint[]) AND p.type = $2 AND ${LIVE('p')}
    WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')}`;
  const connOf = (r, all) => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, creator: N(r.creator), since: r.since, site: N(r.site) || home, company: N(r.company) || 0, workspaces: [...new Set((r.companies || []).map(N).filter(Boolean))], pms: all.find(p => p.id === N(r.pms)) });
  // the teams a connection belongs to: every one it was given, without its maker, who stands for a connection that is theirs alone
  const teamsOf = c => (c.workspaces || []).filter(id => id && id !== c.creator);
  // Does this member belong to that company? Only by the company's own side: placed under it by an administrator or by
  // whoever made the company's user, or being the one who made it. A link the member wrote themself is not that.
  // `co` and `who` are SQL for the two ids; `adm` is the parameter that holds the administrators' ids.
  // A workspace that is also a site (the user a domain is served as: @MENCH, Talk To Genie, Superhost Management) is
  // different (Shervin, 12 December 2026, 2:47 pm: each is a project, and belonging to one is its own link on the
  // ledger). Thousands of users are placed under a site's user for other reasons, many by an administrator's hand: its
  // members, its lists. So belonging to it as a project is said in words: a link under it to the member whose value is
  // `member`, written by an administrator. Whoever made the site's user long ago does not belong for that alone.
  // (Is, or ever was: the second half reads the chains themselves. A site whose domain is taken away is still a user
  // thousands signed up under, so it goes on counting its members in words; Shervin, 12 December 2026, 3:41 pm, made every
  // active domain a project.)
  const SITE = co => N(domains) ? `(EXISTS (SELECT 1 FROM mench.links sd WHERE sd.user_in = ${N(domains)} AND sd.user_out = ${co} AND sd.value ~ '[.]')
      OR EXISTS (SELECT 1 FROM mench.chains sc WHERE sc.user_out = ${co} AND sc.user_in = ${N(domains)} AND sc.type = ${INCLUDE} AND sc.value ~ '[.]'))` : 'false';
  const BELONGS1 = (co, who, adm) => `(EXISTS (SELECT 1 FROM mench.links bm JOIN mench.users bc ON bc.id = bm.user_in WHERE bm.user_in = ${co} AND bm.user_out = ${who} AND bm.type = ${INCLUDE} AND ${LIVE('bm')}
      AND CASE WHEN ${SITE(co)} THEN bm.value IN ('member', 'admin') AND bm.creator = ANY(${adm}::bigint[]) ELSE (bm.creator = ANY(${adm}::bigint[]) OR bm.creator = bc.creator
        -- or placed there by one of its administrators, made one by whoever made it or a site administrator (14 December 2026)
        OR EXISTS (SELECT 1 FROM mench.links ba WHERE ba.user_in = ${co} AND ba.user_out = bm.creator AND ba.type = ${INCLUDE} AND ba.value = 'admin' AND ${LIVE('ba')} AND (ba.creator = bc.creator OR ba.creator = ANY(${adm}::bigint[])))) END)
    OR (NOT ${SITE(co)} AND EXISTS (SELECT 1 FROM mench.users bo WHERE bo.id = ${co} AND bo.creator = ${who})))`;
  // Who belongs to a team: who was placed in it (BELONGS1), and who was placed in a team above it. Access goes down the
  // tree, never up: a member placed only in a team under another reads nothing of the team above.
  const BELONGS = (co, who, adm) => teamTree.sub ? `EXISTS (SELECT 1 FROM ${TEAMS_UP(co, teamTree.sub)} ta(id) WHERE ${BELONGS1('ta.id', who, adm)})` : BELONGS1(co, who, adm);
  const belongs = async (me, company) => { if (!me || !company) return false; await ids(); return (await q(`SELECT ${BELONGS('$1', '$2', '$3')} AS yes`, [company, me.id, [...admins]]))[0].yes === true; };
  // The connections other members made that this member may read: those of the companies the member belongs to.
  async function sharedWith(me, at, all) {
    if (!me || !at.pmsconnections || !at.pmscompanyof || !all.length) return [];
    const rows = await q(`SELECT x.* FROM (${CONNS} AND c.creator <> $4) x WHERE EXISTS (SELECT 1 FROM unnest(x.companies) w(id) WHERE w.id <> x.creator AND ${BELONGS('w.id', '$4', '$6')}) ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), me.id, at.pmscompanyof, [...admins]]);
    return rows.map(r => connOf(r, all));
  }
  // The connections a member reads what was brought in of (Shervin, 9 December: every conversation in Messages, whatever
  // source it came by): the ones they made, and the ones of the companies they belong to. Each with the earlier
  // connections to the same account, removed since, whose posts it took up.
  async function readable(me) {
    const at = await ids();
    if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), list = [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)], kin = await kinOfEach(at, list), out = [];
    for (const c of list)
      out.push({ id: c.id, handle: c.handle, name: c.name, cover: c.cover, creator: c.creator, site: c.site, own: c.creator === me.id, company: N(c.company) || 0, workspaces: c.workspaces || [], app: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover, group: c.pms.group || '', born: (c.pms.adapter && c.pms.adapter.born) || '', lines: (c.pms.adapter && c.pms.adapter.lines) || undefined } : null, kin: kin.get(c.id) || [] });
    return out;
  }
  // Every connection a member may read, with what each is given, for the line an AI is told of them (acts.js, lineFor;
  // Shervin, 18 December 2026, 5:14 am: "in maybe a one-liner overview, they know all the connections that I have and
  // what they can do with it (given the permission settings that they have)"). Nothing of a credential, an account or an
  // address is read here: the name the member gave it, the service, the teams it imports for, and the permission on each
  // kind. [{ id, handle, name, creator, own, teams, ready, adapter, kinds: Map(born → 'none' | 'read' | 'write'), names: Map(born → name) }]
  async function overview(me) {
    const at = await ids();
    if (!me || !at.pmsconnections) return [];
    const all = await pmss(at), named = await kindsNamed(at), names = new Map(named.map(u => [kindBorn(u), u.name || u.handle])), out = [];
    for (const c of [...await connectionsOf(me, at, all), ...await sharedWith(me, at, all)].slice(0, 60)) {
      const adapter = (c.pms && c.pms.adapter) || null, perms = adapter ? await permsOf(at, c).catch(() => new Map()) : new Map();
      out.push({ id: c.id, handle: c.handle, name: c.name, creator: c.creator, own: c.creator === me.id, teams: (c.workspaces || []).filter(w => w !== c.creator), ready: !!(adapter && c.company), service: c.pms ? c.pms.name : '', adapter,
        kinds: new Map([...perms].map(([born, v]) => [born, v.perm])), names });
    }
    return out;
  }
  // The PMS connections a pricing tool's connection writes on: every connection still on the list that imports for the
  // same company through an adapter that makes its own objects, whoever in the company made it. Each with its PMS, the
  // names that PMS goes by, and the account it signs in to there. One whose account cannot be opened is passed over.
  async function sourcesOf(at, all, conn) {
    if (!conn.company || !at.pmsconnections || !at.pmscompanyof || !at.pmsaccount) return [];
    const rows = await q(`SELECT x.* FROM (${CONNS}) x WHERE x.company = $4 AND x.id <> $6 ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), conn.company, at.pmscompanyof, conn.id]), out = [];
    for (const c of rows.map(r => connOf(r, all))) {
      if (!c.pms || !c.pms.adapter || c.pms.adapter.adopts) continue;
      const acct = await openOf(q, c, at.pmsaccount), account = acct ? acct.text.split('\n')[0] : '';
      if (account) out.push({ id: c.id, handle: c.handle, name: c.name, pmsId: c.pms.id, account, names: [...new Set([c.pms.adapter.born, c.pms.handle, c.pms.name].map(plain).filter(Boolean))] });
    }
    return out;
  }
  // Users as the page names them: { id → { handle, name, cover } }.
  const usersSaid = async list => { const ids = [...new Set(list.map(N).filter(Boolean))]; return new Map((ids.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : []).map(u => [N(u.id), { handle: u.handle, name: u.name || u.handle, cover: u.cover }])); };
  // A site as the page names it: its user's handle, name and cover, and the address it answers at.
  // As the ledger names it, with the address the ledger gives it; the site a request came in on stands in when the ledger has no such site.
  const siteSaid = async (id, known) => { const s = (await siteOf(id).catch(() => null)) || (known && N(known.id) === id ? known : null); return s ? { handle: s.handle || '', name: s.name || s.handle || '', cover: s.cover || '', host: s.host || '' } : { handle: '', name: 'another site', cover: '', host: '' }; };
  const openOf = async (run, conn, field) => {                // the latest value a connection holds under a field. Null when there is none
    const [l] = await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} AND value IS NOT NULL ORDER BY id DESC LIMIT 1`, [field, conn.id, INCLUDE]);
    return l ? { link: N(l.id), text: l.value } : null;
  };

  async function write(work) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); moved(); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  const add = async (run, site, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [site.id, by, type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);

  // The kinds a connection holds something of, as the ledger names them, each with how many.
  const named$ = (t, named) => named.filter(k => t.kinds[kindBorn(k)] > 0).map(k => ({ handle: k.handle, name: k.name || k.handle, cover: k.cover || '', n: t.kinds[kindBorn(k)], opens: ['object', 'post'].includes((M.KINDS[kindBorn(k)] || {}).as) }));
  // What the page opens with: may this member use it, the PMSs, and their own connections. Never a credential.
  async function state(site, me) {
    const at = await ids();
    if (!at.pmsimporter || !at.pmsapps) return { ok: true, ready: false, allowed: false, pmss: [], connections: [] };
    const all = await pmss(at), may = await allowed(me, at), every$ = may ? await connectionsOf(me, at, all) : [], offered = await kindsNamed(at);
    // every connection the member made, on whichever site this is asked: the ones that belong to this site first. Each says the site it belongs to
    const mine = [...every$.filter(c => c.site === site.id), ...every$.filter(c => c.site !== site.id)], sited = new Map();
    // what the companies the member belongs to brought in through other members' connections: read, and nothing more. Not kept behind the app's own gate
    const theirs = me ? await sharedWith(me, at, all).catch(() => []) : [];
    for (const id of new Set([...mine, ...theirs].map(c => c.site))) sited.set(id, await siteSaid(id, site));
    const called = await usersSaid([...mine, ...theirs].flatMap(c => [c.company, c.creator, ...(c.workspaces || [])]));
    const shared = [];
    for (const c of theirs) {
      const t = await totalsOf(c.id).catch(() => null), last = await engine.lastReport(c.id).catch(() => null), a = c.pms && c.pms.adapter && at.pmsaccount ? await openOf(q, c, at.pmsaccount) : null;
      shared.push({ handle: c.handle, name: c.name, cover: c.cover, since: c.since, account: a ? a.text.split('\n')[1] || '' : '', pms: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover } : null, site: sited.get(c.site), company: called.get(c.company) || null, by: called.get(c.creator) || null,
        totals: t ? { properties: t.properties, people: t.people, reservations: t.reservations, posts: t.posts || 0, kinds: named$(t, await kindsNamed(at)) } : null, last: last && last.data ? { at: last.time, state: last.data.state } : null });
    }
    const accounts = new Map(), brought = new Map(), named = mine.length ? await kindsNamed(at) : [];
    for (const c of mine) {
      // what tells it apart: the account's name as its PMS gave it, or, where the PMS cannot be asked yet, the first answer that was typed in the open
      const live = !!(c.pms && c.pms.adapter), told = live ? null : (c.pms ? c.pms.asks : []).find(x => !x.secret);
      const a = live ? (at.pmsaccount ? await openOf(q, c, at.pmsaccount) : null) : told ? await openOf(q, c, told.id) : null; accounts.set(c.id, a ? (live ? a.text.split('\n')[1] || '' : oneLine(a.text, 120)) : '');
      const t = await totalsOf(c.id).catch(() => null), last = await engine.lastReport(c.id).catch(() => null), cut = runs.has(c.id) ? null : await engine.marked(c.id).catch(() => null);      // a mark with no run: an import that was given up on
      // what it does with each kind its app holds: none, read, or read and write; how many of it the ledger holds; how often it is read whole, and whether its app calls about it
      const perms = live ? await permsOf(at, c).catch(() => new Map()) : new Map(), ad = live ? c.pms.adapter : null;
      const elements = live ? offers(ad).map(k => { const u = named.find(x => x.born === k.born.toLowerCase()); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '', perm: (perms.get(k.born) || {}).perm || 'none', sends: mayChange(ad, k.born), n: t ? N(t.kinds[k.born]) || 0 : 0, opens: ['object', 'post'].includes(M.KINDS[k.born].as), every: paceOf(ad, k.born), calls: !!(ad.one && ad.one[k.born] && (ad.hooks || ad.poll)), arrives: M.KINDS[k.born].arrives || undefined } : null; }).filter(Boolean) : undefined;
      const fieldKinds = live ? offers(ad).filter(k => (M.KINDS[k.born] || {}).as === 'field') : [], counted = fieldKinds.length ? await engine.customCounts(c.id).catch(() => ({})) : {};
      brought.set(c.id, { custom: fieldKinds.length ? fieldKinds.map(k => ({ born: k.born, n: N(counted[k.born]) || 0, perm: (perms.get(k.born) || {}).perm || 'none' })) : undefined, totals: t ? { properties: t.properties, people: t.people, reservations: t.reservations, posts: t.posts || 0, kinds: named$(t, named) } : null,
        last: last && last.data ? { at: last.time, state: last.data.state, made: last.data.made || 0, changed: last.data.changed || 0, same: last.data.same || 0, failed: last.data.failed || 0, chains: last.data.chains || 0 } : null,
        cut: !!cut, updates: !!(last && last.data && Array.isArray(last.data.kinds) && last.data.kinds.length && c.pms && c.pms.adapter), checked: checked.has(c.id) ? new Date(checked.get(c.id)).toISOString() : null, elements, settled: live ? perms.size > 0 : undefined });
    }
    const plan = mine.length ? await engine.schedules().catch(() => ({ options: [] })) : { options: [] }, set = mine.length && plan.options.length ? await engine.scheduled(mine.map(c => c.id)).catch(() => []) : [];
    for (const c of mine) { const on = set.find(x => x.conn === c.id); brought.get(c.id).every = on ? on.option.handle : ''; }
    // both ways: whether the PMS calls when something changes, how many calls came since the server started, and what was changed here that the PMS has not taken
    const both = new Map();
    for (const c of mine) {
      const hk = c.pms && c.pms.adapter && (c.pms.adapter.hooks || c.pms.adapter.poll), wr = c.pms && c.pms.adapter && c.pms.adapter.writes;
      if (!hk && !wr) continue;
      const asks = !!(c.pms.adapter.poll && !c.pms.adapter.hooks);      // a mailbox is asked for what is new, a PMS calls when something changes
      const ch = wr && at.pmschanges ? await changesOf(at, c.id).catch(() => []) : [], st = asks ? mailStat.get(c.id) : hookStat.get(c.id);
      both.set(c.id, { calls: hk ? { can: true, ...(asks ? { asks: true } : {}), on: !!(at.pmswebhook && (await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [at.pmswebhook, c.id, INCLUDE])).length), count: st ? st.calls : 0, read: st ? st.read : 0, last: st && st.last ? new Date(st.last).toISOString() : null } : undefined,
        changes: wr ? { waiting: ch.filter(x => x.state === 'waiting').length, refused: ch.filter(x => x.state === 'refused').length } : undefined });
    }
    const came = me ? cameBack.get(me.id) : null; if (came && now() - came.at >= 30000) cameBack.delete(me.id);      // back from a sign-in at an app's maker: what came of it, for the half minute after
    return { ok: true, ready: true, allowed: may, signedIn: !!me, ...(came && now() - came.at < 30000 ? { came: { ok: came.ok, say: came.say, connection: came.connection, at: came.at } } : {}), gated: await gated(at.pmsimporter), site: await siteSaid(site.id, site), shared, schedules: plan.options.map(o => ({ handle: o.handle, name: o.name, cover: o.cover })),
      // the groups, each as the ledger names it, with its apps in the ledger's order: the page shows a dropdown for each
      // (born: what the group was born as, by which the page knows @AIModels, whose models are the AI apps: Shervin, 10 December)
      groups: (await groups(at)).map(g => ({ handle: g.handle, born: g.born, name: g.name || g.handle, cover: g.cover || '', about: g.about || '', apps: all.filter(p => p.group === g.handle).map(p => p.handle) })),
      pmss: all.map(p => ({ handle: p.handle, name: p.name, cover: p.cover, about: p.about, group: p.group, connectable: p.asks.length > 0, reads: !!p.adapter, asked: (!p.adapter && p.asked) || undefined, approved: (!p.adapter && p.approved) || undefined, declined: (!p.adapter && p.declined) || undefined, where: p.where, example: (p.adapter && p.adapter.example) || undefined,
        // an app the member signs in to at its maker (a mailbox at Google): the address its maker sends them back to, which its application has to list; and how far back it may be asked to go, in days
        ...(p.adapter && p.adapter.signin ? { signs: true, returns: returnTo(), back: p.adapter.back || undefined } : {}),
        // a messaging app: how far back its texts and calls may be asked for, and that its numbers can be answered on Mench (apps/3541686.messaging.js)
        ...(p.adapter && !p.adapter.signin && p.adapter.back ? { back: p.adapter.back } : {}), ...(p.adapter && p.adapter.lines ? { lines: p.adapter.lines } : {}),
        // what can be chosen before a preview: every kind its adapter reads but the account itself, which is always brought in
        kinds: p.adapter ? offers(p.adapter).map(k => { const u = offered.find(x => x.born === k.born.toLowerCase()); return u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '', sends: mayChange(p.adapter, k.born), every: paceOf(p.adapter, k.born), calls: !!(p.adapter.one && p.adapter.one[k.born] && (p.adapter.hooks || p.adapter.poll)) } : null; }).filter(Boolean) : undefined, asks: p.asks.map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, secret: a.secret, optional: a.optional || undefined, most: a.most || undefined })) })),
      connections: mine.map(c => ({ handle: c.handle, name: c.name, cover: c.cover, since: c.since, account: accounts.get(c.id) || '', reads: !!(c.pms && c.pms.adapter), lines: (c.pms && c.pms.adapter && c.pms.adapter.lines) || undefined, perf: !!(c.pms && c.pms.adapter && typeof c.pms.adapter.performance === 'function') || undefined, signs: !!(c.pms && c.pms.adapter && c.pms.adapter.signin) || undefined, signin: !!(c.pms && c.pms.adapter && c.pms.adapter.signin && !accounts.get(c.id)) || undefined, site: sited.get(c.site), here: c.site === site.id, company: called.get(c.company) || null, teams: teamsOf(c).map(id => called.get(id)).filter(Boolean), pms: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover } : null, ...(c.pms && !c.pms.adapter ? { decided: c.pms.approved ? 'approved' : c.pms.declined ? 'declined' : undefined } : {}), run: brief(runs.get(c.id)), ...brought.get(c.id), ...(both.get(c.id) || {}) })) };
  }

  /* ---------- the company a connection imports for ---------- */
  // A user that can stand as a company: not something an import made (an opaque object), not a connection, not the member.
  const OPAQUE = `^S[0-9a-f]{14}$`;
  const COMPANY_OK = (u, me, conns) => `${u}.handle !~ '${OPAQUE}' AND ${u}.id <> ${me} AND NOT EXISTS (SELECT 1 FROM mench.links cx WHERE cx.user_in = ${conns} AND cx.user_out = ${u}.id AND cx.type = ${INCLUDE})`;
  const searches = new Map();
  // Companies by name, for the window that connects: the ones the member belongs to first. With nothing typed, those
  // somebody else placed the member under (not the fields and lists a member sits under by their own hand), and the
  // companies of the connections they already have.
  async function companies(site, me, text) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    if (!within(searches, me.id, 900)) throw new Say(Sx('SayThatIsALotOfSearchesInOneHourTryAgainALittle6652', "That is a lot of searches in one hour. Try again a little later"));
    const typed = oneLine(String(text || '').replace(/^@/, ''), 60), adm = [...admins], isAdmin = admins.has(me.id);
    const COLS = `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about`;
    let rows;
    if (typed.length < 2) rows = await q(`SELECT DISTINCT ON (u.id) ${COLS}, true AS belongs FROM mench.users u
        WHERE ${COMPANY_OK('u', '$1', '$2')} AND (EXISTS (SELECT 1 FROM mench.links bm JOIN mench.users bc ON bc.id = bm.user_in WHERE bm.user_in = u.id AND bm.user_out = $1 AND bm.type = ${INCLUDE} AND ${LIVE('bm')} AND (bm.creator = ANY($3::bigint[]) OR bm.creator = bc.creator) AND bm.creator <> $1 AND (bm.value = 'member' OR NOT ${SITE('u.id')}))
          OR u.id IN (SELECT k.num FROM mench.links k JOIN mench.users c ON c.id = k.user_out AND c.creator = $1 WHERE k.user_in = $4 AND k.creator = $1 AND ${LIVE('k')})) ORDER BY u.id LIMIT 12`, [me.id, at.pmsconnections, adm, at.pmscompanyof || 0]);
    else rows = await q(`SELECT ${COLS}, ${BELONGS('u.id', '$1', '$3')} AS belongs FROM mench.users u
        WHERE ${COMPANY_OK('u', '$1', '$2')} AND (lower(coalesce(u.name, '')) LIKE $4 OR lower(u.handle) LIKE $4)
        ORDER BY (lower(coalesce(u.name, '')) = $5 OR lower(u.handle) = $5) DESC, (lower(coalesce(u.name, '')) LIKE $6 OR lower(u.handle) LIKE $6) DESC, length(coalesce(u.name, u.handle)), u.id LIMIT 40`,
      [me.id, at.pmsconnections, adm, '%' + typed.toLowerCase().replace(/[%_\\]/g, m => '\\' + m) + '%', typed.toLowerCase(), typed.toLowerCase().replace(/[%_\\]/g, m => '\\' + m) + '%']);
    // and with nothing typed, every workspace they belong to (one they made themself among them)
    if (typed.length < 2 && at.workspaces) for (const w of await q(`SELECT ${COLS}, true AS belongs FROM mench.users u WHERE u.id IN ${STANDS} AND u.id <> $3 AND ${BELONGS('u.id', '$3', '$4')} ORDER BY u.id LIMIT 12`, [at.workspaces, at.pmscompanyof || 0, me.id, adm])) if (!rows.some(r => N(r.id) === N(w.id))) rows.push(w);
    // the ones the member belongs to first; an administrator may choose any, and is placed under it; anyone else only their own
    const out = rows.map(u => ({ handle: u.handle, name: u.name || u.handle, cover: u.cover, about: oneLine(u.about, 160), belongs: u.belongs === true, can: u.belongs === true || isAdmin }));
    // with nothing typed, the member's personal workspace first: a connection made for it is read by them alone
    const [self] = typed.length < 2 ? await q(`SELECT handle, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [me.id]) : [];
    const personal = self ? [{ handle: self.handle, name: Sx('SayPersonalJustYou2egs', "Personal: just you"), cover: self.cover, about: Sx('SayYourOwnTeamWhatThisConnectionBringsInIsReadB437y', "Your own team: what this connection brings in is read by you alone"), belongs: true, can: true, personal: true }] : [];
    return { ok: true, typed, companies: [...personal, ...out.filter(c => c.belongs), ...out.filter(c => !c.belongs)].slice(0, 10) };
  }
  // The company a member asks for, checked: it is a user that can stand as one, and the member belongs to it. An
  // administrator who does not yet is placed under it when it is chosen (`place`), which is theirs to do for anyone.
  async function companyFor(me, at, handle) {
    const want = String(handle || '').replace(/^@/, '').trim();
    if (!want) throw new Say(Sx('SayChooseTheTeamThisConnectionImportsFor', "Choose the team this connection imports for"));
    const [u] = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, ${COMPANY_OK('u', '$2', '$3')} AS fits, ${BELONGS('u.id', '$2', '$4')} AS belongs FROM mench.users u WHERE CASE WHEN lower($1) = 'personal' THEN u.id = $2 ELSE lower(u.handle) = lower($1) END`, [want, me.id, at.pmsconnections, [...admins]]);
    if (!u) throw new Say(Sx('SayNoUserIsCalled2wgl', "No user is called @{}", want.slice(0, 60)));
    if (N(u.id) === me.id) return { id: me.id, handle: u.handle, name: u.name || u.handle, cover: u.cover, personal: true, place: false };      // your personal workspace: read by you alone
    if (!u.fits) throw new Say(Sx('SayCannotStandAsATeam0dvx', "@{} cannot stand as a team", u.handle));
    if (!u.belongs && !admins.has(me.id)) throw new Say(Sx('SayYouDoNotBelongToAnAdministratorPlacesYouUnde02f4', "You do not belong to @{}. An administrator places you under it first", u.handle));
    return { id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover, place: !u.belongs };
  }
  // The links that say a connection imports for a company: the connection under the company (unless the company is its
  // site's own user, where it already is), which of them is its company, and the member under the company where an
  // administrator was not yet. Inside the change that makes the connection, or one of its own.
  async function companyLinks(run, site, me, at, conn, company) {
    if (company.place) await add(run, site, me.id, INCLUDE, { user_in: company.id, user_out: me.id, value: 'member' });      // an administrator who did not belong yet: placed under it by their own hand, which is what counts for anyone (and said in words, which is what counts under a site's user)
    if (!(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} LIMIT 1`, [company.id, conn, INCLUDE])).length) await add(run, site, me.id, INCLUDE, { user_in: company.id, user_out: conn });
    await add(run, site, me.id, INCLUDE, { user_in: at.pmscompanyof, user_out: conn, num: company.id });
    // and under the member who made it: with its site and its company, the three a connection is linked to
    if (!(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} LIMIT 1`, [me.id, conn, INCLUDE])).length) await add(run, site, me.id, INCLUDE, { user_in: me.id, user_out: conn });
  }
  // Choose the company of a connection made before one was asked for, or change it while the connection has brought nothing in.
  async function setCompany(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (!at.pmscompanyof) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(Sx('SayWaitForWhatIsUnderWayToFinishFirst', "Wait for what is under way to finish first"));
    const company = await companyFor(me, at, body.company);
    if (conn.company === company.id) return { ok: true, connection: conn.handle, company: { handle: company.handle, name: company.name, cover: company.cover } };
    if (conn.company) { const t = await engine.totals(conn.id); if (Object.values(t.kinds).some(n => n > 0)) throw new Say(Sx('SayThisConnectionHasAlreadyImportedForItsTeamSh17ba', "This connection has already imported for its team. Share it with more teams in Teams")); }
    await write(async run => {
      for (const l of await run(`SELECT l.id FROM mench.links l WHERE l.user_out = $1 AND l.type = $2 AND ${LIVE('l')} AND (l.user_in = $3 OR (l.user_in = $4 AND l.user_in <> $5)) ORDER BY l.id`, [conn.id, INCLUDE, at.pmscompanyof, conn.company || 0, conn.site])) await add(run, own, me.id, VOID, { voids: N(l.id) });
      await companyLinks(run, own, me, at, conn.id, company);
    });
    totalsMemo.delete(conn.id);
    log('[pms] member ' + me.id + ' set the company of connection ' + conn.id + ' to user ' + company.id + (company.place ? ', and was placed under it' : ''));
    return { ok: true, connection: conn.handle, company: { handle: company.handle, name: company.name, cover: company.cover }, placed: company.place || undefined };
  }

  /* ---------- workspaces (Shervin, 11 December 2026, 6:57 pm) ---------- */
  // What was called a company is a workspace: a user placed under @Workspaces, or one a connection already imports for.
  // Who belongs to it is BELONGS above. Every member also has their personal workspace, which is their own user: a
  // connection made for it is read by them alone. A connection can be shared with several workspaces (a link under
  // @PMSCompanyOf for each, the first being the one it imports for); taken out of the last, it is its maker's own again.
  // The workspace a member is in is their newest @WorkspaceNow link, whose number is the workspace (their own id, or none:
  // their personal one). It decides which connections Listings, Reservations, Ratings, Channels and Genie Billing read.
  const nows = new Map();                                    // a member → the workspace they are in, for half a minute
  async function nowOf(me) {
    if (!me) return 0;
    const had = nows.get(me.id);
    if (had && Date.now() - had.at < 30000) return had.id;
    const at = await ids();
    let id = me.id;
    if (at.workspacenow) { const [l] = await q(`SELECT num FROM mench.links WHERE user_in = $1 AND user_out = $2 AND creator = $2 AND type = $3 AND ${LIVE('mench.links')} ORDER BY id DESC LIMIT 1`, [at.workspacenow, me.id, INCLUDE]); if (l && N(l.num)) id = N(l.num); }
    if (id !== me.id && !(await belongs(me, id))) id = me.id;      // one they were taken out of: their own again
    if (nows.size > 2000) nows.clear();
    nows.set(me.id, { at: Date.now(), id });
    return id;
  }
  const forgetNow = id => { if (id) nows.delete(id); else nows.clear(); };
  let changed = () => {};                                    // told when who reads which connections changed (portfolio.js forgets what it read)
  const onChange = fn => { changed = fn; };
  // Of the connections a member reads, those of a workspace: their personal one holds the ones they made that are shared
  // with no other; any other, the ones shared with it
  const inWorkspace = (conns, ws, me) => conns.filter(c => ws === me.id ? c.own && (c.workspaces || []).every(w => w === me.id) : (c.workspaces || []).includes(ws));
  async function scopeOf(me) { const id = await nowOf(me); return { id, pick: conns => inWorkspace(conns, id, me) }; }
  // the users that stand as workspaces: placed under @Workspaces, or imported for by a connection (not its maker's own)
  const STANDS = `(SELECT w.user_out FROM mench.links w WHERE w.user_in = $1 AND w.type = ${INCLUDE} AND ${LIVE('w')} UNION SELECT k.num FROM mench.links k WHERE k.user_in = $2 AND k.type = ${INCLUDE} AND ${LIVE('k')} AND k.num <> k.creator)`;
  // a workspace's members: placed under it by whoever made it or by an administrator (connections placed under it are not
  // members), and whoever made it. And those who asked to join (placed under it by their own hand) and are not in yet
  // A project's administrators besides whoever made it (Shervin, 14 December 2026, 4:44 pm: "The administrators versus the
  // regular users should be able to easily update that"): the members placed under it with the word `admin`, by whoever
  // made it, a site administrator, or another of its administrators. Read each time: a role taken away counts at once.
  const ADMINS = `SELECT user_in AS team, user_out AS who, creator AS by FROM mench.links WHERE user_in = ANY($1::bigint[]) AND type = ${INCLUDE} AND value = 'admin' AND user_out IS NOT NULL AND ${LIVE('mench.links')} ORDER BY id`;
  const headsAmong = (w, rows) => {
    const mine = rows.filter(r => N(r.team) === w.id), ok = new Set(w.site ? [...admins] : [w.creator, ...admins]), out = new Set();
    for (let grew = true; grew;) { grew = false; for (const r of mine) if (!out.has(N(r.who)) && (ok.has(N(r.by)) || out.has(N(r.by)))) { out.add(N(r.who)); grew = true; } }
    return out;
  };
  const adminsOf = async w => headsAmong(w, await q(ADMINS, [[w.id]]));
  // who runs a project: whoever made it, a site administrator, or one of its administrators (a site's project: administrators alone)
  const runs$ = async (me, w) => runsIt(me, w) || (await adminsOf(w)).has(me.id);
  // Who is in each of these teams, read for all of them together: a team's id → { heads, members, asking }
  async function peopleOfEach(at, teams) {
    if (!teams.length) return new Map();
    const said = await q(ADMINS, [teams.map(w => w.id)]), heads = new Map(teams.map(w => [w.id, headsAmong(w, said)])), pairs = teams.flatMap(w => [...heads.get(w.id)].map(id => [w.id, id]));
    // (under a site's user only the links that say `member`, `admin` or `join` are read: everything else placed there is the site's own)
    const rows = await q(`SELECT x.team, x.id, x.handle, x.name, x.cover, bool_or(CASE WHEN x.site THEN x.value IN ('member', 'admin') AND x.ours ELSE x.ours OR x.by = x.maker END) AS placed
      FROM (SELECT t.id AS team, t.maker, t.site, m.value, m.creator AS by, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover,
          m.creator = ANY($5::bigint[]) OR EXISTS (SELECT 1 FROM unnest($6::bigint[], $7::bigint[]) h(team, who) WHERE h.team = t.id AND h.who = m.creator) AS ours
        FROM unnest($1::bigint[], $2::bigint[], $3::bool[]) t(id, maker, site) JOIN mench.links m ON m.user_in = t.id AND m.type = ${INCLUDE} AND ${LIVE('m')} JOIN mench.users u ON u.id = m.user_out
        WHERE u.id <> t.id AND (NOT t.site OR m.value IN ('member', 'admin', 'join')) AND NOT EXISTS (SELECT 1 FROM mench.links cx WHERE cx.user_in = $4 AND cx.user_out = u.id AND cx.type = ${INCLUDE})) x
      WHERE x.ours OR x.by = x.maker OR (x.by = x.id AND x.value = 'join') GROUP BY x.team, x.id, x.handle, x.name, x.cover ORDER BY x.team, x.id`,
      [teams.map(w => w.id), teams.map(w => w.creator), teams.map(w => w.site === true), at.pmsconnections || 0, [...admins], pairs.map(x => x[0]), pairs.map(x => x[1])]);
    // whoever made a team is in it, placed there or not
    const lack = teams.filter(w => !w.site && !rows.some(u => N(u.team) === w.id && N(u.id) === w.creator)), makers = new Map((lack.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [lack.map(w => w.creator)]) : []).map(u => [N(u.id), u]));
    return new Map(teams.map(w => {
      const mine = rows.filter(u => N(u.team) === w.id), maker = u => !w.site && N(u.id) === w.creator, who = u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, role: maker(u) ? 'maker' : heads.get(w.id).has(N(u.id)) ? 'admin' : 'member' });
      const members = mine.filter(u => u.placed || maker(u)).map(who);
      if (lack.includes(w) && makers.has(w.creator)) members.unshift(who(makers.get(w.creator)));
      return [w.id, { heads: heads.get(w.id), members, asking: mine.filter(u => !u.placed && !maker(u)).map(who) }]; }));
  }
  const peopleOf = async (at, w) => (await peopleOfEach(at, [w])).get(w.id);
  async function workspaceRow(at, handle) {
    const want = String(handle || '').replace(/^@/, '').trim();
    if (!want) return null;
    const [w] = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator, ${SITE('u.id')} AS site FROM mench.users u WHERE lower(u.handle) = lower($3) AND u.id IN ${STANDS}`, [at.workspaces || 0, at.pmscompanyof || 0, want]);
    return w ? teamOf(w) : null;
  }
  const teamOf = r => ({ id: N(r.id), handle: r.handle, name: r.name, cover: r.cover, creator: N(r.creator), site: r.site === true });
  /* Teams under teams (Shervin, 18 December 2026, 5:39 am: "a user can hierarchically manage the Teams by dropping them into
     one another ... up to, let's say, 5 levels of hierarchy ... and they're also going to still be teams"). A team is under
     another by a link of the type @SubTeam from the team above to it; the newest stands, and a team moved has the old one
     voided. Nothing else changes for a team under another: it has its own members, and membership spreads nowhere. */
  const DEEPEST = 5;
  async function treeOf(at, stands = null) {
    const up = new Map(), kids = new Map();
    if (!at.subteam) return { up, kids, depth: () => 1, height: () => 1, under: () => false };
    const ok = stands || new Set((await q(`SELECT u.id FROM mench.users u WHERE u.id IN ${STANDS}`, [at.workspaces || 0, at.pmscompanyof || 0])).map(r => N(r.id)));
    for (const l of await q(`SELECT l.user_in, l.user_out FROM mench.chains c JOIN mench.links l ON l.id = c.id WHERE c.type = $1 AND l.user_in IS NOT NULL AND l.user_out IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [at.subteam])) {
      const a = N(l.user_in), b = N(l.user_out); if (a !== b && ok.has(a) && ok.has(b)) up.set(b, a); }
    // a ring could only come from links written past this app: whatever closes one is read as standing at the top
    for (const id of [...up.keys()]) { const seen = new Set([id]); for (let x = up.get(id); x; x = up.get(x)) { if (seen.has(x)) { up.delete(id); break; } seen.add(x); } }
    for (const [b, a] of up) { if (!kids.has(a)) kids.set(a, []); kids.get(a).push(b); }
    const depth = id => { let d = 1; for (let x = up.get(id); x; x = up.get(x)) d++; return d; };
    const height = id => 1 + Math.max(0, ...(kids.get(id) || []).map(height));
    const under = (id, top) => { for (let x = up.get(id); x; x = up.get(x)) if (x === top) return true; return false; };
    return { up, kids, depth, height, under };
  }
  const runsIt = (me, w) => admins.has(me.id) || (!w.site && w.creator === me.id);      // a site's project is run by administrators alone
  // The teams a member belongs to, in the order of their tree (each team, then the teams under it), read together. Of each: who is
  // placed in it (`people`), who asks to join, whether this member runs it (so may rename it, put it under another and add teams
  // under it), `under` the nearest team above it that this member belongs to, `level` and `below` where it stands in the whole
  // tree, so the page knows what may still be put under what, and `depth` how far in it is drawn. `rows`: every team there is.
  async function teamsWith(me) {
    const at = await ids(), conns = await readable(me);
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator, ${SITE('u.id')} AS site, ${BELONGS('u.id', '$3', '$4')} AS belongs,
        EXISTS (SELECT 1 FROM mench.links a WHERE a.user_in = u.id AND a.user_out = $3 AND a.creator = $3 AND a.type = ${INCLUDE} AND a.value = 'join' AND ${LIVE('a')}) AS asked
      FROM mench.users u WHERE u.id IN ${STANDS} AND u.id <> $3 ORDER BY u.id`, [at.workspaces || 0, at.pmscompanyof || 0, me.id, [...admins]]);
    const mine = rows.filter(r => r.belongs === true).map(teamOf), inIt = new Set(mine.map(w => w.id)), tree = await treeOf(at, new Set(rows.map(r => N(r.id)))), each = await peopleOfEach(at, mine), teams = [];
    for (const w of mine) { const p = each.get(w.id); w.under = tree.up.get(w.id) || 0; while (w.under && !inIt.has(w.under)) w.under = tree.up.get(w.under) || 0;
      Object.assign(w, { runs: runsIt(me, w) || p.heads.has(me.id), people: p.members, asking: p.asking, level: tree.depth(w.id), below: tree.height(w.id) - 1, conns: conns.filter(c => (c.workspaces || []).includes(w.id)) }); }
    const walk = (over, depth) => { for (const w of mine) if (w.under === over) { teams.push({ ...w, depth, kids: mine.filter(x => x.under === w.id).length }); walk(w.id, depth + 1); } };
    walk(0, 0);
    return { at, conns, rows, tree, teams };
  }
  // Workspaces: the member's own first, then each they belong to; what they asked to join; and the connections they made,
  // with the workspaces each is shared with. (No workspace is "in use" any more: Shervin, 14 December 2026, 1:37 am.)
  async function workspaces(me, query = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const { at, conns, rows, tree, teams } = await teamsWith(me), [self] = await q(`SELECT handle, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [me.id]), by = new Map(teams.map(w => [w.id, w]));
    // a team's members are its own and those of every team under it, each once (Shervin, 18 December 2026, 5:50 am: a parent
    // "would contain all the members of all the subteams in its list and stat counts"). `direct`: placed in the team itself
    const all = id => { const w = by.get(id), m = new Map(w ? w.people.map(u => [u.id, u]) : []); for (const k of tree.kids.get(id) || []) for (const [uid, u] of all(k)) if (!m.has(uid)) m.set(uid, u); return m; };
    // (the home site's own project stands for the whole platform: what an administrator shares with it, the platform itself uses)
    const list = [{ handle: 'personal', name: Sx('SayPersonal', "Personal"), cover: self ? self.cover : '', personal: true, connections: inWorkspace(conns, me.id, me).length, members: 1 },
      ...teams.map(({ conns: its, creator, site, ...w }) => { const m = [...all(w.id).values()]; return { ...w, ...(w.id === N(home) ? { everywhere: true } : {}), connections: its.length, members: m.length, direct: w.people.length, people: m.slice(0, 40), asking: w.runs ? w.asking.slice(0, 40) : undefined }; })];
    const asked = rows.filter(r => r.belongs !== true && r.asked === true).map(r => ({ handle: r.handle, name: r.name, cover: r.cover }));
    // to ask to join: workspaces found by their name
    const typed = oneLine(String(query.find || '').replace(/^@/, ''), 60).toLowerCase(), found = typed.length < 2 ? [] : rows.filter(r => r.belongs !== true && (r.name.toLowerCase().includes(typed) || r.handle.toLowerCase().includes(typed))).slice(0, 10).map(r => ({ handle: r.handle, name: r.name, cover: r.cover, asked: r.asked === true }));
    const named = new Map([[me.id, { handle: 'personal', name: Sx('SayPersonal', "Personal") }], ...rows.map(r => [N(r.id), { handle: r.handle, name: r.name }])]);
    const mine = conns.filter(c => c.own).map(c => ({ handle: c.handle, name: c.name, cover: c.cover, app: c.app ? c.app.name : '', workspaces: ((c.workspaces || []).length ? c.workspaces : [me.id]).map(id => named.get(id) || { handle: '', name: '' }).filter(x => x.handle) }));
    return { ok: true, list, asked, found, connections: mine, canShare: await allowed(me, at), deepest: DEEPEST };
  }
  // Which of these users are projects: placed under the Workspaces list, or what a connection imports for. Skills asks
  // (apps/7704290.js): a skill belongs to the projects its post names.
  async function projectsAmong(list) {
    const want = [...new Set((list || []).map(N).filter(Boolean))];
    if (!want.length) return new Set();
    const at = await ids();
    return new Set((await q(`SELECT u.id FROM mench.users u WHERE u.id = ANY($3::bigint[]) AND u.id IN ${STANDS}`, [at.workspaces || 0, at.pmscompanyof || 0, want])).map(r => N(r.id)));
  }
  // The projects a member belongs to, each with who runs it (Project Context, brief.js; Shervin, 15 December 2026): a post of AI
  // context that names a project is the project's own only when one of these wrote it. [{ id, handle, name, cover, runs, runners: [ids] }]
  async function projectsOf(me) {
    if (!me) return [];
    const at = await ids(), out = [];
    const rows = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator, ${SITE('u.id')} AS site FROM mench.users u
      WHERE u.id IN ${STANDS} AND u.id <> $3 AND ${BELONGS('u.id', '$3', '$4')} ORDER BY u.id LIMIT 24`, [at.workspaces || 0, at.pmscompanyof || 0, me.id, [...admins]]);
    const teams = rows.map(teamOf), said = teams.length ? await q(ADMINS, [teams.map(w => w.id)]) : [];
    for (const w of teams) { const runners = new Set([...(w.site ? [] : [w.creator]), ...admins, ...headsAmong(w, said)].map(N).filter(Boolean));
      out.push({ id: w.id, handle: w.handle, name: w.name, cover: w.cover, runs: runners.has(N(me.id)), runners: [...runners] }); }
    return out;
  }
  // Whether this member runs the team this user is (manage.js asks: who runs a team changes its name, its handle and its
  // picture, as whoever made it always could; Shervin, 18 December 2026, 5:41 am: "when the user is the admin of the team,
  // they get to reorganize and rename ... just a member ... can just see the teams")
  async function runsTeam(me, u) {
    if (!me || !u || !u.handle) return false;
    const w = await workspaceRow(await ids(), u.handle);
    return !!w && w.id === N(u.id) && w.id !== me.id && await runs$(me, w);
  }
  // how many workspaces a member belongs to, their own included: the number beside Workspaces in the menu
  async function workspaceCount(me) {
    if (!me) return 0;
    const at = await ids();
    const [r] = await q(`SELECT count(*) AS n FROM mench.users u WHERE u.id IN ${STANDS} AND u.id <> $3 AND ${BELONGS('u.id', '$3', '$4')}`, [at.workspaces || 0, at.pmscompanyof || 0, me.id, [...admins]]);
    return 1 + N(r.n);
  }
  // The workspace a member asks for, as one they may use: their own, or one they belong to
  async function usable(me, at, handle) {
    if (/^@?personal$/i.test(String(handle || '').trim())) return { id: me.id, handle: 'personal', personal: true };
    const w = await workspaceRow(at, handle);
    if (!w) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
    if (w.id !== me.id && !(await belongs(me, w.id))) throw new Say(Sx('SayYouDoNotBelongToThatTeam', "You do not belong to that team"));
    return w;
  }
  // new | join | letin | decline | share | unshare | place
  async function workspaceDo(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), act = String(body.do || '');
    if (!at.workspaces || !at.workspacenow || !at.pmscompanyof) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    // (`use` chose the project a member was in; there is none any more: Shervin, 14 December 2026, 1:37 am)
    // the team a new one is made under, or an existing user is made a team under: one this member runs, with room under it
    const aboveOf = async handle => {
      if (!handle) return null;
      if (!at.subteam) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
      const p = await workspaceRow(at, handle);
      if (!p) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
      if (!(await runs$(me, p))) throw new Refuse(Sx('SayOnlyWhoRunsPutsATeamUnderIt21ta', "Only who runs {} puts a team under it", p.name));
      return p;
    };
    const roomUnder = async (p, tall) => { if (p && (await treeOf(at)).depth(p.id) + tall > DEEPEST) throw new Say(Sx('SayTeamsGoLevelsDeepAtMost45uc', "Teams go {} levels deep at most", DEEPEST)); };
    const above = act === 'new' || act === 'adopt' ? await aboveOf(body.under) : null;
    if (above) await roomUnder(above, 1);
    if (act === 'new') {
      const name = oneLine(String(body.name || ''), 60);
      if (name.length < 2) throw new Say(Sx('SayGiveTheTeamAName', "Give the team a name"));
      if (!within(searches, me.id, 900)) throw new Say(Sx('SayThatIsALotOfSearchesInOneHourTryAgainALittle6652', "That is a lot of searches in one hour. Try again a little later"));
      const made = await write(async run => {
        const handle = await freeHandle(run, name);
        const id = await add(run, site, me.id, USER, { value: '@' + handle + '\nfar fa-building\n' + name + '\nA project on Mench. Its members read what the connections that belong to it bring in.' });
        await add(run, site, me.id, INCLUDE, { user_in: at.workspaces, user_out: id });
        await add(run, site, me.id, INCLUDE, { user_in: id, user_out: me.id });      // its first member: whoever made it
        if (above) await add(run, site, me.id, at.subteam, { user_in: above.id, user_out: id });
        return { id, handle };
      });
      nows.clear(); changed();
      log('[workspaces] member ' + me.id + ' made workspace ' + made.id + (above ? ' under ' + above.id : ''));
      return { ok: true, workspace: made.handle, id: made.id };
    }
    // An existing user made a team (Shervin, 18 December 2026, 5:41 am: "make an existing user into a team by just
    // referencing and using the @ sign"): placed under the list of teams by whoever made it, or by an administrator. It
    // keeps its name, its picture and everything it holds; what is already placed under it are its members from then on,
    // which is asked once more when there are some.
    if (act === 'adopt') {
      const h = String(body.user || '').replace(/^@/, '').trim(), [u] = h ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, creator FROM mench.users WHERE lower(handle) = lower($1)`, [h]) : [];
      if (!u) throw new Say(Sx('SayNoSourceHasTheHandle8m8h', "No source has the handle @{}", h.slice(0, 55)));
      const uid = N(u.id);
      if (uid === me.id || await isMember(uid)) throw new Say(Sx('SayAMemberIsNotMadeATeamMakeATeamAndAddThemToIt088v', "A member is not made a team. Make a team and add them to it"));
      if (!admins.has(me.id) && N(u.creator) !== me.id) throw new Refuse(Sx('SayOnlyWhoeverMadeOrAnAdministratorMakesItATeam72fe', "Only whoever made @{}, or an administrator, makes it a team", u.handle));
      if ((await projectsAmong([uid])).has(uid)) throw new Say(Sx('SayIsATeamAlready9fpm', "{} is a team already", u.name));
      const [holds] = await q(`SELECT count(DISTINCT m.user_out) AS n FROM mench.links m WHERE m.user_in = $1 AND m.type = ${INCLUDE} AND m.user_out IS NOT NULL AND m.user_out <> $1 AND ${LIVE('m')}`, [uid]);
      if (N(holds.n) && body.confirmed !== true) return { ok: false, ask: Sx('SayAlreadyHoldsSourcesAsATeamTheOnesItsMakerOrA6ve8', "{} already holds {} sources. As a team, the ones its maker or an administrator placed there are its members.", u.name, N(holds.n)) };
      await write(async run => {
        await add(run, site, me.id, INCLUDE, { user_in: at.workspaces, user_out: uid });
        if (N(u.creator) !== me.id && !(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} LIMIT 1`, [uid, me.id, INCLUDE])).length) await add(run, site, me.id, INCLUDE, { user_in: uid, user_out: me.id });
        if (above) await add(run, site, me.id, at.subteam, { user_in: above.id, user_out: uid });
      });
      nows.clear(); changed();
      log('[workspaces] member ' + me.id + ' made user ' + uid + ' a workspace' + (above ? ' under ' + above.id : ''));
      return { ok: true, workspace: u.handle, id: uid };
    }
    // The teams of a connection, all at once, from its own line in Connectors (Shervin, 22 December 2026, 2:05 pm: "The choice
    // comes back, on each connection's own line in Connectors"; until 18 December it was a table in Teams). `teams`: every
    // team it is to belong to, by handle; none makes it its maker's alone. By who made it, into teams they belong to. A team it
    // leaves is asked about first (`leaves`): from then on its members no longer read what the connection brings in.
    if (act === 'place') {
      const { conn, own } = await mine(me, body.connection), now$ = new Set(teamsOf(conn)), want = new Map();
      for (const h of new Set((Array.isArray(body.teams) ? body.teams : []).slice(0, 300).map(x => String(x || '').replace(/^@/, '').trim().toLowerCase()).filter(Boolean))) {
        const t = await workspaceRow(at, h);
        if (!t || t.id === me.id) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
        if (!now$.has(t.id) && !(await belongs(me, t.id))) throw new Say(Sx('SayYouDoNotBelongToThatTeam', "You do not belong to that team"));
        want.set(t.id, t);
      }
      const into = [...want.values()].filter(t => !now$.has(t.id)), out = [...now$].filter(id => !want.has(id)), leaves = [...(await usersSaid(out)).values()];
      if (!into.length && !out.length) return { ok: true, already: true };
      if (out.length && body.confirmed !== true) return { ok: false, leaves };
      await write(async run => {
        const has = await run(`SELECT id, num FROM mench.links WHERE user_in = $1 AND user_out = $2 AND creator = $3 AND type = $4 AND ${LIVE('mench.links')} ORDER BY id`, [at.pmscompanyof, conn.id, conn.creator, INCLUDE]);
        for (const t of into) if (!has.some(l => N(l.num) === t.id)) await companyLinks(run, own, me, at, conn.id, { id: t.id, place: false });
        for (const l of has.filter(l => out.includes(N(l.num)) || (want.size && N(l.num) === me.id))) await add(run, own, me.id, VOID, { voids: N(l.id) });      // out of these, and no longer its maker's alone once it is in one
        for (const id of out.filter(id => id !== conn.site)) for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator = $4 AND ${LIVE('mench.links')} ORDER BY id`, [id, conn.id, INCLUDE, me.id])) await add(run, own, me.id, VOID, { voids: N(l.id) });
        if (!want.size && !has.some(l => N(l.num) === me.id)) await add(run, own, me.id, INCLUDE, { user_in: at.pmscompanyof, user_out: conn.id, num: me.id });      // in no team now: its maker's own
      });
      changed();
      log('[workspaces] member ' + me.id + ' placed connection ' + conn.id + (into.length ? ' in ' + into.map(t => t.id).join(', ') : '') + (out.length ? ' and took it out of ' + out.join(', ') : ''));
      if (into.some(t => t.id === N(home)) || out.includes(N(home))) await tellHome(me, conn, want.has(N(home)));
      return { ok: true, teams: want.size };
    }
    const w = await workspaceRow(at, body.workspace);
    if (!w) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
    // A team put under another, or back at the top (`under` empty): by who runs it, and who runs the team it goes under.
    // Never under itself or a team under it, and never past DEEPEST levels with the teams it brings along.
    if (act === 'move') {
      if (!at.subteam) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
      if (!(await runs$(me, w))) throw new Refuse(Sx('SayOnlyWhoeverMadeThisTeamOrAnAdministratorDoes8bgg', "Only whoever made this team, or an administrator, does that"));
      const p = await aboveOf(body.under), tree = await treeOf(at);
      if (p && (p.id === w.id || tree.under(p.id, w.id))) throw new Say(Sx('SayATeamDoesNotGoUnderItselfOrATeamUnderIt', "A team does not go under itself or a team under it"));
      if ((tree.up.get(w.id) || 0) === (p ? p.id : 0)) return { ok: true, already: true };
      if (p && tree.depth(p.id) + tree.height(w.id) > DEEPEST) throw new Say(Sx('SayTeamsGoLevelsDeepAtMost45uc', "Teams go {} levels deep at most", DEEPEST));
      await write(async run => {
        for (const l of await run(`SELECT id FROM mench.links WHERE type = $1 AND user_out = $2 AND user_in IS NOT NULL AND ${LIVE('mench.links')} ORDER BY id`, [at.subteam, w.id])) await add(run, site, me.id, VOID, { voids: N(l.id) });
        if (p) await add(run, site, me.id, at.subteam, { user_in: p.id, user_out: w.id });
      });
      nows.clear(); changed();
      log('[workspaces] member ' + me.id + ' put workspace ' + w.id + (p ? ' under ' + p.id : ' at the top'));
      return { ok: true };
    }
    if (act === 'join') {
      if (w.id === me.id || await belongs(me, w.id)) return { ok: true, already: true };
      // asking: the member places themself under it, saying so (a link a member writes on signing up to a site says nothing)
      await write(async run => { if (!(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND creator = $2 AND type = $3 AND value = 'join' AND ${LIVE('mench.links')} LIMIT 1`, [w.id, me.id, INCLUDE])).length) await add(run, site, me.id, INCLUDE, { user_in: w.id, user_out: me.id, value: 'join' }); });
      return { ok: true, asked: w.handle };
    }
    if (act === 'letin' || act === 'decline') {
      if (!(await runs$(me, w))) throw new Refuse(Sx('SayOnlyWhoeverMadeThisTeamOrAnAdministratorDoes8bgg', "Only whoever made this team, or an administrator, does that"));
      const p = await peopleOf(at, w), who = p.asking.find(u => u.handle.toLowerCase() === String(body.member || '').replace(/^@/, '').toLowerCase());
      if (!who) throw new Say(Sx('SayThatMemberHasNotAskedToJoin', "That member has not asked to join"));
      const [u] = await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [who.handle]);
      if (act === 'decline' && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      await write(async run => {
        if (act === 'letin') return add(run, site, me.id, INCLUDE, { user_in: w.id, user_out: N(u.id), value: 'member' });
        for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND creator = $2 AND type = $3 AND value = 'join' AND ${LIVE('mench.links')} ORDER BY id`, [w.id, N(u.id), INCLUDE])) await add(run, site, me.id, VOID, { voids: N(l.id) });
      });
      nows.clear(); changed();
      return { ok: true };
    }
    if (act === 'share' || act === 'unshare') {
      const { conn, own } = await mine(me, body.connection);
      if (w.id !== me.id && !(await belongs(me, w.id))) throw new Say(Sx('SayYouDoNotBelongToThatTeam', "You do not belong to that team"));
      if (act === 'unshare' && body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
      await write(async run => {
        const has = await run(`SELECT id, num FROM mench.links WHERE user_in = $1 AND user_out = $2 AND creator = $3 AND type = $4 AND ${LIVE('mench.links')} ORDER BY id`, [at.pmscompanyof, conn.id, conn.creator, INCLUDE]);
        if (act === 'share') {
          if (has.some(l => N(l.num) === w.id)) return;
          await companyLinks(run, own, me, at, conn.id, { id: w.id, place: false });
          for (const l of has.filter(l => N(l.num) === me.id)) await add(run, own, me.id, VOID, { voids: N(l.id) });      // shared now: no longer its maker's alone
          return;
        }
        const out = has.filter(l => N(l.num) === w.id);
        if (!out.length) return;
        for (const l of out) await add(run, own, me.id, VOID, { voids: N(l.id) });
        if (w.id !== conn.site) for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator = $4 AND ${LIVE('mench.links')} ORDER BY id`, [w.id, conn.id, INCLUDE, me.id])) await add(run, own, me.id, VOID, { voids: N(l.id) });
        if (has.length === out.length) await add(run, own, me.id, INCLUDE, { user_in: at.pmscompanyof, user_out: conn.id, num: me.id });      // in no workspace now: its maker's own
      });
      changed();
      log('[workspaces] member ' + me.id + (act === 'share' ? ' shared' : ' took') + ' connection ' + conn.id + (act === 'share' ? ' with' : ' out of') + ' workspace ' + w.id);
      if (w.id === N(home)) await tellHome(me, conn, act === 'share');
      return { ok: true };
    }
    // A project's people and settings, by whoever runs it (Shervin, 14 December 2026, 4:44 pm: "allow for each projects default
    // currency and default language to be set. Those users are already on Mench, and you would also allow the users of that
    // project to be set. The administrators versus the regular users should be able to easily update that"):
    //   add       a member placed in it: { member, role }
    //   role      a member made an administrator or a member: { member, role: 'admin' | 'member' }
    //   remove    a member taken out, confirmed: { member, confirmed }
    //   settings  its default currency and language: { currency, language }, each the handle of a user under @Currency or @Languages, or '' for none
    if (act === 'add' || act === 'role' || act === 'remove' || act === 'settings') {
      if (w.id === me.id) throw new Say(Sx('SayPersonalHasNoOneElseInIt', "Personal has no one else in it"));
      if (!(await runs$(me, w))) throw new Refuse(Sx('SayOnlyWhoeverMadeThisTeamOrAnAdministratorDoes8bgg', "Only whoever made this team, or an administrator, does that"));
      if (act === 'settings') {
        const pick = async (handle, list) => { const h = String(handle || '').replace(/^@/, '').trim(); if (!h) return null; const [u] = await q(`SELECT u.id FROM mench.users u WHERE lower(u.handle) = lower($1) AND u.id = ANY($2::bigint[]) LIMIT 1`, [h, list]); if (!u) throw new Say(Sx('SayThatIsNotOneOfTheChoices', "That is not one of the choices")); return N(u.id); };
        const lists = await choiceLists(), want = {};
        if ('currency' in body) want.currency = [at.projectcurrency, await pick(body.currency, lists.currency)];
        if ('language' in body) want.language = [at.projectlanguage, await pick(body.language, lists.language)];
        if (!Object.keys(want).length) throw new Say(Sx('SayNothingToChange', "Nothing to change"));
        if (Object.values(want).some(([type]) => !type)) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
        await write(async run => {
          for (const [type, to] of Object.values(want)) {
            const had = await run(`SELECT id, user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in IS NULL AND post_out IS NULL AND ${LIVE('mench.links')} ORDER BY id`, [type, w.id]);
            if (had.length === 1 && N(had[0].user_out) === to) continue;
            for (const l of had) await add(run, site, me.id, VOID, { voids: N(l.id) });
            if (to) await add(run, site, me.id, type, { user_in: w.id, user_out: to });
          }
        });
        log('[workspaces] member ' + me.id + ' set the default ' + Object.keys(want).join(' and ') + ' of workspace ' + w.id);
        return { ok: true };
      }
      const h = String(body.member || '').replace(/^@/, '').trim(), [u] = h ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [h]) : [];
      if (!u) throw new Say(Sx('SayNoMemberHasThatHandle', "No member has that handle"));
      const uid = N(u.id), role = body.role === 'admin' ? 'admin' : 'member';
      if (!w.site && uid === w.creator) throw new Say(Sx('SayWhoeverMadeATeamRunsItAlways2fje', "Whoever made a team runs it, always"));
      const placed = () => q(`SELECT id, value, creator FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = ${INCLUDE} AND post_in IS NULL AND post_out IS NULL AND ${LIVE('mench.links')} ORDER BY id`, [w.id, uid]);
      if (act === 'remove') {
        if (body.confirmed !== true) throw new Say(Sx('SayConfirmFirst', "Confirm first"));
        if (uid === me.id && !runsIt(me, w)) throw new Say(Sx('SayAnotherAdministratorTakesYouOut', "Another administrator takes you out"));
        await write(async run => { for (const l of await placed()) if (!w.site || ['member', 'admin', 'join'].includes(l.value)) await add(run, site, me.id, VOID, { voids: N(l.id) }); });
        nows.clear(); changed();
        log('[workspaces] member ' + me.id + ' took member ' + uid + ' out of workspace ' + w.id);
        return { ok: true };
      }
      if (act === 'add' && !(await isMember(uid))) throw new Say(Sx('SayOnlyAMemberOfMenchCanBeAddedToATeam2nkq', "Only a member of Mench can be added to a team"));
      if (act === 'role' && !(await peopleOf(at, w)).members.some(x => x.handle.toLowerCase() === u.handle.toLowerCase())) throw new Say(Sx('SayThatMemberIsNotInThisTeam', "That member is not in this team"));
      await write(async run => {
        const now = await placed(), isAdmin = now.some(l => l.value === 'admin'), isIn = now.some(l => l.value === 'member' || l.value === 'admin');
        if (role === 'admin' && !isAdmin) await add(run, site, me.id, INCLUDE, { user_in: w.id, user_out: uid, value: 'admin' });
        if (role === 'member') { for (const l of now.filter(l => l.value === 'admin')) await add(run, site, me.id, VOID, { voids: N(l.id) }); if (!now.some(l => l.value === 'member')) await add(run, site, me.id, INCLUDE, { user_in: w.id, user_out: uid, value: 'member' }); }
        if (role === 'admin' && !isIn && !isAdmin) return;
        for (const l of now.filter(l => l.value === 'join')) await add(run, site, me.id, VOID, { voids: N(l.id) });      // asked to join: let in by this
      });
      nows.clear(); changed();
      log('[workspaces] member ' + me.id + ' made member ' + uid + ' ' + (role === 'admin' ? 'an administrator' : 'a member') + ' of workspace ' + w.id);
      return { ok: true };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this app does"));
  }
  // the choices a project's settings take: the users under @Currency and under @Languages, by name
  const choiceLists = () => made('the currencies and languages of a team', async () => {
    const [cur] = await q(`SELECT id FROM mench.users WHERE lower(handle) = 'currency' ORDER BY id LIMIT 1`);
    const list = async (id, most) => id ? (await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out
        WHERE l.user_in = $1 AND l.type = ${INCLUDE} AND l.post_in IS NULL AND l.post_out IS NULL AND ${LIVE('l')} ORDER BY u.name LIMIT ${most}`, [id])).map(u => ({ id: N(u.id), handle: u.handle, name: u.name, cover: u.cover })) : [];
    const c = await list(cur ? N(cur.id) : 0, 60), l = await list(pub.LANGUAGES || 0, 300);
    return { currency: c.map(x => x.id), language: l.map(x => x.id), currencies: c, languages: l };
  });
  // The default currency (or language) of each of these teams: the newest link of that type from it. A team's id → { id, handle, name, cover }
  const setOfEach = async (type, teams) => new Map((type && teams.length ? await q(`SELECT DISTINCT ON (l.user_in) l.user_in AS team, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND ${LIVE('l')} ORDER BY l.user_in, l.id DESC`, [type, teams]) : []).map(l => [N(l.team), { id: N(l.id), handle: l.handle, name: l.name, cover: l.cover }]));
  // a team as the apps read it: which it is, whether this member runs it, who is placed in it, its currency, and the connections shared with it that this member reads
  const asProject = (w, p, conns, currency) => ({ ok: true, project: { id: w.id, handle: w.handle, name: w.name, cover: w.cover, creator: w.creator, site: w.site }, runs: w.runs, members: p.members, currency: currency || null,
    connections: conns.map(c => ({ id: N(c.id), kin: (c.kin || []).map(N), handle: c.handle, name: c.name, app: c.app ? c.app.name : '' })) });
  // every team a member belongs to, so read, for the apps that go through all of them (Payroll, Supply Orders, Unassign, Skills)
  async function projects(me) {
    const { at, teams } = await teamsWith(me), currency = await setOfEach(at.projectcurrency, teams.map(w => w.id));
    return teams.map(w => asProject(w, { members: w.people }, w.conns, currency.get(w.id)));
  }
  // One project as whoever runs it, or belongs to it, sees it: also who asks to join, its default language, the choices for
  // both, the teams under it, and the members of those who are not placed in the team itself (`below`): each once, with the
  // nearest team they are in. `members` stays who is placed in the team itself: its roles, and who its payroll pays.
  async function project(me, handle) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), w = await workspaceRow(at, handle);
    if (!w || w.id === me.id) throw new Say(Sx('SayThatIsNotATeam', "That is not a team"));
    if (!(await belongs(me, w.id)) && !runsIt(me, w)) throw new Say(Sx('SayYouDoNotBelongToThatTeam', "You do not belong to that team"));
    const lists = await choiceLists(), tree = await treeOf(at), all = [], under = id => { for (const k of tree.kids.get(id) || []) { all.push(k); under(k); } };
    under(w.id);
    const teams = new Map((all.length ? await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator, ${SITE('u.id')} AS site FROM mench.users u WHERE u.id = ANY($1::bigint[])`, [all]) : []).map(teamOf).map(t => [t.id, t]));
    const each = await peopleOfEach(at, [w, ...teams.values()]), p = each.get(w.id), subteams = [], below = [], seen = new Set(p.members.map(u => u.id));
    w.runs = runsIt(me, w) || p.heads.has(me.id);
    // (walk: everyone in the teams under `id`, by id; the first team a member is met in is the one said of them)
    const walk = (id, top) => { const in_ = new Set();
      for (const k of tree.kids.get(id) || []) { const t = teams.get(k); if (!t) continue;
        const mine = new Set(each.get(k).members.map(u => { if (!seen.has(u.id)) { seen.add(u.id); below.push({ id: u.id, handle: u.handle, name: u.name, cover: u.cover, via: { handle: t.handle, name: t.name } }); } return u.id; }));
        for (const uid of walk(k, false)) mine.add(uid);
        if (top) subteams.push({ id: t.id, handle: t.handle, name: t.name, cover: t.cover, members: mine.size });
        for (const uid of mine) in_.add(uid); }
      return in_; };
    walk(w.id, true);
    return { ...asProject(w, p, (await readable(me)).filter(c => (c.workspaces || []).includes(w.id)), (await setOfEach(at.projectcurrency, [w.id])).get(w.id)), below, subteams, asking: w.runs ? p.asking : [],
      language: (await setOfEach(at.projectlanguage, [w.id])).get(w.id) || null, currencies: lists.currencies.map(({ id, ...x }) => x), languages: lists.languages.map(({ id, ...x }) => x) };
  }
  // the projects a member runs, as rows (Payroll's picker)
  const runsWhat = async me => (await teamsWith(me)).teams.filter(w => w.runs).map(w => ({ handle: w.handle, name: w.name, cover: w.cover }));

  // Connect: the pair is tried with the PMS, and only when it is accepted is the connection written, with the pair as private values.
  // A new connection goes to one or more projects, or to none (Shervin, 12 December 2026, 2:57 pm: "every time a new
  // connection is being established, under the projects, the user gets to select one or more of the projects, or none
  // of the projects (which is their personal)"). `projects` is the list ticked: the first is the one the connection
  // imports for, and it is shared with each of the others as the Workspaces page would share it. Every one is asked
  // about before anything is tried or written. An empty list is the member's personal workspace.
  async function connect(site, me, body = {}) {
    if (!Array.isArray(body.projects)) return connectOne(site, me, body);
    const picked = [...new Set(body.projects.slice(0, 12).map(h => String(h || '').replace(/^@/, '').trim().toLowerCase()).filter(h => h && h !== 'personal'))];
    const at = await ids(), rest = [];
    if (me) for (const h of picked.slice(1)) rest.push(await companyFor(me, at, h));
    const out = await connectOne(site, me, { ...body, company: picked[0] || 'personal' });
    if (picked.length && out && out.ok && out.connection) {
      const { conn, own } = await mine(me, out.connection);
      if (rest.length) {
        await write(async run => { for (const w of rest) if (!w.personal && !(conn.workspaces || []).includes(w.id)) await companyLinks(run, own, me, at, conn.id, w); });
        changed();
        log('[workspaces] member ' + me.id + ' made connection ' + conn.id + ' for ' + (1 + rest.length) + ' projects');
      }
      if ((conn.workspaces || []).includes(N(home)) || rest.some(w => w.id === N(home))) await tellHome(me, conn, true);
    }
    return out && out.ok ? { ...out, projects: [...(picked.length ? [out.company] : []), ...rest.map(w => w.handle)].filter(Boolean) } : out;
  }
  async function connectOne(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections || !at.pmsaccesstoken || !at.pmsaccount || !at.pmscompanyof) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    if (!(await allowed(me, at))) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    const all = await pmss(at), want = String(body.pms || '').replace(/^@/, '').toLowerCase(), pms = all.find(p => p.handle.toLowerCase() === want);
    if (!pms) throw new Say(Sx('SayThatIsNotOneOfTheAppsListedHere', "That is not one of the apps listed here"));
    if (!pms.asks.length) throw new Say(Sx('SayCannotBeConnectedYet2t1g', "@{} cannot be connected yet", pms.handle));
    const name = oneLine(body.name, 60);
    if (name.length < 2) throw new Say(pms.adapter && pms.adapter.example ? Sx('SayGiveTheConnectionANameSuchAs44oz', "Give the connection a name, such as \"{}\"", pms.adapter.example) : Sx('SayGiveTheConnectionANameSuchAsCanada87oe', "Give the connection a name, such as \"{} Canada\"", pms.name));
    const typed = body.values && typeof body.values === 'object' ? body.values : {}, creds = {};
    for (const a of pms.asks) { const v = String(typed[a.handle] ?? typed[a.handle.toLowerCase()] ?? '').trim(); if (!v) { if (a.optional) continue; throw new Say(Sx('SayEnterThe2oiu', "Enter the {}", a.name)); } if (v.length > (a.most || 400)) throw new Say(Sx('SayTheIsTooLong0gk4', "The {} is too long", a.name)); if (/[\u0000-\u001f\u007f]/.test(v)) throw new Say(Sx('SayTheHoldsSomethingThatCannotBeTypedPasteItAga9q2g', "The {} holds something that cannot be typed: paste it again", a.name)); creds[a.key] = v; }
    const company = await companyFor(me, at, body.company);      // whom it imports for: asked before anything is tried or written
    if (!pms.adapter) { const kept = await keep(site, me, at, pms, name, creds, company); return { ...kept, ...(await review(site, me, at, pms, kept, company, creds, body)) }; }
    // what it may do with each kind its app holds (Shervin, 9 December): said with the rest, before anything is tried. A kind not named is none
    const given = optionsOf(at).size === 3 ? await wanted(at, pms, body.permissions, true) : new Map();
    if (pms.adapter.signin) return signinStart(site, me, at, pms, name, creds, company, body, given);
    const wrong = pms.adapter.looksRight(creds);
    if (wrong) throw new Say(wrong);
    // a messaging app also asks how far back its texts and calls are to be brought in: a day, a week or a month
    const days = N(body.back);
    if (pms.adapter.back && (!pms.adapter.back.includes(days) || !at.pmshowfarback)) throw new Say(BACK());
    if (!within(tries, me.id, 12)) throw new Say(Sx('SayThatIsALotOfTriesInOneHourTryAgainALittleLat1ixg', "That is a lot of tries in one hour. Try again a little later"));
    let token, account;
    try { token = await pms.adapter.issue(creds); account = await pms.adapter.account(pms.adapter.open({ lane: 'connect:' + me.id + ':' + now(), token: token.token })); }
    catch (e) { if (e instanceof PmsError) throw new Say(e.kind === 'refused' ? Sx('SayThisPairMayNotReadTheAccount7kgu', "{}: this pair may not read the account", e.message) : e.message); throw e; }
    const k = await keys(), blind = sitekey.blind(k, at.pmsaccount, pms.id + ':' + account.id);
    const made = await write(async run => {
      // one account of a PMS, one connection for a member: found by the blind index, among the connections still on the list
      const [had] = await run(`SELECT c.handle, (SELECT bc.domain FROM mench.chains bc WHERE bc.id = c.id) AS site FROM mench.links a JOIN mench.users c ON c.id = a.user_out AND c.creator = $3
        WHERE a.user_in = $1 AND a.num = $2 AND a.type = $4 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $5 AND l.user_out = c.id AND l.type = $4 AND ${LIVE('l')}) LIMIT 1`, [at.pmsaccount, blind, me.id, INCLUDE, at.pmsconnections]);
      if (had) throw new Say(Sx('SayThisAccountIsAlreadyConnectedAs31k8', "This {} account is already connected, as @{}", pms.name, '' + had.handle + (await onSite(had, site))));
      const handle = await freeHandle(run, name), cover = /^https?:/i.test(pms.cover) || !pms.cover ? 'far fa-plug' : pms.cover;
      const id = await add(run, site, me.id, USER, { value: '@' + handle + '\n' + cover + '\n' + name + '\nA ' + pms.name + ' account connected to Mench. What it imports is written as this user.' });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsconnections, user_out: id });
      await add(run, site, me.id, INCLUDE, { user_in: pms.id, user_out: id });
      await add(run, site, me.id, INCLUDE, { user_in: site.id, user_out: id });      // under the site it was made on, as a member who signs up there is: the site it will import for
      await add(run, site, me.id, FOLLOW, { user_in: pms.id, user_out: me.id });                // the member follows the PMS once for each connection to it (Shervin, 9 December): two accounts, two follows
      await companyLinks(run, site, me, at, id, company);                            // and under the company it imports for
      for (const a of pms.asks) if (creds[a.key] !== undefined) await add(run, site, me.id, INCLUDE, { user_in: a.id, user_out: id, value: creds[a.key] });      // an answer that may be left empty is kept only where it was given
      // a service that takes the key itself on every request gives no token: its key is not kept a second time
      if (!pms.adapter.keyed) await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccesstoken, user_out: id, value: (JSON.stringify({ t: token.token, u: token.until })) });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccount, user_out: id, num: blind, value: (account.id + '\n' + oneLine(account.name, 120)) });
      await setPerms(run, site, me.id, at, id, new Map(), given);
      if (pms.adapter.back) await add(run, site, me.id, INCLUDE, { user_in: at.pmshowfarback, user_out: id, num: days });
      return { id, handle };
    });
    log('[pms] member ' + me.id + ' connected @' + pms.handle + ' as @' + made.handle + ' (user ' + made.id + ') on site ' + site.id + ', for company ' + company.id + ': ' + ([...given].filter(([, v]) => v !== 'none').map(([k, v]) => k + ' ' + v).join(', ') || 'nothing to read yet'));
    // connected is in step (Shervin, 9 December): what it was given to read is brought in at once, and kept up by itself from then on
    let run = null;
    try { const conn = await connById(at, made.id), kinds = conn ? (await lastKinds(at, conn)).kinds : []; if (kinds.length) run = begin(site, me, at, conn, kinds, 0); }
    catch (e) { log('[pms] the first reading of connection ' + made.id + ' did not start: ' + String(e && e.message).slice(0, 160)); }
    { const t = setTimeout(() => { sync().catch(() => {}); }, 2000); if (t.unref) t.unref(); }      // and its app's calls are switched on without waiting for the clock's next look
    return { ok: true, connection: made.handle, name, pms: pms.handle, account: oneLine(account.name, 120), reads: true, site: site.handle, company: company.handle, run: brief(run) };
  }

  // ", on Talk To Genie" when a connection found belongs to another site than the one asked on.
  const onSite = async (had, site) => N(had.site) && N(had.site) !== site.id ? ', on ' + (await siteSaid(N(had.site))).name : '';
  // Connect a PMS this code cannot read from yet: what was typed is kept on a new connection, exactly as it is for one
  // that can, and nothing is sent anywhere. It is not tried with the PMS, so it has no token and no account, and it is
  // not previewed or imported until that PMS's adapter is written; then its credentials are what the adapter uses.
  // The same answers are not kept twice by one member: found by a blind index of them, on the first field's link.
  async function keep(site, me, at, pms, name, creds, company, more = null) {
    if (!within(tries, me.id, 12)) throw new Say(Sx('SayThatIsALotOfTriesInOneHourTryAgainALittleLat1ixg', "That is a lot of tries in one hour. Try again a little later"));
    // (the index sits on the first answer given: where every answer may be left empty, that need not be the first one asked)
    const k = await keys(), first = pms.asks.find(a => creds[a.key] !== undefined) || null, blind = first ? sitekey.blind(k, first.id, pms.id + ':' + pms.asks.map(a => creds[a.key] ?? '').join('\n')) : null;
    const made = await write(async run => {
      // with nothing typed there is nothing to tell two requests apart: a member asks for an app once that way
      const [had] = first ? await run(`SELECT c.handle, (SELECT bc.domain FROM mench.chains bc WHERE bc.id = c.id) AS site FROM mench.links a JOIN mench.users c ON c.id = a.user_out AND c.creator = $3
        WHERE a.user_in = $1 AND a.num = $2 AND a.type = $4 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $5 AND l.user_out = c.id AND l.type = $4 AND ${LIVE('l')}) LIMIT 1`, [first.id, blind, me.id, INCLUDE, at.pmsconnections])
        : await run(`SELECT c.handle, (SELECT bc.domain FROM mench.chains bc WHERE bc.id = c.id) AS site FROM mench.links p JOIN mench.users c ON c.id = p.user_out AND c.creator = $2
        WHERE p.user_in = $1 AND p.type = $3 AND ${LIVE('p')} AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $4 AND l.user_out = c.id AND l.type = $3 AND ${LIVE('l')})
          AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.user_in = ANY($5::bigint[]) AND a.user_out = c.id AND a.type = $3 AND ${LIVE('a')}) LIMIT 1`, [pms.id, me.id, INCLUDE, at.pmsconnections, pms.asks.map(a => a.id)]);
      if (had && (!first || pms.asks.every(x => x.optional))) throw new Say(Sx('SayYouHaveAlreadyAskedForAs9npj', "You have already asked for {}, as @{}", pms.name, '' + had.handle + (await onSite(had, site))));
      // (an app signed in to at its maker may open several accounts with one client ID and secret, a mailbox each: there, the account the sign-in opens is what must not be connected twice, and oauthBack looks at that)
      if (had && !(pms.adapter && pms.adapter.signin)) throw new Say(Sx('SayTheseCredentialsAreAlreadyConnectedAs3j3q', "These {} credentials are already connected, as @{}", pms.name, '' + had.handle + (await onSite(had, site))));
      const handle = await freeHandle(run, name), cover = /^https?:/i.test(pms.cover) || !pms.cover ? 'far fa-plug' : pms.cover;
      const id = await add(run, site, me.id, USER, { value: '@' + handle + '\n' + cover + '\n' + name + '\nA ' + pms.name + ' account connected to Mench. What it imports is written as this user.' });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsconnections, user_out: id });
      await add(run, site, me.id, INCLUDE, { user_in: pms.id, user_out: id });
      await add(run, site, me.id, INCLUDE, { user_in: site.id, user_out: id });      // under the site it was made on, as a member who signs up there is: the site it will import for
      await add(run, site, me.id, FOLLOW, { user_in: pms.id, user_out: me.id });                // the member follows the PMS once for each connection to it (Shervin, 9 December): two accounts, two follows
      await companyLinks(run, site, me, at, id, company);                            // and under the company it imports for
      for (const a of pms.asks) if (creds[a.key] !== undefined) await add(run, site, me.id, INCLUDE, { user_in: a.id, user_out: id, num: a === first ? blind : null, value: creds[a.key] });
      if (more) await more(run, id);
      return { id, handle };
    });
    log('[pms] member ' + me.id + ' connected @' + pms.handle + ' as @' + made.handle + ' (user ' + made.id + '): ' + Object.keys(creds).length + ' answers kept, ' + (more ? 'to be signed in to at its maker' : 'not tried with the PMS (no adapter for it yet)') + ', on site ' + site.id + ', for company ' + company.id);
    return { ok: true, connection: made.handle, name, pms: pms.handle, account: '', reads: false, site: site.handle, company: company.handle, ...(more ? { id: made.id } : {}) };
  }

  // The first request for an app that is not built yet (Shervin, 11 December, 5:55 pm: "Once the first person initiates,
  // we get a new task created for the admin of the platforms ... for that day, the same day, so that they can review that
  // request and authorize the development of that new app or connector by Claude"). The task is the requester's own
  // post, private to them and to the site's administrators, given to each administrator and due the day it was asked.
  // It names the app, the connection and its company, and what the member said they need; never a key. The app is then
  // placed under @ConnectorRequests with the task's hashtag, which is how the next request knows it is not the first.
  // A task that could not be written leaves no mark, so the next request writes it.
  const reviewing = new Set();
  const dayFor = said => { const t = new Date(now()), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(said || '')), d = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
    return m && Math.abs(d - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) <= 86400000 ? m[0] : t.toISOString().slice(0, 10); };      // the member's own day, where the page said it and it is a day near the server's
  // (12 December, 4:28 pm: "send me an instant email ... add it as a task, and assign it to me directly so I can go in my
  // task, review your request, and then the two choices are: Yes, approve; No, decline ... It's a task that's also a form
  // that has two choices, and it also gets emailed to me." The task carries the two choices, as a poll carries its
  // options; each administrator is emailed as it is written (`tell.requested`, the server's); being given the task is
  // their notification. What they choose is read by decide(), below.)
  const CHOICES = ['Yes, approve', 'No, decline'];
  async function review(site, me, at, pms, kept, company, creds, body) {
    if (!task || !at.connectorrequests || pms.asked || reviewing.has(pms.id)) return {};
    reviewing.add(pms.id);
    try {
      if ((await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [at.connectorrequests, pms.id, INCLUDE])).length) return {};
      const people = admins.size ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[]) ORDER BY id`, [[...admins]]) : [];
      if (!people.length) return {};
      const [list] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [at.connectorrequests]);
      // what they said they need, as plain words: a name or a hashtag in it is not made a reference of the task
      const scope = pms.asks.find(a => a.born === 'connectorrequestscope'), need = scope ? oneLine(String(creds[scope.key] || '').replace(/(^|[^A-Za-z0-9])[@#;:_]+(?=[A-Za-z0-9])/g, '$1'), 400) : '';
      // what they entered, by the name of each question and never by what was answered: a key stays a private value
      const gave = pms.asks.filter(a => a !== scope && creds[a.key] !== undefined && String(creds[a.key]).trim()).map(a => a.name), left = pms.asks.filter(a => a !== scope && !(creds[a.key] !== undefined && String(creds[a.key]).trim())).map(a => a.name);
      const text = ['Approve the connector for ' + pms.name + '?', '',
        '@' + me.handle + ' asked for @' + pms.handle + ' as @' + kept.connection + ', for @' + company.handle + '. It is the first request for ' + pms.name + ', and nothing is read from it yet.',
        ...(need ? ['What they need: ' + need] : []),
        gave.length ? 'What they entered: ' + gave.join(', ') + ' (kept as private values on the connection).' : 'They entered nothing to connect with yet.',
        ...(left.length ? ['Left empty: ' + left.join(', ') + '.'] : []),
        'Choose Yes to have its connector built, so that this connection and the next ones start working. Choose No to decline it.', '',
        '@' + list.handle, ...people.map(p => '_@' + p.handle), '@DueDate ' + dayFor(body.day)].join('\n');
      const done = await task(site, me, { text, private: true }, { options: CHOICES });
      // a request made again after one was declined starts over: the app is no longer among the declined
      await write(async run => {
        await add(run, site, me.id, INCLUDE, { user_in: at.connectorrequests, user_out: pms.id, value: '#' + done.hashtag });
        if (at.connectordeclined) for (const l of await run(`SELECT id FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')}`, [at.connectordeclined, pms.id, INCLUDE])) await add(run, site, me.id, VOID, { voids: N(l.id) });
      });
      log('[pms] the first request for @' + pms.handle + ': task #' + done.hashtag + ' given to ' + people.map(p => '@' + p.handle).join(', ') + ', with the choice to approve or decline');
      moved();
      if (tell && tell.requested) tell.requested(site, { app: { handle: pms.handle, name: pms.name, about: pms.about || '' }, by: { id: me.id, handle: me.handle }, connection: kept.connection, project: company.handle, need, gave, left, task: done.hashtag, admins: people.map(p => ({ id: N(p.id), handle: p.handle, name: p.name })) })
        .catch(e => log('[pms] the administrators were not emailed the request for @' + pms.handle + ': ' + String(e && e.message).slice(0, 200)));
      return { first: true, task: done.hashtag };
    } catch (e) { log('[pms] the task that reviews the first request for @' + pms.handle + ' was not written: ' + String(e && e.message).slice(0, 200)); return {}; }
    finally { reviewing.delete(pms.id); }
  }
  // What an administrator chose in such a task: asked after every choice an administrator makes anywhere (the server's
  // /api/step), so it answers null at once for a post that reviews no request. Yes places the app under
  // @ConnectorApproved; No places it under @ConnectorDeclined and takes its request back, so the next request for it is
  // reviewed anew. A choice changed is followed: the other placement is voided. Written as the administrator who chose.
  async function decide(site, me, post) {
    const at = await ids(), tagOf = String(post || '').replace(/^#/, '');
    if (!me || !admins.has(N(me.id)) || !at.connectorrequests || !at.connectorapproved || !at.connectordeclined || !tagOf) return null;
    const find = async list => (await q(`SELECT l.id, l.user_out AS app, l.creator FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} AND lower(l.value) = lower($3) ORDER BY l.id DESC LIMIT 1`, [list, INCLUDE, '#' + tagOf]))[0];
    const req = await find(at.connectorrequests), was = req ? null : (await find(at.connectordeclined)) || null;
    if (!req && !was) return null;
    const appId = N((req || was).app);
    // the choice as it stands: the option this administrator picked, the first of the task's two being Yes
    const [p] = await q(`SELECT id, hashtag, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tagOf]);
    if (!p) return null;
    const options = await q(`SELECT o.id, o.body FROM mench.links n JOIN mench.posts o ON o.id = n.post_out WHERE n.post_in = $1 AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('n')}`, [p.id, NEXT]);
    const [pick] = await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND post_out = ANY($4::bigint[]) ORDER BY id DESC LIMIT 1`, [CHOOSE, me.id, p.id, options.map(o => N(o.id))]);
    if (!pick) return null;
    const said = String((options.find(o => String(o.id) === String(pick.post_out)) || {}).body || '').split('\n')[0].trim().toLowerCase();
    const yes = said === CHOICES[0].toLowerCase() ? true : said === CHOICES[1].toLowerCase() ? false : String(options[0] && options[0].id) === String(pick.post_out);      // by its words, or by its place: Yes is the first
    const [app] = await q(`SELECT ${WORD('u')} FROM mench.users u WHERE u.id = $1`, [appId]);
    if (!app) return null;
    let wrote = false;
    await write(async run => {
      const live = async list => run(`SELECT id FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')}`, [list, appId, INCLUDE]);
      const [ok, no, asked] = [await live(at.connectorapproved), await live(at.connectordeclined), await live(at.connectorrequests)];
      if (yes) {
        for (const l of no) { await add(run, site, me.id, VOID, { voids: N(l.id) }); wrote = true; }
        if (!asked.length) { await add(run, site, me.id, INCLUDE, { user_in: at.connectorrequests, user_out: appId, value: '#' + p.hashtag }); wrote = true; }      // declined before, approved now: it is asked for again
        if (!ok.length) { await add(run, site, me.id, INCLUDE, { user_in: at.connectorapproved, user_out: appId, value: '#' + p.hashtag }); wrote = true; }
      } else {
        for (const l of [...ok, ...asked]) { await add(run, site, me.id, VOID, { voids: N(l.id) }); wrote = true; }
        if (!no.length) { await add(run, site, me.id, INCLUDE, { user_in: at.connectordeclined, user_out: appId, value: '#' + p.hashtag }); wrote = true; }
      }
    });
    if (!wrote) return null;
    changed(); moved();
    // who asked, and through which connections: each is told, and their connection says what was decided
    const conns = at.pmsconnections ? await q(`SELECT c.id, c.handle, c.creator, m.handle AS by FROM mench.links a JOIN mench.users c ON c.id = a.user_out JOIN mench.users m ON m.id = c.creator
      WHERE a.user_in = $1 AND a.type = $2 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $3 AND l.user_out = c.id AND l.type = $2 AND ${LIVE('l')}) ORDER BY c.id`, [appId, INCLUDE, at.pmsconnections]) : [];
    const out = { app: { handle: app.handle, name: app.name || app.handle }, decision: yes ? 'approved' : 'declined', by: { id: N(me.id), handle: me.handle }, task: p.hashtag, asked: conns.map(c => ({ id: N(c.creator), handle: c.by, connection: c.handle })) };
    log('[pms] the request for @' + app.handle + ' was ' + out.decision + ' by @' + me.handle + ' in task #' + p.hashtag + (yes ? ': its connector is to be built' : '') + (conns.length ? ' (asked for as ' + conns.map(c => '@' + c.handle).join(', ') + ')' : ''));
    if (tell && tell.decided) tell.decided(site, out).catch(e => log('[pms] the decision on @' + app.handle + ' was not told to who asked: ' + String(e && e.message).slice(0, 200)));
    return out;
  }

  /* ---------- an app the member signs in to at its maker: a mailbox at Google (Shervin, 9 December) ---------- */
  // Its client ID and secret are typed and kept as any app's answers are; then the member is sent to its maker to sign
  // in, and comes back with a code that is exchanged for a token to read with and one to renew it with. Nothing of the
  // account's own password is ever seen. A mailbox also asks how far back to go: a day, a week or a month.
  const BACK = () => Sx('SaySayHowFarBackToGo1Day1WeekOr1Month12dc', "Say how far back to go: 1 day, 1 week or 1 month");
  // One return address for every site (Shervin, 10 December): an app's maker is given this server's own address,
  // whichever site the member started on, so one application at the maker serves them all. The site they started on is
  // carried in the signed state, and the server sends them on to it (server.js), where they are signed in.
  const returnTo = () => String(hookBase).replace(/\/+$/, '') + '/api/pms/oauth';
  const startedAt = async state => { const st = await stateOf(await ids(), state); return st && /^https?:\/\/[a-z0-9.:-]{1,80}$/.test(String(st.o || '')) ? String(st.o) : ''; };
  // what the member carries to the maker and back: which connection and who, signed, good for a quarter of an hour
  const stateFor = async (at, connId, me, origin) => { const body = Buffer.from(JSON.stringify({ c: N(connId), m: me.id, t: now(), o: String(origin || '') })).toString('base64url'); return body + '.' + sitekey.blind(await keys(), at.pmsconnections, 'oauth:' + body); };
  const stateOf = async (at, state) => { const [body, sig] = String(state || '').split('.'); if (!body || !sig || sig !== String(sitekey.blind(await keys(), at.pmsconnections, 'oauth:' + body))) return null; try { const j = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); return j && N(j.c) && N(j.m) && now() - N(j.t) < 900000 ? j : null; } catch (e) { return null; } };
  const credsOf = async conn => { const creds = {}; for (const a of conn.pms.asks) { const v = await openOf(q, conn, a.id); if (!v) { if (a.optional) continue; throw new Say(Sx('SayThisConnectionsCredentialsCanNoLongerBeOpene3v57', "This connection's credentials can no longer be opened. Remove it and connect again")); } creds[a.key] = v.text; } return creds; };
  async function signinStart(site, me, at, pms, name, creds, company, body, want = new Map()) {
    const wrong = pms.adapter.looksRight(creds);
    if (wrong) throw new Say(wrong);
    const days = N(body.back);
    if (pms.adapter.back && (!pms.adapter.back.includes(days) || !at.pmshowfarback)) throw new Say(BACK());
    const made = await keep(site, me, at, pms, name, creds, company, async (run, id) => { if (pms.adapter.back) await add(run, site, me.id, INCLUDE, { user_in: at.pmshowfarback, user_out: id, num: days }); await setPerms(run, site, me.id, at, id, new Map(), want); });
    const { id, ...said } = made;
    return { ...said, reads: true, signin: pms.adapter.signin.url(creds, returnTo(body.origin), await stateFor(at, id, me, body.origin)) };
  }
  // The same for a connection that was made and never signed in to, or whose sign-in its maker stopped taking.
  async function signin(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayAMailboxIsSignedInToByAMemberSignedInOnTheSi88y5', "A mailbox is signed in to by a member signed in on the site"));
    if (!conn.pms || !conn.pms.adapter || !conn.pms.adapter.signin) throw new Say(Sx('SayThisConnectionIsNotOneThatIsSignedInTo', "This connection is not one that is signed in to"));
    const was = await openOf(q, conn, at.pmsaccount);      // signed in before: its maker is told which account, so that one is offered
    return { ok: true, connection: conn.handle, signin: conn.pms.adapter.signin.url(await credsOf(conn), returnTo(body.origin), await stateFor(at, conn.id, me, body.origin), was ? was.text.split('\n')[0] : '') };
  }
  // The member is back from the maker. Gives which connection to show them; what came of it is kept for half a minute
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
    const at = await ids(), back = (ok, say, handle = '') => { if (me && me.id) { if (cameBack.size > 5000) cameBack.clear(); cameBack.set(me.id, { ok, say: String(say), connection: handle, at: now() }); } return { ok, say, connection: handle }; };
    const st = await stateOf(at, query.state);
    if (!st) return back(false, Sx('SayThatSignInCouldNotBeFollowedBackToAConnectio292b', "That sign-in could not be followed back to a connection, or took more than a quarter of an hour. Start it again from the connection"));
    if (!me || me.id !== N(st.m) || me.viaKey) return back(false, Sx('SaySignInToMenchAsTheMemberWhoMadeTheConnection55lw', "Sign in to Mench as the member who made the connection, then start the sign-in again"));
    const conn = await connById(at, st.c);
    if (!conn || conn.creator !== me.id || !conn.pms || !conn.pms.adapter || !conn.pms.adapter.signin) return back(false, Sx('SayThatConnectionIsNoLongerThere', "That connection is no longer there"));
    if (query.error || !query.code) return back(false, Sx('SayTheSignInWasNotFinishedAtTheConnectionIsKept9erl', "The sign-in was not finished at {}. The connection is kept: sign in from its line when you are ready", conn.pms.name), conn.handle);
    const own = { id: conn.site }, adapter = conn.pms.adapter;
    let got, account;
    try { got = await adapter.signin.exchange(await credsOf(conn), String(query.code).slice(0, 2000), returnTo(st.o)); account = await adapter.account(adapter.open({ lane: 'connect:' + me.id + ':' + now(), token: got.token })); }
    catch (e) { if (e instanceof PmsError || e instanceof Say) return back(false, e.message, conn.handle); throw e; }
    // signed in again: it has to be the account this connection was made for, or two mailboxes would be written as one
    const was = await openOf(q, conn, at.pmsaccount), wasId = was ? was.text.split('\n')[0] : '';
    if (wasId && wasId !== account.id) return back(false, Sx('SayThisConnectionReadsAndTheSignInWasToSignInAs1nve', "This connection reads {}, and the sign-in was to {}. Sign in as {}, or connect the other one as a connection of its own", wasId, oneLine(account.name, 120), wasId), conn.handle);
    const had = await openOf(q, conn, at.pmsaccesstoken);
    let kept = null; try { kept = had ? JSON.parse(had.text) : null; } catch (e) { kept = null; }
    const refresh = got.refresh || (kept && kept.r) || '';
    // (an app whose token does not run out gives none to renew it with: `lasts` says its sign-in is kept as it is, for as long as its maker takes it)
    if (!refresh && !adapter.signin.lasts) return back(false, Sx('SayGaveNoWayToKeepReadingAfterThisSignInInYourG9b4m', "{} gave no way to keep reading after this sign-in. In your Google account, take this application's access away, then sign in again", conn.pms.name), conn.handle);
    const k = await keys(), blind = sitekey.blind(k, at.pmsaccount, conn.pms.id + ':' + account.id);
    try {
      await write(async run => {
        // one account, one connection for a member: found by the blind index, among the connections still on the list
        const [dup] = await run(`SELECT c.handle FROM mench.links a JOIN mench.users c ON c.id = a.user_out AND c.creator = $3 WHERE a.user_in = $1 AND a.num = $2 AND a.type = $4 AND a.user_out <> $6 AND ${LIVE('a')}
          AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $5 AND l.user_out = c.id AND l.type = $4 AND ${LIVE('l')}) LIMIT 1`, [at.pmsaccount, blind, me.id, INCLUDE, at.pmsconnections, conn.id]);
        if (dup) throw new Say(Sx('SayThisAccountIsAlreadyConnectedAs31k8', "This {} account is already connected, as @{}", conn.pms.name, dup.handle));
        for (const l of await run(`SELECT id FROM mench.links WHERE user_in = ANY($1::bigint[]) AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} ORDER BY id`, [[at.pmsaccesstoken, at.pmsaccount], conn.id, INCLUDE])) await add(run, own, me.id, VOID, { voids: N(l.id) });
        await add(run, own, me.id, INCLUDE, { user_in: at.pmsaccesstoken, user_out: conn.id, value: (JSON.stringify({ t: got.token, u: got.until, r: refresh })) });
        await add(run, own, me.id, INCLUDE, { user_in: at.pmsaccount, user_out: conn.id, num: blind, value: (account.id + '\n' + oneLine(account.name, 120)) });
        // new mail comes by itself from now on: asked for once a minute. Switched off and on again from the connection's line
        if (adapter.poll && at.pmswebhook && !(await run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} LIMIT 1`, [at.pmswebhook, conn.id, INCLUDE])).length)
          await add(run, own, me.id, INCLUDE, { user_in: at.pmswebhook, user_out: conn.id, value: (JSON.stringify({ poll: true })) });
      });
    } catch (e) { if (e instanceof Say) return back(false, e.message, conn.handle); throw e; }
    accounts.delete(conn.id); moved();
    log('[pms] member ' + me.id + ' signed connection ' + conn.id + ' in at @' + conn.pms.handle);
    // and what it holds since the day the member chose is brought in at once: that is what connecting a mailbox asks for
    const had$ = runs.get(conn.id);
    if (conn.company && !(had$ && had$.state === 'running')) {
      const { kinds } = await lastKinds(at, conn);      // what its member gave it to read
      if (kinds.length) begin(own, me, at, conn, kinds, 0);
    }
    // (a mailbox is told of its mail; any other app signed in to at its maker, of what it holds)
    return back(true, adapter.poll ? Sx('SayIsConnectedItsMailIsBeingBroughtInAndNewMail18be', "{} is connected. Its mail is being brought in, and new mail will follow by itself", oneLine(account.name, 120))
      : Sx('SayIsConnectedWhatItHoldsIsBeingBroughtInAndItS5ym6', "{} is connected. What it holds is being brought in, and it stays in step by itself", oneLine(account.name, 120)), conn.handle);
  }
  // How far back a connection reads from: the moment its member said, less that many days. 0 where none was said.
  const backOf = async (at, conn) => { const [l] = at.pmshowfarback ? await q(`SELECT l.num, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id DESC LIMIT 1`, [at.pmshowfarback, conn.id, INCLUDE]) : []; return l && N(l.num) > 0 ? new Date(l.time).getTime() - N(l.num) * 86400000 : 0; };

  // One of the member's own connections, by its handle, with its PMS. Refused for anyone else.
  // Its member reaches it from any site. `own` is the site it belongs to: whatever is written for it is written there.
  async function mine(me, handle) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    const all = await pmss(at), want = String(handle || '').replace(/^@/, '').toLowerCase(), conn = (await connectionsOf(me, at, all)).find(c => c.handle.toLowerCase() === want);
    if (!conn) throw new Say(Sx('SayThatIsNotOneOfYourConnections', "That is not one of your connections"));
    return { at, conn, own: { id: conn.site } };
  }

  // What a connection's listings say of licensing, read straight from its PMS and answered to the member who asks, an
  // administrator signed in on the site (Shervin, 14 December 2026, 12:50 am: "check if the PMS Guesty offers any license data
  // for each listing, and if it does, what exactly does it offer"). Every listing in full, every path whose name speaks of a
  // license, a permit, a regulation, a registration or compliance, with its value, and how many listings hold each. Nothing is
  // written or logged. A list of objects that name their channel (integrations: airbnb2, bookingCom...) is shown by it.
  const LICENSE_WORDS = /licen[cs]|permit|regulat|registr|complian|legal/i;
  async function licenseFields(site, me, handle, most = 400) {
    if (!me || !me.admin || me.viaKey) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    const { at, conn } = await mine(me, handle);
    const c = await clientOf(site, me, at, conn), paths = new Map(), rows = [];
    const keyOf = k => /^[0-9a-f]{24}$/i.test(k) ? '{id}' : /^\d+$/.test(k) ? '{n}' : String(k).slice(0, 60);
    const walk = (v, path, hits, depth) => {
      if (v === null || v === undefined || depth > 7) return;
      if (Array.isArray(v)) { v.slice(0, 40).forEach(x => walk(x, path + '[' + (x && typeof x === 'object' && typeof x.platform === 'string' ? x.platform : '') + ']', hits, depth + 1)); return; }
      if (typeof v !== 'object') return;
      for (const [k, x] of Object.entries(v)) {
        const p = path ? path + '.' + keyOf(k) : keyOf(k);
        if (LICENSE_WORDS.test(k)) { hits.push({ path: p, value: x === null || x === undefined ? null : typeof x === 'object' ? JSON.stringify(x).slice(0, 1500) : String(x).slice(0, 500) }); continue; }
        walk(x, p, hits, depth + 1);
      }
    };
    let n = 0;
    for await (const page of c.pages('/listings', {}, { size: 100, most })) for (const l of page.rows) {
      n++; const hits = []; walk(l, '', hits, 0);
      for (const h of hits) paths.set(h.path, (paths.get(h.path) || 0) + (h.value === null || h.value === '' || h.value === '[]' || h.value === '{}' ? 0 : 1));
      if (hits.length) rows.push({ id: l._id, nickname: l.nickname || l.title || '', active: l.active, listed: l.isListed, hits });
    }
    return { ok: true, connection: conn.handle, read: n, paths: [...paths].map(([path, filled]) => ({ path, filled })).sort((a, b) => b.filled - a.filled || a.path.localeCompare(b.path)), rows };
  }

  // The connection's token: the one kept on the ledger while it lasts, otherwise a new one for its credentials,
  // kept in the old one's place. `renew` is the same without looking at what is kept, for a token the PMS stopped taking.
  const asking = new Map();                                   // one request for a token at a time for a connection: a pair has few a day
  async function tokenOf(site, me, at, conn, fresh = false) {
    if (asking.has(conn.id)) return asking.get(conn.id);
    const work = (async () => {
      if (conn.pms.adapter.keyed) {                            // the key itself is what the service takes: read from where it is kept each time, and kept nowhere else
        const creds = {};
        for (const a of conn.pms.asks) { const v = await openOf(q, conn, a.id); if (!v) { if (a.optional) continue; throw new Say(Sx('SayThisConnectionsCredentialsCanNoLongerBeOpene3v57', "This connection's credentials can no longer be opened. Remove it and connect again")); } creds[a.key] = v.text; }
        return (await conn.pms.adapter.issue(creds)).token;
      }
      const kept = await openOf(q, conn, at.pmsaccesstoken);
      let had = null; try { had = kept ? JSON.parse(kept.text) : null; } catch (e) { had = null; }
      if (!fresh && had && had.t && N(had.u) > now()) return String(had.t);
      const creds = {};
      for (const a of conn.pms.asks) { const v = await openOf(q, conn, a.id); if (!v) { if (a.optional) continue; throw new Say(Sx('SayThisConnectionsCredentialsCanNoLongerBeOpene3v57', "This connection's credentials can no longer be opened. Remove it and connect again")); } creds[a.key] = v.text; }
      let got; try { got = await conn.pms.adapter.issue(creds, had); } catch (e) { if (e instanceof PmsError) throw new Say(e.message); throw e; }
      const renews = got.refresh || (had && had.r) || '';      // a sign-in at the app's maker is renewed with a token of its own, kept beside the one that reads
      await write(async run => {
        for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} ORDER BY id`, [at.pmsaccesstoken, conn.id, INCLUDE])) await add(run, site, me.id, VOID, { voids: N(l.id) });
        await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccesstoken, user_out: conn.id, value: (JSON.stringify({ t: got.token, u: got.until, ...(renews ? { r: renews } : {}) })) });
      });
      log('[pms] a new token for connection ' + conn.id);
      return got.token;
    })();
    asking.set(conn.id, work);
    try { return await work; } finally { asking.delete(conn.id); }
  }
  // A way to ask the connection's PMS: its own lane (one for the account, whoever runs it), its kept token, renewed once if refused.
  async function clientOf(site, me, at, conn) {
    if (!conn.pms || !conn.pms.adapter) throw new Say(Sx('SayCannotBeAskedYet13k0', "@{} cannot be asked yet", (conn.pms ? conn.pms.handle : conn.handle)));
    const token = await tokenOf(site, me, at, conn), acct = await openOf(q, conn, at.pmsaccount);
    return conn.pms.adapter.open({ lane: conn.pms.id + ':' + (acct ? acct.text.split('\n')[0] : conn.id), token, renew: () => tokenOf(site, me, at, conn, true) });
  }

  // Remove a connection: off the lists, its credentials and token voided. What it imported stays, and so does the user
  // that wrote it. Asked once more before it is done, as every removal is.
  async function remove(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(r.what === 'import' ? Sx('SayStopItsImportFirst', "Stop its import first") : Sx('SayWaitForItsPreviewToFinishFirst', "Wait for its preview to finish first"));
    if (body.confirmed !== true) throw new Say(Sx('SayRemovingAConnectionHasToBeConfirmed', "Removing a connection has to be confirmed"));
    if (conn.pms && conn.pms.adapter && conn.pms.adapter.hooks && !me.viaKey) await live(site, me, { connection: conn.handle, on: false }).catch(e => log('[pms] the calls of connection ' + conn.id + ' were not switched off at its app: ' + String(e && e.message).slice(0, 120)));
    const places = [...optionsOf(at).keys(), ...(at.pmswebhook ? [at.pmswebhook] : []), ...(at.pmslines ? [at.pmslines] : []), at.pmsaccesstoken, at.pmsconnections, conn.site, ...(at.pmscompanyof ? [at.pmscompanyof] : []), ...(conn.company ? [conn.company] : []), ...(conn.pms ? [conn.pms.id] : []), me.id];      // what it brought in stays under its site and its company; the connection itself leaves them
    const voided = await write(async run => {
      // its place on the two lists and under its site, its token, and whatever it holds under a field @PMSCredentials lists
      const links = await run(`SELECT l.id FROM mench.links l WHERE l.user_out = $1 AND l.type = $3 AND ${LIVE('l')} AND (l.user_in = ANY($2::bigint[])
        OR EXISTS (SELECT 1 FROM mench.links s WHERE s.user_in = $4 AND s.user_out = l.user_in AND s.type = $3 AND ${LIVE('s')})) ORDER BY l.id`, [conn.id, places, INCLUDE, at.pmscredentials || 0]);
      for (const l of links) await add(run, own, me.id, VOID, { voids: N(l.id) });
      // and one of the member's follows of the PMS: the newest, one for each connection
      const [f] = conn.pms ? await run(`SELECT l.id FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.creator = $2 AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id DESC LIMIT 1`, [conn.pms.id, me.id, FOLLOW]) : [];
      if (f) await add(run, own, me.id, VOID, { voids: N(f.id) });
      return links.length;
    });
    runs.delete(conn.id);
    log('[pms] member ' + me.id + ' removed connection @' + conn.handle + ' (user ' + conn.id + '): ' + voided + ' links voided, what it imported stays');
    return { ok: true, removed: conn.handle, voided };
  }

  /* ---------- the preview ---------- */
  const brief = r => r ? { what: r.what, how: r.how || undefined, state: r.state, started: r.started, finished: r.finished || null, done: r.kinds.filter(k => k.state !== 'waiting' && k.state !== 'reading').length, of: r.kinds.length, requests: r.requests, chains: r.chains || 0,
    stopping: !!r.stop && r.state === 'running' || undefined, again: r.again || undefined, error: r.error || '' } : null;
  const NOT = { refused: () => Sx('SayNotOfferedToThisAccount', "Not offered to this account"), missing: () => Sx('SayThisAccountHasNoSuchList', "This account has no such list"), busy: () => Sx('SayThePMSKeptRefusingForBeingAskedTooOften7l5h', "The PMS kept refusing for being asked too often"), network: () => Sx('SayThePMSDidNotAnswer22qm', "The PMS did not answer"), pair: () => Sx('SayThePMSNoLongerAcceptsThisConnection51u8', "The PMS no longer accepts this connection") };      // each read when it is said, so it follows the ledger
  // what an import creates is placed under its connection alone (Shervin, 9 December, 2:44 am); the connection is under its site, its company and its member
  const holdersOf = conn => [conn.id];
  const NEEDS = () => Sx('SayChooseTheTeamThisConnectionImportsForFirst', "Choose the team this connection imports for first");
  async function preview(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its credentials are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This connection's PMS cannot be asked yet"));
    if (!conn.company) throw new Say(NEEDS());
    const had = runs.get(conn.id);
    if (had && had.state === 'running') { if (had.what === 'import') throw new Say(Sx('SayAnImportIsUnderWayAPreviewCanFollowIt1c0q', "An import is under way. A preview can follow it")); return { ok: true, connection: conn.handle, run: brief(had) }; }
    if (!within(looks, me.id, 8)) throw new Say(Sx('SayThatIsALotOfPreviewsInOneHourTryAgainALittle5dev', "That is a lot of previews in one hour. Try again a little later"));
    // the kinds, as the ledger names them: the users under @PMSObjects that the adapter knows how to read, in the adapter's order
    const named = await kindsNamed(at), ready = (await engine.ids()).ready;
    const chosen = Array.isArray(body.kinds) ? new Set(body.kinds.slice(0, 60).map(h => String(h).replace(/^@/, '').toLowerCase())) : null;
    // a kind can be imported when the adapter gives it a shape and the ledger holds the model it is written into
    const kinds = conn.pms.adapter.kinds.map(k => { const u = named.find(x => x.born === k.born.toLowerCase()); return { read: k.read, shape: k.shape, born: k.born, ...(u ? word(u) : { handle: k.born, name: k.born, cover: '', about: '' }), state: 'waiting', total: null, exact: true, sampled: 0, note: '', fields: [],
      can: !!(ready && k.shape && k.pull && M.KINDS[k.born]), have: 0, est: null, required: (M.KINDS[k.born] || {}).as === 'self' || undefined }; })
      // the kinds the member chose before the preview (Shervin, 8 December, 11:06 pm); the account itself is always read. None given: every kind
      .filter(k => !chosen || k.required || chosen.has(k.handle.toLowerCase()));
    if (chosen && !kinds.some(k => !k.required)) throw new Say(Sx('SayTickAtLeastOneThingToPreview', "Tick at least one thing to preview"));
    const run = { what: 'preview', state: 'running', started: new Date(now()).toISOString(), finished: null, by: me.id, connection: conn.handle, requests: 0, limited: 0, error: '', kinds };
    runs.set(conn.id, run);
    (async () => {
      try {
        const client = await clientOf(own, me, at, conn), spent = client.spent(), account = await conn.pms.adapter.account(client), have = await engine.totals(conn.id).catch(() => ({ kinds: {} }));
        // what this connection brought in that it does not hold yet itself: the next run places those under it, one link each
        const holders = holdersOf(conn), late = await engine.unplaced(conn.id, holders).catch(() => ({})), who = await usersSaid(holders);
        run.holders = holders.map(h => ({ ...(who.get(h) || { handle: '', name: '', cover: '' }), as: 'connection' }));
        // what an earlier connection to this same account brought in is taken up, not written again: its objects are not new users
        const elder = {}; for (const id of await kinOf(me, at, conn).catch(() => [])) { const t = await engine.totals(id).catch(() => ({ kinds: {} })); for (const [b, n] of Object.entries(t.kinds)) elder[b] = Math.max(elder[b] || 0, N(n) || 0); }
        for (const k of kinds) {
          k.state = 'reading';
          try {
            const got = await k.read(client, { account, since: await backOf(at, conn) });
            Object.assign(k, { state: 'read', total: N(got.total) || 0, exact: got.exact !== false, sampled: (got.sample || []).length, note: got.note || '', fields: coverage(got.sample) });
            // a pricing tool makes no user: what it would write is links on the listings a PMS connection of its company brought in. How many of
            // its listings are among those is counted here, and the ones that are not are named, since they will be left out
            if (k.can && conn.pms.adapter.adopts) {
              const recs = (got.weigh || got.sample || []).map(raw => { try { return k.shape(raw, { account }); } catch (e) { return null; } }).filter(Boolean), from = await sourcesOf(at, await pmss(at), conn), fit = await engine.fits(from, k.born, recs);
              const w = recs.filter((rec, i) => fit.met[i]).map(rec => engine.weigh(k.born, rec)), per = w.length ? w.reduce((n, x) => n + (x.links || 0), 0) / w.length : 0;      // what the ones that are met would write: the rest write nothing
              k.have = N(have.kinds[k.born]) || 0;
              // the links that place a listing under a holder of the run that the member's connections have not placed it under yet
              const mineAll = [conn.id, ...(await connectionsOf(me, at, await pmss(at))).map(x => x.id)], objs = [...new Set(fit.objects)];
              const under = objs.length ? await q(`SELECT l.user_in AS h, count(DISTINCT l.user_out) AS n FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.user_out = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = $4 AND ${LIVE('l')} GROUP BY 1`, [holders, objs, mineAll, INCLUDE]) : [];
              const held = holders.map(h => Math.max(0, objs.length - (N((under.find(r => N(r.h) === h) || {}).n) || 0)));
              k.est = { users: 0, posts: 0, links: Math.round(per * Math.max(0, fit.matched - k.have)) + held.reduce((a, b) => a + b, 0), held };
              k.matched = fit.matched; k.left = fit.missing.length; k.missing = fit.missing.slice(0, 60);
              const through = from.filter(x => fit.through[x.id]).map(x => '@' + x.handle);
              k.note = !from.length ? Sx('SayNoPMSConnectionOfThisTeamCanBeMatchedYetImpo3cdo', "No PMS connection of this team can be matched yet: import its PMS first, then preview again")
                : (!fit.matched ? Sx('SayNoneOfTheIsAListingAlreadyOnTheLedger9jg7', "None of the {} is a listing already on the ledger", k.total)
                  : fit.matched === 1 ? Sx('Say1OfIsAListingAlreadyOnTheLedgerThrough8np5', "1 of {} is a listing already on the ledger, through {}", k.total, through.join(', '))
                  : Sx('SayOfAreListingsAlreadyOnTheLedgerThrough7mjb', "{} of {} are listings already on the ledger, through {}", fit.matched, k.total, through.join(', ')))
                  + (k.left === 1 ? '; ' + Sx('Say1IsNotAndIsLeftOut77u6', "1 is not, and is left out") : k.left ? '; ' + Sx('SayAreNotAndAreLeftOut0mmn', "{} are not, and are left out", k.left) : '');
            }
            // about what bringing this kind in would write: what the ones read come to, each weighed as the import writes it, for as many as are not there yet
            else if (k.can) {
              const w = (got.weigh || got.sample || []).map(raw => { try { return engine.weigh(k.born, k.shape(raw, { account })); } catch (e) { return null; } }).filter(x => x && (x.users || x.links)), left = Math.max(0, k.total - (N(have.kinds[k.born]) || 0));
              k.have = N(have.kinds[k.born]) || 0;
              const avg = key => w.length ? w.reduce((n, x) => n + (x[key] || 0), 0) / w.length : 0, fresh = Math.max(0, k.total - Math.max(k.have, elder[k.born] || 0));
              // `held`: for each holder, in the order of `run.holders`, the links that place under it every user this kind would make and every one brought in earlier that it does not hold yet. They are part of `links`
              const made = Math.round(avg('held') * fresh), held = holders.map(h => made + (N((late[k.born] || {})[h]) || 0));
              k.est = { users: Math.round(avg('users') * fresh), posts: Math.round(avg('posts') * fresh), links: Math.round(avg('links') * left) + held.reduce((a, b) => a + b, 0), held };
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
  // Always after a preview (Shervin, 8 December): what the preview read and the member left ticked is brought in, in full.
  // body: { connection, kinds: [the handles left ticked] }
  async function importNow(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its credentials are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This connection's PMS cannot be asked yet"));
    const had = runs.get(conn.id);
    if (had && had.state === 'running') throw new Say(had.what === 'import' ? Sx('SayAnImportIsAlreadyUnderWay', "An import is already under way") : Sx('SayWaitForThePreviewToFinishFirst', "Wait for the preview to finish first"));
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeOfItsSettingsIsBeingSentRightNowTryAg4rh2', "A change of its settings is being sent right now. Try again in a moment"));
    if (!conn.company) throw new Say(NEEDS());
    if (!had || had.what !== 'preview' || had.state !== 'done') throw new Say(Sx('SayPreviewFirstAnImportBringsInWhatItsPreviewSh580a', "Preview first: an import brings in what its preview shows"));
    const ticked = new Set((Array.isArray(body.kinds) ? body.kinds : []).slice(0, 60).map(h => String(h).replace(/^@/, '').toLowerCase()));
    const picked = had.kinds.filter(k => k.can && k.state === 'read' && (k.required || ticked.has(k.handle.toLowerCase())));      // the account itself is always brought in
    if (!picked.some(k => !k.required)) throw new Say(Sx('SayTickAtLeastOneThingToImport', "Tick at least one thing to import"));
    if (!within(starts, me.id, 20)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
    { const perms = await permsOf(at, conn), up = new Map(picked.filter(k => M.KINDS[k.born] && M.KINDS[k.born].as !== 'self' && !reading((perms.get(k.born) || {}).perm)).map(k => [k.born, 'read']));      // an import started by hand gives the connection those kinds to read
      if (perms.size && up.size) await write(async run => setPerms(run, { id: conn.site }, me.id, at, conn.id, await permsOf(at, conn, run), up)); }
    const run = begin(site, me, at, conn, picked.map(k => ({ born: k.born, handle: k.handle, name: k.name, cover: k.cover, about: k.about, total: k.total, exact: k.exact })), 0);
    return { ok: true, connection: conn.handle, run: brief(run) };
  }
  /* ---------- what a connection takes part in, thing by thing (Shervin, 9 December, 3:35 pm) ----------
     Connecting is the one thing a member does: from then on the connection keeps itself in step ("in step by itself",
     below). What it takes part in is said for each kind of thing its app holds (listings, bookings, guests…), by
     placing the connection under one of the three options of @ConnectorPermissions, once for each kind. The number
     of that link is the kind's own user:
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
  async function permsOf(at, conn, run = q) {
    const out = new Map(), opts = optionsOf(at), kinds = offers(conn.pms && conn.pms.adapter);
    if (opts.size < 3 || !kinds.length) return out;
    const born$ = new Map((await kindsNamed(at)).map(u => [N(u.id), u.born]));
    for (const r of await run(`SELECT l.id, l.user_in AS option, l.num FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.user_out = $2 AND l.type = $3 AND l.creator = $4 AND l.num IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [[...opts.keys()], conn.id, INCLUDE, conn.creator])) {
      const k = kinds.find(x => x.born.toLowerCase() === born$.get(N(r.num)));
      if (k) out.set(k.born, { perm: opts.get(N(r.option)), link: N(r.id) });
    }
    return out;
  }
  // What a member asks for, read: { a kind's handle: 'none' | 'read' | 'write' } → Map(born → perm). With `every`, a kind not named is none.
  async function wanted(at, pms, set, every = false) {
    const kinds = offers(pms.adapter), named = await kindsNamed(at), out = new Map(), typed = set && typeof set === 'object' ? Object.entries(set).slice(0, 80).map(([k, v]) => [String(k).replace(/^@/, '').toLowerCase(), String(v || '').toLowerCase()]) : [];
    for (const k of kinds) {
      const u = named.find(x => x.born === k.born.toLowerCase()), hit = typed.find(([h]) => h === k.born.toLowerCase() || (u && h === String(u.handle).toLowerCase()));
      if (!hit) { if (every) out.set(k.born, 'none'); continue; }
      if (!PERMS.includes(hit[1])) throw new Say(Sx('SaySayWhatItMayDoWithNoneReadOrReadAndWrite2nm7', "Say what it may do with {}: none, read, or read and write", u ? u.name || u.handle : k.born));
      if (hit[1] === 'write' && !mayChange(pms.adapter, k.born)) throw new Say(Sx('SayCannotBeChangedAtFromMenchYetChooseReadOrNon9jtp', "{} cannot be changed at {} from Mench yet: choose Read or None for it", u ? u.name || u.handle : k.born, pms.name));
      out.set(k.born, hit[1]);
    }
    return out;
  }
  // Written under the ledger's writer: for each kind whose say changes, the link that said the old one is taken back and one is written under the new option.
  async function setPerms(run, own, by, at, connId, had, want) {
    const named = await kindsNamed(at), turned = [];
    for (const [born, perm] of want) {
      const was = had.get(born), kind = named.find(u => u.born === born.toLowerCase());
      if (!kind || !optionId(at, perm) || (was && was.perm === perm)) continue;
      if (was) await add(run, own, by, VOID, { voids: was.link });
      await add(run, own, by, INCLUDE, { user_in: optionId(at, perm), user_out: connId, num: N(kind.id) });
      turned.push({ born, perm, was: was ? was.perm : '' });
    }
    return turned;
  }
  // The member changes what their connection does with a kind, or with several. body: { connection, set: { a kind's handle: 'none' | 'read' | 'write' } }
  // A kind newly given to read is brought in at once; one taken away is left as it stands on the ledger and no longer read or sent.
  async function permit(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayWhatAConnectionMayReadAndChangeIsSaidByAMemb3i5c', "What a connection may read and change is said by a member signed in on the site, not through a key"));
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its credentials are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This connection's PMS cannot be asked yet"));
    if (optionsOf(at).size < 3) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const want = await wanted(at, conn.pms, body.set);
    if (!want.size) throw new Say(Sx('SaySayWhatItMayDoNoneReadOrReadAndWrite4e0m', "Say what it may do: none, read, or read and write"));
    if (!(await permsOf(at, conn)).size) await settle(at, conn);      // made before this was asked: carried over first, so one answer does not stand for all the rest
    const turned = await write(async run => setPerms(run, own, me.id, at, conn.id, await permsOf(at, conn, run), want));
    if (turned.length) {
      log('[pms] member ' + me.id + ' set connection ' + conn.id + ': ' + turned.map(t => t.born + ' ' + (t.was || 'unsaid') + ' to ' + t.perm).join(', '));
      for (const t of turned) if (reading(t.perm) && !reading(t.was)) unread.add(conn.id + ':' + t.born);      // never read through this connection: read now, not at its next turn of the clock
      totalsMemo.delete(conn.id);
      sync().catch(e => log('[pms] the connections were not looked at: ' + String(e && e.message).slice(0, 160)));
    }
    const now$ = await permsOf(at, conn);
    return { ok: true, connection: conn.handle, set: Object.fromEntries([...now$].map(([born, v]) => [born, v.perm])), changed: turned.length };
  }
  // The kinds a connection reads: the account itself and every kind its member gave it to read, as the ledger names them
  // now and as its adapter reads them. For a connection made before this was asked and not carried over yet (settle),
  // the kinds its last import brought in, as before.
  async function lastKinds(at, conn) {
    const adapter = conn.pms && conn.pms.adapter, named = await kindsNamed(at);
    if (!adapter) return { kinds: [], site: 0 };
    const said = b => { const u = named.find(x => x.born === b.toLowerCase()); return { born: b, ...(u ? { handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' } : { handle: b, name: b, cover: '', about: '' }), total: null, exact: true }; };
    const perms = await permsOf(at, conn);
    if (perms.size) {
      const read = adapter.kinds.filter(x => x.pull && x.shape && M.KINDS[x.born] && (M.KINDS[x.born].as === 'self' || reading((perms.get(x.born) || {}).perm)));
      return { kinds: read.some(x => M.KINDS[x.born].as !== 'self') ? read.map(x => said(x.born)) : [], site: 0, perms };
    }
    const last = await engine.lastReport(conn.id);
    if (!last || !last.data || !Array.isArray(last.data.kinds)) return { kinds: [], site: 0, perms };
    return { kinds: last.data.kinds.map(k => k && k.born).filter(b => M.KINDS[b] && adapter.kinds.some(x => x.born === b && x.pull && x.shape)).map(said), site: N(last.data.site) || 0, perms };
  }
  // A conversation or a review a connection still holds as one post, as it was brought in before threads: its head has no latest message.
  const MENTION = 31835;
  async function oneApiece(connId, born) {
    const E = await engine.ids(), kind = E.kind && E.kind.get(born), act = E.field && E.field.get('LastMessageAt'), part = (E.field && E.field.get('PartNumber')) || 0;
    if (!kind || !act) return false;
    return (await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.creator = $3 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.value IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.post_out = l.post_in AND a.type = $4 AND a.user_out IS NULL)
        AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = l.post_in AND x.user_in = $5 AND x.type = $2 AND x.user_out IS NULL AND x.post_out IS NULL) LIMIT 1`, [kind, MENTION, connId, act, part])).length > 0;
  }
  // A connection made before permissions were asked for is carried over once, in its member's name: what its last import
  // brought in it goes on reading, what could be changed at its app from Mench still can be, and the rest is none. Its
  // conversations and reviews are left at none where it still holds them one post each: reading them again rewrites
  // every one as a thread, so that begins when its member gives the kind to read, not by itself.
  async function settle(at, conn) {
    const adapter = conn.pms && conn.pms.adapter, kinds = offers(adapter);
    if (!kinds.length || optionsOf(at).size < 3) return 0;
    const last = await engine.lastReport(conn.id).catch(() => null), had = new Set((last && last.data && Array.isArray(last.data.kinds) ? last.data.kinds : []).map(k => k && k.born)), want = new Map(), held = [];
    for (const k of kinds) {
      let perm = had.has(k.born) ? (mayChange(adapter, k.born) ? 'write' : 'read') : 'none';
      if (perm !== 'none' && M.KINDS[k.born].thread && await oneApiece(conn.id, k.born).catch(() => false)) { perm = 'none'; held.push(k.born); }
      want.set(k.born, perm);
    }
    const turned = await write(async run => (await permsOf(at, conn, run)).size ? [] : setPerms(run, { id: conn.site }, conn.creator, at, conn.id, new Map(), want));
    if (turned.length) log('[pms] connection ' + conn.id + ' was carried over to permissions for member ' + conn.creator + ': ' + turned.filter(t => t.perm !== 'none').map(t => t.born + ' ' + t.perm).join(', ') + (held.length ? '. Left at none until its member says, since they are still one post each: ' + held.join(', ') : ''));
    return turned.length;
  }
  /* ---------- Map custom fields (Shervin, 14 December 2026) ----------
     "Through that connection, there should be an edit, a set, or a 'map custom field' ... two types of mapping: reservation
     custom field mapping, property or listing custom field mapping ... a corresponding @user handle that would be shown next
     to each custom field, indicating what it's mapped to." Each field as the PMS names it, the user it is mapped to, and the
     fields of the member's other connections mapped to the same user. A field is mapped to another by the connection's member,
     signed in on the site; what this connection's records hold in it moves with it. */
  // One listing's custom fields, Guesty beside Mench (Shervin, 15 December 2026, 8:17 am: "I can audit and see that currently on
  // the Guesty PMS ... in the imported data, there is no such data"). For each connection of the member's that keeps the listing:
  // what the PMS answers now by each of its routes, what the ledger holds, and which of the two differ. Reads only; `fix` writes
  // the listing again from what the PMS answered, as a call from the PMS about it would.
  async function auditCustom(site, me, handle, fix = false) {
    if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInOnTheSiteToCompareAListingWithItsPMS3hyu', "Sign in on the site to compare a listing with its PMS"));
    const at = await ids(), all = await pmss(at), [u] = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [String(handle || '').replace(/^@/, '').trim().slice(0, 80)]);
    if (!u) throw new Say(Sx('SayNotFound', "Not found"));
    const keepers = new Set((await engine.keepers(u.id, 'Listings')).map(N)), out = [];
    for (const conn of (await connectionsOf(me, at, all)).filter(c => keepers.has(N(c.id)) && c.pms && c.pms.adapter && c.pms.adapter.audit && c.pms.adapter.audit.Listings)) {
      const pmsId = await engine.pmsIdOf(conn.id, 'Listings', u.id);
      if (!pmsId) continue;
      const { kinds } = await lastKinds(at, conn), client = await clientOf({ id: conn.site }, { id: conn.creator }, at, conn), ctx = await ctxOf(conn, client, kinds);
      const g = await conn.pms.adapter.audit.Listings(client, ctx, pmsId), map = await engine.customMap(conn.id, 'ListingCustomFields');
      const held = await engine.valuesOf(conn.id, u.id, map.fields.map(f => f.user.id)), byId = new Map(map.fields.map(f => [String(f.id), f]));
      const api = new Map(((g.api || {}).rows || []).map(x => [x.id, x])), doc = new Map(((g.doc || {}).rows || []).map(x => [x.id, x])), defs = new Map(((g.defs || {}).rows || []).map(x => [String(x.id), x]));
      const rows = [...new Set([...byId.keys(), ...api.keys(), ...doc.keys()])].map(id => {
        const f = byId.get(id), d = defs.get(id), a = api.get(id), l = doc.get(id);
        const pmsNow = sayValue(a ? a.value : undefined), pmsDoc = sayValue(l ? l.value : undefined), mench = f ? String(held.get(N(f.user.id)) || '') : '';
        // Guesty cuts a long text short in a listing's own copy of it: that copy counts for the audit only where the whole text is not given
        const want = g.api && g.api.error ? pmsDoc : pmsNow, inherited = !(g.api && g.api.error) && pmsNow === '' && pmsDoc !== '';
        return { id, name: (f && f.name) || (a && a.name) || (d && d.name) || '', kind: d ? d.object : '', user: f ? f.user.handle : '', pms: pmsNow, pmsListing: pmsDoc, mench,
          state: !f ? (want !== '' || pmsDoc !== '' ? 'not mapped' : 'no value') : want === mench ? (want === '' ? (inherited ? 'from its multi-unit' : 'empty') : 'same') : want === '' ? 'only on Mench' : mench === '' ? 'missing on Mench' : pmsNow === '' && mench.startsWith(pmsDoc.replace(/(\.\.\.|…)$/, '')) ? 'same' : 'differs' };
      }).sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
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
          if (rec) { await fieldsFirst(at, conn, { id: conn.creator }, client, ctx, kinds, 'Listings', [rec]); const res = await writeOne(at, conn, { id: conn.creator }, 'Listings', [rec], kinds); wrote = { chains: res.chains, changed: !!(res.changed || res.made) }; log('[pms] member ' + me.id + ' had one listing of connection ' + conn.id + ' read again after an audit: ' + res.chains + ' chains'); } }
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
    if (!adapter) throw new Say(Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This connection's PMS cannot be asked yet"));
    const kinds = offers(adapter).filter(k => (M.KINDS[k.born] || {}).as === 'field');
    if (!kinds.length) throw new Say(Sx('SayHasNoCustomFieldsToMap92of', "{} has no custom fields to map", conn.pms.name));
    const perms = await permsOf(at, conn), named = await kindsNamed(at), all = await pmss(at), others = new Map((await connectionsOf(me, at, all)).map(c => [N(c.id), c]));
    const out = [];
    for (const k of [...kinds].sort((a, b) => (a.born === 'ReservationCustomFields' ? 0 : 1) - (b.born === 'ReservationCustomFields' ? 0 : 1))) {      // bookings first, as he named them
      const u = named.find(x => x.born === k.born.toLowerCase()), m = await engine.customMap(conn.id, k.born);
      const also = new Map();
      for (const x of m.shared) { const c = others.get(x.conn); (also.get(x.user) || also.set(x.user, []).get(x.user)).push(c ? { connection: c.handle, name: c.name, field: x.name } : { other: true }); }
      out.push({ born: k.born, handle: u ? u.handle : k.born, name: u ? u.name || u.handle : k.born, perm: (perms.get(k.born) || {}).perm || 'none', of: M.KINDS[k.born].of,
        fields: m.fields.map(f => ({ ...f, also: (also.get(f.user.id) || []).reduce((a, x) => x.other ? (a.find(y => y.other) ? a.map(y => y.other ? { ...y, n: y.n + 1 } : y) : [...a, { other: true, n: 1 }]) : [...a, x], []) })).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })),
        choices: m.choices });
    }
    return { ok: true, connection: conn.handle, name: conn.name, pms: conn.pms.name, mine: N(conn.creator) === N(me.id), running: !!(runs.get(conn.id) && runs.get(conn.id).state === 'running'), kinds: out };
  }
  // Every custom field of every PMS connection the member made, in one list (Shervin, 14 December 2026, 4:49 pm: "a list of
  // all the custom fields imported from each PMS so I can browse them in a modal and see the mapping users that are created").
  // For each kind, one row a user: the user, and each connection's field mapped to it, with what the PMS calls it and how
  // many records hold a value in it. A field is changed from its own connection's list.
  async function customFieldsAll(site, me) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    const all = await pmss(at), conns = (await connectionsOf(me, at, all)).filter(c => c.pms && c.pms.adapter && offers(c.pms.adapter).some(k => (M.KINDS[k.born] || {}).as === 'field'));
    const named = await kindsNamed(at), kinds = new Map();
    for (const c of conns) {
      const perms = await permsOf(at, c);
      for (const k of offers(c.pms.adapter).filter(x => (M.KINDS[x.born] || {}).as === 'field')) {
        const u = named.find(x => x.born === k.born.toLowerCase());
        const kind = kinds.get(k.born) || kinds.set(k.born, { born: k.born, handle: u ? u.handle : k.born, name: u ? u.name || u.handle : k.born, of: M.KINDS[k.born].of, users: new Map(), fields: 0, conns: [] }).get(k.born);
        const m = await engine.customMap(c.id, k.born);
        kind.conns.push({ connection: c.handle, name: c.name, pms: c.pms.name, perm: (perms.get(k.born) || {}).perm || 'none', fields: m.fields.length });
        for (const f of m.fields) {
          const row = kind.users.get(f.user.id) || kind.users.set(f.user.id, { user: f.user, type: f.type, fields: [] }).get(f.user.id);
          row.fields.push({ connection: c.handle, connectionName: c.name, pms: c.pms.name, id: f.id, name: f.name, values: f.values });
          kind.fields++;
        }
      }
    }
    const order = b => b === 'ReservationCustomFields' ? 0 : 1;      // bookings first, as he named them
    return { ok: true, all: true, connections: conns.map(c => ({ connection: c.handle, name: c.name, pms: c.pms.name })),
      kinds: [...kinds.values()].sort((a, b) => order(a.born) - order(b.born)).map(k => ({ born: k.born, handle: k.handle, name: k.name, of: k.of, fields: k.fields, conns: k.conns,
        users: [...k.users.values()].map(r => ({ ...r, values: r.fields.reduce((s, x) => s + x.values, 0) })).sort((a, b) => b.fields.length - a.fields.length || a.user.name.localeCompare(b.user.name, undefined, { sensitivity: 'base' })) })) };
  }
  // body: { connection, kind: ReservationCustomFields | ListingCustomFields, field: its id at the PMS, to: a field user's handle, or 'new' }
  async function mapCustom(site, me, body) {
    const { conn } = await mine(me, body.connection);
    if (me.viaKey) throw new Refuse(Sx('SayCustomFieldsAreMappedByAMemberSignedInOnTheS8ikb', "Custom fields are mapped by a member signed in on the site, not through a key"));
    if (N(conn.creator) !== N(me.id)) throw new Refuse(Sx('SayOnlyTheMemberWhoMadeMapsItsFields33la', "Only the member who made {} maps its fields", conn.name));
    const born = String(body.kind || ''), spec = M.KINDS[born];
    if (!spec || spec.as !== 'field' || !conn.pms || !conn.pms.adapter || !offers(conn.pms.adapter).some(k => k.born === born)) throw new Say(Sx('SayChooseReservationOrListingFields', "Choose reservation or listing fields"));
    const r = runs.get(conn.id);
    if ((r && r.state === 'running') || changing.has(conn.id)) throw new Say(Sx('SayIsSyncingRightNowMapTheFieldOnceItIsDone50qy', "{} is syncing right now. Map the field once it is done", conn.name));
    let to = 'new';
    if (String(body.to || '') !== 'new') {
      const want = String(body.to || '').replace(/^@/, '').toLowerCase(), m = await engine.customMap(conn.id, born), u = m.choices.find(x => String(x.handle).toLowerCase() === want);
      if (!u) throw new Say(Sx('SayChooseAFieldOfTheSameKindOrAUserOfItsOwn5cbb', "Choose a field of the same kind, or a user of its own"));
      to = u.id;
    }
    changing.add(conn.id);
    let got;
    try { got = await engine.remapCustom({ site: N(conn.site) || site.id, by: N(me.id), conn: N(conn.id), born, field: String(body.field || ''), to }); }
    finally { changing.delete(conn.id); }
    if (got.why === 'missing') throw new Say(Sx('SayHasNoSuchField7yum', "{} has no such field", conn.name));
    if (got.why === 'same') throw new Say(Sx('SayItIsMappedToThatUserAlready', "It is mapped to that user already"));
    if (got.why === 'notfield') throw new Say(Sx('SayChooseAFieldOfTheSameKindOrAUserOfItsOwn5cbb', "Choose a field of the same kind, or a user of its own"));
    if (got.why === 'taken') throw new Say(Sx('SayOfThisConnectionIsMappedToThatUserAlreadyOne273g', "{} of this connection is mapped to that user already. One user holds one field of a connection, so its values stay apart", got.other || ''));
    const said = await usersSaid([got.from, got.to]), a = said.get(got.from), b = said.get(got.to);
    log('[pms] member ' + me.id + ' mapped a ' + (spec.of === 'Reservations' ? 'booking' : 'listing') + ' field of connection ' + conn.id + ' from @' + (a ? a.handle : got.from) + ' to @' + (b ? b.handle : got.to) + ': ' + got.moved + ' values moved');
    return { ok: true, from: a ? a.handle : '', to: b ? { handle: b.handle, name: b.name || b.handle } : null, moved: got.moved };
  }
  // Update (Shervin, 8 December): what changed in the PMS since the last import, for the same kinds, without a preview.
  async function update(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say(conn.pms ? Sx('SayCannotBeReadFromYetItsCredentialsAreKeptUnti22km', "{} cannot be read from yet: its credentials are kept until it can", conn.pms.name) : Sx('SayThisConnectionsPMSCannotBeAskedYet7ugi', "This connection's PMS cannot be asked yet"));
    const had = runs.get(conn.id);
    if (had && had.state === 'running') throw new Say(had.what === 'import' ? Sx('SayItIsBeingBroughtInRightNow', "It is being brought in right now") : Sx('SayWaitForThePreviewToFinishFirst', "Wait for the preview to finish first"));
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeOfItsSettingsIsBeingSentRightNowTryAg4rh2', "A change of its settings is being sent right now. Try again in a moment"));
    if (!conn.company) throw new Say(NEEDS());
    const { kinds, perms } = await lastKinds(at, conn);
    if (!kinds.length) throw new Say(perms && perms.size ? Sx('SayNothingIsSetToSyncGiveSomethingReadUnderWhat0qez', "Nothing is set to sync: give something Read under What it syncs") : Sx('SayImportFirstAnUpdateBringsInWhatChangedSince0t6w', "Import first: an update brings in what changed since"));
    if (conn.pms.adapter.signin && !(await openOf(q, conn, at.pmsaccount))) throw new Say(Sx('SaySignInAtFirst2dq2', "Sign in at {} first", conn.pms.name));
    if (!within(starts, me.id, 20)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
    // pressed Sync (Shervin, 14 December 2026: "allows the user to force a sync at any time on any connection"): every kind it reads, now.
    // The clock then counts from here, so the same kinds are not read again a minute later
    const at$ = now(); for (const k of kinds) if (conn.pms.adapter.kinds.some(x => x.born === k.born)) paced.set(conn.id + ':' + k.born, slotOf(conn.id, paceOf(conn.pms.adapter, k.born), at$));
    log('[pms] member ' + me.id + ' pressed Sync on connection ' + conn.id + ': ' + kinds.length + ' kinds');
    return { ok: true, connection: conn.handle, run: brief(begin(site, me, at, conn, kinds, 0, 'update')) };
  }
  // A loop that names connections (server.js loopRun; Shervin, 9 December: what keeps a connection up to date is a loop post
  // on the chain, and its runs are the loop's own log). Each connection among `users` that the loop's writer made is
  // updated as the writer, for the kinds of its last import. Gives what is said of each at once: [{ handle, started, said }];
  // `done(handle, said)` is called when a run that started has ended, with what it came to.
  async function loop(site, me, users, done = null, from = null) {      // from: the loop post ({ id, hashtag })
    const at = await ids(), out = [];
    if (!me || !at.pmsimporter || !at.pmsconnections || !users.length || !(await allowed(me, at))) return out;
    const all = await pmss(at), mine$ = (await connectionsOf(me, at, all)).filter(c => users.map(N).includes(c.id));
    for (const conn of mine$) {
      let why = '';
      const had = runs.get(conn.id);
      if (!conn.pms || !conn.pms.adapter) why = Sx('SayItCannotBeReadFromYet2lj6', "it cannot be read from yet");
      else if (had && had.state === 'running') why = had.what === 'import' ? Sx('SayItIsBeingBroughtInRightNow3un0', "it is being brought in right now") : Sx('SayItsPreviewIsUnderWay40q7', "its preview is under way");
      else if (changing.has(conn.id)) why = Sx('SayAChangeIsBeingSentThroughItRightNow90oo', "a change is being sent through it right now");
      else if (!conn.company) why = Sx('SayItHasNoTeamYet0a9z', "it has no team yet");
      const kinds = why ? [] : (await lastKinds(at, conn)).kinds;
      if (!why && !kinds.length) why = Sx('SayNothingWasImportedThroughItYet1jxf', "nothing was imported through it yet");
      if (!why && !within(starts, me.id, 60)) why = Sx('SayThatIsALotOfRunsInOneHour8kxf', "that is a lot of runs in one hour");
      if (why) { out.push({ handle: conn.handle, started: false, said: '@' + conn.handle + ' was not updated: ' + why }); continue; }
      let sentFirst = { sent: 0, waiting: 0 }; try { sentFirst = await sendWaiting(conn.id); } catch (e) { /* said by the clock's own try */ }
      // how it ended is told in words and in numbers: the loop's view says what was added or changed, or nothing (apps/3904406.js)
      begin({ id: conn.site }, me, at, conn, kinds, 0, 'loop', null, async (told, ran) => {
        const n = key => N(told[key]) || 0, bad = told.kinds.filter(k => k.state !== 'done').map(k => k.born);
        if (done) await done(conn.handle, '@' + conn.handle + ' ' + (told.state === 'done' ? 'updated' : told.state) + ': ' + n('made') + ' new, ' + n('changed') + ' changed' + (n('gone') ? ', ' + n('gone') + ' gone' : '') + (n('failed') ? ', ' + n('failed') + ' not written' : '')
          + ', ' + n('chains') + ' chains, ' + n('requests') + ' requests' + (bad.length ? '. Not finished: ' + bad.slice(0, 6).join(', ') : ''),
          { state: told.state, made: n('made'), changed: n('changed'), gone: n('gone'), posts: n('posts'), failed: n('failed'), chains: n('chains'), bad, error: told.state === 'failed' && ran && ran.error ? String(ran.error) : '' });
      }, from);
      out.push({ handle: conn.handle, started: true, sent: N(sentFirst.sent) || 0, waiting: N(sentFirst.waiting) || 0, said: (sentFirst.sent || sentFirst.waiting ? sentFirst.sent + ' changes sent to @' + conn.handle + (sentFirst.waiting ? ', ' + sentFirst.waiting + ' still waiting' : '') + ', ' : '') + 'updating @' + conn.handle });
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
    sendAllWaiting().catch(e => log('[pms] what waits to be sent was not looked at: ' + String(e && e.message).slice(0, 160)));
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections) return 0;
    let n = 0;
    for (const s of await engine.scheduled()) {
      try {
        if ((runs.has(s.conn) && runs.get(s.conn).state === 'running') || changing.has(s.conn)) continue;
        const last = checked.get(s.conn) || Date.parse(((await engine.lastReport(s.conn)) || {}).time || '') || 0;
        if (!last || now() - last < s.option.every / (speed > 0 ? speed : 1)) continue;      // `speed` is 1 but in a check, where an hour passes in seconds
        const me = { id: s.by }, all = await pmss(at), conn = (await connectionsOf(me, at, all)).find(c => c.id === s.conn);
        if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await allowed(me, at))) continue;
        const { kinds } = await lastKinds(at, conn);
        if (!kinds.length) continue;
        begin({ id: conn.site }, me, at, conn, kinds, 0, 'schedule'); n++;      // on the site the connection belongs to, as every run of it is
      } catch (e) { log('[pms] a scheduled update did not start: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }
  /* ---------- in step by itself (Shervin, 9 December, 3:35 pm) ----------
     A connection is not updated by its member, and how often is not theirs to choose. It is decided here, to stay as
     close to live as each app allows without wearing out the app's allowance for being asked, or this server:
       at once      where the app calls when something changes (Guesty: a booking, a message, a guest, a listing, a
                    task), its calls are switched on by themselves and what a call names is read within seconds. A
                    mailbox is asked for new mail once a minute (pollAll)
       read whole   every kind is also read whole on a clock: that is how a kind no call tells of stays current (a
                    review, the lists an account is set up with), and how a call that was lost is made up for. PACE
                    says how often, in minutes: reviews every hour; bookings, conversations and tasks every two; the
                    rest, which changes little or is long to read, every six. A pricing tool, read in two requests,
                    every hour (its adapter's own `pace`)
     What that costs on the two accounts production holds (9 December: one whole reading of every kind took 959 and
     1,280 requests): about 130 and 300 requests an hour, of the 5,000 an hour Guesty allows an account, and about
     five minutes of reading in the hour.
     The clock is the wall's, shifted for each connection by its id, so two connections do not come due in the same
     minute and nothing has to be kept: after a restart a kind is read at its next turn (at once, if its turn came in
     the ten minutes before). The kinds of one connection that are due together are read in one run. One such run at
     a time for the whole server, and none while two runs of any kind are under way. One that changed nothing writes
     nothing. */
  const PACE = { GuestReviews: 60, Reservations: 120, Conversations: 120, PMSTasks: 120 }, PACE_REST = 360, GRACE = 600000;
  const quick = speed > 0 ? speed : 1;                       // 1 but in a check, where an hour passes in seconds
  const paceOf = (adapter, born) => N(adapter && adapter.pace && adapter.pace[born]) || PACE[born] || PACE_REST;
  const slotOf = (connId, pace, t) => Math.floor((t * quick / 60000 + (N(connId) * 7919) % pace) / pace);
  // by connection and kind: the turn of the clock it was last read in; the kinds given to read and not read yet. By connection: when its app was last asked to call; whether it was carried over
  const paced = new Map(), unread = new Set(), triedLive = new Map(), carried = new Set();
  let looking = false;
  // An app's calls, or a mailbox's minute, switched on by themselves, as the connection's member. A try the app refused is made again an hour later.
  async function liveOn(at, conn, me, reads) {
    const adapter = conn.pms.adapter;
    if (!at.pmswebhook || !(adapter.hooks ? reads.some(k => adapter.one && adapter.one[k.born]) : adapter.poll)) return;
    if ((await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [at.pmswebhook, conn.id, INCLUDE])).length) return;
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
      const at = await ids();
      if (!at.pmsimporter || !at.pmsconnections || optionsOf(at).size < 3) return 0;
      const all = await pmss(at), apps = all.filter(p => p.adapter);
      if (!apps.length) return 0;
      const rows = await q(`SELECT x.* FROM (${CONNS}) x WHERE x.pms = ANY($4::bigint[]) ORDER BY x.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), apps.map(p => p.id), at.pmscompanyof || 0]);
      for (const conn of rows.map(r => connOf(r, all))) {
        try {
          const me = { id: conn.creator }, adapter = conn.pms && conn.pms.adapter;
          if (!adapter || !conn.company || !(await allowed(me, at))) continue;
          let perms = await permsOf(at, conn);
          if (!perms.size) { if (carried.has(conn.id)) continue; carried.add(conn.id); await settle(at, conn); perms = await permsOf(at, conn); }
          // the fields an operator added to bookings are their own kind since 14 December 2026: a connection that read the fields of its
          // listings reads them too, written once as its member (Shervin: "We have two types of custom fields. Both need to be imported and synced")
          if (!perms.has('ReservationCustomFields') && reading((perms.get('ListingCustomFields') || {}).perm) && offers(adapter).some(k => k.born === 'ReservationCustomFields')) {
            const turned = await write(async run => setPerms(run, { id: conn.site }, conn.creator, at, conn.id, await permsOf(at, conn, run), new Map([['ReservationCustomFields', 'read']])));
            if (turned.length) { unread.add(conn.id + ':ReservationCustomFields'); perms = await permsOf(at, conn); log('[pms] connection ' + conn.id + ' reads the custom fields of its bookings, as it reads those of its listings'); }
          }
          const reads = offers(adapter).filter(k => reading((perms.get(k.born) || {}).perm));
          if (!reads.length) continue;
          await liveOn(at, conn, me, reads);
          const r = runs.get(conn.id);
          if ((r && r.state === 'running') || changing.has(conn.id)) continue;
          if (adapter.glance && reads.some(k => k.born === 'Listings') && !glancing.has(conn.id) && !(adapter.signin && !(await openOf(q, conn, at.pmsaccount)))) {
            if (!lastGlance.has(conn.id)) lastGlance.set(conn.id, now() - (GLANCE - 120000) / quick);
            if (now() - lastGlance.get(conn.id) >= GLANCE / quick) {
              lastGlance.set(conn.id, now()); glancing.add(conn.id);
              lastKinds(at, conn).then(l => glance(at, conn, me, l.kinds)).catch(e => { if (!(e instanceof Say)) log('[pms] the listings of connection ' + conn.id + ' were not looked at: ' + String(e && e.message).slice(0, 160)); }).finally(() => glancing.delete(conn.id));
            }
          }
          const t = now(), due = reads.filter(k => { const key = conn.id + ':' + k.born, pace = paceOf(adapter, k.born); if (!paced.has(key)) paced.set(key, slotOf(conn.id, pace, t - GRACE / quick)); return unread.has(key) || slotOf(conn.id, pace, t) > paced.get(key); });
          if (!due.length) continue;
          const under = [...runs.values()].filter(x => x.state === 'running' && x.what === 'import');
          if (under.length >= 2 || under.some(x => x.how === 'sync')) continue;      // it stays due, and is started at a later look
          if (adapter.signin && !(await openOf(q, conn, at.pmsaccount))) continue;      // not signed in to at its maker yet
          const first = due.some(k => unread.has(conn.id + ':' + k.born)), { kinds } = await lastKinds(at, conn);
          const pick = kinds.filter(k => (M.KINDS[k.born] || {}).as === 'self' || due.some(d => d.born === k.born));
          if (!pick.some(k => (M.KINDS[k.born] || {}).as !== 'self')) continue;
          begin({ id: conn.site }, me, at, conn, pick, 0, first ? '' : 'sync'); n++;      // what was never read through it is an import, kept track of across a restart; the rest is quiet
        } catch (e) { log('[pms] connection ' + conn.id + ' was not looked at: ' + String(e && e.message).slice(0, 160)); }
      }
    } finally { looking = false; }
    return n;
  }
  // New mail (Shervin, 9 December: once a mailbox is connected, its new mail comes as it arrives). A mailbox that is live
  // is asked once a minute which threads hold mail since the last look; each of those is read and written by itself, and
  // only the emails the ledger lacks are written. After a restart it looks an hour back; what the ledger holds is never
  // written twice. Before its first import has brought anything in, there is nothing to follow yet.
  const polled = new Map(), polling = new Set(), mailSeen = new Map(), mailStat = new Map();      // (mailStat: how often a mailbox was asked while the server runs, when last, and how many threads that brought in)
  async function pollAll(at) {
    if (!at.pmswebhook) return;
    const all = await pmss(at), apps = all.filter(p => p.adapter && p.adapter.poll && p.adapter.one);
    if (!apps.length) return;
    const rows = await q(`SELECT x.* FROM (${CONNS}) x WHERE x.pms = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links h WHERE h.user_in = $6 AND h.user_out = x.id AND h.type = $2 AND ${LIVE('h')})`, [at.pmsconnections, INCLUDE, all.map(p => p.id), apps.map(p => p.id), at.pmscompanyof || 0, at.pmswebhook]);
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
    if (!(await allowed(me, at))) return;
    const { kinds } = await lastKinds(at, conn), born = Object.keys(adapter.one)[0];
    if (!kinds.some(k => k.born === born)) return;                // what it looks for is a kind its member did not give it to read (a phone account read for its numbers alone)
    const client = await clientOf(own, me, at, conn), ctx = await ctxOf(conn, client, kinds), kind = adapter.kinds.find(k => k.born === born);
    // the first look since the server started goes back to the newest email the ledger holds of it (a week at the most), so a server that was down for a while misses nothing
    const from = last || Math.max(started - 7 * 86400000, Math.min(started - 3600000, (await engine.newest(conn.id)) * 1000 || started));
    const ids$ = await adapter.poll.changed(client, Math.floor((from - 600000) / 1000));
    const stat = mailStat.get(conn.id) || { calls: 0, last: 0, read: 0 }; mailStat.set(conn.id, stat); stat.calls++; stat.last = now();
    let threads = 0, chains = 0;
    for (const t of ids$) {
      const id = String(t && typeof t === 'object' ? t.id : t), listed = t && typeof t === 'object' && t.stamp ? String(t.stamp) : '', key = conn.id + ':' + id;
      if (listed && mailSeen.get(key) === listed) continue;      // read at an earlier look, and nothing has come since: not asked for again
      const raw = await adapter.one[born](client, ctx, id), rec = raw && kind ? kind.shape(raw, ctx) : null;
      if (!rec || (!listed && mailSeen.get(key) === rec.stamp)) continue;
      const res = await writeOne(at, conn, me, born, [rec], kinds);
      if (mailSeen.size > 20000) mailSeen.clear();
      mailSeen.set(key, listed || rec.stamp); threads++; chains += res.chains; if (res.chains) stat.read++;
    }
    if (chains) log('[pms] new ' + (adapter.lines ? 'texts and calls' : 'mail') + ' for connection ' + conn.id + ': ' + threads + ' threads read, ' + chains + ' chains written');
  }
  const NOTE = e => NOT[e.kind] ? NOT[e.kind]() : e.status ? Sx('SayCouldNotBeRead1uyd', "Could not be read ({})", e.status) : Sx('SayCouldNotBeRead', "Could not be read");
  // Start an import, or take one up again after a restart. The mark of it is kept on the connection until it ends.
  // `how`: '' for an import after a preview, 'update' when its member pressed Update, 'schedule' when it started by itself.
  // `before`: the kinds this same import finished before a restart cut it short, each with what it counted: they are not read again.
  const COUNTS = ['read', 'made', 'matched', 'changed', 'same', 'failed', 'gone', 'placed', 'posts', 'chains', 'left'];
  function begin(site, me, at, conn, kinds, tries, how = '', before = null, after = null, from = null) {      // from: the loop whose run started it ({ id, hashtag }): what it brings in answers that loop
    site = { id: conn.site || site.id };                      // every run of a connection is written on the site it belongs to, whoever starts it and however
    const order = M.ORDER.filter(b => kinds.some(k => k.born === b)), quiet = how === 'schedule' || how === 'loop' || how === 'sync';      // a run a loop or the schedule started leaves no mark, and no report when nothing changed: the loop keeps its own log
    const run = { what: 'import', how, state: 'running', started: new Date(now()).toISOString(), finished: null, by: me.id, connection: conn.handle, requests: 0, limited: 0, chains: 0, error: '', stop: false, again: tries || 0,
      kinds: order.map(b => ({ ...kinds.find(k => k.born === b), state: 'waiting', read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, left: 0, chains: 0, note: '' })) };
    runs.set(conn.id, run);
    if (conn.pms && conn.pms.adapter) for (const k of run.kinds) { paced.set(conn.id + ':' + k.born, slotOf(conn.id, paceOf(conn.pms.adapter, k.born), now())); unread.delete(conn.id + ':' + k.born); }      // read now, however it was started: not read again before its next turn
    (async () => {
      let c = null;
      try {
        // a run the schedule started leaves no mark: cut short, it is simply started again when it is next due
        const done = before && typeof before === 'object' ? { ...before } : {};
        const kept = { site: site.id, how, kinds: run.kinds.map(k => ({ born: k.born, handle: k.handle, name: k.name, cover: k.cover, about: k.about, total: k.total, exact: k.exact })), tries, started: run.started, had: await wroteSoFar(conn.id) };
        if (!quiet) await engine.mark(site.id, me.id, conn.id, { ...kept, done });
        const all = await pmss(at), client = await clientOf(site, me, at, conn), spent = client.spent(), account = await conn.pms.adapter.account(client), acct = await openOf(q, conn, at.pmsaccount);
        // What a record holds follows what the connection reads, not which of its kinds this run happens to read. A run of some kinds (the
        // clock's, or a kind given to read later) has to write a record exactly as a run of all of them does: a choice among the other
        // kinds (a booking's channel, a listing's tags) is otherwise taken for left out by its member, and every record that has one is
        // written again each time the two kinds of run alternate (9 December: 110,000 chains in two turns of the clock, for nothing).
        const wanted = new Set([...run.kinds.map(k => k.born), ...(await lastKinds(at, conn).then(l => l.kinds.map(k => k.born)).catch(() => []))]);
        { const hs = holdersOf(conn), who = await usersSaid(hs); run.holders = hs.map(h => ({ ...(who.get(h) || { handle: '', name: '', cover: '' }), as: 'connection' })); }
        c = await engine.open({ site, me, conn, company: conn.company, pmsId: conn.pms.id, account: acct ? acct.text.split('\n')[0] : account.id, others: (await connectionsOf(me, at, all)).map(x => x.id), kin: await kinOf(me, at, conn), state: run, wanted,
          adopt: conn.pms.adapter.adopts ? await sourcesOf(at, all, conn) : null });      // a pricing tool writes on the listings its company's PMS connections brought in, and makes none
        if (c && from && from.hashtag) c.loop = { id: N(from.id) || 0, hashtag: String(from.hashtag) };      // what a loop's run brings in answers the loop
        // `known` and `held`: what the ledger already holds of a record, so an adapter need not ask the PMS again for what takes a request of its own
        // (a conversation's messages; and, in a run taken up after a restart, a listing's custom fields)
        // `resumed` is for a first import alone: there a listing the ledger holds was written by this same import before the restart, whole.
        // In a sync or an update every listing is held already, so taking one for read would leave all of them unread after a restart
        // (15 December 2026: every push restarts the server, and a sync cut short went on without asking Guesty for one listing)
        const ctx = { account, since: await backOf(at, conn), custom: wanted.has('ListingCustomFields'), resumed: !how && ((tries || 0) > 0 || Object.keys(done).length > 0), known: (born, id, stamp) => engine.known(c, born, id, stamp), held: (born, id) => engine.has(c, born, id) };
        for (const row of run.kinds) {
          const kind = conn.pms.adapter.kinds.find(k => k.born === row.born);
          if (run.stop) throw new engine.Stop();
          // a kind this same import finished before the server restarted is not read again: its counts are the ones it had
          if (done[row.born] && typeof done[row.born] === 'object') { for (const key of COUNTS) row[key] = N(done[row.born][key]) || 0; row.state = 'done'; row.note = Sx('SayBroughtInBeforeTheServerRestarted', "Brought in before the server restarted"); continue; }
          row.state = 'reading';
          try {
            const pages = (async function* () { for await (const raws of kind.pull(client, ctx)) yield (raws || []).map(raw => { try { return kind.shape(raw, ctx); } catch (e) { row.failed++; return null; } }).filter(Boolean); })(), from = now();
            await engine.kind(c, row.born, row, pages);
            if (c.unmet.length) row.missing = c.unmet.splice(0);      // what a pricing tool holds that no PMS connection of its company brought in: left out, and named to its member
            row.state = 'done';
            // kept on the connection with the mark, so a restart does not read this kind again. A kind that wrote nothing and was read in a moment is not worth two chains: it is simply read again
            if (!quiet && (row.chains > 0 || now() - from > 15000)) { done[row.born] = Object.fromEntries(COUNTS.map(key => [key, row[key] || 0])); await engine.mark(site.id, me.id, conn.id, { ...kept, done }).catch(e => log('[pms] the mark of connection ' + conn.id + ' was not kept: ' + String(e && e.message).slice(0, 120))); }
          } catch (e) {
            if (e instanceof engine.Stop) throw e;
            if (e instanceof PmsError) { Object.assign(row, { state: e.kind === 'refused' || e.kind === 'missing' ? 'refused' : 'failed', note: NOTE(e) }); if (e.kind === 'pair' || e.kind === 'busy') throw e; }
            else { row.state = 'failed'; row.note = Sx('SayStoppedOnAnErrorWhatItWroteStays0o35', "Stopped on an error. What it wrote stays"); log('[pms] import of connection ' + conn.id + ', ' + row.born + ' stopped: ' + String(e && e.message).slice(0, 160)); }
          }
          const s = client.spent(); run.requests = s.requests - spent.requests; run.limited = s.limited - spent.limited; run.chains = c.chains;
          moved();
        }
        run.state = 'done';
      } catch (e) {
        if (e instanceof engine.Stop) run.state = 'stopped';
        else { run.state = 'failed'; run.error = e instanceof Say || e instanceof PmsError ? e.message : Sx('SayTheImportStoppedOnAnErrorWhatItWroteStays66yt', "The import stopped on an error. What it wrote stays");
          if (!(e instanceof Say) && !(e instanceof PmsError)) log('[pms] import of connection ' + conn.id + ' stopped: ' + String(e && e.message).slice(0, 160)); }
        for (const k of run.kinds) if (k.state === 'reading') k.state = run.state === 'stopped' ? 'stopped' : 'failed';
      }
      run.finished = new Date(now()).toISOString(); if (c) run.chains = c.chains;
      const sum = key => run.kinds.reduce((n, k) => n + (k[key] || 0), 0);
      const told = { state: run.state, by: me.id, site: site.id, company: conn.company, how: how || undefined, started: run.started, finished: run.finished, requests: run.requests, chains: run.chains, made: sum('made'), matched: sum('matched'), changed: sum('changed'), same: sum('same'), failed: sum('failed'), gone: sum('gone'), placed: sum('placed'), posts: sum('posts') || undefined,
        kinds: run.kinds.map(k => ({ born: k.born, state: k.state, read: k.read, made: k.made, matched: k.matched, changed: k.changed, same: k.same, failed: k.failed, gone: k.gone, placed: k.placed || undefined, posts: k.posts || undefined, left: k.left || undefined, chains: k.chains, note: k.note || undefined })) };
      totalsMemo.delete(conn.id); checked.set(conn.id, now());
      // a run by the schedule that changed nothing and went well writes nothing at all, not even its report
      try { if (!quiet) await engine.mark(site.id, me.id, conn.id, null); if (!quiet || run.chains || run.state !== 'done' || run.kinds.some(k => k.state !== 'done')) await engine.report(site.id, conn.id, told); } catch (e) { log('[pms] the report of an import of connection ' + conn.id + ' was not written: ' + String(e && e.message).slice(0, 160)); }
      try { run.totals = await totalsOf(conn.id); } catch (e) { run.totals = null; }
      moved();
      { const t = setTimeout(() => { sendWaiting(conn.id).catch(() => {}); }, 1500); if (t.unref) t.unref(); }      // what was changed on Mench while it ran is sent, and read back
      if (c && run.state === 'done') try { checkLost(conn, [...c.lost].filter(([born]) => run.kinds.some(k => k.born === born && k.state === 'done'))); } catch (e) { log('[pms] what the lists of connection ' + conn.id + ' left out was not asked for: ' + String(e && e.message).slice(0, 160)); }
      if (after) { try { await after(told, run); } catch (e) { log('[pms] what followed the run of connection ' + conn.id + ' did not go through: ' + String(e && e.message).slice(0, 160)); } }
      log('[pms] ' + (how === 'schedule' ? 'scheduled update' : how === 'sync' ? 'sync' : how === 'loop' ? 'update by a loop' : how === 'update' ? 'update' : 'import') + ' of connection ' + conn.id + ' by member ' + me.id + ' on site ' + site.id + ' for company ' + conn.company + ' ' + run.state + ' after ' + run.requests + ' requests and ' + run.chains + ' chains, ' + sum('placed') + ' links to its holders: ' + run.kinds.map(k => k.born + ' ' + k.state + ' read ' + k.read + ', new ' + k.made + ', matched ' + k.matched + ', changed ' + k.changed + ', same ' + k.same + (k.failed ? ', failed ' + k.failed : '') + (k.left ? ', left out ' + k.left : '')).join('; '));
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
  const wroteSoFar = async id => N((await q(`SELECT count(*) AS n FROM mench.chains WHERE creator = $1`, [id]))[0].n);
  // After a restart: an import that was under way goes on by itself. Every push to main restarts the server, so a long
  // import may be cut short many times: it goes on for as long as each go writes something, and is left to its member
  // after two goes in a row that wrote nothing (a fault that stops it at the same place each time).
  async function resume() {
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections) return 0;
    let n = 0;
    for (const id of await engine.marks()) {
      try {
        const kept = await engine.marked(id);
        if (!kept || !kept.data || !Array.isArray(kept.data.kinds) || runs.has(id)) continue;
        const moved$ = (await wroteSoFar(id)) > N(kept.data.had || 0), tries = moved$ ? 1 : N(kept.data.tries) + 1;
        if (tries > 5) {
          // a first import waits for its member. A sync or an update does not: what it had left is read at each kind's next turn of the
          // clock, and its mark is taken off, so the connection is not shown as troubled for a run the restarts of a busy day cut short
          if (kept.data.how && kept.data.how !== '') { await engine.mark(N(kept.data.site) || 0, kept.by, id, null).catch(() => {}); log('[pms] the ' + kept.data.how + ' of connection ' + id + ' was cut short five times by restarts: what it had left is read at its next turn of the clock'); }
          else log('[pms] the import of connection ' + id + ' was cut short five times without writing anything: left for its member to start again');
          continue;
        }
        const me = { id: kept.by }, all = await pmss(at), conn = (await connectionsOf(me, at, all)).find(c => c.id === id);
        if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await allowed(me, at))) continue;
        const kinds = kept.data.kinds.filter(k => k && M.KINDS[k.born] && conn.pms.adapter.kinds.some(x => x.born === k.born && x.pull && x.shape));
        if (!kinds.length) continue;
        begin({ id: conn.site }, me, at, conn, kinds, tries, kept.data.how || '', kept.data.done || null); n++;
        log('[pms] the import of connection ' + id + ' goes on after a restart');
      } catch (e) { log('[pms] an import was not taken up again: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }
  // The schedule's clock: looked at every few minutes while the server runs. Started once, when the server has started.
  let clock = null;
  // New mail has a clock of its own: the schedule is looked at every few minutes, a live mailbox every minute.
  let mailClock = null, syncClock = null;
  const lookForMail = () => ids().then(at => (at.pmsimporter && at.pmsconnections ? pollAll(at) : null)).catch(e => log('[pms] new mail was not looked for: ' + String(e && e.message).slice(0, 160)));
  function watch() {
    if (clock || !(every > 0)) return;
    clock = setInterval(() => { tick().catch(e => log('[pms] the schedule was not looked at: ' + String(e && e.message).slice(0, 160))); }, every); if (clock.unref) clock.unref();
    const each = Math.min(...adapters.filter(a => a.poll && a.poll.every > 0).map(a => a.poll.every));
    if (isFinite(each)) { mailClock = setInterval(lookForMail, Math.max(1000, Math.min(every, each / (speed > 0 ? speed : 1)))); if (mailClock.unref) mailClock.unref(); }
    // in step by itself: every connection is looked at once a minute, and a few seconds after the server starts
    if (syncs) { const look = () => { sync().catch(e => log('[pms] the connections were not looked at: ' + String(e && e.message).slice(0, 160))); };
      syncClock = setInterval(look, Math.max(1000, 60000 / quick)); if (syncClock.unref) syncClock.unref(); const soon = setTimeout(look, 5000); if (soon.unref) soon.unref(); }
  }
  // What a connection brought in of one kind, opened for the member it belongs to, thirty at a time.
  // Read by the member who made the connection, and by the members who belong to the company it imports for.
  async function objects(site, me, handle, kind, skip) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), all = await pmss(at), named = await kindsNamed(at), want = String(handle || '').replace(/^@/, '').toLowerCase();
    // the member's own connections while the app is open to them, and those of the companies they belong to
    const readable = [...((await allowed(me, at)) ? await connectionsOf(me, at, all) : []), ...(await sharedWith(me, at, all))], conn = readable.find(c => c.handle.toLowerCase() === want);
    if (!conn) throw new Refuse(Sx('SayThatIsNotAConnectionYouCanRead', "That is not a connection you can read"));
    const u = named.find(k => k.handle.toLowerCase() === String(kind || '').replace(/^@/, '').toLowerCase());
    if (!u) throw new Say(Sx('SayNoSuchKind', "No such kind"));
    const got = await engine.browse(conn.id, readable.map(c => c.id), kindBorn(u), N(skip) || 0, []);
    // the listings of a pricing tool's connection can have their settings asked for and changed, by the member who made the connection
    const sets = !!(conn.creator === me.id && conn.pms && conn.pms.adapter && conn.pms.adapter.settings && kindBorn(u) === 'Listings' && (await allowed(me, at)));
    return { ok: true, connection: conn.handle, site: await siteSaid(conn.site, site), kind: { handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }, ...got, sets: sets || undefined };
  }

  /* ---------- how booked a pricing tool's listings are (Shervin, 9 December, 12:46 pm) ----------
     "All the listings that have the tag Superhost Management and are actively being synced on PriceLabs, ordered by their
     occupancy over the next 30 days, low to high, across both connections, with their status as their Mench users say."
     Read from each of the member's pricing tool connections as it stands (apps/3904545.js, performance): one request an
     account, kept ten minutes, and never written on the ledger, since it changes every day. Each listing is met with the
     listing a PMS connection of the same company brought in, the way an import meets it, and shown beside that user: what
     the PMS calls it, whether the PMS has it active and listed, and the tags the PMS gave it. A tag matches when the pricing
     tool or the PMS gave it, by its letters, whatever their case. A listing no PMS connection brought in is shown too, as
     not on the ledger. Read by the member who made the connections, while the app is open to them. */
  const occAsked = new Map(), occKept = new Map();            // reads afresh an hour by one member; by connection, its listings as last read: { at, list }
  async function occupancy(site, me, query = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse(Sx('SayThisAppIsOpenToAdministratorsForNow', "This app is open to administrators for now"));
    const all = await pmss(at), conns = (await connectionsOf(me, at, all)).filter(c => c.pms && c.pms.adapter && typeof c.pms.adapter.performance === 'function');
    if (!conns.length) throw new Say(Sx('SayNoneOfYourConnectionsIsToAPricingToolThatSay4iig', "None of your connections is to a pricing tool that says how booked its listings are"));
    const E = await engine.ids();
    if (!E.ready) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const tag = oneLine(query.tag, 80), want = plain(tag), syncing = !['0', 'false', 'no'].includes(String(query.syncing ?? '').toLowerCase()), fresh = ['1', 'true', 'yes'].includes(String(query.fresh ?? '').toLowerCase());
    if (fresh && !within(occAsked, me.id, 30)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    const read = [], perConn = [];
    for (const conn of conns) {
      const row = { handle: conn.handle, name: conn.name, cover: conn.cover, app: conn.pms.name, read: 0, met: 0, adjusted: false, at: null, error: '' };
      perConn.push(row);
      if (!conn.company) { row.error = NEEDS(); continue; }
      // what its member said it may do with listings: one told to leave them alone (none) is not read for them here either
      const perms = await permsOf(at, conn).catch(() => new Map()), said$ = perms.get('Listings');
      if (perms.size && !(said$ && reading(said$.perm))) { row.error = Sx('SayItsListingsAreSetToNoneGiveItReadToSeeThemHe7plf', "Its listings are set to none: give it read to see them here"); continue; }
      let got = occKept.get(conn.id);
      if (!got || fresh || now() - got.at > 600000) {
        try { const client = await clientOf({ id: conn.site }, me, at, conn); got = { at: now(), list: conn.pms.adapter.performance(await client.listings(true)) }; }
        catch (e) { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; row.error = e.message + (e.said ? ': ' + e.said : ''); got = got && !fresh ? got : null; }
        if (got) { if (occKept.size > 200) occKept.clear(); occKept.set(conn.id, got); }
      }
      if (!got) continue;
      // each listing met with the one a PMS connection of the same company brought in, as an import meets it
      const sources = await sourcesOf(at, all, conn), fit = await engine.fits(sources, 'Listings', got.list);
      row.read = got.list.length; row.met = fit.matched; row.adjusted = got.list.some(r => r.adjusted); row.at = new Date(got.at).toISOString();
      got.list.forEach((r, i) => read.push({ r, obj: fit.met[i] || 0, conn, sources: sources.map(s => s.id) }));
    }
    // what the PMS connections hold on those listings: what each is called, whether it is active and listed, and its tags
    const objs = [...new Set(read.map(x => x.obj).filter(Boolean))], keepers = [...new Set(read.flatMap(x => x.sources))];
    const handles = new Map(objs.length ? (await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [objs])).map(u => [N(u.id), u.handle]) : []);
    const pmsTags = new Map(), tagChoice = E.choice.get('ListingTags');
    if (objs.length && tagChoice && keepers.length) for (const r of await q(`SELECT DISTINCT l.user_out AS obj, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in
        WHERE l.user_out = ANY($1::bigint[]) AND l.creator = ANY($2::bigint[]) AND l.type = $3 AND l.value IS NULL AND ${LIVE('l')}
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.user_in = $4 AND t.user_out = l.user_in AND t.type = $3 AND ${LIVE('t')})`, [objs, keepers, INCLUDE, tagChoice])) {
      const list = pmsTags.get(N(r.obj)) || []; if (r.name && !list.includes(r.name)) list.push(String(r.name)); pmsTags.set(N(r.obj), list);
    }
    const keys = ['Nickname', 'Title', 'Active', 'Listed'], fieldIds = keys.map(k => E.field.get(k)).filter(Boolean), said = new Map();
    if (objs.length && keepers.length && fieldIds.length) {
      const links = await q(`SELECT l.id, l.user_in AS field, l.user_out AS obj, l.creator, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.user_in = ANY($2::bigint[]) AND l.creator = ANY($3::bigint[]) AND l.type = $4 AND ${LIVE('l')} ORDER BY l.id DESC`, [objs, fieldIds, keepers, INCLUDE]);
      const byObj = new Map(); for (const l of links) { const list = byObj.get(N(l.obj)) || []; list.push(l); byObj.set(N(l.obj), list); }
      for (const [obj, list] of byObj) {
        const opened = await engine.opens(keepers, obj, list), out = {};
        for (const l of list) { const k = keys[fieldIds.indexOf(N(l.field))], v = opened.get(String(l.id)); if (k && v && out[k] === undefined) out[k] = v.value; }      // the newest of each
        said.set(obj, out);
      }
    }
    // every tag met, with how many listings have it, so a tag can be chosen; then the ones asked for, from the least booked up
    const tagsSeen = new Map(), note = (name, from) => { const k = plain(name); if (!k) return; const t = tagsSeen.get(k) || { name, pricing: 0, pms: 0 }; t[from]++; tagsSeen.set(k, t); };
    const rows = read.map(({ r, obj, conn }) => {
      const s = said.get(obj) || {}, theirs = obj ? pmsTags.get(obj) || [] : [];
      for (const t of r.tags) note(t, 'pricing'); for (const t of theirs) note(t, 'pms');
      const by = want ? { pricing: r.tags.some(t => plain(t) === want), pms: theirs.some(t => plain(t) === want) } : null;
      return { connection: conn.handle, app: conn.pms.name, listing: obj ? { handle: handles.get(obj) || '', title: s.Nickname || s.Title || '', active: s.Active || '', listed: s.Listed || '' } : null,
        name: r.name, where: r.where, tags: r.tags, pmsTags: theirs, tagged: by ? (by.pricing && by.pms ? 'both' : by.pricing ? 'pricing' : by.pms ? 'pms' : '') : undefined,
        syncing: r.syncing, hidden: r.hidden, adjusted: r.adjusted, occupancy: r.occupancy ?? null, market: r.market ?? null, occupancy7: r.occupancy7 ?? null, market7: r.market7 ?? null, mpi: r.mpi ?? null,
        lastBooked: r.lastBooked || null, pickup7: r.pickup7 ?? null, pickup30: r.pickup30 ?? null, base: r.base ?? null, min: r.min ?? null, max: r.max ?? null, recommended: r.recommended ?? null, currency: r.currency || '',
        pushedAt: r.pushedAt || null, refreshedAt: r.refreshedAt || null, group: r.group || '' };
    });
    const shown = rows.filter(x => (!want || x.tagged) && (!syncing || x.syncing))
      .sort((a, b) => (a.occupancy === null) - (b.occupancy === null) || (a.occupancy ?? 0) - (b.occupancy ?? 0) || (a.market ?? 0) - (b.market ?? 0) || String(a.listing ? a.listing.title || a.name : a.name).localeCompare(String(b.listing ? b.listing.title || b.name : b.name)));
    // the fields the page names its columns by, as the ledger names them
    const named = await usersSaid(['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'Active', 'Listed', 'Currency', 'PricingGroup'].map(k => E.field.get(k)).concat([tagChoice]));
    const fields = {}; for (const k of ['BasePrice', 'MinPrice', 'MaxPrice', 'RecommendedBasePrice', 'PriceSync', 'PricesPushedAt', 'Active', 'Listed', 'Currency', 'PricingGroup']) { const u = named.get(E.field.get(k)); if (u) fields[k] = u; }
    if (named.get(tagChoice)) fields.ListingTags = named.get(tagChoice);
    // what the log keeps: counts, never a listing, a value or the tag asked for
    log('[pms] member ' + me.id + ' read how booked ' + rows.length + ' listings are through ' + conns.length + ' pricing tool connections' + (fresh ? ', afresh' : '') + ': ' + shown.length + ' shown' + (want ? ', by a tag' : '') + (syncing ? ', syncing only' : ''));
    return { ok: true, tag, syncing, connections: perConn, total: rows.length, shown: shown.length, rows: shown, fields,
      tags: [...tagsSeen.values()].sort((a, b) => (b.pricing + b.pms) - (a.pricing + a.pms) || a.name.localeCompare(b.name)).slice(0, 300) };
  }

  /* ---------- a pricing tool's settings: asked for when they are needed, changed once an administrator approves ---------- */
  // Shervin, 9 December: each night's price stays in the pricing tool. What it is steered by (a listing's base, minimum and
  // maximum price, and whether it sends prices to the PMS) is read when it is needed and changed from here.
  //   body: { connection, listing }                     what the tool holds for this listing right now. Nothing is written
  //         { ..., set: { BasePrice, MinPrice, ... } }   the change, old beside new. Nothing is sent and nothing is written
  //         { ..., set, seen, confirmed: true }          sent, by an administrator who is signed in on the site, and only when
  //                                                      the tool still holds what the change was shown against (`seen`).
  //                                                      Then the tool is read again, the ledger takes what it holds through
  //                                                      the path an update takes, and the approval is written as a link of
  //                                                      the administrator's own from @PMSPriceChanges to the listing
  const sends = new Map(), asked = new Map();                 // changes sent, and listings asked about, an hour by one member: each costs the tool a request
  const changing = new Set();                                 // the connections a change is being sent through right now: no import or update of one starts until it is written
  const shown = v => v === undefined || v === null ? '' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v);
  // The changes an administrator approved for a listing through this connection, newest first: who, when, and what changed.
  async function approvedOf(at, conn, obj) {
    if (!at.pmspricechanges) return [];
    const rows = await q(`SELECT l.id, l.value, l.creator, (SELECT bc.time FROM mench.chains bc WHERE bc.id = l.id) AS at FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id DESC LIMIT 40`, [at.pmspricechanges, obj, INCLUDE]);
    if (!rows.length) return [];
    const who = await usersSaid(rows.map(r => r.creator)), out = [];
    for (const r of rows) { const text = String(r.value || ''); if (text && out.length < 12) out.push({ at: r.at, by: who.get(N(r.creator)) || null, lines: text.split('\n').slice(0, 8) }); }
    return out;
  }
  async function settings(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection), tool = conn.pms && conn.pms.adapter && conn.pms.adapter.settings;
    if (!tool) throw new Say(conn.pms ? Sx('SayHasNothingThatIsChangedFromHere57qw', "{} has nothing that is changed from here", conn.pms.name) : Sx('SayThisAppHasNothingThatIsChangedFromHere', "This app has nothing that is changed from here"));
    if (!conn.company) throw new Say(NEEDS());
    const E = await engine.ids();
    if (!E.ready || !at.pmspricechanges) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    const held = await engine.holds(conn.id, 'Listings', String(body.listing || '').replace(/^@/, '').slice(0, 80));
    if (!held) throw new Say(Sx('SayThatIsNotAListingThisConnectionHasBroughtIn', "That is not a listing this connection has brought in"));
    if (!within(asked, me.id, 300)) throw new Say(Sx('SayThatIsALotOfAskingInOneHourTryAgainALittleLa92y6', "That is a lot of asking in one hour. Try again a little later"));
    const said = e => e.message + (e.said ? ': ' + e.said : ''), client = await clientOf(own, me, at, conn);
    const ask = async () => { try { return await tool.read(client, held.id); } catch (e) { if (e instanceof PmsError) throw new Say(said(e)); throw e; } };
    const rec = await ask();
    if (!rec) throw new Say(Sx('SayNoLongerHoldsThisListing5nis', "{} no longer holds this listing", conn.pms.name));
    // every field the tool holds for the listing, as the ledger names it; the ones it lets be changed say what they are
    const named = await usersSaid([...E.field.values()]), word$ = k => { const u = named.get(E.field.get(k)) || {}; return { key: k, handle: u.handle || '', name: u.name || k, cover: u.cover || '' }; };
    const holding = r => [...new Set([...tool.fields.map(f => f.key), ...Object.keys(r.fields || {})])].filter(k => E.field.get(k) && (tool.fields.some(f => f.key === k) || shown(r.fields[k]) !== ''))
      .map(k => ({ ...word$(k), value: shown(r.fields[k]), sets: (tool.fields.find(f => f.key === k) || {}).is || undefined }));
    const admin = admins.has(me.id) && !me.viaKey;            // who may send a change: an administrator signed in on the site. A key prepares one, and no more
    const base = { ok: true, connection: conn.handle, app: conn.pms.name, listing: held.handle, may: admin, holds: holding(rec) };
    if (!body.set || typeof body.set !== 'object') return { ...base, changes: await approvedOf(at, conn, held.obj) };
    // what is asked for: only what this tool lets be changed, each read as what it is
    const want = {};
    for (const f of tool.fields) {
      const v = body.set[f.key];
      if (v === undefined || v === null || v === '') continue;
      if (f.is === 'flag') { if (![true, false, 'Yes', 'No'].includes(v)) throw new Say(Sx('SayIsYesOrNo8u5s', "{} is Yes or No", (word$(f.key).name))); want[f.key] = v === true || v === 'Yes'; }
      else { const n = typeof v === 'number' ? v : /^\d{1,7}(\.\d{1,2})?$/.test(String(v).trim()) ? N(String(v).trim()) : NaN; if (!Number.isFinite(n) || n <= 0 || n > 9999999) throw new Say(Sx('SayIsAPriceAboveZeroSuchAs180Or179507fsr', "{} is a price above zero, such as 180 or 179.50", (word$(f.key).name))); want[f.key] = Math.round(n * 100) / 100; }
    }
    const review = tool.fields.filter(f => want[f.key] !== undefined && shown(want[f.key]) !== shown(rec.fields[f.key])).map(f => ({ ...word$(f.key), from: shown(rec.fields[f.key]), to: shown(want[f.key]) }));
    const wrong = review.length ? tool.wrong({ ...rec.fields, ...want }) : '';
    if (wrong) throw new Say(wrong);
    if (body.confirmed !== true) return { ...base, review };
    // sending it: an administrator, on the site, to what was shown
    if (me.viaKey) throw new Refuse(Sx('SayAChangeIsConfirmedByAnAdministratorSignedInO6h62', "A change is confirmed by an administrator signed in on the site, not through a key"));
    { const perms = await permsOf(at, conn); if (perms.size && (perms.get('Listings') || {}).perm !== 'write') throw new Say(Sx('SayThisConnectionOnlyReadsFromOpenItsDetailsInC39iu', "This connection only reads from {}. Open its details in Connectors and choose Read and write first", conn.pms.name)); }
    if (!admin) throw new Refuse(Sx('SayOnlyAnAdministratorSendsAChangeTo8foj', "Only an administrator sends a change to {}", conn.pms.name));
    if (!review.length) throw new Say(Sx('SayNothingWouldChangeAlreadyHoldsThis5eo7', "Nothing would change: {} already holds this", conn.pms.name));
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say(Sx('SayWaitForWhatIsUnderWayOnThisConnectionToFinis7r5w', "Wait for what is under way on this connection to finish first"));
    const seen = body.seen && typeof body.seen === 'object' ? body.seen : null;
    if (!seen || review.some(c => String(seen[c.key] ?? '') !== c.from)) throw new Say(Sx('SayHoldsSomethingElseNowThanWhatWasShownLookAtT4ob8', "{} holds something else now than what was shown. Look at the change again", conn.pms.name));
    if (!within(sends, me.id, 120)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const what = {}; for (const f of tool.fields) if (review.some(c => c.key === f.key)) what[f.as] = want[f.key];
    if (changing.has(conn.id)) throw new Say(Sx('SayAChangeIsAlreadyBeingSentThroughThisConnecti56l6', "A change is already being sent through this connection. Try again in a moment"));
    changing.add(conn.id);
    try {
      // said before it is sent, so that the log holds it even where the server stops before the ledger does: who, how many settings, and never a value
      log('[pms] member ' + me.id + ' is sending a change of ' + review.length + ' settings of one listing to @' + conn.pms.handle + ' through connection ' + conn.id);
      let sent;
      try { sent = await tool.write(client, held.id, what); }
      catch (e) { if (e instanceof PmsError) throw new Say(e.kind === 'network' ? Sx('SayDidNotAnswerItMayOrMayNotHaveTakenTheChangeO1bvp', "{} did not answer. It may or may not have taken the change: open this again to see what it holds now", conn.pms.name) : said(e)); throw e; }
      // read again: the ledger takes what the tool holds, not what was asked for
      let after = null; try { after = await tool.read(client, held.id); } catch (e) { if (!(e instanceof PmsError)) throw e; }
      const took = [], kept = [];
      for (const c of review) { const has = after ? shown(after.fields[c.key]) : ''; (after && has === c.to ? took : kept).push({ ...c, holds: has }); }
      // the approval, on the ledger as the administrator's own link: what changed, and what was asked for and not taken
      const lines = [...took.map(c => c.name + ': ' + (c.from || 'nothing') + ' → ' + c.to), ...kept.map(c => c.name + ': ' + c.to + ' was asked for' + (after ? ', and ' + conn.pms.name + ' holds ' + (c.holds || 'nothing') : ', and ' + conn.pms.name + ' could not be read afterwards'))];
      await write(async run => { await add(run, own, me.id, INCLUDE, { user_in: at.pmspricechanges, user_out: held.obj, value: (lines.join('\n')) }); });
      let chains = 0;
      if (after) {
        const all = await pmss(at), acct = await openOf(q, conn, at.pmsaccount), account = acct ? acct.text.split('\n')[0] : (await conn.pms.adapter.account(client)).id;
        const c = await engine.open({ site: own, me, conn, company: conn.company, pmsId: conn.pms.id, account, others: (await connectionsOf(me, at, all)).map(x => x.id), kin: await kinOf(me, at, conn), state: null, wanted: new Set(['Listings']),
          adopt: conn.pms.adapter.adopts ? await sourcesOf(at, all, conn) : null });
        await engine.kind(c, 'Listings', { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, chains: 0 }, (async function* () { yield [after]; })());
        chains = c.chains;
      }
      totalsMemo.delete(conn.id);
      log('[pms] member ' + me.id + ' sent a change of ' + review.length + ' settings of one listing to @' + conn.pms.handle + ' through connection ' + conn.id + ': ' + took.length + ' taken, ' + kept.length + ' not' + (sent.errors.length ? ', ' + sent.errors.length + ' refused in words' : '') + ', ' + (chains + 1) + ' chains');
      return { ...base, holds: after ? holding(after) : base.holds, sent: true, took, kept, errors: sent.errors, unread: !after || undefined, changes: await approvedOf(at, conn, held.obj) };
    } finally { changing.delete(conn.id); }
  }
  // For the editor of a user (manage.js, profiles.js). What an import keeps is a user like any other, placed under its
  // kind, so the editor shows the kind's dynamic profile; its values are private values, and are shown
  // here for a reader who may read that connection: the member who made it, and the members of its company.
  //   links: the user's links under its profile's fields, [{ id, field, creator, value }]
  //   gives  { values: { link id → { value, by: the connection's handle } }, kept: null | { born, by: [{ handle, name, pms }] } }
  // `kept` says the user is one an import keeps: its profile is then read here and changed in the PMS, since a change made
  // only here would be written over by the next update. Any other user gets nothing from this, in two short questions.
  // links: the values the profile holds, [{ id, field, creator, value }]. Gives { values: link id → { value, by } for what the
  // reader's connections wrote, hidden: the links another connection wrote, which this reader does not read, kept }.
  async function profileOf(me, objId, links) {
    const out = { values: new Map(), hidden: new Set(), kept: null };
    if (!me || !objId) return out;
    const at = await ids();
    if (!at.pmsconnections) return out;
    const born = await engine.bornOf(objId).catch(() => null);
    const isConn = born ? false : (await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [at.pmsconnections, N(objId), INCLUDE])).length > 0;
    if (!born && !isConn) return out;
    const all = await pmss(at), may = [...(await connectionsOf(me, at, all)), ...(await sharedWith(me, at, all))];
    const got = links.length && may.length ? await engine.opens(may.map(c => c.id), objId, links) : new Map();
    const writers = [...new Set(links.map(l => N(l.creator)))], mayIds = new Set(may.map(c => N(c.id)));
    const conns = writers.length ? new Set((await q(`SELECT user_out FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.type = $3 AND ${LIVE('l')}`, [at.pmsconnections, writers, INCLUDE])).map(r => N(r.user_out))) : new Set();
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
        for (const ch of await changesOf(at, conn.id, objId)) for (const [key, to] of Object.entries(ch.set || {})) { const id = [...can].find(([, f]) => f.key === key); if (id && !out.kept.pending.has(id[0])) out.kept.pending.set(id[0], { to: String(to), state: ch.state, error: ch.e || '', sent: !!ch.s }); }
      }
    }
    return out;
  }

  /* ---------- both ways (Shervin, 9 December, 4:24 am) ----------
     Mench to the PMS. A value changed here on something a connection keeps is written on the chain first, as its member's:
     a link from @PMSChanges to the thing, its number 1 (waiting), its value a private value: which
     connection, what is set, what was there. It is sent to the PMS in the same moment; the PMS is read again, and the
     ledger takes what it holds through the path an import takes. Then the waiting link is voided and one with the number
     2 (taken) says what changed. A PMS that does not answer leaves it waiting, to be sent again when a run of the
     connection ends, when a loop names the connection, and every few minutes; one that refuses it leaves it as 3 (not
     taken) with what the PMS said. Sent by a member signed in on the site who made the connection, never through a key.
     The PMS to Mench. Its member switches live updates on: the PMS is given an address of this connection's own to call,
     and the key it signs its calls with is kept on the connection, a private value, under @PMSWebhook. A call that is signed
     right is answered at once; the record it names is then read from the PMS and written as an import writes it, so a
     call that comes twice, or late, changes nothing. A loop that names the connection still reads everything again. */
  const CH = { waiting: 1, taken: 2, refused: 3 };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  // what a connection's adapter can change of a kind at its PMS: { field id → { key, is, must } }
  async function writable(conn, born) {
    const w = conn.pms && conn.pms.adapter && conn.pms.adapter.writes && conn.pms.adapter.writes[born];
    if (!w) return new Map();
    { const perms = await permsOf(await ids(), conn); if (perms.size && (perms.get(born) || {}).perm !== 'write') return new Map(); }      // given to read and no more: nothing of it is open to change here
    const E = await engine.ids();
    return new Map(w.fields.map(f => [E.field.get(f.key), f]).filter(([id]) => id));
  }
  // The changes of a connection that wait or were not taken, oldest first, opened: [{ link, obj, by, state, c, set, from, n, e, s }].
  // Of one thing when `objId` is given. A change belongs to the connection its value names.
  async function changesOf(at, connId, objId = 0, states = [CH.waiting, CH.refused]) {
    if (!at.pmschanges) return [];
    const rows = await q(`SELECT l.id, l.user_out AS obj, l.creator, l.num, l.value FROM mench.links l WHERE l.user_in = $1 AND l.num = ANY($2::bigint[]) AND l.type = $3 AND ${LIVE('l')}
      AND ${objId ? 'l.user_out = $4' : 'EXISTS (SELECT 1 FROM mench.links p WHERE p.user_in = $4 AND p.user_out = l.user_out AND p.creator = $4 AND p.type = $3 AND ' + LIVE('p') + ')'} ORDER BY l.id LIMIT 500`, [at.pmschanges, states, INCLUDE, objId ? N(objId) : connId]);
    if (!rows.length) return [];
    const out = [];
    for (const r of rows) { let j = null; try { j = JSON.parse(r.value); } catch (e) { j = null; }
      if (j && N(j.c) === connId) out.push({ ...j, link: N(r.id), obj: N(r.obj), by: N(r.creator), state: N(r.num) === CH.refused ? 'refused' : 'waiting' }); }
    return out;
  }
  const fitsPms = (f, name, v) => {
    if (v === '') return f.must ? name + ' cannot be left empty' : '';
    if (f.is === 'time') return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? '' : name + ' is a time of day, such as 16:00';
    if (f.is === 'whole') return /^\d{1,5}$/.test(v) ? '' : name + ' is a whole number';
    if (f.is === 'number') return /^\d{1,7}(\.\d{1,2})?$/.test(v) ? '' : name + ' is a number, such as 120 or 119.50';
    return v.length > 4000 ? name + ' is 4,000 characters at most' : '';
  };
  // Inside the transaction that saves the user (profiles.js save): list = [{ field: a field's id, name, to }]. Gives the chains written.
  // `part`: a part of the record's kind that the change is of (PMSLicenses on a listing), sent and read back as that part
  async function record(run, site, me, objId, list, part = '') {
    if (!me || me.viaKey) throw new Refuse(Sx('SayWhatAPMSKeepsIsChangedByAMemberSignedInOnThe0e6q', "What a PMS keeps is changed by a member signed in on the site, not through a key"));
    const at = await ids(), whole = await engine.bornOf(objId), born = part && M.KINDS[part] && M.KINDS[part].as === 'part' && M.KINDS[part].of === whole ? part : part ? '' : whole;
    if (!born || !at.pmschanges || !(await allowed(me, at))) throw new Say(Sx('SayThisCannotBeChangedFromHere', "This cannot be changed from here"));
    const all = await pmss(at), keep = await engine.keepers(objId, whole), conn = (await connectionsOf(me, at, all)).find(c => keep.includes(c.id) && c.company);
    const can = conn ? await writable(conn, born) : new Map();
    if (!conn || !can.size) throw new Say(Sx('SayOnlyTheMemberWhoMadeItsConnectionChangesThis', "Only the member who made its connection changes this"));
    const was = await engine.valuesOf(conn.id, objId, [...can.keys()]), set = {}, from = {};
    for (const it of list.slice(0, 40)) {
      const f = can.get(N(it.field)); if (!f) continue;
      const to = String(it.to ?? '').replace(/\r/g, '').trim(), no = fitsPms(f, it.name || f.key, to);
      if (no) throw new Say(no);
      set[f.key] = to; from[f.key] = was.get(N(it.field)) || '';
    }
    if (!Object.keys(set).length) return 0;
    if (!within(sends, me.id, 300)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later"));
    const own = { id: conn.site };
    let chains = 0;
    // one change waits for a thing at a time: a newer one takes in what an older one set and this one does not, and what was there before either
    for (const old of (await changesOf(at, conn.id, objId)).filter(o => (o.k || '') === (born === whole ? '' : born))) { for (const [k, v] of Object.entries(old.set || {})) if (!(k in set)) { set[k] = v; from[k] = (old.from || {})[k] || ''; } else if (old.state === 'waiting') from[k] = (old.from || {})[k] ?? from[k]; await add(run, own, me.id, VOID, { voids: old.link }); chains++; }
    for (const k of Object.keys(set)) if (String(set[k]) === String(from[k])) { delete set[k]; delete from[k]; }      // changed back to what the PMS holds: nothing to send
    if (Object.keys(set).length) { await add(run, own, me.id, INCLUDE, { user_in: at.pmschanges, user_out: N(objId), num: CH.waiting, value: (JSON.stringify({ c: conn.id, set, from, n: 0, ...(born !== whole ? { k: born } : {}) })) }); chains++; }
    for (const ms of [700, 7000]) { const t = setTimeout(() => { sendWaiting(conn.id).catch(e => log('[pms] the changes of connection ' + conn.id + ' were not sent: ' + String(e && e.message).slice(0, 160))); }, ms); if (t.unref) t.unref(); }
    log('[pms] member ' + me.id + ' changed ' + Object.keys(set).length + ' fields of one ' + born + ' of connection ' + conn.id + ': written, waiting to be sent');
    return chains;
  }
  // What a kind's shapes are given, for one record read on its own: the account, and whether custom fields are brought in.
  const accounts = new Map();
  async function ctxOf(conn, client, kinds) {
    let a = accounts.get(conn.id);
    if (!a || now() - a.at > 3600000) { a = { at: now(), account: await conn.pms.adapter.account(client) }; if (accounts.size > 500) accounts.clear(); accounts.set(conn.id, a); }
    return { account: a.account, since: 0, custom: kinds.some(k => k.born === 'ListingCustomFields'), resumed: false, known: async () => 'new', held: async () => false };
  }
  // One record, read on its own, written as a whole run would write it. Gives the counts of that.
  // One at a time for a connection, in the order they were asked for: a text that arrives by a call and by the next look
  // at once is written once, by whichever came first.
  const writing = new Map();
  function writeOne(at, conn, me, born, recs, kinds, gone = '') {      // gone: the id of a record its PMS no longer has, marked so instead of written
    const work = (writing.get(conn.id) || Promise.resolve()).then(() => writeNow(at, conn, me, born, recs, kinds, gone));
    const mark = work.then(() => {}, () => {}).then(() => { if (writing.get(conn.id) === mark) writing.delete(conn.id); });
    writing.set(conn.id, mark);
    return work;
  }
  async function writeNow(at, conn, me, born, recs, kinds, gone = '') {
    const own = { id: conn.site }, all = await pmss(at), acct = await openOf(q, conn, at.pmsaccount);
    if (!acct) throw new Say(Sx('SayThisConnectionsAccountCanNoLongerBeOpened6ota', "This connection's account can no longer be opened"));
    const c = await engine.open({ site: own, me, conn, company: conn.company, pmsId: conn.pms.id, account: acct.text.split('\n')[0], others: (await connectionsOf(me, at, all)).map(x => x.id), kin: await kinOf(me, at, conn), state: null, wanted: new Set([...kinds.map(k => k.born), born]), few: true });
    if (gone) { const got = await engine.markGone(c, born, gone, new Date(now()).toISOString()); if (got.chains) { totalsMemo.delete(conn.id); moved(); } return got; }
    const row = { read: 0, made: 0, matched: 0, changed: 0, same: 0, failed: 0, gone: 0, placed: 0, posts: 0, chains: 0 };
    await engine.kind(c, born, row, (async function* () { yield recs; })());
    totalsMemo.delete(conn.id); moved();
    return { ...row, chains: c.chains };
  }
  const connById = async (at, id) => { const all = await pmss(at); const rows = await q(`SELECT x.* FROM (${CONNS}) x WHERE x.id = $4`, [at.pmsconnections, INCLUDE, all.map(p => p.id), N(id), at.pmscompanyof || 0]); return rows[0] ? connOf(rows[0], all) : null; };
  /* ---------- what a messaging app is written and asked through (apps/3541686.messaging.js; Shervin, 9 December) ---------- */
  // A connection still on the list, by its id, with its app: for a call its service makes to Mench, and for an answer a
  // member of its company sends. Null when it is gone, has no adapter or no company, or its member may no longer use the app.
  async function reach(connId) {
    const at = await ids(), conn = at.pmsconnections ? await connById(at, connId) : null;
    if (!conn || !conn.pms || !conn.pms.adapter || !conn.company || !(await allowed({ id: conn.creator }, at))) return null;
    return { at, conn, own: { id: conn.site }, me: { id: conn.creator } };
  }
  // Every connection on the list whose app is read by this adapter (`born`, as apps/20326.js says), whoever made it: { id, handle, name, creator, company, site, pms }
  async function ofApp(bornAs) {
    const at = await ids(); if (!at.pmsconnections) return [];
    const all = (await pmss(at)).filter(p => p.adapter && p.adapter.born === bornAs); if (!all.length) return [];
    const rows = await q(`${CONNS} AND $4::bigint IS NULL ORDER BY c.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), null, at.pmscompanyof || 0]);
    return rows.map(r => connOf(r, all));
  }
  // The home site's project stands for the whole platform (Shervin, 12 December 2026, 2:47 pm: "The MENCH app is a special
  // project in the sense that it represents the whole project. When I create the AWS and connect it to the MENCH
  // project ... that AWS connection is going to be used universally"; 2:57 pm: "anything that's assigned to MENCH
  // specifically would basically be the broadest application of connections, applicable to the entire website"). Which
  // connection a site uses is apps/3900164.siteuses.js's to say, so this file only tells whoever listens (server.js) that an
  // administrator assigned a connection to the home project, or took it out. Never in the way of the sharing itself.
  let assigned = async () => {};
  const onHome = fn => { assigned = fn; };
  const tellHome = async (me, conn, on) => { if (!N(home) || !me || !admins.has(me.id)) return; try { await assigned(me, conn, on); } catch (e) { log('[workspaces] connection ' + conn.id + ' was ' + (on ? 'assigned to' : 'taken out of') + ' the home project, and the home site was not told: ' + String(e && e.message).slice(0, 160)); } };
  // The projects that stand from the start, and who belongs to them (same message: "add MENCH as a project and
  // TalkToGenie as a project, along with Superhost Management ... I belong to all those three projects with on-chain
  // links"). Each is placed under @Workspaces where it is not yet, and each member is placed under each with a link
  // that says `member`. Written as `by` (an administrator: what Shervin asks is written as @Shervin), once: a second
  // start finds every link there and writes nothing.
  async function stand(site, { projects = [], members = [], by = '' } = {}) {
    const at = await ids();
    if (!at.workspaces || !projects.length) return 0;
    const find = async h => (await q(`SELECT id, handle FROM mench.users WHERE ${typeof h === 'number' ? 'id = $1' : 'lower(handle) = lower($1)'} ORDER BY id LIMIT 1`, [h]))[0];
    const who = by ? await find(by) : null;
    if (!who || !admins.has(N(who.id))) { log('[workspaces] the standing projects were not written: @' + by + ' is not an administrator on this ledger'); return 0; }
    const ps = (await Promise.all(projects.map(find))).filter(Boolean), ms = (await Promise.all(members.map(find))).filter(Boolean);
    const placed = (run, p) => run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} LIMIT 1`, [at.workspaces, p.id, INCLUDE]);
    const member = (run, p, m) => run(`SELECT 1 FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND value = 'member' AND creator = ANY($4::bigint[]) AND ${LIVE('mench.links')} LIMIT 1`, [p.id, m.id, INCLUDE, [...admins]]);
    // read first, outside the ledger's lock: a start that has nothing to write does not wait for it
    let lacking = false;
    for (const p of ps) { if (!(await placed(q, p)).length) lacking = true; for (const m of ms) if (!lacking && !(await member(q, p, m)).length) lacking = true; if (lacking) break; }
    if (!lacking) return 0;
    let made = 0; const wrote = new Set();
    await write(async run => {
      for (const p of ps) {
        if (!(await placed(run, p)).length) { await add(run, site, N(who.id), INCLUDE, { user_in: at.workspaces, user_out: N(p.id) }); made++; wrote.add(p.handle); }
        for (const m of ms) if (!(await member(run, p, m)).length) { await add(run, site, N(who.id), INCLUDE, { user_in: N(p.id), user_out: N(m.id), value: 'member' }); made++; wrote.add(p.handle); }
      }
    });
    if (made) { nows.clear(); changed(); log('[workspaces] the standing projects: ' + [...wrote].map(h => '@' + h).join(', ') + ' with ' + ms.map(m => '@' + m.handle).join(', ') + ', ' + made + ' links written as @' + who.handle + ' (' + ps.length + ' projects stand in all)'); }
    return made;
  }
  // A way to ask that connection's service, with its own credentials.
  const clientFor = async connId => { const r = await reach(connId); if (!r) throw new Say(Sx('SayThatConnectionCanNoLongerBeAsked', "That connection can no longer be asked")); return clientOf(r.own, r.me, r.at, r.conn); };
  // One record of a kind, written as a whole run would write it: a text that just arrived, an answer that was just sent.
  // Only for a kind its member gave the connection to read: a kind at none is not written, however it arrives.
  // One at a time for a connection, in the order they came. Gives the counts of what was written, or null.
  async function take(connId, born, recs) {
    const id = N(connId), r = await reach(id);
    if (!r || !M.KINDS[born] || !r.conn.pms.adapter.kinds.some(k => k.born === born)) return null;
    for (let n = 0; n < 3600; n++) { const run = runs.get(id); if (!run || run.state !== 'running' || run.what !== 'import') break; await new Promise(res => { const t = setTimeout(res, 500); if (t.unref) t.unref(); }); }      // an import writes the same threads: it is waited for
    const { kinds } = await lastKinds(r.at, r.conn);
    if (!kinds.some(k => k.born === born)) return null;
    return writeOne(r.at, r.conn, r.me, born, recs, kinds);
  }
  // What a connection's member said it may do with one kind: 'none', 'read' or 'write' (read and write).
  const permOf = async (connId, born) => { const r = await reach(connId); if (!r) return 'none'; const p = (await permsOf(r.at, r.conn)).get(born); return p ? p.perm : 'none'; };
  // The value a connection keeps under one of this file's lists, and a way to replace it: what apps/3541686.messaging.js keeps
  // of the numbers answered on Mench. `by` writes it (the member who switched something); `num` is a blind index to find it by.
  const keptOf = async (connId, list) => { const at = await ids(); return at[list] ? openOf(q, { id: N(connId) }, at[list]) : null; };
  async function keep$(site, by, connId, list, text, num = null) {
    const at = await ids();
    if (!at[list]) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    return write(async run => {
      const k = await keys();
      for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} ORDER BY id`, [at[list], N(connId), INCLUDE])) await add(run, site, by, VOID, { voids: N(l.id) });
      if (text !== null && text !== undefined) await add(run, site, by, INCLUDE, { user_in: at[list], user_out: N(connId), num: num === null ? null : sitekey.blind(k, at[list], String(num)), value: String(text) });
    });
  }
  // The connection whose kept value under a list was given this blind index: the one a call to Mench names by its address.
  async function foundBy(list, num) {
    const at = await ids();
    if (!at[list] || !at.pmsconnections) return 0;
    const [r] = await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.num = $2 AND l.type = $3 AND ${LIVE('l')} AND EXISTS (SELECT 1 FROM mench.links c WHERE c.user_in = $4 AND c.user_out = l.user_out AND c.type = $3 AND ${LIVE('c')}) ORDER BY l.id DESC LIMIT 1`, [at[list], sitekey.blind(await keys(), at[list], String(num)), INCLUDE, at.pmsconnections]);
    return r ? N(r.id) : 0;
  }
  // A note a connection keeps under one of this file's lists beside others like it, found again by a word
  // (`mark`, kept as a blind index): what acts.js keeps of each change an AI app proposed, by the post that proposed it.
  // `by` writes it; `swap` is the note it takes the place of. Gives the new note's link.
  async function note$(site, by, connId, list, mark, text, swap = 0) {
    const at = await ids();
    if (!at[list]) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    return write(async run => {
      const k = await keys();
      if (swap) await add(run, site, by, VOID, { voids: N(swap) });
      return add(run, site, by, INCLUDE, { user_in: at[list], user_out: N(connId), num: sitekey.blind(k, at[list], String(mark)), value: String(text) });
    });
  }
  // The notes kept under a list by any of these words, opened, oldest first: [{ link, conn, by, at, mark, text }].
  // One whose connection is gone, or that does not open here, is left out.
  async function notesOf(list, marks) {
    const at = await ids(), words = [...new Set((marks || []).map(String))].slice(0, 400);
    if (!at[list] || !at.pmsconnections || !words.length) return [];
    const k = await keys(), blinds = new Map(words.map(w => [String(sitekey.blind(k, at[list], w)), w]));
    const rows = await q(`SELECT l.id, l.user_out AS conn, l.creator, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time, l.num, l.value FROM mench.links l WHERE l.user_in = $1 AND l.num = ANY($2::bigint[]) AND l.type = $3 AND ${LIVE('l')} AND l.value IS NOT NULL
      AND EXISTS (SELECT 1 FROM mench.links c WHERE c.user_in = $4 AND c.user_out = l.user_out AND c.type = $3 AND ${LIVE('c')}) ORDER BY l.id LIMIT 2000`, [at[list], [...blinds.keys()], INCLUDE, at.pmsconnections]);
    return rows.map(r => ({ link: N(r.id), conn: N(r.conn), by: N(r.creator), at: new Date(r.time).getTime(), mark: blinds.get(String(r.num)), text: r.value }));
  }
  // Is a preview or an import of a connection under way?
  const busy = connId => { const r = runs.get(N(connId)); return !!r && r.state === 'running'; };
  // Send what waits for a connection: each change to the PMS, the PMS read again, the ledger given what it holds. One at a time for a connection.
  const sending = new Set(), tried = new Map();
  async function sendWaiting(connId) {
    connId = N(connId);
    if (sending.has(connId)) return { sent: 0, waiting: 0 };
    sending.add(connId);
    const out = { sent: 0, waiting: 0, refused: 0 };
    try {
      const at = await ids(); if (!at.pmschanges || !at.pmsconnections) return out;
      const list = (await changesOf(at, connId, 0, [CH.waiting])); if (!list.length) return out;
      tried.set(connId, now());
      const conn = await connById(at, connId); if (!conn || !conn.pms || !conn.pms.adapter || !conn.company) return out;
      { const perms = await permsOf(at, conn); if (perms.size && ![...perms.values()].some(v => v.perm === 'write')) { out.waiting = list.length; return out; } }      // given to read and no more since the change was made: it waits, and is not sent
      const own = { id: conn.site }, { kinds } = await lastKinds(at, conn), named = await engine.ids();
      const nameOf = new Map((await usersSaid([...named.field.values()])));
      const rewrite = async (ch, by, num, more) => write(async run => { await add(run, own, by, VOID, { voids: ch.link }); await add(run, own, by, INCLUDE, { user_in: at.pmschanges, user_out: ch.obj, num, value: (JSON.stringify(more)) }); });
      for (const ch of list) {
        const me = { id: ch.by }, born = ch.k && M.KINDS[ch.k] && M.KINDS[ch.k].as === 'part' ? ch.k : await engine.bornOf(ch.obj), w = born && conn.pms.adapter.writes && conn.pms.adapter.writes[born], base = { c: connId, set: ch.set, from: ch.from, n: N(ch.n) || 0, ...(ch.k ? { k: ch.k } : {}) };
        if (ch.by !== conn.creator || !w || !(await allowed(me, at))) { await rewrite(ch, ch.by, CH.refused, { ...base, e: 'Only the member who made the connection changes this' }); out.refused++; continue; }
        const id = await engine.pmsIdOf(connId, (M.KINDS[born] && M.KINDS[born].of) || born, ch.obj);
        if (!id) { await rewrite(ch, ch.by, CH.refused, { ...base, e: 'The connection no longer keeps this' }); out.refused++; continue; }
        let client; try { client = await clientOf(own, me, at, conn); } catch (e) { out.waiting++; continue; }
        try { await w.send(client, id, ch.set); }
        catch (e) {
          if (!(e instanceof PmsError)) throw e;
          const gone = e.status >= 400 && e.status < 500 && e.status !== 429 && e.status !== 401 && e.status !== 408, why = (e.said || e.message || '').slice(0, 200);
          if (gone) { await rewrite(ch, ch.by, CH.refused, { ...base, n: base.n + 1, e: why }); out.refused++; log('[pms] a change of one ' + born + ' was not taken by @' + conn.pms.handle + ' through connection ' + connId + ' (' + (e.status || e.kind) + ')'); }
          else { if (why !== (ch.e || '')) await rewrite(ch, ch.by, CH.waiting, { ...base, n: base.n + 1, e: why }); out.waiting++; }      // the same trouble again is not written again
          continue;
        }
        // sent. While a run of the connection is under way the ledger waits for it to end: the change is marked sent, and read back then
        const r = runs.get(connId);
        if ((r && r.state === 'running') || changing.has(connId) || !kinds.length) { if (!ch.s || ch.e) await rewrite(ch, ch.by, CH.waiting, { ...base, s: now() }); out.waiting++; continue; }
        let res = null;
        try {
          const ctx = await ctxOf(conn, client, kinds), raw = await w.read(client, ctx, id), kind = conn.pms.adapter.kinds.find(k => k.born === born), rec = raw && kind ? kind.shape(raw, ctx) : null;
          if (rec) res = await writeOne(at, conn, me, born, [rec], kinds);
        } catch (e) { if (!(e instanceof PmsError) && !(e instanceof Say)) throw e; }
        if (!res) { if (!ch.s) await rewrite(ch, ch.by, CH.waiting, { ...base, s: now() }); out.waiting++; continue; }      // taken by the PMS, not read back yet: tried again
        const lines = Object.keys(ch.set).map(k => { const u = nameOf.get(named.field.get(k)) || {}; return (u.name || k) + ': ' + (String((ch.from || {})[k] || '').slice(0, 300) || 'nothing') + ' → ' + (String(ch.set[k]).slice(0, 300) || 'nothing'); });
        await write(async run => { await add(run, own, ch.by, VOID, { voids: ch.link }); await add(run, own, ch.by, INCLUDE, { user_in: at.pmschanges, user_out: ch.obj, num: CH.taken, value: (lines.join('\n')) }); });
        out.sent++;
        log('[pms] a change of ' + Object.keys(ch.set).length + ' fields of one ' + born + ' by member ' + ch.by + ' was taken by @' + conn.pms.handle + ' through connection ' + connId + ' and read back: ' + (res.chains + 2) + ' chains');
      }
      moved();
      return out;
    } finally { sending.delete(connId); }
  }
  // What waits for any connection is sent again: asked by the clock, at most once in ten minutes for a connection.
  async function sendAllWaiting() {
    const at = await ids(); if (!at.pmschanges || !at.pmsconnections) return 0;
    if (!(await q(`SELECT 1 FROM mench.links l WHERE l.user_in = $1 AND l.num = $2 AND l.type = $3 AND ${LIVE('l')} LIMIT 1`, [at.pmschanges, CH.waiting, INCLUDE])).length) return 0;
    let n = 0;
    for (const r of await q(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY l.user_out`, [at.pmsconnections, INCLUDE])) {
      if (now() - (tried.get(N(r.id)) || 0) < 600000) continue;
      try { n += (await sendWaiting(N(r.id))).sent; } catch (e) { log('[pms] the changes of connection ' + r.id + ' were not sent: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }

  /* live updates: the PMS calls when something changes there */
  // body: { connection, on }. Switched on and off by the member who made the connection.
  async function live(site, me, body) {
    const { at, conn, own } = await mine(me, body.connection), hk = conn.pms && conn.pms.adapter && conn.pms.adapter.hooks, poll = conn.pms && conn.pms.adapter && conn.pms.adapter.poll;
    if (poll && !hk) {      // a mailbox: asked once a minute for new mail while this link stands (tick)
      if (!at.pmswebhook) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
      if (me.viaKey) throw new Refuse(Sx('SayLiveUpdatesAreSwitchedByAMemberSignedInOnThe4vdz', "Live updates are switched by a member signed in on the site"));
      const had = await openOf(q, conn, at.pmswebhook), on = body.on !== false;
      if (on && !had) await write(async run => { await add(run, own, me.id, INCLUDE, { user_in: at.pmswebhook, user_out: conn.id, value: (JSON.stringify({ poll: true })) }); });
      if (!on && had) await write(run => add(run, own, me.id, VOID, { voids: had.link }));
      if (on !== !!had) { moved(); log('[pms] member ' + me.id + ' switched live updates ' + (on ? 'on' : 'off') + ' for connection ' + conn.id); }
      return { ok: true, connection: conn.handle, live: on };
    }
    if (!hk) throw new Say(conn.pms ? Sx('SayCannotCallMenchYet3xht', "{} cannot call Mench yet", conn.pms.name) : Sx('SayThisAppCannotCallMenchYet6n1c', "This app cannot call Mench yet"));
    if (!at.pmswebhook) throw new Say(Sx('SayThisAppIsNotReadyOnThisLedgerYet', "This app is not ready on this ledger yet"));
    if (!conn.company) throw new Say(NEEDS);
    if (me.viaKey) throw new Refuse(Sx('SayLiveUpdatesAreSwitchedByAMemberSignedInOnThe4vdz', "Live updates are switched by a member signed in on the site"));
    const had = await openOf(q, conn, at.pmswebhook), said = e => new Say(e.message + (e.said ? ': ' + e.said : ''));
    let client; try { client = await clientOf(own, me, at, conn); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
    if (body.on === false) {
      if (had) { let j = {}; try { j = JSON.parse(had.text); } catch (e) { j = {}; }
        try { if (j.id) await hk.off(client, j.id); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
        await write(run => add(run, own, me.id, VOID, { voids: had.link })); moved();
        log('[pms] member ' + me.id + ' switched live updates off for connection ' + conn.id); }
      return { ok: true, connection: conn.handle, live: false };
    }
    if (had) return { ok: true, connection: conn.handle, live: true };
    const token = crypto.randomBytes(24).toString('hex');
    let got; try { got = await hk.on(client, hookBase + '/api/pms/hook/' + token); } catch (e) { if (e instanceof PmsError) throw said(e); throw e; }
    await write(async run => { const k = await keys();
      await add(run, own, me.id, INCLUDE, { user_in: at.pmswebhook, user_out: conn.id, num: sitekey.blind(k, at.pmswebhook, token), value: (JSON.stringify({ id: got.id, secret: got.secret, token, ev: crypto.createHash('sha256').update(hk.events.join(' ')).digest('hex').slice(0, 12) })) }); });
    moved();
    log('[pms] member ' + me.id + ' switched live updates on for connection ' + conn.id + ': @' + conn.pms.handle + ' calls for ' + hk.events.length + ' kinds of change');
    return { ok: true, connection: conn.handle, live: true };
  }
  // The calls a connection was switched on for, when the site has come to follow more of them since (Shervin, 22 December 2026, 2:05 pm:
  // "Mench follows Guesty's delete calls"): the subscription it has at its PMS is given the ones asked for now, by itself, once.
  // Kept beside its key (`ev`), so it is not asked about again. Nothing is made where the PMS no longer holds the subscription.
  async function freshCalls() {
    const at = await ids(); let n = 0;
    if (!at.pmswebhook || !at.pmsconnections) return 0;
    for (const l of await q(`SELECT l.id, l.user_out AS conn, l.num, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.num IS NOT NULL AND l.value IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [at.pmswebhook, INCLUDE])) {
      let j = null; try { j = JSON.parse(l.value); } catch (e) { j = null; }
      const conn = j && j.id && j.token ? await connById(at, l.conn) : null, hk = conn && conn.company && conn.pms && conn.pms.adapter && conn.pms.adapter.hooks;
      if (!hk || !hk.again) continue;
      const ev = crypto.createHash('sha256').update(hk.events.join(' ')).digest('hex').slice(0, 12);
      if (j.ev === ev || !(await allowed({ id: conn.creator }, at))) continue;
      try {
        const client = await clientOf({ id: conn.site }, { id: conn.creator }, at, conn);
        if (!(await hk.again(client, j.id, hookBase + '/api/pms/hook/' + j.token))) { log('[pms] the calls of connection ' + conn.id + ' were left as they are: @' + conn.pms.handle + ' holds no such subscription for this address'); continue; }
        await write(async run => { await add(run, { id: conn.site }, conn.creator, VOID, { voids: N(l.id) }); await add(run, { id: conn.site }, conn.creator, INCLUDE, { user_in: at.pmswebhook, user_out: conn.id, num: l.num, value: JSON.stringify({ ...j, ev }) }); });
        moved(); n++;
        log('[pms] @' + conn.pms.handle + ' now calls connection ' + conn.id + ' for ' + hk.events.length + ' kinds of change, deletions among them');
      } catch (e) { log('[pms] the calls of connection ' + conn.id + ' were not widened: ' + String(e && e.message).slice(0, 160)); }
    }
    return n;
  }
  // A call from a PMS: the HTTP status to answer with. A call signed right is answered at once; what it names is read and written afterwards.
  const hookSeen = new Map(), hookLine = new Map(), hookStat = new Map(), hookStop = { at: 0 };
  async function hook(token, headers, raw) {
    const at = await ids();
    if (!at.pmswebhook || !/^[0-9a-f]{48}$/.test(String(token))) return 404;
    const k = await keys(), [l] = await q(`SELECT l.user_out AS conn, l.value FROM mench.links l WHERE l.user_in = $1 AND l.num = $2 AND l.type = $3 AND ${LIVE('l')} ORDER BY l.id DESC LIMIT 1`, [at.pmswebhook, sitekey.blind(k, at.pmswebhook, token), INCLUDE]);
    if (!l) return 404;
    let j = null; try { j = JSON.parse(l.value); } catch (e) { j = null; }
    if (!j || j.token !== token) return 404;
    const conn = await connById(at, l.conn), hk = conn && conn.pms && conn.pms.adapter && conn.pms.adapter.hooks;
    if (!hk) return 404;
    const id = hk.signed(j.secret, headers, raw);
    if (!id) { log('[pms] a call to connection ' + conn.id + ' was not signed by @' + conn.pms.handle + ': refused'); return 401; }
    const stat = hookStat.get(conn.id) || { calls: 0, last: 0, read: 0, event: '' }; hookStat.set(conn.id, stat);
    if (hookStop.at) return 503;                               // this server was asked to stop: the PMS sends the call again in a few seconds, to the one that follows
    if (hookSeen.has(id)) return 200;                          // the same call, sent again
    if (hookSeen.size > 20000) hookSeen.clear();
    hookSeen.set(id, now());
    let body; try { body = JSON.parse(raw); } catch (e) { return 400; }
    const event = String((body && body.event) || '').slice(0, 60), what = hk.route(body);
    stat.calls++; stat.last = now(); stat.event = event;
    if (!what.length) { const why = conn.id + ':' + (what.why || ''); if (!what.why || !lookSaid.has(why)) log('[pms] a call from @' + conn.pms.handle + ' (' + event + ') to connection ' + conn.id + ' names nothing that is read: ' + (what.why ? 'it is with an ' + what.why + ', and only what is said with guests is brought in' : Object.keys(body || {}).slice(0, 12).join(', '))); lookSaid.add(why); return 200; }
    const line = hookLine.get(conn.id) || { items: new Map(), busy: false }; hookLine.set(conn.id, line);
    for (const w of what) if (line.items.size < 5000) line.items.set(w.born + ':' + (w.id || JSON.stringify(w.hint || {})), { ...w, event });
    if (!line.busy) drain(conn.id).catch(e => log('[pms] the calls to connection ' + conn.id + ' were not followed: ' + String(e && e.message).slice(0, 160)));
    return 200;
  }
  async function drain(connId) {
    const line = hookLine.get(connId); if (!line || line.busy) return;
    line.busy = true;
    try {
      while (line.items.size) {
        const r = runs.get(connId);
        if ((r && r.state === 'running') || changing.has(connId) || sending.has(connId)) { await sleep(10000); continue; }      // what a run under way has passed is read when it ends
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
  function readSoon(connId, born, id, hint = {}, event = 'made on Mench', more = {}) {
    const key = N(connId), line = hookLine.get(key) || { items: new Map(), busy: false }; hookLine.set(key, line);
    if (id && line.items.size < 5000 && !line.items.has(born + ':' + id)) line.items.set(born + ':' + id, { born, id: String(id), hint, event, ...more });
    if (!line.busy) drain(key).catch(e => log('[pms] what was made through connection ' + key + ' was not read back: ' + String(e && e.message).slice(0, 160)));
  }
  // A look at a connection's listings between syncs (Shervin, 15 December 2026, 9:05 am: "every other field that we've imported, such
  // as activated on PMS, active, listed, or channel listed on PMS ... if those values change, we're getting the value change as
  // well ... really synchronized nicely and tightly"). The PMS calls when a listing changes, but a call can be lost, and not every
  // change makes it call; a whole read of the listings comes every six hours. In between, every ten minutes, the PMS's own list
  // of listings is read (a few requests) and each listing is compared, field by field, with what the ledger holds of it: one
  // that differs, in a field of its own or in a custom field, or that the ledger does not hold yet, is read again on its own,
  // in the same line a call's record is read in (since 22 December 2026 its tags, amenities, channels, types, owners and multi-unit
  // are compared as well). Nothing is written by the look itself. A listing that still differs after it
  // was read again for what the list shows is not read a second time for it: it is left to the next sync.
  const LOOKED = 'a look at the listings', GLANCE = 600000, lastGlance = new Map(), glancing = new Set(), glanced = new Map(), lookSaid = new Set();
  async function glance(at, conn, me, kinds) {
    const adapter = conn.pms.adapter, look = adapter.glance && adapter.glance.Listings, kind = adapter.kinds.find(k => k.born === 'Listings');
    if (!look || !kind || !kinds.some(k => k.born === 'Listings')) return 0;
    const held = await engine.heldOf(conn.id, 'Listings');
    if (!held.size) return 0;                                  // nothing brought in yet: the import's to do
    const client = await clientOf({ id: conn.site }, me, at, conn), ctx = await ctxOf(conn, client, kinds), E = await engine.ids();
    const fid = new Map(M.keysOf('Listings').filter(k => !M.partKeys('Listings').has(k)).map(k => [k, N(E.field.get(k))]).filter(x => x[1]));
    const marks = kinds.some(k => k.born === 'ListingCustomFields') ? await engine.customUsers(conn.id, 'ListingCustomFields') : new Map();
    // its tags, amenities, channels and types, its owners and its multi-unit (22 December 2026, 2:05 pm: the look "compares everything")
    const apart = await engine.placesOf(conn.id, 'Listings', kinds.map(k => k.born));
    const changed = [], why = new Map(), said = k => why.set(k, (why.get(k) || 0) + 1), which = [];
    let seen = 0;
    for await (const rows of look(client, ctx)) for (const raw of rows || []) {
      let rec = null; try { rec = kind.shape(raw, ctx); } catch (e) { rec = null; }
      if (!rec || rec.unchanged || rec.id === undefined || rec.id === null || rec.id === '') continue;
      seen++;
      const h = held.get(String(rec.id)), mine = f => (h && h.values.get(f)) || [];
      let differs = '', ofList = false;                      // ofList: a value only the list's copy shows, which can lag behind what the listing holds
      if (!h) differs = 'new';
      else {
        for (const [key, f] of fid) { const text = sayValue((rec.fields || {})[key]); if (text !== '' ? !mine(f).includes(text) : mine(f).length > 0) { differs = key; break; } }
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
      // that differs there is a change. Until 22 December 2026 the copies of four rooms, which still showed values that neither
      // they nor their multi-unit held, were found "different" again after every restart
      if (ofList && adapter.glance.custom) {
        const held$ = new Map((await adapter.glance.custom(client, rec.id).catch(e => { if (e instanceof PmsError && e.kind !== 'pair' && e.kind !== 'busy') return []; throw e; })).map(x => [String(x.id), sayValue(x.value)]));
        if ([...marks].every(([id, u]) => { const text = held$.get(id) || '', own = mine(u); return text !== '' ? own.includes(text) : own.length === 0; })) continue;
      }
      changed.push(String(rec.id)); said(differs); if (h && which.length < 5) which.push(h.obj);
    }
    for (const id of changed.slice(0, 80)) readSoon(conn.id, 'Listings', id, {}, LOOKED);
    if (changed.length) log('[pms] a look at the ' + seen + ' listings of connection ' + conn.id + ' found ' + changed.length + ' that differ from what the ledger holds (' + [...why].map(([k, n]) => k + ' ' + n).join(', ') + (which.length ? '; user ' + which.join(', ') + (changed.length > which.length ? ' ...' : '') : '') + '): ' + Math.min(80, changed.length) + ' are read again');
    else if (!lookSaid.has(conn.id)) log('[pms] a look at the ' + seen + ' listings of connection ' + conn.id + ': each as the ledger holds it. They are looked at every ten minutes; only a look that finds a change is said from here on');
    lookSaid.add(conn.id);
    return changed.length;
  }
  // A record read on its own that holds a value in a field its connection has not met (its operator added the field at the PMS
  // since the fields were last read): the fields are read first, one request, so the value has a user to be written from. Until
  // 15 December 2026 such a value was passed over, and the record's fingerprint said it had been written (apps/3900164.pmsimport.js, print).
  // An id the PMS does not define for this kind (a booking's field that sits on a listing) is asked about once while the server runs.
  function again(connId, item, wait) {
    const line = hookLine.get(connId) || { items: new Map(), busy: false }; hookLine.set(connId, line);
    const key = item.born + ':' + (item.id || JSON.stringify(item.hint || {})), next = { ...item, tries: (item.tries || 0) + 1 };
    line.later = line.later || new Map(); line.later.set(key, next);
    const t = setTimeout(() => { if (hookStop.at || !line.later.delete(key)) return; if (!line.items.has(key)) line.items.set(key, next); if (!line.busy) drain(connId).catch(() => {}); }, wait / quick);
    if (t.unref) t.unref();
  }
  // The calls that wait when the server is asked to stop (every push restarts it): those behind a run under way, the one being
  // read, and those to be asked for again. Kept on their connection, a private value under @PMSCallsWaiting, written as its
  // member, and taken up by the server that follows, which takes the link back. Until 15 December 2026 they were lost.
  async function keepCalls() {
    hookStop.at = now();
    const at = await ids();
    if (!at.pmscallswaiting) return 0;
    let n = 0;
    for (const [connId, line] of hookLine) {
      const items = [...(line.now ? [line.now] : []), ...line.items.values(), ...(line.later ? line.later.values() : [])].slice(0, 400)
        .filter(w => !w.check)                                  // (what a whole read left out is found again by the next one)
        .map(w => ({ born: w.born, id: w.id || '', hint: w.hint && Object.keys(w.hint).length ? w.hint : undefined, event: w.event || '', tries: w.tries || undefined, gone: w.gone || undefined }));
      if (!items.length) continue;
      const conn = await connById(at, connId);
      if (!conn) continue;
      await write(run => add(run, { id: conn.site }, conn.creator, INCLUDE, { user_in: at.pmscallswaiting, user_out: conn.id, value: (JSON.stringify(items)) }));
      n += items.length; line.items.clear(); if (line.later) line.later.clear();
    }
    if (n) log('[pms] ' + n + ' calls that were waiting are kept for the server that follows');
    return n;
  }
  async function takeCalls() {
    const at = await ids();
    if (!at.pmscallswaiting) return 0;
    let n = 0;
    const waits = [];
    for (const l of await q(`SELECT l.id, l.user_out, l.creator, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.user_out IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [at.pmscallswaiting, INCLUDE])) {
      const conn = await connById(at, l.user_out);
      let items = []; try { items = JSON.parse(l.value); } catch (e) { items = []; }
      await write(run => add(run, { id: conn ? conn.site : 0 }, N(l.creator), VOID, { voids: N(l.id) }));
      if (!conn || !Array.isArray(items)) continue;
      const line = hookLine.get(conn.id) || { items: new Map(), busy: false }; hookLine.set(conn.id, line);
      for (const w of items) {
        if (!w || !w.born || line.items.size >= 5000) continue;
        line.items.set(w.born + ':' + (w.id || JSON.stringify(w.hint || {})), { born: String(w.born), id: String(w.id || ''), hint: w.hint && typeof w.hint === 'object' ? w.hint : {}, event: String(w.event || '').slice(0, 60), tries: N(w.tries) || 0, ...(w.gone === true ? { gone: true } : {}) }); n++;
      }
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
    const ck = M.CUSTOM[born], dk = ck && conn.pms.adapter.kinds.find(k => k.born === ck);
    if (!dk || !dk.pull || !dk.shape || !kinds.some(k => k.born === ck)) return;
    const seen = [...new Set(recs.flatMap(r => (r && r.custom) || []).filter(x => x && sayValue(x.value) !== '').map(x => String(x.id)))];
    if (!seen.length) return;
    const known = await engine.customIds(conn.id, ck), key = conn.id + ':' + ck, skip = notFields.get(key) || new Set();
    const news = seen.filter(id => !(known && known.has(id)) && !skip.has(id));
    if (!news.length) return;
    const defs = [];
    for await (const page of dk.pull(client, ctx)) for (const raw of page || []) { const d = dk.shape(raw, ctx); if (d) defs.push(d); }
    const defined = new Set(defs.map(d => String(d.id)));
    for (const id of news) if (!defined.has(id)) skip.add(id);
    if (notFields.size > 500) notFields.clear();
    notFields.set(key, skip);
    if (!news.some(id => defined.has(id))) return;
    const res = await writeOne(at, conn, me, ck, defs, kinds);
    log('[pms] one ' + born + ' of connection ' + conn.id + ' held a value in a field not read yet: its ' + ck + ' were read first, ' + res.chains + ' chains');
  }
  async function readOne(connId, item) {
    const at = await ids(), conn = await connById(at, connId);
    if (!conn || !conn.pms || !conn.pms.adapter || !conn.company) return;
    const me = { id: conn.creator }, kind = conn.pms.adapter.kinds.find(k => k.born === item.born), read = conn.pms.adapter.one && conn.pms.adapter.one[item.born];
    if (!kind || !(read || item.gone || item.check) || !(await allowed(me, at))) return;
    const { kinds } = await lastKinds(at, conn);
    if (!kinds.some(k => k.born === item.born)) return;      // a kind its member left out of the import stays out
    const client = await clientOf({ id: conn.site }, me, at, conn), ctx = await ctxOf(conn, client, kinds);
    // a call about a booking's money names the booking by its id alone, and the list that carries its money is asked by its code:
    // the code is the one the ledger holds for it (15 December 2026: every such call had been left to the next update)
    let hint = item.hint || {};
    if (item.born === 'Reservations' && item.id && !hint.code && !hint.createdAt) {
      const obj = await engine.objOf(connId, 'Reservations', item.id), f = obj ? N((await engine.ids()).field.get('ConfirmationCode')) : 0;
      const code = f ? (await engine.valuesOf(connId, obj, [f])).get(f) : '';
      if (code) hint = { ...hint, code: String(code) };
    }
    if (item.gone || item.check) return goneOne(at, conn, me, client, kinds, item);
    hint = { ...hint, last: (item.tries || 0) >= 2, tried: [] };
    let raw = null;
    try { raw = await read(client, ctx, item.id, hint); } catch (e) { if (!(e instanceof PmsError) || e.kind !== 'missing') throw e; }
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
    const res = await writeOne(at, conn, me, item.born, [rec], kinds), stat = hookStat.get(connId); if (stat) stat.read++;
    log((item.event === 'made on Mench' ? '[pms] one ' + item.born + ' made on Mench through connection ' + connId + ' was read back from @' + conn.pms.handle : item.event === LOOKED ? '[pms] one ' + item.born + ' of connection ' + connId + ' that a look found changed was read again from @' + conn.pms.handle : '[pms] a call from @' + conn.pms.handle + ' (' + item.event + ') about one ' + item.born + ' of connection ' + connId) + ': ' + (res.made ? 'new' : res.changed || res.posts ? 'changed' : 'the same') + ', ' + res.chains + ' chains'
      + (res.made && hint.tried.length > 1 ? ', found by ' + hint.tried[hint.tried.length - 1] : '') + (about.length ? '; ' + about.join(', ') + ' it names read first' : ''));
  }
  // What a record names and the ledger does not hold yet is read and written before it, so it is tied to it from the start (Shervin,
  // 22 December 2026: a new guest's first question names a booking, and that booking a guest, that no call had told of yet). Two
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
    const is = ask ? await ask(client, item.id) : false;
    if (is === true || (is === undefined && !item.gone)) {
      // still given a moment after the call: asked again, as any other call is
      if (item.gone && (item.tries || 0) < 2) { again(conn.id, item, item.tries ? 120000 : 20000); return false; }
      if (item.gone) log('[pms] a call from @' + conn.pms.handle + ' (' + item.event + ') said one ' + item.born + ' of connection ' + conn.id + ' was deleted, and it is still there: left as it is');
      if (stillThere.size > 20000) stillThere.clear();
      stillThere.set(key, now());
      return false;
    }
    const res = await writeOne(at, conn, me, item.born, null, kinds, String(item.id));
    if (res.marked) log('[pms] one ' + item.born + ' of connection ' + conn.id + ' that @' + conn.pms.handle + ' no longer has is marked as deleted there (' + (item.event || 'asked by its id') + '): ' + res.chains + ' chains');
    return res.marked > 0 || res.was;
  }
  // After a whole read: the records the ledger holds that the PMS's list left out are asked for by their id, some of them each time,
  // at random, so a long list of them is worked through however often the server restarts. One found there is not asked for again for
  // twenty hours. Only of the kinds the PMS can be asked about.
  const LOST_MOST = 40;
  function checkLost(conn, lost) {
    const can = (conn.pms.adapter.there) || {}; let n = 0;
    for (const [born, ids$] of lost || []) {
      if (!can[born]) continue;
      const open$ = ids$.filter(id => !(stillThere.get(conn.id + ':' + born + ':' + id) > now() - 20 * 36e5));
      for (let i = open$.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [open$[i], open$[j]] = [open$[j], open$[i]]; }
      const some = open$.slice(0, LOST_MOST); n += some.length;
      for (const id of some) readSoon(conn.id, born, id, {}, 'left out of a whole read', { check: true });
      if (some.length) log('[pms] ' + ids$.length + ' ' + born + ' of connection ' + conn.id + ' were not in the list @' + conn.pms.handle + ' gave: ' + some.length + ' are asked for by their id');
    }
    return n;
  }
  // The preview as far as it has come, for the member who owns the connection.
  async function report(site, me, handle) {
    const { conn } = await mine(me, handle), r = runs.get(conn.id);
    if (!r) return { ok: true, connection: conn.handle, run: null, kinds: [] };
    // a run that has just ended may not have counted what the connection now holds yet: it is counted here then
    const held = r.what === 'import' && r.state !== 'running' ? r.totals || await engine.totals(conn.id).catch(() => null) : null;
    const t = held ? { properties: held.properties, people: held.people, reservations: held.reservations, posts: held.posts || 0 } : undefined;
    return { ok: true, connection: conn.handle, name: conn.name, run: brief(r), totals: t, site: await siteSaid(conn.site, site), holders: r.holders || [],
      kinds: r.what === 'import' ? r.kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover, about: k.about, state: k.state, total: k.total, exact: k.exact, read: k.read, made: k.made, matched: k.matched, changed: k.changed, same: k.same, failed: k.failed, gone: k.gone, placed: k.placed || 0, posts: k.posts || 0, left: k.left || 0, missing: k.missing || undefined, chains: k.chains, note: k.note,
          opens: ['object', 'post'].includes((M.KINDS[k.born] || {}).as) }))
        : r.kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover, about: k.about, state: k.state, total: k.total, exact: k.exact, sampled: k.sampled, note: k.note, fields: k.fields, can: k.can, have: k.have, est: k.est, required: k.required, matched: k.matched, left: k.left || undefined, missing: k.missing || undefined })) };
  }

  // For Test Cases (apps/3904955.js): is the model whole, when was the schedule last looked at, and does any connection's last
  // import stand stopped on an error or cut short. Handles and states only: nothing a connection holds.
  async function health() {
    const at = await ids(), E = await engine.ids(), out = { ready: !!E.ready, lacks: E.lacks || [], connections: 0, running: 0, troubled: [], looked, every };
    if (!at.pmsconnections) return out;
    const rows = await q(`SELECT c.id, c.handle FROM mench.links l JOIN mench.users c ON c.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY c.id`, [at.pmsconnections, INCLUDE]);
    out.connections = rows.length;
    for (const c of rows) {
      const r = runs.get(N(c.id));
      if (r && r.state === 'running') { if (r.what === 'import') out.running++; continue; }
      const cut = await engine.marked(N(c.id)).catch(() => null), last = cut ? null : await engine.lastReport(N(c.id)).catch(() => null);
      if (cut) out.troubled.push({ handle: c.handle, cut: true, why: Sx('SayItsImportWasCutShortAndHasNotBeenTakenUpAgai9grj', "its import was cut short and has not been taken up again") });      // (cut: a server that is still starting takes it up as its start ends)
      else if (last && last.data && last.data.state === 'failed') out.troubled.push({ handle: c.handle, why: Sx('SayItsLastImportStoppedOnAnError3ijm', "its last import stopped on an error") });
    }
    return out;
  }

  /* ---------- licenses (Shervin, 14 December 2026, 2:29 am) ----------
     "The only way you want to allow the user to set the license is if you can sync it back to the PMS." A listing's license is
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
    for (const r of await q(`SELECT l.user_out, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.creator = $3 AND l.type = $4 AND l.num IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [kindId, objIds.map(N), c.id, INCLUDE])) {
      const id = String(r.value || '').split('\n')[0]; if (id) out.set(N(r.user_out), page(id));
    }
    return out;
  }
  // Synchronize: every license read again now, through each of the member's own connections that reads them (a light read:
  // a few requests for all the listings). One under way already is left to finish. Gives { started, busy, off }.
  async function licenseSync(site, me) {
    if (!me || me.viaKey) throw new Refuse(Sx('SayLicensesAreSynchronizedByAMemberSignedInOnTh9par', "Licenses are synchronized by a member signed in on the site, not through a key"));
    const at = await ids(), all = await pmss(at), out = { started: [], busy: [], off: [] };
    if (!(await allowed(me, at))) return out;
    for (const conn of await connectionsOf(me, at, all)) {
      const ad = conn.pms && conn.pms.adapter; if (!ad || !offers(ad).some(k => k.born === LICENSES) || !conn.company) continue;
      const { kinds } = await lastKinds(at, conn), pick = kinds.filter(k => k.born === LICENSES || (M.KINDS[k.born] || {}).as === 'self');
      if (!pick.some(k => k.born === LICENSES)) { out.off.push(conn.handle); continue; }
      const had = runs.get(conn.id);
      if ((had && had.state === 'running') || changing.has(conn.id)) { out.busy.push(conn.handle); continue; }
      if (!within(starts, me.id, 30)) throw new Say(Sx('SayThatIsALotOfImportsInOneHourTryAgainALittleL239c', "That is a lot of imports in one hour. Try again a little later"));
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
  /* Where each of these listings is at its PMS, for one part of it (Shervin, 15 December 2026, 8:56 am: "the dynamic URL of
     that PMS ... that points to the custom fields of that listing on that PMS ... a dynamic PMS kind of URL format"): each
     PMS's adapter says where a kind of record lives there (its pages, by the kind's born handle), and the listing's id at
     that PMS is what the connection that brought it in wrote. `kind`: the part asked for (ListingCustomFields); where a PMS
     has no page of its own for it, the listing's page. Through the member's connections, own and shared.
     Gives Map(listing → { url, pms, connection, own: true where the PMS has a page for that part }). */
  // `of`: the kind the objects are (a listing's page for a listing kind of page, as its custom fields; a booking's own page)
  async function listingPages(me, kind, objIds, of = 'Listings') {
    const at = await ids(), out = new Map(); if (!me || !objIds.length || !at.pmsconnections) return out;
    const all = await pmss(at), kindId = (await engine.ids()).kind.get(of); if (!kindId) return out;
    const own = await connectionsOf(me, at, all), conns = [...own, ...(await sharedWith(me, at, all)).filter(x => !own.some(o => o.id === x.id))];
    for (const c of conns) {
      const ad = c.pms && c.pms.adapter, page = ad && ad.pages && (ad.pages[kind] || (of === 'Listings' ? ad.pages.Listings : null)); if (!page) continue;
      const left = objIds.map(N).filter(id => !out.has(id)); if (!left.length) break;
      for (const r of await q(`SELECT l.user_out, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.creator = $3 AND l.type = $4 AND l.num IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [kindId, left, c.id, INCLUDE])) {
        const id = String(r.value || '').split('\n')[0].trim(); if (id && !out.has(N(r.user_out))) out.set(N(r.user_out), { url: page(id), pms: c.pms.name, connection: c.handle, own: !!ad.pages[kind] });
      }
    }
    return out;
  }
  /* Records read again from their PMS, now, and written as a call from it would be (Unassign; Shervin, 16 December 2026,
     1:48 am: "tries to find the reservations on Guesty that are unassigned"): `objs` [{ id: the user it is on Mench, code:
     a booking's confirmation code, which Guesty's list is narrowed by }], each read through a connection of the member's
     that keeps it. What its PMS no longer gives is `gone`. A connection whose import is running is passed over: it reads
     them itself. { read, changed, gone: [ids], skipped } */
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
      const rows = await q(`SELECT l.user_out, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = ANY($2::bigint[]) AND l.creator = $3 AND l.type = $4 AND l.num IS NOT NULL AND ${LIVE('l')} ORDER BY l.id`, [kindId, left, c.id, INCLUDE]);
      if (!rows.length) continue;
      const run = runs.get(c.id); if ((run && run.state === 'running') || changing.has(c.id)) { out.skipped += rows.length; continue; }
      const { kinds } = await lastKinds(at, c); if (!kinds.some(k => k.born === born)) continue;
      const client = await clientOf({ id: c.site }, { id: c.creator }, at, c), ctx = await ctxOf(c, client, kinds), kind = ad.kinds.find(k => k.born === born);
      for (const r of rows) {
        const id = N(r.user_out), pmsId = String(r.value || '').split('\n')[0].trim(), o = want.get(id) || {};
        if (!pmsId || done.has(id)) continue;
        done.add(id);
        const raw = await ad.one[born](client, ctx, pmsId, { code: o.code || '' });
        if (!raw) { out.gone.push(id); continue; }
        const rec = kind ? kind.shape(raw, ctx) : null; if (!rec) continue;
        const res = await writeOne(at, c, { id: c.creator }, born, [rec], kinds);
        out.read++; if (res && res.chains) out.changed++;
      }
    }
    return out;
  }
  return { isPms, customFields, mapCustom, auditCustom, keepCalls, takeCalls, freshCalls, licensing, listingPages, reread, licenseFields, workspaces, workspaceDo, workspaceCount, runsTeam, teamsReady: ids, projectsAmong, projectsOf, project, projects, currencies: async () => new Set((await choiceLists()).currencies.map(c => c.handle.toLowerCase())), runsWhat, scopeOf, nowOf, forgetNow, onChange, Refuse, state, decide, connect, remove, permit, sync, preview, report, coverage, importNow, stop, resume, objects, occupancy, update, schedule, tick, watch, companies, setCompany, settings, health, profileOf, loop, record, sendWaiting, live, hook, readSoon, readable, overview, engine, signin, oauthBack, startedAt,
    mine, reach, clientFor, ofApp, stand, onHome, take, permOf, keptOf, keep: keep$, foundBy, busy, hookBase, note: note$, notesOf, adapterOf: conn => (conn && conn.pms && conn.pms.adapter) || null };
};
module.exports.coverage = coverage;
module.exports.LISTS = LISTS;
module.exports.teamTree = teamTree;
module.exports.TEAMS_UP = TEAMS_UP;
module.exports.TEAMS_DOWN = TEAMS_DOWN;
