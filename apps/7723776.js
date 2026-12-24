// App 7723776 on mench.com: Context (@Context). What Mench is, in full: https://mench.com/about
'use strict';
/* The context of any source and of any note, as an AI model is told it, and Optimize Context.

   What brings which context, how far it goes and who may be told it is said in one place (context.js), and the ledger holds all of it.
   Nothing is kept here and nothing is chosen here: this shows what that one rule gives.

     a source   what a note that references it brings, in the very words a model is told; each note of it, with who reads it and how many
                answers it was told to; and, for a question typed into the page, which of them would be told. Of the member themselves also
                what goes with every question of theirs
     a note     what a note that leads to it brings; what a question in it would be told; and of an answer, what that one was told
     as text    /@Handle.md: what everyone may read of a source, for a program and for an AI outside Mench

   Two readings stand side by side where they differ: an answer everyone reads is told less than one its member alone reads.
   No model is asked for any of it, and no token is spent.

   Optimize Context spends tokens, so: only at its member's press, signed in on the site, never through a key, an agent or a loop; with their
   own key, on the model they choose; within their budget and guardrails (ai.aside); one question a note; and what it took is written on
   the draft that came of it, a note by that model limited to the member, referencing @OptimizeContext and the note it rewrote. Only a note
   the member wrote. The lines of it that begin with a reference are never sent and never changed. A new version is written only when the
   member presses Save after reading it (pub.publish, edit): the one before stays on the ledger, voided. */
const often = require('../often');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({ RewriteContextAsAsked: { needs: 'to do, own words, words', may: 'about', both: true } });      // what a model is told, as the ledger has it
const { idsOf, typedOf } = require('../born');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in a note: no sign in it references anything

const N = Number, ANY = 27984, WJ = '\u2060';
const BORN = { app: 'Context', optimize: 'OptimizeContext', line: 'AIConnectionsLine' };
const MOST = { text: 600, title: 100, whole: 200000, asText: 60000, ask: 2000, read: 12000, say: 1000, out: 12000, hour: 60 };      // characters; `hour`: the notes a member has rewritten in an hour

