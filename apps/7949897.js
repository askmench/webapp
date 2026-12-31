// @ts-check
// What is late, what ends soon and what asks to be looked at, as rules on Mench say it. What Mench is, in full: https://mench.com/about
'use strict';
/* Each rule is an intent that references @AttentionRules (apps/7949897.rules.js), with a line for each of these:

     @tasks                 what it is about: one of ABOUT, by the handle it was born with (never one that makes an intent act, such as @Loops)
     @DaysPastDue >= 1      when it holds: the measures are the entities of @AttentionMeasures
     @IsLate                what is said then: an entity of @AttentionSays

   The code measures and asks, and knows no rule:

     const warns = require('./7949897');
     warns.of('tasks').says({ past: 3 })          ['late']: what every rule about it says that holds there
     warns.of('tasks').first('late', 'past')      1: from which day past its own it is said
     warns.of('ListingChannels').from('quiet')          90: the number that rule compares with, for a sentence that names it; 0 where no rule says so
     warns.of('Conversations').when('pending')          a function that says of any measures whether a rule about it says so there, for many things asked about at once

   What is made of what they say, and kept (memory.js), asks `await warns.look()` first, and is made again once one of them says something else.
   So whoever changes the number in a rule, adds a line to one or takes one away changes what is called late, or pending (apps/3541686.own.js, 3541686.js), at once. With no rule about a thing nothing is said of it.
   Whose rules hold: the site's own and an administrator's. */
const rules = require('./7949897.rules'), born = require('../born'), { made } = require('../memory'), MENUS = require('./7748583').MENUS;
const ABOUT = ['tasks', 'InvoiceDueDate', 'Reconciliation', 'BackgroundJobs', 'ListingChannels', 'Channels', 'Licenses', 'MessagesWithPeople', 'MessagesWithGroups', 'MessagesWithAI', 'MessagesWithSpaces', 'MessagesWithApps', 'Conversations', 'GuestReviews', 'PMSEmails', 'PMSTexts', 'PMSWhatsApp'], KIND = 'AttentionRules';
const listed = (/** @type {string} */ m) => Object.entries(MENUS[m]).filter(([k]) => k !== '_');
/** @typedef {{ h: string, title: string, of: string[], when: { key: string, op: string, n: number }[], does: { key: string }[], odd: any[] }} Rule */
/** @type {{ all: Rule[] | null, ask: null | (() => Promise<Rule[]>), changed: () => void }} */
const held = { changed: () => {}, all: /\.test\.js$/.test(process.argv[1] || '') ? require('./7949897.test.json') : null, ask: null };

/** Read now, and again once one of them was written (look). `by`: whose rules hold; `changed`: told when one says something else than before @param {{ q: Mench.Query, by: () => Promise<number[]>, changed?: () => void }} x */
async function start({ q, by, changed = () => {} }) {
  held.changed = changed;
  held.ask = async () => {
    const at = await born.idsOf(q, [KIND, ...ABOUT, ...listed('AttentionMeasures').map(x => x[1]), ...listed('AttentionSays').map(x => x[1])]), of = (/** @type {string} */ h) => Number(at[h.toLowerCase()]) || 0;
    const map = (/** @type {[string, any][]} */ list) => /** @type {[number, string][]} */ (list.map(([k, h]) => [of(h), k])).filter(x => x[0]);
    const all = await rules.read(q, { of: of(KIND), when: new Map(map(listed('AttentionMeasures'))), does: new Map([...map(listed('AttentionSays')), ...map(ABOUT.map(h => ['of ' + h, h]))]), by: await by() });
    return all.map(r => ({ h: r.h, title: r.title, of: r.does.filter(d => d.key.startsWith('of ')).map(d => d.key.slice(3)), when: r.when, does: r.does.filter(d => !d.key.startsWith('of ')), odd: r.odd }));
  };
  return look();
}
/** as they stand now: asked before a page is put together (fresh, server.js), so that whatever is said on it knows them at once @returns {Promise<Rule[]>} */
async function look() {
  if (!held.ask) return held.all || []; const all = await made('the rules that say what is late', held.ask, { of: [] }); if (all === held.all) return all;
  const other = JSON.stringify(all) !== JSON.stringify(held.all); held.all = all; if (other) held.changed(); return all;
}
// the rules about a thing, as they were read last
const about = (/** @type {string} */ what) => (held.all || []).filter(r => r.of.includes(what));

/** @param {string} what the handle it was born with, one of ABOUT */
const of = what => ({
  /** @param {Record<string, number | null>} is @returns {string[]} */
  says: is => [...new Set(about(what).filter(r => rules.holds(r, is)).flatMap(r => r.does.map(d => d.key)))],
  /** the first whole number of a measure, from 0 up, at which this is said: from which day past its own a task is late. null where it never is @param {string} say @param {string} measure @param {number} [most] @returns {number | null} */
  first: (say, measure, most = 400) => { const some = about(what).filter(r => r.does.some(d => d.key === say)); for (let n = 0; some.length && n <= most; n++) if (some.some(r => rules.holds(r, { [measure]: n }))) return n; return null; },
  /** @param {string} say @returns {(is: Record<string, number | null>) => boolean} */
  when: say => { const some = about(what).filter(r => r.does.some(d => d.key === say)); return is => some.some(r => !!rules.holds(r, is)); },
  /** @param {string} say @returns {number} */
  from: say => { const r = about(what).find(x => !x.odd.length && x.does.some(d => d.key === say)); return r && r.when[0] ? r.when[0].n : 0; }
});
/** how many days past its day a thing is, by these days (YYYY-MM-DD): 0 on the day, less before it; null where it has none @param {string | null | undefined} due @param {string} today */
const past = (due, today) => { const a = Date.parse(String(due || '').slice(0, 10)), b = Date.parse(today); return isNaN(a) || isNaN(b) ? null : Math.round((b - a) / 86400000); };
/** the day before which a task that was due is late, seen from `today`: the day itself where one day past is late already; '' where no rule calls a task late @param {string} today */
const lateBefore = today => { const n = of('tasks').first('late', 'past'); return n === null ? '' : new Date(Date.parse(today) + (1 - n) * 86400000).toISOString().slice(0, 10); };
module.exports = { start, look, of, past, lateBefore, ABOUT, KIND };
