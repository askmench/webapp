// App 11542291 on mench.com: QR Codes (@HomeCodes): the code on the wall of a home, and the page it opens. What Mench is, in full: https://mench.com/about
'use strict';
/* Every home has a code of its own, to be printed for its wall. Whoever scans it opens the page of that home, with no account.

     the link       /homecodes#<the number of a listing>.<word>. No browser sends a server what stands after #. The word is the home and the mark of its newest code, signed with the site key: it is kept nowhere and nobody can work
                    it out. @HomeCodeMadeAnew → the home, its value a mark: a new code was made, and the one before opens nothing. Why a code opens nothing is not said, and whoever tries many is not listened to for an hour
     what it shows  the title and the picture of the home, as the page where it is booked has them; what the home says of the fields under @HomeCodeShows, in their order (says); and the forms that need no account
                    (apps/6016312.visits.js), such as Report an issue. Nothing of who stays there, nor whether anybody does. The code hangs there for everybody who was ever in, so no sentence is shown, nor told to Genie, that says
                    how somebody gets in (#KnowWhatLetsSomebodyIn), and no field is that only some guests may be told (@GenieMayTell)
     Genie          is asked there where whoever runs the space said so (@HomeCodeAsksGenie → the space). A question is read and answered as one on the page of a stay is (apps/7966811.js, ask), from what is known of the home alone. An
                    answer somebody has to look at first stands there once they did: the page keeps the numbers of what was asked on it, each signed, in its address, and is told those alone
     whoever looks after the home   and is signed in, is shown besides what is to be done there today, and the forms of Operations with that home chosen

   Under Listings stand the codes of all the homes a member looks after, to be printed. Whoever runs the space of a home, or was given that there (@MayRenewQRCodes, rights.js), makes a new one. */
const mench = require('../interactions'), crypto = require('crypto');
const born = require('../born'), entities = require('../entities'), named = require('../named'), often = require('../often'), spaces = require('../spaces'), together = require('../together'), { packed } = require('./11542291.qr'), { letsIn } = require('./3541686.assistant');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { INCLUDE } = require('../ids'), { within, inside, wrote, byThen, no } = require('../rights'), SETS = 'MaySetUpGuestPages', RENEWS = 'MayRenewQRCodes';
const N = Number, LETTERS = 16, TRIES = 20, KEPT = 10, DAY = 864e5, FEATURE = 'GenieGuestReplies';      // LETTERS: of a signed word, 96 bits. TRIES: links that open nothing, an hour, from one address. KEPT: questions a page is shown again
const SAYS = named({ anew: 'HomeCodeMadeAnew' }), MAY = require('../numbers')({ late: 'DaysATaskStandsOnTheWall', asks: 'QuestionsOfAGuestAnHour' });
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const before = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') - n * DAY).toISOString().slice(0, 10);

/** What a field says, without the sentences that say how somebody gets in @param {any} text */
const openly = text => String(text || '').split('\n').map(l => l.split(/(?<=[.!?])\s+/).filter(s => !letsIn(s)).join(' ')).join('\n').replace(/\n{3,}/g, '\n\n').trim();

/* visits  (apps/6016312.visits.js) keeper(listing): with whose rights it is read, and freeFor(home): the forms that need no account;  homes  apps/3900242.homes.js;  stays  (apps/7966811.js) keeperOf(connection): the space that looks after what it brings in,
   minds(me), ask, talk;  tasks.mapped;  reports(me, ids)  what can be reported of a home (apps/7938657.js);  siteOf(space)  the site a space has, or null;  host()  that of the home site;  path()  the address of this app */
