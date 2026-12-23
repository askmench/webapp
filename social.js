// What a member does to a post or to another user with one press: like, save, follow, subscribe, mute, block, report.
// Each is a link of a type the ledger already has, written by the member. Pressing again takes it back, which appends a
// void: nothing is edited and nothing is lost.
//
//   Vote Up        the member → the post            (user_in = member, post_out = post)
//   Save           the member → the post            (user_in = member, post_in = post_out = post)
//   Follow         the member, under the user       (user_in = the user, user_out = member), as the ledger has always
//   Subscribe      the same, to be told of new posts     placed a follower under what it follows
//   Mute, Block    the same, to see less of someone, or to stop them reaching the member
//   Report         a post the member writes, with "?@handle" or "?#hashtag", limited to the moderators
//
// A reply is not here: it is a post like any other, whose text names the post it answers with "+#" (Public Reply).
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger

const TYPE = { like: 42292, save: 12896, follow: 3453406, subscribe: 32486, mute: 42580, block: 3484679,
  reportUser: 3464720, reportPost: 3464734, reply: 31834, privateReply: 1734047, notes: 42337, seenUser: 44176, seenPost: 1309378, listedUser: 3459270, seenApp: 14067 };      // @UserSeen "View User", @CreatorView "View Post" and @AppViewed "View App"
