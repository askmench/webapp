// App 7694817 on mench.com: Distill (@Distill).
'use strict';
// Distill: "Point it at a conversation, a document, a web page or an import. One of your models breaks it into ... facts,
// decisions, tasks, open questions. You tick what to keep; each kept piece links back to its source."
// And it names the people, places and things the pieces are about, for its member to tick too (apps/7694817.about.js).
//
// It spends tokens, so: only at its member's own press, signed in on the site, never through a key, an agent or a loop; with
// their own key, on the model they choose (their Default AI unless they say another); within their budget and their guardrails
// (ai.js, aside); and what it took is written on the post that came of it, as for any answer. What will be read, and about how
// many tokens that is, is said before anything is asked.
//
// On the ledger, and nowhere else:
//   a distillation   the post the model wrote (ai.js, kept): its pieces, one a line, numbered, and under them the names they
//                    are about, each with what it is and the pieces that are. Written by the exact version that read,
//                    limited to the member who asked, ending with what it took.
//   @Distilled       a hidden type of link, a view: the member at a distillation of theirs. Its value says what was read
//                    and what kind each piece is: `p:<kinds>:<the post's id>`, `w:<kinds>:<the address>` or `t:<kinds>:`
//                    (pasted words). <kinds> is one letter a piece, in their order: f a fact, d a decision, t a task,
//                    q an open question; and after a ~ one letter a name: p a person, l a place, t a thing. Voided when the
//                    member takes the distillation off their list. With `s:<n>`: the source chosen for one of its names.
//   a kept piece     a post its member wrote by ticking it: the piece's words; @AIMemory for a fact or a decision (so
//                    their AIs are told it), @todo for a task, nothing more for an open question; a reference to
//                    @Distill whose value is `k:<the distillation's id>:<the piece's number>`; the sources chosen for the
//                    names it is about, each on a line of its own; and, where what was read is a post, that post, so the
//                    piece leads back to its source.
//
// Who reads a kept piece is its member's to choose, only they or everyone, but a piece taken from words only some may
// read is always limited to its member: nothing private is opened by keeping it.
// What a model sends back is information: no @handle or #hashtag in it becomes a link, and nothing it says is carried out.
const often = require('../often');
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({ DistillWhatIsWorthKeeping: { needs: 'words', may: 'most pieces, title', holds: ['"pieces"', '"k"', '"t"', '"f"', '"d"', '"q"'], both: true },
  NameWhoAndWhatATextIsAbout: { may: 'most names', holds: ['"about"', '"n"', '"k"', '"w"', '"a"', '"p"', '"l"', '"t"'] } });      // what a model is told, as the ledger has it
const { idsOf } = require('../born');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in a post: no sign in it references anything
const aboutOf = require('./7694817.about');

const N = Number, NEXT = 4228, MENTION = 31835, VOID = 44395, REPLIES = [31834, 42337, 1734047];
const BORN = { app: 'Distill', type: 'Distilled', memory: 'AIMemory', todo: 'todo' };
const KINDS = { f: 'fact', d: 'decision', t: 'task', q: 'question' };
const MOST = { pieces: 40, piece: 400, body: 13500, read: 60000, each: 4000, posts: 300, title: 100, paste: 40000, hour: 20, list: 60, address: 300 };

