// @ts-check
// App 7816010 on mench.com, Arbitrage: an amount that counts from a month on. What Mench is, in full: https://mench.com/about
'use strict';
/* A rent goes up in March, and February keeps what it was. So each amount somebody says of a home, or of what one of its cleanings costs, is a link of its own, and the number of that link is the day it counts from, the first of a
   month (20270301). One with no number counts from the beginning. In a month counts what was said for the latest day that had come by its first.

     saidOf(links)             what they say, the earliest first: [{ from: '2027-03', or '' for the beginning, v: the amount, null where the newest word on that month is none, id, at: when it was written }]
     inMonth(said, ym)         what counts in that month, or null
     since(said, ym)           from when it does: '2027-03', or ''
     change(links, given)      what is to be written for a new amount: { off: [the links that go], put: { num, value, replaces } or null }
     write(…, change)          and that it is
     clock(dayAt, links)       the month it is, and which of these links were written today, as `change` takes them

   `links`: [{ id, listing, num, value, at }], the oldest first, of one thing said of one home, on whichever of its listings they stand. */
const mench = require('../interactions'), { INCLUDE } = require('../ids');
const N = Number;
/** @typedef {{ id: number, listing: number, num?: any, value?: any, at?: any }} Said */
/** the number that says a month @param {string} ym */
const numOf = ym => (/^\d{4}-\d{2}$/.test(ym) ? N(ym.replace('-', '') + '01') : 0);
/** and the month a number says @param {any} n */
const monthOf = n => (m => (m ? m[1] + '-' + m[2] : ''))(/^(\d{4})(\d\d)\d\d$/.exec(String(N(n) || '')));

/** @param {Said[]} links @param {(v: any) => number | null | undefined} amountOf */
function saidOf(links, amountOf) {
  const by = new Map(); for (const l of links) by.set(monthOf(l.num), { from: monthOf(l.num), v: amountOf(l.value) ?? null, id: N(l.id), at: l.at });      // (of two that say the same month the newest counts)
  return [...by.values()].sort((a, b) => a.from.localeCompare(b.from));
}
/** @param {{ from: string, v: number | null, at?: any }[]} said @param {string} ym */
const standing = (said, ym) => said.filter(x => x.from <= ym).pop() || null;
/** @param {{ from: string, v: number | null }[]} said @param {string} ym */
const inMonth = (said, ym) => { const x = standing(said, ym); return x ? x.v : null; };
/** @param {{ from: string, v: number | null }[]} said @param {string} ym */
const since = (said, ym) => { const x = standing(said, ym); return x ? x.from : ''; };

/** What a new amount changes. `value`: the amount, null to take it back; `from`: the month it counts from, '' for the beginning, which puts it in the place of all there is, or undefined: as it goes best. Then the first amount counts from the beginning, one that is corrected on the day it
 *  was written counts from when it did, and any other counts from `month`, and what was before keeps its months. `on`: the listing it is written to; `sameDay`: whether a link was written today
 *  @param {Said[]} links @param {{ value: number | null, from?: string, month: string, on: number, amountOf: (v: any) => number | null | undefined, sameDay?: (at: any) => boolean }} how
 *  @returns {{ off: number[], put: { num: number, value: string, replaces?: number } | null, from: string }} */
function change(links, { value, from, month, on, amountOf, sameDay = () => false }) {
  const said = saidOf(links, amountOf), now = standing(said, month), at = from !== undefined ? from : !now ? '' : sameDay(now.at) ? now.from : month, num = numOf(at), same = links.filter(l => monthOf(l.num) === at);
  const gone = at ? same : links, before = at ? standing(said.filter(x => x.from < at), at) : null;      // (what counts from the beginning on is all there is)
  if (value === null ? !before : !!before && before.v === value) return { off: gone.map(l => N(l.id)), put: null, from: at };      // (nothing was said before it, or the same: that goes on)
  const last = same[same.length - 1], stays = last && N(last.listing) === on && (amountOf(last.value) ?? null) === (value ?? 0);
  return { off: gone.filter(l => l !== last).map(l => N(l.id)), put: stays ? null : { num, value: String(value ?? 0), ...(last ? { replaces: N(last.id) } : {}) }, from: at };      // (taken back from a month on: nothing is paid from then)
}

/** @param {(at?: number) => Promise<string>} dayAt which day it is, or was at a moment @param {{ at?: any }[]} links @returns {Promise<{ month: string, sameDay: (at: any) => boolean }>} */
async function clock(dayAt, links) {
  const today = await dayAt(), now = new Set(); for (const l of links) if (l.at && await dayAt(new Date(l.at).getTime()) === today) now.add(String(l.at)); return { month: today.slice(0, 7), sameDay: at => now.has(String(at)) };
}
/** Writes what `change` said, as a member: from the entity the amount is of, to what it is said of. How many interactions that took
 *  @param {Mench.Query} run @param {number} site @param {number} by @param {number} of @param {number} on @param {ReturnType<typeof change>} c @returns {Promise<number>} */
async function write(run, site, by, of, on, c) {
  await mench.takeBack(run, site, by, c.off); if (c.put) await mench.write(run, site, by, INCLUDE, { entity_in: of, entity_out: on, num: c.put.num || null, value: c.put.value, replaces: c.put.replaces }); return c.off.length + (c.put ? 1 : 0);
}

module.exports = { saidOf, inMonth, since, change, write, clock, numOf, monthOf };
