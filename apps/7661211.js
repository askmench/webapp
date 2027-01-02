// The widgets of the left menu: what each shows. What Mench is, in full: https://mench.com/about
'use strict';
/* A widget is a few lines of something, under the entries of the left menu. Which there are is said on Mench, by what stands under @LeftMenuWidgets: an entity, as anything is placed under a list, and an intent
   by a line of its words that references @LeftMenuWidgets, written by whoever may change any intent (`placed`). Which of them somebody has, and in what order, their menu says (apps/3904759.js). What each shows:

     nine that the code reads     by the handle each was born with (READS), and those their own app draws, which stand under @WidgetsTheirAppDraws. The title of one leads to the app that stands under it, or to itself where it is an app
     a space                      its open tasks, and those of the spaces under it. Its title leads to them in Tasks
     an app without code          what its page lists (apps/7938657.js)
     an app with code             the same as the one of the nine whose title leads to it, and else the list that is read where @AppWidgetReads says: an address of the API ("inbox/waiting"). The lines are its `rows`, or what @AppWidgetLists calls them
                                  ("loops"). It is asked for as its reader, and told how many lines are wanted (`n`). The page of any other is drawn by its own code, and is no list this can read: the Left Menu Editor says so (`able`)
     anything else                the list its own page opens on: of somebody what they wrote, of a list what stands under it, of an intent what answers it and what it leads to

   So a new one needs no code: place a project, a person, a list, an app or an intent there, and turn it on in the Left Menu Editor. The latest come first, as on the page they are from, and each line is read as its
   reader may read it: a widget shows nobody more than that page does. One with nothing to show is not drawn.

   How many lines it shows is the number on the link that places it there ("10"); where that says none, @LinesOfAWidget. Its title begins with how many there are in all. */
const mench = require('../interactions'), born = require('../born'), pub = require('../publish'), spaces = require('../spaces'), menus = require('./3904759');
const { made } = require('../memory'), { INCLUDE, MENTION } = require('../ids'), { UNDER } = require('../listorder');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const SAID = require('../numbers')({ lines: 'LinesOfAWidget', ahead: 'DaysAheadOfUpcomingEvents', days: 'DaysOfACalendarAtOnce', views: 'InteractionsWeighedForTrending' });
const UPDATE = require('../named')({ changed: 'ChangedByAnUpdate' });      // (apps/6287.updates.js)
const N = Number, DAY = 86400000;
const DRAWN = 'WidgetsTheirAppDraws';                        // the list of those their own app draws (apps/5992479.page.js, page/menufoot.js, apps/3895642.page.js): of these the server says only that they are there, and how they are called
const few = n => Math.min(50, Math.max(1, Math.round(N(n)) || 1));      // (from one line to fifty, whatever its link says: a slip of the hand makes no menu without an end)
const linesOr = n => few(n || SAID.lines);
/** One line of a list, as a page has it: an intent by its title, an entity by its name and its picture, and what an app says of something itself ({ line: 1, title, sub, count, day or at: when, and where it leads: `chat`, a conversation, or `opens`
    and `h`, a window of the app }). Null for one the reader is not shown the words of */
const lineOf = x => !x || x.locked || x.closed ? null : x.line ? x : x.title && x.tag ? { href: '/' + x.tag, title: x.title } : x.hashtag ? { href: '/' + x.hashtag, title: x.title || '#' + x.hashtag } : x.handle ? { href: '/@' + x.handle, title: x.name || x.handle, cover: x.cover || '', handle: x.handle } : null;
/** some work, three at a time, in its order: a menu asks for several widgets at once, and leaves the database to others too */
async function inTurn(all, work) { const out = [], todo = all.map((x, i) => [x, i]), next = async () => { for (let t; (t = todo.shift());) out[t[1]] = await work(t[0]); }; await Promise.all([next(), next(), next()]); return out; }

/* What the server hands over: `widgetsOf`: the widgets a member has on a site (apps/3904759.js); `lists`: { entity, intent }: a page, asked for the names of its lists alone (COUNTS) or for one of them; `said`: the apps without code;
   `placeOf`: the address of an app, by the handle it was born with, and '' for what has no page of its own; `apps`: { says: of one with code, the address @AppWidgetReads says and how the list in its answer is called, read: what an address of the API answers a member }; the rest is how each of the nine is read */
