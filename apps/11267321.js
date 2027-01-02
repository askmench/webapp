// App 11267321 on mench.com: Alerts (@Alerts): who hears of what happens in the homes of a space, and how; and a question that comes with it, answered where it arrives. What Mench is, in full: https://mench.com/about
'use strict';
/* An alert is an intent that references @Alerts, kept to a space (;@) and written by somebody who runs it. Each of these stands on a line of its own:

     @AlertNotPaid                what it is about, one of @AlertsAbout. @AlertRatingFalls 8 says with it under how many of 10, and @AlertGuestWaits 30 after how many minutes
     @Atousa                      who hears of it: somebody of that space, a line for each
     @AlertByEmail                how, one of @AlertWays, a line for each. @AlertInSlack guest-team: in that channel, through the connection of the space to Slack (apps/20307.js)

   What happens is read from who keeps it, as whoever wrote the alert may read it, and nothing of it is kept here:

     unpaid    a booking whose guest pays as they book, and did not by its time: overdue in Payout Monitor by a rule that counts from the day of booking (lates, apps/7930782.js). Whoever may end it where it was made
               (apps/3900264.change.js) is asked whether its nights are to be free again
     late      every other payout that is overdue
     rating    a home whose latest reviews are under the number the alert says, on average (apps/3900176.js)
     care      a guest who wrote that something is wrong in their stay (apps/11211337.js)
     waits     a guest who wrote, and whom nobody answered for so many minutes (apps/3541686.js). What counts as answered is what Messages goes by: a conversation that is done waits for nobody
     person    a guest who asks for a person, as Genie AI read it (apps/7704294.js). Whoever may answer guests there is told of it without any alert; this is for whoever wants it by text or in Slack as well
     draft     an answer of Genie AI's that waits for somebody (apps/7704294.js), asked with Yes, No and Change

   It is looked every few minutes (@JobAlerts). What an alert has said stands on Mench, a link each, from the alert to the reservation, the home or the answer it was about: so it is said once, whichever server runs. A rating is said again once
   @DaysUntilAnAlertIsSaidAgain are over and it is still low. Of what guests write only what came after the alert was written is told.

   What a host is paid is told to nobody but who runs the space, and never in a channel. An email, a notification and a text lead to Mench, where it is answered; in Slack it is answered there. Whoever presses is found by the email address Slack
   says they have, and then does it as themselves, with their own rights and none besides */
const mench = require('../interactions'), entities = require('../entities'), named = require('../named'), spaces = require('../spaces'), born = require('../born');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { inert } = require('./7704290'), { hush, spoken } = require('./3541686'), Slack = require('./20307'), MENU = require('./11267321.menus');
const { MENTION, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED } = require('../ids');
const SHOW = require('../numbers')({ line: 'CharactersInAnAlertLine', title: 'CharactersInAnAlertTitle', guest: 'CharactersOfAGuestMessageInAnAlert', hours: 'MinutesBeforeAnAlertShowsHours', phone: 'CharactersInAnAlertNotification', text: 'CharactersInAnAlertText' });
const N = Number, low = s => String(s || '').toLowerCase(), own = of => Object.fromEntries(Object.entries(of).filter(([k]) => k !== '_')), line = (s, most = SHOW.line) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const WHAT = named(own(MENU.AlertsAbout)), HOW = named(own(MENU.AlertWays)), ANSWER = named(own(MENU.AlertAnswers));
const MAY = require('../numbers')({ low: 'RatingAnAlertBeginsUnder', after: 'MinutesAnAlertLetsAGuestWait', longest: 'MostMinutesAnAlertLetsAGuestWait', few: 'ReviewsAnAlertNeeds', most: 'ThingsInOneAlert', again: ['DaysUntilAnAlertIsSaidAgain', 864e5], rest: ['MinutesBetweenLooksOfAnAlert', 60000], alerts: 'AlertsOfASpace', text: 'LinesOfAnAlertInAText' });
const TYPED = require('../numbers')({ name: 'CharactersInAName' });      // how long what is typed may be: its window says the same
const CHANNEL = /^[\p{L}\p{N}._-]+$/u;

