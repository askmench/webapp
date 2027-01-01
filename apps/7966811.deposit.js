// App 7966811 on mench.com: Guest Stay (@GuestStay): the deposit: a card a guest leaves before they arrive, for what is broken or missing. What Mench is, in full: https://mench.com/about
'use strict';
/* A guest who pays the host themselves is asked for it where whoever runs the space says so. Nothing is charged as they leave the card, and nothing is held on it.

     how much      `num` of the Include from @GuestStayDeposit to the space, in hundredths of the currency of the stay
     the card      is entered on Stripe's own page, which says how much may be charged, for what and until when, and is kept there for a customer made for this stay alone. Mench holds of it, each an Include to the stay
                   written as the guest:
                     @StripeCustomer      that customer, the Stripe connection its number
                     @GuestStayDeposit    the most they agreed to, its number in hundredths, and what the card is known by (Visa 4242). While they are on the way to leave one, what they agree to with it stands there
                                          without a card, beside the one that is left already
                     @BillingCards        what Stripe calls the card, the connection its number
     a charge      is made by whoever runs the space, or was given @MayChargeDeposits and is in it, confirmed, with what it is for: from the day the guest arrives until their page closes, and all of them together no more than the guest agreed to. Each is said of the stay
                   (@GuestStayCharge: `num` how much, the value what it was for), and the guest reads it on their page. What Stripe calls the payment stands beside it (@BillingPaymentAtStripe, `num` the link that says the charge). Where an answer of Stripe was lost, Stripe is asked first whether the charge was taken
     the end       as their page closes, and once the stay is called off, the card is taken off that customer, and what Mench says of it is taken back (drop) */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { unitsOf, centsOf } = require('./20326');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids'), { wrote } = require('../rights'), N = Number;
const TYPED = require('../numbers')({ why: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
const nameOf = card => (String(card.brand || 'card').replace(/^./, c => c.toUpperCase()) + ' ' + (card.last4 || '0000')).trim();      // what a card is known by
const money = (cents, cur) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100); } catch (e) { return (cents / 100).toFixed(2) + ' ' + cur; } };

