// App 7970737 on mench.com: Upsells (@Upsells): what a guest can add to their stay where the home is free, what they asked for, and their card, held until somebody says yes. What Mench is, in full: https://mench.com/about
'use strict';
/* Four things a guest can have more of where the calendar has room, each an entity under @UpsellOffers: coming earlier on the day they arrive; leaving later on the day they go; the free nights beside their stay that are too few for anybody else
   to book; and a longer stay. And whatever else the space wrote down itself, a crib or a ride from the airport: each an intent of its own (apps/7970737.own.js, the key `own`).

     what is offered   an Include from one of the four to a space, by whoever runs it. For an hour, `num` is what it costs, in hundredths of the currency of the stay, and the value is the hour; for nights, `num` is how many of a hundred they cost
                       less. Where there is no such link, it is offered to nobody
     where it fits     is worked out from the calendar each time (apps/3900176.js room) and kept nowhere: earlier where nobody sleeps there the night before, later where nobody does the night they leave, and as many nights as are free right beside
                       the stay. Fewer than the listing takes at least are a gap: nobody else could book them
     what it costs     an hour, what whoever runs the space said. A night, what a night of this very stay costs, with its taxes and without the cleaning, less what they said
     who pays how      a guest who pays the host themselves (direct, apps/7930782.js) pays by card, where whoever runs the space chose a Stripe connection of it (an Include from @UpsellAccount). Everybody else booked on a channel that
                       wants what is added to a stay to go through it: they ask here, and whoever says yes sends them the change there
     the card          is entered on Stripe's own page and only held (apps/20326.js hold): nothing is taken before a person says yes. A hold that is let go, or that nobody answers in time, costs the guest nothing
     what was asked    an intent written as the guest, kept to the space: what it is, for which home and which stay, what it costs, and where the card is held. Which page at Stripe a guest was sent to is said of the stay (@UpsellPayment, the value
                       the page's number, `num` the connection), and what they ask is written once the card is held there: when they come back, or when @JobUpsellHolds looks
     where it stands   on the list of one of @UpsellStates for the space, put there by whoever runs it, or by the guest who called it off. The newest stands; on none, it waits

     what a yes does   where the guest booked with the host directly, and whoever says yes may change that reservation at its PMS, the same press changes it there too (apps/3900264.change.js): other nights at the price they were told, an
                       earlier or a later hour with its charge, or the charge alone. What that would be is said before (look), and asked of the PMS once more right before anything is taken from a card. Everybody else's is changed
                       where they booked, and one that could not be changed from here in the window of the reservation

   What a guest sees of it is a part of the page of their stay (apps/7966811.js), which hands on who they are. Genie AI is told what of it is possible for the guest it answers (lines). */
const mench = require('../interactions');
const together = require('../together'), named = require('../named'), spaces = require('../spaces');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { inert } = require('./7704290'), MENU = require('./7970737.menus'), { siteOf } = require('./3900264.bookings'), Own = require('./7970737.own');
const { INCLUDE, MENTION, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED } = require('../ids'), { within, wrote, byThen, no } = require('../rights');
const DECIDES = 'MayDecideUpsells';      // whoever was given it does here what whoever runs the space does, in the spaces they are in: all but choosing the account it is paid into (rights.js)
const N = Number, low = s => String(s || '').toLowerCase(), HOUR = /^([01]\d|2[0-3]):[03]0$/, own = of => Object.fromEntries(Object.entries(of).filter(([k]) => k !== '_'));
const OFFER = named(own(MENU.UpsellOffers)), STATE = named(own(MENU.UpsellStates)), SAYS = named({ app: 'Upsells', price: 'UpsellPrice', each: 'UpsellEachNight', paid: 'UpsellPayment', account: 'UpsellAccount', arrive: 'PMSCheckInDate', leave: 'PMSCheckOutDate' });
const MAY = require('../numbers')({ nights: 'MostNightsOffered', pays: 'MinutesToPayForAnUpsell', off: 'PercentOffAtTheMost', shown: 'UpsellsOnAPage', dollars: 'MostDollarsOfAnOffer' }), HOURS = new Set(['early', 'late']), DAY = 864e5;
const plus = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
const money = (cents, cur) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(cents / 100); } catch (e) { return (cents / 100).toFixed(2) + ' ' + cur; } };
const clock = at => { const [h, m] = String(at).split(':').map(N); return new Date(Date.UTC(2000, 0, 1, h, m || 0)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }); }, dayOf = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// what a night of this stay costs, in hundredths: with its taxes, and without the cleaning, which is not done once more. 0 where that is not known
const nightOf = b => { const sub = (b.total || 0) - (b.taxes || 0), share = sub > 0 ? Math.max(0, sub - (b.cleaning || 0)) / sub : 0; return b.nights > 0 ? Math.round((b.total || 0) * share / b.nights * 100) : 0; };
/* What can be added to a stay as the calendar stands: [{ key, side: of nights, 'after' or 'before' the stay; at: the hour; was: the hour without it; nights: how many at most; off: of a hundred; cents: what it costs, of nights each }].
   `b`: the stay and the room around it (apps/3900176.js room); `offers`: what its space offers (offersOf); `most`: how many nights at most */
