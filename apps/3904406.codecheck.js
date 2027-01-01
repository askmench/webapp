// App 3904406 on mench.com: Loops (@Loops). Its part that works on the code (@CodeCheck). What Mench is, in full: https://mench.com/about
//
// A loop that references @CodeCheck does this at each run, as its writer, with what its writer connected:
//   what      it takes the parts of the code nobody has read yet, and asks an AI model about each, with the writer's own key, to move onto Mench what the code holds itself and to make the code
//             smaller. The model is told Mench's rules as Mench has them (#BuildMenchByTheseRules) and the skill #CheckAPartOfTheCode. Which parts were read stands on Mench: each answer is on the
//             list @CodeCheck, with the file and what the part's words add up to. Once every file was read, it goes on with the parts that changed since, the longest unread first, and with
//             no more of them at a time than a loop reads that says no number
//   changes   it answers with passages to find and what takes their place. Each part's are a commit of their own on a branch of that run, with one pull request. Of the files there a model
//             changes only the one it read a part of, and the tray; it never reads or changes a test or the schema; a test it writes is a new one
//   live      a loop that references @GoesLiveOnceTested as well puts them live by itself (settle, looked at every two minutes by JobCodeOnItsWay). Then each part's changes are looked at a second
//             time (#LookTwiceAtAChangeToTheCode), and one that touches who may see or do something is left to a person. GitHub runs every test on each (.github/workflows/trial.yml,
//             tools/trial.js) and leaves on the branch those with which all of them pass; these are merged. Where the tests of the live code fail then and did not before, all of it is taken
//             back. Pause the loop, or take that reference out, and nothing more goes live
//   or not    without that reference nothing reaches the branch the site runs until its writer merges it, and while a pull request waits no model is asked. One that failed its tests is closed
//   the log   each part is written up by the model as a reply to the loop, with what the question took. The view of the run says which parts were read, what was changed and where, what was asked
//             and what was left out; a view of its own says what went live
//   asks      what the rules do not settle and only the loop's writer can, the model asks: a question with a Yes and a No under what it wrote of that part (apps/7756197.js), which waits in their At Work.
//             Each part after is read with what they said. A yes has the part it was asked of read again first, and the change made, by the same way as any other; nothing is asked twice
// What the loop says: `@CodeCheck`, and on the same line how many parts a run reads (@PartsOfTheCodeReadInARun where it says none, @PartsOfTheCodeReadAtTheMost at the most). It names the
// repository, or the GitHub connection where that reaches one repository, with Read and write. It may name an AI model; else the writer's default one answers.
'use strict';
const mench = require('../interactions');
const vm = require('vm'), crypto = require('crypto');
const { INTENT, ENTITY, LISTED_INTENT: LISTED } = require('../ids');
const { ANSWERS } = require('../readers');
const { objectIn } = require('./5699954');
const pub = require('../publish'), defaultBorn = require('../born');
const { PmsError } = require('./43017');
const Sx = require('../say');
const skill = require('../skills').reads({ CheckAPartOfTheCode: { needs: 'path, part, parts, rules, decided', holds: ['"says"', '"changes"', '"found"', '"asks"'] }, LookTwiceAtAChangeToTheCode: { needs: 'path, says', holds: ['"wrong"', '"change"', '"why"'] } });

