// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: sign-in codes, the six digits that change every half minute (RFC 6238), and what is wrong with a password.
// What Mench is, in full: https://mench.com/about  (It asks nothing of Chrome, so Node's tests read it as it is.)
import { Nx, Lx } from './words.js';

const { subtle } = globalThis.crypto, BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// What a site gives to set a code up with: the text behind its QR code (otpauth://totp/…), or the key it writes beside it.
// { key, digits, period, hash } or null where it is neither
export function readOtp(given) {
  const said = String(given || '').trim(); let key = said, digits = 6, period = 30, hash = 'SHA-1';
  if (/^otpauth:/i.test(said)) {
    let u; try { u = new URL(said); } catch (e) { return null; } if (u.host !== 'totp' && !/^\/\/totp\//i.test(u.pathname)) return null;      // (a counted code, hotp, is another thing)
    const p = u.searchParams; key = p.get('secret') || ''; digits = Number(p.get('digits')) || 6; period = Number(p.get('period')) || 30;
    hash = { SHA1: 'SHA-1', SHA256: 'SHA-256', SHA512: 'SHA-512' }[String(p.get('algorithm') || 'SHA1').toUpperCase().replace(/-/g, '')] || '';
  }
  key = key.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  return key.length >= 16 && [...key].every(c => BASE32.includes(c)) && digits >= 6 && digits <= 8 && period >= 15 && period <= 120 && hash ? { key, digits, period, hash } : null;
}
const bytesOf = key => { const out = []; let have = 0, bits = 0; for (const c of key) { bits = (bits << 5) | BASE32.indexOf(c); have += 5; if (have >= 8) { have -= 8; out.push((bits >> have) & 255); } } return new Uint8Array(out); };
// The code at a moment, and how many seconds it is good for still
export async function codeOf(given, now = Date.now()) {
  const o = typeof given === 'string' ? readOtp(given) : given; if (!o) return null;
  const turn = Math.floor(now / 1000 / o.period), msg = new DataView(new ArrayBuffer(8)); msg.setUint32(0, Math.floor(turn / 2 ** 32)); msg.setUint32(4, turn >>> 0);
  const key = await subtle.importKey('raw', bytesOf(o.key), { name: 'HMAC', hash: o.hash }, false, ['sign']), mac = new Uint8Array(await subtle.sign('HMAC', key, msg.buffer)), at = mac[mac.length - 1] & 15;
  const n = ((mac[at] & 127) << 24) | (mac[at + 1] << 16) | (mac[at + 2] << 8) | mac[at + 3];
  return { code: String(n % 10 ** o.digits).padStart(o.digits, '0'), left: o.period - Math.floor(now / 1000) % o.period, period: o.period };
}

// ---- what is wrong with a password ----
// Weak: a program that guesses finds it within hours. How much there is to guess is counted from its length and the kinds of signs in it. A word
// counts for one choice among the words people use (14 bits), and a run (1234, aaaa, qwerty), a year and what everybody uses for next to nothing.
// The runs and the words are these and whatever Mench adds to them
const RUNS = ['0123456789', '9876543210', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'], USUAL = ['password', 'passw0rd', 'welcome', 'letmein', 'admin', 'iloveyou', 'monkey', 'dragon', 'football', 'sunshine', 'princess', 'master', 'login', 'secret', 'changeme', 'default', 'test', 'hello'];
const runs = () => [...new Set([...RUNS, ...Lx('a run on a keyboard')])]; let usual = { of: null, re: null };
function everybodys() { const more = Lx('a password everybody tries'); if (!usual.re || usual.of !== more) usual = { of: more, re: new RegExp([...new Set([...USUAL, ...more])].sort((a, b) => b.length - a.length).map(w => w.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|'), 'gi') }; return usual.re; }
export function bitsOf(password) {
  let s = String(password || '').replace(everybodys(), '0').replace(/(19|20)\d\d/g, '0').replace(/(.)\1{2,}/g, '$1'), words = 0;
  for (const run of runs()) for (let n = run.length; n >= 4; n--) for (let i = 0; i + n <= run.length; i++) { const at = s.toLowerCase().indexOf(run.slice(i, i + n)); if (at >= 0) s = s.slice(0, at) + '0' + s.slice(at + n); }
  s = s.replace(/[A-Za-z]{4,}/g, w => /^([A-Z]?[a-z]+|[A-Z]+)$/.test(w) && /[aeiouy]/i.test(w) && !/[^aeiouy]{5}/i.test(w) ? (words += Math.ceil(w.length / 9), '') : w);
  const kinds = (/[a-z]/.test(s) ? 26 : 0) + (/[A-Z]/.test(s) ? 26 : 0) + (/\d/.test(s) ? 10 : 0) + (/[^A-Za-z0-9]/.test(s) ? 30 : 0);
  return words * 14 + s.length * Math.log2(kinds || 1);
}
export const weak = password => !!password && bitsOf(password) < Nx('BitsOfAStrongPassword', { least: 50 });
// Used in more than one place: whoever learns it at one signs in at the others. The same account of one owner at two addresses is one place.
export function reused(entries, placeOf) {
  const by = new Map();
  for (const e of entries) if (e.password) by.set(e.password, (by.get(e.password) || new Set()).add(placeOf(e) || e.id));
  return new Set(entries.filter(e => e.password && by.get(e.password).size > 1).map(e => e.id));
}
// Leaked: among the passwords that were stolen somewhere and are in every guesser's list (Have I Been Pwned). Only the first five signs of its
// print are sent, which hundreds of others share; what comes back is compared here. How often it was seen, or 0
export async function leaked(password, fetcher = fetch) {
  const print = [...new Uint8Array(await subtle.digest('SHA-1', new TextEncoder().encode(password)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  const r = await fetcher('https://api.pwnedpasswords.com/range/' + print.slice(0, 5), { headers: { 'Add-Padding': 'true' }, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('the list did not answer (' + r.status + ')');
  const line = (await r.text()).split(/\r?\n/).find(l => l.startsWith(print.slice(5) + ':'));
  return line ? Number(line.split(':')[1]) || 0 : 0;
}
