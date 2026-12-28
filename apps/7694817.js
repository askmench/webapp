// App 7694817 on mench.com: Distill (@Distill).
'use strict';
// Distill: "Point it at a conversation, a document, a web page or an import. One of your models breaks it into ... facts,
// decisions, tasks, open questions. You tick what to keep; each kept piece links back to its entity."
// And it names the people, places and things the pieces are about, for its member to tick too (apps/7694817.about.js).
//
// It spends tokens, so: only at its member's own press, signed in on the site, never through a key, an agent or a loop; with
// their own key, on the model they choose (their Default AI unless they say another); within their budget and their guardrails
// (ai.js, aside); and what it took is written on the intent that came of it, as for any answer. What will be read, and about how
// many tokens that is, is said before anything is asked.
//
// On the ledger, and nowhere else:
//   a distillation   the intent the model wrote (ai.js, kept): its pieces, one a line, numbered, and under them the names they
//                    are about, each with what it is and the pieces that are. Written by the exact version that read,
//                    limited to the member who asked, ending with what it took.
//   @Distilled       a hidden type of link, a view: the member at a distillation of theirs. Its value says what was read
//                    and what kind each piece is: `p:<kinds>:<the intent's id>`, `w:<kinds>:<what was read, its id> <the address>`
//                    or `t:<kinds>:<what was read, its id>` (pasted words). <kinds> is one letter a piece, in their order: f a fact,
//                    d a decision, t a task, q an open question; and after a ~ one letter a name: p a person, l a place, t a thing.
//                    Voided when the member takes the distillation off their list. With `s:<n>`: the entity chosen for one of its names.
//   what was read    pasted words and a web page are kept as a document only their member reads (apps/7694820.js, written): an intent
//                    that references @Distill with the value `r:<a mark of its words>` and, of a page, the entity that page is
//                    (webpages.js), and leads to its parts. The same words are kept once. No AI model is told it, but where
//                    somebody references the page or the document itself. It goes with the distillation where no kept piece answers it
//   a kept piece     an intent its member wrote by ticking it: the piece's words; @todo for a task; of which kind it is, as an AI's
//                    answer says it (answer.js: a task is a step); a reference to @Distill whose
//                    value is `k:<the distillation's id>:<the piece's number>`; the entities it is about, each on a line of its
//                    own (the one it was distilled for, and those chosen for the names in it), so that whoever references one of
//                    them has it told (context.js); and what was read, so the piece leads back to it: the intent it is, or, of pasted
//                    words and a page, an answer to the document they were kept as, so that whoever is told the piece is not told
//                    all of that too.
//
// Who reads a kept piece is its member's to choose, only they or everyone, but a piece taken from words only some may
// read is always limited to its member: nothing private is opened by keeping it.
// What a model sends back is information: no @handle or #hashtag in it becomes a link, and nothing it says is carried out.
const often = require('../often');
const together = require('../together');
const { made } = require('../memory');
const { ANSWERS } = require('../readers');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const skill = require('../skills').reads({ DistillWhatIsWorthKeeping: { needs: 'words', may: 'most pieces, title', holds: ['"pieces"', '"k"', '"t"', '"f"', '"d"', '"q"'], both: true },
  NameWhoAndWhatATextIsAbout: { may: 'most names', holds: ['"about"', '"n"', '"k"', '"w"', '"a"', '"p"', '"l"', '"t"'] } });      // what a model is told, as the ledger has it
const { idsOf } = require('../born');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in an intent: no sign in it references anything
const { markOf } = require('./7694820');                       // a document, and the mark its words leave: Knowledge
const aboutOf = require('./7694817.about');

