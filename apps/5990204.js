// App 5990204 on mench.com: Drive (@Drive).
'use strict';
// Drive: "a collection of a few other apps and files that are uploaded to any of the Mench domains and live on-chain. ...
// once I get to my drive, I'll see all of my files, along with all the sheets, documents, and presentations that I have", and
// "every time an intent is viewed or tried to be opened by a sheet, doc, or presentation, that automatically creates that link
// and remembers that for the future. Whoever accesses that intent now, that link should more prominently show right below the
// intent".
//
// On the ledger, and nowhere else:
//   @Drive            the app. The apps it collects are the entities placed under it, in the order of those links: @sheet, @doc
//                     and @presentation today. Place another app that opens on an intent under it and Drive keeps that too,
//                     once this code can open it (OPENS).
//   @DriveShortcut    a hidden type of link, a view: the member at the intent they opened with one of those apps. Its number is
//                     the app. One a member, an intent and an app, written the first time they open it and never again; taken
//                     back, it is voided, and opening the intent that way again writes a new one.
//   a file            is the entity the ledger already writes for every photo, video and voice note (server.js, fileEntity),
//                     under @Image, @Video or @Audio. A member's files are the ones they sent: the entities they created there.
//   an agreement      is kept by itself: once a member has signed an intent that asks for a signature and gone through the whole
//                     tree after it, apps/7660434.js writes the same shortcut for them, its number @Agreements (KEEPS).
// Nothing is kept beside those links: what an intent shows under it, and what a member's Drive lists, is read from them.
// Who opened what stays hidden, as visits do; that an intent has been opened as a sheet, a document or a presentation is all a
// reader of the intent is shown.
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const { idsOf } = require('../born');

