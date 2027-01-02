// App 3904406 on mench.com: Loops (@Loops). Its part that emails somebody their day (@YourDay). What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @YourDay sends its writer one email at each run, and nobody else: what waits for them, and what is new to them. Each part is read from the app that keeps it, as the writer may read it. No AI model is asked, so it costs nothing.

     what it says   the parts that stand under @YourDaySays, in their order there, each a heading and at most @LinesOfAPartOfYourDay lines. One that has nothing to say is left out, and where none has, no email goes out
       waits        how much waits for their word (At Work), and what asks them for a yes or a no, each by its words
       messages     the conversations with people that nobody has answered yet, the longest first (Messages). What an AI model or an app said waits for nobody
       tasks        their tasks that are late, or due today (Tasks)
       homes        who arrives and who leaves at the homes they look after, and what needs somebody there (Today)
       news         what those they follow wrote since the run before (Following)
     then           the way to the day before, whole on one page (Day by Day, apps/12775756.js)
     when           at the loop's own times, by its writer: pause it and none comes. The email says how to stop it, as every email of a loop does */
const Sx = require('../say');
const mail = require('./7817864');
const SHOWS = require('../numbers')({ lines: 'LinesOfAPartOfYourDay' }), N = Number, DAY = 86400000;
const plain = (s, most = 140) => { const t = String(s ?? '').replace(/\s+/g, ' ').replace(/\[/g, '(').replace(/\]/g, ')').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
const link = (says, to) => '[' + (plain(says) || to) + '](' + to + ')';

/** How long ago something was, in the words of an email @param {number} ms */
const since = ms => (ms < 3600000 ? Sx('SayLessThanAnHour03hm', "less than an hour") : ms < 2 * 3600000 ? Sx('SayAnHour8bp8', "an hour") : ms < DAY ? Sx('SayHours4y4x', "{} hours", Math.floor(ms / 3600000)) : ms < 2 * DAY ? Sx('SayADay6lsc', "a day") : Sx('SayDays8xns', "{} days", Math.floor(ms / DAY)));
/** The lines of each part, or null where it has nothing to say. `got`: what its app gave; `at`: the address of an app on this site, and what stands behind it @type {Record<string, (got: any, x: { at: (app: string, on?: string) => string, now: number, today: string, last: number, needs: any[] }) => { n: number, lines: string[], said?: string } | null>} */
const PARTS = {
  waits: (r, { at }) => { const all = ((r && r.waits) || []).filter((/** @type {any} */ x) => !x.soft), n = all.length, asks = all.filter(x => x.kind === 'yesno').flatMap(x => x.its).slice(0, SHOWS.lines); return n ? { n, said: Sx('SayForYourYes4qwp', "{} for your yes", n), lines: [link(n === 1 ? Sx('Say1ThingWaitsForYourYes53nj', "1 thing waits for your yes") : Sx('SayThingsWaitForYourYes8qm0', "{} things wait for your yes", n), at('atwork')), ...asks.map(x => link(x.title, at('', x.hashtag)))] } : null; },
  messages: (r, { at, now }) => { const itself = ['ai', 'apps'], n = N(r && r.matching) - ((r && r.sources) || []).filter(s => s.own && itself.includes(String(s.handle).slice(1))).reduce((t, s) => t + N(s.pending), 0); if (!(n > 0)) return null;
    return { n, said: n === 1 ? Sx('Say1ConversationToAnswer0x5h', "1 {conversation} to answer") : Sx('SayConversationsToAnswer6ljv', "{} {conversations} to answer", n), lines: [...(r.threads || []).filter(t => !itself.includes(t.kind)).slice(0, SHOWS.lines).map(t => link(t.called || t.title, at('messages', t.tag)) + (t.listing && t.listing.name ? ', ' + plain(t.listing.name, 60) : '') + (t.time ? ': ' + Sx('SayWaitsFor6m9u', "waits for {}", since(Math.max(0, now - Date.parse(t.time)))) : '')),
      ...(n > SHOWS.lines ? [link(Sx('SayAll2svz', "All {}", n), at('messages'))] : [])] }; },
  tasks: (list, { at, today }) => { const mine = (Array.isArray(list) ? list : (list && list.tasks) || []).filter(t => t.forMe && !t.done && !t.archived && t.due && String(t.due).slice(0, 10) <= today).sort((a, b) => String(a.due).localeCompare(String(b.due))), late = mine.filter(t => String(t.due).slice(0, 10) < today); if (!mine.length) return null;
    return { n: mine.length, said: mine.length === 1 ? Sx('Say1TaskToDo1ofn', "1 {task} to do") : Sx('SayTasksToDo3x81', "{} {tasks} to do", mine.length), lines: [...mine.slice(0, SHOWS.lines).map(t => { const by = Math.round((Date.parse(today) - Date.parse(String(t.due).slice(0, 10))) / DAY); return link(t.title || '#' + t.hashtag, at('', t.hashtag)) + ': ' + (by < 1 ? Sx('SayDueToday4bci', "due today") : by === 1 ? Sx('SayDueYesterday3so1', "due yesterday") : Sx('SayDaysLate0u7m', "{} days late", by)); }),
      ...(mine.length > SHOWS.lines ? [link(late.length ? Sx('SayAllOfThemLate5u0x', "All {}, {} of them late", mine.length, late.length) : Sx('SayAll2svz', "All {}", mine.length), at('tasks'))] : [])] }; },
  homes: (r, { at, needs }) => { if (!r || r.none || r.loading || !r.needs) return null; const come = (r.arrivals || []).length, go = (r.departures || []).length, to = needs.filter(e => N(r.needs[e.key]) > 0); if (!come && !go && !to.length) return null;
    return { n: to.length, lines: [...(come || go ? [link([come ? (come === 1 ? Sx('Say1GuestArrives8wy0', "1 {guest} arrives") : Sx('SayGuestsArrive3vid', "{} {guests} arrive", come)) : '', go ? (go === 1 ? Sx('Say1Leaves4ev6', "1 leaves") : Sx('SayLeave2z90', "{} leave", go)) : ''].filter(Boolean).join(', '), at('today'))] : []), ...to.map(e => plain(e.name) + ': ' + r.needs[e.key])] }; },
  news: (r, { at, last }) => { const news = ((r && r.intents) || []).filter(c => c && c.hashtag && !c.closed && Date.parse(c.time) > last); if (!news.length) return null;
    return { n: 0, lines: [...news.slice(0, SHOWS.lines).map(c => link(c.title || '#' + c.hashtag, at('', c.hashtag)) + (c.author && c.author.name ? ', ' + plain(c.author.name, 60) : '')), ...(news.length > SHOWS.lines || (r.more && news.length === r.intents.length) ? [link(Sx('SayMore', "More"), at('feed', '?tab=following'))] : [])] }; }
};
/** One email: { title, words, said } or null where there is nothing to say. parts: [{ key, name }], as Mench has them in their order; got: what each app gave, by the key of its part @param {{ parts: any[], got: Record<string, any>, day: string, x: any }} o */
function compose({ parts, got, day, x }) {
  const all = parts.filter(p => PARTS[p.key]).map(p => ({ p, r: got[p.key] ? PARTS[p.key](got[p.key], x) : null })).filter(o => o.r); if (!all.length) return null;
  const said = all.map(o => o.r.said).filter(Boolean);
  return { title: day + (said.length ? ': ' + said.join(', ') : ''), words: [...all.map(o => '## ' + plain(o.p.name) + '\n' + o.r.lines.map(l => '- ' + l).join('\n')), ...(x.before ? [link(Sx('SayYesterdayOnOnePage', "Yesterday on one page"), x.before)] : [])].join('\n\n'), said: said.join(', ') || all.map(o => plain(o.p.name)).join(', ') };
}

/* reads: what gives each part, by its key: (site, me) → what its app shows; menu(handle): the entries of a menu of Mench; at(site): how an address of that site is made, (app, on) → text, 'home' and '' being the site itself; today(site): the day by the site's clock; writeTo: server.js */
module.exports = ({ reads, menu, at, today, writeTo, log = () => {}, now = Date.now, wait = 25000 }) => {
  const soon = p => Promise.race([p, new Promise((_, no) => { const t = setTimeout(() => no(new Error('it took too long')), wait); if (t.unref) t.unref(); })]);
  /** What it would say now @param {any} site @param {any} me @param {number} last from when on something is new */
  async function said(site, me, last) {
    const parts = await menu('YourDaySays'), got = /** @type {Record<string, any>} */ ({}), missed = [];
    await Promise.all(parts.filter(p => PARTS[p.key] && reads[p.key]).map(async p => { try { got[p.key] = await soon(reads[p.key](site, me)); } catch (e) { missed.push(plain(p.name)); log('[loops] ' + p.key + ' of the day of member ' + me.id + ' was not read: ' + String((e && e.message) || e).slice(0, 160)); } }));
    const d = await today(site), day = new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }), to = await at(site);
    return { mail: compose({ parts, got, day, x: { at: to, before: to('daybyday', '?on=' + new Date(Date.parse(d) - DAY).toISOString().slice(0, 10)), now: now(), today: d, last, needs: await menu('TodayNeeds') } }), missed, to };
  }
  /** A run of a loop that references @YourDay: its writer is written to @param {any} site @param {any} me @param {any} loop @param {number} [before] when the run before it was, in milliseconds */
  async function loopRun(site, me, loop, before = 0) {
    const last = Math.max(now() - 7 * DAY, before || now() - DAY), r = await said(site, me, last), trouble = r.missed.length ? [Sx('SayLeftOutSinceItCouldNotBeRead2gao', "left out, since it could not be read: {}", r.missed.join(', '))] : [];
    if (!r.mail) return { found: [], trouble };
    const m = mail.report({ site: site.name, title: r.mail.title, words: r.mail.words, link: '', why: Sx('SayYouGetThisEmailBecauseYourLoopOnSendsItChang50r6', "You get this email because your {loop} #{} on {} sends it. Change its times or pause it there: {}", loop.hashtag, site.name, r.to('', loop.hashtag)) });
    const why = await writeTo(me.id, { kind: 'loops', one: 'i' + loop.intent, subject: m.subject, text: m.text.replace(/\[([^\]\n]+)\]\((https?:[^)\s]+)\)/g, '$1: $2'), html: m.html, site });
    return why === 'noaddress' || why === 'nomail' ? { found: [], trouble: [Sx('SayNoEmailWasSentYouKeepNoAddressThatTakesMail8mkc', "no email was sent: you keep no address that takes mail"), ...trouble] } : why ? { found: [], trouble } : { found: [Sx('SayEmailedYouYourDay2s33', "emailed you your day: {}", r.mail.said)], trouble };
  }
  return { said, loopRun };
};
Object.assign(module.exports, { PARTS, compose, since });
