// @ts-check
// https://mench.com/@7883005 Time zone of a project
// Time zones: what day it is, and what time, where a space works and where a home stands. What Mench is, in full: https://mench.com/about
'use strict';
/* A day and a time are kept on Mench as the clock on the wall there says them, "2026-12-25 16:00", and name no zone. So whatever asks whether one
   is past, which month it is or when a day began, asks the clock of the place:

     a space   the zone it says itself, which is the value of the link that places it under @SpaceTimeZone (chosen in Spaces, beside its currency and its
               language); else that of the nearest space above it that says one; else the site's, the value @SpaceTimeZone itself has under @PlatformDefault
     a home    the zone its PMS says it stands in; else that of a space its connection is shared with

   A zone goes by its name in the time zone database, America/Vancouver, which knows when its clocks change: since 2026 Vancouver's no longer do, and in
   winter Los Angeles is an hour behind it.

     const z = await zones.now(q);   z.of(space), z.home(own, spaces), z.site: a zone
     zones.dayIn(zone), timeIn(zone), monthIn(zone), startOf(day, zone)
     await zones.today(q): the day it is on the site's clock; zones.today(q, space): on that of a space */
const { made } = require('./memory'), entities = require('./entities'), spaces = require('./spaces');
const { SETTINGS } = require('./ids');
const N = Number, FIELD = 'SpaceTimeZone', HOUR = 3600000;

/** @type {Map<string, Intl.DateTimeFormat | null>} */ const clocks = new Map();
/** the clock of a zone, null for one nobody knows @param {string} zone */
function clockOf(zone) {
  const name = String(zone || '').trim(), had = clocks.get(name); if (had !== undefined) return had;
  let clock = null;
  try { if (/^[A-Za-z]/.test(name)) clock = new Intl.DateTimeFormat('en-CA', { timeZone: name, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { /* no zone goes by that name */ }
  if (clocks.size > 600) clocks.clear();
  clocks.set(name, clock); return clock;
}
const ok = zone => !!clockOf(zone);
/** what the wall says there: { day: '2026-12-25', time: '16:05' } @param {string} zone @param {number} ms */
function wall(zone, ms) {
  const said = Object.fromEntries((clockOf(zone) || /** @type {Intl.DateTimeFormat} */ (clockOf('UTC'))).formatToParts(new Date(ms)).map(p => [p.type, p.value]));
  return { day: said.year + '-' + said.month + '-' + said.day, time: said.hour + ':' + said.minute };
}
const dayIn = (zone, ms = Date.now()) => wall(zone, ms).day, timeIn = (zone, ms = Date.now()) => wall(zone, ms).time, monthIn = (zone, ms = Date.now()) => dayIn(zone, ms).slice(0, 7);
/** the first moment of a day there, in milliseconds. On the day its clocks change, the offset of the hours before midnight and of those after may differ:
    the earliest moment that the wall calls that day is the one @param {string} day @param {string} zone */
function startOf(day, zone) {
  const base = Date.parse(day + 'T00:00:00Z'), ahead = ms => { const w = wall(zone, ms); return Date.parse(w.day + 'T' + w.time + ':00Z') - Math.floor(ms / 60000) * 60000; };
  const tries = [-14, 12].map(h => base - ahead(base + h * HOUR)).sort((a, b) => a - b);
  return tries.find(t => dayIn(zone, t) === day) ?? tries[1];
}

/** what Mench says of them, kept until it changes (memory.js) @param {Mench.Query} q */
const read = q => made('the time zones', async () => {
  const [field, settings] = await Promise.all([entities.tree(q, FIELD, 1), entities.under(q, SETTINGS)]), site = settings.find(x => x.born === FIELD.toLowerCase());
  return { site: site && ok(site.value) ? site.value : 'UTC', own: new Map(((field && field.kids) || []).filter(k => ok(k.value)).map(k => [k.id, k.value])) };
});
/** @param {{ site: string, own: Map<number, string> }} said @param {(space: number) => number[]} above */
function whole(said, above) {
  const from = id => [N(id), ...above(N(id))].find(x => said.own.has(x)) || 0, of = id => said.own.get(from(id)) || said.site;
  // from: the space whose word it goes by, itself or one above it; 0 where that is the site's
  return { site: said.site, of, from, own: id => said.own.get(N(id)) || '', home: (own, list = []) => (ok(own) ? String(own).trim() : of(list.find(from))) };
}
/** @type {any} */ let stubbed = null;
/** the zones as Mench has them now @param {Mench.Query} q */
async function now(q) {
  if (stubbed) return stubbed;
  const [said, p] = await Promise.all([read(q), spaces.now()]);
  return whole(said, id => spaces.above(p, id));
}
/** In a test, which has no database: the site's zone, those of the spaces that say one, and which stands under which. Nothing: as Mench has them again
    @param {{ site?: string, own?: Record<string, string>, up?: Record<string, number> }} [says] */
const stub = says => { stubbed = says ? whole({ site: says.site || 'UTC', own: new Map(Object.entries(says.own || {}).map(([id, z]) => [N(id), z])) }, id => { const out = []; for (let x = (says.up || {})[id]; x; x = (says.up || {})[x]) out.push(x); return out; }) : null; };
/** the day it is now, by the clock of a space, or of the site where none is named @param {Mench.Query} q @param {number} [space] @param {number} [ms] */
const today = async (q, space = 0, ms = Date.now()) => { const z = await now(q); return dayIn(space ? z.of(space) : z.site, ms); };
/** now, for somebody who sees no clock, such as an AI model: the day with its name, the hour, and the zone whose wall says so @param {Mench.Query} q @param {number} [ms] */
const tell = async (q, ms = Date.now()) => { const zone = (await now(q)).site, day = dayIn(zone, ms); return { day: new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ' ' + day, hour: timeIn(zone, ms).slice(0, 2) + ':00', zone }; };
/** an hour of the day that is kept as a number (numbers.js), as the wall says it: 11 is 11:00, 16.5 is 16:30 @param {number} hour */
const oclock = hour => { const m = Math.round(N(hour) * 60), two = (/** @type {number} */ n) => String(n).padStart(2, '0'); return two(Math.floor(m / 60) % 24) + ':' + two(m % 60); };
module.exports = { FIELD, ok, wall, dayIn, timeIn, monthIn, startOf, now, today, tell, oclock, stub };
