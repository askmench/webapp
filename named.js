// @ts-check
// https://mench.com/@42189 Link Types
// What a link says by naming an entity, in place of a word. What Mench is, in full: https://mench.com/about
'use strict';
/* A link's value that tells one thing from another (who runs a space, who paid for an answer, what became of a message) is no word typed in the code. It names an entity by its
   number, "@123", with the rest after a space, "@123 4390112". So the entity says what is meant, in any language and under any name, and lists every link that says it. The code
   finds it by the handle it was born with.

     const ROLE = require('./named')({ admin: 'TeamRolesAdministrator', member: 'TeamRolesMember' });
     ROLE.admin                       '@123': what a link says. Read it where it is needed, never once as a file is loaded
     ROLE.say('admin', 7, 'x')        '@123 7 x': the same with the rest after it
     ROLE.of(value)                   which of them a value begins with, 'admin', or '': by its number, or by the handle it goes by today, as a text for a reader has it
     ROLE.rest(value)                 what stands after it
     ROLE.all('admin', …)             the values that say one of these, to ask with: value = ANY($2)
     ROLE.is('l.value', 'admin', …)   as SQL: a value that is one of these, and nothing more
     ROLE.at('l.value', 'admin', …)   as SQL: a value that begins with one of these, whatever comes after
     ROLE.id('admin')                 the number alone; ROLE.handle('admin') and ROLE.name('admin') what it is called today
     ROLE.same('c.value', 'o.value')  as SQL: two values that say the same one of these
     named.marks(value)               whether a value begins with one the site itself writes in a text, named({ … }, { marks: true }): such a line is no words of its writer

   What Mench's history says is read with `was`, { admin: 'admin' }: the word the same was said by before it had an entity. An interaction is never changed, so whoever asks
   mench.interactions what stood there at the time hands it on: named({ … }, { was: { … } }).

   They stand under @WhatLinksSay, which is one of @ContextEnds: naming one brings no context to an AI model. A new one is laid in tray.js. */
const born = require('./born'), mench = require('./interactions'), { made } = require('./memory');
const N = Number, low = (/** @type {string} */ h) => String(h).replace(/^@/, '').toLowerCase();
/** @type {Map<string, string>} */ const asked = new Map();        // every one the code asks for, by the handle it was born with
/** @type {Set<string>} */ const inTexts = new Set();             // and those of them the site writes in a text by itself
/** @type {Map<string, { id: number, handle: string, name: string }>} */ let held = new Map();
const TEST = /\.test\.js$/.test(process.argv[1] || '');
// in a test, which has no database, each has a number of its own, the same each time
const made$ = (/** @type {string} */ h) => { let n = 7; for (const c of low(h)) n = (n * 31 + c.charCodeAt(0)) % 99999989; return 900000000 + n; };
const idOf = (/** @type {string} */ h) => (held.get(low(h)) || { id: TEST ? made$(h) : 0 }).id, of$ = (/** @type {string} */ h) => held.get(low(h)) || { handle: h, name: h }, handleOf = (/** @type {string} */ h) => of$(h).handle;
const lit = (/** @type {string} */ s) => "'" + s.replace(/'/g, "''") + "'";

/** @param {Record<string, string>} which the handle each was born with, by what the code calls it
    @param {{ was?: Record<string, string>, marks?: boolean }} [more] the word each was said by before; and whether the site writes them in texts @returns {any} */
function named(which, { was = {}, marks = false } = {}) {
  const keys = Object.keys(which), out = {}; for (const h of Object.values(which)) { asked.set(low(h), h); if (marks) inTexts.add(low(h)); }
  const some = (/** @type {string[]} */ list) => (list.length ? list : keys), by = (/** @type {string} */ k) => '@' + (idOf(which[k]) || which[k]);      // (one Mench does not hold is said by its handle, never by a number that is nobody's)
  for (const k of keys) Object.defineProperty(out, k, { enumerable: true, get: () => by(k) });
  const words = (/** @type {string} */ k) => [by(k), ...(was[k] === undefined ? [] : [was[k]])];
  return Object.defineProperties(out, Object.getOwnPropertyDescriptors({
    id: (/** @type {string} */ k) => idOf(which[k]),
    say: (/** @type {string} */ k, /** @type {any[]} */ ...rest) => [by(k), ...rest.filter(x => x !== undefined && x !== null && x !== '')].join(' '),
    of: (/** @type {any} */ value) => { const v = String(value ?? ''), m = /^@([0-9A-Za-z_]+)/.exec(v), id = m && /^\d+$/.test(m[1]) ? N(m[1]) : 0;
      return keys.find(k => (id ? idOf(which[k]) === id : m ? low(handleOf(which[k])) === low(m[1]) : was[k] !== undefined && was[k] === v)) || ''; },
    rest: (/** @type {any} */ value) => String(value ?? '').replace(/^@[0-9A-Za-z_]+(?:\s+|$)/, ''),
    handle: (/** @type {string} */ k) => handleOf(which[k]),
    name: (/** @type {string} */ k) => (which[k] ? of$(which[k]).name : ''),
    all: (/** @type {string[]} */ ...list) => some(list).flatMap(words),
    is: (/** @type {string} */ col, /** @type {string[]} */ ...list) => `${col} IN (${some(list).flatMap(words).map(lit).join(', ')})`,
    at: (/** @type {string} */ col, /** @type {string[]} */ ...list) => `split_part(${col}, ' ', 1) IN (${some(list).map(by).map(lit).join(', ')})`,
    same: (/** @type {string} */ a, /** @type {string} */ b, /** @type {string[]} */ ...list) => '(' + some(list).map(k => { const all = words(k).map(lit).join(', '); return `(${a} IN (${all}) AND ${b} IN (${all}))`; }).join(' OR ') + ')',
    keys: () => keys, was,
  }));
}

/** @param {Mench.Query} q */
async function ask(q) {
  const ids = Object.entries(await born.idsOf(q, [...asked.values()])), now = new Map((ids.length ? await mench.entities(q, { id: ids.map(([, id]) => N(id)) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map((/** @type {any} */ u) => [N(u.id), u]));
  return new Map(ids.filter(([, id]) => now.has(N(id))).map(([h, id]) => [h, { id: N(id), handle: now.get(N(id)).handle, name: now.get(N(id)).name }]));
}
/** Read them, or take them as they are kept: asked of the database again only once an interaction changed one of them. @param {Mench.Query} q */
async function look(q) { const got = await made('what links say by an entity, ' + asked.size + ' of them', () => ask(q)); for (const [h, u] of got) held.set(h, u); return state(); }
/** @param {any} value */
const marks = value => { const m = /^@(\d+)(?=\s|$)/.exec(String(value ?? '')); return !!m && [...inTexts].some(h => idOf(h) === N(m[1])); };
/** Whether the code asks for this entity, so that a value typed by hand names it by its number too (apps/31912.js) @param {any} id */
const asks = id => !!N(id) && [...asked.values()].some(h => idOf(h) === N(id));
// how many the code names, how many of them Mench holds, and which it lacks: but for those that wait for somebody's word before they are written (`waits`, tray.js)
const state = () => { const waits = Object.keys(require('./tray').waits || {}).map(low); return { asked: asked.size, held: [...asked.keys()].filter(h => held.has(h)).length, missing: [...asked].filter(([h]) => !held.has(h) && !waits.includes(h)).map(([, h]) => h) }; };
module.exports = Object.assign(named, { look, state, marks, asks, asked, use: (/** @type {Map<string, { id: number, handle: string, name: string }>} */ ids) => { held = ids; } });
