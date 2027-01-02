// App 3904406 on mench.com: Loops (@Loops). Its part that repairs errors (@ErrorRepair). What Mench is, in full: https://mench.com/about
//
// A loop that references @ErrorRepair, of somebody who may run Mench Tests, holds what goes wrong on the site and mends it at each of its runs, as its writer, with what they connected. Where its changes go, who puts them live and what
// keeps them from doing harm: apps/3904406.coding.js
//   the log   an error of the server stands among the views of the loop as it comes (@LoopViewsError), as often a day as @ErrorsOfAKind says at the most: by Mench Tests, which hears it (apps/3904955.errors.js), with the entity whose code
//             said it, and its words without what is of somebody. Such a view is no run, and takes none of the loop's times away. So does what broke on a page (apps/3904955.broke.js), after the kind of device it was on
//   what      the tests of Mench Tests that fail as the run begins, and the errors that came as often as that within a day, the most frequent first. Not one whose repair went out a moment ago (@HoursUntilARepairShows), one that waits for
//             an answer of the loop's writer, or one they said is fine
//   how       the model is told its words and what was tried before (#RepairAnError), and is shown the lines of the code they stand in. It may ask for others, @LooksAtTheCodeForAnError times. What it changes is looked at a second time,
//             and goes live once every test passes
//   the end   what it found is written under the loop, and stands on the list @ErrorRepair with the error. The view of the run says what was mended and what was not
//   or asks   what cannot be mended, or came again after as many repairs as @TimesAnErrorIsRepaired says, its writer is asked about: is it fine to leave it (apps/7756197.js)? With a yes it is taken up no more, and no test fails because of it.
//             With a no it is tried again with their words. A test that still fails after its repair is a task of whoever may run them (apps/3904955.tasks.js), as it was before there was a loop
//   the cost  a run takes at most as many US dollars as @DollarsToRepairErrors says: what the next answer would take is reckoned from what those before it took for as many words, and one that would go over is not asked for. What was
//             tried least comes first, and what is left waits for the next run. What stays the same of a question stands at its beginning, so that a model that keeps it reads it again at a fraction of the price
'use strict';
const fs = require('fs'), path = require('path'), mench = require('../interactions'), pub = require('../publish'), defaultBorn = require('../born'), rights = require('../rights');
const { MENTION, LISTED_INTENT: LISTED } = require('../ids');
const { objectIn } = require('./5699954'), { PmsError } = require('./43017'), { onList } = require('../listed'), { kindOf, ON } = require('./3904955.errors'), { placesIn, within } = require('./3904955.broke'), code = require('./6287.code');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { isRead, changesIn, mayChange, line, bare, apply, guards } = require('./3904406.coding');
const skill = require('../skills').reads({ RepairAnError: { needs: 'error, rules', may: 'test, times, since, before, decided', holds: ['"look"', '"cause"', '"says"', '"changes"', '"cannot"'] } });
const HOW = require('../numbers')({ again: 'ErrorsOfAKind', dollars: 'DollarsToRepairErrors', looks: 'LooksAtTheCodeForAnError', around: 'CharactersShownAroundAnError', shows: ['HoursUntilARepairShows', 3600000], tries: 'TimesAnErrorIsRepaired' });
const N = Number, BRANCH = 'loop/repair-', DAY = 86400000, AT_ONCE = 4, ROOT = path.join(__dirname, '..'), QUIET = 'testerrorsquiet';      // QUIET: the test that no error comes again and again. The errors themselves are taken up, and not that
// how the code says something went wrong, or what a test found
const SAID = ['console.error(', 'Sx(', 'fail(', 'Error('];
const breathe = () => new Promise(r => setImmediate(r)), texts = /'((?:[^'\\\n]|\\.)+)'|"((?:[^"\\\n]|\\.)+)"/g;

