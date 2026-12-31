'use strict';
// App 44403 on mench.com: New (@New), the window an intent, a reply and a change to an intent are written in.
/* Who read the last new intent, kept for the next one. Until that day one browser kept it, so on another device every intent
   started Public.

   On Mench it is what @NextIntentReaders says of the member (listed.js), a private value: whom it names, each by its number.
     @1               themselves: Just me
     @2 @3            spaces: the intent is kept to them. And @OnlyThisSpace beside them, where it goes no further than those
     +@2              a space: everyone reads the intent, and it belongs to the space; to several, a link each
     nothing          Public, as every intent starts for a member who has chosen nothing
   Choosing again writes it anew in the place of what stood. A reply and a change to an intent are never given it: a reply
   starts with the readers of the intent it answers (readers.js).

   The page writes it in a few words: 'me', '@Space' (kept to it), '@Space @Other' (to both), '@Space !' (no further than it),
   '+@Space' (public, for it), '+@Space +@Other' (for both), '' (Public).

   What Mench is, in full: https://mench.com/about */
const mench = require('../interactions'); const { may } = require('../rights');
const together = require('../together');
const spaces = require('../spaces');                          // which spaces a member opens
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids');

const KEPT = 'NextIntentReaders', ONLY = 'OnlyThisTeam', N = Number;
module.exports = ({ q, pool, idsOf, REMOVAL, Say, Refuse }) => {
  const known = async () => { const at = await idsOf(q, [KEPT, ONLY]); return { kept: N(at[KEPT.toLowerCase()]) || 0, only: N(at[ONLY.toLowerCase()]) || 0 }; };
  const had = (run, k, me) => mench.links(run, { entity_type: INCLUDE, entity_in: k.kept, alone: true, entity_out: me.id }, 'l.id, l.value', 'l.id');

  /** What this member's next new intent starts with, as the page writes it */
  async function who(me) {
    const k = await known(); if (!me || !k.kept) return '';
    const last = (await had(q, k, me)).pop(), said = String((last && last.value) || ''), ids = [...said.matchAll(/@(\d+)/g)].map(m => N(m[1])); if (!ids.length) return '';
    const at = new Map((await mench.entities(q, { id: ids }, 'id, handle')).map(u => [N(u.id), u.handle])), names = ids.filter(id => at.has(id) && id !== k.only && id !== N(me.id)).map(id => '@' + at.get(id));
    if (said.startsWith('+')) return names.map(n => '+' + n).join(' ');
    return names.length ? names.join(' ') + (ids.includes(k.only) ? ' !' : '') : ids.includes(N(me.id)) ? 'me' : '';
  }

  /** Chosen in the menu of a new intent. One of their spaces only, or any for whoever runs them all. */
  async function choose(site, me, said) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const to = String(said || '').trim(), k = await known(), want = [];      // want: whom it names
    if (!k.kept) return { ok: true, interactions: 0 };             // a Mench that does not hold its entity yet: nothing is kept
    if (to === 'me') want.push(N(me.id));
    else if (/^(\+@[A-Za-z0-9_]{1,80}( \+@[A-Za-z0-9_]{1,80}){0,19}|@[A-Za-z0-9_]{1,80}( @[A-Za-z0-9_]{1,80}){0,19}( !)?)$/.test(to)) {
      const p = await spaces.now(), opens = (await spaces.of(me)).opens;
      for (const h of to.match(/[A-Za-z0-9_]+/g)) {
        const u = spaces.find(p, h); if (!u || !(may(me, 'MayRunEverySpace') || opens.has(u.id))) throw new Say(Sx('SayIsNotOneOfYourSpaces17nj', "@{} is not one of your {spaces}", h));
        if (!want.includes(N(u.id))) want.push(N(u.id)); }
      if (to.endsWith('!') && k.only) want.push(k.only);
    } else if (to && to !== 'public') throw new Say(Sx('SayChooseEveryoneYourselfOrOneOfYourSpaces4ppu', "Choose everyone, yourself or one of your {spaces}"));
    const value = want.map(id => (to.startsWith('+') ? '+@' : '@') + id).join(' ');
    return together(pool, async run => {
      const was = await had(run, k, me), last = was.pop(); if (last ? !was.length && String(last.value || '') === value : !value) return { ok: true, interactions: 0 };
      await mench.takeBack(run, site.id, me.id, [...was, ...(value ? [] : [last])].map(l => l.id));
      if (value) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: k.kept, entity_out: me.id, value, replaces: last && last.id });
      return { ok: true, interactions: was.length + 1 };
    });
  }
  return { who, choose };
};
