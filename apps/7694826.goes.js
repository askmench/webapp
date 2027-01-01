// App 7694826 on mench.com: Agents (@CustomAgents). How far an agent may go in each app it works with.
// What Mench is, in full: https://mench.com/about
'use strict';
/* For each app an agent can change something in, whoever asks it says how far it may go there. There are four ways, each an entity of the menu @HowFarAnAgentGoes:

     only look     it proposes nothing there
     draft         it writes what it would change into its answer, for somebody to take over, and proposes nothing
     ask first     it proposes, and a press of its member carries it out. This holds where nothing is said
     do it         what it proposes is carried out as soon as its answer is written, as its member. Only what is changed on Mench itself, and of that only what is easily taken back: a task, a message to somebody they share a project with, a lead, a
                   report of a home (`soon`, apps/5699954.doing.js). What goes through a connection always asks, and so does what changes the agent itself or begins a loop: no agent pays, deletes or signs by itself

   On Mench the agent stands under one of the four, said by its member, with the app as the number. What is carried out without a press stands on the answer as any proposal does, and says that it was done (apps/5699954.js, keep). */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { INCLUDE } = require('../ids'), { HowFarAnAgentGoes: KINDS } = require('./7694826.menus'), N = Number;
const Sx = require('../say');
const WAYS = Object.keys(KINDS).filter(k => k !== '_');

module.exports = ({ q, pool, Say }) => {
  const ids = async () => { const at = await born.idsOf(q, WAYS.map(w => KINDS[w])); return new Map(WAYS.map(w => [N(at[KINDS[w].toLowerCase()]) || 0, w]).filter(([id]) => id)); };
  /** How far it may go for this member: Map(the app → 'look' | 'draft' | 'do'), nothing for an app it asks first in @param {number} agent @param {any} me @returns {Promise<Map<number, string>>} */
  async function of(agent, me) { const at = await ids(); if (!at.size || !me) return new Map(); return new Map((await mench.links(q, { entity_type: INCLUDE, entity_in: [...at.keys()], entity_out: N(agent), entity_creator: N(me.id), alone: true }, 'l.entity_in, l.num', 'l.id')).map(l => /** @type {[number, string]} */ ([N(l.num), at.get(N(l.entity_in)) || 'ask'])).filter(([app, w]) => app && w !== 'ask')); }
  /** Says how far it may go in one app. `outside`: what is changed there goes through a connection @param {any} site @param {any} me @param {number} agent @param {number} app @param {string} way @param {boolean} outside */
  async function set(site, me, agent, app, way, outside) {
    if (!WAYS.includes(way) || (way === 'do' && outside)) throw new Say(outside && way === 'do' ? Sx('SayWhatGoesOutThroughAConnectionAlwaysAsksYouFi9cv5', "What goes out through {a connection} always asks you first") : Sx('SayChooseHowFarItMayGo', "Choose how far it may go")); const at = await ids(), to = [...at].find(([, w]) => w === way); if (!to) throw new Say(Sx('SayThatCannotBeSaidHereYet', "That cannot be said here yet"));
    return together(pool, async run => { const had = await mench.links(run, { entity_type: INCLUDE, entity_in: [...at.keys()], entity_out: N(agent), entity_creator: N(me.id), num: N(app), alone: true }, 'l.id, l.entity_in', 'l.id'), same = way !== 'ask' && had.length === 1 && N(had[0].entity_in) === to[0]; if (same || (way === 'ask' && !had.length)) return 0;
      if (had.length) await mench.takeBack(run, site.id, me.id, had.map(l => N(l.id))); if (way !== 'ask') await mench.write(run, site.id, me.id, INCLUDE, { entity_in: to[0], entity_out: N(agent), num: N(app) }); return 1; });
  }
  return { of, set };
};
module.exports.WAYS = WAYS;
