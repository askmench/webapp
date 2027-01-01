// @ts-check
// App 5699954 on mench.com: AI Actions (@PMSActions). What an AI model proposed and what became of it, as it stands on Mench.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Everything said of a proposal is a link of its own. Each stands at the answer that carries the proposal, for the connection it goes through (or, of what is to be changed on Mench itself, for the member who asked),
   with the number the proposal has in that answer:

     @PMSActions       what would be done, in words, by way of the intent that tells an AI model what such an action does
     @ActionTool       the tool that does it, where no intent tells of it: one of a server its member connected          "send_mail"
     @ActionAbout      what it is about                                                          "mench-server"
     @ActionWith       what it is done with, a link for each                                     "commit: 3f2a90c", "changes[0].path: server.js"
     @ActionChanges    what would come and go, a link for each part: which one, and its lines       "@PartIsNew server.js", "+ …"
     @ActionHoldsUntil the last day it is of use on, where it has one                            "2027-01-03"
     @ActionStands     what its member said, as that member; then what came of it, as the connection       "@ActionApproved", "@ActionCarriedOut It is live", "@ActionDeclined We do these in February"
                       (the last with the rule that was made of it: 5699954.why.js)

   The model that proposed it wrote all but the last. Nothing is written over: what becomes of a proposal is added to it, so who said yes, when, and what the app answered can be read back for good. They are private values:
   whoever asked reads them on the answer, and no list, search or download does.

   A proposal waits for its member until its time is over (endsAt): the end of the last day it is of use on, and where it has none, so many days after it was made (@DaysAProposalWaits). Nothing is written then: what is over is worked out as
   it is read, so it stands at its answer as before, asks for nobody, and can still be approved by whoever says that they want it all the same.

   What an action is done with is whatever its app takes, one thing inside the other: facts.js says each thing at its end by itself, and puts them together again as they were. */
const mench = require('../interactions'), born = require('../born'), named = require('../named'), together = require('../together'), { facts } = require('../facts'), { made } = require('../memory');
const { LISTED_INTENT: LISTED } = require('../ids');
const N = Number, DAY = 86400000, STANDS = named({ approved: 'ActionApproved', declined: 'ActionDeclined', done: 'ActionCarriedOut', refused: 'ActionNotTaken' }), PART = named({ new: 'PartIsNew', deleted: 'PartIsDeleted', changed: 'PartIsChanged', given: 'PartIsGiven' });
const LISTS = { says: 'PMSActions', tool: 'ActionTool', about: 'ActionAbout', with: 'ActionWith', changes: 'ActionChanges', until: 'ActionHoldsUntil', stands: 'ActionStands' };
/** @typedef {{ what: string, path: string, lines: string[] }} Part */
/** @typedef {{ answer: number, conn: number, n: number, says: string, tells?: number, tool?: string, about?: string, with?: any, changes?: Part[], until?: string }} Proposal */
/** @typedef {{ answer: number, conn: number, n: number, by: number, at: number, says: string, tells: number, tool: string, about: string, with: string[], changes: Part[], until: string, state: string, said: string, rule: number }} Kept */

/* ---------- until when it waits ---------- */
const ALONE = /^(\d{4}-\d\d-\d\d)(?:[T ]\d\d:\d\d\S*)?$/, dayAfter = (/** @type {string} */ day, n = 1) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10), isDay = (/** @type {any} */ v) => ALONE.test(String(v ?? '').trim()) && !isNaN(Date.parse(String(v).trim().slice(0, 10)));
/** The last day a change is of use on: what the model that proposes it says (`until`), else what the change says of itself (`its`), else the last day among what it would be done with that stands there by itself. '' where nothing says one, or one that was over
    already as it was proposed. What is to be done stays to be done after its day (`stays`): a day that comes before those it waits anyhow says nothing. Pure
    @param {{ until?: any, its?: any, with?: any, stays?: boolean }} p @param {string} today @param {number} days */
