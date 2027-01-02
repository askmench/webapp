// App 3904406 on mench.com: Loops (@Loops). How a loop changes the code: what its part that checks the code (apps/3904406.codecheck.js) and the one that repairs errors (apps/3904406.repair.js)
// have in common. What Mench is, in full: https://mench.com/about
//
//   as whom   as whoever wrote the loop, with what they connected: an AI model with their own key, which the loop may name, and GitHub. The loop names the repository, or the connection where that reaches one
//             repository, with Read and write
//   where     what it did goes on a branch of that run, a commit for each thing, with one pull request. Of the files there a model changes only those it was shown, and the tray, each by passages that stand in it
//             once; it never reads or changes a test, the schema or what guards people (NEVER); a test it writes is a new one
//   live      a loop that references @GoesLiveOnceTested puts them live by itself (settle, looked at every two minutes by JobCodeOnItsWay). Each change is looked at a second time first
//             (#LookTwiceAtAChangeToTheCode), with where each name that is new to its file is made, and one that touches who may see or do something is left to a person. GitHub runs every test on them (.github/workflows/trial.yml, tools/trial.js) and
//             leaves on the branch those with which all of them pass; these are merged. Where the tests of the live code fail then and did not before, all of it is taken back. Pause the loop, or take
//             that reference out, and nothing more goes live
//   or not    without that reference nothing reaches the branch the site runs until its writer merges it, and while a pull request waits no model is asked. One that failed its tests is closed
'use strict';
const vm = require('vm'), crypto = require('crypto');
const mench = require('../interactions'), pub = require('../publish'), defaultBorn = require('../born');
const { INTENT, ENTITY, LISTED_INTENT: LISTED } = require('../ids');
const { ANSWERS } = require('../readers');
const { objectIn } = require('./5699954'), RT = require('./3900252.ratings'), { inert } = require('./7663199');      // (inert: no sign in what a model wrote references anything)
const { PmsError } = require('./43017'), code = require('./6287.code');
const Sx = require('../say');
const skill = require('../skills').reads({ LookTwiceAtAChangeToTheCode: { needs: 'path, says', holds: ['"wrong"', '"change"', '"why"'] } });

const READS = require('../numbers')({ part: 'CharactersOfCodeInOneQuestion' });
const N = Number, RULES = '#buildmenchbytheserules', HOUR = 3600000;
// what is never read: tests, the schema and the tools, the site key and the keys members make (3901691), who may read and do what (10957: whom each thing of the site is open to), and the tray, which
// every change may add to. Nor what a change that nobody has read could do most harm in, every file of it (`of`): passwords (5840354) and Mench for Chrome, which fills them in (7722704, extension/), a link that signs somebody
// in (27238.link), and erasing somebody, which nobody can take back (7663199.erase)
const NEVER = { folders: ['db', 'tools', 'node_modules', 'extension'], files: ['sitekey.js', '3901691.js', 'rights.js', 'readers.js', 'limits.js', '10957.js', 'tray.js'], of: /^(?:5840354|7722704|27238\.(?:page\.)?link|7663199\.(?:page\.)?erase)\./ };
const isRead = path => { const folders = path.split('/'), name = folders.pop(); return name.endsWith('.js') && !name.endsWith('.test.js') && !NEVER.files.includes(name) && !NEVER.of.test(name) && !folders.some(f => NEVER.folders.includes(f)); };

// What some words add up to: how a part is known again
const sum = words => parseInt(crypto.createHash('sha1').update(words).digest('hex').slice(0, 13), 16);
// A file in parts, every line of it once. A part ends where a line says so by what it adds up to, not by its place: so what is changed in one part leaves the others as they were, and they are not
// read again for it
function cut(words) {
  const out = []; let now = [], size = 0; const end = () => { if (now.length) out.push(now.join('\n')); now = []; size = 0; };
  for (const line of words.split('\n')) { if (size && size + line.length >= READS.part) end(); now.push(line); size += line.length + 1; if (size >= READS.part * 0.75 && sum(line) % 16 === 0) end(); }
  end(); return out;
}
// What a model would change, as its answer says it: passages of a file and what takes their place, or a new file whole
const changesIn = j => (Array.isArray(j.changes) ? j.changes : []).filter(c => c && typeof c.path === 'string').map(c => typeof c.find === 'string' && typeof c.replace === 'string' ? { path: c.path, find: c.find, replace: c.replace }
  : typeof c.content === 'string' ? { path: c.path, content: c.content } : null).filter(Boolean);
