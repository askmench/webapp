// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: what its member does with the passwords a project shares. What Mench is, in full: https://mench.com/about
//
//   settle      what others left to this browser, put in order: a key its member was handed is opened and kept under their own vault's, whoever is in the book
//               is known from then on, and where somebody is no longer in the project its passwords are locked anew with a key they never had. Whoever was
//               erased on Mench is named in no book any more, however long ago they left
//   share       one of their own given to a project, whose first one makes its key       takeBack   one of a project's, theirs alone again
//   askIn       their request, with the code they read out                               letIn      somebody else's, by the code they were read
//   takeOut     somebody put out, by who runs the project                                closeAll   all of it taken away, where nobody can open it any more
//   people      who is in, who waits, and who could read what they no longer may
// How it is locked is share.js, what may be done by whom the server's (apps/5840354.share.js).
import { seal, unseal, newKey, b64, unb64 } from './seal.js';
import { newPair, newAsk, heard, give, take, keepKey, openRow, sealRow, sealBook, openBook, inBook, outOfBook } from './share.js';
import * as vault from './vault.js';
import { Tx } from './words.js';

const shutNow = () => new Error(Tx('SayYourVaultIsLocked0xxd', "Your {vault} is locked.")), spaceOf = (v, id) => (v.spaces || []).find(s => s.id === String(id));
// the two keys passwords are shared with this member by, and who they know: { id, pub, priv, people: { id: { p } }, asks: { project: { code, s } } }
async function pairOf(v, make = false) {
  const raw = await vault.key(); if (!raw) throw shutNow();
  if (v.pair) { const o = await unseal(raw, v.owner + ' pair', v.pair.v); return { id: String(v.owner), people: {}, asks: {}, ...o }; }
  return make ? { id: String(v.owner), ...await newPair(), people: {}, asks: {} } : null;
}
const keepPair = async (v, { pub, priv, people, asks }) => vault.write({ pair: { p: pub, v: await seal(await vault.key(), v.owner + ' pair', { pub, priv, people, asks }) } });
// whoever is in a book is known from then on: true where somebody was not
const learn = (me, book) => { let more = false; for (const [id, { p }] of Object.entries(book.people)) if (id !== me.id && (me.people[id] || {}).p !== p) { me.people[id] = { p }; more = true; } return more; };
// what somebody else changed a moment ago is read again, and tried once more
async function twice(work) { let v = await vault.kept({ fresh: true }), out; try { out = await work(v); } catch (e) { if (!(e.data && e.data.again)) throw e; out = await work(await vault.kept({ fresh: true })); } await vault.kept({ fresh: true }); return out; }

export const settle = () => navigator.locks.request('mench settles', async () => {
  let v = await vault.kept({ fresh: true }); const raw = await vault.key(); if (!raw || !(v.spaces || []).some(s => s.mine)) return false;
  const me = await pairOf(v); let did = false, more = false;
  for (const s of v.spaces) if (me && s.mine && !s.mine.own) {
    const g = s.mine, asked = me.asks[s.id], known = (me.people[g.by] || {}).p === g.p; if (g.c ? !asked : !known) continue;      // handed over by somebody this vault does not know: their member asks once more (people)
    const k = await take(g, { space: s.id, to: me }, g.c ? unb64(asked.s) : null).catch(() => null), book = k && await openBook(k, s).catch(() => null); if (!book || (book.people[g.by] || {}).p !== g.p) continue;
    await vault.write({ space: s.id, mine: await keepKey(raw, v.owner, s.id, g.n, k) }); delete me.asks[s.id]; learn(me, book); more = did = true;
  }
  if (did) { await keepPair(v, me); v = await vault.kept({ fresh: true }); more = false; }
  for (const s of v.spaces) { const k = await vault.keyOf(v, s); if (k && me && learn(me, await openBook(k, s).catch(() => ({ people: {} })))) more = true; }
  if (more) await keepPair(v, me);
  for (const s of v.spaces) {
    const k = (s.gone || []).length + (s.erased || []).length ? await vault.keyOf(v, s) : null; if (!k) continue;
    if (s.gone.length || (await openBook(k, s).catch(() => ({ left: [] }))).left.some(x => x.name && s.erased.includes(String(x.id)))) try { await renew(v, s, s.gone); v = await vault.kept({ fresh: true }); did = true; } catch (e) { /* another browser was faster, or the next time */ }
  }
  return did;
});
const numberOf = before => Math.max(before + 1, Math.floor(Date.now() / 1000));      // a key is told by the second it was made: a later one is always more, also where a project began anew
// All of a project's locked with a new key, for everybody who is in but these
async function renew(v, s, out) {
  const raw = await vault.key(), k0 = await vault.keyOf(v, s), me = await pairOf(v), n = numberOf(s.n), k = newKey(), book = outOfBook(await openBook(k0, s), out, s.erased);
  const stay = s.people.filter(p => p.id !== me.id && book.people[p.id]), rows = await Promise.all(s.rows.map(async r => ({ id: r.id, v: await sealRow(k, s.id, n, await openRow(k0, s, r.v)) })));
  await vault.write({ space: s.id, renew: { n, mine: await keepKey(raw, v.owner, s.id, n, k), book: await sealBook(k, s.id, n, book), was: s.book.id, rows, keys: await Promise.all(stay.map(async p => ({ to: p.id, ...await give(k, { space: s.id, n, by: me, to: { id: p.id, pub: book.people[p.id].p } }) }))) } });
}

