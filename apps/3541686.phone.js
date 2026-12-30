// @ts-check
// App 3541686 on mench.com: Messages (@Messages). What a member's phone or computer is told while Mench is not open on it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Web Push, as the standards say it (RFC 8030, 8188, 8291, 8292), with nothing to install and nobody in between but the maker of the browser. A browser its member allows gives an
   address at its maker's own service and two keys. What is sent there is locked with them, so that only that browser opens it, and signed with a key of the site that comes from the
   site key (sitekey.js): nothing more has to be kept anywhere. On its side web/sw.js shows it, and opens the page it is about.

   On Mench: each device is a line of the value of one link, from @PhonesToTell to the member (apps/5736774.keeps.js). It stands under @PrivateValues, so no list, search or download says it.

     tell      every device of a member is told; one whose address its service no longer knows is forgotten
     devices   what a member is shown of them: { id, kind, at }
     pack      one message locked for one browser. Pure, but for the two random values it may be handed
     signed    what proves to a push service who sends it */
const crypto = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const N = Number, MOST = require('../numbers')({ devices: 'DevicesToTell', hours: ['HoursADeviceIsWaitedFor', 3600] });
// the services of the browsers there are: an address anywhere else is asked by nobody
const SERVICES = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];
const b64 = (/** @type {any} */ b) => Buffer.from(b).toString('base64url'), un64 = (/** @type {any} */ s) => Buffer.from(String(s || ''), 'base64url');
const hmac = (/** @type {Buffer} */ key, /** @type {Buffer} */ data) => crypto.createHmac('sha256', key).update(data).digest();
const idOf = (/** @type {string} */ address) => crypto.createHash('sha256').update(address).digest('hex').slice(0, 16);

/** A device as a browser hands it over, or null: { e: its address, p, a: its two keys, o: the site it was made on, n: which kind it is (the menu DeviceKinds), t: when }
    @param {any} given */
function device(given) {
  const s = (given && given.sub) || {}, k = s.keys || {}; let u; try { u = new URL(String(s.endpoint || '')); } catch (e) { return null; }
  const at = String(given.origin || ''), known = SERVICES.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !known || u.href.length > 1000 || un64(k.p256dh).length !== 65 || un64(k.auth).length !== 16 || !/^https?:\/\/[a-z0-9.:-]{1,200}$/i.test(at)) return null;
  return { e: u.href, p: b64(un64(k.p256dh)), a: b64(un64(k.auth)), o: at, n: /^[a-z]{2,12}$/.test(String(given.kind)) ? given.kind : 'other', t: Date.now() };
}
/** the devices a value holds @param {any} v @returns {any[]} */
const devicesIn = v => String(v || '').split('\n').map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(d => d && d.e && d.p && d.a);
/** The value once one was added ({ sub, kind, origin }) or taken off ({ off: its id }): '' where none is left @param {any} given @param {string} had */
function written(given, had) {
  const all = devicesIn(had), d = given && given.off ? null : device(given); if (given && !given.off && !d) return undefined;
  const now = d ? [...all.filter(x => x.e !== d.e), d].slice(-MOST.devices) : all.filter(x => idOf(x.e) !== String(given.off));
  return now.map(x => JSON.stringify(x)).join('\n');
}