const READS = require('../numbers')({ part: 'CharactersOfCodeInOneQuestion', usual: 'PartsOfTheCodeReadInARun', most: 'PartsOfTheCodeReadAtTheMost', once: 'PartsOfTheCodeReadAtOnce', told: 'DecisionsToldOfTheCode', big: ['LargestFileOfCodeInMB', 1000000] });
const N = Number, BRANCH = 'loop/code-', RULES = '#buildmenchbytheserules', HOUR = 3600000;
// what is never read: tests, the schema and the tools, the site key and the keys members make (3901691), who may read and do what (10957: whom each thing of the site is open to), and the tray, which
// every change may add to. Nor what a change that nobody has read could do most harm in, every file of it (`of`): passwords (5840354) and Mench for Chrome, which fills them in (7722704, extension/), a link that signs somebody
// in (27238.link), and erasing somebody, which nobody can take back (7663199.erase)
const NEVER = { folders: ['db', 'tools', 'node_modules', 'extension'], files: ['sitekey.js', '3901691.js', 'rights.js', 'readers.js', 'limits.js', '10957.js', 'tray.js'], of: /^(?:5840354|7722704|27238\.(?:page\.)?link|7663199\.(?:page\.)?erase)\./ };
const isRead = path => { const folders = path.split('/'), name = folders.pop(); return name.endsWith('.js') && !name.endsWith('.test.js') && !NEVER.files.includes(name) && !NEVER.of.test(name) && !folders.some(f => NEVER.folders.includes(f)); };

// The code in the order it is read. `files`: path → { sha, size }
const codeOf = files => [...files].filter(([path, f]) => isRead(path) && f.size <= READS.big).sort((a, b) => (a[0] < b[0] ? -1 : 1));
// What some words add up to: how a part is known again
const sum = words => parseInt(crypto.createHash('sha1').update(words).digest('hex').slice(0, 13), 16);
// A file in parts, every line of it once. A part ends where a line says so by what it adds up to, not by its place: so what is changed in one part leaves the others as they were, and they are not
// read again for it
function cut(words) {
  const out = []; let now = [], size = 0; const end = () => { if (now.length) out.push(now.join('\n')); now = []; size = 0; };
  for (const line of words.split('\n')) { if (size && size + line.length >= READS.part) end(); now.push(line); size += line.length + 1; if (size >= READS.part * 0.75 && sum(line) % 16 === 0) end(); }
  end(); return out;
}
// A model's answer as it is used, { says, changes, found, asks: [{ title, text }] }, or null where it cannot be read. It asks one thing of a part at the most
function answerOf(said) {
  const j = objectIn(said);
  if (!j || !Array.isArray(j.changes)) return null;
  const line = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300), list = a => (Array.isArray(a) ? a : []).map(line).filter(Boolean).slice(0, 8);
  const changes = j.changes.filter(c => c && typeof c.path === 'string').map(c => typeof c.find === 'string' && typeof c.replace === 'string' ? { path: c.path, find: c.find, replace: c.replace }
    : typeof c.content === 'string' ? { path: c.path, content: c.content } : null).filter(Boolean);
  const asks = (Array.isArray(j.asks) ? j.asks : []).filter(a => a && typeof a === 'object').map(a => ({ title: line(a.question).slice(0, 200), text: line(a.means) })).filter(a => a.title).slice(0, 1);
  return { says: line(j.says), changes, found: list(j.found), asks };
}
// A line as it stands among others in one sentence
const bare = s => String(s || '').replace(/[.\s]+$/, '');
// What a second look says is wrong with the changes it was shown, each in one line: [] where nothing is, null where the answer cannot be read
function wrongIn(said) { const j = objectIn(said); return j && Array.isArray(j.wrong) ? j.wrong.filter(Boolean).map(w => (N(w.change) || '?') + ': ' + bare(String(w.why || '').replace(/\s+/g, ' ').slice(0, 300))) : null; }
// What a model may change, having read a part of `path`: passages of that file and of the tray, and a test that is not there yet.
// A file it saw a part of is never given whole
const mayChange = (c, path, files) => c.path === path || c.path === 'tray.js' ? c.find !== undefined
  : c.content !== undefined && /^[A-Za-z0-9_./-]+\.test\.js$/.test(c.path) && !c.path.includes('..') && !files.has(c.path);