const { INCLUDE, VOID, MENTION } = require('../ids');
const BORN = { app: 'Drive', type: 'DriveShortcut' };
const OPENS = ['forms', 'sheet', 'doc', 'presentation'];      // the apps this code can open on an intent, by the handles they were born with
// Forms: "a new type in Drive called forms, which are all the intents that reference start. They start a form ... it's
// where the form begins", and "a whole new app called Forms ... similar to Sheets, Documents, and Presentation. Those 4
// apps load a tree of intents that they represent, and they dynamically manage that tree." A form is an intent that references
// @Start: the tree it leads to is the form, each intent a step, what a step asks said by the intent itself, and which step
// comes next decided by what is picked. @Forms opens it; it is the first of Drive's apps. The apps Drive keeps without
// their being opened: an agreement is kept once it is whole, signed and gone through to its end, and apps/7660434.js
// writes that shortcut (keep) and takes it back (unkeep).
const KEEPS = ['Agreements'], COLLECTS = [...OPENS, ...KEEPS], keyOf = h => String(h).toLowerCase();
// Drive's folders are the followers of @Drive on the ledger, in their order, each drawn with its own name and picture. Besides
// the apps, three: the entities a member made (@Entities), the intents they wrote (@Intents), and their files (@Uploads, born @media), My
// Data's kept files among them. A follower this code has no folder for is left out. [the handle a follower was born with, its
// folder]
const FOLDERS = [['users', 'entities'], ['posts', 'intents'], ['media', 'files'], ['Credentials', 'credentials'], ...COLLECTS.map(h => [h, keyOf(h)])];      // the member's credentials too
const N = Number;

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_KIND, TITLE, isAdmin = () => false, maySheet = async () => false, created = async () => ({ entities: 0, intents: 0, rows: [] }), data = async () => ({ n: 0, rows: [] }), credentials = async () => 0, agreements = async () => null, START = 0, log = () => {} }) => {      // data: the files of a member's imports that are kept (apps/7663199.js)      // START: the id of @Start, which an intent references to be a form
  const { Refuse } = pub;
  async function write(work) {                               // one change, under the ledger's writer lock
    return together(pool, work);
  }
  const IS_OPEN = OPEN.replace('$L', '$2');
  const kindOf = Object.fromEntries(Object.entries(FILE_KIND).map(([k, id]) => [String(id), k]));      // 4260 → photo

  // The app, the type and the apps Drive collects, as the ledger has them now.
  const known = () => made('the entities of Drive', async () => {
    const at = await idsOf(q, [BORN.app, BORN.type, ...FOLDERS.map(f => f[0])]), app = N(at[BORN.app.toLowerCase()] || at[BORN.app]) || 0, type = N(at[BORN.type.toLowerCase()] || at[BORN.type]) || 0;
    const bornOf = new Map(COLLECTS.map(h => [N(at[h] || at[keyOf(h)]) || 0, keyOf(h)]).filter(x => x[0])), kept = new Set(KEEPS.map(keyOf));
    const folderOf = new Map(FOLDERS.map(([h, key]) => [N(at[h] || at[keyOf(h)]) || 0, key]).filter(x => x[0]));
    const rows = app ? await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [app, INCLUDE]) : [];
    const apps = rows.filter(r => bornOf.has(N(r.id))).map(r => ({ id: N(r.id), key: bornOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    // the folders, in the order of @Drive's followers: each once, with the name and picture the ledger gives it
    const seenF = new Set(), folders = rows.filter(r => folderOf.has(N(r.id)) && !seenF.has(N(r.id)) && seenF.add(N(r.id))).map(r => ({ id: N(r.id), key: folderOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    const v = { app, type, apps, folders, kept, byId: new Map(apps.map(a => [a.id, a])), byKey: new Map(apps.map(a => [a.key, a])) };
    return v;
  });

  // A member opened an intent with one of Drive's apps: the link that remembers it, written once. Never in the way of the page:
  // an intent that is not theirs to open, an app Drive does not collect, a sheet that is not theirs to read, all write nothing.
  async function opened(site, me, tag, appKey) {
    if (!me || me.viaKey || me.viaLoop) return { ok: true, chains: 0 };
    const k = await known(), app = k.byKey.get(String(appKey || '').toLowerCase());
    if (!k.type || !app || k.kept.has(app.key)) return { ok: true, chains: 0 };      // (what Drive keeps by itself is never written by opening a page)
    const [p] = await q(`SELECT p.id, p.creator, p.hashtag, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.intents p WHERE lower(p.hashtag) = lower($1)`, [String(tag || '').replace(/^#/, ''), LIMITS]);
    if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !isAdmin(me))) return { ok: true, chains: 0 };
    if (app.key === 'sheet' && !(await maySheet(me, p))) return { ok: true, chains: 0 };
    if (app.key === 'forms' && !(await isForm(p.id))) return { ok: true, chains: 0 };      // only an intent that starts a form is kept as one
    const has = run => run(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_in = $3 AND num = $4 AND entity_out IS NULL AND intent_out IS NULL LIMIT 1`, [k.type, me.id, p.id, app.id]);
    if ((await has(q)).length) return { ok: true, chains: 0 };
    return write(async run => {
      if ((await has(run)).length) return { ok: true, chains: 0 };
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $2, p_intent_in => $4, p_num => $5)`, [site.id, me.id, k.type, p.id, app.id]);
      return { ok: true, chains: 1 };
    });
  }

  // Is this intent a form? It is one where it references @Start.
  const FORM = a => `EXISTS (SELECT 1 FROM mench.links s WHERE s.intent_in = ${a}.id AND s.entity_in = ${N(START) || 0} AND s.type = ${MENTION} AND s.entity_out IS NULL AND s.intent_out IS NULL)`;
  const isForm = async id => !!START && (await q(`SELECT 1 FROM mench.intents p WHERE p.id = $1 AND ${FORM('p')}`, [id])).length > 0;

  // What an intent shows under it: one shortcut for each app it has ever been opened with, by anyone, in the ledger's order.
  // A sheet lists members and their answers, so its shortcut is shown only to who may open the sheet.
  async function at(me, p) {
    const k = await known();
    if (!k.type || !k.apps.length) return null;
    const rows = await q(`SELECT num, count(*)::int AS n, bool_or(entity_in = $3) AS mine FROM mench.links WHERE type = $1 AND intent_in = $2 AND entity_out IS NULL AND intent_out IS NULL GROUP BY num`, [k.type, p.id, me ? me.id : 0]);
    const form = k.byKey.has('forms') && await isForm(p.id);      // a form shows that it is one to everyone, opened yet or not; no other intent is offered as a form
    if (!rows.length && !me && !form) return null;
    // a signed-in member is also offered the apps the intent has not been opened with yet (`on` false): opening one is what writes its shortcut
    const by = new Map(rows.map(r => [N(r.num), r])), sheet = !!me && k.byKey.has('sheet') && await maySheet(me, p);
    const out = k.apps.filter(a => a.key === 'forms' ? form : !k.kept.has(a.key) && (by.has(a.id) || !!me) && (a.key !== 'sheet' || sheet)).map(a => ({ key: a.key, handle: a.handle, name: a.name, cover: a.cover, on: a.key === 'forms' || by.has(a.id), mine: !!(by.get(a.id) || {}).mine }));
    return out.length ? out : null;
  }

  // A member's Drive: all they have on the chain, newest first. Seven folders: the entities they made, the intents they wrote (most
  // were never opened with one of Drive's apps), the files they sent, the forms they wrote or opened, and the intents they opened
  // as a sheet, a document or a presentation. `tab` is entities, intents, files, one of Drive's apps (by the handle it was born with),
  // or nothing for everything. Ids on the ledger grow with time, so a page ends at an id.
  async function mine(me, { tab = '', before = '', n = 30 } = {}) {
    const k = await known(), most = Math.min(Math.max(N(n) || 30, 1), 60), from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0;
    const kinds = Object.values(FILE_KIND), asked = String(tab || '').toLowerCase(), want = asked === 'data' ? 'files' : asked, one = k.byKey.get(want);      // My Data's files are in Files now (an old address still opens it)
    const made = want === 'entities' || want === 'intents' ? want : '', onFiles = want === 'files', onCreds = want === 'credentials', mineToo = made || (!one && !onFiles && !onCreds);
    const tabs = k.folders.map(f => ({ key: f.key, handle: f.handle, name: f.name, cover: f.cover, n: 0 })), set = (key, v) => { const t = tabs.find(x => x.key === key); if (t) t.n = v; };
    const own = await created(me, from, most, made).catch(() => ({ entities: 0, intents: 0, rows: [] }));      // their own entities and intents: counted always, listed in their folders and under everything
    set('entities', N(own.entities)); set('intents', N(own.intents));
    if (k.type) for (const r of await q(`SELECT l.num, count(*)::int AS n FROM mench.links l WHERE l.type = $1 AND l.entity_in = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL GROUP BY l.num`, [k.type, me.id])) {
      const a = k.byId.get(N(r.num)); if (a) set(a.key, r.n); }
    // The Forms folder: every form the member wrote, and every one they opened, whoever wrote it. A form they wrote is an
    // intent of theirs too, so it is counted once in the total.
    const formsApp = k.byKey.get('forms'), onForms = !!one && one.key === 'forms'; let ownForms = 0;
    const MYFORMS = formsApp && START ? `FROM mench.intents p WHERE ${FORM('p')} AND (p.creator = $1 OR EXISTS (SELECT 1 FROM mench.links l WHERE l.type = ${N(k.type) || 0} AND l.entity_in = $1 AND l.intent_in = p.id AND l.num = ${formsApp.id} AND l.entity_out IS NULL AND l.intent_out IS NULL))` : '';
    if (MYFORMS) { const [c] = await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE p.creator = $1)::int AS own ${MYFORMS}`, [me.id]); set('forms', c.n); ownForms = c.own; }
    // The Agreements folder: every agreement of theirs, signed or not (apps/7660434.js, folder). One they wrote is an intent of
    // theirs too, so it is counted once in the total, as a form is.
    const agrees = k.byKey.get('agreements'), onAgrees = !!one && one.key === 'agreements', signs = agrees ? await agreements(me, { from: onAgrees ? from : 0, most: onAgrees ? most + 1 : 0 }).catch(() => null) : null;
    if (signs) set('agreements', signs.n);
    const FILES = `FROM mench.links f JOIN mench.entities u ON u.id = f.entity_out WHERE f.entity_in = ANY($2) AND f.type = ${INCLUDE} AND f.intent_in IS NULL AND f.intent_out IS NULL AND u.creator = $1`;
    const sent = N((await q(`SELECT count(DISTINCT u.id)::int AS n ${FILES}`, [me.id, kinds]))[0].n);
    // The files of what the member brought in from other AI services (apps/7663199.js): each import whose file is kept, sealed.
    // They are in Files with the rest. An import is an entity of theirs too, so it is counted once in the total.
    const kept = await data(me, onFiles ? from : 0, most + 1).catch(() => ({ n: 0, rows: [] }));
    set('files', sent + (N(kept.n) || 0));
    set('credentials', N(await credentials(me).catch(() => 0)) || 0);      // the vault's own list is what the folder shows (the page reads it from /api/vault)
    const rows = [];
    if (onFiles) rows.push(...kept.rows.map(r => ({ id: String(r.id), kind: 'data', handle: r.handle, name: r.name, provider: r.provider, url: r.url, bytes: r.bytes, at: r.at })));
    if (mineToo) rows.push(...own.rows.map(r => r.kind === 'entity' ? { id: r.id, kind: 'entity', handle: r.handle, name: r.name, cover: r.cover, at: r.at } : { id: r.id, kind: 'intent', hashtag: r.hashtag, title: r.line, at: r.at }));
    if (MYFORMS && onForms) rows.push(...(await q(`SELECT p.id, p.hashtag, ${TITLE('p.body')} AS title, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at,
        (SELECT max(l.id) FROM mench.links l WHERE l.type = ${N(k.type) || 0} AND l.entity_in = $1 AND l.intent_in = p.id AND l.num = ${formsApp.id} AND l.entity_out IS NULL AND l.intent_out IS NULL) AS cut
        ${MYFORMS} AND ($2::bigint = 0 OR p.id < $2) ORDER BY p.id DESC LIMIT $3`, [me.id, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'forms', app: { handle: formsApp.handle, name: formsApp.name, cover: formsApp.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at, cut: r.cut ? String(r.cut) : null })));      // cut: the member's own shortcut to it, if they opened it: that is what can be taken out
    if (onAgrees && signs) rows.push(...signs.rows.map(r => ({ ...r, kind: 'agreements', app: { handle: agrees.handle, name: agrees.name, cover: agrees.cover } })));
    if (k.type && !onFiles && !onCreds && !made && !onForms && !(onAgrees && signs)) rows.push(...(await q(`SELECT l.id, l.num, p.hashtag, ${TITLE('p.body')} AS title, (SELECT time FROM mench.chains c WHERE c.id = l.id) AS at
        FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.type = $1 AND l.entity_in = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL AND ($3::bigint = 0 OR l.id < $3) AND ($4::bigint = 0 OR l.num = $4) AND l.num = ANY($5)
        ORDER BY l.id DESC LIMIT $6`, [k.type, me.id, from, one ? one.id : 0, k.apps.map(a => a.id), most + 1]))
      .map(r => { const a = k.byId.get(N(r.num)); return { id: String(r.id), kind: a.key, app: { handle: a.handle, name: a.name, cover: a.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at }; }));
    if (!one && !made && !onCreds) rows.push(...(await q(`SELECT DISTINCT ON (u.id) u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, f.entity_in AS grp, (SELECT time FROM mench.chains c WHERE c.id = u.id) AS at
        ${FILES} AND ($3::bigint = 0 OR u.id < $3) ORDER BY u.id DESC LIMIT $4`, [me.id, kinds, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'file', file: kindOf[String(r.grp)] || 'photo', handle: r.handle, name: r.name, url: /^https?:\/\/|^\//.test(r.cover) ? r.cover : '', about: r.about, at: r.at })));
    rows.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : BigInt(b.id) < BigInt(a.id) ? -1 : 0));
    const page = rows.slice(0, most);
    return { ok: true, tab: one ? one.key : onFiles ? 'files' : onCreds ? 'credentials' : made, tabs, total: tabs.reduce((s, t) => s + t.n, 0) - ownForms - (signs ? signs.own : 0) - (N(kept.n) || 0), rows: page, more: page.length && (rows.length > most || (mineToo && own.more)) ? page[page.length - 1].id : null };
  }
  const total = async me => { const d = await mine(me, { n: 1 }); return d.total; };

  // What Drive keeps by itself: the shortcut of `member` at an intent for one of the KEEPS apps, written once as that member
  // (keep), and voided by whoever takes it back (unkeep). Both run inside the caller's own change where one is given.
  async function keep(site, member, intentId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.type || !app || !k.kept.has(app.key)) return 0;
    const work = async run => {
      if ((await run(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_in = $3 AND num = $4 AND entity_out IS NULL AND intent_out IS NULL LIMIT 1`, [k.type, member, intentId, app.id])).length) return 0;
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $2, p_intent_in => $4, p_num => $5)`, [site.id, member, k.type, intentId, app.id]); return 1; };
    return run0 ? work(run0) : write(work);
  }
  async function unkeep(site, by, member, intentId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.type || !app) return 0;
    const work = async run => { const rows = await run(`SELECT id FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_in = $3 AND num = $4 AND entity_out IS NULL AND intent_out IS NULL`, [k.type, member, intentId, app.id]);
      for (const r of rows) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, by, VOID, r.id]); return rows.length; };
    return run0 ? work(run0) : write(work);
  }
  // which of these (intent, member) pairs are kept for an app, and since when: 'intent:member' → time
  async function keptAt(key, intentIds, members) {
    const k = await known(), app = k.byKey.get(keyOf(key)), out = new Map();
    if (!k.type || !app || !intentIds.length) return out;
    for (const r of await q(`SELECT l.intent_in, l.entity_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.num = $2 AND l.intent_in = ANY($3) AND ($4::bigint[] IS NULL OR l.entity_in = ANY($4)) AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [k.type, app.id, intentIds, members || null]))
      out.set(r.intent_in + ':' + r.entity_in, r.at);
    return out;
  }

  // Taking a shortcut out of a member's Drive voids their own link. The intent keeps its shortcut while anyone else's stands.
  async function remove(site, me, id) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const k = await known();
    if (!/^\d{1,18}$/.test(String(id || '')) || !k.type) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your {Drive}"));
    return write(async run => {
      const [l] = await run(`SELECT id, num FROM mench.links WHERE id = $1 AND type = $2 AND entity_in = $3 AND entity_out IS NULL AND intent_out IS NULL`, [N(id), k.type, me.id]);
      if (!l) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your {Drive}"));
      if (k.kept.has((k.byId.get(N(l.num)) || {}).key)) throw new Refuse(Sx('SayAFinishedAgreementStaysInYourDriveWhileYourS0kua', "A finished {agreement} stays in your {Drive} while your signature stands. Take the signature back in {Agreements}"));
      await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, l.id]);
      return { ok: true, chains: 1 };
    });
  }

  return { BORN, OPENS, KEEPS, known, opened, at, mine, total, remove, keep, unkeep, keptAt };
};
 module.exports.BORN = BORN; module.exports.OPENS = OPENS;
