// Mench web server: the web app, the protocol engine and a read API over the ledger's caches.
// One server answers for many domains. Each domain is a user on the ledger (mench.com is @MENCH),
// and the request's host name decides whose home page loads.
const http = require('http');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, 'web');
const FILES = { '/engine/mench.js': path.join(__dirname, 'engine', 'mench.js') };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

/* ---------- the database ---------- */
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  pool = new Pool({ connectionString: url, max: 8, ssl: /render\.com/.test(url) ? { rejectUnauthorized: false } : false });
  pool.on('error', e => console.error('database', e.message));
}
const q = async (sql, args = []) => (await pool.query(sql, args)).rows;

// Type ids are users on the ledger. These are the ones the read side needs to know by name.
const T = { next: 4228, mention: 31835, pin: 34513, start: 4235, startUser: 4235, cont: 4559, choose: 7712, agree: 42292, save: 12896,
  domains: 14870, background: 28621, single: 6684, multi: 7231, text: 6683, required: 28239 };
const LIMITS = [43513, 27984, 26600, 43514, 40791, 44161, 44162, 40793];   // any of these on a post closes it to visitors who are not signed in
const OPEN = `NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = p.id AND x.type = ANY($L))`;

/* ---------- sites: one per domain ---------- */
let SITES_ENV = {};
try { SITES_ENV = JSON.parse(process.env.SITES || '{}'); } catch (e) { console.error('SITES is not valid JSON'); }
const HOME = { id: 2738, handle: 'MENCH', name: 'Mench', tagline: '', cover: '', background: '' };
let sites = { at: 0, list: [] };
async function loadSites() {
  if (!pool || Date.now() - sites.at < 300000) return sites.list;
  const rows = await q(`SELECT d.user_out AS id, u.handle, u.name, u.cover, u.bio AS tagline, lower(d.value) AS hosts,
      (SELECT b.value FROM mench.links b WHERE b.user_in = $2 AND b.user_out = d.user_out AND b.value ~ '^https://' ORDER BY b.id DESC LIMIT 1) AS background
    FROM mench.links d JOIN mench.users u ON u.id = d.user_out WHERE d.user_in = $1 AND d.value ~ '[.]'`, [T.domains, T.background]);
  sites = { at: Date.now(), list: rows };
  return rows;
}
async function siteFor(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
  let found = null;
  try { found = (await loadSites()).find(s => host && s.hosts.includes(host)) || null; } catch (e) { console.error('sites', e.message); }
  const env = SITES_ENV[host] || (found ? null : SITES_ENV['mench.com']) || {};
  const s = { ...HOME, ...(found || {}), ...env, host };
  return { id: Number(s.id), handle: s.handle, name: s.name, tagline: (s.tagline || '').split('\n')[0], cover: s.cover || '', background: s.background || '', host };
}

/* ---------- reading posts ---------- */
const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])(\d+)(?![A-Za-z0-9])/g;
// Turn stored ids back into names, drop the structural lines, and split title from text.
async function present(rows) {
  const pids = new Set(), uids = new Set();
  for (const r of rows) { uids.add(r.creator); for (const m of String(r.body || '').matchAll(REF)) (m[3] === '#' ? pids : uids).add(Number(m[4])); }
  const [ps, us] = await Promise.all([
    pids.size ? q('SELECT id, hashtag FROM mench.posts WHERE id = ANY($1)', [[...pids]]) : [],
    uids.size ? q('SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)', [[...uids]]) : []]);
  const pn = new Map(ps.map(x => [Number(x.id), x.hashtag])), un = new Map(us.map(x => [Number(x.id), x]));
  return rows.map(r => {
    const lines = String(r.body || '').split('\n').filter(l => !/^\s*[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9]/.test(l));   // a line that opens with a reference wires the post
    const named = lines.map(l => l.replace(REF, (all, lead, prefix, sign, id) => {
      const name = sign === '#' ? pn.get(Number(id)) : (un.get(Number(id)) || {}).handle;
      return name ? lead + prefix + sign + name : all;
    }));
    const first = named.findIndex(l => l.trim()), a = un.get(Number(r.creator)) || {};
    const s = r.stats || {}, n = k => Number(s[k] || 0);
    return { id: Number(r.id), hashtag: r.hashtag, title: first < 0 ? '' : named[first].trim(), text: first < 0 ? '' : named.slice(first + 1).join('\n').trim(),
      time: r.time, author: { id: Number(r.creator), handle: a.handle || '', name: a.name || '', cover: a.cover || '' },
      counts: { views: n(T.start) + n(T.cont), next: n(T.next), likes: n(T.agree), saves: n(T.save) }, pinned: !!r.pinned };
  });
}
const CARD = `p.id, p.hashtag, p.body, p.creator, p.stats, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time`;

