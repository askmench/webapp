// @ts-check
// App 3904406 on mench.com: Loops (@Loops). What a connected app brought in or changed, as a loop is told it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every connected app can set a loop going, by a line of its own in it: "@WhenAnAppBringsSomethingNew", or "@WhenAnAppChangesSomething" for what Mench held of it already. Whoever writes what an app says tells what came of it, once it is written
   (apps/3900164.pmsimport.js, onNews): within seconds where the app calls Mench, and at its next reading where it cannot.

     a first reading   sets nothing off, since everything in it is new. Nor does what is read back after a change that was made here
     one by one        as many of one reading as @ThingsToldToALoopOneByOne, each in a run of its own. Where more came at once they are told together, in one run
     kept to           the kinds of thing, the connections and the homes that the loop names beside it (3904406.happens.js). What comes along with something else (a guest, with their reservation) and what has a word of its own (a reservation that
                       changes) starts a loop that names that kind, and no other; and a change starts none that names nothing it may be of
     who may be told   of an intent whoever may read it, as of any other; of any other thing whoever reads what its connection brings in
     what is told      a line of JSON for each: what it is, what it is called, its address, what it belongs to, and what it says: every fact of what is new, and of what changed the facts that are others now. Of a private value only that there is one */
const mench = require('../interactions'), M = require('./3900164.pmsmodel');
const { INCLUDE } = require('../ids'), TOLD = require('../numbers')({ each: 'ThingsToldToALoopOneByOne', most: 'ThingsToldToALoopAtOnce' }), N = Number, line = (/** @type {any} */ v, /** @type {number} */ most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const ALONG = new Set(['Reservations', 'Guests', 'PhoneBook']), TITLES = [...new Set(Object.values(M.KINDS).flatMap(k => k.title || []))];

/** @typedef {{ id?: number, intent?: number, made: boolean, gone?: boolean, says?: { f: number, a?: number, text?: string }[], of?: number[] }} One
    @typedef {{ conn: number, site?: number, born: string, list: One[], made?: boolean }} News what came of one reading, of one kind */
/** engine: what an import keeps by (ids, valuesHeld); readBy(connection): who reads what it brings in; looked(), hidden(link): whether what a link says is private
    @param {{ q: Mench.Query, engine: any, readBy: (conn: number) => Promise<number[]>, looked?: () => Promise<any>, hidden?: (link: any) => boolean }} x */
module.exports = ({ q, engine, readBy, looked = async () => {}, hidden = () => false }) => {
  /** One telling for each thing, or one of all of them: [{ made, … }] @param {News} e @returns {(News & { made: boolean })[]} */
  const split = e => [true, false].flatMap(made => { const list = e.list.filter(x => !!x.made === made); return !list.length ? [] : list.length > TOLD.each ? [{ ...e, made, list }] : list.map(x => ({ ...e, made, list: [x] })); });
  // what each of them is, in words
  async function rows(/** @type {News & { made: boolean }} */ e) {
    const list = e.list.slice(0, TOLD.most), E = await engine.ids(), spec = M.KINDS[e.born] || {}, objs = list.filter(x => x.id).map(x => N(x.id)), of = [...new Set(list.flatMap(x => x.of || []))], at = TITLES.map(k => N(E.field.get(k))).filter(Boolean), its = list.map(x => N(x.intent)).filter(Boolean); await looked(); const fields = at.filter(f => !hidden({ type: INCLUDE, entity_in: f, value: 'x' }));      // (nobody is called by an email address here)
    const [called, faces, intents, ties] = await Promise.all([objs.length || of.length ? engine.valuesHeld(e.conn, [...objs, ...of], fields) : new Map(),
      mench.entities(q, { id: [...new Set([e.conn, ...objs, ...of, ...list.flatMap(x => (x.says || []).flatMap(s => [s.f, s.a || 0]))])].filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`),
      its.length ? mench.intents(q, { id: its }, 'id, hashtag, body') : [], its.length ? mench.links(q, { intent_in: its, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in, entity_in') : []]);
    const face = new Map(faces.map((/** @type {any} */ u) => [N(u.id), u])), words = new Map(intents.map((/** @type {any} */ p) => [N(p.id), p])), title = (/** @type {number} */ id) => { const its = called.get(id); return (its && fields.map(f => its.get(f)).find(Boolean)) || ''; }, name = (/** @type {number} */ id) => { const u = face.get(id); return !u ? '' : line(title(id) || u.name, 120) + ' (@' + u.handle + ')'; };
    return list.map(x => { const p = words.get(N(x.intent)), u = face.get(N(x.id)), says = /** @type {Record<string, any>} */ ({});
      for (const s of x.says || []) { const key = (face.get(N(s.f)) || {}).name; if (!key) continue; const v = s.a ? (face.get(N(s.a)) || {}).name || '' : hidden({ type: INCLUDE, entity_in: s.f, entity_out: x.id, value: s.text }) ? true : line(s.text, 300); says[key] = says[key] === undefined || v === true ? v : says[key] + ', ' + v; }
      const names = x.intent ? ties.filter((/** @type {any} */ l) => N(l.intent_in) === N(x.intent)).map((/** @type {any} */ l) => N(l.entity_in)) : [N(x.id), ...(x.of || [])];
      return { names, says: JSON.stringify({ kind: spec.one ? spec.one() : e.born, ...(p ? { called: line(String(p.body || '').split('\n')[0], 120), address: '/' + p.hashtag } : u ? { called: line(title(N(x.id)) || u.name, 120), address: '@' + u.handle } : {}), through: name(e.conn), ...((x.of || []).length ? { belongs_to: (x.of || []).map(name).filter(Boolean).slice(0, 20) } : {}), ...(x.gone ? { deleted_there: true } : Object.keys(says).length ? { [e.made ? 'says' : 'says_now']: says } : {}) }) }; });
  }
  /** What a loop is told of it, a row for each, and what decides which loops may be (3904406.happens.js) @param {News & { made: boolean }} e */
  async function thing(e) {
    const E = await engine.ids(), [x] = e.list, kept = { from: e.conn, kind: N(E.kind.get(e.born)) || 0, ...(ALONG.has(e.born) ? { needs: 'kind' } : e.made ? {} : { needs: 'some' }) };
    if (e.list.length === 1 && x.intent && !x.gone) return { intent: N(x.intent), by: e.conn, ...kept };
    const told = await rows(e), left = e.list.length - told.length; return { who: e.conn, for: await readBy(e.conn), ...kept, rows: left > 0 ? [...told, { names: [], says: JSON.stringify({ left_out: left }) }] : told };
  }
  return { split, thing };
};
