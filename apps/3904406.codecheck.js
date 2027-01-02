// App 3904406 on mench.com: Loops (@Loops). Its part that works on the code (@CodeCheck). What Mench is, in full: https://mench.com/about
//
// A loop that references @CodeCheck does this at each run, as its writer, with what its writer connected. Where its changes go, who puts them live and what keeps them from doing harm: apps/3904406.coding.js
//   what      it takes the parts of the code nobody has read yet, and asks an AI model about each, with the writer's own key, to move onto Mench what the code holds itself and to make the code
//             smaller. The model is told Mench's rules as Mench has them (#BuildMenchByTheseRules) and the skill #CheckAPartOfTheCode. Which parts were read stands on Mench: each answer is on the
//             list @CodeCheck, with the file and what the part's words add up to. Once every file was read, it goes on with the parts that changed since, the longest unread first, and with
//             no more of them at a time than a loop reads that says no number
//   the log   each part is written up by the model as a reply to the loop, with what the question took. The view of the run says which parts were read, what was changed and where, what was asked
//             and what was left out; a view of its own says what went live
//   asks      what the rules do not settle and only the loop's writer can, the model asks: a question with a Yes and a No under what it wrote of that part (apps/7756197.js), which waits in their At Work.
//             Each part after is read with what they said. A yes has the part it was asked of read again first, and the change made, by the same way as any other; nothing is asked twice
// What the loop says: `@CodeCheck`, and on the same line how many parts a run reads (@PartsOfTheCodeReadInARun where it says none, @PartsOfTheCodeReadAtTheMost at the most). It names the
// repository, or the GitHub connection where that reaches one repository, with Read and write. It may name an AI model; else the writer's default one answers.
'use strict';
const mench = require('../interactions'), pub = require('../publish'), defaultBorn = require('../born');
const { LISTED_INTENT: LISTED } = require('../ids');
const { objectIn } = require('./5699954');
const { PmsError } = require('./43017');
const Sx = require('../say');
const { isRead, sum, cut, changesIn, mayChange, line, bare, apply, guards } = require('./3904406.coding');
const skill = require('../skills').reads({ CheckAPartOfTheCode: { needs: 'path, part, parts, rules, decided', holds: ['"says"', '"changes"', '"found"', '"asks"'] } });

const READS = require('../numbers')({ usual: 'PartsOfTheCodeReadInARun', most: 'PartsOfTheCodeReadAtTheMost', once: 'PartsOfTheCodeReadAtOnce', told: 'DecisionsToldOfTheCode', big: ['LargestFileOfCodeInMB', 1000000] });
const N = Number, BRANCH = 'loop/code-';

// The code in the order it is read. `files`: path → { sha, size }
const codeOf = files => [...files].filter(([path, f]) => isRead(path) && f.size <= READS.big).sort((a, b) => (a[0] < b[0] ? -1 : 1));
// A model's answer as it is used, { says, changes, found, asks: [{ title, text }] }, or null where it cannot be read. It asks one thing of a part at the most
function answerOf(said) {
  const j = objectIn(said); if (!j || !Array.isArray(j.changes)) return null;
  return { says: line(j.says), changes: changesIn(j), found: (Array.isArray(j.found) ? j.found : []).map(x => line(x)).filter(Boolean).slice(0, 8),
    asks: (Array.isArray(j.asks) ? j.asks : []).filter(a => a && typeof a === 'object').map(a => ({ title: line(a.question, 200), text: line(a.means) })).filter(a => a.title).slice(0, 1) };
}
// What a part is written up as, under the loop
const writeUp = a => [a.says || Sx('SayNothingToChangeHere5czy', "Nothing to change here."),
  ...a.found.map(x => Sx('SayStillHeldInTheCode1yrd', "Still held in the code: {}", x)),
  a.changes.length ? Sx('SayFilesItWouldChange8ax1', "Files it would change: {}", [...new Set(a.changes.map(c => c.path))].join(', ')) : ''].filter(Boolean).join('\n');

