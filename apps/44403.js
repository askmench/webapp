'use strict';
// App 44403 on mench.com: New (@New), the window an intent, a reply and a change to an intent are written in.
/* Who read the last new intent, kept for the next one. Until that day one browser kept it, so on another device every intent
   started Public.

   On the ledger it is one hidden link from the member, whose kind is the entry of the menu it was chosen in:
     @NewWho          to themselves: Just me. To a space: the intent is kept to it; to several, a link each. And to
                          @OnlyThisSpace beside them, where it goes no further than those spaces
     @NewForProject      to a space: everyone reads the intent, and it belongs to the space; to several, a link each
     no link              Public, as every intent starts for a member who has chosen nothing
   Choosing again takes the link back and writes the new one. A reply and a change to an intent are never given it: a reply
   starts with the readers of the intent it answers (readers.js).

   The page writes it in a few words: 'me', '@Space' (kept to it), '@Space @Other' (to both), '@Space !' (no further than it),
   '+@Space' (public, for it), '+@Space +@Other' (for both), '' (Public).

   What Mench is, in full: https://mench.com/about */
const together = require('../together');
const spaces = require('../spaces');                          // which spaces a member opens
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger

const KEPT = 'NewNoteWho', FOR = 'NewNoteForTeam', ONLY = 'OnlyThisTeam', N = Number;
module.exports = ({ q, pool, idsOf, isAdmin, VOID, Say, Refuse }) => {
  const kinds = async () => { const at = await idsOf(q, [KEPT, FOR, ONLY]); return { kept: N(at[KEPT.toLowerCase()]) || 0, forSpace: N(at[FOR.toLowerCase()]) || 0, only: N(at[ONLY.toLowerCase()]) || 0 }; };
  const HAD = `FROM mench.links l WHERE l.entity_in = $1 AND l.type = ANY($2::bigint[]) AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL`;

  /** What this member's next new intent starts with, as the page writes it */
  async function who(me) {
    const k = await kinds(); if (!me || !k.kept) return '';
    const rows = (await q(`SELECT l.type, l.entity_out, (SELECT u.handle FROM mench.entities u WHERE u.id = l.entity_out) AS handle ${HAD} ORDER BY l.id`, [me.id, [k.kept, k.forSpace]])).filter(l => l.handle), last = rows[rows.length - 1];
    if (!last) return '';
    if (N(last.type) === k.forSpace) return rows.filter(l => N(l.type) === k.forSpace).map(l => '+@' + l.handle).join(' ');
    const to = rows.filter(l => N(l.type) === k.kept), names = to.filter(l => N(l.entity_out) !== k.only && N(l.entity_out) !== N(me.id)).map(l => '@' + l.handle);
    return names.length ? names.join(' ') + (to.some(l => N(l.entity_out) === k.only) ? ' !' : '') : to.some(l => N(l.entity_out) === N(me.id)) ? 'me' : '';
  }

  /** Chosen in the menu of a new intent. One of their spaces only, or one an administrator may write for. */
  async function choose(site, me, said) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const to = String(said || '').trim(), k = await kinds(), want = [];      // want: the links that say it, [their kind, to whom]
    if (!k.kept || !k.forSpace) return { ok: true, chains: 0 };      // a ledger that does not hold the menu yet: nothing is kept
    if (to === 'me') want.push([k.kept, N(me.id)]);
    else if (/^(\+@[A-Za-z0-9_]{1,80}( \+@[A-Za-z0-9_]{1,80}){0,19}|@[A-Za-z0-9_]{1,80}( @[A-Za-z0-9_]{1,80}){0,19}( !)?)$/.test(to)) {
      const p = await spaces.now(), opens = (await spaces.of(me)).opens;
      for (const h of to.match(/[A-Za-z0-9_]+/g)) {
        const u = spaces.find(p, h); if (!u || !(isAdmin(me) || opens.has(u.id))) throw new Say(Sx('SayIsNotOneOfYourSpaces17nj', "@{} is not one of your {spaces}", h));
        if (!want.some(x => x[1] === N(u.id))) want.push([to[0] === '+' ? k.forSpace : k.kept, N(u.id)]); }
      if (to.endsWith('!') && k.only) want.push([k.kept, k.only]);
    } else if (to && to !== 'public') throw new Say(Sx('SayChooseEveryoneYourselfOrOneOfYourSpaces4ppu', "Choose everyone, yourself or one of your {spaces}"));
    return together(pool, async run => {
      const add = (kind, c) => run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_voids => $6) AS id`, [N(site.id), N(me.id), kind, c.from ?? null, c.to ?? null, c.voids ?? null]);
      const had = await run(`SELECT l.id, l.type, l.entity_out ${HAD} ORDER BY l.id`, [me.id, [k.kept, k.forSpace]]);
      const stands = had.length === want.length && had.every((l, i) => N(l.type) === want[i][0] && N(l.entity_out) === want[i][1]);
      if (!stands) { for (const l of had) await add(VOID, { voids: N(l.id) }); for (const [type, to] of want) await add(type, { from: N(me.id), to }); }
      return { ok: true, chains: stands ? 0 : had.length + want.length };
    });
  }
  return { who, choose };
};
