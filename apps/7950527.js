// The number beside each entry of the left menu, and beside each tab of an app that has tabs (page/start.js, TABS).
//
// What an app's number counts is said on Mench, under @MenuNumbers. Each thing the site can count is an entity, born Count and a name, in one of two
// lists, and the apps that show its number stand under it:
//
//   @NumbersThatWait      what waits for the member: the only numbers in a phone's bottom bar
//   @NumbersOfHowMany     how many there are, or how large a share
//   @AppsWithoutANumber   the apps that have none
//
// Its name says what it counts, where the pointer rests on the number, and its description how that is worked out. So whoever places an app under another of
// them gives it another number, and whoever moves one to the other list says that it waits. How each is counted is the code's: one reader for each
// (`menuCount` in server.js), under the handle it was born with. A reader marked `share` gives a share of a hundred, which is shown in percent, and one marked `dollars` a sum in US dollars.
// One may give { n, made } in place of a number: `made` says in words what it is made of, after the number where the pointer rests.
// Every number is drawn the same quiet gray, and none is a number shown as 0: an entry with nothing new reads 0, as an empty list does. Only an entry whose
// number could not be read shows nothing. An app whose page is said on Mench (apps/7938657.js) and that stands under none of them counts what it lists. An app
// with a page that stands nowhere is named by Mench Tests (@TestMenuNumbers): an app added to the menu has its main count worked out.
//
// The page asks for the entries it drew in one request, at once after whatever it writes and as soon as Mench moves (page/menucount.js). A number
// is counted for one member, and stands until something may have changed it (due, below).
// What Mench is, in full: https://mench.com/about
'use strict';
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { INCLUDE } = require('../ids');
const Sx = require('../say');
const KEPT = require('../numbers')({ number: ['SecondsAMenuNumberIsKept', 1000] });

const LISTS = { NumbersThatWait: 'new', NumbersOfHowMany: 'total', AppsWithoutANumber: '' }, N = Number, low = h => String(h).toLowerCase();
// what a test has, which has no database, and a copy to develop on that is older than the lists: what they held on the day each line was written
const held = () => said(Object.entries(require('./7950527.test.json')).flatMap(([list, of]) => (LISTS[list] ? Object.entries(of).map(([count, x]) => ({ kind: LISTS[list], born: low(count), handle: count, name: x.name, apps: low(x.apps).split(' ') })) : [{ kind: '', apps: low(of).split(' ') }])));
/** What is said of the numbers, made of the lines of the lists: { counts: what can be counted, by the handle it was born with, of: an app → what its number counts, none: the apps without one, v: a mark that changes with any of it } */
const said = lines => { const counts = new Map(lines.filter(x => x.kind).map(x => [x.born, x])), of = new Map([...counts.values()].flatMap(c => c.apps.map(a => [a, c]))), none = new Set(lines.filter(x => !x.kind).flatMap(x => x.apps));
  return { counts, of, none, v: require('crypto').createHash('sha256').update(JSON.stringify([...of].map(([a, c]) => [a, c.kind, c.born, c.name]))).digest('hex').slice(0, 8) }; };
