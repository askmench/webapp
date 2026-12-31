// @ts-check
// App 43758 on mench.com: PayPal Invoice (@PayPalInvoice). What is known of an invoice, as it stands on Mench.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An invoice is a link of the type @Invoice: from the member who owes it, at the intent that starts the part it was made from, in the tree they started, written as the PayPal connection it goes out through. It says what
   PayPal calls the invoice, once, at the moment it is made. The earlier platform wrote such links too, and kept no more than that there was one: those say nothing.

   Everything else that is known of it is a link of its own, at the same place, with the number of that link as its number:

     @InvoiceNumber      the number it wears                                       "1001"
     @InvoiceStands      how it stands, one of @InvoiceStates, and PayPal's own word for it        "@InvoiceStatesPaid MARKED_AS_PAID"
     @InvoiceComesTo     what it comes to                                          "CAD 240.00"
     @InvoiceOwed        what is still owed on it                                  "CAD 100.00"
     @InvoiceDueOn       the day it is due                                         "2027-01-15"
     @InvoicePage        where it is paid                                          "https://www.paypal.com/invoice/p/#…"
     @InvoicePrint       what it was made from, by which the same choices are known again (printOf)
     @InvoiceHolds       what is on it: one for each intent with a price, and how many of it

   They are private values. One that changes takes the place of the one before it, so what PayPal said on any day can be read back. */
