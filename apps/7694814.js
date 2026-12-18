// Context Hub (@ContextHub), with Context Costs (@ContextCosts): everything a member's AIs are told beyond the post they
// answer, in one place, with what each item is, how large, who an answer that was told it may be read by, how often it
// was told, what that cost, and a switch.
//
// Shervin, 15 December 2026, 8:59 am: "Mench becomes an ultimate middle app that can coordinate and manage context in the
// best possible way". He chose both from a list the same morning, and greenlit building them on 16 December.
//
// Kept wholly on the ledger:
//
//   @ContextHub       the app (written with the rest of context management: contextmap.js). Placed under @apps here
//   @ContextCosts     the part of its page that adds up what was told: its name is that part's title
//   @AITold           a hidden type of link, a view: the member who asked, at a post an answer of theirs was told. Its
//                     number is the answer's post; its value the characters told and, where the model that answered is
//                     priced in US dollars, what they are taken to have cost at its input price: "1830 0.000412".
//                     A part of a document is noted at the document. Written by ai.js as an answer is written
//   @AIContextOff     a hidden type of link, a view: the member at a post of context they switched off. While it stands
//                     the post is told to no AI that answers them (brief.js). Voided when they switch it on again
//
// What is listed, and what each layer is, is read with the same rules that choose what an answer is told (brief.js), so the
// page cannot show an item that would not be told, or miss one that would. No AI is asked and no tokens are spent: a size
// in tokens is the characters divided by four, and says so.
'use strict';
const Sx = require('../say');                                 // what the server says in its own words: each text a user on the ledger
const N = Number;

const TOLD = { handle: 'AITold', name: 'AI Told', cover: 'far fa-comment-dots', under: [['Views'], ['HiddenTransaction']],
  bio: 'A post an AI answer was told beyond the post it answered: a link from the member who asked, at that post. Its number is the answer, its value the characters told and what they are taken to have cost at the answering model\'s input price. Context Hub adds these up. One of the hidden types.' };
const OFF = { handle: 'AIContextOff', name: 'AI Context Off', cover: 'far fa-toggle-off', under: [['Views'], ['HiddenTransaction']],
  bio: 'A post of AI context its member switched off in Context Hub: a link from the member at that post. While it stands, the post is told to no AI that answers them. One of the hidden types.' };
const BORN = { hub: 'contexthub', costs: 'contextcosts', told: 'aitold', off: 'aicontextoff', building: 'contextbeingbuilt', thread: 'threadmemory', sources: 'aisources', add: 'addtocontext', pin: 'threadpin', until: 'aicontextuntil' };
// what the ledger is asked to hold, in the shape registry.model() takes: written once, as @Shervin. (The app and the part
// that counts are users already: they are placed where an app belongs.)
// Sources on every answer (Shervin, 18 December 2026, picked from the context control list: "Each answer links the context
// items it was told, with 'don't use this again' in one press"). An entry of a post's dropdown (11047), shown on an answer
// an AI wrote for the reader. It reads the @AITold links above, which are the asker's own and hidden, so nobody else is
// shown them; the switch is @AIContextOff, the one Context Hub has. Nothing is written for an answer but those links.
const POST_DROPDOWN = 11047;
const SOURCES = { handle: 'AISources', name: 'Sources', cover: 'far fa-list-check', under: [[POST_DROPDOWN, null]],
  bio: 'On an answer an AI wrote for you: the posts it was told beyond the post it answered, each with how much of it was told and what that cost, and a switch that keeps a post of yours from being told to any answer again. Only you are shown them.' };
// Add any post to your context (Shervin, 18 December 2026, picked from the context control list: "One press on any post:
// keep as memory, as knowledge, or pin to this conversation"). A second entry of a post's dropdown. Nothing here is a
// new kind of thing: a post is a memory or a document because it names @AIMemory or @AIKnowledge on a line of its own
// (brief.js), and a pin is the member's @ThreadPin at the post (threadmemory.js). So:
//   a post of the member's own   opens to change with that line added; nothing is written until they press Publish
//   somebody else's post         cannot be changed, and saving it would tell their AIs nothing (brief.js reads a saved
//                                post only where the post itself names a kind). As a memory, a new post of the member's
//                                own opens with its words to read and change; as knowledge, a new post of theirs that
//                                leads to it, so it is read as a part of their document without a word copied
//   a pin                        written at the press, to the conversation the post is in; unpinned in a second step
const ADD = { handle: 'AddToContext', name: 'Add to My Context', cover: 'far fa-square-plus', under: [[POST_DROPDOWN, null]],
  bio: 'On any post you can open: keep it as a memory or as knowledge for your AIs, or pin it to the conversation it is in. A post of yours opens to change with the line that makes it one; somebody else\'s opens as a new post of your own that you read first. Nothing is published until you press Publish.' };
