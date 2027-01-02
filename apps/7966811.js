// App 7966811 on mench.com: Guest Stay (@GuestStay, born @YourStay): the page of one stay, opened by its guest with a link that is theirs alone, and where whoever looks after the stays sees how far each guest is. What Mench is, in full: https://mench.com/about
'use strict';
/* A guest opens it with no account. It shows their own stay and nothing of anybody else: what Genie AI may tell this guest that day, by the same three steps (apps/3900176.js genieTold), what they are asked to do before they
   arrive, and what they asked or reported there.

     the link         /gueststay#<stay>.<word>. No browser sends a server what stands after #. The word is the stay and the mark of its newest link, signed with the site key: it is kept nowhere and in no log, nobody
                      can work it out, and whoever looks after the stay can be shown it again
     on Mench    @GuestPages → a space: every guest with a confirmed stay in one of its homes has a page. @GuestPages → a stay, its value a mark: a new link was made, and the one before opens nothing
     how long         from the day the stay is confirmed until some days after it ends (@DaysAGuestPageLasts). One that was called off opens nothing, nor does one of a home Genie is off for. Why a link opens nothing
                      is not said, and whoever tries many is not listened to for an hour
     the steps        what a space asks of its guests: each an entity under @GuestStaySteps, said of the space by whoever runs it (an Include). The agreement is an intent, on the list @GuestStayAgreement for the space.
                      Done, the same entity is said of the stay, written as the guest: when they arrive; the name they signed with and which version of the agreement; and the file of their photo ID. With
                      @GuestStayStepsFirst said of the space, how to get in is shown only once all of them are done
     the photo ID     is locked as it arrives (apps/12524.js takeSealed). Whoever runs the space sees it, and nobody else; no AI model is sent it. It is deleted @DaysAPhotoIDIsKept days after they leave, or once the stay is called off (tidy)
     the deposit      is a card a guest who pays the host themselves leaves on Stripe's own page (7966811.deposit.js). Nothing is charged or held as they do. Whoever runs the space may charge it afterwards, up to the deposit, and says what for
     what is broken   is reported as Fix has it (apps/7938657.js report), written as the guest, for whoever looks after that home
     what is asked    is read as a guest's message is (apps/7704294.js reading), by the AI model and with the key of whoever has reading on, and kept as a reading whose place is this page (WHERE). It is answered at
                      once where whoever runs the space said that Genie AI may answer by itself, and it is as sure as they want. Anything else waits for a person, under Waiting for you: what they send stands on the
                      page then, their own words as a reply to the reading

   Whoever reads a stay is given its link in the window of the reservation, and the list of the stays to come has every link. Whoever runs the space turns the pages on, says what is asked, and makes a new link. Nothing here
   sends a link to a guest. */
