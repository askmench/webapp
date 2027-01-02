// App 7970737 on mench.com: Upsells: what a space offers of its own, such as a crib, a place to park or a ride from the airport. What Mench is, in full: https://mench.com/about
'use strict';
/* Each is an intent of whoever runs the space, kept to it. Its title is what it is called, the words under it are what a guest reads about it, and on lines of their own stand

     @UpsellOwn          what makes it one
     @UpsellPrice 25     what it costs, in the currency of the stay. With no such line, or 0, it is free
     @UpsellEachNight    where it costs that for each night of the stay, and not once
     @<a listing>        a home it is for, a line for each: a building counts for its units. Where none is named, it is for every home of the space

   It is offered while it stands on the list of @UpsellOwn for its space (List Intent), put there by whoever runs it: so it can be left out for a while, and keeps its words. One that somebody writes by hand is one too, and is offered once it is turned on.
   The calendar has no say in it: every guest whose stay is confirmed and not over can ask for it, and a person says yes or no to each. */
const mench = require('../interactions'), together = require('../together');
const Sx = require('../say');
const { MENTION, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED } = require('../ids'), { scopeOf, inert } = require('./7704290'), { wrote } = require('../rights'), DECIDES = 'MayDecideUpsells';
const N = Number, low = s => String(s || '').toLowerCase(), line = (s, most) => inert(String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, most)), LINE = /^\s*[;:_+.,]?[@#][A-Za-z0-9_.]+/;      // LINE: one that opens with a reference, which wires the intent and is none of its words
const MOST = require('../numbers')({ title: 'CharactersInAName', about: 'CharactersInAnImportedField', offers: 'OffersOfAProject', dollars: 'MostDollarsOfAnOffer' });
const centsOf = v => { const s = String(v ?? '').trim().replace(',', '.').split(' ')[0]; return s === '' ? 0 : Math.round(N(s) * 100); };      // in hundredths: NaN where what stands there is no number

/* `OFFER`, `SAYS`: the entities of this app, by what the code calls each. `remove(site, me, id, { confirm })`: an intent taken back (apps/31912.js) */
module.exports = ({ q, pool, pub, OFFER, SAYS, remove = async () => {}, log = () => {} }) => {
  /** Every one of a space, the oldest first: [{ id, tag, title, about, cents, each: it costs that for each night, homes: the listings it names, by their number, on, by }] */
  async function all(p) {
    const own = OFFER.id('own'); if (!own) return [];
    const kept = `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = ${ONLY} AND o.entity_in = :space AND o.entity_out IS NULL AND o.intent_out IS NULL)`;
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: own, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, if: kept + ' AND ' + await wrote('p', DECIDES, p.runners, 'p.version', p.id), given: { space: p.id } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'l.id', MOST.offers); if (!rows.length) return [];
    const ids = rows.map(r => N(r.id)), said = new Map(ids.map(id => [id, []])), on = new Set(), names = await pub.lookup(q, rows.map(r => r.body), []);
    for (const l of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value', 'l.id')) said.get(N(l.intent_in)).push(l);
    for (const l of await mench.links(q, { entity_type: LISTED, entity_out: own, entity_in: p.id, intent_in: ids, intent_out: mench.NONE, if: await wrote('l', DECIDES, p.runners, undefined, p.id) }, 'l.intent_in', 'l.id')) on.add(N(l.intent_in));
    const homes = new Set((p.listings || []).flatMap(l => [N(l.id), N(l.pid)]).filter(Boolean));
    return rows.map(r => { const ls = said.get(N(r.id)), of = k => ls.find(l => N(l.entity_in) === SAYS.id(k)), [title, ...rest] = pub.named(String(r.body || ''), names).split('\n');
      return { id: N(r.id), tag: r.hashtag, title: title.trim(), about: rest.filter(l => !LINE.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim(), cents: centsOf((of('price') || {}).value), each: !!of('each'), homes: ls.map(l => N(l.entity_in)).filter(id => homes.has(id)), on: on.has(N(r.id)), by: N(r.creator) }; });
  }
  /** What of those a guest can ask for in this stay, each with what it comes to. `b`: the stay (apps/3900176.js room) */
  function fitting(p, list, b) {
    const home = (p.listings || []).find(l => b.listing && l.h === b.listing.h), its = home ? [{ id: home.id, pid: home.pid }] : [];
    return list.filter(o => o.on && o.cents >= 0 && (b.day || '') <= b.out).filter(o => { const s = scopeOf(o.homes, its); return s.every || s.ids.length > 0; })
      .map(o => ({ key: 'own', own: o.id, title: o.title, about: o.about || undefined, each: o.each || undefined, one: o.each ? o.cents : undefined, cents: o.each ? o.cents * Math.max(1, b.nights || 1) : o.cents }));
  }
  /* By whoever runs the space: { own: one of them by its hashtag, or '' for a new one, title, about, price, each, homes: the handles of its listings, or [] for every one }. A new one is offered at once */
  async function write(site, me, p, body) {
    const own = OFFER.id('own'), had = body.own ? (await all(p)).find(o => low(o.tag) === low(body.own)) : null; if (!own) throw new pub.Say(Sx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute.")); if (body.own && !had) throw gone();
    const title = line(body.title, MOST.title), about = String(body.about ?? '').replace(/\r\n?/g, '\n').split('\n').map(l => line(l, MOST.about)).join('\n').slice(0, MOST.about).trim(), cents = centsOf(body.price), by = new Map((p.listings || []).map(l => [low(l.h), l.h])), homes = [...new Set([].concat(body.homes || []).map(h => by.get(low(String(h).replace(/^@/, '')))).filter(Boolean))];
    if (!title) throw new pub.Say(Sx('SaySayWhatItIs', "Say what it is")); if (!(cents >= 0 && cents <= MOST.dollars * 100) || (cents && cents < 100) || String(body.price ?? '').trim() === '') throw new pub.Say(Sx('SaySayWhatItCosts0OrBetween1And6a4o', "Say what it costs: 0, or between 1 and {}", MOST.dollars.toLocaleString('en')));
    if (!had && (await all(p)).length >= MOST.offers) throw new pub.Say(Sx('SayOffersOfItsOwnWhichIsTheMostThereCanBe98zn', "{} offers {} of its own, which is the most there can be", p.name, MOST.offers));
    const text = [title, '', ...(about ? [about, ''] : []), '@' + OFFER.handle('own'), '@' + SAYS.handle('price') + ' ' + (cents / 100).toFixed(2).replace(/\.00$/, ''), ...(body.each === true ? ['@' + SAYS.handle('each')] : []), ...homes.map(h => '@' + h), ';@' + p.handle].join('\n');
    const done = await together(pool, async run => { const r = await pub.writeOne(run, { site, me: { id: me.id, handle: me.handle }, text, ...(had ? { edit: had.id } : {}), trusted: true, closed: true }); if (!had) await mench.write(run, site.id, me.id, LISTED, { entity_out: own, entity_in: p.id, intent_in: N(r.id) }); return r; });
    log('[upsells] member ' + me.id + (had ? ' changed #' : ' wrote #') + (done.hashtag || had.tag) + ', offered by space ' + p.id); return done;
  }
  const gone = () => new pub.Say(Sx('SayThatIsNotOfferedAnyMoreLookAgain23o7', "That is not offered any more. Look again"));
  // offered from now on, or left out
  async function turn(site, me, p, tag, on) {
    const own = OFFER.id('own'), o = (await all(p)).find(x => low(x.tag) === low(tag)); if (!o) throw gone(); if (on && !(o.cents >= 0)) throw new pub.Say(Sx('SaySayWhatItCosts0OrBetween1And100003y04', "Say what it costs: 0, or between 1 and 10,000"));
    await together(pool, async run => { const had = (await mench.links(run, { entity_type: LISTED, entity_out: own, entity_in: p.id, intent_in: o.id, intent_out: mench.NONE }, 'l.id', 'l.id')).map(l => N(l.id)); if (!on) await mench.takeBack(run, site.id, me.id, had); else if (!had.length) await mench.write(run, site.id, me.id, LISTED, { entity_out: own, entity_in: p.id, intent_in: o.id }); });
  }
  // taken away for good: whoever runs the space, whoever of them wrote it. What guests asked for of it stays as it was asked
  async function drop(site, me, p, tag, confirmed) {
    const o = (await all(p)).find(x => low(x.tag) === low(tag)); if (!o) throw gone(); if (confirmed !== true) throw new pub.Say(Sx('SayConfirmThatItIsToBeTakenAway', "Confirm that it is to be taken away"));
    await remove(site, o.by === N(me.id) ? me : { ...me, admin: true }, String(o.id), { confirm: '#' + o.tag }); log('[upsells] member ' + me.id + ' took #' + o.tag + ' away from space ' + p.id);
  }
  /** what each of these is called today, by its number @param {number[]} ids */
  const called = async ids => new Map((ids.length ? await mench.intents(q, { id: [...new Set(ids)] }, 'id, body') : []).map(i => [N(i.id), String(i.body || '').split('\n')[0].trim()]));
  return { all, fitting, write, turn, drop, called };
};
Object.assign(module.exports, { centsOf });
