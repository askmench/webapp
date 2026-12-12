// Genie's dashboard. It reads the Mench ledger, the same database Mench itself serves from, and shows the part of it that
// belongs to Genie's sites. It writes nothing: every connection it opens to the database is read-only.
//
// Signing in is Mench's: a member proves who they are there (a one-time code, no password) and arrives here with a pass
// that Mench signed (pass.js). Who may come in is decided here:
//   - Mench's administrators, as the ledger names them: a member who holds the superpower of Ideation (placed under it, or
//     following it) and is an active human. The same rule Mench itself reads; no setting (Shervin, 12 December 2026), and
//   - anyone the ledger places under one of Genie's sites with the link type "Admin".
// Take that link away on the ledger and the next request is refused.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const pass = require('./pass');

const ids = text => String(text || '').split(',').map(x => Number(x.trim())).filter(n => Number.isSafeInteger(n) && n > 0);
const DEV = process.env.GENIE_DEV === '1' && !process.env.RENDER;          // on a developer's machine: plain http, and the local host is this app's own
const MENCH = String(process.env.MENCH_ORIGIN || 'https://mench.com').replace(/\/+$/, '');
const SITES = ids(process.env.GENIE_SITES || '3585139,3642222');           // @TalkToGenieAI and @TalkToGenieNow: each site is a user on the ledger
const ADMINS = new Set();                                                   // filled from the ledger (readAdmins, below) and read again every minute; the ADMINS setting is not read any more
const HOSTS = new Set([process.env.APP_HOST, process.env.RENDER_EXTERNAL_HOSTNAME, ...(DEV ? ['127.0.0.1:' + (process.env.PORT || 3000), 'localhost:' + (process.env.PORT || 3000)] : [])]
  .map(h => String(h || '').trim().toLowerCase()).filter(Boolean));
// Types are users on the ledger. These are the ones this app has to find; what they are called is read from the ledger.
const T = { post: 12273, user: 12274, voided: 44395, include: 4230, admin: 3459337, pin: 34513, domains: 14870, views: 31777, start: 4235, next: 4559 };
const LIMITS = [43513, 27984, 26600, 43514, 40791, 44161, 44162, 40793];   // any of these on a post limits who may open it

/* ---------- the database: read-only ---------- */
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  pool = new Pool({ connectionString: url, max: 4, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false, options: '-c default_transaction_read_only=on' });
  pool.on('error', e => console.error('[database] ' + e.message));
}
const q = async (sql, args = []) => (await pool.query(sql, args)).rows;
const state = { database: pool ? 'connecting' : 'not connected' };

