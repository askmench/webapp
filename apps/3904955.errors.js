// @ts-check
// App 3904955 on mench.com: Mench Tests (@TestCases). What goes wrong again and again. What Mench is, in full: https://mench.com/about
'use strict';
/* An error that is only a line of the server's log is one nobody reads: one stood there every half hour for two days. So every line that says one is heard here, by its
   kind: its words without what differs from one time to the next (a number, a name, an address, what stands in quotes), so nothing private is kept either. A kind that
   comes as often within a day as @ErrorsOfAKind says fails a test, and so becomes a task (3904955.tasks.js).

   A new server comes with every change of the code, and was as deaf as the first. So each time one comes stands on Mench, until it came as often as that: a link from @ErrorsThatCame to @TestCases,
   written by the site, whose value is the kind. Every server reads those of the last day as it starts. One that stands there longer is taken back when its kind comes again, or at a start, and the history
   keeps it. The list is among the @PrivateValues: whoever may read those reads it, and nobody else. Where a loop repairs errors, each stands among its views instead, for its writer, with the entity whose
   code said it (apps/3904406.repair.js).

   What broke on a page, on somebody's phone or computer, is one more (3904955.broke.js). Its link leads from the list to the app that was open, and its value names the kind of device (@DeviceKinds) before the kind of error.

     const errors = require('./3904955.errors')();      heard from the first line of the log on
     errors.heard(…)                                    a line that says an error
     errors.came(kind, { of, app, on })                 one more of a kind that is told: of whose code, and of a page which app was open and on what kind of device, a key of the menu DeviceKinds
     await errors.keep({ q, pool, site, list, app, as, loop })      from now on they stand on Mench, those heard before it with them. as(work): the work as the app Mench Tests, which writes them.
                                                        loop: the one that repairs them, { there(): [{ kind, time, on }] of the last day, put(kind, of, on): whether it has it now }
     errors.again()                                     the kinds that came again and again within a day, each of a page with the apps it broke in and the kinds of devices (`app`, `on`) */
