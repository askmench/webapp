// App 7966811 on mench.com: Guest Stay (@GuestStay): the deposit: a card a guest leaves before they arrive, for what is broken or missing. What Mench is, in full: https://mench.com/about
'use strict';
/* A guest who pays the host themselves is asked for it where whoever runs the space says so. Nothing is charged as they leave the card, and nothing is held on it.

     how much      `num` of the Include from @GuestStayDeposit to the space, in hundredths of the currency of the stay
     the card      is entered on Stripe's own page, which says how much may be charged, for what and until when, and is kept there for a customer made for this stay alone. Mench holds, in an Include from @GuestStayDeposit
                   to the stay written as the guest, that customer, the most they agreed to and, once there is a card, its brand, its last four digits and what Stripe calls it. `num`: the connection
     a charge      is made by whoever runs the space, confirmed, with what it is for: from the day the guest arrives until their page closes, and all of them together no more than the guest agreed to. Each is said of the stay
                   (@GuestStayCharge: `num` how much, the value what it was for), and the guest reads it on their page. What Stripe calls the payment stands beside it (@BillingPaymentAtStripe, `num` the link that says the charge). Where an answer of Stripe was lost, Stripe is asked first whether the charge was taken
     the end       as their page closes, and once the stay is called off, the card is taken off that customer, and what Mench says of it is taken back (drop) */
const mench = require('../interactions'), born = require('../born'), { unitsOf, centsOf } = require('./20326');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids'), N = Number;
const TYPED = require('../numbers')({ why: 'CharactersInAValue' });      // how long what is typed may be: its window says the same
// what a link says of a card: { cus, most, brand, last4, pm, next: the most they agree to with the card they are leaving now }, those of the card '' while there is none; null where it says none
const cardOf = value => { const [cus, most, brand = '', last4 = '', pm = '', next] = String(value || '').split(' '); return /^cus_\w+$/.test(cus) ? { cus, most: N(most) || 0, brand, last4, pm, next: N(next) || 0 } : null; };
const said = k => [k.cus, k.most, ...(k.pm ? [k.brand || 'card', k.last4 || '0000', k.pm, ...(k.next ? [k.next] : [])] : [])].join(' ');
const money = (cents, cur) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100); } catch (e) { return (cents / 100).toFixed(2) + ' ' + cur; } };

