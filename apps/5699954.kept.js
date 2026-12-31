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
     @ActionStands     what its member said, as that member; then what came of it, as the connection       "@ActionApproved", "@ActionCarriedOut It is live"

   The model that proposed it wrote all but the last. Nothing is written over: what becomes of a proposal is added to it, so who said yes, when, and what the app answered can be read back for good. They are private values:
   whoever asked reads them on the answer, and no list, search or download does.

   What an action is done with is whatever its app takes, one thing inside the other: facts.js says each thing at its end by itself, and puts them together again as they were. */
const mench = require('../interactions'), born = require('../born'), named = require('../named'), layer = require('./6287.layer'), together = require('../together'), { facts } = require('../facts');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, STANDS = named({ approved: 'ActionApproved', declined: 'ActionDeclined', done: 'ActionCarriedOut', refused: 'ActionNotTaken' }), PART = named({ new: 'PartIsNew', deleted: 'PartIsDeleted', changed: 'PartIsChanged', given: 'PartIsGiven' });
const LISTS = { says: 'PMSActions', tool: 'ActionTool', about: 'ActionAbout', with: 'ActionWith', changes: 'ActionChanges', stands: 'ActionStands' };
/** @typedef {{ what: string, path: string, lines: string[] }} Part */
/** @typedef {{ answer: number, conn: number, n: number, says: string, tells?: number, tool?: string, about?: string, with?: any, changes?: Part[] }} Proposal */
/** @typedef {{ answer: number, conn: number, n: number, by: number, at: number, says: string, tells: number, tool: string, about: string, with: string[], changes: Part[], state: string, said: string }} Kept */

/* ---------- its links ---------- */
/** The links one proposal is said by, in their order. `at`: the lists, by what they are called above. Pure @param {Record<string, number>} at @param {Proposal} p */
function linksOf(at, p) {
  const link = (/** @type {string} */ list, /** @type {string} */ value, more = {}) => ({ type: LISTED, entity_out: at[list], entity_in: N(p.conn), intent_in: N(p.answer), num: N(p.n), value, ...more });
  return [link('says', p.says, p.tells ? { intent_out: N(p.tells) } : {}), ...(!p.tells && p.tool ? [link('tool', p.tool)] : []), ...(p.about ? [link('about', p.about)] : []), ...facts(p.with || {}).map(x => link('with', x)),
    ...(p.changes || []).map(c => { const path = String(c.path || '').replace(/\s+/g, ' ').trim(); return link('changes', [PART.keys().includes(c.what) ? PART.say(c.what, path) : path, ...c.lines].join('\n')); })];
}
/** What some of these links say, in the order they were written: the proposals, each with how it stands today. Pure @param {Record<string, number>} at @param {any[]} rows @returns {Kept[]} */
function keptIn(at, rows) {
  const out = /** @type {Map<string, Kept>} */ (new Map()), is = new Map(Object.entries(at).map(([k, id]) => [N(id), k]));
  for (const r of rows) {
    const key = [r.intent_in, r.entity_in, r.num].map(N).join(':'), list = is.get(N(r.entity_out)), value = String(r.value ?? '');
    if (list === 'says') { if (!out.has(key)) out.set(key, { answer: N(r.intent_in), conn: N(r.entity_in), n: N(r.num), by: N(r.creator), at: new Date(r.time).getTime(), says: value, tells: N(r.intent_out) || 0, tool: '', about: '', with: [], changes: [], state: 'waiting', said: '' }); continue; }
    const p = out.get(key); if (!p) continue;
    if (list === 'tool') p.tool = value; else if (list === 'about') p.about = value; else if (list === 'with') p.with.push(value);
    else if (list === 'changes') { const [first, ...lines] = value.split('\n'), what = PART.of(first); p.changes.push({ what: what || 'change', path: what ? PART.rest(first) : first, lines }); }
    else if (list === 'stands') { p.state = STANDS.of(value) || p.state; p.said = STANDS.rest(value); }
  }
  return [...out.values()];
}