const { NEXT, MENTION, VOID } = require('../ids');
const N = Number, REPLIES = ANSWERS;
const BORN = { app: 'Distill', type: 'Distilled', todo: 'todo', fact: 'Fact', decision: 'Decision', task: 'StepToTake', question: 'OpenQuestion' };
const KINDS = { f: 'fact', d: 'decision', t: 'task', q: 'question' };
const MOST = require('../numbers')({ hour: 'DistilledAnHour', pieces: 'PiecesDistilled', piece: 'CharactersInAPiece', body: 'CharactersOfAllPieces', read: 'CharactersReadToDistill',
  each: 'CharactersReadOfEachMessageToDistill', intents: 'MessagesReadToDistill', title: 'CharactersInTheTitleOfADistilledText',
  paste: 'CharactersInAPastedText', list: 'DistilledTextsListed', address: 'CharactersInTheAddressOfADistilledPage' });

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
// The value of a member's link to a distillation, and the same read back: { from: 'p' | 'w' | 't', kinds, names, intent, url }
const valueOf = (src, pieces, about = []) => src.from + ':' + pieces.map(p => p.kind).join('') + (about.length ? '~' + about.map(x => x.kind).join('') : '') + ':' + [N(src.intent) || '', src.from === 'w' ? String(src.url).slice(0, MOST.address) : ''].filter(Boolean).join(' ');
const valueRead = v => { const m = /^([pwt]):([fdtq]{0,60})(?:~([plt]{0,40}))?:(\d+(?= |$))? ?(.*)$/.exec(String(v || '')); return m ? { from: m[1], kinds: m[2], names: m[3] || '', intent: N(m[4]) || 0, url: m[1] === 'w' ? m[5] : '' } : null; };      // (what was read before it was kept has no id)
// A kept piece as its member's intent: its words, its limit right under them, what it is, where it was distilled, the entities it is about, and what it leads back to: the intent
// that was read, or, as an answer, the document that pasted words or a page were kept as (`answers`)
const keptText = ({ me, text, alone, kind, is = 0, app, of, n, about = [], source, answers = 0 }) => [inert(oneLine(text, MOST.piece)).replace(/^[\s`~]+/, '') || '-', ...(alone ? [';@' + N(me)] : []), ...(kind ? ['@' + N(kind)] : []), '@' + N(app) + ' k:' + N(of) + ':' + N(n), ...(is ? ['@' + N(is)] : []), ...about.map(id => '@' + N(id)), ...(source ? ['#' + N(source)] : []), ...(answers ? ['+#' + N(answers)] : [])].join('\n');
// what a member typed to point at: a #hashtag, a web address, or words of their own
function pointed(from) {
  const s = String(from || '').trim();
  if (/^#?[A-Za-z0-9]{1,55}$/.test(s) && /[A-Za-z]/.test(s) && (s[0] === '#' || !/\s/.test(s)) && s.length <= 56 && (s[0] === '#' || /^[A-Z]/.test(s) && /[a-z]/.test(s) && /[A-Z0-9]/.test(s.slice(1)))) return { from: 'p', tag: s.replace(/^#/, '') };
  if (!/\s/.test(s) && /^(https:\/\/|[a-z0-9-]+(\.[a-z0-9-]+)+\/?)/i.test(s) && s.length <= MOST.address) return { from: 'w', url: s };
  return { from: 't', text: s };
}

module.exports = ({ pool, q, pub, ai, knowledge, about: abouts = { list: async _me => [], id: async me => N(me.id) }, LIMITS = [], things, freeHandle, entities, webPages = null, log = () => {} }) => {
  const { Say } = pub, whoAndWhat = aboutOf({ q, pub, things, freeHandle, may: entities });
  async function write(work) {                               // one change, under the ledger's writer lock
    return together(pool, work);
  }
  const known = () => made('the entities of Distill', async () => {
    const at = await idsOf(q, Object.values(BORN)), v = Object.fromEntries(Object.entries(BORN).map(([k, b]) => [k, N(at[b.toLowerCase()]) || 0]));
    return v;
  });
  const ready = async () => { const k = await known(); if (!k.app || !k.type) throw new Say(Sx('SayDistillIsNotSetUpOnThisLedgerYet', "Distill is not set up on this {ledger} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const pressed = often(() => MOST.hour);                                 // the distillations a member asked for this hour
  const limitedAmong = async ids => new Set(ids.length ? (await q(`SELECT DISTINCT intent_in FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND type = ANY($2::bigint[])`, [ids, LIMITS])).map(r => N(r.intent_in)) : []);

  // What is to be read: { from, title, text, chars, cut, intents, limited, intent, url }. Only what its member may read is in it.
  async function sourceOf(me, typed, { fetch = true } = {}) {
    const at = pointed(typed);
    if (at.from === 't') { const text = whole(at.text).trim(); if (text.length < 40) throw new Say(Sx('SayPointItAtAnIntentByItsHashtagAWebAddressOrPa2gka', "Point it at {an intent} by its #{hashtag}, a web address, or paste the words to read: 40 characters at least"));
      return { from: 't', title: oneLine(text.split('\n')[0], MOST.title), parts: knowledge.cut(text.slice(0, MOST.paste)), text: text.slice(0, MOST.paste), chars: Math.min(text.length, MOST.paste), cut: Math.max(0, text.length - MOST.paste), intents: 0, limited: false }; }
    if (at.from === 'w') { if (!fetch) return { from: 'w', url: at.url }; const got = await knowledge.fetched(me, at.url), text = got.parts.join('\n\n');
      return { from: 'w', url: got.url, title: oneLine(got.title, MOST.title), parts: got.parts, text: text.slice(0, MOST.read), chars: Math.min(text.length, MOST.read), cut: Math.max(0, text.length - MOST.read) + (got.over ? 1 : 0), intents: 0, limited: false }; }
    const [p] = await q(`SELECT id FROM mench.intents WHERE lower(hashtag) = lower($1)`, [at.tag]);
    if (!p) throw new Say(Sx('SayThereIsNoIntent3tfz', "There is no {intent} #{}", at.tag));
    // the conversation or the document the intent is in: from its first intent down, by what answers an intent and what an intent leads to
    const chain = await ai.chainUp(N(p.id)), root = chain[chain.length - 1], order = [root], seen = new Set(order);
    for (let i = 0; i < order.length && order.length < MOST.intents; i++) {
      const kids = await q(`SELECT x FROM (SELECT l.intent_in AS x, l.id FROM mench.links l WHERE l.intent_out = $1 AND l.type = ANY($2::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL
        UNION ALL SELECT l.intent_out AS x, l.id FROM mench.links l WHERE l.intent_in = $1 AND l.type = $3 AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL) k ORDER BY id`, [order[i], REPLIES, NEXT]);
      for (const k of kids) { const id = N(k.x); if (!seen.has(id) && order.length < MOST.intents) { seen.add(id); order.push(id); } }
    }
    const rows = await q(`SELECT b.id, b.hashtag, b.body, b.creator, u.handle FROM mench.intents b JOIN mench.entities u ON u.id = b.creator WHERE b.id = ANY($1::bigint[])`, [order]), by = new Map(rows.map(r => [N(r.id), r]));
    const lim = await limitedAmong(order), parts = []; let size = 0, cut = 0, read = 0, limited = false, title = '';
    for (const id of order) { const r = by.get(id), words = r ? await ai.readAs(r, me) : null; if (words === null) continue;       // (an intent its member may not read is not read for them)
      if (!title) title = oneLine(String(words).split('\n')[0].replace(/[@#]/g, ''), MOST.title);
      const piece = '#' + r.hashtag + ' by @' + r.handle + ':\n' + String(words).slice(0, MOST.each);
      if (size + piece.length > MOST.read) { cut++; continue; }
      parts.push(piece); size += piece.length + 2; read++; if (lim.has(id)) limited = true; }
    if (!read) throw new Say(Sx('SayThatIntentIsNotYoursToRead', "That {intent} is not yours to read"));
    return { from: 'p', intent: root, title, text: parts.join('\n\n'), chars: size, cut, intents: read, limited, ids: order };
  }
  // The conversation a distillation read, as it stands: the intents in it, and whether anything in it is kept to a few (a reply can be, under an intent that is open)
  const wasRead = async (me, intent) => { const [p] = intent ? await q(`SELECT hashtag FROM mench.intents WHERE id = $1`, [intent]) : []; return p ? sourceOf(me, '#' + p.hashtag).then(s => ({ limited: s.limited, intents: s.ids }), () => ({ limited: true, intents: [] })) : { limited: false, intents: [] }; };
  const modelOf = async (me, to) => { const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it")); return d; };
  const shownSource = src => ({ kind: src.from === 'p' ? 'intent' : src.from === 'w' ? 'web' : 'text', title: src.title, url: src.url || '', chars: src.chars, tokens: Math.ceil(src.chars / 4), cut: src.cut, intents: src.intents, limited: src.limited });

  // What would be read, and by whom: nothing is asked of a model, and nothing is written
  async function read(site, me, body) {
    mayUse(me); await ready();
    const src = await sourceOf(me, body.from), d = await modelOf(me, body.to);
    return { ok: true, ...shownSource(src), model: { handle: d.handle, name: d.name, dflt: d.how === 'default' }, sample: src.text.slice(0, 300) };
  }
  /* The words that were pasted, or the page that was read, as a document of their member's that nobody else reads: its number. The same words are kept once. A page's document
     references the entity that page is, found by its address or written once: only looked up, so nobody sees it by this who may not read an intent that names it */
  async function readKept(run, site, me, k, src) {
    const value = 'r:' + markOf(src.parts), [had] = await run(`SELECT l.intent_in AS id FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND l.type = $2 AND l.value = $3 AND p.creator = $4 AND p.body IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL ORDER BY l.id DESC LIMIT 1`, [k.app, MENTION, value, me.id]);
    if (had) return N(had.id);
    const [page] = src.from === 'w' && webPages ? await webPages.write(run, site, me.id, [{ url: src.url, title: src.title }], { looked: true }) : [], day = new Date().toISOString().slice(0, 10);
    return (await knowledge.written(run, site, me, { only: me.id, title: src.title, about: page ? page.id : 0, app: k.app, value, parts: src.parts,
      said: src.from === 'w' ? Sx('SayReadFromOnWithDistill5qjs', "Read from {} on {}, with {Distill}.", src.url, day) : Sx('SayPastedIntoDistillOn6a2d', "Pasted into {Distill} on {}.", day) })).id;
  }
  // Distill it: one question to the member's model, with their key; what came back is kept as an intent by that model, and the member is linked to it
  async function distill(site, me, body) {
    mayUse(me);
    const k = await ready(), src = await sourceOf(me, body.from), d = await modelOf(me, body.to);
    const [au] = await q(`SELECT handle FROM mench.entities WHERE id = $1`, [k.app]);      // what the intent says it is: a distillation, by the handle the app wears today
    let pieces = [], about = [];
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => pressed(me.id), ...askFor(src), limits: [';@' + me.id],
      title: Sx('SayDistilled5idp', "Distilled: {}", src.title || '-'), refs: [au.handle],
      reshape: raw => { ({ pieces, about } = answerOf(raw)); return pieces.length ? bodyOf(pieces, about) : Sx('SayNothingInItWasWorthKeeping8r3n', "Nothing in it was worth keeping."); } });
    await write(async run => { if (src.from !== 'p') src.intent = await readKept(run, site, me, k, src);
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_intent_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, k.type, me.id, N(made.id), pieces.length, valueOf(src, pieces, about)]); });
    log('member ' + me.id + ' had ' + (src.from === 'p' ? 'a conversation of ' + src.intents + ' intents' : src.from === 'w' ? 'a web page' : 'pasted words') + ' distilled into ' + pieces.length + ' pieces about ' + about.length + ' names');
    return { ok: true, intent: made.hashtag, pieces: pieces.length, names: about.length, by: made.by };
  }
  // A member's distillations, the newest first: each with what was read, its pieces, and which of them they kept
  async function mine(me, k, only = 0) {
    const rows = await q(`SELECT l.id AS link, l.value, p.id, p.hashtag, p.body, p.creator, u.handle AS by, coalesce(nullif(u.name, ''), u.handle) AS byname FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out JOIN mench.entities u ON u.id = p.creator
      WHERE l.type = $1 AND l.entity_in = $2 AND l.creator = $2 AND l.entity_out IS NULL AND l.intent_in IS NULL AND l.value NOT LIKE 's:%' AND ($3 = 0 OR p.id = $3) ORDER BY l.id DESC LIMIT $4`, [k.type, me.id, only, MOST.list]);
    if (!rows.length) return [];
    const kept = await q(`SELECT m.value, p.hashtag FROM mench.links m JOIN mench.intents p ON p.id = m.intent_in WHERE m.entity_in = $1 AND m.type = $2 AND m.entity_out IS NULL AND m.intent_out IS NULL AND p.creator = $3 AND m.value LIKE 'k:%'`, [k.app, MENTION, me.id]);
    const keptAt = new Map(); for (const r of kept) { const m = /^k:(\d+):(\d+)$/.exec(String(r.value || '')); if (m) keptAt.set(m[1] + ':' + m[2], r.hashtag); }
    const sources = rows.map(r => valueRead(r.value)), ps = sources.filter(s => s && s.intent).map(s => s.intent), names = new Map(ps.length ? (await q(`SELECT id, hashtag FROM mench.intents WHERE id = ANY($1::bigint[])`, [ps])).map(r => [N(r.id), r.hashtag]) : []);
    const out = [];
    for (let i = 0; i < rows.length; i++) { const r = rows[i], src = sources[i]; if (!src) continue;
      const words = await ai.readAs(r, me), lines = String(words || '').split('\n'), pieces = bodyRead(lines.slice(1).join('\n'), src.kinds);
      out.push({ id: N(r.id), link: N(r.link), intent: r.hashtag, title: oneLine((lines[0] || '').replace(/[@#]/g, ''), 140), by: { handle: r.by, name: r.byname },
        source: { kind: src.from === 'p' ? 'intent' : src.from === 'w' ? 'web' : 'text', intent: src.intent ? names.get(src.intent) || '' : '', id: src.intent, url: src.url },
        pieces: pieces.map(p => ({ n: p.n, kind: KINDS[p.kind], text: p.text, kept: keptAt.get(N(r.id) + ':' + p.n) || '' })), about: aboutOf.linesRead(lines.slice(1).join('\n'), src.names) }); }
    return out;
  }
  async function page(site, me, intent = '', of = '') {      // of: the entity whose Context this was opened from
    mayUse(me);
    const k = await known(), [app] = k.app ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.entities WHERE id = $1`, [k.app]) : [];
    const base = { ok: true, abouts: await abouts.list(me, of), app: app || { handle: BORN.app, name: BORN.app, about: '' }, most: { paste: MOST.paste, read: MOST.read, pieces: MOST.pieces, hour: MOST.hour } };
    if (!k.app || !k.type) return { ...base, connected: false, choices: [], dflt: null, list: [] };
    if (intent) { const [p] = await q(`SELECT id FROM mench.intents WHERE lower(hashtag) = lower($1)`, [String(intent).replace(/^#/, '')]), [one] = p ? await mine(me, k, N(p.id)) : [];
      if (!one) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
      const { limited, intents } = await wasRead(me, one.source.kind === 'intent' ? one.source.id : 0), at = one.about.length ? await whoAndWhat.kinds() : {}, had = one.about.length ? await whoAndWhat.chosen(me, k.type, one.id) : new Map(), found = await whoAndWhat.found(me, one.about.filter(x => !had.has(x.n)).map(x => x.name), intents);
      const names = new Map(had.size ? (await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...had.values()]])).map(u => [N(u.id), u.handle]) : []);
      const about = one.about.filter(x => at[x.kind]).map(x => ({ n: x.n, kind: { name: at[x.kind].name, cover: at[x.kind].cover }, name: x.name, says: x.says, pieces: x.pieces.length, kept: names.get(had.get(x.n)) || '', found: (found.get(x.name) || []).map(({ handle, name, cover, says, named }) => ({ handle, name, cover, says, named })) }));
      return { ok: true, abouts: base.abouts, one: { ...one, id: undefined, link: undefined, limited, about, mayMake: about.length ? await whoAndWhat.mayMake(me) : false } }; }
    const choices = await ai.modelChoices(me).catch(() => []), d = await ai.resolveModel(me, '').catch(() => null), list = await mine(me, k);
    return { ...base, connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null,
      list: list.map(x => ({ intent: x.intent, title: x.title, by: x.by, source: { kind: x.source.kind, intent: x.source.intent, url: x.source.url }, pieces: x.pieces.length, kept: x.pieces.filter(p => p.kept).length })) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const k = await known(); if (!k.type) return 0;
    return N((await q(`SELECT count(*)::int AS n FROM mench.links WHERE type = $1 AND entity_in = $2 AND creator = $2 AND intent_out IS NOT NULL AND value NOT LIKE 's:%'`, [k.type, me.id]))[0].n); };

  // Keep what its member ticked: each piece an intent of theirs, each name an entity, found or made, that the pieces about it reference. What is kept already is passed over.
  async function keep(site, me, body) {
    mayUse(me);
    const k = await ready(), [p] = await q(`SELECT id FROM mench.intents WHERE lower(hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, '')]), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
    const picks = [...new Set((Array.isArray(body.picks) ? body.picks : []).map(N))].filter(n => d.pieces.some(x => x.n === n && !x.kept));
    const ticked = new Map((Array.isArray(body.about) ? body.about : []).filter(x => x && typeof x === 'object').map(x => [N(x.n), x])), names = d.about.filter(x => ticked.has(x.n));
    if (!picks.length && !names.length) throw new Say(Sx('SayTickThePiecesToKeep', "Tick the pieces to keep"));
    const source = d.source.id && (await q(`SELECT 1 FROM mench.intents WHERE id = $1`, [d.source.id])).length ? d.source.id : 0;
    const doc = d.source.kind !== 'intent', read = await wasRead(me, doc ? 0 : source), alone = body.alone !== false || read.limited;      // what only some may read is never opened by keeping a piece of it
    // a name is one of the entities it was found as, or a new one with the line its member wrote: never with words of the model they did not send back themselves
    const found = names.length ? await whoAndWhat.found(me, names.map(x => x.name), read.intents) : new Map(), chosen = names.map(x => { const t = ticked.get(x.n), use = String(t.use || '').replace(/^@/, '').toLowerCase(), hit = use ? (found.get(x.name) || []).find(f => f.handle.toLowerCase() === use) : null;
      if (use && !hit) throw new Say(Sx('SayIsNotAnEntityOfThatNameChooseAgain2g25', "@{} is not {an entity} of that name. Choose again", use)); return { n: x.n, kind: x.kind, name: x.name, use: hit ? hit.id : 0, says: String(t.says || '') }; });
    const of = body.of ? await abouts.id(me, body.of) : 0, self = N(me.id);      // the entity it was distilled for. A piece about nothing else is about its member
    const made = await write(async run => { const out = [], at = d.about.length ? await whoAndWhat.settle(run, site, me, k.type, d.id, chosen) : { at: new Map(), made: 0, linked: 0 };
      for (const n of picks) { const piece = d.pieces.find(x => x.n === n);
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text: keptText({ me: me.id, text: piece.text, alone, kind: piece.kind === 'task' ? k.todo : 0, is: k[piece.kind], app: k.app, of: d.id, n, about: (list => (list.length ? list : [self]))([...new Set([...(of ? [of] : []), ...d.about.filter(x => x.pieces.includes(n) && at.at.has(x.n)).map(x => at.at.get(x.n))])]), source: doc ? 0 : source, answers: doc && alone ? source : 0 }) });
        if (alone && !res.limited) throw new Error('A kept piece was not limited to its member');      // never written in the open by mistake: the whole change is taken back
        out.push(res.hashtag); }
      return { intents: out, made: at.made, linked: at.linked }; });
    log('member ' + me.id + ' kept ' + made.intents.length + ' pieces of a distillation, ' + (alone ? 'limited to them' : 'open') + (names.length ? ', with ' + made.made + ' entities made and ' + made.linked + ' found' : ''));
    return { ok: true, kept: made.intents.length, intents: made.intents, entities: made.made + made.linked, alone };
  }
  // Take a distillation off its member's list: asked once more. The intent its model wrote stays, with what it took; what was kept stays. The words that were pasted, or the page that
  // was read, go with it, unless a piece that was kept leads back to them or another distillation read them too
  async function remove(site, me, body) {
    mayUse(me);
    const k = await ready(), [p] = await q(`SELECT id FROM mench.intents WHERE lower(hashtag) = lower($1)`, [String(body.intent || '').replace(/^#/, '')]), [d] = p ? await mine(me, k, N(p.id)) : [];
    if (!d) throw new Say(Sx('SayThatIsNotADistillationOfYours', "That is not a distillation of yours"));
    const doc = d.source.kind !== 'intent' && d.source.intent ? d.source.id : 0, goes = !!doc && !(await q(`SELECT 1 FROM mench.links WHERE intent_out = $1 AND type = ANY($2::bigint[]) AND intent_in IS NOT NULL AND entity_in IS NULL LIMIT 1`, [doc, REPLIES])).length
      && !(await q(`SELECT value FROM mench.links WHERE type = $1 AND entity_in = $2 AND creator = $2 AND intent_out IS NOT NULL AND id <> $3`, [k.type, me.id, d.link])).some(r => (valueRead(r.value) || {}).intent === doc);
    if (body.confirmed !== true) return { ok: false, ask: goes ? Sx('SayTakeOffYourListTheWordsItReadGoWithItSinceNo4z4y', "Take {} off your list? The words it read go with it, since no piece you kept leads back to them. This cannot be taken back.", d.title) : Sx('SayTakeOffYourListThePiecesYouKeptStayYoursThis5g13', "Take {} off your list? The pieces you kept stay yours. This cannot be taken back.", d.title) };
    await q(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, d.link]);
    if (goes) await knowledge.dropped(site, me, doc);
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