/* ---------- pure ---------- */
/** An alert, from what its intent references: { what, low, who: [entities], how: [{ key, to }], space }, with `after` how many minutes where it is about a guest who waits, or null where it is none @param {{ type: any, entity_in: any, value?: any }[]} links */
function ruleOf(links) {
  const says = links.filter(l => N(l.type) === MENTION).map(l => ({ id: N(l.entity_in), value: String(l.value ?? '').trim() })), its = links.find(l => N(l.type) === ONLY);
  const what = says.map(l => ({ key: WHAT.of('@' + l.id), value: l.value })).find(x => x.key), how = says.map(l => ({ key: HOW.of('@' + l.id), to: l.value })).filter(x => x.key); if (!what || !its || !how.length) return null;
  return { what: what.key, low: what.key === 'rating' ? N(what.value) || 0 : 0, ...(what.key === 'waits' ? { after: N(what.value) || 0 } : {}), how, who: [...new Set(says.filter(l => !l.value && !WHAT.of('@' + l.id) && !HOW.of('@' + l.id)).map(l => l.id))], space: N(its.entity_in) };
}
/** What a guest wrote since somebody answered them last, the first of it first, of what was said in a conversation (spoken, apps/3541686.js). Where its assistant passed it on, they wait since then. None where they wait for nobody
    @param {{ way: string, sec: number, tag: string, text?: string, handed?: boolean }[]} said */
function theirs(said) {
  const last = said[said.length - 1]; if (!last) return []; if (last.handed) return [{ tag: last.tag, at: last.sec * 1000, text: (said.filter(m => m.way === 'in').pop() || {}).text || '' }];
  let from = said.length; while (from > 0 && said[from - 1].way === 'in') from--; return said.slice(from).map(m => ({ tag: m.tag, at: m.sec * 1000, text: m.text || '' }));
}
/** Of what was found, what the alert has not said yet. `told`: what it was about → when; `again`: after how long the same is said again (0: never) @param {{ id: number }[]} found @param {Map<number, number>} told @param {number} now @param {number} [again] */
const unsaid = (found, told, now, again = 0) => found.filter(x => x.id && (!told.has(x.id) || (again > 0 && now - told.get(x.id) > again)));
const day = d => new Date(String(d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }), money = (cents, cur) => (cur ? cur + ' ' : '') + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** What is said of several at once: a title, and a line for each. `full`: to somebody who may read what the host is paid @param {string} what @param {any[]} list @param {boolean} full */
function words(what, list, full) {
  const name = WHAT.name(what), some = list.slice(0, MAY.most), more = list.length - some.length, [first] = list;
  return { title: list.length > 1 ? name + ': ' + list.length : first.home ? name + ': ' + first.home : name, lines: [...some.map(x => (full && x.amount ? x.says + ' ' + x.amount : x.says)), ...(more > 0 ? [Sx('SayAndMore32k4', "And {} more.", more)] : [])] };
}

/* `minds(me)`: the spaces whose homes a member looks after: { id, handle, name, runs, runners, people, listings } (apps/7966811.js). `lates`, `ratings`, `care`, `waiting`, `reading`: what each of those apps says to a member. `inbox`: Messages, its conversations and one of them as a member reads them (index, thread of apps/3541686.js). `urgent(since)`: the reports of homes that cannot wait, written since then. `reply`: an answer of
   Genie AI's sent or left. `end`: { may, now } a booking ended. `connections()`: every connection to Slack there is, `client(id)`: a way to ask one. `mail`, `tell`, `text`: an email, a notification, a text to a phone; `phoneOf`: the number of a member;
   `texts(site)`: can this site text. `memberOf(email)`, `member(id)`. `as(me, work)`: done as that member. `siteOf(space)`: the site its people are on, `at(site, what, x)`: the address of a thing there. `write`, `remove`: an intent of a member. */
