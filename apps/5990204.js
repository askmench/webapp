// App 5990204 on mench.com: Drive (@Drive).
'use strict';
// Drive: a few other apps in one place, and the files uploaded to any of Mench's domains, which are entities on Mench. A member sees
// all of their files here, with all the sheets, documents and presentations they have. Each time an intent is opened as a sheet, a
// document or a presentation, that link is made and remembered, and whoever comes to the intent from then on finds it right below.
//
// On Mench, and nowhere else:
//   @Drive            the app. The apps it collects are the entities placed under it, in the order of those links: @sheet, @doc
//                     and @presentation today. Place another app that opens on an intent under it and Drive keeps that too,
//                     once this code can open it (OPENS).
//   @DriveShortcut    a list (listed.js): an intent a member opened with one of those apps stands on it for them. Its number is
//                     the app. One a member, an intent and an app, written the first time they open it and never again; taken
//                     back, it is removed, and opening the intent that way again writes a new one.
//   a file            is the entity Mench already writes for every photo, video and voice note (server.js, fileEntity),
//                     under @Image, @Video or @Audio. A member's files are the ones they sent: the entities they created there.
//   an agreement      is kept by itself: once a member has signed an intent that asks for a signature and gone through the whole
//                     tree after it, apps/7660434.js writes the same shortcut for them, its number @Agreements (KEEPS).
// Nothing is kept beside those links: what an intent shows under it, and what a member's Drive lists, is read from them.
// Who opened what stays hidden, as visits do; that an intent has been opened as a sheet, a document or a presentation is all a
// reader of the intent is shown.
const mench = require('../interactions'); const { may } = require('../rights');
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const { idsOf } = require('../born');
const { onList } = require('../listed');

