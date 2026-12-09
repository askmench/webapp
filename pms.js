// PMS Importer (@PMSImporter): a member connects the property management systems they use, and what those hold is
// brought onto the ledger (Shervin, 8 December 2026). This file is the ledger's side of it; how one PMS is asked is a
// file of its own (guesty.js). Nothing here has a table of its own: a connection, its credentials and its token are
// users and links like everything else.
//
//   @PMSApps          the PMSs, in the ledger's order. One is connectable when this code has an adapter for the handle it
//                     was born with, and the ledger lists the fields that adapter asks for
//   @PMSCredentials   those fields. A PMS lists the ones it needs under itself, in the order they are asked
//   a connection      a user the member makes ("Guesty Canada"), placed under @PMSConnections and under its PMS. A member
//                     has as many as they like, several of one PMS or of different ones
//   its credentials   the value of the link that places the connection under each field, sealed under the connection's own
//                     key (seal.js). Never sent to a browser, never logged
//   its token         what the PMS gives for the credentials, kept the same way under @PMSAccessToken and used until it
//                     ends, so a server that restarts does not ask for another
//   its account       which account of the PMS it signs in to, sealed under @PMSAccount, with a blind index so the same
//                     account is not connected twice by one member
//   removing one      voids its place on the lists, its credentials and its token. The user stays, and so does everything
//                     it imported: an import is written as the connection, which is how each data point says where it came from
//   a preview         counts what a connection holds, kind by kind (@PMSObjects), and which fields the account really
//                     fills. It writes nothing, and keeps the names of fields only, never a value
//
// Who: the member who made a connection. While @PMSImporter sits under a superpower, only administrators; unlink it there
// and every member may connect their own.
'use strict';
const { BORN, idsOf } = require('./born');
const { PmsError } = require('./guesty');
const N = Number;
const INCLUDE = 4230, VOID = 44395, USER = 12274;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const LISTS = ['PMSImporter', 'PMSApps', 'PMSConnections', 'PMSCredentials', 'PMSObjects', 'PMSAccessToken', 'PMSAccount'];
const oneLine = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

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

