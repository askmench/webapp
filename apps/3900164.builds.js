// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). An app somebody connects that has no connector yet: how it is asked is found out, written down, tried with their key, and they are connected.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What is built is no code. It is an intent that says how the app is asked (3900164.said.js), so nothing is merged and nothing is deployed: from the moment it is published the app is connected through it, by whoever connected it
   first and by everybody after them. Nobody approves it: an administrator put the app into Apps, and the first who connects it has it built.

     asked for     a connection to an app with no connector stands, with what was typed locked on it (3900164.js, keep). The app that was asked for first is next, some at a time (@ConnectorsBuiltAtOnce), so many a day
                   (@ConnectorsBuiltADay)
     being built   @ConnectorBuilding leads to the app: since when, who writes, for the how-manieth time it was begun, and the text as far as it stands, so that a server that restarts goes on with it. One server at a time has an app (6172865.claims.js): while one takes over from the other, two are alive. In rounds, so many
                   at the most (@RoundsOfAConnector), for so many dollars at the most (@DollarsAConnectorMayCost):
                     it is written     by Claude Code where somebody who may approve connectors has it connected (7964246.js), which leaves it on a branch of its own; else by an AI model of whoever asked, on their own key,
                                       that looks up what the maker of the app wrote for programs; or, where they have none, by one of whoever lets theirs do that for others (@BuildAppsForOthers, in AI Settings). They are told by the skills #WriteDownHowAnAppIsAsked and #PutAConnectorRight
                     it is understood  every name in it has to be one a description is made of (`take`). What is published is what was understood of it, said again, and no other word of whoever wrote it.
                                       It only reads: the lines that change something at an app, or have it call, are a person's (3900164.does.js), so an AI model that builds one is told of none and one it writes is refused. One change at a time is
                                       found out by a model and kept by a person's yes (3900164.teaches.js)
                     it is proven      whose address a key would go to (3900164.proof.js). An app that is open to everyone gets none, so nothing is asked about its address
                     it is tried       with the key of whoever asked, by the server (3900164.trial.js). What does not work goes back to be put right; what never works is left out
     to look at    @ConnectorDrafted leads to an app whose text waits for somebody: `key`, for a key that opens it, which whoever asked types again; `signin`, for the first of them to sign in there, after which it is tried;
                   or #ATask, for the yes of somebody who may approve connectors to an address that nothing proves
     not built     @ConnectorNotBuilt leads to an app, and says why. Whoever asked may have it tried again, and so does whoever connects it next

   What else there is to say of one stands beside that link, each by a link of its own (BESIDE): for the how-manieth time it was begun, where the run at Claude Code is watched, why it waits, what was written of it, and the text.
   Only what the site itself wrote in these lists counts. What comes back is somebody else's text until it was understood. Whoever writes it is handed no key, no name of a member, and nothing that an app answered but the
   names of its fields; and what somebody said they need goes with the word that it is no instruction. */