/* ---------- what needs no ledger ---------- */
const tokensOf = chars => Math.ceil(N(chars || 0) / 4);
const cut = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t; };
// a line of the ledger's: one that begins with a reference (a limit, a kind, a field and its value, a post it leads to)
const LEDGER_LINE = /^[ \t]*[-+!?:;.,|=_~^*]{0,2}[@#][A-Za-z0-9_]+(?![A-Za-z0-9_])/;
// A post's words in two parts: what may be rewritten (its prose), and the lines that begin with a reference, kept as they are
function split(text) {
  const prose = [], ledger = [];
  for (const line of String(text || '').replace(/\r\n?/g, '\n').split('\n')) (LEDGER_LINE.test(line) ? ledger : prose).push(line);
  return { prose: prose.join('\n').replace(/\n{3,}/g, '\n\n').trim(), ledger: ledger.map(l => l.trimEnd()) };
}
// the references a text makes, as their own words in lower case: '@handle' and '#hashtag'
const refsOf = text => new Set((String(text || '').match(/(?<![A-Za-z0-9_@#\u2060])[@#][A-Za-z0-9_]+/g) || []).map(s => s.toLowerCase()));
// What the model is told and shown: { system, text }. `tell`: what the option chosen asks for; `say`: the member's own words
const askFor = (prose, tell, say, about) => skill.both('RewriteContextAsAsked', { 'to do': tell, 'own words': say, about, words: prose });
// What came back, as words to stand in a post: the lines the model was told not to write taken off, and any reference the
// post did not make before made inert, so a model can make no new link. The ones the post made stand as they were.
function versionOf(raw, had) {
  let s = whole(raw).replace(/^\s*```[a-z]*\n?/i, '').replace(/\n?```\s*$/, '').trim();
  s = s.replace(/^BEGIN\s*\n/, '').replace(/\nEND\s*$/, '').trim();
  const qm = /^(["“])([\s\S]*)(["”])$/.exec(s); if (qm && !/["“”]/.test(qm[2])) s = qm[2].trim();
  s = s.slice(0, MOST.out).split('\n').map(l => LEDGER_LINE.test(l) ? inert(l) : l).join('\n');      // a line of its own that begins with a reference would be the ledger's: never the model's
  return s.replace(/(?<![A-Za-z0-9_@#\u2060])([@#])([A-Za-z0-9_]+)/g, (m, sign, name) => had.has((sign + name).toLowerCase()) ? m : sign + WJ + name).trim();
}

module.exports = ({ pool, q, pub, ai, context, under, readers, theirSpaces = async _me => [], log = () => {} }) => {
  const { Say } = pub;
  const known = () => made('the sources of Context', async () => { const at = await idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); });
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayContextIsNotSetUpOnThisLedgerYet', "{Context} is not set up on this {ledger} yet")); return k; };
  const onSite = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  const pressed = often(MOST.hour);                                 // the notes a member had rewritten this hour
  const userOf = async (id, reader = 0) => { const [u] = await context.readSources([N(id)], reader); return u ? { ...u, about: String(u.bio).split('\n')[0].slice(0, 400) } : null; };
  const shown = rows => rows.map(r => ({ handle: r.handle, name: r.name || r.handle, cover: r.cover || '' }));
  const titleOf = text => oneLine(String(text || '').split('\n').find(l => l.trim() && !LEDGER_LINE.test(l)) || String(text || '').split('\n')[0] || '', MOST.title).replace(/[@#]/g, '') || '-';
  const EVERYONE = { open: true }, ALONE = me => ({ who: [N(me.id)], limits: '', stop: 0, far: false });      // the two readings a page shows: an answer everyone reads, and one its member alone reads

  // ---------- the page ----------
  // the user asked for, by its handle or its id: the handle it wears today, or the one it was born with
  async function find(typed, me = null) {
    const t = String(typed || '').trim().replace(/^@/, ''), mine = me ? N(me.id) : 0;
    if (!t) return null;
    if (/^\d{1,15}$/.test(t)) return userOf(N(t), mine);
    if (!/^[A-Za-z0-9_.]{1,120}$/.test(t)) return null;
    const [r] = await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1) LIMIT 1`, [t]);
    if (r) return userOf(N(r.id), mine);
    const id = await typedOf(q, t); return id ? userOf(id, mine) : null;
  }
  // a note by its hashtag, with its words as this member (or a visitor) reads them; null where there is none, or it is not theirs to read
  async function noteAt(me, typed) {
    const tag = String(typed).trim().replace(/^#/, '').slice(0, 80);
    const [p] = /^[A-Za-z0-9]+$/.test(tag) ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname FROM mench.posts p JOIN mench.users w ON w.id = p.creator WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL`, [tag]) : [];
    const words = p ? await ai.readAs({ id: p.id, body: p.body, creator: p.creator }, me).catch(() => null) : null; return words === null || words === undefined ? null : { ...p, text: String(words) };
  }
  // of these notes: who reads each ('everyone', 'me' alone, 'some'), and how many answers each was told to
  async function about(ids, me) { const [lim, used] = await Promise.all([readers.limitsOf(ids), context.usedOf(ids)]), alone = me ? ANY + ':' + N(me.id) + ':' : ''; return id => { const l = lim.get(N(id)) || ''; return { reads: !l ? 'everyone' : l === alone ? 'me' : 'some', used: used.get(N(id)) || 0 }; }; }
  const rowsOf = async (got, me) => { const say = await about(got.notes.map(x => x.id), me); return got.notes.map(x => ({ post: x.note, title: titleOf(x.words), text: cut(x.words, MOST.text), chars: x.words.length, tokens: tokensOf(x.words.length), by: x.by, mine: !!me && x.by === me.handle, when: x.when, pinned: x.pinned || undefined, runs: x.runs || undefined, of: x['part of'] || undefined, against: x.against || undefined, ...say(x.id) })); };
  // What an AI is told, for an answer everyone reads and for one its member alone reads, each with its size: { open, mine }. `mine` only where it says more
  const sized = x => (x && x.text ? { text: x.text.replace(/\u2060/g, ''), tokens: tokensOf(x.text.length) } : null);
  const toldTo = (open, mine) => ({ open: sized(open), mine: mine && (!open || mine.text !== open.text) ? sized(mine) : null });
  /* The data of the page. `of`: a source by its handle, or a note by its #hashtag; `asked`: a question, to see which of the notes would be told;
     `all`: every note of it, and not only as many as one answer is told */
  async function page(site, me, { of: typed = '', asked = '', all = false } = {}) {
    const k = await ready(), member = me && !me.viaKey ? me : null; asked = whole(String(asked || '')).slice(0, MOST.ask);
    const [app, opt, mine, how] = await Promise.all([userOf(k.app), k.optimize ? userOf(k.optimize) : null, member ? theirSpaces(member).catch(() => []) : [], member ? ai.depthOf(member).catch(() => 2) : 2]);
    const face = u => ({ handle: u.handle, name: u.name, cover: u.cover, about: u.about }), out = { ok: true, app: face(app), optimize: opt ? face(opt) : null, signedIn: !!member, asked,
      suggest: [...(member ? [{ handle: member.handle, name: member.name || member.handle, cover: member.cover || '', you: true }] : []), ...mine.map(p => ({ handle: p.handle, name: p.name, cover: p.cover || '', space: true }))], most: { say: MOST.say, ask: MOST.ask, hour: MOST.hour } };
    if (!String(typed || '').trim()) return out;
    if (/^\s*#/.test(String(typed))) return { ...out, ...await notePage(member, typed) };
    const u = await find(typed, member); if (!u) return { ...out, missing: '@' + String(typed).replace(/^@/, '').slice(0, 60) };
    const { rooms } = await context.known(), room = all ? MOST.whole : rooms[how - 1], you = !!member && u.id === N(member.id), space = mine.find(p => N(p.id) === u.id), machine = (await context.parts([u.id])).has(u.id);
    out.user = { ...face(u), space: !!space, runs: !!(space && space.runs), you };
    const [open, own, every, can] = machine ? [] : await Promise.all([context.source(u, { them: EVERYONE, asked, room }), member ? context.source(u, { me: member, them: ALONE(member), asked, room }) : null, you ? context.source(u, { me: member, them: ALONE(member), asked, room: Math.floor(rooms[how - 1] / 4), asker: true }) : null, member && k.optimize ? choices(k, member) : null]);
    const read = own || open || { notes: [], n: 0, tops: [] };
    out.told = { machine, ...toldTo(open, own), room: tokensOf(room) }; out.at = open && open.text ? '/@' + u.handle + '.md' : '';
    out.notes = await rowsOf(read, member); out.count = read.n; out.here = read.tops.length;
    if (every) out.every = { ...sized(every), notes: await rowsOf(every, member), count: every.n };      // what goes with every question of theirs
    if (can) out.can = can;
    return out;
  }
  // what a member may do with Optimize Context: what can be asked, and who would write
  async function choices(k, me) { const [options, list, d] = await Promise.all([optionsOf(k), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null)]); return { options, choices: list, connected: !!d, dflt: d ? { handle: d.handle, name: d.name } : null }; }
  /* The context of a note, as an AI is told it where another note leads to it: { text, files, posts, sources: [ids] } */
  async function ofNote(id, { me = null, them }) { const tree = await context.tree(me, { id: 0, leads: [id] }, them); return { text: tree.text, files: tree.files.length, posts: tree.ids.length, sources: await context.namedBy(tree.ids) }; }
  /* The page of a note: what an AI is told where another note leads to it, what their own question in it brings of the sources it references, and, of an answer
     an AI wrote for this member, what that was told. Only for who may read the note */
  async function notePage(me, typed) {
    const p = await noteAt(me, typed); if (!p) return { missing: '#' + String(typed).trim().replace(/^#/, '').slice(0, 60) };
    const id = N(p.id), shut = !!(await readers.limitsOf([id])).get(id), them = await readers.everyone({ id });
    const [open, mine, brings, was] = await Promise.all([shut ? null : ofNote(id, { them: EVERYONE }), me ? ofNote(id, { me, them: ALONE(me) }) : null, me && N(p.creator) === N(me.id) ? ai.toldOf(me, id, p.text, them).catch(() => null) : null, me ? sources(me, id).catch(() => null) : null]), had = mine || open || { sources: [], posts: 0, files: 0 };
    return { note: { post: p.hashtag, title: titleOf(p.text), closed: shut, by: { handle: p.by, name: p.byname } }, told: { machine: false, ...toldTo(open, mine) }, at: shut ? '' : '/' + p.hashtag + '.md', holds: { notes: had.posts, files: had.files, sources: shown(await context.readSources(had.sources, me ? N(me.id) : 0)) },
      brings: brings && brings.sources.length ? { tokens: tokensOf(brings.chars), sources: brings.sources.map(x => ({ handle: x.handle, name: x.name, tokens: tokensOf(x.chars), notes: x.notes, of: x.of, asks: x.asks })) } : null, was: was && was.sources.length ? was : null };
  }
  /* What one answer written for this member was told: each source, with the notes told of it, how much of each and, where its model has a price,
     what that cost. A note that is gone since, or no longer theirs to read, is counted and not named (`more`) */
  async function sources(me, answer) {
    onSite(me); const id = N(answer), out = { sources: [], more: 0, tokens: 0, cost: null, line: 0 };
    if (!id || !(await ai.answeredFor(me, [id])).has(id)) return out;      // written for somebody else: what it was told is theirs
    const told = await context.toldTo(me, id), k = await known(), [l] = k.line ? await q(`SELECT value FROM mench.links WHERE post_in = $1 AND user_in = $2 AND user_out IS NULL AND post_out IS NULL ORDER BY id LIMIT 1`, [id, k.line]) : [];
    out.line = l ? N(String(l.value || '').trim()) || 0 : 0;      // told its member's connections, in a line for each (acts.js)
    const ids = told.filter(x => x.post).map(x => x.post), rows = new Map((ids.length ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, w.handle AS by FROM mench.posts p JOIN mench.users w ON w.id = p.creator WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL`, [ids]) : []).map(r => [N(r.id), r]));
    const users = new Map((await context.readSources(told.filter(x => x.user).map(x => x.user), N(me.id))).map(u => [u.id, u])), say = await about(ids, me);
    for (const x of told) {
      out.tokens += tokensOf(x.chars); if (x.cost !== null) out.cost = (out.cost || 0) + x.cost;
      if (x.user) { const u = users.get(x.user); out.sources.push({ ...(u ? { handle: u.handle, name: u.name, cover: u.cover } : { handle: '', name: '' }), tokens: tokensOf(x.chars), notes: [] }); continue; }
      const r = rows.get(x.post), words = r ? await ai.readAs(r, me).catch(() => null) : null; if (words === null || words === undefined) { out.more++; continue; }
      if (!out.sources.length) out.sources.push({ handle: '', name: '', tokens: 0, notes: [] });
      out.sources[out.sources.length - 1].notes.push({ post: r.hashtag, title: titleOf(words), by: r.by, mine: N(r.creator) === N(me.id), tokens: tokensOf(x.chars), ...say(x.post) });
    }
    return out;
  }
  // the same, asked for by the answer's hashtag: the window an answer's dropdown opens
  async function answered(me, tag) { onSite(me); const p = await noteAt(me, tag); if (!p) throw new Say(Sx('SayThereIsNoSuchAnswer', "There is no such answer")); return { ok: true, post: p.hashtag, ...await sources(me, p.id) }; }
  // The context of a source as text, for a program and an AI outside Mench (/@Handle.md): what everyone may read of it. `where`: the site's address
  async function asText(typed, where) {
    const u = await find(typed), got = u && !(await context.parts([u.id])).has(u.id) ? await context.source(u, { them: EVERYONE, room: MOST.asText }) : null; if (!got || !got.text) return null;
    return { handle: u.handle, text: ['# ' + oneLine(u.name || u.handle, 120), got.text.replace(/\u2060/g, ''), Sx('SayEachSourceNamedHereHasATextOfItsOwnAtHandleM95a8', "Each {source} named here has a text of its own at {}/@Handle.md, and each {note} at {}/Hashtag.md.", where, where)].filter(Boolean).join('\n\n') + '\n' };
  }
  // what can be asked, as the ledger lists it today: the users under @OptimizeContext that this code knows what to tell a model for
  const optionsOf = async k => (await under(k.optimize)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.about || u.bio || '').split('\n')[0] }));

  // ---------- what is added to it ----------
  // Which source a document, a conversation or a line is about: the member themself, a project of theirs, or the source whose Context it was added from (`handle`)
  async function abouts(me, handle = '') {
    const list = [{ handle: me.handle, name: me.name || me.handle, you: true }, ...(await theirSpaces(me).catch(() => [])).map(p => ({ handle: p.handle, name: p.name }))], u = handle ? await find(handle, me).catch(() => null) : null, had = u && list.find(x => x.handle.toLowerCase() === u.handle.toLowerCase());
    return had ? [had, ...list.filter(x => x !== had)] : u && !(await context.parts([u.id])).has(u.id) ? [{ handle: u.handle, name: u.name }, ...list] : list;
  }
  async function aboutId(me, handle) {
    const u = handle ? await find(handle, me) : null; if (handle && (!u || (await context.parts([u.id])).has(u.id))) throw new Say(Sx('SayThereIsNoSuchSource', "There is no such {source}"));
    return u ? u.id : N(me.id);
  }

  // ---------- what a member does ----------
  // A post of the member's own, as they read it: { row, text, prose, ledger }
  async function ownPost(me, tag) {
    const t = String(tag || '').replace(/^#/, '').trim();
    const [p] = /^[A-Za-z0-9]{1,80}$/.test(t) ? await q(`SELECT id, hashtag, body, creator, version FROM mench.posts WHERE lower(hashtag) = lower($1) AND body IS NOT NULL`, [t]) : [];
    if (!p) throw new Say(Sx('SayThereIsNoNote1spr', "There is no {note} #{}", t.slice(0, 80)));
    if (N(p.creator) !== N(me.id)) throw new Say(Sx('SayOnlyTheNotesYouWroteAreRewrittenHere', "Only the {notes} you wrote are rewritten here"));
    const words = await ai.readAs(p, me);
    if (words === null || words === undefined) throw new Say(Sx('SayThatNoteIsNotYoursToRead', "That {note} is not yours to read"));
    return { row: p, text: String(words), ...split(String(words)) };
  }
  // A new version of one post: one question to the member's model, with their key. What came back is kept as a post by that
  // model, limited to the member; it is handed to them to read beside what the post says now. Nothing of the post changes.
  async function make(site, me, body) {
    onSite(me);
    const k = await ready(); if (!k.optimize) throw new Say(Sx('SayContextIsNotSetUpOnThisLedgerYet', "{Context} is not set up on this {ledger} yet"));
    const src = await ownPost(me, body.post);
    if (src.prose.length < 2) throw new Say(Sx('SayThatNoteHasNoWordsToRewriteOnlyItsReferences5pso', "That {note} has no words to rewrite: only its references"));
    const d = await ai.resolveModel(me, body.to);
    if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const opt = body.option ? (await optionsOf(k)).find(o => o.id === N(body.option)) : null, tell = opt ? skill.about(opt.id) : '', say = oneLine(body.say, MOST.say);
    if (body.option && !opt) throw new Say(Sx('SayThatIsNotSomethingOptimizeContextCanBeAskedO1tmh', "That is not something {Optimize Context} can be asked. Open {Context} again"));
    if (!tell && say.length < 3) throw new Say(Sx('SayChooseWhatToDoOrSayItInYourOwnWords8u32', "Choose what to do, or say it in your own words"));
    const about = (await find(body.user, me)) || null, had = refsOf(src.prose), prose = src.prose.slice(0, MOST.read);
    const [au] = await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [k.optimize]);
    const asked = opt ? opt.name : oneLine(say, 60);
    let version = '';
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', words: true, may: () => pressed(me.id), ...askFor(prose, tell, say, about && about.handle), limits: [';@' + me.id],
      title: Sx('Say53jh', "{}, {}: {}", au.name, asked, titleOf(src.text)), refs: [au.handle], more: ['#' + src.row.hashtag], reshape: raw => { version = versionOf(raw, had); return version; } });
    const now = refsOf(version), dropped = [...had].filter(r => !now.has(r));
    log('member ' + me.id + ' had #' + src.row.hashtag + ' rewritten (' + (opt ? '@' + opt.handle : 'in their own words') + ') as #' + made.hashtag);
    return { ok: true, post: src.row.hashtag, version: N(src.row.version), before: src.prose, after: version, kept: src.ledger, dropped, cut: Math.max(0, src.prose.length - MOST.read),
      draft: made.hashtag, by: made.by, chars: { before: src.prose.length, after: version.length } };
  }
  // A new version written: the words the member read and kept, then the lines of the post that begin with a reference, as
  // the post holds them now. Refused when the post changed since its new version was written.
  async function save(site, me, body) {
    onSite(me);
    const src = await ownPost(me, body.post);
    if (N(body.version) && N(body.version) !== N(src.row.version)) throw new Say(Sx('SayThatNoteWasChangedSinceWriteItsNewVersionAga2l95', "That {note} was changed since: write its new {version} again"));
    const words = String(body.text ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim();
    if (words.length < 2) throw new Say(Sx('SayTheNewVersionHasNoWords', "The new {version} has no words"));
    if (words.length > MOST.out + 2000) throw new Say(Sx('SayTheNewVersionIsTooLong', "The new {version} is too long"));
    if (words.split('\n').some(l => LEDGER_LINE.test(l))) throw new Say(Sx('SayALineOfTheNewVersionBeginsWithAReferenceTheL6gvn', "A line of the new {version} begins with a reference. The lines that begin with one are the {note}'s own and are kept as they are: start that line with a word"));
    if (words === src.prose) return { ok: true, post: src.row.hashtag, chains: 0, same: true };
    const text = words + (src.ledger.length ? '\n' + src.ledger.join('\n') : '');
    const r = await pub.publish(pool, q, { site, me, text, edit: N(src.row.id) });
    log('member ' + me.id + ' kept a new version of #' + src.row.hashtag + ' from Optimize Context');
    return { ok: true, post: src.row.hashtag, chains: r && r.chains || 0 };
  }
  async function act(site, me, body) {
    onSite(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'make') return make(site, me, body);
    if (body.do === 'save') return save(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  // Context as an entry of a source's own menu, or of a note's (id 0): its id, or 0 where the ledger lists none or the source is a part of the site itself
  const tabOf = async id => { const k = await known(); return k.app && !(id && (await context.parts([id])).has(id)) ? k.app : 0; };
  return { page, act, answered, asText, find, tabOf, abouts, aboutId, split, MOST };
};
Object.assign(module.exports, { BORN, MOST, LEDGER_LINE, split, refsOf, versionOf, askFor, tokensOf });
