'use strict';
// App 44403 on mench.com: New Note (@NewPost), the window a note, a reply and a change to a note are written in.
/* Who read the last new note, kept for the next one (Shervin, 18 December 2026, 5:20 am: "whatever they choose from this
   list, you should remember for the future post"; 22 December, 1:27 pm: "Remember who can read on every device"). Until
   that day one browser kept it, so on another device every note started Public.

   On the ledger it is one hidden link from the member, whose kind is the entry of the menu it was chosen in:
     @NewNoteWho          to themselves: Just me. To a team: the note is kept to its members
     @NewNoteForTeam      to a team: everyone reads the note, and it belongs to the team
     no link              Public, as every note starts for a member who has chosen nothing
   Choosing again takes the link back and writes the new one. A reply and a change to a note are never given it: a reply
   starts with the readers of the note it answers (readers.js).

   The page writes it as a word: 'me', '@Team' (kept to it), '+@Team' (public, for it), '' (Public).

   What Mench is, in full: https://mench.com/about */
const { STANDS_WITH } = require('../teams');
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger

const KEPT = 'NewNoteWho', FOR = 'NewNoteForTeam', N = Number;
// the two entries of the menu are kinds of link too, and hidden ones: who a member writes for is theirs to know
const SPEC = { users: [], place: [KEPT, FOR].flatMap(h => [['Follows', h, null, null], ['HiddenTransaction', h, null, null]]) };

module.exports = ({ q, pool, idsOf, isAdmin, VOID, Say, Refuse }) => {
  const kinds = async () => { const at = await idsOf(q, [KEPT, FOR]); return { kept: N(at[KEPT.toLowerCase()]) || 0, forTeam: N(at[FOR.toLowerCase()]) || 0 }; };
  const HAD = `FROM mench.links l WHERE l.user_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL`;

  /** What this member's next new note starts with, as the page writes it */
  async function who(me) {
    const k = await kinds(); if (!me || !k.kept) return '';
    const [l] = await q(`SELECT l.type, l.user_out, (SELECT u.handle FROM mench.users u WHERE u.id = l.user_out) AS handle ${HAD} ORDER BY l.id DESC LIMIT 1`, [me.id, [k.kept, k.forTeam]]);
    if (!l || !l.handle) return '';
    return N(l.type) === k.forTeam ? '+@' + l.handle : N(l.user_out) === N(me.id) ? 'me' : '@' + l.handle;
  }

  /** Chosen in the menu of a new note. One of their teams only, or one an administrator may write for. */
  async function choose(site, me, said) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const to = String(said || '').trim(), team = /^(\+?)@([A-Za-z0-9_]{1,80})$/.exec(to), k = await kinds();
    if (!k.kept || !k.forTeam) return { ok: true, chains: 0 };      // a ledger that does not hold the menu yet: nothing is kept
    let type = 0, node = 0;
    if (to === 'me') { type = k.kept; node = N(me.id); }
    else if (team) {
      const [u] = await q(`SELECT u.id FROM mench.users u WHERE lower(u.handle) = lower($1) AND ($3 OR u.id IN ${STANDS_WITH('$2')})`, [team[2], me.id, !!isAdmin(me)]);
      if (!u) throw new Say(Sx('SayIsNotOneOfYourTeams0nbz', "@{} is not one of your teams", team[2]));
      type = team[1] ? k.forTeam : k.kept; node = N(u.id);
    } else if (to && to !== 'public') throw new Say(Sx('SayChooseEveryoneYourselfOrOneOfYourTeams9hhf', "Choose everyone, yourself or one of your teams"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    const add = (kind, c) => run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_voids => $6) AS id`, [N(site.id), N(me.id), kind, c.from ?? null, c.to ?? null, c.voids ?? null]);
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const had = await run(`SELECT l.id, l.type, l.user_out ${HAD} ORDER BY l.id`, [me.id, [k.kept, k.forTeam]]);
      const stands = type ? had.length === 1 && N(had[0].type) === type && N(had[0].user_out) === node : !had.length;
      if (!stands) { for (const l of had) await add(VOID, { voids: N(l.id) }); if (type) await add(type, { from: N(me.id), to: node }); }
      await client.query('COMMIT');
      return { ok: true, chains: stands ? 0 : had.length + (type ? 1 : 0) };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return { who, choose };
};
module.exports.SPEC = SPEC;