let lists = /\.test\.js$/.test(process.argv[1] || '') ? held() : said([]);
/** read from Mench, and again once an interaction changed any of it. What stands in two places counts where it was placed last: an app under two numbers, a number in both lists */
async function look(q) {
  return lists = await made('what the numbers of the left menu count', async () => {
    const ids = await born.idsOf(q, Object.keys(LISTS)), kinds = new Map(Object.entries(LISTS).filter(([h]) => ids[low(h)]).map(([h, kind]) => [N(ids[low(h)]), kind])), none = [...kinds.keys()].filter(id => !kinds.get(id));
    const under = async list => (list.length ? (await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `l.entity_in AS list, u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id')).map(r => ({ ...r, id: N(r.id), list: N(r.list) })) : []);
    const counts = [...new Map((await under([...kinds.keys()].filter(id => kinds.get(id)))).map(c => [c.id, c])).values()], apps = await under([...none, ...counts.map(c => c.id)]), last = new Map(apps.filter(a => !none.includes(a.list)).map(a => [a.born, a.list]));
    if (!counts.length && process.env.MENCH_DEV) return held();
    return said([...counts.map(c => ({ kind: kinds.get(c.list), born: c.born, handle: c.handle, name: c.name, apps: apps.filter(a => a.list === c.id && last.get(a.born) === c.id).map(a => a.born) })), { kind: '', apps: apps.filter(a => none.includes(a.list)).map(a => a.born) }]);
  });
}

// A pin, an entity or an intent the member put in their menu, is asked for by where it leads: "/@handle", "/hashtag". Its number is what is new under it since they last opened it, which waits as any other does, and goes as they open it
const PIN = /^\/@?[a-z0-9_]{1,80}$/;
/* How the counting goes about its work, in milliseconds: how long an answer waits for what is still being counted; for how long after a change some of what
   the numbers are read from is itself kept as it was (the conversations, what a connection brought in); and a minute. How many are counted side by side. And how
   long a number rests for each millisecond it took to count: after what the member did themselves, where an open page waits for it (`others`), and after what was
   written about them, which a connection may do a thousand times in a row */
const READY = 120, SETTLES = 6000, MINUTE = 60000, LANES = 3, OWN = 4, SOONER = 12, TOLD = 60;

/* readers: { [the handle a count was born with]: async (site, me, { day }) => number | { n, made } | null }, given by the server, which knows where each number lives; one with
   `share` gives a share of a hundred, one with `dollars` a sum in US dollars, one with `seen` changes when a message is seen, and one with `soon` says what somebody has to do, and is followed by an open page as what waits for them is. `pin` reads the one of the pin ctx.of names ("@handle", "hashtag"), and
   `said` { keys, count } the apps whose page is said on Mench (apps/7938657.js): how many each lists. pulse: what Mench's pulse is now (apps/4341.pulse.js).
   Gives { read, others, lacks, mark, wrote, saw, touched, watched }: what a member's page asks (read), and what it waits for (others), what Mench Tests asks (lacks), when they last did something or
   something was done about them (mark, which an open page hears with the pulse), and what the server tells: that they wrote something here (wrote), that they saw
   something not everyone may read (saw: a message), and whom new interactions are by or about (touched), of those it has numbers of (watched). */
module.exports = (readers, { pulse = () => '', now = () => Date.now(), ready = READY } = {}) => {
  const how = new Map(Object.entries(readers).map(([h, f]) => [low(h), f])), listed = () => (readers.said ? readers.said.keys() : []);
  const members = new Map();                                 // a member → { used, wrote, saw, touched, nums: Map(site|day|what is counted → { v, from, took, run }) }
  const beat = { v: null, at: 0 };                           // the pulse as it was last seen, and since when
  const of = id => { let m = members.get(id); if (!m) { if (members.size >= 300) for (const [who, x] of members) if (now() - x.used > MINUTE * 2) members.delete(who); members.set(id, m = { used: now(), wrote: 0, saw: 0, touched: 0, nums: new Map() }); } return m; };      // (who asks no more is forgotten)
  /* What stands behind an entry, by the key its page asks with (the handle its app was born with, or where a pin leads): { id: what is counted, once for all the
     apps that show it, kind: 'new' what waits, 'total' how many, 'share' in percent, 'dollars' in US dollars, count, seen }, or null where it has no number */
  function number(k) {
    const c = lists.of.get(k), f = c && how.get(c.born); if (f) return { id: c.born, kind: f.share ? 'share' : f.dollars ? 'dollars' : c.kind, seen: f.seen, soon: f.soon || c.kind === 'new', count: (site, me, day) => f(site, me, { day }) };
    if (PIN.test(k)) return readers.pin ? { id: k, kind: 'new', seen: true, soon: true, count: (site, me) => readers.pin(site, me, { of: k.slice(1) }) } : null;
    return listed().includes(k) ? { id: '~' + k, kind: 'total', count: (site, me) => readers.said.count(me, k) } : null;
  }

  /* From when on a number is to be counted again. `from` is when it was begun to be counted.
       at once                    the member wrote something since, here. One that takes long to count rests a little first (OWN)
       at once                    something was written since by them elsewhere, about them, or about an intent of theirs: a message, a task given to them, their
                                  own loop. One that takes long to count rests longer (TOLD)
       a few seconds later        it was counted right after such a change, when what it is read from may still have been kept as it was
       soon                       anything else was written since, where an open page waits for it and it says what waits for them or what they have to do: a guest who wrote, a task somebody else finished. It rests too (SOONER)
       after KEPT.number          the same, of any other number
       after a minute             nothing was: what changes with the clock alone, an event that is over */
  function due(m, a, x, soon = false) {
    if (x.from === undefined) return 0;
    const wrote = a.seen ? Math.max(m.wrote, m.saw) : m.wrote, last = Math.max(wrote, m.touched); let at = x.from + (x.v === null ? Math.min(MINUTE, KEPT.number) : MINUTE);      // (one that could not be read is tried again sooner)
    if (beat.at + SETTLES > x.from) at = Math.min(at, Math.max(x.from + KEPT.number, beat.at + SETTLES));
    if (soon && a.soon && beat.at > x.from) at = Math.min(at, x.from + x.took * SOONER);
    if (last + SETTLES > x.from) at = Math.min(at, wrote >= x.from ? x.from + x.took * OWN : m.touched >= x.from ? x.from + x.took * TOLD : last + SETTLES);
    return at;
  }

  // `said`: the mark of the words the page holds already, for what each number is. `whole`: whoever asks waits for every number, however long one takes (At Work). `soon`: for an open page that waits
  async function read(site, me, asked, day, { said = '', whole = false, soon = false } = {}) {
    if (!me) return { counts: {} };
    const want = [...new Set(String(asked || '').toLowerCase().split(',').map(s => s.trim()))].map(k => [k, number(k)]).filter(([, a]) => a).slice(0, 120), m = of(me.id), t = now(); m.used = t; if (pulse() !== beat.v) Object.assign(beat, { v: pulse(), at: beat.v === null ? 0 : t });
    if (m.nums.size > 400) m.nums.clear();
    const nums = new Map(want.map(([, a]) => { const key = site.id + '|' + (day || '') + '|' + a.id; let x = m.nums.get(key); if (!x) m.nums.set(key, x = { v: undefined, from: undefined, took: 0, run: null, began: 0 }); return [a.id, { a, x }]; })), each = [...nums.values()];
    // what is due is counted a few side by side, the quickest first, and whoever asks meanwhile waits for the same count
    const queue = each.filter(({ a, x }) => !x.run && due(m, a, x, soon) <= t).sort((p, q) => p.x.took - q.x.took).map(({ a, x }) => { let done; x.began = t; x.run = new Promise(r => { done = r; }); return async () => { await count(a, x); x.run = null; done(); }; });
    async function count(a, x) {
      const from = now(); let v = null; try { v = await a.count(site, me, day); } catch (e) { v = null; } const { n, made } = v && typeof v === 'object' ? v : { n: v, made: undefined };
      Object.assign(x, { from, took: now() - from, v: Number.isFinite(n) && n >= 0 ? Math.round(n) : null, made });
    }
    for (let i = 0; i < LANES; i++) (async () => { while (queue.length) await queue.shift()(); })();
    // one that takes long keeps no other waiting: it is given as it was, or not yet (`late` names it), and `again` says when to ask once more
    const all = Promise.all(each.map(({ x }) => x.run)); let late;
    if (whole) await all; else { await Promise.race([all, new Promise(r => { late = setTimeout(r, ready); })]); clearTimeout(late); }
    const late$ = want.filter(([, a]) => nums.get(a.id).x.run).map(([k]) => k), v = lists.v + listed().length + 'p', words = () => ({ '/': Sx('SayNewSinceYouLastOpenedIt', "New since you last opened it"), ...Object.fromEntries(listed().map(k => [k, Sx('SayWhatThisAppListsForYou', "What this {app} lists for you")])), ...Object.fromEntries([...lists.of].map(([k, c]) => [k, c.name])) });
    return { counts: Object.fromEntries(want.map(([k, a]) => [k, nums.get(a.id).x.v]).filter(([, v]) => v !== undefined)), made: Object.fromEntries(want.map(([k, a]) => [k, nums.get(a.id).x.made]).filter(([, m]) => m)), kinds: Object.fromEntries(want.map(([k, a]) => [k, a.kind])), ...(said === v ? {} : { said: v, means: words() }),
      late: late$.length ? late$ : undefined, mark: mark(me.id), again: Math.round(Math.max(READY * 2, Math.min(MINUTE, ...each.map(({ a, x }) => x.run ? (now() - x.began) / 2 : due(m, a, x) - now())))) };
  }
  /** whether one of these numbers is another by now than the page shows that asks: { tasks: 4 }. Of those that say what waits for its reader, or what they have to do (an open page that waits, apps/4341.live.js) @param {any} site @param {any} me @param {Record<string, number>} nums @param {string} day */
  async function others(site, me, nums, day) {
    const keys = Object.keys(nums).filter(k => (number(k) || {}).soon); if (!keys.length) return false;
    const { counts } = await read(site, me, keys.join(), day, { whole: true, soon: true }); return keys.some(k => Number.isFinite(counts[k]) && counts[k] !== nums[k]);
  }
  // what stands in the lists and this server cannot count, and of these pages the ones that say neither what their number is nor that they have none
  const lacks = pages => ({ counts: lists.counts.size, unknown: [...lists.counts.values()].filter(c => !how.has(c.born)).map(c => c.handle), silent: pages.filter(p => !number(p) && !lists.none.has(p)) });
  const mark = id => { const m = members.get(id); return m ? Math.max(m.wrote, m.saw, m.touched) : 0; };
  const wrote = me => { const m = members.get(me.id); if (m) m.wrote = now(); }, saw = me => { const m = members.get(me.id); if (m) m.saw = now(); };
  const touched = ids => { for (const [id, m] of members) if (!ids || ids.includes(id)) m.touched = now(); };
  const watched = () => [...members].filter(([, m]) => now() - m.used < MINUTE * 2).map(([id]) => id);
  return { read, others, lacks, mark, wrote, saw, touched, watched };
};
const as = how => f => Object.assign(f, how);
Object.assign(module.exports, { look, LISTS, share: as({ share: true }), dollars: as({ dollars: true }), seen: as({ seen: true }), soon: as({ soon: true }) });
