// @ts-check
// Time ranges (Shervin, 9 December 2026): "over what time", as a list on the ledger.
//
// AI Usage adds its numbers up over a range of time the member picks: today, yesterday, the last 7 days, the last 30
// days (where it opens), all time, or any two dates. The choices are not written in the page: they are the users the
// ledger places under @TimeRange, in its order, each named and pictured there, written once as @Shervin. What a choice
// means is the value of the link that places it:
//
//     today            since midnight
//     yesterday        the day before today, whole
//     last 7           today and the six days before it (any number of days)
//     all              everything
//     custom           two dates, chosen by whoever is looking
//     ..., default     where a page opens when nothing was chosen (on one of them)
//
// So another choice ("Last 90 days": last 90) is a user placed under @TimeRange with that value, and a page offers it
// with no change to the code. A day is the member's own day: the page works out where it begins and ends by their
// clock, and asks the server for that stretch of time.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown

const LIST = { handle: 'TimeRange', name: 'Time Range', cover: 'far fa-calendar-range',
  bio: 'The stretches of time a page offers to add its numbers up over, in order. What each means is the value of the link that places it here: today, yesterday, last 7 (any number of days), all, custom; the one marked default is where a page opens.' };
const OPTIONS = [                                            // [handle, name, cover, what it is, what its link says]
  ['RangeToday', 'Today', 'far fa-calendar-day', 'Since midnight, by the clock of whoever is looking.', 'today'],
  ['RangeYesterday', 'Yesterday', 'far fa-calendar-minus', 'The whole of the day before today.', 'yesterday'],
  ['RangeLast7Days', 'Last 7 days', 'far fa-calendar-week', 'Today and the six days before it.', 'last 7'],
  ['RangeLast30Days', 'Last 30 days', 'far fa-calendar-days', 'Today and the twenty-nine days before it.', 'last 30, default'],
  ['RangeAllTime', 'All time', 'far fa-infinity', 'Everything the ledger holds.', 'all'],
  ['RangeCustom', 'Custom range', 'far fa-calendar-pen', 'Any two dates, chosen by whoever is looking.', 'custom']];
// What the ledger is asked to hold, in the shape registry.model() takes
const SPEC = { users: [{ ...LIST, under: [['Interface']] }, ...OPTIONS.map(([handle, name, cover, bio]) => ({ handle, name, cover, bio }))],
  place: OPTIONS.map(([handle, , , , says], i) => [LIST.handle, handle, i + 1, says]) };