/* ---------- sessions: this app's own, signed with a secret made when it starts ---------- */
// No secret is stored anywhere. A restart ends every session, and coming back in is one step, because the member is
// still signed in on Mench.
const SECRET = crypto.randomBytes(32);
const mac = text => crypto.createHmac('sha256', SECRET).update(text).digest('base64url');
const SECURE = DEV ? '' : ' Secure;';
function sessionCookie(who, hours = 12) {
  const body = Buffer.from(JSON.stringify({ id: who.id, handle: who.handle, name: who.name, cover: who.cover, until: Date.now() + hours * 3600000 })).toString('base64url');
  return 'genie_session=' + body + '.' + mac('session:' + body) + '; Path=/; HttpOnly;' + SECURE + ' SameSite=Lax; Max-Age=' + hours * 3600;
}
const cookies = req => Object.fromEntries(String(req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
function whoIs(req) {
  const m = /^([A-Za-z0-9_-]{10,2000})\.([A-Za-z0-9_-]{43})$/.exec(cookies(req).genie_session || '');
  if (!m || !pass.same(m[2], mac('session:' + m[1]))) return null;
  try { const s = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); return s.until > Date.now() && Number.isSafeInteger(s.id) ? s : null; } catch (e) { return null; }
}

/* ---------- who may come in ---------- */
// Mench's administrators, as the ledger names them (the rule of server.js, ledgerAdmins): placed under @SuperpowerOfIdeation
// or following it, and an active human: placed under @ActiveUsers or under another list that "Active Humans" holds.
const POWER = { ideation: 10939, active: 4430, humans: 30820, follow: 3453406, member: 41011 };
let adminsAt = 0, adminsBusy = null;
async function readAdmins() {
  if (!pool || Date.now() - adminsAt < 60000) return ADMINS;
  if (!adminsBusy) adminsBusy = (async () => {
    try {
      const rows = await q(`SELECT DISTINCT p.user_out AS id FROM mench.links p WHERE p.user_in = $1 AND p.type = ANY($2::bigint[]) AND p.user_out IS NOT NULL AND p.post_in IS NULL AND p.post_out IS NULL
        AND EXISTS (SELECT 1 FROM mench.links m WHERE m.user_out = p.user_out AND m.type = ANY($3::bigint[]) AND m.post_in IS NULL AND m.post_out IS NULL
          AND (m.user_in = $4 OR EXISTS (SELECT 1 FROM mench.links g WHERE g.user_in = $5 AND g.user_out = m.user_in AND g.type = ANY($3::bigint[]) AND g.post_in IS NULL AND g.post_out IS NULL)))`,
        [POWER.ideation, [T.include, POWER.follow], [T.include, POWER.member], POWER.active, POWER.humans]);
      const was = [...ADMINS].sort((a, b) => a - b).join(',');
      ADMINS.clear(); for (const r of rows) ADMINS.add(Number(r.id));
      const now = [...ADMINS].sort((a, b) => a - b).join(',');
      if (now !== was) console.log('[admins] the administrators, as the ledger names them: ' + (now ? now.split(',').map(id => 'member ' + id).join(', ') : 'none'));
      adminsAt = Date.now();
    } catch (e) { console.error('[admins] not read from the ledger: ' + e.message); } finally { adminsBusy = null; }
    return ADMINS;
  })();
  return adminsBusy;
}
const entered = new Map();                                    // member id -> { at, ok }: asked of the ledger again every minute
async function mayEnter(id) {
  if ((await readAdmins()).has(id)) return true;
  if (!pool) return false;
  const seen = entered.get(id);
  if (seen && Date.now() - seen.at < 60000) return seen.ok;
  const ok = (await q(`SELECT 1 FROM mench.links WHERE user_in = ANY($1) AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [SITES, id, T.admin])).length > 0;
  if (entered.size > 2000) entered.clear();
  entered.set(id, { at: Date.now(), ok });
  return ok;
}

/* ---------- Mench's key, and passes already used ---------- */
let key = { x: '', at: 0 };
async function menchKey() {
  if (key.x && Date.now() - key.at < 600000) return key.x;
  const r = await fetch(MENCH + '/pass/key', { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('Mench answered ' + r.status + ' for its key');
  const j = await r.json();
  if (j.alg !== 'Ed25519' || !/^[A-Za-z0-9_-]{43}$/.test(j.x || '')) throw new Error('Mench did not give a key this app can read');
  key = { x: j.x, at: Date.now() };
  return key.x;
}
const used = new Map();                                       // a pass is taken once: its signature is remembered until it has run out
function takeOnce(ticket, now = Date.now()) {
  for (const [k, until] of used) if (until < now) used.delete(k);
  const sig = String(ticket).split('.')[1];
  if (used.has(sig)) return false;
  used.set(sig, now + 120000);
  return true;
}

/* ---------- reading the ledger ---------- */
// Everything shown starts from one reading: the chains written on Genie's sites. It is kept until the ledger's newest
// chain changes (asking for that is one look at an index), so an open dashboard costs the database almost nothing.
const memo = new Map();
async function remembered(name, make) {
  const [{ id }] = await q(`SELECT max(id) AS id FROM mench.chains`), newest = String(id);
  const m = memo.get(name);
  if (m && m.newest === newest) return m.data;
  const data = await make();
  memo.set(name, { newest, data });
  return data;
}
const chainsOf = () => remembered('chains', () => q(`SELECT c.id, c.time, c.type, c.domain, c.creator, c.user_in, c.user_out, c.post_in, c.post_out, c.voids IS NOT NULL AS replaces
  FROM mench.chains c WHERE c.domain = ANY($1) ORDER BY c.id`, [SITES]));
const kindOf = c => { const t = Number(c.type); return t === T.voided ? 'voided' : t === T.user ? 'person' : t === T.post ? 'post' : 'link'; };
// The ledger stores a reference as an id ("@1", "#107766"). Put the names back before a line of text is shown.
const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])(\d{1,18})(?![A-Za-z0-9])/g;
async function named(lines) {
  const u = new Set(), p = new Set();
  for (const l of lines) for (const m of String(l || '').matchAll(REF)) (m[3] === '@' ? u : p).add(m[4]);
  const [users, posts] = await Promise.all([u.size ? q(`SELECT id, handle FROM mench.users WHERE id = ANY($1)`, [[...u]]) : [], p.size ? q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)`, [[...p]]) : []]);
  const un = new Map(users.map(r => [String(r.id), r.handle])), pn = new Map(posts.map(r => [String(r.id), r.hashtag]));
  return lines.map(l => String(l || '').replace(REF, (all, lead, prefix, sign, id) => { const name = (sign === '@' ? un : pn).get(id); return name ? lead + prefix + sign + name : all; }));
}
const TITLE = `btrim(split_part(regexp_replace(coalesce(p.body, ''), '^(\\s*[-+!?:;.,|=_~^*]?[@#][0-9]+[^\\n]*\\n)*', ''), E'\\n', 1))`;      // the first line that is not a reference
const views = stats => Number((stats || {})[T.start] || 0) + Number((stats || {})[T.next] || 0);