const api = {
  async site(site) { return site; },
  async ledger() {
    const [r] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.links) AS links`);
    const [last] = await q(`SELECT id, time, encode(hash, 'hex') AS hash FROM mench.chains ORDER BY id DESC LIMIT 1`);
    return { chains: Number(r.chains), users: Number(r.users), posts: Number(r.posts), links: Number(r.links), last };
  },
  // A site's home: the posts its domain user pinned, then what those posts lead to.
  // The network's own home (mench.com) also shows every open post that starts a sequence.
  async feed(site) {
    const pinned = await q(`SELECT ${CARD}, true AS pinned FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.user_in = $2 AND ${OPEN.replace('$L', '$3')} ORDER BY l.id DESC LIMIT 10`, [T.pin, site.id, LIMITS]);
    const led = pinned.length ? await q(`SELECT ${CARD} FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $1 AND l.post_in = ANY($2) AND ${OPEN.replace('$L', '$3')} ORDER BY l.post_in, l.num NULLS LAST, l.id LIMIT 40`, [T.next, pinned.map(x => x.id), LIMITS]) : [];
    const started = site.id !== HOME.id ? [] : await q(`SELECT ${CARD} FROM mench.links l JOIN mench.posts p ON p.id = l.post_in
      WHERE l.type = $1 AND l.user_in = $2 AND ${OPEN.replace('$L', '$3')} ORDER BY p.id DESC LIMIT 40`, [T.mention, T.startUser, LIMITS]);
    const seen = new Set(), all = [...pinned, ...led, ...started].filter(x => !seen.has(String(x.id)) && seen.add(String(x.id)));
    return { posts: await present(all) };
  },
  async post(site, tag) {
    const [p] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag, LIMITS]);
    if (!p) return null;
    if (!p.open) return { locked: true, hashtag: p.hashtag };
    const [card] = await present([p]);
    const nexts = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 ORDER BY l.num NULLS LAST, l.id`, [p.id, T.next, LIMITS]);
    const prev = await q(`SELECT p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.type = $2 AND ${OPEN.replace('$L', '$3')} ORDER BY l.id LIMIT 1`, [p.id, T.next, LIMITS]);
    const marks = (await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND type = $2 AND user_in = ANY($3)`, [p.id, T.mention, [T.single, T.multi, T.text, T.required, T.startUser]])).map(x => Number(x.user_in));
    const [size] = await q(`SELECT count(*) AS n FROM mench.tree($1, ARRAY[$2]::bigint[])`, [p.id, T.next]);
    const open = nexts.filter(n => n.open), shown = await present(open);
    return { ...card, nexts: shown.map(n => ({ hashtag: n.hashtag, title: n.title })), closedNexts: nexts.length - open.length, previous: prev[0] ? prev[0].hashtag : null,
      input: marks.includes(T.single) ? 'single' : marks.includes(T.multi) ? 'multi' : marks.includes(T.text) ? 'text' : null,
      start: marks.includes(T.startUser), tree: Number(size.n) };
  },
  async user(site, handle) {
    const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE lower(handle) = lower($1)`, [handle]);
    if (!u) return null;
    const posts = await q(`SELECT ${CARD} FROM mench.posts p WHERE p.creator = $1 AND ${OPEN.replace('$L', '$2')}
      AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_out = p.id AND x.type = $3) ORDER BY p.id DESC LIMIT 30`, [u.id, LIMITS, T.next]);
    const [n] = await q(`SELECT count(*) AS posts FROM mench.posts WHERE creator = $1`, [u.id]);
    return { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', bio: u.bio || '', postCount: Number(n.posts), posts: await present(posts) };
  },
  async search(site, text) {
    const like = '%' + String(text || '').replace(/[%_\\]/g, '\\$&').slice(0, 60) + '%';
    if (like.length < 4) return { posts: [], users: [] };
    const posts = await q(`SELECT ${CARD} FROM mench.posts p WHERE (p.hashtag ILIKE $1 OR split_part(p.body, E'\n', 1) ILIKE $1) AND ${OPEN.replace('$L', '$2')} ORDER BY p.id DESC LIMIT 20`, [like, LIMITS]);
    const users = await q(`SELECT id, handle, name, cover FROM mench.users WHERE handle ILIKE $1 OR name ILIKE $1 ORDER BY id LIMIT 12`, [like]);
    return { posts: await present(posts), users: users.map(u => ({ id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '' })) };
  }
};

