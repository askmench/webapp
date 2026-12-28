// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A connector somebody approved, built: Claude Code writes it down, whoever approves connectors looks at it, and it counts.
// What Mench is, in full: https://mench.com/about
'use strict';
/* What is built is no code. It is an intent that says how the app is asked (3900164.said.js), so nothing is merged and nothing is deployed: from the moment it is published, the app can be connected.

     approved       (@ConnectorApproved, 3900164.js) the oldest one with no connector is next, one at a time, so many a day (@ConnectorsBuiltADay)
     being built    @ConnectorBuilding leads to the app: since when, on which branch, and where the run can be watched. A run at Claude Code (7964246.js) was handed what to do, the skill
                    #BuildAConnectorSomebodyApproved. It pushes one file to that branch, and the branch is looked at each minute, for so many (@MinutesAConnectorIsBuilt)
     to look at     @ConnectorDrafted: what came back, whole, and as it is used. Whoever approves connectors is asked by a task, which says where a key would go and what is read, and leads to the text. Yes: it is
                    published in the name of the site. One that sends no key, and nothing our listings hold, asks nobody: it is published at once
     not built      @ConnectorNotBuilt: why, in the words of whoever wrote the file, or in ours. The same people are asked whether to try again

   Only what the site itself wrote in these three lists counts. What comes back is somebody else's text until it is published: every name in it has to be one a description is made of, by the handle
   it was born with, and nothing else in it is a reference. The file stands in a repository everybody can read, so nothing is handed over that may not: no key, no name of a member, and what
   somebody said they need goes with the word that it is not to be written there. */
const mench = require('../ledger'), Mench = require('../engine/mench.js'), born = require('../born'), entities = require('../entities');
const ledgerOrder = require('../ledgerorder'), M = require('./3900164.pmsmodel'), Said = require('./3900164.said');
const { INCLUDE, VOID, NEXT, CHOOSE } = require('../ids');
const Sx = require('../say');
const N = Number, FILE = 'connector.md', LONGEST = 8000, SHOWN = 3, REST = 3600000;      // the file a run writes, how many letters of it are read, how many descriptions a run is shown, and how long nothing is begun after one that could not be
const MOST = require('../numbers')({ day: 'ConnectorsBuiltADay', minutes: 'MinutesAConnectorIsBuilt' });
const skill = require('../skills').reads({ BuildAConnectorSomebodyApproved: { needs: 'app, handle, branch, file, minutes, letters', may: 'about, need',
  lists: { parts: 'part, says', kinds: 'kind, holds, takes', fields: 'field, holds', keys: 'key, holds', examples: 'example' } } });
