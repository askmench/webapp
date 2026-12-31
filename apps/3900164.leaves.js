// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What a connection brought in, taken away with it. What Mench is, in full: https://mench.com/about
'use strict';
/* Removing a connection leaves everything it brought in, unless whoever removes it says that this goes too. Then it is all taken back and its words are blanked, a part at a time and behind
   everything else, as what is deleted of one kind alone (gently, 3900164.drop.js): the site says so on Mench as the connection is removed, a server that starts goes on where the last one stopped, and
   what says so goes once nothing is left.

     on Mench    @LeavesWithAllOfIt leads to a connection whose things are being taken away: its number is who asked for it. The site writes it itself, and only its own counts:
                      a link anybody else laid there takes nothing away

   What goes     every intent the connection wrote (it is limited to the connection, by a line of its own), and every entity it made, each with the links to it and from it; and
                 whatever else it said of anything. An account connected again meets what the connection before it brought in (kin): that goes along, since it is the same account's
   What stays    an entity another connection brought in as well, or that somebody signs in as: only what this one said of it goes. An option or a field it made that others use.
                 What people wrote themselves (a task, an answer, a skill), without the name of what is gone. The interactions: each is archived, and what one said of what is gone is blanked (mench.takedown).
                 A link that keeps somebody else's intent to a few readers: taken back, it would leave the intent open to everyone (apps/31912.js) */
const mench = require('../interactions');
const { INCLUDE, EMAIL, PHONE, REMOVAL } = require('../ids'), { gently } = require('./3900164.drop');
const N = Number, FEW = 400;                                 // how many links, or entities or intents with all that hangs on them, go in one change at the most
const MOST = require('../numbers')({ links: 'LinksRemovedWithAConnection' });
const ALONE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

