// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the lock on a member's vault. What Mench is, in full: https://mench.com/about
//
// The vault's key is 32 random bytes, made in the browser of its member. Every credential is locked with it before it leaves that
// browser, so what Mench keeps opens for nobody else: not for its server, not for whoever changes its code, nor for whoever holds a
// copy of its database. The key itself is kept on Mench as well, locked once more for each way its member opens it: the secret of a
// passkey, which a computer gives out for a fingerprint alone, and the recovery code they print. With every way lost, the vault stays shut.
//
// All of it is the browser's own cryptography: AES-256-GCM, and HKDF and PBKDF2 with SHA-256. It asks nothing of Chrome, so Node's tests
// read it as it is.
const { subtle } = globalThis.crypto, bytesOf = t => new TextEncoder().encode(t), textOf = b => new TextDecoder().decode(b);
export const random = n => globalThis.crypto.getRandomValues(new Uint8Array(n));
export const b64 = bytes => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const b64url = bytes => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Something locked says what it is and whose: what was locked for one member, or as something else, does not open in its place
const keys = new Map();                                                         // the raw key → the browser's own form of it, so that a vault of a thousand opens at once
export const forgetKeys = () => keys.clear();
async function keyOf(raw) {
  const name = b64(raw); if (keys.size > 20) keys.clear();
  if (!keys.has(name)) keys.set(name, await subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']));
  return keys.get(name);
}
async function shut(raw, what, owner, bytes) {
  const iv = random(12), body = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytesOf('mench vault 2 ' + what + ' ' + owner) }, await keyOf(raw), bytes));
  const all = new Uint8Array(12 + body.length); all.set(iv); all.set(body, 12);
  return b64(all);
}
async function opened(raw, what, owner, kept) {
  const all = unb64(kept);
  return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12), additionalData: bytesOf('mench vault 2 ' + what + ' ' + owner) }, await keyOf(raw), all.slice(12)));
}

// ---- the vault's key ----
export const newKey = () => random(32);
// what a key is told by, which says nothing of the key: the same on everything it locks
export const printOf = async key => b64url(new Uint8Array(await subtle.digest('SHA-256', new Uint8Array([...bytesOf('mench vault 2 print '), ...key]))).slice(0, 12));

// ---- one credential ----
// Spaces fill it up to a round length, so that how long it is says little of the password in it
export async function seal(key, owner, entry) {
  const said = JSON.stringify(entry), length = bytesOf(said).length;
  return 'v2.' + await shut(key, 'entry', owner, bytesOf(said + ' '.repeat((256 - length % 256) % 256)));
}
export async function unseal(key, owner, value) {
  if (!String(value).startsWith('v2.')) throw new Error('not locked by its member');
  return JSON.parse(textOf(await opened(key, 'entry', owner, String(value).slice(3))));
}

// ---- the ways the key is opened ----
// `secret` is what only that way gives: a passkey's own, a recovery code's, or a password's once it is stretched
export async function derive(secret, how) {
  const base = await subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: bytesOf('mench vault 2 ' + how) }, base, 256));
}
export const wrap = async (secret, how, owner, key) => 'k2.' + await shut(await derive(secret, how), 'key by ' + how, owner, key);
export async function unwrap(secret, how, owner, kept) {
  if (!String(kept).startsWith('k2.')) throw new Error('not a way to open a vault');
  return opened(await derive(secret, how), 'key by ' + how, owner, String(kept).slice(3));
}
// A password of this computer's own, where its passkeys give no secret: trying one takes a quarter of a second or more
export const ROUNDS = 2000000;
export async function stretch(password, salt, rounds = ROUNDS) {
  const base = await subtle.importKey('raw', bytesOf(String(password).normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, 256));
}

// ---- the recovery code ----
// 28 letters and digits by chance (140 bits), and four that tell a slip of the hand before anything is tried. None reads like another: O is
// taken for 0, and I and L for 1, whoever copies it from paper.
export const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const checkOf = async said => [...new Uint8Array(await subtle.digest('SHA-256', bytesOf('mench vault 2 code ' + said))).slice(0, 4)].map(b => ALPHABET[b % 32]).join('');
export async function newCode() {
  const said = [...random(28)].map(b => ALPHABET[b % 32]).join('');
  return (said + await checkOf(said)).match(/.{4}/g).join('-');
}
// what was typed, read as the code it is: { secret } or null where it is no code of ours
export async function readCode(typed) {
  const said = String(typed || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (said.length !== 32 || [...said].some(c => !ALPHABET.includes(c)) || await checkOf(said.slice(0, 28)) !== said.slice(28)) return null;
  return { secret: bytesOf(said) };
}
