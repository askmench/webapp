// App 12775756 on mench.com: Day by Day (@DayByDay). A page for each day, of whoever opens it. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it, and no AI model is asked. Every interaction keeps the moment it was written, so what a day held is read from those of that day, by the clock of the site, and each line leads to what it is about:

     asked      what they asked for in the chats that build Mench (@WhatYouAsked, whose value begins with the day)
     decided    the yes and the no they said, each with its words, and the decisions they wrote down (@Decision). One they took back since stands there no more
     live       what went live on the site (@SiteUpdates, apps/6287.updates.js). For whoever may read the history of all of Mench
     loops      what each of their loops did: how often it ran, how often it did something, what it said last, and what it cost (apps/3904406.run.js)
     done       the tasks and the steps they finished
     waits      what came that day and waits for them still (At Work, apps/7887041.js)

   Which of these there are, what each is called and their order is a list on Mench (@DayShows, 12775756.menus.js). What they may no longer read is left out, whatever they did with it that day.
   `told` gives the same in short: to an AI model that is asked about a day (12775756.acts.js), and to an agent that reads it through the API. */
const mench = require('../interactions'), zones = require('../zones'), pub = require('../publish'), W = require('./3904406.tiewords'), { LISTED_INTENT: LISTED, MENTION } = require('../ids');
const MOST = require('../numbers')({ lines: 'LinesOfADay', told: 'RecordsLookedUpAtOnce' });
const N = Number, DAY = 86400000, BORN = { asked: 'WhatYouAsked', yes: 'YesOrNoYes', no: 'YesOrNoNo', done: 'Finished', decided: 'Decision', live: 'SiteUpdates' }, one = (v, most) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, most);
/** A day as somebody types one, or '' @param {any} v */
const dayOf = v => { const [d] = /^\d{4}-\d\d-\d\d/.exec(String(v || '').trim()) || ['']; return d && !isNaN(Date.parse(d)) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d ? d : ''; };
/** @param {string} day @param {number} n */
const plus = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);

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
   reads(me)           whether they may read the history of all of Mench (@MayReadHistory), and so what went live */