function possible(b, offers, most) {
  const out = [], early = offers.get('early'), late = offers.get('late'), night = nightOf(b), before = b.day < b.in, going = b.day < b.out;
  if (early && before && b.first && (!b.from || early.at < b.from)) out.push({ key: 'early', at: early.at, was: b.from, cents: early.cents });
  if (late && going && b.last && (!b.till || late.at > b.till)) out.push({ key: 'late', at: late.at, was: b.till, cents: late.cents });
  for (const [side, free, may] of [['after', b.after, going], ['before', b.before, before]]) { const key = free < b.least ? 'gap' : 'longer', o = offers.get(key); if (may && free && o && night) out.push({ key, side, nights: Math.min(free, Math.max(most, 1)), off: o.off, cents: Math.round(night * (100 - o.off) / 100) }); }
  return out;
}
// one of those, chosen: { key, at, nights, side, day: the day they arrive or leave then, cents: what all of it costs }, or null where it is not possible (any more)
function chosen(b, list, { key, side = '', nights = 0, own = 0 }) {
  if (key === 'own') { const o = list.find(x => x.key === 'own' && x.own === N(own)); return o ? { key, own: o.own, title: o.title, at: '', nights: 0, side: '', day: b.in, cents: o.cents } : null; }
  const o = list.find(x => x.key === key && (x.side || '') === side); if (!o) return null; if (HOURS.has(key)) return { key, at: o.at, nights: 0, side: '', day: key === 'early' ? b.in : b.out, cents: o.cents };
  const n = Math.floor(N(nights)); return n >= 1 && n <= o.nights ? { key, at: '', nights: n, side, day: side === 'before' ? plus(b.in, -n) : plus(b.out, n), cents: o.cents * n } : null;
}
/* Nights that were asked for and are not in the calendar yet: the reservation still ends, or begins, where it did. `a`: what was asked (askedOf), `b`: the stay */
const aheadOf = (a, b) => (a.key === 'own' ? false : a.side === 'after' ? b.out < a.day : a.side === 'before' ? b.in > a.day : false);
/* What of those a guest can still ask for: not what they did already, for that day, nor what is the space's own while it waits for an answer (a second ride can be asked for once the first was agreed to); nor nights, or an hour, at an end of their stay that is about to move */
function left(list, asked, b) {
  const open = asked.filter(a => a.state !== 'no' && a.state !== 'off'), moves = side => open.some(a => a.side === side && aheadOf(a, b));
  return list.filter(o => (o.key === 'own' ? !asked.some(a => a.own === o.own && !a.state) : o.side ? !moves(o.side) : !moves(o.key === 'early' ? 'before' : 'after') && !open.some(a => a.key === o.key && a.day === (o.key === 'early' ? b.in : b.out))));
}
// whether the home is still free for what was asked
const fits = (b, a) => (a.key === 'own' ? true : a.key === 'early' ? b.first : a.key === 'late' ? b.last : (a.side === 'before' ? b.before : b.after) >= a.nights);
// it in a line, as the title of what was asked, and what the card statement and Stripe's page call it
const titleOf = (home, w) => w.key === 'own' ? home + ': ' + w.title : w.key === 'early' ? Sx('SayCheckInAtOn371a', "{}: check-in at {} on {}", home, clock(w.at), dayOf(w.day)) : w.key === 'late' ? Sx('SayCheckOutAtOn0e0s', "{}: check-out at {} on {}", home, clock(w.at), dayOf(w.day))
  : w.side === 'before' ? (w.nights === 1 ? Sx('Say1NightEarlierFrom6akr', "{}: 1 night earlier, from {}", home, dayOf(w.day)) : Sx('SayNightsEarlierFrom4byv', "{}: {} nights earlier, from {}", home, w.nights, dayOf(w.day))) : w.nights === 1 ? Sx('Say1MoreNightUntil33ex', "{}: 1 more night, until {}", home, dayOf(w.day)) : Sx('SayMoreNightsUntil3ace', "{}: {} more nights, until {}", home, w.nights, dayOf(w.day));

/* pms.ofApp(app), pms.clientFor(connection)  the connections of an app, and a way to ask one.  write(site, who, text)  an intent written as an entity that is no member.  direct(channels)  of which channels the guests pay the host themselves.
   changes  a reservation of the host's own changed at its PMS (apps/3900264.change.js): may, change.  remove  an intent taken back (apps/31912.js).
   stays  the page of a stay (apps/7966811.js), handed over once it is there (withStays): stayAt(handle), the stay and the space that looks after it, and minds(member), the spaces of a member that look after stays */