/* coding: how a loop changes the code (apps/3904406.coding.js). asks: what a loop asks its writer and what they said (apps/7756197.js) */
module.exports = ({ q, coding, born = defaultBorn, now = Date.now, asks = { under: async () => [], put: async () => '' } }) => {
  /* The parts of the code to be read now, `most` of them at the most. First those of a file that was not read whole yet, file by file; once there are none, the ones that changed since they were read, the longest
     unread first. What a run read already before a restart cut it off (since its minute, `since`) counts. Before all of them the part each yes of the loop's writer is about, where it was not read since: `said`, what they were
     asked and said. → { parts, words: path → the file whole, of: what was written of a part → its file } */
  async function unread(client, full, files, loop, check, most, since, said = []) {
    const had = new Map(), known = new Set(), first = [], later = [], words = new Map(), of = new Map(), read = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: check, intent_in: loop.intent }, 'l.id, l.num, l.value, c.time, l.intent_out AS did', 'l.id'); let lately = 0;
    for (const l of read) {
      had.set(l.value, { n: (had.get(l.value) || { n: 0 }).n + 1, last: N(l.id) }); known.add(l.value + ' ' + N(l.num)); of.set(N(l.did), l); if (new Date(l.time).getTime() >= since) lately++;
    }
    const again = []; for (const x of said.filter(x => x.say === 'yes').reverse()) { const was = of.get(x.up), f = was && files.get(was.value); if (!f || read.some(l => l.value === was.value && N(l.id) > x.link)) continue;
      const whole = await client.blob(full, f.sha), all = whole === null ? [] : cut(whole), at = all.findIndex(t => sum(t) === N(was.num)), i = at < 0 ? all.findIndex(t => !known.has(was.value + ' ' + sum(t))) : at; if (i < 0 || again.some(u => u.path === was.value && u.part === i + 1)) continue;
      again.push({ path: was.value, text: all[i], part: i + 1, of: all.length, mark: sum(all[i]), yes: x }); words.set(was.value, whole); }
    for (const [path, f] of codeOf(files)) {
      const whole = await client.blob(full, f.sha), all = whole === null ? [] : cut(whole), was = had.get(path) || { n: 0, last: 0 };
      const left = all.map((text, i) => ({ path, text, part: i + 1, of: all.length, mark: sum(text), last: was.last })).filter(u => !known.has(path + ' ' + u.mark));
      if (left.length) words.set(path, whole);
      (was.n < all.length ? first : later).push(...left);
      if (first.length >= most) break;
    }
    const next = (first.length ? first : later.sort((a, b) => a.last - b.last)).filter(u => !again.some(x => x.path === u.path && x.part === u.part));
    return { parts: [...again, ...next.slice(0, Math.max(0, (first.length ? most : Math.min(most, READS.usual)) - lately - again.length))], words, of: new Map([...of].map(([id, l]) => [id, l.value])) };
  }
  // What the loop's writer was asked and said, as the model is told it: of this file first, then the newest
  const decidedOf = (said, of, path) => { const here = said.filter(x => of.get(x.up) === path); return [...here, ...said.filter(x => !here.includes(x))].slice(0, READS.told).map(x => '- ' + x.title + ' ' + (!x.say ? Sx('SayNotAnsweredYet', "Not answered yet") : x.say === 'yes' ? Sx('SayYes', "Yes") : Sx('SayNo', "No")) + (x.words ? ': ' + bare(x.words) : '')).join('\n'); };

  // One run of the loop `loop` ({ intent, hashtag }), as its writer `me`, for the minute `since` → { found, trouble }
  async function loopRun(site, me, loop, since = now()) {
    const check = N((await born.idsOf(q, ['CodeCheck'])).codecheck), w = await coding.work(site, me, loop, { branch: BRANCH, about: check, since }); if (w.stop) return { found: [w.stop], trouble: [] };
    const { client, full, tree, alone } = w, found = w.found, trouble = [], left = [], asked = [], answers = [], rules = await w.rules(), said = await asks.under(me, loop.intent);
    const [says] = await mench.links(q, { intent_in: loop.intent, entity_in: check, entity_out: mench.NONE, intent_out: mench.NONE }, 'value', 'id', 1);
    const { parts, words, of } = await unread(client, full, tree.files, loop, check, Math.min(READS.most, parseInt(says && says.value, 10) || READS.usual), since, said);
    let files = words; if (parts.length && tree.files.has('tray.js')) files.set('tray.js', await client.blob(full, tree.files.get('tray.js').sha));      // path → its words, as they stand after the changes made so far
    // One part asked about → { u, answer, made, says, mine: the changes that can be made }, or { u, why } where it was not
    const read = async u => {
      let answer = null;
      try {
        const made = await w.ask(Sx('SayTheCodeCheckOfPartOf0hdx', "The code check of {}, part {} of {}", u.path, u.part, u.of), skill('CheckAPartOfTheCode', { path: u.path, part: u.part, parts: u.of, rules, decided: decidedOf(said, of, u.path) }), u.text, said => { answer = answerOf(said); return answer ? writeUp(answer) : ''; });
        await mench.write(q, site.id, me.id, LISTED, { entity_out: check, intent_out: made.id, intent_in: loop.intent, num: u.mark, value: u.path });
        const mine = answer.changes.filter(c => mayChange(c, [u.path], tree.files)), out = { u, answer, made, says: bare(answer.says) || u.path, mine: [] };
        if (mine.length < answer.changes.length) trouble.push(Sx('SayAChangeToAnotherFileWasLeftOut03u0', "{}: a change to another file was left out", u.path));
        if (!mine.length) return out;
        const done = apply(files, mine);
        if (done.why) { trouble.push(done.why); return out; }
        if (!alone) return { ...out, mine };
        if (!u.yes && mine.some(c => c.path === u.path) && guards(files.get(u.path)) !== guards(done.next.get(u.path))) { left.push(Sx('SayAChangeThatTouchesWhoMaySeeOrDoSomethingWasN3g9z', "a change that touches who may see or do something was not made: {} (#{})", out.says, made.hashtag)); return out; }
        const wrong = await w.twice(u.path, out.says, mine, files, (...o) => w.ask(Sx('SayASecondLookAtWhatWouldChangeInPartOf8t7i', "A second look at what would change in {}, part {} of {}", u.path, u.part, u.of), ...o));
        if (wrong.length) { left.push(Sx('SayASecondLookLeftOutAChange027j', "a second look left out a change: {} ({})", out.says, wrong[0])); return out; }
        return { ...out, mine };
      } catch (e) {
        if (!(e instanceof pub.Say)) console.error('[loops] #' + loop.hashtag + ' did not check ' + u.path + ': ' + String(e && e.message).slice(0, 200));
        return { u, why: e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time") };
      }
    };
    // a few parts at a time, and what each changes is committed at once, so a restart loses no more than the parts it cuts short. The first commit makes the branch; one that GitHub will not take leaves the others
    for (let i = 0; i < parts.length; i += READS.once) for (const a of await Promise.all(parts.slice(i, i + READS.once).map(read))) {
      answers.push(a);
      if (a.why) { trouble.push(Sx('SayWasNotChecked2oaq', "{} was not checked: {}", a.u.path, a.why)); continue; }
      for (const x of a.answer.asks) if (await asks.put(site, me, { by: a.made.by.id, of: loop.intent, under: a.made.hashtag, title: x.title, text: x.text }).catch(e => { console.error('[loops] #' + loop.hashtag + ' could not ask its writer: ' + String(e && e.message).slice(0, 200)); return ''; })) asked.push(bare(x.title));
      if (a.u.yes && !a.mine.length) left.push(Sx('SayNothingWasChangedForWhatYouSaidYesTo7ouu', "nothing was changed for what you said yes to, “{}”: {}", bare(a.u.yes.title), a.says));
      if (!a.mine.length) continue;
      const done = apply(files, a.mine);      // (as the files stand after the parts before it)
      if (done.why) { trouble.push(done.why); continue; }
      try { await w.commit(a.says, a.mine, a.made.by); files = done.next; }
      catch (e) { if (!(e instanceof PmsError)) throw e; trouble.push(Sx('SayTheChangeWasNotCommitted8syn', "{}: the change was not committed: {}", a.u.path, e.message)); }
    }
    // everything on the branch, what stood there before a restart as well, in one pull request
    const live = await w.request(n => Sx('SayChangesOfTheDailyCheckOfTheCode67gt', "{} changes of the daily check of the code", n), left), done = answers.filter(a => a.answer);
    if (live) found.push(live); else if (done.length && !done.some(a => a.answer.changes.length)) found.push(Sx('SayNothingToChangeInWhatWasRead58c0', "nothing to change in what was read"));
    if (done.length > 6) found.push(Sx('SayReadPartsOfTheCodeFromTo36bx', "read {} parts of the code, from {} to {}", done.length, done[0].u.path, done[done.length - 1].u.path));
    else if (done.length) found.push(Sx('SayRead3pn4', "read {}", done.map(a => Sx('SayPartOf3t5e', "{}, part {} of {} (#{})", a.u.path, a.u.part, a.u.of, a.made.hashtag)).join(', ')));
    found.push(...asked.slice(0, 5).map(x => Sx('SayAsksYouInAtWork7r4q', "asks you in {At Work}: {}", x)), ...left.slice(0, 5));
    return { found, trouble };
  }
  return { loopRun };
};
Object.assign(module.exports, { codeOf, answerOf, BRANCH });