function lastDay({ until = '', its = '', with: w = {}, stays = false }, today, days) {
  const said = [until, its].find(isDay), all = said ? [said] : facts(w || {}).map((/** @type {string} */ x) => x.slice(x.indexOf(': ') + 2)).filter(isDay), day = all.map((/** @type {any} */ v) => String(v).trim().slice(0, 10)).sort().pop() || '';
  return !day || day < today || (stays && day < dayAfter(today, days)) ? '' : day;
}
/** When a proposal is over, in milliseconds. Pure @param {{ at: number, until?: string }} p @param {number} days how long one waits that has no such day @param {(day: string) => number} startOf when a day begins */
const endsAt = (p, days, startOf) => (p.until ? startOf(dayAfter(p.until)) : p.at + days * DAY);

/* ---------- its links ---------- */
/** The links one proposal is said by, in their order. `at`: the lists, by what they are called above. Pure @param {Record<string, number>} at @param {Proposal} p */
function linksOf(at, p) {
  const link = (/** @type {string} */ list, /** @type {string} */ value, more = {}) => ({ type: LISTED, entity_out: at[list], entity_in: N(p.conn), intent_in: N(p.answer), num: N(p.n), value, ...more });
  return [link('says', p.says, p.tells ? { intent_out: N(p.tells) } : {}), ...(!p.tells && p.tool ? [link('tool', p.tool)] : []), ...(p.about ? [link('about', p.about)] : []), ...(p.until && at.until ? [link('until', p.until)] : []), ...facts(p.with || {}).map(x => link('with', x)),
    ...(p.changes || []).map(c => { const path = String(c.path || '').replace(/\s+/g, ' ').trim(); return link('changes', [PART.keys().includes(c.what) ? PART.say(c.what, path) : path, ...c.lines].join('\n')); })];
}
/** What some of these links say, in the order they were written: the proposals, each with how it stands today. Pure @param {Record<string, number>} at @param {any[]} rows @returns {Kept[]} */
function keptIn(at, rows) {
  const out = /** @type {Map<string, Kept>} */ (new Map()), is = new Map(Object.entries(at).map(([k, id]) => [N(id), k]));
  for (const r of rows) {
    const key = [r.intent_in, r.entity_in, r.num].map(N).join(':'), list = is.get(N(r.entity_out)), value = String(r.value ?? '');
    if (list === 'says') { if (!out.has(key)) out.set(key, { answer: N(r.intent_in), conn: N(r.entity_in), n: N(r.num), by: N(r.creator), at: new Date(r.time).getTime(), says: value, tells: N(r.intent_out) || 0, tool: '', about: '', with: [], changes: [], until: '', state: 'waiting', said: '', rule: 0 }); continue; }
    const p = out.get(key); if (!p) continue;
    if (list === 'tool') p.tool = value; else if (list === 'about') p.about = value; else if (list === 'until') p.until = isDay(value) ? value.slice(0, 10) : ''; else if (list === 'with') p.with.push(value);
    else if (list === 'changes') { const [first, ...lines] = value.split('\n'), what = PART.of(first); p.changes.push({ what: what || 'change', path: what ? PART.rest(first) : first, lines }); }
    else if (list === 'stands') { p.state = STANDS.of(value) || p.state; p.said = STANDS.rest(value); p.rule = N(r.intent_out) || 0; }
  }
  return [...out.values()];
}

