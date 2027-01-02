// App 7723776 on mench.com: Context (@Context). What Mench is, in full: https://mench.com/about
'use strict';
/* The context of any entity and of any intent, as an AI model is told it, and Optimize Context.

   What brings which context, how far it goes and who may be told it is said in one place (apps/7723776.context.js), and Mench holds all of it.
   Nothing is kept here and nothing is chosen here: this shows what that one rule gives.

     an entity   what an intent that references it brings, in the very words a model is told; each intent of it, with the entities it references, who
                reads it and how many answers it was told to; and, for a question typed into the page, which of them would be told. Of the member themselves also
                what goes with every question of theirs
     an intent     what an intent that leads to it brings; what a question in it would be told; and of an answer, what that one was told
     as text    /@Handle.md: what everyone may read of an entity, for a program and for an AI outside Mench. Of an app, all there is to know of it, as far as whoever asks may read it (apps/7723776.app.js), and of a chat Mench is built in, what the next one needs to go on (apps/7723776.chat.js)

   Two readings stand side by side where they differ: an answer everyone reads is told less than one its member alone reads.
   No model is asked for any of it, and no token is spent.

   Optimize Context spends tokens, so: only at its member's press, signed in on the site, never through a key, an agent or a loop; with their
   own key, on the model they choose; within their budget and guardrails (ai.aside); one question an intent; and what it took is written on
   the draft that came of it, an intent by that model limited to the member, referencing @OptimizeContext and the intent it rewrote. Only an intent
   the member wrote. The lines of it that begin with a reference are never sent and never changed. A new version is written only when the
   member presses Save after reading it (pub.publish, edit): the one before stays on Mench, archived. */
const mench = require('../interactions');
const often = require('../often');
const { made } = require('../memory'), code = require('./6287.code');
const { SAYS: ACTS } = require('./5699954');                      // how what a model read through a connection references @PMSActions
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ RewriteContextAsAsked: { needs: 'to do, own words, words', may: 'about', both: true } });      // what a model is told, as Mench has it
const { idsOf, typedOf, BORN: BIRTH } = require('../born');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in an intent: no sign in it references anything

const { INCLUDES_ANY: ANY, MENTION } = require('../ids');
const N = Number, WJ = '\u2060';
const BORN = { app: 'Context', optimize: 'OptimizeContext', line: 'AIConnectionsLine', read: 'PMSActions' };
const MOST = require('../numbers')({ hour: 'ContextsRewrittenAnHour', text: 'CharactersShownOfAnIntentInContext', title: 'CharactersInATitleInContext', whole: 'CharactersOfAWholeContext',
  asText: 'CharactersOfAnEntityAsText', ask: 'CharactersInAQuestionToContext', read: 'CharactersReadToRewrite', say: 'CharactersAskedOfARewrite',
  out: 'CharactersInARewrittenIntent' });      // characters; `hour`: the intents a member has rewritten in an hour

