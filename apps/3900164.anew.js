'use strict';
/* App 3900164 on mench.com: Connectors. What the records of the connections say of themselves, said anew once.

   Those brought in before nothing was kept sealed any more still say so ("Who they are is sealed: it opens for the connection that brought
   them in"). Each gets the sentence a record of its kind is given today (apps/3900164.pmsmodel.js), in the owner's name. A hundred at a time,
   with a rest after each, so that nobody waits for the ledger's one writer. A record that says it no longer is passed over, so a run cut short
   goes on at the next start.
   This file goes once no record says it.  What Mench is, in full: https://mench.com/about */
const together = require('../together'), { idsOf } = require('../born'), M = require('./3900164.pmsmodel');
const N = Number, ENTITY = 12274, SAYS = `bio ~ '(is|are) sealed: (it|they) opens? for the connection that brought (it|them) in[.]$'`;
// a kind of record by how its older sentence begins
const OF = { 'A guest in a PMS': 'Guests', 'A booking in a PMS': 'Reservations', 'A property a PMS holds': 'Listings', 'A building or a group of listings in a PMS': 'Complexes', 'An owner of a property a PMS manages': 'HomeOwners',
  'A person who works in a PMS account': 'TeamUsers', 'A contact a PMS account keeps': 'PhoneBook', 'An outside service provider of a PMS account': 'Vendors', 'A phone number of a messaging account': 'PhoneNumbers', 'A service of a hosting account': 'PMSServices',
  'A repository of a code account': 'PMSRepositories' };

/** @param {any} pool @param {{ domain: number, by: string, size?: number, rest?: number, log?: (line: string) => void }} at Gives how many were said anew. */
module.exports = async function anew(pool, { domain, by, size = 100, rest = 300, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, writer = (await idsOf(q, [by]))[by.toLowerCase()]; if (!writer) return 0;
  const ids = (await q(`SELECT id FROM mench.entities WHERE ${SAYS} ORDER BY id`)).map(r => N(r.id)); let said = 0; const other = new Map();
  if (ids.length) log(ids.length + ' records still say they are sealed');
  for (let i = 0; i < ids.length; i += size) {
    const t = Date.now();
    said += await together(pool, async run => { let n = 0;
      for (const u of await run(`SELECT id, version, handle, coalesce(name, '') AS name, coalesce(cover, '') AS cover, bio FROM mench.entities WHERE id = ANY($1::bigint[]) AND ${SAYS} ORDER BY id`, [ids.slice(i, i + size)])) {
        const first = u.bio.split('. ')[0], spec = M.KINDS[OF[first]]; if (!spec) { other.set(first, (other.get(first) || 0) + 1); continue; }
        await run(`SELECT mench.append($1, $2, ${ENTITY}, p_entity_in => $3, p_voids => $4, p_value => $5)`, [domain, writer, u.id, u.version, '@' + u.handle + '\n' + u.cover + '\n' + u.name + '\n' + spec.about()]); n++; }
      return n; });
    if (i + size < ids.length) await new Promise(r => setTimeout(r, Math.max(rest, 2 * (Date.now() - t))));
  }
  if (ids.length) log(said + ' records say anew who reads them' + (other.size ? '; of no kind known here: ' + [...other].map(([s, n]) => n + ' "' + s.slice(0, 60) + '"').join(', ') : ''));
  return said;
};