module.exports = ({ pool, q, pub, seal, keys, freeHandle, admins = new Set(), adapters = [], log = () => {}, now = Date.now, moved = () => {} }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const tries = new Map();                                   // pairs tried an hour by one member: a wrong pair is not guessed at
  const within = (map, id, most) => { const t = now(), had = (map.get(id) || []).filter(x => t - x < 3600000); if (had.length >= most) return false; if (map.size > 5000) map.clear(); map.set(id, [...had, t]); return true; };
  const looks = new Map();                                   // previews an hour by one member: each costs the PMS a few hundred requests
  const runs = new Map();                                    // connection id → its preview, in memory only: a preview writes nothing
  const adapterFor = u => adapters.find(a => a.born.toLowerCase() === u.born || a.born.toLowerCase() === String(u.handle).toLowerCase()) || null;
  const word = u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || '' });
  const WORD = a => `${a}.id, ${a}.handle, ${BORN(a)} AS born, ${a}.name, coalesce(${a}.cover, '') AS cover, split_part(coalesce(${a}.bio, ''), E'\\n', 1) AS about`;

  // The users this file reads by the handles they were born with: { handle in lower case: id }. Empty until registry.js has written them.
  const ids = () => idsOf(q, LISTS);
  // While the app sits under a superpower it is for administrators; the ledger says so, not this code.
  async function gated(app) {
    return !!app && (await q(`SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = $1 AND x.type = $2 AND ${LIVE('x')} AND ${BORN('g')} LIKE 'superpowerof%' LIMIT 1`, [app, INCLUDE])).length > 0;
  }
  const allowed = async (me, at) => !!me && (admins.has(me.id) || !(await gated(at.pmsimporter)));

  // The PMSs as the ledger lists them, each with the fields it asks for and whether this code can speak to it.
  async function pmss(at) {
    if (!at.pmsapps) return [];
    const rows = await q(`SELECT ${WORD('u')} FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY l.num NULLS LAST, l.id`, [at.pmsapps, INCLUDE]);
    const fields = rows.length && at.pmscredentials ? await q(`SELECT f.user_in AS pms, ${WORD('x')} FROM mench.links f JOIN mench.users x ON x.id = f.user_out
      WHERE f.user_in = ANY($1::bigint[]) AND f.type = $2 AND ${LIVE('f')} AND EXISTS (SELECT 1 FROM mench.links s WHERE s.user_in = $3 AND s.user_out = f.user_out AND s.type = $2 AND ${LIVE('s')})
      ORDER BY f.num NULLS LAST, f.id`, [rows.map(r => r.id), INCLUDE, at.pmscredentials]) : [];
    return rows.map(r => {
      const adapter = adapterFor(r), listed = fields.filter(f => N(f.pms) === N(r.id));
      // what is asked for: the fields the adapter needs, each as the ledger names it. One the ledger does not list leaves the PMS unconnectable
      const asks = adapter ? adapter.asks.map(a => { const f = listed.find(x => x.born === a.born.toLowerCase()); return f ? { ...word(f), key: a.key, secret: !!a.secret } : null; }) : [];
      return { ...word(r), adapter: adapter && asks.every(Boolean) ? adapter : null, asks: asks.filter(Boolean), where: adapter ? adapter.where || '' : '' };
    });
  }

  // The connections a member made that are still on the list, newest last, each with the PMS that lists it.
  async function connectionsOf(me, at, all) {
    if (!me || !at.pmsconnections || !all.length) return [];
    const rows = await q(`SELECT c.id, c.handle, c.name, coalesce(c.cover, '') AS cover, c.creator, p.user_in AS pms, (SELECT bc.time FROM mench.chains bc WHERE bc.id = c.id) AS since
      FROM mench.links l JOIN mench.users c ON c.id = l.user_out JOIN mench.links p ON p.user_out = c.id AND p.user_in = ANY($3::bigint[]) AND p.type = $2 AND ${LIVE('p')}
      WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} AND c.creator = $4 ORDER BY c.id`, [at.pmsconnections, INCLUDE, all.map(p => p.id), me.id]);
    return rows.map(r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, creator: N(r.creator), since: r.since, pms: all.find(p => p.id === N(r.pms)) }));
  }
  const openOf = async (run, conn, field) => {                // the latest sealed value a connection holds under a field, opened. Null when there is none, or it does not open here
    const [l] = await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} AND value ~ $4 ORDER BY id DESC LIMIT 1`, [field, conn.id, INCLUDE, seal.SEALED_SQL]);
    if (!l) return null;
    try { const key = await seal.memberKey(run, await keys(), conn.id); return key ? { link: N(l.id), text: seal.open(key, field, conn.id, l.value) } : null; } catch (e) { return null; }
  };

  async function write(work) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); moved(); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  const add = async (run, site, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [site.id, by, type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);

  // What the page opens with: may this member use it, the PMSs, and their own connections. Never a credential.
  async function state(site, me) {
    const at = await ids();
    if (!at.pmsimporter || !at.pmsapps) return { ok: true, ready: false, allowed: false, pmss: [], connections: [] };
    const all = await pmss(at), may = await allowed(me, at), mine = may ? await connectionsOf(me, at, all) : [];
    const accounts = new Map();
    for (const c of mine) { const a = at.pmsaccount ? await openOf(q, c, at.pmsaccount) : null; accounts.set(c.id, a ? a.text.split('\n')[1] || '' : ''); }
    return { ok: true, ready: true, allowed: may, signedIn: !!me, gated: await gated(at.pmsimporter),
      pmss: all.map(p => ({ handle: p.handle, name: p.name, cover: p.cover, about: p.about, connectable: !!p.adapter, where: p.where, asks: p.asks.map(a => ({ handle: a.handle, name: a.name, cover: a.cover, about: a.about, secret: a.secret })) })),
      connections: mine.map(c => ({ handle: c.handle, name: c.name, cover: c.cover, since: c.since, account: accounts.get(c.id) || '', pms: c.pms ? { handle: c.pms.handle, name: c.pms.name, cover: c.pms.cover } : null, run: brief(runs.get(c.id)) })) };
  }

  // Connect: the pair is tried with the PMS, and only when it is accepted is the connection written, with the pair sealed.
  async function connect(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    const at = await ids();
    if (!at.pmsimporter || !at.pmsconnections || !at.pmsaccesstoken || !at.pmsaccount) throw new Say('PMS Importer is not ready on this ledger yet');
    if (!(await allowed(me, at))) throw new Refuse('PMS Importer is open to administrators for now');
    const all = await pmss(at), want = String(body.pms || '').replace(/^@/, '').toLowerCase(), pms = all.find(p => p.handle.toLowerCase() === want);
    if (!pms) throw new Say('That is not one of the PMSs');
    if (!pms.adapter) throw new Say('@' + pms.handle + ' cannot be connected yet');
    const name = oneLine(body.name, 60);
    if (name.length < 2) throw new Say('Give the connection a name, such as "' + pms.name + ' Canada"');
    const typed = body.values && typeof body.values === 'object' ? body.values : {}, creds = {};
    for (const a of pms.asks) { const v = String(typed[a.handle] ?? typed[a.handle.toLowerCase()] ?? '').trim(); if (!v) throw new Say('Enter the ' + a.name); if (v.length > 400) throw new Say('The ' + a.name + ' is too long'); creds[a.key] = v; }
    const wrong = pms.adapter.looksRight(creds);
    if (wrong) throw new Say(wrong);
    if (!within(tries, me.id, 12)) throw new Say('That is a lot of tries in one hour. Try again a little later');
    let token, account;
    try { token = await pms.adapter.issue(creds); account = await pms.adapter.account(pms.adapter.open({ lane: 'connect:' + me.id + ':' + now(), token: token.token })); }
    catch (e) { if (e instanceof PmsError) throw new Say(e.message + (e.kind === 'refused' ? ': this pair may not read the account' : '')); throw e; }
    const k = await keys(), blind = seal.blind(k, at.pmsaccount, pms.id + ':' + account.id);
    const made = await write(async run => {
      // one account of a PMS, one connection for a member: found by the blind index, among the connections still on the list
      const [had] = await run(`SELECT c.handle FROM mench.links a JOIN mench.users c ON c.id = a.user_out AND c.creator = $3
        WHERE a.user_in = $1 AND a.num = $2 AND a.type = $4 AND ${LIVE('a')} AND EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $5 AND l.user_out = c.id AND l.type = $4 AND ${LIVE('l')}) LIMIT 1`, [at.pmsaccount, blind, me.id, INCLUDE, at.pmsconnections]);
      if (had) throw new Say('This ' + pms.name + ' account is already connected, as @' + had.handle);
      const handle = await freeHandle(run, name), cover = /^https?:/i.test(pms.cover) || !pms.cover ? 'far fa-plug' : pms.cover;
      const id = await add(run, site, me.id, USER, { value: '@' + handle + '\n' + cover + '\n' + name + '\nA ' + pms.name + ' account connected through PMS Importer. What it imports is written as this user.' });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsconnections, user_out: id });
      await add(run, site, me.id, INCLUDE, { user_in: pms.id, user_out: id });
      const key = await seal.memberKey(run, k, id, true);
      for (const a of pms.asks) await add(run, site, me.id, INCLUDE, { user_in: a.id, user_out: id, value: seal.seal(key, a.id, id, creds[a.key]) });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccesstoken, user_out: id, value: seal.seal(key, at.pmsaccesstoken, id, JSON.stringify({ t: token.token, u: token.until })) });
      await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccount, user_out: id, num: blind, value: seal.seal(key, at.pmsaccount, id, account.id + '\n' + oneLine(account.name, 120)) });
      return { id, handle };
    });
    log('[pms] member ' + me.id + ' connected @' + pms.handle + ' as @' + made.handle + ' (user ' + made.id + ')');
    return { ok: true, connection: made.handle, name, pms: pms.handle, account: oneLine(account.name, 120) };
  }

  // One of the member's own connections, by its handle, with its PMS. Refused for anyone else.
  async function mine(me, handle) {
    if (!me) throw new Refuse('Sign in first');
    const at = await ids();
    if (!(await allowed(me, at))) throw new Refuse('PMS Importer is open to administrators for now');
    const all = await pmss(at), want = String(handle || '').replace(/^@/, '').toLowerCase(), conn = (await connectionsOf(me, at, all)).find(c => c.handle.toLowerCase() === want);
    if (!conn) throw new Say('That is not one of your connections');
    return { at, conn };
  }

  // The connection's token: the one kept on the ledger while it lasts, otherwise a new one for its sealed credentials,
  // kept in the old one's place. `renew` is the same without looking at what is kept, for a token the PMS stopped taking.
  const asking = new Map();                                   // one request for a token at a time for a connection: a pair has few a day
  async function tokenOf(site, me, at, conn, fresh = false) {
    if (asking.has(conn.id)) return asking.get(conn.id);
    const work = (async () => {
      const kept = await openOf(q, conn, at.pmsaccesstoken);
      let had = null; try { had = kept ? JSON.parse(kept.text) : null; } catch (e) { had = null; }
      if (!fresh && had && had.t && N(had.u) > now()) return String(had.t);
      const creds = {};
      for (const a of conn.pms.asks) { const v = await openOf(q, conn, a.id); if (!v) throw new Say('This connection\'s credentials can no longer be opened. Remove it and connect again'); creds[a.key] = v.text; }
      let got; try { got = await conn.pms.adapter.issue(creds); } catch (e) { if (e instanceof PmsError) throw new Say(e.message); throw e; }
      await write(async run => {
        const key = await seal.memberKey(run, await keys(), conn.id, true);
        for (const l of await run(`SELECT id FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND ${LIVE('mench.links')} ORDER BY id`, [at.pmsaccesstoken, conn.id, INCLUDE])) await add(run, site, me.id, VOID, { voids: N(l.id) });
        await add(run, site, me.id, INCLUDE, { user_in: at.pmsaccesstoken, user_out: conn.id, value: seal.seal(key, at.pmsaccesstoken, conn.id, JSON.stringify({ t: got.token, u: got.until })) });
      });
      log('[pms] a new token for connection ' + conn.id);
      return got.token;
    })();
    asking.set(conn.id, work);
    try { return await work; } finally { asking.delete(conn.id); }
  }
  // A way to ask the connection's PMS: its own lane (one for the account, whoever runs it), its kept token, renewed once if refused.
  async function clientOf(site, me, at, conn) {
    if (!conn.pms || !conn.pms.adapter) throw new Say('@' + (conn.pms ? conn.pms.handle : conn.handle) + ' cannot be asked yet');
    const token = await tokenOf(site, me, at, conn), acct = await openOf(q, conn, at.pmsaccount);
    return conn.pms.adapter.open({ lane: conn.pms.id + ':' + (acct ? acct.text.split('\n')[0] : conn.id), token, renew: () => tokenOf(site, me, at, conn, true) });
  }

  // Remove a connection: off the lists, its credentials and token voided. What it imported stays, and so does the user
  // that wrote it. Asked once more before it is done, as every removal is.
  async function remove(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    const r = runs.get(conn.id);
    if (r && r.state === 'running') throw new Say('Wait for its preview to finish first');
    if (body.confirmed !== true) throw new Say('Removing a connection has to be confirmed');
    const places = [at.pmsaccesstoken, at.pmsconnections, ...(conn.pms ? [conn.pms.id] : [])];
    const voided = await write(async run => {
      // its place on the two lists, its token, and whatever it holds under a field @PMSCredentials lists
      const links = await run(`SELECT l.id FROM mench.links l WHERE l.user_out = $1 AND l.type = $3 AND ${LIVE('l')} AND (l.user_in = ANY($2::bigint[])
        OR EXISTS (SELECT 1 FROM mench.links s WHERE s.user_in = $4 AND s.user_out = l.user_in AND s.type = $3 AND ${LIVE('s')})) ORDER BY l.id`, [conn.id, places, INCLUDE, at.pmscredentials || 0]);
      for (const l of links) await add(run, site, me.id, VOID, { voids: N(l.id) });
      return links.length;
    });
    runs.delete(conn.id);
    log('[pms] member ' + me.id + ' removed connection @' + conn.handle + ' (user ' + conn.id + '): ' + voided + ' links voided, what it imported stays');
    return { ok: true, removed: conn.handle, voided };
  }

  /* ---------- the preview ---------- */
  const brief = r => r ? { what: r.what, state: r.state, started: r.started, finished: r.finished || null, done: r.kinds.filter(k => k.state !== 'waiting' && k.state !== 'reading').length, of: r.kinds.length, requests: r.requests, error: r.error || '' } : null;
  const NOT = { refused: 'Not offered to this account', missing: 'This account has no such list', busy: 'The PMS kept refusing for being asked too often', network: 'The PMS did not answer', pair: 'The PMS no longer accepts this connection' };
  async function preview(site, me, body) {
    const { at, conn } = await mine(me, body.connection);
    if (!conn.pms || !conn.pms.adapter) throw new Say('This connection\'s PMS cannot be asked yet');
    const had = runs.get(conn.id);
    if (had && had.state === 'running') return { ok: true, connection: conn.handle, run: brief(had) };
    if (!within(looks, me.id, 8)) throw new Say('That is a lot of previews in one hour. Try again a little later');
    // the kinds, as the ledger names them: the users under @PMSObjects that the adapter knows how to read, in the adapter's order
    const named = at.pmsobjects ? await q(`SELECT ${WORD('u')} FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')}`, [at.pmsobjects, INCLUDE]) : [];
    const kinds = conn.pms.adapter.kinds.map(k => { const u = named.find(x => x.born === k.born.toLowerCase()); return { read: k.read, born: k.born, ...(u ? word(u) : { handle: k.born, name: k.born, cover: '', about: '' }), state: 'waiting', total: null, exact: true, sampled: 0, note: '', fields: [] }; });
    const run = { what: 'preview', state: 'running', started: new Date(now()).toISOString(), finished: null, by: me.id, connection: conn.handle, requests: 0, limited: 0, error: '', kinds };
    runs.set(conn.id, run);
    (async () => {
      try {
        const client = await clientOf(site, me, at, conn), account = await conn.pms.adapter.account(client);
        for (const k of kinds) {
          k.state = 'reading';
          try {
            const got = await k.read(client, { account });
            Object.assign(k, { state: 'read', total: N(got.total) || 0, exact: got.exact !== false, sampled: (got.sample || []).length, note: got.note || '', fields: coverage(got.sample) });
          } catch (e) {
            if (!(e instanceof PmsError)) throw e;
            Object.assign(k, { state: e.kind === 'refused' || e.kind === 'missing' ? 'refused' : 'failed', note: NOT[e.kind] || 'Could not be read' + (e.status ? ' (' + e.status + ')' : '') });
            if (e.kind === 'pair' || e.kind === 'busy') throw e;            // no use going on: the rest would fail the same way
          }
          Object.assign(run, client.spent());
        }
        run.state = 'done';
      } catch (e) {
        run.state = 'failed'; run.error = e instanceof Say || e instanceof PmsError ? e.message : 'The preview stopped on an error';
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
  // The preview as far as it has come, for the member who owns the connection.
  async function report(site, me, handle) {
    const { conn } = await mine(me, handle), r = runs.get(conn.id);
    if (!r) return { ok: true, connection: conn.handle, run: null, kinds: [] };
    return { ok: true, connection: conn.handle, name: conn.name, run: brief(r),
      kinds: r.kinds.map(k => ({ handle: k.handle, name: k.name, cover: k.cover, about: k.about, state: k.state, total: k.total, exact: k.exact, sampled: k.sampled, note: k.note, fields: k.fields })) };
  }

  return { Refuse, state, connect, remove, preview, report, coverage };
};
module.exports.coverage = coverage;
module.exports.LISTS = LISTS;