/** @param {{ q: Mench.Query, pool: any }} at */
module.exports = ({ q, pool }) => {
  const lists = async () => { const ids = await born.idsOf(q, Object.values(LISTS)), at = /** @type {Record<string, number>} */ ({}); for (const [k, h] of Object.entries(LISTS)) if (ids[h.toLowerCase()]) at[k] = N(ids[h.toLowerCase()]); return at.says && at.stands ? at : null; };
  const read = async (/** @type {any} */ where) => { const at = await lists(); return at ? keptIn(at, await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: Object.values(at), entity_in: mench.SOME, num: mench.SOME, ...where }, 'l.id, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value, l.entity_creator AS creator, c.time', 'l.id')) : []; };
  /** The proposals these answers carry @param {number[]} answers @returns {Promise<Kept[]>} */
  const of = async answers => (answers.length ? (await read({ intent_in: answers })).sort((a, b) => a.answer - b.answer || a.n - b.n) : []);
  /** The answers with a proposal nobody decided yet, on a connection this member made or on their own entity: the newest first. Of those whose time is over it leaves out what it can tell by itself: what has no last day and was made before `since`,
      and what has one before `today` @param {number} member @param {{ since?: number, today?: string }} [from] @param {number} [most] @returns {Promise<number[]>} */
  async function waiting(member, { since = 0, today = '' } = {}, most = 60) {
    const at = await lists(); if (!at) return [];
    const its = (/** @type {string} */ list) => `SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_type = :listed AND s.num = l.num AND s.entity_in = l.entity_in AND s.entity_out = :${list}`;
    const rows = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: at.says, intent_in: mench.SOME, given: { me: member, stands: at.stands, until: at.until || 0, listed: LISTED, since: new Date(since), today }, by: 'l.intent_in',
      if: `EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.id = l.entity_in AND (u.id = :me OR u.entity_creator = :me)) AND NOT EXISTS (${its('stands')}) AND (c.time > :since OR EXISTS (${its('until')} AND s.value >= :today))` }, 'l.intent_in', 'max(l.id) DESC', most);
    return rows.map(r => N(r.intent_in));
  }
  /** What this member declined, whichever AI model proposed it and wherever it did: the newest first, each once @param {number} member @param {number} [most] @returns {Promise<Kept[]>} */
  async function declined(member, most = 300) {
    const at = await lists(); if (!at) return [];
    return made('what member ' + N(member) + ' declined of what AI models proposed', async () => {
      const said = await mench.links(q, { entity_type: LISTED, entity_out: at.stands, entity_creator: N(member), intent_in: mench.SOME, num: mench.SOME, if: STANDS.at('l.value', 'declined') }, 'l.intent_in, l.entity_in, l.num', 'l.id DESC', most), key = (/** @type {any[]} */ ...x) => x.map(N).join(':');
      const all = new Map((said.length ? await read({ intent_in: [...new Set(said.map(r => N(r.intent_in)))] }) : []).map(p => [key(p.answer, p.conn, p.n), p]));
      return [...new Set(said.map(r => key(r.intent_in, r.entity_in, r.num)))].map(k => all.get(k)).filter((/** @type {any} */ p) => p && p.state === 'declined');
    }, { names: () => [at.stands] });
  }
  /** Keeps what a model proposed, as that model @param {number} site @param {number} by @param {Proposal} p */
  async function keep(site, by, p) { const at = await lists(); if (!at) throw new Error('@' + LISTS.stands + ' is not on Mench yet'); return together(pool, run => mench.writeAll(run, site, by, linksOf(at, p))); }
  /** Adds how it stands from now on: said by its member, or by the connection @param {number} site @param {number} by @param {{ answer: number, conn: number, n: number }} p @param {string} state @param {string} [said]
      @param {{ rule?: number, run?: Mench.Query }} [more] rule: what was made of it. run: what it is written together with */
  async function stand(site, by, p, state, said = '', { rule = 0, run } = {}) {
    const at = await lists(); if (!at) throw new Error('@' + LISTS.stands + ' is not on Mench yet');
    const write = (/** @type {Mench.Query} */ put) => mench.write(put, site, by, LISTED, { entity_out: at.stands, entity_in: p.conn, intent_in: p.answer, num: p.n, value: STANDS.say(state, said), ...(rule ? { intent_out: rule } : {}) }); return run ? write(run) : together(pool, write);
  }

  return { of, waiting, declined, keep, stand };
};
Object.assign(module.exports, { LISTS, STANDS, PART, linksOf, keptIn, lastDay, endsAt, isDay, dayAfter });