module.exports = ({ q, pool, pub, sign, visits, homes, portfolio, genie, ai, stays, tasks, reports = async () => undefined, siteOf = async () => null, host = () => '', path = async () => '/homecodes', log = () => {}, moved = () => {}, now = Date.now, mark = () => crypto.randomBytes(6).toString('hex') }) => {
  const Say = pub.Say, wrong = often(TRIES, { now }), asked = often(() => MAY.asks, { now });
  const over = () => ({ ok: false, over: true, error: Sx('SayThisCodeOpensNothingAnyMoreAskWhoeverYouBook9r4h', "This code opens nothing any more. Ask whoever you booked with.") });
  const person = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };
  const short = async (...of) => String(await sign(of.join('.'))).slice(0, LETTERS), wordOf = (id, is) => short('home code', id, is), proofOf = id => short('home question', id);
  const runs = (p, who, home) => { const { runs: all } = spaces.stand(p, N(who)); return home.at.some(id => all.has(N(id))); };
  // may this member make a new one: whoever runs the space the home is in, or was given that there
  const renews = (p, me, home) => { const how = spaces.stand(p, N(me.id)); return home.at.some(id => inside(me, RENEWS, how, id)); };
  // the mark of the newest code of each of these homes, said by somebody who ran its space as they said it, or was given that there, whether or not they do today: a code that was replaced opens nothing ever again: { id of a listing → mark }. `rows`: [{ id, home }]
  async function marksOf(rows) {
    const at = SAYS.id('anew'), p = await spaces.now(), of = new Map(rows.map(r => [N(r.id), r.home])), out = new Map(), could = new Map(); if (!at || !rows.length) return out;
    for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: [...of.keys()], alone: true }, 'l.entity_out, l.entity_creator AS creator, l.value', 'l.id')) {
      const home = of.get(N(l.entity_out)); let by = runs(p, l.creator, home);
      for (const id of by ? [] : home.at.map(N)) { if (!could.has(id)) could.set(id, await Promise.all([spaces.ran(id), byThen(RENEWS, id)])); by = by || could.get(id).some(then => then(l.creator, l.id)); } if (by) out.set(N(l.entity_out), String(l.value || ''));
    }
    return out;
  }
  // the spaces a home is in and those above them, the nearest first
  const upFrom = (p, home) => [...new Set(home.at.flatMap(x => [N(x), ...spaces.above(p, x).map(N)]))];
  // where a code leads: to the site of the nearest space the home is in that has one
  async function hostOf(p, home) { for (const id of upFrom(p, home)) { const s = await siteOf(id); if (s && s.host) return s.host; } return host(); }

  /* ---------- the page a code opens ---------- */
  // the home of a code: { id, h: its listing, me: with whose rights it is read, home, p: the space that looks after it }. null where it is none, undefined while the listings are still being read
  async function homeAt(id) {
    const [u] = await mench.entities(q, { id }, 'id, handle'), me = u ? await visits.keeper(u.id) : null, got = me ? await homes.of(me) : { rows: [] }; if (!got) return undefined;
    const home = got.rows.find(x => x.all.some(y => N(y.id) === N(id))), p = home ? await stays.keeperOf(me.conn) : null; return p ? { id: N(u.id), h: u.handle, me: { id: me.id, handle: me.handle }, home, p, conn: me.conn } : null;
  }
  async function opened(body, from) {
    const id = N(body.home), word = String(body.word || ''); if (!Number.isSafeInteger(id) || id < 1 || word.length !== LETTERS || wrong.did(from).length >= TRIES) return null;
    const s = await homeAt(id); if (s === undefined) return undefined; if (s && same(await wordOf(id, (await marksOf([{ id, home: s.home }])).get(id) || ''), word)) return s; wrong(from); return null;
  }
  // whether Genie is asked by the codes of a space. Nobody can say so until Mench holds what says it
  const asking = async () => N(await born.idOf(q, 'HomeCodeAsksGenie').catch(() => 0)) || 0;
  const asksOn = async (p, at) => !!at && (await mench.links(q, { entity_type: INCLUDE, entity_in: at, entity_out: p.id, alone: true, if: await wrote('l', SETS, p.runners, undefined, p.id) }, '1', '', 1)).length > 0;
  /* What is known of a home and may be said to whoever scanned its code: { facts: as portfolio.genieFacts gives them, for Genie, says: [[name, value]] for the page }. A field under @HomeCodeShows is shown unless only some guests may be told it. null where the
     home opens no page now, undefined while it is still being read */
  async function known(s) {
    const shows = ((await entities.tree(q, 'HomeCodeShows', 1)) || { kids: [] }).kids, some = new Set((await portfolio.genieTells()).filter(t => t.tier !== 'anyone').map(t => N(t.id))), own = shows.filter(u => !some.has(N(u.id))).map(u => ({ id: N(u.id), name: u.value || u.name || u.handle, tier: 'anyone', of: 'Listings' }));
    const tells = [...new Map([...(await genie.tellsFor(s.p)).filter(t => t.tier === 'anyone'), ...own].map(t => [N(t.id), t])).values()], facts = await portfolio.genieFacts(s.me, { listing: s.h, tells }); if (!facts) return undefined; const l = facts.listing; if (!l || !l.live) return null;
    const list = [...new Map(l.facts.map(([name, value, id]) => [N(id) || name, [name, openly(value), id]])).values()].filter(f => f[1]);
    const says = new Map(); for (const t of own) { const f = list.find(x => N(x[2]) === t.id); if (f && !says.has(t.name)) says.set(t.name, f[1]); }      // (of several called the same, the first that says something)
    // (Genie is told the title of the home, and not what it is called by whoever works there)
    return { facts: { ...facts, listing: { ...l, t: l.title || l.t, facts: list }, stay: null }, says: [...says] };
  }
  // what is to be done there by today, for whoever looks after the home: { t: what it is called, tasks, reports }, or undefined
  async function workAt(me, s, today) {
    const home = me && !me.viaKey ? await homes.one(me, s.h) : null; if (!home) return undefined;
    const ids = home.all.map(x => x.id), got = await tasks.mapped(me, { near: ids, from: before(today, MAY.late), to: today });
    return { t: home.t, reports: await reports(me, ids), tasks: got.tasks.filter(t => !t.closed).sort((a, b) => a.due.localeCompare(b.due) || a.id - b.id).slice(0, 30).map(t => ({ h: t.hashtag, t: t.title, state: t.state, start: t.start, due: t.due, people: t.people.map(x => x.name), mine: t.people.some(x => x.handle === me.handle) || undefined })) };
  }
  /* POST /api/homecodes { home, word, asked: what was asked on this page before, each "<number>.<word>" }: the page; with `text`, a question asked on it: the page again, with the answer or what it waits for. `from`: the address it comes from */
  async function guest(site, me, body = {}, from = '') {
    const s = await opened(body, from), x = s && await known(s); if (s === undefined || x === undefined) return { ok: true, loading: true }; if (!s || !x) return over();
    const its = [].concat(body.asked || []).slice(-KEPT).map(String), good = []; for (const v of its) { const [id, word = ''] = v.split('.'); if (N(id) > 0 && word.length === LETTERS && same(await proofOf(N(id)), word)) good.push(N(id)); }
    const asks = (await asksOn(s.p, await asking())) && !!(await ai.featureBy(s.me, FEATURE)), at = { ...s, only: new Set(good), may: words => !letsIn(words) };
    if (body.text !== undefined) {
      if (!asks) throw new Say(Sx('SayNobodyReadsWhatIsAskedHereAtTheMomentWriteWh0avd', "Nobody reads what is asked here at the moment. Write where you booked."));
      if (!asked(from)) throw Object.assign(new Say(Sx('SayThoseWereManyQuestionsInOneHourTryAgainALitt4bdn', "Those were many questions in one hour. Try again a little later, or write where you booked.")), { status: 429 });
      await stays.ask(site, at, { facts: x.facts }, body.text); log('[homecodes] a question was asked by the code of entity ' + s.id);
    }
    const l = x.facts.listing, kept = [...at.only].slice(-KEPT), work = await workAt(me, s, x.facts.today);
    return { ok: true, space: { name: s.p.name, cover: s.p.cover || '' }, home: l.t, h: s.h, photo: l.photo || '', says: x.says, forms: work && work.reports ? [] : await visits.freeFor(s.home), asks, talk: kept.length ? await stays.talk(at) : [], asked: await Promise.all(kept.map(async id => id + '.' + await proofOf(id))),
      policy: await born.tagOf(q, 'PrivacyPolicy').catch(() => ''), work, signed: !!me || undefined };      // (whoever has the forms of Operations there needs none that is for everybody)
  }

  /* ---------- the codes, to be printed ---------- */
  // one of the list: the name the home goes by, where its code leads, and the code itself. `by`: who looks after its stays (`minds`: the spaces of the member that do), as its page says it. `runs`: whether the member makes a new one
  async function rowOf(p, me, home, is, minds) {
    const link = 'https://' + await hostOf(p, home) + await path() + '#' + home.id + '.' + await wordOf(home.id, is), by = upFrom(p, home).map(id => minds.find(x => N(x.id) === id)).find(Boolean);
    return { h: home.h, t: home.t, city: home.city || undefined, parent: home.parent || undefined, by: by && by.name, link, code: packed(link), runs: renews(p, me, home) || undefined };
  }
  /** GET /api/homecodes: every home the member looks after with its code, and the spaces they run, each with whether Genie is asked by its codes (`can`: whether that can be chosen). ?home=: where the code of that one leads, for whoever looks after it @param {any} me @param {string} [one] */
  async function page(me, one = '') {
    person(me); const got = await homes.of(me); if (!got) return { ok: true, loading: true };
    if (one) { const home = await homes.one(me, one); return { ok: true, at: home ? '#' + home.id + '.' + await wordOf(home.id, (await marksOf([{ id: home.id, home }])).get(home.id) || '') : undefined }; }
    const list = await homes.offered(me, got), p = await spaces.now(), marks = await marksOf(list.map(home => ({ id: home.id, home }))), minds = await stays.minds(me), mine = minds.filter(x => within(me, SETS, x)), at = await asking(), rows = [];
    for (const home of list) rows.push(await rowOf(p, me, home, marks.get(home.id) || '', minds)); return { ok: true, rows, can: !!at || undefined, spaces: await Promise.all(mine.map(async x => ({ handle: x.handle, name: x.name, asks: await asksOn(x, at), reads: !!(await ai.featureBy(me, FEATURE)) }))) };
  }
  /** POST /api/homecodes/set { do: 'anew', home, confirmed } a new code for a home, in place of the one that hangs there; { do: 'asks', space, on } whether Genie is asked by the codes of a space @param {any} site @param {any} me @param {any} body */
  async function set(site, me, body = {}) {
    person(me); const put = (what, id, value, off = false) => together(pool, async run => { const had = (await mench.links(run, { entity_type: INCLUDE, entity_in: what, entity_out: id, alone: true }, 'l.id', 'l.id')).map(r => N(r.id)), last = off ? undefined : had.pop(); await mench.takeBack(run, site.id, me.id, had); if (!off) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: what, entity_out: id, value, replaces: last }); });
    if (body.do === 'anew' && SAYS.id('anew')) {
      const home = await homes.one(me, body.home), p = await spaces.now(); if (!home) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}")); if (!renews(p, me, home)) throw new Say(no((p.byId.get(N(home.at[0])) || home).name || home.t));
      if (body.confirmed !== true) throw new Say(Sx('SayTheCodeThatHangsThereStopsWorkingConfirmThat8ivt', "The code that hangs there stops working: confirm that first")); const is = mark(); await put(SAYS.id('anew'), home.id, is); log('[homecodes] member ' + me.id + ' made a new code for entity ' + home.id); moved(); return { ok: true, row: await rowOf(p, me, home, is, await stays.minds(me)) };
    }
    const at = body.do === 'asks' ? await asking() : 0; if (at) {
      const want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = (await stays.minds(me)).find(x => x.handle.toLowerCase() === want); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!within(me, SETS, p)) throw new Say(no(p.name));
      await put(at, p.id, undefined, body.on !== true); log('[homecodes] member ' + me.id + ' let ' + (body.on === true ? '' : 'nobody ') + 'ask Genie by the codes of space ' + p.id); moved(); return { ok: true, asks: body.on === true };
    }
    throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
  }
  return { guest, page, set, homeAt };
};
Object.assign(module.exports, { openly });
