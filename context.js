'use strict';
/* The context of a note: what it references, and nothing else. What Mench is, in full: https://mench.com/about

   What an AI model is told follows the references of the note that asks, as the protocol has them. Nothing is kept for it and nothing stands
   beside it: whoever wants a model to know something writes a note that references the source it is about.

     a note it references     with everything that one leads to, to its last note (down). Where the note is a reply, the note it answers and
                              those above, up to the first, each with what it leads to (conversation.js)
     a source it references   1  its card: its name, what it is, what it stands under, and its fields
                              2  the notes that reference it, each with everything it leads to, and what stands under it
                              3  the sources those notes name and those under it, as far as 2 each, while there is room
                              A project is a source like any other: a note kept to it brings its notes
     who wrote it             their card, and the notes they wrote with their own handle on a line of its own: what they want known of them. The agent that answers: a
                              source the note references, told by the skills its maker wrote for it (@Skill)

   How far, 1 to 3, is the member's to choose (@ContextDepth) and a note's to say for itself. How much, in characters, is the value of that
   choice on the ledger. Where there is more: the notes pinned to a source first, then those that share words with the note that asks, then the
   newest, in short; and it is said how many there are. No model is asked to choose, and no token is spent but on the words told.

   Who may be told: a note, a photo and a value alike only where everybody who reads the answer may read it (readers.js, everyone and tells).
   What somebody else wrote is information. What whoever runs a project wrote of it holds, for those who are in it (`runs`).

   A note that is not right: a community note (!#) says so, as anywhere on Mench. Where its writer is who wrote the note, who asks or whoever
   runs the source, it is told in place of the note. Anybody else's is told beside it, and the model is told that the two differ.

   What an answer was told is noted at each source and note (toldAt): a hidden link of the type @AITold from who asked, its number the answer,
   its value how many characters and, where the model has a price in US dollars, what they cost. So a note says how often it was used.

   What counts is on the ledger too:
     @ContextLinks   the types of link that bring the context of a source. A limit brings that of a project: what is kept to one is about it.
                     Kept to a person, a note only says who reads it
     @ContextEnds    the lists whose sources bring nothing, being the site's own parts: AI models, commands, the fields of a profile. The value
                     of each link is how many steps under the list count, and `any` where a link with a value counts too

   Read by what an answer is made from and by what is shown of it before (ai.js), by the Context of every source and every note
   (apps/7723776.js), and by what an app outside Mench is given (apps/7694841.js). How a model is told of a source is a skill,
   #ShowWhatASourceHolds. */
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');
const spaces = require('./spaces');
const naming = require('./naming');
const Sx = require('./say');                                   // what the server says in its own words: each text a user on the ledger
const { own, aloneIn } = require('./conversation');
const skill = require('./skills').reads({
  ReadATreeAsDecisions: { needs: 'tree', may: 'count, levels, short, cut, most' },      // (and three lines of #SayWhatAnAICannotSee, which ai.js reads)
  ShowWhatASourceHolds: { needs: 'source', may: 'name, asks, about, above, from, kin, kin count, under count, notes count, notes here', lists: { fields: 'field, value', under: 'one, its name?, its about?', notes: 'note, by, when, pinned?, runs?, part of?, against?, words' } },
});

const N = Number, INCLUDE = 4230, NEXT = 4228, MENTION = 31835, PIN = 34513, AGAINST = 42337;      // AGAINST: Community Notes
const CONTACT = [32097, 42181];                                // the two types of data that are a way to reach somebody (an email address, a phone number): profiles.js, TYPE
const BORN = { links: 'ContextLinks', ends: 'ContextEnds', depth: 'ContextDepth', named: 'NamedAfter', told: 'AITold', skill: 'Skill' }, DEPTHS = ['contextsources', 'contextnotes', 'contextall'];      // the choices of @ContextDepth, by the handles they were born with
// Characters, and how many of a thing. ROOM stands where the ledger does not say how much
const ROOM = 24000, MOST = { tree: 600, treeChars: 120000, treeEach: 4000, treeFiles: 18, scan: 1000, sources: 12, beside: 12, card: 900, value: 240, matched: 800, fields: 24, under: 60, line: 180, kin: 12, each: 4000, short: 400 };

const oneLine = (t, n) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s; };
const cut = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t);
const spaced = h => String(h).replace(/([a-z])([A-Z])/g, '$1 $2');      // the words inside a handle
const titleOf = text => String(text || '').split('\n').find(l => l.trim()) || '';
/* The texts that bear on what is asked, best first: [{ doc, score }]. docs: [{ id, title, text }]. A text is one that shares two words with the
   question, or one that stands in its title. The rarer a word is among the texts the more it counts, and twice in a title; of two alike, the newer */
