// Mench web server: the web app, the protocol engine, sign-in, and a read API over the ledger's caches.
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
      counts: { views: n(T.start) + n(T.cont), next: Number(r.follows || 0), likes: n(T.agree), saves: n(T.save) }, pinned: !!r.pinned, limited: r.open === false };
  });
}
const CARD = `p.id, p.hashtag, p.body, p.creator, p.stats, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time,
  (SELECT count(*) FROM mench.links f WHERE f.post_in = p.id AND f.type = ${T.next}) AS follows`;

const profileCounts = new Map();                            // a profile's post counts, remembered for a minute
const api = {
  async site(site) { return site; },
  async ledger() {
    const [r] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.links) AS links`);
    const [last] = await q(`SELECT id, time, encode(hash, 'hex') AS hash FROM mench.chains ORDER BY id DESC LIMIT 1`);
    return { chains: Number(r.chains), users: Number(r.users), posts: Number(r.posts), links: Number(r.links), last, contacts: state.contacts, verified: state.verified };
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
  async post(site, tag, me) {
    const mine = me ? me.id : 0;
    const [p] = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [tag, LIMITS]);
    if (!p) return null;
    if (!p.open && Number(p.creator) !== mine) return { locked: true, hashtag: p.hashtag };
    const [card] = await present([p]);
    const nexts = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$3')}) AS open FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 ORDER BY l.num NULLS LAST, l.id`, [p.id, T.next, LIMITS]);
    const prev = await q(`SELECT p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.post_out = $1 AND l.type = $2 AND (${OPEN.replace('$L', '$3')} OR p.creator = $4) ORDER BY l.id LIMIT 1`, [p.id, T.next, LIMITS, mine]);
    const marks = (await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND type = $2 AND user_in = ANY($3)`, [p.id, T.mention, [T.single, T.multi, T.text, T.required, T.startUser]])).map(x => Number(x.user_in));
    const [size] = await q(`SELECT count(*) AS n FROM mench.tree($1, ARRAY[$2]::bigint[])`, [p.id, T.next]);
    const open = nexts.filter(n => n.open || Number(n.creator) === mine), shown = await present(open);
    return { ...card, nexts: shown.map(n => ({ hashtag: n.hashtag, title: n.title })), closedNexts: nexts.length - open.length, previous: prev[0] ? prev[0].hashtag : null,
      input: marks.includes(T.single) ? 'single' : marks.includes(T.multi) ? 'multi' : marks.includes(T.text) ? 'text' : null,
      start: marks.includes(T.startUser), tree: Number(size.n) };
  },
  // A profile: the posts that open a sequence or stand alone ("first"), or every post ("all"), newest first, 30 at a time.
  // Visitors see what is open to everyone. The member sees everything they wrote.
  async user(site, handle, me, tab, before) {
    const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE lower(handle) = lower($1)`, [handle]);
    if (!u) return null;
    const own = !!me && me.id === Number(u.id), all = tab === 'all', paging = /^\d{1,18}$/.test(before || '');
    const FIRST = `NOT (p.stats ? '${T.next}')`, IS_OPEN = OPEN.replace('$L', '$2');     // stats counts the links that arrive at a post: none of type next means nothing leads to it
    let counts = null;
    if (!paging) {
      const memo = profileCounts.get(u.id);
      if (memo && Date.now() - memo.at < 60000) counts = memo.counts;
      else {
        const [n] = await q(`SELECT count(*) AS all, count(*) FILTER (WHERE ${FIRST}) AS first, count(*) FILTER (WHERE ${IS_OPEN}) AS open, count(*) FILTER (WHERE ${IS_OPEN} AND ${FIRST}) AS open_first FROM mench.posts p WHERE p.creator = $1`, [u.id, LIMITS]);
        counts = { all: Number(n.all), first: Number(n.first), open: Number(n.open), openFirst: Number(n.open_first) };
        if (profileCounts.size > 500) profileCounts.clear();
        profileCounts.set(u.id, { at: Date.now(), counts });
      }
      counts = own ? { all: counts.all, first: counts.first, limited: counts.all - counts.open } : { all: counts.open, first: counts.openFirst, limited: 0 };
    }
    const rows = await q(`SELECT ${CARD}, (${IS_OPEN}) AS open FROM mench.posts p WHERE p.creator = $1${own ? '' : ' AND ' + IS_OPEN}${all ? '' : ' AND ' + FIRST}${paging ? ' AND p.id < $3' : ''}
      ORDER BY p.id DESC LIMIT 31`, paging ? [u.id, LIMITS, before] : [u.id, LIMITS]);
    return { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', bio: u.bio || '', own, tab: all ? 'all' : 'first', counts,
      posts: await present(rows.slice(0, 30)), more: rows.length > 30 ? String(rows[29].id) : null };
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

