// App 3904955 on mench.com: Mench Tests, born @TestCases. Whether what is written keeps to the protocol. What Mench is, in full: https://mench.com/about
//
// What is looked at is what came last, since what is older was looked at when it came: the newest links lead somewhere, one change takes the place of another once,
// time goes on, and the database clears what nobody needs any more, which it cannot while an old question is still open.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const { pass, fail, list } = require('./3904955.says');
const { REMOVAL } = require('../ids');
const LOOKS = require('../numbers')({ newest: 'InteractionsAFindingLooksAt' }), N = Number, many = n => N(n).toLocaleString('en');
const which = rows => list(rows.map(r => String(r.id)), 5);
const RUN = {
  // a link joins what stands. Where one of its ends was taken away and the link was not, a page counts something nobody can open
  async TestLinksLeadSomewhere(x) {
    const gone = (end, table) => `(l.${end} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.${table} e WHERE e.id = l.${end}))`;
    const rows = await x.q(`SELECT l.id FROM (SELECT id, entity_in, entity_out, intent_in, intent_out FROM mench.active_links ORDER BY id DESC LIMIT $1) l WHERE ${gone('entity_in', 'active_entities')} OR ${gone('entity_out', 'active_entities')} OR ${gone('intent_in', 'active_intents')} OR ${gone('intent_out', 'active_intents')} LIMIT 200`, [LOOKS.newest]);
    return rows.length ? fail(Sx('SayOfTheNewestLinksLeadToSomethingThatIsGone5eyf', "{} of the newest {} {links} {lead} to something that is gone: {}", rows.length, many(LOOKS.newest), which(rows))) : pass(Sx('SayEachOfTheNewestLinksLeadsToWhatIsThereOnBoth1n7a', "Each of the newest {} {links} {leads} to what is there, on both ends", many(LOOKS.newest)));
  },
  // what was said anew is said anew once: two that take the place of the same one would both stand. A removal is not counted: what somebody had blanked is taken away in every version there was of it (mench.takedown), also in one that was changed or removed before
  async TestReplacedOnce(x) {
    const rows = await x.q(`SELECT c.replaces AS id, count(*) AS n, bool_or(c.replaces >= c.id) AS early FROM (SELECT id, replaces FROM mench.interactions WHERE id > (SELECT max(id) - $1 FROM mench.interactions) AND replaces IS NOT NULL AND entity_type <> $2) c GROUP BY 1 HAVING count(*) > 1 OR bool_or(c.replaces >= c.id) LIMIT 50`, [LOOKS.newest, REMOVAL]);
    return rows.length ? fail(Sx('SayAmongTheNewestInteractionsMoreThanOneTakesTh43qf', "Among the newest {} {interactions}, more than one takes the place of the same earlier one, or of a later one: {}", many(LOOKS.newest), which(rows))) : pass(Sx('SayAmongTheNewestInteractionsEachThatChangesSom2u4s', "Among the newest {} {interactions}, each that changes something takes the place of one earlier one, and of no other", many(LOOKS.newest)));
  },
  // an interaction is written at the time it says, one after the other
  async TestTimeGoesOn(x) {
    const [r] = await x.q(`SELECT count(*) FILTER (WHERE time > now() + interval '1 minute') AS ahead, count(*) FILTER (WHERE before > time + interval '1 minute') AS back, count(*) AS n FROM (SELECT time, lag(time) OVER (ORDER BY id) AS before FROM (SELECT id, time FROM mench.interactions ORDER BY id DESC LIMIT $1) c) t`, [LOOKS.newest]);
    return N(r.ahead) || N(r.back) ? fail(Sx('SayOfTheNewestInteractionsSayATimeThatHasNotCom0wfi', "Of the newest {} {interactions}, {} say a time that has not come yet, and {} an earlier one than the {interaction} before them", many(r.n), N(r.ahead), N(r.back))) : pass(Sx('SayTheNewestInteractionsFollowOneAnotherInTime1fsr', "The newest {} {interactions} follow one another in time", many(r.n)));
  },
  // what was replaced in a table stays in its file until it is cleared, and nothing is cleared while a question from before is open
  async TestDatabaseTidy(x) {
    const rows = await x.q(`SELECT relname AS name, n_live_tup AS live, n_dead_tup AS dead FROM pg_stat_user_tables WHERE schemaname = 'mench' AND n_live_tup + n_dead_tup > 100000`), [o] = await x.q(`SELECT round(extract(epoch FROM max(now() - xact_start)) / 60) AS min FROM pg_stat_activity WHERE datname = current_database() AND backend_xmin IS NOT NULL AND pid <> pg_backend_pid()`);
    const full = rows.filter(r => N(r.dead) > N(r.live) / 2), old = N(o && o.min) || 0;
    return full.length ? fail(Sx('SayMoreThanAThirdOfWhatTheseTablesHoldIsOldAndN6kfj', "More than a third of what these tables hold is old and not cleared: {}", list(full.map(r => r.name + ' (' + many(r.dead) + ' / ' + many(N(r.live) + N(r.dead)) + ')'))) + (old > 10 ? '. ' + Sx('SaySomethingHasBeenReadingForMinutesAndNothingI1l01', "Something has been reading for {} minutes, and nothing is cleared meanwhile", old) : ''))
      : pass(Sx('SayOldRowsAreClearedInTime7x4s', "Old rows are cleared in time: {}", list(rows.map(r => r.name + ' ' + Math.round(N(r.dead) * 100 / Math.max(1, N(r.live) + N(r.dead))) + ' %'))));
  }
};
module.exports = { RUN };
