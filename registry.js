// The users the platform itself needs on the ledger: the user that stands for an app, a family of AI models, one model.
// Each is written once, by the server, the first time it starts and does not find it. From then on the ledger is the
// source of truth: rename one, change it or remove it there, and nothing here puts it back.
'use strict';

const USER = 12274, INCLUDE = 4230;                           // the type of a user chain, and of the link that places one user under another

const WANT = [
  // an app is a user under @apps; its handle is its address, so it is locked, and it reads the whole ledger rather than one post or user
  { handle: 'about', name: 'About', cover: 'far fa-circle-info fa-sharp',
    bio: 'Mench explained on one page: posts, users, the four kinds of link, sequences, the ledger, and what you can make with them.',
    under: ['apps', 'HandleLocked', 'InputsNothing'] },
  // a home page is chosen on the ledger: a site listed under an entry of @HomePageTheme wears it. This one opens the site on
  // its own posts as a tree to walk. Its second line is what the page says under the site's name. Mench's own site starts
  // under it; list another site there to give it the same home, or unlink one to give it back the plain one.
  { handle: 'HomeTree', name: 'Home Tree', cover: 'far fa-sitemap',
    bio: 'Every post is a node. Pick one and follow where it leads.',
    under: ['HomePageTheme', 'HandleLocked'], holds: ['MENCH'] },
  // the button on that home page that opens the About page: the button says this user's name
  { handle: 'LearnMore', name: 'Learn More', cover: 'far fa-arrow-right', bio: 'Opens the About page.', under: ['HandleLocked'] }
];

// The first line of every version of every user that was ever written: "@handle". A handle found here has been held by
// someone, whatever became of it since, so it is not made again.
const HELD = `SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS handle FROM mench.chains c
  WHERE c.user_in IS NOT NULL AND c.user_out IS NULL AND c.post_in IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL
    AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`;

const line = text => String(text || '').replace(/\s*\n\s*/g, ' ').trim();        // a user chain is read line by line, so no part may hold a line break

// Write the users in `want` that the ledger has never held. Returns what was written: [{ handle, id, under, holds }].
async function seed(pool, { domain, creator, want = WANT, log = () => {} }) {
  const handles = [...new Set(want.map(w => w.handle.toLowerCase()))];
  const held = async run => new Set((await run(HELD, [handles])).map(r => r.handle));
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  if ((await held(q)).size === handles.length) return [];                               // the usual start: nothing is missing, so nothing is locked
  const client = await pool.connect(), made = [];
  const run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');                           // the ledger's writer lock, then look again: another server may have written meanwhile
    const have = await held(run);
    for (const w of want) {
      if (have.has(w.handle.toLowerCase())) continue;
      const value = '@' + w.handle + '\n' + line(w.cover) + '\n' + line(w.name) + (w.bio ? '\n' + String(w.bio).trim() : '');
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [domain, creator, USER, value]);
      const under = [];
      for (const g of w.under || []) {
        const [group] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [g]);
        if (!group) { log('@' + w.handle + ' was not placed under @' + g + ': no such user'); continue; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, creator, INCLUDE, group.id, id]);
        under.push(group.handle);
      }
      const holds = [];
      for (const h of w.holds || []) {                                                   // users that exist already and start under the new one
        const [held] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [h]);
        if (!held) { log('@' + h + ' was not placed under @' + w.handle + ': no such user'); continue; }
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, creator, INCLUDE, id, held.id]);
        holds.push(held.handle);
      }
      have.add(w.handle.toLowerCase());
      made.push({ handle: w.handle, id: Number(id), under, holds });
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
  return made;
}

module.exports = { WANT, seed };
