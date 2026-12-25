// App 7694817 on mench.com: Distill (@Distill), the people, places and things a text is about: each found on the ledger again, or made.
// What Mench is, in full: https://mench.com/about
//
// Beside the pieces, the model names who and what they are about. Nothing is made of that until its member ticks it:
//
//   found     an entity the intents that were read name themselves, or one that goes by the same name, whatever its case and
//             spacing. Where several do, the member says which
//   made      an entity of the member's own, with its name and the line they wrote about it, under @Person, @Place or @Thing.
//             An entity is open to everyone, so what a model said of somebody in words only a few may read is never written on
//             it: the page shows it beside an empty line
//   its mark  @Distilled again, a hidden link from the member at the distillation: its number is the entity, its value `s:` and
//             which name it was chosen for. A piece kept from then on that is about it references it, so what is known of
//             somebody or something is what the ledger links to it
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const born = require('../born');
const { plain, key: letters, handleFor } = require('../rank');      // how a name is made plain, and what two names of one thing share
const { made } = require('../memory');
const { named } = require('../entities');

const N = Number, INCLUDE = 4230, ENTITY = 12274;
const KINDS = { p: 'Person', l: 'Place', t: 'Thing' };        // what a model may say it is, and the entity each stands under, by the handle it was born with
const MOST = { names: 20, name: 80, says: 140, found: 6 };
// (a name written in other letters than a to z is compared as it is written)
const key = name => letters(name) || String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();

/* ---------- what needs no ledger ---------- */
// The names a model gave: [{ kind, name, says }], each once, and for each place in its own list the number it has here (0: left out)
function namesOf(list) {
  const out = [], at = [];
  for (const x of Array.isArray(list) ? list.slice(0, 60) : []) {
    const kind = x && typeof x.k === 'string' && KINDS[x.k.trim().toLowerCase().slice(0, 1)] ? x.k.trim().toLowerCase().slice(0, 1) : '', name = plain(x && typeof x.n === 'string' ? x.n : '', MOST.name).replace(/\s*\|\s*/g, ' / ');
    const had = name ? out.findIndex(o => key(o.name) === key(name)) : -1;
    if (had >= 0) { at.push(had + 1); continue; }
    if (!kind || key(name).length < 2 || out.length >= MOST.names) { at.push(0); continue; }
    at.push(out.push({ kind, name, says: plain(typeof x.w === 'string' ? x.w : '', MOST.says).replace(/\s*\|\s*/g, ' / ') }));
  }
  return { names: out, at };
}
// Which names each piece is about: the ones the model said, and those the piece says itself. A name no piece is about is left out
function joined(pieces, { names, at }) {
  const says = pieces.map(p => { const said = (p.about || []).map(n => at[N(n) - 1] || 0).filter(Boolean), low = ' ' + p.text.toLowerCase() + ' '; names.forEach((x, i) => { const w = low.indexOf(x.name.toLowerCase()); if (w > 0 && !/[\p{L}\p{N}]/u.test(low[w - 1]) && !/[\p{L}\p{N}]/u.test(low[w + x.name.length])) said.push(i + 1); }); return [...new Set(said)]; });
  const kept = names.map((x, i) => i + 1).filter(n => says.some(s => s.includes(n)));
  return kept.map(n => ({ ...names[n - 1], pieces: says.map((s, i) => (s.includes(n) ? i + 1 : 0)).filter(Boolean) }));
}
// The names as lines of the distillation, and read back from them: what it is stands in the link's value, one letter a name
const linesOf = about => about.map(x => '- ' + x.name + ' | ' + x.says + ' | ' + x.pieces.join(', '));
function linesRead(words, kinds) {
  const out = [];
  for (const l of String(words || '').split('\n')) { const m = /^- (.+?) \| (.*?) \| ([\d, ]+)$/.exec(l.trim()); if (m && kinds[out.length]) out.push({ n: out.length + 1, kind: kinds[out.length], name: m[1], says: m[2].trim(), pieces: m[3].split(',').map(N).filter(Boolean) }); }
  return out;
}