/** the pair of keys the site signs with, from 32 bytes only it has @param {Buffer} seed */
function pairOf(seed) {
  for (let i = 0; ; i++) { const ec = crypto.createECDH('prime256v1'), d = Buffer.from(crypto.hkdfSync('sha256', seed, Buffer.alloc(0), 'push' + i, 32));
    try { ec.setPrivateKey(d); } catch (e) { continue; }      // (one in four billion is no key of this curve)
    const pub = ec.getPublicKey(); return { pub: b64(pub), key: crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: b64(d), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)) } }) }; }
}
/** @param {{ pub: string, key: any }} pair @param {string} address @param {string} who @param {number} [now] */
function signed(pair, address, who, now = Date.now()) {
  const said = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(address).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: who }].map(x => b64(JSON.stringify(x))).join('.');
  return 'vapid t=' + said + '.' + b64(crypto.sign('sha256', Buffer.from(said), { key: pair.key, dsaEncoding: 'ieee-p1363' })) + ', k=' + pair.pub;
}
/** @param {{ p: string, a: string }} to @param {string} words @param {{ salt?: Buffer, mine?: any }} [o] */
function pack(to, words, { salt = crypto.randomBytes(16), mine = null } = {}) {
  const ec = mine || crypto.createECDH('prime256v1'); if (!mine) ec.generateKeys();
  const theirs = un64(to.p), ours = ec.getPublicKey(), last = Buffer.from([1]), said = (/** @type {string} */ s) => Buffer.from('Content-Encoding: ' + s + '\0');
  const shared = hmac(hmac(un64(to.a), ec.computeSecret(theirs)), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours, last])), root = hmac(salt, shared);
  const lock = crypto.createCipheriv('aes-128-gcm', hmac(root, Buffer.concat([said('aes128gcm'), last])).subarray(0, 16), hmac(root, Buffer.concat([said('nonce'), last])).subarray(0, 12));
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, lock.update(Buffer.from(words + '\x02')), lock.final(), lock.getAuthTag()]);
}

/** @param {{ keeps: any, seed: () => Promise<Buffer>, Say: any, Refuse: any, home?: any, send?: any, log?: (line: string) => void }} at */
module.exports = ({ keeps, seed, Say, Refuse, home = 'https://localhost', send = fetch, log = () => {} }) => {
  /** @type {any} */ let pair = null; const keys = async () => pair || (pair = pairOf(await seed()));
  const mine = (/** @type {any} */ me) => { if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const heldBy = async (/** @type {number} */ id) => devicesIn(await keeps.value(id, 'phones'));
  /** What the page needs to add this browser, and the devices there are @param {any} me */
  async function devices(me) { mine(me); return { ok: true, key: (await keys()).pub, devices: (await heldBy(me.id)).map(d => ({ id: idOf(d.e), kind: d.n, at: d.t })) }; }
  /** Every device of a member is told: { title, body, to: the address of a page here, tag: what takes the place of what }. Gives how many were
      @param {number} id @param {{ title: string, body?: string, to: string, tag?: string }} what */
  async function tell(id, { title, body = '', to, tag = '' }) {
    const all = await heldBy(N(id)); if (!all.length) return 0; const k = await keys(); let told = 0;
    await Promise.all(all.map(async d => {
      const words = JSON.stringify({ title: String(title).slice(0, 120), body: String(body).slice(0, 300), to, tag, always: new URL(d.e).hostname.endsWith('.apple.com') || undefined });      // (Apple takes the leave back from a site that is sent something and shows nothing)
      let status = 0; try { status = (await send(d.e, { method: 'POST', headers: { ttl: String(MOST.hours), urgency: 'high', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', authorization: signed(k, d.e, d.o.startsWith('https:') ? d.o : String(home)) }, body: pack(d, words), signal: AbortSignal.timeout(15000) })).status; } catch (e) { /* not reached: it hears of the next one */ }
      if (status >= 200 && status < 300) told++; else if (status === 404 || status === 410) { await keeps.keep({ id: 1 }, { id: N(id) }, 'phones', { off: idOf(d.e) }).catch(() => {}); log('[phone] a device of member ' + id + ' is told no more: its service no longer knows it'); } else log('[phone] a device of member ' + id + ' was not told: ' + (status || 'no answer')); }));
    return told;
  }
  /** One added, one taken off, or all of them told that it works @param {any} site @param {any} me @param {any} body */
  async function set(site, me, body) {
    mine(me); if (body.try) { const n = await tell(me.id, { title: Sx('SayThisIsHowItLooks', "This is how it looks"), body: Sx('SayItTellsYouWhenSomethingWaitsForYouAndWhenAnA4f4w', "It tells you when something waits for you, and when an answer is ready."), to: String(body.to || '/'), tag: 'try' }); if (!n) throw new Say(Sx('SayNoDeviceCouldBeTold', "No device could be told")); return { ok: true, told: n }; }
    await keeps.keep(site, me, 'phones', body.off ? { off: String(body.off) } : { sub: body.sub, kind: body.kind, origin: body.origin }); return devices(me);
  }
  return { devices, tell, set };
};
Object.assign(module.exports, { pack, signed, pairOf, device, devicesIn, written, idOf });
