// Context (@Context): any user's context in one place, what an AI is told of it, and Optimize Context.
// What Mench is, in full: https://mench.com/about
'use strict';
// Every source is a context, and so is every note: what the ledger links to it, as it stands at this moment. Nothing is kept
// for it, and nothing else is ever told: a change on the ledger is a change of the context.
//
//   a source   its card: its name, its description, and what it stands under
//              its values: each link that places it under a field with a value ("Check-in: 4 pm")
//              what stands under it: how many, and their names
//              what it is named after, and what is named after it (@NamedAfter: New Note comes from Note), so that a name is read with its kin
//              the facts written of it: posts that name it and @AIMemory
//              the posts that reference it, those that share words with what is asked first
//   a note     its words, the photos and videos it shows, the notes it leads to, and the sources all of them name
//
// Who may be told: only what everybody who reads the answer may read (readers.js, everyone and tells). That holds for a post,
// for a photo and for a value: a value is told only where the page of the source would show it to each of them, what a connection
// brought in only where each of them reads that connection, and what a field for an email address or a phone number says to no AI at all.
//
// What an answer is told (told(), read by brief.js for every answer): the context of each source its post names, at most six;
// the card and the open values of whoever asks; and a line for each source that the conversation above it and the notes it leads
// to name. All of it capped. Never the site's own parts (apps, AI apps and their versions, commands, the kinds, types of links,
// the fields of profiles). Never off the record (@OffTheRecord). A member switches a source's context off for their own AIs here:
// a hidden link of the type @ContextNotTold from them to the source. No model is asked to decide any of it, and no token is
// spent but the words told.
//
// Optimize Context spends tokens, so: only at its member's press, signed in on the site, never through a key, an agent or a loop;
// with their own key, on the model they choose; within their budget and guardrails (ai.aside); one question a post; and what it
// took is written on the draft that came of it, a post by that model limited to the member, referencing @OptimizeContext and the
// post it rewrote. Only a post the member wrote. The lines of the post that begin with a reference (the ledger's lines: limits,
// kinds, fields and their values) are never sent and never changed. A new version is written only when the member presses Save
// after reading it, as a new version of the post (pub.publish, edit): the one before stays on the ledger, voided.
const often = require('../often');
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({ TellAnAIAboutNamedSources: { needs: 'sources', may: 'facts, space' }, RewriteContextAsAsked: { needs: 'to do, own words, words', may: 'about', both: true } });      // what a model is told, as the ledger has it
const { idsOf, typedOf } = require('../born');
const ledgerOrder = require('../ledgerorder');
const spaces = require('../spaces');                             // which sources are spaces
const { own } = require('../conversation');                    // a note's own words, without the lines that only say who reads it and what it is linked to
const { rank, wordsOf } = require('../brief');
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in a post: no sign in it references anything

const N = Number, INCLUDE = 4230, ANY = 27984, VOID = 44395, POST_DROPDOWN = 11047, WJ = '\u2060';
const CONTACT = [32097, 42181];                                // the two types of data that are a way to reach somebody (an email address, a phone number): profiles.js, TYPE
const BORN = { app: 'Context', optimize: 'OptimizeContext', untold: 'ContextUntold', record: 'OffTheRecord', named: 'NamedAfter' };
const KINDS = require('../brief').BORN;                         // the four kinds of context, by the handles they were born with
const MOST = {
  page: 30, below: 24, co: 12, counted: 10000, scan: 400, text: 600, mine: 200,
  told: { users: 6, all: 9000, one: 3600, card: 600, above: 6, values: 24, value: 240, matched: 800, held: 1800, below: 12, facts: 5, fact: 400, posts: 4, each: 600, scan: 200, asker: 700, others: 8, other: 200 },      // characters: of all of it, of one source, of its card, of a value (`matched`: one that shares words with the question), of its values together, of a fact, of a post; `others`: the sources the other notes told with it name, a line each
  whole: { one: 60000, values: 200, value: 2000, matched: 2000, held: 20000, below: 200, facts: 50, fact: 2000, posts: 20, each: 2000, scan: 400 },      // the same, where all of a source is asked for as text (/@Handle.md)
  read: 12000, say: 1000, out: 12000, hour: 60, title: 100,
};
// The lists whose users are the site's own parts, with how many steps under them a user may stand and still be one: an AI
// app's version stands under the app's list of versions, which stands under the app, which stands under @AIApps.
const MACHINERY = [['apps', 1], ['AIApps', 3], ['AICommands', 1], ['AIContext', 1], ['HiddenTransaction', 1], ['Follows', 1], ['PrivateValues', 1], ['ContextManagement', 2],
  ['PostType', 2], ['Legend', 1], ['chainusertype', 1], ['OldUnlockSystem', 1],      // the parts of a form (a question, Required) and the kinds of chain
  ['DynamicInputField', 1], ['DynamicProfiles', 1], ['AllDataTypes', 1],
  ['Memory', 1], ['DynamicInputs', 1], ['WebsiteThemeItems', 1], ['MENCHPlatform', 1], ['InputsNothing', 1], ['HiddenApp', 1]];      // the platform's own settings and lists, its looks, its pages      // every field of a profile (a PMS's fields among them), the profiles, the types of data. (Under a field stands its answer: a user, never a part)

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

