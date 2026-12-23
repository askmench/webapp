// App 5840354 on mench.com: Credentials (@Credentials).
// A member's credentials as the ledger holds them: listed, opened for the member alone, added, changed, brought in and taken out.
'use strict';
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');

module.exports = ({ beat, holds, keys, pool, q }) => {
  // ---- the credentials vault (Shervin, 11 December 6:37 pm, 12 December 3:48 pm): apps/5840354.js ----
  // A member's own credentials, each a link of the hidden type @VaultEntry from the member to themselves with a locked
  // value. Open to a member who holds the superpower of Ideation, signed in on the site: never through an API key, an
  // agent or a loop, and no AI is shown one. The list gives every field but the password and the notes; those two are
  // opened one credential at a time, sixty an hour at the most.
  const vault = require('./5840354'), VAULT_MOST = 5000, VAULT_AT_ONCE = 500, vaultOpened = new Map();
  async function vaultFor(me) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Say(Sx('SaySignInOnTheSiteToOpenYourVault', "Sign in on the site to open your vault"));
    if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Say(Sx('SayTheVaultIsForMembersWhoHoldTheSuperpowerOfId0raw', "The vault is for members who hold the superpower of Ideation"));
    const type = Number(await born.idOf(q, 'VaultEntry').catch(() => 0)) || 0; if (!type) throw new pub.Say(Sx('SayTheVaultIsNotSetUpOnThisLedgerYet', "The vault is not set up on this ledger yet"));
    return { type, root: (await keys()).root };
  }
  const vaultRows = (run, type, me, id) => run(`SELECT l.id, l.value, (SELECT time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.user_out = $2 AND l.post_in IS NULL AND l.post_out IS NULL${id ? ' AND l.id = $3' : ''} ORDER BY l.id DESC`, id ? [type, me.id, id] : [type, me.id]);
  async function vaultList(me) {
    const { type, root } = await vaultFor(me), rows = [];
    for (const r of await vaultRows(q, type, me)) try { const e = vault.open(root, me.id, r.value); rows.push({ id: String(r.id), title: e.title, url: e.url, username: e.username, password: !!e.password, notes: !!e.notes, at: r.at }); }
      catch (e) { rows.push({ id: String(r.id), title: Sx('SayACredentialThatCouldNotBeOpened', "A credential that could not be opened"), url: '', username: '', password: false, notes: false, at: r.at, broken: true }); }
    rows.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    return { ok: true, total: rows.length, rows };
  }
  async function vaultDo(site, me, body = {}) {
    const { type, root } = await vaultFor(me);
    if (body.reveal) {                                                                   // one credential's password and notes, for its owner
      const hour = Math.floor(Date.now() / 3600000), had = vaultOpened.get(me.id), n = had && had.hour === hour ? had.n : 0;
      if (n >= 60) throw new pub.Say(Sx('SaySixtyCredentialsAnHourAreOpenedAtTheMostTryA0v4l', "Sixty credentials an hour are opened at the most. Try again later"));
      const [r] = /^\d{1,18}$/.test(String(body.reveal)) ? await vaultRows(q, type, me, Number(body.reveal)) : [];
      if (!r) throw new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That credential is not in your vault"));
      vaultOpened.set(me.id, { hour, n: n + 1 }); if (vaultOpened.size > 5000) vaultOpened.clear();
      const e = vault.open(root, me.id, r.value); console.log('[vault] member ' + me.id + ' opened credential ' + r.id);
      return { ok: true, id: String(r.id), password: e.password, notes: e.notes };
    }
    // An export or pasted cells: `read` says what was found in it (which column is which, how many, the first few by name),
    // `import` keeps them. Nothing of it is logged, and no AI is shown any of it: the columns are told by their headings.
    if (typeof body.read === 'string' || typeof body.import === 'string') {
      const text = String(body.read ?? body.import); if (text.length > 4000000) throw new pub.Say(Sx('SayThatIsTooMuchAtOnceBringItInAsSmallerParts7bnv', "That is too much at once: bring it in as smaller parts"));
      const rows = vault.table(text), cols = vault.columns(rows), list = vault.entries(rows, cols);
      if (!list.length) throw new pub.Say(Sx('SayNoCredentialWasFoundInThatItNeedsAColumnForT8cev', "No credential was found in that: it needs a column for the name or site, and one for the user name or the password"));
      if (list.length > 2000) throw new pub.Say(Sx('SayCredentialsAreBroughtInAtOnceAtTheMost00xy', "{} credentials are brought in at once at the most", 2000));
      if (typeof body.read === 'string') return { ok: true, found: list.length, headed: cols.headed, columns: Object.fromEntries(vault.FIELDS.map(f => [f, cols.map[f] >= 0 ? (cols.headed ? String(rows[0][cols.map[f]] || '').trim().slice(0, 40) : String(cols.map[f] + 1)) : ''])),
        noPassword: list.filter(e => !e.password).length, sample: list.slice(0, 6).map(e => ({ title: e.title, username: e.username, url: e.url })) };
      body = { add: list, many: true };
    }
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      let chains = 0;
      const put = async e => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $2, p_value => $4)`, [site.id, me.id, type, vault.lock(root, me.id, e)]); chains++; };
      if (Array.isArray(body.add)) {
        if (!body.many && body.add.length > VAULT_AT_ONCE) throw new pub.Say(Sx('SayCredentialsAreAddedAtOnceAtTheMost6xxz', "{} credentials are added at once at the most", VAULT_AT_ONCE));
        const list = body.add.map(vault.clean).filter(Boolean); if (!list.length) throw new pub.Say(Sx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give a credential a name or a site, and something to sign in with"));
        const have = await vaultRows(run, type, me); if (have.length + list.length > VAULT_MOST) throw new pub.Say(Sx('SayAVaultHoldsCredentialsAtTheMost367j', "A vault holds {} credentials at the most", VAULT_MOST));
        // one already kept, the same in every field, is not kept twice: an export brought in again adds only what is new
        const seen = new Set(); for (const r of have) try { seen.add(JSON.stringify(vault.open(root, me.id, r.value))); } catch (e) {}
        let same = 0; for (const e of list) { const k = JSON.stringify(e); if (seen.has(k)) { same++; continue; } seen.add(k); await put(e); }
        await client.query('COMMIT'); if (chains) beat.at = 0;
        console.log('[vault] member ' + me.id + ' added ' + chains + ' credentials' + (same ? ', ' + same + ' already kept' : ''));
        return { ok: true, added: chains, same, ...(await vaultList(me)) };
      }
      const id = /^\d{1,18}$/.test(String(body.remove || body.edit || '')) ? Number(body.remove || body.edit) : 0, [r] = id ? await vaultRows(run, type, me, id) : [];
      if (!r) throw new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That credential is not in your vault"));
      if (body.edit) {                                                                   // a field left out keeps what it held
        const was = vault.open(root, me.id, r.value), now = vault.clean({ ...was, ...Object.fromEntries(vault.FIELDS.filter(f => typeof body[f] === 'string').map(f => [f, body[f]])) });
        if (!now) throw new pub.Say(Sx('SayGiveACredentialANameOrASiteAndSomethingToSig74vy', "Give a credential a name or a site, and something to sign in with"));
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $2, p_value => $4, p_voids => $5)`, [site.id, me.id, type, vault.lock(root, me.id, now), r.id]); chains++;
      } else { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, pub.VOID, r.id]); chains++; }
      await client.query('COMMIT'); beat.at = 0;
      console.log('[vault] member ' + me.id + (body.edit ? ' changed' : ' removed') + ' credential ' + r.id);
      return { ok: true, ...(await vaultList(me)) };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // Every credential of a member, opened, for the server alone: Mench for Chrome asks whether what was just typed into a site
  // is kept already, changed or new (apps/7722704.js check), and is told only that. Never sent to a page or a browser.
  async function vaultEntries(me) {
    const { type, root } = await vaultFor(me), out = [];
    for (const r of await vaultRows(q, type, me)) try { const e = vault.open(root, me.id, r.value); out.push({ id: String(r.id), title: e.title, url: e.url, username: e.username, password: e.password }); } catch (e) { /* one that cannot be opened is no match */ }
    return out;
  }
  return { vaultList, vaultDo, vaultEntries };
};