module.exports = ({ q, T, LIMITS, OPEN, GRANTED, READABLE, TITLE, COUNTS, opensAny, widgetsOf, lists, said, apps, placeOf, tasks, calendar, zones, spent, log = m => console.error(m) }) => {
  // how many lines one shows, by the handle it was born with, for the page that draws it itself; and what its link says of one that is asked for here
  const linesOf = w => linesOr(w && w.lines), lines = async b => linesOf((await menus.widgets(q)).find(w => w.born === b));
  // the app the title of each leads to: what stands under it. { a widget's number: the handle that app was born with }
  const leads = () => made('what the titles of the widgets lead to', async () => { const all = (await menus.widgets(q)).filter(w => READS[w.born]), out = new Map();
    for (const r of all.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: all.map(w => w.id), entity_type: INCLUDE, alone: true }, `l.entity_in AS at, ${born.BORN('u')} AS born`, UNDER('l')) : []) if (!out.has(N(r.at))) out.set(N(r.at), r.born); return out; });

  /* ---------- the ones the code reads ----------
     Each: (site, me, { lines, href: where its title leads, tasks: the member's own, read once for all of them }) → { rows: [{ href, title, sub, cover, count, done }], total: how many there are in all, where it counts something } */
  // The intents open to everyone that the most members viewed among the latest interactions of Mench, as many as a widget can show at the most. They take long to weigh, so they are handed out as they were while they are weighed anew
  const viewed = () => made('the intents the most members viewed lately', async () => {
    const rows = await q(`WITH v AS (SELECT l.intent_in, l.entity_in FROM mench.active_links l WHERE l.id > (SELECT max(id) FROM mench.active_links) - $3::bigint AND l.entity_type = ANY($1::bigint[]) AND l.intent_in IS NOT NULL AND l.entity_in IS NOT NULL AND l.entity_out IS NULL),
        t AS (SELECT intent_in, count(DISTINCT entity_in)::int AS n FROM v GROUP BY 1 ORDER BY 2 DESC, 1 DESC LIMIT ${few(Infinity) * 5})
      SELECT p.hashtag, ${TITLE('p.body')} AS title, t.n FROM t JOIN mench.active_intents p ON p.id = t.intent_in WHERE p.body IS NOT NULL AND ${OPEN.replace('$L', '$2')} ORDER BY t.n DESC, p.id DESC LIMIT ${few(Infinity)}`, [[T.seen, T.start, T.cont], LIMITS, Math.round(SAID.views)]);
    await pub.titled(q, rows); return rows.map(r => ({ ...lineOf(r), count: r.n }));
  }, { behind: true });
  const READS = {
    trendingposts: async (site, me, { lines }) => ({ rows: (await viewed()).slice(0, lines) }),
    recentlyviewed: async (site, me, { lines }) => ({ rows: (await pub.titled(q, await q(`SELECT p.hashtag, ${pub.TITLE_PLAIN('p.body')} AS title FROM (SELECT l.intent_in, max(l.id) AS last FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL GROUP BY 1 ORDER BY 2 DESC LIMIT ${lines * 5}) v
      JOIN mench.active_intents p ON p.id = v.intent_in WHERE p.body IS NOT NULL AND ${READABLE(me)} ORDER BY v.last DESC LIMIT ${lines}`, [me.id, T.seen]))).map(lineOf) }),
    recentlysaved: async (site, me, { lines }) => { const rows = await q(`SELECT p.hashtag, ${TITLE('p.body', me)} AS title, count(*) OVER ()::int AS total FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in
      WHERE l.entity_type = $3 AND l.entity_in = $1 AND l.entity_out IS NULL AND p.body IS NOT NULL AND (${OPEN.replace('$L', '$2')} OR p.entity_creator = $1 OR $4 OR ${GRANTED('p', '$1', me.id)}) ORDER BY l.id DESC LIMIT ${lines}`, [me.id, LIMITS, T.save, opensAny(me)]); await pub.titled(q, rows);
      return { total: rows.length ? rows[0].total : 0, rows: rows.map(lineOf) }; },
    // the member's open tasks that have a due date, the soonest first
    mytasksdue: async (site, me, { lines, tasks: mine }) => { const due = (await mine()).filter(t => t.due && !t.done && !t.asks).sort((a, b) => String(a.due).localeCompare(String(b.due))); return { total: due.length, rows: due.slice(0, lines).map(taskLine) }; },
    // the member's upcoming events as the Calendar has them (apps/44349.js): every date not over yet on an intent that bears on them in the days ahead, the soonest first. An intent that says its @EventDate is one of them
    upcomingevents: async (site, me, { lines }) => { const today = await zones.today(q, N(site.id)), to = new Date(Date.parse(today) + Math.min(SAID.days, few$(SAID.ahead)) * DAY).toISOString().slice(0, 10), r = await calendar.range(site, me, today, to, 'upcoming', today);
      const next = ((r && r.items) || []).filter(x => x.kind === 'date' && x.intent && x.date >= today).sort((x, y) => (x.date + ' ' + x.time).localeCompare(y.date + ' ' + y.time));
      return { total: next.length, rows: next.slice(0, lines).map(x => ({ ...lineOf({ hashtag: x.intent.hashtag, title: x.intent.title }), sub: x.date + (x.time ? ' ' + x.time : '') + (x.until ? ' – ' + x.until : '') + (x.field && x.field.name ? ' · ' + x.field.name : '') })) }; },
    // what the answers this member's keys paid for cost today and this month, by the site's clock
    aispend: async (site, me, { href }) => { const zone = (await zones.now(q)).of(N(site.id)), today = zones.dayIn(zone), day = new Date(zones.startOf(today, zone)), month = new Date(zones.startOf(today.slice(0, 8) + '01', zone));
      const [d, m] = await Promise.all([spent(me, { from: day.toISOString() }), spent(me, { from: month.toISOString() })]);
      const money = r => ((r && r.currencies) || []).map(c => ((c.currency && c.currency.name) || c.name || '') + ' ' + (Math.round((r.total.cost[c.cost] || 0) * 100) / 100).toFixed(2)).join(', ') || '0.00';
      const line = (title, r) => ({ href, title, sub: Sx('SayAnswers0bff', "{} answers", ((r && r.total && r.total.answers) || 0).toLocaleString()), count: money(r) });
      return { rows: [line(Sx('SayToday', "Today"), d), line(Sx('SayThisMonth', "This month"), m)] }; } };
  const few$ = n => Math.max(1, Math.round(N(n)) || 1), taskLine = t => ({ ...lineOf(t), sub: t.due ? String(t.due).slice(0, 10) : undefined });

  /* ---------- any other ---------- */
  async function ofSpace(p, t, me, { lines, tasks: mine }) {
    const its = new Set([t.id, ...spaces.under(p, t.id, true)].map(id => p.byId.get(id).handle.toLowerCase())), open = (await mine()).filter(x => x.space && its.has(x.space.handle.toLowerCase()) && !x.done && !x.archived);
    return { total: open.length, rows: open.slice(0, lines).map(taskLine) };
  }
  // the list a page opens on, as the page has it: the first of its lists with something in it
  async function ofPage(kind, name, site, me, { lines }) {
    const page = await lists[kind](site, name, me, COUNTS), tab = page && page.first && page.tabs.find(t => t.key === page.first); if (!tab || tab.count === 0) return { rows: [] };
    const got = await lists[kind](site, name, me, tab.key, '', '', { alone: true }), l = (got && got.list) || got || {}, all = [...(l.intents || []), ...(l.rows || [])].map(lineOf).filter(Boolean);
    return { total: tab.count || 0, rows: all.filter((x, i) => all.findIndex(y => y.href === x.href) === i).slice(0, lines) };
  }
  // the list an app with code has for its widget, where Mench says one
  async function ofApp(says, site, me, { lines }) {
    const [path, name] = says, got = await apps.read(path, site, me, lines), all = got && Array.isArray(got[name]) ? got[name] : [];
    return { total: N(got && got.total) || 0, rows: all.map(lineOf).filter(Boolean).slice(0, lines) };
  }
  // Where the title of one leads, and what reads its lines: null for an app whose page is no list this can read
  async function other(w) {
    if (READS[w.born]) { const to = (await leads()).get(w.id); return { href: to ? await placeOf(to) : '', read: READS[w.born] }; }
    if (w.intent) return { href: '/' + w.handle, read: (site, me, at) => ofPage('intent', w.handle, site, me, at) };
    const p = await spaces.now(), t = p.byId.get(w.id); if (t) return { href: (await placeOf('tasks')) + '/@' + w.handle, read: (site, me, at) => ofSpace(p, t, me, at) };
    const href = await placeOf(w.born); if (!href) return { href: '/@' + w.handle, read: (site, me, at) => ofPage('entity', w.handle, site, me, at) };
    if (said.has(w.born)) return { href, read: (site, me, at) => said.latest(me, w.born, at.lines) };
    const to = await leads(), twin = (await menus.widgets(q)).find(x => READS[x.born] && to.get(x.id) === w.born), says = apps.says(w.born); return twin ? { href, read: READS[twin.born] } : says ? { href, read: (site, me, at) => ofApp(says, site, me, at) } : null;
  }
  /** Whether there is anything a widget of this can show @param {any} w one of apps/3904759.js @returns {Promise<boolean>} */
  // which those are, as Mench lists them. A Mench that does not hold the list yet, and a test, have what it held on the day it was made (apps/7661211.test.json)
  const drawnNow = () => made('the widgets their own app draws', async () => {
    try { const id = N(await born.idOf(q, DRAWN)); if (id) return new Set((await mench.links(q, { with: { u: 'entity_out' }, entity_in: id, entity_type: INCLUDE, alone: true }, `${born.BORN('u')} AS born`)).map(r => String(r.born).toLowerCase())); } catch (e) { /* no such list here */ }
    return new Set(require('./7661211.test.json')[DRAWN]);
  });
  const able = async w => (await drawnNow()).has(w.born) || !!(await other(w));

  /** What the page is sent: { ok, widgets: [{ key, name, one: its name where it counts a single one, cover, on, lines: how many it shows, href: where its title leads, rows, total }] }, each in its place. Only what is on is read */
  async function of(site, me) {
    if (!me || me.viaKey) return { ok: true, widgets: [] };
    const all = await widgetsOf(site, me), theirs = await drawnNow(); let had = null; const mine = () => (had = had || Promise.resolve(tasks.list(site, me)).then(r => (r && r.tasks) || []));
    const out = await inTurn(all, async w => {
      const drawn = theirs.has(w.born), known = drawn || !!READS[w.born], is = { key: known ? w.born : w.key.toLowerCase(), name: w.name, one: known ? w.one : undefined, cover: w.cover, on: w.on, lines: linesOf(w) }; if (!w.on || drawn) return is;
      try { const x = await other(w); if (!x) return { ...is, rows: [] }; const href = x.href || undefined, got = await x.read(site, me, { lines: linesOf(w), href, tasks: mine }); return { ...is, href, rows: got.rows, total: got.total || undefined }; }
      catch (e) { log('[widgets] ' + is.key + ': ' + (e && e.message)); return { ...is, rows: [] }; }
    });
    return { ok: true, widgets: out };
  }
  return { of, lines, able };
};
module.exports.READS = ['trendingposts', 'recentlyviewed', 'recentlysaved', 'mytasksdue', 'upcomingevents', 'aispend'];
Object.assign(module.exports, { linesOr });
/* The intents that are widgets, as whoever chooses among them (`eyes`) and whoever has the menu (`me`) may both read them. `hands`: whose intents the site works by. An update of the site names the list too, as
   what it changed, and is no widget */
module.exports.placed = ({ q, READABLE, TITLE, hands, cover }) => async (me, eyes = me) => {
  const list = N(await born.idOf(q, 'LeftMenuWidgets').catch(() => 0)); if (!list) return [];
  return mench.links(q, { with: { p: 'intent_in' }, entity_in: list, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, given: { hands: await hands() },
    if: `l.entity_creator = ANY(:hands::bigint[]) AND NOT ${UPDATE.at("coalesce(l.value, '')", 'changed')} AND ${READABLE(me)}` + (eyes === me ? '' : ' AND ' + READABLE(eyes)) }, `p.id, p.hashtag, ${TITLE('p.body', eyes)} AS title, l.value, ${cover}`, 'l.id');
};
