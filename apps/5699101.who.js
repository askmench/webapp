// @ts-check
// App 5699101 on mench.com: People (@People): Leads: whom a lead is about. What Mench is, in full: https://mench.com/about
'use strict';
/* A lead is two things on Mench. Whom somebody would like to win, a person or a company, is an entity; that they would like to is an intent (apps/5699101.leads.js).

     the entity       has a code in place of a handle, as anybody a connection brings in has, and a name and a description that say of nobody who they are. Whoever brought them in wrote it
     who they are     a link for each thing said of them, from the fields a connection fills in of a person too: @PMSFullName, @PMSEmail, @PMSPhone. All of them are private: no list, History, download or AI model
                      is told them. Whoever reads the lead is, signed in on the site
     whose lead       the intent stands on @Leads for them (listed.js). So its words may be changed by hand, or written by a form or an AI model, and nobody is lost by it. One that was written so has nobody yet: they
                      are written when it is next changed here, or as the server starts (`settle`)
     who was found    whom an agent found stands on @LeadsFound at its answer, with the rest that is known of them as links too: @LeadPlace, @LeadLink, @LeadNextStep, @LeadDetails. Those are words of the lead once they are one
     who was won      stands under what they became, @HomeOwners, @TeamUsers or @Guests: the same entity, so all that was ever said of them stays theirs. Whoever is given an account is given it on this very entity

   An account says itself what somebody is called and how they log in, so nothing of that is said of them here any more.
   Two entities may turn out to be one person, and be merged (apps/7688806.js). What a connection says of somebody is then left as it is: here only what people said is read, changed and taken back. */
const crypto = require('crypto'), mench = require('../interactions');
const Sx = require('../say');
const { ENTITY, INCLUDE, LISTED_INTENT: LISTED } = require('../ids'), { picture } = require('./3898679.pictures');
const N = Number, IS = { name: 'PMSFullName', email: 'PMSEmail', phone: 'PMSPhone' }, REST = { place: 'LeadPlace', link: 'LeadLink', next: 'LeadNextStep', details: 'LeadDetails' };
const ALL = { ...IS, ...REST }, CODE = /^S[0-9a-f]{14}$/;
/** @typedef {{ name?: string, email?: string, phone?: string, place?: string, link?: string, next?: string, details?: string }} Known what is known of somebody */
/** @typedef {{ of: (born: string) => number, kinds: Map<number, string> }} At where everything of leads stands on Mench, by the handle it was born with (ids, apps/5699101.leads.js) */

/** what no connection said, by the link `l` @param {At} t */
const ours = t => `NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_in = ${N(t.of('PMSConnections'))} AND o.entity_out = l.entity_creator AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL)`;
/** the entity `u` was written by no connection @param {At} t */
const byHand = t => ours(t).replaceAll('l.entity_creator', 'u.entity_creator');
/** the links that say something of them @param {Mench.Query} q @param {At} t @param {any} ids @param {Record<string, string>} what */
const said = (q, t, ids, what) => mench.links(q, { entity_type: INCLUDE, entity_in: Object.values(what).map(t.of), entity_out: ids, alone: true, if: ours(t) }, 'l.id, l.entity_in, l.entity_out, l.value', 'l.id');

