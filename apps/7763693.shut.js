// @ts-check
// App 7763693 on mench.com: Domains (@Domains). The addresses this server answers no more, and the robots it answers nothing. What Mench is, in full: https://mench.com/about
'use strict';
/* Both are lists on Mench, and whoever may place entities changes them there:

     @ClosedDomains     each entity under it is named as an address is written (app.example.com). Whoever asks for anything at that address is told it is gone
     @RobotsKeptOut     each entity under it is named as a robot calls itself in what it sends with every request (ExampleBot). It is refused everything but /robots.txt,
                        which tells it so

   Take an entity away from its list and the address opens again, or the robot is answered again. Both are kept in memory and follow Mench (memory.js). Nothing is written of whoever is turned away. */
const mench = require('../interactions'), { INCLUDE } = require('../ids');
const N = Number, SHORT = 4;                                 // (a name of a robot shorter than this would be found in the names of too many others)

/** @param {{ q: Mench.Query, made: (key: string, make: () => Promise<any>) => Promise<any>, idsOf: (q: Mench.Query, born: string[]) => Promise<Record<string, any>> }} at */
module.exports = ({ q, made, idsOf }) => {
  const kept = () => made('the addresses that are closed and the robots kept out', async () => {
    const ids = await idsOf(q, ['ClosedDomains', 'RobotsKeptOut']);
    const under = async (/** @type {number} */ id) => (id ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: INCLUDE, alone: true }, `lower(coalesce(nullif(u.name, ''), u.handle)) AS name`) : []).map(r => String(r.name).trim()).filter(Boolean);
    return { hosts: new Set(await under(N(ids.closeddomains))), robots: (await under(N(ids.robotskeptout))).filter(r => r.length >= SHORT) };
  });
  /** whether this request is turned away: 'closed' where its address is closed, 'robot' where a robot that is kept out asks, '' otherwise @param {{ headers: Record<string, any> }} req */
  async function turnedAway(req) {
    const k = await kept(), host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0];
    if (k.hosts.has(host)) return 'closed';
    const agent = k.robots.length ? String(req.headers['user-agent'] || '').toLowerCase() : '';
    return agent && k.robots.some((/** @type {string} */ r) => agent.includes(r)) ? 'robot' : '';
  }
  /** the lines of /robots.txt that say it to them, as each is written on Mench @returns {Promise<string>} */
  const robotsTxt = async () => (await kept()).robots.map((/** @type {string} */ r) => 'User-agent: ' + r + '\nDisallow: /\n').join('\n');
  return { turnedAway, robotsTxt };
};