/* ---------- what needs no database ---------- */
const tokensOf = chars => Math.ceil(N(chars || 0) / 4);
const cut = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t; };
// a line of Mench's: one that begins with a reference (a limit, a kind, a field and its value, an intent it leads to)
const REF_LINE = /^[ \t]*[-+!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_]+(?![A-Za-z0-9_])/;
// An intent's words in two parts: what may be rewritten (its prose), and the lines that begin with a reference, kept as they are
function split(text) {
  const prose = [], refs = [];
  for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) (REF_LINE.test(line) ? refs : prose).push(line);
  return { prose: prose.join('\n').replace(/\n{3,}/g, '\n\n').trim(), refs: refs.map(l => l.trimEnd()) };
}
// the references a text makes, as their own words in lower case: '@handle' and '#hashtag'
const refsOf = text => new Set((String(text || '').match(/(?<![A-Za-z0-9_@#\u2060])[@#][A-Za-z0-9_]+/g) || []).map(s => s.toLowerCase()));
// What the model is told and shown: { system, text }. `tell`: what the option chosen asks for; `say`: the member's own words
const askFor = (prose, tell, say, about) => skill.both('RewriteContextAsAsked', { 'to do': tell, 'own words': say, about, words: prose });
// What came back, as words to stand in an intent: the lines the model was told not to write taken off, and any reference the
// intent did not make before made inert, so a model can make no new link. The ones the intent made stand as they were.
function versionOf(raw, had) {
  let s = whole(raw).replace(/^\s*```[a-z]*\n?/i, '').replace(/\n?```\s*$/, '').trim();
  s = s.replace(/^BEGIN\s*\n/, '').replace(/\nEND\s*$/, '').trim();
  const qm = /^(["“])([\s\S]*)(["”])$/.exec(s); if (qm && !/["“”]/.test(qm[2])) s = qm[2].trim();
  s = s.slice(0, MOST.out).split('\n').map(l => REF_LINE.test(l) ? inert(l) : l).join('\n');      // a line of its own that begins with a reference would be Mench's: never the model's
  return s.replace(/(?<![A-Za-z0-9_@#\u2060])([@#])([A-Za-z0-9_]+)/g, (m, sign, name) => had.has((sign + name).toLowerCase()) ? m : sign + WJ + name).trim();
}

// In SQL, whether an intent is what a model read through a connection: it references @PMSActions so (apps/5699954.js). `at`: which argument is that entity
const READ = (id, at) => `EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = ${id} AND x.entity_in = $${at} AND ${ACTS.at('x.value', 'read')} AND x.entity_out IS NULL AND x.intent_out IS NULL)`;

module.exports = ({ pool, q, pub, ai, context, past = async () => new Map(), guides = null, manage, under, readers, theirSpaces = async _me => [], app = null, log = () => {} }) => {
  const { Say } = pub, limited = async (/** @type {number[]} */ ids) => new Set([...await readers.limitsOf(ids)].filter(([, l]) => l).map(([id]) => String(id)));
  // the words of intents as a reader is told them. `only`: of what is kept to a few, no more than what is kept to these (what a member lets an AI app be told, apps/7694841.js)
  const readAs = async (/** @type {any[]} */ rows, /** @type {any} */ me, /** @type {number[] | null} */ only = null) => { const told = await app.reads(rows, me); if (!only) return told; for (const [id, l] of await readers.limitsOf(rows.map(r => N(r.id)))) if (l && !l.split(' ').map((/** @type {string} */ x) => N(x.split(':')[1])).filter(Boolean).every((/** @type {number} */ x) => only.includes(x))) told.delete(String(id)); return told; };
  const apps = app ? require('./7723776.app')({ q, split, limited, ...app, reads: readAs }) : null, chats = app ? require('./7723776.chat')({ q, split, ...app, reads: readAs }) : null;
  const known = () => made('the entities of Context', async () => { const at = await idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); });
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayContextIsNotSetUpOnThisMenchYet0h96', "{Context} is not set up on this {Mench} yet")); return k; };
  const onSite = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const pressed = often(() => MOST.hour);                                 // the intents a member had rewritten this hour
  const entityOf = async (id, reader = 0) => { const [u] = await context.readEntities([N(id)], reader); return u ? { ...u, about: String(u.bio).split('\n')[0].slice(0, 400) } : null; };
  const shown = rows => rows.map(r => ({ handle: r.handle, name: r.name || r.handle, cover: r.cover || '' }));
  const titleOf = text => oneLine(String(text || '').split('\n').find(l => l.trim() && !REF_LINE.test(l)) || String(text || '').split('\n')[0] || '', MOST.title).replace(/[@#]/g, '') || '-';
  const EVERYONE = { open: true }, ALONE = me => ({ who: [N(me.id)], limits: '', stop: 0, far: false });      // the two readings a page shows: an answer everyone reads, and one its member alone reads

  // ---------- the page ----------
  // the entity asked for, by its handle or its id: the handle it wears today, or the one it was born with
  async function find(typed, me = null) {
    const t = String(typed || '').trim().replace(/^@/, ''), mine = me ? N(me.id) : 0;
    if (!t) return null;
    if (/^\d{1,15}$/.test(t)) return entityOf(N(t), mine);
    if (!/^[A-Za-z0-9_.]{1,120}$/.test(t)) return null;
    const [r] = await mench.entities(q, { named: t }, 'id', '', 1);
    if (r) return entityOf(N(r.id), mine);
    const id = await typedOf(q, t); return id ? entityOf(id, mine) : null;
  }
  // an intent by its hashtag, with its words as this member (or a visitor) reads them; null where there is none, or it is not theirs to read
  async function intentAt(me, typed) {
    const tag = String(typed).trim().replace(/^#/, '').slice(0, 80);
    const [p] = /^[A-Za-z0-9]+$/.test(tag) ? await mench.intents(q, { with: { u: 'entity_creator' }, named: tag, body: mench.SOME }, `p.id, p.hashtag, p.body, p.entity_creator AS creator, u.handle AS by, coalesce(nullif(u.name, ''), u.handle) AS byname`) : [];
    const words = p ? await ai.readAs({ id: p.id, body: p.body, creator: p.creator }, me).catch(() => null) : null; return words === null || words === undefined ? null : { ...p, text: String(words) };
  }
  // of these intents: who reads each ('everyone', 'me' alone, 'some'), and how many answers each was told to
  async function about(ids, me) { const [lim, used] = await Promise.all([readers.limitsOf(ids), context.usedOf(ids)]), alone = me ? ANY + ':' + N(me.id) + ':' : ''; return id => { const l = lim.get(N(id)) || ''; return { reads: !l ? 'everyone' : l === alone ? 'me' : 'some', used: used.get(N(id)) || 0 }; }; }
  const rowsOf = async (got, me) => { const ids = got.intents.map(x => x.id), [say, refs] = await Promise.all([about(ids, me), context.namedIn(ids, me)]); return got.intents.map(x => ({ intent: x.intent, title: titleOf(x.words), text: cut(x.words, MOST.text), chars: x.words.length, tokens: tokensOf(x.words.length), by: x.by, mine: !!me && x.by === me.handle, when: x.time, pinned: x.pinned || undefined, runs: x.runs || undefined, of: x['part of'] || undefined, against: x.against || undefined, refs: refs.get(N(x.id)), ...say(x.id) })); };
  // What an AI is told, for an answer everyone reads and for one its member alone reads, each with its size: { open, mine }. `mine` only where it says more
  const sized = x => (x && x.text ? { text: x.text.replace(/\u2060/g, ''), tokens: tokensOf(x.text.length) } : null);
  const toldTo = (open, mine) => ({ open: sized(open), mine: mine && (!open || mine.text !== open.text) ? sized(mine) : null });
  /* The data of the page. `of`: an entity by its handle, or an intent by its #hashtag; `asked`: a question, to see which of the intents would be told;
     `all`: every intent of it, and not only as many as one answer is told */
  async function page(site, me, { of: typed = '', asked = '', all = false } = {}) {
    const k = await ready(), member = me && !me.viaKey ? me : null; asked = whole(String(asked || '')).slice(0, MOST.ask);
    const [app, opt, mine, how] = await Promise.all([entityOf(k.app), k.optimize ? entityOf(k.optimize) : null, member ? theirSpaces(member).catch(() => []) : [], member ? ai.depthOf(member).catch(() => 2) : 2]);
    const face = u => ({ handle: u.handle, name: u.name, cover: u.cover, about: u.about }), out = { ok: true, app: face(app), optimize: opt ? face(opt) : null, signedIn: !!member, asked,
      suggest: [...(member ? [{ handle: member.handle, name: member.name || member.handle, cover: member.cover || '', you: true }] : []), ...mine.map(p => ({ handle: p.handle, name: p.name, cover: p.cover || '', space: true }))], most: { say: MOST.say, ask: MOST.ask, hour: MOST.hour } };
    if (!String(typed || '').trim()) return out;
    if (/^\s*#/.test(String(typed))) return { ...out, ...await intentPage(member, typed) };
    const u = await find(typed, member); if (!u) return { ...out, missing: '@' + String(typed).replace(/^@/, '').slice(0, 60) };
    const { rooms } = await context.known(), room = all ? MOST.whole : rooms[how - 1], you = !!member && u.id === N(member.id), space = mine.find(p => N(p.id) === u.id), machine = (await context.parts([u.id])).has(u.id);
    out.entity = { ...face(u), space: !!space, runs: !!(space && space.runs), you };
    const [open, own, every, can] = machine ? [] : await Promise.all([context.entity(u, { them: EVERYONE, asked, room }), member ? context.entity(u, { me: member, them: ALONE(member), asked, room }) : null, you ? context.entity(u, { me: member, them: ALONE(member), asked, room: Math.floor(rooms[how - 1] / 4), asker: true }) : null, member && k.optimize ? choices(k, member) : null]);
    const read = own || open || { intents: [], n: 0, tops: [] };
    if (guides && !machine) out.guides = await guides.of(u, member);      // its goals, rules, skills and loops (apps/7723776.guides.js)
    out.told = { machine, ...toldTo(open, own), room: tokensOf(room) }; out.at = open && open.text ? '/@' + u.handle + '.md' : '';
    out.intents = await rowsOf(read, member); out.count = read.n; out.within = read.within || undefined; out.here = read.tops.length - (read.kept || 0);
    if (every) out.every = { ...sized(every), intents: await rowsOf(every, member), count: every.n };      // what goes with every question of theirs
    if (can) out.can = can;
    if (!machine) out.past = await overOf(u.id, member);
    return out;
  }
  /* The intents that reference an entity and say themselves that they hold no more (apps/7723776.until.js), as far as this member, or a visitor, may read them: [{ intent, title, day: the last it held, asked: its writer has not said yet whether it still does }], the newest first */
  async function overOf(id, me) {
    const ended = await past(), ids = ended.size ? (await mench.links(q, { entity_in: id, intent_in: [...ended.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)) : []; if (!ids.length) return undefined;
    const may = [...await readers.tells(me ? ALONE(me) : EVERYONE, ids)].map(N), rows = may.length ? await pub.titled(q, await mench.intents(q, { id: may }, `p.id, p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title`, 'p.id DESC')) : []; return rows.length ? rows.map(r => ({ intent: r.hashtag, title: r.title || '#' + r.hashtag, ...ended.get(N(r.id)) })) : undefined;
  }
  // what a member may do with Optimize Context: what can be asked, and who would write
  async function choices(k, me) { const [options, list, d] = await Promise.all([optionsOf(k), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null)]); return { options, choices: list, connected: !!d, dflt: d ? { handle: d.handle, name: d.name } : null }; }
  /* The context of an intent, as an AI is told it where another intent leads to it: { text, files, intents, entities: [ids] } */
  async function ofIntent(id, { me = null, them }) { const tree = await context.tree(me, { id: 0, leads: [id] }, them), goes = await context.belongs(tree.ids, { me, them }); return { text: [tree.text, goes].filter(Boolean).join('\n\n'), files: tree.files.length, intents: tree.ids.length, entities: await context.namedBy(tree.ids) }; }
  /* The page of an intent: what an AI is told where another intent leads to it, what their own question in it brings of the entities it references, and, of an answer
     an AI wrote for this member, what that was told. Only for who may read the intent */
  async function intentPage(me, typed) {
    const p = await intentAt(me, typed); if (!p) return { missing: '#' + String(typed).trim().replace(/^#/, '').slice(0, 60) };
    const id = N(p.id), shut = !!(await readers.limitsOf([id])).get(id), them = await readers.everyone({ id });
    const [open, mine, brings, was] = await Promise.all([shut ? null : ofIntent(id, { them: EVERYONE }), me ? ofIntent(id, { me, them: ALONE(me) }) : null, me && N(p.creator) === N(me.id) ? ai.toldOf(me, id, p.text, them).catch(() => null) : null, me ? entities(me, id).catch(() => null) : null]), had = mine || open || { entities: [], intents: 0, files: 0 };
    return { intent: { intent: p.hashtag, title: titleOf(p.text), closed: shut, by: { handle: p.by, name: p.byname } }, told: { machine: false, ...toldTo(open, mine) }, at: shut ? '' : '/' + p.hashtag + '.md', holds: { intents: had.intents, files: had.files, entities: shown(await context.readEntities(had.entities, me ? N(me.id) : 0)) },
      brings: brings && brings.entities.length ? { tokens: tokensOf(brings.chars), entities: brings.entities.map(x => ({ handle: x.handle, name: x.name, tokens: tokensOf(x.chars), intents: x.intents, of: x.of, asks: x.asks, via: x.via ? x.by || x.via : undefined })) } : null, was: was && was.entities.length ? was : null };
  }
  /* What one answer written for this member was told: each entity, with the intents told of it, how much of each and, where its model has a price,
     what that cost. An intent that is gone since, or no longer theirs to read, is counted and not named (`more`). `read`: what its model read through their
     connections, kept for them alone (apps/5699954.js) */
  async function entities(me, answer) {
    onSite(me); const id = N(answer), out = { entities: [], read: [], more: 0, tokens: 0, cost: null, line: 0 };
    if (!id || !(await ai.answeredFor(me, [id])).has(id)) return out;      // written for somebody else: what it was told is theirs
    const told = await context.toldTo(me, id), k = await known(), [l] = k.line ? await mench.links(q, { intent_in: id, entity_in: k.line, entity_out: mench.NONE, intent_out: mench.NONE }, 'value', 'id', 1) : [];
    out.line = l ? N(String(l.value || '').trim()) || 0 : 0;      // told its member's connections, in a line for each (apps/5699954.js)
    const ids = told.filter(x => x.intent).map(x => x.intent), rows = new Map((ids.length ? await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname, ${READ('p.id', 2)} AS read FROM mench.active_intents p JOIN mench.active_entities w ON w.id = p.entity_creator WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL`, [ids, k.read]) : []).map(r => [N(r.id), r]));
    // whose skills, rules, goals and loops it went by: who wrote each, with how many, whoever asked last
    const k4 = guides ? Object.values(await guides.kinds()).flat() : [], led = new Set(ids.length && k4.length ? (await mench.links(q, { intent_in: ids, entity_in: k4, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)) : []), wrote = new Map();
    const entities = new Map((await context.readEntities(told.filter(x => x.entity).map(x => x.entity), N(me.id))).map(u => [u.id, u])), say = await about(ids, me);
    for (const x of told) {
      out.tokens += tokensOf(x.chars); if (x.cost !== null) out.cost = (out.cost || 0) + x.cost;
      if (x.entity) { const u = entities.get(x.entity); out.entities.push({ ...(u ? { handle: u.handle, name: u.name, cover: u.cover } : { handle: '', name: '' }), tokens: tokensOf(x.chars), intents: [] }); continue; }
      const r = rows.get(x.intent), words = r ? await ai.readAs(r, me).catch(() => null) : null; if (words === null || words === undefined) { out.more++; continue; }
      if (r.read) { out.read.push({ intent: r.hashtag, title: titleOf(words), by: r.by, name: r.byname, tokens: tokensOf(x.chars) }); continue; }
      if (led.has(x.intent)) { const w = wrote.get(r.by) || { handle: r.by, name: r.byname, mine: N(r.creator) === N(me.id) || undefined, n: 0 }; w.n++; wrote.set(r.by, w); }
      if (!out.entities.length) out.entities.push({ handle: '', name: '', tokens: 0, intents: [] });
      out.entities[out.entities.length - 1].intents.push({ intent: r.hashtag, title: titleOf(words), by: r.by, mine: N(r.creator) === N(me.id), tokens: tokensOf(x.chars), ...say(x.intent) });
    }
    if (wrote.size) out.by = [...wrote.values()].sort((a, b) => !!a.mine - !!b.mine || b.n - a.n);
    return out;
  }
  // What a model read through their connections for one answer, taken off: asked once more, and removed as the connection that wrote it. The answer stays
  async function dropRead(site, me, body) {
    onSite(me); const p = await intentAt(me, body.answer), k = await known(), theirs = p && (await ai.answeredFor(me, [N(p.id)])).has(N(p.id)) ? (await context.toldTo(me, N(p.id))).map(x => x.intent).filter(Boolean) : [];
    const rows = theirs.length ? await q(`SELECT p.id, p.hashtag, p.entity_creator AS creator FROM mench.active_intents p WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL AND ${READ('p.id', 2)} ORDER BY p.id`, [theirs, k.read]) : [], alone = await readers.limitsOf(rows.map(r => N(r.id)));
    const own = rows.filter(r => alone.get(N(r.id)) === ANY + ':' + N(me.id) + ':'); if (!own.length) throw new Say(Sx('SayNothingItReadIsKept', "Nothing it read is kept"));
    if (body.confirmed !== true) return { ok: false, ask: own.length === 1 ? Sx('SayRemoveTheOneThingItReadInYourAppsTheAnswerSt58aq', "Remove the one thing it read in your {apps}? The answer stays. This cannot be taken back.") : Sx('SayRemoveTheThingsItReadInYourAppsTheAnswerStay61nm', "Remove the {} things it read in your {apps}? The answer stays. This cannot be taken back.", own.length) };
    for (const r of own) await manage.removeIntent(site, { id: N(r.creator), admin: false }, String(r.id), { confirm: '#' + r.hashtag });
    return { ok: true, removed: own.length };
  }
  // the same, asked for by the answer's hashtag: the window an answer's dropdown opens
  async function answered(me, tag) { onSite(me); const p = await intentAt(me, tag); if (!p) throw new Say(Sx('SayThereIsNoSuchAnswer', "There is no such answer")); return { ok: true, intent: p.hashtag, ...await entities(me, p.id) }; }
  /** All there is to know of an app, or of another part of the site, besides what it is: its rules, what is open, what changed (apps/7723776.app.js); and of a chat Mench is built in what it knows, what was asked there and what it has in hand
      (apps/7723776.chat.js). As `me` may read it, and none of any other entity. `only`: as in readAs @param {number} id @param {any} me @param {string} where @param {number[] | null} [only] @returns {Promise<string[]>} */
  async function partsOf(id, me, where, only = null) {
    const of = !apps ? null : (await context.parts([N(id)])).has(N(id)) ? apps : await chats.is(N(id)) ? chats : null; if (!of) return []; const [u] = await mench.entities(q, { id: N(id) }, `u.id, u.handle, ${BIRTH('u')} AS born`);
    return u ? of.parts(u, me, where, String(u.born || ''), only).catch(e => { log('what there is to know of @' + u.handle + ' was not read: ' + (e && e.message)); return []; }) : [];
  }
  // The context of an entity as text, for a program and an AI outside Mench (/@Handle.md): what everyone may read of it, and of a part of the site what `me` may read. `where`: the site's address
  async function asText(typed, where, me = null) {
    const u = await find(typed), part = !!u && (await context.parts([u.id])).has(u.id), got = u ? await context.entity(u, { them: EVERYONE, room: MOST.asText, alone: part }) : null; if (!got || !got.text) return null;      // (a part of the site, an AI model or a command, is told as what it is: the intents that name one ask it something)
    const files = code.of(u.id);      // (from an entity to its code, as the number in a file leads from the code to its entity: apps/6287.code.js)
    return { handle: u.handle, text: ['# ' + oneLine(u.name || u.handle, 120), got.text.replace(/\u2060/g, ''), ...(await partsOf(u.id, me, where)).map(t => t.replace(/\u2060/g, '')), Sx('SayEachEntityNamedHereHasATextOfItsOwnAtHandleM3nh7', "Each {entity} named here has a text of its own at {}/@Handle.md, and each {intent} at {}/Hashtag.md.", where, where), ...(files.length ? [Sx('SayItsFilesInTheCodeOfMenchWhichIsOpen6c3k', "Its files in the code of {Mench}, which is open:") + '\n' + files.map(f => '- ' + code.address(f)).join('\n')] : [])].filter(Boolean).join('\n\n') + '\n' };
  }
  // what can be asked, as Mench lists it today: the entities under @OptimizeContext that this code knows what to tell a model for
  const optionsOf = async k => (await under(k.optimize)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.about || u.bio || '').split('\n')[0] }));

  // ---------- what is added to it ----------
  // Which entity a document, a conversation or a line is about: the member themself, a project of theirs, or the entity whose Context it was added from (`handle`)
  async function abouts(me, handle = '') {
    const list = [{ handle: me.handle, name: me.name || me.handle, you: true }, ...(await theirSpaces(me).catch(() => [])).map(p => ({ handle: p.handle, name: p.name }))], u = handle ? await find(handle, me).catch(() => null) : null, had = u && list.find(x => x.handle.toLowerCase() === u.handle.toLowerCase());
    return had ? [had, ...list.filter(x => x !== had)] : u && !(await context.parts([u.id])).has(u.id) ? [{ handle: u.handle, name: u.name }, ...list] : list;
  }
  async function aboutId(me, handle) {
    const u = handle ? await find(handle, me) : null; if (handle && (!u || (await context.parts([u.id])).has(u.id))) throw new Say(Sx('SayThereIsNoSuchEntity', "There is no such {entity}"));
    return u ? u.id : N(me.id);
  }

  // ---------- what a member does ----------
  // An intent of the member's own, as they read it: { row, text, prose, Mench }
  async function ownIntent(me, tag) {
    const t = String(tag || '').replace(/^#/, '').trim();
    const [p] = /^[A-Za-z0-9]{1,80}$/.test(t) ? await mench.intents(q, { named: t, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator, version') : [];
    if (!p) throw new Say(Sx('SayThereIsNoIntent3tfz', "There is no {intent} #{}", t.slice(0, 80)));
    if (N(p.creator) !== N(me.id)) throw new Say(Sx('SayOnlyTheIntentsYouWroteAreRewrittenHere', "Only the {intents} you wrote are rewritten here"));
    const words = await ai.readAs(p, me);
    if (words === null || words === undefined) throw new Say(Sx('SayThatIntentIsNotYoursToRead', "That {intent} is not yours to read"));
    return { row: p, text: String(words), ...split(String(words)) };
  }
  // A new version of one intent: one question to the member's model, with their key. What came back is kept as an intent by that
  // model, limited to the member; it is handed to them to read beside what the intent says now. Nothing of the intent changes.
  async function make(site, me, body) {
    onSite(me);
    const k = await ready(); if (!k.optimize) throw new Say(Sx('SayContextIsNotSetUpOnThisMenchYet0h96', "{Context} is not set up on this {Mench} yet"));
    const src = await ownIntent(me, body.intent);
    if (src.prose.length < 2) throw new Say(Sx('SayThatIntentHasNoWordsToRewriteOnlyItsReferenc93kz', "That {intent} has no words to rewrite: only its references"));
    const d = await ai.resolveModel(me, body.to);
    if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const opt = body.option ? (await optionsOf(k)).find(o => o.id === N(body.option)) : null, tell = opt ? skill.about(opt.id) : '', say = oneLine(body.say, MOST.say);
    if (body.option && !opt) throw new Say(Sx('SayThatIsNotSomethingOptimizeContextCanBeAskedO1tmh', "That is not something {Optimize Context} can be asked. Open {Context} again"));
    if (!tell && say.length < 3) throw new Say(Sx('SayChooseWhatToDoOrSayItInYourOwnWords8u32', "Choose what to do, or say it in your own words"));
    const about = (await find(body.entity, me)) || null, had = refsOf(src.prose), prose = src.prose.slice(0, MOST.read);
    const [au] = await mench.entities(q, { id: k.optimize }, `handle, coalesce(nullif(name, ''), handle) AS name`);
    const asked = opt ? opt.name : oneLine(say, 60);
    let version = '';
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', words: true, may: () => pressed(me.id), ...askFor(prose, tell, say, about && about.handle), limits: [';@' + me.id],
      title: Sx('Say53jh', "{}, {}: {}", au.name, asked, titleOf(src.text)), refs: [au.handle], more: ['#' + src.row.hashtag], reshape: raw => { version = versionOf(raw, had); return version; } });
    const now = refsOf(version), dropped = [...had].filter(r => !now.has(r));
    log('member ' + me.id + ' had #' + src.row.hashtag + ' rewritten (' + (opt ? '@' + opt.handle : 'in their own words') + ') as #' + made.hashtag);
    return { ok: true, intent: src.row.hashtag, version: N(src.row.version), before: src.prose, after: version, kept: src.refs, dropped, cut: Math.max(0, src.prose.length - MOST.read),
      draft: made.hashtag, by: made.by, chars: { before: src.prose.length, after: version.length } };
  }
  // A new version written: the words the member read and kept, then the lines of the intent that begin with a reference, as
  // the intent holds them now. Refused when the intent changed since its new version was written.
  async function save(site, me, body) {
    onSite(me);
    const src = await ownIntent(me, body.intent);
    if (N(body.version) && N(body.version) !== N(src.row.version)) throw new Say(Sx('SayThatIntentWasChangedSinceWriteItsNewVersionA8pij', "That {intent} was changed since: write its new {version} again"));
    const words = String(body.text ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim();
    if (words.length < 2) throw new Say(Sx('SayTheNewVersionHasNoWords', "The new {version} has no words"));
    if (words.length > MOST.out + 2000) throw new Say(Sx('SayTheNewVersionIsTooLong', "The new {version} is too long"));
    if (words.split('\n').some(l => REF_LINE.test(l))) throw new Say(Sx('SayALineOfTheNewVersionBeginsWithAReferenceTheL0pfp', "A line of the new {version} begins with a reference. The lines that begin with one are the {intent}'s own and are kept as they are: start that line with a word"));
    if (words === src.prose) return { ok: true, intent: src.row.hashtag, interactions: 0, same: true };
    const text = words + (src.refs.length ? '\n' + src.refs.join('\n') : '');
    const r = await pub.publish(pool, q, { site, me, text, edit: N(src.row.id) });
    log('member ' + me.id + ' kept a new version of #' + src.row.hashtag + ' from Optimize Context');
    return { ok: true, intent: src.row.hashtag, interactions: r && r.interactions || 0 };
  }
  async function act(site, me, body) {
    onSite(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'make') return make(site, me, body);
    if (body.do === 'save') return save(site, me, body);
    if (body.do === 'dropread') return dropRead(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  // Context as a list on the page of an intent: its id, or 0 where Mench has none
  const tabOf = async () => (await known()).app || 0;
  return { page, act, answered, asText, partsOf, find, tabOf, abouts, aboutId, split, MOST };
};
Object.assign(module.exports, { BORN, MOST, REF_LINE, split, refsOf, versionOf, askFor, tokensOf });