/* ---------- private values: emails and phone numbers are sealed on the ledger (see seal.js) ---------- */
const crypto = require('crypto');
const seal = require('./seal');
const { sealContacts, contactCounts } = require('./db/seal_contacts');
const EMAIL = 3288, PHONE = 4783;                       // the fields a member's email and phone are stored under
let keyring = null;
async function keys() { return keyring || (keyring = await seal.openKeyring(q, process.env.MENCH_SECRET)); }

// Who signs in with this email or phone number, and where a member can be reached. Values are opened only for these two purposes.
async function findMember(contact) {
  const email = seal.email(contact), phone = email ? null : seal.phone(contact), field = email ? EMAIL : phone ? PHONE : 0, text = email || phone;
  const id = field ? await seal.findBy(q, await keys(), field, text) : null;
  return id ? { id, field, text } : null;
}
async function contactOf(id, field) {
  for (const text of await seal.readOf(q, await keys(), field, id)) { const ok = field === EMAIL ? seal.email(text) : seal.phone(text); if (ok) return ok; }
  return null;
}

/* ---------- signing in: a one-time code by email or text, then a signed cookie ---------- */
const DEV = process.env.MENCH_DEV === '1' && !process.env.RENDER;      // on a developer's machine the code is printed instead of sent
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const sign = async text => crypto.createHmac('sha256', (await keys()).session).update(text).digest('base64url');
async function sessionCookie(userId) {
  const body = userId + '.' + (Date.now() + 30 * 86400000);
  return 'mench_session=' + body + '.' + await sign(body) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000';
}
async function whoIs(req) {
  const m = /(?:^|;\s*)mench_session=(\d+)\.(\d+)\.([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
  if (!m || !pool || Number(m[2]) < Date.now()) return null;
  try {
    const want = Buffer.from(await sign(m[1] + '.' + m[2])), got = Buffer.from(m[3]);
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
    const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [m[1]]);
    return u ? { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '' } : null;
  } catch (e) { console.error('[session] ' + e.message); return null; }
}
// Pending codes and recent sends are kept in memory: a restart only means asking for a new code.
const codes = new Map(), sends = new Map();
function mayAsk(target, ip, now) {                      // per member: 5 an hour, 45 seconds apart. Per address: 30 an hour. Everyone: 300 an hour.
  if (sends.size > 5000) for (const [k, v] of sends) if (now - v[v.length - 1] > 3600000) sends.delete(k);
  const recent = key => (sends.get(key) || []).filter(t => now - t < 3600000);
  const a = recent(target), b = recent('from ' + ip), c = recent('everyone');
  if (a.length >= 5 || (a.length && now - a[a.length - 1] < 45000) || b.length >= 30 || c.length >= 300) return false;
  sends.set(target, [...a, now]); sends.set('from ' + ip, [...b, now]); sends.set('everyone', [...c, now]);
  return true;
}
const quiet = e => ((e && e.name ? e.name + ': ' : '') + String((e && e.message) || e)).replace(/\S+@\S+/g, '[address]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[number]').slice(0, 240);
async function loginStart(site, body, ip) {
  const typed = String(body.contact || '').trim().toLowerCase().slice(0, 254), who = await findMember(typed), now = Date.now();
  if (!mayAsk(who ? 'member ' + who.id : typed, ip, now)) return { ok: false, error: 'Please wait a little before asking for another code' };
  if (!who) return { ok: true };                        // the same answer either way, so nobody can test which addresses are members
  const reach = async field => who.field === field ? who.text : contactOf(who.id, field);
  let field = body.by === 'text' ? PHONE : EMAIL, to = await reach(field);
  if (!to) { field = field === PHONE ? EMAIL : PHONE; to = await reach(field); }
  for (const [k, v] of codes) if (v.until < now) codes.delete(k);
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  codes.set(who.text, { hash: sha(code), user: who.id, until: now + 600000, tries: 0 });
  const line = code + ' is your ' + site.name + ' sign-in code. It expires in 10 minutes.';
  if (DEV) console.log('[dev] sign-in code for member ' + who.id + ' by ' + (field === PHONE ? 'text' : 'email') + ': ' + code);
  else (field === PHONE ? sendText(to, line) : sendEmail(to, code + ' is your ' + site.name + ' sign-in code', line + '\n\nIf you did not ask for it, you can ignore this message.'))
    .then(() => console.log('[sign-in] a code went out by ' + (field === PHONE ? 'text' : 'email')), e => console.error('[sign-in] the code was not sent by ' + (field === PHONE ? 'text' : 'email') + ': ' + quiet(e)));
  return { ok: true };
}
async function loginVerify(body) {
  const key = seal.email(body.contact) || seal.phone(body.contact) || '', c = codes.get(key), wrong = { ok: false, error: 'That code is not right, or it has expired. You can ask for a new one' };
  if (!c || c.until < Date.now()) return wrong;
  if (++c.tries > 5) { codes.delete(key); return wrong; }
  if (sha(String(body.code || '').replace(/\D/g, '')) !== c.hash) return wrong;
  codes.delete(key);
  return { ok: true, cookie: await sessionCookie(c.user) };
}
const readJson = req => new Promise((resolve, reject) => {
  let size = 0; const parts = [];
  req.on('data', d => { size += d.length; if (size > 20000) { reject(new Error('Too large')); req.destroy(); } else parts.push(d); });
  req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch (e) { reject(new Error('Not JSON')); } });
  req.on('error', reject);
});

