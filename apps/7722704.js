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
//                          the member, keeps a fingerprint of it, and what it is called and signs with are links beside it, as an
//                          API key's are (apps/3901691.js). Disconnect takes all of it back.
//                          It opens /api/ext/ alone. It is not an API key: no other address of the site reads it, and an
//                          API key never opens these.
//   the vault              The member's own (apps/5840354.keep.js), handed over as they locked it and taken back the same way:
//                          it is opened in the browser alone. Which site a password is for, and whether a typed one is kept
//                          already, is told there too (extension/site.js):
//   a page                 The search the site has, for the words a page is about, and the page itself as an entity: an entity
//                          under @WebPages whose description opens with the page's address, written once per address.
const mench = require('../interactions');
const together = require('../together');
const crypto = require('crypto'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const Sx = require('../say');
const often = require('../often'), theKey = require('./3901691'), zones = require('../zones'), { ENTITY } = require('../ids');
const words = require('./3901966'), terms = require('./7780728');
const { canonical } = require('./7722709'), goes = require('./7722704.set'), colors = require('./7888518');      // goes: the numbers, words and colors the extension goes by

const MAY = require('../numbers')({ name: 'CharactersInAName', browsers: 'BrowsersAMemberConnects', pages: 'WebPagesAddedAnHour', searches: 'SearchesAMinuteFromABrowser', refs: 'WebPagesAddedAtOnce',
  clock: ['SecondsABrowserClockMayBeOff', 1000] });
const TOKEN = /^menchx_[A-Za-z0-9_-]{43}$/;                 // a member's browser connections at once
const oneLine = (s, most) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);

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

// the texts of the extension's own windows, by the handles its files call them by (apps/3901966.js)
let calls = null;
const textsOf = () => calls || (calls = new Map(words.EXTENSION.flatMap(f => words.calls(fs.readFileSync(path.join(FOLDER, '..', f), 'utf8')).map(c => [c.handle, c.text]))));

// What a member is told by email the moment it happens, since it might be somebody else's doing: a browser connected as them, a lock on their
// vault, a new way to open it, a vault begun anew; and what a space shares: somebody asks to be let in, they were, or somebody else was. { subject, text }
function letterOf(what, { name = '', link = '', space = '' } = {}) {
  const says = { browser: () => [Sx('SayABrowserWasConnectedToYourMench1ium', "A browser was connected to your {Mench}"), Sx('SayWasConnectedToYourMenchJustNowMenchForChrome30lh', "{} was connected to your {Mench} just now. {Mench for Chrome} acts as you there: it searches, adds pages, and holds your {vault}, which it opens only with your passkey or your recovery code.", name),
      Sx('SayIfThisWasNotYouDisconnectItHere8zh6', "If this was not you, disconnect it here: {}", link)],
    lock: () => [Sx('SayOnlyYouCanOpenYourVaultNow', "Only you can open your {vault} now"), Sx('SayYourVaultWasLockedWithAKeyOfYourOwnJustNowIt2g79', "Your {vault} was locked with a key of your own just now. It opens with your passkey or the recovery code you printed, and for nobody else, {Mench} included."),
      Sx('SayKeepTheCodeSomewhereSafeIfEveryComputerAndTh2723', "Keep the code somewhere safe. If every computer and the code are lost, nobody can open the {vault} again.")],
    way: () => [Sx('SayYourVaultOpensInANewWay', "Your {vault} opens in a new way"), name ? Sx('SayWasAddedAsAWayToOpenYourVaultThatTakesSomebo7288', "{} was added as a way to open your {vault}. That takes somebody who had it open already.", name) : Sx('SayYourVaultHasANewRecoveryCodeTheOneBeforeOpen241h', "Your {vault} has a new recovery code. The one before opens nothing any more."),
      Sx('SayIfThisWasNotYouOpenMenchForChromeTakeThatWay33zu', "If this was not you, open {Mench for Chrome}, take that way back, and disconnect the browser here: {}", link)],
    asks: () => [Sx('SayAsksToOpenThePasswordsOf277h', "{} asks to open the passwords of {}", name, space), Sx('SayTheySeeACodeInMenchForChromeAskThemToReadItO7o7d', "They see a code in {Mench for Chrome}. Ask them to read it out to you, on the phone or face to face. Then open {Mench for Chrome}, press {[All passwords]}, choose {}, and type it in.", space), Sx('SayIfYouDoNotKnowThemLeaveItAsItIsNobodyGetsInW718x', "If you do not know them, leave it as it is: nobody gets in without somebody who is in.")],
    let: () => [Sx('SayYouCanOpenThePasswordsOfNow2v5p', "You can open the passwords of {} now", space), Sx('SayLetYouInTheyAreFilledInWhereYouSignInAsYourO0rom', "{} let you in. They are filled in where you sign in, as your own are, and they stand under {} in {Mench for Chrome}.", name, space)],
    joined: () => [Sx('SayCanOpenThePasswordsOfNow122b', "{} can open the passwords of {} now", name, space), Sx('SaySomebodyWhoRunsItLetThemInJustNowIfThatWasNo0i7q', "Somebody who runs it let them in just now. If that was not meant to be, open {Mench for Chrome}, press {[All passwords]}, choose {}, and take them out: everything there is locked anew.", space)],
    again: () => [Sx('SayYourVaultWasBegunAnew', "Your {vault} was begun anew"), Sx('SayEveryCredentialInItWasRemovedWithEveryWayToO434v', "Every {credential} in it was removed, with every way to open it, since it could not be opened any more."), Sx('SayIfThisWasNotYouDisconnectTheBrowserHere4486', "If this was not you, disconnect the browser here: {}", link)] }[what];
  if (!says) return null; const [subject, ...lines] = says();
  return { subject, text: lines.join('\n\n') };
}

