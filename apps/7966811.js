// App 7966811 on mench.com: Your Stay (@YourStay): the page of one guest, opened by a link that is theirs alone. What Mench is, in full: https://mench.com/about
'use strict';
/* A guest opens it with no account. It shows their own stay and nothing of anybody else: what Genie AI may tell this guest that day, by the same three steps (portfolio.js genieTold), and what they asked there.

     the link         /yourstay#<stay>.<word>. No browser sends a server what stands after #. The word is the stay and the mark of its newest link, signed with the site key: it is kept nowhere and in no log, nobody
                      can work it out, and whoever looks after the stay can be shown it again
     on the ledger    @GuestPages → a space: every guest with a confirmed stay in one of its homes has a page. @GuestPages → a stay, its value a mark: a new link was made, and the one before opens nothing
     how long         from the day the stay is confirmed until some days after it ends (@DaysAGuestPageLasts). One that was called off opens nothing, nor does one of a home Genie is off for. Why a link opens nothing
                      is not said, and whoever tries many is not listened to for an hour
     what is asked    is read as a guest's message is (apps/7704294.js reading), by the AI model and with the key of whoever has reading on, and kept as a reading whose place is this page (WHERE). It is answered at
                      once where whoever runs the space said that Genie AI may answer by itself, and it is as sure as they want. Anything else waits for a person, under Waiting for you: what they send stands on the
                      page then, their own words as a reply to the reading

   Whoever reads a stay is given its link in the window of the reservation. Whoever runs the space turns the pages on, under How it works of Genie AI, and makes a new link. Nothing here sends a link to a guest. */
const mench = require('../ledger');
const crypto = require('crypto');
const often = require('../often'), together = require('../together'), born = require('../born');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const { inert, REF_LINE } = require('./7704290'), { WHERE, MOST, sends } = require('./7704294');
const { INCLUDE, MENTION, INCLUDES_ANY: ONLY } = require('../ids');
const N = Number, STAY = /^S[0-9a-f]{14}$/, WORD = /^[A-Za-z0-9_-]{43}$/, FEATURE = 'GenieGuestReplies';
const MAY = require('../numbers')({ days: 'DaysAGuestPageLasts', asks: 'QuestionsOfAGuestAnHour', near: 'DaysBeforeAStayItsKeyIsTold' }), TRIES = 20, SHOWN = 60;      // TRIES: links that open nothing, an hour, from one address. SHOWN: the questions a page shows
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const plus = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), nights = (a, z) => Math.round((Date.parse(z) - Date.parse(a)) / 864e5);
const wordsOf = body => String(body || '').split('\n').filter(l => !REF_LINE.test(l)).join('\n').replace(/[\u200b\u2060]/g, '').trim();      // a person's answer, without the lines that say what it answers and who reads it

/* What a page shows of the facts Genie AI may tell a guest: the ones a field says, each a part of the page by who may be told it, and by what it is of. What is worked out for Genie AI alone (who is in the unit around the
   stay, where it was paid) is no field, and stands on no page. `tierOf`: a field's number → who may be told it */
function parts(facts, tierOf) {
  const rows = (list, of) => (list || []).filter(f => f[2]).map(([name, value, id]) => ({ name, value, of, tier: tierOf.get(N(id)) || 'anyone' })), all = [...rows(facts.stay && facts.stay.facts, 'stay'), ...rows(facts.listing && facts.listing.facts, 'home')];
  const take = test => all.filter(test).map(({ name, value }) => [name, value]);
  return { near: take(x => x.tier === 'near'), stay: take(x => x.tier !== 'near' && x.of === 'stay'), house: [...take(x => x.tier === 'confirmed' && x.of === 'home'), ...take(x => x.tier === 'anyone' && x.of === 'home')] };
}

