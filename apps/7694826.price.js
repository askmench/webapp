// App 7694826 on mench.com: Agents (@CustomAgents). What an agent costs a month, who pays for it, and until when.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever made an agent first can ask a price a month for it. Whoever adopts it from then on, for themselves or for a project they run, pays that on Stripe's own page, into the Stripe account its maker connected and chose. Mench is no part of
   the payment: it holds none of the money and sees no card. Four links to the agent say all there is to know, each about one thing:

     @AgentPrice        what it costs a month, "USD 20.00". Everybody reads it
     @AgentPaidInto     the connection to Stripe it is paid into, its number, and what Stripe calls the price there. Private
     @AgentPayments     somebody pays for it: whom for, its number (a person or a project), and what Stripe calls the payment: the page they are to pay on (cs_…) until they did, the subscription (sub_…) from then on. Written by whoever pays. Private
     @AgentPaidUntil    the day it is paid until, with the same number, as Stripe said last. Written by this app. Private

   Nobody is asked to pay for one that could not answer them: with no AI model of their own, and none that it was given and they may ask (`answers`). Who need not pay: whoever makes it, and whoever adopted it before it had a price. One begun from it goes by all of it (apps/7694826.parts.js, from), so whoever asks that one pays for this one too. A price that is changed counts for whoever
   adopts it from then on: who pays goes on with what they agreed to.

   Stripe is asked where a payment is on its way, or the day it was paid until is past: when its payer opens the page of the agent or asks it, and no more often than Mench says (@MinutesBetweenLooksAtAPayment). Where Stripe cannot be asked, or
   tries a card again, it answers for some days more (@DaysAnAgentAnswersUnpaid). A payment that is over stands here no more.

   It opens once Mench holds @AgentPrice and the intent that says what both sides agree to (TERMS). Until then nobody is offered a price, and nothing costs anything. */
const Sx = require('../say');
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), together = require('../together'), { made } = require('../memory'), { INCLUDE } = require('../ids');
const { PmsError } = require('./43017'), { money } = require('./5733853.billing');
const N = Number, DAY = 864e5, NAMES = ['AgentPrice', 'AgentPaidInto', 'AgentPayments', 'AgentPaidUntil'], TERMS = 'PayForAnAgentByTheMonth';
const MOST = require('../numbers')({ least: 'LeastAnAgentCosts', most: 'MostAnAgentCosts', grace: 'DaysAnAgentAnswersUnpaid', every: 'MinutesBetweenLooksAtAPayment' });
const low = h => String(h || '').replace(/^@/, '').trim().toLowerCase(), dayOf = ms => (ms ? new Date(ms).toISOString().slice(0, 10) : ''), isPage = ref => /^cs_/.test(String(ref));

/** A price as Mench holds it, "USD 20.00": { cur, cents }, or null. Pure @param {any} v */
const priceOf = v => { const m = /^([A-Z]{3}) (\d{1,7})\.(\d{2})$/.exec(String(v || '').trim()); return m ? { cur: m[1], cents: N(m[2]) * 100 + N(m[3]) } : null; };
const lineOf = (cents, cur) => cur + ' ' + (cents / 100).toFixed(2);
/** What an agent costs today, and the interaction since which it costs something without a break. rows: every price it was ever given, in order: [{ id, value, ended: what replaced it or took it back, or nothing }]. null where it costs nothing. Pure
 *  @param {any[]} rows */
function pricedSince(rows) {
  const all = new Set(rows.map(r => N(r.id))); let since = 0, last = null;
  for (const r of rows) { since = since || N(r.id); last = r; if (r.ended && !all.has(N(r.ended))) since = 0; }
  const p = last && !last.ended ? priceOf(last.value) : null; return p ? { ...p, since } : null;
}
/** The last day a payment by the month covers, as Stripe tells of it (apps/20326.js, monthly): the end of the month that is paid; of one whose card was refused, some days into the month that is not; of one that is over, the day it ended.
 *  '' where nothing was ever paid. Pure @param {any} pays @param {number} grace in days */
