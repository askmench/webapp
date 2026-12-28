// Names that follow a rename
//
// How a reference is kept. An intent written through the engine (publish.js) stores each reference as an id, @123 or #456,
// in its body on the chain and in mench.intents, and the name is put back whenever the intent is shown: a rename needs nothing
// there. The cache tables follow a rename in the same transaction (mench.project writes the new handle or hashtag into
// mench.entities or mench.intents). What does not follow by itself is a name kept as text:
//   - an intent written by other code, or brought in from the earlier platform, that names an entity or an intent by its name;
//   - an entity's description (bio), where names are kept as written, since everything that shows a description shows it
//     as it is.
// This module finds those and writes them again, as a new version of the intent or the entity (the old one is voided,
// nothing is edited in place):
//   - in an intent, a name becomes the id of the entity or intent it stood for, as the engine would have written it. Only where
//     the intent holds a link to that entity or intent: a name with no link is not a reference on the ledger (an Instagram
//     handle in a guest's words, "@media screen" in CSS) and stays as it was written;
//   - in a description, a name becomes the name its entity or intent goes by now (a name that differs only in capitals is left:
//     it still leads there).
// Which entity or intent a name stood for: in an intent, the one it links to that ever went by that name; in a description, the
// one that held that name when the description was written (every chain of an entity or an intent is still on the ledger under
// the name it had then). A name nobody held then is left alone.
'use strict';
const together = require('./together');
const Mench = require('./engine/mench.js');
const { ENTITY, INTENT } = require('./ids'), { mergedInto } = require('./merge');
const N = Number;
const ANY_NAMED = `(^|[[:space:](\\[{"'])[-+!?:;.,|=_~^*]?[@#][0-9]*[A-Za-z]`;          // a reference by name, as SQL finds it first (the engine's tokenizer decides)
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A text's references by name, rewritten: `to(sign, name)` returns what to write instead, or null to keep it. Lines in a
// code block or a code span stay as written, as the engine leaves them.
function rewrite(text, to) {
  const src = String(text || '');
  if (src.includes('\r')) return { text: src, changed: 0 };                                     // the tokenizer drops it: such a text is left alone
  let changed = 0;
  const out = Mench.tokenize(src).map(ln => ln.code ? ln.raw : ln.segs.map(s => {
    if (!s.ref) return s.text;
    if (/^\d+$/.test(s.name)) return s.prefix + s.sign + s.name;
    const now = to(s.sign, s.name);
    if (now === null || now === undefined || now === s.name) return s.prefix + s.sign + s.name;
    changed++; return s.prefix + s.sign + now;
  }).join(''));
  return { text: out.join('\n'), changed };
}
const namesIn = text => Mench.tokenize(String(text || '')).flatMap(ln => ln.code ? [] : ln.segs.filter(s => s.ref && !/^\d+$/.test(s.name)).map(s => s.sign + s.name.toLowerCase()));

/* Whose a name was that nobody goes by today: of '@name' and '#name', the entity or the intent written under it last, or the entity that one was
   merged into. → Map(name, in small letters → its id). An address and an intent that name one by a name it had before lead to it. */