module.exports = ({ q, pool, pub, pms, portfolio, write, remove, changes = null, direct = async () => new Set(), log = () => {}, moved = () => {}, now = Date.now }) => {
  const Say = pub.Say, busy = new Set(), seen = new Map(); let stays = { stayAt: async () => null, minds: async () => [] }; const withStays = x => { stays = x; };
  const person = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  const known = of => of.keys().map(k => of.id(k)).filter(Boolean), owned = Own({ q, pool, pub, OFFER, SAYS, remove, log });

  /* ---------- what a space offers, and the account its guests pay into ---------- */
  async function offersOf(p) {
    const got = new Map(); for (const l of known(OFFER).length ? await mench.links(q, { entity_type: INCLUDE, entity_in: known(OFFER), entity_out: p.id, alone: true, if: await wrote('l', DECIDES, p.runners, undefined, p.id) }, 'l.entity_in, l.num, l.value', 'l.id') : []) {
      const key = OFFER.keys().find(k => OFFER.id(k) === N(l.entity_in)), n = N(l.num) || 0; if (key === 'own') continue; if (!HOURS.has(key)) got.set(key, { off: Math.min(MAY.off, n) }); else if (HOUR.test(l.value)) got.set(key, { cents: n, at: l.value }); }
    return new Map(OFFER.keys().filter(k => got.has(k)).map(k => [k, got.get(k)]));
  }
  // what can be added to a stay, all of it: as the calendar stands, and of what the space offers itself
  const addable = async (p, b) => { const [offers, own] = await Promise.all([offersOf(p), owned.all(p)]); return [...possible(b, offers, MAY.nights), ...owned.fitting(p, own, b)]; };
  // the Stripe connections of a space: money of its guests goes to the space that looks after them, and to no other
  const accountsOf = async p => (await pms.ofApp('Stripe').catch(() => [])).filter(c => N(c.company) === p.id || (c.spaces || []).map(N).includes(p.id));
  async function accountOf(p) {
    const at = SAYS.id('account'), all = at ? await accountsOf(p) : [], [l] = all.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: all.map(c => N(c.id)), alone: true, entity_creator: [...p.runners] }, 'l.entity_out', 'l.id DESC', 1) : [];
    return l ? all.find(c => N(c.id) === N(l.entity_out)) : null;
  }
  const askAt = async id => { try { return await pms.clientFor(id); } catch (e) { if (e instanceof Say) return null; throw e; } };
  // a page at Stripe as it stands: { pi: the payment, state: 'held' | 'taken' | 'gone' | 'open', cents, cur, until: when the hold ends, card, meta }. Asked again after a minute at most
  async function heldAt(conn, cs, fresh = false) {
    const had = seen.get(cs); if (had && !fresh && now() - had.at < 60000) return had.s; const c = await askAt(conn); if (!c) return null;
    let r; try { r = await c.held(cs); } catch (e) { if (e && e.kind) { log('[upsells] Stripe did not say how a hold stands: ' + String(e.message).slice(0, 160)); return null; } throw e; }
    if (seen.size > 500) seen.clear(); seen.set(cs, { at: now(), s: r }); return r;
  }

  /* ---------- what guests asked for ---------- */
  /* Of a space, or of one stay of it, the newest first: [{ id, tag, time, who: the guest's entity, key, own and title: which of the space's own it is, side, at, nights, day, cents, cur, cs, conn, stay, state, by, when }]. An intent counts that names @Upsells, is kept to the space, and was
     written as an entity one of its connections brought in: a member's own words are no guest's */
  async function askedOf(p, stay = 0) {
    const app = SAYS.id('app'); if (!app) return [];
    const kept = `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = ${ONLY} AND o.entity_in = :space AND o.entity_out IS NULL AND o.intent_out IS NULL)`, its = stay ? ` AND EXISTS (SELECT 1 FROM mench.active_links b WHERE b.intent_in = l.intent_in AND b.entity_type = ${MENTION} AND b.entity_in = :stay AND b.entity_out IS NULL AND b.intent_out IS NULL)` : '';
    const rows = await mench.links(q, { with: { p: 'intent_in', c: 'id', u: 'p.entity_creator' }, entity_type: MENTION, entity_in: app, entity_out: mench.NONE, intent_out: mench.NONE, 'u.entity_creator': [...p.conns], if: kept + its, given: { space: p.id, ...(stay ? { stay } : {}) } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, c.time', 'l.id DESC', MAY.shown); if (!rows.length) return [];
    const then = await byThen(DECIDES, p.id), ids = rows.map(r => N(r.id)), said = new Map(ids.map(id => [id, []])), at = new Map(); for (const l of await mench.links(q, { with: { u: 'entity_in' }, entity_type: MENTION, intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value, u.handle', 'l.id')) said.get(N(l.intent_in)).push(l);
    for (const l of known(STATE).length ? await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: known(STATE), entity_in: p.id, intent_in: ids, intent_out: mench.NONE }, 'l.id, l.intent_in, l.entity_out, l.entity_creator AS creator, c.time', 'l.id') : []) { const r = rows.find(x => N(x.id) === N(l.intent_in)); if (p.runners.has(N(l.creator)) || then(l.creator, l.id) || N(l.creator) === N(r.creator)) at.set(N(r.id), { state: STATE.keys().find(k => STATE.id(k) === N(l.entity_out)), by: N(l.creator), when: l.time }); }
    const all = rows.map(r => { const ls = said.get(N(r.id)), of = id => (id && ls.find(l => N(l.entity_in) === id)) || null, key = OFFER.keys().find(k => of(OFFER.id(k))), v = key ? String(of(OFFER.id(key)).value || '') : '', before = of(SAYS.id('arrive')), day = String((before || of(SAYS.id('leave')) || {}).value || '').slice(0, 10), [price, cur] = String((of(SAYS.id('price')) || {}).value || '').split(' '), cs = String((of(SAYS.id('paid')) || {}).value || ''), b = ls.filter(l => /^S[0-9a-f]{14}$/.test(l.handle)).pop();      // (its stay is named after its listing: note)
      return key && b ? { id: N(r.id), tag: r.hashtag, time: r.time, who: N(r.creator), key, side: HOURS.has(key) ? '' : before ? 'before' : 'after', at: HOURS.has(key) ? v : '', nights: HOURS.has(key) ? 0 : N(v) || 0, day, cents: Math.round(N(price || 0) * 100), cur: cur || '', cs, conn: 0, stay: N(b.entity_in), h: b.handle, ...(at.get(N(r.id)) || { state: '' }), ...(key === 'own' ? { side: '', nights: 0, own: N((/^#(\d+)/.exec(v) || [])[1]) || 0, title: String(r.body || '').split('\n')[0] } : {}) } : null; }).filter(Boolean);
    const names = await owned.called(all.map(a => a.own).filter(Boolean)); for (const a of all) if (a.own) a.title = names.get(a.own) || a.title;      // (one that was taken away since says what it was asked as)
    const cards = all.filter(a => a.cs), pages = cards.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: SAYS.id('paid'), entity_out: [...new Set(cards.map(a => a.stay))], alone: true, value: cards.map(a => a.cs) }, 'l.value, l.num') : []; for (const a of cards) a.conn = N((pages.find(l => l.value === a.cs) || {}).num) || 0;      // (through which connection: their stay says it)
    return all;
  }
  // written as the guest: what they ask for. `held`: the page at Stripe where their card is held
  async function note(site, s, b, who, w, held = '') {
    const [g] = await mench.entities(q, { id: who }, 'id, handle'), listing = b.listing || {}, marks = spaces.held().marks;
    const text = [inert(titleOf(listing.t || '', w)), '', '@' + OFFER.handle(w.key) + ' ' + (w.key === 'own' ? '#' + w.own : w.at || w.nights), '@' + SAYS.handle(w.key === 'early' || w.key === 'own' || w.side === 'before' ? 'arrive' : 'leave') + ' ' + w.day, '@' + SAYS.handle('price') + ' ' + (w.cents / 100).toFixed(2) + ' ' + b.cur,
      ...(held ? ['@' + SAYS.handle('paid') + ' ' + held] : []), ...(listing.h ? ['@' + listing.h] : []), '@' + s.h, '@' + SAYS.handle('app'), ...(marks.kept ? [marks.kept] : []), ';@' + s.p.handle].join('\n');
    const done = await write(site, { id: N(g.id), handle: g.handle }, text); log('[upsells] the guest of entity ' + s.id + ' asked for ' + w.key + (held ? ', with their card held' : '') + ': #' + done.hashtag); moved(); return done;
  }
  const stand = (site, by, p, id, key) => together(pool, async run => { await mench.write(run, site.id, by, LISTED, { entity_out: STATE.id(key), entity_in: p.id, intent_in: id }); });

  /* ---------- the guest, on the page of their stay ---------- */
  const lineOf = a => ({ tag: a.tag, key: a.key, title: a.title, side: a.side, at: a.at, nights: a.nights, day: a.day, cents: a.cents, cur: a.cur, state: a.state || '', card: !!a.cs, time: a.time });
  /* What stands there of it: { offers, asked, card: they pay by card here, through: the channel they pay otherwise, most }. `s`: the stay (stayAt), `who`: its guest's entity, `pays`: whether they pay the host themselves. null where there is nothing */
  async function forGuest(s, who, pays, channel = '') {
    const [asked, all] = await Promise.all([askedOf(s.p, s.id), portfolio.room(s.me, [s.id], { most: MAY.nights })]), b = all && all.get(s.id), mine = asked.filter(a => a.who === who); if (!b) return mine.length ? { offers: [], asked: mine.map(lineOf), card: false, through: channel } : null;
    const card = pays && !!(await accountOf(s.p)), list = left(await addable(s.p, b), mine, b);
    return list.length || mine.length ? { offers: list.map(o => ({ ...o, side: o.side || '', cents: o.side && !pays ? 0 : o.cents })), asked: mine.map(a => ({ ...lineOf(a), cents: a.side && !pays ? 0 : a.cents })), card, through: pays ? '' : channel, cur: b.cur, in: b.in, out: b.out } : null;      // (what a channel asks for a night is not what the host is paid: it says so itself)
  }
  /* What a guest does there: { key, own, side, nights, cents: as they saw it } asks for one: { go }, the page at Stripe where their card is held, or it is asked at once; { off: its hashtag } calls one off; { back: true } looks whether their card is held by now.
     `home`: what guests know the home by; `page`: the address of their page, without the word that opens it, which is nobody else's to see */
  async function guestDoes(site, { s, who, pays, home }, body, page) {
    if (busy.has(s.id)) throw new Say(Sx('SayOneMomentWhatYouAskedLastIsStillBeingWritten2ymx', "One moment: what you asked last is still being written")); busy.add(s.id);
    try {
      if (body.back) return await settle(site, s.id);
      if (body.off) { const a = (await askedOf(s.p, s.id)).find(x => low(x.tag) === low(body.off) && x.who === who); if (!a || a.state) throw new Say(Sx('SayThatWasAnsweredAlready', "That was answered already")); if (a.cs) await letGo(a); await stand(site, who, s.p, a.id, 'off'); log('[upsells] the guest of entity ' + s.id + ' called off #' + a.tag); moved(); return null; }
      const all = await portfolio.room(s.me, [s.id], { most: MAY.nights }), b = all && all.get(s.id), can = b ? await addable(s.p, b) : [], want = { key: String(body.key || ''), side: String(body.side || ''), nights: body.nights, own: body.own }, w = b && chosen(b, can, want); if (!w) throw new Say(want.key === 'own' ? Sx('SayThatIsNotOfferedForYourStayAnyMore', "That is not offered for your stay any more") : Sx('SayThatIsNotPossibleAnyMoreSomebodyElseHasTheHo79o6', "That is not possible any more: somebody else has the home then"));
      if (!chosen(b, left(can, (await askedOf(s.p, s.id)).filter(a => a.who === who), b), want)) throw new Say(Sx('SayYouAskedForThatAlready', "You asked for that already"));
      if (pays && N(body.cents) !== w.cents) throw new Say(Sx('SayThePriceChangedMeanwhileLookAtItAgain0qsy', "The price changed meanwhile. Look at it again")); const acc = pays && w.cents ? await accountOf(s.p) : null, c = acc && await askAt(N(acc.id));
      if (!c) { await note(site, s, b, who, w); return null; }
      const got = await c.hold({ cents: w.cents, currency: b.cur, what: titleOf(home, w), minutes: MAY.pays, back: page + '?back=1', away: page + '?back=0', meta: { mench_stay: s.h, mench_offer: w.key, mench_side: w.side, mench_at: w.at, mench_nights: String(w.nights), ...(w.own ? { mench_own: String(w.own) } : {}), mench_day: w.day, mench_cents: String(w.cents) } });
      if (!got || !got.id || !/^https?:\/\//.test(String(got.url || ''))) throw new Say(Sx('SayStripeDidNotGiveAPageToPayOn', "{Stripe} did not give a page to pay on"));
      await mench.write(q, site.id, who, INCLUDE, { entity_in: SAYS.id('paid'), entity_out: s.id, num: N(acc.id), value: String(got.id) }); log('[upsells] the guest of entity ' + s.id + ' was sent to a page of Stripe for ' + w.key); return { go: String(got.url) };
    } finally { busy.delete(s.id); }
  }
  // the pages at Stripe guests were sent to, of one stay or of every one, that hold a card by now: what was asked there is written, once. How many were
  async function settle(site, stay = 0) {
    const at = SAYS.id('paid'); if (!at) return 0; const rows = await mench.links(q, { with: { c: 'id', u: 'entity_out' }, entity_type: INCLUDE, entity_in: at, entity_out: stay || mench.SOME, alone: true, value: { match: '^cs_' }, 'c.time': { over: new Date(now() - DAY - 36e5) } }, 'l.id, l.entity_creator AS creator, l.num, l.value, l.entity_out, u.handle', 'l.id', 500); if (!rows.length) return 0;
    const written = new Set((await mench.links(q, { entity_type: MENTION, entity_in: at, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: rows.map(r => r.value) }, 'l.value')).map(l => l.value)); let n = 0;
    for (const r of rows) {
      if (written.has(r.value) || (!stay && busy.has(N(r.entity_out)))) continue; const h = await heldAt(N(r.num), r.value, true); if (!h || (h.state !== 'held' && h.state !== 'taken') || h.meta.mench_stay !== r.handle) continue;
      const s = await stays.stayAt(r.handle), all = s && await portfolio.room(s.me, [s.id], { most: MAY.nights }), b = all && all.get(s.id), m = h.meta; if (!b || !OFFER.keys().includes(m.mench_offer)) continue;
      const own = m.mench_offer === 'own' ? N(m.mench_own) || 0 : 0; await note(site, s, b, N(r.creator), { key: m.mench_offer, ...(own ? { own, title: (await owned.called([own])).get(own) || OFFER.name('own') } : {}), side: m.mench_side || '', at: m.mench_at || '', nights: N(m.mench_nights) || 0, day: m.mench_day, cents: h.cents }, r.value); n++;
    }
    return n;
  }
  /* @JobUpsellHolds: what guests paid for on Stripe's page and did not come back from. What it did, in words, or '' */
  async function look(site) { const n = await settle(site); return !n ? '' : n === 1 ? Sx('Say1CardThatWasHeldIsWrittenAsAskedFor12dx', "1 card that was held is written as asked for") : Sx('SayCardsThatWereHeldAreWrittenAsAskedFor7uar', "{} cards that were held are written as asked for", n); }
  const letGo = async a => { const h = await heldAt(a.conn, a.cs, true); if (h && h.state === 'held') { await (await askAt(a.conn)).letGo(h.pi, 'mench-let-go-' + h.pi); seen.delete(a.cs); } };

  /* ---------- whoever looks after the stays ---------- */
  const spaceOf = async (me, want) => { const all = await stays.minds(me), w = low(String(want || '').replace(/^@/, '')); return { all, p: all.find(x => low(x.handle) === w) || (want ? null : all[0]) || null }; };
  /* GET /api/upsells?space= : what the guests of a space asked for: those that wait, the nights that were agreed to and are not in the calendar yet (`change`), and the rest; the stays to come and under way that could have more, the soonest first, each with what is possible; and what the space offers. For whoever may change the
     settings of its listings */
  async function page(me, { space = '' } = {}) {
    person(me); const { all, p } = await spaceOf(me, space); if (!p) return { ok: true, ready: true, none: true };
    const got = await portfolio.ahead(me, { action: DECIDES }); if (!got) return { ok: true, ready: true, loading: true }; const homes = new Set((p.listings || []).map(l => l.h)), its = got.stays.filter(b => b.listing && homes.has(b.listing.h)).sort((a, b) => a.in.localeCompare(b.in) || a.id - b.id), [offers, asked, booked, accounts, acc, own] = await Promise.all([offersOf(p), askedOf(p), portfolio.shown(me).catch(() => null), accountsOf(p), accountOf(p), owned.all(p)]), homeOf = new Map((p.listings || []).map(l => [N(l.id), l]));
    const around = await portfolio.room(me, [...new Set([...its.map(b => b.id), ...asked.map(a => a.stay)])], { most: MAY.nights }); if (!around) return { ok: true, ready: true, loading: true }; const pays = booked ? await direct(booked.channels) : new Set(), stayFor = b => ({ h: b.h, guest: b.guest, code: b.code, listing: b.listing, in: b.in, out: b.out, ch: b.ch, cur: b.cur, here: b.day >= b.in, direct: pays.has(siteOf(b.ch)) });
    const names = new Map((await mench.entities(q, { id: [...new Set(asked.map(a => a.by).filter(Boolean))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name])), waits = [], change = [], over = [];
    for (const a of asked) { const b = around.get(a.stay); if (!b) continue; const row = { ...lineOf(a), stay: stayFor(b) }; if (a.state === 'yes' && todo(a, b)) { change.push({ ...row, by: names.get(a.by) || '', when: a.when }); continue; } if (a.state) { if (over.length < 40) over.push({ ...row, by: names.get(a.by) || '', when: a.when }); continue; }
      const h = a.cs ? await heldAt(a.conn, a.cs) : null; waits.push({ ...row, fits: fits(b, a), hold: a.cs ? { state: h ? h.state : '', until: h ? h.until : '', card: h ? h.card : null } : undefined }); }
    const rows = its.map(b => ({ b: around.get(b.id) })).filter(x => x.b).map(({ b }) => ({ ...stayFor(b), offers: possible(b, offers, MAY.nights) })).filter(x => x.offers.length), sums = {}; for (const a of asked) if (a.state === 'yes' && a.cur) sums[a.cur] = (sums[a.cur] || 0) + a.cents;
    return { ok: true, ready: true, may: true, spaces: all.map(x => ({ handle: x.handle, name: x.name })), space: p.handle, name: p.name, runs: within(me, DECIDES, p), pays: !!p.runs, can: known(OFFER).length > 0, today: got.today, offers: Object.fromEntries(offers), own: own.map(o => ({ tag: o.tag, title: o.title, about: o.about || undefined, cents: o.cents >= 0 ? o.cents : undefined, each: o.each || undefined, on: o.on, homes: o.homes.map(id => homeOf.get(id)).filter(Boolean).map(l => l.h) })), homes: within(me, DECIDES, p) ? (p.listings || []).filter(l => !got.waiting.has(l.h)).map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, address: l.address || undefined })) : undefined, accounts: accounts.map(c => ({ handle: c.handle, name: c.name })), account: acc ? acc.handle : '', most: MAY.nights,
      waits: waits.sort((a, b) => (a.stay.in < b.stay.in ? -1 : a.stay.in > b.stay.in ? 1 : 0)), change, over, agreed: asked.filter(a => a.state === 'yes').length, sums, stays: its.length, rows: rows.slice(0, MAY.shown), more: Math.max(0, rows.length - MAY.shown) };
  }
  // nights that were agreed to and are not in the calendar yet, while there is time to put them there: until then anybody can book them
  const todo = (a, b) => aheadOf(a, b) && b.day <= (a.side === 'after' ? b.out : b.in);
  // the number beside its tab, in the spaces this member runs: what guests asked for that waits for an answer, and the nights that were agreed to and are not in the calendar yet
  async function count(me) {
    if (!me || me.viaKey) return null; let n = 0; const nights = []; for (const p of await stays.minds(me)) if (within(me, DECIDES, p)) for (const a of await askedOf(p)) if (!a.state) n++; else if (a.state === 'yes' && a.side) nights.push(a);
    const all = nights.length ? await portfolio.room(me, nights.map(a => a.stay)) : null; return n + (all ? nights.filter(a => all.has(a.stay) && todo(a, all.get(a.stay))).length : 0);
  }
  /* POST /api/upsells, by whoever runs the space: { do: 'offer', space, key, on, price, at } for an hour, { …, off } for nights; { do: 'own', space, own: the hashtag of one the space wrote, '' for a new one, title, about, price, each, homes },
     { do: 'turn', space, own, on } and { do: 'drop', space, own, confirmed } for it; { do: 'account', space, account: a Stripe connection of it, or '' }; { do: 'look', space, ask: the hashtag of what was asked }, what a yes to it would change at its
     PMS; { do: 'yes' | 'no', space, ask, confirmed, change: it is changed there too }. A yes takes what the card holds, and a no lets it go */
  async function act(site, me, body = {}) {
    person(me); const { p } = await spaceOf(me, body.space); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (body.do === 'account' ? !p.runs : !within(me, DECIDES, p)) throw new Say(body.do === 'account' ? Sx('SayOnlyWhoeverRunsDecidesThat1m80', "Only whoever runs {} decides that", p.name) : no(p.name));
    const say = (what, on, more) => together(pool, async run => { const had = (await mench.links(run, { entity_type: INCLUDE, entity_in: what, entity_out: p.id, alone: true }, 'l.id', 'l.id')).map(r => N(r.id)), last = on ? had.pop() : undefined; await mench.takeBack(run, site.id, me.id, had); if (on) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: what, entity_out: p.id, ...more, replaces: last }); });
    if (body.do === 'offer' && body.key !== 'own' && OFFER.keys().includes(body.key) && OFFER.id(body.key)) {
      const on = body.on === true, key = body.key; if (!on) await say(OFFER.id(key), false);
      else if (HOURS.has(key)) { const cents = Math.round(N(body.price) * 100), at = String(body.at || ''); if (!HOUR.test(at)) throw new Say(Sx('SayChooseATimeFromTheList', "Choose a time from the list")); if (!(cents >= 0 && cents <= MAY.dollars * 100) || String(body.price ?? '').trim() === '' || (cents && cents < 100)) throw new Say(Sx('SaySayWhatItCosts0OrBetween1And6a4o', "Say what it costs: 0, or between 1 and {}", MAY.dollars.toLocaleString('en'))); await say(OFFER.id(key), true, { num: cents, value: at }); }
      else { const off = N(body.off); if (!Number.isInteger(off) || off < 0 || off > MAY.off || String(body.off ?? '').trim() === '') throw new Say(Sx('SaySayHowMuchLessANightCostsFrom0ToPercent981y', "Say how much less a night costs, from 0 to {} percent", MAY.off)); await say(OFFER.id(key), true, { num: off }); }
    } else if (body.do === 'own') await owned.write(site, me, p, body); else if (body.do === 'turn') await owned.turn(site, me, p, body.own, body.on === true); else if (body.do === 'drop') await owned.drop(site, me, p, body.own, body.confirmed);
    else if (body.do === 'look') return { ok: true, look: await looked(site, me, p, body.ask) };
    else if (body.do === 'account' && SAYS.id('account')) {
      const all = await accountsOf(p), want = low(String(body.account || '').replace(/^@/, '')), c = want ? all.find(x => low(x.handle) === want) : null; if (want && !c) throw new Say(Sx('SayThatIsNotAStripeAccountYouCanChoose0nlt', "That is not {a Stripe} account you can choose")); if (c && !(await askAt(N(c.id)))) throw new Say(Sx('SayStripeCannotBeAskedThroughThatConnectionLook2sc3', "{Stripe} cannot be asked through that {connection}. Look at it in {Connectors}"));
      await together(pool, async run => { const at = SAYS.id('account'), had = (await mench.links(run, { entity_type: INCLUDE, entity_in: at, entity_out: all.map(x => N(x.id)), alone: true }, 'l.id', 'l.id')).map(r => N(r.id)); await mench.takeBack(run, site.id, me.id, had); if (c) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: at, entity_out: N(c.id) }); });
    } else if (body.do === 'yes' || body.do === 'no') return decide(site, me, p, body);
    else throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    log('[upsells] member ' + me.id + ' set ' + body.do + (body.key ? ' ' + body.key : '') + ' for space ' + p.id); moved(); return page(me, { space: p.handle });
  }
  const thatOne = async (p, ask) => { const a = (await askedOf(p)).find(x => low(x.tag) === low(String(ask || '').replace(/^#/, ''))); if (!a) throw new Say(Sx('SayThatIsNotSomethingAGuestOfAskedFor2ru0', "That is not something {a guest} of {} asked for", p.name)); return a; };
  /* What a yes changes at the PMS, for a guest who booked with the host directly: { can, app, says: what it would be, in a sentence, minds: what to mind, body: what is asked for (apps/3900264.change.js), seen }; { why } where it cannot be changed from here;
     null where a booking site has the reservation, or nothing of it changes. The PMS is asked, and told nothing */
  async function changeOf(site, me, a) {
    const way = changes ? await changes.may(me, a.h) : { can: false, site: true }; if (way.site || (a.key === 'own' && !a.cents)) return null; if (!way.can) return way.why ? { why: way.why } : null;
    const what = a.key === 'own' ? { do: 'add', title: a.title, amount: a.cents / 100 } : HOURS.has(a.key) ? { do: a.key, time: a.at, amount: a.cents ? a.cents / 100 : '' } : null, ask = { booking: a.h, why: Sx('SayAskedForOnThePageOfTheirStay', "Asked for on the page of their stay"), ...what };
    try {
      let r, more = null; if (what) r = await changes.change(site, me, ask); else {
        // nights: the fare there is and what the guest was told for these, which has the taxes in it: the PMS adds those itself
        const all = await portfolio.room(me, [a.stay], { most: MAY.nights }), b = all && all.get(a.stay); if (!b) return { why: Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment") };
        Object.assign(ask, { do: 'dates', in: a.side === 'before' ? a.day : b.in, out: a.side === 'after' ? a.day : b.out }); r = await changes.change(site, me, ask); const is = r.preview.was.money;
        if (r.preview.can && is && is.fare > 0) { const taxed = is.total > 0 && is.taxes > 0 && is.taxes < is.total ? is.total / (is.total - is.taxes) : 1; Object.assign(ask, { price: 'set', amount: (is.fare + a.cents / 100 / taxed).toFixed(2) }); more = is; r = await changes.change(site, me, ask); } }
      const v = r.preview, cost = money(a.cents, a.cur); if (!v.can) return { why: Sx('SayTheHomeIsTakenInForOneOfTheseNights9010', "the home is taken in {} for one of these nights", v.app), app: v.app };
      const says = a.key === 'early' ? (a.cents ? Sx('SayInTheyArriveAtFromNowOnAndIsChargedOnTheRese2cuj', "In {}, they arrive at {} from now on, and {} is charged on the {reservation}.", v.app, clock(a.at), cost) : Sx('SayInTheyArriveAtFromNowOn9uc2', "In {}, they arrive at {} from now on.", v.app, clock(a.at)))
        : a.key === 'late' ? (a.cents ? Sx('SayInTheyLeaveAtFromNowOnAndIsChargedOnTheReser6321', "In {}, they leave at {} from now on, and {} is charged on the {reservation}.", v.app, clock(a.at), cost) : Sx('SayInTheyLeaveAtFromNowOn3bdt', "In {}, they leave at {} from now on.", v.app, clock(a.at)))
        : a.key === 'own' ? Sx('SayInIsChargedOnTheReservationFor1147', "In {}, {} is charged on the {reservation}, for {}.", v.app, cost, a.title) : more ? Sx('SayInTheStayGoesFromToAndItsFareFromTo5008', "In {}, the stay goes from {} to {}, and its fare from {} to {}.", v.app, dayOf(ask.in), dayOf(ask.out), money(Math.round(more.fare * 100), a.cur), money(Math.round(N(ask.amount) * 100), a.cur)) : Sx('SayInTheStayGoesFromToAtThePriceWorksOut03la', "In {}, the stay goes from {} to {}, at the price {} works out.", v.app, dayOf(ask.in), dayOf(ask.out), v.app);
      return { can: true, app: v.app, says, minds: v.warnings, body: ask, seen: v.seen };
    } catch (e) { if (!(e instanceof Say) && !(pub.Refuse && e instanceof pub.Refuse)) throw e; return { why: e.message }; }
  }
  const looked = async (site, me, p, ask) => { const a = await thatOne(p, ask); if (a.state) throw new Say(Sx('SayThatWasAnsweredAlready', "That was answered already")); const c = await changeOf(site, me, a); return c ? { can: !!c.can, app: c.app, says: c.says, minds: c.minds, why: c.why } : null; };
  async function decide(site, me, p, body) {
    const a = await thatOne(p, body.ask), notes = []; if (busy.has(a.stay)) throw new Say(Sx('SaySomebodyIsAnsweringThatRightNow', "Somebody is answering that right now"));
    busy.add(a.stay);
    try {
      const [x] = (await askedOf(p, a.stay)).filter(y => y.id === a.id); if (!x || x.state) throw new Say(Sx('SayThatWasAnsweredAlready', "That was answered already"));
      // (what it changes at the PMS is asked there once more before a card is charged: nobody pays for a night that is taken)
      const change = body.do === 'yes' && body.change === true && body.confirmed === true ? await changeOf(site, me, x) : null; if (change && !change.can) throw new Say(Sx('SayNothingWasChangedAndNothingWasCharged4tk7', "Nothing was changed, and nothing was charged: {}", change.why));
      if (body.do === 'yes' && x.cs) {
        if (body.confirmed !== true) throw new Say(Sx('SayThisTakesFromTheirCardConfirmThatFirst0er6', "This takes {} from their card: confirm that first", money(x.cents, x.cur))); const h = await heldAt(x.conn, x.cs, true); if (!h) throw new Say(Sx('SayStripeDoesNotSayHowThatCardStandsLookAtTheCo3um4', "{Stripe} does not say how that card stands. Look at the {connection} in {Connectors}")); if (h.state !== 'held' && h.state !== 'taken') throw new Say(Sx('SayTheirCardIsNotHeldAnyMoreSetThisAsideAndHave8u9o', "Their card is not held any more. Set this aside, and have them ask again"));
        if (h.state === 'held') { try { await (await askAt(x.conn)).take(h.pi, 'mench-take-' + h.pi); } catch (e) { if (e && e.kind) throw new Say(String(e.message).slice(0, 300)); throw e; } finally { seen.delete(x.cs); } log('[upsells] member ' + me.id + ' took what a card held for #' + x.tag); }
      } else if (x.cs) await letGo(x);
      await stand(site, me.id, p, x.id, body.do); log('[upsells] member ' + me.id + ' said ' + body.do + ' to #' + x.tag); moved();
      if (change) try { const done = await changes.change(site, me, { ...change.body, seen: change.seen, confirm: true }); notes.push(...(done.notes || [])); } catch (e) { if (!(e instanceof Say) && !(pub.Refuse && e instanceof pub.Refuse)) throw e; notes.push(Sx('SayYouSaidYesAndTheReservationIsNotChangedYetDo1k7t', "You said yes, and the {reservation} is not changed yet. Do that by hand: {}", e.message)); }
      return { ...(await page(me, { space: p.handle })), changed: change && !notes.length ? true : undefined, notes: notes.length ? notes : undefined };
    } finally { busy.delete(a.stay); }
  }

  /* ---------- what other apps are told of it ---------- */
  // for Today: when guests come and go by what was agreed with them, in the spaces of this member: Map(a stay → { in, out })
  async function hours(me) { const out = new Map(); for (const p of me && !me.viaKey ? await stays.minds(me) : []) for (const a of await askedOf(p)) if (a.state === 'yes' && a.at) out.set(a.stay, { ...out.get(a.stay), [a.key === 'early' ? 'in' : 'out']: a.at }); return out; }
  /* For Genie AI (apps/7704294.js), of the guest it answers: what of it is possible, a line for each thing their space offers, [[what it is called, how it stands]]. Of a stay that was confirmed and is not over; [] where nothing is offered */
  async function lines(me, facts) {
    const s = facts && facts.stay; if (!s || !s.booked || !s.phase || s.phase === 'after' || !known(OFFER).length) return []; const at = await stays.stayAt(s.h), [offers, own] = at ? await Promise.all([offersOf(at.p), owned.all(at.p)]) : [new Map(), []]; if (!offers.size && !own.some(o => o.on)) return [];
    const all = await portfolio.room(me, [s.id], { most: MAY.nights }), b = all && all.get(s.id); if (!b) return []; const list = possible(b, offers, MAY.nights), its = owned.fitting(at.p, own, b);
    return [...['early', 'late'].filter(k => offers.has(k)).map(k => { const o = list.find(x => x.key === k); return [OFFER.name(k), !o ? Sx('SayNotPossibleForThisStay3uca', "not possible for this stay") : o.cents ? Sx('SayPossibleAtForOnceAPersonHereAgreesToIt40tc', "possible at {} for {}, once a person here agrees to it", clock(o.at), money(o.cents, b.cur)) : Sx('SayPossibleAtForFreeOnceAPersonHereAgreesToIt6pu4', "possible at {} for free, once a person here agrees to it", clock(o.at))]; }),
      ...list.filter(o => o.side).map(o => [OFFER.name(o.key), o.side === 'after' ? Sx('SayTheHomeIsFreeRightAfterThisStayForNightsAtMo7nsp', "the home is free right after this stay, for {} nights at most, each {} percent less than a night of this stay, once a person here agrees to it", o.nights, o.off) : Sx('SayTheHomeIsFreeRightBeforeThisStayForNightsAtM6i7g', "the home is free right before this stay, for {} nights at most, each {} percent less than a night of this stay, once a person here agrees to it", o.nights, o.off)]),
      ...its.map(o => [o.title, [o.about ? o.about.replace(/\s*\n\s*/g, ' ') : '', o.cents ? Sx('SayTheyCanHaveItForOnceAPersonHereAgreesToIt7xfe', "they can have it for {}, once a person here agrees to it", money(o.cents, b.cur)) : Sx('SayTheyCanHaveItForFreeOnceAPersonHereAgreesToI5dne', "they can have it for free, once a person here agrees to it")].filter(Boolean).join(' ')])];
  }
  return { forGuest, guestDoes, page, act, count, look, hours, lines, offersOf, askedOf, accountOf, askAt, withStays };
};
Object.assign(module.exports, { possible, chosen, left, fits, aheadOf, nightOf, titleOf });
