// @ts-check
// Every handle on Mench can change. So the code never finds a user by the handle it has today: it finds it by its id, or,
// for a user the code wrote itself or knows by name, by the handle it was born with, the first line of the chain that
// created it. That chain never changes, whatever the user is called later, so renaming any user breaks nothing.
'use strict';

// The handle a user was born with, in lower case and without its "@", as SQL: `alias` names a row of mench.users.
const BORN = alias => `lower(substr(split_part((SELECT bc.value FROM mench.chains bc WHERE bc.id = ${alias}.id), E'\\n', 1), 2))`;

// The ids of the users born with these handles: { handle (lower case): id }. A user's birth never changes, so an id once
// found is kept for as long as the server runs.
const known = new Map();
/**
 * @param {Mench.Query} q
 * @param {string[]} handles with or without their "@"
 * @returns {Promise<Record<string, number>>} the id of each that the ledger holds, by its handle in lower case
 */
async function idsOf(q, handles) {
  const want = [...new Set(handles.map(h => String(h).replace(/^@/, '').toLowerCase()))], out = {};
  const missing = want.filter(h => !known.has(h));
  if (missing.length) for (const r of await q(`SELECT min(u.id) AS id, ${BORN('u')} AS born FROM mench.users u WHERE ${BORN('u')} = ANY($1) GROUP BY 2`, [missing])) known.set(r.born, Number(r.id));
  for (const h of want) if (known.has(h)) out[h] = known.get(h);
  return out;
}
/** @type {(q: Mench.Query, handle: string) => Promise<number | null>} */
const idOf = async (q, handle) => (await idsOf(q, [handle]))[String(handle).replace(/^@/, '').toLowerCase()] || null;

module.exports = { BORN, idsOf, idOf };
