// @ts-check
// https://mench.com/@4341 Interactions
// What an open page waits for: where it asks Mench's pulse, the question waits here until something that page shows is another.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every open page asks every few seconds whether anything was written on Mench (apps/4341.pulse.js), and where it was, reads all it shows once more. What somebody else did stood there seconds later so, and an import that has
   nothing to do with the page had it read again all day. The page of a member asks once, says what it shows, and is answered as soon as some of that is another now (page/current.js):

     v       the pulse, as the page knew it when it read what it shows
     n, l    when its member last did something (mark, apps/7950527.js), and the mark of what things are called
     shows   the addresses it is made of, each with the mark of the answer it has: [['/api/tasks', 'W/"…"'], …]. None, where it does not say what it is made of: it is answered then once anything at all was written, and no sooner than
             after as many seconds as a page waits that asks again and again
     nums    the numbers of its left menu, by the handle of their app: { tasks: 4 }, and `day`, the day they are counted on. Those that say what somebody has to do are followed (`soon`, apps/7950527.js)

   The answer is { v, n, l, anew, nums }: `anew` the addresses that answer otherwise now, `nums` whether one of the numbers is another. Both are looked at as the question comes, as soon as this server wrote something (`moved`), and every
   few seconds for what another one wrote, each at a pace of its own, until `wait` seconds went by. What an address answers is worked out once for one reader, and again only after something it is made of was written (made, memory.js).
   So what somebody does stands on every other screen that shows it within a second, and whatever else is written has no page read again.

   For a few seconds after something was written it is looked at again and again all the same: some of what an answer is made of is handed out as it was while it is made anew (`behind`, memory.js). While something is written all the
   time, it rests RESTS times as long as the last look took, and EACH times as long for every page that waits, where that is longer: so all of them together are looked at for no more than a fourth of the time. */
const BEAT = 2000, SOON = 120, SETTLES = 7000, PLAIN = 5000, LONGEST = 25, RESTS = 8, EACH = 4, MOST = 6, LONG = 1500;      // how often it is looked at where nothing was written here, how soon after something was, for how long after that again, and how long a page waits at the least that does not say what it is made of, in milliseconds (what one press writes one after another is one look); how many seconds a question waits at the most; how long it rests; how many addresses a page may name, and how long one of them may be

/** What a page says it shows, as it came in the header of its question: null where it says nothing that can be read @param {any} text */
function asked(text) {
  let a; try { a = JSON.parse(decodeURIComponent(String(text || ''))); } catch (e) { return null; } if (!a || typeof a !== 'object' || !Array.isArray(a.shows)) return null;
  const shows = a.shows.filter((/** @type {any} */ x) => Array.isArray(x) && /^\/api\/[^\s#]+$/.test(String(x[0])) && String(x[0]).length <= LONG).slice(0, MOST).map((/** @type {any[]} */ [path, tag]) => [String(path), String(tag || '')]);
  const nums = Object.fromEntries(Object.entries(a.nums && typeof a.nums === 'object' ? a.nums : {}).filter(([k, n]) => /^\/?@?[a-z0-9_]{1,80}$/i.test(k) && Number.isFinite(n)).slice(0, 40));
  return { v: String(a.v || ''), n: Number(a.n) || 0, l: String(a.l || ''), day: /^\d{4}-\d{2}-\d{2}$/.test(String(a.day)) ? String(a.day) : '', shows, nums };
}

/** @typedef {{ v: string, n: number, l: string, day: string, shows: string[][], nums: Record<string, number> }} Asked */
/**
 * @param {{ pulse: () => Promise<string>, now?: () => number, rest?: (ms: number) => Promise<any>, stopping?: () => boolean }} at pulse: what it is now; stopping: whether this server is asked to go
 */
const live = ({ pulse, now = Date.now, rest = ms => new Promise(done => { setTimeout(done, ms); }), stopping = () => false }) => {
  const waiting = new Set(); let wrote = 0, pages = 0;       // those who wait for the next thing that is written here, how often something was, and how many pages wait
  /** something was written here, and stands */
  const moved = () => { wrote++; for (const wake of [...waiting]) wake(); };
  /**
   * @param {Asked} page what it says it shows (asked)
   * @param {{ wait?: any, mark: () => number, named: () => Promise<string>, reads: (path: string) => Promise<string>, counts: (nums: Record<string, number>, day: string) => Promise<boolean>, gone?: () => boolean }} how
   *   mark, named: `n` and `l` as they are now; reads: the mark of what an address answers this reader now; counts: whether one of these numbers is another; gone: whether whoever asked has left
   */
  async function open(page, { wait = 0, mark, named, reads, counts, gone = () => false }) {
    const from = now(), most = Math.max(0, Math.min(LONGEST, Number(wait) || 0)) * 1000, out = { v: page.v, n: page.n, l: page.l, anew: /** @type {string[]} */ ([]), nums: false }, plain = !page.shows.length; let done = false;
    /* looks until there is something to say: as it begins, whenever something was written and for a while after it, and once at the end for what the clock alone changes, such as a snooze that ends */
    const watch = async (/** @type {(is: string) => Promise<boolean>} */ look, always = false) => {
      let v = '', settles = 0;
      for (;;) {
        const began = now(), had = wrote, is = await pulse(), last = now() - from >= most || stopping() || gone(); if (v && is !== v) settles = began + SETTLES; if (done) return;
        const news = is !== v || last || always || began < settles ? await look(is) : false; if (news || last) { done = true; return; } v = is;
        const least = Math.max(SOON, (now() - began) * Math.max(RESTS, EACH * pages)); if (wrote === had) { let wake = () => {}; const woken = new Promise(go => { wake = () => go(0); waiting.add(wake); }); await Promise.race([rest(Math.min(BEAT, Math.max(SOON, from + (plain && now() - from < PLAIN ? PLAIN : most) - now()))), woken]); waiting.delete(wake); }
        const left = least - (now() - began); if (left > 0) await rest(left);
      }
    };
    const shown = async (/** @type {string} */ is) => {
      const other = await Promise.all(page.shows.map(async ([path, tag]) => ((await reads(path)) === tag ? '' : path))); out.n = mark(); out.l = await named(); if (done) return false;
      out.anew = other.filter(Boolean); const news = out.anew.length > 0 || out.n !== page.n || out.l !== page.l || (plain && is !== page.v && now() - from >= PLAIN); if (!plain || news) out.v = is; return news;
    };
    pages++; try { await Promise.race([watch(shown, plain), ...(Object.keys(page.nums).length ? [watch(async () => { const is = await counts(page.nums, page.day); if (is && !done) out.nums = true; return is; })] : [])]); } finally { done = true; pages--; }      // (the other one sees that there is an answer as it looks next)
    return out;
  }
  return { open, moved, asked, waits: () => waiting.size };
};
module.exports = Object.assign(live, { asked });
