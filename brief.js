// @ts-check
// What an AI is told beyond the post it answers: the harness's context, kept wholly in the Mench protocol. Nothing here
// is a table or a setting: each thing an AI is told is a post, and what kind of thing it is is the user the post
// mentions.
//
//   @AIInstructions   a post that mentions it is told to every AI that answers its writer. One that also mentions a
//                     space, written by somebody who ran the space then, is told to every AI that answers a post naming the
//                     space, or a space under it, for whoever opens the space it names (spaces.js); one that mentions the
//                     site, written by an administrator, to every AI that answers there
//   @AISkills         a post that mentions it is a skill: its first line the name, the lines up to the first empty line
//                     when to use it, the rest how. The skills that fit a post are told whole to the AI that answers it:
//                     found by the words the post shares with a skill's name and when to use it, or because the post
//                     references the skill. The same shape as an Agent Skill, which is read and written as SKILL.md
//   @AIMemory         a post that mentions it is something its writer asked AIs to remember. Those that share words
//                     with a post are told to the AI that answers it
//   @AIKnowledge      a post that mentions it is a document, and every post its tree leads to is a part of it. The parts
//                     that share words with a post are told to the AI that answers it, each under its hashtag, so the
//                     answer can point to the part it drew on
//
//   @AIPacks          a post that mentions it is a pack: the instructions, skills, memories and documents it leads to,
//                     bundled under one name. It is not told to an AI itself. Whoever wrote a pack, or saved one, draws
//                     on everything it leads to, as its maker keeps it; and a pack is copied in one press: each post
//                     in it written again as the copier's own, joined to its original with a Post Copy link (=#)
//
// Whose. A member's own posts, the posts of others they saved, and what a pack they wrote or saved leads to: a skill
// somebody published works for whoever saves it.
//
// Who reads it. A post is told to an AI only where everybody who will read the answer may read it too (readers.js, tells). A
// public answer is never built on something the public cannot read.
//
// Finding. By fixed rules: the words two texts share, the rarer a word the more it counts, a word in a title twice. No AI
// is asked and no tokens are spent to choose what an AI is told.
//
// On the chain. The answer says what it was told: a mention of each kind, with the names of the posts as its value.
'use strict';
const skill = require('./skills').reads({ TellAnAIWhatYouKeep: { needs: 'member', lists: { instructions: 'note, of space?, of site?, words', skills: 'note, words', memories: 'words', documents: 'note, part of?, words' } } });      // how a model is told what its member keeps, as the ledger has it
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const hubRules = require('./apps/7694814');          // Context Hub's rules that need no ledger: how a date on a post of context is read
const spaces = require('./spaces');                      // who opens a space, and which spaces are above one
const N = Number;
const BORN = { instructions: 'aiinstructions', skills: 'aiskills', memory: 'aimemory', knowledge: 'aiknowledge' };
const PACK = 'aipacks', OFF = 'aicontextoff', UNTIL = 'aicontextuntil', OUT = 'aicontextleftout', COPY_MOST = 24;                      // the user a pack mentions, and how many posts one copy writes at most
// how much of each kind one answer is told: how many posts, and how many characters of each
const MOST = { instructions: { posts: 6, each: 4000 }, skills: { posts: 2, each: 6000, named: 3 }, memory: { posts: 6, each: 600 }, knowledge: { posts: 4, each: 2000, roots: 12, parts: 600, walk: 6000 } };

/* ---------- the rules: pure, no ledger ---------- */
// words that say nothing of what a text is about (English; a word of any other language is kept)
const STOP = new Set(('the and for that this with you your are was have has had not but from they will what when where which how can all any our out about into their them then than there here its his her she him who why would could should been being were did does doing done get got make made use used using also just more most some such only other over very one two may must need want like please post posts mench answer reply ' +
  'tell give show let say said see too each every both few own same so no nor if or as at by in of on to up we he it is be do an am us me my').split(' '));
