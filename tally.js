// @ts-check
// What an answer took and what that cost, as the lines it ends with. What Mench is, in full: https://mench.com/about
'use strict';
/* Pure: no ledger is read here. A price is what the ledger's lists say of one version, for a million tokens, one picture, one second of
   video or one search; `use` is what a service counted. The tokens, the pictures, the video and the searches of one answer each have a
   price of their own, and what they come to is added up, one total for each currency. */
const N = Number;

/** What one part of an answer cost: its tokens, or its pictures, its seconds of video, its searches. Null where its price is not known.
    What came with tokens (the searches made on the way to them) is a part of its own and is not asked of the tokens' price
    @param {any} p @param {any} u @returns {number | null} */
function costOf(p, u) {
  if (!p || !u) return null;
  const tokens = u.input !== undefined || u.output !== undefined;
  let c = 0;
  if (tokens) {
    if (p.input === undefined) return null;
    // what was read from the maker's cache, and what was written to it, are part of the input and priced by their own
    // lists (@CachedInputPrice, @CacheWritePrice); a version those lists do not hold pays the input price for them
    const all = N(u.input || 0), cached = Math.min(N(u.cached || 0), all), wrote = Math.min(N(u.wrote || 0), all - cached);
    return ((all - cached - wrote) * p.input + cached * (p.cached === undefined ? p.input : p.cached) + wrote * (p.wrote === undefined ? p.input : p.wrote) + N(u.output || 0) * p.output) / 1e6;
  }
  if (u.images) { if (p.each === undefined) return null; c += u.images * p.each; }
  if (u.seconds) { if (p.second === undefined) return null; c += u.seconds * p.second; }
  if (u.searches) { if (p.search === undefined) return null; c += u.searches * p.search; }
  return c;
}
/** an amount as the ledger writes it: six decimals at the most @param {number} x */
const amount = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s || '0'; };

/** The lines an answer ends with: what it took (tokens, pictures, seconds of video, searches) and, for each currency its parts are
    priced in, what that cost: one total per answer. f: the entities each is written as (apps/3895805.costs.js, fields)
    @param {any} f @param {{ used: any, price: any }} text @param {{ kind: string, use: any, price: any }[]} media @returns {string[]} */
function tally(f, text, media) {
  /** @type {string[]} */ const out = [];
  const u = text.used, sum = (kind, what) => media.filter(x => x.kind === kind).reduce((t, x) => t + N(x.use[what]), 0), says = (to, n) => { if (to && n) out.push('@' + to.handle + ' ' + n); };
  if (u && f.input && f.output) out.push('@' + f.input.handle + ' ' + u.input, '@' + f.output.handle + ' ' + u.output);
  if (u) { says(f.cached, u.cached); says(f.wrote, u.wrote); }
  says(f.image, media.filter(x => x.kind === 'image').length); says(f.video, Math.round(sum('video', 'seconds') * 10) / 10); says(f.search, sum('search', 'searches'));
  /** @type {Map<number, number>} */ const sums = new Map();
  const add = (currency, c) => { if (c !== null) sums.set(currency, (sums.get(currency) || 0) + c); };
  // a service that says what it charged for the answer is taken at its word, in US dollars (@OpenRouter); any other is priced from the ledger's lists
  if (u && u.cost !== undefined && f.usd) add(N(f.usd.id), u.cost); else if (u && text.price) add(text.price.currency, costOf(text.price, u));
  for (const x of media) if (x.price) add(x.price.currency, costOf(x.price, x.use));
  for (const [currency, c] of sums) { const to = f.costs.find(x => x.currency.id === currency); if (to) out.push('@' + to.handle + ' ' + amount(c)); }
  return out;
}
/* ---------- the lines that say who asked, and who paid ----------
   On every intent of an answer a line names the member who asked, and says by an entity (named.js) with whose key:
     asked    with their own
     shared   with one shared with a space. A second line names the member whose key it is (paid), and the cost is theirs: every sum of what a member's answers cost counts
              the intents that name them with asked or paid
     billed   who the answer is for (a space, a listing, an owner): what AI Usage splits costs by
     agent    the agent it was written as (apps/7694826.js), so that a reply to it is answered as the agent again */
const SAID = require('./named')({ asked: 'AskedWithOwnKey', shared: 'AskedWithSharedKey', paid: 'PaidWithSharedKey', billed: 'BilledForAnswer', agent: 'AnsweredAsAgent' },
  { was: { asked: 'asked, with their own key', shared: 'asked, with a shared key', paid: 'paid, with a key they share', billed: 'is billed for this answer', agent: 'answered as this agent' } });
const PAYS = () => SAID.all('asked', 'paid'), ASKS = () => SAID.all('asked', 'shared');      // the values to ask with
const SAYS = { has: (/** @type {any} */ v) => !!SAID.of(v), [Symbol.iterator]: () => SAID.all()[Symbol.iterator]() };         // what such a line says of whom it names is no part of what the answer says, and no reference to them (context.js)

module.exports = { costOf, amount, tally, SAID, PAYS, ASKS, SAYS };
