// @ts-check
// Where a booking stands, how a listing is built and which booking site a channel is, by what the ledger says of the words a
// PMS has for them. What Mench is, in full: https://mench.com/about
'use strict';
/* A PMS says how a booking stands in a word of its own, and each such status is a source under @PMSReservationStatus, made as it
   is met. What it decides (are the nights taken, is the stay confirmed, what may a guest be told) was read from its name, by
   four lists of words in three files, until 22 December 2026. Shervin, that day, 1:27 pm: "No word decides anything ...
   Convert the safe ones, so renaming or moving a source changes what the site does." Now a status stands under one of the
   stages of @BookingStages, and the stage decides:
     asked   somebody asked: no night is held          sure   confirmed
     held    its nights are held, not confirmed        in     the guest is there
     off     it does not go ahead: no night is held    over   the guest has left
   A status that stands under none is `held`: a word nobody has placed yet frees no night and tells a guest nothing.

   The stores of bookings keep a status by its name, as it was called when they were read. So it is known here by every name it
   was ever called, and a status renamed on the ledger is the same one from then on. How a listing is built (one place, one
   with units, a unit) is known the same way, by the source and not by its name; and so is which booking site a channel is,
   since three of them are asked for things of their own: a listing's page there, and its license. */
const { made } = require('./memory'), sources = require('./sources');
const STAGES = { bookingasked: 'asked', bookingheld: 'held', bookingsure: 'sure', bookingin: 'in', bookingover: 'over', bookingoff: 'off' };
const BUILT = { pmslistingtypesingle: 'single', pmslistingtypemulti: 'multi', pmslistingtypesub: 'sub' };
/** the booking sites the code knows, by the id of each one's source @type {Record<number, string>} */ const SITES = { 19976: 'airbnb', 30372: 'bookingcom', 30373: 'vrbo' };
const key = name => String(name ?? '').replace(/\s+/g, ' ').trim().toLowerCase(), bare = name => key(name).replace(/[^\p{L}\p{N}]/gu, '');
let at = { stage: new Map(), built: new Map() }, put = false;
/** @type {Map<string, string>} */ const sites = new Map();      // a channel by every name it was ever called, without its marks → what the code calls it

/** What the ledger says of them, kept until something in it changes (memory.js) @param {Mench.Query} q */
const look = q => made('where a booking stands', async () => {
  const [list, kinds] = await Promise.all([sources.tree(q, 'BookingStages', 2), sources.tree(q, 'PMSListingType', 1)]);
  const stage = new Map(((list || {}).kids || []).flatMap(s => (s.kids || []).map(x => [x.id, STAGES[s.born]]))), built = new Map(((kinds || {}).kids || []).map(x => [x.id, BUILT[x.born]]));
  const names = await sources.called(q, [...stage.keys(), ...built.keys()]), by = of => new Map([...of].flatMap(([id, what]) => what ? (names.get(id) || []).map(n => [key(n), what]) : []));
  return { stage: by(stage), built: by(built) };
});
/** Read before any booking is judged. Where the ledger does not say yet (the first seconds of a server that brings the stages)
    it waits, since a cancelled booking would hold its nights until then @param {Mench.Query} q */
async function read(q) {
  for (let n = 0; !put; n++) {
    const got = await look(q); if (got.stage.size) return at = got;
    if (n > 40) throw new Error('the ledger does not say where a booking stands: nothing is under @BookingStages');
    await new Promise(done => setTimeout(done, 500));
  }
  return at;
}
/** The names of these channels, read before one is looked for by its name. Two connections may each have a channel of one name:
    it is one site, and one the code knows is that one @param {Mench.Query} q @param {number[]} ids */
async function readSites(q, ids) {
  const names = [...await made('the names of the channels ' + ids.join(' '), () => sources.called(q, ids))], known = new Set(Object.values(SITES));
  // ('direct' is the import's own word for a booking made on the listing's own website, whatever its source is called since)
  for (const [id, all] of names) for (const n of all) if (SITES[id] || !known.has(sites.get(bare(n)) || '')) sites.set(bare(n), SITES[id] || (all.some(x => bare(x) === 'direct') ? 'direct' : 'c' + id));
}
/** a test's own, in place of a ledger's: { stage: { confirmed: 'sure' }, built: { 'multi-unit': 'multi' } } @param {any} says */
const say = says => { put = true; at = { stage: new Map(Object.entries(says.stage || {})), built: new Map(Object.entries(says.built || {})) }; };

/** @param {string} status */ const stageOf = status => at.stage.get(key(status)) || 'held';
module.exports = { read, readSites, put: say, stageOf, STAGES,
  /** are its nights taken? @param {string} status */ taken: status => !['asked', 'off'].includes(stageOf(status)),
  /** is it confirmed, and not over? @param {string} status */ sure: status => ['sure', 'in'].includes(stageOf(status)),
  /** was it confirmed, over or not? @param {string} status */ wasSure: status => ['sure', 'in', 'over'].includes(stageOf(status)),
  /** 'single', 'multi' or 'sub' @param {string} type */ builtOf: type => at.built.get(key(type)) || 'single',
  /** which site a channel is, by any name it has or had: 'airbnb', 'bookingcom', 'vrbo', or a key of its own @param {string} name */ siteOf: name => sites.get(bare(name)) || bare(name) };
