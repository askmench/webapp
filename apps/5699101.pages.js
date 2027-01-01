// App 5699101 on mench.com: People (@People): the pages a space has for whoever has no account, and what they send lands in Leads. What Mench is, in full: https://mench.com/about
'use strict';
/* Three pages, each an app of its own that needs no account:

     @Join        whoever would like to work with a space says who they are, where, and on which days they can     comes in as somebody to work with
     @Earn        whoever has a home sees what homes like it earned with that space, and leaves a way to reach them     as a homeowner
     @GuestList   a guest says yes to hearing from that space, so that it may write to them                             as a guest

     what each asks   is a tree of intents that references @Start and the page (apps/5699101.forms.js, apps/6016312.trees.js): each step a question, in its own words and its place. One the code knows nothing of is asked like the
                  rest, and its answer stands under its question in the details of the lead. Where there is no such tree the page asks in the site's own words
     as what      the link that places a page under @LeadPages says which kind of lead comes in by it, as @LeadAgents does of an agent

     turned on    by an Include from the page to the space, written by whoever runs it. Its value is what they want it to say over the form. Without one the page opens nothing
     opened       at the page's address on the site of the space, or of the nearest space above it that has one; behind it stands the space, where that site is not its own. It shows the name and the picture of the space and what
                  they wrote, and nothing else of it
     sent         is a lead of that space (arrive, apps/5699101.leads.js), written by whoever runs the page, with the page as the app it came through and as how it came in. Whoever answers for the space is told, on their
                  phone and by email, and neither says how somebody is reached
     an estimate  is what homes of that city and size earned in the last year (apps/5699101.earns.js), of the homes that space looks after. Of fewer than three no number is said
     a yes        is kept with its day and its words, and only the guest themselves gives one. The same page takes it back, by the email address alone: whoever does is thanked alike, on the list or not. The page needs the postal
                  address of the space first (@PMSAddress): the law of Canada wants it beside a yes, and the one of the United States in every email

     an agent     may talk with whoever sent one, right there (apps/5699101.talk.js), where whoever runs the space turned it on beside the page. On @GuestList somebody may also ask without saying yes to offers: a name and a way to
                  reach them, and what they look for

   Somebody who tries often is not listened to for an hour. What stands in a field that nobody sees was written by a program: it is thanked, and kept nowhere. */
const mench = require('../interactions'), spaces = require('../spaces'), often = require('../often'), together = require('../together'), zones = require('../zones'), sitekey = require('../sitekey');
const Sx = require('../say');
const { INCLUDE } = require('../ids'), { made } = require('../memory'), { like, cities, table } = require('./5699101.earns');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, '').trim(), one = (s, most = MOST.name) => String(s ?? '').replace(/\u0000/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
/** what the code calls each page → the handle it was born with, and what somebody who sends it would be where the link that places it under @LeadPages does not say so (`would`) */
const PAGES = { join: ['Join', 'TeamUsers'], earn: ['Earn', 'HomeOwners'], guestlist: ['GuestList', 'Guests'] };
const MOST = require('../numbers')({ sent: 'SentFromOneAddressAnHour', page: 'SentThroughOnePageAnHour', seen: 'EstimatesAnHour', text: 'CharactersInAnImportedField', name: 'CharactersInAName', says: 'CharactersInADescription', talks: 'MessagesFromOneAddressAnHour' }), SOON = 2000;
const keyOf = v => Object.keys(PAGES).find(k => k === low(v) || low(PAGES[k][0]) === low(v)) || '';
/** a sum as it is said to whoever asked: CA$2,900 */
const money = (v, cur) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(v); } catch (e) { return N(v).toLocaleString('en-US') + ' ' + cur; } };

/* `leads`, `earns`: what comes in, and what homes earned; `forms`: what each page asks, as Mench says it (apps/6016312.trees.js); `homes(me)`: the homes a member looks after; `memberAs(id)`: a member as the server knows them; `siteOf(id)`: the site an entity is, with its address, or null; `pathOf(handle)`:
   the address of an app; `as(app, work)`: what is written meanwhile is written by that app; `tell(what)`: a lead came in, for one of those who answer for the space; `mail(to, { subject, text, link, site })`: an email to whoever
   put themselves on a list, with the way off it; `sign(text)`, `agents`, `converse`, `portfolio`: what an agent that talks there needs (apps/5699101.talk.js) */