const { INCLUDE, REMOVAL, MENTION, LISTED_INTENT: LISTED } = require('../ids');
const BORN = { app: 'Drive', list: 'DriveShortcut' };
const OPENS = ['forms', 'sheet', 'doc', 'presentation'];      // the apps this code can open on an intent, by the handles they were born with
// Forms: "a new type in Drive called forms, which are all the intents that reference start. They start a form ... it's
// where the form begins", and "a whole new app called Forms ... similar to Sheets, Documents, and Presentation. Those 4
// apps load a tree of intents that they represent, and they dynamically manage that tree." A form is an intent that references
// @Start: the tree it leads to is the form, each intent a step, what a step asks said by the intent itself, and which step
// comes next decided by what is picked. @Forms opens it; it is the first of Drive's apps. The apps Drive keeps without
// their being opened: an agreement is kept once it is whole, signed and gone through to its end, and apps/7660434.js
// writes that shortcut (keep) and takes it back (unkeep).
const KEEPS = ['Agreements'], COLLECTS = [...OPENS, ...KEEPS], keyOf = h => String(h).toLowerCase();
// Drive's folders are the followers of @Drive on Mench, in their order, each drawn with its own name and picture. Besides
// the apps, three: the entities a member made (@Entities), the intents they wrote (@Intents), and their files (@Uploads, born @media), My
// Data's kept files among them. A follower this code has no folder for is left out. [the handle a follower was born with, its
// folder]
const FOLDERS = [['users', 'entities'], ['posts', 'intents'], ['media', 'files'], ['Credentials', 'credentials'], ...COLLECTS.map(h => [h, keyOf(h)])];      // the member's credentials too
const N = Number;

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', FILE_KIND, TITLE, maySheet = async () => false, created = async () => ({ entities: 0, intents: 0, rows: [] }), data = async () => ({ n: 0, rows: [] }), credentials = async () => 0, agreements = async () => null, START = 0, said = async () => new Map(), log = () => {} }) => {      // data: the files of a member's imports that are kept (apps/7663199.js)      // START: the id of @Start, which an intent references to be a form
  const { Refuse } = pub;
  async function write(work) {                               // one change, under the writer lock
    return together(pool, work);
  }
  const IS_OPEN = OPEN.replace('$L', '$2');
  const kindOf = id => (Object.entries(FILE_KIND).find(([, x]) => N(x) === N(id)) || ['photo'])[0];      // of @Image, 'photo'

  // The app, its list and the apps Drive collects, as Mench has them now.
  const known = () => made('the entities of Drive', async () => {
    const at = await idsOf(q, [BORN.app, BORN.list, ...FOLDERS.map(f => f[0])]), app = N(at[BORN.app.toLowerCase()] || at[BORN.app]) || 0, list = N(at[BORN.list.toLowerCase()] || at[BORN.list]) || 0;
    const bornOf = new Map(COLLECTS.map(h => [N(at[h] || at[keyOf(h)]) || 0, keyOf(h)]).filter(x => x[0])), kept = new Set(KEEPS.map(keyOf));
    const folderOf = new Map(FOLDERS.map(([h, key]) => [N(at[h] || at[keyOf(h)]) || 0, key]).filter(x => x[0]));
    const rows = app ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: app, entity_type: INCLUDE, alone: true }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, listOrder.UNDER('l')) : [];
    const apps = rows.filter(r => bornOf.has(N(r.id))).map(r => ({ id: N(r.id), key: bornOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    // the folders, in the order of @Drive's followers: each once, with the name and picture Mench gives it
    const seenF = new Set(), folders = rows.filter(r => folderOf.has(N(r.id)) && !seenF.has(N(r.id)) && seenF.add(N(r.id))).map(r => ({ id: N(r.id), key: folderOf.get(N(r.id)), handle: r.handle, name: r.name, cover: r.cover }));
    const v = { app, list, apps, folders, kept, byId: new Map(apps.map(a => [a.id, a])), byKey: new Map(apps.map(a => [a.key, a])) };
    return v;
  });

  // the links that say a member opened an intent with an app, and one more of them
  const kept$ = (run, k, member, intent, app) => mench.links(run, { entity_type: LISTED, entity_out: k.list, entity_in: member, intent_in: intent, num: app, intent_out: mench.NONE }, 'l.id');
  const put = (run, site, k, member, intent, app) => mench.write(run, site.id, member, LISTED, { entity_in: member, entity_out: k.list, intent_in: intent, num: app });
  // A member opened an intent with one of Drive's apps: the link that remembers it, written once. Never in the way of the page:
  // an intent that is not theirs to open, an app Drive does not collect, a sheet that is not theirs to read, all write nothing.
  async function opened(site, me, tag, appKey) {
    if (!me || me.viaKey || me.viaLoop) return { ok: true, interactions: 0 };
    const k = await known(), app = k.byKey.get(String(appKey || '').toLowerCase());
    if (!k.list || !app || k.kept.has(app.key)) return { ok: true, interactions: 0 };      // (what Drive keeps by itself is never written by opening a page)
    const [p] = await q(`SELECT p.id, p.entity_creator AS creator, p.hashtag, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.active_intents p WHERE lower(p.hashtag) = lower($1)`, [String(tag || '').replace(/^#/, ''), LIMITS]);
    if (!p || (!p.open && !p.granted && N(p.creator) !== me.id && !may(me, 'MayOpenLimitedIntents'))) return { ok: true, interactions: 0 };
    if (app.key === 'sheet' && !(await maySheet(me, p))) return { ok: true, interactions: 0 };
    if (app.key === 'forms' && !(await isForm(p.id))) return { ok: true, interactions: 0 };      // only an intent that starts a form is kept as one
    const has = run => kept$(run, k, me.id, p.id, app.id);
    if ((await has(q)).length) return { ok: true, interactions: 0 };
    return write(async run => {
      if ((await has(run)).length) return { ok: true, interactions: 0 };
      await put(run, site, k, me.id, p.id, app.id);
      return { ok: true, interactions: 1 };
    });
  }

  // Is this intent a form? It is one where it references @Start.
  const FORM = a => `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = ${a}.id AND s.entity_in = ${N(START) || 0} AND s.entity_type = ${MENTION} AND s.entity_out IS NULL AND s.intent_out IS NULL)`;
  const isForm = async id => !!START && (await mench.intents(q, { id, if: FORM('p') }, '1')).length > 0;

  // What an intent shows under it: one shortcut for each app it has ever been opened with, by anyone, in Mench's order.
  // A sheet lists members and their answers, so its shortcut is shown only to who may open the sheet.
  async function at(me, p) {
    const k = await known();
    if (!k.list || !k.apps.length) return null;
    const rows = await mench.links(q, { entity_type: LISTED, entity_out: k.list, intent_in: p.id, intent_out: mench.NONE, by: 'l.num', given: { x: me ? me.id : 0 } }, 'l.num, count(*)::int AS n, bool_or(l.entity_in = :x) AS mine');
    const form = k.byKey.has('forms') && await isForm(p.id);      // a form shows that it is one to everyone, opened yet or not; no other intent is offered as a form
    if (!rows.length && !me && !form) return null;
    // a signed-in member is also offered the apps the intent has not been opened with yet (`on` false): opening one is what writes its shortcut
    const by = new Map(rows.map(r => [N(r.num), r])), sheet = !!me && k.byKey.has('sheet') && await maySheet(me, p);
    const out = k.apps.filter(a => a.key === 'forms' ? form : !k.kept.has(a.key) && (by.has(a.id) || !!me) && (a.key !== 'sheet' || sheet)).map(a => ({ key: a.key, handle: a.handle, name: a.name, cover: a.cover, on: a.key === 'forms' || by.has(a.id), mine: !!(by.get(a.id) || {}).mine }));
    return out.length ? out : null;
  }

  // A member's Drive: all they have on the interaction, newest first. Seven folders: the entities they made, the intents they wrote (most
  // were never opened with one of Drive's apps), the files they sent, the forms they wrote or opened, and the intents they opened
  // as a sheet, a document or a presentation. `tab` is entities, intents, files, one of Drive's apps (by the handle it was born with),
  // or nothing for everything. Ids on Mench grow with time, so a page ends at an id.
  async function mine(me, { tab = '', before = '', n = 30 } = {}) {
    const k = await known(), most = Math.min(Math.max(N(n) || 30, 1), 60), from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0;
    const kinds = Object.values(FILE_KIND), asked = String(tab || '').toLowerCase(), want = asked === 'data' ? 'files' : asked, one = k.byKey.get(want);      // My Data's files are in Files now (an old address still opens it)
    const made = want === 'entities' || want === 'intents' ? want : '', onFiles = want === 'files', onCreds = want === 'credentials', mineToo = made || (!one && !onFiles && !onCreds);
    const tabs = k.folders.map(f => ({ key: f.key, handle: f.handle, name: f.name, cover: f.cover, n: 0 })), set = (key, v) => { const t = tabs.find(x => x.key === key); if (t) t.n = v; };
    const own = await created(me, from, most, made).catch(() => ({ entities: 0, intents: 0, rows: [] }));      // their own entities and intents: counted always, listed in their folders and under everything
    set('entities', N(own.entities)); set('intents', N(own.intents));
    if (k.list) for (const r of await mench.links(q, { entity_type: LISTED, entity_out: k.list, entity_in: me.id, intent_in: mench.SOME, intent_out: mench.NONE, by: 'l.num' }, 'l.num, count(*)::int AS n')) {
      const a = k.byId.get(N(r.num)); if (a) set(a.key, r.n); }
    // The Forms folder: every form the member wrote, and every one they opened, whoever wrote it. A form they wrote is an
    // intent of theirs too, so it is counted once in the total.
    const formsApp = k.byKey.get('forms'), onForms = !!one && one.key === 'forms'; let ownForms = 0;
    const MYFORMS = formsApp && START ? `FROM mench.active_intents p WHERE ${FORM('p')} AND (p.entity_creator = $1 OR EXISTS (SELECT 1 FROM mench.active_links l WHERE ${onList('l', N(k.list))} AND l.entity_in = $1 AND l.intent_in = p.id AND l.num = ${formsApp.id} AND l.intent_out IS NULL))` : '';
    if (MYFORMS) { const [c] = await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE p.entity_creator = $1)::int AS own ${MYFORMS}`, [me.id]); set('forms', c.n); ownForms = c.own; }
    // The Agreements folder: every agreement of theirs, signed or not (apps/7660434.js, folder). One they wrote is an intent of
    // theirs too, so it is counted once in the total, as a form is.
    const agrees = k.byKey.get('agreements'), onAgrees = !!one && one.key === 'agreements', signs = agrees ? await agreements(me, { from: onAgrees ? from : 0, most: onAgrees ? most + 1 : 0 }).catch(() => null) : null;
    if (signs) set('agreements', signs.n);
    const FILES = `FROM mench.active_links f JOIN mench.active_entities u ON u.id = f.entity_out WHERE f.entity_in = ANY($2) AND f.entity_type = ${INCLUDE} AND f.intent_in IS NULL AND f.intent_out IS NULL AND u.entity_creator = $1`;
    const sent = N((await q(`SELECT count(DISTINCT u.id)::int AS n ${FILES}`, [me.id, kinds]))[0].n);
    // The files of what the member brought in from other AI services (apps/7663199.js): each import whose file is kept, sealed.
    // They are in Files with the rest. An import is an entity of theirs too, so it is counted once in the total.
    const kept = await data(me, onFiles ? from : 0, most + 1).catch(() => ({ n: 0, rows: [] }));
    set('files', sent + (N(kept.n) || 0));
    set('credentials', N(await credentials(me).catch(() => 0)) || 0);      // the vault's own list is what the folder shows (the page reads it from /api/vault)
    const rows = [];
    if (onFiles) rows.push(...kept.rows.map(r => ({ id: String(r.id), kind: 'data', handle: r.handle, name: r.name, provider: r.provider, url: r.url, bytes: r.bytes, at: r.at })));
    if (mineToo) rows.push(...own.rows.map(r => r.kind === 'entity' ? { id: r.id, kind: 'entity', handle: r.handle, name: r.name, cover: r.cover, at: r.at } : { id: r.id, kind: 'intent', hashtag: r.hashtag, title: r.line, at: r.at }));
    if (MYFORMS && onForms) rows.push(...(await q(`SELECT p.id, p.hashtag, ${TITLE('p.body', me)} AS title, (SELECT time FROM mench.interactions c WHERE c.id = p.id) AS at,
        (SELECT max(l.id) FROM mench.active_links l WHERE ${onList('l', N(k.list))} AND l.entity_in = $1 AND l.intent_in = p.id AND l.num = ${formsApp.id} AND l.intent_out IS NULL) AS cut
        ${MYFORMS} AND ($2::bigint = 0 OR p.id < $2) ORDER BY p.id DESC LIMIT $3`, [me.id, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'forms', app: { handle: formsApp.handle, name: formsApp.name, cover: formsApp.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at, cut: r.cut ? String(r.cut) : null })));      // cut: the member's own shortcut to it, if they opened it: that is what can be taken out
    if (onAgrees && signs) rows.push(...signs.rows.map(r => ({ ...r, kind: 'agreements', app: { handle: agrees.handle, name: agrees.name, cover: agrees.cover } })));
    if (k.list && !onFiles && !onCreds && !made && !onForms && !(onAgrees && signs)) rows.push(...(await mench.links(q, { with: { c: 'id', p: 'intent_in' }, entity_type: LISTED, entity_out: k.list, entity_in: me.id, intent_out: mench.NONE, num: k.apps.map(a => a.id), if: '(:from::bigint = 0 OR coalesce(c.replaces, l.id) < :from) AND (:x::bigint = 0 OR l.num = :x)', given: { from, x: one ? one.id : 0 } }, `l.id, coalesce(c.replaces, l.id) AS place, l.num, p.hashtag, ${TITLE('p.body', me)} AS title, c.time AS at`, '2 DESC', most + 1))
      .map(r => { const a = k.byId.get(N(r.num)); return { id: String(r.id), place: String(r.place), kind: a.key, app: { handle: a.handle, name: a.name, cover: a.cover }, hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at }; }));      // (place: one written again in place of an older link stands where that one stood)
    if (!one && !made && !onCreds) rows.push(...(await q(`SELECT DISTINCT ON (u.id) u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, f.entity_in AS grp, (SELECT time FROM mench.interactions c WHERE c.id = u.id) AS at
        ${FILES} AND ($3::bigint = 0 OR u.id < $3) ORDER BY u.id DESC LIMIT $4`, [me.id, kinds, from, most + 1]))
      .map(r => ({ id: String(r.id), kind: 'file', file: kindOf(r.grp), handle: r.handle, name: r.name, url: /^https?:\/\/|^\//.test(r.cover) ? r.cover : '', about: r.about, at: r.at })));
    const place = r => BigInt(r.place || r.id); rows.sort((a, b) => (place(b) > place(a) ? 1 : place(b) < place(a) ? -1 : 0));
    const page = rows.slice(0, most);
    // what is known of a file, in one line: by the facts it says itself by (apps/12524.facts.js), and of one that says none, the first line of its description
    const lines = await said(page.filter(r => r.kind === 'file').map(r => r.id)); for (const r of page) if (r.kind === 'file' && lines.get(r.id)) r.about = lines.get(r.id);
    return { ok: true, tab: one ? one.key : onFiles ? 'files' : onCreds ? 'credentials' : made, tabs, total: tabs.reduce((s, t) => s + t.n, 0) - ownForms - (signs ? signs.own : 0) - (N(kept.n) || 0), rows: page, more: page.length && (rows.length > most || (mineToo && own.more)) ? String(place(page[page.length - 1])) : null };
  }
  const total = async me => { const d = await mine(me, { n: 1 }); return d.total; };

  // What Drive keeps by itself: the shortcut of `member` at an intent for one of the KEEPS apps, written once as that member
  // (keep), and removed by whoever takes it back (unkeep). Both run inside the caller's own change where one is given.
  async function keep(site, member, intentId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.list || !app || !k.kept.has(app.key)) return 0;
    const work = async run => {
      if ((await kept$(run, k, member, intentId, app.id)).length) return 0;
      await put(run, site, k, member, intentId, app.id); return 1; };
    return run0 ? work(run0) : write(work);
  }
  async function unkeep(site, by, member, intentId, key, run0) {
    const k = await known(), app = k.byKey.get(keyOf(key));
    if (!k.list || !app) return 0;
    const work = async run => { const rows = await kept$(run, k, member, intentId, app.id);
      for (const r of rows) await mench.takeBack(run, site.id, by, r.id); return rows.length; };
    return run0 ? work(run0) : write(work);
  }
  // which of these (intent, member) pairs are kept for an app, and since when: 'intent:member' → time
  async function keptAt(key, intentIds, members) {
    const k = await known(), app = k.byKey.get(keyOf(key)), out = new Map();
    if (!k.list || !app || !intentIds.length) return out;
    for (const r of await mench.links(q, { entity_type: LISTED, entity_out: k.list, num: app.id, intent_in: intentIds, intent_out: mench.NONE, if: '(:x::bigint[] IS NULL OR l.entity_in = ANY(:x))', given: { x: members || null } }, 'l.intent_in, l.entity_in, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS at', 'l.id'))
      out.set(r.intent_in + ':' + r.entity_in, r.at);
    return out;
  }

  // Taking a shortcut out of a member's Drive takes back their own link. The intent keeps its shortcut while anyone else's stands.
  async function remove(site, me, id) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const k = await known();
    if (!/^\d{1,18}$/.test(String(id || '')) || !k.list) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your {Drive}"));
    return write(async run => {
      const [l] = await mench.links(run, { id: N(id), entity_type: LISTED, entity_out: k.list, entity_in: me.id, intent_out: mench.NONE }, 'l.id, l.num');
      if (!l) throw new Refuse(Sx('SayThatIsNotInYourDrive1287', "That is not in your {Drive}"));
      if (k.kept.has((k.byId.get(N(l.num)) || {}).key)) throw new Refuse(Sx('SayAFinishedAgreementStaysInYourDriveWhileYourS0kua', "A finished {agreement} stays in your {Drive} while your signature stands. Take the signature back in {Agreements}"));
      await mench.takeBack(run, site.id, me.id, l.id);
      return { ok: true, interactions: 1 };
    });
  }

  return { BORN, OPENS, KEEPS, known, opened, at, mine, total, remove, keep, unkeep, keptAt };
};
 module.exports.BORN = BORN; module.exports.OPENS = OPENS;
