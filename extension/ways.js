// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the passkey a vault opens with. What Mench is, in full: https://mench.com/about
//
// A passkey signs nobody in here. It is asked for its secret (WebAuthn's prf), which the computer gives out for a fingerprint, a face or its
// own password, and always the same for the same question. That secret locks the vault's key (seal.js). It belongs to vault.<the site's name>, an
// address with no page on it: a page of Mench itself, however it was changed, cannot ask for it. The extension can, since it may read every site.
import { siteOf } from './site.js';
import { random, b64, unb64, b64url } from './seal.js';
import { Tx } from './words.js';

const bytesOf = t => new TextEncoder().encode(t);
const placeOf = base => { const at = siteOf(base); return 'vault.' + (at && /[a-z]\.[a-z]/.test(at.base) ? at.base : 'mench.com'); };
// what this computer calls it, for a button
export const lockName = () => { const os = String((navigator.userAgentData || {}).platform || navigator.platform || ''); return /mac/i.test(os) ? Tx('SayTouchID5q48', "Touch ID") : /win/i.test(os) ? Tx('SayWindowsHello2cp2', "Windows Hello") : ''; };
// what went wrong, for a reader. `none`: this computer's passkeys give no secret
export class NoSecret extends Error { constructor() { super(Tx('SayThePasskeyThatWasMadeCannotLockAVaultTryAgai6l3x', "The passkey that was made cannot lock {a vault}. Try again and keep it in iCloud Keychain, {Google} Password Manager or Windows Hello, or choose a password for this computer.")); this.none = true; } }
const sayOf = e => e && e.name === 'NotAllowedError' ? new Error(Tx('SayTheRequestWasClosedOrItTookTooLong922t', "The request was closed, or it took too long.")) : e;

// Asks one of the passkeys a vault has for its secret: { way, secret }
export async function askPasskey(ways) {
  const own = ways.filter(w => w.k === 'passkey'), rp = (own[0] || {}).rp, here = own.filter(w => w.rp === rp); if (!here.length) return null;
  let got; try {
    got = await navigator.credentials.get({ publicKey: { rpId: rp, challenge: random(32), userVerification: 'required', timeout: 120000, hints: ['client-device'],
      allowCredentials: here.map(w => ({ type: 'public-key', id: unb64(w.id) })), extensions: { prf: { evalByCredential: Object.fromEntries(here.map(w => [w.id, { first: unb64(w.s) }])) } } } });
  } catch (e) { throw sayOf(e); }
  const out = got.getClientExtensionResults().prf, way = here.find(w => w.id === b64url(got.rawId));
  if (!way || !out || !out.results || !out.results.first) throw new NoSecret();
  return { way, secret: new Uint8Array(out.results.first) };
}
// Makes one on this computer: { id, rp, s, secret }, or uses the one it has already
export async function makePasskey({ base, owner, handle, ways }) {
  const rp = placeOf(base), salt = random(32), had = ways.filter(w => w.k === 'passkey' && w.rp === rp);
  let made; try {
    made = await navigator.credentials.create({ publicKey: { rp: { id: rp, name: Tx('SayMenchVault', "{Mench} {vault}") }, user: { id: bytesOf('vault ' + owner), name: '@' + handle, displayName: '@' + handle }, challenge: random(32),
      pubKeyCredParams: [-7, -257, -8].map(alg => ({ type: 'public-key', alg })), authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, hints: ['client-device'], timeout: 120000,
      excludeCredentials: had.map(w => ({ type: 'public-key', id: unb64(w.id) })), extensions: { prf: { eval: { first: salt } } } } });
  } catch (e) {
    if (e && e.name === 'InvalidStateError' && had.length) { const { way, secret } = await askPasskey(had); return { ...way, secret, had: true }; }
    throw sayOf(e);
  }
  const id = b64url(made.rawId), out = made.getClientExtensionResults().prf || {}, way = { k: 'passkey', id, rp, s: b64(salt) };
  if (!out.enabled && !(out.results && out.results.first)) {                      // one with no secret is of no use: whoever keeps it is told it may go
    if (PublicKeyCredential.signalUnknownCredential) PublicKeyCredential.signalUnknownCredential({ rpId: rp, credentialId: id }).catch(() => {});
    throw new NoSecret();
  }
  return { ...way, secret: out.results && out.results.first ? new Uint8Array(out.results.first) : (await askPasskey([way])).secret };      // (some give it only when asked again)
}
