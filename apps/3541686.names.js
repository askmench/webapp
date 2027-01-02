// @ts-check
// App 3541686 on mench.com: Messages (@Messages). The names that are offered while somebody writes. What Mench is, in full: https://mench.com/about
'use strict';
/* An @ in the box of a conversation finds whoever and whatever has a name on Mench, and most of the time one of the member's own is meant. So these stand before the rest:

     just      whoever has the very handle that was typed
     theirs    the people they share a project with, and their projects, where the handle or the name begins so, or a word in it
     homes     the homes they may pick from, by their nicknames (apps/3900242.homes.js). Where a number is typed they come before the people, since hardly anybody's name has one. The handle of a home says nothing, so its row says what it is called and
               where it is (`home`), and its nickname is what is written (3541686.page.names.js)
     others    what Mench finds by such a name (publish.js, suggest): two of the list are theirs where it is full. Last come the homes that are found by their address alone

   Homes that are still being read hold no name up, and the next letter finds them. */
const N = Number, MOST = require('../numbers')({ names: 'NamesSuggestedWhileTyping', others: 'NamesOfOthersKeptAfterAnAt' }), SOON = 400, LATE = 2500;      // how long names that were found wait for the homes, in milliseconds, and how long nothing but homes is waited for
/** @typedef {{ sign: string, name: string, title: string, cover: string, home?: string }} Row */
/** @typedef {{ id: number, handle: string, name: string, cover?: string }} Own */

/* ---------- pure ---------- */
const words = (/** @type {any} */ v) => String(v ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], flat = (/** @type {any} */ v) => words(v).join('');
/** How well one fits what is typed: 3 it is called just that, 2 it begins so, 1 a word in it does, and 0 @param {{ handle: string, name: string }} x @param {string} typed */
function fit(x, typed) { const want = flat(typed), h = flat(x.handle), all = words(x.name), n = all.join(''); return !want ? 0 : h === want || n === want ? 3 : h.startsWith(want) || n.startsWith(want) ? 2 : all.some((w, i) => all.slice(i).join('').startsWith(want)) ? 1 : 0; }
/** Those of these that fit, the best first @param {Own[]} list @param {string} typed @returns {Own[]} */
const fitting = (list, typed) => list.map((x, i) => ({ x, i, n: fit(x, typed) })).filter(x => x.n).sort((a, b) => b.n - a.n || a.i - b.i).map(x => x.x);
/** All of them as one list @param {{ names: Row[], own: Own[], homes: { by: any[], more: any[] }, typed: string, most: number }} of @returns {Row[]} */
function oneList({ names, own, homes, typed, most }) {
  const low = (/** @type {any} */ v) => String(v || '').trim().toLowerCase(), home = (/** @type {any} */ x) => ({ sign: '@', name: x.h, title: x.t, cover: '', home: [x.parent, x.city].filter(Boolean).join(' · ') }), seen = new Set(), just = names.filter(x => low(x.name) === low(typed).replace(/^@/, ''));
  const mine = own.map(u => ({ sign: '@', name: u.handle, title: u.name, cover: u.cover || '' })).filter(x => !just.some(j => low(j.name) === low(x.name))), at = homes.by.map(home), [a, b] = /\p{N}/u.test(typed) ? [at, mine] : [mine, at];
  const others = names.filter(x => !just.includes(x) && !mine.some(m => low(m.name) === low(x.name))), room = most - just.length - Math.min(MOST.others, others.length), first = a.slice(0, Math.max(Math.ceil(most / 2), room - b.length)), then = b.slice(0, Math.max(0, room - first.length));
  return [...just, ...first, ...then, ...others, ...a.slice(first.length), ...b.slice(then.length), ...homes.more.map(home)].filter(x => !seen.has(low(x.name)) && seen.add(low(x.name))).slice(0, most);
}

/* homes  3900242.homes.js     people(me), projects(me)  whom they share a project with, and the projects they are in (apps/5699954.named.js): [Own]     away(me)  whom they muted or blocked, or who did so with them: a Set of numbers */
module.exports = (/** @type {{ homes: any, people: (me: any) => Promise<Own[]>, projects: (me: any) => Promise<Own[]>, away?: (me: any) => Promise<Set<number>> }} */ { homes, people, projects, away = async () => new Set() }) =>
  /** The names that were found for what a member types, and before them their own @param {any} me @param {Row[]} names @param {string} typed @returns {Promise<Row[]>} */
  async (me, names, typed) => {
    if (!me || !me.id || me.viaKey || me.viaLoop || !flat(typed)) return names;
    const [folk, places, gone] = await Promise.all([people(me).catch(() => []), projects(me).catch(() => []), away(me).catch(() => new Set())]), own = fitting([...folk.filter(u => N(u.id) !== N(me.id) && !gone.has(N(u.id))), ...places], typed);
    /** @type {any} */ let timer; const late = new Promise(done => { timer = setTimeout(done, names.length || own.length ? SOON : LATE, null); }), found = await Promise.race([homes.named(me, typed, MOST.names), late]).catch(() => null); clearTimeout(timer);
    return oneList({ names, own, homes: found || { by: [], more: [] }, typed: String(typed), most: MOST.names });
  };
Object.assign(module.exports, { fit, fitting, oneList });
