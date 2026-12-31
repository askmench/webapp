// App 31912 on mench.com: Entity Editor. Whom a text names, after a rename. What Mench is, in full: https://mench.com/about
//
// A name is a label. A rename is one interaction, of the entity or the intent that goes by another name from then on, and nothing else is written: whatever references it does so by its
// number, which nobody can change, and shows the name of today.
//   - The words of an intent hold @123 and #456 (publish.js), and so does a link that says something by an entity (named.js). The name is put back whenever they are shown.
//   - The picture and the description of an entity hold @{123} and #{456}, in braces, since no link says there what is a reference and what is room #1205. The database writes them so, whoever
//     writes the entity, and its cache holds the name of today: in the transaction that renames one, the caches of those that name it say the new one (mench.by_number, mench.by_name and
//     mench.renamed in db/schema.sql).
// What is written here: `sweep`, once at each start of a server. A description that names somebody by a name, from before descriptions named by number or from before anybody went by that name, is
// given the number. A name nobody ever had stays as it was written.
'use strict';
const mench = require('../interactions'), together = require('../together'), { ENTITY, INTENT } = require('../ids'), { mergedInto } = require('./7688806');
const N = Number;
// The entities (`a`) whose picture or description names somebody, in SQL: the rule of the index active_entities_naming (db/schema.sql), word for word, so that a question is answered from it
const NAMING = (a = 'u') => `coalesce(${a}.cover, '') || E'\\n' || coalesce(${a}.bio, '') ~ '(^|[\\s(\\["''])[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]'`;
// What an interaction (`c`) says as the picture and the description of an entity
const SAID = `(coalesce((string_to_array(c.value, E'\\n'))[2], '') || E'\\n' || array_to_string((string_to_array(c.value, E'\\n'))[4:], E'\\n'))`;

/* Whose a name was that nobody goes by today: of '@name' and '#name', the entity or the intent written under it last, or the entity that one was
   merged into. → Map(name, in small letters → its id). An address and an intent that name one by a name it had before lead to it. */
async function whoHad(q, names) {
  const want = [...new Set(names.map(n => String(n).toLowerCase()))].filter(n => /^[@#][a-z0-9]{1,119}$/.test(n)), last = new Map(); if (!want.length) return last;
  // (no ORDER BY and LIMIT here: with them the planner walks every interaction of an entity backward instead of reading the index of names)
  for (const c of await mench.interactions(q, { entity_type: [INTENT, ENTITY], if: `lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY(:want)`, given: { want } }, `c.id, c.entity_in, c.intent_in, lower(left(split_part(c.value, E'\\n', 1), 130)) AS name`))
    if (!(N((last.get(c.name) || {}).id) > N(c.id))) last.set(c.name, c);
  const out = new Map([...last].map(([name, c]) => [name, N((name[0] === '@' ? c.entity_in : c.intent_in) || c.id)])), into = await mergedInto(q, [...out].filter(([name]) => name[0] === '@').map(x => x[1]));
  for (const [name, id] of out) if (name[0] === '@' && into.has(id)) out.set(name, into.get(id));
  return out;
}

module.exports = function refnames({ q, pool, log = () => {} }) {
  /* The entities whose picture or description names one of these, '@Projects' or '#ShareAProject': what they say changed with a rename, and no interaction says so. Asked with the way the pulse asks (apps/4341.pulse.js) */
  const naming = async (names, ask = q) => (names.length ? (await mench.entities(ask, { if: NAMING() + ` AND EXISTS (SELECT 1 FROM unnest(:names::text[]) AS m(name) WHERE strpos(lower(coalesce(u.cover, '') || E'\\n' || coalesce(u.bio, '')), lower(m.name)) > 0)`, given: { names } }, 'u.id')).map(r => N(r.id)) : []);

  /* Every description that names by a name whoever goes by it, or went by it last: written again as it stands, and so with the number. More than `most` is written by nobody: how many is said,
     and a person decides */
  async function sweep({ domain, by, most = 5000 }) {
    const needsNumber = `mench.by_number(${SAID}) <> ${SAID}`;
    const t0 = Date.now(), found = (await mench.entities(q, { with: { c: 'version' }, if: `${NAMING()} AND ${needsNumber}` }, 'u.id', 'u.id')).map(r => N(r.id)), said = n => log('[refs] descriptions that named somebody by a name: ' + found.length + '. ' + n + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    if (!found.length || found.length > most) { if (found.length) said('Not given the number, more than ' + most); return { found: found.length, written: 0 }; }
    let written = 0;
    for (let i = 0; i < found.length; i += 100) written += await together(pool, async run => {
      const rows = await mench.entities(run, { with: { c: 'version' }, id: found.slice(i, i + 100), if: needsNumber }, 'u.id, u.version, c.value', 'u.id');      // (as each stands now)
      return (await mench.writeAll(run, domain, by, rows.map(r => ({ type: ENTITY, entity_in: N(r.id), value: r.value, replaces: N(r.version) })))).length; });
    said(written + ' name them by number now');
    return { found: found.length, written };
  }
  return { naming, sweep };
};
Object.assign(module.exports, { whoHad, NAMING });