// A word without its ending, so "cancelled", "cancelling" and "cancels" are one word, and "parking" meets "park". Only
// for words in Latin letters; coarse on purpose, and the same for both texts being compared.
const plain = w0 => {
  let w = w0;
  if (!/^[a-z]+$/.test(w)) return w;
  if (w.length > 4 && w.endsWith('ies')) w = w.slice(0, -3) + 'y';
  else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  let cut = false;
  if (w.length > 5 && w.endsWith('ing')) { w = w.slice(0, -3); cut = true; }
  else if (w.length > 4 && w.endsWith('ed')) { w = w.slice(0, -2); cut = true; }
  if (cut && w.length > 4 && /([b-df-hj-np-tv-z])\1$/.test(w)) w = w.slice(0, -1);      // the doubled letter an ending leaves: "cancell", "stopp"
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  return w;
};
// the words of a text that can be matched: letters and digits of any script, without marks and endings, each once
function wordsOf(text) {
  const out = new Set();
  for (const raw of String(text ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[\p{L}\p{N}]+/gu) || []) {
    const w = plain(raw);
    if (w.length < (/^[a-z0-9]+$/.test(w) ? 3 : 2) || STOP.has(w) || STOP.has(raw)) continue;
    out.add(w);
  }
  return [...out];
}
// The same words as the ledger's own search asks for them: any of them, by how each begins ('' where there is none)
const findIn = text => { const out = new Set(); for (const raw of String(text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) for (const w of wordsOf(raw)) { out.add(w); out.add(raw); } return [...out].slice(0, 80).map(w => "'" + w + "':*").join(' | '); };
// The texts that bear on a question, best first: [{ doc, score, shared }]. docs: [{ id, title, text }]. A text is kept when
// it shares `least` words with the question, or one word that stands in its title. The rarer a word is among the texts,
// the more it counts; a word in a title counts twice. Equal scores: the newer text first.
function rank(question, docs, { most = 3, least = 2 } = {}) {
  const asked = new Set(wordsOf(question));
  if (!asked.size || !docs.length) return [];
  const read = docs.map(d => ({ d, title: new Set(wordsOf(d.title)), body: new Set(wordsOf(d.text)) })), seen = new Map();
  for (const r of read) for (const w of new Set([...r.title, ...r.body])) seen.set(w, (seen.get(w) || 0) + 1);
  const rare = w => Math.log(1 + docs.length / (seen.get(w) || 1));
  return read.map(r => {
    const shared = [...asked].filter(w => r.title.has(w) || r.body.has(w)), titled = shared.some(w => r.title.has(w));
    return { doc: r.d, shared, titled, score: Math.round(shared.reduce((t, w) => t + rare(w) * (r.title.has(w) ? 2 : 1), 0) * 1000) / 1000 };
  }).filter(x => x.shared.length >= least || (x.titled && x.shared.length >= 1))
    .sort((a, b) => b.score - a.score || N(b.doc.id) - N(a.doc.id)).slice(0, most);
}
// A skill, read from a post's words: its name, when to use it, how.
function skillOf(text) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n'), name = (lines.shift() || '').trim();
  while (lines.length && !lines[0].trim()) lines.shift();
  const gap = lines.findIndex(l => !l.trim()), when = (gap < 0 ? lines.slice(0, 3) : lines.slice(0, gap)).join(' ').replace(/\s+/g, ' ').trim(), how = (gap < 0 ? lines.slice(3) : lines.slice(gap + 1)).join('\n').trim();
  return { name, when, how };
}
// SKILL.md, the open shape a skill travels in: a head with a name and a description, then the instructions.
const slug = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'skill';
function toSkillMd(text) {
  const s = skillOf(text), line = v => String(v).replace(/\s+/g, ' ').trim().replace(/"/g, '\\"').slice(0, 1024);
  return '---\nname: ' + slug(s.name) + '\ndescription: "' + line(s.when || s.name) + '"\n---\n\n# ' + s.name.replace(/\s+/g, ' ').trim() + '\n\n' + (s.how || s.when) + '\n';
}
// Reads a SKILL.md into the words of a post: { name, when, how, text } or null when it has no name.
function fromSkillMd(md) {
  const src = String(md ?? '').replace(/\r/g, '').replace(/^﻿/, ''), head = /^---\n([\s\S]*?)\n---\n?/.exec(src), meta = {};
  if (head) for (const l of head[1].split('\n')) { const m = /^([A-Za-z_-]+):\s*(.*)$/.exec(l); if (m) meta[m[1].toLowerCase()] = m[2].trim().replace(/^(["'])([\s\S]*)\1$/, '$2').replace(/\\"/g, '"'); }
  let body = (head ? src.slice(head[0].length) : src).trim();
  const h1 = /^#\s+(.+)\n?/.exec(body), title = (h1 ? h1[1] : String(meta.name || '').replace(/[-_]+/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 120);
  if (h1) body = body.slice(h1[0].length).trim();
  const name = title ? title[0].toUpperCase() + title.slice(1) : '', when = String(meta.description || '').replace(/\s+/g, ' ').trim().slice(0, 1024);
  if (!name) return null;
  return { name, when, how: body, text: [name, when, '', body].join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}
// the first line of a text, as a name to say; nothing in it a post would read as a reference
const titleOf = text => String(text ?? '').split('\n').map(l => l.trim()).find(Boolean) || '';
const saidName = t => String(t).replace(/[@#]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
// what an answer says it was told of one kind: the names of the posts, and how many more
const told = list => { const names = list.map(x => saidName(x.title)).filter(Boolean), shown = []; let size = 0;
  for (const n of names) { if (size + n.length > 220) break; shown.push(n); size += n.length + 2; }
  return shown.join('; ') + (names.length > shown.length ? ' (+' + (names.length - shown.length) + ')' : ''); };

/* ---------- the ledger ---------- */
module.exports = ({ q, pub, idsOf, readers, openBody, INCLUDE = 4230, NEXT = 4228, SAVE = 12896, COPY = 32247, admins = () => [], theirSpaces = async _me => [], agents = async _me => [], uses = async _agent => null, named = async _o => null, connections = async _o => null, ran = spaces.ran, log = _line => {} }) => {      // connections(o): the line an answer is told of its member's connections (ai.js, connectionsLine)      // theirSpaces(me): the spaces a member opens and those above them (spaces.js, told); ran(space): did somebody run it when they wrote something
  // the user a pack mentions: { id, handle, name, cover }, or null on a ledger that does not hold it
  async function packUser() {
    const id = (await idsOf(q, [PACK]))[PACK]; if (!id) return null;
    const [r] = await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [id]);
    return r ? { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover } : null;
  }
  // the four kinds, found by the handles they were born with: { instructions: { id, handle, name }, ... }; a kind the ledger does not hold is left out
  async function kinds() {
    const at = await idsOf(q, Object.values(BORN)), ids = Object.values(at);
    const rows = ids.length ? await q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1::bigint[])`, [ids]) : [], out = {};
    for (const [k, born] of Object.entries(BORN)) { const r = rows.find(x => N(x.id) === at[born]); if (r) out[k] = { id: N(r.id), handle: r.handle, name: r.name || r.handle }; }
    return out;
  }
  const { limitsOf, everyone, tells } = readers;             // the limits of posts, everybody who reads an answer, and which posts all of them may read (readers.js)
  // The posts of one kind a member may draw on, newest first: their own, those of others they saved, a space's (for a post
  // that names the space) and the site's (by an administrator). [{ id, hashtag, body, creator, by, from }]
  async function postsOf(me, kind, { site, spaces: inSpaces = [], agent = null }, most = 300) {
    const adm = admins().map(N).filter(Boolean), rows = new Map();
    const take = (list, from) => { for (const r of list) if (!rows.has(N(r.id))) rows.set(N(r.id), { id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator), by: r.handle, from }); };
    // a post is of a kind when it names the kind on a line of its own; an answer that says what it was told names the kind with words after it, and is not one
    const MENTIONS = `k.user_in = $1 AND k.post_in = p.id AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = ''`;
    const BASE = `SELECT DISTINCT p.id, p.hashtag, p.body, p.creator, u.handle FROM mench.links k JOIN mench.posts p ON p.id = k.post_in JOIN mench.users u ON u.id = p.creator WHERE ${MENTIONS}`;
    take(await q(`${BASE} AND p.creator = $2 ORDER BY p.id DESC LIMIT ${most}`, [kind.id, me.id]), 'own');
    take(await q(`${BASE} AND p.creator <> $2 AND EXISTS (SELECT 1 FROM mench.links s WHERE s.type = $3 AND s.user_in = $2 AND s.post_in = p.id AND s.user_out IS NULL) ORDER BY p.id DESC LIMIT ${most}`, [kind.id, me.id, SAVE]), 'saved');
    // what a pack leads to, for whoever wrote the pack or saved it: the pack is a post that mentions @AIPacks on a line of its own
    const pack = await packUser();
    if (pack) take(await q(`${BASE} AND p.creator <> $2 AND EXISTS (SELECT 1 FROM mench.links n JOIN mench.posts pk ON pk.id = n.post_in
          JOIN mench.links km ON km.post_in = pk.id AND km.user_in = $3 AND km.user_out IS NULL AND km.post_out IS NULL AND coalesce(km.value, '') = ''
        WHERE n.post_out = p.id AND n.type = $4 AND n.user_in IS NULL AND n.user_out IS NULL
          AND (pk.creator = $2 OR EXISTS (SELECT 1 FROM mench.links s WHERE s.type = $5 AND s.user_in = $2 AND s.post_in = pk.id AND s.user_out IS NULL))) ORDER BY p.id DESC LIMIT ${most}`, [kind.id, me.id, pack.id, NEXT, SAVE]), 'pack');
    // Space Context: what a space sets for its people. A post of the kind that names the space, written by somebody who ran
    // it then, is told to the AI of whoever opens the space for a post of theirs that names it. What a member wrote
    // themselves is theirs already (own)
    if (inSpaces.length) { const by = new Map(inSpaces.map(t => [N(t.id), t])), wrote = new Map();
      for (const r of await q(`SELECT DISTINCT p.id, p.version, p.hashtag, p.body, p.creator, u.handle, w.user_in AS space FROM mench.links k JOIN mench.posts p ON p.id = k.post_in JOIN mench.users u ON u.id = p.creator
          JOIN mench.links w ON w.post_in = p.id AND w.user_in = ANY($2::bigint[]) AND w.user_out IS NULL AND w.post_out IS NULL WHERE ${MENTIONS} AND p.creator <> $3 ORDER BY p.id DESC LIMIT ${most}`, [kind.id, [...by.keys()], me.id])) {
        const t = by.get(N(r.space)); if (rows.has(N(r.id)) || !t) continue; if (!wrote.has(t.id)) wrote.set(t.id, await ran(t.id)); if (!wrote.get(t.id)(N(r.creator), N(r.version))) continue;
        rows.set(N(r.id), { id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator), by: r.handle, from: 'space', space: { id: N(t.id), handle: t.handle, name: t.name } }); } }
    // the context of an agent somebody else shares (apps/7694826.js): what its maker wrote that names it, told as far as whoever reads the answer may read it
    if (agent && agent.makerId && N(agent.makerId) !== N(me.id)) take(await q(`${BASE} AND p.creator = $2 AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = p.id AND w.user_in = $3 AND w.user_out IS NULL AND w.post_out IS NULL) ORDER BY p.id DESC LIMIT ${most}`, [kind.id, N(agent.makerId), N(agent.id)]), 'agent');
    if (site && adm.length) take(await q(`${BASE} AND p.creator = ANY($2::bigint[]) AND p.creator <> $4 AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = p.id AND w.user_in = $3 AND w.user_out IS NULL AND w.post_out IS NULL) ORDER BY p.id DESC LIMIT 40`, [kind.id, adm, N(site.id), me.id]), 'site');
    return [...rows.values()];
  }
  // The posts of context a member switched off in Context Hub (apps/7694814.js): a link of the hidden type @AIContextOff from
  // them at the post. While it stands the post is told to no AI that answers them. Only what is theirs to switch: their own
  // posts, those they saved, and what a pack leads to. What a space or the site sets is told whatever a member chose.
  async function offFor(me) {
    const type = (await idsOf(q, [OFF]))[OFF]; if (!type || !me) return new Set();
    const out = new Set((await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL`, [type, me.id])).map(r => N(r.post_out)));
    // a post whose expiry has passed is off as one switched off is (apps/7694814.js): read from its date, nothing is written when
    // the day comes
    for (const [id, u] of await untilFor(me).catch(() => new Map())) if (u.kind === 'expires' && hubRules.untilPast(u)) out.add(id);
    return out;
  }
  // the date a member set on each post of their context: post → { kind: 'expires' | 'review', at } (the newest link at a post is the one that stands)
  async function untilFor(me) {
    const type = (await idsOf(q, [UNTIL]))[UNTIL], out = new Map(); if (!type || !me) return out;
    for (const r of await q(`SELECT post_out, value FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [type, me.id])) { const u = hubRules.untilRead(r.value); if (u) out.set(N(r.post_out), u); else out.delete(N(r.post_out)); }
    return out;
  }
  // The posts of context a member left out for one post of theirs (sendpreview.js): a link of the hidden type
  // @AIContextLeftOut from them at the post of context, its number the post it is left out for. Written as that post is
  // published, from what they switched off in Send Preview. It holds for the answers to that one post.
  async function leftOutFor(me, postId) {
    const type = (await idsOf(q, [OUT]))[OUT]; if (!type || !me || !N(postId)) return new Set();
    return new Set((await q(`SELECT post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND num = $3 AND post_out IS NOT NULL AND user_out IS NULL AND post_in IS NULL`, [type, me.id, N(postId)])).map(r => N(r.post_out)));
  }
  const SWITCHED = new Set(['own', 'saved', 'pack']);        // where a post came from that its member may switch off
  // a post's words as its reader reads them, with the names put back and the line that only names its kind taken out
  async function read(me, rows, kindHandles, limits = null) {
    const bodies = new Map();
    for (const r of rows) { const b = limits && limits.has(r.id) && !limits.get(r.id) ? r.body : await openBody({ id: r.id, body: r.body, creator: r.creator }, me); if (b !== null && b !== undefined) bodies.set(r.id, String(b)); }      // a post open to everyone is read as it stands
    const names = await pub.lookup(q, [...bodies.values()], []), drop = new RegExp('^[ \\t]*@(' + kindHandles.map(h => h.replace(/[^A-Za-z0-9_]/g, '')).join('|') + ')[ \\t]*$', 'gim');
    // (a line that only joins a copy to its original, =#, says where the post came from, not what it says: left out too)
    return rows.filter(r => bodies.has(r.id)).map(r => { const text = pub.named(bodies.get(r.id), names).replace(drop, '').replace(/^[ \t]*=#[A-Za-z0-9]+[ \t]*$/gim, '').replace(/\n{3,}/g, '\n\n').trim(); return { ...r, text, title: titleOf(text) }; });
  }
  // Every post a document's tree leads to, as parts: [{ id, hashtag, body, creator, by, root }]. Which they are is asked first, and then their
  // words: of more than `most`, only those that share a word with what is asked, so a document of thousands of parts is looked through whole
  async function partsOf(roots, most, asked = '') {
    const rootOf = new Map(roots.map(r => [r.id, r])), order = new Map(); let level = roots.map(r => r.id);
    for (let depth = 0; depth < 5 && level.length && order.size < MOST.knowledge.walk; depth++) {
      const got = await q(`SELECT l.post_in AS up, l.post_out AS id FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [level, NEXT]); level = [];
      for (const r of got) { const id = N(r.id); if (rootOf.has(id) || order.size >= MOST.knowledge.walk) continue; rootOf.set(id, rootOf.get(N(r.up))); order.set(id, order.size); level.push(id); }
    }
    const words = order.size > most ? findIn(asked) : '';
    const got = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[])
      ${words ? `AND to_tsvector('simple', coalesce(b.body, '')) @@ to_tsquery('simple', $2) ORDER BY ts_rank(to_tsvector('simple', coalesce(b.body, '')), to_tsquery('simple', $2)) DESC, b.id DESC LIMIT ${most}` : ''}`, words ? [[...order.keys()], words] : [[...order.keys()].slice(0, most)]);
    return got.map(r => ({ id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator), by: r.handle, from: rootOf.get(N(r.id)).from, root: rootOf.get(N(r.id)) })).sort((a, b) => order.get(a.id) - order.get(b.id));
  }

  // What the AI that answers a post is told beyond it. p: { id, body }; text: its words as they read; names: the posts it references.
  // { text (to put before the question's last line), ids (the posts it may point to), used: { instructions: [...], ... }, chars }
  // `skip` (a guardrail, guard.js): a test of a post's words; one it holds true for is not told
  async function gather({ site, me, p, text, skip = null, agent = null, alone = false, bare = false, draft = null, without = null, line = true, also = [], spaces: given = null, pays = me.id }) {      // pays: whose key pays, who reads the answer too      // spaces: for an app outside Mench, the spaces whose closed notes it is given (readers.js, tells)      // also: the other posts the answer is told (the conversation above it, and what it leads to): the sources they name are said with it      // line: false where the connections line is not for whoever is given this (Context Server asks for it apart)      // draft: { users, posts, limits }, what a post not yet published references, read from its words since it has no links (sendpreview.js); without: posts of context left out for this one post, before that is written      // bare: asked off the record (@OffTheRecord, ai.js): nothing that is its member's own to switch is told, as if each were switched off      // agent: the custom agent that answers, where one does (apps/7694826.js); alone: what is gathered is for its member alone, as for a post limited to them (apps/7694841.js)
    const empty = { text: '', ids: [], used: {}, chars: 0 }, K = await kinds();
    if (!Object.keys(K).length) return empty;
    const handles = Object.values(K).map(k => k.handle);
    const them = { ...await everyone({ ...(alone === true ? { only: [me.id] } : draft ? { by: me.id, limits: draft.limits, work: draft.work, about: draft.users } : { id: N(p.id) }), also: [pays] }), ...(given ? { spaces: given } : {}) };
    const only = !them.open && them.who.length === 1 && them.who[0] === N(me.id);      // its writer alone reads the answer
    // the spaces this post names, of those its writer opens, and what the spaces above them set: a space follows those too
    const theirs = await theirSpaces(me).catch(() => []), open = theirs.filter(x => x.opens !== false), at = new Map(theirs.map(x => [N(x.id), x]));
    const inPost = draft ? new Set((draft.users || []).map(N)) : open.length ? new Set((await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [p.id, open.map(x => N(x.id))])).map(r => N(r.user_in))) : new Set();
    const said = open.filter(x => inPost.has(N(x.id))), where = { site, spaces: [...new Set(said.flatMap(x => [N(x.id), ...(x.above || [])]))].map(id => at.get(id)).filter(Boolean), agent };
    const off = await offFor(me).catch(() => new Set());
    // what its writer left out for this one post (Send Preview): off for it as if switched off, and for no other post
    for (const id of [...(draft ? [] : await leftOutFor(me, p.id).catch(() => new Set())), ...(without || [])]) off.add(N(id));
    // Custom Agents: a post of context that names an agent of its member's is that agent's own. It is told when that agent
    // answers, and to no other answer; what names no agent is told as always, to an agent too.
    const made = (await agents(me).catch(() => [])).map(a => N(a.id)).filter(Boolean);
    const forAgent = async rows => { const at = new Map(); if (made.length && rows.length) for (const r of await q(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [rows.map(r => r.id), made])) at.set(N(r.post_in), [...(at.get(N(r.post_in)) || []), N(r.user_in)]);
      return rows.filter(r => !at.has(r.id) || (agent && at.get(r.id).includes(N(agent.id)))).map(r => (at.has(r.id) ? { ...r, agent: true } : r)); };
    // for an app that is given some spaces: what names one of them, or a space above it, whoever wrote it
    const inSpace = async rows => new Map(!given || !rows.length ? [] : (await q(`SELECT post_in, min(user_in) AS space FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL GROUP BY post_in`, [rows.map(r => r.id), where.spaces.map(x => N(x.id))])).map(r => [N(r.post_in), at.get(N(r.space))]));
    const usable = async (kind, most) => { const found = await postsOf(me, kind, where, most), ofSpace = given ? await inSpace(found) : null, rows = await forAgent(found.map(r => (ofSpace ? { ...r, space: ofSpace.get(r.id) } : r)).filter(r => r.id !== N(p.id) && (!ofSpace || ofSpace.has(r.id)) && !(off.has(r.id) && SWITCHED.has(r.from)) && !(bare && SWITCHED.has(r.from)))), lim = await limitsOf(rows.map(r => r.id)), may = await tells(them, rows.map(r => r.id)); return (await read(me, rows.filter(r => may.has(r.id)), handles, lim)).filter(x => !skip || !skip(x.text)); };
    const used = {}, say = {}, parts = [], ids = new Set();
    const cut = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t;
    // 1. instructions: all that apply, the member's own first; as many again that the site and the spaces set, which no member's own crowd out
    if (K.instructions) {
      const order = { own: 0, saved: 1, pack: 2, agent: 3, space: 4, site: 5 }, all = (await usable(K.instructions, 60)).sort((a, b) => (b.agent ? 1 : 0) - (a.agent ? 1 : 0) || order[a.from] - order[b.from] || a.id - b.id), list = [true, false].flatMap(own => all.filter(x => SWITCHED.has(x.from) === own).slice(0, MOST.instructions.posts));
      for (const x of list) x.sent = cut(x.text, MOST.instructions.each).length;
      if (list.length) { used.instructions = list; say.instructions = list.map(x => ({ note: x.hashtag, 'of space': x.from === 'space', 'of site': x.from === 'site', words: cut(x.text, MOST.instructions.each) })); }
    }
    // 2. skills: those the post references, then those whose name and when-to-use share its words
    if (K.skills) {
      const all = await usable(K.skills, 200), named = draft ? new Set((draft.posts || []).map(N)) : new Set((await q(`SELECT post_out FROM mench.links WHERE post_in = $1 AND post_out IS NOT NULL AND user_in IS NULL AND user_out IS NULL`, [p.id])).map(r => N(r.post_out)));
      const first = all.filter(x => named.has(x.id) || x.agent).slice(0, MOST.skills.named);      // the skills the post references, and the answering agent's own
      const found = rank(text, all.filter(x => !named.has(x.id) && !x.agent).map(x => { const s = skillOf(x.text); return { id: x.id, title: s.name, text: s.when || s.how.slice(0, 300), x }; }), { most: MOST.skills.posts, least: 2 }).map(r => r.doc.x);
      const list = [...first, ...found];
      for (const x of list) x.sent = cut(x.text, MOST.skills.each).length;
      if (list.length) { used.skills = list; say.skills = list.map(x => ({ note: x.hashtag, words: cut(x.text, MOST.skills.each) })); }
    }
    // 3. memory: what shares words with the post
    if (K.memory) {
      const all = await usable(K.memory, 300), list = rank(text, all.map(x => ({ id: x.id, title: x.title, text: x.text, x })), { most: MOST.memory.posts, least: 1 }).map(r => r.doc.x);
      for (const x of list) x.sent = cut(x.text.replace(/\s*\n\s*/g, ' '), MOST.memory.each).length;
      if (list.length) { used.memory = list; say.memories = list.map(x => ({ words: cut(x.text.replace(/\s*\n\s*/g, ' '), MOST.memory.each) })); }
    }
    // 4. knowledge: the parts of their documents that share words with the post
    if (K.knowledge) {
      // (the documents about a source the post names come first: a repository of theirs, a home)
      const roots = (await usable(K.knowledge, MOST.knowledge.roots)), near = roots.length ? new Set((await q(`SELECT DISTINCT r.post_in FROM mench.links r WHERE r.post_in = ANY($1::bigint[]) AND r.user_in IS NOT NULL AND r.user_out IS NULL AND r.post_out IS NULL AND ${draft ? 'r.user_in = ANY($2::bigint[])' : 'r.user_in IN (SELECT x.user_in FROM mench.links x WHERE x.post_in = $2 AND x.user_in IS NOT NULL AND x.user_out IS NULL AND x.post_out IS NULL)'} AND r.user_in <> ALL($3::bigint[])`, [roots.map(r => r.id), draft ? (draft.users || []).map(N) : p.id, [...Object.values(K).map(x => N(x.id)), N(me.id)]])).map(r => N(r.post_in))) : new Set();
      const raw = await partsOf(roots, MOST.knowledge.parts, text), lim = await limitsOf(raw.map(r => r.id)), may = await tells(them, raw.map(r => r.id));
      const rest = (await read(me, raw.filter(r => may.has(r.id)), handles, lim)).filter(x => !skip || !skip(x.text)), docs = [...roots.map(r => ({ ...r, root: r })), ...rest];
      const by = (of, least) => rank(text, of.map(x => ({ id: x.id, title: x.title, text: x.text, x })), { most: MOST.knowledge.posts, least }).map(r => r.doc.x), about = docs.filter(x => near.has(x.root.id));
      const list = [...new Set([...by(about, 1), ...by(docs, 2)])].slice(0, MOST.knowledge.posts);
      for (const x of list) x.sent = cut(x.text, MOST.knowledge.each).length;
      if (list.length) { used.knowledge = list; say.documents = list.map(x => ({ note: x.hashtag, 'part of': x.root && x.root.id !== x.id ? saidName(x.root.title) : '', words: cut(x.text, MOST.knowledge.each) })); }
    }
    // 5. the users the post names (Context, apps/7723776.js): each one's card, and its open posts that share words with this post, capped. Only posts anyone may read, so
    // they fit any asker; never off the record; never a user the member switched off in Context
    if (Object.keys(say).length) parts.push(skill('TellAnAIWhatYouKeep', { member: me.handle, ...say }));
    let toldKinds = K;
    { const already = Object.values(used).flatMap(list => list.map(x => x.id));
      const got = await named({ me, p, text, skip, bare, already, drafted: draft ? (draft.users || []).map(N) : null, them, also }).catch(e => { log('[context] what #' + (p.hashtag || p.id) + ' names could not be read: ' + String(e && e.message).slice(0, 160)); return null; });
      if (got && got.text) { parts.push(got.text); toldKinds = { ...K, context: got.kind }; if (got.list.length) used.context = got.list; } }
    // 6. the connections line: what its member has connected and what an AI may do
    // through each, a line a connection; the connections of a space the post names first. Not off the record
    let told6 = null;
    if (line && !bare) { const got = await connections({ me, spaces: said.map(x => ({ id: N(x.id), handle: x.handle, name: x.name })), alone: only, among: agent ? await uses(agent) : null }).catch(e => { log('[connections] the line for #' + (p.hashtag || p.id) + ' could not be made: ' + String(e && e.message).slice(0, 160)); return null; });
      if (got && got.text && !(skip && skip(got.text))) { parts.push(got.text); told6 = { n: got.n, chars: got.chars, list: got.list || [], keys: got.keys || 0 }; } }
    for (const list of Object.values(used)) for (const x of list) ids.add(x.id);
    const out = parts.join('\n\n');
    return { text: out, ids: [...ids], used, chars: out.length, kinds: toldKinds, line: told6 };
  }
  // the lines an answer says of what it was told: one for each kind, the kind's user and the names of the posts
  const lines = got => Object.entries(got.used || {}).filter(([k, list]) => list.length && got.kinds[k]).map(([k, list]) => '@' + got.kinds[k].handle + ' ' + told(list));

  // A skill handed out as SKILL.md, for whoever may read its post: { post, name, md }. Null when there is no such skill for them.
  async function skillMd(me, hashtag) {
    const K = await kinds(); if (!K.skills) return null;
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE lower(p.hashtag) = lower($1)
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = p.id AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')`, [String(hashtag || '').replace(/^#/, '').slice(0, 80), K.skills.id]);
    if (!p) return null;
    const [r] = await read(me, [{ id: N(p.id), hashtag: p.hashtag, body: p.body, creator: N(p.creator) }], Object.values(K).map(k => k.handle));
    if (!r) return null;
    // a line that only limits or references is the ledger's, not the skill's: left out of the file
    const text = r.text.split('\n').filter(l => !/^[ \t]*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9_]+[ \t]*$/.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return { post: p.hashtag, name: skillOf(text).name, md: toSkillMd(text) };
  }
  // The words of a post for a SKILL.md somebody brings: its name, when to use it, how, and the line that makes it a skill
  // (and, for a skill of their own alone, the line that limits it to them). Null when the file names no skill.
  async function skillPost(me, md, alone) {
    const K = await kinds(), s = fromSkillMd(String(md ?? '').slice(0, 60000));
    return K.skills && s ? s.text + '\n@' + K.skills.handle + (alone ? '\n;@' + me.handle : '') : null;
  }

  // A pack as one reader meets it: { post, title, mine, saved, items: [{ id, hashtag, title, kind, name (the kind's), by,
  // own (theirs already), copy (the hashtag of the copy they made before, if any) }] } or null when the post is no pack,
  // or not theirs to read. The items are the posts the pack leads to that are of one of the four kinds and that this
  // reader may read, in the pack's order.
  async function pack(me, hashtag) {
    const P = await packUser(), K = await kinds(); if (!P) return null;
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE lower(p.hashtag) = lower($1)
      AND EXISTS (SELECT 1 FROM mench.links k WHERE k.post_in = p.id AND k.user_in = $2 AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')`, [String(hashtag || '').replace(/^#/, '').slice(0, 80), P.id]);
    if (!p) return null;
    const handles = [...Object.values(K).map(k => k.handle), P.handle];
    const [own] = await read(me, [{ id: N(p.id), hashtag: p.hashtag, body: p.body, creator: N(p.creator) }], [P.handle]);
    if (!own) return null;                                   // a pack this reader may not read
    const kindOf = new Map(Object.entries(K).map(([k, u]) => [u.id, { kind: k, name: u.name, handle: u.handle }]));
    const kids = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle, (SELECT k.user_in FROM mench.links k WHERE k.post_in = b.id AND k.user_in = ANY($3::bigint[]) AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '' ORDER BY k.id LIMIT 1) AS kind
      FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator
      WHERE l.post_in = $1 AND l.type = $2 AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')} LIMIT 60`, [p.id, NEXT, [...kindOf.keys()]]);
    const rows = kids.filter(r => r.kind).map(r => ({ id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator), by: r.handle, kind: N(r.kind) }));
    const texts = new Map((await read(me, rows, [])).map(x => [x.id, x]));
    const made = me && rows.length ? await q(`SELECT c.post_out AS of, p.hashtag FROM mench.links c JOIN mench.posts p ON p.id = c.post_in WHERE c.type = $1 AND c.post_out = ANY($2::bigint[]) AND p.creator = $3 AND c.user_in IS NULL AND c.user_out IS NULL ORDER BY c.id`, [COPY, rows.map(r => r.id), me.id]) : [];
    const [saved] = me ? await q(`SELECT 1 AS n FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND user_out IS NULL LIMIT 1`, [SAVE, me.id, p.id]) : [];
    const items = rows.filter(r => texts.has(r.id)).map(r => { const t = texts.get(r.id), k = kindOf.get(r.kind), copy = made.find(m => N(m.of) === r.id);
      return { id: r.id, hashtag: r.hashtag, title: titleOf(t.text.replace(new RegExp('^[ \\t]*@(' + handles.join('|') + ')[ \\t]*$', 'gim'), '')), kind: k.kind, name: k.name, by: r.by, own: !!me && r.creator === me.id, copy: copy ? copy.hashtag : '', text: t.text }; });
    return { post: p.hashtag, id: N(p.id), title: own.title, text: own.text, mine: !!me && N(p.creator) === me.id, saved: !!saved, by: N(p.creator), items };
  }
  // The words of each post a copy of a pack writes for a member, in order: every post of the pack that is not theirs
  // already and that they have not copied before, each as it reads with a line that joins it to its original (=#), and
  // then the pack itself, leading to the copies. { posts: [{ of, text }], pack: (newTags: Map of original id → hashtag) => text, kept: [...] }
  async function packCopy(me, hashtag, mark) {
    const pk = await pack(me, hashtag), P = await packUser();
    if (!pk || !P) return null;
    const todo = pk.items.filter(x => !x.own && !x.copy).slice(0, COPY_MOST), kept = pk.items.filter(x => x.own || x.copy);
    const posts = todo.map(x => ({ of: x.id, hashtag: x.hashtag, text: x.text.replace(/\s+$/, '') + '\n' + mark + x.hashtag }));
    // the pack's own words, each line that leads to one of its posts leading to the member's copy of it instead
    const lead = /^[ \t]*#([A-Za-z0-9]+)[ \t]*$/;
    const packText = tags => { const byTag = new Map(pk.items.map(x => [x.hashtag.toLowerCase(), x]));
      const lines = pk.text.split('\n').map(l => { const m = lead.exec(l), x = m ? byTag.get(m[1].toLowerCase()) : null; if (!x) return l; const to = x.own ? x.hashtag : x.copy || tags.get(x.id); return to ? '#' + to : null; }).filter(l => l !== null);
      return lines.join('\n').replace(/\s+$/, '') + '\n@' + P.handle + '\n' + mark + pk.post; };
    return { of: pk, posts, kept, packText };
  }

  // how many posts of each kind a member has written: [{ kind, handle, name, cover, count }], in the order the kinds are kept
  async function counts(me) {
    const K = await kinds(), out = [];
    for (const [kind, k] of Object.entries(K)) {
      const [r] = await q(`SELECT count(DISTINCT p.id)::int AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') = '' AND p.creator = $2`, [k.id, me.id]);
      const [u] = await q(`SELECT coalesce(cover, '') AS cover FROM mench.users WHERE id = $1`, [k.id]);
      out.push({ kind, handle: k.handle, name: k.name, cover: u ? u.cover : '', count: r ? r.n : 0 });
    }
    const P = await packUser();      // and their packs: the bundles of those
    if (P) { const [r] = await q(`SELECT count(DISTINCT p.id)::int AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') = '' AND p.creator = $2`, [P.id, me.id]);
      out.push({ kind: 'packs', handle: P.handle, name: P.name, cover: P.cover, count: r ? r.n : 0 }); }
    return out;
  }

  return { kinds, gather, lines, postsOf, limitsOf, read, offFor, untilFor, leftOutFor, theirSpaces, agents, MOST, SWITCHED, skillMd, skillPost, counts, pack, packCopy, packUser };
};
Object.assign(module.exports, { BORN, PACK, COPY_MOST, MOST, wordsOf, findIn, rank, skillOf, toSkillMd, fromSkillMd, titleOf, told });