module.exports = ({ q, born, home, bodies, loops, work, reads, log = () => {}, now = Date.now }) => {
  const at = async () => { const ids = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h.toLowerCase()]) || 0])); };
  // what these are called, for this member: Map(id → { tag, title }), without those they may not read
  async function called(me, ids) {
    const rows = ids.length ? await mench.intents(q, { id: ids }, `p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS body`) : [], says = await bodies(rows, me), text = r => says.get(String(r.id)) || '', names = rows.length ? await pub.lookup(q, rows.map(text), []) : null;
    return new Map(rows.filter(text).map(r => [N(r.id), { tag: r.hashtag, title: W.titleOf(pub.named(text(r), names)) || '#' + r.hashtag }]));
  }
  // what they did with the lists of Mench in that time, and the decisions they wrote: the newest first
  async function did(me, k, from, to) {
    // (the numbers of interactions rise with their time, so the first that was written since says where to begin)
    const [first] = await mench.interactions(q, { time: { from: new Date(from) } }, 'c.id', 'c.time, c.id', 1), lists = [k.yes, k.no, k.done].filter(Boolean); if (!first) return { said: [], decided: [] };
    const when = { entity_creator: me.id, id: { from: Math.max(1, N(first.id) - 1000) }, time: { from: new Date(from), under: new Date(to) }, intent_in: mench.SOME, if: 'EXISTS (SELECT 1 FROM mench.active_links l WHERE l.id = c.id)' };
    return { said: lists.length ? await mench.interactions(q, { ...when, entity_type: LISTED, entity_out: lists }, 'c.entity_out AS list, c.intent_in AS id, c.value, c.time', 'c.id DESC', MOST.lines) : [],
      decided: k.decided ? await mench.interactions(q, { ...when, entity_type: MENTION, entity_in: k.decided, entity_out: mench.NONE, intent_out: mench.NONE }, 'c.intent_in AS id, c.time', 'c.id DESC', MOST.lines) : [] };
  }
  /* GET /api/daybyday?on=2027-01-01: { day, today, before, after: the next one, where it is not to come, zone, asked, decided, live, loops, done, waits }. Each a list of { tag, title, at }, of a yes or a no with `say` and `words`, and of a loop with how its runs went */
  async function page(site, me, on = '') {
    if (!me || !me.id) return { signin: true };
    const zone = (await zones.now(q)).site, today = zones.dayIn(zone, now()), want = dayOf(on), day = want && want <= today ? want : today, from = zones.startOf(day, zone), to = zones.startOf(plus(day, 1), zone), k = await at();
    const read = (what, f) => f().catch(e => { log('[day] ' + what + ' could not be read: ' + one(e && e.message, 160)); return null; }), utc = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' '), lone = { entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE };
    const [own, asked, live, ran, now$] = await Promise.all([read('what they did', () => did(me, k, from, to)),
      read('what they asked', async () => (k.asked ? mench.links(q, { ...lone, entity_in: k.asked, entity_creator: me.id, value: { like: day + '%' } }, 'l.intent_in AS id, l.value', 'l.value, l.id', MOST.lines) : [])),
      read('what went live', async () => (k.live && (await reads(me)) ? mench.links(q, { ...lone, entity_in: k.live, entity_creator: home(), value: { from: utc(from), under: utc(to) } }, 'l.intent_in AS id, l.value', 'l.value DESC, l.id DESC', MOST.lines) : [])),
      read('the loops', () => loops(me, from, to)), read('what waits', () => work(site, me))]);
    const { said = [], decided = [] } = own || {}, all = [...said, ...decided, ...(asked || []), ...(live || []), ...(ran || [])], names = await called(me, [...new Set(all.map(x => N(x.id)))]), when = v => (v ? new Date(v).getTime() : undefined);
    const lines = (list, more) => (list || []).filter(x => names.has(N(x.id))).map(x => ({ ...names.get(N(x.id)), ...more(x) })), first = new Set(), once = x => !first.has(N(x.id)) && !!first.add(N(x.id)), stamp = v => Date.parse(String(v).slice(0, 16).replace(' ', 'T') + 'Z') || undefined;
    return { ok: true, day, today, before: plus(day, -1), after: day < today ? plus(day, 1) : undefined, zone,
      asked: folded(lines(asked, x => ({ time: /^\d\d:\d\d$/.test(String(x.value).slice(11, 16)) ? String(x.value).slice(11, 16) : undefined }))),
      decided: [...lines(said.filter(x => N(x.list) !== k.done), x => ({ at: when(x.time), say: N(x.list) === k.yes ? 'yes' : 'no', words: x.value || undefined })), ...lines(decided, x => ({ at: when(x.time) }))].sort((a, b) => b.at - a.at),
      live: lines(live, x => ({ at: stamp(x.value) })), loops: lines(ran, ({ id, ...x }) => x), done: lines(said.filter(x => N(x.list) === k.done && once(x)), x => ({ at: when(x.time) })),
      waits: ((now$ && now$.waits) || []).filter(x => x.at >= from && x.at < to) };
  }
  /** A day in short, for an AI model or an agent: what each part holds, by its address, and how many more there are @param {any} site @param {any} me @param {any} on @param {string} where the address of the site */
  async function told(site, me, on, where) {
    const r = await page(site, me, on); if (!r.ok) return r; const clock = ms => (ms ? zones.timeIn(r.zone, ms) : undefined), cut = list => list.slice(0, MOST.told), x$ = { address: x => where + '/' + x.tag };
    const line = x => ({ what: x.title, at: x.time || clock(x.at), in_chats: x.chats, said: x.say, in_these_words: x.words ? one(x.words, 400) : undefined, address: x$.address(x) }), some = (key, list, f = line) => (list.length ? { [key]: cut(list).map(f), ...(list.length > MOST.told ? { [key + '_more']: list.length - MOST.told } : {}) } : {});
    return { day: r.day, time_zone: r.zone, ...some('asked', r.asked), ...some('decided', r.decided), ...some('went_live', r.live), ...some('loops', r.loops, x => ({ loop: x.title, runs: x.runs, did_something: x.did + x.part || undefined, could_not: x.not || undefined, said_last: x.said ? one(x.said, 300) : undefined, cost_usd: x.cost ? Math.round(x.cost * 100) / 100 : undefined, address: x$.address(x) })),
      ...some('finished', r.done), ...some('still_waits', r.waits.filter(x => x.intent || x.answer || x.its), x => { const y = x.its ? x.its[0] : x.intent || x.answer; return { what: y.title || '#' + y.hashtag, at: clock(x.at), address: where + '/' + y.hashtag }; }) };
  }
  return { page, told };
};
Object.assign(module.exports, { dayOf, plus, folded, BORN });