module.exports = ({ q, pub, minds, lates, ratings, care, inbox, waiting, urgent = async () => [], reading, reply, end, connections, client, mail, tell, text, phoneOf, texts, memberOf, member, as, siteOf, at, write, remove, log = () => {}, moved = () => {}, now = Date.now }) => {
  const Say = pub.Say, alone = { entity_out: mench.NONE, intent_out: mench.NONE }, quiet = e => String((e && e.message) || e).replace(/\S+@\S+\.\S+/g, '…').slice(0, 200), app = async () => N(await born.idOf(q, 'Alerts')) || 0;
  const person = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  /* every alert there is, the oldest first: { id, tag, title, at: when it was written, creator, and what ruleOf says }. In force is one whose writer runs its space */
  async function read() {
    const id = await app(); if (!id) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: id, intent_in: mench.SOME, ...alone, 'p.body': mench.SOME }, 'DISTINCT p.id, p.hashtag, p.body, p.entity_creator AS creator, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time', 'p.id'), of = new Map(rows.map(r => [N(r.id), []]));
    for (const l of rows.length ? await mench.links(q, { intent_in: [...of.keys()], entity_in: mench.SOME, ...alone }, 'l.intent_in, l.entity_in, l.entity_type AS type, l.value', 'l.id') : []) if (N(l.entity_in) !== id) of.get(N(l.intent_in)).push(l);
    return rows.flatMap(r => { const rule = ruleOf(of.get(N(r.id))); return rule ? [{ id: N(r.id), tag: r.hashtag, title: line(String(r.body || '').split('\n').find(l => l.trim()) || '', SHOW.title), at: new Date(r.time).getTime(), creator: N(r.creator), ...rule }] : []; });
  }
  const hears = (a, p) => a.who.filter(id => p.people.has(id) || p.runners.has(id));      // (who left the space hears nothing of it any more)
  const slackOf = async p => (await connections()).filter(c => N(c.company) === p.id || (c.spaces || []).map(N).includes(p.id)).pop() || null;

  /* ---------- what happens: each gives [{ of: { entity } or { intent }, home, says, amount, url, … }], or null while it is still being read ---------- */
  const inIts = (p, h) => (p.listings || []).some(l => low(l.h) === low(h)), called = x => [x.t, x.code].filter(Boolean).join(', ');
  async function owed(me, p, site, booked) {
    const r = await lates(me, 60000); if (!r) return null; const out = [];
    for (const x of r.each.filter(x => !!x.booked === booked && x.spaces.map(N).includes(p.id))) out.push({ of: { entity: x.h }, home: x.t, says: booked ? Sx('SayNobodyPaidForItItWasDueBy3pbf', "{}: nobody paid for it. It was due by {}.", called(x), day(x.by)) : Sx('SayThePayoutDidNotComeItWasDueBy15rb', "{}: the payout did not come. It was due by {}.", called(x), day(x.by)), amount: money(x.cents, x.cur) + '.', url: await at(site, 'stay', x) });
    return out;
  }
  /* The guests nobody answered, of the conversations a member reads in which something was said since `since`: { home, t, tag: the conversation, said: what they wrote since (theirs) }. null while Messages is still being read */
  const runs = new Map();      // a conversation and its newest message, which never changes → what was written since somebody answered
  async function unanswered(site, me, since) {
    const ix = await inbox.index(me); if (!ix || !ix.rows || ix.waiting) return null; if (runs.size > 5000) runs.clear();
    const key = r => r.intent + '.' + r.tail, open = ix.rows.filter(r => r.waits && r.kind !== 'GuestReviews' && r.last * 1000 > since && ix.listings.has(r.listing)), lack = open.filter(r => !runs.has(key(r)));
    const tags = new Map((lack.length ? await mench.intents(q, { id: lack.map(r => r.intent) }, 'id, hashtag') : []).map(p => [N(p.id), p.hashtag]));
    for (const r of lack) { const tag = tags.get(N(r.intent)), th = tag ? await inbox.thread(site, me, tag) : null; if (th && th.ok) runs.set(key(r), { tag, said: theirs(spoken(th)) }); }
    return open.flatMap(r => { const x = runs.get(key(r)), l = ix.listings.get(r.listing); return x && x.said.length ? [{ home: l.handle, t: l.name, ...x }] : []; });
  }
  const HAPPENS = {
    unpaid: (me, p, a, site) => owed(me, p, site, true), late: (me, p, a, site) => owed(me, p, site, false),
    async rating(me, p, a, site) {
      const r = await ratings(me); if (!r) return null; const under = a.low || MAY.low, out = [];
      for (const x of r.filter(x => inIts(p, x.h) && x.of >= MAY.few && x.rating < under)) out.push({ of: { entity: x.h }, home: x.t, says: Sx('SayOf10InItsLatestReviews8ud4', "{}: {} of 10 in its latest {} {reviews}.", x.t, x.rating, x.of), url: await at(site, 'rating', x) });
      return out;
    },
    async care(me, p, a, site) {
      const r = await care(site, me); if (!r) return null; const out = [];
      for (const x of r) { const w = x.listing && inIts(p, x.listing.h) && x.why.find(w => w.key === 'told' && Date.parse(w.at) > a.at); if (w) out.push({ of: { entity: x.h }, home: x.listing.t, says: called({ t: x.listing.t, code: x.code }) + ': ' + line(w.says), url: await at(site, 'care', x) }); }
      return out;
    },
    // Each guest since their first message that nobody answered, of those that came after the alert was written. Once they are answered, what they write next begins anew
    async waits(me, p, a, site) {
      const r = await unanswered(site, me, a.at); if (!r) return null; const out = [], after = a.after || MAY.after;
      for (const x of r) { if (!inIts(p, x.home)) continue; const first = x.said.find(m => m.at > a.at), mins = Math.floor((now() - x.said[0].at) / 60000); if (!first || now() - first.at < after * 60000) continue;
        const long = mins < SHOW.hours ? Sx('SayAGuestHasWaitedMinutesForAnAnswer5uq1', "{}: {a guest} has waited {} minutes for an answer.", x.t, mins) : Sx('SayAGuestHasWaitedHoursForAnAnswer1a6k', "{}: {a guest} has waited {} hours for an answer.", x.t, Math.floor(mins / 60)), words$ = hush(line(x.said.map(m => m.text).join(' '), SHOW.guest)); out.push({ of: { intent: first.tag }, home: x.t, says: long + (words$ ? ' “' + words$ + '”' : ''), url: await at(site, 'waits', x) }); }
      return out;
    },
    async person(me, p, a, site) {
      const out = []; for (const w of await waiting(me, p)) if (w.calls && Date.parse(w.time) > a.at) out.push({ of: { intent: w.reading }, home: w.listing || '', says: (w.listing ? w.listing + ': ' : '') + hush(line(w.asked, SHOW.guest)), url: w.thread ? await at(site, 'waits', { tag: w.thread }) : await at(site, 'draft', w) });
      return out;
    },
    async draft(me, p, a, site) {
      const out = []; for (const w of await waiting(me, p)) if (Date.parse(w.time) > a.at) out.push({ of: { intent: w.reading }, home: w.listing || '', says: (w.listing ? w.listing + ': ' : '') + line(w.asked), quote: w.asked, reply: w.reply || '', left: w.person || w.note || '', url: await at(site, 'draft', w) });
      return out;
    },
    // what was sent about one of its homes since the alert was written, with an answer that cannot wait: a report, a review of its cleaning, whatever a form says so of (apps/7938657.from.js)
    async fix(me, p, a, site) {
      const out = []; for (const x of await urgent(a.at)) { const l = (p.listings || []).find(l => x.names.some(h => low(h) === low(l.h))); if (l) out.push({ of: { intent: x.tag }, home: l.t || '', says: line(x.why ? x.title + ' (' + x.why + ')' : x.title), url: await at(site, 'fix', x) }); }
      return out;
    }
  };
  // each with the number of what it is about
  async function numbered(list) {
    const es = list.map(x => x.of.entity).filter(Boolean), is = list.map(x => x.of.intent).filter(Boolean), ids = new Map();
    for (const r of es.length ? await mench.entities(q, { named: es }, 'id, handle') : []) ids.set('@' + low(r.handle), N(r.id));
    for (const r of is.length ? await mench.intents(q, { named: is }, 'id, hashtag') : []) ids.set('#' + low(r.hashtag), N(r.id));
    return list.map(x => ({ ...x, id: ids.get(x.of.entity ? '@' + low(x.of.entity) : '#' + low(x.of.intent)) || 0 }));
  }
  // what alerts said: an alert → (what it was about → when)
  async function saidOf(list) {
    const id = await app(), out = new Map(list.map(a => [a.id, new Map()])); if (!id || !list.length) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: id, intent_in: list.map(a => a.id) }, 'l.intent_in, l.entity_in, l.intent_out, c.time', 'l.id')) out.get(N(l.intent_in)).set(N(l.intent_out) || N(l.entity_in), new Date(l.time).getTime());
    return out;
  }
  const keep = async (a, site, list) => { const id = await app(); await mench.writeAll(q, site.id, a.creator, list.map(x => ({ type: LISTED, entity_out: id, intent_in: a.id, ...(x.of.intent ? { intent_out: x.id } : { entity_in: x.id }) }))); };

  /* ---------- it is said ---------- */
  const answers = (kind, x) => (kind === 'free' ? [{ key: 'yes', says: Sx('SayFreeTheNights', "Free the nights") }, { key: 'no', says: Sx('SayLeaveIt', "Leave it") }] : [...(x.reply ? [{ key: 'yes', says: ANSWER.name('yes'), main: true }] : []), { key: 'no', says: ANSWER.name('no') }, { key: 'change', says: ANSWER.name('change') }]);
  /* An alert said to everybody it names, by each of its ways. Gives by how many of them it went: one that did not work is said in the log, and the others go on. `only`: to this member alone; `asks`: with its question */
  async function say(a, p, site, list, { only = 0, asks = true } = {}) {
    let went = 0; const way = k => a.how.find(h => h.key === k), tried = async (how, work) => { try { if (await work() !== false) went++; } catch (e) { log('[alerts] #' + a.tag + ' was not said ' + how + ': ' + quiet(e)); } };
    for (const id of only ? [only] : hears(a, p)) {
      const w = words(a.what, list, p.runners.has(id)), url = list.length === 1 ? list[0].url : await at(site, a.what, null);
      if (way('email')) await tried('to member ' + id + ' by email', () => mail(id, { kind: 'told', subject: w.title, text: [...w.lines, '', url, '', Sx('SayAnAlertOfSaysSo36zk', "{An alert} of {} says so: {}", p.name, a.title)].join('\n'), site }));
      if (way('phone')) await tried('to member ' + id + ' on a phone', () => tell(id, { title: w.title, body: w.lines.join('\n').slice(0, SHOW.phone), to: url, tag: 'alert' + a.id }));
      if (way('text')) await tried('to member ' + id + ' by text', async () => { const to = await phoneOf(id); if (!to) return false; await text(to, [w.title, ...w.lines.slice(0, MAY.text)].join('\n').slice(0, SHOW.text) + '\n' + url, site); });
    }
    const channel = way('slack'); if (channel) await tried('in Slack', async () => {
      const conn = await slackOf(p), c = conn && await client(conn.id); if (!c || !c.say) return false; const open = Sx('SayOpenItOnMench29mp', "Open it on {Mench}"), of = (kind, x) => [conn.id, kind, a.tag, x.of.intent || x.of.entity].join(' '), some = list.slice(0, MAY.most), me = asks && a.what === 'unpaid' ? await member(a.creator) : null;
      if (a.what === 'draft' && asks) { for (const x of some) await c.say(channel.to, { title: words(a.what, [x], false).title, quote: x.quote, lines: [x.reply ? Sx('SayGenieAIWouldAnswer2esi', "{Genie AI} would answer: {}", x.reply) : '', x.left ? Sx('SayLeftForAPerson9ypv', "Left for a person: {}", x.left) : ''].filter(Boolean), url: x.url, open, asks: answers('draft', x), of: of('draft', x) }); const over = list.slice(some.length); if (over.length) await c.say(channel.to, { ...words(a.what, over, false), url: await at(site, a.what, null), open }); return; }      // (how many more wait is said as well: each of them counts as told)
      const free = []; if (me) for (const x of some) if (await end.may(me, x.of.entity).catch(() => false)) free.push(x); const rest = list.filter(x => !free.includes(x));
      for (const x of free) await c.say(channel.to, { ...words(a.what, [x], false), url: x.url, open, asks: answers('free', x), of: of('free', x) });
      if (rest.length) await c.say(channel.to, { ...words(a.what, rest, false), url: rest.length === 1 ? rest[0].url : await at(site, a.what, null), open });
    });
    return went;
  }
  /* @JobAlerts: every alert in force is asked whether there is something new to say. What it did, in words, or '' */
  const last = new Map();      // an alert → when it was last looked
  // what is looked for every time, since a guest waits (@AlertsLookedForAtOnce). The rest is looked for less often (@MinutesBetweenLooksOfAnAlert)
  const soon = async () => new Set((((await entities.tree(q, 'AlertsLookedForAtOnce')) || {}).kids || []).map(x => WHAT.of('@' + x.id)));
  async function look() {
    const first = await soon(), all = (await read()).filter(a => first.has(a.what) || now() - (last.get(a.id) || 0) >= MAY.rest); if (!all.length) return ''; const told = await saidOf(all); let n = 0;
    for (const a of all) try {
      last.set(a.id, now()); const me = await member(a.creator), p = me && (await minds(me)).find(x => x.id === a.space); if (!p || !p.runners.has(a.creator)) continue;      // (whoever no longer runs the space says nothing there)
      const site = await siteOf(p.id), found = await as(me, () => HAPPENS[a.what](me, p, a, site)); if (!found || !found.length) continue;
      const fresh = unsaid(await numbered(found), told.get(a.id), now(), a.what === 'rating' ? MAY.again : 0); if (!fresh.length || !(await say(a, p, site, fresh))) continue;
      await keep(a, site, fresh); n += fresh.length; log('[alerts] #' + a.tag + ' (' + a.what + ') of space ' + p.id + ' said ' + fresh.length);
    } catch (e) { log('[alerts] #' + a.tag + ' was not looked at: ' + quiet(e)); }
    if (n) moved(); return !n ? '' : n === 1 ? Sx('SaySaid1ThingThatHappened1tak', "Said 1 thing that happened") : Sx('SaySaidThingsThatHappened1lm1', "Said {} things that happened", n);
  }

  /* ---------- it is answered, in Slack ---------- */
  const under = new Set(), seen = new Map();      // under: the questions an answer is being carried out for; seen: the message a window was opened from, as it stood
  /* POST /api/slack: a press, or a window that was sent: { status }. Slack waits three seconds, so what takes longer is done behind the answer, and said there */
  async function pressed(headers, raw) {
    const x = Slack.heard(raw); if (!x) return { status: 400 }; const [conn, kind, tag, id, channel = x.channel, ts = x.ts] = x.of.split(' ');
    const c = /^\d{1,12}$/.test(conn) ? await client(N(conn)).catch(() => null) : null; if (!c || !c.believes || !c.believes(headers, raw)) return { status: 401 };
    if (!['draft', 'free'].includes(kind) || !tag || !id) return { status: 200 }; const of = [conn, kind, tag, id].join(' '), back = [of, channel, ts].join(' '), leave = Sx('SayCancel', "Cancel");
    if (x.key === 'change' || (kind === 'free' && x.key === 'yes')) {
      let value;
      if (kind === 'draft') {
        const access = await answerer(c, { ...x, tag, channel }); if (!access) return { status: 200 };
        value = await as(access.me, () => reading(id));
      }
      if (seen.size > 300) seen.clear(); seen.set(of, x.blocks);
      const box = kind === 'draft' ? { title: Sx('SayWhatToSend', "What to send"), box: { name: Sx('SayYourMessage', "Your {message}"), value }, send: Sx('SaySend', "Send"), leave, of: back } : { title: Sx('SayFreeTheNights0qqg', "Free the nights?"), says: Sx('SayTheReservationIsEndedWhereItWasMadeAndItsNig6pfn', "The {reservation} is ended where it was made, and its nights can be booked again. It cannot be taken back."), send: Sx('SayFreeTheNights', "Free the nights"), leave, of: back };
      await c.window(x.trigger, box).catch(e => log('[alerts] a window was not opened in Slack: ' + quiet(e))); return { status: 200 };
    }
    if (['yes', 'no', 'said'].includes(x.key) && !under.has(of)) { under.add(of); carry(c, { ...x, kind, tag, id, of, channel, ts, blocks: x.blocks.length ? x.blocks : seen.get(of) || [] }).catch(e => log('[alerts] an answer from Slack was not carried out: ' + quiet(e))).finally(() => under.delete(of)); }
    return { status: 200 };
  }
  // Check membership before showing a draft and check it again when the answer arrives.
  async function answerer(c, x) {
    const mailed = await c.mailOf(x.user), uid = mailed ? await memberOf(mailed) : 0, me = uid ? await member(uid) : null;
    if (!me) { await c.whisper(x.channel, x.user, Sx('SayNobodyOnMenchHasTheEmailAddressYouHaveInSlac47un', "Nobody on {Mench} has the email address you have in {Slack}. Add it to your {profile} there, and press again")); return null; }
    const a = (await read()).find(a => low(a.tag) === low(x.tag)), p = a && (await minds(me)).find(p => p.id === a.space);
    if (!p) { await c.whisper(x.channel, x.user, Sx('SayOnlyThePeopleOfThatSpaceAnswerThis', "Only the people of that {space} answer this")); return null; }
    return { me, p };
  }
  async function carry(c, x) {
    const whisper = says => c.whisper(x.channel, x.user, says);
    try {
      const access = await answerer(c, x); if (!access) return;
      const { me, p } = access;
      const site = await siteOf(p.id), name = me.name || me.handle, text = x.words.trim(); let done = '';
      if (x.kind === 'draft' && x.key === 'said' && !text) return await whisper(Sx('SayWriteSomethingFirst', "Write something first"));
      if (x.kind === 'draft') { await as(me, () => reply(site, me, { do: x.key === 'no' ? 'dismiss' : 'send', reading: x.id, ...(x.key === 'said' ? { text } : {}) })); done = x.key === 'no' ? Sx('SayDidNotSendIt0foj', "{} did not send it", name) : x.key === 'said' ? Sx('SaySentItInOtherWords09bf', "{} sent it in other words", name) : Sx('SaySentIt6h1k', "{} sent it", name); }
      else if (x.key === 'no') done = Sx('SayLeftItAsItIs6yky', "{} left it as it is", name);
      else { await as(me, () => end.now(site, me, x.id, Sx('SayNobodyPaidForIt', "Nobody paid for it"))); done = Sx('SayFreedTheNights5281', "{} freed the nights", name); }
      await c.settle(x.channel, x.ts, x.blocks, done); seen.delete(x.of); moved(); log('[alerts] member ' + me.id + ' answered ' + x.kind + ' from Slack: ' + x.key);
    } catch (e) { const ours = e instanceof Say || e instanceof pub.Refuse; if (!ours) log('[alerts] an answer from Slack did not work: ' + quiet(e)); await whisper(ours ? e.message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment")); }
  }

  /* ---------- the page ---------- */
  const mine = async (me, space, exact = false) => { const list = await minds(me), want = low(String(space || '').replace(/^@/, '')); return { list, p: list.find(x => low(x.handle) === want) || (exact && space ? null : list.find(x => x.runs) || list[0] || null) }; };
  const names = async ids => new Map((ids.length ? await mench.entities(q, { id: [...new Set(ids)] }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { h: u.handle, name: u.name, cover: u.cover }]));
  /* GET /api/alerts ?space= : the alerts of a space a member is in, and what one can be made of */
  async function page(site, me, { space = '' } = {}) {
    person(me); const { list, p } = await mine(me, space); if (!p) return { ok: true, none: true };
    const all = (await read()).filter(a => a.space === p.id && p.runners.has(a.creator)), said = await saidOf(all), folk = new Set([...p.people, ...p.runners]), who = await names([...folk, ...all.flatMap(a => [a.creator, ...a.who])]), conn = await slackOf(p), soon = (work, ms) => Promise.race([work.catch(() => []), new Promise(done => { const t = setTimeout(() => done([]), ms); if (t.unref) t.unref(); })]);
    const lastOf = a => { const its = [...said.get(a.id).values()], at = its.length ? Math.max(...its) : 0; return at ? { at: new Date(at).toISOString(), n: its.filter(t => at - t < 60000).length } : undefined; };
    return { ok: true, spaces: list.map(x => ({ h: x.handle, name: x.name })), space: { h: p.handle, name: p.name, runs: !!p.runs }, low: MAY.low, after: MAY.after, longest: MAY.longest, texts: !!(await texts(await siteOf(p.id))), slack: conn ? { h: conn.handle, name: conn.name || conn.handle, channels: p.runs ? await soon(client(conn.id).then(c => (c.channels ? c.channels() : [])), 3000) : [] } : undefined,
      alerts: all.map(a => ({ tag: a.tag, what: a.what, low: a.what === 'rating' ? a.low || MAY.low : undefined, after: a.what === 'waits' ? a.after || MAY.after : undefined, who: hears(a, p).map(id => who.get(id)).filter(Boolean), how: a.how.map(h => ({ key: h.key, to: h.to || undefined })), by: who.get(a.creator), mine: a.creator === N(me.id) || undefined, last: lastOf(a) })),
      people: p.runs ? [...who].filter(([id]) => folk.has(id)).map(([, u]) => u).sort((a, b) => a.name.localeCompare(b.name)) : undefined };
  }
  /* POST /api/alerts { do: 'save', space, tag, what, low, after, who: [handles], how: [ways], channel } | { do: 'remove' | 'try', space, tag } */
  async function act(site, me, body = {}) {
    person(me); const { p } = await mine(me, body.space, true), what = String(body.do || ''); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsTheSpaceDoesThis', "Only whoever runs the {space} does this"));
    const all = (await read()).filter(a => a.space === p.id), had = body.tag ? all.find(a => low(a.tag) === low(String(body.tag).replace(/^#/, ''))) || null : null; if (body.tag && !had) throw new Say(Sx('SayThatAlertIsNotThereAnyMore', "That {alert} is not there any more"));
    if (what === 'remove' && had) { await remove(site, me, had); moved(); return { ok: true }; }
    if (what === 'try' && had) { const s = await siteOf(p.id), n = await say(had, p, s, [{ of: {}, home: p.name, says: Sx('SayThisIsHowItArrivesNothingHappened40qe', "This is how it arrives. Nothing happened."), url: await at(s, 'alerts', null) }], { only: N(me.id), asks: false }); if (!n) throw new Say(Sx('SayItWentNowhereLookAtHowYouAreToHearOfIt2fxd', "It went nowhere. Look at how you are to hear of it")); return { ok: true, n }; }
    if (what !== 'save') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    const about = WHAT.keys().includes(body.what) ? body.what : '', how = HOW.keys().filter(k => [body.how].flat().includes(k)), want = new Set([body.who].flat().filter(Boolean).map(h => low(String(h).replace(/^@/, '')))), who = [...(await names([...p.people, ...p.runners])).values()].filter(u => want.has(low(u.h))), channel = String(body.channel || '').trim().replace(/^#/, ''), least = Math.round(N(body.low) * 10) / 10, after = Math.round(N(body.after));
    if (!about) throw new Say(Sx('SayChooseWhatItIsAbout', "Choose what it is about")); if (about === 'rating' && !(least >= 1 && least <= 10)) throw new Say(Sx('SaySayUnderHowManyOf10From1To1045zg', "Say under how many of 10, from 1 to 10")); if (about === 'waits' && !(after >= 1 && after <= MAY.longest)) throw new Say(Sx('SaySayAfterHowManyMinutesFrom1To2ya0', "Say after how many minutes, from 1 to {}", MAY.longest)); if (!how.length) throw new Say(Sx('SayChooseHowItArrives', "Choose how it arrives")); if (how.some(k => k !== 'slack') && !who.length) throw new Say(Sx('SayChooseWhoHearsOfIt', "Choose who hears of it"));
    if (how.includes('slack') && !(await slackOf(p))) throw new Say(Sx('SayConnectSlackToThisSpaceFirstInConnectors5d9t', "Connect {Slack} to this {space} first, in {Connectors}")); if (how.includes('slack') && (!CHANNEL.test(channel) || channel.length > TYPED.name)) throw new Say(Sx('SayWriteTheNameOfTheChannelSuchAsFrontDesk9fmz', "Write the name of the {channel}, such as front-desk")); if (!had && all.length >= MAY.alerts) throw new Say(Sx('SayASpaceHasAlertsAtMost723j', "{A space} has {} {alerts} at most", MAY.alerts));
    const title = require('../numbers')({ name: 'CharactersOfARecipientNameInAnAlertTitle' });
    const kept = spaces.held().marks.kept, [self] = await mench.entities(q, { id: await app() }, 'handle'), to = [...who.map(u => inert(line(u.name, title.name))), ...(how.includes('slack') ? [Sx('SaySlack', "{Slack}")] : [])].join(', ');
    const done = await write(site, me, [Sx('SayTell80ok', "{}: tell {}", WHAT.name(about), to), '', '@' + self.handle, '@' + WHAT.handle(about) + (about === 'rating' ? ' ' + least : about === 'waits' ? ' ' + after : ''), ...who.map(u => '@' + u.h), ...how.map(k => '@' + HOW.handle(k) + (k === 'slack' ? ' ' + channel : '')), ...(kept ? [kept] : []), ';@' + p.handle].join('\n'), had);
    log('[alerts] member ' + me.id + (had ? ' changed' : ' made') + ' #' + done.hashtag + ' (' + about + ', ' + how.join(' and ') + ') for space ' + p.id); moved(); return { ok: true, tag: done.hashtag };
  }
  return { page, act, look, pressed, read };
};
Object.assign(module.exports, { ruleOf, theirs, unsaid, words });
