// App 5705313 on mench.com: Fork (@fork). A new Mench, and the first person to join it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A Mench begins with the file of the app Fork (apps/5705313.js) and with nobody. Whoever joins first runs it from then on: their account is given @SuperpowerOfIdeation (apps/4269.js). Until then it has nothing to send a sign-in code with,
   since that takes a connection and a connection takes a member. So the code of the first one is said in the log of the server, which whoever runs the server reads and nobody else, and the page says to look there.

   Two things are theirs to say, and are said with their joining:
     where it is at      the address they joined on, under @Domains of the home site, in place of the one the file came with. It is the address another service is told to call, and the one in every link that goes out by email. Said on a
                         computer of one's own (localhost, a number) it is left as it is
     what all may do     a right counts where an administrator gave it (rights.js). What everybody may do on the Mench the file came from (@ActiveHumans under a key action or a superpower) is given again by them, and is theirs to take back.
                         So is what stands in the list @WhatAllMayDoOnANewMench, which only some may do there: whoever signs up on a Mench of its own starts their own space and connects what they use */
const mench = require('../interactions'), born = require('../born'), { INCLUDE, HUMANS, INTERACTION_DOMAIN: DOMAINS } = require('../ids'), { hostsIn } = require('./7763693');
const N = Number, PLAIN = /^(?=.{4,253}$)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/, NOWHERE = /(^|\.)(localhost|local|test|internal|lan)$/;
/** The address of a site as it may be kept on Mench, or '' where it is the address of a computer of one's own @param {any} host */
const addressOf = host => { const at = String(host || '').toLowerCase().split(':')[0].replace(/^www\./, ''); return PLAIN.test(at) && !NOWHERE.test(at) ? at : ''; };

/* q         asks the database;   home: the number of the home site;   active: that of the list of members
   admins    whoever has the superpower, as Mench says it now: [ids]
   server    the address this server is known by where it runs, if it has one of its own (a host tells it) */
module.exports = ({ q, home, active, admins, server = () => '', log = () => {} }) => {
  /** Has nobody joined yet, and does nobody run it? */
  const nobody = async () => !(await admins()).length && !(await mench.links(q, { entity_in: active, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, '1', 'l.id', 1)).length;
  /** A link of theirs, in the place of the one that came with the file @param {Mench.Query} run @param {number} id @param {any} link @param {any} [more] */
  const say = (run, id, link, more) => mench.write(run, home, id, INCLUDE, { entity_in: link.entity_in, entity_out: link.entity_out, ...(link.num === null || link.num === undefined ? {} : { num: link.num }), ...(link.id ? { replaces: N(link.id) } : {}), ...more });
  /** What the first member says with their joining, in the same transaction @param {Mench.Query} run @param {number} id @param {{ id: number, host?: string }} site the site they joined on */
  async function joins(run, id, site) {
    const host = addressOf(N(site.id) === N(home) ? site.host : server()) || addressOf(server()), [was] = await mench.links(run, { entity_in: DOMAINS, entity_out: home, entity_type: INCLUDE, alone: true }, 'id, entity_in, entity_out, num, value', 'id DESC', 1);
    if (host && !(was && hostsIn(was.value).includes(host))) { await say(run, id, was || { entity_in: DOMAINS, entity_out: home }, { value: host }); log('[start] this Mench is at ' + host + ', as its first member joined there'); }
    const all = await gives(run, id); if (all) log('[start] what everybody may do is given by its first member now: ' + all + ' rights');
  }
  /** What everybody may do, given by somebody who runs this Mench. `only`: of these alone, which are new to it (apps/5705313.follow.js) @param {Mench.Query} run @param {number} id @param {number[] | null} [only] @returns {Promise<number>} how many */
  async function gives(run, id, only = null) {
    const at = await born.idsOf(run, ['KeyActions', 'Superpowers', 'WhatAllMayDoOnANewMench']), under = async (/** @type {any[]} */ ...lists) => { const of = lists.map(N).filter(Boolean); return of.length ? [...new Set((await mench.links(run, { entity_in: of, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out')).map(r => N(r.entity_out)))] : []; };
    const each = (await under(at.keyactions, at.superpowers)).filter(x => !only || only.includes(x)), given = each.length ? await mench.links(run, { entity_in: each, entity_out: HUMANS, entity_type: INCLUDE, entity_creator: home, alone: true }, 'id, entity_in, entity_out, num, value') : [];
    const all = [...given, ...(await under(at.whatallmaydoonanewmench)).filter(x => each.includes(x) && !given.some(l => N(l.entity_in) === x)).map(x => ({ entity_in: x, entity_out: HUMANS }))];
    for (const l of all) await say(run, id, l, l.value ? { value: l.value } : {}); return all.length;
  }
  return { nobody, joins, gives };
};
Object.assign(module.exports, { addressOf });
