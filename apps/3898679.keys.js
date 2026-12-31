// @ts-check
// The keys of a keyboard that open something. What Mench is, in full: https://mench.com/about
'use strict';
/* Which they are is said on Mench: what stands under @KeyboardKeys is what a key opens, and the key is what the link that places it there says: "N", or several, "S, Cmd+K". A letter, a digit or a sign by itself is
   heard wherever nothing is being typed; one that is held with another, "Cmd+K", everywhere, with Cmd on a Mac and Ctrl on any other computer, whichever is written. An app opens as its button in the left menu does, or its page is gone to; any other entity opens its
   page. One that is taken off the list, or whose link says no key, is opened by none. What the page does with them: page/begin.js.

     of(q)          [{ keys: ['s', 'cmd+k'], born, handle }], in the order they stand there. A key that two of them say opens the first
     keysIn(value)  the keys a link says */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { INCLUDE } = require('../ids'), { UNDER } = require('../listorder');
const LIST = 'KeyboardKeys', WITH = /^[^\s+]+\s*\+\s*(\S)$/u;
const EDITS = new Set(['a', 'c', 'v', 'x', 'z']);             // with Cmd these select, copy, paste, cut and undo in every field: no page takes them away
/** @param {any} value @returns {string[]} */
const keysIn = value => { const v = String(value ?? '').trim(), all = v === ',' ? [v] : v.split(',').map(x => x.trim());
  return [...new Set(all.map(k => { const m = WITH.exec(k); return m ? (EDITS.has(m[1].toLowerCase()) ? '' : 'cmd+' + m[1].toLowerCase()) : [...k].length === 1 ? k.toLowerCase() : ''; }).filter(Boolean))]; };
/** @param {Mench.Query} q @returns {Promise<{ keys: string[], born: string, handle: string }[]>} */
const of = q => made('what each key opens', async () => {
  const list = Number(await born.idOf(q, LIST).catch(() => 0)) || 0, taken = new Set(), out = []; if (!list) return [];
  for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `u.handle, ${born.BORN('u')} AS born, l.value`, UNDER('l'))) { const keys = keysIn(r.value).filter(k => !taken.has(k) && taken.add(k)); if (keys.length) out.push({ keys, born: String(r.born || ''), handle: r.handle }); }
  return out; });
module.exports = { LIST, of, keysIn };
