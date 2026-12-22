// App 5990204 on mench.com: Drive (@Drive), as it was named on 15 December 2026. Until then this file was drive.js.
'use strict';
// Drive (Shervin, 12 December 2026, 4:08 and 4:09 pm): "a collection of a few other apps and files that are uploaded to any
// of the Mench domains and live on-chain. ... once I get to my drive, I'll see all of my files, along with all the sheets,
// documents, and presentations that I have", and "every time a post is viewed or tried to be opened by a sheet, doc, or
// presentation, that automatically creates that link and remembers that for the future. Whoever accesses that post now, that
// link should more prominently show right below the post".
//
// On the ledger, and nowhere else:
//   @Drive            the app. The apps it collects are the users placed under it, in the order of those links: @sheet, @doc
//                     and @presentation today. Place another app that opens on a post under it and Drive keeps that too,
//                     once this code can open it (OPENS).
//   @DriveShortcut    a hidden type of link, a view: the member at the post they opened with one of those apps. Its number is
//                     the app. One a member, a post and an app, written the first time they open it and never again; taken
//                     back, it is voided, and opening the post that way again writes a new one.
//   a file            is the user the ledger already writes for every photo, video and voice note (server.js, fileUser),
//                     under @Image, @Video or @Audio. A member's files are the ones they sent: the users they created there.
//   an agreement      is kept by itself: once a member has signed a post that asks for a signature and gone through the whole
//                     tree after it, apps/7660434.js writes the same shortcut for them, its number @Agreements (KEEPS).
// Nothing is kept beside those links: what a post shows under it, and what a member's Drive lists, is read from them.
// Who opened what stays hidden, as visits do; that a post has been opened as a sheet, a document or a presentation is all a
// reader of the post is shown.
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const { idsOf } = require('../born');

const INCLUDE = 4230, VOID = 44395;
const BORN = { app: 'Drive', type: 'DriveShortcut' };
const OPENS = ['forms', 'sheet', 'doc', 'presentation'];      // the apps this code can open on a post, by the handles they were born with
// Forms (Shervin, 12 December, 5:08 pm): "a new type in Drive called forms, which are all the posts that reference start.
// They start a form ... it's where the form begins", and "a whole new app called Forms ... similar to Sheets, Documents,
// and Presentation. Those 4 apps load a tree of posts that they represent, and they dynamically manage that tree." A form
// is a post that references @Start: the tree it leads to is the form, each post a step, what a step asks said by the
// post itself, and which step comes next decided by what is picked. @Forms opens it; it is the first of Drive's apps.
// The apps Drive keeps without their being opened (Shervin, 12 December, 5:09 pm): an agreement is kept once it is whole,
// signed and gone through to its end, and apps/7660434.js writes that shortcut (keep) and takes it back (unkeep).
const KEEPS = ['Agreements'], COLLECTS = [...OPENS, ...KEEPS], keyOf = h => String(h).toLowerCase();
// Drive's folders are the followers of @Drive on the ledger, in their order, each drawn with its own name and picture
// (Shervin, 13 December 2026, 7:33 pm: "those 8 files are not reflective in the user @Drive which only has 5 followers ...
// add those three missing followers, and then make sure to use the icons of the followers exactly"). Besides the apps,
// three: the users a member made (@users), the posts they wrote (@posts), and their files (@Uploads, born @media), My Data's kept files
// among them. A follower this code has no folder for is left out. [the handle a follower was born with, its folder]
const FOLDERS = [['users', 'users'], ['posts', 'posts'], ['media', 'files'], ['Credentials', 'credentials'], ...COLLECTS.map(h => [h, keyOf(h)])];      // 7:41 pm: the member's credentials too
const SPEC = { users: [
  { handle: BORN.app, name: 'Drive', cover: 'far fa-hard-drive',
    bio: 'Your files, and every sheet, document and presentation you opened of a post, in one place. A post opened as one of them shows that shortcut under it from then on.',
    under: [['apps'], ['RequireMemberApps']] },
  { handle: BORN.type, name: 'Drive Shortcut', cover: 'far fa-hard-drive',
    bio: 'A type of link, a view: the member at a post they opened as a sheet, a document or a presentation. Its number is the app. It keeps the post in their Drive, and the post shows the shortcut under it. Who opened it is hidden.',
    under: [['Views'], ['HiddenTransaction']] },
  { handle: 'Forms', name: 'Forms', cover: 'far fa-list-check',
    bio: 'A post that references @Start is a form: the tree it leads to, one post a step, filled in from its first step to its last. Which step comes next follows what you pick, so the form changes with the tree. Open one at this address followed by its hashtag.',
    under: [['apps'], ['IdeaViews']] }],
  // Forms first among Drive's apps; and it asks for a post, as the other three do (@RequiredIdeaInput: the list named InputsPostOnly today)
  place: [[BORN.app, 'Forms', 0], [BORN.app, 'sheet', 1], [BORN.app, 'doc', 2], [BORN.app, 'presentation', 3], [BORN.app, 'Agreements', 4], ['RequiredIdeaInput', 'Forms'],
    [BORN.app, 'users', 5], [BORN.app, 'posts', 6], [BORN.app, 'media', 7], [BORN.app, 'Credentials', 8]] };      // 7:41 pm: Credentials, browsed and brought in from Drive as from its own app      // the three folders that are no app (7:33 pm), written as Shervin, after the apps; their order is the ledger's to change