const path = require('path'), mench = require('../interactions'), often = require('../often'), together = require('../together'), named = require('../named'), { births } = require('./7748583'), { INCLUDE } = require('../ids');
const ERRORS = require('../numbers')({ again: 'ErrorsOfAKind', hour: 'ErrorsWrittenAnHour' }), ON = named(births('DeviceKinds')), DAY = 86400000, N = Number;
/** @typedef {{ t: number, app?: number, on?: string }} Came */
/** @param {string} text */
const kindOf = text => text.split('\n')[0].replace(/https?:\/\/\S+|\S+@\S+|[@#][\w.]+|"[^"]*"|“[^”]*”|`[^`]*`/g, '…').replace(/\b(?=\w*\d)\w+\b/g, '…').replace(/…(?:[\s,.:;()/-]*…)+/g, '…').replace(/\s+/g, ' ').trim().slice(0, 200);
/* The entity whose code says an error, by the file it is said in: the first of this repository among the lines that say where somebody is, but for those that hear it here. 0 where none is */
const ROOT = path.join(__dirname, '..') + path.sep, WHERE = /\(?([^():\s]+\.js):\d+:\d+\)?$/;
/** @param {any} stack @param {(file: string) => string | number | undefined} [whose] */
function saidBy(stack, whose = require('./6287.code').ofFile) {
  for (const l of String(stack || '').split('\n').slice(1)) { const at = (WHERE.exec(l.trim()) || [])[1] || ''; if (!at.startsWith(ROOT) || at === __filename || l.includes('console.error') || l.includes('node_modules')) continue; return N(whose(at.slice(ROOT.length).split(path.sep).join('/'))) || 0; }
  return 0;
}

const errors = ({ now = Date.now, log = console.log } = {}) => {
  const met = /** @type {Map<string, Came[]>} */ (new Map()), of = (/** @type {string} */ kind) => met.get(kind) || [], today = (/** @type {Came[]} */ at) => at.filter(x => now() - x.t < DAY);
  /** @type {{ kind: string, of: number, app: number, on: string }[]} */ const waits = []; /** @type {((x: { kind: string, of: number, app: number, on: string }) => Promise<any>) | null} */ let write = null;      // waits: heard before Mench could be written to
  const hold = (/** @type {string} */ kind, /** @type {Came[]} */ at) => { met.delete(kind); met.set(kind, at.slice(-1000)); if (met.size > 300) met.delete([...met.keys()][0]); };      // (the kinds that came last are held in memory)
  /** a line that says an error @param {any[]} said */
  function heard(...said) {
    const kind = kindOf(said.map(x => (x && x.message) || String(x)).join(' ')); if (!kind) return;
    const thrown = said.find(x => x && x.stack); came(kind, { of: today(of(kind)).length >= ERRORS.again ? 0 : saidBy(new Error().stack) || saidBy(thrown && thrown.stack) });      // (what came as often as that is written no more, and nobody asks where)
  }
  /** one more of a kind @param {string} kind @param {{ of?: number, app?: number, on?: string }} [at] */
  function came(kind, { of: whose = 0, app = 0, on = '' } = {}) {
    hold(kind, [...today(of(kind)), { t: now(), app, on }]); const x = { kind, of: whose, app, on };
    if (write) write(x).catch(e => log('[errors] one was not written: ' + e.message)); else if (waits.length < 100) waits.push(x);      // (said in the log, and not as an error: that would be heard here again)
  }
  /** the kinds that came again and again within a day, the most frequent first */
  const again = () => [...met].map(([kind, all]) => { const at = today(all), on = [...new Set(at.map(x => x.on || '').filter(Boolean))]; return { kind, times: at.length, ...(on.length ? { on, app: [...new Set(at.map(x => x.app || 0).filter(Boolean))] } : {}) }; }).filter(x => x.times >= ERRORS.again).sort((a, b) => b.times - a.times);
  /** From here on each stands on Mench: `list` the entity born @ErrorsThatCame, `app` the one born @TestCases. What came within the last day before this server is known again
   * @param {{ q: Mench.Query, pool: any, site: number, list: number, app: number, as?: (work: () => Promise<any>) => Promise<any>, loop?: { there: () => Promise<{ kind: string, time: any, on?: string }[]>, put: (kind: string, of: number, on: string) => Promise<boolean> } | null }} at @returns {Promise<number>} how many there were */
  async function keep({ q, pool, site, list, app, as = work => work(), loop = null }) {
    if (!list || !app) return 0; const may = often(() => ERRORS.hour), isOld = (/** @type {any} */ l) => now() - new Date(l.time).getTime() >= DAY;
    const there = async (/** @type {Mench.Query} */ run, /** @type {any} */ more = {}) => (await mench.links(run, { with: { c: 'id' }, entity_in: list, entity_type: INCLUDE, alone: true, ...more }, 'l.id, l.entity_out AS app, l.value, c.time', 'l.id')).map(l => { const on = ON.of(l.value); return { id: N(l.id), time: l.time, kind: on ? ON.rest(l.value) : l.value, on, app: on ? N(l.app) : 0 }; });
    const was = await there(q), old = was.filter(isOld), its = loop ? await loop.there() : []; for (const l of [...was, ...its]) if (!isOld(l)) hold(l.kind, [{ t: new Date(l.time).getTime(), app: N(/** @type {any} */ (l).app) || 0, on: l.on }, ...today(of(l.kind))]);
    if (old.length) await as(() => together(pool, run => mench.takeBack(run, site, site, old.map(l => N(l.id)))));
    write = async x => { if (of(x.kind).length > ERRORS.again || !may(site)) return;      // (as often as that, it is a task already)
      if (loop && await as(() => loop.put(x.kind, x.of, x.on))) return;
      await as(() => together(pool, async run => { const its = await there(run, { value: [x.kind, ...ON.keys().map((/** @type {string} */ k) => ON.say(k, x.kind))] }), gone = its.filter(isOld); if (gone.length) await mench.takeBack(run, site, site, gone.map(l => l.id));
        if (its.length - gone.length < ERRORS.again) await mench.write(run, site, site, INCLUDE, { entity_in: list, entity_out: (x.on && x.app) || app, value: x.on ? ON.say(x.on, x.kind) : x.kind }); })); };
    for (const x of waits.splice(0)) await write(x); return was.length - old.length + its.length;
  }
  return { heard, came, again, keep };
};
module.exports = Object.assign(errors, { kindOf, saidBy, ON });