/* ---------- first start with a database: lock the keys, seal what the legacy migration left readable, check the chain ---------- */
// Sign-in opens only once the keys are ready and no contact value is left readable, so a half-prepared ledger never looks like a lost code.
const state = { ledger: false, verified: null, contacts: null, ready: false, trouble: '', tries: 0 };
async function start() {
  if (!pool) return;
  try {
    if (!(await q(`SELECT to_regclass('mench.chains') IS NOT NULL AS there`))[0].there) throw new Error('the database is connected but holds no ledger yet');
    state.ledger = true;
    const [last] = await q(`SELECT id, encode(hash, 'hex') AS hash, (SELECT count(*) FROM mench.chains) AS chains FROM mench.chains ORDER BY id DESC LIMIT 1`);
    console.log('[start] ledger: ' + last.chains + ' chains, latest ' + last.id + ' ' + last.hash);
    const k = await keys();
    console.log('[keys] ready, ' + (k.locked ? 'locked with MENCH_SECRET' : 'not locked yet: set MENCH_SECRET'));
    const r = await sealContacts(pool, k, line => console.log('[seal] ' + line));
    if (r.busy) throw new Error('another process is writing to the ledger');
    if (r.sealed) console.log('[seal] ' + r.sealed + ' contact values of ' + r.members + ' members sealed, ' + r.rehashed + ' hashes recomputed, ' + r.chains + ' chains verified, ' + r.seconds + 's');
    state.contacts = await contactCounts(q);
    console.log('[start] contact values: ' + state.contacts.sealed + ' sealed, ' + state.contacts.open + ' readable');
    if (state.contacts.open) throw new Error(state.contacts.open + ' contact values are still readable');
    state.ready = true; state.trouble = '';
    console.log('[start] sign-in is open');
    if (r.sealed) state.verified = { chains: r.chains, bad: 0, at: new Date().toISOString() };
    else {
      await new Promise(done => setTimeout(done, DEV ? 0 : 30000));      // let the first pages load before a query that reads the whole ledger
      const [v] = await q('SELECT chains, bad FROM mench.verify()');
      state.verified = { chains: Number(v.chains), bad: Number(v.bad), at: new Date().toISOString() };
      console.log('[start] chain checked: ' + v.chains + ' chains, ' + v.bad + ' that do not follow');
    }
  } catch (e) {
    console.error('[start] ' + e.message);
    if (!state.ready) { state.trouble = e.message; keyring = null; if (++state.tries < 30) setTimeout(start, 60000).unref(); }   // try again each minute for half an hour
  }
}

