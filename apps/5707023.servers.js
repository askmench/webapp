// App 5707023 on mench.com: MCP Server (@MCPServer). The apps that have a server of their own for AI models, and how a member gets in. What Mench is, in full: https://mench.com/about
'use strict';
/* Many of the apps Connectors lists have such a server, and most of those let any application ask its member to sign in. So they need no connector of their own: each is connected as an MCP server is
   (`served` in apps/5707023.js), at the address Mench says for it.

     on Mench    a link from @AppServers to the app: it names how somebody gets in (WAY, an entity each: named.js), and then says the address. The address alone: it was not asked yet
     written          by the site itself, or by whoever made this Mench. A connection sends a member's sign-in to that address, so a link anybody else wrote there counts for nothing
     asked            by @JobAppServers: a new one at its next turn, each of the others once a week, at an hour of its own, and one that did not answer once a day until it does. What is asked
                      is what a visitor's program would ask: nothing is registered, and nobody is signed in to

   A connection keeps the address it was made with. An app whose server does not answer is asked for as one that has none, unless somebody is connected to it: their connection says what is wrong. */
const mench = require('../interactions');
const { OWNER, idOf } = require('../born');
const { INCLUDE } = require('../ids');
const Sx = require('../say');
const N = Number, HOUR = 3600000, WEEK = 168, DAY = 24, TURN = 8 * 60000, AGAIN = 20000, WAY = require('../named')({ signin: 'AppSignsAnybodyIn', open: 'AppAsksForNothing', own: 'AppWantsAnApplication', token: 'AppTakesAToken', shut: 'AppDidNotAnswer' });

/** what Mench says of them: app → { link, address, way } @param {Mench.Query} q @param {number} list the entity @AppServers @param {number} home the site's own @param {number[] | null} [apps] */
async function read(q, list, home, apps = null) {
  const out = new Map(); if (!list || (apps && !apps.length)) return out;
  for (const l of await mench.links(q, { entity_in: list, entity_out: apps || mench.SOME, entity_type: INCLUDE, entity_creator: [home, N(await idOf(q, OWNER))].filter(Boolean), alone: true }, 'l.id, l.entity_out, l.value', 'l.id')) { const address = WAY.rest(l.value).trim(); if (address) out.set(N(l.entity_out), { link: N(l.id), address, way: WAY.of(l.value) }); }
  return out;
}

/** adapter: apps/5707023.js. listOf(): the entity @AppServers. moved(): told that something was written */
module.exports = ({ q, adapter, write, home, listOf, moved = () => {}, now = Date.now, atOnce = 6, sleep = ms => new Promise(r => setTimeout(r, ms)), log = () => {} }) => {
  const kept = async (list, app, was, way) => { await write(run => mench.write(run, home(), home(), INCLUDE, { entity_in: list, entity_out: app, value: WAY.say(way, was.address), replaces: was.link })); moved(); };
  const connected = async app => { const conns = N(await idOf(q, 'PMSConnections')); return !!conns && (await mench.links(q, { entity_in: app, entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = :conns AND x.entity_out = l.entity_out AND x.entity_type = ${INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL)`, given: { conns } }, '1', '', 1)).length > 0; };
  const wayAt = async (app, address) => { for (const wait of [0, AGAIN]) { if (wait) await sleep(wait); const way = await adapter.wayIn(address).catch(e => { log('[servers] the server of entity ' + app + ' could not be asked: ' + String(e && e.message).slice(0, 160)); return ''; }); if (way) return way; } return 'shut'; };
  /** the ones whose turn it is, asked how somebody gets in; what is another than Mench says is written. Gives what it did, in words. `all`: every one, whoever's turn it is */
  async function look({ all = false } = {}) {
    const list = await listOf(), began = now(), hour = Math.floor(began / HOUR), had = await read(q, list, home()), due = [...had].filter(([app, s]) => all || !s.way || (s.way === 'shut' ? app % DAY === hour % DAY : app % WEEK === hour % WEEK)), found = new Map(); let next = 0, changed = 0;
    await Promise.all(Array.from({ length: Math.min(atOnce, due.length) }, async () => {
      for (let i = next++; i < due.length && now() - began < TURN; i = next++) {      // (what a turn has no time for waits for the next)
        const [app, s] = due[i], way = await wayAt(app, s.address); found.set(app, way);
        if (way === s.way || (way === 'shut' && ((s.way && await connected(app)) || ![...found.values()].some(w => w !== 'shut')))) continue;      // (where not one has answered yet, it may well be this side that hears nothing)
        await kept(list, app, s, way); changed++;
      }
    }));
    const n = {}; for (const [app, s] of had) { const w = found.get(app) || s.way || 'new'; n[w] = (n[w] || 0) + 1; }
    if (found.size) log('[servers] ' + found.size + ' of the ' + had.size + ' servers of apps asked, ' + changed + ' written: ' + [...WAY.keys(), 'new'].map(w => w + ' ' + (n[w] || 0)).join(', '));
    return changed ? Sx('SayAppsWereAskedHowSomebodyGetsInAtTheirOwnServ1jtl', "{} {apps} were asked how somebody gets in at their own server. {} now let any {member} sign in, {} ask for nothing, {} want an application made there first, {} a token, and {} do not answer", found.size, n.signin || 0, n.open || 0, n.own || 0, n.token || 0, n.shut || 0) : '';
  }
  /** what a member's try found: the service takes only applications it was told of. Written at once, so that the next one is asked for theirs */
  async function heard(app, way) { const list = await listOf(), s = (await read(q, list, home(), [N(app)])).get(N(app)); if (s && s.way && s.way !== way && WAY.keys().includes(way)) { await kept(list, N(app), s, way); log('[servers] entity ' + app + ' was ' + s.way + ' and is ' + way + ' now, as a member found'); } }
  return { look, heard };
};
Object.assign(module.exports, { read, WAY });
