// App 27238 on mench.com: Login As (@LoginAs).
// An administrator signs in as another member, to see the site as they do, and comes back.
'use strict';
const mench = require('../interactions');
const together = require('../together');
const listOrder = require('../listorder');
const crypto = require('crypto');
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');
const { needs, mayAll } = require('../rights'), { SEEN_ENTITY: SEEN } = require('../ids');

const BACK = require('../numbers')({ hours: 'HoursBackFromLoginAs' });
module.exports = ({ ADMINS, EMAIL, PHONE, can, given, holds, kept, ownContact, pool, q, quiet, session, sign, social }) => {
  // ---- Login As ----
  // "allows the super admins who have the superpower of ideation to log in on behalf of any other entity (to be able to test
  // the system on their behalf ...). It would confirm that they're going to be logged out of themselves, and instead they're
  // going to be logged in as that particular entity." Only whoever may take the key action @MayLogInAs (rights.js), signed in on the site
  // itself (never through an API key, a loop or the API's gateway), and only as a member: someone who can sign in themselves,
  // with an address or a number of their own. Never as another member who holds the superpower: that would let one
  // of them act as another, the owner of Mench included. The session made is the other member's own, as signing in
  // makes it; who took it over, and when, is told to the server's log and kept on Mench (loginAsRecord, below).
  const signsIn = async id => { const c = await ownContact(id); return !!c && (c.emails.length + c.phones.length > 0); };
  async function loginAsMay(me) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    needs(me, 'MayLogInAs');
  }
  // whoever was given key actions of their own: only an administrator signs in as them, or their actions would be somebody else's
  const powers = async (me, id) => !mayAll(me) && !!(await given(id)).powers;
  const ideationIds = async () => { const power = await born.idOf(q, 'SuperpowerOfIdeation'); return new Set(power ? (await mench.links(q, { entity_in: power, entity_type: [pub.INCLUDE, social.TYPE.follow], entity_out: mench.SOME, alone: true }, 'entity_out')).map(r => Number(r.entity_out)) : []); };
  // The members one may sign in as, whose handle or name holds the search (at most 40), and how many there are in all
  async function loginAsList(me, text) {
    await loginAsMay(me);
    const held = await ideationIds(), words = String(text || '').trim().replace(/^@/, '').toLowerCase().slice(0, 80);
    const members = `SELECT DISTINCT u.id, u.handle, u.name, u.cover FROM mench.active_entities u JOIN mench.active_links c ON c.entity_out = u.id AND c.entity_in = ANY($1::bigint[]) AND c.value IS NOT NULL AND c.intent_in IS NULL AND c.intent_out IS NULL`;
    const all = await q(members, [[EMAIL, PHONE]]), may = []; for (const u of all) if (Number(u.id) !== me.id && !held.has(Number(u.id)) && !ADMINS.has(Number(u.id)) && !(await powers(me, Number(u.id)))) may.push(u);
    const fit = words ? may.filter(u => (u.handle + ' ' + (u.name || '')).toLowerCase().includes(words)) : may;
    fit.sort((a, b) => listOrder.names(String(a.name || a.handle), String(b.name || b.handle)));
    return { ok: true, total: may.length, found: fit.length, rows: fit.slice(0, 40).map(u => ({ handle: u.handle, name: u.name || '', cover: u.cover || '' })) };
  }
  async function loginAs(site, me, body) {
    await loginAsMay(me);
    const ref = String(body.entity ?? '').trim().replace(/^@/, '');
    const [u] = !ref ? [] : await q(/^\d{1,18}$/.test(ref) ? `SELECT id, handle FROM mench.active_entities WHERE id = $1` : `SELECT id, handle FROM mench.active_entities WHERE lower(handle) = lower($1) ORDER BY id LIMIT 1`, [ref]);
    if (!u) throw new pub.Say(Sx('SayThereIsNoSuchMember', "There is no such {member}"));
    const id = Number(u.id);
    if (id === me.id) throw new pub.Say(Sx('SayThatIsYouAlready', "That is you already"));
    if (ADMINS.has(id) || await holds(id, 'SuperpowerOfIdeation').catch(() => true) || await powers(me, id)) throw new pub.Say(Sx('SayNotAsAMemberWhoHoldsASuperpowerOrWasGivenAKe3fff', "Not as {a member} who holds {a superpower}, or was given a key action"));
    if (!(await signsIn(id))) throw new pub.Say(Sx('SayIsNotAMemberWhoSignsInSoNobodyCanSignInAsThe7qll', "@{} is not {a member} who signs in, so nobody can sign in as them", u.handle));
    if (body.confirmed !== true) throw new pub.Say(Sx('SaySigningInAsAnotherMemberIsConfirmedFirst', "Signing in as another {member} is confirmed first"));
    console.log('[loginas] member ' + me.id + ' (@' + me.handle + ') signed in as member ' + id + ' (@' + u.handle + ') on ' + site.host);
    if (!(await loginAsRecord(site, me.id, id, 'in'))) throw new pub.Say(Sx('SayThatCouldNotBeWrittenDownOnMenchSoYouStaySig13kd', "That could not be written down on {Mench}, so you stay signed in as yourself. Try again"));      // (nobody is somebody else unseen)
    return { ok: true, handle: u.handle, cookie: await session.begin(id, site), back: await backCookie(me.id, id) };
  }
  // Back to me, and a record of each takeover:
  //   mench_back      a second cookie set with the other member's session: who took it over, as whom, until when, signed with
  //                   the site key under a word of its own, so it is never a session. While it names the member signed in, their
  //                   profile, and no other page, begins with Back to me, which signs the first member in again, if they still hold the superpower.
  //                   Signing out ends it too. Twelve hours at most.
  //   the record      a view of that member (View Entity, hidden), by the one who signed in as them, its value @LoginAsTakeover and
  //                   "in" when they signed in as them, "back" when they came back to themselves
  async function backCookie(by, as) {
    const body = by + '.' + as + '.' + (Date.now() + BACK.hours * 3600000);
    return 'mench_back=' + body + '.' + await sign('loginas-back.' + body) + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + BACK.hours * 3600;
  }
  async function backOf(site, req, me) {
    const m = /(?:^|;\s*)mench_back=(\d+)\.(\d+)\.(\d+)\.([A-Za-z0-9_-]+)/.exec(req.headers.cookie || '');
    if (!m || !me || Number(m[2]) !== me.id || Number(m[3]) < Date.now()) return null;
    try {
      const want = Buffer.from(await sign('loginas-back.' + m[1] + '.' + m[2] + '.' + m[3])), got = Buffer.from(m[4]);
      if (want.length !== got.length || !crypto.timingSafeEqual(want, got) || await session.over(Number(m[1]), site, Number(m[3]) - BACK.hours * 3600000)) return null;      // (they signed out everywhere since: no way back in through it)
      const [u] = await mench.entities(kept, { id: m[1] }, 'id, handle, name, cover');
      return u ? { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' } : null;
    } catch (e) { return null; }
  }
  async function loginAsRecord(site, by, as, said) {
    const what = await born.idOf(q, 'LoginAsTakeover').catch(() => 0);
    if (!what || !pool) return false;
    return together(pool, run => mench.write(run, site.id, by, SEEN, { entity_in: as, entity_out: by, value: '@' + what + ' ' + said })).then(() => true, e => { console.error('[loginas] the takeover was not written on Mench: ' + quiet(e)); return false; });
  }
  async function loginAsBack(site, req, me) {
    const back = await backOf(site, req, me);
    if (!back) throw new pub.Refuse(Sx('SayYouDidNotSignInAsThisMemberWithLoginAsOrItWa25ip', "You did not sign in as this {member} with {Login As}, or it was more than {} hours ago: sign out, and in as yourself", BACK.hours));
    if (!(await can(back.id, 'MayLogInAs').catch(() => false))) throw new pub.Refuse(Sx('SayMayNoLongerUseLoginAsSignOutAndInAsYourself2wmk', "@{} may no longer use {Login As}: sign out, and in as yourself", back.handle));
    console.log('[loginas] member ' + back.id + ' (@' + back.handle + ') came back from member ' + me.id + ' (@' + me.handle + ') on ' + site.host);
    await loginAsRecord(site, back.id, me.id, 'back');
    return { ok: true, handle: back.handle, cookie: await session.begin(back.id, site) };
  }
  return { loginAsList, loginAs, backOf, loginAsBack };
};
