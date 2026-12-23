// App 27238 on mench.com: Login As (@LoginAs).
// An administrator signs in as another member, to see the site as they do, and comes back.
'use strict';
const crypto = require('crypto');
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');

module.exports = ({ ADMINS, EMAIL, PHONE, holds, kept, ownContact, pool, q, quiet, sessionCookie, sign, social }) => {
  // ---- Login As (Shervin, 13 December 2026, 11:08 pm) ----
  // "allows the super admins who have the superpower of ideation to log in on behalf of any other user (to be able to test
  // the system on their behalf ...). It would confirm that they're going to be logged out of themselves, and instead they're
  // going to be logged in as that particular user." Only a member who holds @SuperpowerOfIdeation, signed in on the site
  // itself (never through an API key, a loop or the API's gateway), and only as a member: someone who can sign in themselves,
  // with an address or a number of their own. Never as another member who holds the superpower: that would let one
  // of them act as another, the owner of the ledger included. The session made is the other member's own, as signing in
  // makes it; who took it over, and when, is told to the server's log, and nothing of it is written on the ledger.
  const signsIn = async id => { const c = await ownContact(id); return !!c && (c.emails.length + c.phones.length > 0); };
  async function loginAsMay(me) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the site first"));
    if (!(await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Refuse(Sx('SayLoginAsIsForMembersWhoHoldTheSuperpowerOfIde427v', "Login As is for members who hold the superpower of Ideation"));
  }
  const ideationIds = async () => { const power = await born.idOf(q, 'SuperpowerOfIdeation'); return new Set(power ? (await q(`SELECT user_out FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [power, [pub.INCLUDE, social.TYPE.follow]])).map(r => Number(r.user_out)) : []); };
  // The members one may sign in as, whose handle or name holds the search (at most 40), and how many there are in all
  async function loginAsList(me, text) {
    await loginAsMay(me);
    const held = await ideationIds(), words = String(text || '').trim().replace(/^@/, '').toLowerCase().slice(0, 80);
    const members = `SELECT DISTINCT u.id, u.handle, u.name, u.cover FROM mench.users u JOIN mench.links c ON c.user_out = u.id AND c.user_in = ANY($1::bigint[]) AND c.value IS NOT NULL AND c.post_in IS NULL AND c.post_out IS NULL`;
    const all = await q(members, [[EMAIL, PHONE]]), may = all.filter(u => Number(u.id) !== me.id && !held.has(Number(u.id)) && !ADMINS.has(Number(u.id)));
    const fit = words ? may.filter(u => (u.handle + ' ' + (u.name || '')).toLowerCase().includes(words)) : may;
    fit.sort((a, b) => String(a.name || a.handle).localeCompare(String(b.name || b.handle), undefined, { sensitivity: 'base' }));
    return { ok: true, total: may.length, found: fit.length, rows: fit.slice(0, 40).map(u => ({ handle: u.handle, name: u.name || '', cover: u.cover || '' })) };
  }
  async function loginAs(site, me, body) {
    await loginAsMay(me);
    const ref = String(body.user ?? '').trim().replace(/^@/, '');
    const [u] = !ref ? [] : await q(/^\d{1,18}$/.test(ref) ? `SELECT id, handle FROM mench.users WHERE id = $1` : `SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1) ORDER BY id LIMIT 1`, [ref]);
    if (!u) throw new pub.Say(Sx('SayThereIsNoSuchMember', "There is no such member"));
    const id = Number(u.id);
    if (id === me.id) throw new pub.Say(Sx('SayThatIsYouAlready', "That is you already"));
    if (ADMINS.has(id) || await holds(id, 'SuperpowerOfIdeation').catch(() => true)) throw new pub.Say(Sx('SayNotAsAnotherMemberWhoHoldsTheSuperpowerOfIde8oqr', "Not as another member who holds the superpower of Ideation"));
    if (!(await signsIn(id))) throw new pub.Say(Sx('SayIsNotAMemberWhoSignsInSoNobodyCanSignInAsThe7qll', "@{} is not a member who signs in, so nobody can sign in as them", u.handle));
    if (body.confirmed !== true) throw new pub.Say(Sx('SaySigningInAsAnotherMemberIsConfirmedFirst', "Signing in as another member is confirmed first"));
    console.log('[loginas] member ' + me.id + ' (@' + me.handle + ') signed in as member ' + id + ' (@' + u.handle + ') on ' + site.host);
    await loginAsRecord(site, me.id, id, 'in');
    return { ok: true, handle: u.handle, cookie: await sessionCookie(id), back: await backCookie(me.id, id) };
  }
  // Back to me, a banner, and a record of each takeover (Shervin, 16 December 2026, 12:10 pm, saying yes to "a banner while
  // you're signed in as someone else, a back to me button, and a record of each takeover on the ledger"):
  //   mench_back      a second cookie set with the other member's session: who took it over, as whom, until when, signed with
  //                   the site key under a word of its own, so it is never a session. While it names the member signed in, the
  //                   page shows a banner, and Back to me signs the first member in again, if they still hold the superpower.
  //                   Signing out ends it too. Twelve hours at most.
  //   @LoginAsTakeover a hidden type of link, from the member who signed in as another to that member, written by them: "in"
  //                   when they signed in as them, "back" when they came back to themselves
  const BACK_HOURS = 12;
  async function backCookie(by, as) {
    const body = by + '.' + as + '.' + (Date.now() + BACK_HOURS * 3600000);
    return 'mench_back=' + body + '.' + await sign('loginas-back.' + body) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + BACK_HOURS * 3600;
  }
  async function backOf(req, me) {
    const m = /(?:^|;\s*)mench_back=(\d+)\.(\d+)\.(\d+)\.([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
    if (!m || !me || Number(m[2]) !== me.id || Number(m[3]) < Date.now()) return null;
    try {
      const want = Buffer.from(await sign('loginas-back.' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
      if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
      const [u] = await kept(`SELECT id, handle, name, cover FROM mench.users WHERE id = $1`, [m[1]]);
      return u ? { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' } : null;
    } catch (e) { return null; }
  }
  async function loginAsRecord(site, by, as, said) {
    const type = await born.idOf(q, 'LoginAsTakeover').catch(() => 0);
    if (!type || !pool) return;
    const client = await pool.connect();
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, by, type, by, as, said]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); console.error('[loginas] the takeover was not written on the ledger: ' + quiet(e)); } finally { client.release(); }
  }
  async function loginAsBack(site, req, me) {
    const back = await backOf(req, me);
    if (!back) throw new pub.Refuse(Sx('SayYouDidNotSignInAsThisMemberWithLoginAsOrItWa25ip', "You did not sign in as this member with Login As, or it was more than {} hours ago: sign out, and in as yourself", BACK_HOURS));
    if (!(await holds(back.id, 'SuperpowerOfIdeation').catch(() => false))) throw new pub.Refuse(Sx('SayNoLongerHoldsTheSuperpowerOfIdeationSignOutA0qbh', "@{} no longer holds the superpower of Ideation: sign out, and in as yourself", back.handle));
    console.log('[loginas] member ' + back.id + ' (@' + back.handle + ') came back from member ' + me.id + ' (@' + me.handle + ') on ' + site.host);
    await loginAsRecord(site, back.id, me.id, 'back');
    return { ok: true, handle: back.handle, cookie: await sessionCookie(back.id) };
  }
  return { loginAsList, loginAs, backOf, loginAsBack };
};
