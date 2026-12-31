// @ts-check
// App 7687070 on mench.com: Payroll (@Payroll). The skill a payroll is made by: how often people are paid, and by which day. What Mench is, in full: https://mench.com/about
'use strict';
/* How the people of a project are paid is a skill of that project. It says so in words, for people and for AI models, and by what it references for this app:

     @Skills  @Payroll              a skill, and for this app
     @PayrollSemimonthly            how often: one of the entities under @PayrollFrequency
     @PayrollPayDays 22, 7          by when. Twice a month: the day of the month the first half is paid by, and the day of the next month the second half is. Once a month: the day of the next month. By
                                    the week: how many days after its last one
     @PayrollStartsOn 2026-01-05    by the week: a day on which one begins
     ;@SuperhostManagement          whose skill it is

   It holds for the projects it is kept to and for every project under them, so one skill makes the payrolls of two countries. The nearest one counts, and of two as near the newest; and it counts where
   whoever ran that project wrote it last. Where no skill says it, people are paid twice a month, by the days of @PaydaysTwiceAMonth. */
const mench = require('../interactions'), spaces = require('../spaces'), { MENTION, INCLUDES_ANY: KEPT } = require('../ids');
const N = Number, FREQS = [['weekly', 'PayrollWeekly'], ['biweekly', 'PayrollBiweekly'], ['semimonthly', 'PayrollSemimonthly'], ['monthly', 'PayrollMonthly']], DAYS = require('../numbers').choices('PayrollFrequency');      // DAYS: how many days a period has, the number of its link; one with none goes by the calendar

/* ---------- days ---------- */
/** @param {number} n */ const pad = n => String(n).padStart(2, '0');
/** @param {number} y @param {number} m @param {number} d */
const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
/** @param {string} s */ const parts = s => String(s).split('-').map(N);
/** @param {any} s */ const isDay = s => /^\d{4}-\d\d-\d\d$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T00:00:00Z'));
/** @param {string} s @param {number} k */ const addDays = (s, k) => { const [y, m, d] = parts(s); return ymd(y, m, d + k); };
/** @param {number} y @param {number} m */ const lastOf = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** @param {string} s */ const dayNum = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);

/* ---------- periods ---------- */
/** @typedef {{ freq: string, pay: number[], anchor?: string }} Rule   how often, by which days, and by the week a day one begins on */
/** @typedef {{ start: string, end: string, pay: string }} Period */
const PAYDAYS = require('../numbers')({ weekly: 'DaysToAWeeklyPayday', biweekly: 'DaysToABiweeklyPayday', semimonthly: 'PaydaysTwiceAMonth', monthly: 'PaydayOnceAMonth' });
/** when a period is paid where nothing says so @param {string} freq @returns {number[]} */
const usual = freq => [].concat(freq in PAYDAYS ? PAYDAYS[freq] : PAYDAYS.weekly);
/** @param {string} freq @param {any} value */
function payDaysOf(freq, value) {
  const got = String(value || '').split(/[^0-9]+/).filter(Boolean).map(N).filter(n => n >= 0 && n <= 60);
  return usual(freq).map((d, i) => got[i] !== undefined ? got[i] : d);
}
/** The period a day falls in, with the day it is paid by @param {Rule} set @param {string} day @returns {Period} */
function periodOf(set, day) {
  const [y, m, d] = parts(day), pay = set.pay || usual(set.freq);
  if (set.freq === 'semimonthly') {
    if (d <= 15) return { start: ymd(y, m, 1), end: ymd(y, m, 15), pay: ymd(y, m, Math.min(pay[0], lastOf(y, m))) };
    return { start: ymd(y, m, 16), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[1], lastOf(y, m + 1))) };
  }
  if (set.freq === 'monthly') return { start: ymd(y, m, 1), end: ymd(y, m, lastOf(y, m)), pay: ymd(y, m + 1, Math.min(pay[0], lastOf(y, m + 1))) };
  const len = DAYS.of((FREQS.find(f => f[0] === set.freq) || FREQS[1])[1]) || 14, anchor = isDay(set.anchor) ? String(set.anchor) : '2026-01-05';      // a Monday, unless the skill says
  const k = Math.floor((dayNum(day) - dayNum(anchor)) / len), start = addDays(anchor, k * len), end = addDays(start, len - 1);
  return { start, end, pay: addDays(end, pay[0]) };
}
/** @param {Rule} set @param {Period} p */ const nextOf = (set, p) => periodOf(set, addDays(p.end, 1));
/** @param {Rule} set @param {Period} p */ const beforeOf = (set, p) => periodOf(set, addDays(p.start, -1));
/** Every period from the one `from` falls in to the one `to` does, the newest first @param {Rule} set @param {string} from @param {string} to @param {number} most */
function allOf(set, from, to, most = 600) { const out = []; for (let p = periodOf(set, to); p.end >= from && out.length < most; p = beforeOf(set, p)) out.push(p); return out; }

