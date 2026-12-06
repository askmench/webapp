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
  { handle: 'LearnMore', name: 'Learn More', cover: 'far fa-arrow-right', bio: 'Opens the About page.', under: ['HandleLocked'] },
  // Every page of the site that is not a user (/@handle) or a post (/hashtag) is an app: a user under @apps, at the
  // address its handle spells. These three had pages before they had users; now the ledger holds them like the rest.
  { handle: 'saved', name: 'Saved', cover: 'far fa-bookmark', bio: 'The posts you saved, newest first.',
    under: ['apps', 'HandleLocked', 'InputsNothing', 'RequireMemberApps'] },
  { handle: 'moderation', name: 'Moderation', cover: 'far fa-flag', bio: 'What members reported: each report is a post, limited to the moderators.',
    under: ['apps', 'HandleLocked', 'InputsNothing', 'SuperpowerOfModeration'] },
  { handle: 'pass', name: 'Pass', cover: 'far fa-key',
    bio: 'Signs a member in to an app that runs beside Mench: the address a member is sent through, and the key such an app checks the pass with.',
    under: ['apps', 'HandleLocked', 'InputsNothing', 'HiddenApp'] },
  // Mench is a name server: a handle names one user and a hashtag one post, everywhere. This app answers at once whether a
  // name is taken. It is placed as @stats is: an app, featured, in the menus of a member and of a guest, on Mench's own site.
  { handle: 'NameSearch', name: 'Name Search', cover: 'far fa-magnifying-glass-plus fa-sharp',
    bio: 'Find out at once whether a name is free. Every user has one handle and every post one hashtag; type a name to see who holds it.',
    under: ['apps', 'FeaturedApps', 'HandleLocked', 'InputsNothing', 'MemberMenu', 'GuestMenu', 'MENCH'] },
  // Who to follow: a short list at the foot of the menu, and a page of its own. It starts with the AI apps (@AIApps), since
  // following one is how a member connects it with their own key; after those, the members most followed.
  { handle: 'WhoToFollow', name: 'Who to Follow', cover: 'far fa-user-plus fa-sharp',
    bio: 'Who to follow next. The AI apps come first: follow one and connect it with your own key, and it answers the posts where you reference it.',
    under: ['apps', 'HandleLocked', 'InputsNothing'] }
];
// A name this registry gave and was later asked to change. It is changed only while the user still carries exactly the
// name written here: once anyone has renamed it on the ledger, the ledger's name stands. [handle, the name given, the new name]
const RENAME = [['WhoToFollow', 'Suggested Users to Follow', 'Who to Follow']];
// Users the ledger held already that the site serves a page or an address for: each is listed under @apps, once, so the
// page it stands for is an app like the others. [the list, the user to place under it]
const PLACE = [['apps', 'Search'], ['HandleLocked', 'Search'], ['apps', 'Media'], ['HiddenApp', 'Media'], ['HandleLocked', 'Media']];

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

// Place users that exist under lists that exist, where the ledger has never held that link: not now, and not in a link
// that was later unlinked. So what is unlinked on the ledger stays unlinked. Returns what was written: [[list, user]].
async function place(pool, { domain, creator, pairs = PLACE, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const EVER = `SELECT 1 FROM mench.chains c WHERE c.type = $3 AND c.user_in = $1 AND c.user_out = $2 AND c.post_in IS NULL AND c.post_out IS NULL LIMIT 1`;
  const find = async (run, pair) => {
    const [g] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [pair[0]]), [u] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [pair[1]]);
    if (!g || !u) { log('@' + pair[1] + ' was not placed under @' + pair[0] + ': ' + (!g ? 'no such list' : 'no such user')); return null; }
    return (await run(EVER, [g.id, u.id, INCLUDE])).length ? null : { g, u };
  };
  const todo = []; for (const pair of pairs) if (await find(q, pair)) todo.push(pair);
  if (!todo.length) return [];
  const client = await pool.connect(), made = [], run = async (sql, args) => (await client.query(sql, args)).rows;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const pair of todo) { const f = await find(run, pair); if (!f) continue; await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, creator, INCLUDE, f.g.id, f.u.id]); made.push([f.g.handle, f.u.handle]); }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return made;
}

// Give a user the registry wrote its new name, as a new version of that user (the old one is voided, nothing is edited).
async function rename(pool, { domain, creator, names = RENAME, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, made = [];
  for (const [handle, was, now] of names) {
    if (!(await q(`SELECT 1 FROM mench.users WHERE lower(handle) = lower($1) AND name = $2`, [handle, was])).length) continue;
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const [u] = await run(`SELECT id, version, handle, cover, bio FROM mench.users WHERE lower(handle) = lower($1) AND name = $2`, [handle, was]);
      if (u) {
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, creator, USER, u.id, u.version, '@' + u.handle + '\n' + line(u.cover) + '\n' + line(now) + (u.bio ? '\n' + String(u.bio).trim() : '')]);
        made.push([u.handle, was, now]); log('@' + u.handle + ' is now named "' + now + '" (it was "' + was + '")');
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

module.exports = { WANT, PLACE, RENAME, seed, place, rename };
