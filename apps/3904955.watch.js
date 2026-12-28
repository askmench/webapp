// App 3904955 on mench.com: Test Cases (@TestCases). Who is told when one starts failing.
//
// A failure that stands in the log, on the ledger and in the menu's number alone is a failure nobody is told of. What is told, and when:
//
//   sure         a case that fails is looked at again five minutes later. One that fails both times is no hold-up
//   one email    names everything that fails for sure at that moment. While something is still failing nothing more is sent, but
//                for one thing: once, when it has grown to ten cases or more and to three times what was told
//   well again   one email, once nothing at all has failed for an hour. What comes and goes within the hour is one trouble, not
//                twelve: ten days of deploys are 35 emails so, and would be 147 told at every change
//   silence      a server too busy to look says nothing, which is how a bad day looks from outside. No look for forty minutes is
//                told as well, with the address and the sender the last good look left in memory: no question to the database is needed
//   on the ledger  what was told is said of @TestCases (@TestCasesTold, a private field: listed.js; its value the cases, its num 1, or 2
//                once it was told that it grew), voided when all is well: so a new server does not tell it again
//
// Whoever administers Mench and keeps an email address is told, whatever they set for their notifications, unless they muted @TestCases.
'use strict';
const Sx = require('../say');

const TELLS = require('../numbers')({ sure: ['MinutesBeforeAFailureIsTold', 60000], again: ['MinutesBeforeAFailureIsCheckedAgain', 60000], well: ['MinutesBeforeAllIsWell', 60000],
  many: 'FailuresThatAreToldAgain', grown: 'TimesAsManyFailures', silent: ['QuietMinutesOfTestCases', 60000] });
const MIN = 60000;

// One look, held against the looks before it. failing: [{ handle, name, says }]. s: what is known, changed in place:
//   { found: Map(handle → when it was first found failing, in a row), well: since when nothing fails, open: what was told, or null }
// → { tell: 'fails' | 'grew' | 'well' | '', cases: the ones it is about, since, again: in how many milliseconds to look again (0: when it is due) }
function judge(s, { at, failing }) {
  const found = new Map(failing.map(c => [c.handle, s.found.get(c.handle) || at])), sure = failing.filter(c => at - found.get(c.handle) >= TELLS.sure), first = sure.length ? Math.min(...sure.map(c => found.get(c.handle))) : at;
  s.found = found; s.well = failing.length ? 0 : s.well || at;
  const out = { tell: '', cases: sure, since: first, again: sure.length < failing.length ? TELLS.again : 0 };
  if (!s.open) { if (sure.length) { s.open = { since: first, count: sure.length, grew: false }; out.tell = 'fails'; } return out; }
  out.since = s.open.since;
  if (!s.open.grew && sure.length >= TELLS.many && sure.length >= TELLS.grown * s.open.count) { s.open.grew = true; out.tell = 'grew'; }
  else if (s.well && at - s.well >= TELLS.well) { out.tell = 'well'; out.until = s.well; s.open = null; }
  return out;
}

