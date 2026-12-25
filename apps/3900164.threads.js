// App 3900164 on mench.com: Connectors. The conversations recorded one message after the other, recorded as new ones are. Run once, a few
// conversations at a time, from the start of the server; gone from the code once no conversation is recorded the old way. What Mench is: https://mench.com/about
//
//   as it was    each message answered the one before it, said when it was sent in a line of its own (@PMSMessageAt), named again whom its first message
//                names, and one more link, written anew with every message, pointed to the newest (@PMSLastMessageAt)
//   as it is     each message answers the first one, and that reply says when it was sent (ledgerorder.js)
//
// The chains themselves are written again and the ones that said the same twice are taken out, which nothing else does: only while Mench is in development,
// and only where a locked copy of every chain lies in the bucket (copies.js). What a message says, who wrote it, who may read it and its number stay.
// A conversation in which anything is not as expected is left as it is, and counted.
'use strict';
const together = require('../together');
const N = Number, REPLY = 31834, MENTION = 31835, LIMIT = 27984, VOID = 44395, SENT = /^(\d{10})\.(\d+)$/, LINE = /^(\+#|;@|@)(\d+)(?: (.+))?$/, TYPE = { '+#': REPLY, ';@': LIMIT, '@': MENTION };

// One message, worked out: what its text and its links become. Gives what is to be written, or why it is left ('' in place of an object: a word for the log).
// said: the field its moment stood in. m: { id, version, hashtag, body, value, links, parent } its links as they stand; known: whom the first message names, and who wrote it.
function anew({ said, head, m, by, known }) {
  if (m.value !== '#' + m.hashtag + '\n' + m.body) return 'another text';
  const at = m.body.indexOf('\n\n'), top = (at < 0 ? m.body : m.body.slice(0, at)).split('\n'), rest = at < 0 ? '' : m.body.slice(at), title = top.shift();
  const own = m.links.filter(l => N(l.creator) === by && l.num !== null && l.entity_out === null).sort((a, b) => N(a.num) - N(b.num) || N(a.id) - N(b.id));
  if (own.length < top.length) return 'fewer links than lines';
  const lines = [], gone = [], kept = []; let reply = 0, value = '', sent = 0;
  for (let i = 0; i < top.length; i++) {
    const [, sign, node, says = ''] = LINE.exec(top[i]) || [], l = own[i]; if (!sign) return 'a line that names nothing';
    if (N(l.type) !== TYPE[sign] || String((sign === '+#' ? l.intent_out : l.entity_in) || '') !== node || String(l.value || '') !== says || N(l.num) !== i + 1) return 'a line and its link differ';
    if (sign === '@' && N(node) === said) { const t = SENT.exec(says); if (!t || sent) return 'no moment'; sent = N(t[1]); value = says; gone.push(l.id); continue; }
    if (sign === '@' && !says && known.has(N(node))) { gone.push(l.id); continue; }
    if (sign === '+#') { if (reply || N(node) !== m.parent) return 'another reply'; reply = N(l.id); lines.push(''); continue; }      // (its words are known once its moment is)
    lines.push(top[i]); if (N(l.num) !== lines.length) kept.push([l.id, lines.length]);
  }
  if (!reply || !sent) return 'no reply or no moment';
  const body = [title, ...lines.map(l => l || '+#' + head + ' ' + value)].join('\n') + rest;
  return { body, reply, sent, value, gone, kept: [...kept, ...own.slice(top.length).map((l, i) => [l.id, lines.length + 1 + i]).filter(([id, n]) => N(own.find(o => o.id === id).num) !== n)] };
}

// Some conversations, in one change. heads: their first messages. → { done, left, messages, chains }
const some = (pool, { said, last, heads, why }) => together(pool, async run => {
  const pointers = await run(`SELECT DISTINCT intent_out AS head FROM mench.links WHERE type = $2 AND intent_out = ANY($1::bigint[])`, [heads, last]), todo = pointers.map(r => N(r.head)); if (!todo.length) return { done: 0, left: 0, messages: 0, chains: 0 };
  const rows = await run(`WITH RECURSIVE t(head, id, parent, by) AS (SELECT h, h, 0::bigint, 0::bigint FROM unnest($1::bigint[]) h
      UNION SELECT t.head, l.intent_in, t.id, l.creator FROM t JOIN mench.links l ON l.intent_out = t.id AND l.type = ${REPLY} AND l.entity_in IS NULL AND l.entity_out IS NULL AND l.intent_in IS NOT NULL
        WHERE EXISTS (SELECT 1 FROM mench.links s WHERE s.intent_in = l.intent_in AND s.type = ${MENTION} AND s.entity_in = $2 AND s.creator = l.creator AND s.entity_out IS NULL AND s.intent_out IS NULL))
    SELECT * FROM t WHERE parent > 0`, [todo, said]);
  const ids = [...new Set(rows.map(r => N(r.id)))], texts = new Map((await run(`SELECT p.id, p.version, p.hashtag, p.body, c.value FROM mench.intents p JOIN mench.chains c ON c.id = p.version WHERE p.id = ANY($1::bigint[])`, [ids])).map(r => [N(r.id), r]));
  const links = new Map(ids.map(id => [id, []])); for (const l of await run(`SELECT id, type, creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.links WHERE intent_in = ANY($1::bigint[])`, [ids])) links.get(N(l.intent_in)).push(l);
  const known = new Map(); for (const r of await run(`SELECT p.id, p.creator, (SELECT array_agg(l.entity_in) FROM mench.links l WHERE l.intent_in = p.id AND l.type = ${MENTION} AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND l.value IS NULL) AS named FROM mench.intents p WHERE p.id = ANY($1::bigint[])`, [todo])) known.set(N(r.id), new Set([N(r.creator), ...(r.named || []).map(N)]));
  const w = { reply: [], head: [], sent: [], value: [], version: [], text: [], intent: [], body: [], gone: [], moved: [], place: [] }, good = []; let left = 0;
  for (const head of todo) {
    const mine = rows.filter(r => N(r.head) === head), out = []; let not = known.has(head) ? '' : 'no first message';
    if (new Set(mine.map(r => String(r.id))).size !== mine.length) not = 'a message with two replies';
    for (const r of mine) { if (not) break; const t = texts.get(N(r.id)); const x = t ? anew({ said, head, m: { ...t, links: links.get(N(r.id)), parent: N(r.parent) }, by: N(r.by), known: new Set([...known.get(head), N(r.by)]) }) : 'no text'; if (typeof x === 'string') not = x; else out.push([t, x]); }
    if (not) { left++; why.set(not, (why.get(not) || 0) + 1); continue; }
    good.push(head);
    for (const [t, x] of out) { w.reply.push(x.reply); w.head.push(head); w.sent.push(x.sent); w.value.push(x.value); w.version.push(t.version); w.text.push('#' + t.hashtag + '\n' + x.body); w.intent.push(t.id); w.body.push(x.body); w.gone.push(...x.gone); for (const [id, n] of x.kept) { w.moved.push(id); w.place.push(n); } }
  }
  if (!good.length) return { done: 0, left, messages: 0, chains: 0 };
  // the links to the newest message, each that ever stood, and what took one away
  const points = (await run(`WITH p AS (SELECT id FROM mench.chains WHERE type = $2 AND intent_out = ANY($1::bigint[])) SELECT id FROM p UNION SELECT v.id FROM mench.chains v JOIN p ON v.voids = p.id WHERE v.type = ${VOID}`, [good, last])).map(r => r.id), away = [...w.gone, ...points];
  await run('ALTER TABLE mench.chains DISABLE TRIGGER chains_guard');
  for (const table of ['chains', 'links']) {
    await run(`UPDATE mench.${table} t SET intent_out = x.head, num = x.sent, value = x.value FROM unnest($1::bigint[], $2::bigint[], $3::bigint[], $4::text[]) x(id, head, sent, value) WHERE t.id = x.id`, [w.reply, w.head, w.sent, w.value]);
    if (w.moved.length) await run(`UPDATE mench.${table} t SET num = x.n FROM unnest($1::bigint[], $2::bigint[]) x(id, n) WHERE t.id = x.id`, [w.moved, w.place]);
    await run(`DELETE FROM mench.${table} WHERE id = ANY($1::bigint[])`, [away]);
  }
  await run(`UPDATE mench.chains t SET value = x.text FROM unnest($1::bigint[], $2::text[]) x(id, text) WHERE t.id = x.id`, [w.version, w.text]);
  await run('ALTER TABLE mench.chains ENABLE TRIGGER chains_guard');
  // the messages as the pages read them, and how many links of each type stand at each (counted where mench.count_link counts them)
  await run(`UPDATE mench.intents t SET body = x.body FROM unnest($1::bigint[], $2::text[]) x(id, body) WHERE t.id = x.id`, [w.intent, w.body]);
  await run(`UPDATE mench.intents t SET stats = s.j FROM (SELECT i.id, coalesce((SELECT jsonb_object_agg(g.type::text, g.n) FROM (SELECT l.type, count(*) AS n FROM (
        SELECT a.type FROM mench.links a WHERE a.intent_in = i.id AND (a.entity_in IS NOT NULL OR a.entity_out IS NOT NULL) UNION ALL SELECT b.type FROM mench.links b WHERE b.intent_out = i.id AND (b.intent_in IS NULL OR (b.entity_in IS NULL AND b.entity_out IS NULL))) l GROUP BY 1) g), '{}') AS j
      FROM unnest($1::bigint[]) i(id)) s WHERE t.id = s.id AND t.stats <> s.j`, [[...good, ...w.intent]]);
  return { done: good.length, left, messages: w.intent.length, chains: away.length };
});

// All of them. last, said: the ids of @PMSLastMessageAt and @PMSMessageAt. stop(): the server is about to stop.
module.exports = async (pool, { last, said, log = () => {}, stop = () => false, most = 40, rest = 120 }) => {
  if (!last || !said) return null;
  const heads = (await pool.query(`SELECT DISTINCT intent_out AS id FROM mench.links WHERE type = $1 AND intent_out IS NOT NULL ORDER BY 1`, [last])).rows.map(r => N(r.id)), sum = { done: 0, left: 0, messages: 0, chains: 0 }, why = new Map(), began = Date.now();
  if (heads.length) log(heads.length + ' conversations are recorded one message after the other');
  for (let i = 0; i < heads.length && !stop(); i += most) {
    const r = await some(pool, { said, last, heads: heads.slice(i, i + most), why }); for (const k of Object.keys(sum)) sum[k] += r[k];
    if (i && i % (most * 100) === 0) log(sum.done + ' of ' + heads.length + ' conversations recorded as new ones are');
    await new Promise(done => setTimeout(done, rest));
  }
  if (heads.length) log(sum.done + ' conversations with ' + sum.messages + ' messages are recorded as new ones are, ' + sum.chains + ' chains that said the same twice are gone' + (sum.left ? ', ' + sum.left + ' were left (' + [...why].map(([k, n]) => n + ' ' + k).join(', ') + ')' : '') + ', in ' + Math.round((Date.now() - began) / 1000) + ' s');
  return sum;
};
module.exports.anew = anew;
