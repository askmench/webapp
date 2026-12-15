// App 7663199 on mench.com: My Data (@MyData), as it was named on 15 December 2026. Until then this file was mydata.js.
'use strict';
// My Data (Shervin, 13 December 2026, 4:29 pm): "This app allows for any user to import data from any other model
// company, such as Claude or ChatGPT, into MENCH. It would also allow them to export all their MENCH data in that same
// format into another LLM company ... It would look at my current connections and see which agents I've already
// connected. It would prioritize those ... step-by-step instructions in each, and once I do that, I can easily upload the
// files there. It would not only store the files and make it accessible through the drive, but it would also use that
// file to generate a lot of posts and users as needed (to translate that to the MENCH protocol), so I can use that
// context on MENCH across different models moving forward."
//
// What a service exports is read in the member's own browser (apps/7663199.browser.js) and sent here a few conversations at a time.
// On the ledger, and nowhere else:
//   @MyData        the app
//   @DataImports   the list of imports. An import is a user its member makes, placed here; the value of that link is the
//                  service it came from and a fingerprint of the file, so the same file given again is the same import
//   @DataFiles     the list of the imports whose file is kept: the value of that link is the file's address in the site's
//                  file store, where it lies sealed and opens for its member alone. Its number is the file's size
//   a conversation a post of its member's that references the import with a mark, and leads to its messages in their
//                  order. The mark is "c:", a fingerprint that says which conversation of the service it is (the
//                  service's own id is not written), and the second it began at the service. Each message is a post:
//                  what the member said written by the member, what the service answered written in the name of its AI
//                  app. The post itself does not reference the AI app: it asks nothing of it, and nothing on the ledger
//                  that looks for what a member asked an agent takes it for that
//   a document     of a project: the same, its parts written by the member; one the member means AIs to draw on also
//                  references @AIKnowledge, which is how the harness finds it (brief.js)
//   memory         what a service remembered of its member, a thing a post, each referencing @AIMemory; and what the
//                  member told it to do, each referencing @AIInstructions: told to the AI that answers them from then on
// Every one of those posts is limited to its member (;@ naming themselves): nobody else opens it on any site of the
// ledger. Nothing is encrypted on the ledger, so whoever runs its database can read it, as with every post; and the
// ledger never deletes, so taking an import back voids its posts and leaves the chains that wrote them.
//
// No AI is asked anything here. A post that is brought in is written by the ledger's own writer (publish.js, writeOne)
// and never handed to ai.wake: an import costs its member nothing.
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const crypto = require('crypto');
const { idsOf } = require('../born');
const sitekey = require('../sitekey');

const N = Number, INCLUDE = 4230, VOID = 44395, USER = 12274, NEXT = 4228, ANY = 27984, WJ = '⁠';
const BORN = { app: 'MyData', imports: 'DataImports', files: 'DataFiles' };
const SPEC = { users: [
  { handle: BORN.app, name: 'My Data', cover: 'far fa-database',
    bio: 'Bring your conversations, memory and project documents in from ChatGPT, Claude, Gemini, Grok and other AI services, and take what you have on Mench out in a shape they read. What you bring in is written as posts only you can open, and the file is kept in your Drive.',
    under: [['apps'], ['InputsNothing'], ['RequireMemberApps']] },
  { handle: BORN.imports, name: 'Data Imports', cover: 'far fa-file-import',
    bio: 'What members brought in from other AI services with My Data. Each import is a user of its own placed here, made by its member; every post it wrote references it and is limited to that member.',
    under: [[BORN.app, 1]] },
  { handle: BORN.files, name: 'Data Files', cover: 'far fa-file-zipper',
    bio: 'The imports whose file is kept. The file lies sealed in the site\'s file store and opens only for the member who sent it; the value of the link is its address there.',
    under: [[BORN.app, 2]] }] };
// The services My Data knows, each by the handle its AI app was born with. `reads`: what of its file is brought in.
// 'other' is any service with no AI app here: what it remembered can be pasted, and nothing of it is written in a name.
const PROVIDERS = [
  { key: 'chatgpt', born: 'chatgpt', reads: ['chats', 'memory', 'instructions'] },
  { key: 'claude', born: 'claude', reads: ['chats', 'memory', 'docs'] },
  { key: 'gemini', born: 'gemini1', reads: ['chats'] },
  { key: 'grok', born: 'grok', reads: ['chats'] },
  { key: 'muse', born: 'muse', reads: [] },
  { key: 'other', born: '', reads: [] }];
const KINDS = { chat: 'c', doc: 'd', memory: 'm', instructions: 'i' };
// How much: the posts one post leads to, the conversations of one request, the characters of one message, a day's posts
// for a member, for an account in its first days and for an administrator, a member's imports, and the posts one step of
// taking an import back voids.
const MOST = { turns: 480, items: 40, piece: 14000, post: 19000, title: 140, ids: 2000, day: { member: 5000, fresh: 500, admin: 100000 }, imports: 300, step: 120, body: 700000, lines: 400 };