module.exports = ({ q, pool, pub, born, leads, earns, forms = { anybody: async () => undefined }, homes = async () => [], memberAs, siteOf, pathOf, as = (app, work) => work(), tell = () => {}, mail = async () => {}, sign = () => '', agents = null, converse = null, portfolio = null, now = Date.now, log = () => {} }) => {
  const sends = often(() => MOST.sent, { now }), through = often(() => MOST.page, { now }), sees = often(() => MOST.seen, { now }), speaks = often(() => MOST.talks, { now });
  const shut = () => new pub.Say(Sx('SayThisPageIsNotOpen', "This page is not open")), tooMany = () => new pub.Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
  const ids = async () => { const t = await born.idsOf(q, [...Object.values(PAGES).map(p => p[0]), 'PMSAddress', 'Leads']), out = { address: N(t.pmsaddress) || 0, leads: N(t.leads) || 0, of: {} }; for (const [k, [b]] of Object.entries(PAGES)) out.of[k] = N(t[b.toLowerCase()]) || 0; return out; };

  /** The pages of a space that are open: { join: { link, says, who } }. Only what somebody who runs it wrote turns one on */
  async function opened(id) {
    const t = await ids(), of = Object.entries(t.of).filter(x => x[1]), out = {}; if (!of.length || !id) return out; const p = await spaces.now(), s = p.byId.get(N(id)); if (!s || s.archived) return out;
    const rows = await mench.links(q, { entity_in: of.map(x => x[1]), entity_type: INCLUDE, entity_out: s.id, alone: true }, 'l.id, l.entity_in, l.entity_creator AS creator, l.value', 'l.id'); if (!rows.length) return out;
    const ran = await spaces.ran(s.id), today = spaces.runners(p, s.id, false); for (const l of rows) if (ran(N(l.creator), N(l.id))) out[of.find(x => x[1] === N(l.entity_in))[0]] = { link: N(l.id), says: one(l.value, MOST.says), who: today.has(N(l.creator)) ? N(l.creator) : [...spaces.heads(p, s.id), ...today][0] || N(l.creator) };
    return out;
  }
  /** Which of these pages open nothing at their own address on a site, by their numbers: whoever runs its space did not turn them on @param {{ id: number }} site */
  const shutOn = async site => { const [on, t] = await Promise.all([opened(site.id), ids()]); return new Set(Object.entries(t.of).filter(([k]) => !on[k]).map(x => x[1])); };
  /** A page, by its name and its space: with no space named, the one whose site this is. { k, s, on, me: who runs it, as a member } or null */
  async function find(site, body) {
    const k = keyOf(body.of), p = await spaces.now(), s = k && (one(body.space) ? spaces.find(p, one(body.space)) : p.byId.get(N(site.id))), on = s && (await opened(s.id))[k]; if (!on) return null;
    const me = await memberAs(on.who), t = await ids(); return me ? { k, s, on, p, me: { id: N(me.id), handle: me.handle }, page: t.of[k], named: await nameOf(t.of[k]) || PAGES[k][0] } : null;
  }
  // the agent that talks with whoever sent a page, where there is one (apps/5699101.talk.js)
  const talks = agents ? require('./5699101.talk')({ q, pub, born, sign, agents, converse, leads, homes, portfolio, memberAs, hear: (x, lead, title, body) => heard(x, lead.h, title, body || Sx('SayReadItInLeads67h7', "Read it in {Leads}.")), now, log }) : null, talksOn = x => (talks ? talks.on(x.s, x.page).catch(e => { log('[talk] which agent talks was not read: ' + String(e && e.message).slice(0, 120)); return null; }) : null);
  // where a space is at home: its own site, or that of the nearest space above it that has one
  async function siteFor(p, s) { for (let t = s; t; t = p.byId.get(t.up)) { const own = t.site ? await siteOf(t.id) : null; if (own && own.host) return own; } return null; }
  /** the address of a page of a space, for whoever gives it to somebody: superhost.example/join, or mench.com/join/@Space */
  async function addressOf(p, s, k, site) { const at = await siteFor(p, s) || site; return 'https://' + at.host + await pathOf(PAGES[k][0], N(at.id) === s.id ? '' : '/@' + s.handle); }
  /** what this page asks, or undefined where no tree says so; and as what somebody who sends it comes in @param {string} k */
  const asked = k => forms.anybody(PAGES[k][0]).catch(() => undefined);
  const would = k => made('as what somebody who sends the page ' + k + ' comes in', async () => {
    const t = await ids(), list = N(await born.idOf(q, 'LeadPages')) || 0, [l] = list && t.of[k] ? await mench.links(q, { entity_in: list, entity_out: t.of[k], entity_type: INCLUDE, alone: true }, 'l.value', 'l.id DESC', 1) : [], id = N((/^@(\d+)/.exec((l || {}).value || '') || [])[1]); return (id && await leads.kindOf(id)) || PAGES[k][1];
  });
  // what was answered to the questions the code knows nothing of, each under its question; and the first that has to be answered and was not
  function others(tree, more) {
    const by = new Map((Array.isArray(more) ? more : Object.entries(more && typeof more === 'object' ? more : {}).map(([h, v]) => ({ h, v }))).slice(0, 60).map(x => [low(x && x.h), [].concat((x && x.v) ?? []).slice(0, 60).map(v => one(v, MOST.text)).filter(Boolean).join(', ')])), lines = [];
    for (const s of tree ? tree.steps : []) { if (s.part) continue; const v = by.get(low(s.h)) || ''; if (s.need && !v) throw new pub.Say(Sx('SayAnswerThisOneToo72ch', "Answer this one too: {}", s.t)); if (v) lines.push(s.t + (/[?!.:]$/.test(s.t) ? ' ' : ': ') + v); }
    return lines;
  }
  const postal = async id => { const t = await ids(), [l] = t.address ? await mench.links(q, { entity_in: t.address, entity_out: id, entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.id, l.value', 'l.id DESC', 1) : []; return l ? { link: N(l.id), text: one(l.value) } : null; };
  // what a guest says yes to. It is shown to them in these words, and kept in them
  const yesTo = s => Sx('SayYesMayEmailMeOffersForStaysInItsHomesICanSto5pg1', "Yes, {} may email me offers for stays in its homes. I can stop at any time.", s.name);

  /** The homes a space looks after, each with what it earned: of those whoever runs the page reads, the ones that came in for this space, for one above it or for one under it. null while they are still being read */
  async function homesOf(me, p, s) {
    const all = await earns.of(me); if (!all) return null; const near = new Set([s.id, ...spaces.above(p, s.id), ...spaces.under(p, s.id, true)].map(N));
    const its = new Set((await homes(me)).filter(h => (h.at || []).some(x => near.has(N(x)))).flatMap(h => (h.all || [h]).map(x => N(x.id)))); return all.filter(x => x.ids.some(id => its.has(N(id))));
  }

  /** GET /api/leadpage?of=&space=: what a page shows whoever opens it, with an account or without one */
  async function page(site, query = {}) {
    const x = await find(site, query); if (!x) return { ok: false, error: Sx('SayThisPageIsNotOpen', "This page is not open") }; const { p, s, k } = x, its = await talksOn(x), at = await siteFor(p, s), list = k === 'earn' ? await homesOf(x.me, p, s).catch(() => null) : null, where = k === 'guestlist' ? await postal(s.id) : null;
    return { ok: true, of: k, asks: await asked(k), space: { h: s.handle, name: s.name, cover: s.cover || '', home: at ? 'https://' + at.host : '' }, says: x.on.says, talks: its ? talks.card(its.agent) : undefined, policy: await born.tagOf(q, 'PrivacyPolicy').catch(() => ''), ...(k === 'earn' ? { cities: cities(list || []), wait: !list || undefined } : {}), ...(k === 'guestlist' ? { yes: yesTo(s), address: where ? where.text : '' } : {}) };
  }

  // what a page says of itself to a visitor (the page itself says the same: apps/5699101.page.pages.js)
  const CALLS = { join: name => [Sx('SayJoinOurTeam', "Join our team"), Sx('SayTellWhoYouAreAndWhatYouDoTheyWriteOrCallYouB6gal', "Tell {} who you are and what you do. They write or call you back.", name)], earn: name => [Sx('SayWhatWouldMyHomeEarn2o13', "What would my home earn?"), Sx('SaySeeWhatHomesLikeYoursEarnedWithInTheLastYear5mwm', "See what homes like yours earned with {} in the last year.", name)],
    guestlist: name => [Sx('SayBookDirectNextTime', "Book direct next time"), Sx('SayWritesToYouNowAndThenAboutItsHomesSoYouCanBo6lvn', "{} writes to you now and then about its homes, so you can book with them directly.", name)] };
  /** What a link to one says where it is pasted, by the address it leads to: { title, about }, or null where it is no page of a space */
  async function pitch(site, to) {
    const [first, on = ''] = String(to || '').split('/').filter(Boolean); if (!first) return null; let k = ''; for (const [x, [b]] of Object.entries(PAGES)) if ((await pathOf(b)).toLowerCase() === '/' + first.toLowerCase()) k = x;
    const x = k && await find(site, { of: k, space: on[0] === '@' ? on : '' }); if (!x) return null; const [title, about] = CALLS[k](x.s.name); return { title, about: x.on.says || about };
  }

  // what a home like this earned, in the words of whoever reads the lead
  const worked = (got, city, beds) => [beds === 0 ? Sx('SayAStudioIn3gbi', "A studio in {}", city) : beds === 1 ? Sx('SayAHomeWith1BedroomIn152v', "A home with 1 bedroom in {}", city) : Sx('SayAHomeWithBedroomsIn56ro', "A home with {} bedrooms in {}", beds, city),
    !got || got.few ? Sx('SayTheyWereToldNoNumberTooFewHomesAreLikeIt9sl9', "They were told no number: too few homes are like it") : Sx('SayTheyWereToldThatHomesLikeItEarnedToAMonth130e', "They were told that {} homes like it earned {} to {} a month", got.homes, money(got.low, got.cur), money(got.high, got.cur))].join('\n');
  const typed = body => ({ city: one(body.city), beds: Math.min(20, Math.max(0, Math.round(N(body.beds)) || 0)) });
  const nameOf = async (id, col = 'name') => { const [u] = id ? await mench.entities(q, { id }, `handle, coalesce(nullif(name, ''), handle) AS name`) : []; return u ? u[col] : ''; };
  // whoever answers for the space hears of it at once: who, and what they want. How they are reached stands in the lead alone
  async function told(x, lead, as$ = '') {
    await heard(x, lead.h, { ask: Sx('SayAskedAboutAStayWith04uo', "{} asked about a stay with {}", lead.name, x.s.name), join: Sx('SayWouldLikeToWorkWith7nkz', "{} would like to work with {}", lead.name, x.s.name), earn: Sx('SayAskedWhatTheirHomeWouldEarnWith7wvl', "{} asked what their home would earn with {}", lead.name, x.s.name), guestlist: Sx('SayWouldLikeToHearFrom02cu', "{} would like to hear from {}", lead.name, x.s.name) }[as$ || x.k], Sx('SayItStandsFirstInLeads17m2', "It stands first in {Leads}."));
  }
  async function heard(x, h, says, body) {
    const at = await siteFor(x.p, x.s), path = await pathOf('People', '?tab=' + encodeURIComponent(low(await nameOf((await ids()).leads, 'handle'))) + '&lead=' + encodeURIComponent(h)), who = spaces.heads(x.p, x.s.id);
    for (const id of who.length ? who : [x.me.id]) await tell({ me: { id: N(id) }, what: { title: says, body, to: path, tag: 'lead' }, lead: { subject: says, path, site: at, intent: h } });
  }
  // a guest who said yes has it in writing, with the way out, and so has whoever was put on the list by somebody else
  async function welcome(x, email, site) {
    const at = await addressOf(x.p, x.s, 'guestlist', site), stop = at + '?stop', where = await postal(x.s.id), from = await siteFor(x.p, x.s);
    await mail(email, { subject: Sx('SayYouAreOnTheListOf5mwt', "You are on the list of {}", x.s.name), link: stop, site: from, text: [Sx('SayYouAskedForOffersForStaysInItsHomesThisEmail9pl6', "You asked {} for offers for stays in its homes. This email says that you are on the list. If that was not you, the last line takes you off it.", x.s.name),
      [x.s.name, where && where.text].filter(Boolean).join('\n')].join('\n\n') });
  }

  /** POST /api/leadpage: { of, space, do: 'see', city, beds } what homes like one earned; { …, values: { name, email, phone, place, details }, days, city, beds, yes, more: [{ h: a question of the page, v: what was answered }] } what somebody sends; { …, do: 'stop', email } no more offers.
      `from`: the address it came from */
  async function send(site, body = {}, from = '') {
    const x = await find(site, body); if (!x) throw shut(); const { k, s, p, me } = x, v = body.values && typeof body.values === 'object' ? body.values : {}, asks = k === 'earn' ? typed(body) : null;
    if (body.do === 'see') {
      if (!asks) throw shut(); if (!asks.city) throw new pub.Say(Sx('SayWriteTheCityItIsIn', "Write the city it is in")); if (!sees(from)) throw tooMany();
      const list = await homesOf(me, p, s); return list ? { ok: true, got: like(list, asks.city, asks.beds) } : { ok: true, wait: true };
    }
    if (one(body.website)) return { ok: true, sent: true };
    if (body.do === 'talk' || body.do === 'read') { if (!talks) throw shut(); if (!speaks(from)) throw tooMany(); return body.do === 'read' ? talks.look(x, body.word) : as(PAGES[k][0], () => talks.talk(site, x, body)); }
    if (!sends(from) || !through(s.id)) throw tooMany();
    const day = zones.dayIn((await zones.now(q)).of(s.id)), named = await nameOf((await ids()).of[k]) || PAGES[k][0], written = work => as(PAGES[k][0], work), kind = await would(k), bring = more => written(() => leads.arrive(site, me, { space: s.handle, kind, from: named, ...more }));
    if (body.do === 'stop') {
      const email = k === 'guestlist' ? sitekey.email(one(body.email, 254)) : ''; if (!email) throw new pub.Say(Sx('SayWriteYourEmailAddress', "Write your email address")); const says = Sx('SayAskedToGetNoMoreOffers', "Asked to get no more offers");
      await bring({ values: { email, details: says }, hears: { k: 'stop', words: says } });
      log('[pages] somebody asked @' + s.handle + ' for no more offers'); return { ok: true, stopped: true };
    }
    const asksOne = body.do === 'ask', its = asksOne || k !== 'earn' ? await talksOn(x) : null; if (asksOne && (!its || k !== 'guestlist')) throw shut(); const talking = async got => (its ? (await talks.open(x, got) || {}).word : undefined);      // (asksOne: a question alone, with no yes to offers)
    const values = { name: one(v.name), email: one(v.email, 254), phone: one(v.phone, 60), place: one(v.place) }, words = String(v.details || '').slice(0, MOST.text), says = [], tree = await asked(k); let hears = null;
    if (!values.name) throw new pub.Say(Sx('SayWriteYourName', "Write your name")); if (!values.email && !values.phone) throw new pub.Say(Sx('SayWriteYourPhoneNumberOrYourEmailAddress', "Write your phone number or your email address"));
    if (asksOne) { if (!words.trim()) throw new pub.Say(Sx('SayWriteWhatYouAreLookingFor', "Write what you are looking for")); const got = await bring({ values: { ...values, details: Sx('SayAskedOn0asc', "Asked on {}", named) }, day, again: Sx('SayAskedAgainOn22hv', "Asked again on {}", named) }); log('[pages] @' + s.handle + ': somebody asked on ' + k);
      await told(x, got, 'ask').catch(e => log('[pages] nobody was told of it: ' + String(e && e.message).slice(0, 120))); const word = await talking(got); return { ...(await as(PAGES[k][0], () => talks.talk(site, x, { word, words }))), talk: word }; }
    if (k === 'join') { const days = (Array.isArray(body.days) ? body.days : []).map(d => one(d, 20)).filter(Boolean).slice(0, 7); if (days.length) says.push(Sx('SayCanWorkOn3a0l', "Can work on {}", days.join(', '))); }
    if (k === 'earn' && asks.city) { const list = await homesOf(me, p, s).catch(() => null); says.push(worked(list && like(list, asks.city, asks.beds), asks.city, asks.beds)); if (!values.place) values.place = asks.city; }
    if (k === 'guestlist') { if (!values.email) throw new pub.Say(Sx('SayWriteYourEmailAddress', "Write your email address")); if (body.yes !== true) throw new pub.Say(Sx('SayTickThatMayWriteToYou5bos', "Tick that {} may write to you", s.name)); hears = { k: 'yes', words: yesTo(s) }; }
    const empty = (tree ? tree.steps : []).find(x => x.need && ['place', 'details'].some(f => x.part === 'values.' + f && !one(v[f]))); if (empty) throw new pub.Say(Sx('SayAnswerThisOneToo72ch', "Answer this one too: {}", empty.t)); says.push(...others(tree, body.more));
    const got = await bring({ values: { ...values, details: [...says, words].filter(Boolean).join('\n') }, day: k === 'guestlist' && !words.trim() ? '' : day, hears, again: Sx('SaySentAgainThrough22a5', "Sent again, through {}", named) }); log('[pages] @' + s.handle + ': one through ' + k + (got.had ? ', who is there already' : ''));
    await told(x, got).catch(e => log('[pages] nobody was told of it: ' + String(e && e.message).slice(0, 120)));
    if (hears && got.heard !== 'yes') await welcome(x, sitekey.email(values.email), site).catch(e => log('[pages] a guest was not written to: ' + String(e && e.message).replace(/\S+@\S+/g, '…').slice(0, 120)));
    const word = await talking(got); return { ok: true, sent: true, ...(word ? { talk: word } : {}) };
  }

  /* ---------- for whoever runs the space ---------- */
  const signedIn = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  /** GET /api/people/pages?space=: the pages of a space its reader runs, how each stands and its address. With none named: the first of theirs that has one open, else the one most of their homes came in for. Of several, since what came in
      for a space came in for the ones it is shared with above it too: the one whose site this is, or else the one furthest down */
  async function mine(site, me, want = '') {
    signedIn(me); const t = await ids(); if (!Object.values(t.of).every(Boolean)) return { ok: true, ready: false }; const p = await spaces.now(), how = spaces.stand(p, me.id), its = spaces.order(p).map(id => p.byId.get(id)).filter(s => !s.archived && how.runs.has(s.id) && (how.opens.has(s.id) || how.in.has(s.id)));
    if (!its.length) return { ok: true, ready: true, spaces: [] };
    const open = new Set((await mench.links(q, { entity_in: Object.values(t.of), entity_type: INCLUDE, entity_out: its.map(s => s.id), alone: true }, 'l.entity_out')).map(l => N(l.entity_out))), many = new Map(); if (!low(want) && !open.size) for (const h of await homes(me).catch(() => [])) for (const id of h.at || []) many.set(N(id), (many.get(N(id)) || 0) + 1);
    const s = its.find(x => low(x.handle) === low(want)) || its.find(x => open.has(x.id)) || [...its].sort((a, b) => (many.get(b.id) || 0) - (many.get(a.id) || 0) || (many.size ? (b.id === N(site.id)) - (a.id === N(site.id)) || spaces.above(p, b.id).length - spaces.above(p, a.id).length : 0))[0], on = await opened(s.id), where = await postal(s.id), here = new Set(its.map(x => x.id)), hear = (await leads.listeners(me, s.id)).length, tells = await Promise.race([homesOf(me, p, s).catch(() => null), new Promise(done => setTimeout(done, SOON, null))]);      // (tells: what @Earn tells an owner today, so that whoever turns it on has read it; null while the bookings are still being read)
    return { ok: true, ready: true, space: s.handle, spaces: its.map(x => ({ h: x.handle, name: x.name, deep: spaces.above(p, x.id).filter(id => here.has(id)).length })), address: where ? where.text : '', hear, pages: await Promise.all(Object.keys(PAGES).map(async k => ({ k, name: await nameOf(t.of[k]), on: !!on[k], says: (on[k] || {}).says || '', agents: talks && on[k] ? await talks.choices(me, s, t.of[k]).catch(() => []) : [], at: await addressOf(p, s, k, site), ...(k === 'earn' ? { tells: tells && table(tells) } : {}) }))) };
  }
  /** GET /api/people/pages?space=&list=1: whom an offer may go to, and what every one of them has to end with */
  async function list(site, me, want) {
    signedIn(me); const p = await spaces.now(), s = spaces.find(p, want), how = spaces.stand(p, me.id); if (!s || !how.opens.has(s.id)) throw new pub.Refuse(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const where = await postal(s.id), at = await addressOf(p, s, 'guestlist', site); return { ok: true, name: s.name, emails: (await leads.listeners(me, s.id)).map(x => x.email), ends: [s.name + (where ? ', ' + where.text : ''), Sx('SayYouGetThisEmailBecauseYouAskedForItAt0w4f', "You get this email because you asked for it at {}", at), Sx('SayToGetNoMoreOfThem1nir', "To get no more of them: {}", at + '?stop')].join('\n') };
  }
  /** POST /api/people/pages: { space, page, on, says }, { space, page, agent: the one that talks there, or '' } and { space, address }, by whoever runs it */
  async function set(site, me, body = {}) {
    signedIn(me); const p = await spaces.now(), s = spaces.find(p, body.space), t = await ids(); if (!s || !spaces.stand(p, me.id).runs.has(s.id)) throw new pub.Refuse(Sx('SayOnlyWhoeverRunsTheSpaceSaysThat', "Only whoever runs the {space} says that"));
    if (body.address !== undefined) {
      const text = one(body.address), had = await postal(s.id), on = await opened(s.id); if (!t.address) throw shut(); if (on.guestlist && text.length < 8) throw new pub.Say(Sx('SayWriteThePostalAddressYouCanBeReachedAtFirst', "Write the postal address you can be reached at first"));
      if (text !== (had || {}).text) await together(pool, run => (text ? mench.write(run, site.id, me.id, INCLUDE, { entity_in: t.address, entity_out: s.id, value: text, replaces: had ? had.link : undefined }) : mench.takeBack(run, site.id, me.id, had && had.link)));
      return mine(site, me, s.handle);
    }
    const k = keyOf(body.page), had = k && (await opened(s.id))[k], says = one(body.says === undefined ? (had || {}).says : body.says, MOST.says); if (!k || !t.of[k]) throw shut();
    if (body.agent !== undefined) { if (!talks || !had) throw shut(); await together(pool, run => talks.choose(run, site, me, s, t.of[k], body.agent)); log('[pages] member ' + me.id + (one(body.agent) ? ' lets ' + one(body.agent) + ' talk on ' : ' lets no agent talk on ') + k + ' for @' + s.handle); return mine(site, me, s.handle); }
    if (body.on && k === 'guestlist' && !((await postal(s.id)) || {}).text) throw new pub.Say(Sx('SayWriteThePostalAddressYouCanBeReachedAtFirst', "Write the postal address you can be reached at first"));
    if (body.on ? !had || had.says !== says : had) await together(pool, run => (body.on ? mench.write(run, site.id, me.id, INCLUDE, { entity_in: t.of[k], entity_out: s.id, value: says || undefined, replaces: had ? had.link : undefined }) : mench.takeBack(run, site.id, me.id, had.link)));
    log('[pages] member ' + me.id + ' turned ' + k + (body.on ? ' on' : ' off') + ' for @' + s.handle); return mine(site, me, s.handle);
  }
  return { page, pitch, send, mine, list, set, opened, shutOn, said: lead => (talks ? talks.of(lead) : []) };
};
require('../numbers').live(module.exports, { PAGES, keyOf, money });
