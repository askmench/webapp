// App 12775756 on mench.com: Day by Day (@DayByDay). A page for each day, each week and each month, of whoever opens it. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it, and no AI model is asked. Every interaction keeps the moment it was written, so what a day held is read from those of that day, by the clock of the site, and each line leads to what it is about:

     asked      what they asked for in the chats that build Mench (@WhatYouAsked, whose value begins with the day)
     decided    the yes and the no they said, each with its words, and the decisions they wrote down (@Decision). One they took back since stands there no more
     live       what went live on the site (@SiteUpdates, apps/6287.updates.js). For whoever may read the history of all of Mench
     loops      what each of their loops did: how often it ran, how often it did something, what it said last, and what it cost (apps/3904406.run.js)
     done       the tasks and the steps they finished
     waits      what came that day and waits for them still (At Work, apps/7887041.js)

   Which of these there are, what each is called and their order is a list on Mench (@DayShows, 12775756.menus.js). What they may no longer read is left out, whatever they did with it that day.
   `told` gives the same in short: to an AI model that is asked about a day (12775756.acts.js), and to an agent that reads it through the API.

   A week and a month are read the same way, from the first moment of their first day to the last of their last (@DaySpans). A week begins on the day their calendar begins one with. Of each part they hold the newest
   lines alone (@LinesOfAWeekOrMonth), with how many there were in all and how many on each day, so that a press leads to the day itself. What was counted is what they did: the words of a line are looked up for those shown */
const mench = require('../interactions'), zones = require('../zones'), pub = require('../publish'), W = require('./3904406.tiewords'), { LISTED_INTENT: LISTED, MENTION } = require('../ids');
const MOST = require('../numbers')({ lines: 'LinesOfADay', told: 'RecordsLookedUpAtOnce', short: 'LinesOfAWeekOrMonth', span: 'InteractionsReadOfAWeekOrMonth' });
const N = Number, DAY = 86400000, SPANS = ['day', 'week', 'month'], BORN = { asked: 'WhatYouAsked', yes: 'YesOrNoYes', no: 'YesOrNoNo', done: 'Finished', decided: 'Decision', live: 'SiteUpdates' }, one = (v, most) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, most);
/** A day as somebody types one, or '' @param {any} v */
const dayOf = v => { const [d] = /^\d{4}-\d\d-\d\d/.exec(String(v || '').trim()) || ['']; return d && !isNaN(Date.parse(d)) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d ? d : ''; };
/** @param {string} day @param {number} n */
const plus = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
/** The days a span holds: { from: its first day, to: the day after its last }. A week is the seven days from the weekday it begins with (0 is Sunday) @param {string} day @param {string} span @param {number} [first] */
const spanOf = (day, span, first = 0) => {
  if (span === 'month') { const [y, m] = day.split('-').map(N); return { from: day.slice(0, 8) + '01', to: new Date(Date.UTC(y, m, 1, 12)).toISOString().slice(0, 10) }; }
  if (span === 'week') { const from = plus(day, -((new Date(day + 'T12:00:00Z').getUTCDay() - (N(first) || 0) + 7) % 7)); return { from, to: plus(from, 7) }; }
  return { from: day, to: plus(day, 1) };
};

/** The same words said in several chats stand once, where they were said first, with in how many (`chats`). A title that was cut is the same as one that goes on @param {any[]} list */
const folded = list => {
  const out = [], bare = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  for (const line of list) { const words = bare(line.title), cut = line.title.endsWith('…'), had = out.find(y => y.words === words || (cut && y.words.startsWith(words)) || (y.cut && words.startsWith(y.words))); if (had) had.line.chats = (had.line.chats || 1) + 1; else out.push({ words, cut, line: { ...line } }); }
  return out.map(y => y.line);
};

/* q, born, home       asks the database; the handles things were born with; the number of the site Mench itself writes as
   bodies(rows, me)    the words of these intents as this member reads them: Map(id → words)
   loops(me, from, to) what their loops did between two moments
   work(site, me)      everything at work for them, as At Work has it
   reads(me)           whether they may read the history of all of Mench (@MayReadHistory), and so what went live
   weekStart(me)       the weekday their week begins with, 0 for Sunday (apps/44349.js) */