const N = Number;

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_KIND, TITLE, isAdmin = () => false, maySheet = async () => false, created = async () => ({ users: 0, posts: 0, rows: [] }), data = async () => ({ n: 0, rows: [] }), credentials = async () => 0, agreements = async () => null, START = 0, log = () => {} }) => {      // data: the files of a member's imports that are kept (apps/7663199.js)      // START: the id of @Start, which a post references to be a form
  const { Say } = pub;
  class Refuse extends Say {}
  async function write(work) {                               // one change, under the ledger's writer lock
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  const IS_OPEN = OPEN.replace('$L', '$2');
  const kindOf = Object.fromEntries(Object.entries(FILE_KIND).map(([k, id]) => [String(id), k]));      // 4260 → photo

  // The app, the type and the apps Drive collects, as the ledger has them now. Read again every minute, and at once when told.
  let held = { at: 0, v: null };
  async function known() {
    if (held.v && Date.now() - held.at < 60000) return held.v;
    const at = await idsOf(q, [BORN.app, BORN.type, ...FOLDERS.map(f => f[0])]), app = N(at[BORN.app.toLowerCase()] || at[BORN.app]) || 0, type = N(at[BORN.type.toLowerCase()] || at[BORN.type]) || 0;
    const bornOf = new Map(COLLECTS.map(h => [N(at[h] || at[keyOf(h)]) || 0, keyOf(h)]).filter(x => x[0])), kept = new Set(KEEPS.map(keyOf));
    const folderOf = new Map(FOLDERS.map(([h, key]) => [N(at[h] || at[keyOf(h)]) || 0, key]).filter(x => x[0]));
    const rows = app ? await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out
      WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [app, INCLUDE]) : [];
    const apps = rows.filter(r => bornOf.has(N(r.id))).map(r => ({ id: N(r.id), key: bornOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    // the folders, in the order of @Drive's followers: each once, with the name and picture the ledger gives it
    const seenF = new Set(), folders = rows.filter(r => folderOf.has(N(r.id)) && !seenF.has(N(r.id)) && seenF.add(N(r.id))).map(r => ({ id: N(r.id), key: folderOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    const v = { app, type, apps, folders, kept, byId: new Map(apps.map(a => [a.id, a])), byKey: new Map(apps.map(a => [a.key, a])) };
    if (app && type) held = { at: Date.now(), v };
    return v;
  }
  const reread = () => { held = { at: 0, v: null }; };

  // A member opened a post with one of Drive's apps: the link that remembers it, written once. Never in the way of the page:
  // a post that is not theirs to open, an app Drive does not collect, a sheet that is not theirs to read, all write nothing.
  async function opened(site, me, tag, appKey) {
    if (!me || me.viaKey || me.viaLoop) return { ok: true, chains: 0 };
    const k = await known(), app = k.byKey.get(String(appKey || '').toLowerCase());
    if (!k.type || !app || k.kept.has(app.key)) return { ok: true, chains: 0 };      // (what Drive keeps by itself is never written by opening a page)
    const [p] = await q(`SELECT p.id, p.creator, p.hashtag, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = lower($1)`, [String(tag || '').replace(/^#/, ''), LIMITS]);
    if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !isAdmin(me))) return { ok: true, chains: 0 };
    if (app.key === 'sheet' && !(await maySheet(me, p))) return { ok: true, chains: 0 };
    if (app.key === 'forms' && !(await isForm(p.id))) return { ok: true, chains: 0 };      // only a post that starts a form is kept as one
    const has = run => run(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND num = $4 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [k.type, me.id, p.id, app.id]);
    if ((await has(q)).length) return { ok: true, chains: 0 };
    return write(async run => {
      if ((await has(run)).length) return { ok: true, chains: 0 };
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4, p_num => $5)`, [site.id, me.id, k.type, p.id, app.id]);
      return { ok: true, chains: 1 };
    });
  }

  // Is this post a form? It is one where it references @Start.
  const FORM = a => `EXISTS (SELECT 1 FROM mench.links s WHERE s.post_in = ${a}.id AND s.user_in = ${N(START) || 0} AND s.type = 31835 AND s.user_out IS NULL AND s.post_out IS NULL)`;
  const isForm = async id => !!START && (await q(`SELECT 1 FROM mench.posts p WHERE p.id = $1 AND ${FORM('p')}`, [id])).length > 0;

  // What a post shows under it: one shortcut for each app it has ever been opened with, by anyone, in the ledger's order.
  // A sheet lists members and their answers, so its shortcut is shown only to who may open the sheet.
  async function at(me, p) {
    const k = await known();
    if (!k.type || !k.apps.length) return null;
    const rows = await q(`SELECT num, count(*)::int AS n, bool_or(user_in = $3) AS mine FROM mench.links WHERE type = $1 AND post_in = $2 AND user_out IS NULL AND post_out IS NULL GROUP BY num`, [k.type, p.id, me ? me.id : 0]);
    const form = k.byKey.has('forms') && await isForm(p.id);      // a form shows that it is one to everyone, opened yet or not; no other post is offered as a form
    if (!rows.length && !me && !form) return null;
    // a signed-in member is also offered the apps the post has not been opened with yet (`on` false): opening one is what writes its shortcut
    const by = new Map(rows.map(r => [N(r.num), r])), sheet = !!me && k.byKey.has('sheet') && await maySheet(me, p);
    const out = k.apps.filter(a => a.key === 'forms' ? form : !k.kept.has(a.key) && (by.has(a.id) || !!me) && (a.key !== 'sheet' || sheet)).map(a => ({ key: a.key, handle: a.handle, name: a.name, cover: a.cover, on: a.key === 'forms' || by.has(a.id), mine: !!(by.get(a.id) || {}).mine }));
    return out.length ? out : null;
  }

  // A member's Drive: all they have on the chain, newest first. Seven folders (Shervin, 12 December, 4:43 and 5:08 pm): the
  // users they made, the posts they wrote (most were never opened with one of Drive's apps), the files they sent, the
  // forms they wrote or opened, and the posts they opened as a sheet, a document or a presentation. `tab` is users, posts, files, one of Drive's apps (by the handle it
  // was born with), or nothing for everything. Ids on the ledger grow with time, so a page ends at an id.
  async function mine(me, { tab = '', before = '', n = 30 } = {}) {
    const k = await known(), most = Math.min(Math.max(N(n) || 30, 1), 60), from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0;
    const kinds = Object.values(FILE_KIND), asked = String(tab || '').toLowerCase(), want = asked === 'data' ? 'files' : asked, one = k.byKey.get(want);      // My Data's files are in Files now (an old address still opens it)
    const made = want === 'users' || want === 'posts' ? want : '', onFiles = want === 'files', onCreds = want === 'credentials', mineToo = made || (!one && !onFiles && !onCreds);
    const tabs = k.folders.map(f => ({ key: f.key, handle: f.handle, name: f.name, cover: f.cover, n: 0 })), set = (key, v) => { const t = tabs.find(x => x.key === key); if (t) t.n = v; };
    const own = await created(me, from, most, made).catch(() => ({ users: 0, posts: 0, rows: [] }));      // their own users and posts: counted always, listed in their folders and under everything
    set('users', N(own.users)); set('posts', N(own.posts));
    if (k.type) for (const r of await q(`SELECT l.num, count(*)::int AS n FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL GROUP BY l.num`, [k.type, me.id])) {
      const a = k.byId.get(N(r.num)); if (a) set(a.key, r.n); }
    // The Forms folder: every form the member wrote, and every one they opened, whoever wrote it. A form they wrote is a
    // post of theirs too, so it is counted once in the total.
    const formsApp = k.byKey.get('forms'), onForms = !!one && one.key === 'forms'; let ownForms = 0;
    const MYFORMS = formsApp && START ? `FROM mench.posts p WHERE ${FORM('p')} AND (p.creator = $1 OR EXISTS (SELECT 1 FROM mench.links l WHERE l.type = ${N(k.type) || 0} AND l.user_in = $1 AND l.post_in = p.id AND l.num = ${formsApp.id} AND l.user_out IS NULL AND l.post_out IS NULL))` : '';
    if (MYFORMS) { const [c] = await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE p.creator = $1)::int AS own ${MYFORMS}`, [me.id]); set('forms', c.n); ownForms = c.own; }
    // The Agreements folder (22 December 2026): every agreement of theirs, signed or not (apps/7660434.js, folder). One they
    // wrote is a note of theirs too, so it is counted once in the total, as a form is.
    const agrees = k.byKey.get('agreements'), onAgrees = !!one && one.key === 'agreements', signs = agrees ? await agreements(me, { from: onAgrees ? from : 0, most: onAgrees ? most + 1 : 0 }).catch(() => null) : null;
    if (signs) set('agreements', signs.n);
    const FILES = `FROM mench.links f JOIN mench.users u ON u.id = f.user_out WHERE f.user_in = ANY($2) AND f.type = ${INCLUDE} AND f.post_in IS NULL AND f.post_out IS NULL AND u.creator = $1`;
    const sent = N((await q(`SELECT count(DISTINCT u.id)::int AS n ${FILES}`, [me.id, kinds]))[0].n);
    // The files of what the member brought in from other AI services (apps/7663199.js; Shervin, 13 December): each import whose
    // file is kept, sealed. They are in Files with the rest (7:33 pm). An import is a user of theirs too, so it is counted once in the total.
    const kept = await data(me, onFiles ? from : 0, most + 1).catch(() => ({ n: 0, rows: [] }));
    set('files', sent + (N(kept.n) || 0));
    set('credentials', N(await credentials(me).catch(() => 0)) || 0);      // the vault's own list is what the folder shows (the page reads it from /api/vault)
    const rows = [];
    if (onFiles) rows.push(...kept.rows.map(r => ({ id: String(r.id), kind: 'data', handle: r.handle, name: r.name, provider: r.provider, url: r.url, bytes: r.bytes, at: r.at })));
    if (mineToo) rows.push(...own.rows.map(r => r.kind === 'user' ? { id: r.id, kind: 'user', handle: r.handle, name: r.name, cover: r.cover, at: r.at } : { id: r.id, kind: 'post', hashtag: r.hashtag, title: r.line, at: r.at }));
    if (MYFORMS && onForms) rows.push(...(await q(`SELECT p.id, p.hashtag, ${TITLE('p.body')} AS title, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at,
        (SELECT max(l.id) FROM mench.links l WHERE l.type = ${N(k.type) || 0} AND l.user_in = $1 AND l.post_in = p.id AND l.num = ${formsApp.id} AND l.user_out IS NULL AND l.post_out IS NULL) AS cut
        ${MYFORMS} AND ($2::bigint = 0 OR p.id < $2) ORDER BY p.id DESC LIMIT $3`, [me.id, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'forms', app: { handle: formsApp.handle, name: formsApp.name, cover: formsApp.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at, cut: r.cut ? String(r.cut) : null })));      // cut: the member's own shortcut to it, if they opened it: that is what can be taken out
    if (onAgrees && signs) rows.push(...signs.rows.map(r => ({ ...r, kind: 'agreements', app: { handle: agrees.handle, name: agrees.name, cover: agrees.cover } })));
    if (k.type && !onFiles && !onCreds && !made && !onForms && !(onAgrees && signs)) rows.push(...(await q(`SELECT l.id, l.num, p.hashtag, ${TITLE('p.body')} AS title, (SELECT time FROM mench.chains c WHERE c.id = l.id) AS at
        FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.type = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_out IS NULL AND ($3::bigint = 0 OR l.id < $3) AND ($4::bigint = 0 OR l.num = $4) AND l.num = ANY($5)
        ORDER BY l.id DESC LIMIT $6`, [k.type, me.id, from, one ? one.id : 0, k.apps.map(a => a.id), most + 1]))
      .map(r => { const a = k.byId.get(N(r.num)); return { id: String(r.id), kind: a.key, app: { handle: a.handle, name: a.name, cover: a.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at }; }));
    if (!one && !made && !onCreds) rows.push(...(await q(`SELECT DISTINCT ON (u.id) u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, f.user_in AS grp, (SELECT time FROM mench.chains c WHERE c.id = u.id) AS at
        ${FILES} AND ($3::bigint = 0 OR u.id < $3) ORDER BY u.id DESC LIMIT $4`, [me.id, kinds, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'file', file: kindOf[String(r.grp)] || 'photo', handle: r.handle, name: r.name, url: /^https?:\/\/|^\//.test(r.cover) ? r.cover : '', about: r.about, at: r.at })));
    rows.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : BigInt(b.id) < BigInt(a.id) ? -1 : 0));
    const page = rows.slice(0, most);
    return { ok: true, tab: one ? one.key : onFiles ? 'files' : onCreds ? 'credentials' : made, tabs, total: tabs.reduce((s, t) => s + t.n, 0) - ownForms - (signs ? signs.own : 0) - (N(kept.n) || 0), rows: page, more: page.length && (rows.length > most || (mineToo && own.more)) ? page[page.length - 1].id : null };
  }
  const total = async me => { const d = await mine(me, { n: 1 }); return d.total; };

  // What Drive keeps by itself: the shortcut of `member` at a post for one of the KEEPS apps, written once as that member
  // (keep), and voided by whoever takes it back (unkeep). Both run inside the caller's own change where one is given.
  async function keep(site, member, postId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.type || !app || !k.kept.has(app.key)) return 0;
    const work = async run => {
      if ((await run(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND num = $4 AND user_out IS NULL AND post_out IS NULL LIMIT 1`, [k.type, member, postId, app.id])).length) return 0;
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_post_in => $4, p_num => $5)`, [site.id, member, k.type, postId, app.id]); return 1; };
    return run0 ? work(run0) : write(work);
  }
  async function unkeep(site, by, member, postId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.type || !app) return 0;
    const work = async run => { const rows = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND num = $4 AND user_out IS NULL AND post_out IS NULL`, [k.type, member, postId, app.id]);
      for (const r of rows) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, by, VOID, r.id]); return rows.length; };
    return run0 ? work(run0) : write(work);
  }
  // which of these (post, member) pairs are kept for an app, and since when: 'post:member' → time
  async function keptAt(key, postIds, members) {
    const k = await known(), app = k.byKey.get(keyOf(key)), out = new Map();
    if (!k.type || !app || !postIds.length) return out;
    for (const r of await q(`SELECT l.post_in, l.user_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.num = $2 AND l.post_in = ANY($3) AND ($4::bigint[] IS NULL OR l.user_in = ANY($4)) AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [k.type, app.id, postIds, members || null]))
      out.set(r.post_in + ':' + r.user_in, r.at);
    return out;
  }

  // Taking a shortcut out of a member's Drive voids their own link. The post keeps its shortcut while anyone else's stands.
  async function remove(site, me, id) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const k = await known();
    if (!/^\d{1,18}$/.test(String(id || '')) || !k.type) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your Drive"));
    return write(async run => {
      const [l] = await run(`SELECT id, num FROM mench.links WHERE id = $1 AND type = $2 AND user_in = $3 AND user_out IS NULL AND post_out IS NULL`, [N(id), k.type, me.id]);
      if (!l) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your Drive"));
      if (k.kept.has((k.byId.get(N(l.num)) || {}).key)) throw new Refuse(Sx('SayAFinishedAgreementStaysInYourDriveWhileYourS0kua', "A finished agreement stays in your Drive while your signature stands. Take the signature back in Agreements"));
      await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
      return { ok: true, chains: 1 };
    });
  }

  return { SPEC, BORN, OPENS, KEEPS, known, reread, opened, at, mine, total, remove, keep, unkeep, keptAt, Refuse };
};
module.exports.SPEC = SPEC; module.exports.BORN = BORN; module.exports.OPENS = OPENS;