const span = ms => { const m = Math.max(1, Math.round(ms / MIN)); return m < 90 ? (m === 1 ? Sx('Say1Minute2x0t', "1 minute") : Sx('SayMinutes2lp1', "{} minutes", m)) : m < 2880 ? Sx('SayHours4y4x', "{} hours", Math.round(m / 6) / 10) : Sx('SayDays8xns', "{} days", Math.round(m / 144) / 10); };
// The email, in the words of the cases themselves. link: the address of Test Cases
function letter(what, { site, total = 0, cases = [], since, until, at, link }) {
  const n = cases.length, shown = cases.slice(0, TELLS.many), names = [...shown.map(c => '- ' + c.name + ': ' + c.says), ...(n > shown.length ? [Sx('SayAndMore9k2r', "and {} more", n - shown.length)] : [])];
  const foot = ['', Sx('SayEveryTestCaseAndWhatEachFound2cyd', "Every {test case}, and what each found: {}", link), '', Sx('SayYouGetThisBecauseYouAdministerMuteTestCasesT0otq', "You get this because you administer {}. Mute {Test Cases} there to stop these emails.", site)];
  if (what === 'silent') return { subject: Sx('SayHasNotBeenAbleToCheckItselfFor5cyr', "{} has not been able to check itself for {}", site, span(at - since)), lines: [Sx('SayThatHappensWhenTheDatabaseOrTheServerIsTooBu8y2u', "That happens when the database or the server is too busy to answer anybody, so its pages are likely slow or not answered at all."), '', Sx('SayOneMoreEmailComesWhenItCanCheckItselfAgain3tpd', "One more email comes when it can check itself again."), ...foot] };
  if (what === 'back') return { subject: Sx('SayCanCheckItselfAgain4f6r', "{} can check itself again", site), lines: [Sx('SayAllTestCasesPassItCouldNotCheckItselfFor3nf7', "All {} {test cases} pass. It could not check itself for {}.", total, span(at - since)), ...foot] };
  if (what === 'well') return { subject: Sx('SayIsWellAgain167m', "{} is well again", site), lines: [Sx('SayAllTestCasesPassAndNothingHasFailedForAnHour4t6h', "All {} {test cases} pass, and nothing has failed for an hour. The trouble lasted {}.", total, span(until - since)), ...foot] };
  return { subject: n === 1 ? Sx('Say1TestCaseIsFailing2q1y', "{}: 1 {test case} is failing", site) : Sx('SayTestCasesAreFailing2kuu', "{}: {} {test cases} are failing", site, n),
    lines: [what === 'grew' ? Sx('SayItHasGrownOfTheTestCasesFailNowAfterTheFirst1jkf', "It has grown: {} of the {} {test cases} fail now, {} after the first.", n, total, span(at - since)) : n === 1 ? Sx('Say1OfTheTestCasesFailedTwiceSomeMinutesApartIt2dsx', "1 of the {} {test cases} failed twice, some minutes apart. It began {} ago.", total, span(at - since)) : Sx('SayOfTheTestCasesFailedTwiceSomeMinutesApartItB91cy', "{} of the {} {test cases} failed twice, some minutes apart. It began {} ago.", n, total, span(at - since)),
      '', ...names, '', Sx('SayOneMoreEmailComesWhenNothingHasFailedForAnHo5sgt', "One more email comes when nothing has failed for an hour."), ...foot] };
}

/* read(): what stands told on the ledger → { since, count, grew } or null. keep(open or null): writes it, or takes it back.
   ready(): the sender with everything it needs in memory → { to: how many are told, send(subject, text) }, asked for after every look.
   soon(ms): has the cases looked at again. site, link: whose test cases these are, and where they stand. */
module.exports = ({ now = Date.now, read, keep, ready, soon = () => {}, site = 'Mench', link = '', log = () => {} }) => {
  const s = { found: new Map(), well: 0, open: null }; let known = false, sender = null, looked = now(), silent = 0, seen = '';
  async function send(what, about) {
    if (!sender || !sender.to) { log('[testcases] nobody was told that ' + what + ': no administrator keeps an email address, or none could be read yet'); return false; }
    const { subject, lines } = letter(what, { site, link, at: now(), ...about });
    try { await sender.send(subject, lines.join('\n')); log('[testcases] told by email (' + what + '): ' + subject); return true; } catch (e) { log('[testcases] the email was not sent (' + what + '): ' + String((e && e.message) || e).replace(/\S+@\S+/g, '[address]').slice(0, 200)); return false; }
  }
  // after a look. run: what the test cases came to ({ total, groups }), as apps/3904955.js gives it
  async function after(run) {
    looked = now();
    if (run.at && run.at === seen) return null;                // the look before this one, shown again: nobody looked twice
    seen = run.at || '';
    sender = await Promise.resolve().then(ready).catch(e => { log('[testcases] who to tell was not read: ' + String((e && e.message) || e).slice(0, 160)); return sender; });
    if (!known) { s.open = await read(); known = true; }
    const by = new Map(); for (const g of run.groups || []) for (const c of g.cases || []) if (!c.ok) by.set(c.handle, { handle: c.handle, name: c.name, says: c.says });
    const j = judge(s, { at: now(), failing: [...by.values()] });
    if (j.again) soon(j.again);
    if (silent && !j.tell && !by.size) await send('back', { since: silent, total: run.total });      // it was told that nobody could look: now somebody can, and nothing fails
    silent = 0;
    if (j.tell) { await send(j.tell, { ...j, total: run.total }); await keep(s.open).catch(e => log('[testcases] what was told was not kept on the ledger: ' + String((e && e.message) || e).slice(0, 160))); }
    return j;
  }
  // Once a minute, with nothing asked of the database: has nobody been able to look for too long?
  async function silence() { const t = now(); if (silent || s.open || t - looked < TELLS.silent) return false; silent = looked; return send('silent', { since: looked }); }
  return { after, silence, open: () => (s.open ? { ...s.open } : null), state: s };
};
require('../numbers').live(module.exports, { judge, letter, get SURE() { return TELLS.sure; }, get AGAIN() { return TELLS.again; }, get WELL() { return TELLS.well; }, get SILENT() { return TELLS.silent; } });