// followPost: a member follows a #hashtag as they follow a person: a Follow link from the member at the post, shaped as a
// like is. The posts that reference it then come into their Following.
const ON_POST = { like: TYPE.like, save: TYPE.save, followPost: TYPE.follow }, ON_USER = { follow: TYPE.follow, subscribe: TYPE.subscribe, mute: TYPE.mute, block: TYPE.block };
// Links a member places on themselves with a press. They say what the member wants to see, never what the member may
// open: being "under" a user in this way does not pass a post's limits (see walk.js).
const SELF = [TYPE.follow, TYPE.subscribe, TYPE.mute, TYPE.block, TYPE.seenUser, TYPE.seenApp];
const PUBLIC_REPLIES = [TYPE.reply, TYPE.notes];              // the replies everyone who can open a post may read
const MODERATORS = 10939, VOID = 44395;                       // @SuperpowerOfIdeation, the one superpower: reports are limited to the users under it
const N = Number;

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_SEEN = () => 'true', noise = async () => null }) => {      // FILE_SEEN: may this reader see this source, where it is a file (server.js)?
  const { Say, Refuse } = pub;
  async function write(work) {                               // one change: every check and every chain in one transaction, under the ledger's writer lock
    const client = await pool.connect();
    const run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const out = await work(run);
      await client.query('COMMIT');
      return out;
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  const pressed = new Map();                                 // 300 presses an hour for one member
  function mayPress(id, now = Date.now()) {
    const log = (pressed.get(id) || []).filter(t => now - t < 3600000);
    if (log.length >= 300) return false;
    if (pressed.size > 5000) pressed.clear();
    pressed.set(id, [...log, now]);
    return true;
  }
  const reported = new Map();                                // ten reports an hour
  const hiddenMemo = new Map();

  // a hidden type carries a random value, so its hash cannot be matched against a guess (see noise in server.js)
  const add = async (run, site, me, type, c) => run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_in => $6, p_post_out => $7, p_value => $8, p_num => $9) AS id`,
    [site.id, me.id, type, c.user_in ?? null, c.user_out ?? null, c.post_in ?? null, c.post_out ?? null, await noise(type), type === TYPE.follow && c.user_out ? await nextNum(run, c.user_in) : null]);
  // A list of who follows a user that has been sorted (its links numbered 1, 2, 3 ...) takes a newcomer at its end; one
  // never sorted (every number 0 or none) takes it as 0, as it always did. Follow and Include alike.
  async function nextNum(run, userIn) {
    const [r] = await run(`SELECT coalesce(max(num), 0) AS n FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [userIn, [TYPE.follow, pub.INCLUDE]]);
    return Number(r.n) > 0 ? Number(r.n) + 1 : 0;
  }
  const voidAll = async (run, site, me, ids) => { for (const id of ids) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, id]); return ids.length; };
  const IS_OPEN = OPEN.replace('$L', '$2');

  // A member opened a profile or a post's page: one link, as the ledger shapes them. View User places the viewer under
  // the user seen (as Follow does); View Post is the member on the post. Opening the same one again within half an hour
  // is the same visit and writes nothing. A member's own profile is not a view. Never refused: a view that cannot be
  // written (no such page, a post behind a limit, too many in an hour) is simply not written.
  const looked = new Map();
  async function seen(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const now = Date.now(), log = (looked.get(me.id) || []).filter(t => now - t < 3600000);
    if (log.length >= 2000) return { ok: true, chains: 0 };          // posts are seen as they scroll by, so a reader of a long list asks often
    if (looked.size > 5000) looked.clear();
    looked.set(me.id, [...log, now]);
    return write(async run => {
      const recent = `AND EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id AND c.time > now() - interval '30 minutes')`;
      if (body.user) {
        const [u] = await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [String(body.user).replace(/^@/, '')]);
        if (!u || N(u.id) === me.id) return { ok: true, chains: 0 };
        if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.user_out = $3 AND l.post_in IS NULL AND l.post_out IS NULL ${recent} LIMIT 1`, [TYPE.seenUser, u.id, me.id])).length) return { ok: true, chains: 0 };
        await add(run, site, me, TYPE.seenUser, { user_in: u.id, user_out: me.id });
        return { ok: true, chains: 1 };
      }
      const [p] = await run(`SELECT p.id, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin)) return { ok: true, chains: 0 };
      if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.post_in = $3 ${recent} LIMIT 1`, [TYPE.seenPost, me.id, p.id])).length) return { ok: true, chains: 0 };
      await add(run, site, me, TYPE.seenPost, { user_in: me.id, post_in: p.id });
      return { ok: true, chains: 1 };
    });
  }

  // A member loaded an app: one View App link, the member placed under the app as View User places a viewer under the
  // user seen, written by the member. Every load is written, so a page opened twice is two: the page says when it
  // arrives, and drawing the same page again is not a load. What the member looked at there (a post, a profile) is View
  // Post or View User, by the rule of a visit above; each of the three says, in the chain's own app, which app it was
  // seen in.
  // Never refused: a load that cannot be written (not an app, too many in an hour) is simply not written.
  async function loaded(site, me, app) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const id = N(app), now = Date.now(), log = (looked.get(me.id) || []).filter(t => now - t < 3600000);
    if (!Number.isSafeInteger(id) || id <= 0 || !TYPE.seenApp || log.length >= 2000) return { ok: true, chains: 0 };
    if (looked.size > 5000) looked.clear();
    looked.set(me.id, [...log, now]);
    return write(async run => {
      if (!(await run(`SELECT 1 FROM mench.users WHERE id = $1`, [id])).length) return { ok: true, chains: 0 };
      await add(run, site, me, TYPE.seenApp, { user_in: id, user_out: me.id });
      return { ok: true, chains: 1 };
    });
  }

  // Users were listed to a member as suggestions of who to follow: one "List User" link each, as the ledger shapes them
  // (the member placed under the user listed, written by the member). Listed again within a day is the same showing
  // (once a day, not every few minutes), so the ledger holds one a day for each person suggested. The suggestions read
  // these back: a user shown on two days and not followed gives way to another.
  async function listed(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const handles = [...new Set((Array.isArray(body.users) ? body.users : []).slice(0, 12).map(h => String(h).replace(/^@/, '').toLowerCase()).filter(h => /^[a-z0-9]{1,55}$/.test(h)))];
    const now = Date.now(), log = (looked.get(me.id) || []).filter(t => now - t < 3600000);
    if (!handles.length || log.length >= 600) return { ok: true, chains: 0 };
    looked.set(me.id, [...log, now]);
    return write(async run => {
      let chains = 0;
      for (const u of await run(`SELECT id FROM mench.users WHERE lower(handle) = ANY($1) AND id <> $2`, [handles, me.id])) {
        if ((await run(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.user_out = $3 AND l.post_in IS NULL AND l.post_out IS NULL
          AND EXISTS (SELECT 1 FROM mench.chains c WHERE c.id = l.id AND c.time > now() - interval '1 day') LIMIT 1`, [TYPE.listedUser, u.id, me.id])).length) continue;
        await add(run, site, me, TYPE.listedUser, { user_in: u.id, user_out: me.id }); chains++;
      }
      return { ok: true, chains };
    });
  }

  // Press, or press again. `on` says which, when the page knows; without it the press flips what is there.
  async function act(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const verb = String(body.verb || ''), want = body.on === undefined ? null : !!body.on;
    if (!ON_POST[verb] && !ON_USER[verb]) throw new Say(Sx('SayNoSuchAction', "No such action"));
    if (!mayPress(me.id)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    hiddenMemo.delete(me.id);
    if (ON_POST[verb]) return write(async run => {
      const [p] = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, ''), LIMITS]);
      if (!p) throw new Say(Sx('SayThatNoteNoLongerExists', "That note no longer exists"));
      if (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayThatNoteIsNotOpenToYou', "That note is not open to you"));
      const type = ON_POST[verb], save = verb === 'save';
      const has = (await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NULL AND ${save ? 'post_in = $3' : 'post_out = $3 AND post_in IS NULL'}`, [type, me.id, p.id])).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) await add(run, site, me, type, save ? { user_in: me.id, post_in: p.id, post_out: p.id } : { user_in: me.id, post_out: p.id });
      else if (!turnOn && has.length) await voidAll(run, site, me, has);
      const [{ n }] = await run(`SELECT coalesce((stats->>$2)::bigint, 0) AS n FROM mench.posts WHERE id = $1`, [p.id, String(type)]);
      return { ok: true, verb, on: turnOn, count: N(n) };
    });
    return write(async run => {
      const [u] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [String(body.user || '').replace(/^@/, '')]);
      if (!u) throw new Say(Sx('SayThatSourceNoLongerExists', "That source no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      const type = ON_USER[verb], between = `post_in IS NULL AND post_out IS NULL`;
      const has = (await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND ${between}`, [type, u.id, me.id])).map(x => x.id);
      const turnOn = want === null ? !has.length : want;
      if (turnOn && !has.length) {
        if ((verb === 'follow' || verb === 'subscribe') && (await run(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND ${between} LIMIT 1`, [TYPE.block, me.id, u.id])).length)
          throw new Refuse(Sx('SayIsNotOpenToYou00wn', "@{} is not open to you", u.handle));
        // A superpower is held by being placed under it, which an administrator does. A member's own press must never give one:
        // holding it opens what the site keeps for its holders
        if ((verb === 'follow' || verb === 'subscribe') && !me.admin && (await run(`SELECT 1 FROM mench.chains bc WHERE bc.id = $1 AND lower(split_part(bc.value, E'\\n', 1)) LIKE '@superpowerof%'`, [u.id])).length)
          throw new Refuse(Sx('SayIsASuperpowerAnAdministratorGivesItAndItCann7p73', "@{} is a superpower: an administrator gives it, and it cannot be followed", u.handle));
        await add(run, site, me, type, { user_in: u.id, user_out: me.id });
        if (verb === 'block')                               // blocking ends the following, both ways
          await voidAll(run, site, me, (await run(`SELECT id FROM mench.links WHERE type = ANY($1) AND ((user_in = $2 AND user_out = $3) OR (user_in = $3 AND user_out = $2)) AND ${between}`, [[TYPE.follow, TYPE.subscribe], u.id, me.id])).map(x => x.id));
      } else if (!turnOn && has.length) await voidAll(run, site, me, has);
      const [{ n }] = await run(`SELECT count(*) AS n FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND ${between}`, [TYPE.follow, u.id]);
      return { ok: true, verb, on: turnOn, followers: N(n) };
    });
  }

  // Which of these posts this member has liked and saved, so the page can show the buttons pressed.
  async function mine(me, ids) {
    const list = [...new Set((ids || []).filter(x => /^\d{1,18}$/.test(String(x))).map(String))].slice(0, 300);
    if (!me || !list.length) return { liked: [], saved: [], reposted: [], picked: {} };
    const rows = await q(`SELECT type, coalesce(post_in, post_out) AS post FROM mench.links WHERE user_in = $1 AND user_out IS NULL AND type = ANY($2) AND (post_out = ANY($3) OR post_in = ANY($3))`, [me.id, [TYPE.like, TYPE.save, TYPE.repost || 0], list]);
    // the options this member chose in the polls among them (a Choose link, 7712, from the member at the poll)
    const picks = await q(`SELECT l.post_in, p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = 7712 AND l.user_in = $1 AND l.post_in = ANY($2)`, [me.id, list]);
    const picked = {}; for (const r of picks) (picked[r.post_in] = picked[r.post_in] || []).push(r.hashtag);
    return { liked: rows.filter(r => N(r.type) === TYPE.like).map(r => N(r.post)), saved: rows.filter(r => N(r.type) === TYPE.save).map(r => N(r.post)), reposted: rows.filter(r => N(r.type) === TYPE.repost).map(r => N(r.post)), picked };
  }
  // How many follow a user and how many it follows (the Follow type alone), and what this reader has pressed on them.
  async function around(me, userId) {
    const [c] = await q(`SELECT (SELECT count(*) FROM mench.links l JOIN mench.users o ON o.id = l.user_out WHERE l.type = $2 AND l.user_in = $1 AND l.post_in IS NULL AND l.post_out IS NULL) AS followers,
      (SELECT count(*) FROM mench.links l JOIN mench.users o ON o.id = l.user_in WHERE l.type = $2 AND l.user_out = $1 AND l.post_in IS NULL AND l.post_out IS NULL) AS following`, [userId, TYPE.follow]);
    const out = { followers: N(c.followers), following: N(c.following) };
    if (me && me.id !== N(userId)) {
      const rows = await q(`SELECT type, user_in FROM mench.links WHERE type = ANY($1) AND post_in IS NULL AND post_out IS NULL AND ((user_in = $2 AND user_out = $3) OR (type = $4 AND user_in = $3 AND user_out = $2))`, [Object.values(ON_USER), userId, me.id, TYPE.block]);
      const mineOn = t => rows.some(r => N(r.type) === t && N(r.user_in) === N(userId));
      out.rel = { follow: mineOn(TYPE.follow), subscribe: mineOn(TYPE.subscribe), mute: mineOn(TYPE.mute), block: mineOn(TYPE.block), blockedBy: rows.some(r => N(r.type) === TYPE.block && N(r.user_in) === me.id) };
    }
    return out;
  }
  // The users this member does not want to hear from (muted or blocked), and the ones who blocked the member.
  async function hidden(me) {
    if (!me) return new Set();
    const m = hiddenMemo.get(me.id);
    if (m && Date.now() - m.at < 20000) return m.set;
    const rows = await q(`SELECT CASE WHEN user_out = $1 THEN user_in ELSE user_out END AS id FROM mench.links WHERE post_in IS NULL AND post_out IS NULL
      AND ((type = ANY($2) AND user_out = $1) OR (type = $3 AND user_in = $1))`, [me.id, [TYPE.mute, TYPE.block], TYPE.block]);
    const set = new Set(rows.map(r => N(r.id)));
    if (hiddenMemo.size > 2000) hiddenMemo.clear();
    hiddenMemo.set(me.id, { at: Date.now(), set });
    return set;
  }
  /* Before a note is published: what it may name with a #. Not a note of somebody who blocked its writer, and not a note that is
     not open to its writer. A reply is such a reference, and it would stand among the replies its readers see. Named by its number whoever it is kept to, a note would tell its hashtag, and its first line where it is a choice of a task. `of`: the note the words are of already (one that is being changed, or copied): what that one names stays. */
  async function guard(me, text, of = null) { const [no] = await shut(me, text, of); if (no) throw new Say(no.why); }
  /** What this text names and its writer may not: [{ id, why }], a note of somebody who blocked them first, then a note that is not open to them,
      and a photo, a video or a voice note that no note they may open shows. A note that shows a file opens it to its own readers, and a
      source is found by its number as well: naming one would be all it takes. Also what the preview of a note says before it is published. */
  async function shut(me, text, of = null) {
    if (!me || me.admin) return [];
    const names = sign => [...new Set([...String(text || '').matchAll(new RegExp('(?:^|[\\s(\\[{"\'])[+\\-!?:;.,|=_~^*]?' + sign + '([A-Za-z0-9]{1,60})', 'g'))].map(m => m[1].toLowerCase()))].slice(0, 500), numbers = list => list.filter(n => /^[0-9]{1,15}$/.test(n));
    const said = (list, id, name) => (numbers(list).includes(String(id)) ? String(id) : name);      // as the text names it: what a number leads to is not said to who may not open it
    const notes = names('#'), sources = names('@'), out = [];
    if (notes.length) out.push(...(await q(`SELECT p.id, p.hashtag, u.handle FROM mench.posts p LEFT JOIN mench.links l ON l.type = $3 AND l.user_in = $1 AND l.user_out = p.creator AND l.post_in IS NULL AND l.post_out IS NULL LEFT JOIN mench.users u ON u.id = l.user_out
      WHERE (lower(p.hashtag) = ANY($2) OR p.id = ANY($4::bigint[])) AND (l.id IS NOT NULL OR NOT (p.creator = $1 OR ${OPEN.replace('$L', '$5')} OR ${GRANTED('p', '$1')})
        AND NOT EXISTS (SELECT 1 FROM mench.links had WHERE had.post_in = $6 AND had.post_out = p.id AND had.user_in IS NULL AND had.user_out IS NULL)) ORDER BY u.id NULLS LAST LIMIT 50`, [me.id, notes, TYPE.block, numbers(notes), LIMITS, of ? N(of) : 0]))
      .map(r => ({ id: N(r.id), why: r.handle ? Sx('SayHasBlockedYouSoTheirNotesCannotBeRepliedToOr3oqs', "@{} has blocked you, so their notes cannot be replied to or referenced", r.handle)
        : Sx('SayIsNotOpenToYouSoItCannotBeRepliedToOrReferen2vga', "#{} is not open to you, so it cannot be replied to or referenced", said(notes, r.id, r.hashtag)) })));
    if (sources.length) out.push(...(await q(`SELECT a.id, a.handle FROM mench.users a WHERE (lower(a.handle) = ANY($1) OR a.id = ANY($2::bigint[])) AND NOT ${FILE_SEEN('a', me.id)} LIMIT 50`, [sources, numbers(sources)]))
      .map(r => ({ id: N(r.id), why: Sx('SayIsAPhotoOrAVideoThatIsNotOpenToYouSoANoteOfY2hsf', "@{} is a photo or a video that is not open to you, so a note of yours cannot show it", said(sources, r.id, r.handle)) })));
    return out;
  }

  // A report is a post: its first line says why, a line "?@handle" or "?#hashtag" names what is reported, and a line
  // ":@moderators" limits it to the users under @SuperpowerOfIdeation, who moderate. It is the reporter's own post, on the ledger.
  async function report(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const now = Date.now(), log = (reported.get(me.id) || []).filter(t => now - t < 3600000);
    if (log.length >= 10) throw new Say(Sx('SayThatIsALotOfReportsInOneHourTryAgainALittleL1l1p', "That is a lot of reports in one hour. Try again a little later"));
    const why = String(body.reason || '').replace(/[@#\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
    const [mods] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [MODERATORS]);
    if (!mods) throw new Say(Sx('SayReportsAreNotSetUpOnThisLedger', "Reports are not set up on this ledger"));
    let target, line;
    if (body.user) {
      const [u] = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [String(body.user).replace(/^@/, '')]);
      if (!u) throw new Say(Sx('SayThatSourceNoLongerExists', "That source no longer exists"));
      if (N(u.id) === me.id) throw new Say(Sx('SayThatIsYou', "That is you"));
      target = '@' + u.handle; line = '?@' + u.handle + (why ? ' ' + why : '');
    } else {
      const [p] = await q(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, ''), LIMITS]);
      if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin)) throw new Say(Sx('SayThatNoteNoLongerExists', "That note no longer exists"));
      target = '#' + p.hashtag; line = '?#' + p.hashtag;
    }
    reported.set(me.id, [...log, now]);
    const done = await pub.publish(pool, q, { site, me, text: 'Report: ' + (why || 'no reason given') + '\n' + line + '\n:@' + mods.handle });
    return { ok: true, reported: target, chains: done.chains };
  }
  // The reports, newest first, for administrators: who reported what, and why.
  async function reports(me, lookup, named, TITLE, bodies = null) {
    if (!me || !me.admin) throw new Refuse(Sx('SayOnlyAnAdministratorCanReadReports', "Only an administrator can read reports"));
    const rows = await q(`SELECT l.id, l.type, l.value, p.id AS pid, p.body, p.creator, p.hashtag, ${TITLE('p.body')} AS title, a.handle AS by_handle, a.name AS by_name, u.handle AS about_user, x.hashtag AS about_post,
        (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time
      FROM mench.links l JOIN mench.posts p ON p.id = l.post_in JOIN mench.users a ON a.id = p.creator LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts x ON x.id = l.post_out
      WHERE l.type = ANY($1) ORDER BY l.id DESC LIMIT 200`, [[TYPE.reportUser, TYPE.reportPost]]);
    // a report is limited to the moderators, so its words are read only by a moderator
    if (bodies) { const open = await bodies(rows.map(r => ({ id: r.pid, body: r.body, creator: r.creator })), me); for (const r of rows) if (r.title === null) r.title = String(open.get(String(r.pid)) || '').split('\n')[0] || '#' + r.hashtag; }
    const names = await lookup(rows.map(r => r.title));
    return { reports: rows.map(r => ({ id: String(r.id), time: r.time, hashtag: r.hashtag, title: named(r.title, names), by: { handle: r.by_handle, name: r.by_name || '' }, about: r.about_user ? '@' + r.about_user : r.about_post ? '#' + r.about_post : 'something that was removed' })) };
  }

  // Types of link the server finds on the ledger once it starts (registry.js writes them): a press of that name writes one,
  // shaped as a like is, from the member at the post.
  function extend(verbs, onUsers = {}) { for (const [verb, id] of Object.entries(verbs)) if (id) { ON_POST[verb] = Number(id); TYPE[verb] = Number(id); }
    for (const [verb, id] of Object.entries(onUsers)) if (id) { ON_USER[verb] = Number(id); TYPE[verb] = Number(id); } }
  return { TYPE, extend, ON_POST, nextNum, seen, loaded, listed, SELF, PUBLIC_REPLIES, act, mine, around, hidden, guard, shut, report, reports };
};