/* sign(text)  with the site key.  pms.reach(connection)  who made it */
module.exports = ({ q, pool, pub, sign, pms, portfolio, genie, skills, ai, log = () => {}, moved = () => {}, now = Date.now, mark = () => crypto.randomBytes(6).toString('hex') }) => {
  const Say = pub.Say, wrong = often(TRIES, { now }), asked = often(Infinity, { now }), busy = new Set();
  const field = async () => N(await born.idOf(q, 'GuestPages').catch(() => 0)) || 0;
  const over = () => ({ ok: false, over: true, error: Sx('SayThisPageIsNotOpenAskWhoeverYouBookedWithForI6yzm', "This page is not open. Ask whoever you booked with for its link.") });
  // whose word counts in a space: who runs it, and who made the connection
  const whose = s => [...new Set([s.me.id, ...s.p.runners])];

  /* ---------- a stay, its link and what stands on its page ---------- */
  // the stay with this handle: { id, h, me: with whose rights it is read, p: the space that looks after it, on: its guests have pages, mark: of its newest link }, or null
  async function stayAt(h) {
    const at = await field(), [u] = at && STAY.test(h) ? await mench.entities(q, { handle: h }, 'id, handle, creator') : []; if (!u) return null;
    let r = null; for (const c of new Set([N(u.creator), ...(await mench.links(q, { entity_out: u.id, type: INCLUDE, alone: true }, 'DISTINCT l.creator')).map(l => N(l.creator))])) { r = await pms.reach(c).catch(() => null); if (r) break; }      // (what a connection brought in may be written by the one it took the place of)
    if (!r) return null;
    const [who] = await mench.entities(q, { id: N(r.conn.creator) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), all = who ? await skills.spacesOf({ id: N(who.id) }) : [], p = all.find(x => x.id === N(r.conn.company) && x.conns.has(N(r.conn.id))) || all.find(x => x.conns.has(N(r.conn.id))); if (!p) return null;
    const s = { id: N(u.id), h: u.handle, me: { id: N(who.id), handle: who.handle, name: who.name }, p }, said = await mench.links(q, { type: INCLUDE, entity_in: at, entity_out: [p.id, s.id], alone: true, creator: whose(s) }, 'l.entity_out, l.value', 'l.id + 0 DESC'), of = id => said.find(l => N(l.entity_out) === id);
    return { ...s, on: !!of(p.id), mark: String((of(s.id) || {}).value || '') };
  }
  const wordOf = s => sign(['guest page', s.id, s.mark].join('.'));
  // what is known of it that day, as Genie AI would be told it: null while the reservations are being read, { shut } where it has no page now, or { facts, tells, until: the last day of its page }
  async function known(s) {
    const tells = await genie.tellsFor(s.p), facts = await portfolio.genieFacts(s.me, { reservation: s.h, tells }); if (!facts) return null;
    const { stay, listing, today } = facts, until = stay && stay.out ? plus(stay.out, MAY.days) : ''; return !stay || !stay.booked || !stay.in || !listing || !listing.live || !until || today > until ? { shut: true } : { facts, tells, until };
  }
  // the stay a link opens, or null. `from`: the address it is tried from
  async function opened(body, from) {
    const h = String(body.stay || ''), word = String(body.word || ''); if (!STAY.test(h) || !WORD.test(word) || wrong.did(from).length >= TRIES) return null;
    const s = await stayAt(h); if (s && s.on && same(await wordOf(s), word)) return s; wrong(from); return null;
  }
  // what was asked on a page, the oldest first: [{ asked, time, answer, waits: a person has still to look at it }]. A reading counts once somebody who looks after the stay put it on the list of where answers stand
  async function talk(s) {
    const U = await genie.entities(), ids = U.ready ? (await mench.links(q, { type: MENTION, entity_in: U.app, value: WHERE.say('page', s.id), intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in', 'l.id DESC', SHOWN)).map(l => N(l.intent_in)) : [];
    const at = await genie.standing(ids, whose(s).concat([...s.p.people])), kept = await genie.readingsOf([...at.keys()]), own = [...at.values()].filter(x => x.state === 'edited').map(x => x.message), theirs = new Map((own.length ? await mench.intents(q, { id: own, body: mench.SOME }, 'id, body') : []).map(x => [N(x.id), wordsOf(x.body)]));
    return [...at].sort((a, b) => a[0] - b[0]).map(([id, x]) => { const k = kept.get(id); return k && { asked: k.asked, time: k.time, answer: x.state === 'sent' || x.state === 'auto' ? k.reply : x.state === 'edited' ? theirs.get(x.message) || '' : '', waits: x.state === 'read' || undefined }; }).filter(Boolean);
  }

  /* ---------- the guest ---------- */
  // POST /api/yourstay { stay, word }: the page; and with `text`, a question asked on it
  async function guest(site, body = {}, from = '') {
    const s = await opened(body, from); if (!s) return over();
    const x = await known(s); if (x && x.shut) return over(); if (!x) return { ok: true, loading: true };
    const reads = !!(await ai.featureBy(s.me, FEATURE)); if (body.text !== undefined) return ask(site, s, x, reads, body.text);
    const { stay, listing } = x.facts, tierOf = new Map([...(await portfolio.genieTells()), ...x.tells].map(t => [N(t.id), t.tier])), first = String(stay.guest || '').trim().split(/\s+/)[0] || '';
    return { ok: true, space: { name: s.p.name, cover: s.p.cover || '' }, home: listing.t, guest: /^[\p{L}'’.-]{2,30}$/u.test(first) ? first : '', in: stay.in, out: stay.out, nights: nights(stay.in, stay.out), phase: stay.phase, opens: stay.phase === 'before' ? plus(stay.in, -MAY.near) : '', ...parts(x.facts, tierOf), asks: reads, talk: await talk(s) };
  }
  async function ask(site, s, x, reads, said) {
    const text = String(said || '').replace(/\r\n?/g, '\n').trim();
    if (!reads) throw new Say(Sx('SayNobodyReadsWhatIsAskedHereAtTheMomentWriteWh0avd', "Nobody reads what is asked here at the moment. Write where you booked."));
    if (text.length < 2) throw new Say(Sx('SayWriteYourQuestionFirst', "Write your question first")); if (text.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.ask.toLocaleString('en-US')));
    if (busy.has(s.id)) throw new Say(Sx('SayYourLastQuestionIsStillBeingReadTryAgainInAM00n6', "Your last question is still being read. Try again in a moment"));
    if (!asked(s.id, () => MAY.asks)) throw Object.assign(new Say(Sx('SayThoseWereManyQuestionsInOneHourTryAgainALitt4bdn', "Those were many questions in one hour. Try again a little later, or write where you booked.")), { status: 429 });
    busy.add(s.id);
    try {
      const turns = (await talk(s)).flatMap(t => [{ way: 'in', text: t.asked, time: t.time }, ...(t.answer ? [{ way: 'out', text: t.answer }] : [])]);
      const got = await genie.reading(site, s.me, { p: s.p, facts: x.facts, turns, asked: text, where: WHERE.say('page', s.id), limits: [';@' + s.p.handle] });
      if (got.none) throw new Say(Sx('SayNobodyReadsWhatIsAskedHereAtTheMomentWriteWh0avd', "Nobody reads what is asked here at the moment. Write where you booked."));
      const itself = sends(got, await genie.autoOf(s.p)); await genie.stand(site, s.me.id, got.reading.id, got.reading.id, itself ? 'auto' : 'read', got.reading.id);
      log('[yourstay] a question on the page of entity ' + s.id + ' was read as #' + got.reading.tag + (itself ? ' and answered' : ' and waits for a person')); moved(); return { ok: true, talk: await talk(s) };
    } finally { busy.delete(s.id); }
  }

  /* ---------- whoever looks after the stay ---------- */
  const person = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  // whether this member runs the space, of the ones they belong to
  const runs = async (me, id) => (await skills.spacesOf(me)).some(x => x.id === id && x.runs);
  // GET /api/yourstay?stay=: the link of a stay the member reads, for the window of its reservation: { none }, { loading }, or { on, runs, space, link, until }
  async function link(me, h) {
    person(me); const mine = STAY.test(h) ? await portfolio.genieFacts(me, { reservation: h }) : { stay: null }; if (!mine) return { ok: true, loading: true }; if (!mine.stay) return { ok: true, none: true };
    const s = await stayAt(h), x = s && await known(s); if (s && !x) return { ok: true, loading: true }; if (!s || x.shut) return { ok: true, none: true };
    return { ok: true, on: s.on, runs: await runs(me, s.p.id), space: s.p.name, link: s.on ? '#' + s.h + '.' + await wordOf(s) : '', until: x.until };
  }
  // whether the guests of a space have pages, for How it works
  async function isOn(p) { const at = await field(); return at ? !!(await mench.links(q, { type: INCLUDE, entity_in: at, entity_out: p.id, alone: true, creator: [...p.runners] }, '1', '', 1)).length : undefined; }
  // POST /api/yourstay/set { do: 'pages', space, on, confirmed } the pages of a space; { do: 'link', stay, confirmed } a new link in place of the one there is
  async function set(site, me, body = {}) {
    person(me); const at = await field(); if (!at) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    const put = (id, value, off = false) => together(pool, async run => { const had = (await mench.links(run, { type: INCLUDE, entity_in: at, entity_out: id, alone: true }, 'l.id', 'l.id')).map(r => N(r.id)), last = off ? undefined : had.pop(); await mench.takeBack(run, site.id, me.id, had); if (!off) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: at, entity_out: id, value, voids: last }); });
    if (body.do === 'link') {
      const s = await stayAt(String(body.stay || '')); if (!s || !(await portfolio.genieFacts(me, { reservation: s.h }) || {}).stay) throw new Say(Sx('SayThatReservationHasNoPage', "That {reservation} has no page")); if (!(await runs(me, s.p.id))) throw new Say(Sx('SayOnlyWhoeverRunsMakesANewLink9ela', "Only whoever runs {} makes a new link", s.p.name));
      if (body.confirmed !== true) throw new Say(Sx('SayTheLinkThatWasGivenOutStopsWorkingConfirmTha2y86', "The link that was given out stops working: confirm that first")); await put(s.id, mark()); log('[yourstay] member ' + me.id + ' made a new link for the page of entity ' + s.id); return link(me, s.h);
    }
    const want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = (await skills.spacesOf(me)).find(x => x.handle.toLowerCase() === want); if (body.do !== 'pages') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does")); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsDecidesWhetherItsGuestsHavePa074h', "Only whoever runs {} decides whether its {guests} have pages", p.name)); const on = body.on === true; if (!on && body.confirmed !== true) throw new Say(Sx('SayEveryPageThatIsOpenClosesConfirmThatFirst4ssq', "Every page that is open closes: confirm that first"));
    await put(p.id, undefined, !on); log('[yourstay] member ' + me.id + ' turned the pages of guests ' + (on ? 'on' : 'off') + ' for space ' + p.id); return { ok: true, on };
  }

  /* ---------- what waits for a person ---------- */
  // the questions of a space's pages that no person has looked at yet, as Genie AI lists what waits (waitingFor, apps/7704294.js)
  async function waiting(me, p) {
    const U = await genie.entities(); if (!U.ready || !(await field())) return [];
    const rows = await mench.links(q, { type: MENTION, entity_in: U.app, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: WHERE.at('l.value', 'page') + ` AND EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = l.intent_in AND o.type = ${ONLY} AND o.entity_in = :space AND o.entity_out IS NULL AND o.intent_out IS NULL)`, given: { space: p.id } }, 'l.intent_in, l.value', 'l.id DESC', 200); if (!rows.length) return [];
    const at = await genie.standing(rows.map(r => N(r.intent_in)), [...new Set([me.id, ...p.people, ...p.runners])]), live = rows.filter(r => (at.get(N(r.intent_in)) || {}).state === 'read').slice(0, SHOWN); if (!live.length) return [];
    const kept = await genie.readingsOf(live.map(r => N(r.intent_in))), stays = new Map((await mench.entities(q, { id: [...new Set(live.map(r => N(WHERE.rest(r.value))))] }, 'id, handle')).map(u => [N(u.id), u.handle])), known = new Map(), out = [];
    for (const r of live) {
      const k = kept.get(N(r.intent_in)), h = stays.get(N(WHERE.rest(r.value))); if (!k || !h) continue; if (!known.has(h)) known.set(h, await portfolio.genieFacts(me, { reservation: h }, 2500).catch(() => null)); const f = known.get(h);
      if (f && f.stay) out.push({ reading: k.tag, stay: h, page: true, title: f.stay.guest, in: f.stay.in, out: f.stay.out, listing: f.listing ? f.listing.t : '', time: k.time, asked: k.asked, intent: k.intent, want: k.want, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person, by: k.by });
    }
    return out;
  }
  // A person's word on one: sent as it is or in their own words, or set aside. null where the reading is no question of a page: it is a conversation's then. `k`, `id`: the reading (readingsOf)
  async function act(site, me, what, k, id, text = '') {
    if (WHERE.of(k.where) !== 'page') return null;
    const [u] = await mench.entities(q, { id: N(WHERE.rest(k.where)) || 0 }, 'handle'), s = u ? await stayAt(u.handle) : null, st = s && (await genie.standing([id], whose(s).concat([...s.p.people]))).get(id), no = () => new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    if (!st || !(await skills.spacesOf(me)).some(x => x.id === s.p.id)) throw no(); if (st.state !== 'read') throw new Say(st.state === 'dismissed' ? Sx('SayThatAnswerWasSetAsideAlready', "That answer was set aside already") : Sx('SayThatAnswerWasSentAlready', "That answer was sent already"));
    if (what === 'dismiss') { await genie.stand(site, me.id, id, id, 'dismissed', id); moved(); return { ok: true, state: 'dismissed' }; }
    const words = String(text || k.reply || '').trim(); if (!words) throw new Say(Sx('SayGenieAIHasNoAnswerToThisWriteItYourself6cik', "{Genie AI} has no answer to this: write it yourself"));
    let said = id; if (words !== k.reply) said = N((await pub.publish(pool, q, { site, me, text: [inert(words), '+#' + k.tag, ';@' + s.p.handle].join('\n') })).id);      // in words of their own: a reply to the reading, as open as the reading is
    await genie.stand(site, me.id, id, id, words === k.reply ? 'sent' : 'edited', said); log('[yourstay] member ' + me.id + ' answered #' + k.tag + (words === k.reply ? ' as Genie AI wrote it' : ', in words of their own')); moved(); return { ok: true, state: 'sent' };
  }
  return { guest, link, set, isOn, waiting, act, stayAt, wordOf };
};
Object.assign(module.exports, { parts, wordsOf });
