// @ts-check
// App 3541686 on mench.com: Messages (@Messages). The views of the list, each an intent, and a tab beside what is pending, done and snoozed. What Mench is, in full: https://mench.com/about
'use strict';
/* A view is an intent that references @MessagesViews. Its first line is its name, which its tab says. Each line that begins with a filter says what is chosen there, both by the entity it is, and what it may be
   for stands between them in plain words:

     Canada, unread

     What I answer first in the morning.

     @MessagesViews
     @MessagesStatus @MessagesPending                     how a conversation stands: pending
     @Projects @SuperhostCanada                           the project
     @MessagesByPerson @Ana @Bo                           the chat of these two with whoever reads it; with one of them alone, every conversation they are in
     @MessagesChannels @Airbnb                            of a list of entities somebody placed among the filters, one that a conversation names
     @MessagesShow @MessagesShowUnread                    only what is unread
     @MessagesDates @MessagesBetweenDates 2026-12-01..    from that day on (@MessagesDates 7: the last seven days)
     @MessagesByProperty                                  a filter with nothing after it: about no property
     @MessagesByWords refund                              words that somebody wrote there, or that it is called by
     ;@Shervin                                            who it is for

   So it is opened, changed, found and named as any intent is: the page of a project it shows the conversations of leads to it, and an AI model that is asked about #it reads what it is. The window in Messages
   writes one and changes it (3541686.page.views.js), and so does whoever writes such an intent by hand.

   Whose tab it is, who can read it says. Kept to its writer it is theirs alone. Kept to a space, by somebody who runs that space, it is a tab of everybody in its group. An intent anybody can read is a tab of its
   writer only, so nobody puts one in the Messages of others.

   What a view was made of may be gone since, or may never have been there for whoever reads it: a connection taken away, a space they are in no more. Such a view is `gone` and shows nothing, rather than more
   than it was made to show. */
const mench = require('../interactions'), named = require('../named'), spaces = require('../spaces'), { births } = require('./7748583'), { MENTION, INCLUDES_ANY } = require('../ids');
const Sx = require('../say');
const { cleaned } = /** @type {any} */ (require('./3541686.find'));
const MAY = require('../numbers')({ views: 'ViewsOfMessages', name: 'CharactersInTheNameOfAView' });
const N = Number, low = (/** @type {any} */ h) => String(h ?? '').replace(/^@/, '').toLowerCase(), HELD = '\u2060';      // (HELD: after a sign that is only that sign, and names nobody)
// each filter by the entity it is called by in Messages, and the choices of those that have choices of their own (3541686.menus.js): what says one, and which one a value says
const some = (/** @type {string} */ menu, but = '') => { const of = Object.entries(births(menu)).filter(([k]) => k && k !== but), is = named(Object.fromEntries(of.map(([k, h]) => ['=' + k, h]))); return { has: (/** @type {string} */ k) => is.keys().includes('=' + k), say: (/** @type {string} */ k) => is['=' + k], of: (/** @type {any} */ v) => is.of(v).slice(1) }; };
const FILTER = named(Object.fromEntries(Object.entries(births('MessagesFilters')).filter(([k]) => k !== '_')));
const CHOICE = /** @type {Record<string, any>} */ ({ state: some('MessagesStatus'), source: some('MessagesWith', 'requests'), mark: some('MessagesShow'), date: some('MessagesDates'), group: some('MessagesGroupBy') });
const DAY = '(?:\\d{4}-\\d\\d-\\d\\d)?', BETWEEN = new RegExp('^(' + DAY + ')\\.\\.(' + DAY + ')$');

/** @typedef {Record<string, string>} Chosen what the list is narrowed to, as it is asked for it: { state, space, source, who, listing, kind, mark, assignee, date, from, to, group, words }, and `by` for the lists of entities among the filters */
/** @typedef {Record<string, [number, string][] | null>} There what there is to choose from: { space: [[its number, its handle], …], source, who, listing, kind, assignee, and each list of entities by its number }. null: not known just now */

