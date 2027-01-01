// @ts-check
// What one of each currency is worth in US dollars, so that money in several adds up to one sum. What Mench is, in full: https://mench.com/about
'use strict';
/* The rates stand on Mench, under @ExchangeRates: a link to each currency, whose value is how many US dollars one of it is worth ("0.69667"), and whose number is the day that was so (its first second, UTC). A new
   rate is a new link in the place of the one before it, so what a currency was worth on any day stays on record.

   A rate is the average of what the central banks of the world published for that day, as Frankfurter works it out (https://frankfurter.dev): open, without a key, and told nothing but which
   currencies are asked for. @JobExchangeRates reads again the ones that stand there. A currency somebody's money is in, and that has no rate yet, is read as it is asked for the first time. Which
   currencies there are is what @PaymentCurrency lists, each by its three letters.

     of(['CAD', 'USD'])    a Map: the letters of every currency there is → { id, code, handle, name, cover, worth, day }. One that nobody has a rate for has no `worth`
     read()                the work of the job → what it wrote, in a few words, or '' where every rate is still the same
     inDollars(cents, c)   so many cents of a currency, as cents of a US dollar; null where it has no rate */
const mench = require('../interactions'), entities = require('../entities'), born = require('../born'), together = require('../together'), outbound = require('../outbound'), { made } = require('../memory');
const { INCLUDE, CURRENCIES } = require('../ids');
const SOURCE = 'https://api.frankfurter.dev/v2/rates', USD = 'USD', N = Number, DAY = /^\d{4}-\d{2}-\d{2}$/;
const AGAIN = 60000, WAIT = 5000;                            // how soon a source that did not answer is asked again because a page wants a rate, and how long that page waits for it

/** @typedef {{ id: number, code: string, handle: string, name: string, cover: string, worth?: number, day?: string, link?: number }} Currency */
/** what the link of a currency says, as whoever wrote it: a rate, and its day where there is one @param {{ value?: any, num?: any }} l */
function rateOf(l) { const worth = N(String(l.value || '').trim()); return worth > 0 && Number.isFinite(worth) ? { worth, day: N(l.num) > 0 ? new Date(N(l.num) * 1000).toISOString().slice(0, 10) : '' } : {}; }
/** a rate as it is kept: as many digits as an estimate has use for @param {number} worth @param {string} day */
const said = (worth, day) => ({ value: String(N(worth.toPrecision(5))), num: Date.parse(day) / 1000 });
/** @param {number} cents @param {Currency | undefined} c */
const inDollars = (cents, c) => (c && c.worth ? Math.round(cents * c.worth) : null);

/** `site` and `by`: where the rates are written, and in whose name. `moved`: Mench was written on. `turn`: has the job do its work now. `ask`: how the source is asked
    @param {{ q: Mench.Query, pool: any, site: () => number, by: () => Promise<number>, moved?: () => Promise<any>, turn?: () => Promise<any>, ask?: any, now?: () => number }} at */
const rates = ({ q, pool, site, by, moved = async () => {}, turn, ask = outbound.call, now = Date.now }) => {
  const wanted = /** @type {Set<string>} */ (new Set()); let tried = 0, busy = /** @type {Promise<any> | null} */ (null);
  const look = () => made('what each currency is worth', async () => {
    const at = N(await born.idOf(q, 'ExchangeRates').catch(() => 0)) || 0, rows = at ? await mench.links(q, { entity_in: at, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'id, entity_out, num, value', 'id + 0') : [], had = new Map(rows.map(l => [N(l.entity_out), { link: N(l.id), ...rateOf(l) }]));
    const all = (await entities.under(q, CURRENCIES)).map(c => ({ id: c.id, code: c.value.trim().toUpperCase(), handle: c.handle, name: c.name, cover: c.cover })).filter(c => /^[A-Z]{3}$/.test(c.code));
    return { at, by: /** @type {Map<string, Currency>} */ (new Map(all.map(c => [c.code, c.code === USD ? { ...c, worth: 1, day: '' } : { ...c, ...had.get(c.id) }]))) };
  });
  /** @param {string[]} codes */
  async function of(codes) {
    const { at, by: there } = await look(), lacks = codes.filter(c => there.has(c) && !(/** @type {Currency} */ (there.get(c)).worth)); if (!at || !lacks.length || !turn) return there;
    for (const c of lacks) wanted.add(c);
    if (!busy && now() - tried > AGAIN) { tried = now(); busy = turn().catch(() => {}).finally(() => { busy = null; }); }
    if (busy) await Promise.race([busy, new Promise(done => { setTimeout(done, WAIT).unref(); })]);
    return (await look()).by;
  }
  async function read() {
    const { at, by: there } = await look(), codes = [...there.values()].filter(c => c.code !== USD && (c.link || wanted.has(c.code))).map(c => c.code); if (!at || !codes.length) return '';
    const r = await ask(SOURCE + '?base=' + USD + '&quotes=' + codes.join(','), { ms: 15000 }); if (r.status !== 200 || !Array.isArray(r.data)) throw new Error('frankfurter.dev gave no rates (' + (r.status || 'no answer') + ')');
    const fresh = r.data.flatMap((/** @type {any} */ x) => { const c = x && x.base === USD && codes.includes(x.quote) ? there.get(x.quote) : null, now$ = c && N(x.rate) > 0 && DAY.test(x.date) ? said(1 / N(x.rate), x.date) : null; return c && now$ && (N(now$.value) !== c.worth || x.date !== c.day) ? [{ c, day: x.date, ...now$ }] : []; });
    if (fresh.length) { const who = await by(); await together(pool, run => mench.writeAll(run, site(), who, fresh.map((/** @type {any} */ x) => ({ type: INCLUDE, entity_in: at, entity_out: x.c.id, num: x.num, value: x.value, ...(x.c.link ? { replaces: x.c.link } : {}) })))); await moved(); }
    wanted.clear(); return fresh.map((/** @type {any} */ x) => x.c.code + ' ' + x.value + ' ' + x.day).join(', ');
  }
  return { of, read };
};
module.exports = Object.assign(rates, { rateOf, said, inDollars, USD });