const mench = require('../interactions'), { made } = require('../memory');
const crypto = require('crypto');
const often = require('../often'), together = require('../together'), born = require('../born'), named = require('../named'), entities = require('../entities');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { inert, REF_LINE } = require('./7704290'), { WHERE, MOST, sends } = require('./7704294'), agreements = require('./7660434'), Deposit = require('./7966811.deposit'), MENU = require('./7966811.menus'), { siteOf } = require('./3900264.bookings');
const { INCLUDE, MENTION, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED } = require('../ids'), { within, wrote, no } = require('../rights');
const SETS = 'MaySetUpGuestPages', CHARGES = 'MayChargeDeposits', SEES = 'MayOpenGuestIDs';      // what somebody who runs no space can be given here, in the spaces they are in: each by itself (rights.js)
const N = Number, low = s => String(s || '').toLowerCase(), STAY = /^S[0-9a-f]{14}$/, WORD = /^[A-Za-z0-9_-]{43}$/, HOUR = /^([01]\d|2[0-3]):[03]0$/, FEATURE = 'GenieGuestReplies';
const STEP = named(Object.fromEntries(Object.entries(MENU.GuestStaySteps).filter(([k]) => k !== '_'))), FIRST = named({ first: 'GuestStayStepsFirst' });
const MAY = require('../numbers')({ days: 'DaysAGuestPageLasts', asks: 'QuestionsOfAGuestAnHour', near: 'DaysBeforeAStayItsKeyIsTold', keeps: 'DaysAPhotoIDIsKept', tries: 'LinksAGuestMayTry', shown: 'QuestionsOnAGuestPage', acts: 'ActsOfAGuestAnHour', dollars: 'MostDollarsOfAnOffer', photos: 'PhotosOfAGuestReport' }), DAY = 864e5;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const dayOf = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const plus = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10), nights = (a, z) => Math.round((Date.parse(z) - Date.parse(a)) / DAY);
const wordsOf = body => String(body || '').split('\n').filter(l => !REF_LINE.test(l)).join('\n').replace(/[\u200b\u2060]/g, '').trim();      // a person's answer, without the lines that say what it answers and who reads it
const firstName = name => { const first = String(name || '').trim().split(/\s+/)[0] || ''; return /^[\p{L}'’.-]{2,30}$/u.test(first) ? first : ''; };

// How a field is shown there is said by the list it stands on under @GuestPageFields (7966811.menus.js): what the page says already in words of its own, what is counted or chosen and stands in a few words, money in
// the currency of the stay, where the home is. One on none of them is its name and what it says. (What the PMS says a stay costs is what the host is paid: as money it is shown only to a guest who pays the host, and never
// to one who paid a channel another sum)
const SHOWN_AS = Object.entries(MENU.GuestPageFields).filter(([k]) => k !== '_').map(([k, born]) => [low(born), k]);
/** @returns {Promise<Map<number, string>>} a field's number → how it is shown */
const shownAs = async q => new Map(((await entities.tree(q, 'GuestPageFields', 2) || {}).kids || []).flatMap(way => { const how = (SHOWN_AS.find(([born]) => born === low(way.born)) || [])[1]; return how ? way.kids.map(f => [N(f.id), how]) : []; }));
/* What a page shows of the facts Genie AI may tell a guest: the ones a field says, each a part of the page by who may be told it, and by what it is of: [name, what it says, how it is shown]. What is worked out for Genie AI
   alone (who is in the unit around the stay, where it was paid) is no field, and stands on no page. `tierOf`: a field's number → who may be told it; `how`: → how it is shown. While Mench says that of no field, none is */
function parts(facts, tierOf, how) {
  const rows = (list, of) => (how.size ? list || [] : []).filter(f => f[2] && how.get(N(f[2])) !== 'said').map(([name, value, id]) => ({ name, value, of, tier: tierOf.get(N(id)) || 'anyone', how: how.get(N(id)) })), all = [...rows(facts.stay && facts.stay.facts, 'stay'), ...rows(facts.listing && facts.listing.facts, 'home')];
  const take = test => all.filter(test).map(({ name, value, how }) => (how ? [name, value, how] : [name, value]));
  return { near: take(x => x.tier === 'near'), stay: take(x => x.tier !== 'near' && x.of === 'stay'), house: [...take(x => x.tier === 'confirmed' && x.of === 'home'), ...take(x => x.tier === 'anyone' && x.of === 'home')] };
}
// what a space asks of one guest: the deposit is for those who pay the host themselves (`pays`), and only where there is an account to charge it through
const forOne = (asks, pays) => (pays && asks.account ? asks : { ...asks, steps: asks.steps.filter(k => k !== 'deposit') });
/* The steps of a stay, in their order: [{ key, done, value }]. `asks`: what its space asks (asksOf); `did`: Map(a step → { value, num, time }), what the guest did (didOf); `here`: since yesterday or longer: whoever is in the
   home already is not asked when they arrive */
const stepsOf = (asks, did, here = false) => asks.steps.map(key => ({ key, done: did.has(key), ...(did.get(key) || {}) })).filter(t => t.done || !(here && t.key === 'arrival'));

/* sign(text)  with the site key.  pms.reach(connection)  who made it.  fixes  the app that takes what is broken: report(site, me, home, text, files, writer) and open(me).  files.remove(name)  deletes a kept file.
   direct(channels)  of which channels the guests pay the host themselves (apps/7930782.js).  extras  what a guest can add to their stay (apps/7970737.js): forGuest, guestDoes */
module.exports = ({ q, pool, pub, sign, pms, portfolio, genie, skills, ai, context, nearby = async () => ({ all: new Set(), map: new Set() }), fixes = null, files = null, extras = null, direct = async () => new Set(), log = () => {}, moved = () => {}, now = Date.now, mark = () => crypto.randomBytes(6).toString('hex') }) => {
  const Say = pub.Say, wrong = often(() => MAY.tries, { now }), asked = often(Infinity, { now }), acted = often(() => MAY.acts, { now }), busy = new Set();
  const field = async () => N(await born.idOf(q, 'GuestPages').catch(() => 0)) || 0;
  const over = () => ({ ok: false, over: true, error: Sx('SayThisPageIsNotOpenAskWhoeverYouBookedWithForI6yzm', "This page is not open. Ask whoever you booked with for its link.") });
  // whose word counts in a space: who runs it, and who made the connection. And whoever was given a part of it, for that part (rights.js)
  const whose = s => [...new Set([s.me.id, ...s.p.runners])];

  /* ---------- a stay, its link and what stands on its page ---------- */
  // the space that looks after what a connection brings in: the one it was made for, else the first it is shared with. `r`: the connection, as pms.reach gives it
  async function keeperOf(r) { const all = await skills.spacesOf({ id: N(r.conn.creator) }); return all.find(x => x.id === N(r.conn.company) && x.conns.has(N(r.conn.id))) || all.find(x => x.conns.has(N(r.conn.id))) || null; }
  // the spaces of a member that look after stays. Another one their connection is shared with reads the same stays, and what was said there would reach no guest
  async function minds(me) {
    const mine = await skills.spacesOf(me), those = await made('which spaces of ' + me.id + ' look after stays', async () => { const ids = new Set();
      for (const c of new Set(mine.flatMap(p => p.list.map(x => N(x.id))))) { const r = await pms.reach(c).catch(() => null); if (r && r.conn.pms && (r.conn.pms.adapter.kinds || []).some(k => k.born === 'Reservations')) { const p = await keeperOf(r); if (p) ids.add(p.id); } }
      return ids; }, { of: [me.id, ...mine.flatMap(p => [p.id, ...p.list.map(x => x.id)])] });
    return mine.filter(p => those.has(p.id));
  }
  // the stay with this handle (`any`: or the home, whose code was scanned: apps/11542291.js): { id, h, me: with whose rights it is read, p: the space that looks after it, conn, on: its guests have pages, mark: of its newest link }, or null
  async function stayAt(h, any = false) {
    const at = await field(), [u] = any || STAY.test(h) ? await mench.entities(q, { handle: h }, 'id, handle, entity_creator AS creator') : []; if (!u) return null;
    let r = null; for (const c of new Set([N(u.creator), ...(await mench.links(q, { entity_out: u.id, entity_type: INCLUDE, alone: true }, 'DISTINCT l.entity_creator AS creator')).map(l => N(l.creator))])) { r = await pms.reach(c).catch(() => null); if (r) break; }      // (what a connection brought in may be written by the one it took the place of)
    if (!r) return null;
    const [who] = await mench.entities(q, { id: N(r.conn.creator) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), p = who ? await keeperOf(r) : null; if (!p) return null;
    const s = { id: N(u.id), h: u.handle, me: { id: N(who.id), handle: who.handle, name: who.name }, p, conn: N(r.conn.id) }, said = at ? await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: [p.id, s.id], alone: true, if: await wrote('l', SETS, whose(s), undefined, p.id) }, 'l.entity_out, l.value', 'l.id + 0 DESC') : [], of = id => said.find(l => N(l.entity_out) === id);
    return { ...s, on: !!of(p.id), mark: String((of(s.id) || {}).value || '') };
  }
  const wordOf = s => sign(['guest page', s.id, s.mark].join('.'));
  // what is known of it that day, as Genie AI would be told it: null while the reservations are being read, { shut } where it has no page now, or { facts, tells, until: the last day of its page, who: the guest's entity, whom what they do is written as }
  async function known(s) {
    const tells = await genie.tellsFor(s.p), facts = await portfolio.genieFacts(s.me, { reservation: s.h, tells }); if (!facts) return null;
    const { stay, listing, today } = facts, until = stay && stay.out ? plus(stay.out, MAY.days) : ''; return !stay || !stay.booked || !stay.in || !listing || !listing.live || !until || today > until ? { shut: true } : { facts, tells, until, who: N(stay.who) || s.conn };
  }
  // the stay a link opens, or null. `from`: the address it is tried from
  async function opened(body, from) {
    const h = String(body.stay || ''), word = String(body.word || ''); if (!STAY.test(h) || !WORD.test(word) || wrong.did(from).length >= MAY.tries) return null;
    const s = await stayAt(h); if (s && s.on && same(await wordOf(s), word)) return s; wrong(from); return null;
  }
  // what was asked on a page, the oldest first (`s.only`: of the page of a home, which is everybody's, what its reader asked): [{ asked, time, answer, waits: a person has still to look at it }]. A reading counts once somebody who looks after the stay put it on the list of where answers stand
  async function talk(s) {
    const U = await genie.entities(), ids = U.ready ? (await mench.links(q, { entity_type: MENTION, entity_in: U.app, value: WHERE.say('page', s.id), intent_in: s.only ? [...s.only] : mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in', 'l.id DESC', MAY.shown)).map(l => N(l.intent_in)) : [];
    const at = await genie.standing(ids, whose(s).concat([...s.p.people])), kept = await genie.readingsOf([...at.keys()]), own = [...at.values()].filter(x => x.state === 'edited').map(x => x.message), theirs = new Map((own.length ? await mench.intents(q, { id: own, body: mench.SOME }, 'id, body') : []).map(x => [N(x.id), wordsOf(x.body)]));
    return [...at].sort((a, b) => a[0] - b[0]).map(([id, x]) => { const k = kept.get(id); return k && { asked: k.asked, time: k.time, answer: x.state === 'sent' || x.state === 'auto' ? k.reply : x.state === 'edited' ? theirs.get(x.message) || '' : '', waits: x.state === 'read' || undefined }; }).filter(Boolean);
  }

  /* ---------- the steps ---------- */
  // what a space asks of its guests: { steps: [their keys, in the order of the code], first: how to get in waits for them, agreement: the intent, 0 for none, deposit: how much, account: whether a card can be charged }
  async function asksOf(p) {
    const by = { if: await wrote('l', SETS, p.runners, undefined, p.id) }, rows = await mench.links(q, { entity_type: INCLUDE, entity_in: [...STEP.keys().map(k => STEP.id(k)), FIRST.id('first')].filter(Boolean), entity_out: p.id, alone: true, ...by }, 'l.entity_in, l.num', 'l.id'), on = new Set(rows.map(r => N(r.entity_in))), deposit = N((rows.filter(r => N(r.entity_in) === STEP.id('deposit')).pop() || {}).num) || 0;
    const [a] = STEP.id('agreement') ? await mench.links(q, { entity_type: LISTED, entity_out: STEP.id('agreement'), entity_in: p.id, intent_in: mench.SOME, intent_out: mench.NONE, ...by }, 'l.intent_in', 'l.id DESC', 1) : [];
    return { steps: STEP.keys().filter(k => on.has(STEP.id(k)) && (k !== 'agreement' || a) && (k !== 'deposit' || deposit)), first: on.has(FIRST.id('first')), agreement: a ? N(a.intent_in) : 0, deposit, account: !!(deposit && extras && await extras.accountOf(p)) };
  }
  // what the guests of these stays did: Map(stay → Map(a step → { value, num, time })). `who`: Map(stay → whom it is written as)
  async function didOf(who) {
    const out = new Map([...who.keys()].map(id => [id, new Map()])), at = new Map(STEP.keys().map(k => [STEP.id(k), k])); at.delete(0); if (!who.size || !at.size) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: INCLUDE, entity_in: [...at.keys()], entity_out: [...who.keys()], alone: true, entity_creator: [...new Set(who.values())] }, 'l.entity_in, l.entity_out, l.entity_creator AS creator, l.value, l.num, c.time', 'l.id')) if (N(l.creator) === who.get(N(l.entity_out)) && (at.get(N(l.entity_in)) !== 'deposit' || l.value)) out.get(N(l.entity_out)).set(at.get(N(l.entity_in)), { value: String(l.value || ''), num: N(l.num) || 0, time: l.time });
    return out;
  }
  const did = async (s, x) => (await didOf(new Map([[s.id, x.who]]))).get(s.id);
  // written as the guest, in place of what they said before
  const put = (site, s, x, key, value, num) => together(pool, async run => { const at = { entity_type: INCLUDE, entity_in: STEP.id(key), entity_out: s.id }, had = (await mench.links(run, { ...at, alone: true, entity_creator: x.who }, 'l.id', 'l.id')).map(r => N(r.id)), last = had.pop(); await mench.takeBack(run, site.id, x.who, had); await mench.write(run, site.id, x.who, INCLUDE, { entity_in: at.entity_in, entity_out: s.id, value, num, replaces: last }); });
  // the deposit: a card they leave (7966811.deposit.js)
  const deposit = Deposit({ q, pool, pub, step: () => STEP.id('deposit'), account: p => (extras ? extras.accountOf(p) : null), askAt: id => extras.askAt(id), log, now });
  // the agreement as it reads now: { id, tag, title, words: with everything it leads to, version: its newest change }, or null
  async function agreementOf(me, id) {
    if (!id) return null; const d = await context.down([id], { who: [N(me.id)] }), ids = [id], words = await context.wordsOf(d, me, true), lines = [], walk = at => (d.kids.get(at) || []).filter(k => words.has(k) && !ids.includes(k)).forEach(k => { ids.push(k); lines.push(words.get(k)); walk(k); }); walk(id);
    const rows = await mench.intents(q, { id: ids, body: mench.SOME }, 'id, version, hashtag'), top = rows.find(r => N(r.id) === id); if (!top || !words.has(id)) return null;
    const [title, ...rest] = String(words.get(id)).split('\n'); return { id, tag: top.hashtag, title: title.trim(), words: [rest.join('\n').trim(), ...lines].filter(Boolean).join('\n\n'), version: Math.max(...rows.map(r => N(r.version) || N(r.id))) };
  }

  /* ---------- the guest ---------- */
  // a reservation as a list shows it, with its currency, its guest's name and its code. null while the reservations are being read
  const lineOf = async (me, id) => { const all = await portfolio.room(me, [id], { most: 1 }); return (all && all.get(id)) || null; };
  // whether whoever booked on this channel pays the host themselves
  const paysHost = async (s, channel) => { const booked = await portfolio.shown(s.me).catch(() => null); return !!booked && (await direct(booked.channels)).has(siteOf(channel)); };
  const channelOf = async x => { const key = new Map((await portfolio.genieTells()).map(t => [N(t.id), t.key])), f = (x.facts.stay.facts || []).find(y => y[2] && key.get(N(y[2])) === 'Channels'); return f ? f[1] : ''; };
  const payers = async me => { const booked = await portfolio.shown(me).catch(() => null); return booked ? direct(booked.channels) : new Set(); };
  // everything a page shows, for its guest, and for whoever looks at it as they would (`preview`)
  async function shown(s, x, preview = false) {
    const { stay, listing } = x.facts, pays = await paysHost(s, await channelOf(x)), asks = forOne(await asksOf(s.p), pays), [done, reads, tells, agreement, how] = await Promise.all([did(s, x), ai.featureBy(s.me, FEATURE), portfolio.genieTells(), agreementOf(s.me, asks.agreement), shownAs(q)]), here = x.facts.today > stay.in, steps = stepsOf(asks, done, here), held = asks.first && !here && steps.some(t => !t.done);      // (whoever is in the home already never loses sight of how to get in)
    const tierOf = new Map([...tells, ...x.tells].map(t => [N(t.id), t.tier])), keyOf = new Map(tells.map(t => [N(t.id), t.key])), said = key => { const f = [...(stay.facts || []), ...(listing.facts || [])].find(y => y[2] && keyOf.get(N(y[2])) === key); return f ? f[1] : ''; }, near$ = await nearby(), isNear = f => near$.all.has(N(f[2])), all = parts({ ...x.facts, listing: { ...listing, facts: (listing.facts || []).filter(f => !isNear(f)) } }, tierOf, how), around = (listing.facts || []).filter(isNear);      // (what is near the home is a part of its own: apps/11256405.js)
    const adds = extras && stay.phase !== 'after' ? await extras.forGuest(s, x.who, pays, said('Channels')) : null;
    // what they reported that is still open, in their own words: without the name the team calls the home by, which its title begins with
    const open = !fixes || preview ? [] : (await fixes.open(s.me)).filter(f => f.who === x.who).slice(0, 20), words = new Map((open.length ? await mench.intents(q, { named: open.map(f => low(f.hashtag)), entity_creator: x.who, body: mench.SOME }, 'hashtag, body') : []).map(r => [low(r.hashtag), String(r.body).split('\n')[0].replace(/[\u200b\u2060]/g, '')])), name = listing.t + ': ';
    return { ok: true, space: { name: s.p.name, cover: s.p.cover || '' }, home: listing.title || listing.t, photo: listing.photo || '', guest: firstName(stay.guest), in: stay.in, out: stay.out, from: said('CheckInTime'), till: said('CheckOutTime'), cur: steps.some(t => t.key === 'deposit') ? ((await lineOf(s.me, s.id)) || {}).cur || said('Currency') : said('Currency'), here, nights: nights(stay.in, stay.out), phase: stay.phase, opens: stay.phase === 'before' ? plus(stay.in, -MAY.near) : '',
      steps: steps.map(({ key, done: is, value, num, time }) => ({ key, done: is, ...(key === 'arrival' ? { value } : {}), ...(key === 'agreement' ? { title: agreement ? agreement.title : '', words: agreement ? agreement.words : '', version: agreement ? agreement.version : 0, name: is ? agreements.parse(value).name : '' } : {}), ...(key === 'deposit' ? { cents: is ? num : asks.deposit, value: is ? value : '' } : {}), ...(is ? { time } : {}) })).filter(t => t.key !== 'agreement' || t.title),
      held, keeps: MAY.keeps, until: x.until, policy: await born.tagOf(q, 'PrivacyPolicy').catch(() => ''), charged: preview ? [] : (await deposit.charges([s.id], s.p)).get(s.id), ...all, stay: all.stay.filter(f => (pays ? f[2] !== 'booked' : f[2] !== 'money')), near: held ? [] : all.near, around: around.map(([name, value]) => [name, value]), map: around.some(f => near$.map.has(N(f[2]))) || undefined, asks: !!reads, extras: adds || undefined, fixes: !!fixes && stay.phase === 'during', reported: open.map(f => ({ title: words.get(low(f.hashtag)) || '', time: f.time })).filter(f => f.title).map(f => ({ ...f, title: f.title.startsWith(name) ? f.title.slice(name.length) : f.title })), talk: preview ? [] : await talk(s) };
  }
  /* POST /api/gueststay { stay, word }: the page; with `text`, a question asked on it; with `do`, what else a guest does there: 'arrival' { at }, 'agreement' { value: the name, agree, version }, 'fix' { words, files }, 'extra', what Upsells takes
     (guestDoes): the page again, or { go }, where to pay. `page`: gives the address of this page */
  async function guest(site, body = {}, from = '', page = async () => '') {
    const s = await opened(body, from); if (!s) return over();
    const x = await known(s); if (x && x.shut) return over(); if (!x) return { ok: true, loading: true };
    if (body.text !== undefined) return ask(site, s, x, body.text); if (!body.do) return shown(s, x);
    if (!acted(s.id)) throw Object.assign(new Say(Sx('SayThatWasALotInOneHourTryAgainALittleLater0r3s', "That was a lot in one hour. Try again a little later")), { status: 429 });
    // back from a page of Stripe: whatever they did there is written
    if (body.do === 'back') { if (extras) await extras.guestDoes(site, { s, who: x.who }, { back: true }); await deposit.look(site, s, x); return shown(s, x); }
    if (body.do === 'extra' && extras && x.facts.stay.phase !== 'after') { const r = await extras.guestDoes(site, { s, who: x.who, pays: await paysHost(s, await channelOf(x)), home: x.facts.listing.title || x.facts.listing.t }, body, await page()); return r && r.go ? { ok: true, go: r.go } : shown(s, x); }
    const asks = forOne(await asksOf(s.p), await paysHost(s, await channelOf(x)));
    if (body.do === 'deposit' && asks.steps.includes('deposit') && x.facts.stay.phase !== 'after') { const b = await lineOf(s.me, s.id); if (!b) return { ok: true, loading: true }; return { ok: true, go: await deposit.start(site, s, x, { cents: asks.deposit, cur: b.cur, until: dayOf(x.until), name: [b.guest, b.code].filter(Boolean).join(', '), back: await page() }) }; }
    if (body.do === 'arrival' && asks.steps.includes('arrival')) { const at = String(body.at || ''); if (!HOUR.test(at)) throw new Say(Sx('SayChooseATimeFromTheList', "Choose a time from the list")); await put(site, s, x, 'arrival', at); }
    else if (body.do === 'agreement' && asks.steps.includes('agreement')) {
      const a = await agreementOf(s.me, asks.agreement), c = agreements.compose(body); if (c.bad) throw new Say(c.bad); if (!a || N(body.version) !== a.version) throw new Say(Sx('SayTheAgreementChangedMeanwhileReadItAgainFirst1fdn', "The {agreement} changed meanwhile. Read it again first"));
      if ((await did(s, x)).has('agreement')) throw new Say(Sx('SayYouSignedThisAlready', "You signed this already")); await put(site, s, x, 'agreement', c.v, a.version);
    } else if (body.do === 'fix' && fixes && x.facts.stay.phase === 'during') {
      const words = String(body.words || '').replace(/\r\n?/g, '\n').trim(); if (words.length < 3) throw new Say(Sx('SaySayWhatIsWrongFirst', "Say what is wrong first")); if (words.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.ask.toLocaleString('en-US')));
      const [g] = await mench.entities(q, { id: x.who }, 'id, handle'); await fixes.report(site, s.me, { home: x.facts.listing.h, words, files: [].concat(body.files || []).map(String).slice(0, MAY.photos) }, { id: N(g.id), handle: g.handle });
    } else throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    log('[gueststay] the guest of entity ' + s.id + ' did ' + body.do); moved(); return shown(s, x);
  }
  async function ask(site, s, x, said) {
    const text = String(said || '').replace(/\r\n?/g, '\n').trim();
    if (!(await ai.featureBy(s.me, FEATURE))) throw new Say(Sx('SayNobodyReadsWhatIsAskedHereAtTheMomentWriteWh0avd', "Nobody reads what is asked here at the moment. Write where you booked."));
    if (text.length < 2) throw new Say(Sx('SayWriteYourQuestionFirst', "Write your question first")); if (text.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.ask.toLocaleString('en-US')));
    if (busy.has(s.id)) throw new Say(Sx('SayYourLastQuestionIsStillBeingReadTryAgainInAM00n6', "Your last question is still being read. Try again in a moment"));
    if (!asked(s.id, () => MAY.asks)) throw Object.assign(new Say(Sx('SayThoseWereManyQuestionsInOneHourTryAgainALitt4bdn', "Those were many questions in one hour. Try again a little later, or write where you booked.")), { status: 429 });
    busy.add(s.id);
    try {
      const turns = (await talk(s)).flatMap(t => [{ way: 'in', text: t.asked, time: t.time }, ...(t.answer ? [{ way: 'out', text: t.answer }] : [])]);
      const got = await genie.reading(site, s.me, { p: s.p, facts: x.facts, turns, asked: text, where: WHERE.say('page', s.id), limits: [';@' + s.p.handle], may: s.may }); if (got.reading && s.only) s.only.add(N(got.reading.id));
      if (got.none) throw new Say(Sx('SayNobodyReadsWhatIsAskedHereAtTheMomentWriteWh0avd', "Nobody reads what is asked here at the moment. Write where you booked."));
      const itself = sends(got, await genie.autoOf(s.p)); await genie.stand(site, s.me.id, got.reading.id, got.reading.id, itself ? 'auto' : 'read', got.reading.id);
      log('[gueststay] a question on the page of entity ' + s.id + ' was read as #' + got.reading.tag + (itself ? ' and answered' : ' and waits for a person')); moved(); return { ok: true, talk: await talk(s) };
    } finally { busy.delete(s.id); }
  }
  /* A photo a guest sends, as the body of a request (server.js): { of: 'photo', their ID, or 'fix', of what is broken }. `keep(who)` takes it in, locked, and writes it as that entity's: { name, kind, handle }. The page, or the handle of the file */
  async function photo(site, body, from, keep) {
    const s = await opened(body, from), x = s && await known(s); if (!s || !x || x.shut) return over(); if (!acted(s.id)) throw Object.assign(new Say(Sx('SayThatWasALotInOneHourTryAgainALittleLater0r3s', "That was a lot in one hour. Try again a little later")), { status: 429 });
    const id = body.of === 'photo'; if (id ? !(await asksOf(s.p)).steps.includes('photo') : !fixes) throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const kept = await keep(x.who, id); if (kept.kind !== 'photo' && id) { if (files) await files.remove(kept.name).catch(() => {}); throw new Say(Sx('SaySendAPhoto', "Send a photo")); } if (!id) return { ok: true, handle: kept.handle };
    const had = (await did(s, x)).get('photo'); await put(site, s, x, 'photo', kept.name); if (had && had.value !== kept.name) await forget(had.value).catch(e => log('[gueststay] a photo ID that was replaced is still kept: ' + String(e && e.message).slice(0, 120)));
    log('[gueststay] the guest of entity ' + s.id + ' sent a photo ID'); moved(); return shown(s, x);
  }

  /* ---------- whoever looks after the stay ---------- */
  const person = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  // whether this member may do this in the space, of the ones they belong to: whoever runs it, and whoever was given that
  const does = async (me, id, action) => (await skills.spacesOf(me)).some(x => x.id === id && within(me, action, x));
  const linkOf = async s => (s.on ? '#' + s.h + '.' + await wordOf(s) : '');
  // GET /api/gueststay?stay=: the link of a stay the member reads, for the window of its reservation: { none }, { loading }, or { on, runs, space, link, until, steps }
  async function link(me, h) {
    person(me); const mine = STAY.test(h) ? await portfolio.genieFacts(me, { reservation: h }) : { stay: null }; if (!mine) return { ok: true, loading: true }; if (!mine.stay) return { ok: true, none: true };
    const s = await stayAt(h), x = s && await known(s); if (s && !x) return { ok: true, loading: true }; if (!s || x.shut) return { ok: true, none: true }; const asks = forOne(await asksOf(s.p), await paysHost(s, await channelOf(x))), done = await did(s, x), [sets, charges] = [await does(me, s.p.id, SETS), await does(me, s.p.id, CHARGES)], k = done.get('deposit'), charged = (await deposit.charges([s.id], s.p)).get(s.id), b = k || charged.length ? await lineOf(me, s.id) : null;
    const sends = sets || await does(me, s.p.id, 'MayAnswerGuests');      // (their link opens the page as they do: it is for whoever sends it to them)
    return { ok: true, on: s.on, runs: sets, space: s.p.name, link: sends ? await linkOf(s) : '', until: x.until, steps: stepsOf(asks, done, x.facts.today > x.facts.stay.in).map(toTeam),
      ...(b ? { deposit: { card: k ? k.value : '', most: k ? k.num : 0, cur: b.cur, from: x.facts.stay.in, may: !!k && charges && x.facts.today >= x.facts.stay.in, charged } } : {}) };
  }
  // GET /api/gueststay?preview=: the page of a stay the member reads, as its guest would see it
  async function preview(me, h) {
    person(me); const mine = STAY.test(h) ? await portfolio.genieFacts(me, { reservation: h }) : { stay: null }; if (!mine) return { ok: true, loading: true };
    const s = mine.stay ? await stayAt(h) : null, x = s && await known(s); if (s && !x) return { ok: true, loading: true }; if (!s || x.shut) throw new Say(Sx('SayThatReservationHasNoPage', "That {reservation} has no page")); const page = await shown(s, x, true); return { ...page, ...(mine.stay.paid === false ? { stay: page.stay.filter(f => f[2] !== 'money') } : {}), preview: true };
  }
  // a step as whoever looks after the stay is shown it: what the guest said, and never the photo itself
  const toTeam = t => ({ key: t.key, done: t.done, ...(t.done ? { time: t.time, value: t.key === 'arrival' ? t.value : t.key === 'agreement' ? agreements.parse(t.value).name : t.key === 'deposit' ? t.value : '' } : {}) });
  /* GET /api/gueststay?space=: the stays to come and under way of a space, the soonest first, each with its link and how far its guest is; and what the space asks. For whoever may change the settings of its listings */
  async function page(me, { space = '' } = {}) {
    person(me); const spaces = await minds(me), want = String(space).replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want) || spaces[0]; if (!p) return { ok: true, ready: true, none: true };
    const got = await portfolio.ahead(me, { action: [SETS, CHARGES, SEES] }); if (!got) return { ok: true, ready: true, loading: true }; const at = await field(), asks = await asksOf(p), on = at ? await isOn(p) : false, homes = new Set((p.listings || []).map(l => l.h)), its = got.stays.filter(b => b.listing && homes.has(b.listing.h)).sort((a, b) => a.in.localeCompare(b.in) || a.id - b.id), some = its.slice(0, 200);
    const who = new Map(some.map(b => [b.id, N(b.who)])), done = await didOf(who), marks = new Map((at && some.length ? await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: some.map(b => b.id), alone: true, if: await wrote('l', SETS, p.runners, undefined, p.id) }, 'l.entity_out, l.value', 'l.id') : []).map(l => [N(l.entity_out), String(l.value || '')])), agreement = await agreementOf(me, asks.agreement), pays = asks.deposit ? await payers(me) : new Set();
    const rows = []; for (const b of some) rows.push({ h: b.h, guest: b.guest, code: b.code, listing: b.listing, in: b.in, out: b.out, ch: b.ch, link: on && (within(me, SETS, p) || within(me, 'MayAnswerGuests', p)) ? await linkOf({ on: true, id: b.id, h: b.h, mark: marks.get(b.id) || '' }) : '', steps: stepsOf(forOne(asks, pays.has(siteOf(b.ch))), done.get(b.id), got.today > b.in).map(toTeam) });
    return { ok: true, ready: true, may: true, spaces: spaces.map(x => ({ handle: x.handle, name: x.name })), space: p.handle, runs: within(me, SETS, p), ids: within(me, SEES, p), can: !!at, on: !!on, today: got.today, rows, more: its.length - some.length, near: MAY.near, lasts: MAY.days, keeps: MAY.keeps,
      asks: { steps: asks.steps, first: asks.first, deposit: asks.deposit, account: !!(extras && await extras.accountOf(p)), agreement: agreement ? { tag: agreement.tag, title: agreement.title } : null } };
  }
  // the number beside its tab: the guests who arrive in the next days and still have something to do. null while the reservations are being read
  async function count(me) {
    if (!me || me.viaKey) return null; let n = 0; const got = await portfolio.ahead(me, { action: SETS }); if (!got) return null; if (!got.stays.length || !(await field())) return 0;
    for (const p of await minds(me)) { if (!(await isOn(p))) continue; const asks = await asksOf(p), pays = asks.deposit ? await payers(me) : new Set(); if (!asks.steps.length) continue; const homes = new Set((p.listings || []).map(l => l.h)), soon = got.stays.filter(b => b.listing && homes.has(b.listing.h) && b.in >= got.today && b.in <= plus(got.today, MAY.near)), done = await didOf(new Map(soon.map(b => [b.id, N(b.who)]))); n += soon.filter(b => stepsOf(forOne(asks, pays.has(siteOf(b.ch))), done.get(b.id)).some(t => !t.done)).length; }
    return n;
  }
  // when guests said they arrive, of these stays, for Today: Map(stay → '15:30'). `who`: Map(stay → its guest)
  async function arrivals(who) { const out = new Map(); for (const [id, d] of await didOf(who)) if (d.has('arrival')) out.set(id, d.get('arrival').value); return out; }
  // the name of the file with the photo ID of a stay, for whoever runs its space or was given that: '' where there is none
  async function idOf(me, h) { person(me); const s = await stayAt(h), x = s && await known(s); if (!s) throw new pub.Refuse(Sx('SayThatReservationHasNoPage', "That {reservation} has no page")); if (!(await does(me, s.p.id, SEES))) throw new pub.Refuse(no(s.p.name)); return x && !x.shut ? ((await did(s, x)).get('photo') || {}).value || '' : ''; }
  // whether the guests of a space have pages
  async function isOn(p) { const at = await field(); return at ? !!(await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: p.id, alone: true, if: await wrote('l', SETS, p.runners, undefined, p.id) }, '1', '', 1)).length : undefined; }
  /* POST /api/gueststay/set { do: 'pages', space, on, confirmed } the pages of a space; { do: 'step', space, step, on } what it asks, the agreement with `intent`, a hashtag, the deposit with `price`, how much; { do: 'first', space, on } how to get in waits for the steps;
     { do: 'link', stay, confirmed } a new link in place of the one there is; { do: 'charge', stay, price, why, confirmed } a charge of the deposit of a stay */
  async function set(site, me, body = {}) {
    person(me); const at = await field(), said = (what, id, value, off = false, num = undefined) => together(pool, async run => { const had = (await mench.links(run, { entity_type: INCLUDE, entity_in: what, entity_out: id, alone: true }, 'l.id', 'l.id')).map(r => N(r.id)), last = off ? undefined : had.pop(); await mench.takeBack(run, site.id, me.id, had); if (!off) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: what, entity_out: id, value, num, replaces: last }); }), cents = Math.round(N(body.price) * 100);
    if (body.do === 'link' || body.do === 'charge') {
      const s = await stayAt(String(body.stay || '')); if (!at || !s || !(await portfolio.genieFacts(me, { reservation: s.h }) || {}).stay) throw new Say(Sx('SayThatReservationHasNoPage', "That {reservation} has no page")); if (!(await does(me, s.p.id, body.do === 'link' ? SETS : CHARGES))) throw new Say(no(s.p.name));
      if (body.do === 'charge') {
        const x = await known(s), b = x && !x.shut ? await lineOf(me, s.id) : null; if (!x || (!x.shut && !b)) throw new Say(Sx('SayThatStayIsStillBeingReadTryAgainInAMoment50zq', "That stay is still being read. Try again in a moment")); if (x.shut) throw new Say(Sx('SayThatReservationHasNoPage', "That {reservation} has no page")); if (x.facts.today < x.facts.stay.in) throw new Say(Sx('SayTheirStayHasNotBegunYet', "Their stay has not begun yet"));
        if (body.confirmed !== true) throw new Say(Sx('SayThisChargesTheirCardConfirmThatFirst9fhr', "This charges their card: confirm that first")); await deposit.charge(site, me, s, x, { cur: b.cur, cents, why: body.why, home: x.facts.listing.title || x.facts.listing.t }); moved(); return link(me, s.h);
      }
      if (body.confirmed !== true) throw new Say(Sx('SayTheLinkThatWasGivenOutStopsWorkingConfirmTha2y86', "The link that was given out stops working: confirm that first")); await said(at, s.id, mark()); log('[gueststay] member ' + me.id + ' made a new link for the page of entity ' + s.id); return link(me, s.h);
    }
    const want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = (await minds(me)).find(x => x.handle.toLowerCase() === want), on = body.on === true; if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!within(me, SETS, p)) throw new Say(no(p.name));
    if (body.do === 'pages') { if (!at) throw new Say(Sx('SayGuestStayIsNotReadyOnThisSiteYet8ynv', "{Guest Stay} is not ready on this {site} yet")); if (!on && body.confirmed !== true) throw new Say(Sx('SayEveryPageThatIsOpenClosesConfirmThatFirst4ssq', "Every page that is open closes: confirm that first")); await said(at, p.id, undefined, !on); }
    else if (body.do === 'first') await said(FIRST.id('first'), p.id, undefined, !on);
    else if (body.do === 'step' && STEP.keys().includes(body.step)) {
      if (body.step === 'agreement' && on) {
        const tag = String(body.intent || '').trim().replace(/^.*\//, '').replace(/^#/, ''), [i] = tag ? await mench.intents(q, { named: tag, body: mench.SOME }, 'id') : [], a = i && await agreementOf(me, N(i.id)); if (!a) throw new Say(Sx('SayNameTheAgreementByItsHashtagAnIntentYouCanRe6akn', "Name the {agreement} by its {hashtag}: {an intent} you can read"));
        const list = { entity_type: LISTED, entity_out: STEP.id('agreement'), entity_in: p.id, intent_out: mench.NONE }; await together(pool, async run => { const had = (await mench.links(run, { ...list, intent_in: mench.SOME }, 'l.id', 'l.id')).map(r => N(r.id)), last = had.pop(); await mench.takeBack(run, site.id, me.id, had); await mench.write(run, site.id, me.id, LISTED, { entity_out: list.entity_out, entity_in: p.id, intent_in: a.id, replaces: last }); });
      }
      if (body.step === 'deposit' && on && (!(cents >= 100 && cents <= MAY.dollars * 100))) throw new Say(Sx('SaySayHowMuchBetween1And32vf', "Say how much, between 1 and {}", MAY.dollars.toLocaleString('en')));
      await said(STEP.id(body.step), p.id, undefined, !on, body.step === 'deposit' && on ? cents : undefined);
    } else throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    log('[gueststay] member ' + me.id + ' set ' + body.do + (body.step ? ' ' + body.step : '') + ' ' + (on ? 'on' : 'off') + ' for space ' + p.id); moved(); return page(me, { space: p.handle });
  }
  // the file of a photo ID, deleted for good: not while it stands with another stay, whose guest sent the very same one
  async function forget(name, link = 0) { const at = STEP.id('photo'); if (!files || !name || (await mench.links(q, { entity_type: INCLUDE, entity_in: at, value: name, id: { not: [N(link)] }, alone: true }, '1', '', 1)).length) return; await files.remove(name); }
  // what guests did of one step and still stands, of every stay: the links, with the handle of each stay. `more`: which of them
  const stands = async (key, more) => { const at = STEP.id(key); return at ? (await mench.links(q, { with: { c: 'id', u: 'entity_out' }, entity_type: INCLUDE, entity_in: at, alone: true, ...more }, 'l.id, l.entity_creator AS creator, l.num, l.value, l.entity_out, u.handle', 'l.id', 500)).filter(l => STAY.test(l.handle)) : []; };
  // whether a stay is over since more than some days, or was called off. false while it is still being read: at the next turn
  async function past(h, days) { const s = await stayAt(h), f = s && await portfolio.genieFacts(s.me, { reservation: s.h }); if (s && !f) return false; const stay = f && f.stay; return !(stay && stay.booked && stay.out && f.today <= plus(stay.out, days)); }
  /* @JobErasePhotoIDs: some days after a guest left, and once the stay was called off, the photo of their ID is deleted, the file and that it stands with the stay, and the card they left is taken off at Stripe. What it did, in words, or '' */
  async function tidy(site) {
    let n = 0, cards = 0; for (const l of files ? await stands('photo', { value: mench.SOME }) : []) if (await past(l.handle, MAY.keeps)) { await forget(l.value, l.id); await mench.takeBack(q, site.id, N(l.creator), [N(l.id)]); n++; }
    for (const l of new Map((await stands('deposit')).map(x => [x.handle + x.creator, x])).values()) if (await past(l.handle, MAY.days) && await deposit.drop(site, { id: N(l.entity_out) }, N(l.creator)).catch(e => { if (!e || !e.kind) throw e; log('[gueststay] a card could not be taken off yet: ' + String(e.message).slice(0, 160)); return false; })) cards++;
    return [!n ? '' : n === 1 ? Sx('Say1PhotoIDWasDeleted1zfm', "1 photo ID was deleted") : Sx('SayPhotoIDsWereDeleted1dcs', "{} photo IDs were deleted", n), !cards ? '' : cards === 1 ? Sx('Say1CardWasTakenOff7sk7', "1 card was taken off") : Sx('SayCardsWereTakenOff5wva', "{} cards were taken off", cards)].filter(Boolean).join('. ');
  }
  // the cards guests went to leave at Stripe in the last day, and did not come back from (beside what Upsells looks for, @JobUpsellHolds). How many were left, in words, or ''
  async function look(site) {
    let n = 0; for (const l of await stands('deposit', { value: mench.NONE, 'c.time': { over: new Date(now() - DAY - 36e5) } })) { const s = await stayAt(l.handle); if (s && await deposit.look(site, s, { who: N(l.creator) }).catch(e => { if (!e || !e.kind) throw e; return false; })) n++; }
    return !n ? '' : n === 1 ? Sx('Say1GuestLeftACardForTheDeposit4pqt', "1 {guest} left a card for the deposit") : Sx('SayGuestsLeftACardForTheDeposit2x4f', "{} {guests} left a card for the deposit", n);
  }

  /* What Genie AI is told of the guest it answers, wherever they write (apps/7704294.js): what their page still asks of them, and how to get in only once their page says it too. `facts`: as portfolio.genieFacts gives them */
  async function gate(facts) {
    const st = facts && facts.stay, s = st && st.booked && st.phase && st.phase !== 'after' ? await stayAt(st.h) : null; if (!s || !s.on) return facts;
    const x = { facts, who: N(st.who) || s.conn }, asks = forOne(await asksOf(s.p), await paysHost(s, await channelOf(x))), here = facts.today > st.in, left = stepsOf(asks, await did(s, x), here).filter(t => !t.done); if (!left.length) return facts;
    const held = asks.first && !here, near = new Set(held ? [...await portfolio.genieTells(), ...await genie.tellsFor(s.p)].filter(t => t.tier === 'near').map(t => N(t.id)) : []), keep = list => (list || []).filter(f => !near.has(N(f[2])));
    const more = [[Sx('SayStillToDoOnThePageOfTheirStay', "Still to do on the page of their stay"), left.map(t => STEP.name(t.key)).join(', ')], ...(held ? [[Sx('SayHowToGetIn', "How to get in"), Sx('SayItStandsOnThatPageFromDaysBeforeTheyArriveOn4ap4', "it stands on that page from {} days before they arrive, once all of this is done", MAY.near)]] : [])];
    return { ...facts, listing: facts.listing && { ...facts.listing, facts: keep(facts.listing.facts) }, stay: { ...st, facts: [...keep(st.facts), ...more] } };
  }

  /* ---------- what waits for a person ---------- */
  // the questions of a space's pages, those of its homes too, that no person has looked at yet, as Genie AI lists what waits (waitingFor, apps/7704294.js)
  async function waiting(me, p) {
    const U = await genie.entities(); if (!U.ready) return []; const about = async h => { const f = await portfolio.genieFacts(me, { reservation: h }, 2500).catch(() => null); return f && !f.stay ? portfolio.genieFacts(me, { listing: h }, 2500).catch(() => null) : f; };      // (a stay, or the home whose code was scanned)
    const rows = await mench.links(q, { entity_type: MENTION, entity_in: U.app, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: WHERE.at('l.value', 'page') + ` AND EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = ${ONLY} AND o.entity_in = :space AND o.entity_out IS NULL AND o.intent_out IS NULL)`, given: { space: p.id } }, 'l.intent_in, l.value', 'l.id DESC', 200); if (!rows.length) return [];
    const at = await genie.standing(rows.map(r => N(r.intent_in)), [...new Set([me.id, ...p.people, ...p.runners])]), live = rows.filter(r => (at.get(N(r.intent_in)) || {}).state === 'read').slice(0, MAY.shown); if (!live.length) return [];
    const kept = await genie.readingsOf(live.map(r => N(r.intent_in))), stays = new Map((await mench.entities(q, { id: [...new Set(live.map(r => N(WHERE.rest(r.value))))] }, 'id, handle')).map(u => [N(u.id), u.handle])), facts = new Map(), out = [];
    for (const r of live) {
      const k = kept.get(N(r.intent_in)), h = stays.get(N(WHERE.rest(r.value))); if (!k || !h) continue; if (!facts.has(h)) facts.set(h, await about(h)); const f = facts.get(h);
      if (f && (f.stay || f.listing)) out.push({ reading: k.tag, ...(f.stay ? { stay: h, page: true, title: f.stay.guest, in: f.stay.in, out: f.stay.out } : { home: h, title: '' }), listing: f.listing ? f.listing.t : '', time: k.time, asked: k.asked, intent: k.intent, want: k.want, asks: k.asks, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person, task: k.task || undefined, law: k.law, facts: k.facts, rule: k.rule, by: k.by });
    }
    return out;
  }
  // A person's word on one: sent as it is or in their own words, or set aside. null where the reading is no question of a page: it is a conversation's then. `k`, `id`: the reading (readingsOf)
  async function act(site, me, what, k, id, text = '') {
    if (WHERE.of(k.where) !== 'page') return null;
    const [u] = await mench.entities(q, { id: N(WHERE.rest(k.where)) || 0 }, 'handle'), s = u ? await stayAt(u.handle, true) : null, st = s && (await genie.standing([id], whose(s).concat([...s.p.people]))).get(id), none = () => new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    if (!st || !(await skills.spacesOf(me)).some(x => x.id === s.p.id)) throw none(); if (!(await does(me, s.p.id, 'MayAnswerGuests'))) throw new (pub.Refuse || Say)(no(s.p.name)); if (st.state !== 'read') throw new Say(st.state === 'dismissed' ? Sx('SayThatAnswerWasSetAsideAlready', "That answer was set aside already") : Sx('SayThatAnswerWasSentAlready', "That answer was sent already"));
    if (what === 'dismiss') { await genie.stand(site, me.id, id, id, 'dismissed', id); moved(); return { ok: true, state: 'dismissed' }; }
    const reply = k.reply || '', words = String(text || reply).trim(); if (!words) throw new Say(Sx('SayGenieAIHasNoAnswerToThisWriteItYourself6cik', "{Genie AI} has no answer to this: write it yourself"));
    let said = id; if (words !== reply) said = N((await pub.publish(pool, q, { site, me, text: [inert(words), '+#' + k.tag, ';@' + s.p.handle].join('\n') })).id);      // in words of their own: a reply to the reading, as open as the reading is
    await genie.stand(site, me.id, id, id, words === reply ? 'sent' : 'edited', said); log('[gueststay] member ' + me.id + ' answered #' + k.tag + (words === reply ? ' as Genie AI wrote it' : ', in words of their own')); moved(); return { ok: true, state: 'sent' };
  }
  return { ask, talk, keeperOf: async conn => { const r = await pms.reach(conn).catch(() => null); return r ? keeperOf(r) : null; }, guest, photo, link, preview, page, count, arrivals, idOf, set, isOn, tidy, look, gate, waiting, act, stayAt, minds, wordOf, asksOf };
};
Object.assign(module.exports, { parts, wordsOf, stepsOf, firstName });