const mench = require('../interactions'), born = require('../born'), named = require('../named'), layer = require('./6287.layer'), { births } = require('./7748583');
const { INVOICED, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, STATES = named(births('InvoiceStates')), LISTS = { number: 'InvoiceNumber', stands: 'InvoiceStands', total: 'InvoiceComesTo', left: 'InvoiceOwed', due: 'InvoiceDueOn', url: 'InvoicePage', print: 'InvoicePrint', holds: 'InvoiceHolds' };
const money = (/** @type {any} */ v) => (Math.round(N(v) * 100) / 100).toFixed(2);
/** What is known of an invoice. `status`: PayPal's own word; `holds`: [the number of an intent, how many]; `at`: when it was made; `link`: the number of the link it is
 *  @typedef {{ link: number, conn: number, id: string, number: string, status: string, total: string, currency: string, left: string, due: string, url: string, print: string, holds: [string, number][], at: string }} Invoice */
/** Where it stands: on which site, written as whom, who owes it, the intent that starts its part, and the tree @typedef {{ site: number, by: number, who: number, start: any, root: any }} Place */

const at$ = async (/** @type {Mench.Query} */ q) => { const ids = await born.idsOf(q, Object.values(LISTS)), at = /** @type {Record<string, number>} */ ({}); for (const [k, h] of Object.entries(LISTS)) if (ids[h.toLowerCase()]) at[k] = N(ids[h.toLowerCase()]); return at; };
/** What is said of an invoice, for mench.facts. `state`: which of @InvoiceStates PayPal's word is. Pure @param {Record<string, number>} at @param {Place} here @param {number} link @param {any} v @param {(word: string) => string} state */
function factsOf(at, here, link, v, state) {
  const fact = (/** @type {string} */ k, /** @type {string} */ value, more = {}) => ({ type: LISTED, entity_out: at[k], entity_in: N(here.who), intent_in: N(here.start), intent_out: N(here.root), num: link, value, ...(value ? {} : { off: true }), ...more });
  return [fact('stands', v.status ? STATES.say(state(v.status), v.status) : ''), fact('number', v.number || ''), fact('total', (v.currency || '') + ' ' + money(v.total || 0)), fact('left', v.left === '' || v.left === undefined ? '' : (v.currency || '') + ' ' + money(v.left)), fact('due', v.due || ''), fact('url', v.url || ''), fact('print', v.print || ''),
    ...(v.holds || []).map((/** @type {[any, number]} */ [id, n]) => fact('holds', String(n), { intent_out: N(id) }))];
}
/** What some links of invoices and of what is known of them say. `rows`: { id, value, creator, time }, `facts`: { entity_out, intent_out, num, value }. One the earlier platform wrote is null. Pure @param {Record<string, number>} at @param {any[]} rows @param {any[]} facts @returns {Map<number, Invoice | null>} */
function read(at, rows, facts) {
  const is = new Map(Object.entries(at).map(([k, id]) => [N(id), k])), out = new Map(rows.map(r => [N(r.id), String(r.value || '').trim() ? /** @type {Invoice} */ ({ link: N(r.id), conn: N(r.creator), id: String(r.value).split('\n')[0].trim(), number: '', status: '', total: '', currency: '', left: '', due: '', url: '', print: '', holds: [], at: r.time ? new Date(r.time).toISOString() : '' }) : null]));
  for (const f of facts) {
    const v = out.get(N(f.num)), k = is.get(N(f.entity_out)), value = String(f.value ?? ''), [currency, amount] = value.split(' '); if (!v || !k) continue;
    if (k === 'stands') v.status = STATES.rest(value).toUpperCase(); else if (k === 'total') Object.assign(v, { currency, total: amount || '' }); else if (k === 'left') v.left = amount || ''; else if (k === 'holds') v.holds.push([String(f.intent_out), N(value)]);
    else if (k === 'url') v.url = /^https:\/\//.test(value) ? value : ''; else if (k === 'number' || k === 'due' || k === 'print') v[k] = value;
  }
  return out;
}

const WHAT = 'l.id, l.entity_creator AS creator, l.entity_in, l.intent_in, l.intent_out, l.value, c.entity_domain AS site, c.time';
/** Every link of an invoice whose value is so (all links of one type are found by their interactions: no table of what stands is in the order of types) @param {Mench.Query} q @param {any} [value] @returns {Promise<any[]>} */
const every = (q, value) => mench.interactions(q, { with: { l: 'id' }, entity_type: INVOICED, 'l.entity_type': INVOICED, ...(value === undefined ? {} : { 'l.value': value }) }, WHAT, 'l.id DESC', 5000);
/** Invoices, the newest first, each with what is known of it as `v`: null of one the earlier platform wrote. Those at one place, { who, start, root }, the one PayPal calls by `id`, or all of them
 *  @param {Mench.Query} q @param {{ who?: number, start?: any, root?: any, id?: string }} [of] @returns {Promise<any[]>} */
async function find(q, { who, start, root, id } = {}) {
  const rows = who ? await mench.links(q, { with: { c: 'id' }, entity_type: INVOICED, entity_in: who, intent_in: start, intent_out: root }, WHAT, 'l.id + 0 DESC', 5) : await every(q, id), known = rows.filter(r => r.value), at = await at$(q);
  const all = read(at, rows, known.length ? await mench.links(q, { entity_type: LISTED, entity_out: Object.values(at), num: known.map(r => N(r.id)) }, 'l.entity_out, l.intent_out, l.num, l.value', 'l.id') : []);
  return rows.map(r => ({ ...r, v: all.get(N(r.id)) || null }));
}
/** Keeps how an invoice stands, in a change under way: `v` in the place of `had` (one of `find`), the same one or another. Nothing for `v`: it is over with all that was known of it.
 *  `paid`: what its payment says, written once, by whoever finds first that it is paid. Gives the number of its link, or 0 where another server changed it meanwhile
 *  @param {Mench.Query} run @param {Place} here @param {any} v @param {Invoice | null} had @param {(word: string) => string} state @param {(word: string) => boolean} whole @param {{ type: number, value: string } | null} [paid] */
async function keep(run, here, v, had, state, whole, paid = null) {
  const at = await at$(run); if (Object.keys(at).length < Object.keys(LISTS).length) throw new Error('what is known of an invoice has no place on Mench yet');
  if (had && !(await mench.links(run, { id: had.link }, '1')).length) return 0;
  const said = had ? await mench.links(run, { entity_type: LISTED, entity_out: Object.values(at), num: had.link }, 'l.id, l.entity_out, l.value') : [], same = !!had && !!v && had.id === v.id;
  if (had && !same) await mench.takeBack(run, here.site, had.conn || here.by, [had.link, ...said.map(l => N(l.id))]);
  if (!v) return had ? had.link : 0;
  const link = same && had ? had.link : await mench.write(run, here.site, here.by, INVOICED, { entity_in: here.who, intent_in: here.start, intent_out: here.root, value: v.id });
  await mench.facts(run, here.site, here.by, factsOf(at, here, link, v, state), { num: true });
  if (paid && !said.some(l => N(l.entity_out) === at.stands && whole(STATES.rest(l.value)))) await mench.write(run, here.site, here.by, paid.type, { entity_in: here.who, intent_in: here.start, intent_out: here.root, value: paid.value });
  return link;
}
/** Those that stand as one text of ten lines, as they were first kept, said link by link at the moment they were made. Gives how many
 *  @param {Mench.Query} q @param {(work: (run: Mench.Query) => Promise<any>) => Promise<any>} write @param {(word: string) => string} state */
async function settle(q, write, state) {
  let n = 0; if (Object.keys(await at$(q)).length < Object.keys(LISTS).length) return 0;
  for (const r of (await every(q, { like: '%\n%' })).reverse()) {      // (the oldest first, so that they stay in their order)
    const [id, number, status, amount, print, url, left, due, lines, at] = String(r.value).split('\n').map(x => x.trim()), here = { site: N(r.site), by: N(r.creator), who: N(r.entity_in), start: r.intent_in, root: r.intent_out }, [currency, total] = amount.split(' ');
    const v = { number, status, currency, total, print, url, left, due, holds: [...String(lines || '').matchAll(/(\d+)x(\d+)/g)].map(m => [m[1], N(m[2])]) };
    await write(run => layer.when(at || r.time, 'PayPalInvoice', async () => { const link = await mench.write(run, here.site, here.by, INVOICED, { entity_in: here.who, intent_in: here.start, intent_out: here.root, value: id, replaces: N(r.id) }); await mench.facts(run, here.site, here.by, factsOf(await at$(run), here, link, v, state), { num: true }); })); n++;
  }
  return n;
}
module.exports = { LISTS, STATES, factsOf, read, find, keep, settle, money };
