// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the passwords a project shares, and who can open them. What Mench is, in full: https://mench.com/about
//
// A project's passwords are locked with a key of its own: 32 random bytes, made in the browser of whoever shares the first one. Whoever is let in has that
// key locked for themselves alone. Mench carries all of it, and has the key at no time. The one thing it could try is to pass itself off as one of two
// people who have not met here before, and that is what the code is for.
//
//   the pair     each member has two keys that belong together, made once: one that everybody may know, to lock something for them, and one that lies in
//                their own vault, to open it
//   asking       whoever wants in is shown ten letters and digits on their own screen, and reads them out to somebody who is in, on the phone or face to
//                face. Mench is handed a proof made with that code, and never the code: it can neither put a key of its own in the place of theirs nor hand
//                them a key that it knows
//   letting in   the project's key, locked for them with both pairs and the code. Once they opened it, it is kept under their own vault's key
//   the book     who is in, each by the key everybody may know, locked with the project's key: only who is in can have written it. Whoever is in it is known
//                from then on, so that no code is needed a second time
//   a new key    when somebody is out, all of it is locked anew with a key they never had (vault.js). What they read before, they have read
//
// All of it is the browser's own cryptography (ECDH on P-256, and what seal.js uses), and asks nothing of Chrome: Node's tests read it as it is.
import { wrap, unwrap, derive, stretch, seal, unseal, random, b64, unb64, b64url, ALPHABET } from './seal.js';

const { subtle } = globalThis.crypto, CURVE = { name: 'ECDH', namedCurve: 'P-256' };
export async function newPair() { const p = await subtle.generateKey(CURVE, true, ['deriveBits']); return { pub: b64url(await subtle.exportKey('raw', p.publicKey)), priv: b64(await subtle.exportKey('pkcs8', p.privateKey)) }; }
// what the two halves of two pairs come to: the same for whoever holds either private one
const agreed = async (priv, pub) => new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: await subtle.importKey('raw', unb64(pub), CURVE, false, []) }, await subtle.importKey('pkcs8', unb64(priv), CURVE, false, ['deriveBits']), 256));
const joined = parts => { const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all; };

// whose something is that belongs to a project: the project, and which of its keys it is under. What was locked for one does not open as another's
export const whose = (space, n, what = '') => 'space ' + space + ' ' + n + (what ? ' ' + what : '');

// ---- what one of its people keeps of a project's vault ----
// `raw` is the key of their own vault, `owner` they, and `s` the project as Mench hands it over: { id, n, mine: { n, own }, book: { id, v }, rows }
const mineOf = (owner, space, n) => owner + ' ' + whose(space, n, 'key');
export const keepKey = async (raw, owner, space, n, key) => ({ n, own: await seal(raw, mineOf(owner, space, n), { key: b64(key) }) });
export const openKey = async (raw, owner, s) => unb64((await unseal(raw, mineOf(owner, s.id, s.mine.n), s.mine.own)).key);
export const sealBook = (key, space, n, book) => seal(key, whose(space, n, 'book'), book);
export const openBook = (key, s) => unseal(key, whose(s.id, s.n, 'book'), s.book.v);
export const sealRow = (key, space, n, e) => seal(key, whose(space, n), e);
export const openRow = (key, s, v) => unseal(key, whose(s.id, s.n), v);

// ---- handing the key over ----
// Locked with two agreements: of a pair made for this once with theirs, and of the giver's own with theirs, so that nobody but the giver can have made it and
// nobody but they can open it. With the code of who asked, where the two have not met before
const said = (space, n, by, to, once, code) => ['share', space, n, by.id, by.pub, to.id, to.pub, once, code ? 'with a code' : 'known'].join(' ');
export async function give(key, { space, n, by, to }, code = null) {
  const once = await newPair(), secret = joined([await agreed(once.priv, to.pub), await agreed(by.priv, to.pub), ...(code ? [code] : [])]);
  return { n, by: Number(by.id), p: by.pub, o: once.pub, c: code ? 1 : 0, w: await wrap(secret, said(space, n, by, to, once.pub, code), String(to.id), key) };
}
export async function take(given, { space, to }, code = null) {
  if (!!given.c !== !!code) throw new Error('not handed over that way');
  const secret = joined([await agreed(to.priv, given.o), await agreed(to.priv, given.p), ...(code ? [code] : [])]);
  return unwrap(secret, said(space, given.n, { id: given.by, pub: given.p }, to, given.o, code), String(to.id), given.w);
}

// ---- the code who asks reads out ----
// Fifty bits by chance, stretched two million times before anything is made of them: good for the days until somebody has let them in
const proofOf = async (secret, space, who) => b64url(await derive(secret, ['ask', space, who.id, who.pub].join(' ')));
const plain = typed => String(typed || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
export async function newAsk(space, me, rounds) {
  const code = [...random(10)].map(b => ALPHABET[b % 32]).join(''), salt = random(16), secret = await stretch(code, salt, rounds);
  return { code: code.slice(0, 5) + '-' + code.slice(5), secret, ask: { p: me.pub, s: b64(salt), m: await proofOf(secret, space, me) } };
}
// what was typed for somebody's code: the secret it comes to, or null where it is not the one their request was made with
export async function heard(typed, space, who, ask, rounds) {
  const code = plain(typed); if (code.length !== 10) return null;
  const secret = await stretch(code, unb64(ask.s), rounds); return await proofOf(secret, space, { id: who, pub: ask.p }) === ask.m ? secret : null;
}

// ---- the book ----
// { people: { id: { p: their key that everybody may know, at, by } }, left: [{ id, name, at }] }. name: '' for somebody who was erased on Mench since
export const inBook = (book, id, p, by) => ({ ...book, people: { ...book.people, [id]: { p, at: new Date().toISOString(), by: Number(by) } }, left: (book.left || []).filter(x => String(x.id) !== String(id)) });
export const outOfBook = (book, gone, erased = []) => ({ people: Object.fromEntries(Object.entries(book.people).filter(([id]) => !gone.some(g => String(g.id) === id))), left: [...(book.left || []).filter(x => !gone.some(g => String(g.id) === String(x.id))), ...gone.map(g => ({ id: String(g.id), name: g.name, at: new Date().toISOString() }))].slice(-60).map(x => (erased.includes(String(x.id)) ? { ...x, name: '' } : x)) });
// who could read this password as it is now, and is out: whoever left the project after it was shared there and before it was changed, and a whole project that
// shared it once: [{ name, at }]
export const couldRead = (book, e) => { const from = [e.since, e.shared].filter(Boolean).sort().pop() || ''; return !e.password ? [] : [...((book && book.left) || []).filter(x => x.at > from), ...(e.seen || []).filter(x => x.at > (e.since || ''))]; };
