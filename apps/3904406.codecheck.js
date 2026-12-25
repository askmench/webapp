// App 3904406 on mench.com: Loops (@Loops). The run of the daily code check (@CodeCheck). What Mench is, in full: https://mench.com/about
//
// This server does not check its own code. An AI that can read the code and push to it does that once a day, and leaves a
// report on a branch of the repository that nothing deploys from. A run of a loop that references @CodeCheck reads that report
// and logs what is new in it: the changes made, each with its commit, what was left for the loop's writer to decide, and
// whether the check ran at all. Where the report is read from is the value on the loop's reference to @CodeCheck, so the address
// is the ledger's and not this file's. Nothing is asked of an AI here, and nothing is written to the repository.
'use strict';
const born = require('../born'), outbound = require('../outbound');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger

const STALE = 30 * 3600000, BACK = 14 * 86400000, MOST = 10, BYTES = 1 << 20;
const clean = (t, n) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n);
const when = r => Date.parse(r && r.at) || 0;

// What one run of the loop logs. data: the report, { runs: [{ at, result: 'changed' | 'nothing' | 'failed', changes: [{ commit,
// says }], left: [words], why }] }. before: the words of the loop's earlier views, so that nothing is logged twice.
// → { found, trouble }, as every built-in action of a loop says what it did (apps/3904406.js, outcome)
function news(data, before = '', now = Date.now()) {
  const runs = (data && Array.isArray(data.runs) ? data.runs : []).filter(r => when(r)).sort((a, b) => when(b) - when(a)), last = runs[0];
  if (!last) return { found: [], trouble: [Sx('SayTheCodeCheckHasNotReportedYet3jq3', "the code check has not reported yet")] };
  const changes = new Set(), left = new Set(), trouble = [];
  // a check that did not run, or did not finish, is never read as nothing new
  if (now - when(last) > STALE) trouble.push(Sx('SayTheCodeCheckHasNotReportedSince1b9j', "the code check has not reported since {}", new Date(when(last)).toISOString().slice(0, 10)));
  else if (last.result === 'failed') trouble.push(Sx('SayTheLastCodeCheckDidNotFinish2lu0', "the last code check did not finish: {}", clean(last.why, 300) || Sx('SayNoReasonWasGiven8e1f', "no reason was given")));
  for (const r of runs.filter(r => now - when(r) <= BACK)) {
    for (const c of Array.isArray(r.changes) ? r.changes : []) { const says = clean(c && c.says, 300), commit = clean(c && c.commit, 12); if (says && !before.includes(commit || says)) changes.add(commit ? says + ' (' + commit + ')' : says); }
    for (const t of Array.isArray(r.left) ? r.left : []) { const words = clean(t, 300); if (words && !before.includes(words)) left.add(words); }
  }
  const some = set => [...set].slice(0, MOST).join('; ');
  if (left.size) trouble.push(Sx('SayLeftForYouToDecide35sd', "left for you to decide: {}", some(left)));
  return { found: changes.size ? [Sx('SayChangedTheCode134h', "changed the code: {}", some(changes))] : [], trouble };
}

/** @param {{ q: Function, ask?: Function, idOf?: (handle: string) => Promise<number> }} deps */
module.exports = ({ q, ask = outbound.call, idOf = handle => born.idOf(q, handle) }) => ({
  // what a run of the loop `loop` ({ intent }) that references @CodeCheck logs
  async loopRun(loop, now = Date.now()) {
    const none = why => ({ found: [], trouble: [why] }), check = Number(await idOf('CodeCheck'));
    const [ref] = await q(`SELECT value FROM mench.links WHERE intent_in = $1 AND entity_in = $2 AND entity_out IS NULL AND intent_out IS NULL ORDER BY id LIMIT 1`, [loop.intent, check]);
    const address = clean(ref && ref.value, 300).split(' ')[0];
    if (!address) return none(Sx('SayTheCodeCheckHasNoAddressToReadItsReportFrom3df6', "the code check has no address to read its report from"));
    const got = await ask(address, { ms: 20000, most: BYTES });      // https and a public host only (outbound.js)
    if (got.status !== 200 || !got.data) return none(Sx('SayTheReportOfTheCodeCheckCouldNotBeRead1si2', "the report of the code check could not be read ({})", got.status || Sx('SayNoAnswer6mnp', "no answer")));
    const type = Number(await idOf('LoopRun').catch(() => 0));
    const views = type ? await q(`SELECT value FROM mench.links WHERE intent_out = $1 AND type = $2 ORDER BY id DESC LIMIT 60`, [loop.intent, type]) : [];
    return news(got.data, views.map(v => v.value || '').join('\n'), now);
  }
});
module.exports.news = news;