/* ---------- http ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url || '/', 'http://x'), url = decodeURIComponent(u.pathname);
    if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    const site = await siteFor(req);
    if (url.startsWith('/api/') || url === '/ledger.json' || url === '/site.json' || url === '/status.json') {
      if (url === '/site.json' || url === '/api/site') return json(res, 200, site);
      // how things stand, in words that give nothing away: the detail is in the server's log
      if (url === '/status.json') return json(res, 200, { database: !pool ? 'not connected' : state.ledger ? 'ledger loaded' : 'connected, no ledger found yet',
        signIn: state.ready ? 'open' : state.trouble ? 'not available' : pool ? 'being prepared' : 'waiting for the database', contacts: state.contacts, verified: state.verified });
      if (url === '/api/test-message') { const t = await testMessage(u.searchParams.get('channel')); return t === undefined ? json(res, 404, { error: 'No such address' }) : json(res, 200, t); }
      if (!pool) return json(res, 503, { error: 'The database is not connected yet' });
      if (req.method === 'POST') {
        if (!/application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Send JSON' });
        const body = await readJson(req), from = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
        if (url === '/api/logout') { res.setHeader('set-cookie', 'mench_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'); return json(res, 200, { ok: true }); }
        if (url !== '/api/login/start' && url !== '/api/login/verify') return json(res, 404, { error: 'No such address' });
        if (!state.ready) return json(res, 503, { ok: false, error: state.trouble ? 'Sign-in is not available right now. Try again in a few minutes' : 'Sign-in is being prepared. Try again in a few minutes' });
        try {
          if (url === '/api/login/start') return json(res, 200, await loginStart(site, body, from));
          const r = await loginVerify(body);
          if (r.cookie) res.setHeader('set-cookie', r.cookie);
          return json(res, 200, { ok: r.ok, error: r.error });
        } catch (e) { console.error('[sign-in] ' + quiet(e)); return json(res, 503, { ok: false, error: 'Sign-in is not available right now. Try again in a few minutes' }); }
      }
      const me = /mench_session=/.test(req.headers.cookie || '') ? await whoIs(req) : null;
      if (url === '/api/me') return json(res, 200, { user: me });
      const [, , name, ...rest] = url.split('/');
      const out = url === '/ledger.json' ? await api.ledger()
        : name === 'feed' ? await api.feed(site) : name === 'post' ? await api.post(site, rest.join('/'), me)
        : name === 'user' ? await api.user(site, rest.join('/'), me, u.searchParams.get('tab'), u.searchParams.get('before'))
        : name === 'search' ? await api.search(site, u.searchParams.get('q')) : undefined;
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
}).listen(process.env.PORT || 3000, () => { console.log('Mench is listening on port ' + (process.env.PORT || 3000) + (pool ? ', database connected' : ', no database')); start(); });
