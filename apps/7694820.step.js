// App 7694820 on mench.com: Knowledge (@Knowledge), the documents of a repository or of a folder, kept in step with it.
// What Mench is, in full: https://mench.com/about
//
// A repository a connection brought in is an entity. Its documents become intents that reference it: its context, as anything written
// about an entity is. Nothing of it is kept anywhere else:
//
//   the repository's intent   its member's: a document as any other (apps/7694820.js). It references the entity it was added to, the
//                           repository, and @Knowledge with @KnowledgeFolder, a mark and its name (one folder of it: `<name>/<folder>/`), and leads
//                           to an intent for each document
//   a document's intent       written as the connection it came through: its title and its path, the repository, @KnowledgeDocument, a mark and the path, and
//                           its words, or the parts it leads to where one intent does not hold them
//   a mark                  of a document, the first 16 letters of its fingerprint where it is kept, so what has not changed is not
//                           asked for; of the repository's intent, the fingerprint of every path with its mark, and only zeros until
//                           all of it was read
//
// A folder of a Drive is the same: what is said of a repository here holds for it.
//
// Once a minute (the job @JobKnowledge) one request asks whether the repository moved. Where it did, the documents that changed are
// read and written again in place, each part that says what it said left as it stands; a new one comes in, and one that is gone is
// taken off. A reading that a deploy cut off is gone on with the same way: what is missing is what is read. No model is asked anything.
//
// What a connector gives for this is its adapter's `documents` (apps/3303.js for GitHub, apps/20144.folder.js for Google Drive):
//   kind                         the kind of its things that hold documents
//   whole                        such a thing has no branches, and its name is one word of a path (a repository's is two: whose it is, and what it is called)
//   every()                      how long after a look the next one is, where that is more than a minute
//   at(client, thing)            where the thing stands now, in as few requests as it takes. thing: { full, branch }, as Mench holds them of it
//   list(client, thing, at)      every document in it: { files: [{ path, mark, size, … }], cut }
//   read(client, thing, file)    the words of one, or null where it is not text
'use strict';
const mench = require('../interactions');
const crypto = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { idsOf } = require('../born');
const lib = require('./7663199.browser.js');
const { inert, oneLine } = require('./7663199');               // a text made safe to stand in an intent: no sign in it references anything

const { NEXT, REMOVAL, INCLUDE, MENTION } = require('../ids');
const N = Number;
const MOST = require('../numbers')({ files: 'FilesFollowedOfARepository', each: 'CharactersInAPartOfAFile', parts: 'PartsOfAFile', few: 'CharactersTooFewForAPart',
  intents: 'PartsWrittenInOneGo', folders: 'FoldersOffered', name: 'CharactersInTheTitleOfAPart', sweep: 'LeftoversTakenAwayAtOnce' }), NONE = '0'.repeat(16);
const FIELDS = { full: 'PMSTitle', branch: 'PMSBranch', seen: 'PMSVisibility' };      // what Mench holds of a repository, by the handles its fields were born with