/** Who they are: Map(an entity → { name, email, …, at: which link says each }), of two that say the same the newest @param {Mench.Query} q @param {At} t @param {number[]} ids @param {Record<string, string>} [what] @returns {Promise<Map<number, Known & { at: Record<string, number> }>>} */
async function read(q, t, ids, what = IS) {
  const key = new Map(Object.entries(what).map(([k, h]) => [t.of(h), k])), out = new Map();
  for (const l of ids.length ? await said(q, t, ids, what) : []) { const k = key.get(N(l.entity_in)), x = out.get(N(l.entity_out)) || { at: {} }; x[/** @type {string} */ (k)] = String(l.value || ''); x.at[/** @type {string} */ (k)] = N(l.id); out.set(N(l.entity_out), x); }
  return out;
}
/** Somebody new, with what is known of them @param {Mench.Query} run @param {any} site @param {any} by @param {At} t @param {Known} f @param {Record<string, string>} [what] @returns {Promise<number>} */
async function make(run, site, by, t, f, what = IS) {
  const id = await mench.write(run, site, by, ENTITY, { value: mench.entityOf({ handle: 'S' + crypto.randomBytes(7).toString('hex'), cover: picture('PictureOfAPerson'), name: Sx('SayLead', "{Lead}"),
    bio: Sx('SayAPersonOrACompanyThatAMemberOfMenchWouldLike89ww', "A person or a company that {a member} of {Mench} would like to win. Who they are is shown to whoever reads their {lead}, and to nobody else.") }) });
  await say(run, site, by, t, id, f, what); return id;
}
/** What is said of somebody is this from now on, and nothing else @param {Mench.Query} run @param {any} site @param {any} by @param {At} t @param {number} id @param {Known} f @param {Record<string, string>} [what] */
async function say(run, site, by, t, id, f, what = IS) {
  const had = await said(run, t, id, what), gone = [], now = [];
  for (const [k, h] of Object.entries(what)) { const its = had.filter(l => N(l.entity_in) === t.of(h)), last = its.pop(), v = /** @type {any} */ (f)[k] || ''; gone.push(...its); if (last && v === String(last.value || '')) continue; if (v) now.push({ type: INCLUDE, entity_in: t.of(h), entity_out: id, value: v, replaces: last && last.id }); else if (last) gone.push(last); }
  await mench.takeBack(run, site, by, gone.map(l => l.id)); await mench.writeAll(run, site, by, now);
}
/** What stands in the words of their lead by now is no longer said of them as well @param {Mench.Query} run @param {any} site @param {any} by @param {At} t @param {number} id */
const told = (run, site, by, t, id) => say(run, site, by, t, id, {}, REST);
/** Does this entity wear a code still, as whoever has no account does? @param {Mench.Query} q @param {number} id */
const coded = async (q, id) => { const [u] = await mench.entities(q, { id }, 'handle'); return !!u && CODE.test(u.handle); };
/** and did a person write it, and no connection? Then an account may be made of it @param {Mench.Query} q @param {At} t @param {number} id */
const free = async (q, t, id) => await coded(q, id) && (await mench.entities(q, { id, if: byHand(t) }, '1')).length > 0;
/** They are won, as this kind, or ('') not or no more, and then Genie is on for them no longer (People, apps/3900176.js). What a connection placed there is its own: that link says something, and this one nothing @param {Mench.Query} run @param {any} site @param {any} by @param {At} t @param {number} id @param {string} kind */
async function won(run, site, by, t, id, kind) {
  const genie = t.of('GenieUserActivated') || 0, had = await mench.links(run, { entity_type: INCLUDE, entity_in: [...t.kinds.keys(), genie], entity_out: id, num: mench.NONE, value: mench.NONE, alone: true }, 'l.id, l.entity_in'), to = kind ? t.of(kind) : 0;
  await mench.takeBack(run, site, by, had.filter(l => N(l.entity_in) !== to && !(to && N(l.entity_in) === genie)).map(l => l.id)); if (to && !had.some(l => N(l.entity_in) === to)) await mench.write(run, site, by, INCLUDE, { entity_in: to, entity_out: id });
}
/** These go, with what was said of them: whoever was found and is left out, and whom a lead was about that is removed. One that is something else by now stays: who has an account, whom a connection brought in, whom anything else names
    @param {Mench.Query} run @param {any} site @param {any} by @param {At} t @param {number[]} ids */
async function drop(run, site, by, t, ids) {
  if (!ids.length) return;
  const theirs = (await mench.entities(run, { id: ids, if: byHand(t) }, 'u.id')).map(u => N(u.id)), lists = await mench.links(run, { entity_type: LISTED, entity_in: ids, entity_out: [t.of('Leads'), t.of('LeadsFound')] }, 'l.id');
  await mench.takeBack(run, site, by, [...lists, ...(theirs.length ? await said(run, t, theirs, ALL) : [])].map(l => l.id)); for (const id of theirs) await won(run, site, by, t, id, '');
  const free = theirs.length ? await mench.entities(run, { id: theirs, if: `NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = u.id OR l.entity_out = u.id)` }, 'u.handle, u.version') : [];
  await mench.takeBack(run, site, by, free.filter(u => CODE.test(u.handle)).map(u => u.version));
}
/** whom nobody's lead is about, and no answer found, though people wrote who they are: as a condition of the entity `u` @param {At} t */
const LONE = t => `u.handle ~ '${CODE.source}' AND ${byHand(t)} AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = u.id AND l.entity_type = ${LISTED} AND l.entity_out IN (${N(t.of('Leads'))}, ${N(t.of('LeadsFound'))}))
  AND EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_out = u.id AND l.entity_type = ${INCLUDE} AND l.entity_in IN (${Object.values(ALL).map(h => N(t.of(h))).join(', ')}))`;
module.exports = { IS, REST, ALL, CODE, LONE, read, make, say, told, coded, free, won, drop };