const LISTS = { building: 'connectorbuilding', look: 'connectordrafted', failed: 'connectornotbuilt' };
const inert = v => String(v ?? '').replace(/([@#])(?=[A-Za-z0-9_{])/g, '$1\u200b');      // what somebody else wrote is words: nothing in it is a reference
const line = (v, most = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);

/** The branch a run pushes to: nobody else made it, since its name holds the moment. Pure */
const branchOf = (handle, at) => 'claude/connector-' + String(handle).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30) + '-' + Math.floor(at / 1000).toString(36);
/** What is named in what came back and is no part of a description, as it stands there. mine(name): whether one may be named. Pure @param {string} text @param {(name: string) => boolean} mine */
const strays = (text, mine) => Mench.tokenize(text).flatMap(l => l.segs.filter(s => s.ref && (s.sign !== '@' || s.prefix || !mine(s.name)))).map(s => s.prefix + s.sign + s.name);
/** Does it wait for somebody's yes? One that sends a key does, and one that says elsewhere what our listings hold. Pure @param {any} d what 3900164.said.js read */
const asksFor = d => d.needs.length > 0 || d.lists.some(l => l.finds);
/** What whoever approves it reads of it, in a few lines. Pure @param {any} d @param {string[]} hosts @param {(born: string) => string} nameOf what an entity is called today */
const told = (d, hosts, nameOf) => [
  d.needs.length ? Sx('SayItsKeyGoesToAndNowhereElse1sen', "Its key goes to {}, and nowhere else.", hosts.join(', ')) : Sx('SayItAsksWithNoKey2f6b', "It asks {}, with no key.", hosts.join(', ')),
  ...(d.needs.length ? [Sx('SayWhoeverConnectsItIsAskedFor2l5w', "Whoever connects it is asked for: {}.", d.needs.map(nameOf).join(', '))] : []),
  ...(d.lists.length ? [Sx('SayItReads9hsv', "It reads: {}.", d.lists.map(l => nameOf(l.kind) + ' (' + l.fields.map(f => nameOf(f.key)).join(', ') + ')').join('; '))] : []),
  ...(d.lists.some(l => l.finds) ? [Sx('SayItTellsWhatYourListingsHoldAs9ye9', "It tells {} what your {listings} hold as: {}.", hosts.join(', '), [...new Set(d.lists.flatMap(l => (l.finds ? l.finds.fields : [])))].map(nameOf).join(', '))] : []),
  ...d.lookups.map(x => Sx('SayAnAIModelMayLookUpThere88my', "{An AI model} may look up there: {}", line(x.does || x.path, 200)))];

/* on: what this stands on, handed by 3900164.js and, in a test, by whoever tests:
     standing()                      Map(the app's number → { app, state, link, since, lines })
     approved(), today()             the apps approved, the oldest first: { id, handle, born, name, about }; and how many were begun in the last day
     put(app, state, lines, was)     says how an app stands, in the place of how it stood; drop(was) takes that back
     ready(), fire(text)             whether somebody connected Claude Code; and a run is started: { watch }
     read(branch), page(branch)      what the file on that branch says, '' while there is none; and where a person reads it
     take(text, app)                 { text: with every name as it is today, wrong: [why it cannot be used], d }
     words(app)                      what the brief is made of: { need, parts, kinds, fields, keys, examples }
     publish(text), counts(app, tag) its hashtag, and whether it is what this app is asked by from then on
     ask({ title, says, options })     a task for whoever approves connectors: its hashtag
     picked(me, tag)                 what somebody chose in it: true for the first, false for the second, null for neither
     over(app)                       its request is over: should its connector be taken away one day, it is asked for anew, and not built again by itself
     built(app, tag)                 whoever asked for it is told */
module.exports = ({ standing, approved, today, put, drop, ready, fire, read, page = () => '', take, words, publish, counts = async () => true, ask, picked, over = async () => {}, built, nameOf = async () => b => b, log = () => {}, now = Date.now }) => {
  let rests = 0;                                              // until when nothing is begun: Claude Code did not take the last one
  async function failed(b, why, more = {}) {
    const task = more.task || await ask({ title: Sx('SayTheConnectorForCouldNotBeBuiltTryAgain3d0l', "The {connector} for {} could not be built. Try again?", b.app.name), says: [inert(line(why, 700)), ...(b.watch ? [Sx('SayHowItWent6um6', "How it went: {}", b.watch)] : [])], options: [Sx('SayTryAgain', "Try again"), Sx('SayLeaveIt', "Leave it")] }).catch(e => { log('[pms] nobody was asked about the connector for @' + b.app.handle + ': ' + line(e && e.message, 160)); return ''; });
    await put(b.app, 'failed', ['#' + task, line(why, 700)], b); return Sx('SayNotBuilt6zj0', "{}: not built. {}", b.app.name, line(why, 160));
  }
  // Published, and from then on what its app is asked by. Gives its hashtag, or '' where it could not be: that is said where the rest is
  async function done(b, text) {
    let tag = '', why = ''; try { tag = await publish(text); if (!(await counts(b.app, tag))) why = Sx('SayItWasWrittenAsAndItIsNotUsedSeeWhatIsWrongTh4ow8', "It was written as {}, and it is not used: see what is wrong there.", '#' + tag); } catch (e) { why = line(e && e.message); }
    if (why) { await failed(b, why); return ''; }
    await over(b.app); await drop(b); await built(b.app, tag).catch(e => log('[pms] who asked for @' + b.app.handle + ' was not told that it can be connected: ' + line(e && e.message, 160))); return tag;
  }
  // A run under way: is what it wrote there?
  async function follow(b) {
    const text = String(await read(b.branch).catch(e => { log('[pms] the branch ' + b.branch + ' was not read: ' + line(e && e.message, 160)); return ''; }) || '').replace(/\r\n?/g, '\n').trim();
    if (!text) return now() - b.since > MOST.minutes * 60000 ? failed(b, Sx('SayNothingCameBackWithinMinutes5o2t', "Nothing came back within {} minutes.", MOST.minutes)) : '';
    if (text.length > LONGEST) return failed(b, Sx('SayWhatCameBackIsTooLongToBeRead2x66', "What came back is too long to be read."));
    const got = await take(text, b.app); if (!got.d.app && !got.d.lists.length && !got.d.address) return failed(b, text);      // plain sentences: why it cannot be done this way
    if (got.wrong.length) return failed(b, Sx('SayWhatCameBackCannotWork2fxb', "What came back cannot work: {}", got.wrong[0]));
    if (!asksFor(got.d)) return (await done(b, got.text)) ? Sx('SayBuiltAndItCanBeConnected5v4g', "{}: built, and it can be connected", b.app.name) : Sx('SayNotBuilt6zj0', "{}: not built. {}", b.app.name, '');
    const task = await ask({ title: Sx('SayUseThisConnectorFor1zge', "Use this {connector} for {}?", b.app.name), says: [...told(got.d, got.hosts, await nameOf(got.d)), Sx('SayTheWholeText4svi', "The whole text: {}", page(b.branch)), ...(b.watch ? [Sx('SayHowItWasWritten4hiv', "How it was written: {}", b.watch)] : [])], options: [Sx('SayYesUseIt6fah', "Yes, use it"), Sx('SayNo', "No")] });
    if (!task) throw new Error('nobody could be asked about the connector for @' + b.app.handle);
    await put(b.app, 'look', ['#' + task, text], b); return Sx('SayBuiltAndWaitingForAYes29sw', "{}: built, and waiting for a yes", b.app.name);
  }
  async function start(app) {
    const at = now(), branch = branchOf(app.handle, at), text = skill('BuildAConnectorSomebodyApproved', { app: app.name, handle: app.born, about: line(app.about, 600), branch, file: FILE, minutes: MOST.minutes, letters: LONGEST, ...(await words(app)) });
    const begun = await put(app, 'building', [branch], null, at);      // said before it is asked for, so that a run is never begun twice
    let run; try { run = await fire(text); } catch (e) { if (await ready()) rests = now() + REST; await drop(begun); return Sx('SayNotBegun9yvp', "{}: not begun. {}", app.name, line(e && e.message, 200)); }
    await put(app, 'building', [branch, run.watch], begun, at); log('[pms] the connector for @' + app.handle + ' is being built, on the branch ' + branch); return Sx('SayBeingBuilt66oc', "{}: being built", app.name);
  }
  /** One look at what is being built, and the next one begun where nothing is. Gives what it did, in a few words */
  async function turn() {
    const all = await standing(), said = [];
    for (const b of all.values()) if (b.state === 'building') { const [branch, watch = ''] = b.lines, did = await follow({ ...b, branch, watch }); if (!did) return said.join('; '); said.push(did); }
    if (now() < rests || !(await ready())) return said.join('; ');
    const next = (await approved()).find(a => !all.has(a.id)); if (!next || (await today()) >= MOST.day) return said.join('; ');
    const did = await start(next); return [...said, did].filter(Boolean).join('; ');
  }
  /** What somebody who may approve connectors chose in one of these tasks: what came of it, for the page. null for any other intent */
  async function decide(me, tag) {
    const b = [...(await standing()).values()].find(x => x.state !== 'building' && x.lines[0].toLowerCase() === '#' + String(tag).replace(/^#/, '').toLowerCase()), yes = b ? await picked(me, tag) : null; if (yes === null) return null;
    log('[pms] member ' + me.id + ' said ' + (yes ? 'yes' : 'no') + ' to #' + String(tag).replace(/^#/, '') + ', about the connector for @' + b.app.handle);
    if (b.state === 'failed') { if (yes) await drop(b); return { app: b.app, decision: yes ? 'again' : 'left' }; }
    if (!yes) { await put(b.app, 'failed', [b.lines[0], Sx('SayItWasLookedAtAndNotUsed5n9z', "It was looked at, and not used.")], b); return { app: b.app, decision: 'left' }; }
    const got = await take(b.lines.slice(1).join('\n'), b.app); if (got.wrong.length) { await failed(b, Sx('SayWhatCameBackCannotWork2fxb', "What came back cannot work: {}", got.wrong[0])); return { app: b.app, decision: 'left' }; }
    return { app: b.app, decision: (await done(b, got.text)) ? 'used' : 'left' };
  }
  return { turn, decide };
};
Object.assign(module.exports, { branchOf, strays, asksFor, told, inert, FILE, LONGEST, LISTS });

/* ---------- what it stands on, on Mench ---------- */
const KINDS = ['Listings', 'Reservations', 'Guests', 'HomeOwners', 'TeamUsers'], low = s => String(s).toLowerCase();      // what a brief says a list may hold: what somebody who rents homes out keeps
/* q, write and add as 3900164.js has them; home(): the site itself; ids(): the lists by birth; said: the connectors described (3900164.said.js); apps(): the apps there are; askedFor(app): the
   connections somebody asked for it with; need(connection): what they said they need; keeper(any): the connection to Claude Code that is asked, of somebody who may approve connectors, or `any`, one that needs a new key too; client(connection), fared(connection,
   error): it is asked, and how that went; who(action): who may; create(text, options): a task of the site's own; publish(text): an intent of the site's own; repo: the repository a run works in */
module.exports.onMench = ({ q, write, add, home, ids, said, apps, askedFor, need, keeper, client, fared, who, create, publish, told, repo }) => {
  const WORD = 'u.id, u.handle, u.name, split_part(coalesce(u.bio, \'\'), E\'\\n\', 1) AS about';
  const app = r => ({ id: N(r.id), handle: r.handle, name: r.name || r.handle, about: r.about || '' });
  async function standing() {
    const at = await ids(), out = new Map(), lists = Object.entries(LISTS).filter(([, b]) => at[b]); if (!lists.length) return out;
    for (const l of await mench.links(q, { with: { u: 'entity_out' }, entity_in: lists.map(([, b]) => N(at[b])), type: INCLUDE, creator: home(), alone: true }, `l.id AS link, l.entity_in, l.num, l.value, ${WORD}`, 'l.id'))
      out.set(N(l.id), { app: app(l), state: lists.find(([, b]) => N(at[b]) === N(l.entity_in))[0], link: N(l.link), since: N(l.num) * 1000, lines: String(l.value || '').split('\n') });
    return out;
  }
  async function put(to, state, lines, was, since = 0) {
    const at = await ids(), site = { id: home() }; let link = 0;
    await write(async run => { if (was) await add(run, site, home(), VOID, { voids: was.link }); link = N(await add(run, site, home(), INCLUDE, { entity_in: N(at[LISTS[state]]), entity_out: to.id, num: Math.floor((since || (was && was.since) || Date.now()) / 1000), value: lines.join('\n') })); });
    return { app: to, state, link, since: since || (was && was.since) || Date.now(), lines };
  }
  const drop = async was => { await write(run => add(run, { id: home() }, home(), VOID, { voids: was.link })); };
  // how many were begun in the last day: every one ever put there says when, those that are over too
  const today = async () => { const at = await ids(); return new Set((await mench.chains(q, { entity_in: N(at.connectorbuilding), type: INCLUDE, creator: home(), if: "num > :since AND position(E'\\n' in value) > 0", given: { since: Math.floor(Date.now() / 1000) - 86400 } }, 'entity_out, num')).map(r => r.entity_out + ':' + r.num)).size; };      // (the second line is written once a run was taken)
  /** what somebody picked in a task of two: true for the first, false for the second, null for neither */
  async function picked(me, tag) {
    const [p] = await mench.intents(q, { named: String(tag).replace(/^#/, '') }, 'id'); if (!p) return null;
    const options = await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id', ledgerOrder.LEADS('l'));
    const [pick] = options.length ? await mench.links(q, { type: CHOOSE, entity_in: me.id, intent_in: p.id, intent_out: options.map(o => N(o.id)) }, 'intent_out', 'id + 0 DESC', 1) : [];
    return pick ? String(options[0].id) === String(pick.intent_out) : null;
  }
  // entities by their numbers: { handle, name, about } as they are today, and the handle each was born with, in the letters it was born in
  const known = async list => { const at = list.map(N).filter(Boolean), births = new Map((at.length ? await mench.chains(q, { id: at }, "id, substr(split_part(value, E'\\n', 1), 2) AS born") : []).map(r => [N(r.id), r.born]));
    return new Map((at.length ? await mench.entities(q, { id: at }, WORD) : []).map(r => [N(r.id), { ...app(r), born: births.get(N(r.id)) || r.handle }])); };
  const under = async birth => { const t = await entities.tree(q, birth, 1), of = await known(((t || {}).kids || []).map(k => k.id)); return ((t || {}).kids || []).map(k => of.get(N(k.id))).filter(Boolean); };
  const fieldBorn = key => (M.fieldOf.get(key) || M.choiceOf.get(key) || { handle: key }).handle;
  const says = (t, name) => Mench.tokenize(t).map(l => l.segs.map(s => (s.ref ? s.prefix + s.sign + (s.sign === '@' ? name(s.name) : s.name) : s.text)).join('')).join('\n');
  /** the apps that were approved and have no connector yet, the oldest approval first */
  async function approved() {
    const at = await ids(), open = (await apps()).filter(p => !p.adapter && p.approved).map(p => p.id); if (!open.length) return [];
    const rows = await mench.links(q, { entity_in: at.connectorapproved, entity_out: open, type: INCLUDE, alone: true }, 'l.entity_out AS id', 'l.id'), of = await known(open);
    return [...new Set(rows.map(r => N(r.id)))].map(id => of.get(id)).filter(Boolean);
  }
  const ready = async () => !!(await keeper());
  async function fire(text) { const c = await keeper(); try { const run = await (await client(c)).fire(text); fared(c, null); return run; } catch (e) { fared(c, e); throw e; } }
  // (the repository is open to everyone: no key goes with the question. 404: nothing is there yet)
  async function read(branch) { const r = await said.call('https://raw.githubusercontent.com/' + repo + '/refs/heads/' + branch + '/' + FILE, { raw: true, whole: true, most: 400000 }); if (r.status !== 200 && r.status !== 404) throw new Error('GitHub answered ' + (r.status || 'nothing')); return r.status === 200 ? String(r.text || '') : ''; }
  const counts = async (to, tag) => ((await said.all()).by.get(to.id) || {}).hashtag === tag;
  const page = branch => 'https://github.com/' + repo + '/blob/' + branch + '/' + FILE;
  /** a task of the site's own for whoever may approve connectors, with two choices */
  async function ask({ title, says: lines, options }) {
    const at = await ids(), may = await who('MayApproveConnectors'), of = await known([...may, at.connectorrequests]), people = may.map(id => of.get(N(id))).filter(Boolean).map(u => u.handle); if (!people.length) return '';
    return create([title, '', ...lines, '', '@' + of.get(N(at.connectorrequests)).handle, ...people.flatMap(h => ['_@' + h, ';@' + h]), '@DueDate ' + new Date().toISOString().slice(0, 10)].join('\n'), options);
  }
  async function over(to) { const at = await ids(); await write(async run => { for (const l of await mench.links(run, { entity_in: [N(at.connectorapproved), N(at.connectorrequests)], entity_out: to.id, type: INCLUDE, alone: true }, 'l.id', 'l.id')) await add(run, { id: home() }, home(), VOID, { voids: N(l.id) }); }); }
  async function built(to, tag) { const asked = await askedFor(to); if (asked.length) await told({ app: to, tag, asked: asked.map(c => ({ id: c.creator, connection: c.handle })) }); }
  /** What a brief is made of: what whoever asked for it needs, the lines of a description, what a list may hold, our fields, what a key is typed in, and the descriptions there are, each name by its birth */
  async function words(to) {
    await M.look(q); const takes = k => M.keysOf(k).map(fieldBorn), keys = [...new Set(KINDS.flatMap(takes))], at = await born.idsOf(q, [...KINDS, ...keys]), of = await known(Object.values(at)), one = b => of.get(N(at[low(b)]));
    const holds = x => x && line([x.name, x.about].filter(Boolean).join(': '), 200), there = [...(await said.all()).by.values()].slice(0, SHOWN), named = await known([...new Set(there.flatMap(d => [...String(d.body).matchAll(/@(\d+)/g)].map(m => N(m[1]))))]);
    const [first] = await askedFor(to), needs = first ? line(await need(first), 400) : '';
    return { need: needs, parts: (await under('HowAConnectorWorks')).map(p => ({ part: p.born, says: p.about })), kinds: KINDS.filter(one).map(k => ({ kind: k, holds: holds(one(k)), takes: takes(k).filter(one).map(f => '@' + f).join(', ') })), fields: keys.filter(one).map(k => ({ field: k, holds: holds(one(k)) })),
      keys: (await under('PMSCredentials')).filter(k => k.born !== 'ConnectorRequestScope').map(k => ({ key: k.born, holds: holds(k) })), examples: there.map(d => ({ example: says(d.body, n => (named.get(N(n)) || { born: n }).born).split('\n').filter(l => l.trim() !== '@PMSImporter').join('\n').trim() })) };      // (the line that says whose app it is, is written as one is published)
  }
  /** What came back, with every name by the handle it was born with: { text: the same with the names of today, wrong, d, hosts }. Nothing but what a description is made of may be named in it */
  async function take(text, to) {
    await M.look(q); const refs = Mench.tokenize(text).flatMap(l => l.segs.filter(s => s.ref)), at = await born.idsOf(q, [...new Set(refs.filter(s => s.sign === '@').map(s => s.name))]), wrong = [], of = await known(Object.values(at));
    const d = Said.read(text, n => (N(at[low(n)]) ? { id: N(at[low(n)]), born: low(n) } : null)), mine = b => Object.hasOwn(Said.PARTS, b) || !!M.keyBorn(b) || !!Said.kindOf(b) || N(at[b]) === to.id || d.needs.includes(b);
    for (const s of strays(text, n => N(at[low(n)]) > 0 && mine(low(n)))) wrong.push(Sx('SayIsNoPartOfAConnector06g8', "{} is no part of {a connector}", inert(s)));
    if (d.app && d.app !== to.id) wrong.push(Sx('SayItIsForAnotherApp54wx', "it is for another {app}")); for (const b of d.needs.length ? await said.notTyped(d.needs) : []) wrong.push(Sx('SayNoKeyIsTypedInThisField4c38', "no key is typed in this field: {}", b));
    return { text: says(text, n => (of.get(N(at[low(n)])) || { handle: n }).handle), wrong: [...d.wrong, ...wrong], d, hosts: d.address ? Said.hostsOf(d) : [] };
  }
  /** what a field, a kind and a question of a description are called today */
  async function nameOf(d) { const all = [...d.needs, ...d.lists.flatMap(l => [l.kind, ...l.fields.map(f => fieldBorn(f.key)), ...(l.finds ? l.finds.fields.map(fieldBorn) : [])])], at = await born.idsOf(q, [...new Set(all)]), of = await known(Object.values(at)); return x => (of.get(N(at[low(fieldBorn(x))])) || { name: x }).name; }
  /** How the connector of each app that was approved and has none stands: Map(its number → { state, since }), and for who may approve them also where it can be watched, the task that asks, why not, and whether Claude Code is missing or needs a new key */
  async function stands(all, mayApprove) {
    const open = all.filter(p => !p.adapter && p.approved); if (!open.length) return new Map();
    const is = await standing(), lacks = !mayApprove || (await ready()) ? undefined : (await keeper(true)) ? 'key' : 'none';
    return new Map(open.map(p => { const b = is.get(p.id), [first = '', ...rest] = b ? b.lines : []; return [p.id, { state: b ? b.state : 'waiting', ...(b ? { since: new Date(b.since).toISOString() } : {}), ...(mayApprove ? { lacks: b && b.state !== 'failed' ? undefined : lacks, ...(!b ? {} : b.state === 'building' ? { watch: rest[0] || undefined } : { task: first.replace(/^#/, ''), ...(b.state === 'failed' ? { why: rest.join(' ') } : {}) }) } : {}) }]; }));
  }
  return { standing, approved, today, put, drop, ready, fire, read, page, take, words, publish, counts, ask, picked, over, built, nameOf, stands };
};
