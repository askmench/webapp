'use strict';
// Mench for Chrome: "a Chrome plugin app that gives an extension to Mench ... When a new entity gets to install that, they
// would go and log in to mench.com with their account. Once they do that, all their credentials that are stored on Mench
// would become visible ... If they ... try to update the password or change it, it would give them a notification to update
// that. If they enter a new password, that would allow them to save that and add it to the credentials ... very similar to
// the Apple Passwords app", and "URL snapping or URL indexing based on the Mench protocol: when they click on that button,
// it would open up a page that would start searching on all the references and try to cross-reference with the Mench entities
// and intents".
//
// The extension itself is in extension/ at the root of the repository; this is the server's half of it (apps/7722704.js,
// @MenchForChrome).
//
//   a browser connection   A member signed in on the site presses Connect on the app's page (/menchforchrome), which the
//                          extension opened with a word of its own (?pair=); the page hands the browser a key of its own
//                          (menchx_ and 43 characters). The key is never written: its link, from @BrowserConnections to
//                          the member, keeps a fingerprint of it (as an API key's does, apiv1.js), and Disconnect voids it.
//                          It opens /api/ext/ alone. It is not an API key: no other address of the site reads it, and an
//                          API key never opens these.
//   the vault              The member's own credentials vault (vault.js), as the Credentials app opens it, for the member
//                          who connected the browser: the list without a password, one password opened when it is filled
//                          in, a credential added or changed, and whether what was just typed into a site is new, changed
//                          or kept already (asked here, so no password is sent to the browser to compare).
//   a page                 The search the site has, for the words a page is about, and the page itself as an entity: an entity
//                          under @WebPages whose description opens with the page's address, written once per address.
const together = require('../together');
const crypto = require('crypto'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const Sx = require('../say');
const words = require('../words'), terms = require('../terms');

const TOKEN = /^menchx_[A-Za-z0-9_-]{43}$/, MOST = 10;                 // a member's browser connections at once
const ENTITIES_AN_HOUR = 120, CHECKS_AN_HOUR = 240, SEARCHES_A_MINUTE = 240, REFS_AT_ONCE = 20;
const ENTITY = 12274;                                                    // the type of an entity chain

// What site an address is: its host without www., and the name a person signs in to (example.co.uk, not shop.example.co.uk).
const SECOND = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'nic', 'mil', 'ltd', 'plc', 'sch', 'nom', 'gen', 'biz', 'info', 'id']);
function siteOf(address) {
  let s = String(address || '').trim(); if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, ''), parts = host.split('.');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || parts.length < 2) return { host, base: host };
  const n = parts.length >= 3 && parts[parts.length - 1].length === 2 && SECOND.has(parts[parts.length - 2]) ? 3 : 2;
  return { host, base: parts.slice(-n).join('.') };
}
const sameSite = (a, b) => { const x = siteOf(a), y = siteOf(b); return !!x && !!y && (x.host === y.host || x.base === y.base); };
// A page's address as it is kept: no fragment, no tracking words, the host in small letters
const TRACKING = /^(utm_[a-z]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|_ga|_gl|ref_src|si)$/i;
function canonical(address) {
  let u; try { u = new URL(String(address || '').trim()); } catch (e) { return ''; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) return '';
  u.hash = ''; u.hostname = u.hostname.toLowerCase();
  for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
  const out = u.toString().replace(/\?$/, '');
  return out.length <= 2000 ? out : '';
}
const oneLine = (s, most) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
// A handle for a page: the first words of its title (the site's name after a | or a dash left out), or its host
function handleWords(title, host) {
  const t = (oneLine(title, 300).split(/\s+[|–—·•]\s+|\s+-\s+/)[0] || '').replace(/['’]s\b/gi, '').replace(/['’]/g, '');      // (Vancouver's: Vancouver)
  const words = (t.normalize('NFKD').match(/[A-Za-z0-9]+/g) || []).slice(0, 6).map(w => w[0].toUpperCase() + w.slice(1));
  const fromTitle = words.join('').slice(0, 40);
  return fromTitle.length >= 3 ? fromTitle : String(host || 'WebPage').split('.').map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join('').replace(/[^A-Za-z0-9]/g, '').slice(0, 40) || 'WebPage';
}
// A picture a page names for itself, kept as the cover of its entity only when it is a plain https address
const pictureOf = s => { const v = String(s || '').trim(); return /^https:\/\/[^\s"'<>]{4,990}$/.test(v) ? v : ''; };

// A zip of the extension's folder, written by hand (stored files, deflated): what the app's page hands out to install.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {                                    // [{ name, data: Buffer }] → Buffer
  const locals = [], centrals = []; let at = 0;
  const day = ((2026 - 1980) << 9) | (12 << 5) | 14, time = 12 << 11;      // the files' date: 14 December 2026, noon
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8'), packed = zlib.deflateRawSync(f.data, { level: 9 }), useDeflate = packed.length < f.data.length, body = useDeflate ? packed : f.data, sum = crc32(f.data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(useDeflate ? 8 : 0, 8); h.writeUInt16LE(time, 10); h.writeUInt16LE(day, 12);
    h.writeUInt32LE(sum, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(f.data.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(useDeflate ? 8 : 0, 10); c.writeUInt16LE(time, 12); c.writeUInt16LE(day, 14);
    c.writeUInt32LE(sum, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(at, 42);
    locals.push(h, name, body); centrals.push(c, name); at += h.length + name.length + body.length;
  }
  const dir = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...locals, dir, end]);
}
const FOLDER = path.join(__dirname, '..', 'extension'), ZIP_NAME = 'mench-for-chrome';
function extensionFiles(dir = FOLDER, base = '') {
  const out = [];
  for (const f of fs.readdirSync(dir).sort()) {
    if (f.startsWith('.') || /\.test\.js$/.test(f) || (!base && f === 'package.json')) continue;      // (package.json: for Node's tests, not for Chrome)
    const p = path.join(dir, f), st = fs.statSync(p);
    if (st.isDirectory()) out.push(...extensionFiles(p, base + f + '/')); else out.push({ name: base + f, data: fs.readFileSync(p) });
  }
  return out;
}
const version = () => { try { return JSON.parse(fs.readFileSync(path.join(FOLDER, 'manifest.json'), 'utf8')).version || ''; } catch (e) { return ''; } };

// the texts of the extension's own windows, by the handles its files call them by (words.js)
let calls = null;
const textsOf = () => calls || (calls = new Map(words.EXTENSION.flatMap(f => words.calls(fs.readFileSync(path.join(FOLDER, '..', f), 'utf8')).map(c => [c.handle, c.text]))));

module.exports = function browserExt(d) {
  const { q, pool, pub, born, keys, siteKey, reader, api, vault, freeHandle, apiMay, enterApp, said = async () => ({}), log = () => {}, moved = () => {} } = d;
  // what those texts say today, where that is something else than the extension was written with: the text renamed, or what it
  // speaks of (a word in braces, terms.js). Each is sent whole, so that a browser that has an older one says it too
  const says = async () => { const now = await said().catch(() => ({})), out = {};
    for (const [handle, text] of textsOf()) { const says = terms.fill(now[handle] || text, Sx.meant()); if (says !== terms.plain(text)) out[handle] = says; }
    return out; };
  const Say = pub.Say;
  const field = async () => Number(await born.idOf(q, 'BrowserConnections').catch(() => 0)) || 0;
  const pagesList = async () => Number(await born.idOf(q, 'WebPages').catch(() => 0)) || 0;
  const digest = token => crypto.createHash('sha256').update(String(token)).digest('hex');
  const readValue = v => { try { const o = JSON.parse(v); return o && typeof o.d === 'string' ? o : null; } catch (e) { return null; } };
  const memo = new Map(), used = new Map(), counts = new Map();
  // how many of something a member did this hour (or minute): false once they did `most`
  const within = (key, most, span = 3600000) => { const now = Date.now(), slot = Math.floor(now / span), had = counts.get(key);
    if (counts.size > 20000) counts.clear();
    const n = had && had.slot === slot ? had.n : 0; if (n >= most) return false; counts.set(key, { slot, n: n + 1 }); return true; };

  // ---- the browser connections ----
  const onSite = me => !!me && !me.viaKey && !me.viaLoop && !me.viaExtension;
  async function list(me) {
    const f = await field(); if (!f || !me) return { ok: true, total: 0, rows: [], ready: !!f };
    const rows = await q(`SELECT l.id, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.entity_in = $1 AND l.entity_out = $2 AND l.type = $3 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 50`, [f, me.id, pub.INCLUDE]);
    const out = rows.map(r => { const v = readValue(r.value); return v ? { id: String(r.id), name: String(v.n || Sx('SayChrome', "{Chrome}")), ends: String(v.t || ''), time: r.time, used: used.has(String(r.id)) ? new Date(used.get(String(r.id))).toISOString() : undefined } : null; }).filter(Boolean);
    return { ok: true, total: out.length, most: MOST, rows: out, ready: true, version: version() };
  }
  async function make(site, me, body = {}) {
    if (!onSite(me)) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const f = await field(); if (!f) throw new Say(Sx('SayBrowserConnectionsAreNotSetUpOnThisLedgerYet', "Browser connections are not set up on this {ledger} yet"));
    if ((await list(me)).total >= MOST) throw new Say(Sx('SayYouHaveBrowsersConnectedTheMostAMemberHoldsD1pmc', "You have {} browsers connected, the most {a member} holds. Disconnect one first", MOST));
    const name = oneLine(body.name, 60) || Sx('SayChrome', "{Chrome}"), token = 'menchx_' + crypto.randomBytes(32).toString('base64url'), dd = digest(token), k = await keys();
    const [{ id }] = await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $2, p_num => $5, p_value => $6) AS id`,
      [site.id, me.id, pub.INCLUDE, f, siteKey.blind(k, f, dd), JSON.stringify({ d: dd, n: name, t: token.slice(-4) })]);
    memo.delete(dd); moved();
    log('[browser] member ' + me.id + ' connected a browser (link ' + id + ')');
    return { ok: true, token, id: String(id), name, member: { handle: me.handle, name: me.name || '', cover: me.cover || '' } };
  }
  async function drop(site, me, id) {
    const f = await field();
    const [l] = f && /^\d{1,18}$/.test(String(id)) ? await q(`SELECT id FROM mench.links WHERE id = $1 AND entity_in = $2 AND entity_out = $3 AND type = $4 AND intent_in IS NULL AND intent_out IS NULL`, [String(id), f, me.id, pub.INCLUDE]) : [];
    if (!l) throw new Say(Sx('SayThatBrowserIsAlreadyDisconnected', "That browser is already disconnected"));
    await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, l.id]);
    for (const [k, v] of memo) if (v.link === String(l.id)) memo.delete(k);
    moved(); log('[browser] member ' + me.id + ' disconnected a browser (link ' + l.id + ')');
    return { ok: true };
  }
  // The member a browser's key stands for, remembered for twenty seconds (a disconnect here forgets it at once)
  async function owner(token) {
    if (!TOKEN.test(String(token))) return null;
    const dd = digest(token), hit = memo.get(dd);
    if (hit && Date.now() - hit.at < 20000) return hit.member ? hit : null;
    if (memo.size > 5000) memo.clear();
    const f = await field(), k = f ? await keys() : null;
    const rows = f ? await q(`SELECT l.id, l.entity_out AS member, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.num = $2 AND l.type = $3 AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 8`, [f, siteKey.blind(k, f, dd), pub.INCLUDE]) : [];
    for (const r of rows) {
      const v = readValue(r.value);
      if (v && v.d.length === dd.length && crypto.timingSafeEqual(Buffer.from(v.d), Buffer.from(dd))) {
        const [u] = await q(`SELECT id, handle, name, cover FROM mench.entities WHERE id = $1`, [r.member]);
        if (!u) break;
        const out = { member: { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', viaExtension: true, extLink: String(r.id) }, link: String(r.id), at: Date.now() };
        memo.set(dd, out); return out;
      }
    }
    memo.set(dd, { at: Date.now() });
    return null;
  }

  // ---- the vault, through a browser ----
  // Whether what was typed into a site is kept already, changed, or new: compared here, so no password goes to the browser
  async function check(me, body = {}) {
    if (!within('check ' + me.id, CHECKS_AN_HOUR)) throw new Say(Sx('SayThatIsALotOfChecksInAnHourTryAgainLater1zgz', "That is a lot of checks in an hour. Try again later"));
    const at = siteOf(body.url); if (!at) throw new Say(Sx('SayThatIsNotTheAddressOfASite', "That is not the address of a site"));
    const user = oneLine(body.username, 500).toLowerCase(), password = String(body.password ?? '');
    if (!password) return { ok: true, found: 'nothing' };
    const kept = (await vault.entries(me)).filter(e => sameSite(e.url || e.title, body.url));
    const mine = user ? kept.filter(e => String(e.username || '').trim().toLowerCase() === user) : kept;
    if (mine.some(e => e.password === password)) return { ok: true, found: 'same' };
    const was = user ? mine[0] : null;                       // with no user name typed, which one changed cannot be told: it is a new one
    if (was) return { ok: true, found: 'changed', id: String(was.id), title: was.title, username: was.username };
    return { ok: true, found: 'new', host: at.host, title: at.base };
  }

  // ---- a page: what Mench holds that it speaks of, and the page as an entity ----
  const short = r => ({ entities: (r.entities || []).map(u => ({ handle: u.handle, name: u.name || '', cover: u.cover || '', bio: String(u.bio || '').slice(0, 160), intents: u.intents })),
    intents: (r.intents || []).map(p => ({ hashtag: p.hashtag, title: String(p.title || '').slice(0, 200), snippet: String(p.snippet || '').slice(0, 240), limited: !!p.limited, author: p.author ? { handle: p.author.handle, name: p.author.name || '' } : null })),
    apps: (r.apps || []).slice(0, 4).map(a => ({ handle: a.handle, name: a.name || '', cover: a.cover || '' })) });
  // the reader of a search through a browser reads as a key that reads: never an administrator's private values
  const asReader = me => ({ id: me.id, handle: me.handle, name: me.name, cover: me.cover, viaKey: true, scope: 'read', admin: false });
  async function search(site, me, text) {
    const t = oneLine(text, 200); if (!t) return { ok: true, q: '', entities: [], intents: [] };
    return { ok: true, q: t, ...short(await api.search(site, t, asReader(me), false)) };
  }
  async function pageOf(url) {
    const at = canonical(url), g = await pagesList(); if (!at || !g) return null;
    const [u] = await q(`SELECT u.id, u.handle, u.name, u.cover FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND split_part(u.bio, E'\\n', 1) = $3 ORDER BY u.id LIMIT 1`, [g, pub.INCLUDE, at]);
    return u ? { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '' } : null;
  }
  // What Mench holds of this very page: its entity, and the entities and intents that hold its address
  async function page(site, me, body = {}) {
    const at = canonical(body.url); if (!at) return { ok: true, entity: null, entities: [], intents: [] };
    const bare = at.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const [entity, found] = await Promise.all([pageOf(at), api.search(site, '"' + bare.slice(0, 78) + '"', asReader(me), false).catch(() => ({ entities: [], intents: [] }))]);
    return { ok: true, url: at, entity, ...short(found) };
  }
  // The page, and the pages it cites that the member ticked, each an entity under @WebPages: found by its address, or written
  async function entities(site, me, body = {}) {
    const g = await pagesList(); if (!g) throw new Say(Sx('SayWebPagesAreNotSetUpOnThisLedgerYet', "Web pages are not set up on this {ledger} yet"));
    const want = [body.page, ...(Array.isArray(body.refs) ? body.refs.slice(0, REFS_AT_ONCE) : [])].filter(x => x && canonical(x.url));
    if (!want.length) throw new Say(Sx('SayThatIsNotTheAddressOfAPage', "That is not the address of a page"));
    const out = [];
    await together(pool, async run => {      // the ledger's writer lock: one page, one entity, whoever snaps it at once
      for (const w of want) {
        const at = canonical(w.url), where = siteOf(at);
        const [had] = await run(`SELECT u.id, u.handle, u.name FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND split_part(u.bio, E'\\n', 1) = $3 ORDER BY u.id LIMIT 1`, [g, pub.INCLUDE, at]);
        if (had) { out.push({ url: at, handle: had.handle, name: had.name || '', created: false }); continue; }
        if (!within('entity ' + me.id, ENTITIES_AN_HOUR)) throw new Say(Sx('SayThatIsALotOfPagesInOneHourTryAgainALittleLat6zpd', "That is a lot of pages in one hour. Try again a little later"));
        const name = oneLine(w.title, 120) || where.host, cover = pictureOf(w.image) || pictureOf(w.icon) || 'far fa-globe', about = oneLine(w.description, 400);
        const handle = await freeHandle(run, handleWords(w.title, where.host));
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, ENTITY, '@' + handle + '\n' + cover + '\n' + name + '\n' + at + (about ? '\n' + about : '')]);
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, me.id, pub.INCLUDE, g, id]);
        out.push({ url: at, handle, name, created: true });
      }
    });
    const made = out.filter(x => x.created).length; if (made) { moved(); log('[browser] member ' + me.id + ' brought ' + made + ' web page' + (made > 1 ? 's' : '') + ' on as entities'); }
    return { ok: true, page: out[0], refs: out.slice(1) };
  }
  // What a browser is told of its member when it starts: who they are, whether their vault opens, the handle of @Auto
  async function about(me) {
    let vaultOpen = true, why = '';
    try { await vault.list(me); } catch (e) { if (!(e instanceof Say)) throw e; vaultOpen = false; why = e.message; }
    const auto = Number(await born.idOf(q, 'Auto').catch(() => 0)) || 0, [a] = auto ? await q(`SELECT handle FROM mench.entities WHERE id = $1`, [auto]) : [];
    return { ok: true, member: { handle: me.handle, name: me.name || '', cover: me.cover || '' }, vault: vaultOpen, why: why || undefined, auto: a ? a.handle : '', version: version() };
  }

  // ---- the addresses: /api/ext/… ----
  // `me` is who the site's cookie says (pairing, the list, disconnecting, on the app's page); every other address takes the
  // browser's own key, in Authorization, and nothing else.
  async function handle(req, res, site, me, url, u, { json, readJson }) {
    const sub = url.slice('/api/ext/'.length), post = req.method === 'POST';
    res.setHeader('cache-control', 'no-store');
    const fail = e => { if (e instanceof Say) return json(res, 400, { ok: false, error: e.message }); if (e && e.status) return json(res, e.status, { ok: false, error: e.say }); throw e; };
    try {
      if (post && !/application\/json/.test(req.headers['content-type'] || '')) { req.resume(); return json(res, 415, { ok: false, error: Sx('SaySendJSON175d', "Send JSON") }); }
      const body = post ? await readJson(req, sub === 'entities' ? 60000 : 20000) : {};
      if (sub === 'version' && !post) return json(res, 200, { ok: true, version: version(), words: await says() });      // the version this site hands out, for anyone: an installed one older than it is told so; and what the ledger calls the extension's texts
      if (sub === 'pair' || sub === 'browsers' || sub === 'forget') {                  // on the app's page, signed in on the site
        if (!onSite(me)) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first") });
        if (post && req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return json(res, 403, { ok: false, error: Sx('SayConnectABrowserFromThisSite', "Connect a browser from this {site}") });
        if (sub === 'browsers' && !post) return json(res, 200, await list(me));
        if (sub === 'pair' && post) return json(res, 200, await make(site, me, body));
        if (sub === 'forget' && post) { await drop(site, me, body.id); return json(res, 200, await list(me)); }
        return json(res, 405, { ok: false });
      }
      const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || '')), who = m ? await owner(m[1]) : null;
      if (!who) return json(res, 401, { ok: false, error: Sx('SayThisBrowserIsNotConnectedConnectItAgainFromM397y', "This browser is not connected. Connect it again from {Mench}"), connect: true });
      const x = who.member;
      used.set(who.link, Date.now()); if (used.size > 20000) used.clear();
      const wait = apiMay('ext:' + who.link, SEARCHES_A_MINUTE);
      if (wait) { res.setHeader('retry-after', String(wait)); return json(res, 429, { ok: false, error: Sx('SayTooManyRequestsTryAgainInSeconds3qwd', "Too many requests. Try again in {} seconds", wait) }); }
      reader.enterWith({ me: asReader(x) });                                          // a limited intent opens for its member alone, as on the site
      if (enterApp) await enterApp();                                                 // what a browser writes is the doing of Mench for Chrome
      if (sub === 'me' && !post) return json(res, 200, await about(x));
      if (sub === 'vault' && !post) return json(res, 200, await vault.list(x));
      if (sub === 'vault' && post) {
        if (body.check) return json(res, 200, await check(x, body.check));
        const one = body.add && !Array.isArray(body.add) ? [body.add] : body.add;
        if (Array.isArray(one) && one.length > 1) throw new Say(Sx('SayAddOneCredentialAtATimeFromABrowser', "Add one {credential} at a time from a browser"));
        const ask = body.reveal ? { reveal: body.reveal } : one ? { add: one } : body.edit ? { edit: body.edit, ...Object.fromEntries(['title', 'url', 'username', 'password', 'notes'].filter(f => typeof body[f] === 'string').map(f => [f, body[f]])) } : null;
        if (!ask) return json(res, 400, { ok: false, error: Sx('SayNothingWasAsked', "Nothing was asked") });
        const r = await vault.act(site, x, ask);
        if (body.reveal) return json(res, 200, r);
        return json(res, 200, { ok: true, added: r.added, same: r.same, total: r.total, rows: r.rows });
      }
      if (sub === 'search' && !post) return json(res, 200, await search(site, x, u.searchParams.get('q')));
      if (sub === 'page' && post) return json(res, 200, await page(site, x, body));
      if (sub === 'entities' && post) return json(res, 200, await entities(site, x, body));
      if (sub === 'signout' && post) { await drop(site, x, who.link); return json(res, 200, { ok: true }); }
      return json(res, 404, { ok: false, error: Sx('SayNoSuchAddress', "No such address") });
    } catch (e) { return fail(e); }
  }

  // The extension as one zip, for the address it is downloaded from: the browser talks to the site it came from. Its name, what
  // it says of itself and every text of its windows go in as the ledger has them that day
  const zips = new Map();
  async function download(origin) {
    const own = await says(), [app] = await q(`SELECT name FROM mench.entities WHERE id = $1`, [Number(await born.idOf(q, 'ChromeExtension').catch(() => 0)) || 0]);
    const manifest = JSON.parse(fs.readFileSync(path.join(FOLDER, 'manifest.json'), 'utf8'));
    if (app && app.name) manifest.name = String(app.name).slice(0, 75);
    manifest.description = Sx('SayYourMenchPasswordsWhereYouSignInAnyPageSnapp6onp', "Your {Mench} passwords where you sign in, any page snapped to see what {Mench} holds of it, any page or selection saved to your {context}").slice(0, 132);      // (as long as Chrome takes)
    manifest.short_name = manifest.action.default_title = Sx('SayMench', "{Mench}");
    manifest.commands.snap.description = Sx('SaySnapThisPageToMench0dzk', "Snap this page to {Mench}");
    const given = { 'defaults.json': { server: origin }, 'words.json': own, 'manifest.json': manifest }, key = JSON.stringify([origin, own, manifest]);
    if (!zips.has(key)) {
      const files = [...extensionFiles().filter(f => !given[f.name]), ...Object.entries(given).map(([name, value]) => ({ name, data: Buffer.from(JSON.stringify(value, null, 2) + '\n') }))];
      if (zips.size > 20) zips.clear();
      zips.set(key, zip(files.map(f => ({ ...f, name: ZIP_NAME + '/' + f.name }))));
    }
    const file = ZIP_NAME + '-' + (version() || '1') + '.zip';
    return { name: file, data: zips.get(key) };
  }

  return { handle, list, make, drop, owner, check, entities, page, search, about, download, version };
};
Object.assign(module.exports, { siteOf, sameSite, canonical, handleWords, pictureOf, zip, crc32, extensionFiles, TOKEN });
