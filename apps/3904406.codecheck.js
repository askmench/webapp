// App 3904406 on mench.com: Loops (@Loops). Its part that works on the code (@CodeCheck). What Mench is, in full: https://mench.com/about
//
// A loop that references @CodeCheck does this at each run, as its writer, with what its writer connected:
//   what      it takes the next parts of the code, in turn, and asks an AI model about each, with the writer's own key, to move
//             onto Mench what the code holds itself and to make the code smaller. The model is told Mench's rules as
//             Mench has them (#BuildMenchByTheseRules) and the skill #CheckAPartOfTheCode
//   changes   it answers with passages to find and what takes their place. Each part's are a commit of their own on a new branch,
//             with one pull request: nothing reaches the branch the site runs until its writer merges it, and GitHub tests it first
//   the log   each part is written up by the model as a reply to the loop, with what the question took. The view of the run says
//             which parts were read, what was changed and where, and what was left to decide
//   limits    one pull request at a time: while one waits, no model is asked. One that fails its tests is never merged, so it is
//             closed, its branch kept, and the run goes on. Of the files there it changes only the one it read a part of, and the
//             tray. It never reads or changes a test or the schema; a test it writes is a new one
// What the loop says: `@CodeCheck`, and on the same line how many parts a run reads (3 where it says none, 10 at the most). It
// names the repository, or the GitHub connection where that reaches one repository, with Read and write. It may name an AI model;
// else the writer's default one answers.
'use strict';
const mench = require('../interactions');
const vm = require('vm');
const { INTENT, ENTITY } = require('../ids');
const { ANSWERS } = require('../readers');
const { objectIn } = require('./5699954');
const pub = require('../publish'), defaultBorn = require('../born');
const { PmsError } = require('./43017');
const Sx = require('../say');
const skill = require('../skills').reads({ CheckAPartOfTheCode: { needs: 'path, part, parts, rules', holds: ['"says"', '"changes"', '"found"', '"left"'] } });

const READS = require('../numbers')({ part: 'CharactersOfCodeInOneQuestion', usual: 'PartsOfTheCodeReadInARun', most: 'PartsOfTheCodeReadAtTheMost', big: ['LargestFileOfCodeInMB', 1000000] });
const N = Number, BRANCH = 'loop/code-', RULES = '#buildmenchbytheserules';
// what is never read: tests, the schema and the tools, the site key, a list a program makes, and the tray, which every change may add to
const NEVER = { folders: ['db', 'tools', 'node_modules'], files: ['sitekey.js', 'tray.js', 'suffixes.js'] };
const isRead = path => { const folders = path.split('/'), name = folders.pop(); return name.endsWith('.js') && !name.endsWith('.test.js') && !NEVER.files.includes(name) && !folders.some(f => NEVER.folders.includes(f)); };

// The code in the order it is read: each file of the repository, a large one in parts. `files`: path → { sha, size }
const partsOf = files => [...files].filter(([path, f]) => isRead(path) && f.size <= READS.big).sort((a, b) => a[0] < b[0] ? -1 : 1)
  .flatMap(([path, f]) => { const of = Math.max(1, Math.ceil(f.size / READS.part)); return Array.from({ length: of }, (_, i) => ({ path, sha: f.sha, part: i + 1, of })); });
// One part of a file: the lines that begin in that share of it
function slice(words, part, of) {
  const each = words.length / of, from = (part - 1) * each, to = part === of ? Infinity : part * each;
  let at = 0;
  return words.split('\n').filter(line => { const start = at; at += line.length + 1; return start >= from && start < to; }).join('\n');
}
// A model's answer as it is used, { says, changes, found, left }, or null where it cannot be read
function answerOf(said) {
  const j = objectIn(said);
  if (!j || !Array.isArray(j.changes)) return null;
  const line = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300), list = a => (Array.isArray(a) ? a : []).map(line).filter(Boolean).slice(0, 8);
  const changes = j.changes.filter(c => c && typeof c.path === 'string').map(c => typeof c.find === 'string' && typeof c.replace === 'string' ? { path: c.path, find: c.find, replace: c.replace }
    : typeof c.content === 'string' ? { path: c.path, content: c.content } : null).filter(Boolean);
  return { says: line(j.says), changes, found: list(j.found), left: list(j.left) };
}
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
// What a part is written up as, under the loop
const writeUp = a => [a.says || Sx('SayNothingToChangeHere5czy', "Nothing to change here."),
  ...a.found.map(x => Sx('SayStillHeldInTheCode1yrd', "Still held in the code: {}", x)),
  ...a.left.map(x => Sx('SayForYouToDecide0wqx', "For you to decide: {}", x)),
  a.changes.length ? Sx('SayFilesItWouldChange8ax1', "Files it would change: {}", [...new Set(a.changes.map(c => c.path))].join(', ')) : ''].filter(Boolean).join('\n');