/** @param {{ q: Mench.Query, pool: any }} at */
module.exports = ({ q, pool }) => {
  const lists = async () => { const ids = await born.idsOf(q, Object.values(LISTS)), at = /** @type {Record<string, number>} */ ({}); for (const [k, h] of Object.entries(LISTS)) if (ids[h.toLowerCase()]) at[k] = N(ids[h.toLowerCase()]); return at.says && at.stands ? at : null; };
  const read = async (/** @type {any} */ where) => { const at = await lists(); return at ? keptIn(at, await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: Object.values(at), entity_in: mench.SOME, num: mench.SOME, ...where }, 'l.id, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value, l.entity_creator AS creator, c.time', 'l.id')) : []; };
  /** The proposals these answers carry @param {number[]} answers @returns {Promise<Kept[]>} */
  const of = async answers => (answers.length ? (await read({ intent_in: answers })).sort((a, b) => a.answer - b.answer || a.n - b.n) : []);
  /** The answers with a proposal that waits for this member, on a connection they made or on their own entity: the newest first @param {number} member @param {number} [most] @returns {Promise<number[]>} */
  async function waiting(member, most = 60) {
    const at = await lists(); if (!at) return [];
    const rows = await mench.links(q, { entity_type: LISTED, entity_out: at.says, intent_in: mench.SOME, given: { me: member, stands: at.stands, listed: LISTED }, by: 'l.intent_in',
      if: `EXISTS (SELECT 1 FROM mench.active_entities u WHERE u.id = l.entity_in AND (u.id = :me OR u.entity_creator = :me)) AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = l.intent_in AND s.entity_type = :listed AND s.num = l.num AND s.entity_out = :stands AND s.entity_in = l.entity_in)` }, 'l.intent_in', 'max(l.id) DESC', most);
    return rows.map(r => N(r.intent_in));
  }
  /** Keeps what a model proposed, as that model @param {number} site @param {number} by @param {Proposal} p */
  async function keep(site, by, p) { const at = await lists(); if (!at) throw new Error('@' + LISTS.stands + ' is not on Mench yet'); return together(pool, run => mench.writeAll(run, site, by, linksOf(at, p))); }
  /** Adds how it stands from now on: said by its member, or by the connection @param {number} site @param {number} by @param {{ answer: number, conn: number, n: number }} p @param {string} state @param {string} [said] */
  async function stand(site, by, p, state, said = '') { const at = await lists(); if (!at) throw new Error('@' + LISTS.stands + ' is not on Mench yet'); return together(pool, run => mench.write(run, site, by, LISTED, { entity_out: at.stands, entity_in: p.conn, intent_in: p.answer, num: p.n, value: STANDS.say(state, said) })); }

  /** The ones that stand as one text each, as they were first kept, said link by link at the moments they were made and decided. `tells`: the intent that tells of an action, by whose it is and what the code calls it
   *  @param {(conn: number, act: string) => Promise<number>} tells @returns {Promise<number>} how many */
  async function settle(tells) {
    const at = await lists(); let n = 0; if (!at) return 0; const STATE = { 2: 'done', 3: 'refused', 4: 'declined' };
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: at.says, entity_type: INCLUDE, entity_out: mench.SOME, value: { like: '{%' }, alone: true }, 'l.id, l.entity_out AS conn, l.entity_creator AS creator, l.value, c.entity_domain AS site', 'l.id')) {
      /** @type {any} */ let j = null; try { j = JSON.parse(l.value); } catch (e) { continue; } if (!j || !j.intent || !j.says) continue;
      const p = { answer: N(j.intent), conn: N(l.conn), n: N(j.i) || 1, says: String(j.says), about: String(j.on || ''), with: j.with || {}, tells: await tells(N(l.conn), String(j.act || '')), tool: String(j.act || ''), changes: (Array.isArray(j.shows) ? j.shows : []).map((/** @type {any} */ s) => ({ what: String(s.what || ''), path: String(s.path || ''), lines: (s.lines || []).map(String) })) };
      const site = N(l.site), done = /** @type {Record<number, string>} */ (STATE)[N(j.s)], stands = (/** @type {number} */ by, /** @type {string} */ state, said = '') => ({ by, link: { type: LISTED, entity_out: at.stands, entity_in: p.conn, intent_in: p.answer, num: p.n, value: STANDS.say(state, said) } });
      const after = !done ? [] : done === 'declined' ? [stands(N(j.member), 'declined')] : [stands(N(j.member), 'approved'), stands(p.conn, done, String((j.did || {}).said || ''))];
      await together(pool, async run => {
        await layer.when(N(j.at) || Date.now(), 'PMSImporter', () => mench.writeAll(run, site, N(j.model) || N(l.creator), linksOf(at, p)));
        for (const a of after) await layer.when(N((j.did || {}).at) || N(j.at) || Date.now(), 'PMSImporter', () => mench.writeAll(run, site, a.by, [a.link]));
        await mench.takeBack(run, site, N(l.creator), N(l.id));
      });
      n++;
    }
    return n;
  }
  return { of, waiting, keep, stand, settle };
};
Object.assign(module.exports, { LISTS, STANDS, PART, linksOf, keptIn });