/* q; quiet(alias, me) → what keeps an entity out of what this reader finds, in SQL; freeHandle(run, name); may: { make(me) → whether they make entities here, once(me) → whether one more this hour } */
module.exports = ({ q, pub, quiet = () => '', freeHandle, may = { make: async () => false, once: async () => true } }) => {
  const { Say } = pub;
  const kinds = () => made('the kinds of entity Distill names', async () => { const at = await named(q, Object.values(KINDS)); return Object.fromEntries(Object.entries(KINDS).map(([k, h]) => [k, at[h.toLowerCase()]]).filter(([, s]) => s).map(([k, s]) => [k, { id: s.id, handle: s.handle, name: s.name, cover: s.cover }])); });
  // The entities each of these names may be of: name → the likeliest first. `intents`: the intents that were read
  async function found(me, names, intents = []) {
    const out = new Map(names.map(n => [n, []])); if (!names.length) return out;
    const FIELDS = `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, left(split_part(coalesce(u.bio, ''), E'\\n', 1), 160) AS says`;
    const inIt = intents.length ? await q(`SELECT ${FIELDS} FROM mench.entities u WHERE u.id IN (SELECT l.entity_in FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.entity_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL)${quiet('u', me)}`, [intents]) : [];
    const rows = await q(`SELECT ${FIELDS}, (SELECT count(*) FROM (SELECT 1 FROM mench.links r WHERE r.entity_in = u.id AND r.intent_in IS NOT NULL LIMIT 99) x)::int AS intents FROM unnest($1::text[], $2::text[]) AS n(name, handle)
      CROSS JOIN LATERAL (SELECT * FROM mench.entities a WHERE lower(coalesce(a.name, '')) = n.name UNION SELECT * FROM mench.entities b WHERE lower(b.handle) = n.handle) u WHERE true${quiet('u', me)} LIMIT 400`, [names.map(n => n.toLowerCase()), names.map(n => (handleFor(n) || '-').toLowerCase())]);
    const of = new Set([...inIt.map(u => N(u.id))]);
    for (const name of names) { const k = key(name), all = [...inIt, ...rows.sort((a, b) => b.intents - a.intents || a.id - b.id)].filter(u => key(u.name || u.handle) === k || key(u.handle) === k), had = new Set();
      out.set(name, all.filter(u => !had.has(N(u.id)) && had.add(N(u.id))).slice(0, MOST.found).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover, says: u.says, named: of.has(N(u.id)) }))); }
    return out;
  }
  // The entities a member chose for names of a distillation: Map(which name → the entity's id)
  async function chosen(me, type, intent, run = q) {
    return new Map((await run(`SELECT l.value, l.num FROM mench.links l JOIN mench.entities u ON u.id = l.num WHERE l.type = $1 AND l.entity_in = $2 AND l.creator = $2 AND l.intent_out = $3 AND l.value LIKE 's:%' ORDER BY l.id`, [type, me.id, intent])).map(r => [N(String(r.value).slice(2)), N(r.num)]));
  }
  // Each name its member ticked as an entity, in the change its intents are written in: the one they said it is, or a new one. picks: [{ n, kind, name, use: an entity's id or 0, says }]
  async function settle(run, site, me, type, intent, picks) {
    const had = await chosen(me, type, intent, run), at = await kinds(); let made = 0, linked = 0;
    for (const p of picks) {
      if (had.has(p.n)) continue; let id = p.use;
      if (!id) {
        const name = plain(p.name, MOST.name), says = plain(p.says, MOST.says), under = at[p.kind]; if (!under || !name) throw new Say(Sx('SayDistillIsNotSetUpOnThisLedgerYet', "Distill is not set up on this {ledger} yet"));
        if (!(await may.make(me))) throw new Say(Sx('SayNewEntitiesAreMadeByAdministratorsHereChoose0fcr', "New {entities} are made by {administrators} here. Choose one that is on {Mench} already"));
        if (!(await may.once(me))) throw new Say(Sx('SayThatIsALotOfNewEntitiesInOneHourTryAgainALit5q09', "That is a lot of new {entities} in one hour. Try again a little later"));
        let handle = await freeHandle(run, handleFor(name) || name); if (!me.admin && born.kept(handle)) handle = await freeHandle(run, under.handle + handle);      // (a handle the site keeps for itself is not taken: the kind stands before it)
        id = N((await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, me.id, ENTITY, '@' + handle + '\n' + under.cover + '\n' + name + (says ? '\n' + says : '')]))[0].id);
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [site.id, me.id, INCLUDE, under.id, id]); made++;
      } else linked++;
      await run(`SELECT mench.append($1, $2, $3, p_entity_in => $2, p_intent_out => $4, p_num => $5, p_value => $6)`, [site.id, me.id, type, intent, id, 's:' + p.n]); had.set(p.n, id);
    }
    return { at: had, made, linked };
  }
  return { kinds, found, chosen, settle, mayMake: me => may.make(me) };
};
Object.assign(module.exports, { KINDS, MOST, key, namesOf, joined, linesOf, linesRead });