/** limits: the types of link that say who may read an intent. kinds(): the entities under @PMSObjects, by number. rest(ms): waits between two parts */
module.exports = ({ q, write, home, limits, kinds, rest = ms => new Promise(done => { setTimeout(done, ms).unref(); }), now = Date.now, log = () => {} }) => {
  const marks = async (at, run = q) => (at.leaveswithallofit ? (await mench.links(run, { entity_in: at.leaveswithallofit, entity_out: mench.SOME, entity_type: INCLUDE, entity_creator: home(), num: mench.SOME, alone: true }, 'l.id, l.entity_out, l.num', 'l.id')).map(l => ({ link: N(l.id), conn: N(l.entity_out), by: N(l.num) })) : []);
  /** how many links these connections wrote, counted no further than one more than may go @param {number[]} conns */
  const weigh = async conns => N((await q(`SELECT count(*) AS n FROM (SELECT 1 FROM mench.active_links l WHERE l.entity_creator = ANY($1::bigint[]) LIMIT $2) x`, [conns, MOST.links + 1]))[0].n);
  /** said as the connection is removed, in the same breath */
  async function begin(run, at, conns, by) { const had = new Set((await marks(at, run)).map(m => m.conn)); for (const c of conns) if (!had.has(c)) await mench.write(run, home(), home(), INCLUDE, { entity_in: at.leaveswithallofit, entity_out: c, num: by }); }

  /** One part of it, so many things at the most: how many went, and how long the change took; 0 once nothing is left. `conns`: the connections of one member's asking; `all`: every one that is leaving, whoever asked; `gone(n)`: told how many interactions were taken back */
  async function part(conns, all, by, site, most, gone) {
    const mine = [conns, limits], back = async (did, ids, blanks = null) => { const began = now(); await write(async run => { await mench.takeBack(run, site, by, ids);
      if (blanks) await run(`SELECT count(mench.takedown(x.id, $1, ${REMOVAL})) FROM (SELECT c.id FROM mench.interactions c WHERE ${blanks.of} AND c.value <> '' ORDER BY c.id) x`, [by, ...blanks.args]); }); gone(ids.length); return [did, now() - began]; };
    // the intents it wrote, each with every link of it. (what keeps another intent to whoever saw this one stays, as when somebody deletes it)
    const said = (await q(`SELECT DISTINCT p.id, p.version FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_creator = ANY($1::bigint[]) AND l.entity_type = ANY($2::bigint[]) ORDER BY 1 LIMIT $3`, [...mine, most]));
    if (said.length) { const ids = said.map(p => N(p.id)); return back(ids.length, [...(await mench.links(q, { if: '(l.intent_in = ANY(:ids::bigint[]) OR (l.intent_out = ANY(:ids::bigint[]) AND NOT (l.entity_type = ANY(:limits::bigint[]))))', given: { ids, limits } }, 'l.id')).map(l => N(l.id)), ...said.map(p => N(p.version))], { of: 'c.intent_in = ANY($2::bigint[])', args: [ids] }); }
    // what it said of anything, but for the place each thing has under it and under its kind, by which it is found below
    const of = await kinds(), rows = await q(`SELECT l.id FROM mench.active_links l WHERE l.entity_creator = ANY($1::bigint[]) AND NOT (l.entity_type = ANY($2::bigint[]) AND l.intent_in IS NOT NULL)
      AND NOT (l.entity_type = ${INCLUDE} AND ${ALONE('l')} AND (l.entity_in = ANY($1::bigint[]) OR l.entity_in = ANY($3::bigint[]))) ORDER BY l.id LIMIT $4`, [...mine, of, most]), lines = rows.map(l => N(l.id));
    if (lines.length) return back(lines.length, lines, { of: 'c.id = ANY($2::bigint[])', args: [lines] });
    // the entities it made: the ones that stay lose what it said of them, the others go with every link
    const held = await mench.links(q, { with: { u: 'entity_out' }, entity_creator: conns, entity_in: conns, entity_type: INCLUDE, alone: true, 'u.entity_creator': conns, 'u.id': { not: all }, by: 'u.id', given: { all, of } }, `u.id, min(u.version) AS version, bool_or(EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_out = u.id AND o.entity_type = ${INCLUDE} AND ${ALONE('o')} AND ((o.entity_in = o.entity_creator AND o.entity_in <> ALL(:all::bigint[])) OR o.entity_in IN (${EMAIL}, ${PHONE})))) AS stays, bool_or(EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = u.id AND k.entity_in = ANY(:of::bigint[]) AND k.entity_type = ${INCLUDE} AND ${ALONE('k')})) AS thing, bool_or(EXISTS (SELECT 1 FROM mench.active_links x WHERE (x.entity_out = u.id OR x.entity_in = u.id) AND x.entity_creator <> ALL(:all::bigint[]))) AS used`, 'u.id', most);
    if (held.length) {
      const goes = held.filter(u => !u.stays && (u.thing || !u.used)), ids = goes.map(u => N(u.id)), stays = held.filter(u => !goes.includes(u)).map(u => N(u.id));
      const links = await mench.links(q, { if: `(((l.entity_in = ANY(:ids::bigint[]) OR l.entity_out = ANY(:ids::bigint[])) AND NOT (l.entity_type = ANY(:limits::bigint[]) AND l.intent_in IS NOT NULL)) OR (l.entity_out = ANY(:stays::bigint[]) AND l.entity_creator = ANY(:conns::bigint[]) AND ${ALONE('l')}))`, given: { ids, limits, stays, conns } }, 'l.id');
      return back(held.length, [...links.map(l => N(l.id)), ...goes.map(u => N(u.version))], { of: '(c.entity_in = ANY($2::bigint[]) OR c.entity_out = ANY($2::bigint[])) AND c.entity_creator = ANY($3::bigint[])', args: [ids, [...conns, ...ids]] });
    }
    // and its place over what others made
    const last = (await q(`SELECT l.id FROM mench.active_links l WHERE l.entity_creator = ANY($1::bigint[]) AND NOT (l.entity_type = ANY($2::bigint[]) AND l.intent_in IS NOT NULL) ORDER BY l.id LIMIT $3`, [...mine, most])).map(l => N(l.id));
    return last.length ? back(last.length, last, { of: 'c.id = ANY($2::bigint[])', args: [last] }) : [0, 0];
  }

  let on = false;
  /** Goes on with whatever is leaving, until nothing of it is left: asked once a minute, and as a connection is removed. Gives how many interactions were taken back */
  async function go(at) {
    if (on) return 0; on = true; let n = 0;
    try {
      for (let all = await marks(at); all.length; all = await marks(at)) {
        const by = all[0].by, its = all.filter(m => m.by === by), conns = its.map(m => m.conn), [first] = await mench.interactions(q, { entity_in: conns[0], entity_out: mench.NONE, intent_in: mench.NONE }, 'c.entity_domain AS site', 'c.id', 1), site = N(first && first.site) || home();
        await gently(most => part(conns, all.map(m => m.conn), by, site, most, taken => { n += taken; }), { rest, few: FEW });
        await write(run => mench.takeBack(run, home(), home(), its.map(m => m.link))); log('[pms] what connection ' + conns.join(', ') + ' brought in is gone from Mench, as member ' + by + ' asked: ' + n + ' interactions taken back');
      }
    } finally { on = false; }
    return n;
  }
  return { marks, weigh, begin, go, get most() { return MOST.links; } };
};
