// App 3904406 on mench.com: Loops (@Loops).
// A loop's turn: when it is owed one, whom it asks and with what, what comes of it, and the page that lists them.
'use strict';
const mench = require('../interactions');
const { ANSWERS } = require('../readers');
const born = require('../born'), claimsOf = require('./6172865.claims'), mail = require('./7817864'), pub = require('../publish'),
  registry = require('../registry'), engine = require('../skills'), entities = require('../entities'),
  spaces = require('../spaces'), livepages = require('./3900252.livepages'), loops = require('./3904406'),
  cron = require('./3904406.cron');
const Sx = require('../say');
const { may, refused } = require('../rights'), limits = require('../limits'), { STATS, REMOVAL, MENTION, LISTED_INTENT: LISTED } = require('../ids'), { parse } = require('./7704290'), { booking } = require('./5699954.lookin');
const { onLists, wasPut, firstId } = require('../listed');      // an intent on a list: a run of a loop, a loop that is paused
const UPDATE = require('../named')({ changed: 'ChangedByAnUpdate' });      // (6287.updates.js)

const toldOf = engine.reads({ SayWhatHappenedToALoop: { needs: 'what, at', may: 'who, stands, says, names, answers, address' } });
const LOOPS = require('../numbers')({ fresh: 'DaysAnAccountIsNew', most: 'LoopsOfAMember', wait: ['HoursALoopWaitsForAnAnswer', 3600000], emails: 'EmailsOfOneRun', page: 'RunsOnAPage', days: 'DaysALoopIsJudgedBy', fine: ['DaysBeforeALoopAsksIfItIsFine', 86400000], told: 'CharactersFoundByAnAction', long: ['MinutesOfALongRun', 60000] });
module.exports = ({ DEV, HOME, LEGEND, LIMITS, NAMED, READABLE, ai, asApp, beat, bodiesFor, bodyFor, checkout, follows,
  acts, can, claims, core, documents, emoji, holds, inNameOf, isFresh, lookup, made, mayIntent, named, newModelsRun, ownWords,
  payroll, pms, pool, portfolio, q, quiet, reach, realPeople, social, source = async () => null, state, stopping, tell = async () => 0, pace, unassign, payouts, disputes, emails = null, writeTo, ours = () => null, lawCheck = null, lawSecond = null, news = null, ties = null, clashes = null, photoLines = null, olderWords = null, oneOpen = null, steps = async () => new Map(), goals = async () => [], readers = null, who = async () => [], spent = () => '', past = async () => new Map(), day = null, asks, failing, trayOut = null }) => {
  const coding = require('./3904406.coding')({ q, pool, ai, acts, pms, documents }), codeCheck = require('./3904406.codecheck')({ q, coding, asks, trayOut }), repairs = require('./3904406.repair')({ q, coding, asks, home: () => HOME.id, can, failing, stopping: () => !!stopping.at });      // how a loop changes the code, the one that checks it, and the one that repairs errors
  // when one ends by itself (apps/3904406.ends.js)
  const ends = require('./3904406.ends')({ q, born, under: steps, goals, past, Say: pub.Say, spent: intent => ai.paidFor(intent),
    titles: async ids => { const rows = await mench.intents(q, { id: ids }, 'id, hashtag, body'), names = await lookup(rows.map(r => String(r.body || '').split('\n')[0])); return new Map(rows.map(r => [Number(r.id), { tag: r.hashtag, title: parse(named(String(r.body || '').split('\n')[0], names)).name }])); } });
  const theDay = day && require('./3904406.day')({ ...day, writeTo, log: line => console.log(line) });      // the email of somebody's day
  const sending = day && require('./3904406.sending')({ reach, can, at: day.at, writeTo, handles: async borns => { const ids = await born.idsOf(q, borns), rows = await mench.entities(q, { id: Object.values(ids).map(Number).filter(Boolean) }, 'id, handle'); return Object.fromEntries(borns.map(b => [b, (rows.find(r => Number(r.id) === Number(ids[b.toLowerCase()])) || {}).handle]).filter(x => x[1])); } });      // how the emails and texts of the site arrived
  const loopSpec = value => cron.parse(String(value || '').trim().split(/\s+/).slice(0, 5).join(' '));
  // Every intent that references @Loops, a loop or not. What is no loop of a member says why: `skill` (an instruction the site works by, about
  // loops), `model` (an AI model wrote it), `ours` (Mench keeps it for itself: 6172865.kept.js, which `ours()` gives), `update` (an update of the site, which names @Loops as an app it changed)
  async function loopNamed(only) {
    const id = await born.idOf(q, 'Loops').catch(() => 0); if (!id) return [];
    const kinds = (await pub.types(q)).kinds.find(k => k.key === 'mentions').types.map(x => x.id);
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: id, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: kinds, ...(only && { 'p.entity_creator': only }) }, 'l.intent_in AS intent, l.value, p.hashtag, p.entity_creator AS creator, p.version', 'l.id DESC');
    // an intent a model wrote is never a loop, whatever its words: an answer may repeat the @Loops line of its question
    const wrote = new Set((await ai.modelsUnder([...new Set(rows.map(r => Number(r.creator)))])).map(m => m.id));
    const out = [], met = new Set();
    for (const r of rows) {
      if (met.has(String(r.intent))) continue; met.add(String(r.intent));                 // one schedule an intent: its first @Loops line
      const value = r.value;
      out.push({ intent: Number(r.intent), hashtag: r.hashtag, creator: Number(r.creator), version: r.version, value: String(value || '').trim(), spec: loopSpec(value), why: UPDATE.of(value) ? 'update' : wrote.has(Number(r.creator)) ? 'model' : engine.isCore(r.intent) ? 'skill' : Number(r.creator) === HOME.id && loops.SECONDS.test(String(value || '').trim()) ? 'ours' : '', starts: [] });
    }
    // what starts each besides its times: what can happen, where its intent references it by itself (3904406.happens.js)
    const can = [...(await canHappen().catch(() => new Map())).values()], by = new Map(out.map(l => [l.intent, l]));
    if (can.length && out.length) for (const r of await mench.links(q, { intent_in: [...by.keys()], entity_in: can.map(e => e.id), entity_type: MENTION, ...ALONE }, 'intent_in, entity_in', 'id')) by.get(Number(r.intent_in)).starts.push(can.find(e => e.id === Number(r.entity_in)));
    return out;
  }
  // an entity an intent references by itself, with nothing behind it; and what can happen, by the handle each was born with (@WhatAChangeSetsOff)
  const ALONE = { entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE };
  const canHappen = () => made('what can start a loop', async () => new Map((((await entities.tree(q, 'WhatAChangeSetsOff', 1)) || { kids: [] }).kids).map(e => [e.born, { id: Number(e.id), handle: e.handle, name: e.name || e.handle, cover: e.cover || '', about: e.about || e.bio || '' }])));
  const loopLinks = async only => (await loopNamed(only)).filter(l => !l.why);      // the loops among them
  /** The loop that emails a member their day, where they have one: { hashtag, paused } @param {any} me */
  async function loopOfDay(me) {
    const id = me && !me.viaKey ? Number(await born.idOf(q, 'YourDay').catch(() => 0)) : 0, own = id ? await loopLinks(me.id) : [], named = own.length ? new Set((await mench.links(q, { intent_in: own.map(l => l.intent), entity_in: id, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => Number(r.intent_in))) : new Set();
    const its = own.filter(l => named.has(Number(l.intent))), off = its.length ? await loopPaused(its.map(l => l.intent)) : new Set(), one = its.find(l => !off.has(l.intent)) || its[0]; return one ? { hashtag: one.hashtag, paused: off.has(one.intent) || undefined } : null;
  }
  const isSet = l => !!l.spec || (l.starts.length > 0 && !l.value);                 // it says when it runs: at its times, or when something happens
  // the entities a loop's intent references, each once
  const loopRefs = async intent => (await mench.links(q, { intent_in: intent, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in')).map(r => Number(r.entity_in));
  // the loops among these intents that are paused: { intent → { link, by, at } }
  async function loopPaused(intents) {
    const list = await born.idOf(q, 'LoopPaused').catch(() => 0), out = new Map(); if (!list || !intents.length) return out;
    for (const r of await mench.links(q, { with: { c: 'id', u: 'entity_creator' }, entity_type: LISTED, entity_out: list, intent_out: intents, intent_in: mench.NONE }, 'l.id, l.intent_out, c.time, u.handle', 'l.id')) out.set(Number(r.intent_out), { link: Number(r.id), by: r.handle, at: r.time });
    return out;
  }
  // ---- what a loop's agent may read, and whom a loop may email: both by the authority of the loop's writer ----
  // (whom a loop may email is narrower: see loopAudience)
  // Mench's totals now and seven days ago. "Before" counts what is here today and was already here then.
  async function menchWeek() {
    const then = { if: "c.time <= now() - interval '7 days'" }, here = { with: { c: 'id' }, ...then };
    const r = await mench.counts(q, { interactions: ['interactions'], interactions0: ['interactions', then], entities: ['entities'], entities0: ['entities', here], intents: ['intents'], intents0: ['intents', here], links: ['links'], links0: ['links', here] });
    return [[Sx('SayInteractions', "{Interactions}"), 'interactions'], [Sx('SayEntities', "{Entities}"), 'entities'], [Sx('SayIntents', "{Intents}"), 'intents'], [Sx('SayLinks', "{Links}"), 'links']].map(([name, k]) => { const now = r[k], before = r[k + '0'];
      return { name, now, before, growth: before > 0 ? Math.round((now - before) / before * 1000) / 10 : null }; });
  }
  async function loopBrief(me, loop) {
    // whether its answer is emailed is said by the AI command the intent references, @EmailAnswer (apps/5705434.js)
    const refs = await loopRefs(loop.intent), mailer = (await ai.apps().catch(() => [])).find(a => a.emails), email = !!mailer && refs.includes(Number(mailer.id));
    // Mench's numbers take the database five seconds to count, and a model that is told them says them whatever it was asked. So they are for a loop that asks somebody and references @Stats
    const asks = refs.length > 0 && ((await ai.modelsAmong(refs).catch(() => [])).length > 0 || (await ai.apps().catch(() => [])).some(a => refs.includes(Number(a.id)))), counts = refs.includes(STATS);
    const rows = asks && counts && await holds(me.id, 'SuperpowerOfIdeation').catch(() => false) ? await menchWeek() : null, [l] = email ? await mench.entities(q, { id: (await born.idsOf(q, ['Loops'])).loops || 0 }, 'handle') : [], n = v => v.toLocaleString('en-US');
    const told = core('AnswerALoopWithTrueNumbers', { numbers: rows ? rows.map(r => ({ name: r.name, now: n(r.now), before: n(r.before), growth: mail.pct(r.growth) })) : [], email, loops: l ? l.handle : 'Loops' });
    return { told, rows, email };
  }
  // Whom a loop's email goes to: the members its intent is for (:@ every one of these, ;@ any of these), its writer
  // among them, and the writer alone when it says nobody it is for. The writer must have authority over each entity it names so:
  // a space they run, a list they made, themselves, or any for an administrator. One they have none over stops the email, and the run says
  // which. Whom it leaves out, and who has not viewed yet what comes first, is not written to: the loop is not open to them (limits.js).
  // (following an entity is no authority: any member can follow most entities)
  async function loopAudience(me, intent) {
    const named = await mench.links(q, { with: { u: 'entity_in' }, intent_in: intent, entity_out: mench.NONE, intent_out: mench.NONE, entity_type: limits.lets() }, 'l.entity_type AS type, u.id, u.handle, u.entity_creator AS creator');
    if (!named.length) return { ids: [me.id], names: [], other: (await mench.links(q, { intent_in: intent, entity_type: LIMITS, entity_out: mench.NONE }, '1', '', 1)).length > 0 };
    const p = await spaces.now(), may = await reach.mayWrite(me), refused = named.filter(n => !may(n)).map(n => n.handle);
    if (refused.length) return { ids: [], names: named.map(n => n.handle), refused };
    const only = p.kept.length > 0 && (await mench.links(q, { intent_in: intent, entity_in: p.kept, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;
    const ids = new Set([me.id]); let all = null;
    for (const n of named) { const who = await reach.standsFor(n.id, only); if (limits.does(n.type) === 'entity') for (const id of who) ids.add(id); else all = all ? new Set([...all].filter(id => who.has(id))) : who; }
    for (const id of all || []) ids.add(id);
    const open = []; for (const id of ids) if (id === me.id || (await mench.intents(q, { id: intent, if: READABLE({ id }) }, '1')).length) open.push(id);
    return { ids: open, names: named.map(n => n.handle) };
  }
  // The email itself: what the agents answered in this run (the intents written since `tip` in reply to the loop's intent), sent
  // to each member of the audience who keeps an email address, has not turned notifications off and has not muted or blocked
  // the writer. One email a member a run, two hundred members at the most.
  async function loopEmail(site, me, loop, tip, brief, { alone = false } = {}) {      // alone: a run that something started writes to nobody but its writer
    const who = alone ? { ids: [me.id], names: [] } : await loopAudience(me, loop.intent);
    if (who.refused) return { undone: [Sx('SayNoEmailWasSentItsWriterHasNoAuthorityOverOnl34ed', "no email was sent: its writer has no authority over {} (only who runs {a space}, whoever made a list, or {an administrator}, emails its {members})", who.refused.map(h => '@' + h).join(', '))] };
    // an answer is written a moment after its agent was asked, and a model may take a while: it is waited for, three minutes at the most
    let answers = [];
    for (const until = Date.now() + (brief.wait || 180000); ;) {
      answers = await mench.links(q, { with: { p: 'intent_in' }, intent_out: loop.intent, entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE, 'p.id': { over: tip }, 'p.entity_creator': { not: me.id } }, 'DISTINCT p.id, p.hashtag, p.body, p.entity_creator AS creator', 'p.id', 20);
      if (answers.length) { const { human } = await realPeople(answers.map(a => Number(a.creator))); answers = answers.filter(a => !human.has(Number(a.creator))).slice(0, 3); }      // a reply of a person is not what the agent answered, and is sent to nobody in its name
      if (answers.length || Date.now() > until) break;
      await new Promise(done => setTimeout(done, 2000));
    }
    const said = answers.map(a => ownWords(a.body)).filter(Boolean);
    if (!said.length) return { undone: [Sx('SayNoEmailWasSentTheAIModelWroteNoAnswer9h4s', "no email was sent: the {AI model} wrote no answer")] };
    const lines = said[0].split('\n'), title = lines[0].replace(/^(subject|title)\s*:\s*/i, '').trim(), words = [lines.slice(1).join('\n').trim(), ...said.slice(1)].filter(Boolean).join('\n\n');
    const origin = 'https://' + site.host, quietTo = new Set((await mench.links(q, { entity_in: me.id, entity_type: [social.TYPE.mute, social.TYPE.block], alone: true }, 'entity_out')).map(r => Number(r.entity_out)));
    const why = Sx('SayYouGetThisEmailBecauseItWasSentByTheLoopOfOn5kap', "You get this email because it was sent by the {loop} #{} of @{} on {}.", loop.hashtag, me.handle, '' + site.name + (who.names.length ? Sx('SayWhichIsLimitedToAndYouAreAmongItsMembers2mdl', ", which is limited to {}, and you are among its {members}", (who.names.map(h => '@' + h).join(', '))) : Sx('SayWhichYouWrote4o8u', ", which you wrote")));
    const n = mail.report({ site: site.name, title, words, rows: brief.rows, link: origin + '/' + answers[0].hashtag, why });
    let sent = 0, skipped = 0, failed = 0;
    for (const id of who.ids.slice(0, LOOPS.emails)) {
      if (id !== me.id && quietTo.has(id)) { skipped++; continue; }
      try { if (await writeTo(id, { kind: 'loops', one: 'i' + loop.intent, subject: n.subject, text: n.text, html: n.html, site })) skipped++; else sent++; }
      catch (e) { failed++; console.error('[loops] an email of #' + loop.hashtag + ' to member ' + id + ' was not sent: ' + quiet(e)); }
    }
    if (DEV) loopEmail.last = n;
    console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' emailed ' + sent + ' of ' + who.ids.length + ' members' + (skipped ? ', ' + skipped + ' with no address, or who do not want it' : '') + (failed ? ', ' + failed + ' failed' : ''));
    const out = { did: sent ? [(of => sent === 1 ? Sx('SayEmailed1Member5st5', "emailed 1 {member}{}: {}", of, n.subject.slice(0, 80)) : Sx('SayEmailedMembers7nss', "emailed {} {members}{}: {}", sent, of, n.subject.slice(0, 80)))(who.names.length ? Sx('SayOf8utm', " of {}", who.names.map(h => '@' + h).join(', ')) : '')] : [], undone: [] };
    if (!sent) out.undone.push(Sx('SayNoEmailWasSentNoneOfItsMembersKeepsAnAddress9mt9', "no email was sent: none of its {} {members} keeps an address with {notifications} on", who.ids.length));
    if (failed) out.undone.push(failed === 1 ? Sx('Say1EmailCouldNotBeSent3vp3', "1 email could not be sent") : Sx('SayEmailsCouldNotBeSent7wja', "{} emails could not be sent", failed));
    if (who.other) out.undone.push(Sx('SayItSaysWhoItIsNotForAndNobodyItIsForSoOnlyIts1ndq', "it says who it is not for and nobody it is for, so only its writer was written to"));
    if (who.ids.length > LOOPS.emails) out.undone.push(Sx('SayMembersBeyondTheFirstWereNotWrittenTo85qu', "{} {members} beyond the first {} were not written to", who.ids.length - LOOPS.emails, LOOPS.emails));
    return out;
  }
  // The view of a run: written by who started it, naming the loop's writer and how the run stands → its number, or 0
  async function viewOf(site, starter, me, loop, minute, { state, value }, replaces = 0, about = 0) {      // about: the intent that something happened to, where that started the run
    const { of, run } = await runStates(); if (!run) return 0;
    try { const id = await mench.write(q, site.id, starter, LISTED, { entity_in: me.id, entity_out: of[state] || run, intent_in: about || null, intent_out: loop.intent, num: minute, value: (of[state] ? value : loops.asWords(state, value)) || null, replaces: replaces || null }); beat.at = 0; return id; }
    catch (e) { console.error('[loops] the view of a run of #' + loop.hashtag + ' was not written: ' + quiet(e)); return 0; }
  }
  // One whose work is done, or that cost what its writer set, ends before its next run: Loops pauses it and its writer is told once. Why, for the view of the run it does not make, or ''
  async function endsNow(site, me, loop, starter) {
    const over = require('./3904406.ends').why(await ends.of(me, loop.intent).catch(e => { console.error('[loops] how #' + loop.hashtag + ' ends was not read: ' + quiet(e)); return {}; })), list = over ? Number(await born.idOf(q, 'LoopPaused').catch(() => 0)) : 0; if (!list) return '';
    if (!(await loopPaused([loop.intent])).has(loop.intent)) await mench.write(q, site.id, starter, LISTED, { entity_in: me.id, entity_out: list, intent_out: loop.intent }); console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' ended by itself');
    Promise.resolve(tell(me, { title: Sx('SayALoopOfYoursEnded', "{A loop} of yours ended"), body: '#' + loop.hashtag + ': ' + over, to: '/' + loop.hashtag, tag: 'l' + loop.intent })).catch(() => {}); return over;
  }
  // One run of a loop, and its view. by: the member who runs it by hand; nobody when its time came, and the Loops app is then who started it.
  async function loopRun(loop, minute, by, o = {}) {
    const [dom] = await mench.interactions(q, { id: loop.version }, 'entity_domain AS domain');
    return inNameOf(loop.creator, dom ? dom.domain : 0, (site, me) => runAs(site, me, loop, minute, by, o));      // a run reads and does what its writer may, whoever started it
  }
  async function runAs(site, me, loop, minute, by, { done = null, rest = null }) {      // done(): called once the run has said how it ended, where that is after this returns ({ open: true }). rest: what is left of a run that a restart cut off while its connections were being updated (loops.restOf): these are updated once more, and nothing else is done again
    const byHand = !!by, states = await runStates();
    // the views so far that say how a run stands or ended (one that says a run was cut off and is made again does not): a
    // minute is run once, whatever restarts in it, and not once a view of a later minute stands: another server made this
    // run since it was found owed
    const waited = (await loopWaits([loop.intent])).get(loop.intent), its = await lines.read(loop.intent), does = born => its.does.some(d => d.born === born);
    const [was] = states.lists.length ? await mench.links(q, { intent_out: loop.intent, entity_creator: { not: await happenedIds() }, if: `${onLists('l', ':lists::bigint[]')} AND ${NOT_CUT(':x', ':run', ':x2')}`, given: { lists: states.lists, x: states.of.cut || 0, run: states.run, x2: loops.CUT + '%' } }, 'l.num, l.entity_creator AS creator, l.entity_out AS stood', 'l.id + 0 DESC', 1) : [];
    if (!byHand && was && Number(was.num) >= minute) return null;
    // the least minutes between two runs of one loop, where its writer set it (@AILoopEvery, in their AI Harness): the schedule is kept, and a run that comes sooner is passed over
    if (!byHand && was) { const every = (await ai.harnessOf(me).catch(() => ({}))).loopEvery; if (every && minute - Number(was.num) < every) return null; }
    const starter = byHand ? Number(by.id) : Number(await born.idOf(q, 'Loops').catch(() => 0)) || me.id;      // who started this run writes its view
    const run = { asked: [], synced: [], scouted: null, why: '', stopped: false };
    const write = (o, replaces) => viewOf(site, starter, me, loop, minute, o, replaces);
    // A run whose time came says at once that it has begun: its view is under way, with no words, until its end replaces it. If
    // its server stops meanwhile, that view is what tells the next server the run was cut off (loopsDue). A run by hand
    // leaves none: who pressed it is there to press again. A look that waited for a yes gives way to whichever run comes next
    let marker = rest ? await write(loops.goesOn(rest)) : byHand && waited ? waited.id : 0; if (rest && rest.did) run.did = [rest.did];
    if (!byHand && !rest) { const over = await endsNow(site, me, loop, starter); if (over) { await write({ state: 'found', value: over }); return { asked: [], value: over, state: 'found' }; } }
    // a new account's loops wait, as its own intents are held back for its first days
    if (!byHand && !rest && await isFresh(me)) {
      run.why = Sx('SayANewAccountsLoopsStartAfterItsFirstDays98nu', "a new account's {loops} start after its first {} days", LOOPS.fresh);
      if (was && Number(was.creator) === starter) return null;      // it is not run at all while it waits, and that is said once, not every time its time comes: the one view Loops wrote of it says so
    } else if (!rest) try {
      if (!byHand) marker = await write(loops.STARTED, waited && waited.id);
      if (its.asks && !byHand) { const would = await wouldDo(site, me, loop, its), o = would.length ? { state: 'waits', value: Sx('SayWouldDo3ajn', "would do: {}", would.join('; ')) } : { state: 'none', value: null };      // one that asks first does nothing by itself (3904406.lines.js)
        await write(o, marker); if (would.length) askYes(me, loop, o.value, waited); console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' looked' + (would.length ? ', and waits for a yes' : ': nothing to do')); return { asked: [], value: o.value, state: o.state }; }
      // What the agent is told, by its writer's authority: Mench's numbers only where the writer holds the superpower of
      // Ideation, since an agent may read no more than the member it answers for.
      const brief = await loopBrief(me, loop).catch(e => { console.error('[loops] #' + loop.hashtag + ' was not briefed: ' + quiet(e)); return { told: '', rows: null, email: false }; });
      const [tip] = await mench.interactions(q, {}, 'max(id) AS id'), briefed = brief.told;
      // a loop that references @CheckoutCleaningSync: Mench creates, retimes and cancels its writer's checkout cleaning tasks
      // itself (7691979.checkout.js), before any agent it names is asked, and tells that agent what it did
      try { if (does('checkoutcleaningsync')) { if (!(await can(me.id, 'MaySyncCleanings').catch(() => false))) throw new pub.Say(refused()); const rep = await checkout.sync(site, me, { loop: loop.hashtag }); run.more = [...(run.more || []), { found: [checkout.said(rep)], trouble: rep.notes.slice(0, 3) }]; brief.told = [brief.told, checkout.toldOf(rep)].filter(Boolean).join('\n\n'); } }
      catch (e) { console.error('[checkout] #' + loop.hashtag + ' did not sync the checkout cleanings: ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: [Sx('SayTheCheckoutCleaningTasksWereNotSynced19ho', "the checkout cleaning {tasks} were not synced: {}", e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime8w9g', "it did not work this time"))] }]; }
      // (loopOnce: this run told its agent what it did itself, the checkout cleaning sync above. That cannot be told a second
      // time, so an answer of this run that a restart cuts off is not asked again: apps/3467924.js, cutShort)
      // the work of some loops asks an AI itself, about one part of the code, a few rules of the law or a few photos at a time (WORKS): none is asked to answer the loop besides
      run.asked = WORKS.some(w => w[3] && does(w[0].toLowerCase())) ? [] : await ai.wake(site, { ...me, viaLoop: true, loopTold: brief.told, loopTag: loop.hashtag, loopOnce: brief.told !== briefed }, { id: loop.intent, hashtag: loop.hashtag });      // loopTag: whatever its agents write answers the loop (apps/3467924.js, loopBack)
      run.stopped = !!run.asked.stopped;
      // a loop that asks for an email sends what its agent answered to the members its intent is limited to, where its writer has authority over each of them
      if (brief.email && run.asked.length) { const sent = await loopEmail(site, me, loop, Number(tip.id), { ...brief, wait: byHand ? 60000 : 180000 }).catch(e => { console.error('[loops] the email of #' + loop.hashtag + ' was not sent: ' + quiet(e)); return { undone: [Sx('SayTheEmailWasNotSentItDidNotWorkThisTime7wte', "the email was not sent: it did not work this time")] }; });
        run.did = sent.did || []; run.undone = sent.undone || [];
        // The email has gone out: the run says so at once, in place of its first view. A run cut off from here on is past
        // the point where making it again would write to everyone twice, so it is closed and not made again (apps/3904406.loopclock.js).
        if (marker && run.did.length) marker = (await write(loops.soFar(run), marker)) || marker; }
      else if (brief.email) run.undone = [Sx('SayNoEmailWasSentNoAIModelAnswered27qt', "no email was sent: no {AI model} answered")];
    } catch (e) { run.why = Sx('SayItCouldNotBeRun0nh6', "it could not be run"); console.error('[loops] #' + loop.hashtag + ' was not run: ' + quiet(e)); }
    // a loop that names connections of its writer (Connectors) updates each. An update takes time: each says how it ended, and the view is settled when the last one has
    const ended = new Map(); let settle = () => {};
    if (!run.why || run.asked.length) try { run.synced = await pms.loop(site, me, rest ? (await mench.entities(q, { named: rest.names }, 'id')).map(u => Number(u.id)) : its.refs, (handle, said, told) => { ended.set(handle, told || { state: 'done' }); return settle(); }, { id: loop.intent, hashtag: loop.hashtag }); }
      catch (e) { console.error('[loops] the connections of #' + loop.hashtag + ' were not updated: ' + quiet(e)); }
    // a loop that references @NewModels asks each AI app its writer connected which models their key can use, and adds the new
    // ones
    if (!run.why && !rest && does('newmodels')) try { run.scouted = await newModelsRun(site, me, loop); }
      catch (e) { console.error('[models] #' + loop.hashtag + ' did not look for new models: ' + quiet(e)); run.scouted = { said: '', added: [], found: [], trouble: [Sx('SayNewModelsWereNotLookedForItDidNotWorkThisTim9uxw', "new {models} were not looked for: it did not work this time")] }; }
    // and what else a loop does by itself
    for (const [handle, work, undone] of run.why || rest ? [] : WORKS) if (does(handle.toLowerCase())) try { run.more = [...(run.more || []), await work(site, me, loop, its.refs, minute, was ? Number(was.num) : 0)]; }
      catch (e) { console.error('[loops] #' + loop.hashtag + ' did not do the work of @' + handle + ': ' + quiet(e)); run.more = [...(run.more || []), { found: [], trouble: [e instanceof pub.Say ? e.message : undone()] }]; }
    const told = () => { for (const x of run.synced) if (!x.told && ended.has(x.handle)) x.told = ended.get(x.handle); return loops.outcome(run); };
    const says = o => '[loops] #' + loop.hashtag + ' of member ' + me.id + (byHand ? ' was run by hand by member ' + starter : ' ran') + ': ' + (o.state === 'none' ? 'nothing to add or change' : o.state === 'open' ? 'under way' : o.state === 'trouble' ? 'not done' : 'something was added or changed')
      + (run.asked.length ? ', asked ' + run.asked.join(', ') : '') + (run.synced.length ? ', ' + run.synced.filter(x => x.started).length + ' of ' + run.synced.length + ' connections' : '');
    // one that could not do its work, where the run before could: its writer is told once, on their phone (apps/3541686.phone.js)
    const failed = o => { if (o.state === 'trouble' && !byHand && !(was && states.at.get(Number(was.stood)) === 'trouble')) Promise.resolve(tell(me, { title: Sx('SayALoopCouldNotDoItsWork', "{A loop} could not do its work"), body: '#' + loop.hashtag + ': ' + o.value, to: '/' + loop.hashtag, tag: 'l' + loop.intent })).catch(() => {}); };
    // one that could not do the same part of its work for days asks its writer once whether that is fine
    const askOf = o => (byHand || !['part', 'trouble'].includes(o.state) ? null : askIfFine(site, me, loop).catch(e => console.error('[loops] #' + loop.hashtag + ' could not ask its writer: ' + quiet(e))));
    let o = told();
    if (o.state !== 'open') { await write(o, marker); failed(o); await askOf(o); console.log(says(o)); return { asked: run.asked, value: o.value, state: o.state }; }
    // under way: its view says so now, and is replaced when the last connection has said how it ended, or after three hours
    const first = await write(o, marker); let closed = false;
    settle = async () => { if (closed) return; const now = told(); if (now.state === 'open') return; closed = true; await write(now, first); failed(now); await askOf(now); console.log(says(now)); if (done) done(); };
    { const t = setTimeout(() => { for (const x of run.synced) if (x.started && !x.told && !ended.has(x.handle)) x.lost = true; settle().catch(() => {}); }, LOOPS.wait); if (t.unref) t.unref(); }
    console.log(says(o));
    await settle();                                              // all of them may have ended while the view was being written
    return { asked: run.asked, value: o.value, state: o.state, open: !closed };      // open: it goes on after this, and says so itself when it ends (done)
  }
  /* Where a loop could not do the same part of its work for days (@DaysBeforeALoopAsksIfItIsFine), run after run, it asks whoever wrote it once whether that is fine: a question with a Yes and a No (apps/7756197.js). With a yes it asks for no look any more, as long as it is that
     part. `fineOf`: what they said is fine, of each loop, as it is compared: Map(intent → [words]) */
  async function askIfFine(site, me, loop) {
    const x = loops.undone((await loopViews(loop.intent, { limit: 200 })).views), by = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (!by || !x || x.n < 2 || Date.now() - x.since < LOOPS.fine) return;
    await asks.put(site, me, { by, of: loop.intent, under: loop.hashtag, title: Sx('SayIsItFineThatItDoesNotDoThisPartOfItsWork7vm1', "Is it fine that it does not do this part of its work?"), like: had => loops.alike(had.text.split('\n')[0]) === loops.alike(x.why),
      text: x.why + '\n' + Sx('SayItWasTheSameTimesInARowYesItAsksForNoLookAny3imy', "It was the same {} times in a row. Yes: it asks for no look any more because of this. No: it goes on to ask for one.", x.n) });
  }
  const fineOf = async me => { const by = Number(await born.idOf(q, 'Loops').catch(() => 0)), out = new Map(); for (const x of by ? await asks.asked(me, { by, say: 'yes' }).catch(() => []) : []) out.set(x.of, [...(out.get(x.of) || []), loops.alike(x.text.split('\n')[0])]); return out; };
  const isFine = (fine, intent, v) => (fine.get(Number(intent)) || []).includes(loops.alike(loops.notDone(v))) || undefined;
  // The work that follows a stay besides its cleaning (apps/7691979.follows.js), for whoever may have a loop make tasks for the homes: at the loop's times, or for the reservations that changed
  const followed = async (site, me, loop, work, ids = null) => { if (!(await can(me.id, 'MaySyncCleanings').catch(() => false))) throw new pub.Say(refused()); return follows.loopRun(site, me, loop, work, ids && new Set(ids)); };
  /* ---------- ask first ---------- */
  // What one that asks first would do now, in words: the cleanings and the units on sale can say which; the rest is named as it is
  async function wouldDo(site, me, loop, says, only = null) {
    const out = [], names = async list => { for (const u of list.length ? await mench.entities(q, { id: list }, "coalesce(nullif(name, ''), handle) AS name", 'id') : []) out.push(u.name); };
    for (const d of says.does) if (d.born === 'checkoutcleaningsync') { const did = checkout.did(await checkout.sync(site, me, { loop: loop.hashtag, dry: true, only })); if (did) out.push(did); } else if (d.born === 'oneunitonsale' && oneOpen) { const did = oneOpen.did(await oneOpen.check(site, me, { dry: true, bookings: only ? [...only] : null })); if (did) out.push(did); } else if (!only) out.push((await born.idOf(q, d.h).then(id => mench.entities(q, { id }, "coalesce(nullif(name, ''), handle) AS name")))[0].name);
    if (only) return out;
    const asks = [...new Set([...(await ai.modelsAmong(says.refs)).map(m => m.handle), ...(await ai.apps()).filter(a => !a.beside && says.refs.includes(Number(a.id))).map(a => a.handle)])]; if (asks.length) out.push(Sx('SayAsk6pxo', "ask {}", asks.map(h => '@' + h).join(' ')));
    const conns = await connsOf(says.refs); if (conns.length) out.push(Sx('SayUpdate46qy', "update {}", conns.map(c => '@' + c.handle).join(' ')));
    return out;
  }
  // its writer is told once that it waits, and again where what it would do is something else by then
  const askYes = (me, loop, value, before) => { if (!before || before.value !== value) Promise.resolve(tell(me, { title: Sx('SayALoopWaitsForYourYes', "{A loop} waits for your yes"), body: '#' + loop.hashtag + ': ' + value, to: '/' + loop.hashtag, tag: 'l' + loop.intent })).catch(() => {}); };
  // the look that waits for a yes, of each of these loops whose newest view it is: { intent → { id, num, value } }
  async function loopWaits(intents) {
    const states = await runStates(), out = new Map(); if (!states.of.waits || !intents.length) return out;
    for (const r of await mench.links(q, { intent_out: intents, entity_type: LISTED, entity_out: states.lists }, 'DISTINCT ON (l.intent_out) l.intent_out, l.id, l.num, l.value, l.entity_out', 'l.intent_out, l.id DESC')) if (Number(r.entity_out) === states.of.waits) out.set(Number(r.intent_out), { id: Number(r.id), num: Number(r.num), value: r.value });
    return out;
  }
  // What a member's loop says of one of its works, for the work itself (7691979.checkout.js): of the loop that asks for it, else of the newest of theirs that does it, else what holds for everybody
  async function saysOf(me, work, tag = '') {
    const at = await born.idsOf(q, ['Loops', work]), id = Number(at[work.toLowerCase()]) || 0, whose = tag ? { named: String(tag).replace(/^#/, '') } : { entity_creator: me.id };
    const [p] = id ? await mench.intents(q, { ...whose, body: mench.SOME, if: `NOT EXISTS (SELECT 1 FROM unnest(ARRAY[:work, :loops]::bigint[]) x WHERE NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = x AND l.entity_out IS NULL AND l.intent_out IS NULL))`, given: { work: id, loops: Number(at.loops) || 0 } }, 'p.id', 'p.id DESC', 1) : [];
    return lines.one(p ? Number(p.id) : 0, work);
  }
  // Its writer changes what it says, on its page: { hashtag, set: a line's entity → what is to follow it }. The words of the intent are what changes
  async function loopSays(site, me, body) {
    const loop = await loopMine(me, body.hashtag); if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    const set = await lines.wanted(loop.intent, body.set), src = set && await source(site, loop.hashtag, me); if (!src) throw new pub.Say(Sx('SayThatIsNothingThisLoopCanSay', "That is nothing this {loop} can say"));
    const text = linesOf.changed(src.text, set); if (text !== src.text.replace(/\s+$/, '')) { await pub.publish(pool, q, { site, me, text, edit: src.id }); beat.at = 0; }
    return { ok: true, says: await lines.shown(loop.intent) };
  }
  // What a loop does by itself where its intent references one of these: [the entity, by its birth, what is done, what is said where it could not be, and whether the work asks an AI model itself]. Each
  // gives back { found, trouble }
  // whether the work of a loop asks an AI model of its writer by itself: one it names, or the one that answers for them
  const asksItself = async refs => { const asks = Object.values(await born.idsOf(q, WORKS.filter(w => w[3]).map(w => w[0])).catch(() => ({}))).map(Number).filter(Boolean); return asks.length > 0 && refs.some(id => asks.includes(Number(id))); };
  const WORKS = [
    ['PayrollNextPeriod', (site, me, loop, refs) => payroll.loopRun(site, me, loop, refs), () => Sx('SayNoPayrollPeriodWasAddedItDidNotWorkThisTime6jlv', "no {payroll} period was added: it did not work this time")],      // the period that has begun, for each space its writer runs (apps/7687070.js)
    ['Unassigned', (site, me, loop) => unassign.loopRun(site, me, loop), () => Sx('SayTheUnassignedReservationsWereNotCheckedItDid6py7', "the unassigned {reservations} were not checked: it did not work this time")],      // the reservations parked on a multi-unit, read again from their PMS, with a task for each (apps/7703989.js)
    ['InspectionTasks', (site, me, loop) => followed(site, me, loop, 'inspectiontasks'), () => Sx('SayTheInspectionsWereNotKeptInStepItDidNotWorkT5qb0', "the inspections were not kept in step: it did not work this time")],      // somebody looks at each home once it was cleaned
    ['LongStayCleanings', (site, me, loop) => followed(site, me, loop, 'longstaycleanings'), () => Sx('SayTheCleaningsOfLongStaysWereNotKeptInStepItDi9o2u', "the cleanings of long stays were not kept in step: it did not work this time")],      // a home is cleaned while its guest stays on
    ['DamageClaims', (site, me, loop) => followed(site, me, loop, 'damageclaims'), () => Sx('SayWhatGuestsBrokeWasNotClaimedFromThemItDidNot99ax', "what {guests} broke was not claimed from them: it did not work this time")],      // what a guest broke is claimed from them
    ['PayoutTasks', (site, me, loop, refs) => payouts.loopRun(site, me, loop, refs), () => Sx('SayThePayoutsThatAreOverdueWereNotAskedForItDid0vjd', "the payouts that are overdue were not asked for: it did not work this time")],      // a task for each channel whose payouts are overdue (apps/7930782.tasks.js)
    ['DisputeTasks', (site, me, loop, refs) => disputes.loopRun(site, me, loop, refs), () => Sx('SayTheDisputesAtStripeWereNotLookedAtItDidNotWo3uzk', "the disputes at {Stripe} were not looked at: it did not work this time")],      // a task for each payment somebody disputes at their bank (apps/20326.disputes.js)
    ['EmailTasks', async (site, me, loop, refs) => (emails ? emails.loopRun(site, me, loop, refs, await coding.modelOf(me, loop)) : { found: [], trouble: [] }), () => Sx('SayTheEmailsWereNotLookedAtItDidNotWorkThisTime5j98', "the emails were not looked at: it did not work this time"), true],      // a task of each email that wants something done by a day (apps/3904529.tasks.js)
    ['LiveRatings', (site, me) => liveRatingsRun(site, me), () => Sx('SayTheLivePagesWereNotReadItDidNotWorkThisTime3qa4', "the live pages were not read: it did not work this time")],
    ['PaceReading', (site, me) => pace.loopRun(site, me), () => Sx('SayTheMarketWasNotReadItDidNotWorkThisTime11fu', "the market was not read: it did not work this time")],      // how booked the market of each home is, asked of its pricing tool (apps/7930787.js)
    ['NewEmojis', (site, me) => newEmojiRun(site, me), () => Sx('SayNewEmojisWereNotLookedForItDidNotWorkThisTim4evr', "new emojis were not looked for: it did not work this time")],
    ['LawCheck', async (site, me) => (lawCheck ? lawCheck.run(site, me) : { found: [], trouble: [] }), () => Sx('SayTheOfficialTextsOfTheLawWereNotLookedAtItDid5u5a', "the official texts of the law were not looked at: it did not work this time")],      // the pages the rules of Genie Law stand on (apps/9347229.check.js)
    ['LawSecondLook', async (site, me, loop) => (lawSecond ? lawSecond.run(site, me, loop, await coding.modelsOf(me, loop)) : { found: [], trouble: [] }), () => Sx('SayTheRulesOfTheLawWereNotReadItDidNotWorkThisT4bga', "the rules of the law were not read: it did not work this time"), true],      // the same rules beside those pages, read by an AI model (apps/9347229.second.js)
    ['WhatBelongsTogether', async (site, me, loop) => (ties ? ties.run(site, me, loop, await coding.modelOf(me, loop)) : { found: [], trouble: [] }), () => Sx('SayNothingWasTiedTogetherItDidNotWorkThisTime28bv', "nothing was tied together: it did not work this time"), true],      // links that say what one thing has to do with another (apps/3904406.ties.js)
    ['WhichOneHolds', async (site, me, loop) => (clashes ? clashes.run(site, me, loop, await coding.modelOf(me, loop)) : { found: [], trouble: [] }), () => Sx('SayNothingWasComparedItDidNotWorkThisTime7d8n', "nothing was compared: it did not work this time"), true],      // two that cannot both hold, and the question which one does (apps/3904406.holds.js)
    ['WhatItShows', async (site, me, loop) => (photoLines ? photoLines.run(site, me, loop, await coding.modelOf(me, loop)) : { found: [], trouble: [] }), () => Sx('SayNoPhotoWasDescribedItDidNotWorkThisTime1nwy', "no photo was described: it did not work this time"), true],      // a line that says what a photo or a video shows (apps/3904406.shows.js)
    ['OlderWords', async (site, me, loop) => (olderWords ? olderWords.run(site, me, loop) : { found: [], trouble: [] }), () => Sx('SayOlderWordsWereNotLookedForItDidNotWorkThisTi8vzt', "older words were not looked for: it did not work this time"), true],      // the names that still say what something was called before, and the question whether to change them (apps/7780728.older.js). It asks no AI model, and none is asked to answer the loop
    ['YourDay', async (site, me, loop, refs, minute, before) => (theDay ? theDay.loopRun(site, me, loop, before * 60000) : { found: [], trouble: [] }), () => Sx('SayYourDayWasNotSentItDidNotWorkThisTime9g85', "your day was not sent: it did not work this time")],      // one email to its writer, with what waits for them and what is new to them (apps/3904406.day.js)
    ['SendingReport', async (site, me, loop, refs, minute, before) => (sending ? sending.loopRun(site, me, loop, (before || (loop.spec ? cron.last(loop.spec, minute - 1, 0) : 0)) * 60000) : { found: [], trouble: [] }), () => Sx('SayHowTheEmailsAndTextsArrivedWasNotSaidItDidNo9112', "how the emails and texts arrived was not said: it did not work this time")],      // how what Mench sent arrived since the run before, emailed to its writer (apps/3904406.sending.js)
    ['OneUnitOnSale', async (site, me, loop) => (oneOpen ? oneOpen.loopRun(site, me, loop) : { found: [], trouble: [] }), () => Sx('SayTheUnitsOnSaleWereNotLookedAtItDidNotWorkThi3lvg', "the units on sale were not looked at: it did not work this time"), true],      // one unit of a license-exempt multi-unit on sale at a time, the other free ones closed at the PMS (apps/3900264.oneopen.js). It asks no AI model, and none is asked to answer the loop
    ['ErrorRepair', (site, me, loop, refs, minute) => repairs.loopRun(site, me, loop, minute * 60000), () => Sx('SayNoErrorWasMendedItDidNotWorkThisTime3d9w', "no error was mended: it did not work this time"), true],      // what goes wrong on the site, mended by an AI model (apps/3904406.repair.js)
    ['CodeCheck', (site, me, loop, refs, minute) => codeCheck.loopRun(site, me, loop, minute * 60000), () => Sx('SayTheCodeWasNotCheckedItDidNotWorkThisTime5xw0', "the code was not checked: it did not work this time"), true]      // parts of the code read by an AI model, its changes in a pull request that waits, or goes live by itself (apps/3904406.codecheck.js, codeDue)
  ];
  // what a loop says on its lines: when, only if, do, ask first (3904406.lines.js). Its works are these, and the two a run does in its own place
  const linesOf = require('./3904406.lines'), lines = linesOf({ q, made, works: { CheckoutCleaningSync: require('./7691979.checkout').SAYS, NewModels: {}, ...Object.fromEntries(WORKS.map(([h]) => [h, {}])) } });
  // What the check of the code put on its way: merged once every test passes, and taken back where the live code fails since (apps/3904406.coding.js, settle). As the writer of its loop. Nothing more of a
  // loop that is paused goes live, and what went live is still looked after
  async function codeDue() {
    const all = await coding.waiting(), paused = await loopPaused(all.map(w => w.intent)), did = [];
    for (const w of all) if (w.sha || !paused.has(w.intent)) {
      const loop = (await loopNamed(w.by)).find(l => l.intent === w.intent && !l.why); if (!loop) continue;
      const [dom] = await mench.interactions(q, { id: loop.version }, 'entity_domain AS domain'), by = Number(await born.idOf(q, 'Loops').catch(() => 0));
      await inNameOf(loop.creator, dom ? dom.domain : 0, async (site, me) => {
        const o = await coding.settle(site, me, loop, w); if (!o) return;
        const all = [...o.found, ...o.trouble].join('; '), value = all.length > 1500 ? all.slice(0, 1499) + '…' : all; did.push('#' + loop.hashtag + ': ' + value);
        await viewOf(site, by || me.id, me, loop, Math.floor(Date.now() / 60000), { state: !o.trouble.length ? 'found' : o.found.length ? 'part' : 'trouble', value });
      });
    }
    return did.join('; ');
  }
  // Unicode's list of today, and what is new in it (apps/7755079.js)
  async function newEmojiRun(site, me) {
    if (!(await can(me.id, 'MayImportFacts').catch(() => false))) throw new pub.Say(refused());
    const added = await emoji.look({ site, creator: me.id }), names = added.slice(0, 12).map(e => e.emoji + ' ' + e.name).join(', ') + (added.length > 12 ? ' …' : '');
    return { trouble: [], found: !added.length ? [] : [added.length === 1 ? Sx('Say1NewEmojiAdded0pum', "1 new emoji added: {}", names) : Sx('SayNewEmojisAdded630k', "{} new emojis added: {}", added.length, names)] };
  }
  // Live ratings (apps/3900252.livepages.js): the live page of every listing Genie is on for, on every channel it has a page
  // address for, opened one at a time for each site (two seconds between two pages of one site, the sites side by side), and what
  // each says written as the loop's writer (portfolio.setLive). A listing live on a channel with no page address needs attention
  // in Channels, which says so by itself; the run counts them.
  async function liveRatingsRun(site, me) {
    const got = await portfolio.liveTargets(me);
    if (!got) return { found: [], trouble: [Sx('SayTheLivePagesWereNotReadTheListingsAreStillBe3o4x', "the live pages were not read: the {listings} are still being read")] };
    const by = new Map(); for (const t of got.targets) { const h = livepages.hostOf(t.url); if (!by.has(h)) by.set(h, []); by.get(h).push(t); }
    const out = [];
    await Promise.all([...by.values()].map(async list => { for (const [i, t] of list.entries()) { if (i) await new Promise(r => setTimeout(r, 2000)); out.push({ t, r: await livepages.read(t.url, { find: t.find || [] }) }); } }));
    const wrote = await portfolio.setLive(site, me, out.map(({ t, r }) => ({ holder: t.holder, cid: t.cid, had: t.had, gone: t.gone, read: r.read || null, goneSaid: r.lost || '', find: t.find, licSeen: t.licSeen, shows: r.found })));
    const read = out.filter(x => x.r.read), lost = out.filter(x => x.r.lost), refused = new Map();
    for (const x of out.filter(x => x.r.refused)) { const k = x.t.channel + '\n' + x.r.refused; refused.set(k, (refused.get(k) || 0) + 1); }
    const found = [], trouble = [];
    const news = (!wrote.changed ? Sx('SayNoRatingChanged1xud', "no {rating} changed") : wrote.changed === 1 ? Sx('Say1RatingNewOrChanged4trc', "1 {rating} new or changed") : Sx('SayRatingsNewOrChanged6kz2', "{} {ratings} new or changed", wrote.changed)) + (!wrote.back ? '' : wrote.back === 1 ? Sx('Say1PageBack40kp', ", 1 page back") : Sx('SayPagesBack0nnm', ", {} pages back", wrote.back));
    if (read.length) found.push(out.length === 1 ? Sx('SayRead1LivePage78yf', "read 1 live page: {}", news) : Sx('SayReadOfLivePages4x28', "read {} of {} live pages: {}", read.length, out.length, news));
    const newly = wrote.gone ? Sx('SayNewly7xnf', " ({} newly)", wrote.gone) : ''; if (lost.length) found.push(lost.length === 1 ? Sx('Say1PageIsGoneOrClosed9vct', "1 page is gone or closed{}", newly) : Sx('SayPagesAreGoneOrClosed9wra', "{} pages are gone or closed{}", lost.length, newly));
    if (got.nopage) found.push(got.nopage === 1 ? Sx('Say1ListingHasNoPageAddressOnAChannel7ov2', "1 {listing} has no page address on {a channel}") : Sx('SayListingsHaveNoPageAddressOnAChannel7hm2', "{} {listings} have no page address on {a channel}", got.nopage));
    // a listing whose live rating fell below the line for a reset gets its task, by itself
    const resets = await portfolio.resetTasks(site, me).catch(e => { console.error('[channels] the reset tasks were not made: ' + quiet(e)); return { made: 0 }; });
    if (resets.made) found.push(resets.made === 1 ? Sx('Say1ResetTaskMade758f', "1 reset {task} made") : Sx('SayResetTasksMade3v03', "{} reset {tasks} made", resets.made));
    if (wrote.shown || wrote.missing) found.push((wrote.shown === 1 ? Sx('SayLicenseNumbersShownOn1LivePage64la', "{license} numbers shown on 1 live page") : Sx('SayLicenseNumbersShownOnLivePages6k6s', "{license} numbers shown on {} live pages", wrote.shown)) + (wrote.missing ? Sx('SayNotOn9geo', ", not on {}", wrote.missing) : ''));      // Licenses
    for (const [k, n] of refused) { const [channel, why] = k.split('\n'); trouble.push(n === 1 ? Sx('Say1PageNotRead1jll', "{}: 1 page not read ({})", channel, why) : Sx('SayPagesNotRead7jit', "{}: {} pages not read ({})", channel, n, why)); }
    if (!out.length && !got.nopage) found.push(Sx('SayNoListingHasAPageAddressOnAnyChannel6afz', "no {listing} has a page address on any {channel}"));
    console.log('[channels] live pages for member ' + me.id + ': ' + out.length + ' opened, ' + read.length + ' read, ' + lost.length + ' gone, ' + [...refused].map(([k, n]) => k.replace('\n', ' ') + ' ' + n).join(', ') + (got.nopage ? ', ' + got.nopage + ' with no page address' : ''));
    return { found, trouble };
  }
  // The loops that reference an app: "If we load the app, that app indicates the loop, so they can click on it, go to the
  // loop, and see the loop to understand what's happening at what frequency." The member's own loops (every loop, for an
  // administrator) whose intent references the app's entity, by the handle it was born with, or an entity that does the app's work
  // inside a loop (loops.about: @NewModels, for All Models). And those others wrote for everybody to read.
  async function loopsOfApp(me, app) {
    const own = /^[A-Za-z0-9]{1,55}$/.test(String(app || '')) ? await born.typedOf(q, String(app)).catch(() => 0) : 0; if (!own) return { ok: true, loops: [] };      // (a page names itself, and not every page is an app)
    const works = loops.about(String(app)).slice(1), ids = new Set([own, ...(works.length ? Object.values(await born.idsOf(q, works)) : [])].map(Number));
    const list = may(me, 'MayManageLoops') ? await loopLinks(null) : me ? await loopLinks(me.id) : [], paused = await loopPaused(list.map(l => l.intent)), out = [];
    const events = await happens().catch(() => []);
    for (const loop of list) {
      const refs = await loopRefs(loop.intent); if (!refs.some(r => ids.has(r))) continue;
      const [p] = await mench.intents(q, { id: loop.intent }, 'body, entity_creator AS creator'); if (!p) continue;
      const body = await bodyFor({ id: loop.intent, body: p.body, creator: p.creator }, me), head = body === null ? '' : String(body || '').split('\n')[0].slice(0, 160);
      const stop = paused.get(loop.intent), next = loop.spec && !stop ? cron.next(loop.spec, new Date()) : null, last = (await loopViews(loop.intent, { limit: 1 })).views[0];
      out.push({ hashtag: loop.hashtag, title: head ? named(head, await lookup([head])) : '', says: loop.spec ? [cron.say(loop.spec), ...startsBy(events, refs).map(e => e.name)].join('; ') : '', next: next ? next.getTime() : null, paused: !!stop || undefined,
        last: last ? { at: last.at, state: last.state, said: String(last.said || '').slice(0, 200) } : null });
    }
    for (const x of await loopsShared(me, ids)) { const next = cron.next(loopSpec(x.cron), new Date()); out.push({ hashtag: x.tag, title: x.name, says: x.says, next: next ? next.getTime() : null, by: x.by }); }
    return { ok: true, loops: out };
  }
  // The choices @AIOrchestrator offers a member (apps/5705434.js): one for each AI model that answers, an entity of its own placed under
  // the field and under its model, so that choosing one places the member under a choice and never under the model. Its handle is
  // made of the one the model was born with, which never changes. Written when Mench holds none for a model yet
  async function leadChoices() {
    const at = await born.idOf(q, 'AIOrchestrator'), bots = at ? (await ai.apps()).filter(a => a.service && a.born) : []; if (!bots.length) return;
    const [like] = await entities.under(q, at), camel = b => String(b).replace(/[^A-Za-z0-9]/g, '').replace(/^./, c => c.toUpperCase());
    const made = await registry.write(pool, { domain: HOME.id, creator: HOME.id, log: line => console.log('[ai] ' + line), entities: bots.map((a, i) => ({ handle: camel(a.born) + 'GoesFirst', name: Sx('SayGoesFirst9sq7', "{} Goes First", a.name), cover: like ? like.cover : a.cover,
      bio: Sx('SayChooseItUnderAIOrchestratorInYourProfileAndG4d95', "Choose it under {AI Orchestrator} in your {profile} and {} goes first when {an intent} asks several {AI models} to rank the same things, where it is one of those asked: it lists the things, each {an entity} on {Mench}, and sums the rankings up.", a.name), under: [['AIOrchestrator', i + 1], [Number(a.id)]] })) });
    if (made.entities) { beat.at = 0; console.log('[ai] ' + made.entities + ' choices of who goes first written'); }
  }
  // Loops run once, a run that was missed is made up, and a run that was cut off is known and run again. Which loops are owed a
  // run, and the making of each once, is apps/3904406.loopclock.js: here is how it reads and writes Mench, and the run
  // itself (loopRun).
  const loopClockOf = require('./3904406.loopclock'), LOOP_OPEN = () => LOOPS.wait / 60000 + 10, loopKey = loopClockOf.keyOf;
  // how a run stands, by the list its view stands on (apps/3904406.js, STATES): { of: a state → its list, at: a list → its state,
  // run: @LoopRun, the list of a view that says none of them, lists: all of these }
  const runStates = () => made('the states of a run', async () => { const got = await born.idsOf(q, [...Object.values(loops.STATES), 'LoopRun']), of = {}, at = new Map(), run = Number(got.looprun) || 0;
    for (const [state, h] of Object.entries(loops.STATES)) { const id = Number(got[h.toLowerCase()]) || 0; if (id) { of[state] = id; at.set(id, state); } } return { of, at, run, lists: run ? [run, ...at.keys()] : [] }; });
  // a view that says a run was cut off, and is made again, is no word on how a run ended: by the list it stands on, or by the words
  // an older one begins with
  const NOT_CUT = (id, run, words) => `l.entity_out <> ${id} AND NOT (l.entity_out = ${run} AND coalesce(l.value, '') LIKE ${words})`;
  // the newest view of each of these loops that says how a run stands or ended: { intent → { id, num, value, state } }. One of what happened
  // is a part of the loop's work alone, and takes no run of its times away
  async function loopLast(intents) {
    const states = await runStates(), out = new Map(); if (!states.lists.length || !intents.length) return out;
    for (const r of await mench.links(q, { intent_out: intents, entity_creator: { not: await happenedIds() }, if: `${onLists('l', ':lists::bigint[]')} AND ${NOT_CUT(':x', ':run', ':x2')}`, given: { lists: states.lists, x: states.of.cut || 0, run: states.run, x2: loops.CUT + '%' } }, 'DISTINCT ON (l.intent_out) l.intent_out, l.id, l.num, l.value, l.entity_out', 'l.intent_out, l.id DESC')) out.set(Number(r.intent_out), { id: Number(r.id), num: Number(r.num), value: r.value, state: states.at.get(Number(r.entity_out)) || '' });
    return out;
  }
  // the minute up to which a loop is owed nothing: when its intent was last written, or when it was last set going again
  async function loopFloor(loop) {
    const paused = Number(await born.idOf(q, 'LoopPaused').catch(() => 0));
    const [made, going] = await Promise.all([mench.interactions(q, { id: loop.version }, 'time AS at'), mench.interactions(q, { with: { c2: { on: { replaces: 'id' }, entity_type: REMOVAL } }, intent_out: loop.intent, if: wasPut('c', ':paused::bigint[]'), given: { paused: [paused] } }, 'max(c2.time) AS at')]);
    return Math.max(...[made[0], going[0]].map(r => (r && r.at ? Math.floor(new Date(r.at).getTime() / 60000) : 0)));
  }
  const loopClock = loopClockOf({ log: line => console.log(line), error: line => console.error(line), quiet: e => quiet(e), claims, cron, loops, open: LOOP_OPEN, ready: () => !!state.ready, stopping: () => !!stopping.at,
    loopsOf: () => loopLinks(), lastOf: intents => loopLast(intents), pausedOf: intents => loopPaused(intents), floorOf: loop => loopFloor(loop),
    // how many times the run of that minute was already found cut off: each time left a view that says so
    cutsOf: async (loop, num) => { const s = await runStates(); return s.lists.length ? Number((await mench.links(q, { intent_out: loop.intent, num, if: `${onLists('l', ':lists::bigint[]')} AND NOT (${NOT_CUT(':x', ':run', ':x2')})`, given: { lists: s.lists, x: s.of.cut || 0, run: s.run, x2: loops.CUT + '%' } }, 'count(*)::int AS n'))[0].n) : 0; },
    // what became of an unfinished view is written in its place, by Loops, as the view of a run whose time came is
    writeCut: async (loop, view, { state, value }) => {
      const s = await runStates(), id = s.of[state] || 0, app = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (!s.run) throw new Error('@LoopRun is not on Mench');
      const [dom] = await mench.interactions(q, { id: loop.version }, 'entity_domain AS domain');
      await asApp('Loops', () => mench.write(q, dom ? Number(dom.domain) : HOME.id, app || loop.creator, LISTED, { entity_in: loop.creator, entity_out: id || s.run, intent_out: loop.intent, num: view.num, value: id ? value : loops.asWords(state, value), replaces: view.id }));
      beat.at = 0;
    },
    run: (loop, minute, o) => asApp('Loops', () => loopRun(loop, minute, null, o)) });
  // (a run begun by the clock goes on after the turn of @JobLoops that found it: it is the doing of Loops all the same, see asApp)
  const loopsDue = async () => [await loopClock.due(), await starts.look()].filter(Boolean).join('; ');
  /* What starts a loop besides its times (apps/3904406.starts.js). HAPPENS: what can happen, by the handle its entity was born with, and the kind of thing it
     happens to, as Connectors brings them in. AT_ONCE: the works that can be done for a few of them at once; one gives back { found, trouble }, or nothing where
     there was nothing to do. Which of these works what happened starts is Mench's to say: those that stand under its entity */
  const HAPPENS = { whenareservationchanges: 'Reservations', whendaysoffchange: 'DaysOff' }, WHOLE = ['whendaysoffchange'];      // (WHOLE: what touches every one of these works, whose days off of somebody they are, and so has them done for all)
  const AT_ONCE = {
    checkoutcleaningsync: async (site, me, loop, ids) => { if (!(await can(me.id, 'MaySyncCleanings').catch(() => false))) return null;
      const r = await checkout.sync(site, me, { loop: loop.hashtag, only: ids && new Set(ids) }), did = checkout.did(r); return did ? { found: [did], trouble: r.notes.slice(0, 3) } : null; },
    oneunitonsale: async (site, me, loop, ids) => { if (!oneOpen) return null; const r = await oneOpen.loopRun(site, me, loop, ids || null); return r.found.length || r.trouble.length ? r : null; },      // the units on sale of the multi-units these reservations stand on (apps/3900264.oneopen.js)
    ...Object.fromEntries(require('./7691979.follows').WORKS.map(work => [work, (site, me, loop, ids) => soon(site, me, loop, work, ids)]))      // what else follows a stay
  };
  const soon = async (site, me, loop, work, ids) => { if (!(await can(me.id, 'MaySyncCleanings').catch(() => false))) return null; const r = await followed(site, me, loop, work, ids); return r.found.length ? r : null; };
  const happens = () => made('what starts a loop besides its times', async () => ((await entities.tree(q, 'Loops', 2)) || { kids: [] }).kids.filter(e => HAPPENS[e.born]).map(e => ({ ...e, whole: WHOLE.includes(e.born), works: (e.kids || []).filter(w => AT_ONCE[w.born]) })));
  const happenedIds = async () => [...new Set([...[...(await happens().catch(() => [])), ...(await canHappen().catch(() => new Map())).values()].map(e => Number(e.id)), Number(await born.idOf(q, 'TestCases').catch(() => 0))].filter(Boolean))];      // (and Mench Tests, which writes what goes wrong: apps/3904406.repair.js)
  // what a loop that references these starts by, as a page names it
  const startsBy = (events, refs, named = []) => [...events.filter(e => e.works.some(w => refs.includes(Number(w.id)))), ...named].filter((e, i, all) => all.findIndex(x => Number(x.id) === Number(e.id)) === i).map(e => ({ handle: e.handle, name: e.name || e.handle, cover: e.cover || '' }));
  const starts = require('./3904406.starts')({ log: line => console.log(line), error: line => console.error(line), quiet: e => quiet(e), claims, ready: () => !!state.ready, stopping: () => !!stopping.at,
    eventsOf: () => happens(), loopsOf: () => loopLinks(), refsOf: intent => loopRefs(intent), pausedOf: intents => loopPaused(intents), tip: async () => Number((await mench.interactions(q, {}, 'max(id) AS id'))[0].id) || 0,
    // the things of its kind that an interaction written after one and up to another touched, or took a link from
    changed: async (e, from, to) => e.whole ? (await mench.interactions(q, { if: 'c.id > :from AND c.id <= :to AND (c.entity_in = :kind OR EXISTS (SELECT 1 FROM mench.interactions b WHERE b.id = c.replaces AND b.entity_in = :kind AND b.intent_in IS NOT NULL))', given: { from, to, kind: Number(await born.idOf(q, HAPPENS[e.born])) || 0 } }, 'DISTINCT coalesce(c.intent_in, (SELECT b.intent_in FROM mench.interactions b WHERE b.id = c.replaces)) AS id')).map(r => Number(r.id)).filter(Boolean)
      : (await q(`WITH n AS (SELECT c.entity_out, c.replaces FROM mench.interactions c WHERE c.id > $1 AND c.id <= $2) SELECT DISTINCT k.entity_out AS id
      FROM (SELECT entity_out AS id FROM n WHERE entity_out IS NOT NULL UNION SELECT b.entity_out FROM n JOIN mench.interactions b ON b.id = n.replaces WHERE b.entity_out IS NOT NULL) x
        JOIN mench.active_links k ON k.entity_out = x.id AND k.entity_in = $3 AND k.entity_type = ${pub.INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL`, [from, to, await born.idOf(q, HAPPENS[e.born])])).map(r => Number(r.id)),
    // a server that starts looks from the loop's newest view, and a little before it: what was written while that run read is looked at again, and found done
    sinceOf: async loop => { const { lists } = await runStates(), [r] = lists.length ? await mench.links(q, { with: { c: 'id' }, intent_out: loop.intent, entity_type: LISTED, entity_out: lists }, 'max(' + firstId('c') + ') AS id') : []; return Math.max(r && r.id ? Number(r.id) - 2000 : 0, Number(loop.version)); },
    run: async (loop, event, works, ids, named) => { const [dom] = await mench.interactions(q, { id: loop.version }, 'entity_domain AS domain');
      const says = named ? await changedSays(loop.creator, ids) : ''; if (says) happening.begin(loop, { id: Number(event.id), handle: event.handle, name: event.name || event.handle }, { for: [loop.creator], says }).catch(e => console.error('[loops] #' + loop.hashtag + ' asked nobody about what changed: ' + quiet(e)));      // (not waited for)
      if (!works.length) return '';
      return asApp('Loops', () => inNameOf(loop.creator, dom ? dom.domain : 0, async (site, me) => {
        const more = [], says = await lines.read(loop.intent), minute = Math.floor(Date.now() / 60000); if (await isFresh(me)) return '';
        if (says.asks) { const would = await wouldDo(site, me, loop, says, ids && new Set(ids)), before = (await loopWaits([loop.intent])).get(loop.intent); if (!would.length) return '';
          const value = Sx('SayWouldDo3ajn', "would do: {}", would.join('; ')); if (before && before.value === value) return ''; await viewOf(site, Number(event.id), me, loop, minute, { state: 'waits', value }, before && before.id); askYes(me, loop, value, before); return value; }
        for (const w of works) try { const r = await AT_ONCE[w.born](site, me, loop, ids); if (r) more.push(r); }
          catch (e) { if (e && e.again) throw e; console.error('[loops] #' + loop.hashtag + ' did not do the work of @' + w.handle + ' for what changed: ' + quiet(e)); more.push({ found: [], trouble: [e instanceof pub.Say ? e.message : Sx('SayItDidNotWorkThisTime6u7a', "{}: it did not work this time", w.name || '@' + w.handle)] }); }
        const o = more.length ? loops.outcome({ more }) : { state: 'none' }; if (o.state === 'none') return '';
        await viewOf(site, Number(event.id), me, loop, minute, o); console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' was started by @' + event.handle + ' (' + (ids ? ids.length : 'many') + '): ' + o.value);
        return o.value;
      })); } });
  // these reservations as whoever wrote the loop may read them: the ones their connections hold, each as an AI model is told one ('' where none is theirs)
  async function changedSays(member, ids) {
    const rows = [], all = (ids || []).slice(0, 25); for (const u of all.length ? await mench.entities(q, { id: all }, 'id, handle') : []) { const r = await portfolio.reservation({ id: member }, u.handle).catch(() => null); if (r && r.loading) throw Object.assign(new Error('still being read'), { again: true }); if (r && r.booking) rows.push(JSON.stringify(booking(r.booking))); }
    if (rows.length && (ids || []).length > all.length) rows.push(JSON.stringify({ left_out: ids.length - all.length })); return rows.join('\n');
  }
  /* A loop that starts when something happens (3904406.happens.js): what is read of Mench for it, and its run */
  const happening = require('./3904406.happens')({ error: line => console.error(line), quiet: e => quiet(e), more: { mayDo: act => who(act), runs: site => [...spaces.runners(spaces.held(), site)], spent, kindOf: async b => Number((await born.idsOf(q, [b]))[b.toLowerCase()]) || 0, ...(news ? { news: x => news.thing(x) } : {}) },
    events: canHappen, readersOf: loop => readers.everyone({ id: loop.intent }), tells: async (them, id) => (await readers.tells(them, [id])).has(Number(id)), intentOf: async tag => Number(((await mench.intents(q, { named: tag }, 'id'))[0] || {}).id) || 0,
    naming: async event => { const ids = (await mench.links(q, { entity_in: event.id, entity_type: MENTION, intent_in: mench.SOME, ...ALONE }, 'DISTINCT intent_in')).map(r => Number(r.intent_in)); if (!ids.length) return [];
      const all = (await loopLinks()).filter(l => ids.includes(l.intent)), paused = await loopPaused(all.map(l => l.intent)); return all.filter(l => !paused.has(l.intent)); },
    about: async id => { const heads = await mench.links(q, { with: { p: 'intent_out' }, intent_in: id, entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id, p.entity_creator AS creator'), [p] = await mench.intents(q, { id }, 'entity_creator AS creator');
      const names = await mench.links(q, { intent_in: [id, ...heads.map(h => Number(h.id))], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in'); return { open: !(await readers.limitsOf([id])).get(Number(id)), by: Number(p && p.creator) || 0, answers: heads.map(h => Number(h.creator)), names: names.map(r => Number(r.entity_in)) }; },
    theirs: async member => new Set([...(await spaces.of({ id: member })).in.keys()].filter(id => !(spaces.held().byId.get(id) || {}).site)),
    narrows: async loop => { const ids = (await mench.links(q, { intent_in: loop.intent, entity_type: MENTION, entity_in: mench.SOME, ...ALONE }, 'DISTINCT entity_in')).map(r => Number(r.entity_in)).filter(id => id !== loop.creator && id !== HOME.id); if (!ids.length) return { of: [], kinds: [], conns: [] };
      const { human } = await realPeople(ids), at = await born.idsOf(q, ['Listings', 'PMSObjects', 'PMSConnections']).catch(() => ({})), lists = Object.values(at).map(Number).filter(Boolean), under = lists.length ? await mench.links(q, { entity_in: lists, entity_out: ids, entity_type: pub.INCLUDE, alone: true }, 'entity_in, entity_out') : [], its = k => under.filter(r => Number(r.entity_in) === Number(at[k])).map(r => Number(r.entity_out)); await spaces.now();
      return { of: ids.filter(id => human.has(id) || its('listings').includes(id) || spaces.held().byId.has(id)), kinds: its('pmsobjects'), conns: its('pmsconnections') }; },
    started: async loop => { const { lists } = await runStates(), by = [...(await canHappen()).values()].map(e => e.id); return lists.length ? Number((await mench.links(q, { with: { c: 'id' }, intent_out: loop.intent, entity_type: LISTED, entity_out: lists, entity_creator: by, if: "c.time > now() - interval '1 hour'" }, 'count(*) AS n'))[0].n) : 0; },
    run: (loop, event, thing, view = 0) => asWriter(loop, (site, me) => happenedRun(site, me, loop, event, thing, view)),
    shut: (loop, event) => asWriter(loop, async (site, me) => { const { lists, at } = await runStates(), [last] = lists.length ? await mench.links(q, { intent_out: loop.intent, entity_type: LISTED, entity_out: lists, entity_creator: event.id }, 'l.entity_out', 'l.id DESC', 1) : []; if (last && at.get(Number(last.entity_out)) === 'trouble') return;      // (said once)
      await viewOf(site, event.id, me, loop, minuteNow(), { state: 'trouble', value: Sx('SayWhatHappenedIsNotForEverybodyWhoReadsThisLoo3vvr', "What happened is not for everybody who reads this {loop}, so nobody was asked. Keep the {loop} to yourself, or to who may read what starts it") }); }),
    stop: (loop, event, times) => asWriter(loop, async (site, me) => { const list = await born.idOf(q, 'LoopPaused'), app = Number(await born.idOf(q, 'Loops')) || me.id, says = Sx('SayPausedItWasStartedTimesWithinAnHourResumeItI5bxj', "Paused: it was started {} times within an hour. Resume it if you want it to go on", times);
      await mench.write(q, site.id, app, LISTED, { entity_in: me.id, entity_out: list, intent_out: loop.intent }); await viewOf(site, event.id, me, loop, minuteNow(), { state: 'trouble', value: says }); console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' was paused: started ' + times + ' times within an hour');
      Promise.resolve(tell(me, { title: Sx('SayALoopWasPaused', "{A loop} was paused"), body: '#' + loop.hashtag + ': ' + says, to: '/' + loop.hashtag, tag: 'l' + loop.intent })).catch(() => {}); }),
    // a run that had begun when its server stopped: its view is under way yet, with no words. One that is about no intent cannot be told again, and says so
    begun: async () => { const s = await runStates(), can = [...(await canHappen()).values()]; if (!s.lists.length || !can.length) return [];
      const rows = (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: s.lists, entity_creator: can.map(e => e.id), intent_out: mench.SOME, if: "c.time > now() - interval '1 day'" }, 'l.id, l.value, l.entity_out, l.entity_creator AS event, l.intent_in, l.intent_out', 'l.id', 200)).filter(r => loops.isStarted({ value: r.value, state: s.at.get(Number(r.entity_out)) || '' })), all = rows.length ? await loopLinks() : [];
      return rows.flatMap(r => { const loop = all.find(l => l.intent === Number(r.intent_out)), event = can.find(e => e.id === Number(r.event)); return loop && event ? [{ loop, event, thing: Number(r.intent_in) ? { intent: Number(r.intent_in) } : { gone: true }, view: Number(r.id) }] : []; }); } });
  const minuteNow = () => Math.floor(Date.now() / 60000);
  async function asWriter(loop, work) { const [dom] = await mench.interactions(q, { id: loop.version }, 'entity_domain AS domain'); return asApp('Loops', () => inNameOf(loop.creator, dom ? dom.domain : 0, work)); }
  // One such run: its view is there from its first moment, by what happened, and says at its end whom it asked. A server that is stopping leaves it to the next one
  async function happenedRun(site, me, loop, event, thing, view) {
    if (await isFresh(me)) return; const write = (o, was) => viewOf(site, event.id, me, loop, minuteNow(), o, was, thing.intent);
    if (thing.gone) return write({ state: 'trouble', value: Sx('SayTheServerStoppedBeforeAnybodyWasAskedAndWhat2h8p', "the server stopped before anybody was asked, and what had happened cannot be told again") }, view);
    const ended = await endsNow(site, me, loop, Number(await born.idOf(q, 'Loops')) || me.id); if (ended) return write({ state: 'found', value: ended }, view);
    const mark = view || await write(loops.STARTED); if (stopping.at) return;
    let o; try {
      const [p] = thing.intent ? await mench.intents(q, { id: thing.intent }, 'id, hashtag, body, entity_creator AS creator') : [], body = p ? await bodyFor(p, me) : thing.says || ''; if (thing.intent && (!p || body === null)) return write({ state: 'none' }, mark);      // (it was removed meanwhile, or is not theirs to read any more)
      const face = async id => { const [u] = id ? await mench.entities(q, { id }, `handle, coalesce(nullif(name, ''), handle) AS name`) : []; return u ? u.name + ' (@' + u.handle + ')' : ''; }, [head] = p ? await mench.links(q, { with: { p: 'intent_out' }, intent_in: Number(p.id), entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'l.id', 1) : [], over = head ? await bodyFor(head, me) : null;
      const told = named(String(body || ''), await lookup([String(body || ''), String(over || '')])).trim(), title = over ? named(String(over).split('\n')[0], await lookup([String(over).split('\n')[0]])).slice(0, 300) : '';
      const happenedSays = toldOf('SayWhatHappenedToALoop', { what: event.name, at: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', who: await face(thing.who || (p ? Number(p.creator) : 0)), stands: await face(typeof thing.stands === 'string' ? Number(await born.idOf(q, thing.stands).catch(() => 0)) : thing.stands), says: told.slice(0, LOOPS.told), answers: title, address: p ? p.hashtag : '' });
      const brief = await loopBrief(me, loop).catch(() => ({ told: '', rows: null, email: false })), [tip] = await mench.interactions(q, {}, 'max(id) AS id'), run = { asked: await ai.wake(site, { ...me, viaLoop: true, loopTold: [happenedSays, brief.told].filter(Boolean).join('\n\n'), loopTag: loop.hashtag, loopOnce: true }, { id: loop.intent, hashtag: loop.hashtag }) }; run.stopped = !!run.asked.stopped;
      if (brief.email && run.asked.length) { const sent = await loopEmail(site, me, loop, Number(tip.id), brief, { alone: true }).catch(e => { console.error('[loops] the email of #' + loop.hashtag + ' was not sent: ' + quiet(e)); return { undone: [Sx('SayTheEmailWasNotSentItDidNotWorkThisTime7wte', "the email was not sent: it did not work this time")] }; }); run.did = sent.did || []; run.undone = sent.undone || []; }
      o = loops.outcome(run);
    } catch (e) { console.error('[loops] #' + loop.hashtag + ' was not run for what happened: ' + quiet(e)); o = { state: 'trouble', value: Sx('SayItCouldNotBeRun0nh6', "it could not be run") }; }
    await write(o, mark); console.log('[loops] #' + loop.hashtag + ' of member ' + me.id + ' was started by @' + event.handle + ': ' + (o.value || 'nothing to add or change'));
  }
  // the connections among these entities, as the Loops app and a connection's card name them
  const connsOf = async entities => { const list = await born.idOf(q, 'PMSConnections').catch(() => 0);
    return list && entities.length ? (await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_out: entities, entity_type: pub.INCLUDE, alone: true }, `u.id, u.handle, u.name, coalesce(u.cover, '') AS cover`, 'u.id')).map(u => ({ id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover })) : []; };
  // the loops of a member that name each connection: { a connection's handle → [{ hashtag, cron, says, next, last }] }, for its card in Connectors
  async function loopsNaming(me) {
    const out = {}, states = await runStates(), list = (await loopLinks(me.id)).slice(0, LOOPS.most), paused = await loopPaused(list.map(l => l.intent));
    for (const loop of list) {
      const conns = await connsOf(await loopRefs(loop.intent)); if (!conns.length) continue;
      const [last] = states.lists.length ? await mench.links(q, { with: { c: 'id' }, intent_out: loop.intent, entity_type: LISTED, entity_out: states.lists }, 'l.value, l.entity_out, c.time', 'l.id + 0 DESC', 1) : [], next = loop.spec ? cron.next(loop.spec, new Date()) : null;
      const read = last ? loopRead(last, states) : null;
      for (const c of conns) (out[c.handle] = out[c.handle] || []).push({ hashtag: loop.hashtag, cron: loop.spec ? loop.spec.text : loop.value.slice(0, 60), ok: !!loop.spec, says: loop.spec ? cron.say(loop.spec) : '', often: loop.spec ? cron.often(loop.spec) : null, next: next && !paused.has(loop.intent) ? next.getTime() : null, paused: paused.has(loop.intent) || undefined, last: last ? { at: last.time, said: read.said.slice(0, 300), state: read.state } : null });
    }
    return out;
  }
  // The views of a loop, newest first: each says when, who started that run, and what it came to (apps/3904406.js).
  // only: 'found' (it added or changed something), 'part' (that, and not all of its work), 'trouble' (it could not do its work), 'none' (it found nothing), or all of them
  // a view read back. One still "under way" long after a run could last was cut short (the server restarted under it): it is read as not done
  const loopRead = (r, states) => { const v = loops.read(r.value, states.at.get(Number(r.entity_out)));
    return v.state === 'open' && Date.now() - new Date(r.time).getTime() > LOOPS.wait + 600000 ? { ...v, state: 'trouble', said: Sx('SayItWasCutShortAndNeverSaidHowItEnded0odf', "{}: it was cut short and never said how it ended", v.said) } : v; };
  async function loopViews(intent, { limit = LOOPS.page, before = 0, only = '' } = {}) {
    const states = await runStates(), app = Number(await born.idOf(q, 'Loops').catch(() => 0)); if (!states.lists.length) return { views: [], more: false };
    const says = ['found', 'part', 'trouble', 'error', 'said'].includes(only), deep = only ? 1500 : limit + 1;      // a view that found something or met trouble says so: a blank one is neither
    const rows = await mench.links(q, { with: { c: 'id', u: 'entity_creator' }, intent_out: intent, entity_type: LISTED, entity_out: states.lists, ...(before && { id: { under: before } }), ...(says && { if: "coalesce(l.value, '') <> '' OR l.entity_out <> :run", given: { run: states.run } }) },
      "l.id, l.value, l.entity_in, l.entity_out, l.entity_creator AS creator, c.time, u.handle, u.name, coalesce(u.cover, '') AS cover", 'l.id DESC', deep);
    // the oldest runs were all written as the loop's writer: one by hand said so in its words. Since then who wrote it is who
    // started it
    const [since] = app ? await mench.links(q, { entity_type: LISTED, entity_out: states.lists, entity_creator: app }, 'min(l.id) AS id') : [], from = since && since.id ? Number(since.id) : Infinity, happened = new Set(await happenedIds());
    const all = rows.map(r => { const v = loopRead(r, states), itself = happened.has(Number(r.creator)), hand = !itself && (v.hand || (Number(r.creator) !== app && Number(r.id) > from));
      return { id: String(r.id), at: r.time, said: v.said, state: v.state, cut: v.cut, hand, itself: itself || undefined, of: v.state === 'error' ? Number(r.entity_in) || undefined : undefined, by: { handle: r.handle, name: r.name || r.handle, cover: r.cover } }; });
    const fit = only === 'said' ? all.filter(v => v.state !== 'none') : only ? all.filter(v => v.state === only) : all;      // said: every view with something to say (the ones a history opens on)
    const views = fit.slice(0, limit), ofs = [...new Set(views.map(v => v.of).filter(Boolean))], whose = new Map((ofs.length ? await mench.entities(q, { id: ofs }, 'id, handle, name') : []).map(u => [Number(u.id), { handle: u.handle, name: u.name || u.handle }]));      // (of an error, the entity whose code said it)
    return { views: views.map(v => ({ ...v, of: whose.get(v.of) })), more: fit.length > limit || (!!only && rows.length === deep) };
  }
  // how many views a loop has, and how many of each kind
  async function loopCount(intent) {
    const states = await runStates(); if (!states.lists.length) return { all: 0, found: 0, part: 0, trouble: 0, error: 0, waits: 0, open: 0, none: 0 };
    const [n] = await mench.links(q, { intent_out: intent, entity_type: LISTED, entity_out: states.lists }, 'count(*) AS n');
    const said = await mench.links(q, { with: { c: 'id' }, intent_out: intent, entity_type: LISTED, entity_out: states.lists, if: `(coalesce(l.value, '') <> '' OR l.entity_out <> :run)`, given: { run: states.run } }, 'l.value, l.entity_out, c.time', 'l.id DESC', 5000);
    const t = { found: 0, part: 0, trouble: 0, error: 0, waits: 0, open: 0, none: 0 }; for (const r of said) t[loopRead(r, states).state]++;
    const last = said.find(r => ['found', 'part'].includes(loopRead(r, states).state));
    return { all: Number(n.n), found: t.found, part: t.part, trouble: t.trouble, error: t.error, waits: t.waits, open: t.open, none: Number(n.n) - t.found - t.part - t.trouble - t.error - t.waits - t.open, lastFound: last ? last.time : null };
  }
  /** How each of these loops did in the last days (@DaysALoopIsJudgedBy), for its line in the list and its page: Map(intent → { days, runs, did, part, not, none, cost: US dollars }) @param {number[]} intents */
  async function loopsLately(intents) {
    const states = await runStates(); if (!states.lists.length || !intents.length) return new Map();
    const [rows, costs] = await Promise.all([mench.links(q, { with: { c: 'id' }, intent_out: intents, if: `${onLists('l', ':lists::bigint[]')} AND c.time > now() - make_interval(days => :days)`, by: '1, 2, 3', given: { lists: states.lists, days: LOOPS.days, run: states.run } }, `l.intent_out AS intent, l.entity_out AS stood, CASE WHEN l.entity_out = :run THEN coalesce(l.value, '') END AS value, count(*)::int AS n`), ai.paidForEach(intents, LOOPS.days).catch(() => new Map())]);
    return new Map([...loops.counted(intents, rows.map(r => ({ ...r, state: states.at.get(Number(r.stood)) })))].map(([i, t]) => [i, { days: LOOPS.days, ...t, cost: costs.get(i) || 0 }]));
  }
  /** What the loops of a member did between two moments, those that did something first: [{ id, runs, did, part, not, none, cost, at, said: what the last run said that did something, or could not }]. One that did not run is none of them @param {any} me @param {number} from @param {number} to */
  async function loopsBetween(me, from, to) {
    const states = await runStates(), intents = (await loopLinks(me.id)).map(l => Number(l.intent)), span = [new Date(from), new Date(to)]; if (!states.lists.length || !intents.length) return [];
    const [rows, costs] = await Promise.all([mench.links(q, { with: { c: 'id' }, intent_out: intents, entity_type: LISTED, entity_out: states.lists, 'c.time': { from: span[0], under: span[1] } }, 'l.intent_out AS intent, l.entity_out AS stood, l.value, c.time', 'l.id DESC'), ai.paidForEach(intents, span).catch(() => new Map())]);
    const last = new Map(); for (const r of rows) { const v = loops.read(r.value, states.at.get(Number(r.stood))), id = Number(r.intent), had = last.get(id), tells = ['found', 'part', 'trouble'].includes(v.state) && !v.cut; if (!had || (tells && !had.tells)) last.set(id, { tells, at: new Date(r.time).getTime(), said: tells ? v.said : '' }); }
    return [...loops.counted(intents, rows.map(r => ({ ...r, n: 1, state: states.at.get(Number(r.stood)) })))].filter(([, t]) => t.runs).map(([id, t]) => ({ id, ...t, cost: costs.get(id) || 0, at: last.get(id).at, said: last.get(id).said })).sort((a, b) => Number(!!(b.did + b.part + b.not)) - Number(!!(a.did + a.part + a.not)) || b.at - a.at);
  }
  // The entities these loops work on, by the handles they go by today: what each references, and the apps whose work is done by one of those (loops.worksFor, by the handles they were born with): Map(intent → Set('@Handle'))
  async function worksOn(intents) {
    const rows = intents.length ? await mench.links(q, { with: { u: 'entity_in' }, intent_in: intents, entity_out: mench.NONE, intent_out: mench.NONE }, `l.intent_in, u.handle, ${born.BORN('u')} AS born`) : [], out = new Map(intents.map(id => [Number(id), new Set()])), by = new Map();
    for (const r of rows) { const id = Number(r.intent_in); out.get(id).add('@' + r.handle); for (const app of loops.worksFor([r.born])) by.set(app, [...(by.get(app) || []), id]); }
    const at = by.size ? await born.idsOf(q, [...by.keys()]) : {}, called = new Map((by.size ? await mench.entities(q, { id: Object.values(at) }, 'id, handle') : []).map(u => [Number(u.id), u.handle]));
    for (const [app, ids] of by) { const h = called.get(Number(at[app])); if (h) for (const id of ids) out.get(id).add('@' + h); } return out;
  }
  // The loops among the skills (apps/6287.js): a member's own (every loop, for whoever manages them), and those Mench keeps for itself, each by its name, with when it runs next, when it last ran and how that run stands, and what it
  // works on (`tags`). `apps`: the handle of an app, or of several, for those alone that work on one of them
  async function loopTiles(me, apps = '') {
    const only = new Set([].concat(apps || []).map(h => '@' + h.toLowerCase()));
    const [ours$, mine$] = await Promise.all([oursOf(me).then(l => l.filter(x => x.hashtag)), loopLinks(may(me, 'MayManageLoops') ? null : me.id).then(l => l.slice(0, 200))]), on = await worksOn([...ours$, ...mine$].map(l => Number(l.intent)).filter(Boolean)), tags = l => [...(on.get(Number(l.intent)) || [])], fits = l => !only.size || tags(l).some(h => only.has(h.toLowerCase()));
    const own = ours$.filter(fits).map(l => ({ tag: l.hashtag, name: l.name, about: l.about, limited: l.limited, tags: tags(l), ours: true, ok: true, every: l.every, next: l.every >= 60000 && l.next ? Date.parse(l.next) : null, last: l.last ? Date.parse(l.last.at) : null, paused: !!l.paused || undefined, stands: l.state, state: ['late', 'stuck', 'failing'].includes(l.state) ? 'trouble' : '' }));
    const list = mine$.filter(fits), ids = list.map(l => l.intent), theirs = only.size ? [] : await loopsShared(me); if (!ids.length) return [...own, ...theirs];
    const [paused, last, said, late, fine] = await Promise.all([loopPaused(ids), loopLast(ids), wordsOf(ids, me), loopsLately(ids), fineOf(me)]);
    return [...list.map(l => { const stop = paused.has(l.intent), r = last.get(l.intent), v = r ? loops.read(r.value, r.state) : null, next = l.spec && !stop ? cron.next(l.spec, new Date()) : null;
      return { tag: l.hashtag, ...said.get(l.intent), tags: tags(l), mine: l.creator === me.id || undefined, says: l.spec ? cron.say(l.spec) : '', cron: l.spec ? l.spec.text : String(l.value || '').slice(0, 60), often: l.spec ? cron.often(l.spec) : null, ok: isSet(l), starts: startsBy([], [], l.starts), next: next ? next.getTime() : null, paused: stop || undefined, last: r ? r.num * 60000 : null, lately: late.get(l.intent), fine: v ? isFine(fine, l.intent, v) : undefined,
        state: !v ? '' : v.state === 'open' && Date.now() - r.num * 60000 > LOOPS.wait + 600000 ? 'trouble' : v.state }; }), ...own, ...theirs];
  }
  // The loops other members wrote for everybody to read: what each does, how often, and whose it is. How their runs go is their writers' to know. (Whoever manages the loops of others has them all among their own)
  async function loopsShared(me, of = null) {      // of: those alone that reference one of these entities
    if (may(me, 'MayManageLoops')) return []; const every = (await loopLinks(null)).filter(l => !(me && l.creator === me.id) && isSet(l)).slice(0, 200), refs = of ? await Promise.all(every.map(l => loopRefs(l.intent))) : [], list = every.filter((l, i) => !of || refs[i].some(r => of.has(r))), said = list.length ? await wordsOf(list.map(l => l.intent), me) : new Map(), open = list.filter(l => said.get(l.intent) && !said.get(l.intent).limited);
    const who = new Map((open.length ? await mench.entities(q, { id: [...new Set(open.map(l => l.creator))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [Number(u.id), { handle: u.handle, name: u.name }]));
    return open.filter(l => who.has(l.creator)).map(l => ({ tag: l.hashtag, ...said.get(l.intent), tags: [], shared: true, by: who.get(l.creator), says: l.spec ? cron.say(l.spec) : '', cron: l.spec ? l.spec.text : '', often: l.spec ? cron.often(l.spec) : null, starts: startsBy([], [], l.starts), ok: true, state: '' }));
  }
  // what each of these intents is called and is for, as this reader may read it: { its id → { name, about, limited } } (one they may not open is listed by its hashtag alone)
  async function wordsOf(ids, me) {
    const words = await bodiesFor(await mench.intents(q, { id: ids }, 'id, body, entity_creator AS creator'), me), said = new Map(ids.map(id => { const body = words.get(String(id)); return [id, body === null || body === undefined ? null : parse(body)]; }));
    const first = x => (x.when || x.how).slice(0, 400), names = await lookup([...said.values()].filter(Boolean).flatMap(x => [x.name, first(x)]));
    return new Map([...said].map(([id, x]) => [id, x ? { name: named(x.name, names), about: named(first(x), names) } : { name: '', about: '', limited: true }]));
  }
  // The loops Mench keeps for itself, for whoever may run them: each as it stands (6172865.kept.js), in the words of its intent. `tag`: that one alone
  const oursAt = async (me, tag) => (may(me, 'MayRunBackgroundJobs') && ours() ? ours().byTag(tag) : null);
  async function oursOf(me, tag = '') {
    const list = may(me, 'MayRunBackgroundJobs') && ours() ? (await ours().list()).filter(l => !tag || l.hashtag.toLowerCase() === tag.toLowerCase()) : [], ids = list.map(l => l.intent).filter(Boolean), said = ids.length ? await wordsOf(ids, me) : new Map();
    return list.map(l => ({ ...l, ...said.get(l.intent) }));
  }
  // a member's own loops (every loop, for an administrator), or the one that is asked for, each with when it runs next, whether it is paused, and its views
  async function loopsOf(me, only = '') {
    const [own] = only ? await oursOf(me, only) : [], id = Number(await born.idOf(q, 'Loops').catch(() => 0)), [au] = id ? await mench.entities(q, { id }, `handle, name, coalesce(cover, '') AS cover`) : [];
    const page = { ok: true, now: Date.now(), app: au ? { handle: au.handle, name: au.name || au.handle, cover: au.cover } : null };
    if (own) { const seen = await loopViews(own.intent, { limit: 6 }); return { ...page, loops: [{ ...own, ours: true, ok: true, views: seen.views, more: seen.more, count: await loopCount(own.intent) }], others: [] }; }
    const every = (await loopNamed(may(me, 'MayManageLoops') ? null : me.id)).filter(l => !only || l.hashtag.toLowerCase() === only.toLowerCase()), list = every.filter(l => !l.why), bots = await ai.apps(), events = await happens().catch(() => []), paused = await loopPaused(list.map(l => l.intent));
    const nm = Number(await born.idOf(q, 'NewModels').catch(() => 0)), [scout] = nm ? await mench.entities(q, { id: nm }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : [];      // New Models is asked too, by a loop that references it
    const agents = list.length ? await ai.agents.usable(me).catch(() => []) : [], books = await ai.notebooks.loopBooks(me, list.filter(l => l.creator === me.id).map(l => l.intent)).catch(() => new Map()), said = a => { const b = bots.find(x => x.id === a); return b ? { handle: b.handle, name: b.name } : null; };      // the notebooks the member's own loops keep (apps/7694826.js)
    // each beside the others, in their order: what one needs waits for none of them
    const loopRow = async loop => {
      const [p] = await mench.intents(q, { with: { u: 'entity_creator' }, id: loop.intent }, 'p.id, p.body, p.entity_creator AS creator, u.handle, u.name, u.cover'); if (!p) return null;
      const mine = loop.creator === me.id, body = await bodyFor({ id: p.id, body: p.body, creator: p.creator }, me);      // a limited loop this reader may not open is listed by its hashtag alone
      const refs = await loopRefs(loop.intent), conns = await connsOf(refs);
      const [seen, count, models, end, lately, asked] = await Promise.all([loopViews(loop.intent, { limit: 6 }), loopCount(loop.intent), ai.modelsAmong(refs).catch(() => []), mine && only ? ends.of(me, loop.intent).catch(() => null) : null, only ? loopsLately([loop.intent]) : new Map(), mine && only ? asks.shown(me, loop.intent).catch(() => undefined) : undefined]), stop = paused.get(loop.intent);
      const next = loop.spec && !stop ? cron.next(loop.spec, new Date()) : null;
      const head = body === null ? '' : String(body || '').split('\n')[0].slice(0, 600);      // its whole first line: the page shows the title in full
      return { hashtag: loop.hashtag, title: head ? named(head, await lookup([head])) : '', limited: body === null || undefined, mine, author: { handle: p.handle, name: p.name, cover: p.cover || '' },
        cron: loop.spec ? loop.spec.text : loop.value.slice(0, 60), ok: isSet(loop), says: loop.spec ? cron.say(loop.spec) : '', often: loop.spec ? cron.often(loop.spec) : null, next: next ? next.getTime() : null, paused: stop ? { by: stop.by, at: stop.at } : undefined, starts: startsBy(events, refs, loop.starts), ends: end ? { towards: end.towards.map(({ id, ...t }) => t), most: end.most, spent: end.spent } : undefined, lines: await lines.shown(loop.intent), waits: (await loopWaits([loop.intent])).get(loop.intent) || undefined,
        // who it asks: the models it names first (a loop that references @ClaudeOpus55 is answered as that model), then the agents
        // (apps/7694826.js), the AI apps, the connections, and New Models
        asks: [...models, ...agents.filter(a => refs.includes(a.id)), ...bots.filter(b => !b.beside && refs.includes(b.id)), ...conns, ...(scout && refs.includes(Number(scout.id)) ? [scout] : [])].map(b => ({ handle: b.handle, name: b.name, cover: b.cover })), itself: (await asksItself(refs)) || undefined, views: seen.views, more: seen.more, count, lately: lately.get(loop.intent), asked,
        notebook: mine ? { on: books.has(loop.intent), books: ((books.get(loop.intent) || {}).books || []).map(b => ({ app: said(b.app), text: b.text, mine: b.mine })).filter(b => b.app) } : undefined };
    };
    // and what references @Loops without being a loop, so that the app shows every reference its entity counts
    const otherRow = async l => {
      const [p] = await mench.intents(q, { with: { u: 'entity_creator' }, id: l.intent }, 'p.id, p.body, p.entity_creator AS creator, u.handle, u.name'); if (!p) return null;
      const body = await bodyFor({ id: p.id, body: p.body, creator: p.creator }, me), head = String(body || '').split('\n')[0].slice(0, 600);
      return { hashtag: l.hashtag, title: head ? named(head, await lookup([head])) : '', limited: body === null || undefined, mine: l.creator === me.id, author: { handle: p.handle, name: p.name }, why: l.why };
    };
    const [out, others] = (await Promise.all([Promise.all(list.slice(0, 200).map(loopRow)), Promise.all(every.filter(x => x.why && !['ours', 'update'].includes(x.why)).slice(0, 200).map(otherRow))])).map(rows => rows.filter(Boolean));
    return { ...page, loops: out, others };
  }
  // How the newest run of each loop a member wrote stands, for At Work (apps/7887041.js): [{ intent, at, state: 'waits' | 'open' | 'trouble' | 'part' | 'found' | 'none', said, fine: they said that what it did not do is fine }]
  async function loopsWork(me) {
    const own = (await loopLinks(me.id)).slice(0, 200), ids = own.map(l => l.intent), [last, waits] = await Promise.all([loopLast(ids), loopWaits(ids)]), fine = await fineOf(me);
    return own.filter(l => last.has(l.intent) || waits.has(l.intent)).map(l => { const w = waits.get(l.intent), r = w ? { ...w, state: 'waits' } : last.get(l.intent), v = loops.read(r.value, r.state); return { intent: l.intent, at: r.num * 60000, state: v.state, said: v.said, fine: isFine(fine, l.intent, v) }; });
  }
  /* What this member's loops did after an interaction, for Messages (3541686.actions.js): each run that did something, and the first of several one after another that could not do its work.
     [{ id, kind: 'loop' | 'loopfail', by: @Loops, intent, said }], the oldest first */
  async function loopsDid(me, since = 0) {
    const by = Number(await born.idOf(q, 'Loops').catch(() => 0)), states = await runStates(); if (!states.run || !by) return [];
    const before = of => `(SELECT k.${of} FROM mench.active_links k WHERE k.intent_out = l.intent_out AND ${onLists('k', ':lists::bigint[]')} AND k.id < l.id ORDER BY k.id DESC LIMIT 1)`;
    const rows = await mench.links(q, { with: { p: 'intent_out', c: 'id' }, entity_type: LISTED, entity_out: states.lists, 'p.entity_creator': me.id, if: `${firstId('c')} > :since AND (coalesce(l.value, '') <> '' OR l.entity_out <> :run)`, given: { since, lists: states.lists, run: states.run } },
      `${firstId('c')} AS id, l.intent_out, l.value, l.entity_out, c.time, ${before('value')} AS was, ${before('entity_out')} AS stood`, '1');
    return rows.flatMap(r => { const v = loopRead(r, states), kind = ['found', 'part'].includes(v.state) ? 'loop' : v.state === 'trouble' && loops.read(r.was, states.at.get(Number(r.stood))).state !== 'trouble' ? 'loopfail' : ''; return kind ? [{ id: Number(r.id), kind, by, intent: Number(r.intent_out), said: String(v.said || '').slice(0, 600) }] : []; });
  }
  /** How the last run of each of these loops ended: { intent → 'found' | 'part' | 'none' | 'trouble' | 'open' } */
  const loopsEnd = async intents => new Map([...await loopLast(intents)].map(([intent, r]) => [intent, loops.read(r.value, r.state).state]));
  // its writer turns a loop's notebook on or off, or rewrites what an app wrote down on its last run: { hashtag, on } | { hashtag, app, text }
  async function loopNotebook(site, me, body) {
    const loop = await loopMine(me, body.hashtag); if (!loop || loop.creator !== me.id) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    return ai.notebooks.loopAct(site, me, { id: loop.intent, hashtag: loop.hashtag }, body, (await ai.apps()).filter(a => a.service));
  }
  const loopMine = async (me, hashtag) => (await loopLinks(may(me, 'MayManageLoops') ? null : me.id)).find(l => l.hashtag.toLowerCase() === String(hashtag || '').replace(/^#/, '').toLowerCase());
  // more of one loop's views: all of them, or only those that found or changed something, met trouble, or found nothing
  async function loopViewsOf(me, hashtag, only, before) {
    const loop = await oursAt(me, hashtag) || await loopMine(me, hashtag); if (!loop) return { error: Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours") };
    const kind = ['found', 'part', 'trouble', 'none', 'error', 'said'].includes(String(only)) ? String(only) : '', from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0;
    return { ok: true, hashtag: loop.hashtag, only: kind, ...(await loopViews(loop.intent, { only: kind, before: from })), count: await loopCount(loop.intent) };
  }
  async function loopNow(me, body) {
    const own = await oursAt(me, body.hashtag);
    if (own) {                                               // one of Mench's own has its turn at once: the state of a turn, said as a run's is
      const e = await ours().run(own.key, { id: me.id, handle: me.handle }); if (!e) throw new pub.Say(Sx('SayThatLoopIsNotRunFromHere', "That {loop} is not run from here"));
      if (e.state === 'busy' || e.state === 'elsewhere') throw new pub.Say(Sx('SayThatLoopIsRunningNowTryAgainOnceItHasEnded4qzx', "That {loop} is running now. Try again once it has ended"));
      return { ok: true, asked: [], said: e.said || '', state: e.state === 'did' ? 'found' : e.state === 'none' ? 'none' : 'trouble' };
    }
    const loop = await loopMine(me, body.hashtag);
    if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    if (!mayIntent(me.id)) throw new pub.Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    const waited = (await loopWaits([loop.intent])).get(loop.intent);
    if (body.leave === true) { if (waited) await viewOf({ id: HOME.id }, me.id, { id: loop.creator }, loop, Math.floor(Date.now() / 60000), { state: 'none', value: null }, waited.id); return { ok: true, asked: [], said: '', state: 'none' }; }      // not this time: what waited for a yes is let go of
    // a run by hand holds the loop's claim as any run does: one loop is run by one server at a time, and a run that goes on
    // (a connection being updated) is known to be alive for as long as its claim is held
    const key = loopKey(loop.intent);
    if (!(await claims.take(key).catch(() => false))) throw new pub.Say(Sx('SayThatLoopIsRunningNowTryAgainOnceItHasEnded4qzx', "That {loop} is running now. Try again once it has ended"));
    let keep = false, r = null;
    try { r = await asApp('Loops', () => loopRun(loop, Math.floor(Date.now() / 60000), me, { done: () => { claims.free(key).catch(() => {}); } })); keep = !!(r && r.open); }      // (a run is the doing of Loops, whoever starts it)
    finally { if (!keep) await claims.free(key).catch(() => {}); }
    const v = r ? loops.read(r.value, r.state) : null;
    return { ok: true, asked: r ? r.asked : [], said: v ? v.said : '', state: v ? v.state : '' };
  }
  // A loop is paused or set going again by its writer (any loop, by an administrator): while it is paused its time passes
  // without a run. Running it by hand still works. body: { hashtag, pause: true | false }
  async function loopPause(site, me, body) {
    const own = await oursAt(me, body.hashtag), loop = own || await loopMine(me, body.hashtag);
    if (own && !(await ours().list()).some(l => l.key === own.key && l.can.pause)) throw new pub.Say(Sx('SayThatLoopIsNotPausedFromHere', "That {loop} is not paused from here"));
    if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    const list = await born.idOf(q, 'LoopPaused').catch(() => 0); if (!list) throw new pub.Say(Sx('SayALoopCannotBePausedHereYet', "{A loop} cannot be paused here yet"));
    const now = (await loopPaused([loop.intent])).get(loop.intent), want = body.pause !== false;
    if (want && !now) await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: list, intent_out: loop.intent });
    if (!want && now) await mench.takeBack(q, site.id, me.id, now.link);
    if (want !== !!now) { beat.at = 0; console.log('[loops] #' + loop.hashtag + ' was ' + (want ? 'paused' : 'set going again') + ' by member ' + me.id); }
    return { ok: true, paused: want };
  }
  // the most one of its writer's may cost, all its runs together: { hashtag, most }
  async function loopLimit(site, me, body) {
    const loop = (await loopLinks(me.id)).find(l => l.hashtag.toLowerCase() === String(body.hashtag || '').replace(/^#/, '').toLowerCase()); if (!loop) throw new pub.Say(Sx('SayThatLoopWasNotFoundAmongYours', "That {loop} was not found among yours"));
    const interactions = await ends.set(site, me, loop.intent, body.most); beat.at = 0; return { ok: true, interactions };
  }
  // an intent that is being published with an @Loops line: the line must say when, and a member keeps thirty loops at most. `edit`: the intent it is a new version of
  async function loopCheck(me, text, edit) {
    const id = await born.idOf(q, 'Loops').catch(() => 0); if (!id) return;
    const [u] = await mench.entities(q, { id }, 'handle'); if (!u) return;
    const line = String(text || '').split('\n').map(l => new RegExp('^\\s*@' + u.handle + '(?![A-Za-z0-9])\\s*(.*)$', 'i').exec(l)).find(Boolean);
    if (!line) return;
    if (edit && loops.SECONDS.test(line[1].trim()) && ours() && (await ours().all()).some(l => l.intent === Number(edit))) return;      // one that Mench keeps for itself says a number of seconds
    const can = line[1].trim() ? [] : [...(await canHappen().catch(() => new Map())).values()], starts = can.some(e => new RegExp('^\\s*@' + e.handle + '\\s*$', 'im').test(String(text)));
    if (!starts && !loopSpec(line[1])) throw new pub.Say(Sx('SayIsFollowedByWhenToRunAsFiveCronFieldsInUTCMi3f2w', "@{} is followed by when to run, as five cron fields in UTC: minute, hour, day of month, month, day of week. \"@{} 0 9 * * *\" runs every day at 9:00, \"@{} */15 * * * *\" every 15 minutes. Or it stands alone, and what starts it stands on the next line, such as @{}", u.handle, u.handle, u.handle, ((await canHappen().catch(() => new Map())).get('whenaguestwrites') || {}).handle || 'WhenAGuestWrites'));
    if (!edit && (await loopLinks(me.id)).length >= LOOPS.most) throw new pub.Say(Sx('SayYouHaveLoopsRemoveOneFirst74tb', "You have {} {loops}. Remove one first", LOOPS.most));
  }
  // how the loops stand, for Background View and Mench Tests: how many there are, are paused, are under way now, and which were
  // cut off and are still waiting to be taken up (under way for two minutes and more with nobody holding their claim)
  /** The loops Mench keeps for itself whose intent names nothing besides @Loops and its job, so that nobody sees what it works on: { n: how many there are, bare: [hashtags] } */
  async function loopsUntied() {
    const all = (await loopNamed(HOME.id)).filter(l => l.why === 'ours'), named = new Map(all.map(l => [l.intent, new Set()])); if (all.length) for (const r of await mench.links(q, { intent_in: [...named.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in')) named.get(Number(r.intent_in)).add(Number(r.entity_in));
    return { n: named.size, bare: [...new Set(all.filter(l => named.get(l.intent).size < 3).map(l => l.hashtag))] };
  }
  async function loopsStand() {
    const all = (await loopLinks()).filter(l => l.spec), intents = all.map(l => l.intent), minute = Math.floor(Date.now() / 60000);
    const [last, paused] = await Promise.all([loopLast(intents), loopPaused(intents).catch(() => new Map())]);
    const open = all.filter(l => { const v = last.get(l.intent); return !!v && loops.read(v.value, v.state).state === 'open' && minute - v.num <= LOOP_OPEN(); });
    const taken = open.length ? await claimsOf.taken(q, open.map(l => loopKey(l.intent))).catch(() => null) : new Set();
    // under way with nobody at it for two minutes and more: not held in the database, and not a run this server is still making
    const waiting = taken ? open.filter(l => !taken.has(loopKey(l.intent)) && !claims.has(loopKey(l.intent)) && !paused.has(l.intent) && minute - last.get(l.intent).num >= 2).map(l => l.hashtag) : [];
    // a run this server began longer ago than @MinutesOfALongRun and has not ended: what it asks (an AI, an email) takes minutes
    const mine = loopClock.runs().filter(r => r.began), long = mine.filter(r => Date.now() - r.began > LOOPS.long).map(r => ({ hashtag: r.hashtag, minutes: Math.round((Date.now() - r.began) / 60000) }));
    return { loops: all.length, paused: all.filter(l => paused.has(l.intent)).length, open: open.length, running: mine.length, waiting, long, ...loopClock.counts() };
  }
  return { loopNamed, loopRun, loopsWork, loopsBetween, loopsDid, loopsEnd, loopLinks, loopPaused, loopBrief, loopTiles, loopsOfApp, leadChoices, loopClock, loopsDue, loopsNaming, loopsOf, loopViewsOf, loopNow, loopSays, saysOf, loopPause, loopLimit, loopNotebook, loopCheck, loopsStand, loopsUntied, loopRead, runStates, viewOf, oursOf, starts, codeDue, repairs, happening, canHappen, loopOfDay };
};
