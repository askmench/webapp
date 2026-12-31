// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). Who keeps a connection, and who takes it over. What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever made a connection keeps it: it reads and writes at its app with their key, and they alone say what it may do. When they are gone from every space it serves, or may connect no
   apps any more, it is kept by nobody. It goes on working for so many days (@DaysAConnectionIsKeptByNobody), and says so; whoever runs one of its spaces is given a task to take it over.
   They type a key of their own, or sign in themselves, and it is theirs from then on: everything it brought in stays, and the key that was is gone. Once the days are over it stops, until
   somebody does.

     on Mench    @PMSKeeper leads to a connection somebody took over: its number is who keeps it now. @KeptByNobody leads to one that nobody keeps, since the time of that link.
                      The site writes both itself, and only its own count: whoever is named there acts with what the connection may do */
const mench = require('../interactions'), spaces = require('../spaces');
const { INCLUDE, REMOVAL } = require('../ids');
const Sx = require('../say');
const N = Number, DAYS = require('../numbers')({ alone: ['DaysAConnectionIsKeptByNobody', 86400000] });
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

/** who keeps a connection, as SQL: whoever took it over last, else whoever made it. `c`: the connection's letter; `list`: @PMSKeeper; `home`: the site itself */
const KEEPER = (c, list, home) => N(list) && N(home) ? `coalesce((SELECT kp.num FROM mench.active_links kp WHERE kp.entity_in = ${N(list)} AND kp.entity_out = ${c}.id AND kp.entity_type = ${INCLUDE} AND kp.entity_creator = ${N(home)} AND kp.num IS NOT NULL AND ${LIVE('kp')} ORDER BY kp.id DESC LIMIT 1), ${c}.entity_creator)` : `${c}.entity_creator`;

/** may(id): may this member connect apps. task(connection, runners, days), settle(connection): the task that asks for it. */
module.exports = ({ q, write, home, may, task = async () => {}, settle = async () => {}, now = Date.now, log = () => {} }) => {
  const alone = new Map();                                   // connection id → since when nobody keeps it, as Mench has it
  /** the ones nobody keeps, as Mench has them now */
  async function read(at, ids = null) {
    if (!at.keptbynobody) return new Map();
    return new Map((await mench.links(q, { with: { ch: 'id' }, entity_in: at.keptbynobody, entity_out: ids || mench.SOME, entity_type: INCLUDE, entity_creator: home(), alone: true }, 'l.id, l.entity_out, ch.time', 'l.id')).map(l => [N(l.entity_out), { link: N(l.id), since: new Date(l.time).getTime() }]));
  }
  /** Does whoever keeps it still belong to a space it serves, and may they still connect apps? One of their own alone is theirs for as long as they may */
  async function keeps(conn) {
    if (!(await may({ id: conn.creator }))) return false;
    const serves = (conn.spaces || []).filter(w => w !== conn.creator); if (!serves.length) return true;
    const how = await spaces.of({ id: conn.creator }); return serves.some(w => how.opens.has(N(w))) || how.boss;
  }
  /** After a look at the connections there are: whoever is gone is noticed, and whoever is back. Gives how many changed */
  async function look(at, conns) {
    const had = await read(at), site = home(); let n = 0; alone.clear(); for (const [id, x] of had) alone.set(id, x.since);
    for (const conn of conns) {
      const x = had.get(conn.id), serves = (conn.spaces || []).filter(w => w !== conn.creator), kept = !serves.length || await keeps(conn).catch(() => true);      // (whoever keeps one of their own alone has nobody beside them who could)
      if (kept === !x) continue;
      if (kept) { await write(run => mench.write(run, site, site, REMOVAL, { replaces: x.link })); alone.delete(conn.id); await settle(conn).catch(e => log('[pms] the task of connection ' + conn.id + ' was not finished: ' + String(e && e.message).slice(0, 160))); log('[pms] connection ' + conn.id + ' is kept again, by member ' + conn.creator); }
      else { await write(run => mench.write(run, site, site, INCLUDE, { entity_in: at.keptbynobody, entity_out: conn.id })); alone.set(conn.id, now()); log('[pms] connection ' + conn.id + ' is kept by nobody: member ' + conn.creator + ' is in none of its spaces, or may connect no apps');
        await task(conn, await runners(conn), Math.round(DAYS.alone / 86400000)).catch(e => log('[pms] nobody was asked to take connection ' + conn.id + ' over: ' + String(e && e.message).slice(0, 160))); }
      n++;
    }
    return n;
  }
  /** who runs a space it serves: they may take it over, once nobody keeps it. Those who were made to run it; and where there are none, whoever runs every space, but not where `own` */
  async function runners(conn, own = false) {
    const p = await spaces.now(), serves = (conn.spaces || []).filter(id => id !== conn.creator), who = every => [...new Set(serves.flatMap(w => [...spaces.runners(p, w, every)].map(N)))].filter(id => id !== conn.creator);
    const theirs = who(false); return own || theirs.length ? theirs : who(true);
  }
  /** Somebody took it over: said at once, and its task is finished */
  async function taken(conn) { alone.delete(conn.id); await settle(conn).catch(e => log('[pms] the task of connection ' + conn.id + ' was not finished: ' + String(e && e.message).slice(0, 160))); }
  /** May it go on: whoever keeps it may, or the days are not over */
  const goes = async conn => (await may({ id: conn.creator })) || (alone.has(conn.id) && now() - alone.get(conn.id) < DAYS.alone);
  /** since when nobody keeps it, and how many days are left: { since, left }, or nothing */
  const says = conn => { const since = alone.get(conn.id); return since === undefined ? undefined : { since: new Date(since).toISOString(), left: Math.max(0, Math.ceil((DAYS.alone - (now() - since)) / 86400000)) }; };
  const refused = () => Sx('SayOnlyWhoeverRunsOneOfItsSpacesTakesAConnectio6yn9', "Only whoever runs one of its {spaces} takes {a connection} over, and only once nobody keeps it");
  return { read, look, runners, taken, goes, says, refused };
};
module.exports.KEEPER = KEEPER;
