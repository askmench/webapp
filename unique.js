'use strict';
// Unique per Entity: "make sure that all the phone numbers and emails are unique so that no entity has the same email or
// phone number duplicated. If they try to do so, you have to give an error and indicate that that phone number is already
// registered, and they should try to log in using their phone number or email" ... "Create a new entity 'Unique per Entity'
// and have both the phone number and email entity follow this entity to indicate that the values of phone and emails need to
// be unique values per entity, and they cannot be overlapping. Later on, any other data field that follows 'unique per
// entity' would also inherit the same characteristics."
//
// On the ledger: the entity @UniquePerEntity, and a Follow of it by each field whose values no two entities may share
// (@EmailAddress and @Phone to begin with). Nothing else: which fields are unique is read from those follows, so a field
// that follows it later is unique from then on, and one that stops following it is not.
//
// A value is compared in one form: a phone number by its digits (a North American one with its 1, so 604 555 0123,
// 1 604 555 0123 and +1 (604) 555-0123 are one number), everything else by its letters with capitals and outer spaces
// aside. Values that overlap already are found for an administrator (overlaps) and gone through in Duplicate Contacts
// (apps/7704966.js), where a group is merged only when he presses for it ("Before doing so, just give me a list of those
// entities that overlap in this way, so I can approve their merger into their most prominent entity that has the most links").
//
// An entity set apart (Duplicate Contacts): one who shares an email or a phone number with somebody else and is a different
// person, such as two guests booked through one office line. On the ledger it is a Block of @UniquePerEntity by that entity,
// written by the administrator who said so: exclusion by blocking, as everywhere on Mench. An entity set apart is left out
// of the overlaps, so it is never offered for a merge again; take the block back and it is counted again.
const together = require('./together');
const Sx = require('./say');
const { made } = require('./memory');

const FOLLOW = 3453406, BLOCK = 3484679, PHONE = 4783, EMAIL = 3288, N = Number;

// the one form a value is compared in ('' for nothing, and for a value still encrypted)
const keyOf = (field, value) => {
  const v = String(value ?? '').trim();
  if (!v || v.startsWith('enc:')) return '';
  if (N(field) === PHONE) { const d = v.replace(/\D/g, ''); return d.length === 10 ? '1' + d : d; }
  return v.toLowerCase();
};
// the same form, worked out by the ledger's own database (f: the field, v: the value)
const KEY = (f, v) => `(CASE WHEN ${f} = ${PHONE} THEN (CASE WHEN length(regexp_replace(${v}, '\\D', '', 'g')) = 10 THEN '1' ELSE '' END) || regexp_replace(${v}, '\\D', '', 'g') ELSE lower(btrim(${v})) END)`;
const LIVE = l => `${l}.entity_out IS NOT NULL AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL AND ${l}.value IS NOT NULL AND left(${l}.value, 4) <> 'enc:'`;