/* step()  the number of @GuestStayDeposit.  account(p)  the Stripe connection the guests of a space pay into.  askAt(connection)  a way to ask it.  put(site, s, x, value, num)  written as the guest, in place of what stood there */
module.exports = ({ q, pub, step, account, askAt, put, log = () => {}, now = Date.now }) => {
  const Say = pub.Say, busy = new Set(), kept = async (s, who) => (step() ? (await mench.links(q, { entity_type: INCLUDE, entity_in: step(), entity_out: s.id, alone: true, entity_creator: who }, 'l.id, l.value, l.num', 'l.id DESC', 1))[0] : null) || null;
  const heard = async does => { try { return await does(); } catch (e) { if (e && e.kind) throw new Say(String(e.message).slice(0, 300)); throw e; } };      // what Stripe says no with, said to whoever asked
  const clear = async (c, cus, but = '') => { for (const card of await c.cards(cus)) if (card.id !== but) await c.detach(card.id); };
  /* A page of Stripe's own to leave a card on: its address. `cents`, `cur`: the most that may be charged; `until`: the last day it may be, in words; `name`: how the host finds the guest at Stripe; `back`: the address of the page of the stay */
  async function start(site, s, x, { cents, cur, until, name, back }) {
    const acc = await account(s.p), c = acc && await askAt(N(acc.id)); if (!c) throw new Say(Sx('SayCannotTakeACardAtTheMomentWriteToThemWhereYo24px', "{} cannot take a card at the moment. Write to them where you booked", s.p.name)); const had = await kept(s, x.who), old = had && N(had.num) === N(acc.id) ? cardOf(had.value) : null;
    return heard(async () => {
      const cus = old ? old.cus : String(((await c.newCustomer({ name, company: 'stay-' + s.id })) || {}).id || ''), r = cus ? await c.setup({ customer: cus, back: back + '?back=1', away: back + '?back=0', says: Sx('SayMayChargeThisCardUpToForWhatIsBrokenOrMissin6zxd', "{} may charge this card up to {} for what is broken or missing, until {}. Nothing is charged now.", s.p.name, money(cents, cur), until) }) : null;
      if (!r || !r.url) throw new Say(Sx('SayStripeDidNotGiveAPageToLeaveACardOn', "{Stripe} did not give a page to leave a card on")); const k = !old || !old.pm ? { cus, most: cents } : { ...old, next: cents === old.most ? 0 : cents }; if (!old || said(k) !== had.value) await put(site, s, x, said(k), N(acc.id));
      if (had && !old) { const was = cardOf(had.value), by = was && await askAt(N(had.num)); if (by) await clear(by, was.cus).catch(e => log('[gueststay] a card at the account the space had before is still kept: ' + String(e && e.message).slice(0, 120))); }
      return String(r.url);
    });
  }
  // whether they left a card by now: it is written, with the most they agreed to, and one they left before is taken off. true where something changed
  async function look(site, s, x) {
    const l = await kept(s, x.who), k = l && cardOf(l.value), c = k && await askAt(N(l.num)); if (!c) return false; const [card] = await c.cards(k.cus); if (!card || card.id === k.pm) return false;
    await put(site, s, x, said({ cus: k.cus, most: k.next || k.most, brand: card.brand.replace(/\s+/g, ''), last4: card.last4, pm: card.id }), N(l.num)); await clear(c, k.cus, card.id).catch(e => log('[gueststay] a card that was replaced is still kept: ' + String(e && e.message).slice(0, 120))); log('[gueststay] the guest of entity ' + s.id + ' left a card'); return true;
  }
  // what was charged of the deposits of these stays, by whoever runs the space: Map(a stay → [{ cents, why, time }]), the oldest first
  async function charges(ids, runners) {
    const at = N(await born.idOf(q, 'GuestStayCharge').catch(() => 0)), out = new Map(ids.map(id => [id, []])); if (!at || !ids.length) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: at, entity_out: ids, alone: true, entity_creator: runners }, 'l.entity_out, l.num, l.value, c.time', 'l.id')) out.get(N(l.entity_out)).push({ cents: N(l.num) || 0, why: String(l.value || '').replace(/^pi_\w+\s*/, ''), time: l.time });
    return out;
  }
  // A charge, by somebody who runs the space and confirmed it: `cents` in `cur`, and `why`, what it is for. `home`: what the guest knows the home by
  async function charge(site, me, s, x, { cur, cents, why, home }) {
    const at = N(await born.idOf(q, 'GuestStayCharge').catch(() => 0)), l = await kept(s, x.who), k = l && cardOf(l.value); if (!at || !k || !k.pm) throw new Say(Sx('SayThatGuestLeftNoCard', "That {guest} left no card"));
    const words = String(why || '').replace(/\s+/g, ' ').trim().slice(0, TYPED.why); if (words.length < 3) throw new Say(Sx('SaySayWhatItIsForTheGuestReadsIt1wqb', "Say what it is for: the {guest} reads it")); if (!Number.isInteger(cents) || cents < 100) throw new Say(Sx('SaySayHowMuch1OrMore8n1u', "Say how much, 1 or more"));
    if (busy.has(s.id)) throw new Say(Sx('SaySomebodyIsChargingThatDepositRightNow', "Somebody is charging that deposit right now")); busy.add(s.id);
    try {
      const done = (await charges([s.id], [...s.p.runners])).get(s.id), left = k.most - done.reduce((n, d) => n + d.cents, 0); if (cents > left) throw new Say(left > 0 ? Sx('SayIsLeftOfTheDeposit87kw', "{} is left of the deposit", money(left, cur)) : Sx('SayNothingIsLeftOfTheDeposit', "Nothing is left of the deposit"));
      const c = await askAt(N(l.num)); if (!c) throw new Say(Sx('SayStripeCannotBeAskedThroughThatConnectionLook2sc3', "{Stripe} cannot be asked through that {connection}. Look at it in {Connectors}")); const id = 'deposit-' + s.id + '-' + (done.length + 1);
      const pi = await heard(async () => (await c.paymentOf(k.cus, id, Math.floor(now() / 1000) - 60 * 86400)) || c.charge({ amount: unitsOf(cents, cur), currency: cur, customer: k.cus, pm: k.pm, description: (home + ': ' + words).slice(0, 300), invoice: id, once: ['mench', id, cents, Math.floor(now() / 6e5)].join('-') }));
      if (!pi || pi.status !== 'succeeded') throw new Say(Sx('SayStripeDidNotTakeIt273e', "{Stripe} did not take it: {}", String((pi && pi.status) || '').replace(/_/g, ' ')));
      const link = await mench.write(q, site.id, me.id, INCLUDE, { entity_in: at, entity_out: s.id, num: pi.amount ? centsOf(N(pi.amount), cur) : cents, value: words }), its = N(await born.idOf(q, 'BillingPaymentAtStripe').catch(() => 0));
      if (its) await mench.write(q, site.id, me.id, INCLUDE, { entity_in: its, entity_out: s.id, num: link, value: String(pi.id) }); log('[gueststay] member ' + me.id + ' charged the deposit of entity ' + s.id);
    } finally { busy.delete(s.id); }
  }
  // the end of it: `l`, the link that says a card. The card is taken off at Stripe, and the link taken back. false where Stripe cannot be asked: at the next turn
  async function drop(site, l) { const k = cardOf(l.value), c = k && await askAt(N(l.num)); if (!c) return false; await clear(c, k.cus); await mench.takeBack(q, site.id, N(l.creator), [N(l.id)]); return true; }
  return { start, look, charges, charge, drop };
};
Object.assign(module.exports, { cardOf, said, money });
