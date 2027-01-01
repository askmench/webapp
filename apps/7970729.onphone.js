// App 7970729 on mench.com: Today (@Today), as a page of a phone app (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* One day of the homes: what needs somebody, who arrives and who leaves with the cleaning after them, the guests who wait, what is to be fixed and the money that is late, in the parts and under the names Mench has for them. */
const Sx = require('../say');
const { Messages } = require('../ids').WORDS;
const { address } = require('./3901682.pages');
const booking = h => address(3900264, { booking: h }), chat = tag => address(Messages, { thread: tag });

/** What a host still does first, on a site whose home page shows what Genie does (3901319.js). Each is done on the site */
async function first(c) {
  const r = c.site.homeKind === 'genie' ? await c.read('firststeps').catch(() => null) : null; if (!r || !r.host) return []; const steps = (await c.menu('FirstStepsOfAHost')).filter(e => e.key in r.done), left = steps.filter(e => !r.done[e.key]).length;
  if (!left) return []; const [is, done] = await Promise.all(['FirstSteps', 'Finished'].map(c.called));
  return [{ head: is.name, n: left }, ...steps.map(e => (r.done[e.key] ? { title: e.name, cover: done.cover, tone: 'muted' } : { title: e.name, about: e.about || undefined, cover: e.cover, at: 'web/firststeps' }))];
}
module.exports = async c => {
  const next = c.a.day === 'tomorrow', r = await c.read('today', next ? { day: 'tomorrow' } : {}), title = (await c.called('Today')).name, no = c.not(r, title); if (no) return no; const begins = next ? [] : await first(c); if (r.none) return { title, rows: begins.length ? begins : [{ words: Sx('SayGenieIsOnForNoListingYet', "{Genie} is on for no {listing} yet"), quiet: true }] };
  const [days, parts, needs, states] = await Promise.all(['TodayDays', 'TodayParts', 'TodayNeeds', 'CheckoutStates'].map(c.menu)), state = k => (states.find(x => x.key === k) || {}).name || '';
  const facts = x => [x.ch, x.nights === 1 ? Sx('Say1Night2e98', "1 night") : x.nights ? Sx('SayNights2p49', "{} nights", c.n(x.nights)) : '', x.guests === 1 ? Sx('Say1Guest8u8q', "1 {guest}") : x.guests ? Sx('SayGuests4wwl', "{} {guests}", c.n(x.guests)) : ''].filter(Boolean).join(' · '), clean = x => (x && x.look ? Sx('SayCleaning8t8y', "Cleaning: {}", state(x.state)) : x && x.tasks.length && x.tasks.every(t => t.state === 'Finished') ? Sx('SayCleaning8t8y', "Cleaning: {}", state(x.state)) : '');
  const row = (x, more, tone) => ({ title: x.listing.t, about: [x.guest || x.code, facts(x)].filter(Boolean).join(' · '), more: more.filter(Boolean).join(' · ') || undefined, value: x.at ? c.hour(x.at) : undefined, tone, at: booking(x.h) });
  const lead = { guests: address(Messages), units: undefined, fix: 'web/fix', more: 'web/upsells' }, asks = needs.filter(e => r.needs[e.key] > 0), nobody = words => [{ words, quiet: true }];
  const has = {
    needs: () => (asks.length ? [{ numbers: asks.map(e => ({ name: e.name, value: c.n(r.needs[e.key]), at: lead[e.key] })) }] : nobody(Sx('SayNothingNeedsYou', "Nothing needs you"))).concat(r.drafts ? [{ title: r.drafts === 1 ? Sx('Say1AnswerByGenieIsReady425d', "1 answer by {Genie} is ready") : Sx('SayAnswersByGenieAreReady4501', "{} answers by {Genie} are ready", c.n(r.drafts)), at: address(7704294), cover: '🧞' }] : []),
    arrivals: () => (r.arrivals.length ? r.arrivals.map(x => row(x, [x.given ? '' : Sx('SayNoUnitYet', "No unit yet"), x.owes ? Sx('SayStillToPay6f1g', "Still to pay: {}", c.money(x.owes, x.cur)) : '', x.turn ? Sx('SaySomebodyLeavesHereFirst', "Somebody leaves here first") : '', x.turn ? clean(x.clean) : ''], !x.given || x.owes || (x.clean && x.clean.look) ? 'red' : undefined)) : nobody(Sx('SayNobodyArrives', "Nobody arrives"))),
    departures: () => (r.departures.length ? r.departures.map(x => row(x, [clean(x.clean), typeof x.next === 'string' ? Sx('SayNextGuestAt5xyv', "Next {guest} at {}", c.hour(x.next)) : x.next ? Sx('SayNextGuestTheSameDay', "Next {guest} the same day") : ''], x.clean && x.clean.look ? 'red' : undefined)) : nobody(Sx('SayNobodyLeaves', "Nobody leaves"))),
    guests: () => (r.guests.length ? r.guests.map(x => ({ title: x.title, about: x.home, more: x.says, when: c.ago(x.time), fresh: true, at: chat(x.tag) })) : nobody(Sx('SayNoGuestWaitsForAnAnswer', "No {guest} waits for an answer"))),
    fix: () => (r.fix.length ? r.fix.map(x => ({ title: x.title, about: [x.day ? c.day(x.day) : '', x.by].filter(Boolean).join(' · '), tone: x.due ? 'red' : undefined, at: 'task/' + x.hashtag })) : nobody(Sx('SayNothingIsToBeFixed', "Nothing is to be fixed"))),
    leads: () => r.leads.map(x => ({ title: x.name, about: [x.place, c.day(x.next)].filter(Boolean).join(' · '), at: address(5699101, { kind: 'Leads', lead: x.h }) })),
    money: () => [...r.arrivals.filter(x => x.owes).map(x => ({ title: x.guest || x.code, about: [x.listing.t, Sx('SayArrivesToday8113', "arrives today")].join(' · '), value: c.money(x.owes, x.cur), tone: 'red', at: booking(x.h) })), ...r.staying.map(x => ({ title: x.guest || x.code, about: [x.listing.t, Sx('SayStaysUntil3qg4', "stays until {}", c.day(x.out))].join(' · '), value: c.money(x.owes, x.cur), tone: 'red', at: booking(x.h) })),
      ...r.payouts.rows.map(x => ({ title: x.code || x.t, about: [x.ch, x.t, x.late === 1 ? Sx('Say1DayLate0fkn', "1 day late") : Sx('SayDaysLate0u7m', "{} days late", c.n(x.late))].filter(Boolean).join(' · '), value: c.money(x.left / 100, x.cur), tone: 'red', at: booking(x.h) }))]
  }, n = { needs: r.total, arrivals: r.arrivals.length, departures: r.departures.length, guests: r.needs.guests, fix: r.fixes, leads: r.needs.leads, money: r.needs.owed + r.payouts.n }, now = ['needs', 'arrivals', 'departures'];
  return { title, about: [c.day(r.day, true), next ? Sx('SayOfHomesAreTakenThatNight8pn1', "{} of {} homes are taken that night", c.n(r.taken), c.n(r.homes)) : Sx('SayOfHomesAreTakenTonight8xrh', "{} of {} homes are taken tonight", c.n(r.taken), c.n(r.homes))].join('. '), tabs: days.map(e => ({ name: e.name, at: c.here({ day: e.key === 'today' ? '' : e.key }), on: (e.key === 'tomorrow') === next || undefined })), wait: r.late ? 6 : undefined,
    rows: begins.concat(parts.filter(e => has[e.key] && (now.includes(e.key) || (!next && (n[e.key] || !['leads', 'money'].includes(e.key))))).flatMap(e => [{ head: e.name, n: n[e.key] || undefined }, ...has[e.key]()])) };
};