/** The lines that say these choices, or { lost: the filter whose choice is not there } @param {Chosen} w a list of entities by its number @param {There} has @returns {string[] | { lost: string }} */
function written(w, has) {
  const lines = [], at = (/** @type {string} */ k, /** @type {string} */ h) => (has[k] || []).find(([, x]) => low(x) === low(h));
  for (const k of [...FILTER.keys(), ...Object.keys(w).filter(x => /^\d+$/.test(x))]) {
    const v = String(w[k] || '').replace(/^@/, ''), own = CHOICE[k], bare = k === 'source' && v[0] === '~' ? v.slice(1) : v, says = (/** @type {any[]} */ ...x) => lines.push([/^\d+$/.test(k) ? '@' + k : FILTER[k], ...x].join(' ')); if (!v) continue;
    if (k === 'words') { const t = cleaned(v); if (t) says(t.replace(/[@#]/g, '$&' + HELD)); }
    else if (own && own.has(bare) && (k !== 'source' || v[0] === '~')) says(own.say(bare), ...(k === 'date' && bare === 'between' ? [(w.from || '') + '..' + (w.to || '')] : []));
    else if (k === 'date' && /^\d{1,4}$/.test(v)) says(v);                                         // the last so many days
    else if (k === 'listing' && v === 'none') says();                                              // about no property: the filter, and nothing chosen there
    else { const all = (k === 'who' ? v.split('+') : [v]).map(h => at(k, h)); if (!all.every(Boolean)) return { lost: k }; says(...all.map(x => '@' + /** @type {any} */ (x)[0])); }
  }
  return lines;
}
/** What these lines say: { w, gone } @param {[number, string][]} lines each filter by its number, and what follows it @param {There} has @returns {{ w: Chosen, gone: boolean }} */
function read(lines, has) {
  const w = /** @type {Chosen} */ ({}), by = []; let gone = false;
  for (const [id, value] of lines) {
    const k = FILTER.of('@' + id) || (has[id] ? String(id) : ''), [said = '', more = ''] = value.split(' '), own = CHOICE[k], key = own ? own.of(said) : ''; if (!k) continue; if (k === 'words') { const t = cleaned(value); if (t) w.words = t; continue; }
    if (key) { w[k] = (k === 'source' ? '~' : '') + key; const m = key === 'between' && k === 'date' && BETWEEN.exec(more); if (m) Object.assign(w, { from: m[1], to: m[2] }); continue; }
    if (k === 'date' && /^\d{1,4}$/.test(said)) { w.date = said; continue; } if (k === 'listing' && !said) { w.listing = 'none'; continue; }
    const all = value.split(' ').filter(Boolean).map(x => (has[k] || []).find(([n]) => '@' + n === x)), is = !all.length ? '' : all.every(Boolean) ? all.map(x => (k === 'who' ? '@' : '') + /** @type {any} */ (x)[1]).join('+') : '-'; if (!is) continue;
    if (is === '-' && has[k]) gone = true; if (/^\d+$/.test(k)) by.push(k + ':' + is); else w[k] = is;
  }
  if (by.length) w.by = by.join(); return { w, gone };
}
/** An intent taken apart: { name, words: what it says of itself in plain words, lines } @param {any} body */
function parted(body) {
  const [name = '', ...rest] = String(body || '').split('\n'), ref = /^@(\d+)(?:\s+(.*))?$/, plain = [], lines = /** @type {[number, string][]} */ ([]);
  for (const line of rest) { const m = ref.exec(line.trim()); if (m) lines.push([N(m[1]), String(m[2] || '').trim()]); else if (!/^\s*[^\w\s]{0,2}[@#]\d+/.test(line)) plain.push(line); }
  return { name: name.replaceAll(HELD, '').trim(), words: plain.join('\n').trim(), lines };
}
/** whether one of these views is narrowed by a filter, so that what it has to choose from has to be read @param {{ lines: [number, string][] }[]} views @param {string} k */
const asks = (views, k) => views.some(v => v.lines.some(([id]) => FILTER.of('@' + id) === k));

/** The views that reference one list, each an intent: those of Messages, and those of every other app (apps/3898679.views.js). `reads`: the words of a query for the intents a member may open; `remove`: an intent of theirs taken away (apps/31912.js);
 *  `list`: the handle the list was born with; `most`: how many a member may have @param {{ q: Mench.Query, pool: any, pub: any, idsOf: any, Say: any, reads: (me: any) => string, remove: any, list: string, most: () => number }} at */
const kept = ({ q, pool, pub, idsOf, Say, reads, remove, list, most }) => {
  const field = async () => (idsOf ? N((await idsOf(q, [list]))[list.toLowerCase()]) || 0 : 0);
  /** The spaces a member runs, by a place of their own in them or in one above @param {any} me @returns {Promise<number[]>} */
  const runs = async me => { const how = await spaces.of(me); return [...how.runs].filter(id => !how.boss || how.in.has(id) || spaces.above(spaces.held(), id).some((/** @type {any} */ up) => how.in.get(up) === 'admin')); };
  /** The views that are tabs of a member, in the order they were made: [{ id, tag, mine, space: { handle, name } of the space it is a tab of, or null, name, words, lines }] @param {any} me @returns {Promise<any[]>} */
  async function of(me) {
    const id = me ? await field() : 0; if (!id) return []; const p = await spaces.now(), places = spaces.groups(p, me.id);
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: id, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, if: `(p.entity_creator = :me OR EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ${INCLUDES_ANY} AND o.entity_in = ANY(:places::bigint[]) AND ${reads(me)}))`, given: { me: me.id, places } },
      `DISTINCT p.id, p.hashtag, p.entity_creator AS creator, p.body, ARRAY(SELECT o.entity_in FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ${INCLUDES_ANY}) AS "to"`, 'p.id');
    return rows.map(r => { const by = N(r.creator), to = r.to.map(N).map((/** @type {number} */ x) => p.byId.get(x)).find(Boolean), mine = by === me.id; return { id: N(r.id), tag: r.hashtag, mine, space: to ? { handle: to.handle, name: to.name } : null, ...parted(r.body), theirs: mine || (!!to && spaces.runners(p, to.id).has(by)) }; }).filter(v => v.theirs).map(({ theirs, ...v }) => v);
  }
  /** One made (`no` is 0) or changed: { name, lines, share: the handle of the space it is a tab of, words: what it says of itself besides; left out, that stays }. Gives { ok, view: its number, tag }
   *  @param {any} site @param {any} me @param {number} no @param {{ name: string, lines: string[], share: string, words?: string }} says */
  async function keep(site, me, no, { name, lines, share, words }) {
    const id = await field(); if (!id) throw new Say(Sx('SayThisIsBeingPreparedTryAgainInAMinute0fki', "This is being prepared. Try again in a minute"));
    const all = (await of(me)).filter(v => v.mine), was = no ? all.find(v => v.id === no) : null, to = share ? spaces.find(await spaces.now(), share) : null;
    if (no && !was) throw new Say(Sx('SayThatViewIsNotThereAnyMore', "That view is not there any more"));
    if (!no && all.length >= most()) throw new Say(Sx('SayYouHaveViewsAsManyAsThereCanBeRemoveOneFirst23de', "You have {} views, as many as there can be. Remove one first", all.length));
    if (share && (!to || !(await runs(me)).includes(N(to.id)))) throw new Say(Sx('SayOnlyWhoeverRunsASpaceMakesAViewATabOfEverybo5gkr', "Only whoever runs {a space} makes a view a tab of everybody in it"));
    const title = name.replace(/[@#]/g, '$&' + HELD), own = words === undefined ? (was && was.words) || '' : words, text = [title, '', ...(own ? [own, ''] : []), '@' + id, ...lines, ';@' + (to ? to.id : me.id)].join('\n');
    const done = await pub.publish(pool, q, { site, me, text, edit: no || undefined, language: 'en' }); return { ok: true, view: N(done.id) || no, tag: done.hashtag };
  }
  /** One taken away @param {any} site @param {any} me @param {number} no */
  async function take(site, me, no) {
    const v = (await of(me)).find(x => x.id === no && x.mine); if (!v || !remove) throw new Say(Sx('SayThatViewIsNotThereAnyMore', "That view is not there any more"));
    await remove(site, me, v); return { ok: true };
  }
  return { of, keep, take, runs };
};
/** The views of Messages @param {any} at as for kept */
module.exports = at => kept({ ...at, list: 'MessagesViews', most: () => MAY.views });
Object.assign(module.exports, { read, written, parted, asks, kept, MAY });
