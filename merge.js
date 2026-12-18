// Merge two users (Shervin, 14 December 2026, 6:27 pm): "Give me functionality to merge two users that are duplicates. When
// I click on the extended menu of a user, you should give me a merge option that ... allows me to merge it into another
// user. Then, when I type in that other user's profile, it confirms, and then it goes ahead and merges all the links and
// details, so they both become a new single user."
//
// On the ledger a merge is one chain: a link from the user merged away to the user it is merged into, of type
// @MergedInto, that voids the first user's own version. mench.project (db/schema.sql) reads that shape: the first user
// ends, every user, post and link it wrote reads as written by the other, and every link that named it names the other.
// The chains keep what they said; the caches say who it is now, and a rebuild comes to the same. A handle or an id the
// merged user had leads to the user it was merged into (mergedInto here, used by the page and by publish.js).
//
// Before that chain, in the same transaction: a link that would name the kept user twice over is taken back, and so is a
// link between the two (it would be a user linked to itself). Views are events and are never taken back. After it, the
// kept user takes the details chosen in the window: each of name, handle, picture and description from either user.
//
// Who: a member who holds the superpower of Ideation, signed in on the site (Shervin, 18 December 2026, 5:32 am: "only add
// super admins like me who can do this merger, including with apps or anything else, for that matter. It just merges
// everything into that new user, and things should still function as expected with just new names and new references as
// needed"). An app, and a user the site's code knows by the handle it was born with, are merged like any other: born.js
// leads that handle to the user it was merged into, and an app merged into a user that is no app makes that user the app
// (born.settle). Its files are named by its id; tools/appid.js renames them to the id it has now, and the server says so
// at its start until it is done. Never merged away: the member doing it, a member who holds the superpower of Ideation,
// a type of link (every link of that type names it as its type, which a merge does not change), or a site (every chain
// written on it names it as its domain). Nothing is merged into another member who holds the superpower.
'use strict';
const fs = require('fs'), path = require('path');
const Sx = require('./say');
const N = Number;
const { KEY } = require('./unique');

const MOST = 50000;                                          // the most links of the user merged away moved at once
const EMAIL = 3288, PHONE = 4783;                            // the fields a member signs in with (unique.js)

// "A chain that merged one user into another", in SQL: a link from the user to another user and nothing else, voiding
// the user's own version. `m` is the merging chain, `v` the version it voids. The same shape as mench.project's.
const SHAPE = (m, v) => `${m}.voids IS NOT NULL AND ${m}.user_out IS NOT NULL AND ${m}.post_in IS NULL AND ${m}.post_out IS NULL AND ${m}.user_out <> ${m}.user_in
  AND ${v}.id = ${m}.voids AND ${v}.user_in = ${m}.user_in AND ${v}.user_out IS NULL AND ${v}.post_in IS NULL AND ${v}.post_out IS NULL`;