module.exports = ({ q, ai, acts, pms, documents, born = defaultBorn, now = Date.now, types = () => pub.types(q) }) => {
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
  // the AI model the loop names, else the one that answers for its writer
  async function modelOf(me, loop) {
    for (const r of await mench.links(q, { with: { u: 'entity_in' }, intent_in: loop.intent, entity_out: mench.NONE, intent_out: mench.NONE }, 'u.handle', 'l.id')) {
      const d = await ai.resolveModel(me, r.handle);
      if (d && d.how === 'chosen') return d;
    }
    const d = await ai.resolveModel(me, '');
    if (!d) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTheCodeIs24ig', "connect {an AI model} with your own key first: the code is read with it"));
    return d;
  }
  // whether GitHub says that what it ran on a commit failed. Where it cannot be asked, that is not known and nothing has failed
  const failed = async (client, full, sha) => { const said = sha && await client.call('GET', client.rp(full) + '/commits/' + encodeURIComponent(sha) + '/status').catch(() => null); return !!said && ['failure', 'error'].includes(said.state); };
  // Mench's rules as Mench has them now, as text: found by the hashtag they were born with
  async function rulesOf(site, me) {
    const [r] = await mench.intents(q, { if: `p.id = (SELECT min(c.id) FROM mench.interactions c WHERE c.entity_type IN (${INTENT}, ${ENTITY}) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = :rules AND c.entity_type = ${INTENT} AND c.intent_in = c.id)`, given: { rules: RULES } }, 'p.hashtag');
    const read = r ? await documents.read(site, r.hashtag, me).catch(() => null) : null;
    return read ? documents.markdown(read, 'https://' + site.host).slice(0, 30000) : '';
  }

  // One run of the loop `loop` ({ intent, hashtag }), as its writer `me` → { found, trouble }
  async function loopRun(site, me, loop) {
    const check = N(await born.idOf(q, 'CodeCheck')), found = [], trouble = [];
    const { client, repo, does } = await repositoryOf(me, loop), full = repo.full_name, base = repo.default_branch;
    const open = (await client.call('GET', client.rp(full) + '/pulls?state=open&per_page=100') || []).find(p => String((p.head && p.head.ref) || '').startsWith(BRANCH));
    if (open && !(await failed(client, full, open.head.sha))) return { found: [Sx('SayPullRequestWaitsToBeMergedOrClosedSoNoAIMode0d5t', "pull request #{} waits to be merged or closed, so no {AI model} was asked: {}", N(open.number), String(open.html_url || ''))], trouble };
    if (open) {
      await client.call('PATCH', client.rp(full) + '/pulls/' + N(open.number), { state: 'closed' });
      found.push(Sx('SayClosedPullRequestWhichFailedItsTests1mxj', "closed pull request #{}, which failed its tests: {}", N(open.number), String(open.html_url || '')));
    }
    const model = await modelOf(me, loop), rules = await rulesOf(site, me);
    const [says] = await mench.links(q, { intent_in: loop.intent, entity_in: check, entity_out: mench.NONE, intent_out: mench.NONE }, 'value', 'id', 1);
    // the parts read so far: the write-ups under this loop that reference @CodeCheck
    const [{ n }] = await mench.links(q, { entity_type: ANSWERS[0], intent_out: loop.intent, if: 'EXISTS (SELECT 1 FROM mench.active_links m WHERE m.intent_in = l.intent_in AND m.entity_in = :check AND m.entity_out IS NULL AND m.intent_out IS NULL)', given: { check } }, 'count(*)::int AS n');
    const tree = await client.tree(full, await client.head(full, base)), all = partsOf(tree.files), each = Math.min(READS.most, parseInt(says && says.value, 10) || READS.usual, all.length);
    // each run goes on where the parts read before it ended, and begins again after the last part
    const read = Array.from({ length: each }, (_, i) => all[(n + i) % all.length]);
    let files = new Map();
    for (const path of [...read.map(u => u.path), 'tray.js']) if (!files.has(path) && tree.files.has(path)) files.set(path, await client.blob(full, tree.files.get(path).sha));
    const reply = (await types()).byId.get(ANSWERS[0]), mark = reply ? (reply.prefix || '') + reply.sign : '', [about] = await mench.entities(q, { id: check }, 'handle');
    const answers = await Promise.all(read.map(async u => {
      let answer = null;
      try {
        const made = await ai.aside(site, me, { app: model.app.handle, model: model.model || '', title: Sx('SayTheCodeCheckOfPartOf0hdx', "The code check of {}, part {} of {}", u.path, u.part, u.of),
          system: skill('CheckAPartOfTheCode', { path: u.path, part: u.part, parts: u.of, rules }), text: slice(files.get(u.path) || '', u.part, u.of),
          refs: [about.handle], limits: [';@' + me.id], more: mark ? [mark + loop.hashtag] : [], reshape: said => { answer = answerOf(said); return answer ? writeUp(answer) : ''; } });
        return { u, answer, made };
      } catch (e) {
        if (!(e instanceof pub.Say)) console.error('[loops] #' + loop.hashtag + ' did not check ' + u.path + ': ' + String(e && e.message).slice(0, 200));
        return { u, why: e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time") };
      }
    }));
    const commits = [], left = [];      // a commit for each part whose changes can be made: what they are, what they do and the model that wrote them
    for (const { u, answer, why, made } of answers) {
      if (!answer) { trouble.push(Sx('SayWasNotChecked2oaq', "{} was not checked: {}", u.path, why)); continue; }
      left.push(...answer.left);
      const mine = answer.changes.filter(c => mayChange(c, u.path, tree.files));
      if (mine.length < answer.changes.length) trouble.push(Sx('SayAChangeToAnotherFileWasLeftOut03u0', "{}: a change to another file was left out", u.path));
      if (!mine.length) continue;
      const done = apply(files, mine);
      if (done.why) { trouble.push(done.why); continue; }
      files = done.next; commits.push({ path: u.path, changes: mine, says: answer.says || u.path, by: (made.by && made.by.name) || model.name || model.handle });
    }
    const branch = BRANCH + new Date(now()).toISOString().slice(0, 16).replace(/\D/g, ''), committed = [];
    const signed = by => ({ signs: Sx('SayRunByTheLoopOfOnMench6irm', "Run by the {loop} #{} of @{} on {Mench}", loop.hashtag, me.handle) + (by ? '\nCo-Authored-By: ' + by : '') });
    // one commit at a time, the first making the branch: one that GitHub will not take leaves the others
    for (const c of commits) try {
      const commit = does('commit_changes'), planned = await commit.plan(client, { repository: full, branch, from: base, says: c.says, changes: c.changes }, signed(c.by));
      await commit.run(client, planned.with);
      committed.push(c);
    } catch (e) {
      if (!(e instanceof PmsError)) throw e;
      trouble.push(Sx('SayTheChangeWasNotCommitted8syn', "{}: the change was not committed: {}", c.path, e.message));
    }
    if (committed.length) {
      const title = committed.map(c => c.says).join('; ').slice(0, 120);
      const body = [...committed.map(c => c.says), ...left.map(x => Sx('SayForYouToDecide0wqx', "For you to decide: {}", x))].join('\n');
      const request = does('open_pull_request'), asked = await request.plan(client, { repository: full, from: branch, into: base, title, says: body }, signed());
      const out = await request.run(client, asked.with);
      found.push(Sx('SayChangedTheCodeForYouToMerge8bfj', "changed the code, for you to merge: {} {}", title, out.address || out.said));
    } else if (answers.some(a => a.answer) && !answers.some(a => a.answer && a.answer.changes.length)) found.push(Sx('SayNothingToChangeInWhatWasRead58c0', "nothing to change in what was read"));
    const readSaid = answers.filter(a => a.answer).map(a => Sx('SayPartOf3t5e', "{}, part {} of {} (#{})", a.u.path, a.u.part, a.u.of, a.made.hashtag));
    if (readSaid.length) found.push(Sx('SayRead3pn4', "read {}", readSaid.join(', ')));
    found.push(...left.slice(0, 5).map(x => Sx('SayForYouToDecide0bax', "for you to decide: {}", x)));
    return { found, trouble };
  }
  return { loopRun };
};
Object.assign(module.exports, { partsOf, slice, answerOf, apply, mayChange, BRANCH });