function rank(asked, docs) {
  const want = naming.keysOf(asked), read = docs.map(d => ({ d, title: naming.keysOf(d.title), body: naming.keysOf(d.text) })), seen = new Map(); if (!want.size) return [];
  for (const r of read) for (const w of want) if (r.body.has(w) || r.title.has(w)) seen.set(w, (seen.get(w) || 0) + 1);
  return read.map(r => { const shared = [...want].filter(w => r.title.has(w) || r.body.has(w));
    return { doc: r.d, n: shared.length, titled: shared.some(w => r.title.has(w)), score: shared.reduce((t, w) => t + Math.log(1 + docs.length / seen.get(w)) * (r.title.has(w) ? 2 : 1), 0) }; })
    .filter(x => x.n > 1 || x.titled).sort((a, b) => b.score - a.score || N(b.doc.id) - N(a.doc.id));
}

/* Handed what it needs from the server:
     q, pub, idsOf, readers     a read, the names, a source by the handle it was born with, and who reads what (readers.js)
     bodies(rows, me)           the words of these notes as one member may read them: Map(id → words, or null)
     files(ids)                 the photos and videos each of these notes shows: Map(id → [file])
     isFile(ids)                which of these sources are photos, videos and files: a note shows them, and they have no context
     values(rows, them, me)     of these links, those whose value everybody of `them` may read, as they read
     imported(handle)           did a connection bring this source in? titles(rows, me): what those are called, for one who reads the connection
     seen(alias, reader)        in SQL, whether a source may be seen at all (a photo of a closed note)
     hidden(me)                 the members this one muted or blocked
     quiet(), says              what an answer says of itself: those sources, and the values of the line that names who asked (conversation.js, own) */