// Where each of these ids was merged into, followed to the user that is live: Map(id -> id). An id merged into a user
// that was itself merged on leads to the last one (five steps at the most).
async function mergedInto(q, ids) {
  const out = new Map();
  let ask = [...new Set(ids.map(N).filter(Boolean))];
  const from = new Map(ask.map(id => [id, id]));
  for (let step = 0; step < 5 && ask.length; step++) {
    const rows = await q(`SELECT m.user_in AS id, m.user_out AS into FROM mench.chains m JOIN mench.chains v ON v.id = m.voids
      WHERE m.user_in = ANY($1::bigint[]) AND ${SHAPE('m', 'v')}`, [ask]);
    const next = [];
    for (const r of rows) {
      const into = N(r.into);
      for (const [start, at] of from) if (at === N(r.id)) { from.set(start, into); next.push(into); }
    }
    if (!next.length) break;
    const live = new Set((await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[])`, [next])).map(r => N(r.id)));
    for (const [start, at] of from) if (live.has(at) && at !== start) out.set(start, at);
    ask = next.filter(id => !live.has(id));
  }
  return out;
}

// Which links of the user merged away are taken back before the merge, from the links of both (rows of mench.links).
// A link from one to the other would become the kept user linked to itself. A link that, once it names the kept user,
// is the same as one the kept user has (same type, writer, ends and value; its number aside) is taken back as many times
// as the kept user has it, so the merged user has each such link as many times as the one of the two that had it most.
// Views (`events`) are each a moment, and are never taken back.
function plan(a, b, aLinks, bLinks, events = new Set()) {
  const A = N(a), B = N(b), swap = x => (x === null || x === undefined ? null : N(x) === A ? B : N(x));
  const key = l => [l.type, swap(l.creator), swap(l.user_in), swap(l.user_out), l.post_in ?? '', l.post_out ?? '', l.value ?? ''].join('|');
  const between = [], twice = [], have = new Map();
  for (const l of bLinks) {
    if (aLinks.some(x => N(x.id) === N(l.id))) continue;     // a link of both is the one between them
    if (events.has(N(l.type))) continue;
    const k = key(l); have.set(k, (have.get(k) || 0) + 1);
  }
  for (const l of [...aLinks].sort((x, y) => N(y.id) - N(x.id))) {      // the newest of the merged user's copies go first
    const ends = [l.user_in, l.user_out].filter(x => x !== null && x !== undefined).map(N);
    if ((ends.includes(A) && ends.includes(B)) || (ends.length === 2 && ends.every(x => x === A || x === B))) { between.push(N(l.id)); continue; }
    if (events.has(N(l.type))) continue;
    const k = key(l), n = have.get(k) || 0;
    if (n > 0) { twice.push(N(l.id)); have.set(k, n - 1); }
  }
  return { between, twice, voids: [...between, ...twice] };
}

// The handles the site's code names: every short word written between quotes in its files. A user born with one of
// them is one the code may look for by name, so it is not merged away.
let CODE = null;
function codeNames(dir = __dirname) {
  if (CODE) return CODE;
  const set = new Set();
  const files = fs.readdirSync(dir).filter(f => /^[a-z0-9]+\.js$/.test(f)).map(f => path.join(dir, f));
  const apps = path.join(dir, 'apps');                         // each app's own files, named by the id of its user
  if (fs.existsSync(apps)) files.push(...fs.readdirSync(apps).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(apps, f)));
  const page = path.join(dir, 'page');                         // the page's shared parts (an app's own lie in apps/ with its other files)
  if (fs.existsSync(page)) files.push(...fs.readdirSync(page).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.join(page, f)));
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/['"`]@?([A-Za-z][A-Za-z0-9]{2,54})['"`]/g)) set.add(m[1].toLowerCase());
  return (CODE = set);
}

module.exports = ({ pool, q, pub, Refuse, born, USER, VOID, isAdmin = async () => false, extraNames = () => [], hasApp = () => false, ready = () => false,
  uniqueFields = async () => new Set(), superAdmin = async _me => false, after = async _done => {}, log = () => {} }) => {
  const { Say } = pub;
  // who may merge: a member who holds the superpower of Ideation, signed in on the site
  const mayMerge = async me => { if (!me || me.viaKey || me.viaLoop || !(await superAdmin(me).catch(() => false))) throw new Refuse(Sx('SayOnlyAMemberWhoHoldsTheSuperpowerOfIdeationMe6qqz', "Only a member who holds the superpower of Ideation merges users")); };
  const typeId = async () => N(await born.idOf(q, 'MergedInto').catch(() => 0)) || 0;
  const valueOf = u => '@' + u.handle + '\n' + (u.cover || '') + '\n' + (u.name || '') + (u.bio ? '\n' + u.bio : '');
  const findUser = async (run, ref) => {
    const s = String(ref ?? '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9]{1,55}$/.test(s)) return null;
    return (await run(`SELECT id, version, handle, name, cover, bio, creator FROM mench.users WHERE lower(handle) = lower($1)`, [s]))[0] || null;
  };
  const events = async () => new Set(((await pub.types(q)).kinds.find(k => k.key === 'views') || { types: [] }).types.map(t => N(t.id)));
  const LINKS = `SELECT id, type, creator, user_in, user_out, post_in, post_out, num, value FROM mench.links WHERE user_in = $1
    UNION SELECT id, type, creator, user_in, user_out, post_in, post_out, num, value FROM mench.links WHERE user_out = $1
    UNION SELECT id, type, creator, user_in, user_out, post_in, post_out, num, value FROM mench.links WHERE creator = $1`;
  const signsIn = async (run, id) => (await run(`SELECT 1 FROM mench.links WHERE user_in = ANY($1::bigint[]) AND user_out = $2 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [[EMAIL, PHONE], id])).length > 0;
  const card = (u, extra) => ({ id: N(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', ...extra });

  // Why this user is never merged away, whoever it would be merged into, or '' when it may be
  async function keeps(run, me, a, aCount) {
    if (N(a.id) === me.id) return Sx('SayYouAreNotMergedAwayOpenTheOtherUserAndMergeI6xjk', "You are not merged away: open the other user and merge it into you");
    if (await isAdmin(N(a.id))) return Sx('SayHoldsTheSuperpowerOfIdeationSoItIsNotMergedA2lwc', "@{} holds the superpower of Ideation, so it is not merged away", a.handle);
    const [k] = await run(`SELECT EXISTS (SELECT 1 FROM mench.chains WHERE type = $1) AS type, EXISTS (SELECT 1 FROM mench.chains WHERE domain = $1) AS site
      ${hasApp() ? ', EXISTS (SELECT 1 FROM mench.chains WHERE app = $1) AS app' : ''}, ${born.BORN('u')} AS born FROM mench.users u WHERE u.id = $1`, [N(a.id)]);
    if (!k) return Sx('SayThatUserNoLongerExists', "That user no longer exists");
    if (k.type) return Sx('SayIsATypeOfLinkOnTheLedgerSoItIsNotMergedAway24wx', "@{} is a type of link on the ledger, so it is not merged away", a.handle);
    if (k.site) return Sx('SayIsASiteSoItIsNotMergedAway9k6p', "@{} is a site, so it is not merged away", a.handle);
    if (aCount > MOST) return Sx('SayHasMoreThanLinksTooManyToMergeHere87ax', "@{} has more than {} links: too many to merge here", a.handle, MOST);
    return '';
  }
  // What the site knows the user merged away as: an app (chains were written through it), a user its code looks for by name
  async function known(a) {
    const [k] = await q(`SELECT ${hasApp() ? 'EXISTS (SELECT 1 FROM mench.chains WHERE app = $1)' : 'false'} AS app, ${born.BORN('u')} AS born FROM mench.users u WHERE u.id = $1`, [N(a.id)]);
    const names = new Set([...codeNames(), ...extraNames().map(x => String(x).toLowerCase())]);
    return { app: !!(k && k.app), code: !!(k && k.born && names.has(String(k.born).toLowerCase())) };
  }
  // Why nothing is merged into this user, or '' when something may be
  const takes = async (me, b) => (N(b.id) !== me.id && await isAdmin(N(b.id)) ? Sx('SayNothingIsMergedIntoWhoHoldsTheSuperpowerOfId3v6d', "Nothing is merged into @{}, who holds the superpower of Ideation", b.handle) : '');
  // Why this merge is not done, or '' when it may be
  async function refusal(run, me, a, b, aCount) {
    if (!ready()) return Sx('SayMergingIsNotReadyOnThisLedgerYetTryAgainInAM1hef', "Merging is not ready on this ledger yet. Try again in a minute");
    if (!a || !b) return Sx('SayThatUserNoLongerExists', "That user no longer exists");
    if (N(a.id) === N(b.id)) return Sx('SayAUserIsNotMergedIntoItself', "A user is not merged into itself");
    return await keeps(run, me, a, aCount) || await takes(me, b);
  }
  // For each of these users (rows with id and handle): how many links name it or were written by it (`links`), why it is
  // never merged away (`away`) and why nothing is merged into it (`into`), each '' when it may be. What Duplicate Contacts
  // (apps/7704966.js) says beside a user before a merge is offered, by the rules the merge itself goes by.
  async function standing(me, users) {
    await mayMerge(me);
    const out = new Map();
    for (const u of users) {
      const [{ n }] = await q(`SELECT count(*)::int AS n FROM (${LINKS}) x`, [N(u.id)]);
      out.set(N(u.id), { links: N(n), away: await keeps(q, me, u, N(n)), into: await takes(me, u) });
    }
    return out;
  }

  // What a merge of `from` into `into` would do: both users, what moves, what is taken back, and why not if it may not be done
  async function preview(site, me, from, into) {
    await mayMerge(me);
    const a = await findUser(q, from);
    if (!a) return null;
    const counts = async u => {
      const [r] = await q(`SELECT (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts, (SELECT count(*) FROM mench.users WHERE creator = $1 AND id <> $1) AS made`, [N(u.id)]);
      return { posts: N(r.posts), made: N(r.made) };
    };
    const aLinks = await q(LINKS, [N(a.id)]), fromCard = card(a, { links: aLinks.length, ...(await counts(a)), signsIn: await signsIn(q, N(a.id)) || undefined });
    if (!String(into ?? '').trim()) return { ok: true, from: fromCard };      // the window opens with the user to merge away
    const b = await findUser(q, into);
    if (!b) return { ok: true, from: fromCard, refused: Sx('SayThereIsNoUser5pxg', "There is no user @{}", String(into).trim().replace(/^@/, '')) };
    const why = await refusal(q, me, a, b, aLinks.length);
    const bLinks = await q(LINKS, [N(b.id)]), what = await known(a);
    const p = why ? { between: [], twice: [] } : plan(a.id, b.id, aLinks, bLinks, await events());
    return { ok: true, refused: why || undefined, from: fromCard, into: card(b, { links: bLinks.length, ...(await counts(b)) }),
      moves: aLinks.length - p.between.length - p.twice.length, between: p.between.length, twice: p.twice.length,
      app: what.app || undefined, code: what.code || undefined, files: what.app && fs.existsSync(path.join(__dirname, 'apps', N(a.id) + '.js')) ? N(a.id) : undefined };
  }

  // The merge itself: body { into, keep: { name, handle, cover, bio }: 'from' or 'into' each, confirmed: true }
  async function merge(site, me, from, body) {
    await mayMerge(me);
    if (!body || body.confirmed !== true) throw new Say(Sx('SayConfirmTheMergeFirst', "Confirm the merge first"));
    return one(site, me, from, body.into, body.keep || {});
  }
  // One merge, in a transaction of its own. `keep` says, for each of name, handle, picture and description, whether the
  // kept user takes the other one's ('from'); left out, it keeps its own, and takes the other's where it has none.
  async function one(site, me, from, into, keep = {}) {
    const type = await typeId();
    if (!type) throw new Say(Sx('SayMergingIsNotReadyOnThisLedgerYetTryAgainInAM1hef', "Merging is not ready on this ledger yet. Try again in a minute"));
    const kinds = await events(), unique = [...await uniqueFields().catch(() => new Set())].map(N);
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const a = await findUser(run, from), b = await findUser(run, into);
      const aLinks = a ? await run(LINKS, [N(a.id)]) : [];
      const why = await refusal(run, me, a, b, aLinks.length);
      if (why) throw new Say(why);
      const bLinks = await run(LINKS, [N(b.id)]), p = plan(a.id, b.id, aLinks, bLinks, kinds);
      const [{ posts, made }] = await run(`SELECT (SELECT count(*) FROM mench.posts WHERE creator = $1) AS posts, (SELECT count(*) FROM mench.users WHERE creator = $1 AND id <> $1) AS made`, [N(a.id)]);
      let chains = 0;
      if (p.voids.length) chains += N((await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) AS n FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [site.id, me.id, VOID, p.voids]))[0].n);
      // the merge: @a ends, and is @b
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6, p_voids => $7)`,
        [site.id, me.id, type, N(a.id), N(b.id), '@' + a.handle + ' merged into @' + b.handle, N(a.version)]);
      chains++;
      const [gone] = await run(`SELECT 1 FROM mench.users WHERE id = $1`, [N(a.id)]);
      if (gone) throw new Error('the ledger did not take the merge: its write path is not the merging one');
      // one of each value no two users may share (Shervin, 15 December 2026: "make sure they're unified and unique"): an email
      // or phone number both had, now held twice by the kept user, is kept once, the first written
      let same = 0;
      if (unique.length) {
        const twice = await run(`SELECT id FROM (SELECT l.id, row_number() OVER (PARTITION BY l.user_in, ${KEY('l.user_in', 'l.value')} ORDER BY l.id) AS k FROM mench.links l
          WHERE l.user_out = $1 AND l.user_in = ANY($2::bigint[]) AND l.post_in IS NULL AND l.post_out IS NULL AND l.value IS NOT NULL AND left(l.value, 4) <> 'enc:') x WHERE k > 1`, [N(b.id), unique]);
        for (const t of twice) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(t.id)]);
        same = twice.length; chains += same;
      }
      // the details the kept user has from now on
      const pick = f => (keep[f] === 'from' ? a : keep[f] === 'into' ? b : (b[f] ? b : a))[f] || '', next = { handle: pick('handle') || b.handle, name: pick('name'), cover: pick('cover'), bio: pick('bio') };
      if (next.handle !== b.handle || next.name !== (b.name || '') || next.cover !== (b.cover || '') || next.bio !== (b.bio || '')) {
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [site.id, me.id, USER, N(b.id), N(b.version), valueOf(next)]);
        chains++;
      }
      await client.query('COMMIT');
      const out = { ok: true, into: next.handle, moved: aLinks.length - p.voids.length, between: p.between.length, twice: p.twice.length + same, posts: N(posts), made: N(made), chains };
      await after({ from: N(a.id), into: N(b.id) }).catch(e => log('what follows a merge was not done: ' + (e && e.message)));      // born.settle: the births it answers to, read again
      log('member ' + me.id + ' merged @' + a.handle + ' (' + a.id + ') into @' + next.handle + ' (' + b.id + '): ' + out.moved + ' links moved, ' + (p.voids.length + same) + ' taken back, ' + out.posts + ' posts, ' + out.made + ' users it made');
      return out;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      if (e.code === '23505') throw new Say(Sx('SayThatHandleIsTakenKeepTheOtherOne17ln', "That handle is taken. Keep the other one"));
      throw e;
    } finally { client.release(); }
  }

  // One merge asked by an app of the site that names both users itself (Duplicate Contacts, apps/7704966.js): the same merge
  // by the same rules, the kept user keeping its own details and taking the other's where it has none.
  async function into(site, me, from, to) {
    await mayMerge(me);
    return one(site, me, from, to, {});
  }

  return { preview, merge, standing, into, mergedInto: ids => mergedInto(q, ids), MOST };
};
Object.assign(module.exports, { plan, mergedInto, codeNames, SHAPE, MOST });