/* ---------- the skill ---------- */
/** `ids()`: the entities of this app, by the handles they were born with; `pub`: a title as it reads (publish.js)
    @param {{ q: Mench.Query, ids: () => Promise<Record<string, number>>, pub: any }} x */
const reads = ({ q, ids, pub }) => {
  /** every skill that says how people are paid, the newest first: [{ id, version, by, hashtag, title, spaces, freq, pay, anchor }] */
  async function all() {
    const k = await ids(), choices = FREQS.map(f => k[f[1]]).filter(Boolean); if (!k.Skill || !choices.length) return [];
    const rows = await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: `p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = ANY(:choices::bigint[]) AND a.entity_type = ${MENTION} AND a.intent_in IS NOT NULL AND a.entity_out IS NULL AND a.intent_out IS NULL)
      AND EXISTS (SELECT 1 FROM mench.active_links b WHERE b.intent_in = p.id AND b.entity_in = :skill AND b.entity_out IS NULL AND b.intent_out IS NULL)`, given: { choices, skill: k.Skill } }, `p.id, p.version, p.hashtag, c.entity_creator AS hand, ${pub.TITLE_PLAIN('p.body')} AS title`, 'p.id DESC');
    if (!rows.length) return []; await pub.titled(q, rows);
    const says = new Map(rows.map(r => [N(r.id), { id: N(r.id), version: N(r.version), by: N(r.hand), hashtag: r.hashtag, title: r.title || '#' + r.hashtag, spaces: /** @type {number[]} */ ([]), freq: '', pay: /** @type {number[]} */ ([]), days: '', anchor: '' }]));
    for (const l of await mench.links(q, { intent_in: [...says.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_type AS type, l.entity_in, l.value', 'l.id')) {
      const s = says.get(N(l.intent_in)), u = N(l.entity_in), at = FREQS.find(f => k[f[1]] === u); if (!s) continue;
      if (at) s.freq = at[0]; else if (u === k.PayrollPayDays) s.days = l.value || ''; else if (u === k.PayrollStartsOn) s.anchor = isDay(l.value) ? l.value : ''; else if (N(l.type) === KEPT) s.spaces.push(u); }
    for (const s of says.values()) s.pay = payDaysOf(s.freq, s.days);
    return [...says.values()];
  }
  /** What holds for a project: { freq, pay, anchor, skill } , `skill` the one that says it, { hashtag, title, at: the project it stands at }, or null where none does. Its words are for whoever opens that project. `list`: every such skill, where it was read already
      @param {number} pid @param {any[]} [list] */
  async function of(pid, list) {
    const p = await spaces.now(), every = list || await all();
    for (const at of [N(pid), ...spaces.above(p, pid)]) for (const s of every) if (s.spaces.includes(at) && (await spaces.ran(at))(s.by, s.version)) { return { freq: s.freq, pay: s.pay, anchor: s.anchor, skill: { hashtag: s.hashtag, title: s.title, at } }; }
    return { freq: 'semimonthly', pay: usual('semimonthly'), anchor: '', skill: null };
  }
  return { all, of };
};
module.exports = Object.assign(reads, { FREQS, periodOf, nextOf, beforeOf, allOf, payDaysOf, usual, isDay, addDays, parts });