// The files as these changes leave them, or why they cannot be made: the changes of one part are all made or none. `held`:
// path → its words as they stand after the parts before. Each file changed still has to be a program
function apply(held, changes) {
  const next = new Map(held);
  for (const c of changes) {
    const words = next.get(c.path);
    if (c.find === undefined) { next.set(c.path, c.content); continue; }
    const at = typeof words === 'string' && c.find ? words.indexOf(c.find) : -1;
    if (at < 0 || at !== words.lastIndexOf(c.find)) return { why: Sx('SayNoChangeToAPassageToChangeDoesNotStandInItOn46de', "no change to {}: a passage to change does not stand in it once", c.path) };
    next.set(c.path, words.replace(c.find, () => c.replace));
  }
  for (const c of changes) try { new vm.Script('(async function () {\n' + next.get(c.path) + '\n})'); }
    catch (e) { return { why: Sx('SayNoChangeToItWouldNoLongerRun0w55', "no change to {}: it would no longer run", c.path) }; }
  return { next };
}
// What looks after who may see or do something, and after what is private. A change by which one of these words stands in a file more often than before, or less, is a person's to make
const GUARDS = /\b(?:(?:rights|readers|sitekey)\.\w+|(?:can|may[A-Z]\w*|allowed|holds|seeable|readable|refused|Refuse|lock|unlock|seal\w*|blind)(?=\()|(?:LIMITS|limits|private\w*|secret\w*|password\w*)\b)/g;
const guards = words => { const n = {}; for (const w of String(words || '').match(GUARDS) || []) n[w] = (n[w] || 0) + 1; return JSON.stringify(Object.entries(n).sort()); };
// The changes as they are looked at a second time: each passage as it is, with the lines around it, and as it would be
const beside = (changes, files) => changes.map((c, i) => { const n = (i + 1) + '. ' + c.path; if (c.find === undefined) return n + ', a new file:\n' + c.content;
  const words = files.get(c.path) || '', at = words.indexOf(c.find), lines = (s, from, to) => s.split('\n').slice(from, to).join('\n');
  return n + '\nTHE LINES BEFORE IT:\n' + lines(words.slice(0, at), -8) + '\nTHE PASSAGE AS IT IS:\n' + c.find + '\nTHE PASSAGE AS IT WOULD BE:\n' + c.replace + '\nTHE LINES AFTER IT:\n' + lines(words.slice(at + c.find.length), 0, 8); }).join('\n\n');
// What a part is written up as, under the loop
const writeUp = a => [a.says || Sx('SayNothingToChangeHere5czy', "Nothing to change here."),
  ...a.found.map(x => Sx('SayStillHeldInTheCode1yrd', "Still held in the code: {}", x)),
  a.changes.length ? Sx('SayFilesItWouldChange8ax1', "Files it would change: {}", [...new Set(a.changes.map(c => c.path))].join(', ')) : ''].filter(Boolean).join('\n');

/* asks: what a loop asks its writer and what they said (apps/7756197.js) */
module.exports = ({ q, ai, acts, pms, documents, born = defaultBorn, now = Date.now, types = () => pub.types(q), asks = { under: async () => [], put: async () => '' } }) => {
  // The repository a loop names and a way to ask GitHub for it, through the connection of its writer that reaches it
  async function repositoryOf(me, loop) {
    const c = (await acts.named(me, loop.intent)).find(x => (x.acts || []).some(a => a.key === 'commit_changes'));
    if (!c) throw new pub.Say(Sx('SayNameYourRepositoryInThisLoopOrAGitHubConnect4ze0', "name your {repository} in this {loop}, or {a GitHub} {connection} of yours"));
    if (c.may.get('PMSRepositories') !== 'write') throw new pub.Say(Sx('SayOnlyReadsGiveItReadAndWriteForItsRepositorie618u', "@{} only reads: give it {Read and write} for its {repositories} in {Connectors}", c.conn.handle));
    const client = await pms.clientFor(c.conn.id), ids = new Set();
    for (const thing of c.things) { const id = await pms.engine.pmsIdOf(c.conn.id, 'PMSRepositories', thing).catch(() => ''); if (id) ids.add(String(id)); }
    const all = await client.repos(), meant = ids.size ? all.filter(r => ids.has(String(r.id))) : all;
    if (meant.length !== 1) throw new pub.Say(Sx('SayNameOneRepositoryInThisLoopReaches04sk', "name one {repository} in this {loop}: @{} reaches {}", c.conn.handle, meant.length));
    return { client, repo: meant[0], does: key => c.acts.find(a => a.key === key) };
  }
  // the AI models the loop names, in the order it does, else the one that answers for its writer; none where they connected none
  async function modelsOf(me, loop) {
    const out = [];
    for (const r of await mench.links(q, { with: { u: 'entity_in' }, intent_in: loop.intent, entity_out: mench.NONE, intent_out: mench.NONE }, 'u.id, u.handle', 'l.id')) {
      const d = await ai.resolveModel(me, r.handle);
      if (d && d.how === 'chosen') out.push({ ...d, id: N(r.id) });
    }
    return out.length ? out : [await ai.resolveModel(me, '')].filter(Boolean);
  }
  const modelOf = async (me, loop) => (await modelsOf(me, loop))[0];
  // what GitHub says of a commit: { state: success, failure, error, or pending; out: how many changes were left out of it }. The word of the trial counts (.github/workflows/trial.yml), whatever else looks at it
  const wordOn = async (client, full, sha) => { const said = await client.call('GET', client.rp(full) + '/commits/' + encodeURIComponent(sha) + '/status'), s = (said.statuses || []).find(x => x.context === 'trial') || said, n = /^(\d+) of (\d+)/.exec(String(s.description || '')); return { state: String(s.state), out: n ? n[2] - n[1] : 0 }; };
  // whether it failed. Where GitHub cannot be asked, that is not known and nothing has failed
  const failed = async (client, full, sha) => !!sha && ['failure', 'error'].includes((await wordOn(client, full, sha).catch(() => ({}))).state);
  // Mench's rules as Mench has them now, as text: found by the hashtag they were born with
  async function rulesOf(site, me) {
    const [r] = await mench.intents(q, { if: `p.id = (SELECT min(c.id) FROM mench.interactions c WHERE c.entity_type IN (${INTENT}, ${ENTITY}) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = :rules AND c.entity_type = ${INTENT} AND c.intent_in = c.id)`, given: { rules: RULES } }, 'p.hashtag');
    const read = r ? await documents.read(site, r.hashtag, me).catch(() => null) : null;
    return read ? documents.markdown(read, 'https://' + site.host).slice(0, 30000) : '';
  }

  // What the loop's words name, and the lists: by the handle each was born with
  const ids = () => born.idsOf(q, ['CodeCheck', 'GoesLiveOnceTested', 'CodeOnItsWay']);
  // whether what this loop changes goes live by itself: it says so by a reference
  const byItself = async (loop, live) => !!live && (await mench.links(q, { intent_in: loop.intent, entity_in: live, entity_out: mench.NONE, intent_out: mench.NONE }, 'id', '', 1)).length > 0;
  const firstLine = s => String(s || '').split('\n')[0];
  // whose work a commit is, at its foot: the loop, by its address. At GitHub @somebody is somebody else, so nobody is named there by a sign
  const ranBy = (site, loop) => Sx('SayRunByTheLoopOnMench6ipz', "Run by the {loop} {} on {Mench}", 'https://' + site.host + '/' + loop.hashtag);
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
    const { codecheck: check, goesliveoncetested: live, codeonitsway: way } = await ids(), found = [], trouble = [], left = [];
    const { client, repo, does } = await repositoryOf(me, loop), full = repo.full_name, base = repo.default_branch, rp = client.rp(full), alone = await byItself(loop, live);
    const open = alone ? null : (await client.call('GET', rp + '/pulls?state=open&per_page=100') || []).find(p => String((p.head && p.head.ref) || '').startsWith(BRANCH));
    if (open && !(await failed(client, full, open.head.sha))) return { found: [Sx('SayPullRequestWaitsToBeMergedOrClosedSoNoAIMode0d5t', "pull request #{} waits to be merged or closed, so no {AI model} was asked: {}", N(open.number), String(open.html_url || ''))], trouble };
    if (open) {
      await client.call('PATCH', rp + '/pulls/' + N(open.number), { state: 'closed' });
      found.push(Sx('SayClosedPullRequestWhichFailedItsTests1mxj', "closed pull request #{}, which failed its tests: {}", N(open.number), String(open.html_url || '')));
    }
    const model = await modelOf(me, loop); if (!model) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTheCodeIs24ig', "connect {an AI model} with your own key first: the code is read with it")); const rules = await rulesOf(site, me);
    const [says] = await mench.links(q, { intent_in: loop.intent, entity_in: check, entity_out: mench.NONE, intent_out: mench.NONE }, 'value', 'id', 1);
    const said = await asks.under(me, loop.intent), tree = await client.tree(full, await client.head(full, base)), { parts, words, of } = await unread(client, full, tree.files, loop, check, Math.min(READS.most, parseInt(says && says.value, 10) || READS.usual), since, said);
    let files = words; if (parts.length && tree.files.has('tray.js')) files.set('tray.js', await client.blob(full, tree.files.get('tray.js').sha));      // path → its words, as they stand after the changes made so far
    const reply = (await types()).byId.get(ANSWERS[0]), mark = reply ? (reply.prefix || '') + reply.sign : '', [about] = await mench.entities(q, { id: check }, 'handle');
    // (as many answers as Mench lets a loop ask for, however many a member may ask for in an hour)
    const aside = (title, system, text, reshape) => ai.aside(site, me, { app: model.app.handle, model: model.model || '', title, system, text, reshape, refs: [about.handle], limits: [';@' + me.id], more: mark ? [mark + loop.hashtag] : [], may: () => true });
    // One part asked about → { u, answer, made, says, mine: the changes that can be made }, or { u, why } where it was not
    const read = async u => {
      let answer = null;
      try {
        const made = await aside(Sx('SayTheCodeCheckOfPartOf0hdx', "The code check of {}, part {} of {}", u.path, u.part, u.of), skill('CheckAPartOfTheCode', { path: u.path, part: u.part, parts: u.of, rules, decided: decidedOf(said, of, u.path) }), u.text, said => { answer = answerOf(said); return answer ? writeUp(answer) : ''; });
        await mench.write(q, site.id, me.id, LISTED, { entity_out: check, intent_out: made.id, intent_in: loop.intent, num: u.mark, value: u.path });
        const mine = answer.changes.filter(c => mayChange(c, u.path, tree.files)), out = { u, answer, made, says: bare(answer.says) || u.path, mine: [] };
        if (mine.length < answer.changes.length) trouble.push(Sx('SayAChangeToAnotherFileWasLeftOut03u0', "{}: a change to another file was left out", u.path));
        if (!mine.length) return out;
        const done = apply(files, mine);
        if (done.why) { trouble.push(done.why); return out; }
        if (!alone) return { ...out, mine };
        if (!u.yes && mine.some(c => c.path === u.path) && guards(files.get(u.path)) !== guards(done.next.get(u.path))) { left.push(Sx('SayAChangeThatTouchesWhoMaySeeOrDoSomethingWasN3g9z', "a change that touches who may see or do something was not made: {} (#{})", out.says, made.hashtag)); return out; }
        let wrong = null;
        await aside(Sx('SayASecondLookAtWhatWouldChangeInPartOf8t7i', "A second look at what would change in {}, part {} of {}", u.path, u.part, u.of), skill('LookTwiceAtAChangeToTheCode', { path: u.path, says: out.says }), beside(mine, files), said => { wrong = wrongIn(said); return wrong && (wrong.join('\n') || Sx('SayNothingIsWrongWithIt8f52', "Nothing is wrong with it.")); });
        if (wrong.length) { left.push(Sx('SayASecondLookLeftOutAChange027j', "a second look left out a change: {} ({})", out.says, wrong[0])); return out; }
        return { ...out, mine };
      } catch (e) {
        if (!(e instanceof pub.Say)) console.error('[loops] #' + loop.hashtag + ' did not check ' + u.path + ': ' + String(e && e.message).slice(0, 200));
        return { u, why: e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time") };
      }
    };
    const branch = BRANCH + new Date(since).toISOString().slice(0, 16).replace(/\D/g, ''), answers = [], asked = [];
    const signed = by => ({ signs: ranBy(site, loop) + (by ? '\nCo-Authored-By: ' + by + ' <noreply@' + site.host + '>' : '') });
    // a few parts at a time, and what each changes is committed at once, so a restart loses no more than the parts it cuts short. The first commit makes the branch; one that GitHub will not take leaves the others
    for (let i = 0; i < parts.length; i += READS.once) for (const a of await Promise.all(parts.slice(i, i + READS.once).map(read))) {
      answers.push(a);
      if (a.why) { trouble.push(Sx('SayWasNotChecked2oaq', "{} was not checked: {}", a.u.path, a.why)); continue; }
      for (const x of a.answer.asks) if (await asks.put(site, me, { by: a.made.by.id, of: loop.intent, under: a.made.hashtag, title: x.title, text: x.text }).catch(e => { console.error('[loops] #' + loop.hashtag + ' could not ask its writer: ' + String(e && e.message).slice(0, 200)); return ''; })) asked.push(bare(x.title));
      if (a.u.yes && !a.mine.length) left.push(Sx('SayNothingWasChangedForWhatYouSaidYesTo7ouu', "nothing was changed for what you said yes to, “{}”: {}", bare(a.u.yes.title), a.says));
      if (!a.mine.length) continue;
      const done = apply(files, a.mine);      // (as the files stand after the parts before it)
      if (done.why) { trouble.push(done.why); continue; }
      try {
        const commit = does('commit_changes'), planned = await commit.plan(client, { repository: full, branch, from: base, says: a.says, changes: a.mine }, signed((a.made.by && a.made.by.name) || model.name || model.handle));
        await commit.run(client, planned.with); files = done.next;
      } catch (e) {
        if (!(e instanceof PmsError)) throw e;
        trouble.push(Sx('SayTheChangeWasNotCommitted8syn', "{}: the change was not committed: {}", a.u.path, e.message));
      }
    }
    // everything on the branch, what stood there before a restart as well, in one pull request
    const made = (await client.head(full, branch).catch(e => { if (e instanceof PmsError) return ''; throw e; })) ? ((await client.call('GET', rp + '/compare/' + base + '...' + branch)).commits || []).map(c => firstLine(c.commit && c.commit.message)) : [];
    if (made.length) {
      const title = made.length === 1 ? made[0].slice(0, 120) : Sx('SayChangesOfTheDailyCheckOfTheCode67gt', "{} changes of the daily check of the code", made.length), body = [...made, ...left].join('\n');
      const request = does('open_pull_request'), asked = await request.plan(client, { repository: full, from: branch, into: base, title, says: body }, signed()), out = await request.run(client, asked.with), pull = N(String(out.address || '').split('/').pop());
      if (alone && way && pull) await mench.write(q, site.id, me.id, LISTED, { entity_out: way, intent_out: loop.intent, num: pull });
      found.push(alone ? Sx('SayChangedTheCodeWhatPassesEveryTestGoesLiveByI7vck', "changed the code: {}. What passes every test goes live by itself: {}", title, out.address || out.said) : Sx('SayChangedTheCodeForYouToMerge8bfj', "changed the code, for you to merge: {} {}", title, out.address || out.said));
    } else if (answers.some(a => a.answer) && !answers.some(a => a.answer && a.answer.changes.length)) found.push(Sx('SayNothingToChangeInWhatWasRead58c0', "nothing to change in what was read"));
    const done = answers.filter(a => a.answer);
    if (done.length > 6) found.push(Sx('SayReadPartsOfTheCodeFromTo36bx', "read {} parts of the code, from {} to {}", done.length, done[0].u.path, done[done.length - 1].u.path));
    else if (done.length) found.push(Sx('SayRead3pn4', "read {}", done.map(a => Sx('SayPartOf3t5e', "{}, part {} of {} (#{})", a.u.path, a.u.part, a.u.of, a.made.hashtag)).join(', ')));
    found.push(...asked.slice(0, 5).map(x => Sx('SayAsksYouInAtWork7r4q', "asks you in {At Work}: {}", x)), ...left.slice(0, 5));
    return { found, trouble };
  }

  /* ---------- going live by itself ---------- */
  // The loops whose changes are on their way, on the list @CodeOnItsWay: the number of the pull request, and the commit it went live with once it did → [{ link, intent, by, pull, sha }]
  const waiting = async () => { const { codeonitsway: way } = await ids();
    return way ? (await mench.links(q, { with: { p: 'intent_out' }, entity_type: LISTED, entity_out: way }, 'l.id, l.intent_out, l.num, l.value, p.entity_creator AS by', 'l.id')).map(l => ({ link: N(l.id), intent: N(l.intent_out), by: N(l.by), pull: N(l.num), sha: String(l.value || '') })) : []; };
  // A commit that puts back every file of the commit `sha` as it was before it. → what others changed since, where that is so: then nothing is put back
  async function putBack(client, full, base, sha, before, message) {
    const rp = client.rp(full), was = await client.tree(full, before), is = await client.tree(full, sha), at = await client.head(full, base), today = await client.tree(full, at), of = (t, p) => (t.files.get(p) || {}).sha || '';
    const paths = [...new Set([...was.files.keys(), ...is.files.keys()])].filter(p => of(was, p) !== of(is, p)), moved = paths.filter(p => of(today, p) !== of(is, p));
    if (moved.length) return moved;
    const tree = await client.call('POST', rp + '/git/trees', { base_tree: today.sha, tree: paths.map(p => ({ path: p, mode: (was.files.get(p) || is.files.get(p)).mode, type: 'blob', sha: of(was, p) || null })) });
    const commit = await client.call('POST', rp + '/git/commits', { message, tree: tree.sha, parents: [at] });
    await client.call('PATCH', rp + '/git/refs/heads/' + base, { sha: commit.sha, force: false });
    return [];
  }
  // What became of changes that are on their way (`w`, one of waiting): merged once GitHub says that what stands on their branch passes every test (.github/workflows/trial.yml), and taken back where the
  // live code fails tests since that it passed before. → { found, trouble } where there is something to say of it, else null
  async function settle(site, me, loop, w) {
    const { goesliveoncetested: live, codeonitsway: way } = await ids(), { client, repo } = await repositoryOf(me, loop), full = repo.full_name, base = repo.default_branch, rp = client.rp(full), pull = rp + '/pulls/' + w.pull;
    const off = () => mench.takeBack(q, site.id, me.id, w.link), old = t => (now() - Date.parse(t)) / HOUR, signs = ranBy(site, loop);
    if (!w.sha) {
      const p = await client.call('GET', pull), head = String((p.head && p.head.sha) || ''), url = String(p.html_url || ''), stands = state => client.call('PATCH', pull, { state });
      if (p.state !== 'open' || !(await byItself(loop, live))) { await off(); return null; }      // somebody merged or closed it, or it waits for somebody from now on
      const { state, out } = await wordOn(client, full, head);
      if (state === 'failure') { await stands('closed'); await off(); return { found: [Sx('SayNothingWentLiveNoneOfTheChangesPassesEveryTe0n21', "nothing went live: none of the changes passes every test, so pull request #{} is closed: {}", w.pull, url)], trouble: [] }; }
      if (state === 'success') {
        const changes = (await client.call('GET', pull + '/commits?per_page=100')).map(c => firstLine(c.commit && c.commit.message));
        const m = await client.call('PUT', pull + '/merge', { merge_method: 'merge', sha: head, commit_title: changes.length === 1 ? changes[0] : Sx('SayChangesOfTheDailyCheckOfTheCode67gt', "{} changes of the daily check of the code", changes.length), commit_message: changes.join('\n') + '\n\n' + signs })
          .catch(e => { if (e instanceof PmsError && e.kind === 'refused') return null; throw e; });
        if (m && m.merged) {
          await mench.write(q, site.id, me.id, LISTED, { entity_out: way, intent_out: loop.intent, num: w.pull, value: String(m.sha), replaces: w.link });
          await client.call('DELETE', rp + '/git/refs/heads/' + p.head.ref).catch(() => {});      // (its commits stand on main now)
          return { found: [...(out ? [Sx('SayChangesLeftOutSinceATestFailsWithThemOrTheCo2suu', "changes left out, since a test fails with them or the code has moved on: {}", out)] : []), Sx('SayWentLive957z', "went live: {} {}", url, changes.join('; '))], trouble: [] };
        }
      }
      // no word yet, main itself failing, or what passed no longer fits on main: tried once more, at most once an hour, and a trial that runs has five
      if (old(p.created_at) > 24) { await stands('closed'); await off(); return { found: [], trouble: [Sx('SayPullRequestCouldNotBePutLiveWithinADaySoItIs3peq', "pull request #{} could not be put live within a day, so it is closed: {}", w.pull, url)] }; }
      if (old(p.updated_at) > (state === 'success' || state === 'error' ? 1 : 5)) { await stands('closed'); await stands('open'); }
      return null;
    }
    const runs = async sha => ((await client.call('GET', rp + '/commits/' + sha + '/check-runs?per_page=100')) || {}).check_runs || [], bad = list => list.filter(r => ['failure', 'timed_out'].includes(r.conclusion)).map(r => String(r.name));
    const c = await client.commitAt(full, w.sha), before = String((((c && c.parents) || [])[0] || {}).sha || ''), all = await runs(w.sha), age = old(c && c.committer && c.committer.date);
    if (age < 3 && (age < 0.25 || all.some(r => r.status !== 'completed'))) return null;      // (what GitHub looks at begins one after the other: a quarter of an hour, and never more than three)
    const now$ = bad(all), fails = now$.length ? now$.filter((n, i, list) => list.indexOf(n) === i) : [], did = fails.length ? bad(await runs(before)) : [], since = fails.filter(n => !did.includes(n));
    if (!since.length) { await off(); return null; }
    const moved = await putBack(client, full, base, w.sha, before, Sx('SayWhatPullRequestPutLiveIsTakenBackFailsSince85ua', "What pull request #{} put live is taken back: {} fails since", w.pull, since.join(', ')) + '\n\n' + signs);
    await off();
    return { found: [], trouble: [moved.length ? Sx('SayFailsSincePullRequestWentLiveAndSomebodyChan1jdm', "{} fails since pull request #{} went live, and somebody changed {} since, so it was not taken back: it has to be mended by hand", since.join(', '), w.pull, moved.slice(0, 5).join(', '))
      : Sx('SayTakenBackFailedSincePullRequestWentLive30l0', "taken back: {} failed since pull request #{} went live", since.join(', '), w.pull)] };
  }
  return { loopRun, settle, waiting, modelOf, modelsOf };
};
Object.assign(module.exports, { codeOf, cut, sum, answerOf, wrongIn, apply, mayChange, guards, BRANCH });