// A model's answer as it is used: { look: [{ path, find }] } where it wants to see more first, else { cause, says, changes, cannot }; null where it cannot be read
function answerOf(said) {
  const j = objectIn(said); if (!j || typeof j !== 'object') return null;
  const look = (Array.isArray(j.look) ? j.look : []).filter(x => x && typeof x === 'object').map(x => ({ path: String(x.path || ''), find: String(x.find || '').slice(0, 300) })).filter(x => x.path || x.find).slice(0, AT_ONCE);
  return look.length || Array.isArray(j.changes) || j.cannot ? { look, cause: line(j.cause), says: line(j.says), changes: changesIn(j), cannot: line(j.cannot) } : null;
}
// How much of the texts of a line of the code an error says: the letters of those pieces of them that stand in it. What is filled into a text stands in neither
const says = (words, kind) => [...words.matchAll(texts)].flatMap(m => String(m[1] || m[2]).replace(/\\(.)/g, '$1').split(/\{[^{}]*\}/)).map(t => t.trim()).filter(t => t.length > 3 && kind.includes(t)).reduce((n, t) => n + t.length, 0);
// The lines around a place in a file, no more of them than so many characters and never a part of one: [from, to]
function around(words, at, most) { let from = words.lastIndexOf('\n', Math.max(0, at - 1)) + 1, to = words.indexOf('\n', at); if (to < 0) to = words.length;
  for (let more = true; more && to - from < most;) { more = false; const up = from ? words.lastIndexOf('\n', from - 2) + 1 : from, down = to < words.length ? words.indexOf('\n', to + 1) : to, end = down < 0 ? words.length : down; if (up < from && to - up <= most) { from = up; more = true; } if (end > to && end - from <= most) { to = end; more = true; } } return [from, to]; }

/* coding: how a loop changes the code. asks: what it asks its writer, and what they said. home(): the site itself, on which the log is written. failing(): the tests that fail now, [{ handle, name, says }]
   files(), read(path), of(id): the code as it runs here, its files, the words of one, and those of an entity */
