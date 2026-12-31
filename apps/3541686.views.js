// @ts-check
// App 3541686 on mench.com: Messages (@Messages). The views a member made for themselves, with the plus beside its tabs. What Mench is, in full: https://mench.com/about
'use strict';
/* A view is a name, and what it narrows the list of conversations to. Each is one link from @MessagesViews to its member, private as whatever they keep for themselves is (5736774.keeps.js).
   Its number is the number of the view, which its address says (/messages?view=3) and which stays as the view is changed. Its value is the name, and below it a line for each choice: which filter,
   and what was chosen there, both by the entity it is (named.js):

     Canada, unread
     @7679874 @7679876              how a conversation stands: pending
     @7780726 @8012345              the space
     @7688358 @7688362              only what is unread
     @7679882 2026-12-01..          from that day on

   What the list is asked for by a handle (a space, a connection, a property, a kind, a team entity) is kept by its number, so a rename changes nothing. What a view was made of may be gone since: a
   connection taken away, a space they are in no more. Such a view is `gone` and shows nothing, rather than more than it was made to show. */
const mench = require('../interactions'), together = require('../together'), named = require('../named'), { births } = require('./7748583'), { UNDER } = require('../listorder'), { INCLUDE } = require('../ids');
const Sx = require('../say');
const MAY = require('../numbers')({ views: 'ViewsOfMessages', name: 'CharactersInTheNameOfAView' });
const N = Number;
// each filter by the entity it is called by in Messages, and the choices of those that have choices of their own (3541686.menus.js): what says one, and which one a value says
const some = (/** @type {string} */ menu, but = '') => { const of = Object.entries(births(menu)).filter(([k]) => k && k !== but), is = named(Object.fromEntries(of.map(([k, h]) => ['=' + k, h]))); return { has: (/** @type {string} */ k) => is.keys().includes('=' + k), say: (/** @type {string} */ k) => is['=' + k], of: (/** @type {any} */ v) => is.of(v).slice(1) }; };
const FILTER = named({ state: 'MessagesStatus', space: 'Workspaces', source: 'MessagesByConnection', listing: 'MessagesByProperty', kind: 'MessagesByKind', mark: 'MessagesShow', assignee: 'MessagesAssignTo', date: 'MessagesDates', group: 'MessagesGroupBy' });
const CHOICE = /** @type {Record<string, any>} */ ({ state: some('MessagesStatus'), source: some('MessagesWith', 'requests'), mark: some('MessagesShow'), date: some('MessagesDates'), group: some('MessagesGroupBy') });
const DAY = '(?:\\d{4}-\\d\\d-\\d\\d)?', BETWEEN = new RegExp('^(' + DAY + ')\\.\\.(' + DAY + ')$');

/** @typedef {Record<string, string>} Chosen what the list is narrowed to, as it is asked for it: { state, space, source, listing, kind, mark, assignee, date, from, to, group } */
/** @typedef {Record<string, [number, string][] | null>} There what there is to choose from: { space: [[its number, its handle], …], source, listing, kind, assignee }. null: not known just now */

/** The value that keeps a view, or { lost: the filter whose choice is not there } @param {string} name @param {Chosen} w @param {There} has @returns {string | { lost: string }} */
function written(name, w, has) {
  const lines = [name];
  for (const k of FILTER.keys()) {
    const v = String(w[k] || '').replace(/^@/, ''), own = CHOICE[k], bare = k === 'source' && v[0] === '~' ? v.slice(1) : v; if (!v) continue;
    if (own && own.has(bare) && (k !== 'source' || v[0] === '~')) lines.push(k === 'date' && bare === 'between' ? FILTER.say(k, own.say(bare), (w.from || '') + '..' + (w.to || '')) : FILTER.say(k, own.say(bare)));
    else if (k === 'date' && /^\d{1,4}$/.test(v)) lines.push(FILTER.say(k, v));                      // the last so many days
    else if (k === 'listing' && v === 'none') lines.push(FILTER[k]);                                  // about no property: the filter, and nothing chosen there
    else { const one = (has[k] || []).find(([, h]) => String(h).toLowerCase() === v.toLowerCase()); if (!one) return { lost: k }; lines.push(FILTER.say(k, '@' + one[0])); }
  }
  return lines.join('\n');
}
/** What a view says: { name, w, gone } @param {any} value @param {There} has @returns {{ name: string, w: Chosen, gone: boolean }} */
function read(value, has) {
  const [name, ...lines] = String(value || '').split('\n'), w = /** @type {Chosen} */ ({}); let gone = false;
  for (const line of lines) {
    const k = FILTER.of(line), [said = '', more = ''] = FILTER.rest(line).split(' '), own = CHOICE[k], key = own ? own.of(said) : ''; if (!k) continue;
    if (key) { w[k] = (k === 'source' ? '~' : '') + key; const m = key === 'between' && k === 'date' && BETWEEN.exec(more); if (m) Object.assign(w, { from: m[1], to: m[2] }); }
    else if (k === 'date' && /^\d{1,4}$/.test(said)) w.date = said;
    else if (k === 'listing' && !said) w.listing = 'none';
    else { const one = (has[k] || []).find(([id]) => '@' + id === said); if (one) w[k] = one[1]; else { w[k] = '-'; if (has[k]) gone = true; } }
  }
  return { name, w, gone };
}
/** whether one of these views is narrowed by a filter, so that what it has to choose from has to be read @param {{ value: string }[]} views @param {string} k */
const asks = (views, k) => views.some(v => v.value.split('\n').slice(1).some(line => FILTER.of(line) === k));

/** @param {{ q: Mench.Query, pool: any, idsOf: any, Say: any }} at */
module.exports = ({ q, pool, idsOf, Say }) => {
  const field = async () => (idsOf ? N((await idsOf(q, ['MessagesViews'])).messagesviews) || 0 : 0);
  const rows = (/** @type {Mench.Query} */ run, /** @type {number} */ id, /** @type {any} */ me) => mench.links(run, { entity_in: id, entity_out: me.id, entity_creator: me.id, entity_type: INCLUDE, alone: true }, 'l.id, l.num, l.value', UNDER('l'));
  /** The views of a member as Mench holds them, in the order they were made: [{ no, value }] @param {any} me */
  async function of(me) { const id = me ? await field() : 0; return id ? (await rows(q, id, me)).map(r => ({ no: N(r.num), value: String(r.value || '') })) : []; }
  /** One made (`no` is 0), changed, or taken away (`value` is null). Gives { ok, view: its number } @param {any} site @param {any} me @param {number} no @param {string | null} value */
  async function keep(site, me, no, value) {
    const id = await field(); if (!id) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    return together(pool, async run => {
      const had = await rows(run, id, me), was = no ? had.find(r => N(r.num) === no) : null;
      if (no && !was) throw new Say(Sx('SayThatViewIsNotThereAnyMore', "That view is not there any more"));
      if (value === null) { await mench.takeBack(run, site.id, me.id, N(was.id)); return { ok: true }; }
      if (!was && had.length >= MAY.views) throw new Say(Sx('SayYouHaveViewsAsManyAsThereCanBeRemoveOneFirst23de', "You have {} views, as many as there can be. Remove one first", had.length));
      const view = no || Math.max(0, ...had.map(r => N(r.num))) + 1;
      if (!was || String(was.value) !== value) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: id, entity_out: me.id, num: view, value, replaces: was ? N(was.id) : undefined });
      return { ok: true, view };
    });
  }
  return { of, keep };
};
Object.assign(module.exports, { read, written, asks, MAY });