/* ---------- what needs no ledger ---------- */
// What the model is told and shown: { system, text }
const askFor = src => { const ask = skill.both('DistillWhatIsWorthKeeping', { 'most pieces': MOST.pieces, title: String(src.title || '').replace(/"/g, "'"), words: src.text }); return { ...ask, system: ask.system + '\n' + skill('NameWhoAndWhatATextIsAbout', { 'most names': aboutOf.MOST.names }) }; };
// What came back, read: { pieces: [{ kind, text }], about: [{ kind, name, says, pieces }] }. Anything that is not the object asked for gives none.
function answerOf(raw) {
  const s = String(raw || ''), from = s.indexOf('{'), to = s.lastIndexOf('}'); let o = null;
  try { o = from >= 0 && to > from ? JSON.parse(s.slice(from, to + 1)) : null; } catch (e) { o = null; }
  const list = o && Array.isArray(o.pieces) ? o.pieces : [], out = [], had = new Set(); let size = 0;
  for (const p of list) {
    const kind = p && typeof p.k === 'string' && KINDS[p.k.trim().toLowerCase().slice(0, 1)] ? p.k.trim().toLowerCase().slice(0, 1) : '', text = oneLine(whole(p && typeof p.t === 'string' ? p.t : ''), MOST.piece);
    if (!kind || text.length < 3 || had.has(text.toLowerCase())) continue;
    had.add(text.toLowerCase()); size += text.length + 5; if (size > MOST.body) break; out.push({ kind, text, about: Array.isArray(p.a) ? p.a.map(N).filter(Boolean) : [] }); if (out.length >= MOST.pieces) break;
  }
  return { pieces: out.map(({ kind, text }) => ({ kind, text })), about: aboutOf.joined(out, aboutOf.namesOf(o && o.about)) };
}
// The pieces as the distillation's words (one a line, numbered) and the names they are about under them, and the pieces read back
const bodyOf = (pieces, about = []) => [...pieces.map((p, i) => (i + 1) + '. ' + p.text), ...(about.length ? ['', Sx('SayPeoplePlacesAndThingsInIt0h79', "People, places and things in it:"), ...aboutOf.linesOf(about)] : [])].join('\n');
function bodyRead(words, kinds) {
  const out = [];
  for (const l of String(words || '').split('\n')) { const m = /^(\d{1,3})\. (.+)$/.exec(l.trim()); if (m && N(m[1]) === out.length + 1 && kinds[out.length]) out.push({ n: out.length + 1, kind: kinds[out.length], text: m[2].trim() }); }
  return out;
}
// The value of a member's link to a distillation, and the same read back: { from: 'p' | 'w' | 't', kinds, names, post, url }
const valueOf = (src, pieces, about = []) => src.from + ':' + pieces.map(p => p.kind).join('') + (about.length ? '~' + about.map(x => x.kind).join('') : '') + ':' + (src.from === 'p' ? N(src.post) : src.from === 'w' ? String(src.url).slice(0, MOST.address) : '');
const valueRead = v => { const m = /^([pwt]):([fdtq]{0,60})(?:~([plt]{0,40}))?:(.*)$/.exec(String(v || '')); return m ? { from: m[1], kinds: m[2], names: m[3] || '', post: m[1] === 'p' ? N(m[4]) || 0 : 0, url: m[1] === 'w' ? m[4] : '' } : null; };
// A kept piece as its member's post: its words, its limit right under them, what it is, where it was distilled, the sources it is about, and the post it leads back to
const keptText = ({ me, text, alone, kind, app, of, n, about = [], source }) => [inert(oneLine(text, MOST.piece)).replace(/^[\s`~]+/, '') || '-', ...(alone ? [';@' + N(me)] : []), ...(kind ? ['@' + N(kind)] : []), '@' + N(app) + ' k:' + N(of) + ':' + N(n), ...about.map(id => '@' + N(id)), ...(source ? ['#' + N(source)] : [])].join('\n');
// what a member typed to point at: a #hashtag, a web address, or words of their own
function pointed(from) {
  const s = String(from || '').trim();
  if (/^#?[A-Za-z0-9]{1,55}$/.test(s) && /[A-Za-z]/.test(s) && (s[0] === '#' || !/\s/.test(s)) && s.length <= 56 && (s[0] === '#' || /^[A-Z]/.test(s) && /[a-z]/.test(s) && /[A-Z0-9]/.test(s.slice(1)))) return { from: 'p', tag: s.replace(/^#/, '') };
  if (!/\s/.test(s) && /^(https:\/\/|[a-z0-9-]+(\.[a-z0-9-]+)+\/?)/i.test(s) && s.length <= MOST.address) return { from: 'w', url: s };
  return { from: 't', text: s };
}

module.exports = ({ pool, q, pub, ai, knowledge, LIMITS = [], quiet, freeHandle, sources, log = () => {} }) => {
  const { Say } = pub, whoAndWhat = aboutOf({ q, pub, quiet, freeHandle, may: sources });
  async function write(work) {                               // one change, under the ledger's writer lock
    return together(pool, work);
  }
  const known = () => made('the sources of Distill', async () => {
    const at = await idsOf(q, Object.values(BORN)), v = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    return v;
  });
  const ready = async () => { const k = await known(); if (!k.app || !k.type) throw new Say(Sx('SayDistillIsNotSetUpOnThisLedgerYet', "Distill is not set up on this {ledger} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const pressed = often(MOST.hour);                                 // the distillations a member asked for this hour
  const limitedAmong = async ids => new Set(ids.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND type = ANY($2::bigint[])`, [ids, LIMITS])).map(r => N(r.post_in)) : []);

  // What is to be read: { from, title, text, chars, cut, posts, limited, post, url }. Only what its member may read is in it.
  async function sourceOf(me, typed, { fetch = true } = {}) {
    const at = pointed(typed);
    if (at.from === 't') { const text = whole(at.text).trim(); if (text.length < 40) throw new Say(Sx('SayPointItAtANoteByItsHashtagAWebAddressOrPaste6qto', "Point it at {a note} by its #{hashtag}, a web address, or paste the words to read: 40 characters at least"));
      return { from: 't', title: oneLine(text.split('\n')[0], MOST.title), text: text.slice(0, MOST.paste), chars: Math.min(text.length, MOST.paste), cut: Math.max(0, text.length - MOST.paste), posts: 0, limited: false }; }
    if (at.from === 'w') { if (!fetch) return { from: 'w', url: at.url }; const got = await knowledge.fetched(me, at.url), text = got.parts.join('\n\n');
      return { from: 'w', url: got.url, title: oneLine(got.title, MOST.title), text: text.slice(0, MOST.read), chars: Math.min(text.length, MOST.read), cut: Math.max(0, text.length - MOST.read) + (got.over ? 1 : 0), posts: 0, limited: false }; }
    const [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [at.tag]);
    if (!p) throw new Say(Sx('SayThereIsNoNote1spr', "There is no {note} #{}", at.tag));
    // the conversation or the document the post is in: from its first post down, by what answers a post and what a post leads to
    const chain = await ai.chainUp(N(p.id)), root = chain[chain.length - 1], order = [root], seen = new Set(order);
    for (let i = 0; i < order.length && order.length < MOST.posts; i++) {
      const kids = await q(`SELECT x FROM (SELECT l.post_in AS x, l.id FROM mench.links l WHERE l.post_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL
        UNION ALL SELECT l.post_out AS x, l.id FROM mench.links l WHERE l.post_in = $1 AND l.type = $3 AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL) k ORDER BY id`, [order[i], REPLIES, NEXT]);
      for (const k of kids) { const id = N(k.x); if (!seen.has(id) && order.length < MOST.posts) { seen.add(id); order.push(id); } }
    }
    const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[])`, [order]), by = new Map(rows.map(r => [N(r.id), r]));
    // a post asked off the record (@OffTheRecord, harness.js), and each answer to it, is not read: its member asked that nothing be kept of it
    const quiet = ai.offRecordAmong ? await ai.offRecordAmong(order).catch(() => new Set()) : new Set();
    if (quiet.has(N(p.id))) throw new Say(Sx('SayWasAskedOffTheRecordSoNothingIsDistilledFrom4ejg', "#{} was asked off the record, so nothing is distilled from it", at.tag));
    const lim = await limitedAmong(order), parts = []; let size = 0, cut = 0, read = 0, limited = false, title = '';
    for (const id of order) { if (quiet.has(id)) continue; const r = by.get(id), words = r ? await ai.readAs(r, me) : null; if (words === null) continue;       // (a post its member may not read is not read for them)
      if (!title) title = oneLine(String(words).split('\n')[0].replace(/[@#]/g, ''), MOST.title);
      const piece = '#' + r.hashtag + ' by @' + r.handle + ':\n' + String(words).slice(0, MOST.each);
      if (size + piece.length > MOST.read) { cut++; continue; }
      parts.push(piece); size += piece.length + 2; read++; if (lim.has(id)) limited = true; }
    if (!read) throw new Say(Sx('SayThatNoteIsNotYoursToRead', "That {note} is not yours to read"));
    return { from: 'p', post: root, title, text: parts.join('\n\n'), chars: size, cut, posts: read, limited, notes: order };
  }
  // The conversation a distillation read, as it stands: the notes in it, and whether anything in it is kept to a few (a reply can be, under a note that is open)
  const wasRead = async (me, post) => { const [p] = post ? await q(`SELECT hashtag FROM mench.posts WHERE id = $1`, [post]) : []; return p ? sourceOf(me, '#' + p.hashtag).then(s => ({ limited: s.limited, notes: s.notes }), () => ({ limited: true, notes: [] })) : { limited: false, notes: [] }; };
  const modelOf = async (me, to) => { const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it")); return d; };
  const shownSource = src => ({ kind: src.from === 'p' ? 'post' : src.from === 'w' ? 'web' : 'text', title: src.title, url: src.url || '', chars: src.chars, tokens: Math.ceil(src.chars / 4), cut: src.cut, posts: src.posts, limited: src.limited });

  // What would be read, and by whom: nothing is asked of a model, and nothing is written
  async function read(site, me, body) {
    mayUse(me); await ready();
    const src = await sourceOf(me, body.from), d = await modelOf(me, body.to);
    return { ok: true, ...shownSource(src), model: { handle: d.handle, name: d.name, dflt: d.how === 'default' }, sample: src.text.slice(0, 300) };
  }
  // Distill it: one question to the member's model, with their key; what came back is kept as a post by that model, and the member is linked to it
  async function distill(site, me, body) {
    mayUse(me);
    const k = await ready(), src = await sourceOf(me, body.from), d = await modelOf(me, body.to);
    const [au] = await q(`SELECT handle FROM mench.users WHERE id = $1`, [k.app]);      // what the post says it is: a distillation, by the handle the app wears today
    let pieces = [], about = [];
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => pressed(me.id), ...askFor(src), limits: [';@' + me.id],
      title: Sx('SayDistilled5idp', "Distilled: {}", src.title || '-'), refs: [au.handle],
      reshape: raw => { ({ pieces, about } = answerOf(raw)); return pieces.length ? bodyOf(pieces, about) : Sx('SayNothingInItWasWorthKeeping8r3n', "Nothing in it was worth keeping."); } });
    await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, k.type, me.id, N(made.id), pieces.length, valueOf(src, pieces, about)]);
    log('member ' + me.id + ' had ' + (src.from === 'p' ? 'a conversation of ' + src.posts + ' posts' : src.from === 'w' ? 'a web page' : 'pasted words') + ' distilled into ' + pieces.length + ' pieces about ' + about.length + ' names');
    return { ok: true, post: made.hashtag, pieces: pieces.length, names: about.length, by: made.by };
  }
  // A member's distillations, the newest first: each with what was read, its pieces, and which of them they kept
  async function mine(me, k, only = 0) {
    const rows = await q(`SELECT l.id AS link, l.value, p.id, p.hashtag, p.body, p.creator, u.handle AS by, coalesce(nullif(u.name, ''), u.handle) AS byname FROM mench.links l JOIN mench.posts p ON p.id = l.post_out JOIN mench.users u ON u.id = p.creator
      WHERE l.type = $1 AND l.user_in = $2 AND l.creator = $2 AND l.user_out IS NULL AND l.post_in IS NULL AND l.value NOT LIKE 's:%' AND ($3 = 0 OR p.id = $3) ORDER BY l.id DESC LIMIT $4`, [k.type, me.id, only, MOST.list]);
    if (!rows.length) return [];
    const kept = await q(`SELECT m.value, p.hashtag FROM mench.links m JOIN mench.posts p ON p.id = m.post_in WHERE m.user_in = $1 AND m.type = $2 AND m.user_out IS NULL AND m.post_out IS NULL AND p.creator = $3 AND m.value LIKE 'k:%'`, [k.app, MENTION, me.id]);
    const keptAt = new Map(); for (const r of kept) { const m = /^k:(\d+):(\d+)$/.exec(String(r.value || '')); if (m) keptAt.set(m[1] + ':' + m[2], r.hashtag); }
    const sources = rows.map(r => valueRead(r.value)), ps = sources.filter(s => s && s.post).map(s => s.post), names = new Map(ps.length ? (await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [ps])).map(r => [N(r.id), r.hashtag]) : []);
    const out = [];
    for (let i = 0; i < rows.length; i++) { const r = rows[i], src = sources[i]; if (!src) continue;
      const words = await ai.readAs(r, me), lines = String(words || '').split('\n'), pieces = bodyRead(lines.slice(1).join('\n'), src.kinds);
      out.push({ id: N(r.id), link: N(r.link), post: r.hashtag, title: oneLine((lines[0] || '').replace(/[@#]/g, ''), 140), by: { handle: r.by, name: r.byname },
        source: { kind: src.from === 'p' ? 'post' : src.from === 'w' ? 'web' : 'text', post: src.post ? names.get(src.post) || '' : '', id: src.post, url: src.url },
        pieces: pieces.map(p => ({ n: p.n, kind: KINDS[p.kind], text: p.text, kept: keptAt.get(N(r.id) + ':' + p.n) || '' })), about: aboutOf.linesRead(lines.slice(1).join('\n'), src.names) }); }
    return out;
  }
  async function page(site, me, post = '') {
    mayUse(me);
    const k = await known(), [app] = k.app ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [k.app]) : [];
    const base = { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, most: { paste: MOST.paste, read: MOST.read, pieces: MOST.pieces, hour: MOST.hour } };
    if (!k.app || !k.type) return { ...base, connected: false, choices: [], dflt: null, list: [] };
    if (post) { const [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(post).replace(/^#/, '')]), [one] = p ? await mine(me, k, N(p.id)) : [];
      if (!one) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
      const { limited, notes } = await wasRead(me, one.source.id), at = one.about.length ? await whoAndWhat.kinds() : {}, had = one.about.length ? await whoAndWhat.chosen(me, k.type, one.id) : new Map(), found = await whoAndWhat.found(me, one.about.filter(x => !had.has(x.n)).map(x => x.name), notes);
      const names = new Map(had.size ? (await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...had.values()]])).map(u => [N(u.id), u.handle]) : []);
      const about = one.about.filter(x => at[x.kind]).map(x => ({ n: x.n, kind: { name: at[x.kind].name, cover: at[x.kind].cover }, name: x.name, says: x.says, pieces: x.pieces.length, kept: names.get(had.get(x.n)) || '', found: (found.get(x.name) || []).map(({ handle, name, cover, says, named }) => ({ handle, name, cover, says, named })) }));
      return { ok: true, one: { ...one, id: undefined, link: undefined, limited, about, mayMake: about.length ? await whoAndWhat.mayMake(me) : false } }; }
    const choices = await ai.modelChoices(me).catch(() => []), d = await ai.resolveModel(me, '').catch(() => null), list = await mine(me, k);
    return { ...base, connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null,
      list: list.map(x => ({ post: x.post, title: x.title, by: x.by, source: { kind: x.source.kind, post: x.source.post, url: x.source.url }, pieces: x.pieces.length, kept: x.pieces.filter(p => p.kept).length })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const k = await known(); if (!k.type) return 0;
    return N((await q(`SELECT count(*)::int AS n FROM mench.links WHERE type = $1 AND user_in = $2 AND creator = $2 AND post_out IS NOT NULL AND value NOT LIKE 's:%'`, [k.type, me.id]))[0].n); };

  // Keep what its member ticked: each piece a post of theirs, each name a source, found or made, that the pieces about it reference. What is kept already is passed over.
  async function keep(site, me, body) {
    mayUse(me);
    const k = await ready(), [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, '')]), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
    const picks = [...new Set((Array.isArray(body.picks) ? body.picks : []).map(N))].filter(n => d.pieces.some(x => x.n === n && !x.kept));
    const ticked = new Map((Array.isArray(body.about) ? body.about : []).filter(x => x && typeof x === 'object').map(x => [N(x.n), x])), names = d.about.filter(x => ticked.has(x.n));
    if (!picks.length && !names.length) throw new Say(Sx('SayTickThePiecesToKeep', "Tick the pieces to keep"));
    const source = d.source.id && (await q(`SELECT 1 FROM mench.posts WHERE id = $1`, [d.source.id])).length ? d.source.id : 0;
    const read = await wasRead(me, source), alone = body.alone !== false || read.limited;      // what only some may read is never opened by keeping a piece of it
    // a name is one of the sources it was found as, or a new one with the line its member wrote: never with words of the model they did not send back themselves
    const found = names.length ? await whoAndWhat.found(me, names.map(x => x.name), read.notes) : new Map(), chosen = names.map(x => { const t = ticked.get(x.n), use = String(t.use || '').replace(/^@/, '').toLowerCase(), hit = use ? (found.get(x.name) || []).find(f => f.handle.toLowerCase() === use) : null;
      if (use && !hit) throw new Say(Sx('SayIsNotASourceOfThatNameChooseAgain8eld', "@{} is not {a source} of that name. Choose again", use)); return { n: x.n, kind: x.kind, name: x.name, use: hit ? hit.id : 0, says: String(t.says || '') }; });
    const kindOf = { fact: k.memory, decision: k.memory, task: k.todo, question: 0 };
    const made = await write(async run => { const out = [], at = d.about.length ? await whoAndWhat.settle(run, site, me, k.type, d.id, chosen) : { at: new Map(), made: 0, linked: 0 };
      for (const n of picks) { const piece = d.pieces.find(x => x.n === n);
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: keptText({ me: me.id, text: piece.text, alone, kind: kindOf[piece.kind], app: k.app, of: d.id, n, about: [...new Set(d.about.filter(x => x.pieces.includes(n) && at.at.has(x.n)).map(x => at.at.get(x.n)))], source }) });
        if (alone && !res.limited) throw new Error('A kept piece was not limited to its member');      // never written in the open by mistake: the whole change is taken back
        out.push(res.hashtag); }
      return { posts: out, made: at.made, linked: at.linked }; });
    log('member ' + me.id + ' kept ' + made.posts.length + ' pieces of a distillation, ' + (alone ? 'limited to them' : 'open') + (names.length ? ', with ' + made.made + ' sources made and ' + made.linked + ' found' : ''));
    return { ok: true, kept: made.posts.length, posts: made.posts, sources: made.made + made.linked, alone };
  }
  // Take a distillation off its member's list: asked once more. The post its model wrote stays, with what it took; what was kept stays
  async function remove(site, me, body) {
    mayUse(me);
    const k = await ready(), [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(body.post || '').replace(/^#/, '')]), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
    if (body.confirmed !== true) return { ok: false, ask: Sx('SayTakeOffYourListThePiecesYouKeptStayYoursThis5g13', "Take {} off your list? The pieces you kept stay yours. This cannot be taken back.", d.title) };
    await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, d.link]);
    return { ok: true, removed: true };
  }
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'read') return read(site, me, body);
    if (body.do === 'distill') return distill(site, me, body);
    if (body.do === 'keep') return keep(site, me, body);
    if (body.do === 'remove') return remove(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { page, count, act, sourceOf, MOST };
};
Object.assign(module.exports, { BORN, KINDS, MOST, askFor, answerOf, bodyOf, bodyRead, valueOf, valueRead, keptText, pointed });