// What a link's value says: { kind: 'today' | 'yesterday' | 'last' | 'all' | 'custom', days, first }. Null when it says none of these.
function says(value) {
  const parts = String(value || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean), first = parts.includes('default'), what = parts.find(p => p !== 'default') || '';
  const last = /^last (\d{1,4})$/.exec(what);
  if (last && Number(last[1]) >= 1 && Number(last[1]) <= 3660) return { kind: 'last', days: Number(last[1]), first };
  return ['today', 'yesterday', 'all', 'custom'].includes(what) ? { kind: what, days: 0, first } : null;
}
const MOST_DAYS = 3660, ZONE = /^[A-Za-z][A-Za-z0-9_+-]{0,31}(\/[A-Za-z0-9_+-]{1,31}){0,2}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
const zones = new Map();                                     // a time zone's name → whether the database knows it
async function zoneOf(q, tz) {
  const name = ZONE.test(String(tz || '')) ? String(tz) : 'UTC';
  if (!zones.has(name)) { if (zones.size > 600) zones.clear(); zones.set(name, (await q(`SELECT 1 FROM pg_timezone_names WHERE name = $1`, [name])).length > 0); }
  return zones.get(name) ? name : 'UTC';
}
// The stretch of time a page asks for, worked out by the member's own clock: { ok, options, range: { handle, kind,
// from, to, since, until, tz } }. `asked` is what the page sent: { range: the handle of a choice, or nothing for the
// one the ledger marks as where a page opens; from, to: two days (2026-11-01), for a custom range, the last day
// included; tz: the name of the member's time zone }. `from` and `to` are instants, null where the stretch has no end
// on that side; `since` and `until` are its first and last day as the member's calendar has them. A range that cannot
// be read is refused, never taken for "everything".
async function resolve(q, born, asked = {}) {
  const options = await list(q, born), tz = await zoneOf(q, asked.tz);
  const custom = asked.from || asked.to, want = String(asked.range || '').replace(/^@/, '').toLowerCase();
  if (custom && !(DAY.test(String(asked.from || '')) && DAY.test(String(asked.to || '')) && asked.from <= asked.to)) return { ok: false, options, error: Sx('SayARangeIsTwoDatesTheFirstNotAfterTheSecond3mga', "A range is two dates, the first not after the second") };
  const chosen = custom ? options.find(o => o.kind === 'custom') || { handle: '', kind: 'custom', days: 0 }
    : want ? options.find(o => o.handle.toLowerCase() === want) : options.find(o => o.first) || options.find(o => o.kind === 'last') || options[0] || { handle: '', kind: 'all', days: 0 };
  if (!chosen) return { ok: false, options, error: Sx('SayThatIsNotOneOfTheRangesOfTime', "That is not one of the ranges of time") };
  if (chosen.kind === 'custom' && !custom) return { ok: false, options, error: Sx('SayChooseTheTwoDatesOfTheRange', "Choose the two dates of the range") };
  let r;
  try {
    [r] = await q(`WITH t AS (SELECT date_trunc('day', now() AT TIME ZONE $1) AS d0)
      SELECT (d0 AT TIME ZONE $1) AS today, ((d0 - interval '1 day') AT TIME ZONE $1) AS yesterday, ((d0 - make_interval(days => $2::int)) AT TIME ZONE $1) AS back,
        (($3::date)::timestamp AT TIME ZONE $1) AS cfrom, ((($4::date) + 1)::timestamp AT TIME ZONE $1) AS cto,
        to_char(d0, 'YYYY-MM-DD') AS d_today, to_char(d0 - interval '1 day', 'YYYY-MM-DD') AS d_yesterday, to_char(d0 - make_interval(days => $2::int), 'YYYY-MM-DD') AS d_back FROM t`,
      [tz, chosen.kind === 'last' ? chosen.days - 1 : 0, custom ? asked.from : null, custom ? asked.to : null]);
  } catch (e) { return { ok: false, options, error: Sx('SayARangeIsTwoDatesTheFirstNotAfterTheSecond3mga', "A range is two dates, the first not after the second") }; }      // a day the calendar does not have (2026-02-30)
  const range = chosen.kind === 'today' ? { from: r.today, to: null, since: r.d_today, until: r.d_today }
    : chosen.kind === 'yesterday' ? { from: r.yesterday, to: r.today, since: r.d_yesterday, until: r.d_yesterday }
    : chosen.kind === 'last' ? { from: r.back, to: null, since: r.d_back, until: r.d_today }
    : chosen.kind === 'custom' ? { from: r.cfrom, to: r.cto, since: asked.from, until: asked.to }
    : { from: null, to: null, since: '', until: '' };
  if (range.from && range.to && range.to - range.from > MOST_DAYS * 86400000) return { ok: false, options, error: Sx('SayThatIsALongerStretchThanAPageAddsUpTenYearsA8u65', "That is a longer stretch than a page adds up: ten years at most") };
  return { ok: true, options, range: { handle: chosen.handle, kind: chosen.kind, ...range, tz } };
}
// The choices as the ledger lists them: [{ handle, name, cover, about, kind, days, first }], in its order. One whose
// link says nothing this code reads is left out.
async function list(q, born) {
  const id = await born.idOf(q, LIST.handle).catch(() => 0);
  if (!id) return [];
  const rows = await q(`SELECT u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.type = 4230 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY ${ledgerOrder.UNDER('l')}`, [id]);
  return rows.map(r => { const s = says(r.value); return s ? { handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about, ...s } : null; }).filter(Boolean);
}

module.exports = { LIST, OPTIONS, SPEC, says, list, resolve, zoneOf, MOST_DAYS };
