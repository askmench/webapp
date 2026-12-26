// App 7663199 on mench.com: My Data (@MyData).
'use strict';
// My Data: "This app allows for any entity to import data from any other model company, such as Claude or ChatGPT, into MENCH. It
// would also allow them to export all their MENCH data in that same format into another LLM company ... It would look at my
// current connections and see which agents I've already connected. It would prioritize those ... step-by-step instructions in
// each, and once I do that, I can easily upload the files there. It would not only store the files and make it accessible through
// the drive, but it would also use that file to generate a lot of intents and entities as needed (to translate that to the MENCH
// protocol), so I can use that context on MENCH across different models moving forward."
//
// What a service exports is read in the member's own browser (apps/7663199.browser.js) and sent here a few conversations at a time.
// On the ledger, and nowhere else:
//   @MyData        the app
//   @DataImports   the list of imports. An import is an entity its member makes, placed here; the value of that link is the
//                  service it came from and a fingerprint of the file, so the same file given again is the same import
//   @DataFiles     the list of the imports whose file is kept: the value of that link is the file's address in the site's
//                  file store, where it lies sealed and opens for its member alone. Its number is the file's size
//   a conversation an intent of its member's that references the import with a mark, and leads to its messages in their
//                  order. The mark is "c:", a fingerprint that says which conversation of the service it is (the
//                  service's own id is not written), and the second it began at the service. Each message is an intent:
//                  what the member said written by the member, what the service answered written in the name of its AI
//                  app. The intent itself does not reference the AI app: it asks nothing of it, and nothing on the ledger
//                  that looks for what a member asked an agent takes it for that
//   a document     of a project: the same, its parts written by the member; one the member means AIs to draw on also names
//                  the member
//   memory         what a service remembered of its member, a thing an intent, and what the member told it to do, each naming what
//                  it is about, the member or a space of theirs: it goes with every question of theirs that asks for that (context.js).
//                  Only the lines the member said yes to, one by one, each with the day the service last changed it
// Every one of those intents is limited to its member (;@ naming themselves): nobody else opens it on any site of the
// ledger. Nothing is encrypted on the ledger, so whoever runs its database can read it, as with every intent; and the
// ledger never deletes, so taking an import back voids its intents and leaves the chains that wrote them.
//
// No AI is asked anything here. An intent that is brought in is written by the ledger's own writer (publish.js, writeOne)
// and never handed to ai.wake: an import costs its member nothing.
const together = require('../together');
const { made } = require('../memory');
const { ANSWERS } = require('../readers');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const ledgerOrder = require('../ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const crypto = require('crypto');
const { idsOf } = require('../born');
const sitekey = require('../sitekey'), theirs = require('../theirwords');

const { INCLUDE, VOID, ENTITY, NEXT, INCLUDES_ANY: ANY } = require('../ids');
const N = Number, WJ = '⁠';
const BORN = { app: 'MyData', imports: 'DataImports', files: 'DataFiles' };
// The services My Data knows, each by the handle its AI app was born with. `reads`: what of its file is brought in.
// 'other' is any service with no AI app here: what it remembered can be pasted, and nothing of it is written in a name.
const PROVIDERS = [
  { key: 'chatgpt', born: 'chatgpt', reads: ['chats', 'memory', 'instructions'] },
  { key: 'claude', born: 'claude', reads: ['chats', 'memory', 'instructions', 'docs'] },
  { key: 'gemini', born: 'gemini1', reads: ['chats'] },
  { key: 'grok', born: 'grok', reads: ['chats'] },
  { key: 'muse', born: 'muse', reads: [] },
  { key: 'other', born: '', reads: [] }];
const KINDS = { chat: 'c', doc: 'd', memory: 'm', instructions: 'i' }, LISTS = ['memory', 'instructions'];
// How much: the intents one intent leads to, the conversations of one request, the characters of one message, a day's intents
// for a member, for an account in its first days and for an administrator, a member's imports, and the intents one step of
// taking an import back voids.
const MOST = require('../numbers')({ turns: 'MessagesOfAnImportedConversation', items: 'ConversationsSentAtOnce', piece: 'CharactersInAnImportedMessage',
  intent: 'CharactersInAnImportedIntent', title: 'CharactersInAnImportedTitle', ids: 'ConversationsComparedAtOnce', imports: 'ImportsListed',
  step: 'IntentsTakenBackInOneGo', body: 'CharactersInOneRequestOfAnImport', held: 'CharactersOfWhatMenchHoldsOfYou' });

/* ---------- words from outside, written so the intent grammar reads none of them as a name ---------- */
// half a character left by a cut is dropped, and so are a zero byte and the joiner this file itself adds
const whole = s => String(s === null || s === undefined ? '' : s).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000|⁠/g, '').replace(/\r\n?/g, '\n');
// An @ or a # before a letter would be read as a reference: a word joiner after the sign, which the eye does not see, and it is not
const inert = s => whole(s).replace(/([@#])(?=\S)/g, '$1' + WJ);
// the same with nothing added, for a text that is nearly all signs: the wide forms of the two signs
const flat = s => whole(s).replace(/@(?=\S)/g, '＠').replace(/#(?=\S)/g, '＃');
const outer = s => String(s || '').replace(/⁠/g, '');     // as it came: the joiner taken out again
const oneLine = (s, most) => whole(s).replace(/\s+/g, ' ').trim().slice(0, most || MOST.title).trim();
// One message as an intent: its first line the title, the limit right under it and before any block of code can open (a
// reference inside code is no reference, and an intent whose limit was not read would be open to everyone), then the rest.
// `refs`: the entities it references besides, each on a line of its own. `named`: the title where its own first line cannot be
// one (a message that opens with a block of code); such a title ends in the joiner, which is how wordsOf knows it is not the message's.
function messageText(me, text, { refs = [], named = '' } = {}) {
  let body = inert(text).replace(/^\n+|\s+$/g, '');
  if (body.length > MOST.intent) body = flat(text).replace(/^\n+|\s+$/g, '');
  const cut = body.indexOf('\n'), first = cut < 0 ? body : body.slice(0, cut), rest = cut < 0 ? '' : body.slice(cut + 1);
  const wires = [';@' + N(me), ...refs.map(id => '@' + N(id))].join('\n');
  if (first.trim() && !/^\s*(```|~~~)/.test(first)) return first + '\n' + wires + (rest.trim() ? '\n' + rest : '');
  return (inert(oneLine(named, 80)).replace(/^[\s`~]+/, '') || '-') + WJ + '\n' + wires + '\n\n' + body;
}
// The intent that holds a conversation, a document or a list together: its name, its limit, the import and its mark, what
// else it references, the intents it leads to in their order, and a line about it in words.
function rootText({ me, imp, mark, title, extra = [], leads = [], said = '' }) {
  return [inert(oneLine(title)).replace(/^[\s`~]+/, '') || '-', ';@' + N(me), '@' + N(imp) + ' ' + mark, ...extra.map(id => '@' + N(id)), ...leads.map(id => '#' + N(id)), ...(said ? ['', inert(said)] : [])].join('\n');
}
// A mark, read: { kind (its letter), blind, at (the millisecond the conversation began at its service, or 0) }
const markRead = v => { const m = /^([a-z]):(\d{1,20})(?::(\d{1,12}))?$/.exec(String(v || '')); return m ? { kind: m[1], blind: m[2], at: m[3] ? N(m[3]) * 1000 : 0 } : null; };
// the words of an intent as its member wrote or received them: without the lines that only wire it, and without the joiner
// The words of an intent that was written here, names put back already: without the lines at its foot that only wire it or
// account for it, and, for what its member wrote, without the references a line opens with (the agent it asks)
function heldWords(text, own) {
  let lines = String(text || '').replace(/[​⁠]/g, '').split('\n');
  const opens = l => /^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]/.test(l);
  if (own) lines = lines.map(l => l.replace(/^[ \t]*(?:[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_.]+[ \t,]*)+/, ''));
  else while (lines.length && (opens(lines[lines.length - 1]) || !lines[lines.length - 1].trim())) lines.pop();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const wordsOf = body => outer(String(body || '').split('\n').filter((l, i) => !(i === 0 && l.endsWith(WJ)) && !/^[ \t]*[^\sA-Za-z0-9@#]{0,2}[@#][0-9]+(?:[ \t]+[a-z]:[0-9]+(?::[0-9]+)?)?[ \t]*$/.test(l)).join('\n')).replace(/\n{3,}/g, '\n\n').trim();

const DAY$ = require('../numbers')({ member: 'IntentsImportedADay', fresh: 'IntentsImportedADayByANewAccount', admin: 'IntentsImportedADayByAnAdministrator' });
module.exports = ({ context, pool, q, pub, keys, ai, reads = async rows => ({ bodies: new Map(rows.map(r => [String(r.id), r.body])) }), admin = () => false, fresh = async () => false, moved = () => {}, log = () => {}, spaces = async _me => [] }) => {      // spaces: the ones a member is in (spaces.js)
  const { Say } = pub;
  async function write(work) {                               // one change, under the ledger's writer lock
    return together(pool, work);
  }
  // Of these intents, the ones the member may read. An AI model writes for many: what it answered somebody else in private, under
  // an intent of this member's or named by its number, is not theirs to take along
  const open = async (rows, me) => { const { bodies } = await reads(rows, me); return rows.filter(r => typeof bodies.get(String(r.id)) === 'string'); };
  const known = () => made('the entities of My Data', async () => {                                   // the app and its two lists, as the ledger has them
    const at = await idsOf(q, Object.values(BORN)), of = h => N(at[h.toLowerCase()]) || 0, v = { app: of(BORN.app), imports: of(BORN.imports), files: of(BORN.files) };
    return v;
  });
  const ready = async () => { const k = await known(); if (!k.imports) throw new Say(Sx('SayMyDataIsNotSetUpOnThisLedgerYet514j', "{My Data} is not set up on this {ledger} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };

  // The services, as this ledger has them: each with its AI app, and whether this member has connected it. Connected first.
  async function providers(me) {
    const apps = await ai.apps().catch(() => []), mine = new Set((me ? await ai.mine(me).catch(() => []) : []).map(a => N(a.id)));
    return PROVIDERS.map((p, i) => { const a = p.born ? apps.find(x => x.born === p.born) : null;
      return p.born && !a ? null : { key: p.key, reads: p.reads, order: i, app: a ? { id: N(a.id), handle: a.handle, name: a.name, cover: a.cover || '' } : null, connected: !!a && mine.has(N(a.id)) }; })
      .filter(Boolean).sort((a, b) => (b.connected ? 1 : 0) - (a.connected ? 1 : 0) || a.order - b.order);
  }
  const provider = async (me, key) => (await providers(me)).find(p => p.key === String(key || '')) || null;

  // A member's imports, newest first: [{ id, handle, name, provider, at, files: [{ url, bytes }] }]
  async function importsOf(me, run = q) {
    const k = await known(); if (!k.imports || !me) return [];
    return (await run(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, l.value, (SELECT c.time FROM mench.chains c WHERE c.id = u.id) AS at,
        (SELECT json_agg(json_build_array(f.value, f.num) ORDER BY f.id) FROM mench.links f WHERE f.entity_in = $3 AND f.entity_out = u.id AND f.type = $2 AND f.intent_in IS NULL AND f.intent_out IS NULL) AS files
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL AND u.creator = $4 ORDER BY u.id DESC LIMIT $5`, [k.imports, INCLUDE, k.files || 0, me.id, MOST.imports]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, provider: String(r.value || '').split(' ')[0], at: r.at, files: (r.files || []).filter(f => f[0]).map(f => ({ url: String(f[0]), bytes: N(f[1]) || 0 })) }));
  }
  // what each import holds, read from the intents that reference it: import id → { chat: { roots, intents }, doc, memory, instructions }
  async function holds(me, ids) {
    const out = new Map(ids.map(id => [N(id), {}])), name = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v, k]));
    if (ids.length) for (const r of await q(`SELECT l.entity_in AS imp, left(l.value, 1) AS kind, count(*)::int AS roots,
        coalesce(sum((SELECT count(*) FROM mench.links n WHERE n.intent_in = l.intent_in AND n.type = $3 AND n.entity_in IS NULL AND n.entity_out IS NULL)), 0)::int AS intents
      FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.creator = $2 GROUP BY 1, 2`, [ids, me.id, NEXT]))
      if (name[r.kind] && out.has(N(r.imp))) out.get(N(r.imp))[name[r.kind]] = { roots: r.roots, intents: r.intents };
    return out;
  }

  /* ---------- how much a member may bring in a day ---------- */
  const spent = new Map();                                   // member → { at, n }: read from the ledger once a minute, added to as this server writes
  const capOf = async me => (admin(me) ? DAY$.admin : await fresh(me).catch(() => false) ? DAY$.fresh : DAY$.member);
  async function spentToday(me) {
    const had = spent.get(me.id);
    if (had && Date.now() - had.at < 60000) return had.n;
    const [cut] = await q(`SELECT id FROM mench.chains WHERE time > now() - interval '24 hours' ORDER BY time, id LIMIT 1`);
    const [r] = cut ? await q(`SELECT count(*)::int AS n FROM mench.chains c WHERE c.creator = $1 AND c.id >= $2 AND c.type = $3 AND c.entity_in = $1 AND c.intent_in IS NOT NULL`, [me.id, cut.id, ANY]) : [{ n: 0 }];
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
    const imports = list.map(x => { const c = counts.get(x.id) || {}, n = v => (c[v] ? c[v].roots : 0), p = v => (c[v] ? c[v].intents : 0);
      total.chat += n('chat'); total.messages += p('chat'); total.doc += n('doc'); total.memory += p('memory'); total.instructions += p('instructions');
      return { id: String(x.id), handle: x.handle, provider: x.provider, at: x.at, chats: n('chat'), messages: p('chat'), docs: n('doc'), memory: p('memory'), instructions: p('instructions'), files: x.files.map(f => ({ url: pathOf(f.url), bytes: f.bytes })) }; });
    return { ok: true, ready: !!k.imports, providers: ps.map(p => ({ key: p.key, reads: p.reads, connected: p.connected, app: p.app ? { handle: p.app.handle, name: p.app.name, cover: p.app.cover } : null })), imports, total, about: await abouts(me), words: { of: theirs.wordsOf('gemini'), asked: theirs.wordsOf('asked'), other: theirs.wordsOf('other') },      // what a line of Google's activity begins with, for the reader in the browser
      limits: { day: await capOf(me), left: await leftToday(me), turns: MOST.turns, piece: MOST.piece, body: MOST.body, items: MOST.items, ids: MOST.ids } };
  }
  // what a line may be about, beside its member: the spaces they are in
  const abouts = async me => (await spaces(me)).filter(t => t.opens).map(t => ({ id: String(t.id), handle: t.handle, name: t.name || t.handle }));
  // how many conversations a member has brought in: the number beside My Data in the left menu
  async function total(me) {
    const mine = await mineIds(me); if (!mine.length) return 0;
    return N((await q(`SELECT count(*)::int AS n FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.creator = $2 AND l.value LIKE 'c:%'`, [mine, me.id]))[0].n);
  }
  const owns = async (me, id) => !!me && !!(await importOf(me, id));
  // The SQL that says an intent of the member's is a conversation they brought in: `a` names a row of mench.intents, `list` the
  // parameter that holds the ids of their imports
  const BROUGHT = (a, list) => `EXISTS (SELECT 1 FROM mench.links i WHERE i.intent_in = ${a}.id AND i.entity_in = ANY(${list}::bigint[]) AND i.entity_out IS NULL AND i.intent_out IS NULL AND left(i.value, 2) = 'c:')`;
  // Which of these intents are conversations the member brought in, and of each: how many answers it leads to, who wrote
  // them, which service it came from and when it began there. intent id → { answers, who: [entity ids], provider, at }
  async function broughtAmong(me, ids) {
    const out = new Map(), list = await importsOf(me);
    if (!ids.length || !list.length) return out;
    const prov = new Map(list.map(x => [x.id, x.provider])), apps = (await ai.apps().catch(() => [])).map(a => N(a.id));
    for (const r of await q(`SELECT i.intent_in AS root, i.entity_in AS imp, i.value,
          (SELECT count(*) FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out WHERE l.intent_in = i.intent_in AND l.type = $4 AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.creator = ANY($5::bigint[]))::int AS answers,
          (SELECT array_agg(DISTINCT b.creator) FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out WHERE l.intent_in = i.intent_in AND l.type = $4 AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.creator = ANY($5::bigint[])) AS who
        FROM mench.links i WHERE i.intent_in = ANY($1::bigint[]) AND i.entity_in = ANY($2::bigint[]) AND i.creator = $3 AND i.entity_out IS NULL AND i.intent_out IS NULL AND left(i.value, 2) = 'c:'`, [ids, list.map(x => x.id), me.id, NEXT, apps]))
      out.set(String(r.root), { answers: r.answers, who: (r.who || []).map(N), provider: prov.get(N(r.imp)) || '', at: (markRead(r.value) || { at: 0 }).at });
    return out;
  }
  const pathOf = url => { const m = /^https?:\/\/[^/]+(\/.*)$/.exec(String(url || '')); return m ? m[1] : String(url || ''); };

  // An import begins: the entity that stands for it, made once for a file. `print`: the file's fingerprint as the page
  // works it out (its size and a hash of its two ends), or nothing for what is pasted, which is one import a service.
  async function begin(site, me, body) {
    mayUse(me);
    const k = await ready(), p = await provider(me, body && body.provider);
    if (!p) throw new Say(Sx('SayThatIsNotAServiceMyDataKnows51fn', "That is not a service {My Data} knows"));
    const print = /^\d{1,15}:[0-9a-f]{64}$/.test(String((body && body.print) || '')) ? String(body.print) : 'pasted', K = await keys();
    const value = p.key + ' ' + sitekey.blind(K, 'mydata', me.id + ':' + p.key + ':' + print);
    const find = run => run(`SELECT u.id, u.handle FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.value = $3 AND u.creator = $4 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY u.id LIMIT 1`, [k.imports, INCLUDE, value, me.id]);
    const [had] = await find(q);
    if (had) return { ok: true, import: { id: String(had.id), handle: had.handle }, again: true };
    if ((await importsOf(me)).length >= MOST.imports) throw new Say(Sx('SayAMemberKeepsImportsAtTheMostTakeOneBackFirst1rmv', "{A member} keeps {} imports at the most. Take one back first", MOST.imports));
    const name = p.app ? Sx('SayImport4hhd', "{} import", p.app.name) : Sx('SayImportFromAnotherService', "Import from another service");
    const made = await write(async run => {
      const [again] = await find(run); if (again) return { id: N(again.id), handle: again.handle, again: true };
      let handle = '';
      do { handle = 'Import' + crypto.randomBytes(5).toString('hex').toUpperCase(); } while ((await run(`SELECT 1 FROM mench.entities WHERE lower(handle) = lower($1)`, [handle])).length);
      const about = Sx('SayAnImportFromAnotherAIServiceMadeWithMyDataTh39n0', "An import from another AI service, made with {My Data}. The {intents} it wrote are limited to the {member} who brought it in.");
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [N(site.id), me.id, ENTITY, '@' + handle + '\nfar fa-file-import\n' + name.replace(/\s+/g, ' ') + '\n' + about]);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6)`, [N(site.id), me.id, INCLUDE, k.imports, id, value]);
      return { id: N(id), handle };
    });
    moved(); if (!made.again) log('[mydata] member ' + me.id + ' began an import from ' + p.key + ': entity ' + made.id);
    return { ok: true, import: { id: String(made.id), handle: made.handle }, again: !!made.again };
  }
  // one of the member's own imports, by its id: { id, handle, provider } or null
  async function importOf(me, id, run = q) {
    if (!/^\d{1,18}$/.test(String(id || ''))) return null;
    const k = await known(); if (!k.imports) return null;
    const [r] = await run(`SELECT u.id, u.handle, u.version, l.id AS link, l.value FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND l.entity_out = $3 AND u.creator = $4 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 1`, [k.imports, INCLUDE, N(id), me.id]);
    return r ? { id: N(r.id), handle: r.handle, version: r.version, link: N(r.link), provider: String(r.value || '').split(' ')[0] } : null;
  }
  const blindOf = (K, me, prov, kind, id) => sitekey.blind(K, 'mydata', me.id + ':' + prov + ':' + kind + ':' + String(id).slice(0, 300));
  const MARKED = (a, letter, list) => `left(${a}.value, 2) = '${letter}:' AND split_part(${a}.value, ':', 2) = ANY(${list}::text[])`;      // a link whose mark is of this kind and names one of these
  const mineIds = async (me, run = q) => (await importsOf(me, run)).map(x => x.id);
  // the intent that holds one conversation of the member's, and the intents it leads to in order
  async function rootOf(run, me, mine, kind, blind) {
    const [r] = mine.length ? await run(`SELECT l.intent_in AS intent, l.entity_in AS imp, l.value FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = ANY($1::bigint[]) AND ${MARKED('l', KINDS[kind], '$2')} AND l.creator = $3 AND p.creator = $3 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id LIMIT 1`, [mine, [blind], me.id]) : [];
    if (!r) return null;
    const leads = (await run(`SELECT intent_out FROM mench.links WHERE intent_in = $1 AND type = $2 AND entity_in IS NULL AND entity_out IS NULL ORDER BY ${ledgerOrder.LEADS('')}`, [r.intent, NEXT])).map(x => N(x.intent_out));
    return { intent: N(r.intent), imp: N(r.imp), mark: String(r.value), leads };
  }
  // The lists that hold what a service remembered or was told, oldest first: one that is full goes on in the next. { lists, next: the mark of the one that is not there yet }
  async function listsOf(run, me, mine, K, prov, kind) {
    for (let lists = [], n = 1; ; n++) { const next = blindOf(K, me, prov, kind, kind + (n > 1 ? '~' + n : '')), root = await rootOf(run, me, mine, kind, next); if (!root) return { lists, next }; lists.push(root); }
  }
  const firstOf = text => outer(String(text || '').split('\n')[0]).trim().toLowerCase();      // what tells one line from another: its own words, without what this file adds under them
  const linesOf = async (run, lists) => { const ids = lists.flatMap(l => l.leads); return new Set(ids.length ? (await run(`SELECT body FROM mench.intents WHERE id = ANY($1::bigint[]) AND body IS NOT NULL`, [ids])).map(r => firstOf(wordsOf(r.body))) : []); };
  // Which of these conversations are on the ledger already, and how far: { id: how many of its messages }. One not there is left out. `lines`: the lines that are, in short
  async function have(site, me, body) {
    mayUse(me);
    const p = await provider(me, body && body.provider); if (!p) throw new Say(Sx('SayThatIsNotAServiceMyDataKnows51fn', "That is not a service {My Data} knows"));
    if (body.lines) { const K = await keys(), mine = await mineIds(me), all = []; for (const kind of LISTS) all.push(...(await listsOf(q, me, mine, K, p.key, kind)).lists); return { ok: true, lines: [...await linesOf(q, all)], left: await leftToday(me) }; }
    const kind = KINDS[body.kind] ? body.kind : 'chat', ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, MOST.ids).map(x => String(x).slice(0, 300)), K = await keys(), mine = await mineIds(me);
    const by = new Map(ids.map(id => [blindOf(K, me, p.key, kind, id), id])), out = {};
    if (by.size && mine.length) for (const r of await q(`SELECT split_part(l.value, ':', 2) AS blind, (SELECT count(*) FROM mench.links n WHERE n.intent_in = l.intent_in AND n.type = $4 AND n.entity_in IS NULL AND n.entity_out IS NULL)::int AS n
        FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND ${MARKED('l', KINDS[kind], '$2')} AND l.creator = $3 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL`, [mine, [...by.keys()], me.id, NEXT]))
      if (by.has(r.blind)) out[by.get(r.blind)] = Math.max(out[by.get(r.blind)] || 0, r.n);
    return { ok: true, have: out, left: await leftToday(me) };
  }

  /* ---------- writing what was brought in ---------- */
  // One piece of one conversation, document or list, in one change of the ledger: the intents of its messages, then the
  // intent that leads to them, written the first time and led on from there after. A piece that does not begin where the
  // ledger stands is not written: the page is told where it stands and sends from there, which is how an import that
  // was interrupted goes on, and how a conversation that has grown is topped up.
  async function one(site, me, c, it) {
    const kind = KINDS[it.kind] ? it.kind : 'chat', id = String(it.id || '').slice(0, 300), list = (Array.isArray(it.messages) ? it.messages : []).slice(0, MOST.turns);
    if (!id) throw new Say(Sx('SayAConversationWithNoNameOfItsOwnCannotBeBroug0773', "{A conversation} with no name of its own cannot be brought in"));
    if (kind === 'chat' && !c.app) throw new Say(Sx('SayConversationsAreBroughtInForAServiceThatHasA1q47', "{Conversations} are brought in for a service that has {an AI model} here"));
    const listKind = LISTS.includes(kind), about = listKind && it.about && N(it.about) !== N(me.id) ? N(it.about) : N(me.id);
    if (about !== N(me.id) && !c.about.has(about)) throw new Say(Sx('SayALineIsAboutYouOrAboutASpaceYouAreIn3sy2', "A line is about you, or about {a space} you are in"));
    const day = t => (listKind && N(t) > 0 && N(t) < 4e12 ? new Date(N(t)).toISOString().slice(0, 10) : '');
    const msgs = list.map(m => ({ r: m && m.r === 'a' && kind === 'chat' ? 'a' : 'u', t: whole(m && m.t).trim(), day: day(m && m.at) })).filter(m => m.t);
    if (msgs.some(m => m.t.length > MOST.piece)) throw new Say(Sx('SayAMessageIsLongerThanAnIntentHolds', "{A message} is longer than {an intent} holds"));
    const began = N(it.at) > 0 && N(it.at) < 4e12 ? Math.floor(N(it.at) / 1000) : 0;
    return write(async run => {
      const mine = await mineIds(me, run); let todo = msgs, root = null, blind = '';
      if (listKind) {                                        // a list has no order to go on from: what any of them holds already is passed over, and the rest goes in the first with room for it
        const { lists, next } = await listsOf(run, me, mine, c.K, c.imp.provider, kind), had = await linesOf(run, lists);
        todo = msgs.filter(m => { const first = firstOf(messageText(me.id, m.t)); if (had.has(first)) return false; had.add(first); return true; });
        root = lists.find(l => l.leads.length + todo.length <= MOST.turns) || null; blind = next;
      } else root = await rootOf(run, me, mine, kind, blind = blindOf(c.K, me, c.imp.provider, kind, id));
      const leads = root ? root.leads : [], mark = root ? root.mark : KINDS[kind] + ':' + blind + (kind === 'chat' && began ? ':' + began : '');      // (a mark once written is kept as it is: the intent goes on, and its link with it)
      if (!listKind && N(it.from) !== leads.length) return { id, have: leads.length, wrote: 0, moved: true };
      if (leads.length + todo.length > MOST.turns) throw new Say(Sx('SayAnIntentLeadsToIntentsAtTheMost2c1i', "{An intent} leads to {} {intents} at the most", MOST.turns));
      const first = root || !todo.length ? 0 : 1;            // a conversation that is not here yet is an intent too: the one that leads to its messages
      if (todo.length + first > c.left) throw new Say(Sx('SayThatIsAllYouCanBringInTodayIntentsADayTheRes09p4', "That is all you can bring in today: {} {intents} a day. The rest can be brought in tomorrow, from where it stopped", c.cap));
      let chains = 0; const made = [];
      for (const m of todo) {
        const text = messageText(me.id, m.t + (m.day ? '\n\n' + Sx('SayAsHadItOn2n79', "As {} had it on {}", c.name, m.day) : ''), { refs: listKind ? [about] : [], named: m.r === 'a' && c.app ? c.app.name : Sx('SayCode', "Code") });
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, as: m.r === 'a' ? c.app.id : undefined, text, language: 'en' });
        if (!res.limited) throw new Error('An intent brought in with My Data was not limited to its member');      // never written in the open: the whole change is taken back
        made.push(res.id); chains += res.chains;
      }
      if (!root && !made.length) return { id, have: 0, wrote: 0 };
      if (root && !made.length) return { id, have: leads.length, wrote: 0 };
      const all = [...leads, ...made], said = saidOf(c, kind, it, all.length);
      const extra = kind === 'doc' && it.knowledge ? [N(me.id)] : [];
      const title = oneLine(it.title) || (kind === 'memory' ? Sx('SayWhatRemembered91hs', "What {} remembered", c.name) : kind === 'instructions' ? Sx('SayWhatYouToldToDo7bgd', "What you told {} to do", c.name)
        : /^\d{4}-\d{2}-\d{2}$/.test(String(it.day || '')) ? Sx('SayOn2yf6', "{} on {}", c.name, it.day) : Sx('SayAConversationWith7tdm', "{A conversation} with {}", c.name));
      const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, edit: root ? root.intent : undefined, language: 'en',
        text: rootText({ me: me.id, imp: root ? root.imp : c.imp.id, mark, title, extra, leads: all, said }) });
      if (!res.limited) throw new Error('An intent brought in with My Data was not limited to its member');
      return { id, intent: res.hashtag, have: all.length, wrote: made.length, intents: made.length + first, chains: chains + res.chains };
    });
  }
  // the line a conversation says of itself, in words: where it came from, when it began, how long it is
  function saidOf(c, kind, it, n) {
    const day = N(it.at) > 0 ? new Date(N(it.at)).toISOString().slice(0, 10) : '', model = oneLine(it.model, 60), more = oneLine(it.summary, 1500);
    const lead = kind === 'chat' ? (day ? Sx('SayBroughtInFromWithMyDataItBeganOn8653', "Brought in from {} with {My Data}. It began on {}.", c.name, day) : Sx('SayBroughtInFromWithMyData92ys', "Brought in from {} with {My Data}.", c.name))
      : kind === 'doc' ? Sx('SayADocumentBroughtInFromWithMyData5e49', "A document brought in from {} with {My Data}.", c.name) : Sx('SayBroughtInFromWithMyData92ys', "Brought in from {} with {My Data}.", c.name);
    return [lead + ' ' + (kind === 'chat' ? Sx('SayMessages3r64', "{} {messages}.", n) : kind === 'doc' ? Sx('SayParts1jhz', "{} parts.", n) : Sx('SayLines2pkh', "{} lines.", n)) + (model ? ' ' + Sx('SayModel4fm9', "{Model}: {}.", model) : ''), ...(more ? [more] : [])].join('\n\n');
  }
  // What a request brings: a few pieces, each written in a change of its own. One that the ledger refuses says why and
  // the rest are still written. { ok, items: [{ id, intent, have, wrote, intents, error }], left }: wrote is how many of the
  // pieces sent were written, intents how many intents that made (one more where the conversation itself is new).
  async function bring(site, me, body) {
    mayUse(me);
    await ready();
    const imp = await importOf(me, body && body.import); if (!imp) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    const p = await provider(me, imp.provider), K = await keys(), cap = await capOf(me);
    const c = { imp, K, cap, app: p && p.app ? p.app : null, name: p && p.app ? p.app.name : Sx('SayAnotherAIService7m2j', "another AI service"), left: await leftToday(me), about: new Set((await abouts(me)).map(a => N(a.id))) };
    const out = []; let chains = 0, intents = 0;
    for (const it of (Array.isArray(body.items) ? body.items : []).slice(0, MOST.items)) {
      if (!it || typeof it !== 'object') continue;
      try { const r = await one(site, me, c, it); out.push(r); chains += r.chains || 0; intents += r.intents || 0; c.left -= r.intents || 0; took(me, r.intents || 0); }
      catch (e) { if (!(e instanceof Say)) throw e; out.push({ id: String(it.id || '').slice(0, 300), error: e.message, full: c.left <= 0 || undefined }); }
    }
    if (chains) { moved(); log('[mydata] member ' + me.id + ' brought in ' + intents + ' intents in ' + chains + ' chains from ' + imp.provider); }
    return { ok: true, items: out, left: Math.max(0, c.left) };
  }

  /* ---------- the file itself, kept ---------- */
  // A file of an import was kept in the site's file store, sealed (media.js): the link that says where. An export that comes in parts keeps each of them; the same file is kept once.
  async function fileKept(site, me, id, kept) {
    const k = await ready(), imp = await importOf(me, id);
    if (!imp || !k.files) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    return write(async run => {
      if ((await run(`SELECT 1 FROM mench.links WHERE entity_in = $1 AND entity_out = $2 AND type = $3 AND intent_in IS NULL AND intent_out IS NULL AND value = $4 LIMIT 1`, [k.files, imp.id, INCLUDE, kept.url])).length) return { ok: true, chains: 0, bytes: kept.bytes };
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7)`, [N(site.id), me.id, INCLUDE, k.files, imp.id, kept.bytes, kept.url]);
      return { ok: true, chains: 1, bytes: kept.bytes };
    });
  }
  // May this member open the sealed file of this name? Only the one whose import it is the file of.
  async function fileMay(me, name) {
    const k = await known(); if (!me || !k.files || !/^s[0-9a-f]{64}\.(zip|json)$/.test(String(name || ''))) return false;
    return (await q(`SELECT 1 FROM mench.links f JOIN mench.entities u ON u.id = f.entity_out WHERE f.entity_in = $1 AND f.type = $2 AND f.intent_in IS NULL AND f.intent_out IS NULL AND f.value LIKE '%/' || $3 AND u.creator = $4 LIMIT 1`, [k.files, INCLUDE, name, me.id])).length > 0;
  }
  // The kept files of a member, for Drive, an import a row: { n, rows: [{ id, handle, name, provider, url (where it is one file), bytes, at }] }
  async function files(me, before = 0, most = 30) {
    const all = (await importsOf(me)).filter(x => x.files.length);
    return { n: all.length, rows: all.filter(x => !before || x.id < N(before)).slice(0, most).map(x => ({ id: String(x.id), handle: x.handle, name: x.name, provider: x.provider, url: x.files.length === 1 ? pathOf(x.files[0].url) : '', bytes: x.files.reduce((t, f) => t + f.bytes, 0), at: x.at })) };
  }

  /* ---------- taking an import back ---------- */
  // A step of it: the intents the import wrote are voided, the messages of a conversation and then the intent that held them,
  // a hundred or so at a time, and when none is left the import itself is taken off its lists. Asked once more first.
  // Only an intent this member brought in is voided: one they wrote, or one written in an AI app's name that their own link limits to them.
  async function remove(site, me, body) {
    mayUse(me);
    const imp = await importOf(me, body && body.import); if (!imp) throw new Say(Sx('SayThatImportIsNotYours', "That import is not yours"));
    const count = async run => N((await run(`SELECT count(*)::int AS n FROM mench.links l WHERE l.entity_in = $1 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.creator = $2`, [imp.id, me.id]))[0].n);
    if (body.confirmed !== true) return { ok: false, confirm: true, roots: await count(q) };
    const apps = (await ai.apps().catch(() => [])).map(a => N(a.id));
    const r = await write(async run => {
      const roots = await run(`SELECT DISTINCT l.intent_in AS intent FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.creator = $2 AND p.creator = $2 ORDER BY 1 DESC LIMIT 40`, [imp.id, me.id]);
      let chains = 0, intents = 0;
      const drop = async intent => {
        const links = await run(`SELECT id FROM mench.links WHERE intent_in = $1 OR intent_out = $1 ORDER BY id`, [intent]), [p] = await run(`SELECT version FROM mench.intents WHERE id = $1`, [intent]);
        for (const id of [...links.map(x => x.id), ...(p ? [p.version] : [])]) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), me.id, VOID, id]); chains++; }
        intents++;
      };
      for (const root of roots) {
        if (intents >= MOST.step) break;
        const led = await run(`SELECT n.intent_out AS intent FROM mench.links n JOIN mench.intents p ON p.id = n.intent_out WHERE n.intent_in = $1 AND n.type = $2 AND n.entity_in IS NULL AND n.entity_out IS NULL
            AND (p.creator = $3 OR (p.creator = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.type = $5 AND m.entity_in = $3 AND m.creator = $3 AND m.entity_out IS NULL AND m.intent_out IS NULL)))
          ORDER BY ${ledgerOrder.BACK('n')} LIMIT $6`, [root.intent, NEXT, me.id, apps, ANY, MOST.step - intents]);
        for (const x of led) await drop(N(x.intent));
        if (intents >= MOST.step) break;
        const [more] = await run(`SELECT count(*)::int AS n FROM mench.links n JOIN mench.intents p ON p.id = n.intent_out WHERE n.intent_in = $1 AND n.type = $2 AND n.entity_in IS NULL AND n.entity_out IS NULL
            AND (p.creator = $3 OR (p.creator = ANY($4::bigint[]) AND EXISTS (SELECT 1 FROM mench.links m WHERE m.intent_in = p.id AND m.type = $5 AND m.entity_in = $3 AND m.creator = $3 AND m.entity_out IS NULL AND m.intent_out IS NULL)))`, [root.intent, NEXT, me.id, apps, ANY]);
        if (!more.n) await drop(N(root.intent));               // (what it still leads to and was not brought in by this member stays, and so the intent goes without it)
      }
      const left = await count(run);
      if (!left) {                                           // nothing of it is left: the import comes off its lists, its file can no longer be opened, and the entity that stood for it goes (as an entity its maker removes does, manage.js)
        const own = await run(`SELECT id FROM mench.links WHERE entity_out = $1 OR entity_in = $1 ORDER BY id`, [imp.id]), [u] = await run(`SELECT version FROM mench.entities WHERE id = $1 AND creator = $2`, [imp.id, me.id]);
        for (const id of [...own.map(l => l.id), ...(u ? [u.version] : [])]) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), me.id, VOID, id]); chains++; }
      }
      return { chains, intents, left };
    });
    moved(); spent.delete(me.id);
    log('[mydata] member ' + me.id + ' took back ' + r.intents + ' intents of import ' + imp.id + ' in ' + r.chains + ' chains' + (r.left ? ', ' + r.left + ' conversations left' : ': the import is gone'));
    return { ok: true, intents: r.intents, left: r.left, done: !r.left };
  }

  /* ---------- the other way: what a member has, to take to another service ---------- */
  // The member's conversations with AI agents, newest first, each with its messages in order: the ones brought in (the
  // intents their first intent leads to), and the ones held here (their own intent that asks an agent, and every answer and
  // reply under it). { rows: [{ id, title, at, by, messages: [{ r, t, at, by }] }], more }
  async function chats(me, { before = '', n = 20 } = {}) {
    mayUse(me);
    const from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0, most = Math.min(Math.max(N(n) || 20, 1), 40), REPLY = ANSWERS;
    const apps = await ai.apps().catch(() => []), ids = new Set(apps.map(a => N(a.id)));
    for (const a of apps.filter(x => x.service)) for (const v of await ai.listedOn(a).catch(() => [])) ids.add(N(v.id));
    const all = [...ids], mine = await mineIds(me), nameOf = new Map();
    if (!all.length) return { ok: true, rows: [], more: null };
    const roots = await q(`SELECT p.id, p.hashtag, p.body, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at,
        (SELECT i.value FROM mench.links i WHERE i.intent_in = p.id AND i.entity_in = ANY($4::bigint[]) AND i.entity_out IS NULL AND i.intent_out IS NULL AND left(i.value, 2) = 'c:' ORDER BY i.id LIMIT 1) AS mark
      FROM mench.intents p WHERE p.creator = $1 AND p.body IS NOT NULL AND ($5::bigint = 0 OR p.id < $5)
        AND (${BROUGHT('p', '$4')} OR (EXISTS (SELECT 1 FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = ANY($2::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL)
          AND NOT EXISTS (SELECT 1 FROM mench.links r JOIN mench.intents o ON o.id = r.intent_out WHERE r.intent_in = p.id AND r.type = ANY($3::bigint[]) AND r.entity_in IS NULL AND o.creator = ANY($2::bigint[]))))
      ORDER BY p.id DESC LIMIT $6`, [me.id, all, REPLY, mine.length ? mine : [0], from, most + 1]);
    const page = roots.slice(0, most), rows = [];
    const who = async id => { if (!nameOf.has(id)) { const [u] = await q(`SELECT coalesce(nullif(name, ''), handle) AS name FROM mench.entities WHERE id = $1`, [id]); nameOf.set(id, u ? u.name : ''); } return nameOf.get(id); };
    const said = async (bodies, own) => { const names = await pub.lookup(q, bodies.map(b => b || ''), []); return bodies.map(b => heldWords(pub.named(String(b || ''), names), own)); };
    const stamp = t => new Date(t).getTime();
    for (const r of page) {
      const messages = []; let by = '', title = '';
      const began = r.mark ? (markRead(r.mark) || { at: 0 }).at : 0;
      if (r.mark) {                                          // brought in: the intents it leads to, in their order, each as it came, under the time it began at its service
        for (const x of await open(await q(`SELECT b.id, b.body, b.creator, (SELECT time FROM mench.chains c WHERE c.id = b.id) AS at FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out
            WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.body IS NOT NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT $3`, [r.id, NEXT, MOST.turns]), me)) {
          const ai$ = ids.has(N(x.creator)); if (!ai$ && N(x.creator) !== me.id) continue;
          const t = wordsOf(x.body); if (!t) continue;
          if (ai$ && !by) by = await who(N(x.creator));
          messages.push({ r: ai$ ? 'a' : 'u', t, at: began || stamp(x.at), ...(ai$ ? { by: await who(N(x.creator)) } : {}) });
        }
        title = oneLine(wordsOf(r.body).split('\n')[0]);
      } else {                                               // held here: the member's intent, every answer and reply under it, and the ideas an answer leads to
        const under = await q(`WITH RECURSIVE t AS (SELECT $1::bigint AS id, 0 AS depth UNION ALL SELECT l.intent_in, t.depth + 1 FROM t JOIN mench.links l ON l.intent_out = t.id AND l.type = ANY($2::bigint[]) AND l.entity_in IS NULL AND l.intent_in IS NOT NULL WHERE t.depth < 40)
            SELECT b.id, b.body, b.creator, (SELECT time FROM mench.chains c WHERE c.id = b.id) AS at FROM mench.intents b WHERE b.id IN (SELECT id FROM t) AND b.body IS NOT NULL ORDER BY b.id LIMIT 400`, [r.id, REPLY]);
        const kept = await open(under.filter(x => ids.has(N(x.creator)) || N(x.creator) === me.id), me);      // what somebody else wrote under it is theirs, and is left out
        const ideas = new Map();
        const led = kept.length ? await open(await q(`SELECT l.intent_in AS up, b.id, b.body, b.creator FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out JOIN mench.intents a ON a.id = l.intent_in AND a.creator = b.creator
            WHERE l.intent_in = ANY($1::bigint[]) AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.body IS NOT NULL ORDER BY l.intent_in, ${ledgerOrder.LEADS('l')}`, [kept.filter(x => ids.has(N(x.creator))).map(x => x.id), NEXT]), me) : [];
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
    const [p] = list.length && /^[A-Za-z0-9]{1,55}$/.test(name) ? await q(`SELECT p.id, p.hashtag, p.body, i.entity_in AS imp, i.value FROM mench.intents p
        JOIN mench.links i ON i.intent_in = p.id AND i.entity_in = ANY($2::bigint[]) AND i.creator = $3 AND i.entity_out IS NULL AND i.intent_out IS NULL AND left(i.value, 2) IN ('c:', 'd:')
      WHERE lower(p.hashtag) = lower($1) AND p.creator = $3 AND p.body IS NOT NULL ORDER BY i.id LIMIT 1`, [name, list.map(x => x.id), me.id]) : [];
    if (!p) throw new Say(Sx('SayThatIsNotAConversationYouBroughtIn', "That is not {a conversation} you brought in"));
    const m = markRead(p.value) || { kind: 'c', at: 0 }, imp = list.find(x => x.id === N(p.imp)), prov = imp ? await provider(me, imp.provider) : null;
    const apps = await ai.apps().catch(() => []), isAi = new Set(apps.map(a => N(a.id))), names = new Map(apps.map(a => [N(a.id), a.name]));
    const rows = await open(await q(`SELECT b.id, b.hashtag, b.body, b.creator FROM mench.links l JOIN mench.intents b ON b.id = l.intent_out WHERE l.intent_in = $1 AND l.type = $2 AND l.entity_in IS NULL AND l.entity_out IS NULL AND b.body IS NOT NULL
      AND (b.creator = $3 OR b.creator = ANY($4::bigint[])) ORDER BY ${ledgerOrder.LEADS('l')} LIMIT $5`, [p.id, NEXT, me.id, [...isAi], MOST.turns]), me);
    const head = wordsOf(p.body).split('\n'), mine = await ai.mine(me).catch(() => []);
    return { ok: true, intent: p.hashtag, kind: m.kind === 'd' ? 'doc' : 'chat', title: head[0] || '', about: head.slice(1).join('\n').trim(), at: m.at || 0,
      provider: prov ? { key: prov.key, name: prov.app ? prov.app.name : '', handle: prov.app ? prov.app.handle : '', cover: prov.app ? prov.app.cover : '' } : null,
      messages: rows.map(x => ({ r: isAi.has(N(x.creator)) ? 'a' : 'u', by: isAi.has(N(x.creator)) ? names.get(N(x.creator)) || '' : '', t: wordsOf(x.body), hashtag: x.hashtag })).filter(x => x.t),
      agents: mine.map(a => ({ handle: a.handle, name: a.name, cover: a.cover || '' })) };
  }
  // What goes with every question of the member's, in words another service can be given: the intents they wrote that name them (context.js)
  async function memory(site, me) {
    mayUse(me);
    const [u] = await context.readEntities([N(me.id)], N(me.id)), got = u ? await context.entity(u, { me, them: { who: [N(me.id)], limits: '', stop: 0, far: false }, room: MOST.held, asker: true }) : { intents: [] };
    return { ok: true, memory: got.intents.map(x => heldWords(x.words, true)).filter(Boolean) };
  }

  return { BORN, PROVIDERS, MOST, known, state, total, owns, importIds: me => mineIds(me), BROUGHT, broughtAmong, conversation, begin, have, bring, fileKept, fileMay, files, remove, chats, memory, providers, leftToday };
};
Object.assign(module.exports, { BORN, PROVIDERS, KINDS, MOST, whole, inert, flat, outer, oneLine, messageText, rootText, markRead, wordsOf, heldWords });