/* ---------- words from outside, written so the post grammar reads none of them as a name ---------- */
// half a character left by a cut is dropped, and so are a zero byte and the joiner this file itself adds
const whole = s => String(s === null || s === undefined ? '' : s).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000|⁠/g, '').replace(/\r\n?/g, '\n');
// An @ or a # before a letter would be read as a reference: a word joiner after the sign, which the eye does not see, and it is not
const inert = s => whole(s).replace(/([@#])(?=\S)/g, '$1' + WJ);
// the same with nothing added, for a text that is nearly all signs: the wide forms of the two signs
const flat = s => whole(s).replace(/@(?=\S)/g, '＠').replace(/#(?=\S)/g, '＃');
const outer = s => String(s || '').replace(/⁠/g, '');     // as it came: the joiner taken out again
const oneLine = (s, most) => whole(s).replace(/\s+/g, ' ').trim().slice(0, most || MOST.title).trim();
// One message as a post: its first line the title, the limit right under it and before any block of code can open (a
// reference inside code is no reference, and a post whose limit was not read would be open to everyone), then the rest.
// `refs`: the users it references besides, each on a line of its own. `named`: the title where its own first line cannot be
// one (a message that opens with a block of code); such a title ends in the joiner, which is how wordsOf knows it is not the message's.
function messageText(me, text, { refs = [], named = '' } = {}) {
  let body = inert(text).replace(/^\n+|\s+$/g, '');
  if (body.length > MOST.post) body = flat(text).replace(/^\n+|\s+$/g, '');
  const cut = body.indexOf('\n'), first = cut < 0 ? body : body.slice(0, cut), rest = cut < 0 ? '' : body.slice(cut + 1);
  const wires = [';@' + N(me), ...refs.map(id => '@' + N(id))].join('\n');
  if (first.trim() && !/^\s*(```|~~~)/.test(first)) return first + '\n' + wires + (rest.trim() ? '\n' + rest : '');
  return (inert(oneLine(named, 80)).replace(/^[\s`~]+/, '') || '-') + WJ + '\n' + wires + '\n\n' + body;
}
// The post that holds a conversation, a document or a list together: its name, its limit, the import and its mark, what
// else it references, the posts it leads to in their order, and a line about it in words.
function rootText({ me, imp, mark, title, extra = [], leads = [], said = '' }) {
  return [inert(oneLine(title)).replace(/^[\s`~]+/, '') || '-', ';@' + N(me), '@' + N(imp) + ' ' + mark, ...extra.map(id => '@' + N(id)), ...leads.map(id => '#' + N(id)), ...(said ? ['', inert(said)] : [])].join('\n');
}
// A mark, read: { kind (its letter), blind, at (the millisecond the conversation began at its service, or 0) }
const markRead = v => { const m = /^([a-z]):(\d{1,20})(?::(\d{1,12}))?$/.exec(String(v || '')); return m ? { kind: m[1], blind: m[2], at: m[3] ? N(m[3]) * 1000 : 0 } : null; };
// the words of a post as its member wrote or received them: without the lines that only wire it, and without the joiner
// The words of a post that was written here, names put back already: without the lines at its foot that only wire it or
// account for it, and, for what its member wrote, without the references a line opens with (the agent it asks)
function heldWords(text, own) {
  let lines = String(text || '').replace(/[​⁠]/g, '').split('\n');
  const opens = l => /^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]/.test(l);
  if (own) lines = lines.map(l => l.replace(/^[ \t]*(?:[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_.]+[ \t,]*)+/, ''));
  else while (lines.length && (opens(lines[lines.length - 1]) || !lines[lines.length - 1].trim())) lines.pop();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const wordsOf = body => outer(String(body || '').split('\n').filter((l, i) => !(i === 0 && l.endsWith(WJ)) && !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][0-9]+(?:[ \t]+[a-z]:[0-9]+(?::[0-9]+)?)?[ \t]*$/.test(l)).join('\n')).replace(/\n{3,}/g, '\n\n').trim();

module.exports = ({ pool, q, pub, keys, ai, admin = () => false, fresh = async () => false, moved = () => {}, log = () => {} }) => {
  const { Say } = pub;
  async function write(work) {                               // one change, under the ledger's writer lock
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  let held = { at: 0, v: null };
  async function known() {                                   // the app and its two lists, as the ledger has them
    if (held.v && Date.now() - held.at < 60000) return held.v;
    const at = await idsOf(q, Object.values(BORN)), of = h => N(at[h.toLowerCase()]) || 0, v = { app: of(BORN.app), imports: of(BORN.imports), files: of(BORN.files) };
    if (v.app && v.imports && v.files) held = { at: Date.now(), v };
    return v;
  }
  const reread = () => { held = { at: 0, v: null }; };
  const ready = async () => { const k = await known(); if (!k.imports) throw new Say(Sx('SayMyDataIsNotSetUpOnThisLedgerYet514j', "My Data is not set up on this ledger yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };

  // The services, as this ledger has them: each with its AI app, and whether this member has connected it. Connected first.
  async function providers(me) {
    const apps = await ai.apps().catch(() => []), mine = new Set((me ? await ai.mine(me).catch(() => []) : []).map(a => N(a.id)));
    return PROVIDERS.map((p, i) => { const a = p.born ? apps.find(x => x.born === p.born) : null;
      return p.born && !a ? null : { key: p.key, reads: p.reads, order: i, app: a ? { id: N(a.id), handle: a.handle, name: a.name, cover: a.cover || '' } : null, connected: !!a && mine.has(N(a.id)) }; })
      .filter(Boolean).sort((a, b) => (b.connected ? 1 : 0) - (a.connected ? 1 : 0) || a.order - b.order);
  }
  const provider = async (me, key) => (await providers(me)).find(p => p.key === String(key || '')) || null;

  // A member's imports, newest first: [{ id, handle, name, provider, at, file: { url, bytes } | null }]
  async function importsOf(me, run = q) {
    const k = await known(); if (!k.imports || !me) return [];
    return (await run(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, l.value, (SELECT c.time FROM mench.chains c WHERE c.id = u.id) AS at,
        (SELECT f.value FROM mench.links f WHERE f.user_in = $3 AND f.user_out = u.id AND f.type = $2 AND f.post_in IS NULL AND f.post_out IS NULL ORDER BY f.id DESC LIMIT 1) AS file,
        (SELECT f.num FROM mench.links f WHERE f.user_in = $3 AND f.user_out = u.id AND f.type = $2 AND f.post_in IS NULL AND f.post_out IS NULL ORDER BY f.id DESC LIMIT 1) AS bytes
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND u.creator = $4 ORDER BY u.id DESC LIMIT $5`, [k.imports, INCLUDE, k.files || 0, me.id, MOST.imports]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, provider: String(r.value || '').split(' ')[0], at: r.at, file: r.file ? { url: String(r.file), bytes: N(r.bytes) || 0 } : null }));
  }
  // what each import holds, read from the posts that reference it: import id → { chat: { roots, posts }, doc, memory, instructions }
  async function holds(me, ids) {
    const out = new Map(ids.map(id => [N(id), {}])), name = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v, k]));
    if (ids.length) for (const r of await q(`SELECT l.user_in AS imp, left(l.value, 1) AS kind, count(*)::int AS roots,
        coalesce(sum((SELECT count(*) FROM mench.links n WHERE n.post_in = l.post_in AND n.type = $3 AND n.user_in IS NULL AND n.user_out IS NULL)), 0)::int AS posts
      FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator = $2 GROUP BY 1, 2`, [ids, me.id, NEXT]))
      if (name[r.kind] && out.has(N(r.imp))) out.get(N(r.imp))[name[r.kind]] = { roots: r.roots, posts: r.posts };
    return out;
  }

  /* ---------- how much a member may bring in a day ---------- */
  const spent = new Map();                                   // member → { at, n }: read from the ledger once a minute, added to as this server writes
  const capOf = async me => (admin(me) ? MOST.day.admin : await fresh(me).catch(() => false) ? MOST.day.fresh : MOST.day.member);
  async function spentToday(me) {
    const had = spent.get(me.id);
    if (had && Date.now() - had.at < 60000) return had.n;
    const [cut] = await q(`SELECT id FROM mench.chains WHERE time > now() - interval '24 hours' ORDER BY time, id LIMIT 1`);
    const [r] = cut ? await q(`SELECT count(*)::int AS n FROM mench.chains c WHERE c.creator = $1 AND c.id >= $2 AND c.type = $3 AND c.user_in = $1 AND c.post_in IS NOT NULL`, [me.id, cut.id, ANY]) : [{ n: 0 }];
    if (spent.size > 5000) spent.clear();
    spent.set(me.id, { at: Date.now(), n: r.n });
    return r.n;
  }
  const leftToday = async me => Math.max(0, await capOf(me) - await spentToday(me));
  const took = (me, n) => { const had = spent.get(me.id); if (had) had.n += n; };

  // The page: the services (connected first), what the member brought in, and what the harness keeps for them.
  async function state(site, me) {
    mayUse(me);
    const k = await known(), list = await importsOf(me), counts = await holds(me, list.map(x => x.id)), ps = await providers(me);
    const total = { chat: 0, messages: 0, doc: 0, memory: 0, instructions: 0 };
    const imports = list.map(x => { const c = counts.get(x.id) || {}, n = v => (c[v] ? c[v].roots : 0), p = v => (c[v] ? c[v].posts : 0);
      total.chat += n('chat'); total.messages += p('chat'); total.doc += n('doc'); total.memory += p('memory'); total.instructions += p('instructions');
      return { id: String(x.id), handle: x.handle, provider: x.provider, at: x.at, chats: n('chat'), messages: p('chat'), docs: n('doc'), memory: p('memory'), instructions: p('instructions'), file: x.file ? { url: pathOf(x.file.url), bytes: x.file.bytes } : null }; });
    const K = await ai.brief.kinds().catch(() => ({}));
    return { ok: true, ready: !!k.imports, providers: ps.map(p => ({ key: p.key, reads: p.reads, connected: p.connected, app: p.app ? { handle: p.app.handle, name: p.app.name, cover: p.app.cover } : null })), imports, total,
      kinds: Object.fromEntries(Object.entries(K).map(([key, u]) => [key, { handle: u.handle, name: u.name }])),
      limits: { day: await capOf(me), left: await leftToday(me), turns: MOST.turns, piece: MOST.piece, body: MOST.body, items: MOST.items, ids: MOST.ids } };
  }
  // how many conversations a member has brought in: the number beside My Data in the left menu
  async function total(me) {
    const mine = await mineIds(me); if (!mine.length) return 0;
    return N((await q(`SELECT count(*)::int AS n FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator = $2 AND l.value LIKE 'c:%'`, [mine, me.id]))[0].n);
  }
  const owns = async (me, id) => !!me && !!(await importOf(me, id));
  // The SQL that says a post of the member's is a conversation they brought in: `a` names a row of mench.posts, `list` the
  // parameter that holds the ids of their imports
  const BROUGHT = (a, list) => `EXISTS (SELECT 1 FROM mench.links i WHERE i.post_in = ${a}.id AND i.user_in = ANY(${list}::bigint[]) AND i.user_out IS NULL AND i.post_out IS NULL AND left(i.value, 2) = 'c:')`;
  // Which of these posts are conversations the member brought in, and of each: how many answers it leads to, who wrote
  // them, which service it came from and when it began there. post id → { answers, who: [user ids], provider, at }
  async function broughtAmong(me, ids) {
    const out = new Map(), list = await importsOf(me);
    if (!ids.length || !list.length) return out;
    const prov = new Map(list.map(x => [x.id, x.provider])), apps = (await ai.apps().catch(() => [])).map(a => N(a.id));
    for (const r of await q(`SELECT i.post_in AS root, i.user_in AS imp, i.value,
          (SELECT count(*) FROM mench.links l JOIN mench.posts b ON b.id = l.post_out WHERE l.post_in = i.post_in AND l.type = $4 AND l.user_in IS NULL AND l.user_out IS NULL AND b.creator = ANY($5::bigint[]))::int AS answers,
          (SELECT array_agg(DISTINCT b.creator) FROM mench.links l JOIN mench.posts b ON b.id = l.post_out WHERE l.post_in = i.post_in AND l.type = $4 AND l.user_in IS NULL AND l.user_out IS NULL AND b.creator = ANY($5::bigint[])) AS who
        FROM mench.links i WHERE i.post_in = ANY($1::bigint[]) AND i.user_in = ANY($2::bigint[]) AND i.creator = $3 AND i.user_out IS NULL AND i.post_out IS NULL AND left(i.value, 2) = 'c:'`, [ids, list.map(x => x.id), me.id, NEXT, apps]))
      out.set(String(r.root), { answers: r.answers, who: (r.who || []).map(N), provider: prov.get(N(r.imp)) || '', at: (markRead(r.value) || { at: 0 }).at });
    return out;
  }
  const pathOf = url => { const m = /^https?:\/\/[^/]+(\/.*)$/.exec(String(url || '')); return m ? m[1] : String(url || ''); };

  // An import begins: the user that stands for it, made once for a file. `print`: the file's fingerprint as the page
  // works it out (its size and a hash of its two ends), or nothing for what is pasted, which is one import a service.
  async function begin(site, me, body) {
    mayUse(me);
    const k = await ready(), p = await provider(me, body && body.provider);
    if (!p) throw new Say(Sx('SayThatIsNotAServiceMyDataKnows51fn', "That is not a service My Data knows"));
    const print = /^\d{1,15}:[0-9a-f]{64}$/.test(String((body && body.print) || '')) ? String(body.print) : 'pasted', K = await keys();
    const value = p.key + ' ' + sitekey.blind(K, 'mydata', me.id + ':' + p.key + ':' + print);
    const find = run => run(`SELECT u.id, u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.value = $3 AND u.creator = $4 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY u.id LIMIT 1`, [k.imports, INCLUDE, value, me.id]);
    const [had] = await find(q);
    if (had) return { ok: true, import: { id: String(had.id), handle: had.handle }, again: true };
    if ((await importsOf(me)).length >= MOST.imports) throw new Say(Sx('SayAMemberKeepsImportsAtTheMostTakeOneBackFirst1rmv', "A member keeps {} imports at the most. Take one back first", MOST.imports));
    const name = p.app ? Sx('SayImport4hhd', "{} import", p.app.name) : Sx('SayImportFromAnotherService', "Import from another service");
    const made = await write(async run => {
      const [again] = await find(run); if (again) return { id: N(again.id), handle: again.handle, again: true };
      let handle = '';
      do { handle = 'Import' + crypto.randomBytes(5).toString('hex').toUpperCase(); } while ((await run(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1)`, [handle])).length);
      const about = Sx('SayAnImportFromAnotherAIServiceMadeWithMyDataTh9se7', "An import from another AI service, made with My Data. The posts it wrote are limited to the member who brought it in.");
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [N(site.id), me.id, USER, '@' + handle + '\nfar fa-file-import\n' + name.replace(/\s+/g, ' ') + '\n' + about]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [N(site.id), me.id, INCLUDE, k.imports, id, value]);
      return { id: N(id), handle };
    });
    moved(); if (!made.again) log('[mydata] member ' + me.id + ' began an import from ' + p.key + ': user ' + made.id);
    return { ok: true, import: { id: String(made.id), handle: made.handle }, again: !!made.again };
  }
  // one of the member's own imports, by its id: { id, handle, provider } or null
  async function importOf(me, id, run = q) {
    if (!/^\d{1,18}$/.test(String(id || ''))) return null;
    const k = await known(); if (!k.imports) return null;
    const [r] = await run(`SELECT u.id, u.handle, u.version, l.id AS link, l.value FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.user_out = $3 AND u.creator = $4 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [k.imports, INCLUDE, N(id), me.id]);
    return r ? { id: N(r.id), handle: r.handle, version: r.version, link: N(r.link), provider: String(r.value || '').split(' ')[0] } : null;
  }
  const blindOf = (K, me, prov, kind, id) => sitekey.blind(K, 'mydata', me.id + ':' + prov + ':' + kind + ':' + String(id).slice(0, 300));
  const MARKED = (a, letter, list) => `left(${a}.value, 2) = '${letter}:' AND split_part(${a}.value, ':', 2) = ANY(${list}::text[])`;      // a link whose mark is of this kind and names one of these
  const mineIds = async (me, run = q) => (await importsOf(me, run)).map(x => x.id);
  // the post that holds one conversation of the member's, and the posts it leads to in order
  async function rootOf(run, me, mine, kind, blind) {
    const [r] = mine.length ? await run(`SELECT l.post_in AS post, l.user_in AS imp, l.value FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = ANY($1::bigint[]) AND ${MARKED('l', KINDS[kind], '$2')} AND l.creator = $3 AND p.creator = $3 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [mine, [blind], me.id]) : [];
    if (!r) return null;
    const leads = (await run(`SELECT post_out FROM mench.links WHERE post_in = $1 AND type = $2 AND user_in IS NULL AND user_out IS NULL ORDER BY ${ledgerOrder.LEADS('')}`, [r.post, NEXT])).map(x => N(x.post_out));
    return { post: N(r.post), imp: N(r.imp), mark: String(r.value), leads };
  }
  // Which of these conversations are on the ledger already, and how far: { id: how many of its messages }. One not there is left out.
  async function have(site, me, body) {
    mayUse(me);
    const p = await provider(me, body && body.provider); if (!p) throw new Say(Sx('SayThatIsNotAServiceMyDataKnows51fn', "That is not a service My Data knows"));
    const kind = KINDS[body.kind] ? body.kind : 'chat', ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, MOST.ids).map(x => String(x).slice(0, 300)), K = await keys(), mine = await mineIds(me);
    const by = new Map(ids.map(id => [blindOf(K, me, p.key, kind, id), id])), out = {};
    if (by.size && mine.length) for (const r of await q(`SELECT split_part(l.value, ':', 2) AS blind, (SELECT count(*) FROM mench.links n WHERE n.post_in = l.post_in AND n.type = $4 AND n.user_in IS NULL AND n.user_out IS NULL)::int AS n
        FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND ${MARKED('l', KINDS[kind], '$2')} AND l.creator = $3 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL`, [mine, [...by.keys()], me.id, NEXT]))
      if (by.has(r.blind)) out[by.get(r.blind)] = Math.max(out[by.get(r.blind)] || 0, r.n);
    return { ok: true, have: out, left: await leftToday(me) };
  }

  /* ---------- writing what was brought in ---------- */
  // One piece of one conversation, document or list, in one change of the ledger: the posts of its messages, then the
  // post that leads to them, written the first time and led on from there after. A piece that does not begin where the
  // ledger stands is not written: the page is told where it stands and sends from there, which is how an import that
  // was interrupted goes on, and how a conversation that has grown is topped up.
  async function one(site, me, c, it) {
    const kind = KINDS[it.kind] ? it.kind : 'chat', id = String(it.id || '').slice(0, 300), list = (Array.isArray(it.messages) ? it.messages : []).slice(0, MOST.turns);
    if (!id) throw new Say(Sx('SayAConversationWithNoNameOfItsOwnCannotBeBroug0773', "A conversation with no name of its own cannot be brought in"));
    if (kind === 'chat' && !c.app) throw new Say(Sx('SayConversationsAreBroughtInForAServiceThatHasA36x3', "Conversations are brought in for a service that has an AI app here"));
    const msgs = list.map(m => ({ r: m && m.r === 'a' && kind === 'chat' ? 'a' : 'u', t: whole(m && m.t).trim() })).filter(m => m.t);
    if (msgs.some(m => m.t.length > MOST.piece)) throw new Say(Sx('SayAMessageIsLongerThanAPostHolds', "A message is longer than a post holds"));
    const blind = blindOf(c.K, me, c.imp.provider, kind, id), began = N(it.at) > 0 && N(it.at) < 4e12 ? Math.floor(N(it.at) / 1000) : 0, listKind = kind === 'memory' || kind === 'instructions';
    if (listKind && !c.kinds[kind]) throw new Say(Sx('SayTheAIHarnessIsNotSetUpOnThisLedgerYet2382', "The AI harness is not set up on this ledger yet"));
    return write(async run => {
      const mine = await mineIds(me, run), root = await rootOf(run, me, mine, kind, blind), leads = root ? root.leads : [];
      const mark = root ? root.mark : KINDS[kind] + ':' + blind + (kind === 'chat' && began ? ':' + began : '');      // (a mark once written is kept as it is: the post goes on, and its link with it)
      let todo = msgs;
      if (listKind) {                                        // a list has no order to go on from: what it holds already is passed over
        const had = new Set(leads.length ? (await run(`SELECT body FROM mench.posts WHERE id = ANY($1::bigint[])`, [leads])).map(r => wordsOf(r.body).split('\n')[0].toLowerCase()) : []);
        todo = msgs.filter(m => { const first = outer(messageText(me.id, m.t).split('\n')[0]).toLowerCase(); if (had.has(first)) return false; had.add(first); return true; });
      } else if (N(it.from) !== leads.length) return { id, have: leads.length, wrote: 0, moved: true };
      if (leads.length + todo.length > MOST.turns) throw new Say(Sx('SayAPostLeadsToPostsAtTheMost0sh8', "A post leads to {} posts at the most", MOST.turns));
      const first = root || !todo.length ? 0 : 1;            // a conversation that is not here yet is a post too: the one that leads to its messages
      if (todo.length + first > c.left) throw new Say(Sx('SayThatIsAllYouCanBringInTodayPostsADayTheRestC6i1b', "That is all you can bring in today: {} posts a day. The rest can be brought in tomorrow, from where it stopped", c.cap));
      let chains = 0; const made = [];
      for (const m of todo) {
        const text = messageText(me.id, m.t, { refs: listKind ? [c.kinds[kind].id] : [], named: m.r === 'a' && c.app ? c.app.name : Sx('SayCode', "Code") });
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, as: m.r === 'a' ? c.app.id : undefined, text, language: 'en' });
        if (!res.limited) throw new Error('A post brought in with My Data was not limited to its member');      // never written in the open: the whole change is taken back
        made.push(res.id); chains += res.chains;
      }
      if (!root && !made.length) return { id, have: 0, wrote: 0 };
      if (root && !made.length) return { id, have: leads.length, wrote: 0 };
      const all = [...leads, ...made], said = saidOf(c, kind, it, all.length);
      const extra = kind === 'doc' && it.knowledge && c.kinds.knowledge ? [c.kinds.knowledge.id] : [];
      const title = oneLine(it.title) || (kind === 'memory' ? Sx('SayWhatRemembered91hs', "What {} remembered", c.name) : kind === 'instructions' ? Sx('SayWhatYouToldToDo7bgd', "What you told {} to do", c.name)
        : /^\d{4}-\d{2}-\d{2}$/.test(String(it.day || '')) ? Sx('SayOn2yf6', "{} on {}", c.name, it.day) : Sx('SayAConversationWith7tdm', "A conversation with {}", c.name));
      const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, edit: root ? root.post : undefined, language: 'en',
        text: rootText({ me: me.id, imp: root ? root.imp : c.imp.id, mark, title, extra, leads: all, said }) });
      if (!res.limited) throw new Error('A post brought in with My Data was not limited to its member');
      return { id, post: res.hashtag, have: all.length, wrote: made.length, posts: made.length + first, chains: chains + res.chains };
    });
  }
  // the line a conversation says of itself, in words: where it came from, when it began, how long it is
  function saidOf(c, kind, it, n) {
    const day = N(it.at) > 0 ? new Date(N(it.at)).toISOString().slice(0, 10) : '', model = oneLine(it.model, 60), more = oneLine(it.summary, 1500);
    const lead = kind === 'chat' ? (day ? Sx('SayBroughtInFromWithMyDataItBeganOn8653', "Brought in from {} with My Data. It began on {}.", c.name, day) : Sx('SayBroughtInFromWithMyData92ys', "Brought in from {} with My Data.", c.name))
      : kind === 'doc' ? Sx('SayADocumentBroughtInFromWithMyData5e49', "A document brought in from {} with My Data.", c.name) : Sx('SayBroughtInFromWithMyData92ys', "Brought in from {} with My Data.", c.name);
    return [lead + ' ' + (kind === 'chat' ? Sx('SayMessages3r64', "{} messages.", n) : kind === 'doc' ? Sx('SayParts1jhz', "{} parts.", n) : Sx('SayLines2pkh', "{} lines.", n)) + (model ? ' ' + Sx('SayModel4fm9', "Model: {}.", model) : ''), ...(more ? [more] : [])].join('\n\n');
  }
  // What a request brings: a few pieces, each written in a change of its own. One that the ledger refuses says why and
  // the rest are still written. { ok, items: [{ id, post, have, wrote, posts, error }], left }: wrote is how many of the
  // pieces sent were written, posts how many posts that made (one more where the conversation itself is new).
  async function bring(site, me, body) {
    mayUse(me);
    await ready();
    const imp = await importOf(me, body && body.import); if (!imp) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    const p = await provider(me, imp.provider), K = await keys(), kinds = await ai.brief.kinds().catch(() => ({})), cap = await capOf(me);
    const c = { imp, K, kinds, cap, app: p && p.app ? p.app : null, name: p && p.app ? p.app.name : Sx('SayAnotherAIService7m2j', "another AI service"), left: await leftToday(me) };
    const out = []; let chains = 0, posts = 0;
    for (const it of (Array.isArray(body.items) ? body.items : []).slice(0, MOST.items)) {
      if (!it || typeof it !== 'object') continue;
      try { const r = await one(site, me, c, it); out.push(r); chains += r.chains || 0; posts += r.posts || 0; c.left -= r.posts || 0; took(me, r.posts || 0); }
      catch (e) { if (!(e instanceof Say)) throw e; out.push({ id: String(it.id || '').slice(0, 300), error: e.message, full: c.left <= 0 || undefined }); }
    }
    if (chains) { moved(); log('[mydata] member ' + me.id + ' brought in ' + posts + ' posts in ' + chains + ' chains from ' + imp.provider); }
    return { ok: true, items: out, left: Math.max(0, c.left) };
  }

  /* ---------- the file itself, kept ---------- */
  // The file of an import was kept in the site's file store, sealed (media.js): the link that says where. Once a file an import.
  async function fileKept(site, me, id, kept) {
    const k = await ready(), imp = await importOf(me, id);
    if (!imp || !k.files) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    return write(async run => {
      const had = await run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [k.files, imp.id, INCLUDE]);
      if (had.some(h => h.value === kept.url)) return { ok: true, chains: 0, bytes: kept.bytes };
      for (const h of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), me.id, VOID, h.id]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7)`, [N(site.id), me.id, INCLUDE, k.files, imp.id, kept.bytes, kept.url]);
      return { ok: true, chains: had.length + 1, bytes: kept.bytes };
    });
  }
  // May this member open the sealed file of this name? Only the one whose import it is the file of.
  async function fileMay(me, name) {
    const k = await known(); if (!me || !k.files || !/^s[0-9a-f]{64}\.(zip|json)$/.test(String(name || ''))) return false;
    return (await q(`SELECT 1 FROM mench.links f JOIN mench.users u ON u.id = f.user_out WHERE f.user_in = $1 AND f.type = $2 AND f.post_in IS NULL AND f.post_out IS NULL AND f.value LIKE '%/' || $3 AND u.creator = $4 LIMIT 1`, [k.files, INCLUDE, name, me.id])).length > 0;
  }
  // The kept files of a member, for Drive: { n, rows: [{ id, handle, name, provider, url, bytes, at }] }
  async function files(me, before = 0, most = 30) {
    const all = (await importsOf(me)).filter(x => x.file);
    return { n: all.length, rows: all.filter(x => !before || x.id < N(before)).slice(0, most).map(x => ({ id: String(x.id), handle: x.handle, name: x.name, provider: x.provider, url: pathOf(x.file.url), bytes: x.file.bytes, at: x.at })) };
  }

  /* ---------- taking an import back ---------- */
  // A step of it: the posts the import wrote are voided, the messages of a conversation and then the post that held them,
  // a hundred or so at a time, and when none is left the import itself is taken off its lists. Asked once more first.
  // Only a post this member brought in is voided: one they wrote, or one written in an AI app's name that their own link limits to them.
  async function remove(site, me, body) {
    mayUse(me);
    const imp = await importOf(me, body && body.import); if (!imp) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    const count = async run => N((await run(`SELECT count(*)::int AS n FROM mench.links l WHERE l.user_in = $1 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator = $2`, [imp.id, me.id]))[0].n);
    if (body.confirmed !== true) return { ok: false, confirm: true, roots: await count(q) };
    const apps = (await ai.apps().catch(() => [])).map(a => N(a.id));
    const r = await write(async run => {
      const roots = await run(`SELECT DISTINCT l.post_in AS post FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.creator = $2 AND p.creator = $2 ORDER BY 1 DESC LIMIT 40`, [imp.id, me.id]);
      let chains = 0, posts = 0;
      const drop = async post => {
        const links = await run(`SELECT id FROM mench.links WHERE post_in = $1 OR post_out = $1 ORDER BY id`, [post]), [p] = await run(`SELECT version FROM mench.posts WHERE id = $1`, [post]);
        for (const id of [...links.map(x => x.id), ...(p ? [p.version] : [])]) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), me.id, VOID, id]); chains++; }
        posts++;
      };
      for (const root of roots) {
        if (posts >= MOST.step) break;
        const led = await run(`SELECT n.post_out AS post FROM mench.links n JOIN mench.posts p ON p.id = n.post_out WHERE n.post_in = $1 AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL
            AND (p.creator = $3 OR (p.creator = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.type = $5 AND m.user_in = $3 AND m.creator = $3 AND m.user_out IS NULL AND m.post_out IS NULL)))
          ORDER BY ${ledgerOrder.BACK('n')} LIMIT $6`, [root.post, NEXT, me.id, apps, ANY, MOST.step - posts]);
        for (const x of led) await drop(N(x.post));
        if (posts >= MOST.step) break;
        const [more] = await run(`SELECT count(*)::int AS n FROM mench.links n JOIN mench.posts p ON p.id = n.post_out WHERE n.post_in = $1 AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL
            AND (p.creator = $3 OR (p.creator = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.type = $5 AND m.user_in = $3 AND m.creator = $3 AND m.user_out IS NULL AND m.post_out IS NULL)))`, [root.post, NEXT, me.id, apps, ANY]);
        if (!more.n) await drop(N(root.post));               // (what it still leads to and was not brought in by this member stays, and so the post goes without it)
      }
      const left = await count(run);
      if (!left) {                                           // nothing of it is left: the import comes off its lists, its file can no longer be opened, and the user that stood for it goes (as a user its maker removes does, manage.js)
        const own = await run(`SELECT id FROM mench.links WHERE user_out = $1 OR user_in = $1 ORDER BY id`, [imp.id]), [u] = await run(`SELECT version FROM mench.users WHERE id = $1 AND creator = $2`, [imp.id, me.id]);
        for (const id of [...own.map(l => l.id), ...(u ? [u.version] : [])]) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), me.id, VOID, id]); chains++; }
      }
      return { chains, posts, left };
    });
    moved(); spent.delete(me.id);
    log('[mydata] member ' + me.id + ' took back ' + r.posts + ' posts of import ' + imp.id + ' in ' + r.chains + ' chains' + (r.left ? ', ' + r.left + ' conversations left' : ': the import is gone'));
    return { ok: true, posts: r.posts, left: r.left, done: !r.left };
  }

  /* ---------- the other way: what a member has, to take to another service ---------- */
  // The member's conversations with AI agents, newest first, each with its messages in order: the ones brought in (the
  // posts their first post leads to), and the ones held here (their own post that asks an agent, and every answer and
  // reply under it). { rows: [{ id, title, at, by, messages: [{ r, t, at, by }] }], more }
  async function chats(me, { before = '', n = 20 } = {}) {
    mayUse(me);
    const from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0, most = Math.min(Math.max(N(n) || 20, 1), 40), REPLY = [31834, 42337, 1734047];
    const apps = await ai.apps().catch(() => []), ids = new Set(apps.map(a => N(a.id)));
    for (const a of apps.filter(x => x.service)) for (const v of await ai.versions(a).catch(() => [])) ids.add(N(v.id));
    const all = [...ids], mine = await mineIds(me), nameOf = new Map();
    if (!all.length) return { ok: true, rows: [], more: null };
    const roots = await q(`SELECT p.id, p.hashtag, p.body, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at,
        (SELECT i.value FROM mench.links i WHERE i.post_in = p.id AND i.user_in = ANY($4::bigint[]) AND i.user_out IS NULL AND i.post_out IS NULL AND left(i.value, 2) = 'c:' ORDER BY i.id LIMIT 1) AS mark
      FROM mench.posts p WHERE p.creator = $1 AND p.body IS NOT NULL AND ($5::bigint = 0 OR p.id < $5)
        AND (${BROUGHT('p', '$4')} OR (EXISTS (SELECT 1 FROM mench.links l WHERE l.post_in = p.id AND l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL)
          AND NOT EXISTS (SELECT 1 FROM mench.links r JOIN mench.posts o ON o.id = r.post_out WHERE r.post_in = p.id AND r.type = ANY($3::bigint[]) AND r.user_in IS NULL AND o.creator = ANY($2::bigint[]))))
      ORDER BY p.id DESC LIMIT $6`, [me.id, all, REPLY, mine.length ? mine : [0], from, most + 1]);
    const page = roots.slice(0, most), rows = [];
    const who = async id => { if (!nameOf.has(id)) { const [u] = await q(`SELECT coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [id]); nameOf.set(id, u ? u.name : ''); } return nameOf.get(id); };
    const said = async (bodies, own) => { const names = await pub.lookup(q, bodies.map(b => b || ''), []); return bodies.map(b => heldWords(pub.named(String(b || ''), names), own)); };
    const stamp = t => new Date(t).getTime();
    for (const r of page) {
      const messages = []; let by = '', title = '';
      const began = r.mark ? (markRead(r.mark) || { at: 0 }).at : 0;
      if (r.mark) {                                          // brought in: the posts it leads to, in their order, each as it came, under the time it began at its service
        for (const x of await q(`SELECT b.body, b.creator, (SELECT time FROM mench.chains c WHERE c.id = b.id) AS at FROM mench.links l JOIN mench.posts b ON b.id = l.post_out
            WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND b.body IS NOT NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT $3`, [r.id, NEXT, MOST.turns])) {
          const ai$ = ids.has(N(x.creator)); if (!ai$ && N(x.creator) !== me.id) continue;
          const t = wordsOf(x.body); if (!t) continue;
          if (ai$ && !by) by = await who(N(x.creator));
          messages.push({ r: ai$ ? 'a' : 'u', t, at: began || stamp(x.at), ...(ai$ ? { by: await who(N(x.creator)) } : {}) });
        }
        title = oneLine(wordsOf(r.body).split('\n')[0]);
      } else {                                               // held here: the member's post, every answer and reply under it, and the ideas an answer leads to
        const under = await q(`WITH RECURSIVE t AS (SELECT $1::bigint AS id, 0 AS depth UNION ALL SELECT l.post_in, t.depth + 1 FROM t JOIN mench.links l ON l.post_out = t.id AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.post_in IS NOT NULL WHERE t.depth < 40)
            SELECT b.id, b.body, b.creator, (SELECT time FROM mench.chains c WHERE c.id = b.id) AS at FROM mench.posts b WHERE b.id IN (SELECT id FROM t) AND b.body IS NOT NULL ORDER BY b.id LIMIT 400`, [r.id, REPLY]);
        const kept = under.filter(x => ids.has(N(x.creator)) || N(x.creator) === me.id);      // what somebody else wrote under it is theirs, and is left out
        const ideas = new Map();
        const led = kept.length ? await q(`SELECT l.post_in AS up, b.body FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.posts a ON a.id = l.post_in AND a.creator = b.creator
            WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND b.body IS NOT NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [kept.filter(x => ids.has(N(x.creator))).map(x => x.id), NEXT]) : [];
        const more = await said(led.map(x => x.body), false);
        led.forEach((x, i) => { if (more[i]) { if (!ideas.has(String(x.up))) ideas.set(String(x.up), []); ideas.get(String(x.up)).push(more[i]); } });
        const mineWords = await said(kept.filter(x => N(x.creator) === me.id).map(x => x.body), true), theirs = await said(kept.filter(x => N(x.creator) !== me.id).map(x => x.body), false);
        let a = 0, b = 0;
        for (const x of kept) {
          const ai$ = N(x.creator) !== me.id, t = [ai$ ? theirs[b++] : mineWords[a++], ...(ideas.get(String(x.id)) || [])].filter(Boolean).join('\n\n');
          if (!t) continue;
          if (ai$ && !by) by = await who(N(x.creator));
          messages.push({ r: ai$ ? 'a' : 'u', t, at: stamp(x.at), ...(ai$ ? { by: await who(N(x.creator)) } : {}) });
        }
        title = oneLine((messages[0] || { t: '' }).t.split('\n')[0]);
      }
      if (!messages.length) continue;
      rows.push({ id: r.hashtag, title, at: began || stamp(r.at), updated: messages[messages.length - 1].at, by, brought: !!r.mark, messages });
    }
    return { ok: true, rows, more: roots.length > most ? String(page[page.length - 1].id) : null };
  }
  // One conversation or document the member brought in, to read: its name, where it came from and when it began, each
  // message as it came with who said it, and the agents the member can go on with. Only its member's.
  async function conversation(site, me, tag) {
    mayUse(me);
    const list = await importsOf(me), name = String(tag || '').replace(/^#/, '');
    const [p] = list.length && /^[A-Za-z0-9]{1,55}$/.test(name) ? await q(`SELECT p.id, p.hashtag, p.body, i.user_in AS imp, i.value FROM mench.posts p
        JOIN mench.links i ON i.post_in = p.id AND i.user_in = ANY($2::bigint[]) AND i.creator = $3 AND i.user_out IS NULL AND i.post_out IS NULL AND left(i.value, 2) IN ('c:', 'd:')
      WHERE lower(p.hashtag) = lower($1) AND p.creator = $3 AND p.body IS NOT NULL ORDER BY i.id LIMIT 1`, [name, list.map(x => x.id), me.id]) : [];
    if (!p) throw new Say(Sx('SayThatIsNotAConversationYouBroughtIn', "That is not a conversation you brought in"));
    const m = markRead(p.value) || { kind: 'c', at: 0 }, imp = list.find(x => x.id === N(p.imp)), prov = imp ? await provider(me, imp.provider) : null;
    const apps = await ai.apps().catch(() => []), isAi = new Set(apps.map(a => N(a.id))), names = new Map(apps.map(a => [N(a.id), a.name]));
    const rows = await q(`SELECT b.hashtag, b.body, b.creator FROM mench.links l JOIN mench.posts b ON b.id = l.post_out WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL AND b.body IS NOT NULL
      AND (b.creator = $3 OR b.creator = ANY($4::bigint[])) ORDER BY ${ledgerOrder.LEADS('l')} LIMIT $5`, [p.id, NEXT, me.id, [...isAi], MOST.turns]);
    const head = wordsOf(p.body).split('\n'), mine = await ai.mine(me).catch(() => []);
    return { ok: true, post: p.hashtag, kind: m.kind === 'd' ? 'doc' : 'chat', title: head[0] || '', about: head.slice(1).join('\n').trim(), at: m.at || 0,
      provider: prov ? { key: prov.key, name: prov.app ? prov.app.name : '', handle: prov.app ? prov.app.handle : '', cover: prov.app ? prov.app.cover : '' } : null,
      messages: rows.map(x => ({ r: isAi.has(N(x.creator)) ? 'a' : 'u', by: isAi.has(N(x.creator)) ? names.get(N(x.creator)) || '' : '', t: wordsOf(x.body), hashtag: x.hashtag })).filter(x => x.t),
      agents: mine.map(a => ({ handle: a.handle, name: a.name, cover: a.cover || '' })) };
  }
  // What the harness keeps for the member, in words: what they asked AIs to remember, and what they told them to do
  async function memory(site, me) {
    mayUse(me);
    const K = await ai.brief.kinds().catch(() => ({})), out = { memory: [], instructions: [] };
    for (const kind of ['memory', 'instructions']) {
      if (!K[kind]) continue;
      const rows = (await ai.brief.postsOf(me, K[kind], { site, workspaces: [] }, 300).catch(() => [])).filter(r => r.from === 'own' && N(r.creator) === me.id);
      const names = await pub.lookup(q, rows.map(r => r.body || ''), []);
      for (const r of rows) { const t = heldWords(pub.named(String(r.body || ''), names), true); if (t) out[kind].push(t); }
    }
    return { ok: true, ...out };
  }

  return { SPEC, BORN, PROVIDERS, MOST, known, reread, state, total, owns, importIds: me => mineIds(me), BROUGHT, broughtAmong, conversation, begin, have, bring, fileKept, fileMay, files, remove, chats, memory, providers, leftToday };
};
Object.assign(module.exports, { SPEC, BORN, PROVIDERS, KINDS, MOST, whole, inert, flat, outer, oneLine, messageText, rootText, markRead, wordsOf, heldWords });