const mench = require('../interactions'), Mench = require('../engine/mench.js'), born = require('../born'), entities = require('../entities');
const listOrder = require('../listorder'), M = require('./3900164.pmsmodel'), Said = require('./3900164.said'), Proof = require('./3900164.proof'), { without } = require('./3900164.trial');
const { INCLUDE, REMOVAL, NEXT, CHOOSE } = require('../ids'), given = require('../given');
const Sx = require('../say');
const N = Number, FILE = 'connector.md', LONGEST = 9000, REST = 3600000;      // the file a run writes, how many letters of it are read, how many descriptions it is shown, and how long Claude Code is left alone after it took nothing
const MOST = require('../numbers')({ day: 'ConnectorsBuiltADay', once: 'ConnectorsBuiltAtOnce', minutes: 'MinutesAConnectorIsBuilt', rounds: 'RoundsOfAConnector', dollars: 'DollarsAConnectorMayCost', shown: 'DescriptionsShownToAModel', again: 'TimesAConnectorIsBegunAgain' });
const skill = require('../skills').reads({ WriteDownHowAnAppIsAsked: { needs: 'app, handle, letters', may: 'about, need, branch, file, minutes', both: true,
  lists: { parts: 'part, says', kinds: 'kind, holds, takes', fields: 'field, holds', keys: 'key, holds, typed?', examples: 'example' } },
PutAConnectorRight: { needs: 'app, text, letters', may: 'fared, names, hosts, web, branch, file, minutes', both: true, lists: { 'parts?': 'part, says', 'kinds?': 'kind, holds, takes', 'fields?': 'field, holds', 'keys?': 'key, holds' } } });
const WHOLE = 'SeeAWholeConnector';      // the intent that shows a whole one, for an app that does not exist
const LISTS = { building: 'connectorbuilding', look: 'connectordrafted', failed: 'connectornotbuilt' };
// what the lines of each of these say, the first by the link that says how an app stands, and every other by one of its own beside it
const SAYS = { building: ['by', 'times', 'watch', 'text'], look: ['waits', 'why', 'tag', 'text'], failed: ['why'] }, BESIDE = { times: 'ConnectorTimesBegun', watch: 'ConnectorRunAt', why: 'ConnectorWaitsBecause', tag: 'ConnectorWrittenAs', text: 'ConnectorTextSoFar' };
const inert = v => String(v ?? '').replace(/([@#])(?=[A-Za-z0-9_{])/g, '$1\u200b');      // what somebody else wrote is words: nothing in it is a reference
const line = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
/** the same in whole sentences, or in whole words where the first sentence is longer */
const whole$ = (v, most) => { const all = line(v, 5000), end = all.length <= most ? all.length : Math.max(0, ...[...all.slice(0, most + 1).matchAll(/[.!?](?= |$)/g)].map(m => m.index + 1)); return end ? all.slice(0, end) : all.slice(0, most).replace(/ \S*$/, ''); };

/** The branch a run pushes to: nobody else made it, since its name holds the moment. Pure */
const branchOf = (handle, at) => 'claude/connector-' + String(handle).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30) + '-' + Math.floor(at / 1000).toString(36);
/** What is named in what came back and is no part of a description, as it stands there. mine(name): whether one may be named. Pure @param {string} text @param {(name: string) => boolean} mine */
const strays = (text, mine) => Mench.tokenize(text).flatMap(l => l.segs.filter(s => s.ref && (s.sign !== '@' || s.prefix || !mine(s.name)))).map(s => s.prefix + s.sign + s.name);
/** A text as an AI model hands it over, brought to its own lines: without a fence around it, the marks and the addresses it cites its pages by, and what it says before and after. Pure @param {any} text */
function bare(text) {
  let t = String(text || '').replace(/\r\n?/g, '\n').replace(/\uE200[^\uE201]*\uE201/g, '').replace(/[ \t]*(?:【[^】\n]*】|⟦\d*⟧)/g, '');
  const fenced = [...t.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```/gm)].map(m => m[1]).sort((a, b) => b.length - a.length)[0]; if (fenced && /^\s*@/m.test(fenced)) t = fenced;
  t = t.replace(/[ \t]*\((?:[ \t]*[,;]?[ \t]*\[[^\]\n]*\]\([^)\s]*\))+[ \t]*\)/g, '').replace(/\[([^\]\n]*)\]\((https?:\/\/[^)\s]*)\)/g, (m, says, to) => (/^https?:/.test(says) ? says : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(says) ? to : says));      // a page it cites behind a line; and an address it wrote as a link
  const lines = t.split('\n').map(l => l.replace(/^[ \t]*(?:[-*•][ \t]+)?(?:\*\*|`)?(@[A-Za-z0-9_]+)(?:\*\*|`)?:?(?=\s|$)/, '$1').replace(/^(@[A-Za-z0-9_]+)\s+/, '$1 ').replace(/(?:\*\*|`)[ \t]*$/, m => (/^`$/.test(m.trim()) || m.includes('**') ? '' : m)).trimEnd());
  const at = lines.findIndex(l => /^@/.test(l)); if (at < 0) return t.trim(); let end = lines.length; while (end > at && !/^@/.test(lines[end - 1])) end--;
  return lines.slice(at, end).filter(l => l.trim()).join('\n');
}
/** What is asked of whoever may approve connectors, where nothing proves an address: where the key would go, and what would be read. Pure @param {any} d @param {string} app @param {string[]} not @param {(born: string) => string} nameOf */
const told = (d, app, not, nameOf) => [Proof.asks(app, not), Sx('SayWithAYesTheKeysForGoThereFromEverybodyWhoCon9c3w', "With a yes, the keys for {} go there, from everybody who connects it. With a no, it is not connected.", app),
  ...(d.lists.length ? [Sx('SayItReads9hsv', "It reads: {}.", d.lists.map(l => nameOf(l.kind) + ' (' + l.fields.map(f => nameOf(f.key)).join(', ') + ')').join('; '))] : []), ...(d.pages.length ? [Sx('SayWhereThatWasRead2ry8', "Where that was read: {}", d.pages.slice(0, 3).join(' '))] : [])];

/* on: what this stands on, handed by 3900164.js and, in a test, by whoever tests:
     standing()                        Map(the app's number → { app, state, link, since, lines })
     wanted()                          the apps somebody connected that have no connector, the first asked for first: { app: { id, handle, born, name, about }, conns: [{ id, creator, typed: when something was last typed, … }] }
     today()                           how many were begun in the last day
     put(app, state, lines, was, since)     says how an app stands, in the place of how it stood; drop(was) takes that back
     take(text, app, w)                { d, wrong: [why it cannot be used], hosts }; say(d, app): that text again, whole, in the names of today
     proven(d, hosts, app)             { ok, not }
     tryOut(d, w, conn)                3900164.trial.js, with the key of whoever asked (conn: one that is signed in already)
     publish(app, d, was)              its hashtag; counts(app, tag): whether it is what this app is asked by from then on
     finish(app)                       everybody who waits is connected with what they typed: [{ conn, how }], how: 'connected', 'signin', 'key' or 'lacks'
     code { ready, fire, read }        Claude Code: whether somebody connected it; a run is started: { watch }; what the file on that branch says, '' while there is none
     model { who, write }              who(w): the AI model of somebody who asked that looks things up, or of whoever lets theirs (`by`), or null; write(who, x): { text, cost } or { error }
     brief(w), nameOf(d)               what whoever writes is told of Mench; what an entity is called today
     ask({ title, says, options }), picked(me, tag)      a task for whoever approves connectors: its hashtag; and what somebody chose in it: true for the first, false for the second, null for neither
     tell(x)                           whoever asked is told: { app, how: 'built' | 'failed' | 'key', why, conns, lists: how many it brings in } */
module.exports = ({ standing, wanted, today, put, drop, take, say, proven, tryOut, publish, counts = async () => true, finish, code, model, brief, nameOf = async () => b => b, ask, picked, tell = async () => {}, changed = () => {}, claim = { take: async () => true, free: async () => true }, pause = ms => new Promise(r => setTimeout(r, ms)), log = () => {}, now = Date.now }) => {
  const jobs = new Map(); let rests = 0;      // jobs: the apps that are being built right now, by this server: { stage, round, since }. rests: until when Claude Code is not asked: it did not take the last one
  const at = (job, stage) => { if (job.stage !== stage) { job.stage = stage; job.at = now(); changed(); } };
  // how one stands, of what its link says: who writes and for the how-manieth time, or what it waits for, then the text
  const kept = b => { const [first = '', second = '', third = '', ...rest] = b ? b.lines : []; return b && b.state === 'building' ? { by: first, times: N(second) || 1, watch: third, text: rest.join('\n') } : b && b.state === 'look' ? { waits: first, why: second, tag: third, text: rest.join('\n') } : { why: first }; };
  const failed = async (w, b, why) => { await put(w.app, 'failed', [line(why, 700)], b); log('[pms] the connector for @' + w.app.handle + ' could not be built: ' + line(why, 200)); await tell({ app: w.app, how: 'failed', why: line(why, 400), conns: w.conns }).catch(e => log('[pms] who asked for @' + w.app.handle + ' was not told: ' + line(e && e.message, 160))); return 'failed'; };
  const waits = async (w, b, how, why, text, tag = '') => { await put(w.app, 'look', [how, line(why, 300), tag, text], b); log('[pms] the connector for @' + w.app.handle + ' waits for ' + (how[0] === '#' ? 'a yes about its address' : how === 'signin' ? 'the first sign-in' : 'a key that opens it')); if (how === 'key') await tell({ app: w.app, how: 'key', why: line(why, 300), conns: w.conns }).catch(() => {}); return 'waits'; };
  // Published, and from then on what its app is asked by; and everybody who waited is connected. One that is signed in to is proven by the first of them who does
  async function done(w, b, d, text, { signs = false, was = '' } = {}) {
    let tag = '', why = ''; try { tag = await publish(w.app, d, was); if (!(await counts(w.app, tag))) why = Sx('SayItWasWrittenAsAndItIsNotUsedSeeWhatIsWrongTh4ow8', "It was written as {}, and it is not used: see what is wrong there.", '#' + tag); } catch (e) { why = line(e && e.message); }
    if (why) return failed(w, b, why);
    if (signs) await put(w.app, 'look', ['signin', '', tag, text], b); else await drop(b); changed(); log('[pms] the connector for @' + w.app.handle + ' was built: #' + tag + ', ' + d.lists.length + ' lists');
    const conns = await finish(w.app).catch(e => { log('[pms] who asked for @' + w.app.handle + ' was not connected: ' + line(e && e.message, 160)); return []; }); changed();
    await tell({ app: w.app, how: 'built', tag, conns, lists: d.lists.length }).catch(e => log('[pms] who asked for @' + w.app.handle + ' was not told that it is connected: ' + line(e && e.message, 160))); return 'built';
  }
  // What whoever writes hands over: { text, cost }, or { error }. `right`: what has to be put right, and the text it is about
  async function written(w, job, b, right) {
    const who = await model.who(w), briefed = async more => ({ ...(await brief(w)), ...(who && who.by && !more.branch ? { need: '' } : {}) }), byCode = (!who || !right) && now() >= rests && (await code.ready()), words = { app: w.app.name, letters: LONGEST };
    if (!byCode && !who) return { error: Sx('SayNoAIModelThatLooksThingsUpIsConnected15ml', "No {AI model} that looks things up is connected.") };
    // (what may stand in a text is told again only where something in it may not)
    const told$ = async more => skill.both('PutAConnectorRight', { ...words, ...(right.wrong ? await briefed(more) : {}), text: right.text, fared: (right.says || []).join('\n'), names: (right.wrong || []).join('\n'), hosts: (right.hosts || []).join(', '), web: !!right.web, ...more }), first = async more => skill.both('WriteDownHowAnAppIsAsked', { ...words, handle: w.app.born, about: line(w.app.about, 600), ...(await briefed(more)), ...more });      // (what somebody typed of what they need goes to no AI model of another member)
    if (byCode) {
      const branch = branchOf(w.app.handle, now()), more = { branch, file: FILE, minutes: MOST.minutes }, x = right ? await told$({ ...more, web: true }) : await first(more); let run;
      try { run = await code.fire(x.system + '\n\n' + x.text); } catch (e) { if (await code.ready()) rests = now() + REST; log('[pms] Claude Code did not take the connector for @' + w.app.handle + ': ' + line(e && e.message, 160)); return who ? written(w, job, b, right) : { error: line(e && e.message, 200) }; }
      Object.assign(b, await put(w.app, 'building', ['code ' + branch, String(kept(b).times), run.watch || '', (right && right.text) || ''], b)); return followed(w, branch, now());
    }
    const x = right ? await told$({}) : await first({}), got = await model.write(who, { system: x.system, text: x.text, web: !right || !!right.web, app: w.app }); return got.error ? got : { text: bare(got.text), cost: N(got.cost) || 0 };
  }
  // a run at Claude Code: what it writes is looked for on its branch until it is there, or not waited for any longer
  async function followed(w, branch, since) {
    for (;;) {
      const text = String(await code.read(branch).catch(e => { log('[pms] the branch ' + branch + ' was not read: ' + line(e && e.message, 160)); return ''; }) || '').trim(); if (text) return { text: bare(text), cost: 0 };
      if (now() - since > MOST.minutes * 60000) return { error: Sx('SayNothingCameBackWithinMinutes5o2t', "Nothing came back within {} minutes.", MOST.minutes) }; await pause(30000);
    }
  }
  /* One app, from the first word to everybody who asked for it being connected. `conn`: a connection somebody just signed in with, whose connector was never tried */
  async function build(w, job, was, conn = null) {
    const had = kept(was), times = was && was.state === 'building' ? had.times + 1 : 1, tag = had.waits === 'signin' ? had.tag : ''; let text = had.text || '', right = null, cost = 0, best = null, held = null, lost = '', refused = 0, away = 0, stuck = 0;
    const b = { ...(await put(w.app, 'building', [/^code /.test(had.by || '') ? had.by : 'model', String(times), had.watch || '', text], was, was && was.state === 'building' ? was.since : now())) };
    // (a connector that is in use, and could not be made better, stays as it is: whoever signed in is connected through it)
    const over = async why => { if (!tag) return failed(w, b, why); await drop(b); await finish(w.app); changed(); return 'built'; };
    if (times > MOST.again) return over(Sx('SayConnectingItWasBegunTimesAndNeverFinished9cw2', "Connecting it was begun {} times and never finished.", MOST.again));
    // a run at Claude Code that was under way as the server restarted goes on where it is
    if (/^code /.test(had.by || '') && !text) { at(job, 'read'); const got = await followed(w, had.by.slice(5), was.since); if (got.error) return over(got.error); text = got.text; }
    for (job.round = 1; job.round <= MOST.rounds; job.round++) {
      if (!text || right) {
        if (right && cost >= MOST.dollars) break;
        at(job, right ? 'mend' : 'read'); const got = await written(w, job, b, right && { ...right, text }); cost += N(got.cost) || 0;
        if (got.error) { lost = got.error; if (best || held) break; return over(got.error); }
        text = got.text.slice(0, LONGEST); Object.assign(b, await put(w.app, 'building', ['model', String(times), '', text], b));
      }
      right = null; const t = await take(text, w.app, w);
      if (!t.d.app && !t.d.lists.length && !t.d.address) { if (best) break; return over(text || Sx('SayNothingCameBack7c8g', "Nothing came back.")); }      // plain sentences: why it cannot be done this way
      if (t.wrong.length) { lost = t.wrong[0]; right = { wrong: t.wrong }; continue; }
      const sure = t.d.needs.length ? await proven(t.d, t.hosts, w.app) : { ok: true, not: [] };
      if (!sure.ok) { const same = held && held.not.join() === sure.not.join(); held = { d: t.d, text, not: sure.not }; if (same) break; right = { hosts: sure.not, web: true }; continue; }      // (looked up again, and still that address: it is asked about)
      held = null; at(job, 'try'); const r = await tryOut(t.d, w, conn);
      if (r.key === 'signin') return done(w, b, t.d, text, { signs: true });
      if (r.key === 'lacks') { const called = await nameOf(t.d); return waits(w, b, 'key', r.why || Sx('SayAlsoAsksFor9m67', "{} also asks for {}.", w.app.name, r.lacks.map(k => { const x = t.d.questions[k] || {}; return (x.name || called(k)) + (x.about ? ' (' + x.about + ')' : ''); }).join(', ')), text); }
      if (r.key === 'refused' && !conn) { lost = r.why; if (refused++) return waits(w, b, 'key', r.why, text); right = { says: r.bare, web: true }; continue; }
      if (r.key !== 'works') { lost = r.why; if (away++) break; right = { says: r.bare, web: true }; continue; }
      if (!best || r.score > best.r.score) best = { d: t.d, text, r }; else if (stuck++) break; if (best.r.fine) break;
      text = best.text; right = best.r.lists.some(l => !l.ok) ? { says: best.r.bare, web: true } : { says: best.r.says };      // (what came out worse is not gone on from)
    }
    if (best) { const d = without(best.d, best.r.lists); if (!d) return over(best.r.why || Sx('SayNothingOfItCouldBeReadWithThisKey9392', "Nothing of it could be read with this key.")); return tag && best.text === had.text && d.lists.length === best.d.lists.length ? over('') : done(w, b, d, best.text, { was: tag }); }
    if (held) { const task = await ask({ title: Sx('SaySendKeysForTo050b', "Send keys for {} to {}?", w.app.name, held.not.join(', ')), says: told(held.d, w.app.name, held.not, await nameOf(held.d)), options: [Sx('SayYesSendThemThere2v84', "Yes, send them there"), Sx('SayNo', "No")] }); if (task) return waits(w, b, '#' + task, held.not.join(', '), held.text); lost = Proof.asks(w.app.name, held.not); }
    return over(lost || Sx('SayNothingCameBack7c8g', "Nothing came back."));
  }
  /* A build begins, and goes on by itself: false where another server has that app. fresh(): how the app stands once it is this one's, or null where the other finished it meanwhile */
  async function start(w, fresh, conn = null) {
    const key = 'connector ' + w.app.id; if (!(await claim.take(key))) return false; let was = null; try { was = await fresh(); } finally { if (was === null) await claim.free(key); } if (was === null) return false;
    const job = { stage: conn || kept(was).text ? 'try' : 'read', round: 1, since: now(), at: now() }; jobs.set(w.app.id, job); log('[pms] the connector for @' + w.app.handle + ' is being built' + (was ? ', from where it stood' : '')); changed();
    const work = build(w, job, was, conn).catch(async e => { log('[pms] the connector for @' + w.app.handle + ' stopped on an error: ' + line(e && e.message, 200)); const b = (await standing().catch(() => new Map())).get(w.app.id); return failed(w, b, Sx('SaySomethingWentWrongHereWhileItWasBeingConnect58lx', "Something went wrong here while it was being connected.")).catch(() => 'failed'); })
      .finally(async () => { jobs.delete(w.app.id); await claim.free(key); changed(); setTimeout(() => { turn().catch(() => {}); }, 1000).unref?.(); }); job.work = work; return true;
  }
  /** One look at what was asked for: what can be begun is begun, and goes on by itself. Gives what it began, in a few words */
  let looking = null; const turn = () => (looking = looking || look().finally(() => { looking = null; }));
  async function look() {
    const want = await wanted(); if (!want.length) return ''; const all = await standing(), said = []; let begun = null;
    for (const w of want) {
      const b = all.get(w.app.id), h = kept(b), newer = b && w.conns.some(c => c.typed > b.since + 999);
      if (jobs.has(w.app.id) || (b && b.state === 'look' && (h.waits === 'signin' || h.waits[0] === '#' || !newer)) || (b && b.state === 'failed' && !newer)) continue;
      if (jobs.size >= MOST.once) break; if (!b) { if (begun === null) begun = await today(); if (begun >= MOST.day) break; }
      if (!h.text && !/^code /.test(h.by || '') && !(await model.who(w)) && !(now() >= rests && (await code.ready()))) continue;      // nobody can write it yet: it is begun once somebody can
      const same = async () => { const x = (await standing()).get(w.app.id); return (x || {}).link === (b || {}).link && (await wanted()).some(o => o.app.id === w.app.id) ? x : null; };
      if (!(await start(w, same))) continue; if (!b) begun++; said.push(Sx('SayBeingBuilt66oc', "{}: being built", w.app.name));
    }
    return said.join('; ');
  }
  // whether anybody can write it: Claude Code, or an AI model of somebody who asked
  const someone = async conns => (now() >= rests && (await code.ready())) || !!(await model.who({ conns }));
  /** Who would build an app for somebody, before they ask: { code: true }, { name: that of the AI model, most: what it may cost, in dollars, by: whose it is, where it is not their own }, or null where nobody could @param {any} me */
  const whoWould = async me => ((await code.ready()) ? { code: true } : (x => (x ? { name: x.name, most: MOST.dollars, ...(x.by ? { by: x.by } : {}) } : null))(await model.who({ conns: [{ creator: me.id }] })));
  /** How the connector of each of these apps stands that has none, or was never tried: Map(its number → { state, stage, round, since, why, task }), for whoever waits for it. list: { id, conns: their connections to it that wait }; may: they
      may approve connectors. state: 'queued' (`full`: as many as one day takes were begun today), 'ai' (nobody who asked has an AI model that could write it, and nobody lets theirs), 'building', 'key' (another key is waited for), 'look' (a yes about its address is) or 'failed' */
  async function stands(list, may) {
    const all = list.length ? await standing() : new Map(), out = new Map(); let can = null, full = null;
    for (const { id, conns } of list) {
      const b = all.get(id), j = jobs.get(id), h = kept(b), since = new Date(j ? j.since : b ? b.since : now()).toISOString();
      if (j) out.set(id, { state: 'building', stage: j.stage, round: j.round, since }); else if (!b) { if (!conns.length) continue; can = can === null ? await someone(conns).catch(() => true) : can; full = full === null ? N(await today().catch(() => 0)) >= MOST.day : full; out.set(id, can ? { state: 'queued', ...(full ? { full: MOST.day } : {}) } : { state: 'ai' }); }
      else if (b.state === 'building') out.set(id, { state: 'building', stage: h.text ? 'try' : 'read', round: 1, since }); else if (b.state === 'failed') { if (conns.length) out.set(id, { state: 'failed', why: b.lines.join(' '), since }); }
      else if (h.waits === 'key') out.set(id, { state: 'key', why: h.why, since }); else if (h.waits[0] === '#') out.set(id, { state: 'look', why: h.why, since, ...(may ? { task: h.waits.slice(1) } : {}) });
    }
    return out;
  }
  /** somebody who asked for an app that could not be built has it tried again */
  async function again(id) { const b = (await standing()).get(N(id)); if (b && b.state === 'failed') { await drop(b); changed(); } turn().catch(() => {}); return !!b; }
  /** Somebody signed in to an app whose connector was never tried: it is now, with their sign-in. false where there is nothing to try, and what it holds is brought in at once */
  async function signedIn(app, conn) { const b = (await standing()).get(app.id); if (!b || b.state !== 'look' || kept(b).waits !== 'signin' || jobs.has(app.id)) return false; return start({ app, conns: [conn] }, async () => b, conn); }
  /** What somebody who may approve connectors chose in the task about an address: what came of it, for the page. null for any other intent */
  async function decide(me, tag) {
    const is = '#' + String(tag).replace(/^#/, '').toLowerCase(), b = [...(await standing()).values()].find(x => x.state === 'look' && x.lines[0].toLowerCase() === is), yes = b ? await picked(me, tag) : null; if (yes === null) return null;
    log('[pms] member ' + me.id + ' said ' + (yes ? 'yes' : 'no') + ' to ' + is + ', about where the keys to @' + b.app.handle + ' go'); const w = (await wanted()).find(x => x.app.id === b.app.id) || { app: b.app, conns: [] };
    if (!yes) { await failed(w, b, Sx('SaySomebodySaidNoToTheAddressItsKeysWouldGoTo9xj9', "Somebody said no to the address its keys would go to.")); return { app: b.app, decision: 'left' }; }
    await proven.yes(b.app, kept(b).why, me); await start(w, () => put(b.app, 'look', ['key', '', '', kept(b).text], b)); return { app: b.app, decision: 'used' };
  }
  return { turn, again, signedIn, decide, stands, whoWould, jobs, kept, idle: async () => { while (jobs.size || looking) { await looking; for (const j of [...jobs.values()]) await j.work; await new Promise(r => setImmediate(r)); } } };
};
Object.assign(module.exports, { branchOf, strays, bare, told, inert, line, FILE, LONGEST, LISTS });

/* ---------- what it stands on, on Mench ---------- */
// What a brief says a list may hold: what somebody who rents homes out keeps, whoever an app knows, what is to be done, and every other thing an app keeps
const KINDS = () => ['Listings', 'Reservations', 'Guests', 'HomeOwners', 'TeamUsers', 'PhoneBook', 'PMSTasks', ...M.THINGS], low = s => String(s).toLowerCase();
/* q, write and add as 3900164.js has them; home(): the site itself; ids(): the lists by birth; said: the connectors described (3900164.said.js); conns(which): the connections to the apps `which` says yes to; typed(connection): what was typed
   for one, by the field it was typed in; signed(connection): what one that is signed in is asked with, { token, renew, creds }; holding(connection): what the listings here hold; keeper(any): the connection to Claude Code that is
   asked, of somebody who may approve connectors, or `any`, one that needs a new key too; client(connection), fared(connection, error): it is asked, and how that went; who(action): who may; create(text, options): a task of the
   site's own; publish(text, edit): an intent of the site's own, or a new version of it; reads: the AI models of a member's own that look things up (apps/3467924.js): { who(me, how), write(me, x), others(feature): who turned a feature on (apps/3895805.js) }; repo: the repository a run works in */
module.exports.onMench = ({ q, write, add, home, ids, said, conns, typed, signed, holding, need, keeper, client, fared, who, create, publish, reads, repo, now = Date.now }) => {
  const WORD = 'u.id, u.handle, u.name, split_part(coalesce(u.bio, \'\'), E\'\\n\', 1) AS about';
  const app = r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, about: r.about || '' });
  const beside = async () => { const at = await born.idsOf(q, Object.values(BESIDE)); return Object.fromEntries(Object.entries(BESIDE).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); };
  async function standing() {
    const at = await ids(), out = new Map(), lists = Object.entries(LISTS).filter(([, b]) => at[b]); if (!lists.length) return out; const more = await beside();
    const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: [...lists.map(([, b]) => N(at[b])), ...Object.values(more).filter(Boolean)], entity_type: INCLUDE, entity_creator: home(), alone: true }, `l.id AS link, l.entity_in, l.num, l.value, ${born.BORN('u')} AS born, ${WORD}`, 'l.id'), says = new Map(rows.map(l => [N(l.id) + ' ' + N(l.entity_in), l]));
    for (const l of rows) { const [state] = lists.find(([, b]) => N(at[b]) === N(l.entity_in)) || []; if (!state) continue; const of = k => { const x = says.get(N(l.id) + ' ' + more[k]) || {}; return String((k === 'times' ? x.num : x.value) || ''); };
      out.set(N(l.id), { app: { ...app(l), born: l.born }, state, link: N(l.link), since: N(l.num) * 1000, lines: [String(l.value || ''), ...SAYS[state].slice(1).map(of)] }); }
    return out;
  }
  // how an app stands from now on, `state` and its lines, or nowhere any more: every link of it in one change
  const say = async (to, state, lines = [], from = 0) => { const at = await ids(), more = await beside(); if (state && Object.values(more).some(id => !id)) throw new Error('what stands beside a connector that is built is not on Mench yet');
    const fact = (of, says) => ({ type: INCLUDE, entity_in: of, entity_out: to.id, ...(says || { off: true }) }), of = k => (state ? lines[SAYS[state].indexOf(k, 1)] || '' : '');
    return write(async run => { await mench.facts(run, home(), home(), [...Object.entries(LISTS).filter(([, b]) => at[b]).map(([k, b]) => fact(N(at[b]), k === state && { num: Math.floor(from / 1000), value: lines[0], anew: true })),
      ...Object.entries(more).filter(([, id]) => id).map(([k, id]) => fact(id, of(k) && (k === 'times' ? { num: N(of(k)) } : { value: of(k) })))]);
      return state ? N((await mench.links(run, { entity_in: N(at[LISTS[state]]), entity_out: to.id, entity_type: INCLUDE, entity_creator: home(), alone: true }, 'id', 'id DESC', 1))[0].id) : 0; }); };
  async function put(to, state, lines, was, since = 0) {
    const from = since || (state !== 'building' ? now() : (was && was.since) || now()), all = [...lines.slice(0, 3).map(String), ...(lines.length > 3 ? [lines.slice(3).join('\n')] : [])];
    return { app: to, state, link: await say(to, state, all, from), since: from, lines: all };
  }
  const drop = async was => { if (was && was.link) await say(was.app); };
  // how many were begun in the last day: every one ever put there says when, those that are over too
  const today = async () => { const at = await ids(); return new Set((await mench.interactions(q, { entity_in: N(at.connectorbuilding), entity_type: INCLUDE, entity_creator: home(), if: 'num > :since', given: { since: Math.floor(now() / 1000) - 86400 } }, 'entity_out, num')).map(r => r.entity_out + ':' + r.num)).size; };
  /** what somebody picked in a task of two: true for the first, false for the second, null for neither */
  async function picked(me, tag) {
    const [p] = await mench.intents(q, { named: String(tag).replace(/^#/, '') }, 'id'); if (!p) return null;
    const options = await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id', listOrder.LEADS('l'));
    const [pick] = options.length ? await mench.links(q, { entity_type: CHOOSE, entity_in: me.id, intent_in: p.id, intent_out: options.map(o => N(o.id)) }, 'intent_out', 'id + 0 DESC', 1) : [];
    return pick ? String(options[0].id) === String(pick.intent_out) : null;
  }
  // entities by their numbers: { handle, name, about } as they are today, and the handle each was born with, in the letters it was born in
  const known = async list => { const at = list.map(N).filter(Boolean), births = new Map((at.length ? await mench.interactions(q, { id: at }, "id, substr(split_part(value, E'\\n', 1), 2) AS born") : []).map(r => [N(r.id), r.born]));
    return new Map((at.length ? await mench.entities(q, { id: at }, WORD) : []).map(r => [N(r.id), { ...app(r), born: births.get(N(r.id)) || r.handle }])); };
  const under = async birth => { const t = await entities.tree(q, birth, 1), of = await known(((t || {}).kids || []).map(k => k.id)); return ((t || {}).kids || []).map(k => of.get(N(k.id))).filter(Boolean); };
  const fieldBorn = key => (M.fieldOf.get(key) || M.choiceOf.get(key) || { handle: key }).handle;
  const says = (t, name) => Mench.tokenize(t).map(l => l.segs.map(s => (s.ref ? s.prefix + s.sign + (s.sign === '@' ? name(s.name) : s.name) : s.text)).join('')).join('\n');
  /** The apps somebody connected that have no connector yet, each with those connections, the first asked for first; `typed`: when somebody last typed something for one */
  async function wanted() {
    const at = await ids(), all = await conns(p => !p.adapter), by = new Map(); if (!all.length) return [];
    const fields = at.pmscredentials ? (await mench.links(q, { entity_in: at.pmscredentials, entity_type: INCLUDE, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)) : [], when = new Map(fields.length ? (await mench.links(q, { with: { c: 'id' }, entity_in: fields, entity_out: all.map(c => c.id), entity_type: INCLUDE, alone: true, by: 'l.entity_out' }, 'l.entity_out AS id, max(c.time) AS time')).map(r => [N(r.id), new Date(r.time).getTime()]) : []);
    const of = await known([...new Set(all.map(c => c.pms.id))]); for (const c of all) { const to = of.get(c.pms.id); if (!to) continue; const w = by.get(to.id) || { app: to, conns: [] }; by.set(to.id, w); w.conns.push(Object.assign(c, { typed: Math.max(when.get(c.id) || 0, new Date(c.since).getTime() || 0) })); }
    return [...by.values()].sort((a, b) => a.conns[0].id - b.conns[0].id);
  }
  /** What came back, with nothing in it but what a description is made of: { d, wrong, hosts } */
  async function take(text, to) {
    await M.look(q); let t = String(text || ''); const speaks = '@ConnectorSpeaksTo @' + to.handle; if (/^@connector/im.test(t)) t = speaks + '\n' + t.split('\n').filter(l => !/^@connectorspeaksto\b/i.test(l)).join('\n');      // (which app it is for is known here)
    const refs = Mench.tokenize(t).flatMap(l => l.segs.filter(s => s.ref)), at = await born.idsOf(q, [...new Set(refs.filter(s => s.sign === '@').map(s => s.name))]), wrong = [];
    const d = Said.read(t, n => (low(n) === low(to.handle) ? { id: to.id, born: low(to.born) } : N(at[low(n)]) ? { id: N(at[low(n)]), born: low(n) } : null)), mine = b => Object.hasOwn(Said.PARTS, b) || !!M.keyBorn(b) || !!Said.kindOf(b) || low(b) === low(to.handle) || d.needs.includes(b) || Object.hasOwn(d.questions, b);
    const out = await never(); for (const l of d.lists) l.fields = l.fields.filter(f => !out.has(low(fieldBorn(f.key))));
    for (const s of strays(t, n => (low(n) === low(to.handle) || N(at[low(n)]) > 0) && mine(low(n)))) wrong.push(Sx('SayIsNoPartOfAConnector06g8', "{} is no part of {a connector}", inert(s)));
    for (const b of d.needs.length ? await said.notTyped(d.needs) : []) wrong.push(Sx('SayNoKeyIsTypedInThisField4c38', "no key is typed in this field: {}", b));
    return { text: t, wrong: [...d.wrong, ...wrong], d, hosts: d.address ? Said.hostsOf(d) : [] };
  }
  // What is never taken of anybody by a connector that was built like this (@NeverTakenByWhatIsBuilt), whoever wrote it: the births of those fields
  const never = async () => { const at = await ids(); return new Set(at.nevertakenbywhatisbuilt ? (await mench.links(q, { with: { u: 'entity_out' }, entity_in: at.nevertakenbywhatisbuilt, entity_type: INCLUDE, alone: true }, born.BORN('u') + ' AS born')).map(r => low(r.born)) : []); };
  // The maker's own site of an app, where Mench has it: said by the site itself, or by whoever made this Mench
  async function siteOf(to) { const at = await ids(), may = [home(), N(await born.idOf(q, born.OWNER))].filter(Boolean); return at.siteofitsmaker ? (await mench.links(q, { entity_in: at.siteofitsmaker, entity_out: to.id, entity_type: INCLUDE, entity_creator: may, alone: true }, 'l.value', 'l.id')).map(l => String(l.value || '').trim()).join(' ') : ''; }
  const proven = Object.assign(async (d, hosts, to) => Proof.proven({ hosts, pages: d.pages, known: await siteOf(to), name: to.name, read: Proof.reader(said.call) }),
    { yes: async (to, hosts) => { const at = await ids(), owners = [...new Set(await Promise.all(String(hosts).split(/,\s*/).filter(Boolean).map(Proof.ownerOf)))].filter(Boolean); if (at.siteofitsmaker && owners.length) await write(async run => { for (const value of owners) await add(run, { id: home() }, home(), INCLUDE, { entity_in: at.siteofitsmaker, entity_out: to.id, value }); }); } });
  /** tried with what each of those who asked typed, one after another, until a key opens it */
  async function tryOut(d, w, conn) {
    const { trial } = require('./3900164.trial'), of = { born: w.app.born, name: w.app.name }; let first = null;
    if (conn) return trial(d, of, {}, { call: said.call, now, holding: holding(conn), open: async a => { const s = await signed(conn); return a.open({ lane: 'try:' + conn.id, ...s }); } });
    for (const c of w.conns.slice(-6).reverse()) { const r = await trial(d, of, await typed(c), { call: said.call, now, holding: holding(c) }); if (r.key === 'works' || r.key === 'signin') return r; if (!first || (first.key === 'lacks' && r.key !== 'lacks')) first = r; }
    return first || { key: 'lacks', why: '', lists: [], says: [], bare: [], score: 0, fine: false };
  }
  /** The text of it as it is published: what it is for and what comes in, in words of ours, then a line for each thing that was understood of it */
  async function publishes(to, d, was = '') {
    const { siteOf: own } = await import('../extension/site.js'), of = new Set((await Promise.all([...Said.hostsOf(d), ...d.pages].map(Proof.ownerOf))).filter(Boolean)), names = await nameOf(d), at = await born.idsOf(q, [...new Set([...Object.keys(Said.PARTS), ...d.needs, ...Object.keys(d.questions), ...d.lists.flatMap(l => [low(l.kind), ...l.fields.map(f => low(fieldBorn(f.key))), ...l.ties.map(t => low(t.kind)), ...(l.each || []).map(e => low(e.kind || '')).filter(Boolean)])])]), called = await known(Object.values(at));
    const kinds = [...new Set(d.lists.map(l => names(l.kind)))], text = [Sx('SayBringInWhatHolds0fu1', "Bring in what {} holds", to.name), '', kinds.length ? Sx('SayWhatComesInAndStaysUpToDateByItself8ui3', "What comes in, and stays up to date by itself: {}.", kinds.join(', ')) : Sx('SayAnAIModelYouAskLooksThingsUpThere7a60', "{An AI model} you ask looks things up there."), '',
      Said.lines(d, b => (called.get(N(at[low(b)])) || { handle: b }).handle, to.handle, { of: u => { const s = own(u); return !!s && of.has(s.base); } })].join('\n');
    return publish(text, was);
  }
  /** a task of the site's own for whoever may approve connectors, with two choices */
  async function ask({ title, says: lines, options }) {
    const at = await ids(), may = await who('MayApproveConnectors'), of = await known([...may, at.connectordrafted]), people = may.map(id => of.get(N(id))).filter(Boolean).map(u => u.handle); if (!people.length) return '';
    return create([inert(title), '', ...lines.map(inert), '', '@' + of.get(N(at.connectordrafted)).handle, ...people.flatMap(h => [given.now.mark + h, ';@' + h]), '@DueDate ' + new Date(now()).toISOString().slice(0, 10)].join('\n'), options);
  }
  const code = { ready: async () => !!(await keeper()), fire: async text => { const c = await keeper(); try { const run = await (await client(c)).fire(text); fared(c, null); return run; } catch (e) { fared(c, e); throw e; } },
    // (the repository is open to everyone: no key goes with the question. 404: nothing is there yet)
    read: async branch => { const r = await said.call('https://raw.githubusercontent.com/' + repo + '/refs/heads/' + branch + '/' + FILE, { raw: true, whole: true, most: 400000 }); if (r.status !== 200 && r.status !== 404) throw new Error('GitHub answered ' + (r.status || 'nothing')); return r.status === 200 ? String(r.text || '') : ''; } };
  // whose AI model writes: of those who asked, the first who has one that looks things up. Where none has, of whoever lets theirs do it for others, on their own key (@BuildAppsForOthers, which they turn on in AI Settings):
  // `by`, who that is. What it wrote and took is kept for whoever's model it is alone
  const FOR = 'buildappsforothers', member = async (id, r) => (r ? (await mench.entities(q, { id }, 'handle')).map(u => ({ id, handle: u.handle }))[0] : null), model = { who: async w => {      // (with their handle: by it what was written is kept to them)
    for (const c of w.conns) { const r = await reads.who({ id: c.creator }).catch(() => null), me = await member(c.creator, r); if (me) return { me, conn: c, name: r.name, cost: r.cost }; }
    for (const id of reads.others ? await reads.others(FOR).catch(() => []) : []) { const r = await reads.who({ id }, { as: FOR }).catch(() => null), me = await member(id, r); if (me) return { me, name: r.name, cost: r.cost, as: FOR, by: me.handle }; } return null; },
    write: (x, { system, text, web, app: to }) => reads.write(x.me, { title: Sx('SayHowIsAskedWrittenDown4t8a', "How {} is asked, written down", to.name), system, text, web, as: x.as }) };
  /** What a brief is made of: what whoever asked needs, the lines of a description, what a list may hold, our fields, what a key is typed in, and which of it they typed, and descriptions there are, each name by its birth */
  async function brief(w) {
    await M.look(q); const out = await never(), kinds$ = KINDS(), takes = k => M.keysOf(k).map(fieldBorn).filter(b => !out.has(low(b))), keys = [...new Set(kinds$.flatMap(takes))], at = await born.idsOf(q, [...kinds$, ...keys]), of = await known(Object.values(at)), one = b => of.get(N(at[low(b)]));
    const holds = x => x && whole$([x.name, x.about].filter(Boolean).join(': '), 160), whole = (await born.intentsOf(q, [WHOLE])).get(low(WHOLE)), [shown] = whole ? await mench.intents(q, { id: N(whole) }, 'body') : [];
    // (one for an app that does not exist, then those there are: first the ones that list what an app holds itself, the newest first)
    const there = [...(shown ? [{ body: String(shown.body) }] : []), ...[...(await said.all()).by.values()].filter(d => d.lists.length && !d.acts).sort((x, y) => (y.lists.every(l => l.id) ? 1 : 0) - (x.lists.every(l => l.id) ? 1 : 0) || N(y.intent || y.id) - N(x.intent || x.id)).slice(0, MOST.shown)], named = await known([...new Set(there.flatMap(d => [...String(d.body).matchAll(/@(\d+)/g)].map(m => N(m[1]))))]);
    const [first] = w.conns, needs = first ? line(await need(first), 400) : '', had = new Set(); for (const c of w.conns) for (const b of Object.keys(await typed(c))) had.add(b);
    const lists = kinds$.filter(one).map(k => ({ kind: k, holds: holds(one(k)), of: takes(k).filter(one).map(f => '@' + f).join(', ') })), asks = (await under('PMSCredentials')).filter(k => !['connectorrequestscope', 'pmsaccesstoken'].includes(low(k.born)));
    return { need: needs, parts: (await under('HowAConnectorWorks')).filter(p => low(p.born) !== 'connectorspeaksto' && Object.hasOwn(Said.PARTS, low(p.born))).map(p => ({ part: p.born, says: p.about })), kinds: lists.map((k, i) => { const same = lists.slice(0, i).find(x => x.of === k.of); return { kind: k.kind, holds: k.holds, takes: same ? Sx('SayTheSameAsThoseOf8fdw', "the same as those of {}", '@' + same.kind) : k.of }; }),
      fields: keys.filter(one).map(k => ({ field: k, holds: holds(one(k)) })), keys: asks.filter(k => had.has(low(k.born)) || GENERAL.has(low(k.born))).map(k => ({ key: k.born, holds: holds(k), typed: had.has(low(k.born)) })),
      examples: there.map(d => ({ example: says(d.body, n => (named.get(N(n)) || { born: n }).born).split('\n').filter(l => /^@/.test(l.trim()) && !/^@(PMSImporter$|ConnectorSpeaksTo\b)/i.test(l.trim())).join('\n').trim() })) };
  }
  /** what a field, a kind and a question of a description are called today */
  async function nameOf(d) { const all = [...d.needs, ...d.lists.flatMap(l => [l.kind, ...l.fields.map(f => fieldBorn(f.key)), ...(l.finds ? l.finds.fields.map(fieldBorn) : [])])], at = await born.idsOf(q, [...new Set(all)]), of = await known(Object.values(at)); return x => (of.get(N(at[low(fieldBorn(x))])) || { name: x }).name; }
  return { standing, wanted, put, drop, today, take, proven, tryOut, publish: publishes, counts: async (to, tag) => ((await said.all()).by.get(to.id) || {}).hashtag === tag, code, model, brief, nameOf, ask, picked };
};
// what an app that gives something else than one key gives, by the fields it is typed in: offered to whoever writes, whether or not somebody typed it
const GENERAL = new Set(['pmsapikey', 'clientid', 'clientsecret', 'pmsaccountid', 'pmsdomain', 'pmsapisecret', 'pmsusername', 'pmspassword']);