module.exports = ({ pool, q, born, log = () => {} }) => {
  const idOf = async () => N(await born.idOf(q, 'UniquePerUser').catch(() => 0)) || 0;

  // the fields whose values are unique per entity: whoever follows @UniquePerEntity
  const fields = () => made('the fields unique per entity', async () => {
    const id = await idOf();
    return new Set(!id ? [] : (await q(`SELECT entity_out FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [FOLLOW, id])).map(r => N(r.entity_out)));
  });

  // Who else holds this value under this field: the id of another entity, or 0. Asked inside the write it guards.
  async function clash(run, field, entity, value) {
    if (!(await fields()).has(N(field))) return 0;
    const k = keyOf(field, value);
    if (!k) return 0;
    const [r] = await run(`SELECT l.entity_out AS id FROM mench.links l WHERE l.entity_in = $1 AND l.entity_out <> $2 AND ${LIVE('l')} AND ${KEY('l.entity_in', 'l.value')} = $3 ORDER BY l.id LIMIT 1`, [N(field), N(entity), k]);
    return r ? N(r.id) : 0;
  }
  // The same, as what the member is told: '' when the value is free. The value itself is never said back.
  async function refuse(run, field, entity, value) {
    if (!(await clash(run, field, entity, value))) return '';
    if (N(field) === PHONE) return Sx('SayThatPhoneNumberIsAlreadyRegisteredSignInWith84ur', "That phone number is already registered. Sign in with it instead");
    if (N(field) === EMAIL) return Sx('SayThatEmailAddressIsAlreadyRegisteredSignInWit7upz', "That email address is already registered. Sign in with it instead");
    const [f] = await run(`SELECT name, handle FROM mench.entities WHERE id = $1`, [N(field)]);
    return Sx('SayThatValueIsAlreadyRegisteredToAnotherEntityU9hpf', "That value is already registered to another {entity} under {}: no two {entities} share one", (f && (f.name || f.handle)) || '');
  }

  // The entities set apart: whoever blocks @UniquePerEntity (above)
  async function apart() {
    const id = await idOf();
    return new Set(!id ? [] : (await q(`SELECT entity_out FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [BLOCK, id])).map(r => N(r.entity_out)));
  }
  // Set these entities apart, as the administrator who said so: one Block of @UniquePerEntity by each that has none. How many were written.
  async function setApart({ domain, creator }, entities) {
    const id = await idOf(), ids = [...new Set((entities || []).map(N).filter(Number.isSafeInteger))];
    if (!id || !ids.length) return 0;
    let made = 0;
    await together(pool, async run => {
      for (const u of ids) {
        if (u === id || !(await run(`SELECT 1 FROM mench.entities WHERE id = $1`, [u])).length) continue;
        if ((await run(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3 AND intent_in IS NULL AND intent_out IS NULL LIMIT 1`, [BLOCK, id, u])).length) continue;
        await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5)`, [N(domain), N(creator), BLOCK, id, u]); made++;
      }
    });
    if (made) log('member ' + N(creator) + ' set ' + made + ' entities apart: each shares an email or a phone number with a different person');
    return made;
  }

  // The entities that share a value under a unique field today, in groups: entities joined through any shared value are one
  // group (one shares an email with a second, who shares a phone number with a third). In each, the one with the most
  // links comes first: the one the others would be merged into. No value is read out, only who and how many. An entity set
  // apart is in no group.
  async function overlaps() {
    const ids = [...await fields()];
    if (!ids.length) return { fields: [], groups: [] };
    const aside = [...await apart()];
    const named = new Map((await q(`SELECT id, handle, name FROM mench.entities WHERE id = ANY($1::bigint[])`, [ids])).map(f => [N(f.id), { handle: f.handle, name: f.name || f.handle }]));
    const rows = await q(`WITH c AS (SELECT l.entity_in AS field, l.entity_out AS id, ${KEY('l.entity_in', 'l.value')} AS k FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND ${LIVE('l')} AND l.entity_out <> ALL($2::bigint[]))
      SELECT field, array_agg(DISTINCT id) AS ids FROM c WHERE k <> '' GROUP BY field, k HAVING count(DISTINCT id) > 1 LIMIT 5000`, [ids, aside]);
    const top = new Map(), find = x => { while (top.get(x) !== x) { top.set(x, top.get(top.get(x))); x = top.get(x); } return x; }, shared = new Map();
    for (const r of rows) {
      const us = r.ids.map(N);
      for (const u of us) { if (!top.has(u)) top.set(u, u); const s = shared.get(u) || new Set(); s.add(N(r.field)); shared.set(u, s); }
      for (const u of us.slice(1)) top.set(find(u), find(us[0]));
    }
    const all = [...top.keys()];
    if (!all.length) return { fields: [...named.values()], groups: [] };
    const info = new Map((await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover,
        (SELECT count(*) FROM mench.links x WHERE x.entity_in = u.id)::int + (SELECT count(*) FROM mench.links x WHERE x.entity_out = u.id)::int AS links,
        (SELECT count(*) FROM mench.intents p WHERE p.creator = u.id)::int AS intents FROM mench.entities u WHERE u.id = ANY($1::bigint[])`, [all])).map(u => [N(u.id), u]));
    const by = new Map();
    for (const u of all) { const g = find(u); if (!by.has(g)) by.set(g, []); by.get(g).push(u); }
    const groups = [...by.values()].map(us => {
      const entities = us.filter(u => info.has(u)).map(u => { const i = info.get(u); return { id: u, handle: i.handle, name: i.name || i.handle, cover: i.cover, links: i.links, intents: i.intents }; })
        .sort((a, b) => b.links - a.links || b.intents - a.intents || a.id - b.id);
      const share = [...new Set(us.flatMap(u => [...(shared.get(u) || [])]))].map(f => (named.get(f) || {}).name).filter(Boolean).sort();
      return { entities, share };
    }).filter(g => g.entities.length > 1).sort((a, b) => b.entities.length - a.entities.length || b.entities[0].links - a.entities[0].links);
    return { fields: [...named.values()], groups };
  }

  return { fields, clash, refuse, overlaps, apart, setApart, keyOf };
};
module.exports.keyOf = keyOf;
module.exports.KEY = KEY;
module.exports.LIVE = LIVE;
Object.assign(module.exports, { EMAIL, PHONE, BLOCK });