const api = {
  // The sites themselves, how much the ledger holds for them, and every chain written on them as a point in time.
  overview: () => remembered('overview', async () => {
    const chains = await chainsOf();
    const sites = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about,
        (SELECT lower(d.value) FROM mench.links d WHERE d.user_in = $2 AND d.user_out = u.id AND d.value ~ '[.]' ORDER BY d.id LIMIT 1) AS host,
        (SELECT count(DISTINCT l.user_out) FROM mench.links l WHERE l.user_in = u.id AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL) AS people,
        (SELECT count(*) FROM mench.links l WHERE l.user_in = u.id AND l.type = $3 AND l.post_out IS NOT NULL) AS pinned
      FROM mench.users u WHERE u.id = ANY($1) ORDER BY u.id`, [SITES, T.domains, T.pin]);
    const written = [...new Set(chains.filter(c => Number(c.type) === T.post && c.post_in).map(c => String(c.post_in)))];
    const [{ n: posts }] = await q(`SELECT count(*) AS n FROM mench.posts WHERE id = ANY($1)`, [written]);
    const [{ n: seen }] = await q(`SELECT count(*) AS n FROM mench.links l WHERE l.id = ANY($1) AND l.type IN (SELECT user_out FROM mench.links WHERE user_in = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL)`, [chains.map(c => c.id), T.views, T.include]);
    const [{ n: ledger }] = await q(`SELECT count(*) AS n FROM mench.chains`);
    return { sites: sites.map(s => ({ id: Number(s.id), handle: s.handle, name: s.name, cover: s.cover, about: s.about, host: s.host || '', people: Number(s.people), pinned: Number(s.pinned) })),
      totals: { chains: chains.length, people: Number((await q(`SELECT count(DISTINCT user_out) AS n FROM mench.links WHERE user_in = ANY($1) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [SITES]))[0].n), posts: Number(posts), views: Number(seen), ledger: Number(ledger) },
      line: chains.slice(-3000).map(c => ({ t: c.time, k: kindOf(c), site: Number(c.domain) })), first: chains.length ? chains[0].time : null, last: chains.length ? chains[chains.length - 1].time : null };
  }),
  // Everyone the ledger places under a Genie site, with how (the type of each link, by its own name) and since when.
  people: () => remembered('people', async () => {
    const rows = await q(`SELECT l.id, l.user_in AS site, l.type, t.name AS how, u.id AS uid, u.handle, u.name, coalesce(u.cover, '') AS cover, c.time
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out JOIN mench.users t ON t.id = l.type JOIN mench.chains c ON c.id = l.id
      WHERE l.user_in = ANY($1) AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id DESC LIMIT 1000`, [SITES]);
    const by = new Map();
    await readAdmins();
    for (const r of rows) {
      const p = by.get(String(r.uid)) || { id: Number(r.uid), handle: r.handle, name: r.name || '', cover: r.cover, since: r.time, admin: ADMINS.has(Number(r.uid)), ways: [] };
      if (new Date(r.time) < new Date(p.since)) p.since = r.time;
      if (Number(r.type) === T.admin) p.admin = true;
      if (!p.ways.some(w => w.how === r.how && w.site === Number(r.site))) p.ways.push({ how: r.how, site: Number(r.site) });
      by.set(String(r.uid), p);
    }
    return { people: [...by.values()].sort((a, b) => new Date(b.since) - new Date(a.since)) };
  }),
  // The posts a Genie site pins, and the posts written on a Genie site. A post with a limit on it keeps its words.
  posts: () => remembered('posts', async () => {
    const written = [...new Set((await chainsOf()).filter(c => Number(c.type) === T.post && c.post_in).map(c => String(c.post_in)))];
    const rows = await q(`SELECT p.id, p.hashtag, ${TITLE} AS title, p.stats, a.handle AS by_handle, a.name AS by_name,
        NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = p.id AND x.type = ANY($2)) AS open,
        (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
        EXISTS (SELECT 1 FROM mench.links l WHERE l.type = $3 AND l.user_in = ANY($1) AND l.post_out = p.id) AS pinned,
        (SELECT count(*) FROM mench.links l WHERE l.post_in = p.id AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL) AS leads
      FROM mench.posts p LEFT JOIN mench.users a ON a.id = p.creator
      WHERE p.id = ANY($4) OR p.id IN (SELECT l.post_out FROM mench.links l WHERE l.type = $3 AND l.user_in = ANY($1) AND l.post_out IS NOT NULL)
      ORDER BY pinned DESC, p.id DESC LIMIT 500`, [SITES, LIMITS, T.pin, written]);
    const titles = await named(rows.map(r => r.open ? r.title : ''));
    return { posts: rows.map((r, i) => ({ id: Number(r.id), hashtag: r.hashtag, title: r.open ? titles[i] : '', limited: !r.open, by: { handle: r.by_handle || '', name: r.by_name || '' }, time: r.time,
      pinned: r.pinned, views: views(r.stats), leads: Number(r.leads) })) };
  }),
  // The newest chains written on Genie's sites: who, what kind (the type's own name), and what it joined. Values are not shown.
  activity: () => remembered('activity', async () => {
    const newest = (await chainsOf()).slice(-200).reverse(), pick = (rows, key) => [...new Set(rows.map(r => r[key]).filter(x => x !== null).map(String))];
    const users = pick(newest, 'type').concat(pick(newest, 'creator'), pick(newest, 'user_in'), pick(newest, 'user_out')), posts = pick(newest, 'post_in').concat(pick(newest, 'post_out'));
    const [un, pn] = await Promise.all([users.length ? q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1)`, [users]) : [], posts.length ? q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)`, [posts]) : []]);
    const U = new Map(un.map(r => [String(r.id), r])), P = new Map(pn.map(r => [String(r.id), r.hashtag]));
    const at = id => id === null ? '' : U.has(String(id)) ? '@' + U.get(String(id)).handle : 'a user that was removed', tag = id => id === null ? '' : P.has(String(id)) ? '#' + P.get(String(id)) : 'a post that was removed';
    return { chains: newest.map(c => ({ id: String(c.id), time: c.time, what: (U.get(String(c.type)) || { name: 'Type ' + c.type }).name, site: Number(c.domain), kind: kindOf(c), replaces: c.replaces,
      by: { handle: (U.get(String(c.creator)) || {}).handle || '', name: (U.get(String(c.creator)) || {}).name || '' },
      joins: [at(c.user_in), at(c.user_out), tag(c.post_in), tag(c.post_out)].filter(Boolean) })) };
  })
};

