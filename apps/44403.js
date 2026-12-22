'use strict';
// App 44403 on mench.com: New Note (@NewPost), the window a note, a reply and a change to a note are written in.
/* Who read the last new note, kept for the next one (Shervin, 18 December 2026, 5:20 am: "whatever they choose from this
   list, you should remember for the future post"; 22 December, 1:27 pm: "Remember who can read on every device"). Until
   that day one browser kept it, so on another device every note started Public.

   On the ledger it is one hidden link from the member, whose kind is the entry of the menu it was chosen in:
     @NewNoteWho          to themselves: Just me. To a team: the note is kept to it; to several, a link each. And to
                          @OnlyThisTeam beside them, where it goes no further than those teams
     @NewNoteForTeam      to a team: everyone reads the note, and it belongs to the team
     no link              Public, as every note starts for a member who has chosen nothing
   Choosing again takes the link back and writes the new one. A reply and a change to a note are never given it: a reply
   starts with the readers of the note it answers (readers.js).

   The page writes it in a few words: 'me', '@Team' (kept to it), '@Team @Other' (to both), '@Team !' (no further than it),
   '+@Team' (public, for it), '' (Public).

   What Mench is, in full: https://mench.com/about */
const teams = require('../teams');                          // which teams a member opens
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger

const KEPT = 'NewNoteWho', FOR = 'NewNoteForTeam', ONLY = 'OnlyThisTeam', N = Number;
module.exports = ({ q, pool, idsOf, isAdmin, VOID, Say, Refuse }) => {
  const kinds = async () => { const at = await idsOf(q, [KEPT, FOR, ONLY]); return { kept: N(at[KEPT.toLowerCase()]) || 0, forTeam: N(at[FOR.toLowerCase()]) || 0, only: N(at[ONLY.toLowerCase()]) || 0 }; };
  const HAD = `FROM mench.links l WHERE l.user_in = $1 AND l.type = ANY($2::bigint[]) AND l.user_out IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL`;

  /** What this member's next new note starts with, as the page writes it */
  async function who(me) {
    const k = await kinds(); if (!me || !k.kept) return '';
    const rows = (await q(`SELECT l.type, l.user_out, (SELECT u.handle FROM mench.users u WHERE u.id = l.user_out) AS handle ${HAD} ORDER BY l.id`, [me.id, [k.kept, k.forTeam]])).filter(l => l.handle), last = rows[rows.length - 1];
    if (!last) return '';
    if (N(last.type) === k.forTeam) return '+@' + last.handle;
    const to = rows.filter(l => N(l.type) === k.kept), names = to.filter(l => N(l.user_out) !== k.only && N(l.user_out) !== N(me.id)).map(l => '@' + l.handle);
    return names.length ? names.join(' ') + (to.some(l => N(l.user_out) === k.only) ? ' !' : '') : to.some(l => N(l.user_out) === N(me.id)) ? 'me' : '';
  }

  /** Chosen in the menu of a new note. One of their teams only, or one an administrator may write for. */
  async function choose(site, me, said) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const to = String(said || '').trim(), k = await kinds(), want = [];      // want: the links that say it, [their kind, to whom]
    if (!k.kept || !k.forTeam) return { ok: true, chains: 0 };      // a ledger that does not hold the menu yet: nothing is kept
    if (to === 'me') want.push([k.kept, N(me.id)]);
    else if (/^(\+@[A-Za-z0-9_]{1,80}|@[A-Za-z0-9_]{1,80}( @[A-Za-z0-9_]{1,80}){0,19}( !)?)$/.test(to)) {
      const p = await teams.now(), opens = (await teams.of(me)).opens;
      for (const h of to.match(/[A-Za-z0-9_]+/g)) {
        const u = teams.find(p, h); if (!u || !(isAdmin(me) || opens.has(u.id))) throw new Say(Sx('SayIsNotOneOfYourTeams0nbz', "@{} is not one of your teams", h));
        if (!want.some(x => x[1] === N(u.id))) want.push([to[0] === '+' ? k.forTeam : k.kept, N(u.id)]); }
      if (to.endsWith('!') && k.only) want.push([k.kept, k.only]);
    } else if (to && to !== 'public') throw new Say(Sx('SayChooseEveryoneYourselfOrOneOfYourTeams9hhf', "Choose everyone, yourself or one of your teams"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    const add = (kind, c) => run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_voids => $6) AS id`, [N(site.id), N(me.id), kind, c.from ?? null, c.to ?? null, c.voids ?? null]);
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const had = await run(`SELECT l.id, l.type, l.user_out ${HAD} ORDER BY l.id`, [me.id, [k.kept, k.forTeam]]);
      const stands = had.length === want.length && had.every((l, i) => N(l.type) === want[i][0] && N(l.user_out) === want[i][1]);
      if (!stands) { for (const l of had) await add(VOID, { voids: N(l.id) }); for (const [type, to] of want) await add(type, { from: N(me.id), to }); }
      await client.query('COMMIT');
      return { ok: true, chains: stands ? 0 : had.length + want.length };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return { who, choose };
};