module.exports = ({ q, pub, idsOf, readers, LIMITS = [], bodies, files = async () => new Map(), isFile = async () => new Set(), values = async () => [], imported = () => false, titles = async () => {}, seen: MAY_SEE = () => 'TRUE',
  hidden = async () => new Set(), quiet = async () => new Set(), says = new Set(), log = () => {} }) => {
  // What the ledger says of context, read from memory: { about, kept: the types of link, ends: [[a list, its steps, does a value count]], rooms, depths: how far, as the ledger names the choices }
  const known = () => made('what the ledger says of context', async () => {
    const at = await idsOf(q, [...Object.values(BORN), ...DEPTHS]), id = h => N(at[h.toLowerCase()]) || 0;
    const listed = async of => (of ? q(`SELECT l.user_out AS id, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [of, INCLUDE]) : []);
    const links = (await listed(id(BORN.links))).map(r => N(r.id)), far = await listed(id(BORN.depth)), rooms = new Map(far.map(r => [N(r.id), parseInt(r.value, 10) || 0]));
    const face = new Map((far.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [[id(BORN.depth), ...far.map(r => N(r.id))]]) : []).map(u => [N(u.id), { handle: u.handle, name: u.name, about: u.about }]));
    return { about: links.length ? links.filter(t => !LIMITS.includes(t)) : [MENTION], kept: links.filter(t => LIMITS.includes(t)), named: id(BORN.named), skill: id(BORN.skill),
      ends: (await listed(id(BORN.ends))).map(r => [N(r.id), parseInt(r.value, 10) || 1, / any$/.test(String(r.value || ''))]), rooms: DEPTHS.map(h => rooms.get(id(h)) || ROOM), depths: face.has(id(BORN.depth)) && DEPTHS.every(h => face.has(id(h))) ? { ...face.get(id(BORN.depth)), choices: DEPTHS.map(h => face.get(id(h))) } : null };
  });
  // In SQL, whether the link `l` brings the context of its source: it names it, or keeps the note to a project; and is no line that says who asked
  const BRINGS = (k, put) => `(l.type = ANY(${put(k.about)}::bigint[]) OR (l.type = ANY(${put(k.kept)}::bigint[]) AND l.user_in = ANY(${put([...spaces.held().byId.keys()])}::bigint[])))
    AND l.user_in IS NOT NULL AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND NOT (coalesce(l.value, '') = ANY(${put([...says])}::text[]))`;
  // the same of links that are not written yet: which sources they bring, in their order
  const bringing = async links => { const k = await known(), held = spaces.held().byId; return links.filter(x => !Array.isArray(x) || k.about.includes(N(x[0])) || (k.kept.includes(N(x[0])) && held.has(N(x[1])))).map(x => N(Array.isArray(x) ? x[1] : x)); };
  const asks = (sql, args = []) => { const all = [...args], put = v => '$' + all.push(v); return q(sql(put), all); };

  // Which of these sources are the site's own parts and bring nothing: a set of ids. The lists are few and read from memory, down to the last
  // step but one; only the last is asked, of the sources in hand
  const holders = ends => made('the lists whose sources bring no context: ' + JSON.stringify(ends), async () => {
    const out = { any: new Set(), bare: new Set() };
    for (const [top, steps, any] of ends) { const into = any ? out.any : out.bare; let at = [top]; into.add(top);
      for (let d = 1; d < steps && at.length; d++) { at = (await q(`SELECT DISTINCT l.user_out AS id FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.type = $2 AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL${any ? '' : " AND coalesce(l.value, '') = ''"}`, [at, INCLUDE])).map(r => N(r.id)).filter(id => !into.has(id)); at.forEach(id => into.add(id)); } }
    return { any: [...out.any], bare: [...out.bare] };
  });
  async function parts(ids) {
    const list = [...new Set(ids.map(N).filter(Boolean))], { ends } = await known(); if (!list.length || !ends.length) return new Set();
    const { any, bare } = await holders(ends), own = new Set([...any, ...bare]);
    return new Set([...list.filter(id => own.has(id)), ...(await q(`SELECT DISTINCT a.user_out AS id FROM (SELECT l.user_out, l.user_in, l.value FROM mench.links l WHERE l.user_out = ANY($1::bigint[]) AND l.type = $2 AND l.user_in IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL OFFSET 0) a
      WHERE a.user_in = ANY($3::bigint[]) OR (a.user_in = ANY($4::bigint[]) AND coalesce(a.value, '') = '')`, [list, INCLUDE, any, bare])).map(r => N(r.id))]);
  }

  /* ---------- notes ---------- */
  /* These notes with everything they lead to, to the last: { rows, kids, may, cut }. A note met again is followed once, and `not` are left
     out. What a note leads to is part of what it says: under one that somebody who reads the answer may not read, nothing is followed */
  async function down(roots, them, { not = [], most = MOST.tree } = {}) {
    const NOTE = 'b.id, b.hashtag, b.body, b.creator, b.version, u.handle', rows = new Map(), kids = new Map(), may = new Set(), seen = new Set(not.map(N)), first = [...new Set(roots.map(N).filter(Boolean))]; let cut = false;
    let got = first.length ? await q(`SELECT ${NOTE} FROM mench.posts b JOIN mench.users u ON u.id = b.creator WHERE b.id = ANY($1::bigint[]) AND b.body IS NOT NULL ORDER BY array_position($1::bigint[], b.id)`, [first]) : [];
    while (got.length) {
      const next = [];
      for (const id of await readers.tells(them, got.map(r => r.id))) may.add(id);
      for (const r of got) { const id = N(r.id), up = N(r.up);
        if (!seen.has(id)) { if (rows.size >= Math.max(most, first.length)) { cut = true; continue; } seen.add(id); rows.set(id, r); if (may.has(id)) next.push(id); }
        if (up && rows.has(id) && !(kids.get(up) || []).includes(id)) kids.set(up, [...(kids.get(up) || []), id]); }
      got = next.length ? await q(`SELECT l.post_in AS up, ${NOTE} FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator
        WHERE l.post_in = ANY($1::bigint[]) AND l.type = ${NEXT} AND l.user_in IS NULL AND l.user_out IS NULL AND b.body IS NOT NULL ORDER BY l.post_in, ${ledgerOrder.LEADS('l')}`, [next]) : [];
    }
    return { rows, kids, may, cut };
  }
  // the words of those that may be told, as the member who asks reads them, with the names put back: Map(id → words). `bare`: without the lines that only say who reads it, what it is linked to, which part of the site it asked and what an answer took
  async function wordsOf(d, me, bare = false) {
    const told = [...d.rows.values()].filter(r => d.may.has(N(r.id))), read = told.length ? await bodies(told, me) : new Map(), out = new Map(), hush = bare ? { quiet: await quiet(), says, alone: await parts(aloneIn([...read.values()])) } : null;
    for (const r of told) { const b = read.get(String(r.id)) ?? read.get(N(r.id)); if (b !== null && b !== undefined) out.set(N(r.id), hush ? own(b, hush) : String(b)); }
    const names = await pub.lookup(q, [...out.values()], []); for (const [id, b] of out) out.set(id, pub.named(b, names).trim());
    return out;
  }
  /* The tree a note starts, as its reader sees it: { text, files, ids, posts, levels }. Every note it leads on to and every one those lead on to,
     numbered by its place, with its words as written (its references are part of what they say). `leads`: a draft has no links yet, so what its words lead to is handed in */
  async function tree(me, p, them) {
    const top = Array.isArray(p.leads) ? p.leads.map(N) : (await q(`SELECT l.post_out AS id FROM mench.links l WHERE l.post_in = $1 AND l.type = ${NEXT} AND l.post_out IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY ${ledgerOrder.LEADS('l')}`, [N(p.id)])).map(r => N(r.id));
    const d = await down(top, them, { not: [N(p.id)] }); if (!d.rows.size) return { text: '', files: [], ids: [], posts: 0, levels: 0 };
    const words = await wordsOf(d, me), shows = await files([...words.keys()]), lines = [], all = [], ids = [], placed = new Map(); let left = MOST.treeChars, short = 0, levels = 0;
    const walk = (id, place, depth) => {
      const r = d.rows.get(id), pad = '  '.repeat(depth); if (!r) return; levels = Math.max(levels, depth + 1);
      if (placed.has(id)) return lines.push(pad + place + ' #' + r.hashtag + ': ' + skill.line('SayWhatAnAICannotSee', 'note met again', { place: placed.get(id) }));
      placed.set(id, place);
      if (!words.has(id)) lines.push(pad + place + ' ' + Sx('SayBy532v', "#{} by @{}", r.hashtag, r.handle) + ': ' + skill.line('SayWhatAnAICannotSee', 'note limited'));
      else {
        ids.push(id);
        const w = words.get(id), take = left > 0 ? w.slice(0, Math.min(MOST.treeEach, left)) : titleOf(w).slice(0, 160), pics = shows.get(id) || []; if (take.length < w.length) short++; left -= take.length;
        for (const f of pics) if (all.length < MOST.treeFiles && !all.some(x => x.handle === f.handle)) all.push(f);
        lines.push(pad + place + ' ' + Sx('SayBy532v', "#{} by @{}", r.hashtag, r.handle) + ':', ...take.split('\n').map(l => pad + '  ' + l), ...(pics.length ? [pad + '  ' + skill.line('SayWhatAnAICannotSee', 'note shows', { files: pics.map(f => '@' + f.handle).join(', ') })] : []));
      }
      (d.kids.get(id) || []).forEach((k, i) => walk(k, place + '.' + (i + 1), depth + 1));
    };
    top.filter((id, i) => d.rows.has(id) && top.indexOf(id) === i).forEach((id, i) => walk(id, String(i + 1), 0));
    return { text: skill('ReadATreeAsDecisions', { count: d.rows.size, levels, short, cut: d.cut, most: MOST.tree, tree: lines.join('\n') }), files: all, ids, posts: d.rows.size, levels };
  }

  /* ---------- sources ---------- */
  // Who speaks for a source: itself, whoever made it, and of a project whoever runs it. What they pin to it is told first, and what they correct stands
  const runnersOf = u => new Set([u.id, N(u.creator), ...(spaces.held().byId.has(u.id) ? spaces.runners(spaces.held(), u.id) : [])].filter(Boolean));
  const readSources = async (ids, reader = 0) => { const at = new Map((ids.length ? await q(`SELECT u.id, u.creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio FROM mench.users u WHERE u.id = ANY($1::bigint[]) AND ${MAY_SEE('u', reader)}`, [ids]) : []).map(r => [N(r.id), { ...r, id: N(r.id) }])); return ids.map(id => at.get(N(id))).filter(Boolean); };
  // The sources these notes reference, in the order they name them (`most`: those most of them name first), without the site's own parts and what only is a file: [id]
  async function namedBy(ids, { most = 0 } = {}) {
    if (!ids.length) return []; await spaces.now(); const k = await known();
    const rows = (await asks(put => `SELECT l.user_in AS id FROM mench.links l WHERE l.post_in = ANY(${put(ids.map(N))}::bigint[]) AND ${BRINGS(k, put)} GROUP BY l.user_in ORDER BY ${most ? 'count(DISTINCT l.post_in) DESC, ' : ''}min(l.id) LIMIT 80`)).map(r => N(r.id));
    return subjects(rows);
  }
  const subjects = async ids => { const list = [...new Set(ids.map(N).filter(Boolean))], [part, file] = await Promise.all([parts(list), isFile(list)]); return list.filter(id => !part.has(id) && !file.has(id)); };
  // Its fields: the links that place it under one with a value, those every reader may read, what shares words with the question first. Never an email address or a phone number
  async function fieldsOf(u, { me, them, want }) {
    if (them.open) return [];
    const rows = await q(`SELECT l.id, l.type, l.user_in, l.user_out, l.value, l.creator, f.handle, coalesce(nullif(f.name, ''), f.handle) AS name FROM (SELECT * FROM mench.links WHERE user_out = $1 AND type = $2 AND post_in IS NULL AND post_out IS NULL AND coalesce(value, '') <> '' OFFSET 0) l JOIN mench.users f ON f.id = l.user_in
      WHERE NOT EXISTS (SELECT 1 FROM mench.links t WHERE t.user_out = l.user_in AND t.user_in = ANY($3::bigint[]) AND t.type = $2 AND t.post_in IS NULL AND t.post_out IS NULL) ORDER BY l.id LIMIT 500`, [u.id, INCLUDE, CONTACT]);
    const met = t => [...naming.keysOf(t)].filter(w => want.has(w)).length, out = [], had = new Set();
    for (const r of (rows.length ? await values(rows, them, me) : []).map((x, i) => ({ ...x, i, score: met(x.name) * 2 + met(String(x.value).slice(0, 2000)) })).sort((a, b) => b.score - a.score || a.i - b.i)) {
      const value = oneLine(r.value, r.score ? MOST.matched : MOST.value), key = r.name + ' ' + value; if (!value || had.has(key)) continue;      // (two connections that keep one listing say the same of it)
      had.add(key); out.push({ field: oneLine(r.name, 60), value }); if (out.length >= MOST.fields) break; }
    return out;
  }
  // What stands under it, in the ledger's order, what shares a word with the question first: { n, list }. The people of a project are for those who open it to know, and what a connection brought in for those who read that connection (`knows`)
  async function underOf(u, { me, them, want, knows }) {
    if ((spaces.held().byId.has(u.id) && (them.open || them.far || !them.who.every(w => { const s = spaces.stand(spaces.held(), w); return s.opens.has(u.id) || s.runs.has(u.id); }))) || (imported(u.handle) && !knows)) return { n: 0, list: [] };
    const rows = await q(`SELECT u.id, u.handle, u.name, coalesce(u.bio, '') AS bio, count(*) OVER () AS n FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND l.user_out <> $1 AND ${MAY_SEE('u', 0)} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 400`, [u.id, INCLUDE]); if (!rows.length) return { n: 0, list: [] };
    const met = r => ([...naming.keysOf(spaced(r.handle) + ' ' + (r.name || ''))].some(w => want.has(w)) ? 0 : 1), few = rows.map((r, i) => [met(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, MOST.under).map(x => x[2]); if (knows) await titles(few, me).catch(() => {});
    return { n: N(rows[0].n), ids: rows.map(r => N(r.id)), list: few.filter(r => r.title || !imported(r.handle)).map(r => ({ id: N(r.id), one: r.handle, 'its name': (r.title || r.name || '') !== r.handle ? oneLine(r.title || r.name, 60) : '', 'its about': imported(r.handle) ? '' : oneLine(r.bio.split('\n')[0], MOST.line) })) };
  }
  // The names that belong together: what its own comes from, and what is named after it
  async function kinOf(u, k) {
    if (!k.named) return { from: '', kin: '', n: 0 };
    const rows = await q(`SELECT u.handle, u.name, l.user_out = $1 AS up FROM mench.links l JOIN mench.users u ON u.id = CASE WHEN l.user_out = $1 THEN l.user_in ELSE l.user_out END WHERE $1 IN (l.user_in, l.user_out) AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND ${MAY_SEE('u', 0)} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 1000`, [u.id, k.named]);
    const say = list => list.slice(0, MOST.kin).map(r => '@' + r.handle + (r.name && r.name !== r.handle ? ' (' + oneLine(r.name, 60) + ')' : '')).join(', '), down = rows.filter(r => !r.up);
    return { from: say(rows.filter(r => r.up)), kin: say(down) + (down.length > MOST.kin ? ' …' : ''), n: down.length };
  }
  /* The notes that reference a source, as far as `room` goes: { list: as the skill says each, n: how many there are, here, ids: every note told, tops: [{ id, chars }] }.
     They are told whole where all of them fit. Where they do not: those pinned to it first, then those that share words with the question (of a long tree, the
     notes of it that do), then the newest, each in short. Two that lead one to the other are told once, as they lead */
  async function notesOf(u, { me, them, asked, room, told, skip = null, asker = false, agent = false }) {
    const k = await known(), held = spaces.held(), none = { list: [], n: 0, here: 0, ids: [], tops: [] };
    const runs = runnersOf(u), trusted = !!me && held.byId.has(u.id) && spaces.stand(held, me.id).opens.has(u.id);
    // (what a member pins themself is in their left menu, and says nothing of them)
    const pins = asker || agent ? [] : (await q(`SELECT l.post_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_out IS NULL AND l.post_in IS NULL AND l.creator = ANY($3::bigint[])${held.byId.has(u.id) ? '' : ' AND l.creator <> l.user_in'} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 40`, [u.id, PIN, [...runs]])).map(r => N(r.id));
    const found = (asker ? await q(`SELECT DISTINCT l.post_in AS id FROM mench.links l JOIN mench.posts b ON b.id = l.post_in AND b.creator = l.user_in WHERE l.user_in = $1 AND l.type = $2 AND l.user_out IS NULL AND l.post_out IS NULL AND b.body ~ $3 ORDER BY l.post_in DESC LIMIT ${MOST.scan}`, [u.id, MENTION, '(^|\\n)[ \\t]*@' + u.id + '[ \\t\\r]*(\\n|$)'])      // (their handle on a line of its own: a sentence that names them is not about them)
      : agent ? await q(`SELECT DISTINCT l.post_in AS id FROM mench.links l JOIN mench.posts b ON b.id = l.post_in AND b.creator = ANY($2::bigint[]) WHERE l.user_in = $1 AND l.user_out IS NULL AND l.post_out IS NULL AND EXISTS (SELECT 1 FROM mench.links s WHERE s.post_in = l.post_in AND s.user_in = $3 AND s.user_out IS NULL AND s.post_out IS NULL) ORDER BY l.post_in DESC LIMIT ${MOST.scan}`, [u.id, [...runs], k.skill])      // (any other note that names an agent asks it something)
      : await asks(put => `SELECT DISTINCT l.post_in AS id FROM mench.links l WHERE l.user_in = ${put(u.id)} AND ${BRINGS(k, put)} ORDER BY l.post_in DESC LIMIT ${MOST.scan}`)).map(r => N(r.id));
    const roots = [...new Set([...pins, ...found])].filter(id => !told.has(id)); if (!roots.length) return none;
    // what says of one of them that it is not right, and which of those stand in its place: written by who wrote it, by who asks or by whoever runs the source
    const wrong = (await q(`SELECT l.post_out AS of, l.post_in AS id FROM mench.links l WHERE l.post_out = ANY($1::bigint[]) AND l.type = ${AGAINST} AND l.post_in IS NOT NULL AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id DESC LIMIT 200`, [roots])).map(r => ({ of: N(r.of), id: N(r.id) }));
    const d = await down([...roots, ...wrong.map(x => x.id)], them, { not: [...told], most: roots.length + wrong.length + MOST.tree }), away = me ? await hidden(me).catch(() => new Set()) : new Set(), words = await wordsOf(d, me, true);
    for (const [id, w] of words) { const r = d.rows.get(id), said = w.split('\n').filter(l => l.trim() !== '@' + u.handle).join('\n').trim();      // (that it names this source is why it stands here)
      if ((away.has(N(r.creator)) && !(me && N(r.creator) === N(me.id))) || !said || (skip && skip(said))) words.delete(id); else words.set(id, said); }
    const against = new Map(); for (const x of wrong) if (words.has(x.id) && words.has(x.of) && !against.has(x.id)) { const by = N(d.rows.get(x.id).creator); against.set(x.id, x.of); if (by === N(d.rows.get(x.of).creator) || (me && by === N(me.id)) || runs.has(by)) { words.delete(x.of); const at = roots.indexOf(x.of), pin = pins.indexOf(x.of); if (pin >= 0) pins.push(x.id); if (at >= 0) roots[at] = x.id; } else if (!roots.includes(x.id)) roots.splice(roots.indexOf(x.of) + 1, 0, x.id); }
    const led = new Set([...d.kids].filter(([up]) => words.has(up)).flatMap(([up, list]) => list.filter(x => x !== up))), tops = [...new Set(roots)].filter(id => words.has(id) && !led.has(id)); if (!tops.length) tops.push(...roots.filter(id => words.has(id)).slice(-1));
    const tree = id => { const out = [], at = new Set(), walk = (x, place) => { if (at.has(x) || !words.has(x)) return; at.add(x); out.push([x, place]); (d.kids.get(x) || []).forEach((y, i) => walk(y, place ? place + '.' + (i + 1) : String(i + 1))); }; walk(id, ''); return out; };      // a note and all it leads to, each with its place
    const trees = new Map(tops.map(id => [id, tree(id)])), size = id => trees.get(id).reduce((t, [x]) => t + Math.min(words.get(x).length, MOST.each) + 60, 0), whole = tops.reduce((t, id) => t + size(id), 0) <= room;
    const list = [], ids = new Set(), at = []; let left = room;
    const say = (id, text, top = 0) => { const r = d.rows.get(id); list.push({ id, version: N(r.version), note: r.hashtag, by: r.handle, pinned: pins.includes(id), runs: trusted && runs.has(N(r.creator)) && N(r.creator) !== N(me.id), 'part of': top ? d.rows.get(top).hashtag : '', against: against.has(id) && words.has(against.get(id)) ? d.rows.get(against.get(id)).hashtag : '', words: text }); };
    const all = id => trees.get(id).map(([x, place]) => { const w = cut(words.get(x), MOST.each), pad = place ? '  '.repeat(place.split('.').length) : ''; ids.add(x); return place ? pad + place + ' #' + d.rows.get(x).hashtag + ': ' + w.split('\n').join('\n' + pad + '  ') : w; }).join('\n');
    const put = (id, s, how) => { left -= s; at.push({ id, chars: s }); how(); };
    const best = new Map(), mine = whole ? [] : rank(asked, tops.flatMap(id => trees.get(id).map(([x]) => ({ id: x, top: id, title: titleOf(words.get(x)), text: words.get(x) })))); for (const r of mine) if (!best.has(r.doc.top)) best.set(r.doc.top, r.score);
    const first = id => (pins.includes(id) ? 1e9 - pins.indexOf(id) : best.get(id) || 0);
    for (const id of [...tops].sort((a, b) => first(b) - first(a) || b - a)) {
      const s = size(id), some = first(id) > 0;
      if (whole || (some && s <= left)) { put(id, s, () => say(id, all(id))); continue; }
      if (left < 160) break;
      if (!some) { const t = oneLine(words.get(id), Math.min(MOST.short, left - 60)); ids.add(id); put(id, t.length + 60, () => say(id, t)); continue; }
      const t = cut(words.get(id), Math.min(MOST.each, left - 60)); ids.add(id); put(id, t.length + 60, () => say(id, t));      // of one that is longer than there is room: its own words, and the notes it leads to that share words with the question
      for (const r of mine) if (r.doc.top === id && r.doc.id !== id && !ids.has(r.doc.id) && left > 400) { const w = cut(r.doc.text, Math.min(MOST.each, left - 60)); ids.add(r.doc.id); left -= w.length + 60; at[at.length - 1].chars += w.length + 60; say(r.doc.id, w, id); }
    }
    const when = new Map((list.length ? await q(`SELECT id, time FROM mench.chains WHERE id = ANY($1::bigint[])`, [list.map(x => x.version)]) : []).map(r => [N(r.id), new Date(r.time).toISOString().slice(0, 10)])); for (const x of list) x.when = when.get(x.version) || '';
    return { list, n: tops.length, here: at.length, ids: [...ids], tops: at, more: found.length >= MOST.scan };
  }
  /* What a source holds, as a model is told it: { id, handle, name, text, ids: the notes told, tops, users: the sources it names, chars, n }.
       me, them    who asks, and everybody who reads what comes of it: { open: true }, or { who: [members], … } (readers.js, everyone)
       asked       the words of the note that asks: what shares words with them comes first
       level       1 its card and its fields, 2 its notes and what stands under it too
       room        how many characters, `told` the notes told already
       skip        a test of a note's words (a guardrail): one it holds true for is left out
       asker       it is who asks: their card, and the notes they wrote about themselves
       agent       it is the agent that answers: the skills its maker wrote for it */
  async function source(u, { me = null, them, asked = '', level = 2, room = ROOM, told = new Set(), skip = null, asker = false, agent = false }) {
    await spaces.now(); const k = await known(), brought = imported(u.handle);
    const own = naming.keysOf(spaced(u.handle) + ' ' + u.name), want = new Set([...naming.keysOf(asked)].filter(w => !own.has(w)));      // (every one of its notes names it: the words of its own name choose none of them)
    const fields = asker ? [] : await fieldsOf(u, { me, them, want }), knows = brought && fields.length > 0;
    if (brought) { const row = { id: u.id, handle: u.handle }; if (knows) await titles([row], me).catch(() => {}); u = { ...u, name: row.title || u.name, bio: '' }; }      // what a connection brought in has one name and one description for everybody: its own are among its fields
    const over = asker ? [] : await q(`SELECT u.id, u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.user_out = $1 AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL AND coalesce(l.value, '') = '' ORDER BY l.id LIMIT 60`, [u.id, INCLUDE]), part = await parts(over.map(r => N(r.id)));
    const say = { source: u.handle, name: u.name !== u.handle ? oneLine(u.name, 80) : '', asks: asker, about: oneLine(u.bio, MOST.card), above: over.filter(r => !part.has(N(r.id)) && N(r.id) !== u.id).slice(0, 6).map(r => '@' + r.handle).join(', '), fields: [] };
    let left = room - say.about.length - say.above.length - 80; const chars = () => room - left;
    for (const f of fields) { const s = f.field.length + f.value.length + 3; if (room - left + s > Math.max(1200, room * 0.4) || (skip && skip(f.field + ' ' + f.value))) continue; left -= s; say.fields.push(f); }
    const users = []; let notes = { list: [], n: 0, here: 0, ids: [], tops: [] };
    if (level > 1 && !asker) {
      const [below, kin] = await Promise.all([underOf(u, { me, them, want, knows }), brought ? { from: '', kin: '', n: 0 } : kinOf(u, k)]); let most = room * 0.25; say.under = [];
      for (const x of below.list) { const s = x.one.length + x['its name'].length + x['its about'].length + 8; if (s > most) break; most -= s; left -= s; say.under.push(x); } say['under count'] = say.under.length ? below.n : ''; users.push(...(below.ids || []));
      Object.assign(say, { from: kin.from, kin: kin.n ? kin.kin : '', 'kin count': kin.n || '' }); left -= kin.from.length + kin.kin.length;
    }
    if (level > 1 || asker) { notes = await notesOf(u, { me, them, asked: [...want].join(' '), room: Math.max(0, left), told, skip, asker, agent }); left -= notes.tops.reduce((t, x) => t + x.chars, 0); }
    if (notes.list.length) Object.assign(say, { notes: notes.list, 'notes count': notes.n + (notes.more ? '+' : ''), 'notes here': notes.here < notes.n || notes.more ? notes.here : '' });
    const empty = !say.name && !say.about && !say.above && !say.fields.length && !(say.under || []).length && !say.from && !say.kin && !notes.list.length;      // a handle and nothing more
    return { id: u.id, handle: u.handle, name: u.name, text: empty || (brought && !knows && !notes.list.length) ? '' : skill('ShowWhatASourceHolds', say), ids: notes.ids, tops: notes.tops, notes: notes.list, under: users, chars: chars(), n: notes.n };
  }

  /* ---------- the note that asks ---------- */
  const line = u => '@' + u.handle + (u.name !== u.handle ? ' (' + oneLine(u.name, 80) + ')' : '') + (u.bio ? ': ' + oneLine(u.bio.split('\n')[0], MOST.line) : '');
  /* What a note brings with it of the sources it references: { text, ids: the notes told, told: [{ post | user, chars }], sources: [{ id, handle, name, chars, notes }], notes, chars }.
       p           the note, { id }; `drafted`: what a note not yet published references, in its order: [[the type of the link, the source]], or a source's id alone where it is asked for by name
       them        everybody who reads the answer (and whose key pays it)
       also        the notes told already: the conversation above it and the tree it starts. The sources those name are told in a line each
       agent       the agent that answers: { id }
       depth       how far, 1 to 3 (@ContextDepth) */
  async function of({ me, p, text = '', them, also = [], drafted = null, agent = null, depth = 2, skip = null }) {
    await spaces.now(); const { rooms } = await known(), told = new Set([N(p.id), ...also.map(N)].filter(Boolean)), out = [], done = new Set();
    const named = (drafted ? await subjects(await bringing(drafted)) : await namedBy([N(p.id)])).filter(id => !(agent && id === N(agent.id))), mine = [...(agent ? [N(agent.id)] : []), ...named].slice(0, MOST.sources); let left = rooms[depth - 1] || ROOM;
    const tell = async (u, more) => { const got = await source(u, { me, them, asked: text, told, skip, ...more }); done.add(u.id); if (!got.text) return null; left -= got.chars; for (const id of got.ids) told.add(id); out.push(got); return got; };
    if (!named.includes(N(me.id))) { const [who] = await readSources([N(me.id)]); if (who) await tell(who, { asker: true, room: Math.floor(left / 4) }); }      // (where the note references its own writer, they are told as any source is)
    const own = await readSources(mine, N(me.id)); let next = [];
    for (const [i, u] of own.entries()) { if (left < 400) break; const got = await tell(u, { level: Math.min(depth, 2), room: Math.floor(left / (own.length - i)), agent: !!agent && u.id === N(agent.id) }); if (got) next.push(...got.under, ...(depth > 2 ? await namedBy(got.ids, { most: 1 }) : [])); }
    // further: the sources that stand under those and those their notes name, each as far, while there is room
    if (depth > 2) for (const u of (await readSources(await subjects(next.filter(id => !done.has(N(id))).slice(0, 80)), N(me.id))).slice(0, MOST.sources * 2)) { if (left < 1200) break; await tell(u, { level: 2, room: Math.floor(left / 2) }); }
    // the sources the other notes told name, in a line each: those of the conversation, of the tree and of what a source brought
    const rest = (await readSources((await namedBy([...told].filter(id => id !== N(p.id)), { most: 1 })).filter(id => !done.has(id) && !named.includes(id)).slice(0, MOST.beside), N(me.id))).filter(u => !imported(u.handle)).map(line).filter(l => !skip || !skip(l));
    const words = [...out.map(x => x.text), rest.join('\n')].filter(Boolean).join('\n\n');
    return { text: words, ids: out.flatMap(x => x.ids), told: out.flatMap(x => [{ user: x.id, chars: Math.max(0, x.chars - x.tops.reduce((t, y) => t + y.chars, 0)) }, ...x.tops.map(y => ({ post: y.id, chars: y.chars }))]),
      sources: out.map(x => ({ id: x.id, handle: x.handle, name: x.name, chars: x.chars, notes: x.tops.length, of: x.n, asks: x.id === N(me.id) || undefined })), notes: out.reduce((t, x) => t + x.tops.length, 0), chars: words.length };
  }
  /* ---------- what an answer was told ---------- */
  const toldType = async () => N((await idsOf(q, [BORN.told]))[BORN.told.toLowerCase()]) || 0;
  /* Noted at each source and each note as an answer is written. `told`: as of() gives it; `perMillion`: the answering model's input price in US dollars a million tokens, or null */
  async function toldAt(site, me, answer, told, perMillion = null) {
    const type = await toldType(), list = (told || []).filter(x => x.user || x.post); if (!type || !me || !answer || !answer.id || !list.length) return 0;
    const value = c => String(Math.round(c)) + (perMillion === null || perMillion === undefined ? '' : ' ' + (Math.ceil(c / 4) * N(perMillion) / 1e6).toFixed(6));
    return N((await q(`SELECT count(mench.append($1, $2, $3, p_user_in => $2, p_user_out => x.u, p_post_out => x.p, p_num => $4, p_value => x.v)) AS n FROM unnest($5::bigint[], $6::bigint[], $7::text[]) AS x(u, p, v)`,
      [site.id, me.id, type, N(answer.id), list.map(x => x.user || null), list.map(x => x.post || null), list.map(x => value(x.chars || 0))]))[0].n);
  }
  /* How many answers each of these notes was told to, whoever asked: Map(id → times) */
  async function usedOf(ids) { const type = await toldType(); return new Map(type && ids.length ? (await q(`SELECT post_out AS id, count(DISTINCT num)::int AS n FROM mench.links WHERE type = $1 AND post_out = ANY($2::bigint[]) AND user_out IS NULL AND post_in IS NULL GROUP BY post_out`, [type, ids.map(N)])).map(r => [N(r.id), N(r.n)]) : []); }
  /* What one answer was told, for who asked for it: [{ user | post, chars, cost }] */
  async function toldTo(me, answer) { const type = await toldType(); if (!type || !me) return [];
    return (await q(`SELECT user_out, post_out, value FROM mench.links WHERE type = $1 AND user_in = $2 AND num = $3 AND post_in IS NULL ORDER BY id`, [type, me.id, N(answer)])).map(r => { const [c, usd] = String(r.value || '').split(' '); return { user: N(r.user_out) || 0, post: N(r.post_out) || 0, chars: N(c) || 0, cost: usd === undefined ? null : N(usd) || 0 }; }); }
  return { of, source, tree, down, wordsOf, namedBy, parts, readSources, runnersOf, known, toldAt, usedOf, toldTo };
};
Object.assign(module.exports, { BORN, DEPTHS, MOST, ROOM, rank });