// ---- a credential given to a project, and taken back ----
export const share = (id, space) => twice(async v => {
  const raw = await vault.key(), e = await vault.entry(id); let s = spaceOf(v, space); if (!raw) throw shutNow(); if (!e || !s) throw new Error(Tx('SayThatCredentialIsNotInYourVault6x4i', "That {credential} is not in your {vault}."));
  if (!s.n) {
    const me = await pairOf(v, true), k = newKey(), n = numberOf(0); if (!v.pair) await keepPair(v, me);
    await vault.write({ space: s.id, begin: { n, book: await sealBook(k, s.id, n, inBook({ people: {}, left: [] }, me.id, me.pub, me.id)), mine: await keepKey(raw, v.owner, s.id, n, k) } }); v = await vault.kept({ fresh: true }); s = spaceOf(v, space);
  }
  const k = await vault.keyOf(v, s); if (!k) throw new Error(Tx('SayYouHaveNotBeenLetInThereYet58vs', "You have not been let in there yet."));
  const { space: from, at, id: was, ...own } = e, r = await vault.write({ space: s.id, n: s.n, put: [{ v: await sealRow(k, s.id, s.n, { ...own, shared: new Date().toISOString() }) }] }); await vault.write({ remove: String(id) });
  return r.ids[0];
});
export const takeBack = id => twice(async v => {
  const raw = await vault.key(), e = await vault.entry(id); if (!raw) throw shutNow(); if (!e || !e.space) throw new Error(Tx('SayThatCredentialIsNotInYourVault6x4i', "That {credential} is not in your {vault}."));
  const { space, at, id: was, shared, ...own } = e, r = await vault.write({ put: [{ v: await seal(raw, v.owner, { ...own, seen: [...(own.seen || []).filter(x => x.name !== space.name), { name: space.name, at: new Date().toISOString() }] }) }] });
  await vault.write({ space: space.id, remove: String(id) }); return r.ids[0];
});

// ---- letting people in, and out ----
export const askIn = space => twice(async v => { const me = await pairOf(v, true), a = await newAsk(String(space), me); me.asks[space] = { code: a.code, s: b64(a.secret) }; await keepPair(v, me); await vault.write({ space: String(space), ask: a.ask }); return a.code; });
export const letIn = (space, ask, typed) => twice(async v => {
  const s = spaceOf(v, space), a = s && (s.asks || []).find(x => x.id === String(ask)), k = s && await vault.keyOf(v, s); if (!a || !k) throw new Error(Tx('SayNobodyAsksThatAnyMore04nt', "Nobody asks that any more."));
  const secret = await heard(typed, s.id, a.who.id, a); if (!secret) throw new Error(Tx('SayThatIsNotTheCodeTheySeeAskThemToReadItOutOnc799a', "That is not the code they see. Ask them to read it out once more."));
  const me = await pairOf(v), book = inBook(await openBook(k, s), a.who.id, a.p, me.id), key = await give(k, { space: s.id, n: s.n, by: me, to: { id: a.who.id, pub: a.p } }, secret);
  await vault.write({ space: s.id, let: { ask: a.id, key, book: await sealBook(k, s.id, s.n, book), was: s.book.id } }); me.people[a.who.id] = { p: a.p }; await keepPair(v, me);
});
export const turnDown = (space, ask) => twice(() => vault.write({ space: String(space), dropAsk: String(ask) }));
export const takeAskBack = space => twice(async v => { const me = await pairOf(v); if (me && me.asks[space]) { delete me.asks[space]; await keepPair(v, me); } await vault.write({ space: String(space), dropAsk: 'mine' }); });
export const takeOut = (space, id) => twice(v => { const s = spaceOf(v, space); return renew(v, s, s.people.filter(p => p.id === String(id))); });
export const closeAll = space => twice(() => vault.write({ space: String(space), close: true }));

/* How a project stands with this member, for the page of all passwords:
   { how: 'in' (they open its passwords), 'asked' (they wait to be let in, with the code they read out), 'out' (they may ask), book } */
export async function people(v, s) {
  const k = await vault.keyOf(v, s); if (k) return { how: 'in', book: await openBook(k, s).catch(() => ({ people: {}, left: [] })) };
  const me = await pairOf(v), a = me && me.asks[s.id]; return a && (s.asking || s.mine) ? { how: 'asked', code: a.code } : { how: 'out' };
}