module.exports = ({ q, coding, asks, home, born = defaultBorn, can = rights.can, failing = async () => [], stopping = () => false, now = Date.now, files = () => code.all(), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), of = id => code.of(id) }) => {
  const ids = async () => { const at = await born.idsOf(q, ['ErrorRepair', 'LoopViewsError', 'TestCases', 'Loops', 'LoopPaused']), id = h => N(at[h.toLowerCase()]) || 0; return { its: id('ErrorRepair'), error: id('LoopViewsError'), tests: id('TestCases'), loops: id('Loops'), paused: id('LoopPaused') }; };
  const mayRun = id => can(id, 'MayRunTestCases').catch(() => false), names = (id, on) => `EXISTS (SELECT 1 FROM mench.active_links n WHERE n.intent_in = ${id} AND n.entity_in = ${on} AND n.entity_type = ${MENTION} AND n.entity_out IS NULL AND n.intent_out IS NULL)`;
  /** The loop that repairs what goes wrong: the oldest that references it, of somebody who may run the tests, and that nobody paused → { intent, by }, or null */
  async function loop() {
    const k = await ids(); if (!k.its || !k.error || !k.tests) return null;
    for (const r of await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.its, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `${names('p.id', k.loops)} AND NOT EXISTS (SELECT 1 FROM mench.active_links o WHERE ${onList('o', k.paused)} AND o.intent_out = p.id AND o.intent_in IS NULL)` }, 'p.id, p.entity_creator AS by', 'p.id')) if (await mayRun(N(r.by))) return { intent: N(r.id), by: N(r.by) };
    return null;
  }
  // the errors that stand with the loop since a moment: Map(kind → { kind, of, at: when it came, on: of a page on what kind of device each time, most: the most of them within a day })
  async function logged(intent, k, since) {
    const out = new Map(); for (const r of await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: k.error, intent_out: intent, 'c.time': { over: new Date(since) } }, 'l.entity_in AS of, l.value, c.time', 'l.id')) {
      const on = ON.of(r.value), kind = on ? ON.rest(r.value) : r.value, x = out.get(kind) || out.set(kind, { kind, of: 0, at: [], on: [], most: 0 }).get(kind), t = new Date(r.time).getTime(); x.of = N(r.of) || x.of; x.at.push(t); x.on.push(on); x.most = Math.max(x.most, x.at.filter(a => t - a < DAY).length); }
    return out;
  }
  // what was done about each already, the oldest first: [{ kind, of, time, did: what was written of it }]
  const handled = async (intent, k) => (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: k.its, intent_in: intent }, 'l.entity_in AS of, l.value, l.intent_out AS did, c.time', 'l.id')).map(r => ({ kind: String(r.value || ''), of: N(r.of) || 0, did: N(r.did) || 0, time: new Date(r.time).getTime() }));
  // what its writer was asked about one, and said
  const about = (said, kind) => said.filter(x => x.text.replace(/\u2060/g, '').includes(kind));

  /* ---------- the log ---------- */
  /** What goes wrong stands with the loop, where there is one (apps/3904955.errors.js, keep) */
  const log = {
    async there() { const l = await loop(); return l ? [...(await logged(l.intent, await ids(), now() - DAY)).values()].flatMap(x => x.at.map((time, i) => ({ kind: x.kind, time: new Date(time), on: x.on[i] }))) : []; },
    async put(kind, of, on = '') { const l = await loop(), k = await ids(); if (!l) return false; await mench.write(q, home(), k.tests, LISTED, { entity_in: of || null, entity_out: k.error, intent_out: l.intent, num: Math.floor(now() / 60000), value: on ? ON.say(on, kind) : kind }); return true; }
  };
  /** Of these kinds of errors those that the loop's writer did not say are fine @param {{ kind: string, times: number }[]} list */
  async function notFine(list) { const l = list.length ? await loop() : null, yes = l ? await asks.asked({ id: l.by }, { of: l.intent, say: 'yes' }) : []; return list.filter(e => !about(yes, e.kind).length); }
  /** Whether a test that fails is a task by now: there is no such loop, the test fails still though the loop took it up, or the loop has not run for more than a day @param {string} handle */
  async function gaveUp(handle) {
    const l = await loop(); if (!l) return true; const k = await ids(), [u] = await mench.entities(q, { named: [handle] }, `u.id, ${born.BORN('u')} AS born`); if (!u) return true; if (u.born === QUIET) return false;
    const did = (await handled(l.intent, k)).filter(h => h.of === N(u.id)).pop(), [ran] = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, intent_out: l.intent, entity_creator: k.loops }, 'c.time', 'l.id DESC', 1);
    return did ? now() - did.time > HOW.shows : !ran || now() - new Date(ran.time).getTime() > DAY * 1.25;
  }

  /* ---------- a run ---------- */
  // What is to be mended now → [{ kind, of, before: what was done about it, decided: what its writer said, test: its name, says: what it found }] or, of an error, { most: how often it came within a day, since }
  async function todo(me, intent, k) {
    const [did, said, errors, tests] = await Promise.all([handled(intent, k), asks.under(me, intent), logged(intent, k, now() - DAY * 1.5), failing()]), at = new Map((tests.length ? await mench.entities(q, { named: tests.map(t => t.handle) }, `u.id, u.handle, ${born.BORN('u')} AS born`) : []).map(u => [u.handle.toLowerCase(), u])), out = [];
    for (const t of tests) {
      const u = at.get(t.handle.toLowerCase()), kind = kindOf(t.name), before = u ? did.filter(h => h.of === N(u.id) && h.kind === kind) : [], last = before[before.length - 1];
      if (u && u.born !== QUIET && before.length < HOW.tries && !(last && now() - last.time < HOW.shows)) out.push({ kind, of: N(u.id), born: u.born, test: t.name, says: t.says, before, decided: [] });
    }
    for (const e of [...errors.values()].sort((a, b) => b.most - a.most)) {
      const before = did.filter(h => h.kind === e.kind), last = before[before.length - 1], decided = about(said, e.kind);
      if (e.most >= HOW.again && !(last && e.at[e.at.length - 1] - last.time < HOW.shows) && decided.every(x => x.say === 'no')) out.push({ kind: e.kind, of: e.of, on: [...new Set(e.on.filter(Boolean))].map(k => ON.name(k)), most: e.most, since: new Date(e.at[0]).toISOString().slice(0, 16).replace('T', ' ') + ' UTC', before, decided });
    }
    return out.sort((a, b) => a.before.length - b.before.length);
  }
  // Where something broke on a page, as its kind says itself: the line each of its functions begins with → [{ path, find }]
  const brokeIn = kind => placesIn(kind).filter(p => files().includes(p.file) && isRead(p.file)).map(({ name, file }) => ({ path: file, find: read(file).split('\n').find((l, i, all) => l.includes(name) && within(all, i + 1) === name) || name })).filter(p => read(p.path).includes(p.find));
  // Where the words of an error stand in the code as it runs here: the lines whose texts say the most of it, in the files of whoever said it, and where none of these does in every file; of a test, the test itself first → [{ path, find: the line }]
  async function placesOf(e) {
    const on = (e.on || []).length ? brokeIn(e.kind) : []; if (on.length) return on;
    const kind = (e.says ? kindOf(e.says) + ' ' : '') + e.kind, hits = [], own = e.test ? [] : of(e.of), out = [];
    const look = async list => { for (const f of list.filter(isRead)) { for (const l of read(f).split('\n')) { const n = e.born && l.toLowerCase().includes('async ' + e.born + '(') ? 1e6 : SAID.some(x => l.includes(x)) ? says(l, kind) : 0; if (n > 7) hits.push({ path: f, find: l, n }); } await breathe(); } };
    await look(own); if (!hits.some(h => h.n > 15)) await look(files().filter(f => !own.includes(f)));
    for (const h of hits.sort((a, b) => b.n - a.n)) if (out.length < 3 && out.filter(x => x.path === h.path).length < 2) out.push(h); return out;
  }
  // Whether the run may take what answers to questions of so many characters would take more, by the most it paid for one until now. `spent`: { cost: what it took, rate: the most for one character, one: the most for one of them }
  const may = (spent, ...sizes) => spent.cost + sizes.reduce((n, s) => n + s, 0) * spent.rate <= HOW.dollars;
  // One of them, asked of the model → what it did to it, { says, mended, asked }. `held`: path → the words of a file as they stand after what was mended before. What the model took is added to `spent`
  async function mend(at, w, me, loop, k, e, held, rules, spent) {
    const shown = [], took = []; let by = null, lacks = '';
    const words = async p => { if (!held.has(p)) { const f = (isRead(p) || p === 'tray.js') && w.tree.files.get(p), v = f ? await w.client.blob(w.full, f.sha) : null; if (v === null) return null; held.set(p, v); } return held.get(p); };
    // some more lines: of a file, around these words; where no file is named, of whichever holds them. Whether there were any that it had not seen
    const show = async ({ path: p, find }) => { let any = false; for (const f of p ? [p] : files().filter(f => isRead(f) && read(f).includes(find)).slice(0, 2)) {
      const v = isRead(f) ? await words(f) : null, i = v === null ? -1 : find ? v.indexOf(find) : 0; if (i < 0) continue; const [from, to] = around(v, i, HOW.around); if (!shown.some(s => s.path === f && s.from <= from && s.to >= to)) { shown.push({ path: f, from, to }); any = true; } } return any; };
    const think = async (system, text) => { const r = await w.think(system, text), cost = N(r.cost) || 0; by = r.by; took.push(r.lines || []); spent.cost += cost; spent.rate = Math.max(spent.rate, cost / (system.length + text.length)); return r.text; }, tooMuch = () => Sx('SayARunTakesUSDollarsAtTheMostAndThisWouldTakeM9eis', "a run takes {} US dollars at the most, and this would take more", HOW.dollars), unread = () => new pub.Say(Sx('SayTheAnswerCouldNotBeRead3und', "the answer could not be read"));
    for (const p of await placesOf(e)) await show(p);
    const was = e.before.length ? await mench.intents(q, { id: e.before.map(b => b.did).filter(Boolean) }, 'id, body', 'id') : [], before = was.map(p => '- ' + line(String(p.body || '').split('\n').filter(l => !/^\W{0,2}@/.test(l)).join(' '), 500)).join('\n');
    const system = skill('RepairAnError', { error: e.test || e.kind + ((e.on || []).length ? ' (' + Sx('SayOnAPageOn5nb8', "on a page, on {}", e.on.join(', ')) + ')' : ''), test: e.says, times: e.most, since: e.since, before, decided: e.decided.filter(x => x.words).map(x => '- ' + x.words).join('\n'), rules });
    let a = null; for (let looks = HOW.looks; ; looks--) {
      const lines = shown.map(s => 'FILE ' + s.path + '\n' + held.get(s.path).slice(s.from, s.to)), size = system.length + lines.join('').length, more = may(spent, size, size + AT_ONCE * HOW.around, size) ? looks : 0;      // (one more look is offered where the answer after it, and the second look at that, can be paid for too)
      if (!may(spent, size)) { a = { look: [], changes: [], cause: '', says: '', cannot: tooMuch() }; break; }
      a = answerOf(await think(system, [...(lines.length ? lines : [Sx('SayNoLineOfTheCodeSaysTheseWords7qak', "No line of the code says these words.")]), lacks, more ? Sx('SayYouMayAskToSeeMoreOfTheCodeTimesAtTheMost7ifi', "You may ask to see more of the code, {} times at the most.", more) : Sx('SayThisIsAllYouAreShownAnswerNow4w9r', "This is all you are shown: answer now.")].filter(Boolean).join('\n\n')));
      if (!a) throw unread(); if (!a.look.length || !more) break; const not = []; for (const x of a.look) if (!(await show(x))) not.push([x.path, x.find].filter(Boolean).join(': ')); lacks = not.length ? Sx('SayNothingMoreIsThereToBeSeenOf5zyj', "Nothing more is there to be seen of: {}", not.join('; ')) : '';
    }
    const changes = a.changes.filter(c => mayChange(c, shown.map(s => s.path), w.tree.files)), paths = [...new Set(changes.map(c => c.path))]; let why = changes.length ? '' : a.cannot || Sx('SayItsCauseWasNotFound00r5', "its cause was not found"), done = null;
    if (changes.length) {
      for (const p of paths) await words(p); done = apply(held, changes); if (done.why) why = done.why;
      else if (paths.some(p => isRead(p) && guards(held.get(p)) !== guards(done.next.get(p)))) why = Sx('SayItsRepairWouldTouchWhoMaySeeOrDoSomethingWhi247k', "its repair would touch who may see or do something, which is a person's to change: {}", bare(a.says));
      else if (!may(spent, system.length)) why = tooMuch();
      else { const wrong = await w.twice(paths.join(', '), a.says, changes, held, async (system, text, look) => { if (!look(await think(system, text))) throw unread(); }); if (wrong.length) why = Sx('SayASecondLookFoundItsRepairWrong1iqy', "a second look found its repair wrong: {}", wrong[0]); }
      if (!why) { await w.commit(a.says || a.cause, changes, by); for (const p of paths) held.set(p, done.next.get(p)); }
    }
    const made = await w.note(why ? Sx('SayNotMended1q3a', "Not mended: {}", e.test || e.kind) : Sx('SayMended8b97', "Mended: {}", a.says || a.cause), [a.cause && Sx('SayWhyItWentWrong1y5v', "Why it went wrong: {}", a.cause), Sx('SayWhatWentWrong2g4t', "What went wrong: {}", e.test || e.kind), why || Sx('SayFilesItChanged5gpr', "Files it changed: {}", paths.join(', '))].filter(Boolean).join('\n'), by, took);
    await mench.write(q, at.id, me.id, LISTED, { entity_in: e.of || null, entity_out: k.its, intent_in: loop.intent, intent_out: made ? N(made.id) : null, value: e.kind });
    return { mended: !why, says: bare(why || a.says || a.cause), asked: why && !e.test ? await ask(at, me, loop, by.id, e, a.cause || why, made && made.hashtag) : '' };
  }
  // Is it fine to leave it? Why it goes wrong first, in words for somebody who does not read code, and below what the server said
  const ask = (at, me, loop, by, e, why, under) => asks.put(at, me, { by, of: loop.intent, under: under || loop.hashtag, title: Sx('SayIsItFineToLeaveThisAsItIs6c4s', "Is it fine to leave this as it is: {}?", bare(line(why, 150))), like: had => about([had], e.kind).length > 0,
    text: ((e.on || []).length ? Sx('SayItBreaksOnAPageUpToTimesADayOn7089', "It breaks on a page, up to {} times a day, on {}: {}", e.most, e.on.join(', '), e.kind) : Sx('SayTheServerSaysUpToTimesADay4zkt', "The server says, up to {} times a day: {}", e.most, e.kind)) + '\n' + Sx('SayYesItIsLeftAndNothingFailsBecauseOfItAnyMore6jbt', "Yes: it is left, and nothing fails because of it any more. No: it is tried again the next night, with what you add.") });

  /** One run of the loop, as its writer `me`, for the minute `since` → { found, trouble } */
  async function loopRun(at, me, loop, since = now()) {
    if (!(await mayRun(me.id))) throw new pub.Say(Sx('SayOnlyWhoeverMayRunMenchTestsHasErrorsRepaired6pa3', "only whoever may run {Mench Tests} has errors repaired"));
    const k = await ids(), list = await todo(me, loop.intent, k), found = [], trouble = [], spent = { cost: 0, rate: 0, one: 0 }, called = e => bare(line(e.test || e.kind, 160));
    // what came again after as many repairs as it gets is asked about, and no model is
    const over = list.filter(e => !e.test && e.before.length >= HOW.tries && !e.decided.length); for (const e of over) if (await ask(at, me, loop, k.loops, e, Sx('SayItCameAgainAfterRepairs83z1', "it came again after {} repairs", e.before.length))) found.push(Sx('SayAsksYouInAtWorkWhetherItIsFineToLeave8gk6', "asks you in {At Work} whether it is fine to leave “{}”", called(e)));
    const some = list.filter(e => !over.includes(e)); if (!some.length) return { found, trouble };
    const w = await coding.work(at, me, loop, { branch: BRANCH, about: k.its, since }); if (w.stop) return { found: [...found, w.stop], trouble }; found.push(...w.found);
    const rules = (await w.rules()).split('\n').filter(l => /^#+ /.test(l)).join('\n'), held = new Map(); let n = 0;      // (the rules by their titles, each of which says what it asks for)
    for (const e of some) {
      if (stopping() || spent.cost + spent.one > HOW.dollars || (n && !spent.cost)) break; const was = spent.cost; n++;      // (as much as the costliest took has to be left; of a model whose price nobody knows, one is enough)
      try { const r = await mend(at, w, me, loop, k, e, held, rules, spent); (r.mended || r.asked ? found : trouble).push(r.mended ? Sx('SayMends72ho', "mends “{}”: {}", called(e), r.says) : Sx('SayDidNotMend4xv7', "did not mend “{}”: {}", called(e), r.says) + (r.asked ? '. ' + Sx('SayAtWorkAsksWhetherThatIsFine7tbt', "{At Work} asks whether that is fine") : '')); }
      catch (x) { const said = x instanceof pub.Say || x instanceof PmsError; if (!said) console.error('[loops] #' + loop.hashtag + ' did not mend an error: ' + String(x && x.message).slice(0, 200)); trouble.push(Sx('SayWasNotLookedAt5q9p', "“{}” was not looked at: {}", called(e), said ? x.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time"))); }
      spent.one = Math.max(spent.one, spent.cost - was);
    }
    const live = await w.request(n => Sx('SayRepairsOfErrors1kaj', "{} repairs of errors", n)), left = some.length - n; if (live) found.push(live);
    if (left) (found.length || !trouble.length ? found : trouble).push(left === 1 ? Sx('Say1MoreWaitsForTheNextRun3f37', "1 more waits for the next run") : Sx('SayMoreWaitForTheNextRun3emh', "{} more wait for the next run", left));
    return { found, trouble };
  }
  return { loopRun, loop, log, notFine, gaveUp };
};
Object.assign(module.exports, { answerOf, says, around, BRANCH });