/* ---------- messages: email through Amazon SES, texts through Twilio ---------- */
// Credentials come from the environment only: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, EMAIL_FROM,
// TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM.
async function sendEmail(to, subject, text) {
  const { SESv2Client, SendEmailCommand } = require('@aws-sdk/client-sesv2');
  const ses = new SESv2Client({ region: process.env.AWS_REGION || 'us-west-2' });
  const out = await ses.send(new SendEmailCommand({ FromEmailAddress: process.env.EMAIL_FROM, Destination: { ToAddresses: [to] },
    Content: { Simple: { Subject: { Data: subject }, Body: { Text: { Data: text } } } } }));
  return out.MessageId;
}
async function sendText(to, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID || '', auth = Buffer.from(sid + ':' + (process.env.TWILIO_AUTH_TOKEN || '')).toString('base64');
  const r = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + encodeURIComponent(sid) + '/Messages.json', { method: 'POST',
    headers: { authorization: 'Basic ' + auth, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: process.env.TWILIO_FROM || '', Body: body }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Twilio answered ' + r.status + ': ' + (j.message || 'no detail'));
  return j.sid;
}
// A test send, for the owner only: it goes to the two addresses in TEST_EMAIL_TO and TEST_SMS_TO, at most once a minute,
// and stops answering at the time in TEST_UNTIL.
const lastTest = {};
async function testMessage(channel) {
  const to = channel === 'email' ? process.env.TEST_EMAIL_TO : channel === 'sms' ? process.env.TEST_SMS_TO : '';
  if (!(Date.parse(process.env.TEST_UNTIL || '') > Date.now()) || !to) return undefined;
  if (Date.now() - (lastTest[channel] || 0) < 60000) return { ok: false, channel, error: 'Wait a minute between tests' };
  lastTest[channel] = Date.now();
  try {
    const id = channel === 'email'
      ? await sendEmail(to, 'Mench test email', 'This is a test from the new Mench server.\n\nIf you can read it, email through Amazon SES is working.')
      : await sendText(to, 'Mench test: text messages from the new server are working.');
    return { ok: true, channel, id };
  } catch (e) { return { ok: false, channel, error: (e.name || 'Error') + ': ' + String(e.message || '').slice(0, 300) }; }
}

/* ---------- http ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' }); res.end(JSON.stringify(body)); };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || '/', 'http://x'), url = decodeURIComponent(u.pathname);
    if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    const site = await siteFor(req);
    if (url.startsWith('/api/') || url === '/ledger.json' || url === '/site.json') {
      if (url === '/site.json' || url === '/api/site') return json(res, 200, site);
      if (url === '/api/test-message') { const t = await testMessage(u.searchParams.get('channel')); return t === undefined ? json(res, 404, { error: 'No such address' }) : json(res, 200, t); }
      if (!pool) return json(res, 503, { error: 'The database is not connected yet' });
      const [, , name, ...rest] = url.split('/');
      const out = url === '/ledger.json' ? await api.ledger()
        : name === 'feed' ? await api.feed(site) : name === 'post' ? await api.post(site, rest.join('/'))
        : name === 'user' ? await api.user(site, rest.join('/')) : name === 'search' ? await api.search(site, u.searchParams.get('q')) : undefined;
      return out === undefined ? json(res, 404, { error: 'No such address' }) : out === null ? json(res, 404, { error: 'Not found' }) : json(res, 200, out);
    }
    let file = FILES[url] || path.join(WEB, path.normalize(url));
    if (!FILES[url] && !file.startsWith(WEB + path.sep) && file !== WEB) { res.writeHead(403); return res.end(); }
    fs.stat(file, (err, stat) => {
      if (err || stat.isDirectory()) file = path.join(WEB, 'index.html');          // every other path is the app: /hashtag, /@handle, /login
      fs.readFile(file, (e, data) => {
        if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
        const type = MIME[path.extname(file)] || 'application/octet-stream', html = type.startsWith('text/html');
        res.writeHead(200, { 'content-type': type, 'cache-control': html ? 'no-cache' : 'public, max-age=300' });
        res.end(html ? data.toString('utf8').replace(/\{\{name\}\}/g, esc(site.name)).replace('{{site}}', JSON.stringify(site).replace(/</g, '\\u003c')) : data);
      });
    });
  } catch (e) {
    console.error(req.url, e.message);
    json(res, 500, { error: 'Something went wrong on the server' });
  }
}).listen(process.env.PORT || 3000, () => console.log('Mench is listening on port ' + (process.env.PORT || 3000) + (pool ? ', database connected' : ', no database')));
