// App 5840354 on mench.com: Credentials (@Credentials).
// A member's vault as the ledger holds it. What is in it is locked in their own browser (extension/seal.js) and opens nowhere else: here it is
// counted, kept, replaced and taken back, and never read.
'use strict';
const together = require('../together'), ledgerOrder = require('../ledgerorder'), born = require('../born'), pub = require('../publish');
const Sx = require('../say');
const { refused } = require('../rights');
const N = Number;

const MAY = require('../numbers')({ kept: 'CredentialsInAVault', added: 'CredentialsAddedAtOnce', ways: 'WaysToOpenAVault' });
module.exports = ({ beat, can, keys, pool, q, spaces = require('../spaces'), told = () => {} }) => {
  /* ---- the vault ----
     Each credential is a link of the type born VaultEntry, from the member to themselves, its value the credential locked by its member ('v2.').
     The ways its key is opened are fields of the member (Include, from the entity born VaultWay), each the key locked once more for that way:
     { k: 'passkey', id, rp, s, w, f, n } or { k: 'code', w, f }; f tells which key it is of, and is the same on all of them.
     The sites it is never to save for are a field too (from the entity born VaultNever), one value locked by the member as a credential is.
     The two keys passwords are shared with them by are one more (from the entity born VaultIdentity): { p: the one everybody may know, v: the other, locked by the member }.
     What a space shares is ./5840354.share.js.
     One kept before its member had a lock of their own lies under the site's key ('v1.', ./5840354.js). It is listed and opened on Credentials
     until they make one, is then handed over once to be locked anew, and what the ledger had of it is blanked.
     A vault is for whoever may take the key action @MayKeepPasswords (rights.js), signed in on the site or through their own browser: never for an API key, an
     agent or a loop. */
  const vault = require('./5840354'), share = require('./5840354.share')({ q, spaces }), OLD_AT_ONCE = 100, opened = new Map();
  const SEALED = /^v2\.[A-Za-z0-9+/]{40,90000}={0,2}$/, WRAPPED = /^k2\.[A-Za-z0-9+/]{60,120}={0,2}$/, PRINT = /^[A-Za-z0-9_-]{16}$/;
  const isId = v => /^\d{1,18}$/.test(String(v ?? '')), oneLine = (v, most) => String(v ?? '').replace(/[\r\n\t\u0000]+/g, ' ').trim().slice(0, most);
  async function vaultFor(me) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Say(Sx('SaySignInOnTheSiteToOpenYourVault', "Sign in on the {site} to open your {vault}"));
    if (!(await can(me.id, 'MayKeepPasswords').catch(() => false))) throw new pub.Say(refused());
    const { vaultentry: type, vaultway: way, vaultnever: never, vaultidentity: pair } = await born.idsOf(q, ['VaultEntry', 'VaultWay', 'VaultNever', 'VaultIdentity']).catch(() => ({})); if (!N(type)) throw new pub.Say(Sx('SayTheVaultIsNotSetUpOnThisLedgerYet', "The {vault} is not set up on this {ledger} yet"));
    return { type: N(type), way: N(way) || 0, never: N(never) || 0, pair: N(pair) || 0, root: (await keys()).root };
  }
  const LIVE = 'l.intent_in IS NULL AND l.intent_out IS NULL', WHEN = '(SELECT time FROM mench.chains c WHERE c.id = l.id) AS at';
  const rowsOf = (run, at, me, id) => run(`SELECT l.id, l.value, ${WHEN} FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.entity_out = $2 AND ${LIVE}${id ? ' AND l.id = $3' : ''} ORDER BY l.id DESC`, id ? [at.type, me.id, id] : [at.type, me.id]);
  const waysOf = async (run, at, me) => (at.way ? await run(`SELECT l.id, l.value, ${WHEN} FROM mench.links l WHERE l.entity_in = $1 AND l.entity_out = $2 AND l.type = $3 AND ${LIVE} ORDER BY l.id`, [at.way, me.id, pub.INCLUDE]) : [])
    .map(r => { try { return { ...JSON.parse(r.value), id: undefined, key: JSON.parse(r.value).id, link: String(r.id), at: r.at }; } catch (e) { return null; } }).filter(Boolean);
  const fieldOf = async (run, field, me) => (field ? await run(`SELECT l.id, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.entity_out = $2 AND l.type = $3 AND ${LIVE} ORDER BY l.id + 0 DESC LIMIT 1`, [field, me.id, pub.INCLUDE]) : [])[0], neverOf = (run, at, me) => fieldOf(run, at.never, me), pairOf = (run, at, me) => fieldOf(run, at.pair, me);
  const isOld = r => String(r.value || '').startsWith('v1.');

  // What Credentials and Drive show of it: how many there are, and how it is opened. The old ones are listed until there is a lock.
  async function vaultList(me) {
    const at = await vaultFor(me), all = await rowsOf(q, at, me), ways = await waysOf(q, at, me);
    if (ways.length) return { ok: true, locked: true, total: all.length, old: all.filter(isOld).length, rows: [], ways: ways.map(w => ({ kind: w.k, name: w.n || '', at: w.at })) };
    const rows = all.filter(isOld).map(r => { try { const e = vault.open(at.root, me.id, r.value); return { id: String(r.id), title: e.title, url: e.url, username: e.username, password: !!e.password, notes: !!e.notes, at: r.at }; }
      catch (e) { return { id: String(r.id), title: Sx('SayACredentialThatCouldNotBeOpened', "{A credential} that could not be opened"), url: '', username: '', password: false, notes: false, at: r.at, broken: true }; } });
    return { ok: true, locked: false, total: all.length, rows: rows.sort((a, b) => ledgerOrder.names(a.title, b.title)) };
  }
  const notThere = () => new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That {credential} is not in your {vault}"));
  // An old one opened, sixty an hour at the most, or taken back
  async function vaultDo(site, me, body = {}) {
    const at = await vaultFor(me), id = body.reveal || body.remove; if ((await waysOf(q, at, me)).length) throw new pub.Say(Sx('SayOnlyYouCanOpenYourVaultInMenchForChrome0hbm', "Only you can open your {vault}, in {Mench for Chrome}"));
    const [r] = isId(id) ? await rowsOf(q, at, me, N(id)) : []; if (!r) throw notThere();
    if (body.reveal) {
      const hour = Math.floor(Date.now() / 3600000), had = opened.get(me.id), n = had && had.hour === hour ? had.n : 0;
      if (n >= 60) throw new pub.Say(Sx('SaySixtyCredentialsAnHourAreOpenedAtTheMostTryA0v4l', "Sixty {credentials} an hour are opened at the most. Try again later"));
      opened.set(me.id, { hour, n: n + 1 }); if (opened.size > 5000) opened.clear();
      const e = vault.open(at.root, me.id, r.value); console.log('[vault] member ' + me.id + ' opened credential ' + r.id);
      return { ok: true, id: String(r.id), password: e.password, notes: e.notes };
    }
    await together(pool, run => blank(run, site, me, [r.id])); beat.at = 0; console.log('[vault] member ' + me.id + ' removed credential ' + r.id);
    return { ok: true, ...(await vaultList(me)) };
  }
  // A value the ledger is to hold no longer: a receipt says it was blanked, and by whom
  const blank = async (run, site, me, ids) => { for (const id of ids) await run(`SELECT mench.takedown($1, $2, $3)`, [id, me.id, pub.VOID]); };

  /* ---- through the member's own browser (Mench for Chrome) ----
     sealed   the vault as it is kept, for a browser to open: { owner, ways, rows: [{ id, at, v }], never, old: how many wait to be locked anew, pair, spaces: what each space they open shares }
     sealedDo ways: [...]            ways to open it. The first are given together, and the recovery code is one of them
              dropWay: id            one of them taken back; the recovery code is only ever replaced
              put: [{ v, replaces }] credentials to keep, each in the place of another where it says so
              remove: id             one taken back
              never: v               the sites never saved for, in the place of the list before
              pair: { p, v }         the two keys passwords are shared with them by, in the place of the ones before
              space: id, …           what is done with the passwords a space shares (./5840354.share.js, act)
              old: true              the ones under the site's key, opened, with the passwords they had before
              startAgain: true       every way and every credential locked by its member is blanked: for a vault nobody can open any more */
  async function sealed(me) {
    const at = await vaultFor(me), all = await rowsOf(q, at, me), ways = await waysOf(q, at, me), never = await neverOf(q, at, me), pair = await pairOf(q, at, me);
    return { ok: true, owner: me.id, never: never ? never.value : '', pair: pair ? JSON.parse(pair.value) : null, spaces: ways.length ? await share.shared(me, at.type) : [], old: all.filter(isOld).length, rows: all.filter(r => !isOld(r)).map(r => ({ id: String(r.id), at: r.at, v: r.value })),
      ways: ways.map(({ link, key, ...w }) => ({ ...w, link, ...(key ? { id: key } : {}) })) };
  }
  function wayOf(x) {
    const w = { k: String((x || {}).k), w: String((x || {}).w), f: String((x || {}).f) }, bad = () => new pub.Say(Sx('SayThatIsNoWayToOpenAVault', "That is no way to open {a vault}"));
    if (!WRAPPED.test(w.w) || !PRINT.test(w.f) || !['passkey', 'code'].includes(w.k)) throw bad();
    if (w.k === 'passkey') Object.assign(w, { id: String(x.id), rp: String(x.rp), s: String(x.s), n: oneLine(x.n, 60) });
    if (w.k === 'passkey' && !(/^[A-Za-z0-9_-]{10,1400}$/.test(w.id) && /^[a-z0-9.-]{3,253}$/.test(w.rp) && /^[A-Za-z0-9+/=]{40,60}$/.test(w.s))) throw bad();
    return w;
  }
  async function sealedDo(site, me, body = {}) {
    const at = await vaultFor(me), log = t => console.log('[vault] member ' + me.id + ' ' + t);
    if (body.old) {
      if (!(await waysOf(q, at, me)).length) throw new pub.Say(Sx('SayMakeALockForYourVaultFirst', "Make a lock for your {vault} first"));
      const all = new Map((await q(`SELECT id, voids, value, time FROM mench.chains WHERE type = $1 AND entity_in = $2 AND value LIKE 'v1.%'`, [at.type, me.id])).map(c => [String(c.id), c]));
      const read = c => { try { return vault.open(at.root, me.id, c.value); } catch (e) { return null; } };
      const rows = (await rowsOf(q, at, me)).filter(isOld).slice(0, OLD_AT_ONCE).map(r => {
        const e = read(r) || { title: Sx('SayACredentialThatCouldNotBeOpened', "{A credential} that could not be opened"), notes: '' }, was = []; let c = all.get(String(r.id)), now = e.password;
        for (let n = 0; c && c.voids && n < 50; n++) { const before = all.get(String(c.voids)), o = before && read(before); if (o && o.password && o.password !== now) { was.push({ password: o.password, at: c.time }); now = o.password; } c = before; }
        return { ...e, id: String(r.id), ...(was.length ? { was } : {}) };
      });
      log('takes ' + rows.length + ' credentials over, to lock them'); return { ok: true, rows };
    }
    const shape = body.space ? await spaces.now() : null, said = await together(pool, async run => {
      const ways = await waysOf(run, at, me); if (body.space) { if (!ways.length) throw new pub.Say(Sx('SayMakeALockForYourVaultFirst', "Make a lock for your {vault} first")); return share.act(run, site, me, at.type, body, shape); }
      if (Array.isArray(body.ways)) {
        if (!at.way) throw new pub.Say(Sx('SayTheVaultIsNotSetUpOnThisLedgerYet', "The {vault} is not set up on this {ledger} yet"));
        const given = body.ways.slice(0, 5).map(wayOf), print = (ways[0] || given[0] || {}).f, codes = given.filter(w => w.k === 'code');
        if (!given.length || given.some(w => w.f !== print)) throw new pub.Say(Sx('SayThatOpensAnotherVaultNotThisOne1vvc', "That opens another {vault}, not this one"));
        if (codes.length > 1 || (!ways.length && !codes.length)) throw new pub.Say(Sx('SayAVaultNeedsOneRecoveryCode', "{A vault} needs one recovery code"));
        const gone = ways.filter(w => (w.k === 'code' && codes.length) || given.some(g => g.k === 'passkey' && g.id === w.key)); if (ways.length - gone.length + given.length > MAY.ways) throw new pub.Say(Sx('SayAVaultIsOpenedInWaysAtTheMost9hcy', "{A vault} is opened in {} ways at the most", MAY.ways));
        for (const w of given) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $2, p_value => $5)`, [site.id, me.id, pub.INCLUDE, at.way, JSON.stringify(w)]);
        await blank(run, site, me, gone.map(w => w.link));
        return { log: 'has ' + (ways.length - gone.length + given.length) + ' ways to open their vault', told: ways.length ? 'way' : 'lock', name: (given.find(w => w.n) || {}).n || '' };
      }
      if (body.dropWay) {
        const w = ways.find(x => x.link === String(body.dropWay)); if (!w || w.k === 'code') throw new pub.Say(Sx('SayThatWayStaysTheRecoveryCodeIsOnlyEverReplace894e', "That way stays: the recovery code is only ever replaced"));
        await blank(run, site, me, [w.link]); return { log: 'took a way to open their vault back' };
      }
      if (body.startAgain === true) {
        const never = await neverOf(run, at, me), pair = await pairOf(run, at, me), theirs = await share.mineOf(run, at.type, me); await blank(run, site, me, [...ways.map(w => w.link), ...(never ? [never.id] : []), ...(pair ? [pair.id] : []), ...theirs.map(l => l.id), ...(await rowsOf(run, at, me)).filter(r => !isOld(r)).map(r => r.id)]); return { log: 'begins their vault anew', told: 'again' };
      }
      if (body.remove) {
        const [r] = isId(body.remove) ? await rowsOf(run, at, me, N(body.remove)) : []; if (!r) throw notThere();
        await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, r.id]); return { log: 'removed credential ' + r.id };
      }
      if (body.never !== undefined) {
        if (!ways.length || !at.never || !SEALED.test(String(body.never))) throw new pub.Say(Sx('SayMakeALockForYourVaultFirst', "Make a lock for your {vault} first"));
        const was = await neverOf(run, at, me); await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $2, p_value => $5, p_voids => $6)`, [site.id, me.id, pub.INCLUDE, at.never, String(body.never), was ? was.id : null]); return { log: 'keeps the sites never to save for' };
      }
      if (body.pair) {
        const p = String(body.pair.p), v = String(body.pair.v); if (!ways.length || !at.pair || !SEALED.test(v) || !/^[A-Za-z0-9_-]{87}$/.test(p)) throw new pub.Say(Sx('SayMakeALockForYourVaultFirst', "Make a lock for your {vault} first"));
        const was = await pairOf(run, at, me); await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $2, p_value => $5, p_voids => $6)`, [site.id, me.id, pub.INCLUDE, at.pair, JSON.stringify({ p, v }), was ? was.id : null]); return { log: 'keeps the keys passwords are shared with them by' };
      }
      const put = Array.isArray(body.put) ? body.put : []; if (!put.length) throw new pub.Say(Sx('SayNothingWasAsked', "Nothing was asked"));
      if (!ways.length) throw new pub.Say(Sx('SayMakeALockForYourVaultFirst', "Make a lock for your {vault} first"));
      if (put.length > MAY.added) throw new pub.Say(Sx('SayCredentialsAreAddedAtOnceAtTheMost6xxz', "{} {credentials} are added at once at the most", MAY.added));
      if (put.some(p => !p || !SEALED.test(String(p.v)))) throw new pub.Say(Sx('SayACredentialIsLockedInYourBrowserBeforeItIsSe0gcq', "{A credential} is locked in your browser before it is sent. Get the newest {Mench for Chrome}"));
      const have = new Map((await rowsOf(run, at, me)).map(r => [String(r.id), r])), ids = []; if (have.size + put.filter(p => !p.replaces).length > MAY.kept) throw new pub.Say(Sx('SayAVaultHoldsCredentialsAtTheMost367j', "{A vault} holds {} {credentials} at the most", MAY.kept));
      for (const p of put) {
        const was = p.replaces ? have.get(String(p.replaces)) : null; if (p.replaces && !was) throw notThere(); if (was) have.delete(String(was.id));
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_entity_in => $2, p_entity_out => $2, p_value => $4, p_voids => $5) AS id`, [site.id, me.id, at.type, String(p.v), was && !isOld(was) ? was.id : null]);
        if (was && isOld(was)) await blank(run, site, me, [was.id]);
        ids.push(String(id));
      }
      // once none waits under the site's key any more, what the ledger has of the ones before is blanked too
      if (![...have.values()].some(isOld)) await blank(run, site, me, (await run(`SELECT id FROM mench.chains WHERE type = $1 AND entity_in = $2 AND value LIKE 'v1.%'`, [at.type, me.id])).map(c => c.id));
      return { ids, log: 'keeps ' + ids.length + ' credentials locked by themselves' };
    });
    beat.at = 0; log(said.log); if (said.told) told(site, me, said.told, said.name); for (const [who, what, name, space] of said.tell || []) told(site, { id: who }, what, name, space);
    return { ok: true, ids: said.ids };
  }
  return { vaultList, vaultDo, sealed, sealedDo };
};