/* ---------- what needs no database ---------- */
// What an intent's reference to the app says it is, each an entity (named.js): f a file and w a web page its member added (7694820.js), r a repository's intent, g a document of one
const SOURCE = require('../named')({ f: 'KnowledgeFile', w: 'KnowledgePage', r: 'KnowledgeFolder', g: 'KnowledgeDocument' }, { marks: true });
// The value of that reference: which it is, its mark, and its path or its name; and the same read back. A path is told apart by every sign in it
const valueOf = (mark, name, kind = 'g') => SOURCE.say(kind, mark, String(name).replace(/[%@#\s]/g, c => encodeURIComponent(c).padStart(2, '%')));
const valueRead = v => { const s = String(v || '').trim(), m = ['g', 'r'].includes(SOURCE.of(s)) && /^\S+ ([0-9a-f]{16}) (\S+)$/.exec(s); if (!m) return null; try { return { mark: m[1], name: decodeURIComponent(m[2].replace(/%(?![0-9A-F]{2})/gi, '%25')) }; } catch (e) { return { mark: m[1], name: m[2] }; } };
// the fingerprint of a set of documents: another path or another mark makes another
const markOf = files => crypto.createHash('sha256').update(files.map(f => f.path + ' ' + f.mark).sort().join('\n')).digest('hex').slice(0, 16);
// a heading as a name: without the marks of its writing
const bare = t => oneLine(String(t).replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[*`~]+/g, ''), MOST.name);
/* A document's words as its parts, cut at its headings: a part says one thing, and a change to one section rewrites that part alone.
   Short sections that follow one another stand in one part, and one longer than a part holds is cut where a paragraph ends.
   { title, parts: [{ title, text }] }: the document's own title ('' where it has none), and each part's heading */
function partsOf(text) {
  const lines = lib.tidy(text).split('\n'), secs = [{ level: 0, title: '', lines: [] }]; let fence = '', title = '';
  lines.forEach((l, i) => {
    const f = /^\s{0,3}(```|~~~)/.exec(l); if (f && (!fence || f[1] === fence)) fence = fence ? '' : f[1];
    const next = lines[i + 1] || '', under = !fence && !f && l.trim() && l.length < 120 && !(lines[i - 1] || '').trim() ? /^(={3,}|-{3,})\s*$/.exec(next) : null;      // a title with a line drawn under it
    const h = fence || f ? null : /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(l) || (under ? [l, under[1][0] === '=' ? '#' : '##', l] : null);
    if (!h) return secs[secs.length - 1].lines.push(l);
    const t = bare(h[2]); if (!title) title = t;
    secs.push({ level: h[1].length, title: t, lines: [l] });
  });
  const out = [];
  for (const s of secs) {
    const t = lib.tidy(s.lines.join('\n')), last = out[out.length - 1]; if (!t) continue;
    // it joins the part before it where both fit in one, and it stands under what that part says or that part says little yet
    if (last && last.text.length + t.length + 2 <= MOST.each && (s.level > last.level || last.text.length < MOST.few)) { if (last.text.length < MOST.few) last.level = Math.max(last.level, s.level); last.text += '\n\n' + t; if (!last.title) last.title = s.title; continue; }
    lib.pieces(t, MOST.each).forEach((x, i) => out.push({ level: s.level, title: s.title ? s.title + (i ? ', ' + (i + 1) : '') : '', text: x }));
  }
  return { title, parts: out.slice(0, MOST.parts).map(p => ({ title: p.title, text: p.text })), over: Math.max(0, out.length - MOST.parts) };
}
// which documents of a repository are meant: all of them (''), those at its top ('./'), or those in one folder ('docs/')
const inFolder = (path, under) => !under || (under === './' ? !path.includes('/') : path.startsWith(under));
const underOf = typed => { const s = String(typed || '').trim().replace(/^\/+/, ''); return s === '' || s === './' ? s : /^[^\s/][^\n]{0,120}\/$/.test(s) && !/(^|\/)\.\.?\//.test(s) ? s : null; };
// what can be chosen: all of it, and each folder; of one that holds more than is kept in step, the folders in it as well
const foldersOf = files => { const by = new Map(), put = (under, f) => { const d = by.get(under) || { under, n: 0, size: 0 }; d.n++; d.size += N(f.size) || 0; by.set(under, d); };
  for (const f of files) { put('', f); put(f.path.includes('/') ? f.path.split('/')[0] + '/' : './', f); }
  for (let full = [...by.keys()].filter(u => u && by.get(u).n > MOST.files), deep = 0; full.length && deep < 4; deep++) { const next = new Set(); for (const f of files) { const u = full.find(x => f.path.startsWith(x)), rest = u ? f.path.slice(u.length) : ''; if (rest.includes('/')) { const d = u + rest.split('/')[0] + '/'; put(d, f); next.add(d); } } full = [...next].filter(u => by.get(u).n > MOST.files); }
  const [all, ...rest] = [...by.values()]; return rest.length > 1 ? [all, ...rest.sort((a, b) => b.n - a.n || (a.under < b.under ? -1 : 1)).slice(0, MOST.folders)] : [all || { under: '', n: 0, size: 0 }]; };
// an intent as it is written: its title, its limit right under it (before a block of code can open), what it references, what it leads to, its words
const intentText = ({ title, only = 0, refs = [], leads = [], words = '' }) => [inert(oneLine(title, 180)).replace(/^[\s`~]+/, '') || '-', ...(only ? [';@' + N(only)] : []), ...refs, ...leads.map(id => '#' + N(id)), '', inert(words).replace(/^\n+|\s+$/g, '')].join('\n').trim();
// an intent's words without the lines that only reference: what is compared to know whether it says something else (a language Mench adds is such a line)
const saying = body => String(body || '').replace(/\r/g, '').split('\n').filter(l => !/^[;:,.]?[@#]\d+(\s.*)?$/.test(l.trim())).join('\n').replace(/\n{2,}/g, '\n').trim();

module.exports = ({ q, pub, write, known, pms, claims = null, LIMITS = [], log = () => {}, now = Date.now }) => {
  const { Say } = pub, stand = new Map();                    // how each repository's intent stands while the server runs: { n, of } as it is read, at, why, next
  const append = (run, site, by, ids) => mench.takeBack(run, site.id, by, ids);
  // The connections of a member's own that hold documents, and what each brought in: [{ id, handle, full, branch, open, conn: { id, handle, name, service }, D }]
  async function things(me) {
    const conns = (await pms().overview(me).catch(() => [])).filter(c => c.own && c.ready && c.adapter && c.adapter.documents && ['read', 'write'].includes(c.kinds.get(c.adapter.documents.kind))); if (!conns.length) return [];
    const at = await idsOf(q, [...Object.values(FIELDS), ...new Set(conns.map(c => c.adapter.documents.kind))]), of = b => N(at[b.toLowerCase()]) || 0, out = [];
    const field = f => `(SELECT l.value FROM mench.active_links l WHERE l.entity_in = ${of(FIELDS[f])} AND l.entity_out = t.id AND l.entity_creator = k.entity_creator AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id + 0 DESC LIMIT 1) AS ${f}`;
    for (const c of conns) for (const r of await q(`SELECT t.id, t.handle, ${Object.keys(FIELDS).map(field).join(', ')} FROM mench.active_links k JOIN mench.active_entities t ON t.id = k.entity_out
      WHERE k.entity_in = $1 AND k.entity_creator = $2 AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL ORDER BY k.id LIMIT 500`, [of(c.adapter.documents.kind), c.id]))
      if (r.full && (r.branch || c.adapter.documents.whole)) out.push({ id: N(r.id), handle: r.handle, full: r.full, branch: r.branch, open: r.seen === 'Public', conn: { id: c.id, handle: c.handle, name: c.name, service: c.service }, D: c.adapter.documents });
    return out;
  }
  // The intents that stand for a repository, all of them or one member's: [{ id, hashtag, title, creator, only, mark, name, thing, since }]
  async function roots(k, { me = null, id = 0 } = {}, run = q) {
    const rows = await mench.links(run, { with: { p: 'intent_in' }, entity_in: k.app, entity_out: mench.NONE, intent_out: mench.NONE, if: `${SOURCE.at('l.value', 'r')} AND (:x::bigint IS NULL OR p.entity_creator = :x) AND (:x2::bigint IS NULL OR p.id = :x2)`, given: { x: me ? me.id : null, x2: id || null, limits: LIMITS, app: k.app } }, `p.id, p.hashtag, split_part(p.body, E'\\n', 1) AS title, p.entity_creator AS creator, l.value, (SELECT c.time FROM mench.interactions c WHERE c.id = p.version) AS since, (SELECT x.entity_in FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]) AND x.entity_in IS NOT NULL AND x.intent_out IS NULL ORDER BY x.id LIMIT 1) AS only, (SELECT array_agg(x.entity_in) FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in IS NOT NULL AND x.entity_out IS NULL AND x.intent_out IS NULL) AS refs, (SELECT x.entity_in FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ${MENTION} AND x.entity_in <> :app AND x.entity_out IS NULL AND x.intent_out IS NULL AND coalesce(x.value, '') = '' ORDER BY x.id LIMIT 1) AS about`, 'p.id');
    return rows.map(r => { const v = valueRead(r.value); return v && { id: N(r.id), hashtag: r.hashtag, title: String(r.title || '').replace(/\u2060/g, ''), creator: N(r.creator), only: N(r.only) || 0, mark: v.mark, name: v.name, refs: (r.refs || []).map(N), about: N(r.about) || 0, since: r.since }; }).filter(Boolean);
  }
  // what one leads to: each document's intent by its path, { id, mark, creator }
  const held = async (k, root, run = q) => new Map((await run(`SELECT b.id, b.entity_creator AS creator, s.value FROM mench.active_links n JOIN mench.active_intents b ON b.id = n.intent_out JOIN mench.active_links s ON s.intent_in = b.id AND s.entity_in = $2 AND ${SOURCE.at('s.value', 'g')} AND s.entity_out IS NULL AND s.intent_out IS NULL
    WHERE n.intent_in = $1 AND n.entity_type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL`, [root.id, k.app])).map(r => { const v = valueRead(r.value); return v && [v.name, { id: N(r.id), mark: v.mark, creator: N(r.creator) }]; }).filter(Boolean));
  const leadsOf = (run, ids) => mench.links(run, { with: { p: 'intent_out' }, intent_in: ids, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'DISTINCT ON (p.id) p.id, p.body, p.entity_creator AS creator, p.version, l.num', 'p.id');
  // Documents taken off Mench, each with its parts: every link of theirs and then their words are taken back, as the connection that wrote them
  async function drop(run, site, list) {
    let gone = 0;
    for (const by of new Set(list.map(x => x.creator))) {
      const ids = list.filter(x => x.creator === by).map(x => x.id), all = [...new Set([...ids, ...(await leadsOf(run, ids)).filter(p => N(p.creator) === by).map(p => N(p.id))])];
      await append(run, site, by, (await mench.links(run, { if: '(intent_in = ANY(:all::bigint[]) OR intent_out = ANY(:all::bigint[]))', given: { all } }, 'id')).map(r => N(r.id)));
      await append(run, site, by, (await mench.intents(run, { id: all, body: mench.SOME }, 'version')).map(r => N(r.version))); gone += ids.length;
    }
    return gone;
  }
  // One document written, or written again in place. f: { path, mark, title, parts }; old: its intent as it stands. Gives its id and how many intents that took
  async function writeOne(run, site, k, root, t, f, old) {
    const me = { id: t.conn.id, admin: false }, had = old ? (await leadsOf(run, [old.id])).filter(p => N(p.creator) === t.conn.id).sort((a, b) => N(a.num) - N(b.num) || N(a.id) - N(b.id)) : [], free = new Map(had.map(p => [N(p.id), p])), leads = []; let wrote = 0;
    const put = async (text, edit, tag) => { const res = await pub.writeOne(run, { site: { id: N(site.id) }, me, text, edit, hashtag: edit || root.only ? undefined : await pub.freeTag(run, tag) });
      if (root.only && !res.limited) throw new Error('A document was not limited to those it is for'); wrote++; return N(res.id); };      // never written in the open by mistake: the whole change is taken back
    const tag = (t.full.split('/').pop() + ' ' + f.path.replace(/\.[a-z]+$/i, '')).split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 44) || 'Document';
    const many = f.parts.length > 1, texts = many ? f.parts.map(p => intentText({ title: (p.title || f.title) + ' (' + f.path + ')', only: root.only, words: p.text })) : [];
    const same = texts.map(x => { const hit = [...free.values()].find(p => saying(p.body) === saying(x)); if (hit) free.delete(N(hit.id)); return hit ? N(hit.id) : 0; });      // a part that says what it said is left as it stands, wherever it stands now
    for (let i = 0; i < texts.length; i++) { if (same[i]) { leads.push(same[i]); continue; } const [next] = free.keys(); if (next) free.delete(next); leads.push(await put(texts[i], next, tag + (i + 1))); }
    const id = await put(intentText({ title: f.title + ' (' + f.path + ')', only: root.only, refs: ['@' + t.id, '@' + k.app + ' ' + valueOf(f.mark, f.path)], leads, words: many ? '' : (f.parts[0] || { text: '' }).text }), old ? old.id : undefined, tag);
    if (free.size) await drop(run, site, [...free.keys()].map(x => ({ id: x, creator: t.conn.id })));
    return { id, wrote };
  }
  // the repository's intent as it stands from now on. Its title is its member's to change, and is kept
  const writeRoot = (run, site, k, root, t, mark, leads, n) => pub.writeOne(run, { site: { id: N(site.id) }, me: { id: root.creator, admin: false }, edit: root.id || undefined, text: intentText({ title: root.title, only: root.only, refs: [...(root.about && root.about !== t.id ? ['@' + root.about] : []), '@' + t.id, '@' + k.app + ' ' + valueOf(mark, root.name, 'r')], leads,
    words: Sx('SayDocumentsOfFromAndKeptInStepWithIt9aia', "{} documents of {}, from {} and kept in step with it.", n, t.full, t.conn.service) }) }).then(res => { if (root.only && !res.limited) throw new Error('A repository was not limited to those it is for'); return res; });

  /* Read what changed since the last look, and write it. `t`: the repository as things() says it. { same } where nothing did, else { read, gone, n } */
  async function step(site, k, root, t) {
    const under = root.name.slice(t.full.length + 1), client = await pms().clientFor(t.conn.id), at = await t.D.at(client, t), was = stand.get(root.id) || {};
    if (was.head === at && root.mark !== NONE) return { same: true, head: at };
    const all = await t.D.list(client, t, at), want = all.files.filter(f => inFolder(f.path, under)).sort((a, b) => (a.path < b.path ? -1 : 1)).slice(0, MOST.files), mark = markOf(want);
    if (mark === root.mark) return { same: true, head: at };
    let have = await held(k, root); const todo = want.filter(f => (have.get(f.path) || {}).mark !== f.mark), paths = new Set(want.map(f => f.path)), gone = [...have].filter(([p]) => !paths.has(p)); let read = 0;
    const saw = left => stand.set(root.id, { ...(stand.get(root.id) || {}), n: want.length - left, of: want.length }), order = () => want.filter(f => have.has(f.path)).map(f => have.get(f.path).id);
    const still = async run => { const [r] = await roots(k, { id: root.id }, run); if (!r) throw new Say(Sx('SayThatIsNotADocumentYouAddedHere', "That is not a document you added here")); root.title = r.title; };      // removed meanwhile: nothing more is written for it
    saw(todo.length);
    while (todo.length) {
      const some = []; let intents = 0;                        // asked for before Mench is held for writing
      while (todo.length && intents < MOST.intents) { const f = todo.shift(), words = await t.D.read(client, t, f), cut = partsOf(words || ''); intents += cut.parts.length + 1;
        if (cut.parts.length) some.push({ ...f, title: cut.title || oneLine(f.path.split('/').pop().replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' '), MOST.name), parts: cut.parts }); }
      await write(async run => { await still(run); const next = new Map(have); for (const f of some) next.set(f.path, { id: (await writeOne(run, site, k, root, t, f, have.get(f.path))).id, mark: f.mark, creator: t.conn.id });
        const was = have; have = next; try { await writeRoot(run, site, k, root, t, todo.length || gone.length ? NONE : mark, order(), want.length); } catch (e) { have = was; throw e; } });
      read += some.length; saw(todo.length);
    }
    if (gone.length || !read) await write(async run => { await still(run); await writeRoot(run, site, k, root, t, mark, order(), order().length); await drop(run, site, gone.map(([, x]) => x)); });
    return { head: at, read, gone: gone.length, n: want.length };
  }
  // One repository's intent looked at, by one server at a time. What went wrong is said on the page, and tried again later and later
  async function look(site, k, root, mine = null) {
    const s = stand.get(root.id) || {}, key = 'knowledge:' + root.id, tell = more => stand.set(root.id, { ...(stand.get(root.id) || {}), n: 0, of: 0, ...more });
    if (claims && !(await claims.take(key).catch(() => false))) return null;
    try {
      const list = mine || await things({ id: root.creator }), t = list.find(x => root.refs.includes(x.id));
      if (!t) { tell({ at: now(), why: Sx('SayItsConnectionIsGoneOrMayNoLongerReadItItIsKe21wz', "Its {connection} is gone, or may no longer read it: it is kept as it stands"), next: now() + 3600000, fails: 0 }); return null; }
      if (!(root.name + '/').startsWith(t.full + '/')) { const under = root.name.split('/').slice(t.D.whole ? 1 : 2).join('/'); root = { ...root, name: t.full + (under ? '/' + under : ''), mark: NONE }; }      // the repository goes by another name now: its intent says that one
      const did = await step(site, k, root, t);
      tell({ at: now(), why: '', head: did.head, next: now() + Math.max(55000, (t.D.every ? t.D.every() : 0) - 5000), fails: 0 }); if (!did.same) log('what is kept in step was read: ' + did.read + ' documents written, ' + did.gone + ' taken off, ' + did.n + ' in all');
      return did;
    } catch (e) {
      const fails = (s.fails || 0) + 1; tell({ at: now(), why: e instanceof Say || e.kind ? e.message : Sx('SayItCouldNotBeRead', "It could not be read"), next: now() + Math.min(60, 5 * fails * fails) * 60000, fails });
      log('what is kept in step could not be read (' + (e.kind || (e instanceof Say ? 'said' : String(e && e.message).slice(0, 160))) + '), to be tried again'); return null;
    } finally { if (claims) await claims.free(key).catch(() => {}); }
  }
  // Every repository somebody added, looked at in its turn: the work of @JobKnowledge. What it did in words, '' where nothing changed
  async function follow(site) {
    const k = await known(); if (!k.app || !pms()) return ''; let read = 0, gone = 0;
    for (const r of await roots(k)) { if ((stand.get(r.id) || {}).next > now()) continue; const did = await look(site, k, r); if (did && !did.same) { read += did.read; gone += did.gone; } }
    gone += await sweep(site, k);
    return read || gone ? [read ? (read === 1 ? Sx('Say1DocumentReadAgain9vol', "1 document read again") : Sx('SayDocumentsReadAgain58oa', "{} documents read again", read)) : '', gone ? Sx('SayTakenOff7aas', "{} taken off", gone) : ''].filter(Boolean).join(', ') : '';
  }
  // Documents nothing leads to any more are taken off, some at a time so nobody waits long to write: the intent they stood under was removed
  async function sweep(site, k) {
    let gone = 0; if (claims && !(await claims.take('knowledge:sweep').catch(() => false))) return 0;
    try { for (let turn = 0; turn < 100; turn++) { const left = (await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.app, entity_out: mench.NONE, intent_out: mench.NONE, if: `${SOURCE.at('l.value', 'g')} AND NOT EXISTS (SELECT 1 FROM mench.active_links n WHERE n.intent_out = p.id AND n.entity_type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL)` }, 'p.id, p.entity_creator AS creator', '', MOST.sweep)).map(r => ({ id: N(r.id), creator: N(r.creator) }));
      if (!left.length) break; gone += await write(run => drop(run, site, left)); } return gone; } finally { if (claims) await claims.free('knowledge:sweep').catch(() => {}); }
  }
  // What a repository holds, before anything is written: { name, open, folders: [{ under, n, size }] }
  async function holds(me, handle) {
    const t = (await things(me)).find(x => x.handle.toLowerCase() === String(handle || '').replace(/^@/, '').toLowerCase()); if (!t) throw new Say(Sx('SayThatIsNotARepositoryOrAFolderOfAConnectionOf7uxs', "That is not {a repository} or a folder of {a connection} of yours"));
    const client = await pms().clientFor(t.conn.id), got = await t.D.list(client, t, await t.D.at(client, t)); if (!got.files.length) throw new Say(Sx('SayHoldsNoDocumentsThisReads1ymw', "{} holds no documents this reads", t.full));
    return { t, name: t.full, whole: !!t.D.whole, open: t.open, service: t.conn.service, folders: foldersOf(got.files), cut: got.cut, files: got.files };
  }
  // Added: its intent is written, and what it leads to follows by itself. only: the member or the space it is kept to, 0 for everyone; about: the entity it is added to
  async function add(site, me, body, only, about = 0) {
    const k = await known(), under = underOf(body.under); if (under === null) throw new Say(Sx('SayThatIsNotAFolderOfIt', "That is not a folder of it"));
    const h = await holds(me, body.repository), t = h.t, files = h.files.filter(f => inFolder(f.path, under)), name = t.full + (under ? '/' + under : '');
    if (!files.length) throw new Say(Sx('SayHoldsNoDocumentsThisReads1ymw', "{} holds no documents this reads", name));
    if (files.length > MOST.files) throw new Say(Sx('SayHoldsDocumentsAndAtTheMostAreKeptInStepChoos5fz8', "{} holds {} documents, and {} at the most are kept in step: choose one of its folders", name, files.length, MOST.files));
    const root = { id: 0, title: under === './' ? Sx('SayTheDocumentsAtItsTop6rcy', "{}, the documents at its top", t.full) : name.replace(/\/$/, ''), creator: me.id, only, about, name, mark: NONE, refs: [t.id] };
    const res = await write(async run => { if ((await roots(k, { me }, run)).some(r => r.name === name)) throw new Say(Sx('SayIsInYourKnowledgeAlready7f8n', "{} is in your knowledge already", name)); return writeRoot(run, site, k, root, t, NONE, [], files.length); });
    look(site, k, { ...root, id: N(res.id) }).catch(e => log('what is kept in step was not read: ' + e.message)); stand.set(N(res.id), { n: 0, of: files.length });
    return { ok: true, intent: res.hashtag, files: files.length };
  }
  // removed: its intent first, so nothing of it is told from then on, and then what it led to
  const remove = async (site, k, root) => { const n = await write(async run => { const links = (await mench.links(run, { if: '(intent_in = :root OR intent_out = :root)', given: { root: root.id } }, 'id')).map(r => N(r.id)), [p] = await mench.intents(run, { id: root.id }, 'version');
    await append(run, site, root.creator, links); if (p) await append(run, site, root.creator, [N(p.version)]); stand.delete(root.id); return links.length + 1; }); sweep(site, k).catch(e => log('what it led to is taken off at the next look: ' + String(e && e.message).slice(0, 160))); return n; };
  // how a repository's intent stands, for its page: its documents, their parts and size, and when it was last looked at and last changed
  async function said(root) {
    const [c] = await q(`WITH f AS (SELECT n.intent_out AS id FROM mench.active_links n WHERE n.intent_in = $1 AND n.entity_type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL), p AS (SELECT n.intent_out AS id FROM f JOIN mench.active_links n ON n.intent_in = f.id AND n.entity_type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL)
      SELECT (SELECT count(*)::int FROM f) AS files, (SELECT count(*)::int FROM p) + (SELECT count(*)::int FROM f WHERE NOT EXISTS (SELECT 1 FROM mench.active_links n WHERE n.intent_in = f.id AND n.entity_type = ${NEXT} AND n.entity_in IS NULL AND n.entity_out IS NULL)) AS parts,
        (SELECT coalesce(sum(length(b.body)), 0)::int FROM mench.active_intents b WHERE b.id IN (SELECT id FROM f UNION SELECT id FROM p)) AS chars`, [root.id]), s = stand.get(root.id) || {};
    return { files: c.files, parts: c.parts, chars: c.chars, step: { reading: s.of ? { n: s.n, of: s.of } : root.mark === NONE ? { n: c.files, of: 0 } : null, looked: s.at || 0, why: s.why || '', changed: root.since ? new Date(root.since).getTime() : 0 } };
  }
  return { things, roots, holds, add, look, follow, remove, said, stand };
};
Object.assign(module.exports, { MOST, NONE, SOURCE, valueOf, valueRead, markOf, partsOf, inFolder, underOf, foldersOf, intentText, saying });