// What it may change, having been shown parts of the files `shown`: passages of those and of the tray, and a test that is not there yet. A file it saw a part of is never given whole
const mayChange = (c, shown, files) => shown.includes(c.path) || c.path === 'tray.js' ? c.find !== undefined
  : c.content !== undefined && /^[A-Za-z0-9_./-]+\.test\.js$/.test(c.path) && !c.path.includes('..') && !files.has(c.path);
// A line of an answer
const line = (s, most = 300) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, most);
// A line as it stands among others in one sentence, and the first of several
const bare = s => String(s || '').replace(/[.\s]+$/, ''), firstLine = s => String(s || '').split('\n')[0];
// What a second look says is wrong with the changes it was shown, each in one line: [] where nothing is, null where the answer cannot be read
function wrongIn(said) { const j = objectIn(said); return j && Array.isArray(j.wrong) ? j.wrong.filter(Boolean).map(w => (N(w.change) || '?') + ': ' + bare(String(w.why || '').replace(/\s+/g, ' ').slice(0, 300))) : null; }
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
  for (const c of changes) try { if (/\.json$/.test(c.path)) JSON.parse(next.get(c.path)); else new vm.Script('(async function () {\n' + next.get(c.path) + '\n})'); }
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

// The names these changes bring into a file that did not have them: those the code gives things, without the words in a text, what every JavaScript has, and the fields of something (a number of ids.js is one: ID.NAME)
function newNames(changes, files) {
  const bare$ = s => String(s).replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, ' ').replace(/\/\/[^\n]*/g, ' '), out = new Set();
  for (const c of changes) { const had = (files.get(c.path) || '') + ' ', now$ = bare$(c.content ?? c.replace); for (const m of now$.matchAll(/(?<![.\w$])(ID\.[A-Z][A-Z0-9_]+|[A-Za-z_$][\w$]{2,})(?![\w$])(?!\s*:)/g)) if (!had.includes(m[1]) && !(m[1] in globalThis) && (/[A-Z_$]/.test(m[1].slice(1)) || now$[m.index + m[1].length] === '(')) out.add(m[1]); }
  return [...out].slice(0, 12);
}
// The handles these changes name in a text of the code, that their file did not name before: each could be an entity on Mench, which no line of the code makes
function handlesIn(changes, files) {
  const out = new Set();
  for (const c of changes) { const had = files.get(c.path) || ''; for (const m of String(c.content ?? c.replace).matchAll(/(['"`])([A-Z][A-Za-z0-9]{3,63})\1/g)) if (!had.includes(m[2])) out.add(m[2]); }
  return [...out].slice(0, 24);
}
// Where each of these is made in the code as it runs here, as a line of its own: whoever looks at a change sees a few lines of it alone
function madeAt(names, lines) {
  const esc = s => s.replace(/[$.]/g, '\\$&'), left = new Map(names.map(n => [n, n.startsWith('ID.') ? new RegExp('\\b' + esc(n.slice(3)) + ': \\d') : new RegExp('(?:\\b(?:const|let|function|class)\\s+' + esc(n) + '|[,{]\\s*' + esc(n) + '\\s*=)(?![\\w$])|^\\s*(?:async\\s+)?' + esc(n) + '\\s*\\(.*\\{|[\\s,{]' + esc(n) + ':\\s*(?:async\\b|\\(|[\\w$]+\\s*=>)')])), out = [];
  for (const [path, l] of lines) { for (const [n, re] of left) if (l.includes(n.replace('ID.', '')) && (!n.startsWith('ID.') || path === 'ids.js') && re.test(l)) { const at = l.search(re); out.push([n, path, l.slice(Math.max(0, at - 20), at + 180).trim()].join(' | ')); left.delete(n); } if (!left.size) break; }
  return [...out, ...[...left.keys()].map(n => n + ' | ' + Sx('SayNowhereInTheCode6la5', "nowhere in the code"))];
}

module.exports = ({ q, pool, ai, acts, pms, documents, born = defaultBorn, now = Date.now, types = () => pub.types(q), here = code.lines }) => {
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
  const ids = () => born.idsOf(q, ['GoesLiveOnceTested', 'CodeOnItsWay']);
  // whether what this loop changes goes live by itself: it says so by a reference
  const byItself = async (loop, live) => !!live && (await mench.links(q, { intent_in: loop.intent, entity_in: live, entity_out: mench.NONE, intent_out: mench.NONE }, 'id', '', 1)).length > 0;
  // whose work a commit is, at its foot: the loop, by its address. At GitHub @somebody is somebody else, so nobody is named there by a sign
  const ranBy = (site, loop) => Sx('SayRunByTheLoopOnMench6ipz', "Run by the {loop} {} on {Mench}", 'https://' + site.host + '/' + loop.hashtag);
  /* One run of a loop that changes the code. `branch`: what its branches begin with, `about`: the entity that says what the loop does, `since`: the minute of the run →
       stop                       why no model is asked now: a pull request of this loop waits for its writer. Else
       found                      what was done before anything was asked: one that failed its tests was closed
       client, full, tree, base   GitHub, the repository, its files as they are now, and the branch the site runs
       alone                      whether what passes every test goes live by itself
       rules()                    Mench's rules as text
       ask(title, system, text, reshape, more)     an answer of the loop's model, written under the loop for its writer alone: { id, hashtag, by, cost }. more(): lines that reference something besides
       think(system, text)        one that nothing holds yet: { text, by, cost, lines: what it took }. note(title, words, by, took) writes what came of several under the loop, as the model, with what all of them took
       twice(path, says, changes, files, ask)     a second look at changes: what is wrong with them, [] where nothing is. ask(system, text, read): how it is asked
       commit(says, changes, by)  them on the branch, as a commit of their own, by the model `by`
       request(many, more)        all that stands on the branch in one pull request, and what is said of it; '' where nothing stands there. many(n): its title where there are several, more: lines for whoever reads it */
  async function work(site, me, loop, { branch, about, since }) {
    const { goesliveoncetested: live, codeonitsway: way } = await ids(), { client, repo, does } = await repositoryOf(me, loop), full = repo.full_name, base = repo.default_branch, rp = client.rp(full), alone = await byItself(loop, live), found = [];
    const open = alone ? null : (await client.call('GET', rp + '/pulls?state=open&per_page=100') || []).find(p => String((p.head && p.head.ref) || '').startsWith(branch));
    if (open && !(await failed(client, full, open.head.sha))) return { stop: Sx('SayPullRequestWaitsToBeMergedOrClosedSoNoAIMode0d5t', "pull request #{} waits to be merged or closed, so no {AI model} was asked: {}", N(open.number), String(open.html_url || '')) };
    if (open) {
      await client.call('PATCH', rp + '/pulls/' + N(open.number), { state: 'closed' });
      found.push(Sx('SayClosedPullRequestWhichFailedItsTests1mxj', "closed pull request #{}, which failed its tests: {}", N(open.number), String(open.html_url || '')));
    }
    const model = await modelOf(me, loop); if (!model) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstTheCodeIs24ig', "connect {an AI model} with your own key first: the code is read with it"));
    const tree = await client.tree(full, await client.head(full, base)), reply = (await types()).byId.get(ANSWERS[0]), mark = reply ? (reply.prefix || '') + reply.sign : '', [its] = await mench.entities(q, { id: about }, 'handle'), on = branch + new Date(since).toISOString().slice(0, 16).replace(/\D/g, '');
    // (as many answers as Mench lets a loop ask for, however many a member may ask for in an hour)
    const ask = (title, system, text, reshape, more = () => []) => ai.aside(site, me, { app: model.app.handle, model: model.model || '', title, system, text, reshape, refs: [its.handle], limits: [';@' + me.id], more: said => [...more(said), ...(mark ? [mark + loop.hashtag] : [])], may: () => true });
    async function think(system, text) { const r = await ai.converse(site, me, { app: model.app.handle, model: model.model || '', work: loop.intent, system, text }); if (r.error) throw new pub.Say(r.error); return r; }
    async function note(title, words, by, took) {
      const [who] = await mench.entities(q, { id: me.id }, 'handle'), text = [inert(line(title, 140)), inert(words), '', '@' + its.handle, ...RT.addLines(took), ...(mark ? [mark + loop.hashtag] : []), ';@' + who.handle].join('\n');
      return pub.isLimited(await pub.parse(q, text)) ? pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text, trusted: true }) : null;      // (what went wrong is for the loop's writer alone to read)
    }
    // (an entity a change names is made by no line of the code: where Mench holds one that was born with that handle, that is said beside where the names are made)
    async function twice(path, says, changes, files, ask) { let wrong = null; const names = newNames(changes, files), named = handlesIn(changes, files), has = named.length ? await born.idsOf(q, named).catch(() => ({})) : {}, held = named.filter(h => has[h.toLowerCase()]).map(h => h + ' | ' + Sx('SayAnEntityOnMench3sk7', "{an entity} on {Mench}"));
      await ask(skill('LookTwiceAtAChangeToTheCode', { path, says }), beside(changes, files) + (names.length || held.length ? '\n\nWHERE THE NAMES THEY BRING IN ARE MADE:\n' + [...madeAt(names, here()), ...held].join('\n') : ''), said => { wrong = wrongIn(said); return wrong && (wrong.join('\n') || Sx('SayNothingIsWrongWithIt8f52', "Nothing is wrong with it.")); }); return wrong; }
    const signed = by => ({ signs: ranBy(site, loop) + (by ? '\nCo-Authored-By: ' + by + ' <noreply@' + site.host + '>' : '') });
    // (`by` false: no model made it, the loop did by itself)
    async function commit(says, changes, by) { const act = does('commit_changes'), planned = await act.plan(client, { repository: full, branch: on, from: base, says, changes }, signed(by === false ? '' : (by && by.name) || model.name || model.handle)); await act.run(client, planned.with); }
    async function request(many, more = []) {
      const made = (await client.head(full, on).catch(e => { if (e instanceof PmsError) return ''; throw e; })) ? ((await client.call('GET', rp + '/compare/' + base + '...' + on)).commits || []).map(c => firstLine(c.commit && c.commit.message)) : []; if (!made.length) return '';
      const title = made.length === 1 ? made[0].slice(0, 120) : many(made.length), act = does('open_pull_request'), asked = await act.plan(client, { repository: full, from: on, into: base, title, says: [...made, ...more].join('\n') }, signed()), out = await act.run(client, asked.with), pull = N(String(out.address || '').split('/').pop());
      if (alone && way && pull) await mench.write(q, site.id, me.id, LISTED, { entity_out: way, intent_out: loop.intent, num: pull });
      return alone ? Sx('SayChangedTheCodeWhatPassesEveryTestGoesLiveByI7vck', "changed the code: {}. What passes every test goes live by itself: {}", title, out.address || out.said) : Sx('SayChangedTheCodeForYouToMerge8bfj', "changed the code, for you to merge: {} {}", title, out.address || out.said);
    }
    return { found, client, full, tree, base, alone, ask, think, note, twice, commit, request, rules: () => rulesOf(site, me) };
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
        const m = await client.call('PUT', pull + '/merge', { merge_method: 'merge', sha: head, commit_title: changes.length === 1 ? changes[0] : firstLine(p.title), commit_message: changes.join('\n') + '\n\n' + signs })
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
  return { work, settle, waiting, modelOf, modelsOf };
};
Object.assign(module.exports, { isRead, sum, cut, changesIn, mayChange, line, bare, wrongIn, apply, guards, beside, newNames, madeAt, handlesIn });
