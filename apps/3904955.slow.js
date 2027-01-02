// @ts-check
// App 3904955 on mench.com: Mench Tests (@TestCases). How long an app takes to open for whoever uses it. What Mench is, in full: https://mench.com/about
'use strict';
/* How long somebody waits for an app is known in their browser alone: the server sees its own part of it, and nothing of a slow phone, a weak signal or a page that takes long to draw. So where an app took longer
   to open than @MillisecondsAnAppMayTakeToOpen says, the page of a member tells it (page/opens.js): which app, how long it took, and whether it was the first page of their visit. What kind of device it was every browser says
   with each request. It is sent without the cookie that says who is signed in, so nothing here says who it was.

     Mench holds    a link from @SlowOpenings to the app, or from @SlowFirstPages for the first page of a visit: how many milliseconds it took is its number, and its value names the kind of device (@DeviceKinds).
                    Written by the site. Those older than @DaysOfOpeningsLookedAt are taken back as a server starts, and the history keeps them
     how many       every time somebody opens an app stands on Mench already (View App, apps/3453406.js). So of an app that was opened a hundred times and was slow seven times, 93 of a hundred stood in time
     read by        Mench Tests: an app that was opened @OpeningsUntilAnAppIsJudged times, and stood in time less often in a hundred than @ShareOfOpeningsInTime says, fails a case, and so becomes a task (3904955.domains.js);
                    and by a key result of a goal, once a day (apps/9884069.numbers.js) */
const mench = require('../interactions'), born = require('../born'), often = require('../often'), { deviceOf } = require('./3904955.broke'), { ON } = require('./3904955.errors'), { INCLUDE, SEEN_APP } = require('../ids');
const N = Number, LONGEST = 60000, MAY = require('../numbers')({ ms: 'MillisecondsAnAppMayTakeToOpen', days: 'DaysOfOpeningsLookedAt', few: 'OpeningsUntilAnAppIsJudged', share: 'ShareOfOpeningsInTime', address: 'SlowPagesHeardFromOneAddressAnHour' });      // LONGEST: what took a minute was left open, and nobody waited for it
/** @typedef {{ id: number, handle: string, name: string, opened: number, late: number, first: number, share: number, half: number, on: string }} Opened      late: how many of them were slow, `first` of these as the first page of a visit; share: how many of a hundred stood in time; half: what half of the slow ones took at the most, in milliseconds; on: the kind of device most of these were on */

/** site(): the number of the site itself. app: the number of an app, by the handle it was born with, or 0. byAgent(agent): whether that is the browser of an AI agent, which makes nobody wait (apps/6287.layer.js). as(work): the work as the app Mench Tests, which writes them
    @param {{ q: Mench.Query, write: (work: (run: Mench.Query) => Promise<any>) => Promise<any>, site: () => number, app: (born: string) => Promise<any>, byAgent?: (agent: any) => Promise<boolean>, as?: (work: () => Promise<any>) => Promise<any>, now?: () => number }} at */
const openings = ({ q, write, site, app, byAgent = async () => false, as = work => work(), now = Date.now }) => {
  const hears = often(() => MAY.address, { now }), lists = async () => { const at = await born.idsOf(q, ['SlowOpenings', 'SlowFirstPages']); return { later: N(at.slowopenings) || 0, first: N(at.slowfirstpages) || 0 }; };
  /** POST /api/slow { app, ms, first, touch }: an app took long to open. It answers the same whatever becomes of it @param {any} body @param {{ from: string, agent?: any }} by */
  async function told(body, { from, agent }) {
    const ms = Math.round(N(body.ms)), k = await lists(); if (!(ms > MAY.ms) || ms > LONGEST || !k.later || !k.first || !hears(from) || await byAgent(agent)) return { ok: true };
    const id = body.app ? N(await app(String(body.app).slice(0, 60)).catch(() => 0)) || 0 : 0; if (!id) return { ok: true };
    await as(() => write(run => mench.write(run, site(), site(), INCLUDE, { entity_in: body.first === true ? k.first : k.later, entity_out: id, num: ms, value: ON.say(deviceOf(agent, body.touch === true)) }))); return { ok: true };
  }
  // the first interaction of the days that are looked at, and none from before the slow ones were told at all
  async function since(k) { const [cut] = await mench.interactions(q, { if: 'time > now() - make_interval(days => :days)', given: { days: MAY.days } }, 'id', 'time, id', 1); return Math.max(N(cut && cut.id) || 0, k.later); }
  /** How the apps opened in the last days: { days, ms, opened, late, share, apps: those somebody opened, the ones that stood in time the least often first }, or null where nothing is known of it @returns {Promise<{ days: number, ms: number, opened: number, late: number, share: number, apps: Opened[] } | null>} */
  async function how() {
    const k = await lists(); if (!k.later || !k.first) return null; const from = await since(k), of = (/** @type {number} */ all, /** @type {number} */ late) => Math.round(1000 * (1 - Math.min(late, all) / all)) / 10;
    const [opened, slow] = await Promise.all([mench.interactions(q, { entity_type: SEEN_APP, if: 'c.id >= :from', given: { from }, by: 'c.entity_in' }, 'c.entity_in AS app, count(*) AS n'), mench.links(q, { entity_in: [k.later, k.first], entity_type: INCLUDE, alone: true, if: 'l.id >= :from', given: { from } }, 'l.entity_in AS list, l.entity_out AS app, l.num AS ms, l.value', 'l.num')]);
    const by = new Map(opened.map(r => [N(r.app), N(r.n)])), named = new Map((by.size ? await mench.entities(q, { id: [...by.keys()] }, 'u.id, u.handle, u.name') : []).map((/** @type {any} */ u) => [N(u.id), u]));
    const apps = [...by].filter(([id]) => named.has(id)).map(([id, n]) => { const its = slow.filter(l => N(l.app) === id).slice(0, n), on = /** @type {Map<string, number>} */ (new Map()); for (const l of its) { const d = ON.of(l.value); on.set(d, (on.get(d) || 0) + 1); } const most = [...on].sort((a, b) => b[1] - a[1])[0];
      return { id, handle: named.get(id).handle, name: named.get(id).name || named.get(id).handle, opened: n, late: its.length, first: its.filter(l => N(l.list) === k.first).length, share: of(n, its.length), half: its.length ? N(its[Math.floor((its.length - 1) / 2)].ms) : 0, on: most ? ON.name(most[0]) : '' }; }).sort((a, b) => a.share - b.share || b.opened - a.opened);
    const all = apps.reduce((t, a) => t + a.opened, 0), late = apps.reduce((t, a) => t + a.late, 0); return all ? { days: MAY.days, ms: MAY.ms, opened: all, late, share: of(all, late), apps } : null;
  }
  /** Those that are older than the days that are looked at are taken back: as a server starts. Gives how many @returns {Promise<number>} */
  async function tidy() {
    const k = await lists(); if (!k.later || !k.first) return 0; const from = await since(k), old = await mench.links(q, { entity_in: [k.later, k.first], entity_type: INCLUDE, alone: true, if: 'l.id < :from', given: { from } }, 'l.id', 'l.id', 5000);
    if (old.length) await as(() => write(run => mench.takeBack(run, site(), site(), old.map(l => N(l.id))))); return old.length;
  }
  return { told, how, tidy };
};
/** Those of them that fall behind: opened as often as it takes to say so, and in time too seldom @param {{ apps: Opened[] } | null} all @returns {Opened[]} */
const behind = all => (all ? all.apps.filter(a => a.opened >= MAY.few && a.share < MAY.share) : []);
module.exports = Object.assign(openings, { behind, MAY });