/* ---------- http ---------- */
const WEB = path.join(__dirname, 'web');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SAFE }); res.end(JSON.stringify(body)); };
const page = (res, code, title, line, link) => {
  res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SAFE });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(title) + ' | Genie</title><link rel="stylesheet" href="/styles.css"></head>'
    + '<body class="gate"><main class="door"><div class="mark" aria-hidden="true">\u{1F9DE}‍♂️</div><h1>' + esc(title) + '</h1><p>' + esc(line) + '</p>' + (link ? '<a class="go" href="' + esc(link[0]) + '">' + esc(link[1]) + '</a>' : '') + '</main></body></html>');
};
const redirect = (res, to, cookie) => { res.writeHead(302, { location: to, 'cache-control': 'no-store', ...SAFE, ...(cookie ? { 'set-cookie': cookie } : {}) }); res.end(); };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || '/', 'http://x'), url = u.pathname;
    if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    if (!HOSTS.has(host)) return page(res, 421, 'This address is not set up', 'Genie\'s dashboard does not answer at ' + (host || 'this address') + ' yet.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'This app only reads' });

    if (url === '/login') {                                                         // off to Mench, with a number only this browser holds
      const nonce = crypto.randomBytes(24).toString('base64url');
      return redirect(res, MENCH + '/pass?to=' + encodeURIComponent(host) + '&state=' + nonce, 'genie_state=' + nonce + '; Path=/auth; HttpOnly;' + SECURE + ' SameSite=Lax; Max-Age=900');
    }
    if (url === '/auth') {                                                          // back from Mench, with a pass
      const st = u.searchParams.get('state') || '', ticket = u.searchParams.get('ticket') || '';
      const forget = 'genie_state=; Path=/auth; HttpOnly;' + SECURE + ' SameSite=Lax; Max-Age=0';
      if (!pass.same(st, cookies(req).genie_state)) return page(res, 400, 'That sign-in did not start here', 'Start again from this page, in the same browser.', ['/login', 'Sign in with Mench']);
      let c = null;
      try { c = pass.verify(await menchKey(), ticket, { aud: host }); } catch (e) { console.error('[sign-in] ' + e.message); return page(res, 503, 'Mench could not be reached', 'Sign-in goes through Mench, and it did not answer. Try again in a minute.', ['/login', 'Try again']); }
      if (!c || !pass.same(c.state, st) || !takeOnce(ticket)) return page(res, 400, 'That pass is no longer good', 'A pass lasts one minute and is used once.', ['/login', 'Sign in again']);
      if (!(await mayEnter(c.sub))) {
        console.log('[sign-in] member ' + c.sub + ' is signed in on Mench and is not an admin of Genie');
        res.setHeader('set-cookie', forget);
        return page(res, 403, 'You are signed in, and this is not open to you', '@' + String(c.handle || '').replace(/[^A-Za-z0-9]/g, '') + ' is not listed as an admin of Genie. An admin is someone the ledger places under @TalkToGenieAI with the link type Admin.', ['/login', 'Try another account']);
      }
      console.log('[sign-in] member ' + c.sub + ' came in');
      res.setHeader('set-cookie', [forget, sessionCookie({ id: c.sub, handle: String(c.handle || ''), name: String(c.name || ''), cover: String(c.cover || '') })]);
      return redirect(res, '/');
    }
    if (url === '/logout') return redirect(res, '/', 'genie_session=; Path=/; HttpOnly;' + SECURE + ' SameSite=Lax; Max-Age=0');

    if (url.startsWith('/api/')) {
      const me = whoIs(req);
      if (!me) return json(res, 401, { error: 'Sign in first' });
      if (!(await mayEnter(me.id))) return json(res, 403, { error: 'This is no longer open to you' });
      const name = url.slice(5);
      if (name === 'me') return json(res, 200, { user: { id: me.id, handle: me.handle, name: me.name, cover: me.cover }, database: state.database, mench: MENCH });
      if (!Object.prototype.hasOwnProperty.call(api, name)) return json(res, 404, { error: 'No such address' });
      if (!pool) return json(res, 503, { error: 'The database is not connected yet. Its address goes in this service\'s DATABASE_URL setting.' });
      return json(res, 200, await api[name]());
    }

    const file = url === '/' ? path.join(WEB, 'index.html') : path.join(WEB, path.normalize(url));
    if (!file.startsWith(WEB + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (e, data) => {
      if (e) return fs.readFile(path.join(WEB, 'index.html'), (e2, html) => { res.writeHead(e2 ? 404 : 200, { 'content-type': MIME['.html'], 'cache-control': 'no-cache', ...SAFE }); res.end(e2 ? 'Not found' : html); });   // every other address is the app
      const type = MIME[path.extname(file)] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': type, 'cache-control': type.startsWith('text/html') ? 'no-cache' : 'public, max-age=300', ...SAFE });
      res.end(data);
    });
  } catch (e) {
    console.error(req.url.split('?')[0], e.message);
    json(res, 500, { error: 'Something went wrong on the server' });
  }
}).listen(process.env.PORT || 3000, async () => {
  console.log('Genie is listening on port ' + (process.env.PORT || 3000) + ', answering at ' + ([...HOSTS].join(', ') || 'no address yet: set APP_HOST'));
  console.log('[start] sign-in through ' + MENCH + '; sites ' + SITES.join(', ') + '; administrators as the ledger names them');
  if (!pool) return console.log('[start] no database: set DATABASE_URL to the address of the Mench database');
  await readAdmins();
  try {
    const [r] = await q(`SELECT count(*) AS n, (SELECT setting FROM pg_settings WHERE name = 'default_transaction_read_only') AS ro FROM mench.users WHERE id = ANY($1)`, [SITES]);
    state.database = 'connected';
    console.log('[start] database connected, read-only ' + r.ro + '; ' + r.n + ' of ' + SITES.length + ' sites found on the ledger');
  } catch (e) { state.database = 'not answering'; console.error('[start] the database did not answer: ' + e.message); }
});