module.exports = function browserExt(d) {
  const { q, pool, pub, born, keys, reader, api, vault, webPages, shut = async () => false, letIn = async () => true, apiMay, enterApp, can = async () => false, agents = async () => 0, said = async () => ({}), log = () => {}, moved = () => {}, told = () => {} } = d;
  // what those texts say today, where that is something else than the extension was written with: the text renamed, or what it
  // speaks of (a word in braces, apps/7780728.js). Each is sent whole, so that a browser that has an older one says it too
  const says = async () => { const now = await said().catch(() => ({})), out = {};
    for (const [handle, text] of textsOf()) { const says = terms.fill(now[handle] || text, Sx.meant()); if (says !== terms.plain(text)) out[handle] = says; }
    return out; };
  // where the privacy policy is read, once there is one: the intent born #PrivacyPolicy, by the name it has today
  const policy = async () => { try { const id = (await born.intentsOf(q, ['PrivacyPolicy'])).get('privacypolicy'), [p] = id ? await mench.intents(q, { id }, 'hashtag') : []; return p ? { policy: '/' + p.hashtag } : {}; } catch (e) { return {}; } };
  const Say = pub.Say;
  const snap = d.snap ? require('./7722704.snap')({ q, pool, pub, webPages, ...d.snap, bodies: (rows, me) => d.snap.bodies(rows, me && asReader(me)), page: (at, me) => (at ? pageOf(at, asReader(me)) : null), ids: async (...births) => { const at = await born.idsOf(q, births).catch(() => ({})); return births.map(h => Number(at[h.toLowerCase()]) || 0); }, sign: async text => crypto.createHmac('sha256', (await keys()).session).update('snap:' + text).digest('base64url'), goes: () => goes.of(q, 0), moved, log: line => log('[snap] ' + line) }) : null;      // a page as what Mench keeps of it
  const asks = require('./7722704.asks')({ Say, can, log: line => log('[browser] ' + line) });      // an AI model that asks to sign in
  const field = async () => Number(await born.idOf(q, 'BrowserConnections').catch(() => 0)) || 0;
  const memo = new Map(), begun = Date.now();
  // when each browser last asked this server for something, to the minute. The day of it stands on Mench as it does for any key (3901691.js), written once a day as its member: it is what is said after an update of the site, until the browser asks again
  const used = new Map(), daySaid = new Map();
  async function usedNow(site, { link, member }) {
    if (used.size > 20000) used.clear(); used.set(link, Date.now());
    const day = await zones.today(q); if (daySaid.get(link) === day) return; if (daySaid.size > 20000) daySaid.clear(); daySaid.set(link, day);      // (said first: a hundred questions at once write one)
    await theKey.say(q, site.id, member.id, link, { day });
  }
  const mayAdd = often(() => MAY.pages, { of: { type: ENTITY, app: 'ChromeExtension', anew: false } });      // pages of the web a member adds in an hour

  // ---- a question signed by the browser it comes from ----
  // A browser signs each with a key it made when it was connected and cannot hand out (extension/shared.js): the address, the moment and a word
  // used once. So its key on Mench, copied to another computer, opens nothing there. One connected before that signs nothing, and its vault stays shut.
  const signerOf = text => { try { const k = crypto.createPublicKey({ key: Buffer.from(String(text || ''), 'base64url'), format: 'der', type: 'spki' }); return k.asymmetricKeyType === 'ec' && k.asymmetricKeyDetails.namedCurve === 'prime256v1' ? k : null; } catch (e) { return null; } };
  const SIGNED = /^(\d{13})\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{86})$/, usedOnce = new Map();      // the words used, until their moment is long gone
  function signs(who, req) {
    const m = SIGNED.exec(String(req.headers['x-mench-signed'] || '')), now = Date.now(); if (!m) return 'none'; if (Math.abs(now - Number(m[1])) > MAY.clock || Number(m[1]) < begun) return 'clock';      // (signed before this server was there: the one before it may have taken that word, so the browser is told the time and signs once more)
    const word = who.link + '.' + m[2]; if (usedOnce.has(word)) return 'none';
    if (!crypto.verify('sha256', Buffer.from(req.method + ' ' + req.url + '\n' + m[1] + '\n' + m[2]), { key: who.signer, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3], 'base64url'))) return 'none';
    if (usedOnce.size > 20000) for (const [w, at] of usedOnce) if (now - at > 2 * MAY.clock) usedOnce.delete(w);
    usedOnce.set(word, now); return '';
  }

  // ---- the browser connections ----
  const onSite = me => !!me && !me.viaKey && !me.viaLoop && !me.viaExtension;
  async function list(me) {
    const f = await field(); if (!f || !me) return { ok: true, total: 0, rows: [], ready: !!f };
    const out = (await theKey.held(q, f, me.id)).map(({ id, time, says }) => ({ id, name: says.name || Sx('SayChrome', "{Chrome}"), ends: says.ends || '', time, used: used.has(id) ? new Date(used.get(id)).toISOString() : says.day || undefined }));
    return { ok: true, total: out.length, most: MAY.browsers, rows: out, ready: true, version: version() };
  }
  async function make(site, me, body = {}) {
    if (!onSite(me)) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const f = await field(); if (!f || !await theKey.ready(q)) throw new Say(Sx('SayBrowserConnectionsAreNotSetUpOnThisMenchYet8bvi', "Browser connections are not set up on this {Mench} yet"));
    if ((await list(me)).total >= MAY.browsers) throw new Say(Sx('SayYouHaveBrowsersConnectedTheMostAMemberHoldsD1pmc', "You have {} browsers connected, the most {a member} holds. Disconnect one first", MAY.browsers));
    const signer = signerOf(body.signer); if (body.signer && !signer) throw new Say(Sx('SayThatIsNotAKeyABrowserSignsWith', "That is not a key a browser signs with"));
    const name = oneLine(body.name, MAY.name) || Sx('SayChrome', "{Chrome}"), { token, id } = await theKey.make(pool, { site: site.id, member: me.id, list: f, keys: await keys(), open: 'menchx_', says: { name, ...(signer ? { signs: String(body.signer) } : {}) } });
    memo.delete(theKey.digestOf(token)); moved();
    log('[browser] member ' + me.id + ' connected a browser (link ' + id + ')'); told(site, me, 'browser', name);
    return { ok: true, token, id: String(id), name, member: { handle: me.handle, name: me.name || '', cover: me.cover || '' } };
  }
  async function drop(site, me, id) {
    const link = await theKey.drop(pool, q, { site: site.id, member: me.id, list: await field(), id });
    if (!link) throw new Say(Sx('SayThatBrowserIsAlreadyDisconnected', "That browser is already disconnected"));
    for (const [k, v] of memo) if (v.link === String(link)) memo.delete(k);
    moved(); log('[browser] member ' + me.id + ' disconnected a browser (link ' + link + ')');
    return { ok: true };
  }
  // The member a browser's key stands for, remembered for twenty seconds (a disconnect here forgets it at once)
  async function owner(token) {
    if (!TOKEN.test(String(token))) return null;
    const dd = theKey.digestOf(token), hit = memo.get(dd);
    if (hit && Date.now() - hit.at < 20000) return hit.member ? hit : null;
    if (memo.size > 5000) memo.clear();
    const f = await field(), k = f ? await theKey.whose(q, f, await keys(), token) : null, [u] = k ? await mench.entities(q, { id: k.member }, 'id, handle, name, cover') : [];
    if (!u) { memo.set(dd, { at: Date.now() }); return null; }
    const out = { member: { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', viaExtension: true, extLink: String(k.id) }, link: String(k.id), signer: signerOf(k.says.signs), at: Date.now() };
    memo.set(dd, out); return out;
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
  // (one that only an AI model looked up, for an intent this member may not read, is not said to be there)
  const pageOf = async (at, me) => { const u = (await webPages.of([at])).get(at); return u && (u.open || !(await shut(u.id, me))) ? { id: u.id, handle: u.handle, name: u.name, cover: u.cover } : null; };
  // What Mench holds of this very page: its entity, and the entities and intents that hold its address
  async function page(site, me, body = {}) {
    const at = canonical(body.url); if (!at) return { ok: true, entity: null, entities: [], intents: [] };
    const bare = at.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const [entity, found] = await Promise.all([pageOf(at, asReader(me)), api.search(site, '"' + bare.slice(0, 78) + '"', asReader(me), false).catch(() => ({ entities: [], intents: [] }))]);
    return { ok: true, url: at, entity, ...short(found) };
  }
  // The page, and the pages it cites that the member ticked, each an entity under @WebPages: found by its address, or written
  async function entities(site, me, body = {}) {
    if (!await webPages.list()) throw new Say(Sx('SayWebPagesAreNotSetUpOnThisMenchYet9st4', "Web pages are not set up on this {Mench} yet"));
    const want = [body.page, ...(Array.isArray(body.refs) ? body.refs.slice(0, MAY.refs) : [])].filter(x => x && canonical(x.url));
    if (!want.length) throw new Say(Sx('SayThatIsNotTheAddressOfAPage', "That is not the address of a page"));
    const may = () => { if (!mayAdd(me.id)) throw new Say(Sx('SayThatIsALotOfPagesInOneHourTryAgainALittleLat6zpd', "That is a lot of pages in one hour. Try again a little later")); };
    const out = (await together(pool, run => webPages.write(run, site, me.id, want, { may }))).map(({ url, handle, name, created }) => ({ url, handle, name, created }));      // one page, one entity, whoever snaps it at once
    const made = out.filter(x => x.created).length; if (made) { moved(); log('[browser] member ' + me.id + ' brought ' + made + ' web page' + (made > 1 ? 's' : '') + ' on as entities'); }
    return { ok: true, page: out[0], refs: out.slice(1) };
  }
  // What a browser is told of its member when it starts: who they are, whether their vault opens, the handle of @Auto
  async function about(me) {
    let vaultOpen = true, why = '';
    try { await vault.list(me); } catch (e) { if (!(e instanceof Say)) throw e; vaultOpen = false; why = e.message; }
    const auto = Number(await born.idOf(q, 'Auto').catch(() => 0)) || 0, [a] = auto ? await mench.entities(q, { id: auto }, 'handle') : [];
    return { ok: true, member: { id: String(me.id), handle: me.handle, name: me.name || '', cover: me.cover || '' }, vault: vaultOpen, why: why || undefined, auto: a ? a.handle : '', version: version() };
  }

  // ---- the addresses: /api/ext/… ----
  // `me` is who the site's cookie says (pairing, the list, disconnecting, on the app's page); every other address takes the
  // browser's own key, in Authorization, and nothing else.
  async function handle(req, res, site, me, url, u, { json, readJson }) {
    const sub = url.slice('/api/ext/'.length), post = req.method === 'POST';
    res.setHeader('cache-control', 'no-store');
    const fail = e => { if (e instanceof Say) return json(res, e instanceof pub.Refuse ? 403 : 400, { ok: false, error: e.message, again: e.again }); if (e && e.status) return json(res, e.status, { ok: false, error: e.say }); throw e; };
    try {
      if (post && !/application\/json/.test(req.headers['content-type'] || '')) { req.resume(); return json(res, 415, { ok: false, error: Sx('SaySendJSON175d', "Send JSON") }); }
      const body = post ? await readJson(req, sub === 'vault' ? 4000000 : sub === 'snap' ? 200000 : sub === 'entities' ? 60000 : 20000) : {};
      if (sub === 'version' && !post) return json(res, 200, { ok: true, version: version(), words: await says(), set: await goes.of(q, site.id), ...(await policy()) });      // the version this site hands out, for anyone: an installed one older than it is told so; what Mench calls the extension's texts, and what it goes by
      if (sub === 'pair' || sub === 'browsers' || sub === 'forget') {                  // on the app's page, signed in on the site
        if (!onSite(me)) return json(res, 401, { ok: false, error: Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first") });
        if (post && req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return json(res, 403, { ok: false, error: Sx('SayConnectABrowserFromThisSite', "Connect a browser from this {site}") });
        if (sub === 'browsers' && !post) return json(res, 200, await list(me));
        if (sub === 'pair' && post) return json(res, 200, await make(site, me, body));
        if (sub === 'forget' && post) { await drop(site, me, body.id); return json(res, 200, await list(me)); }
        return json(res, 405, { ok: false });
      }
      const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || '')), who = m ? await owner(m[1]) : null;
      if (!who || !(await letIn(who.member.id, { link: who.link }))) return json(res, 401, { ok: false, error: Sx('SayThisBrowserIsNotConnectedConnectItAgainFromM397y', "This browser is not connected. Connect it again from {Mench}"), connect: true });
      const x = who.member, off = who.signer ? signs(who, req) : '';
      if (off) return json(res, 401, { ok: false, error: Sx('SayThisDidNotComeFromTheBrowserThatWasConnected', "This did not come from the browser that was connected"), ...(off === 'clock' ? { clock: Date.now() } : { connect: !req.headers['x-mench-signed'] }) });
      usedNow(site, who).catch(e => log('[browser] the day a browser was used was not kept: ' + String(e && e.message).slice(0, 160)));
      const wait = apiMay('ext:' + who.link, MAY.searches);
      if (wait) { res.setHeader('retry-after', String(wait)); return json(res, 429, { ok: false, wait, error: Sx('SayTooManyRequestsTryAgainInSeconds3qwd', "Too many requests. Try again in {} seconds", wait) }); }
      reader.enterWith({ me: asReader(x) });                                          // a limited intent opens for its member alone, as on the site
      if (enterApp) await enterApp();                                                 // what a browser writes is the doing of Mench for Chrome
      if (sub === 'me' && !post) return json(res, 200, await about(x));
      if (sub === 'vault') {                                                          // as its member locked it (extension/vault.js), and never opened here (./5840354.keep.js)
        if (!who.signer || (!post && u.searchParams.get('lock') !== '2')) return json(res, 400, { ok: false, error: Sx('SayYourVaultHasALockNowThatOnlyYouOpenGetTheNew4p1u', "Your {vault} has a lock now that only you open. Get the newest {Mench for Chrome} and connect this browser again"), again: true });
        return json(res, 200, post ? await vault.act(site, x, body) : { ...(await vault.list(x)), agents: await agents(x) });
      }
      if (sub === 'asks') return who.signer ? json(res, 200, post ? asks.answer(x, body) : asks.waiting(x)) : json(res, 200, { ok: true, asks: [] });
      if (sub === 'search' && !post) return json(res, 200, await search(site, x, u.searchParams.get('q')));
      if (sub === 'page' && post) return json(res, 200, await page(site, x, body));
      if (sub === 'snap' && post) return who.signer ? json(res, 200, await snap.act(site, x, body)) : json(res, 400, { ok: false, error: Sx('SayGetTheNewestMenchForChromeAndConnectThisBrow5a7c', "Get the newest {Mench for Chrome} and connect this browser again"), again: true });
      if (sub === 'entities' && post) return json(res, 200, await entities(site, x, body));
      if (sub === 'signout' && post) { await drop(site, x, who.link); return json(res, 200, { ok: true }); }
      return json(res, 404, { ok: false, error: Sx('SayNoSuchAddress', "No such address") });
    } catch (e) { return fail(e); }
  }

  // The extension as one zip, for the address it is downloaded from: the browser talks to the site it came from. With `store`, as the Chrome Web Store takes it. Its name, what
  // it says of itself, every text of its windows and what it goes by go in as Mench has them that day
  const zips = new Map();
  async function download(origin, store = false, site = 0) {
    const own = await says(), set = await goes.of(q, site), [app] = await mench.entities(q, { id: Number(await born.idOf(q, 'ChromeExtension').catch(() => 0)) || 0 }, 'name');
    const manifest = JSON.parse(fs.readFileSync(path.join(FOLDER, 'manifest.json'), 'utf8'));
    if (app && app.name) manifest.name = String(app.name).slice(0, 75);
    manifest.description = Sx('SayYourPasswordsWhereYouSignInLockedSoOnlyYouCa609k', "Your passwords where you sign in, locked so only you can open them. Any page snapped to see what {Mench} holds of it, or saved to it.").slice(0, 132);      // (as long as Chrome takes)
    manifest.short_name = manifest.action.default_title = Sx('SayMench', "{Mench}");
    if (store) manifest.name = manifest.short_name;      // (one that names Google's browser has to say so in Google's own words, with a credit line)
    manifest.commands.snap.description = Sx('SaySnapThisPageToMench0dzk', "Snap this page to {Mench}");
    const given = { 'defaults.json': { server: origin }, 'words.json': own, 'set.json': set, 'manifest.json': manifest }, key = JSON.stringify([origin, store, own, set, manifest]), wears = colors.rules(Object.entries(set.colors).map(([name, pair]) => ({ name, pair })));
    if (!zips.has(key)) {
      const files = [...extensionFiles().filter(f => !given[f.name]).map(f => (f.name === 'ui.css' ? { ...f, data: Buffer.from(String(f.data).replace('/*{{colors}}*/', () => wears)) } : f)), ...Object.entries(given).map(([name, value]) => ({ name, data: Buffer.from(JSON.stringify(value, null, 2) + '\n') }))];
      if (zips.size > 20) zips.clear();
      zips.set(key, zip(files.map(f => ({ ...f, name: (store ? '' : ZIP_NAME + '/') + f.name }))));      // (the store takes the files themselves, and not a folder of them)
    }
    const file = (store ? 'mench-for-the-store' : ZIP_NAME) + '-' + (version() || '1') + '.zip';
    return { name: file, data: zips.get(key) };
  }

  return { asks, handle, list, make, drop, owner, entities, page, search, about, download, version, story: snap ? snap.story : { mark: async () => 0, of: async () => null }, websites: snap ? snap.sites : { look: async () => '' } };
};
Object.assign(module.exports, { letterOf, zip, crc32, extensionFiles, TOKEN });