/* step()  the number of @GuestStayDeposit.  account(p)  the Stripe connection the guests of a space pay into.  askAt(connection)  a way to ask it */
module.exports = ({ q, pool, pub, step, account, askAt, log = () => {}, now = Date.now }) => {
  const Say = pub.Say, busy = new Set();
  /* What a guest left of a stay: { cus: the customer, acc: the connection it is one of, pm: what Stripe calls the card, '' while there is none, most: the most they agreed to, next: what they agree to with the one they are
     on the way to leave, at, links: by what each says }. null where they left nothing */
  async function kept(s, who, run = q) {
    const [cus = 0, pm = 0] = (await Promise.all(['StripeCustomer', 'BillingCards'].map(h => born.idOf(q, h)))).map(N), at = { deposit: step(), cus, pm }; if (!at.deposit || !at.cus || !at.pm) return null;
    const rows = await mench.links(run, { entity_type: INCLUDE, entity_in: Object.values(at), entity_out: s.id, alone: true, entity_creator: who }, 'l.id, l.entity_in, l.num, l.value', 'l.id'), of = id => rows.filter(l => N(l.entity_in) === id);
    const links = { cus: of(at.cus), pm: of(at.pm), card: of(at.deposit).filter(l => l.value), way: of(at.deposit).filter(l => !l.value) }, last = k => links[k][links[k].length - 1] || {};
    return { at, links, cus: last('cus').value || '', acc: N(last('cus').num) || 0, pm: links.card.length ? last('pm').value || '' : '', most: N(last('card').num) || 0, next: N(last('way').num) || 0 };
  }
  /* ...and says anew what it is from now on, all of it in one change, in place of what each said: { cus, pm, card, way }, each [number, value], or null where it says so no more */
  const say = (site, s, who, k, now$) => together(pool, async run => { const gone = [], put = [];
    for (const [what, to] of Object.entries(now$)) { const had = k.links[what].map(l => N(l.id)), last = to ? had.pop() : undefined; gone.push(...had); if (to) put.push({ type: INCLUDE, entity_in: k.at[what] || k.at.deposit, entity_out: s.id, num: to[0], value: to[1], replaces: last }); }
    await mench.takeBack(run, site.id, who, gone); await mench.writeAll(run, site.id, who, put); });
  const heard = async does => { try { return await does(); } catch (e) { if (e && e.kind) throw new Say(String(e.message).slice(0, 300)); throw e; } };      // what Stripe says no with, said to whoever asked
  const clear = async (c, cus, but = '') => { for (const card of await c.cards(cus)) if (card.id !== but) await c.detach(card.id); };
  /* A page of Stripe's own to leave a card on: its address. `cents`, `cur`: the most that may be charged; `until`: the last day it may be, in words; `name`: how the host finds the guest at Stripe; `back`: the address of the page of the stay */
  async function start(site, s, x, { cents, cur, until, name, back }) {
    const acc = await account(s.p), c = acc && await askAt(N(acc.id)), had = c && await kept(s, x.who); if (!had) throw new Say(Sx('SayCannotTakeACardAtTheMomentWriteToThemWhereYo24px', "{} cannot take a card at the moment. Write to them where you booked", s.p.name)); const same = !!had.cus && had.acc === N(acc.id);
    return heard(async () => {
      const cus = same ? had.cus : String(((await c.newCustomer({ name, company: 'stay-' + s.id })) || {}).id || ''), r = cus ? await c.setup({ customer: cus, back: back + '?back=1', away: back + '?back=0', says: Sx('SayMayChargeThisCardUpToForWhatIsBrokenOrMissin6zxd', "{} may charge this card up to {} for what is broken or missing, until {}. Nothing is charged now.", s.p.name, money(cents, cur), until) }) : null;
      if (!r || !r.url) throw new Say(Sx('SayStripeDidNotGiveAPageToLeaveACardOn', "{Stripe} did not give a page to leave a card on")); await say(site, s, x.who, had, { way: [cents, undefined], ...(same ? {} : { cus: [N(acc.id), cus], card: null, pm: null }) });
      if (!same && had.cus) { const by = await askAt(had.acc); if (by) await clear(by, had.cus).catch(e => log('[gueststay] a card at the account the space had before is still kept: ' + String(e && e.message).slice(0, 120))); }
      return String(r.url);
    });
  }
  // whether they left a card by now: it is written, with the most they agreed to, and one they left before is taken off. true where something changed
  async function look(site, s, x) {
    const k = await kept(s, x.who), c = k && k.cus && await askAt(k.acc); if (!c) return false; const [card] = await c.cards(k.cus); if (!card || card.id === k.pm) return false;
    await say(site, s, x.who, k, { card: [k.next || k.most, nameOf(card)], pm: [k.acc, card.id], way: null }); await clear(c, k.cus, card.id).catch(e => log('[gueststay] a card that was replaced is still kept: ' + String(e && e.message).slice(0, 120))); log('[gueststay] the guest of entity ' + s.id + ' left a card'); return true;
  }
  // what was charged of the deposits of these stays, by whoever runs the space that looks after them (`p`), or could charge one as they did: Map(a stay → [{ cents, why, time }]), the oldest first
  async function charges(ids, p) {
    const at = N(await born.idOf(q, 'GuestStayCharge').catch(() => 0)), out = new Map(ids.map(id => [id, []])); if (!at || !ids.length) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: at, entity_out: ids, alone: true, if: await wrote('l', 'MayChargeDeposits', p.runners, undefined, p.id) }, 'l.entity_out, l.num, l.value, c.time', 'l.id')) out.get(N(l.entity_out)).push({ cents: N(l.num) || 0, why: String(l.value || '').replace(/^pi_\w+\s*/, ''), time: l.time });
    return out;
  }
  // A charge, by somebody who runs the space, or was given that, and confirmed it: `cents` in `cur`, and `why`, what it is for. `home`: what the guest knows the home by
  async function charge(site, me, s, x, { cur, cents, why, home }) {
    const at = N(await born.idOf(q, 'GuestStayCharge').catch(() => 0)), k = await kept(s, x.who); if (!at || !k || !k.pm) throw new Say(Sx('SayThatGuestLeftNoCard', "That {guest} left no card"));
    const words = String(why || '').replace(/\s+/g, ' ').trim().slice(0, TYPED.why); if (words.length < 3) throw new Say(Sx('SaySayWhatItIsForTheGuestReadsIt1wqb', "Say what it is for: the {guest} reads it")); if (!Number.isInteger(cents) || cents < 100) throw new Say(Sx('SaySayHowMuch1OrMore8n1u', "Say how much, 1 or more"));
    if (busy.has(s.id)) throw new Say(Sx('SaySomebodyIsChargingThatDepositRightNow', "Somebody is charging that deposit right now")); busy.add(s.id);
    try {
      const done = (await charges([s.id], s.p)).get(s.id), left = k.most - done.reduce((n, d) => n + d.cents, 0); if (cents > left) throw new Say(left > 0 ? Sx('SayIsLeftOfTheDeposit87kw', "{} is left of the deposit", money(left, cur)) : Sx('SayNothingIsLeftOfTheDeposit', "Nothing is left of the deposit"));
      const c = await askAt(k.acc); if (!c) throw new Say(Sx('SayStripeCannotBeAskedThroughThatConnectionLook2sc3', "{Stripe} cannot be asked through that {connection}. Look at it in {Connectors}")); const id = 'deposit-' + s.id + '-' + (done.length + 1);
      const pi = await heard(async () => (await c.paymentOf(k.cus, id, Math.floor(now() / 1000) - 60 * 86400)) || c.charge({ amount: unitsOf(cents, cur), currency: cur, customer: k.cus, pm: k.pm, description: (home + ': ' + words).slice(0, 300), invoice: id, once: ['mench', id, cents, Math.floor(now() / 6e5)].join('-') }));
      if (!pi || pi.status !== 'succeeded') throw new Say(Sx('SayStripeDidNotTakeIt273e', "{Stripe} did not take it: {}", String((pi && pi.status) || '').replace(/_/g, ' ')));
      const link = await mench.write(q, site.id, me.id, INCLUDE, { entity_in: at, entity_out: s.id, num: pi.amount ? centsOf(N(pi.amount), cur) : cents, value: words }), its = N(await born.idOf(q, 'BillingPaymentAtStripe').catch(() => 0));
      if (its) await mench.write(q, site.id, me.id, INCLUDE, { entity_in: its, entity_out: s.id, num: link, value: String(pi.id) }); log('[gueststay] member ' + me.id + ' charged the deposit of entity ' + s.id);
    } finally { busy.delete(s.id); }
  }
  // the end of it, for a stay and its guest: the card is taken off at Stripe, and what says so taken back. false where Stripe cannot be asked: at the next turn
  async function drop(site, s, who) { const k = await kept(s, who), c = k && k.cus && await askAt(k.acc); if (!c) return false; await clear(c, k.cus); await say(site, s, who, k, { card: null, way: null, pm: null, cus: null }); return true; }
  return { start, look, charges, charge, drop };
};
Object.assign(module.exports, { money });
