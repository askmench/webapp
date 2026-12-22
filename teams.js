'use strict';
/* Teams: who a member stands with, in one place.

   A team is a source placed under @Workspaces, and a team can stand under another, up to five levels deep: the link that
   puts it there is of the type @SubTeam (user_in the team above, user_out the team under it). Who is in a team is a link
   too: the member placed under it.

   Every question about who may read a note asks this file whom the reader stands with. The answer names the reader and
   nothing of the note, so the database works it out once for a question, however many notes the question goes through.
   It used to walk the tree of teams again for every note (18 to 22 December 2026): one count of a much named member's
   notes then ran for up to an hour, held one of the site's eight connections, and the site stopped answering.

   What Mench is, in full: https://mench.com/about */
const UNDER = 4230, DEEPEST = 5;

// `sub` is the id of the type @SubTeam, once the ledger holds it (apps/3900164.js reads it at the start; 0 before: then
// nothing stands under anything)
const tree = { sub: 0 };

const BARE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
/* The sources a member stands with, as SQL for a set of ids: what they are placed under, and every team above and under
   those. `who` is the member: an id, or the place of a parameter ('$2'). The tree is read whole, by its type: a few links
   among millions. Asking to join a team is a link too, written by whoever asks, its value `join`: it opens nothing until
   somebody lets them in, which is a link of its own (until 22 December 2026 asking was enough to read the team's notes). */
const STANDS_WITH = who => {
  const w = typeof who === 'string' && who[0] === '$' ? who : Number(who) || 0, sub = Number(tree.sub) || 0;
  const mine = `SELECT gm.user_in AS id FROM mench.links gm WHERE gm.type = ${UNDER} AND gm.user_out = ${w} AND gm.user_in IS NOT NULL AND gm.value IS DISTINCT FROM 'join' AND ${BARE('gm')}`;
  const walk = (t, from, to) => `${t}(id, n) AS (SELECT id, 0 FROM mine UNION SELECT tree.${to}, ${t}.n + 1 FROM ${t} JOIN tree ON tree.${from} = ${t}.id WHERE ${t}.n < ${DEEPEST})`;
  return !sub ? `(${mine})` : `(WITH RECURSIVE mine AS MATERIALIZED (${mine}), tree AS MATERIALIZED (SELECT s.user_in AS above, s.user_out AS below FROM mench.chains c JOIN mench.links s ON s.id = c.id
      WHERE c.type = ${sub} AND s.type = ${sub} AND s.user_in IS NOT NULL AND s.user_out IS NOT NULL AND ${BARE('s')}), ${walk('up', 'below', 'above')}, ${walk('down', 'above', 'below')} SELECT id FROM up UNION SELECT id FROM down)`; };

module.exports = { UNDER, DEEPEST, tree, STANDS_WITH };