module.exports = ({ q, born, home, bodies, loops, work, reads, weekStart = async () => 0, log = () => {}, now = Date.now }) => {
  const at = async () => { const ids = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h.toLowerCase()]) || 0])); };
  // what these are called, for this member: Map(id → { tag, title }), without those they may not read
  async function called(me, ids) {
    const rows = ids.length ? await mench.intents(q, { id: ids }, `p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS body`) : [], says = await bodies(rows, me), text = r => says.get(String(r.id)) || '', names = rows.length ? await pub.lookup(q, rows.map(text), []) : null;
    return new Map(rows.filter(text).map(r => [N(r.id), { tag: r.hashtag, title: W.titleOf(pub.named(text(r), names)) || '#' + r.hashtag }]));
  }
  // what they did with the lists of Mench in that time, and the decisions they wrote: the newest first
  async function did(me, k, from, to, most = MOST.lines) {
    // (the numbers of interactions rise with their time, so the first that was written since says where to begin)
    const [first] = await mench.interactions(q, { time: { from: new Date(from) } }, 'c.id', 'c.time, c.id', 1), lists = [k.yes, k.no, k.done].filter(Boolean); if (!first) return { said: [], decided: [] };
    const when = { entity_creator: me.id, id: { from: Math.max(1, N(first.id) - 1000) }, time: { from: new Date(from), under: new Date(to) }, intent_in: mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = c.id)' };
    return { said: lists.length ? await mench.interactions(q, { ...when, entity_type: LISTED, entity_out: lists }, 'c.entity_out AS list, c.intent_in AS id, c.value, c.time', 'c.id DESC', most) : [],
      decided: k.decided ? await mench.interactions(q, { ...when, entity_type: MENTION, entity_in: k.decided, entity_out: mench.NONE, intent_out: mench.NONE }, 'c.intent_in AS id, c.time', 'c.id DESC', most) : [] };
  }
  /* GET /api/daybyday?on=2027-01-01&span=week: { day, today, before, after: a day of the one before and of the next, where that is not to come, zone, asked, decided, live, loops, done, waits }. Each a list of { tag, title, at }, of a yes or a no
     with `say` and `words`, and of a loop with how its runs went. Of a week and of a month besides: `span`, `from` and `to` (its first and its last day), `all` (how many there were of each part, of which the lists hold the newest),
     `days` (how many on each day of it that has come) and `most`, where a part was read no further than that */
  async function page(site, me, on = '', span = '') {
    if (!me || !me.id) return { signin: true };
    const zone = (await zones.now(q)).site, today = zones.dayIn(zone, now()), want = dayOf(on), day = want && want <= today ? want : today, wide = SPANS.includes(span) && span !== 'day' ? span : '', k = await at();
    const days = spanOf(day, wide, wide === 'week' ? await weekStart(me).catch(() => 0) : 0), from = zones.startOf(days.from, zone), to = zones.startOf(days.to, zone), most = wide ? MOST.span : MOST.lines;
    const read = (what, f) => f().catch(e => { log('[day] ' + what + ' could not be read: ' + one(e && e.message, 160)); return null; }), utc = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' '), lone = { entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE };
    const [own, asked, live, ran, now$] = await Promise.all([read('what they did', () => did(me, k, from, to, most)),
      read('what they asked', async () => (k.asked ? mench.links(q, { ...lone, entity_in: k.asked, entity_creator: me.id, value: { from: days.from, under: days.to } }, 'l.intent_in AS id, l.value', wide ? 'l.value DESC, l.id DESC' : 'l.value, l.id', most) : [])),
      read('what went live', async () => (k.live && (await reads(me)) ? mench.links(q, { ...lone, entity_in: k.live, entity_creator: home(), value: { from: utc(from), under: utc(to) } }, 'l.intent_in AS id, l.value', 'l.value DESC, l.id DESC', most) : [])),
      read('the loops', () => loops(me, from, to)), read('what waits', () => work(site, me))]);
    const { said = [], decided = [] } = own || {}, when = v => (v ? new Date(v).getTime() : undefined), stamp = v => Date.parse(String(v).slice(0, 16).replace(' ', 'T') + 'Z') || undefined, first = new Set(), once = x => !first.has(N(x.id)) && !!first.add(N(x.id));
    // each part as it was read, the newest first but for what was asked on one day: what it is of, when, and what was said with it
    const parts = { asked: (asked || []).map(x => ({ id: x.id, ...(wide ? { day: String(x.value).slice(0, 10) } : {}), time: /^\d\d:\d\d$/.test(String(x.value).slice(11, 16)) ? String(x.value).slice(11, 16) : undefined })),
      decided: [...said.filter(x => N(x.list) !== k.done).map(x => ({ id: x.id, at: when(x.time), say: N(x.list) === k.yes ? 'yes' : 'no', words: x.value || undefined })), ...decided.map(x => ({ id: x.id, at: when(x.time) }))].sort((a, b) => b.at - a.at),
      live: (live || []).map(x => ({ id: x.id, at: stamp(x.value) })), done: said.filter(x => N(x.list) === k.done && once(x)).map(x => ({ id: x.id, at: when(x.time) })).sort((a, b) => b.at - a.at) };
    const shown = list => (wide ? list.slice(0, MOST.short) : list), names = await called(me, [...new Set([...Object.values(parts).flatMap(shown), ...(ran || [])].map(x => N(x.id)))]), lines = list => shown(list).filter(x => names.has(N(x.id))).map(({ id, ...x }) => ({ ...names.get(N(id)), ...x }));
    const waits = ((now$ && now$.waits) || []).filter(x => x.at >= from && x.at < to), its = { asked: folded(lines(parts.asked)), decided: lines(parts.decided), live: lines(parts.live), loops: (ran || []).filter(x => names.has(N(x.id))).map(({ id, ...x }) => ({ ...names.get(N(id)), ...x })), done: lines(parts.done), waits };
    if (!wide) return { ok: true, day, today, before: plus(day, -1), after: day < today ? plus(day, 1) : undefined, zone, ...its };
    // how many on each day of it: a day begins where the clock of the site says so
    const each = [], starts = []; for (let d = days.from; d < days.to && d <= today; d = plus(d, 1)) { each.push({ day: d, asked: 0, decided: 0, live: 0, done: 0 }); starts.push(zones.startOf(d, zone)); }
    const dayAt = ms => { let i = -1; while (i + 1 < starts.length && starts[i + 1] <= ms) i++; return each[i]; }, count = (key, x) => { const d = x.day ? each.find(y => y.day === x.day) : x.at ? dayAt(x.at) : null; if (d) d[key]++; };
    const gone = new Set(Object.values(parts).flatMap(shown).map(x => N(x.id)).filter(id => !names.has(id))), kept = list => list.filter(x => !gone.has(N(x.id)));      // (what they may read no more is left out of the numbers too, as far as it was looked up)
    const whole = key => parts[key].length <= MOST.short;      // (all of it was looked up: what is shown is then what is counted, the same words said in several chats once)
    for (const key of Object.keys(parts)) (whole(key) ? its[key] : kept(parts[key])).forEach(x => count(key, x));
    return { ok: true, day, span: wide, from: days.from, to: plus(days.to, -1), today, before: plus(days.from, -1), after: days.to <= today ? days.to : undefined, zone, ...its,
      all: { ...Object.fromEntries(Object.keys(parts).map(key => [key, whole(key) ? its[key].length : kept(parts[key]).length])), loops: its.loops.length, waits: waits.length }, days: each, ...([said, decided, asked || [], live || []].some(l => l.length >= most) ? { most } : {}) };
  }
  /** A day, a week or a month in short, for an AI model or an agent: what each part holds, by its address, and how many more there are @param {any} site @param {any} me @param {any} on @param {string} where the address of the site @param {string} [span] */
  async function told(site, me, on, where, span = '') {
    const r = await page(site, me, on, span); if (!r.ok) return r; const clock = ms => (ms ? zones.timeIn(r.zone, ms) : undefined), cut = list => list.slice(0, MOST.told), x$ = { address: x => where + '/' + x.tag }, all = r.all || {};
    const line = x => ({ what: x.title, ...(r.span ? { on: x.day || (x.at ? zones.dayIn(r.zone, x.at) : undefined) } : {}), at: x.time || clock(x.at), in_chats: x.chats, said: x.say, in_these_words: x.words ? one(x.words, 400) : undefined, address: x$.address(x) });
    const some = (key, list, f = line, of = key) => { const n = Math.max(list.length, N(all[of]) || 0); return list.length ? { [key]: cut(list).map(f), ...(n > Math.min(list.length, MOST.told) ? { [key + '_more']: n - Math.min(list.length, MOST.told) } : {}) } : {}; };
    return { ...(r.span ? { [r.span]: r.from + ' to ' + r.to } : { day: r.day }), time_zone: r.zone, ...some('asked', r.asked), ...some('decided', r.decided), ...some('went_live', r.live, line, 'live'), ...some('loops', r.loops, x => ({ loop: x.title, runs: x.runs, did_something: x.did + x.part || undefined, could_not: x.not || undefined, said_last: x.said ? one(x.said, 300) : undefined, cost_usd: x.cost ? Math.round(x.cost * 100) / 100 : undefined, address: x$.address(x) })),
      ...some('finished', r.done, line, 'done'), ...some('still_waits', r.waits.filter(x => x.intent || x.answer || (x.its && x.its.length)), x => { const y = x.its && x.its.length ? x.its[0] : x.intent || x.answer; return { what: y.title || '#' + y.hashtag, at: clock(x.at), address: where + '/' + y.hashtag }; }, 'none'),
      ...(r.days ? { each_day: r.days.filter(d => d.asked + d.decided + d.live + d.done).map(d => ({ day: d.day, asked: d.asked || undefined, decided: d.decided || undefined, went_live: d.live || undefined, finished: d.done || undefined })) } : {}) };
  }
  return { page, told };
};
Object.assign(module.exports, { dayOf, plus, spanOf, folded, BORN, SPANS });