const PINS_MOST = require('../threadmemory').MOST.pins;      // as many posts as one conversation holds pinned
const { wordsOf } = require('./7694832');      // a post's own words, without the lines at its foot that reference what it answers, who asked and what it took
const COPY_MOST = 600;      // as many characters as one memory is told (brief.js): a copy longer than that would be cut when told
// what a new memory of one's own says of somebody else's post: its words with no sign in them referencing anything, then the kind, the post it came from, and its limit
const WJ = '\u2060';
const inert = t => String(t === null || t === undefined ? '' : t).replace(/\r\n?/g, '\n').replace(/([@#;:=+!?|~^*_.,-])(?=[@#])/g, '$1' + WJ).replace(/([@#])(?=\S)/g, '$1' + WJ);
const copyText = ({ words, kind, source, alone }) => { const w = inert(words).split('\n').map(l => l.trimEnd()).join('\n').trim();
  return [w.length > COPY_MOST ? w.slice(0, COPY_MOST).replace(/\s+\S*$/, '') + ' …' : w, '@' + kind, '#' + source, alone || ''].filter(Boolean).join('\n'); };
const leadText = ({ title, kind, source, alone }) => [inert(String(title || '').split('\n')[0]).slice(0, 120).trim() || source, '@' + kind, '#' + source, alone || ''].filter(Boolean).join('\n');
// Expiry and review dates (Shervin, 18 December 2026, picked from the context control list: "A memory or document expires
// or asks 'still true?' after a set time, and switches off when it lapses"). One hidden view from the member at the post,
// its value what happens and when: "e:<instant>" (it expires: from then on it is told to no answer, as if switched off)
// or "r:<instant>" (it is due a look: Context Hub says so, and it is told as before). The instant is the end of the day
// the member chose, where they were when they chose it: the page sends it, since the ledger keeps no time zone for a member.
// Nothing is written when a date passes: whether an item has lapsed is read from its date each time (brief.js, untilFor).
const UNTIL = { handle: 'AIContextUntil', name: 'AI Context Until', cover: 'far fa-calendar-xmark', under: [['Views'], ['HiddenTransaction']],
  bio: 'A date a member set on a post of their AI context: a link from the member at that post, its value whether the post expires then or is due a look, and when. Past an expiry the post is told to no AI that answers them, until they keep it again. One of the hidden types.' };
const UNTIL_KINDS = { e: 'expires', r: 'review' }, UNTIL_FAR = 3660;      // a date is set ten years ahead at the most
// a link's value → { kind: 'expires' | 'review', at: a Date } or null where it says neither
const untilRead = value => { const m = /^([er]):(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)$/.exec(String(value ?? '')), at = m ? new Date(m[2]) : null; return m && !Number.isNaN(at.getTime()) ? { kind: UNTIL_KINDS[m[1]], at } : null; };
// what a member asked for → the value to keep, or '' for a date that cannot be kept: not a date, not ahead of now, or more than ten years away
const untilValue = (kind, at, now = new Date()) => { const d = new Date(String(at ?? '')), k = kind === 'expires' ? 'e' : kind === 'review' ? 'r' : '';
  return k && /^\d{4}-\d{2}-\d{2}T/.test(String(at ?? '')) && !Number.isNaN(d.getTime()) && d > now && d - now <= UNTIL_FAR * 86400000 ? k + ':' + d.toISOString() : ''; };
const untilPast = (u, now = new Date()) => !!u && u.at <= now;      // its date has come
// Save from the browser (Shervin, 18 December 2026, picked from the context control list: "'Save to my context' on any web
// page or selection, building on Mench for Chrome"). The extension opens the site at /#keep= with the page's address, its
// title, what was selected and its description; the page asks here for the post that would keep it, and opens the writing
// window with that post. Nothing is written, and nothing is read from the address: what is kept is what the browser showed.
//   a selection as long as one memory is told, or none (the page's title and what it says of itself)   a memory
//   a longer selection                                                                                   a document, under the page's title
// The page's address stands on a line of its own, as where it is from (a fact's source: apps/7723776.js), and the post is
// limited to its writer until they choose otherwise in the writing window. No sign in what a page says references anything.
const KEEP_MOST = { knowledge: 8000, title: 160, description: 400, address: 600 };
const cleanText = t => String(t === null || t === undefined ? '' : t).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]|\u0000|\u2060/g, '').replace(/\r\n?/g, '\n');
// a web address as a line of a post: http or https, without what follows a #, without a name and a password, and with no sign a post would read
const addressOf = raw => { try { const u = new URL(String(raw || '').trim()); if (!/^https?:$/.test(u.protocol)) return ''; u.hash = ''; u.username = ''; u.password = ''; const out = u.toString().replace(/@/g, '%40').replace(/#/g, '%23').replace(/\s/g, '%20'); return out.length <= KEEP_MOST.address ? out : ''; } catch (e) { return ''; } };
// { text, kind: 'memory' | 'knowledge', cut } or null where there is nothing to keep. `memory`, `knowledge`: the handles of the two kinds today; `me`: the writer's handle
function keepText({ url, title, text, description, me, memory, knowledge }) {
  const address = addressOf(url), head = inert(cleanText(title).replace(/\s+/g, ' ').trim().slice(0, KEEP_MOST.title)), about = inert(cleanText(description).replace(/\s+/g, ' ').trim().slice(0, KEEP_MOST.description));
  const picked = cleanText(text).split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!address || (!picked && !head)) return null;
  const long = picked.length > COPY_MOST && !!knowledge, cut = long ? picked.length > KEEP_MOST.knowledge : picked.length > COPY_MOST;
  const most = long ? KEEP_MOST.knowledge : COPY_MOST, words = picked.length > most ? picked.slice(0, most).replace(/\s+\S*$/, '') + ' …' : picked;
  const body = !picked ? [head, about].filter(Boolean).join('\n') : long ? [head, inert(words)].filter(Boolean).join('\n\n') : inert(words);
  const kind = long ? knowledge : memory; if (!kind || !body.trim()) return null;
  return { text: [body, address, '@' + kind, ';@' + me].join('\n'), kind: long ? 'knowledge' : 'memory', cut };
}
const SPEC = { users: [{ ...TOLD }, { ...OFF }, { ...SOURCES }, { ...ADD }, { ...UNTIL }],
  place: [['apps', 'ContextHub', null, null], ['InputsNothing', 'ContextHub', null, null], ['RequireMemberApps', 'ContextHub', null, null]] };
const CHARS_A_TOKEN = 4;                                     // a size in tokens is said as about this many characters each: no model is asked to count
const DAYS = 30;                                             // what was told is added up over the last thirty days
const UNUSED_AFTER = 14;                                     // an item this many days old that was never told since counting began (as long ago) is said to be unused
const tokensOf = chars => Math.ceil(N(chars || 0) / CHARS_A_TOKEN);

/* The value of a told link: the characters, then the cost in US dollars where it is known. Pure. */
const toldValue = (chars, perMillion) => { const c = Math.max(0, Math.round(N(chars) || 0)), p = N(perMillion);
  return String(c) + (Number.isFinite(p) && p >= 0 && perMillion !== null && perMillion !== undefined ? ' ' + (tokensOf(c) * p / 1e6).toFixed(6) : ''); };
const toldRead = value => { const [c, usd] = String(value || '').trim().split(/\s+/); const chars = N(c), cost = usd === undefined ? null : N(usd);
  return { chars: Number.isFinite(chars) && chars >= 0 ? chars : 0, cost: cost !== null && Number.isFinite(cost) && cost >= 0 ? cost : null }; };
/* What is worth a look about one item. Pure.
     item   { on, chars, each (the most characters of it one answer is told), told (times in the stretch), age (days), same (another item says the same words) }
     since  how many days ago counting began on this ledger (null where nothing was ever counted) */
function flagsOf(item, since) {
  const out = [];
  if (item.each && item.chars > item.each) out.push('cut');                 // longer than one answer is told of it: the rest is never sent
  if (item.same) out.push('repeated');
  if (item.until && item.until.past) out.push(item.until.kind === 'expires' ? 'lapsed' : 'review');      // its date has come: it lapsed and is told no more, or it is due a look
  if (item.on && !item.told && since !== null && since >= UNUSED_AFTER && item.age >= UNUSED_AFTER) out.push('unused');
  return out;
}
// the words of an item as they are compared to find two that say the same
const sameKey = text => String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* The part that reads and writes the ledger, handed what it needs from ai.js:
     q, idsOf, write        a read, the ids of users by the handles they were born with, the writer's lock (one work at a time)
     brief                  what an AI is told (brief.js): kinds, postsOf, read, limitsOf, offFor, MOST, SWITCHED
     ANY, VOID              the type that limits a post to one member, and the type that takes a chain back
     Say, Refuse            the two refusals */
const hubOf = ({ q, idsOf, write, brief, threads = null, readAs = null, ANY = 27984, VOID = 44395, Say, Refuse, log = () => {} }) => {      // readAs(row, me): a post's words as this member may read them, or null (ai.js)      // threads: Thread Memory as ai.js reads and writes it (threadmemory.js): { list, shown, save, on }
  const ids = () => idsOf(q, Object.values(BORN));
  const named = async id => id ? (await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = $1`, [id]))[0] || null : null, named$ = named;

  // What an answer was told, noted at each of those posts (ai.js, as the answer is written). `told`: what brief.gather
  // handed the answer; `perMillion`: the answering model's input price in US dollars a million tokens, or null.
  async function toldAt(site, me, answer, told, perMillion) {
    const type = (await ids())[BORN.told]; if (!type || !me || !answer || !answer.id || !told || !told.used) return 0;
    const at = new Map();                                    // the post noted → the characters told of it (the parts of one document together)
    for (const list of Object.values(told.used)) for (const x of list) { const id = N(x.root && x.root.id ? x.root.id : x.id); if (id) at.set(id, (at.get(id) || 0) + N(x.sent || 0)); }
    for (const [post, chars] of at) await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_num => $6, p_value => $7)`, [site.id, me.id, type, me.id, post, N(answer.id), toldValue(chars, perMillion)]);
    return at.size;
  }

  // every item of context a member has, of every kind, each with where it came from: [{ kind, id, hashtag, text, title, from, by, creator }]
  // (`projects`: the projects the member belongs to. In an answer a project's context is told for a post that names the
  // project; here every project of theirs is listed, since the page is about no one post)
  async function itemsOf(site, me, projects = []) {
    const K = await brief.kinds(), handles = Object.values(K).map(k => k.handle), out = [];
    for (const [kind, k] of Object.entries(K)) {
      const rows = await brief.postsOf(me, k, { site, workspaces: [], projects }, 300), lim = await brief.limitsOf(rows.map(r => r.id));
      for (const x of await brief.read(me, rows, handles, lim)) out.push({ ...x, kind, kindUser: k, limits: lim.get(x.id) || '' });
    }
    return out;
  }
  // how often each post was told to an answer of this member's, and what that came to, over the stretch; and when counting began
  async function toldOf(me, type) {
    const by = new Map(); if (!type) return { by, since: null };
    for (const r of await q(`SELECT l.post_out AS post, l.value, c.time, (c.time > now() - ($3 || ' days')::interval) AS lately FROM mench.links l JOIN mench.chains c ON c.id = l.id
        WHERE l.type = $1 AND l.user_in = $2 AND l.post_out IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id`, [type, me.id, String(DAYS)])) {
      const had = by.get(N(r.post)) || { told: 0, chars: 0, cost: 0, priced: 0, last: null }, v = toldRead(r.value);
      had.last = r.time;
      if (r.lately) { had.told++; had.chars += v.chars; if (v.cost !== null) { had.cost += v.cost; had.priced++; } }
      by.set(N(r.post), had);
    }
    const [first] = await q(`SELECT min(c.time) AS t FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.type = $1`, [type]);
    return { by, since: first && first.t ? Math.floor((Date.now() - new Date(first.t).getTime()) / 86400000) : null, sinceAt: first && first.t ? first.t : null };
  }

  // What the page shows a member: the app and the part that counts by their own names, the layers in order, and the sums.
  async function page(site, me) {
    const at = await ids(), hub = await named(at[BORN.hub]); if (!hub) return { ok: false, error: Sx('SayContextHubIsNotReadyOnThisLedgerYet39mi', "Context Hub is not ready on this ledger yet") };
    const projects = await brief.projects(me).catch(() => []), items = await itemsOf(site, me, projects), off = await brief.offFor(me), told = await toldOf(me, at[BORN.told]);
    const dates = await brief.untilFor(me).catch(() => new Map());      // post → the date its member set on it (the newest)
    // which of their own items name a project of theirs: shared with it where they run it (Project Context)
    const ownIds = items.filter(x => x.from === 'own').map(x => x.id), sharedAt = new Map();
    if (ownIds.length && projects.length) for (const r of await q(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [ownIds, projects.map(p => N(p.id))])) {
      const pr = projects.find(p => N(p.id) === N(r.user_in)); if (pr) sharedAt.set(N(r.post_in), [...(sharedAt.get(N(r.post_in)) || []), { handle: pr.handle, name: pr.name, runs: !!pr.runs }]); }
    // which items name an agent of theirs (apps/7694826.js): told when that agent answers, and to no other answer
    const made = await brief.agents(me).catch(() => []), agentAt = new Map();
    if (made.length && items.length) for (const r of await q(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL`, [items.map(x => x.id), made.map(a => N(a.id))])) {
      const a = made.find(x => N(x.id) === N(r.user_in)); if (a) agentAt.set(N(r.post_in), [...(agentAt.get(N(r.post_in)) || []), { handle: a.handle, name: a.name }]); }
    const born = items.length ? new Map((await q(`SELECT p.id, (SELECT min(c.time) FROM mench.chains c WHERE c.id = p.id) AS t FROM mench.posts p WHERE p.id = ANY($1::bigint[])`, [items.map(x => x.id)])).map(r => [N(r.id), r.t])) : new Map();
    const seen = new Map(); for (const x of items) { const k = x.kind + ':' + sameKey(x.text); if (k.length > x.kind.length + 12) seen.set(k, (seen.get(k) || 0) + 1); }
    const alone = ANY + ':' + me.id + ':';
    const rows = items.map(x => {
      const t = told.by.get(x.id) || { told: 0, chars: 0, cost: 0, priced: 0, last: null }, mine = brief.SWITCHED.has(x.from), on = !(mine && off.has(x.id)), each = (brief.MOST[x.kind] || {}).each || 0;
      const u = mine ? dates.get(x.id) || null : null;      // the date they set on it, where it is theirs to switch
      const made = born.get(x.id), age = made ? Math.floor((Date.now() - new Date(made).getTime()) / 86400000) : 0;
      const row = { post: x.hashtag, title: x.title || x.hashtag, kind: x.kind, from: x.from, by: x.by, chars: x.text.length, tokens: tokensOf(x.text.length), each,
        reads: !x.limits ? 'everyone' : x.limits === alone ? 'me' : 'some',      // who may read an answer that was told it: a limited item is told only for a post as limited
        on, mine, until: u ? { kind: u.kind, at: u.at.toISOString(), past: untilPast(u) } : undefined, told: t.told, toldTokens: tokensOf(t.chars), cost: t.priced ? Math.round(t.cost * 1e6) / 1e6 : null, last: t.last, age,
        same: (seen.get(x.kind + ':' + sameKey(x.text)) || 0) > 1,
        project: x.project ? { handle: x.project.handle, name: x.project.name } : undefined,      // set by this project, for its members
        shared: sharedAt.get(x.id) || undefined,
        agents: agentAt.get(x.id) || undefined };                                                  // it names these agents of theirs: told when one of them answers, and to no other answer                                                 // their own item, naming these projects of theirs
      row.flags = flagsOf(row, told.since);
      return row;
    });
    const K = await brief.kinds(), kinds = [];
    for (const [kind, k] of Object.entries(K)) { const u = await named(k.id); kinds.push({ kind, handle: k.handle, name: k.name, cover: u ? u.cover : '', about: u ? u.about : '', most: brief.MOST[kind] || {} }); }
    const live = rows.filter(r => r.on);
    // Thread Memory (threadmemory.js): the conversations they keep a memory of or pinned posts to, each with how often its memory was told
    const chats = threads ? (await threads.list(me).catch(() => [])).map(c => { const t = c.memory ? told.by.get(N(c.memory.id)) : null, { id, ...memory } = c.memory || {};
      return { ...c, memory: c.memory ? { ...memory, tokens: tokensOf(memory.chars), told: t ? t.told : 0, cost: t && t.priced ? Math.round(t.cost * 1e6) / 1e6 : null, last: t ? t.last : null } : null }; }) : [];
    const thread = threads ? { feature: await named(at[BORN.thread]), on: await threads.on(me).catch(() => false), chats } : null;
    return { ok: true, app: hub, costs: await named(at[BORN.costs]), projects: projects.map(p => ({ handle: p.handle, name: p.name, cover: p.cover, runs: !!p.runs })), thread, days: DAYS, since: told.sinceAt || null, charsAToken: CHARS_A_TOKEN, kinds, rows,
      totals: { items: rows.length, on: live.length, tokens: live.reduce((t, r) => t + r.tokens, 0), told: rows.reduce((t, r) => t + r.told, 0), toldTokens: rows.reduce((t, r) => t + r.toldTokens, 0),
        cost: rows.some(r => r.cost !== null) ? Math.round(rows.reduce((t, r) => t + (r.cost || 0), 0) * 1e6) / 1e6 : null, flagged: rows.filter(r => r.flags.length).length } };
  }

  // A member switches one item off, or on again: { post: its hashtag, on }. Only what is theirs to switch.
  async function set(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), type = at[BORN.off]; if (!type) throw new Say(Sx('SayContextHubIsNotReadyOnThisLedgerYet39mi', "Context Hub is not ready on this ledger yet"));
    const tag = String(body && body.post || '').replace(/^#/, '').slice(0, 80).toLowerCase(), on = !!(body && body.on);
    const item = (await itemsOf(site, me, await brief.projects(me).catch(() => []))).find(x => String(x.hashtag).toLowerCase() === tag);
    if (!item) throw new Say(Sx('SayThatIsNotAPostYourAIsAreTold7mru', "That is not a post your AIs are told"));
    if (!brief.SWITCHED.has(item.from)) throw new Say(Sx('SayWhatThisSiteOrATeamSetsIsToldToEveryAnswerHe1qzw', "What this site or a team sets is told to every answer here: it is not yours to switch off"));
    return write(async run => {
      const had = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [type, me.id, item.id]);
      // an item whose expiry has passed is off by its date: switching it on is keeping it, and takes the date off
      const gone = on && at[BORN.until] ? (await run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [at[BORN.until], me.id, item.id])).filter((l, i, all) => { const u = untilRead(all[all.length - 1].value); return !!u && u.kind === 'expires' && untilPast(u); }) : [];
      if ((on ? !had.length : had.length === 1) && !gone.length) return { ok: true, chains: 0, post: item.hashtag, on };
      for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
      if (!on) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5)`, [site.id, me.id, type, me.id, item.id]);
      for (const l of gone) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);      // switched on again after it lapsed: kept, with no date
      log('member ' + me.id + ' switched a post of context ' + (on ? 'on' : 'off'));
      return { ok: true, chains: had.length + (on ? 0 : 1) + gone.length, post: item.hashtag, on };
    });
  }
  // A date on an item of one's own: { post, until: 'expires' | 'review' | 'none', at: the instant, as the page sends the end of the chosen day }.
  // A new date takes the place of the one before; 'none' takes it off. Signed in on the site only.
  async function until(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), type = at[BORN.until]; if (!type) throw new Say(Sx('SayContextHubIsNotReadyOnThisLedgerYet39mi', "Context Hub is not ready on this ledger yet"));
    const tag = String(body && body.post || '').replace(/^#/, '').slice(0, 80).toLowerCase(), kind = String(body && body.until || '');
    const item = (await itemsOf(site, me, await brief.projects(me).catch(() => []))).find(x => String(x.hashtag).toLowerCase() === tag);
    if (!item) throw new Say(Sx('SayThatIsNotAPostYourAIsAreTold7mru', "That is not a post your AIs are told"));
    if (!brief.SWITCHED.has(item.from)) throw new Say(Sx('SayWhatThisSiteOrATeamSetsIsNotYoursToPutADateO1j4s', "What this site or a team sets is not yours to put a date on"));
    const value = kind === 'none' ? '' : untilValue(kind, body.at);
    if (kind !== 'none' && !value) throw new Say(Sx('SayChooseADayAfterTodayTenYearsAheadAtTheMost1v47', "Choose a day after today, ten years ahead at the most"));
    return write(async run => {
      const had = await run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND post_out = $3 AND user_out IS NULL AND post_in IS NULL ORDER BY id`, [type, me.id, item.id]);
      if (value ? had.length === 1 && had[0].value === value : !had.length) return { ok: true, chains: 0, post: item.hashtag, until: value ? untilRead(value).kind : null };
      for (const l of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]);
      if (value) await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_out => $5, p_value => $6)`, [site.id, me.id, type, me.id, item.id, value]);
      log('member ' + me.id + (value ? ' set a date on a post of context' : ' took the date off a post of context'));
      return { ok: true, chains: had.length + (value ? 1 : 0), post: item.hashtag, until: value ? untilRead(value).kind : null, at: value ? untilRead(value).at.toISOString() : null };
    });
  }
  // Sources on an answer: what one answer written for this member was told, from the links noted as it was written. Each
  // source that is still among what their AIs are told comes with its name and, where it is theirs to switch, its switch.
  // One that is not (removed since, no longer theirs to read, a conversation's own memory) is counted and not named.
  async function sources(site, me, tag) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const at = await ids(), type = at[BORN.told], hub = await named(at[BORN.hub]);
    const [p] = await q(`SELECT id, hashtag FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(tag || '').replace(/^#/, '').slice(0, 80)]);
    if (!p || !type) throw new Say(Sx('SayThereIsNoSuchAnswer', "There is no such answer"));
    const told = await q(`SELECT l.post_out AS post, l.value FROM mench.links l WHERE l.type = $1 AND l.user_in = $2 AND l.num = $3 AND l.post_out IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL ORDER BY l.id`, [type, me.id, N(p.id)]);
    const out = { ok: true, post: p.hashtag, hub: hub ? { handle: hub.handle, name: hub.name } : null, sources: [], more: 0 };
    // told its member's connections, in a line for each (acts.js; Shervin, 18 December 2026): the answer says how many on
    // itself, as a reference to the field of AI Settings that switches the line
    { const lf = (await idsOf(q, ['aiconnectionsline'])).aiconnectionsline, [l] = lf ? await q(`SELECT l.value, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.links l JOIN mench.users u ON u.id = l.user_in
        WHERE l.post_in = $1 AND l.user_in = $2 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id LIMIT 1`, [N(p.id), lf]) : [];
      if (l && N(String(l.value || '').trim()) > 0) out.line = { n: N(String(l.value).trim()), name: l.name, handle: l.handle }; }
    if (!told.length) return out;
    const items = new Map((await itemsOf(site, me, await brief.projects(me).catch(() => []))).map(x => [N(x.id), x])), off = await brief.offFor(me), seen = new Set();
    for (const r of told) {
      const id = N(r.post); if (seen.has(id)) continue; seen.add(id);
      const x = items.get(id), v = toldRead(r.value);
      if (!x) { out.more++; continue; }
      const mine = brief.SWITCHED.has(x.from);
      out.sources.push({ post: x.hashtag, title: x.title || x.hashtag, kind: { handle: x.kindUser.handle, name: x.kindUser.name || x.kindUser.handle, cover: x.kindUser.cover || '' }, from: x.from,
        project: x.project ? { handle: x.project.handle, name: x.project.name } : undefined, tokens: tokensOf(v.chars), cost: v.cost === null ? null : Math.round(v.cost * 1e6) / 1e6, mine, on: !(mine && off.has(id)) });
    }
    return out;
  }
  // Add any post to your context. `open`: what can be done with this post, for this member, with nothing written.
  // `pin`: the post is pinned to the conversation it is in, or (on: false) taken off it. Signed in on the site only.
  async function add(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const tag = String(body && body.post || '').replace(/^#/, '').slice(0, 80), [row] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    const words = row && readAs ? await readAs(row, me) : null;
    if (!row || words === null) throw new Say(Sx('SayThatPostIsNotOneYouCanOpen', "That post is not one you can open"));
    const K = await brief.kinds(), mine = N(row.creator) === me.id, limits = (await brief.limitsOf([N(row.id)])).get(N(row.id)) || '', alone = limits ? ';@' + me.handle : '';
    const named = new Set((await q(`SELECT user_in FROM mench.links WHERE post_in = $1 AND user_in = ANY($2::bigint[]) AND user_out IS NULL AND post_out IS NULL AND coalesce(value, '') = ''`, [N(row.id), [K.memory, K.knowledge].filter(Boolean).map(k => N(k.id))])).map(r => N(r.user_in)));
    const thread = threads ? await threads.shown(me, N(row.id)).catch(() => null) : null;
    if (body.do === 'pin') {
      if (!thread) throw new Say(Sx('SayThreadMemoryIsNotReadyOnThisLedgerYet', "Thread memory is not ready on this ledger yet"));
      const on = body.on !== false, had = thread.pins.map(x => x.post), has = had.some(h => h.toLowerCase() === row.hashtag.toLowerCase());
      if (on === has) return { ok: true, chains: 0, pinned: has, root: thread.root };
      if (on && had.length >= PINS_MOST) throw new Say(Sx('SayThisConversationHasPostsPinnedTheMostItHolds4nxd', "This conversation has {} posts pinned, the most it holds. Take one off first", PINS_MOST));
      const done = await threads.save(site, me, { post: row.hashtag, pins: on ? [...had, row.hashtag] : had.filter(h => h.toLowerCase() !== row.hashtag.toLowerCase()) });
      log('member ' + me.id + (on ? ' pinned a post to a conversation' : ' took a pin off a conversation'));
      return { ok: true, chains: done.chains, pinned: on, root: thread.root };
    }
    const said = mine ? words : wordsOf(words) || words;      // somebody else's post by its own words: an answer without the lines that say what it replies to and what it took (apps/7694832.js)
    const kindOf = (key, k) => !k ? null : { key, handle: k.handle, name: k.name || k.handle, cover: k.cover || '', is: named.has(N(k.id)),
      // a post of theirs: the line that makes it one. Somebody else's: the new post of their own, to read before it is published
      line: mine ? '@' + k.handle : undefined, text: mine ? undefined : key === 'memory' ? copyText({ words: said, kind: k.handle, source: row.hashtag, alone }) : leadText({ title: words, kind: k.handle, source: row.hashtag, alone }) };
    const at = await ids(), pinUser = await named$(at[BORN.pin]);
    return { ok: true, post: { hashtag: row.hashtag, title: String(words).split('\n')[0].replace(/[@#]/g, '').trim().slice(0, 120) || row.hashtag, mine, limited: !!limits, long: !mine && String(said).length > COPY_MOST },
      kinds: [kindOf('memory', K.memory), kindOf('knowledge', K.knowledge)].filter(Boolean), most: { copy: COPY_MOST },
      pin: thread ? { name: pinUser ? pinUser.name : '', cover: pinUser ? pinUser.cover : '', root: thread.root, title: thread.title, pinned: thread.pins.some(x => x.post.toLowerCase() === row.hashtag.toLowerCase()), pins: thread.pins.length, most: PINS_MOST, on: await threads.on(me).catch(() => false) } : null };
  }
  // how many items a member's AIs are told today: the number beside the app in the menu
  async function count(me) { if (!me) return 0; const off = await brief.offFor(me), K = await brief.kinds(), projects = await brief.projects(me).catch(() => []); let n = 0;
    for (const k of Object.values(K)) n += (await brief.postsOf(me, k, { site: null, workspaces: [], projects }, 300)).filter(r => !(off.has(r.id) && brief.SWITCHED.has(r.from))).length;
    return n; }
  // Thread Memory: one conversation as its member keeps it, found by the hashtag of any post in it; and their own words or pins for it
  async function thread(me, tag) {
    if (!threads) return { ok: false, error: Sx('SayThreadMemoryIsNotReadyOnThisLedgerYet', "Thread memory is not ready on this ledger yet") };
    const [row] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [String(tag || '').replace(/^#/, '').slice(0, 80)]);
    const one = row ? await threads.shown(me, N(row.id)).catch(() => null) : null;
    if (!one) return { ok: false, error: Sx('SayThatPostIsNotOneYouCanOpen', "That post is not one you can open") };
    const { id, ...memory } = one.memory || {};
    return { ok: true, thread: { ...one, memory: one.memory ? memory : null } };
  }
  const threadSet = (site, me, body) => { if (!threads) throw new Say(Sx('SayThreadMemoryIsNotReadyOnThisLedgerYet', "Thread memory is not ready on this ledger yet")); return threads.save(site, me, { post: body.thread, text: body.text, pins: body.pins }); };
  // Save from the browser: the post that would keep a page or a selection, for its member to read in the writing window.
  // Only for a member signed in on the site. Nothing is written here, and the address is never asked.
  async function keep(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const K = await brief.kinds(), b = body && typeof body === 'object' ? body : {};
    if (!K.memory) throw new Say(Sx('SayContextHubIsNotReadyOnThisLedgerYet39mi', "Context Hub is not ready on this ledger yet"));
    const made = keepText({ url: b.url, title: b.title, text: b.text, description: b.description, me: me.handle, memory: K.memory.handle, knowledge: K.knowledge ? K.knowledge.handle : '' });
    if (!made) throw new Say(Sx('SayThereIsNothingToSaveFromThatPageItNeedsAWebA6a95', "There is nothing to save from that page: it needs a web address and either a title or something selected"));
    return { ok: true, text: made.text, kind: made.kind, cut: made.cut, as: { handle: K[made.kind].handle, name: K[made.kind].name } };
  }
  return { toldAt, page, set, count, thread, threadSet, sources, add, until, keep };
};

module.exports = Object.assign(hubOf, { SPEC, BORN, TOLD, OFF, SOURCES, ADD, UNTIL, KEEP_MOST, keepText, addressOf, untilRead, untilValue, untilPast, COPY_MOST, inert, copyText, leadText, POST_DROPDOWN, DAYS, UNUSED_AFTER, CHARS_A_TOKEN, tokensOf, toldValue, toldRead, flagsOf, sameKey });