async function whoHad(q, names) {
  const want = [...new Set(names.map(n => String(n).toLowerCase()))].filter(n => /^[@#][a-z0-9]{1,119}$/.test(n)), last = new Map(); if (!want.length) return last;
  // (no ORDER BY and LIMIT here: with them the planner walks every chain of an entity backward instead of reading the index of names)
  for (const c of await q(`SELECT c.id, c.entity_in, c.intent_in, lower(left(split_part(c.value, E'\\n', 1), 130)) AS name FROM mench.chains c WHERE c.type IN (${INTENT}, ${ENTITY}) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1)`, [want]))
    if (!(N((last.get(c.name) || {}).id) > N(c.id))) last.set(c.name, c);
  const out = new Map([...last].map(([name, c]) => [name, N((name[0] === '@' ? c.entity_in : c.intent_in) || c.id)])), into = await mergedInto(q, [...out].filter(([name]) => name[0] === '@').map(x => x[1]));
  for (const [name, id] of out) if (name[0] === '@' && into.has(id)) out.set(name, into.get(id));
  return out;
}

module.exports = function refnames({ q, pool, log = () => {} }) {
  // Who held each of these names, and when: [{ t, from, to }] for each '@name' or '#name' (lower case). An entity or intent
  // holds a name from the chain that wrote it under that name to the next chain that wrote it under another.
  async function holders(keys) {
    const out = new Map();
    for (const sign of ['@', '#']) {
      const mine = [...new Set(keys.filter(k => k[0] === sign))];
      if (!mine.length) continue;
      const type = sign === '@' ? ENTITY : INTENT, col = sign === '@' ? 'entity_in' : 'intent_in';
      // (the same expression as the index chains_old_name, so the lookup is by index)
      const hit = await q(`SELECT DISTINCT coalesce(c.${col}, c.id) AS t FROM mench.chains c WHERE c.type = $2 AND c.type IN (${INTENT}, ${ENTITY})
        AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1)`, [mine, type]);
      const ts = hit.map(r => N(r.t));
      if (!ts.length) continue;
      const rows = await q(`SELECT coalesce(c.${col}, c.id) AS t, c.id, lower(substr(split_part(left(c.value, 200), E'\\n', 1), 2)) AS n FROM mench.chains c
        WHERE c.type = $2 AND (c.${col} = ANY($1::bigint[]) OR c.id = ANY($1::bigint[])) AND c.entity_out IS NULL AND c.intent_out IS NULL AND (c.value LIKE '@%' OR c.value LIKE '#%') ORDER BY c.id`, [ts, type]);
      const by = new Map();
      for (const r of rows) { const t = N(r.t); if (!by.has(t)) by.set(t, []); by.get(t).push({ id: N(r.id), n: r.n }); }
      for (const [t, list] of by) list.forEach((c, i) => {
        const key = sign + c.n, next = list.slice(i + 1).find(x => x.n !== c.n);
        if (i && list[i - 1].n === c.n) return;                                                  // the same name written again: one stretch
        if (!out.has(key)) out.set(key, []);
        out.get(key).push({ t, from: c.id, to: next ? next.id : Infinity });
      });
    }
    return out;
  }
  const holderAt = (held, sign, name, at) => { const h = (held.get(sign + String(name).toLowerCase()) || []).find(x => x.from <= at && at < x.to); return h ? h.t : 0; };

  // What would be written, for the texts that name by text (`names`: only these names, or every one): nothing is written here
  async function plan(names = null) {
    const only = names && names.length ? `(^|[[:space:](\\[{"'])[-+!?:;.,|=_~^*]?(${names.map(k => esc(k[0]) + esc(k.slice(1))).join('|')})([^A-Za-z0-9]|$)` : null;
    const intents = await q(`SELECT id, version, hashtag, body FROM mench.intents WHERE body ~ $1 ${only ? 'AND body ~* $2' : ''}`, only ? [ANY_NAMED, only] : [ANY_NAMED]);
    const bios = await q(`SELECT id, version, handle, name, cover, bio FROM mench.entities WHERE bio ~ $1 ${only ? 'AND bio ~* $2' : ''}`, only ? [ANY_NAMED, only] : [ANY_NAMED]);
    const want = names && names.length ? new Set(names.map(k => k.toLowerCase())) : null;
    const keys = [...new Set([...intents.map(p => p.body), ...bios.map(u => u.bio)].flatMap(namesIn))].filter(k => !want || want.has(k));
    const held = await holders(keys);
    const ts = { '@': new Set(), '#': new Set() };
    for (const [key, list] of held) for (const h of list) ts[key[0]].add(h.t);
    const nowU = new Map(ts['@'].size ? (await q(`SELECT id, handle FROM mench.entities WHERE id = ANY($1::bigint[])`, [[...ts['@']]])).map(r => [N(r.id), r.handle]) : []);
    const nowP = new Map(ts['#'].size ? (await q(`SELECT id, hashtag FROM mench.intents WHERE id = ANY($1::bigint[])`, [[...ts['#']]])).map(r => [N(r.id), r.hashtag]) : []);
    const current = (sign, t) => (sign === '@' ? nowU : nowP).get(t);
    // an intent's links to the entities and intents it named by text, which say the name was a reference
    const linked = new Set();
    if (intents.length) for (const r of await q(`SELECT intent_in, entity_in, intent_out FROM mench.links WHERE intent_in = ANY($1::bigint[]) AND (entity_in = ANY($2::bigint[]) OR intent_out = ANY($3::bigint[]))`,
      [intents.map(p => p.id), [...ts['@']], [...ts['#']]])) linked.add(N(r.intent_in) + (r.entity_in ? '@' + N(r.entity_in) : '#' + N(r.intent_out)));
    const out = { intents: [], bios: [], unlinked: 0, nobody: 0, gone: 0 };
    for (const p of intents) {
      const at = N(p.version);
      // In an intent the link says which: the one entity or intent it links to that ever went by this name. (Not who held the name
      // when the intent was written: a tree brought in from the earlier platform was written top down, its intent before the
      // intents it names.)
      const r = rewrite(p.body, (sign, name) => {
        if (want && !want.has(sign + name.toLowerCase())) return null;
        const ever = [...new Set((held.get(sign + name.toLowerCase()) || []).map(h => h.t))];
        if (!ever.length) { out.nobody++; return null; }
        const mine = ever.filter(t => linked.has(N(p.id) + sign + t));
        if (mine.length !== 1) { out.unlinked++; return null; }
        if (!current(sign, mine[0])) { out.gone++; return null; }
        return String(mine[0]);                                                                 // the id, as the engine writes it
      });
      if (r.changed) out.intents.push({ id: N(p.id), version: at, hashtag: p.hashtag, was: p.body, body: r.text, changed: r.changed });
    }
    for (const u of bios) {
      const at = N(u.version);
      const r = rewrite(u.bio, (sign, name) => {
        if (want && !want.has(sign + name.toLowerCase())) return null;
        const t = holderAt(held, sign, name, at);
        if (!t) { out.nobody++; return null; }
        const now = current(sign, t);
        if (!now) { out.gone++; return null; }
        if (now.toLowerCase() === name.toLowerCase()) return null;                             // the same name in other letters still leads there: left as written
        return now;                                                                             // the name it goes by now
      });
      if (r.changed) out.bios.push({ id: N(u.id), version: at, handle: u.handle, name: u.name, cover: u.cover, was: u.bio, bio: r.text, changed: r.changed });
    }
    return out;
  }

  // Write what `plan` found, as `by`, in batches under the ledger's lock. A text that changed meanwhile is left for the next run.
  async function write(found, { domain, by }) {
    let intents = 0, bios = 0;
    const all = [...found.intents.map(x => ({ ...x, kind: 'intent' })), ...found.bios.map(x => ({ ...x, kind: 'bio' }))];
    for (let i = 0; i < all.length; i += 100) {
      await together(pool, async run => {
        for (const x of all.slice(i, i + 100)) {
          if (x.kind === 'intent') {
            const [p] = await run(`SELECT version, hashtag, body FROM mench.intents WHERE id = $1`, [x.id]);
            if (!p || N(p.version) !== x.version || p.body !== x.was) continue;
            await run(`SELECT mench.append($1, $2, $3, p_intent_in => $4, p_voids => $5, p_value => $6)`, [domain, by, INTENT, x.id, x.version, '#' + p.hashtag + '\n' + x.body]);
            intents++;
          } else {
            const [u] = await run(`SELECT version, handle, name, cover, bio FROM mench.entities WHERE id = $1`, [x.id]);
            if (!u || N(u.version) !== x.version || u.bio !== x.was) continue;
            await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_voids => $5, p_value => $6)`, [domain, by, ENTITY, x.id, x.version, '@' + u.handle + '\n' + (u.cover || '') + '\n' + (u.name || '') + (x.bio ? '\n' + x.bio : '')]);
            bios++;
          }
        }
      });
    }
    return { intents, bios };
  }

  // Every intent and description, once: what would be written, and, under `most` texts, written. More than `most` is
  // written by nobody: the counts are said and a person decides.
  async function sweep({ domain, by, most = 5000, dry = false }) {
    const t0 = Date.now(), found = await plan(), n = found.intents.length + found.bios.length;
    const line = 'intents naming an entity or an intent by text that it links to: ' + found.intents.length + '; descriptions naming one by a name it no longer goes by: ' + found.bios.length
      + '; names left as written: ' + found.unlinked + ' in intents with no link to what they name, ' + found.nobody + ' that nobody held when written, ' + found.gone + ' of an entity or intent since removed';
    if (dry || n > most) { log('[refs] ' + (n > most ? 'NOT written, more than ' + most + ': ' : 'would write: ') + line + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); return { ...found, written: null }; }
    const w = n ? await write(found, { domain, by }) : { intents: 0, bios: 0 };
    log('[refs] ' + line + '. Written as member ' + by + ': ' + w.intents + ' intents, ' + w.bios + ' descriptions (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    return { ...found, written: w };
  }

  // The renames since `last`: a new version of an entity or an intent written under another name than the version it voids
  async function renames(last, upto) {
    return (await q(`SELECT c.id, c.domain, c.creator, c.type, split_part(left(c.value, 200), E'\\n', 1) AS now, split_part(left(v.value, 200), E'\\n', 1) AS was
      FROM mench.chains c JOIN mench.chains v ON v.id = c.voids
      WHERE c.id > $1 AND c.id <= $2 AND c.type IN (${INTENT}, ${ENTITY}) AND c.voids IS NOT NULL AND c.entity_out IS NULL AND c.intent_out IS NULL
        AND split_part(left(c.value, 200), E'\\n', 1) <> split_part(left(v.value, 200), E'\\n', 1) ORDER BY c.id`, [last, upto]))
      .filter(r => /^[@#][A-Za-z0-9]/.test(r.was) && r.was[0] === r.now[0] && r.was.toLowerCase() !== r.now.toLowerCase()).map(r => ({ id: N(r.id), domain: N(r.domain), by: N(r.creator), was: r.was, now: r.now }));
  }
  // After a rename, the texts that named the old name are written again, as whoever renamed (it follows from their edit)
  async function follow(list) {
    let intents = 0, bios = 0;
    for (const r of list) {
      const found = await plan([r.was.toLowerCase()]);
      if (!found.intents.length && !found.bios.length) continue;
      const w = await write(found, { domain: r.domain, by: r.by });
      intents += w.intents; bios += w.bios;
      log('[refs] ' + r.was + ' is ' + r.now + ' now: ' + w.intents + ' intents and ' + w.bios + ' descriptions that named it by text written again, as member ' + r.by);
    }
    return { intents, bios };
  }
  return { rewrite, namesIn, holders, plan, write, sweep, renames, follow };
};
module.exports.whoHad = whoHad;