const untilOf = (pays, grace) => (!pays || pays.state === 'begun' ? '' : pays.state === 'paid' ? dayOf(Date.parse(pays.until) || 0) : pays.state === 'late' ? dayOf((Date.parse(pays.from) || 0) + grace * DAY) : dayOf(Date.parse(pays.over) || 0));

/* q, pool          the database;  home()   the site and the app a day is written by: { site, by }
   parts            apps/7694826.parts.js: whom(me, handle), from(id), taken(id), adopt(site, me, agent, handle, on)
   makersOf(id)     who makes it now: [ids], whoever made it first before the others
   accounts(id)     the Stripe accounts somebody connected: [{ id, handle, name }];  client(id)   a way to ask one (apps/20326.js)
   currencies()     the letters of every currency Mench holds: ['USD', …]
   answers(me, it)  why it could not answer this member once it is paid for, or '' */
module.exports = ({ q, pool, home, parts, makersOf, accounts, client, currencies, answers = async () => '', Say, Refuse, log = () => {}, now = Date.now }) => {
  const asked = new Map(), today = () => dayOf(now());      // (asked: when Stripe was asked of each payment last, and what it said, so that it is not asked again a moment later)
  const known = async () => { const [price, into, payments, until] = await Promise.all(NAMES.map(h => born.idOf(q, h).then(N).catch(() => 0))), terms = price && into && payments && until ? await born.tagOf(q, TERMS).catch(() => '') : ''; return terms ? { price, into, payments, until, terms } : null; };

  /** Every agent that costs something: Map(its number → { cur, cents, since }) */
  const prices = async () => {
    const k = await known(); if (!k) return new Map();
    return made('what agents cost', async () => {
      const by = new Map(), out = new Map();
      for (const r of await mench.interactions(q, { entity_type: INCLUDE, entity_in: k.price, entity_out: mench.SOME, alone: true }, 'c.id, c.entity_out AS agent, c.value, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS ended', 'c.id')) by.set(N(r.agent), [...(by.get(N(r.agent)) || []), r]);
      for (const [id, rows] of by) { const p = pricedSince(rows); if (p) out.set(id, p); } return out;
    }, { of: m => [...m.keys()] });
  };
  /** Who pays for it, or is about to: [{ link, by, for, ref, until }] @param {number} id */
  const paying = async id => {
    const k = await known(); if (!k) return [];
    return made('who pays for agent ' + N(id), async () => {
      const rows = await mench.links(q, { entity_type: INCLUDE, entity_in: [k.payments, k.until], entity_out: N(id), alone: true, num: mench.SOME }, 'l.id, l.entity_in, l.entity_creator AS by, l.num, l.value', 'l.id'), until = new Map(rows.filter(r => N(r.entity_in) === k.until).map(r => [N(r.num), String(r.value || '')]));
      return rows.filter(r => N(r.entity_in) === k.payments).map(r => ({ link: N(r.id), by: N(r.by), for: N(r.num), ref: String(r.value || ''), until: until.get(N(r.num)) || '' }));
    }, { of: () => [N(id)] });
  };
  // where it is paid into: { conn, price }, or null
  const into = async id => { const k = await known(), [l] = k ? await mench.links(q, { entity_type: INCLUDE, entity_in: k.into, entity_out: N(id), alone: true }, 'l.num, l.value', 'l.id DESC', 1) : []; return l ? { conn: N(l.num), price: String(l.value || '') } : null; };
  /* What Stripe is asked of a payment: in the account it is paid into, and where that one does not know it, in the others of whoever made the agent, since a payment stays where it was begun. null where none of them knows it */
  async function ask(id, work) {
    const at = await into(id), all = (await accounts(N((await makersOf(id))[0]))).map(a => N(a.id)); let wrong = null;
    for (const conn of [...new Set([...(at && all.includes(at.conn) ? [at.conn] : []), ...all])]) try { return await work(await client(conn)); } catch (e) { if (!(e instanceof PmsError && e.kind === 'missing')) wrong = wrong || e; }
    if (wrong) throw wrong; return null;
  }

  /* What Stripe says of a payment today, and what stands on Mench brought up to it: { ref: what Stripe calls it, until, ends: it ends then, url: the page it is still to be paid on, state }. Asked a moment ago, that is said again, unless `anew` */
  async function look(id, r, anew = false) {
    const had = asked.get(r.ref), k = await known(); if (had && !anew && now() - had.at < MOST.every * 6e4) return had.said; if (!k) return null;
    const page = isPage(r.ref), got = await ask(id, c => (page ? c.monthlyBegun(r.ref) : c.monthly(r.ref))), pays = page ? got && got.pays : got, until = untilOf(pays, MOST.grace), said = { ref: pays ? pays.id : r.ref, until: pays ? until : page ? '' : r.until, ends: !!(pays && pays.ends), url: page && got && got.state === 'open' ? got.url : '', state: pays ? pays.state : got ? '' : 'lost' };
    asked.set(r.ref, { at: now(), said }); const done = page && pays && pays.id && until ? pays.id : '', gone = page ? !got || got.state === 'gone' : !!pays && pays.state === 'over' && until < today(); if (done) asked.set(done, { at: now(), said });
    if (gone || done || (pays && until !== r.until)) { const { site, by } = await home(); await together(pool, async run => {
      if (gone) return mench.takeBack(run, site, by, (await mench.links(run, { entity_type: INCLUDE, entity_in: [k.payments, k.until], entity_out: N(id), num: r.for, alone: true }, 'l.id')).map(l => N(l.id)));
      if (done) await mench.write(run, site, r.by, INCLUDE, { entity_in: k.payments, entity_out: N(id), num: r.for, value: done, replaces: r.link });
      if (until) await mench.facts(run, site, by, [{ type: INCLUDE, entity_in: k.until, entity_out: N(id), num: r.for, value: until }], { num: true });
    }); }
    return said;
  }
  // whether one of these may ask it: [ids] of a person and of the projects they open, or of one alone. What Stripe says is asked only where the day on Mench is past
  async function covered(id, price, whose) {
    if ((await makersOf(id)).map(N).some(x => whose.includes(x))) return 'makes'; const its = (await paying(id)).filter(r => whose.includes(r.for)), day = today(); if (its.some(r => r.until >= day)) return 'paid';
    for (const r of its) {
      const s = await look(id, r).catch(e => { log('[agents] the payment for agent ' + id + ' could not be asked for: ' + String(e && e.message).slice(0, 120)); return null; });
      if (s ? s.until >= day : r.until && r.until >= dayOf(now() - MOST.grace * DAY)) return 'paid';
    }
    return (await parts.taken(id)).some(x => whose.includes(x.who) && x.link < price.since) ? 'before' : '';
  }
  /** What this member has to pay for before an agent answers them: { id, price } of it or of the one it was begun from, or null @param {any} me @param {{ id: number }} agent */
  async function owes(me, agent) {
    const all = await prices(); if (!all.size || !me || !agent) return null; const line = [N(agent.id), ...await parts.from(agent.id)].filter(id => all.has(id)); if (!line.length) return null;
    const whose = [N(me.id), ...spaces.stand(await spaces.now(), N(me.id)).opens]; for (const id of line) if (!(await covered(id, all.get(id), whose))) return { id, price: all.get(id) };
    return null;
  }
  // what it costs, as a sentence for whoever would ask it or adopt it
  const says = (name, p) => Sx('SayCostsAMonthAdoptItOnItsPageAndItAnswersYou546k', "{} costs {} a month. Adopt it on its page, and it answers you", name, money(p.cents / 100, p.cur));
  /** ...as a sentence for whoever asks it, or '' @param {any} me @param {{ id: number, name: string }} agent */
  async function stops(me, agent) {
    const o = await owes(me, agent); if (!o) return ''; const [u] = o.id === N(agent.id) ? [agent] : await mench.entities(q, { id: o.id }, `coalesce(nullif(name, ''), handle) AS name`);
    return says(u ? u.name : agent.name, o.price);
  }

  /* For its page: { price: { cur, cents }, terms, mine: { state: 'makes', 'before', 'paid', 'late', 'way' (to be paid on Stripe's page still) or '', until, ends }, no: why it could not answer whoever would have to pay for it, also: [those the reader pays for and no longer runs], owner } for the one its reader
     decides for (`scope`: their own number or a project's). `owner`, for whoever made it first: the accounts they can choose, the one it is paid into, how many pay, and the currencies. undefined where nothing is to be said */
  async function page(me, agent, scope) {
    const k = await known(); if (!k) return undefined; const id = N(agent.id), price = (await prices()).get(id), first = !!me && N((await makersOf(id))[0]) === N(me.id); if (!price && !first) return undefined;
    const its = price && me ? await paying(id) : [], out = { price: price ? { cur: price.cur, cents: price.cents } : undefined, terms: k.terms };
    if (price && me) {
      const r = its.find(x => x.for === N(scope)), s = r ? await look(id, r).catch(() => null) : null, how = await covered(id, price, [N(scope)]), until = (s && s.until) || (r && r.until) || '';
      out.mine = { state: how === 'paid' ? (s && s.state === 'late' ? 'late' : 'paid') : how || (s && s.url ? 'way' : ''), until: until || undefined, ends: (s && s.ends) || undefined, yours: (r && r.by === N(me.id)) || undefined }; if (['', 'way'].includes(out.mine.state)) out.no = await answers(me, agent) || undefined;
      const p = await spaces.now(), lost = its.filter(x => x.by === N(me.id) && x.for !== N(me.id) && !isPage(x.ref) && x.until >= today() && !(p.byId.has(x.for) && spaces.runners(p, x.for).has(N(me.id))));
      if (lost.length) out.also = (await mench.entities(q, { id: lost.map(x => x.for) }, `handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => ({ handle: u.handle, name: u.name }));
    }
    if (first) { const at = await into(id), list = await accounts(N(me.id)); out.owner = { accounts: await Promise.all(list.map(async a => ({ handle: a.handle, name: a.name, on: (!!price && !!at && at.conn === N(a.id)) || undefined, test: (await client(a.id).then(c => c.mode === 'test').catch(() => false)) || undefined }))), payers: price ? await payers(id) : 0, currencies: await currencies(), least: MOST.least, most: MOST.most }; }
    return out;
  }

  /* ---------- what somebody does ---------- */
  // who pays for it today, those whose day on Mench is past asked for at Stripe first, a few at a time: [{ …, said }]. `every`: each of them is asked for, and where Stripe cannot be asked that is an error
  async function running(id, every = false) {
    const day = today(), out = [], its = (await paying(id)).filter(r => every || !isPage(r.ref)); for (let i = 0; i < its.length; i += 5) out.push(...await Promise.all(its.slice(i, i + 5).map(async r => ({ ...r, said: every ? await look(id, r, true) : r.until >= day ? { until: r.until } : await look(id, r).catch(() => null) }))));
    return out.filter(r => r.said && (every || r.said.until >= day));
  }
  const payers = async id => (await running(id)).length;
  // everybody who pays for it is charged no more once the month they paid is over, and a page somebody left open is closed: how many paid. Where Stripe cannot be told, that is an error, and nothing else is done either
  async function free(id) {
    let n = 0; for (const { said: s } of await running(id, true)) {
      if (s.url) await ask(id, c => c.closePage(s.ref)); else if (s.state === 'begun') await ask(id, c => c.monthlyStops(s.ref)); else if (s.state === 'paid' || s.state === 'late') { await ask(id, c => c.monthlyEnds(s.ref, true)); n++; } asked.delete(s.ref); }
    return n;
  }
  // what follows for who pays for one that costs nothing from now on, or is no more
  const leave = n => (n === 1 ? Sx('Say1PaysForItAndIsChargedNoMoreOnceTheMonthThey4503', "1 pays for it, and is charged no more once the month they paid is over.") : Sx('SayPayForItEachIsChargedNoMoreOnceTheMonthTheyP210e', "{} pay for it. Each is charged no more once the month they paid is over.", n));
  /** How many agents are paid into this connection: it stays while there is one @param {number} conn */
  const intoIt = async conn => { const k = await known(); return k ? (await mench.links(q, { entity_type: INCLUDE, entity_in: k.into, entity_out: mench.SOME, num: N(conn), alone: true }, 'l.id')).length : 0; };
  /* { do: 'price', agent, amount, currency, account } gives it a price, or none where the amount is empty; { do: 'pay', agent, for } opens Stripe's page; { do: 'paid', agent, session } back from it; { do: 'stoppay' | 'goonpay', agent, for }.
     `back`: the whole address of the agent's page, which Stripe leads back to */
  async function act(site, me, agent, body, back) {
    const k = await known(), does = String(body.do), id = N(agent.id); if (!k) throw new Say(Sx('SayAnAgentCannotHaveAPriceOnThisMenchYet49bi', "{An agent} cannot have a price on this {Mench} yet"));
    if (does === 'price') {
      if (N((await makersOf(id))[0]) !== N(me.id)) throw new Refuse(Sx('SayOnlyWhoeverMadeTheAgentFirstSaysWhatItCosts', "Only whoever made the {agent} first says what it costs")); const typed = String(body.amount ?? '').replace(/[,\s]/g, '');
      if (!typed) {
        const n = await payers(id); if (!body.confirmed) return { ok: false, ask: n ? leave(n) : Sx('SayWhoeverAdoptsItFromNowOnPaysNothing8nvx', "Whoever adopts it from now on pays nothing.") }; await free(id);
        await together(pool, async run => mench.takeBack(run, site.id, me.id, (await mench.links(run, { entity_type: INCLUDE, entity_in: [k.price, k.into], entity_out: id, alone: true }, 'l.id')).map(l => N(l.id)))); log('[agents] agent ' + id + ' costs nothing any more'); return { ok: true, agent: agent.handle };
      }
      const cents = Math.round(N(typed) * 100), cur = String(body.currency || '').toUpperCase(); if (!/^\d+(\.\d{1,2})?$/.test(typed) || cents < MOST.least * 100 || cents > MOST.most * 100) throw new Say(Sx('SayAPriceAMonthIsAnAmountBetweenAnd4r1n', "A price a month is an amount between {} and {}", MOST.least, MOST.most));
      if (!(await currencies()).includes(cur)) throw new Say(Sx('SayChooseACurrency', "Choose a currency")); const a = (await accounts(N(me.id))).find(x => low(x.handle) === low(body.account)); if (!a) throw new Say(Sx('SayChooseAStripeAccountYouConnected5vwr', "Choose {a Stripe} account you connected"));
      // the price is made at Stripe, and a page to pay it on is opened and closed again, so that whoever sets it learns now, and not whoever adopts it, where their key may not do that
      const s = await client(a.id), at = await back(agent.handle, ''), its = await s.priced({ cents, currency: cur, what: agent.name, meta: { mench_agent: String(id) } }), trial = await s.monthlyPage({ price: its.id, back: at, away: at, meta: { mench_agent: String(id) } }); await s.closePage(trial.id).catch(() => {});
      await together(pool, async run => { await mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: k.price, entity_out: id, value: lineOf(cents, cur) }, { type: INCLUDE, entity_in: k.into, entity_out: id, num: N(a.id), value: String(its.id) }]); });
      log('[agents] member ' + me.id + ' asks a price for agent ' + id); return { ok: true, agent: agent.handle };
    }
    const price = (await prices()).get(id);
    if (does === 'pay') {
      if (!price) throw new Say(Sx('SayItCostsNothingAnyMoreAdoptIt5pw5', "It costs nothing any more. Adopt it")); const w = await parts.whom(me, body.for), at = await back(agent.handle, w.you ? '' : body.for); if (await covered(id, price, [w.id])) throw new Say(Sx('SayNothingIsToBePaidForIt', "Nothing is to be paid for it")); const no = await answers(me, agent), to = await into(id); if (no) throw new Say(no);
      // one payment for each person and each project: a page they left open is opened again, somebody else's for the same project is closed first, and of a month that was never paid nothing is tried any more
      for (const r of (await paying(id)).filter(x => x.for === w.id)) {
        if (isPage(r.ref)) { const s = await look(id, r, true); if (s && s.until >= today()) return { ok: true, paid: true, until: s.until }; if (s && s.url && r.by === N(me.id)) return { ok: true, url: s.url }; if (s && s.url) await ask(id, c => c.closePage(r.ref)); }
        else { const s = await look(id, r, true); if (s && s.until >= today()) return { ok: true, paid: true, until: s.until }; if (s && s.state === 'late') await ask(id, c => c.monthlyStops(r.ref)); }
      }
      if (!to || !(await accounts(N((await makersOf(id))[0]))).some(a => N(a.id) === to.conn)) throw new Say(Sx('SayItsMakersStripeAccountCanNoLongerBeReachedWr8592', "Its maker's {Stripe} account can no longer be reached. Write to them"));
      const s = await (await client(to.conn)).monthlyPage({ price: to.price, back: at + (at.includes('?') ? '&' : '?') + 'paid={CHECKOUT_SESSION_ID}', away: at, meta: { mench_agent: String(id), mench_for: String(w.id) }, says: Sx('SayYouCanStopAtTheEndOfAnyMonthOnThePageOfOnMen4egk', "You can stop at the end of any month, on the page of {} on {Mench}.", agent.name) }); if (!s || !s.url) throw new Say(Sx('SayStripeDidNotGiveAPageToPayOn', "{Stripe} did not give a page to pay on"));
      await together(pool, run => mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: k.payments, entity_out: id, num: w.id, value: String(s.id) }], { num: true })); log('[agents] member ' + me.id + ' is on the way to paying for agent ' + id); return { ok: true, url: String(s.url) };
    }
    const its = await paying(id), p = await spaces.now(), runs = x => x === N(me.id) || (p.byId.has(x) && spaces.runners(p, x).has(N(me.id)));
    if (does === 'paid') {
      const ref = String(body.session || ''), r = its.find(x => x.ref === ref && x.by === N(me.id)), s = r ? await look(id, r, true) : null, f = r || its.filter(x => x.by === N(me.id) && x.until >= today()).pop(); if (!f) throw new Say(Sx('SayThatIsNotAPaymentOfYours', "That is not a payment of yours"));
      if (!((s ? s.until : f.until) >= today())) return { ok: true, paid: false }; const u = f.for === N(me.id) ? null : p.byId.get(f.for); await parts.adopt(site, me, agent, u ? u.handle : '', true); log('[agents] member ' + me.id + ' pays for agent ' + id); return { ok: true, paid: true, until: s ? s.until : f.until, for: u ? u.handle : undefined };
    }
    const want = low(body.for), at = !want || want === low(me.handle) ? N(me.id) : N((spaces.find(p, want) || {}).id), r = its.find(x => x.for === at && !isPage(x.ref) && (x.by === N(me.id) || runs(x.for))); if (!r) throw new Say(Sx('SayThatIsNotAPaymentOfYours', "That is not a payment of yours")); const stop = does === 'stoppay';
    const s = await ask(id, c => c.monthlyEnds(r.ref, stop)); if (!s) throw new Say(Sx('SayStripeNoLongerKnowsThatPayment', "{Stripe} no longer knows that payment")); asked.delete(r.ref); log('[agents] member ' + me.id + (stop ? ' stops paying' : ' goes on paying') + ' for agent ' + id); return { ok: true, until: untilOf(s, MOST.grace), ends: !!s.ends };
  }
  return { prices, owes, stops, says, page, act, free, payers, covered, paying, intoIt, leave };
};
module.exports.pure = { priceOf, lineOf, pricedSince, untilOf };
module.exports.TERMS = TERMS;