module.exports = ({ pool, q, pub, ai, under, LIMITS, readers, values = async () => [], imported = () => false, titles = async () => {}, seen: MAY_SEE = () => 'TRUE', theirSpaces = async _me => [], hidden = async _me => new Set(), site: home = () => null, log = () => {} }) => {      // hidden(me): the members this one muted or blocked (social.js); values(rows, them, me): of these links, the ones whose value everybody of `them` may read, as they read; seen(alias, reader's id): in SQL, whether they may see a source that is a file; imported(handle): did a connection bring it in; titles(rows, me): what those are called, for a member who reads the connection (server.js)
  const { Say } = pub;
  const known = () => made('the sources of Context', async () => {
    const at = await idsOf(q, [...Object.values(BORN), ...Object.values(KINDS), ...MACHINERY.map(m => m[0])]), v = {
      app: N(at[BORN.app.toLowerCase()]) || 0, optimize: N(at[BORN.optimize.toLowerCase()]) || 0, untold: N(at[BORN.untold.toLowerCase()]) || 0, record: N(at[BORN.record.toLowerCase()]) || 0, named: N(at[BORN.named.toLowerCase()]) || 0,
      kinds: Object.entries(KINDS).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0]).filter(x => x[1]),
      machinery: MACHINERY.map(([h, d]) => [N(at[h.toLowerCase()]) || 0, d]).filter(x => x[0]).concat([[POST_DROPDOWN, 1]]), aiApps: N(at.aiapps) || 0 };
    return v;
  });
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayContextIsNotSetUpOnThisLedgerYet', "{Context} is not set up on this {ledger} yet")); return k; };
  const onSite = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInOnTheSiteFirst', "Sign in on the site first")); };
  const pressed = often(MOST.hour);                                 // the posts a member had rewritten this hour
  const OPEN = col => `NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = ${col} AND x.type = ANY($LIMITS::bigint[]))`;
  // the open posts that reference a user, as ids, newest first: walked down the index of the posts that mention a user
  const REFS = (user, { bare = false, before = '', not = '', most }) => `SELECT DISTINCT l.post_in FROM mench.links l WHERE l.user_in = ${user} AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL
      AND EXISTS (SELECT 1 FROM mench.posts b WHERE b.id = l.post_in AND b.body IS NOT NULL) ${bare ? "AND coalesce(l.value, '') = ''" : ''} ${before ? 'AND (' + before + ' = 0 OR l.post_in < ' + before + ')' : ''} ${not ? 'AND l.post_in <> ALL(' + not + ')' : ''} AND ${OPEN('l.post_in')} ORDER BY l.post_in DESC LIMIT ${most}`;
  const sql = (text, args) => { const i = args.length + 1; return q(text.replace(/\$LIMITS/g, '$' + i), [...args, LIMITS]); };
  const userOf = async (id, reader = 0) => { const [u] = await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio FROM mench.users u WHERE u.id = $1 AND ${MAY_SEE('u', reader)}`, [id]);      // (a photo of a closed note is no source to who may not read that note)
    return u ? { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover, about: String(u.bio).split('\n')[0].slice(0, 400), bio: u.bio } : null; };
  const shown = rows => rows.map(r => ({ handle: r.handle, name: r.name || r.handle, cover: r.cover || '' }));

  // Which of these sources are the site's own parts, by the lists they stand under (MACHINERY): a set of ids. The lists, and what
  // stands under them down to the last step but one, are few and kept in memory: only the last step is asked, of the sources in hand.
  // (a link with a value from a field to a source is the field's answer, the source's website or email, and makes it no part of
  // the site; only a version is listed with a value, its model's id, so only under the AI apps does a value count)
  const holders = tops => made('the lists the parts of the site stand under: ' + JSON.stringify(tops), async () => {
    const k = await known(), out = { any: new Set(), bare: new Set() };
    for (const [top, steps] of tops) {
      const into = top === k.aiApps ? out.any : out.bare; let at = [top]; into.add(top);
      for (let d = 1; d < steps && at.length; d++) { at = (await q(`SELECT DISTINCT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL${into === out.bare ? " AND coalesce(l.value, '') = ''" : ''}`, [at, INCLUDE])).map(r => N(r.id)).filter(id => !into.has(id)); at.forEach(id => into.add(id)); }
    }
    return { any: [...out.any], bare: [...out.bare] };
  });
  async function machinery(ids, only = null) {      // only: [[a list's id, steps]] in place of MACHINERY
    ids = [...new Set(ids.map(N).filter(Boolean))]; if (!ids.length) return new Set();
    const k = await known(), tops = only || k.machinery; if (!tops.length) return new Set();
    const { any, bare } = await holders(tops), out = new Set(only ? [] : k.kinds.map(x => x[1]).filter(id => ids.includes(id)));
    for (const r of await q(`SELECT DISTINCT a.user_out AS id FROM (SELECT l.user_out, l.user_in, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.type = $2 AND l.user_in IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL OFFSET 0) a
      WHERE a.user_in = ANY($3::bigint[]) OR (a.user_in = ANY($4::bigint[]) AND coalesce(a.value, '') = '')`, [ids, INCLUDE, any, bare])) out.add(N(r.id));
    return out;
  }
  // the users a member switched off for their own AIs
  async function untoldBy(me) {
    const k = await known(); if (!k.untold || !me) return new Set();
    return new Set((await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [k.untold, me.id])).map(r => N(r.user_out)));
  }
  // The open posts that reference a user, newest first: [{ id, hashtag, body, creator, by }]. `bare`: only where the
  // reference carries no value (the user named as a subject, not a field set to something)
  const openPosts = (uid, { before = 0, most = MOST.page, bare = false, not = [] } = {}) => sql(`SELECT p.id, p.hashtag, p.body, p.creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname
      FROM (${REFS('$1', { bare, before: '$2::bigint', not: '$3::bigint[]', most: N(most) })}) r JOIN mench.posts p ON p.id = r.post_in JOIN mench.users w ON w.id = p.creator
      WHERE p.body IS NOT NULL ORDER BY p.id DESC`, [uid, N(before) || 0, not.map(N)]);
  // a post's words as they read: every id named back
  async function readAll(rows) {
    const names = await pub.lookup(q, rows.map(r => String(r.body || '')), []);
    return rows.map(r => ({ ...r, text: pub.named(String(r.body || ''), names).replace(/\n{3,}/g, '\n\n').trim() }));
  }
  const titleOf = text => oneLine(String(text || '').split('\n').find(l => l.trim() && !LEDGER_LINE.test(l)) || String(text || '').split('\n')[0] || '', MOST.title).replace(/[@#]/g, '') || '-';
  // The users a user is placed under: [{ handle, name, cover }]
  // (a link that carries a value from a field to the user is that field's answer, its website or its email: not a place)
  const aboveOf = (uid, most) => q(`SELECT u.id, u.handle, u.name, u.cover FROM mench.links l JOIN mench.users u ON u.id = l.user_in
      WHERE l.user_out = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') = '' ORDER BY l.id LIMIT ${N(most)}`, [uid, INCLUDE]);

  // ---------- what an AI is told (brief.js asks this for every answer) ----------
  // Of these posts, those people wrote about something: not a question put to an AI (a post that references an AI app or one
  // of its versions) and not an AI's answer (written by one). What was asked and answered is in the conversations already
  async function humans(rows) {
    if (!rows.length) return rows;
    const k = await known(); if (!k.aiApps) return rows;
    const refs = await q(`SELECT DISTINCT post_in, user_in FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL`, [rows.map(r => N(r.id))]);
    const ai = await machinery([...refs.map(r => N(r.user_in)), ...rows.map(r => N(r.creator))], [[k.aiApps, 3]]);
    if (!ai.size) return rows;
    const asks = new Set(refs.filter(r => ai.has(N(r.user_in))).map(r => N(r.post_in)));
    return rows.filter(r => !asks.has(N(r.id)) && !ai.has(N(r.creator)));
  }
  // The card of a source as an AI is told it: its name, its description, and the sources it is placed under. `asked`: the words of
  // a question; a person's places are many and old, so of whoever asks only those that share a word with it are said (`few`)
  async function card(u, { asked = '', few = false } = {}) {
    const parents = await q(`SELECT u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in
      WHERE l.user_out = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') = '' ORDER BY l.id LIMIT 60`, [u.id, INCLUDE]);
    const part = await machinery(parents.map(r => N(r.id))), words = new Set(wordsOf(asked)), met = r => wordsOf(r.handle.replace(/([a-z])([A-Z])/g, '$1 $2') + ' ' + (r.name || '')).some(w => words.has(w));      // the lists that are the site's own say nothing of what it is
    const all = parents.filter(r => !part.has(N(r.id)) && N(r.id) !== u.id), above = [...all.filter(met), ...(few ? [] : all.filter(r => !met(r)))].slice(0, MOST.told.above).map(r => '@' + r.handle);
    let about = inert(oneLine(u.bio, MOST.told.card)); if (about && above.length && !/[.!?…:]$/.test(about)) about += '.';
    return cut('@' + u.handle + (u.name && u.name !== u.handle ? ' (' + inert(oneLine(u.name, 80)) + ')' : '') + (about ? ': ' + about : '') + (above.length ? ' ' + Sx('SayPlacedUnder0rn2', "Placed under {}.", above.join(', ')) : ''), MOST.told.card + 200);
  }
  // Its values: the links that place it under a field with a value, those every reader may read, the ones that share words with the
  // question first: [{ name, value }]. Never an email address or a phone number: a field of one of those two types
  async function valuesOf(u, { me = null, them, asked = '', cap = MOST.told, most = cap.values }) {
    if (them.open) return [];
    const rows = await q(`SELECT l.id, l.type, l.user_in, l.user_out, l.value, l.creator, f.handle, coalesce(nullif(f.name, ''), f.handle) AS name FROM (SELECT * FROM mench.links WHERE user_out = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL AND coalesce(value, '') <> '' OFFSET 0) l JOIN mench.users f ON f.id = l.user_in
      WHERE NOT EXISTS (SELECT 1 FROM mench.links t WHERE t.user_out = l.user_in AND t.user_in = ANY($3::bigint[]) AND t.type = $2 AND t.post_in IS NULL AND t.post_out IS NULL) ORDER BY l.id LIMIT 500`, [u.id, INCLUDE, CONTACT]);
    const may = rows.length ? await values(rows, them, me) : [], words = new Set(wordsOf(asked)), out = [], said = new Set();
    const score = r => wordsOf(r.name).filter(w => words.has(w)).length * 2 + wordsOf(String(r.value).slice(0, 2000)).filter(w => words.has(w)).length;
    for (const r of may.map((x, i) => ({ ...x, i, score: score(x) })).sort((a, b) => b.score - a.score || a.i - b.i)) {
      const value = cut(inert(oneLine(r.value, 4000)), r.score ? cap.matched : cap.value), key = r.name + ' ' + value;
      if (!value || said.has(key)) continue;                  // (two connections that keep one listing say the same of it)
      said.add(key); out.push({ name: inert(oneLine(r.name, 60)), value }); if (out.length >= most) break;
    }
    return out;
  }
  // What stands under it: how many, and the names of a few, those that share a word with the question first. The people of a space
  // are for those who open it to know, and what a connection brought in for those who read that connection (`known`: all of them do)
  async function belowOf(u, { me, them, asked = '', known = false, cap = MOST.told }) {
    if ((spaces.held().byId.has(u.id) && (them.open || them.far || !them.who.every(w => { const s = spaces.stand(spaces.held(), w); return s.opens.has(u.id) || s.runs.has(u.id); }))) || (imported(u.handle) && !known)) return null;
    const rows = await q(`SELECT u.id, u.handle, u.name, count(*) OVER () AS n FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.user_out <> $1 AND ${MAY_SEE('u', 0)} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 400`, [u.id, INCLUDE]);
    if (!rows.length) return null;
    const words = new Set(wordsOf(asked)), met = r => (words.size && wordsOf(r.handle.replace(/([a-z])([A-Z])/g, '$1 $2') + ' ' + (r.name || '')).some(w => words.has(w)) ? 0 : 1);
    const few = rows.map((r, i) => [met(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, cap.below).map(x => x[2]); if (known) await titles(few, me).catch(() => {});
    return { n: N(rows[0].n), names: few.filter(r => r.title || !imported(r.handle)).map(r => '@' + r.handle + ((r.title || r.name) && r.name !== r.handle ? ' (' + inert(oneLine(r.title || r.name, 60)) + ')' : '')) };
  }
  // The names that belong together: what its own name comes from, and what takes its name from it: { from, names }, each a list of names to say
  async function kinOf(u, cap) {
    const k = await known(); if (!k.named) return null;
    const rows = await q(`SELECT u.handle, u.name, l.user_out = $1 AS up FROM mench.links l JOIN mench.users u ON u.id = CASE WHEN l.user_out = $1 THEN l.user_in ELSE l.user_out END
      WHERE $1 IN (l.user_in, l.user_out) AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND ${MAY_SEE('u', 0)} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 1000`, [u.id, k.named]);
    const say = r => '@' + r.handle + (r.name && r.name !== r.handle ? ' (' + inert(oneLine(r.name, 60)) + ')' : ''), down = rows.filter(r => !r.up);
    return rows.length ? { from: rows.filter(r => r.up).map(say), n: down.length, names: down.slice(0, cap.below).map(say) } : null;
  }
  // where a fact says it is from: the first line that is a web address and nothing else, or a post and nothing else
  const sourceOf = text => { for (const l of String(text || '').split('\n').map(x => x.trim())) { if (/^https:\/\/[^\s<>"']{4,300}$/.test(l)) return { url: l }; const m = /^#([A-Za-z0-9]{2,60})$/.exec(l); if (m) return { post: m[1] }; } return null; };
  /* The posts that reference a source and that everybody of `them` may read, newest first, each { id, hashtag, body, creator, by, text,
     fact }. A fact is nothing new on the ledger: a post that names the source and names @AIMemory on a line of its own, as a
     memory Distill keeps or "Add to My Context" makes already is. It is told before the others and whether or not it shares
     words with what is asked: it was written to be known of that source. Never one by a member the asker muted or blocked. */
  async function postsAbout(u, { me = null, them, not = [], most = MOST.told.scan }) {
    const k = await known(), memory = (k.kinds.find(x => x[0] === 'memory') || [])[1] || 0;
    const ids = (await q(`SELECT DISTINCT l.post_in AS id FROM mench.links l WHERE l.user_in = $1 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.post_in <> ALL($2::bigint[])
        ${them.open ? `AND ${OPEN('l.post_in').replace('$LIMITS', '$3')}` : ''} ORDER BY l.post_in DESC LIMIT ${N(most)}`, them.open ? [u.id, not.map(N), LIMITS] : [u.id, not.map(N)])).map(r => N(r.id));
    const facts = memory && ids.length < most ? [] : memory ? (await q(`SELECT DISTINCT l.post_in AS id FROM mench.links l JOIN mench.links m ON m.post_in = l.post_in AND m.user_in = $2 AND m.user_out IS NULL AND m.post_out IS NULL AND coalesce(m.value, '') = ''
      WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND l.post_in <> ALL($3::bigint[]) ORDER BY l.post_in DESC LIMIT 60`, [u.id, memory, not.map(N)])).map(r => N(r.id)) : [];      // (more posts than are read here: the facts among the older ones are looked for by themselves)
    const all = [...new Set([...ids, ...facts])]; if (!all.length) return [];
    const may = await readers.tells(them, all), rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname,
        EXISTS (SELECT 1 FROM mench.links m WHERE m.post_in = p.id AND m.user_in = $2 AND m.user_out IS NULL AND m.post_out IS NULL AND coalesce(m.value, '') = '') AS fact
      FROM mench.posts p JOIN mench.users w ON w.id = p.creator WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL ORDER BY p.id DESC`, [all.filter(id => may.has(id)), memory]);
    const away = me ? await hidden(me).catch(() => new Set()) : new Set(), kept = rows.filter(r => !away.has(N(r.creator)) || (me && N(r.creator) === N(me.id)));
    const people = new Set((await humans(kept.filter(r => !r.fact))).map(r => N(r.id)));      // a question put to an AI, and its answer, stand in their conversation already
    const words = r => own(r.body).split('\n').filter(l => l.trim() !== '@' + u.id).join('\n').trim();      // (that it references this source is why it stands here)
    return readAll(kept.filter(r => r.fact || people.has(N(r.id))).map(r => ({ ...r, body: words(r) || r.body })));
  }
  /* The context of a source as text, as far as `room` goes: { text, list: [{ id, hashtag, title, text, sent, fact }] }.
       me, them    who asks, and everybody who reads what comes of it
       asked       the words of the question: what shares words with them comes first, and a post that shares none is not told; with no question, the newest
       seen, said  the posts and the words told already: nothing is told twice
       skip        a test of a post's words (a guardrail): one it holds true for is left out
       all         as much of it as MOST.whole says, and the notes that put a question to an AI among them left out all the same */
  async function ofSource(u, { me = null, them, asked = '', all = false, room = all ? MOST.whole.one : MOST.told.one, seen = new Set(), said = new Set(), skip = null, asker = false }) {
    const cap = all ? { ...MOST.told, ...MOST.whole } : MOST.told;
    // every one of its posts names it: the words of its own handle and name are left out of the question, so a post is told for what else it shares
    const own = new Set(String(u.handle + ' ' + u.name).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)), about = String(asked || '').split(/([^\p{L}\p{N}]+)/u).map(w => own.has(w.toLowerCase()) ? ' ' : w).join('');
    const vals = await valuesOf(u, { me, them, asked: about, cap, ...(asker ? { most: 8 } : {}) }), brought = imported(u.handle), known = brought && vals.length > 0;
    if (brought) { const row = { id: u.id, handle: u.handle }; if (known) await titles([row], me).catch(() => {}); u = { ...u, name: row.title || u.name, bio: '' }; }      // what a connection brought in has one name and one description for everybody: its own are among its values
    const lines = [await card(u, { asked: about, few: asker })], list = []; let left = room - lines[0].length, held = Math.min(cap.held, left);
    const say = line => { if (line.length + 1 > left) return false; left -= line.length + 1; lines.push(line); return true; };
    for (const v of vals) { const line = v.name + ': ' + v.value; if (line.length + 1 > held || (skip && skip(line))) continue; held -= line.length + 1; say(line); }
    if (asker) return { text: lines.join('\n'), list };
    const below = await belowOf(u, { me, them, asked: about, known, cap }); if (below && below.names.length) say(Sx('SayUnderItInAll6603', "Under it, {} in all: {}", below.n, below.names.join(', ') + (below.n > below.names.length ? ' …' : '')));
    const kin = brought ? null : await kinOf(u, cap); if (kin && kin.from.length) say(Sx('SayItsNameComesFrom1rhy', "Its name comes from {}", kin.from.join(', '))); if (kin && kin.n) say(Sx('SayNamedAfterItInAll5iw6', "Named after it, {} in all: {}", kin.n, kin.names.join(', ') + (kin.n > kin.names.length ? ' …' : '')));
    const posts = (await postsAbout(u, { me, them, not: [...seen], most: cap.scan })).filter(r => !skip || !skip(r.text)), tell = (r, words, most, by) => {
      const t = cut(inert(String(words).replace(/\s*\n\s*/g, ' ')), most); if (!t.trim() || said.has(t)) return true;      // the same words under another hashtag: told once
      if (!say('#' + r.hashtag + (by ? ' ' + skill.line('SayWhatAnAICannotSee', 'fact', { by: r.by }) : '') + ': ' + t)) return false;
      seen.add(N(r.id)); said.add(t); list.push({ id: N(r.id), hashtag: r.hashtag, title: titleOf(r.text), text: r.text, sent: t.length, fact: by || undefined }); return true; };
    for (const r of posts.filter(x => x.fact).slice(0, cap.facts)) if (!tell(r, split(r.text).prose || r.text, cap.fact, true)) break;
    const rest = posts.filter(x => !x.fact), docs = rest.map(r => ({ id: N(r.id), title: titleOf(r.text), text: r.text, r }));
    for (const r of asked ? rank(about, docs, { most: cap.posts, least: 2 }).map(x => x.doc.r) : rest.slice(0, cap.posts * 2)) if (!tell(r, r.text, cap.each, false)) break;
    return { text: brought && lines.length === 1 ? '' : lines.join('\n'), list };
  }
  // The sources these posts name, those named most first, each with a line of its own: [{ id, handle, line }]. Not the site's own parts
  async function namedIn(ids, { not = [], off = new Set(), most = MOST.told.others }) {
    if (!ids.length) return [];
    const rows = await q(`SELECT l.user_in AS id, count(DISTINCT l.post_in) AS n, min(l.id) AS first FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.user_in <> ALL($2::bigint[])
      GROUP BY l.user_in ORDER BY count(DISTINCT l.post_in) DESC, min(l.id) LIMIT 60`, [ids.map(N), not.map(N)]), part = await machinery(rows.map(r => N(r.id))), out = [];
    for (const r of rows) { const id = N(r.id); if (part.has(id) || off.has(id)) continue; const u = await userOf(id); if (!u || imported(u.handle)) continue;
      out.push({ id, handle: u.handle, line: cut('@' + u.handle + (u.name !== u.handle ? ' (' + inert(oneLine(u.name, 80)) + ')' : '') + (u.bio ? ': ' + inert(oneLine(u.bio, MOST.told.other)) : ''), MOST.told.other) }); if (out.length >= most) break; }
    return out;
  }
  /* What an answer is told of the sources around it: { text, list: the posts told, users: the handles, kind: { id, handle, name } }, or
     null where nothing applies. `drafted`: for a post not yet published, which has no links, the users its words reference, in
     their order (Send Preview); `them`: everybody who reads the answer; `also`: the other posts it is told (the conversation above
     it, and what it leads to), whose sources are said in a line each. */
  async function told({ me, p, text, skip = null, bare = false, already = [], drafted = null, them = { open: true }, also = [] }) {
    if (!me || !p || (!N(p.id) && !drafted) || bare) return null;
    const k = await known(); if (!k.app) return null;
    const named = (drafted || (await q(`SELECT l.user_in, min(l.id) AS first FROM mench.links l WHERE l.post_in = $1 AND l.user_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL
      GROUP BY l.user_in ORDER BY min(l.id) LIMIT 40`, [N(p.id)])).map(r => r.user_in)).slice(0, 40).map(N);
    if (named.includes(k.record)) return null;                // asked off the record
    const s = home(), mine = N(me.id), skipIds = new Set([mine, s ? N(s.id) : 0, k.app]), machine = await machinery(named), off = await untoldBy(me);
    const ids = named.filter(id => !skipIds.has(id) && !machine.has(id) && !off.has(id)).slice(0, MOST.told.users);
    const seen = new Set([N(p.id), ...already.map(N), ...also.map(N)]), said = new Set(), parts = [], list = [], users = [];
    let room = MOST.told.all;
    for (const id of ids) {
      const u = await userOf(id); if (!u) continue;
      const got = await ofSource(u, { me, them, asked: text, room: Math.min(MOST.told.one, Math.max(600, Math.floor(room / Math.max(1, ids.length - users.length)))), seen, said, skip }); if (!got.text) continue; if (got.text.length > room) break;
      room -= got.text.length; users.push(u.handle); parts.push(got.text); list.push(...got.list);
    }
    // whoever asks: their card, and what their profile says to everybody who reads the answer
    if (!off.has(mine)) { const u = await userOf(mine); if (u) { const got = await ofSource(u, { me, them, asked: text, room: MOST.told.asker, skip, asker: true }); if (got.text !== '@' + u.handle && got.text.length <= room) { parts.push(got.text); room -= got.text.length; } } }
    const others = (await namedIn(also, { not: [...skipIds, ...named], off })).filter(x => !skip || !skip(x.line)); if (others.length) parts.push(others.map(x => x.line).join('\n'));
    if (!parts.length) return null;
    const [au] = await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [k.app]);
    return { text: skill('TellAnAIAboutNamedSources', { facts: list.some(x => x.fact), space: !them.open && list.length > 0, sources: parts.join('\n\n') }),
      list, users, kind: { id: k.app, handle: au.handle, name: au.name } };
  }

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
  const EVERYONE = { open: true }, ALONE = me => ({ who: [N(me.id)], limits: '', stop: 0, far: false });      // the two readings a page shows: an answer everyone reads, and one its member alone reads
  /* The context of a note, as an AI is told it where another note leads to it: its words and those of the notes it leads to, the photos
     and videos they show, and a line for each source they name. { text, files, posts, sources: [ids] } */
  async function ofNote(id, { me = null, them }) {
    const tree = await ai.treeTold(me, id, them), names = await namedIn(tree.ids, { most: MOST.co });
    return { text: [tree.text, names.map(x => x.line).join('\n')].filter(Boolean).join('\n\n'), files: tree.files.length, posts: tree.ids.length, sources: names.map(x => x.id) };
  }
  /* The context of these sources and notes, for an app outside Mench that a member connected (apps/7694841.js): [{ of, text }], or
     { of, none: true } for one there is not, or that is not theirs to be told. `names`: '@Handle' and '#Hashtag'; `spaces`: the spaces it is given the
     closed notes of; `skip`: a guardrail; `bearing`: only those of which something shares words with what is asked */
  async function giving(me, names, { spaces: given = [], asked = '', skip = null, bearing = false } = {}) {
    const them = { ...ALONE(me), spaces: given }, off = await untoldBy(me), out = [], seen = new Set(), said = new Set(); await spaces.now();
    for (const name of [...new Set(names.map(x => String(x).trim()).filter(Boolean))].slice(0, MOST.told.users)) {
      if (/^#/.test(name)) { const p = await noteAt(me, name), got = p && (await readers.tells(them, [N(p.id)])).has(N(p.id)) ? await ofNote(N(p.id), { me, them }) : null; if (got || !bearing) out.push(got && got.text ? { of: '#' + p.hashtag, text: got.text } : { of: name, none: true }); continue; }
      const u = await find(name, me); if (!u || off.has(u.id)) { if (!bearing) out.push({ of: name, none: true }); continue; }
      const got = await ofSource(u, { me, them, asked, seen, said, skip }); if (bearing && !got.list.length) continue;
      out.push(got.text ? { of: '@' + u.handle, text: got.text } : { of: '@' + u.handle, none: true });
    }
    return out;
  }
  // The whole context of a source as text, for a program and an AI outside Mench (/@Handle.md): what everyone may read of it. `where`: the site's address
  async function asText(typed, where) {
    const u = await find(typed), got = u ? await ofSource(u, { them: EVERYONE, all: true }) : null; if (!got || !got.text) return null;
    const [card, ...rest] = got.text.replace(/\u2060/g, '').split('\n');
    return { handle: u.handle, text: ['# ' + oneLine(u.name || u.handle, 120), card, rest.map(l => '- ' + l).join('\n'), Sx('SayEachSourceNamedHereHasATextOfItsOwnAtHandleM95a8', "Each {source} named here has a text of its own at {}/@Handle.md, and each {note} at {}/Hashtag.md.", where, where)].filter(Boolean).join('\n\n') + '\n' };
  }
  // The posts of the four kinds that name a user, as this reader may read them, newest first
  async function kindPosts(u, me) {
    const k = await known(); if (!k.kinds.length) return [];
    const kindIds = k.kinds.map(x => x[1]);
    const rows = await q(`SELECT DISTINCT ON (p.id) p.id, p.hashtag, p.body, p.creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname, km.user_in AS kind
      FROM mench.links l JOIN mench.posts p ON p.id = l.post_in JOIN mench.users w ON w.id = p.creator
      JOIN mench.links km ON km.post_in = p.id AND km.user_in = ANY($2::bigint[]) AND km.user_out IS NULL AND km.post_out IS NULL AND coalesce(km.value, '') = ''
      WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND p.body IS NOT NULL ORDER BY p.id DESC LIMIT 60`, [u.id, kindIds]);
    const out = [];
    for (const r of rows) { const words = await ai.readAs({ id: r.id, body: r.body, creator: r.creator }, me || null).catch(() => null); if (words === null || words === undefined) continue; out.push({ ...r, text: String(words) }); }
    return out;
  }
  // the spaces a member belongs to, kept a minute: reading them asks who runs each
  const theirs = new Map();
  async function spacesOf(me) {
    const had = theirs.get(N(me.id)); if (had && Date.now() - had.at < 60000) return had.list;
    const list = await theirSpaces(me).catch(() => []); if (theirs.size > 2000) theirs.clear(); theirs.set(N(me.id), { at: Date.now(), list }); return list;
  }
  // The data of the page: the user's card, what AIs are told of it, its open posts (a page at a time), the users linked to
  // it, and what the reader may do. Nothing is asked of a model and nothing is written. What does not wait on another
  // reading is read at the same time.
  async function page(site, me, { user: typed = '', before = 0 } = {}) {
    const k = await ready(), member = me && !me.viaKey ? me : null;
    const [app, opt, mine] = await Promise.all([userOf(k.app), k.optimize ? userOf(k.optimize) : null, member ? spacesOf(member) : []]);
    const suggest = [...(member ? [{ handle: member.handle, name: member.name || member.handle, cover: member.cover || '', you: true }] : []), ...mine.map(p => ({ handle: p.handle, name: p.name, cover: p.cover || '', space: true }))];
    const out = { ok: true, app: { handle: app.handle, name: app.name, cover: app.cover, about: app.about }, optimize: opt ? { handle: opt.handle, name: opt.name, cover: opt.cover, about: opt.about } : null, suggest, signedIn: !!member,
      most: { page: MOST.page, hour: MOST.hour, say: MOST.say, told: MOST.told } };
    if (!String(typed || '').trim()) return out;
    if (/^\s*#/.test(String(typed))) return { ...out, ...await notePage(member, typed) };
    const u = await find(typed, member);
    if (!u) return { ...out, missing: '@' + String(typed).replace(/^@/, '').slice(0, 60) };
    const space = mine.find(p => N(p.id) === u.id);
    const rows = await readAll(await openPosts(u.id, { before, most: MOST.page + 1 }));
    const more = rows.length > MOST.page, list = rows.slice(0, MOST.page);
    out.user = { handle: u.handle, name: u.name, cover: u.cover, about: u.about, space: !!space, runs: !!(space && space.runs), you: !!member && u.id === N(member.id) };
    out.posts = list.map(r => ({ post: r.hashtag, title: titleOf(r.text), text: cut(r.text, MOST.text), chars: r.text.length, tokens: tokensOf(r.text.length), by: { handle: r.by, name: r.byname }, mine: !!member && N(r.creator) === N(member.id), at: N(r.id) }));
    out.next = more ? N(list[list.length - 1].id) : 0;
    if (N(before)) return out;                                  // a next page: the posts alone
    const [[count], kinded, kindRows, above, below, [bn], co, machineSelf, off, can] = await Promise.all([
      sql(`SELECT count(*) AS n, coalesce(sum(length(p.body)), 0) AS chars, count(*) FILTER (WHERE p.creator = $2) AS mine
        FROM (${REFS('$1', { most: MOST.counted + 1 })}) r JOIN mench.posts p ON p.id = r.post_in`, [u.id, member ? N(member.id) : 0]),
      kindPosts(u, member),
      q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1::bigint[])`, [k.kinds.map(x => x[1])]),
      aboveOf(u.id, 60),
      q(`SELECT u.id, u.handle, u.name, u.cover FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')} LIMIT ${MOST.below}`, [u.id, INCLUDE]),
      q(`SELECT count(*) AS n FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL`, [u.id, INCLUDE]),
      sql(`SELECT u.id, u.handle, u.name, u.cover, count(DISTINCT r.post_in) AS n FROM (${REFS('$1', { most: MOST.scan })}) r
        JOIN mench.links o ON o.post_in = r.post_in AND o.user_in IS NOT NULL AND o.user_in <> $1 AND o.user_out IS NULL AND o.post_out IS NULL JOIN mench.users u ON u.id = o.user_in
        GROUP BY u.id, u.handle, u.name, u.cover ORDER BY count(DISTINCT r.post_in) DESC, u.id LIMIT ${MOST.co + 12}`, [u.id]),
      machinery([u.id]),
      member ? untoldBy(member) : new Set(),
      member && k.optimize ? Promise.all([optionsOf(k), ai.modelChoices(member).catch(() => []), ai.resolveModel(member, '').catch(() => null)]) : null]);
    out.size = { posts: Math.min(N(count.n), MOST.counted), more: N(count.n) > MOST.counted, chars: N(count.chars), tokens: tokensOf(count.chars), mine: N(count.mine) };
    // the context of it: the posts of the four kinds that name it, as this reader may read them
    const kindName = new Map(kindRows.map(r => [N(r.id), r])), runners = new Set(space ? (space.runners || []).map(N) : []);
    const lim = await readers.limitsOf(kinded.map(r => N(r.id))), memoryId = (k.kinds.find(x => x[0] === 'memory') || [])[1] || 0, alone = member ? ANY + ':' + N(member.id) + ':' : '';
    const memoryUser = kindRows.find(r => N(r.id) === memoryId);
    // a fact is added by writing a post: the two lines that make a post one, for the page to open the writing window with
    out.fact = member && memoryUser && !machineSelf.has(u.id) ? { names: '@' + u.handle, kind: '@' + memoryUser.handle, kindName: memoryUser.name, most: MOST.told.facts } : null;
    out.context = kinded.map(r => { const kn = kindName.get(N(r.kind)) || {}, l = lim.get(N(r.id)) || ''; return { reads: !l ? 'everyone' : l === alone ? 'me' : 'some', fact: N(r.kind) === memoryId || undefined, source: (N(r.kind) === memoryId && sourceOf(r.text)) || undefined, post: r.hashtag, title: titleOf(r.text), text: cut(r.text, MOST.text), chars: r.text.length, tokens: tokensOf(r.text.length),
      kind: { handle: kn.handle || '', name: kn.name || '', cover: kn.cover || '' }, by: { handle: r.by, name: r.byname }, mine: !!member && N(r.creator) === N(member.id), forMembers: runners.has(N(r.creator)) }; });
    // the users linked to it, without the site's own parts (a field it answers, a list of the platform's): those are how the site is built, not what it is
    const machine = await machinery([...above, ...below, ...co].map(r => N(r.id))), subject = r => !machine.has(N(r.id)) && N(r.id) !== u.id;
    out.users = { above: shown(above.filter(subject).slice(0, MOST.below)), below: shown(below.filter(subject)), belowCount: N(bn.n), co: co.filter(subject).slice(0, MOST.co).map(r => ({ ...shown([r])[0], posts: N(r.n) })) };
    // what an AI is told of it when a post names it, for this reader
    const self = machineSelf.has(u.id), [open, onlyMe] = self ? [] : await Promise.all([ofSource(u, { them: EVERYONE }), member ? ofSource(u, { me: member, them: ALONE(member) }) : null]);
    out.told = { machine: self, on: member ? !off.has(u.id) : null, ...toldTo(open, onlyMe) }; out.at = open && open.text ? '/@' + u.handle + '.md' : '';
    // what the reader may do with Optimize Context: their own posts in it, what can be asked, and who would write
    if (can) {
      const own = await readAll(await sql(`SELECT p.id, p.hashtag, p.body FROM (${REFS('$1', { most: MOST.counted })}) r JOIN mench.posts p ON p.id = r.post_in
          WHERE p.creator = $2 ORDER BY p.id DESC LIMIT ${MOST.mine}`, [u.id, N(member.id)]));
      const seen = new Set(), mineList = [];
      for (const r of [...kinded.filter(c => N(c.creator) === N(member.id)), ...own]) {
        const key = String(r.hashtag).toLowerCase(); if (seen.has(key)) continue; seen.add(key);
        const sp = split(r.text); if (sp.prose.length < 2) continue;
        mineList.push({ post: r.hashtag, title: titleOf(r.text), chars: sp.prose.length, tokens: tokensOf(sp.prose.length) }); if (mineList.length >= MOST.mine) break; }
      out.mine = mineList;
      const [options, choices, d] = can;
      out.can = { options, choices, connected: !!d, dflt: d ? { handle: d.handle, name: d.name } : null };
    }
    return out;
  }
  // What an AI is told, for an answer everyone reads and for one its member alone reads, each with its size: { open, mine }. `mine` only where it says more
  const sized = x => (x && x.text ? { text: x.text.replace(/\u2060/g, ''), tokens: tokensOf(x.text.length) } : null);
  const toldTo = (open, mine) => ({ open: sized(open), mine: mine && (!open || mine.text !== open.text) ? sized(mine) : null });
  // a note by its hashtag, with its words as this member (or a visitor) reads them; null where there is none, or it is not theirs to read
  async function noteAt(me, typed) {
    const tag = String(typed).trim().replace(/^#/, '').slice(0, 80);
    const [p] = /^[A-Za-z0-9]+$/.test(tag) ? await q(`SELECT p.id, p.hashtag, p.body, p.creator, w.handle AS by, coalesce(nullif(w.name, ''), w.handle) AS byname FROM mench.posts p JOIN mench.users w ON w.id = p.creator WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL`, [tag]) : [];
    const words = p ? await ai.readAs({ id: p.id, body: p.body, creator: p.creator }, me).catch(() => null) : null; return words === null || words === undefined ? null : { ...p, text: String(words) };
  }
  /* The page of a note: what an AI is told of it where another note leads to it, and what that is made of. Only for who may read the note */
  async function notePage(me, typed) {
    const p = await noteAt(me, typed); if (!p) return { missing: '#' + String(typed).trim().replace(/^#/, '').slice(0, 60) };
    const shut = !!(await readers.limitsOf([N(p.id)])).get(N(p.id)), [open, mine] = await Promise.all([shut ? null : ofNote(N(p.id), { them: EVERYONE }), me ? ofNote(N(p.id), { me, them: ALONE(me) }) : null]), had = mine || open || { sources: [], posts: 0, files: 0 };
    const rows = had.sources.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1::bigint[]) ORDER BY array_position($1::bigint[], id)`, [had.sources]) : [];
    return { note: { post: p.hashtag, title: titleOf(p.text), closed: shut, by: { handle: p.by, name: p.byname } }, told: { machine: false, on: null, ...toldTo(open, mine) }, at: shut ? '' : '/' + p.hashtag + '.md', holds: { notes: had.posts, files: had.files, sources: shown(rows) } };
  }
  // what can be asked, as the ledger lists it today: the users under @OptimizeContext that this code knows what to tell a model for
  const optionsOf = async k => (await under(k.optimize)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: String(u.about || u.bio || '').split('\n')[0] }));

  // ---------- what a member does ----------
  // Their AIs told a user's context, or not
  async function tell(site, me, body) {
    onSite(me);
    const k = await ready(); if (!k.untold) throw new Say(Sx('SayContextIsNotSetUpOnThisLedgerYet', "{Context} is not set up on this {ledger} yet"));
    const u = await find(body.user, me); if (!u) throw new Say(Sx('SayThereIsNoSuchSource', "There is no such {source}"));
    const on = !!body.on;
    const chains = await together(pool, async run => {
      const had = await run(`SELECT id FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [k.untold, me.id, u.id]);
      let chains = 0;
      if (on) for (const l of had) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(l.id)]); chains++; }
      else if (!had.length) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, me.id, k.untold, me.id, u.id]); chains++; }
      return chains;
    });
    if (chains) log('member ' + me.id + ' switched the context of a user ' + (on ? 'on' : 'off') + ' for their AIs');
      return { ok: true, on, chains };
  }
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
    if (body.do === 'tell') return tell(site, me, body);
    if (body.do === 'make') return make(site, me, body);
    if (body.do === 'save') return save(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { page, act, told, asText, giving, machinery, split, MOST };
};
Object.assign(module.exports, { BORN, MOST, MACHINERY, LEDGER_LINE, split, refsOf, versionOf, askFor, tokensOf });
