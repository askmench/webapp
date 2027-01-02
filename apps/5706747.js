// @ts-check
// A workflow: steps done in order, each by an AI model, by the site or by a person. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @AIWorkflow and leads to other intents is a workflow: the intents it leads to are its steps, in their order. A run is set off by publishing it, by its @Loops
   schedule, by every reply of its writer to it (on the site, or through the API, which is how something outside Mench calls it) and by the button on its page. One with a step that
   does more than ask is not run by being published: whoever writes it is still writing.

   What a step does is what it references, of the entities that stand under @WorkflowSteps. One taken off that list on Mench is done by no workflow any more:
     none of them     an AI model answers it, in a reply to the intent that set the run off, with what the steps before it came to in view: the one the step names, the one the
                      workflow names beside @AIWorkflow, or the one the rules choose for it (apps/5706584.js, flowStep)
     @MakeATask       a task that says what the step says, for whoever the step is given to. "@DueDate 2" is two days after the run
     @SendAMessage    a message from the writer to the members and spaces its line names: what stands under the step's title, or the title where nothing does
     @ChangeAValue    each line "@Field value" is saved as that field of the entities its line names, or of those the intent that set the run off references that have the field
     @WaitForAYes     alone, the run waits for its writer's yes. Beside a message or a value they see it before it goes, and beside a question once it is answered. Beside a task the
                      yes is the task being done, by whoever it is given to
   A reference to another step stands for what came of it: alone on its line the whole of it, inside a line its title, and the task or the message itself where it made one. A reference to
   the workflow stands for the intent that set the run off. Nothing else is added: what a step does not reference is sent to nobody.

   Whose word it is. A step does something by itself only where its writer's hand is the last on it and on the workflow: what somebody else wrote there waits for a yes. So does a value
   that a PMS keeps. What an AI model wrote is placed as words: no sign in it gives a task to anybody, opens it, or sends it further.

   On Mench a run is what its intents stand on a list for (listed.js), for the member:
     the run        the workflow stands, by the intent that set it off, on the list of how the run stands: under way, waits, done, or ended. The value is why. It is known by the number
                    of its first link, which each later one carries as its own. Who wrote the first is who set it off: @Loops, @API, or the member; only the last reads through a connection
     a step done    the step stands on the list @WorkflowRun with the run's number, and with what came of it: the answer, the task, the message; or, as the value, the entity and the
                    field that were changed; or nothing, which is a yes
   So nothing is lost when a server stops: the next one reads where a run stands and goes on (`due`). One server at a time does (apps/6172865.claims.js). */
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const Mench = require('../engine/mench.js'), harness = require('./5705434'), entities = require('../entities'), zones = require('../zones'), spaces = require('../spaces'), memory = require('../memory'), given = require('../given');
const { inert } = /** @type {any} */ (require('./7663199')), { FORM_SETTINGS, MENTION, REPLY, LISTED_INTENT: LISTED } = require('../ids'), { isRef } = require('../listed');
const N = Number, MOST = require('../numbers')({ words: 'CharactersOfAStepToldToTheNext', named: 'ValuesAStepChanges', runs: 'RunsOfAWorkflowShown' });
const skill = require('../skills').reads({ DoOneStepOfAWorkflow: { needs: 'words', may: 'workflow, title, member, total, n, step', lists: { done: 'n?, step?, title?, by?, answer, task?, state?, message?, changed?, words' } } });
const BORN = { flow: 'aiworkflow', run: 'workflowrun', waits: 'atworkstateswaitsforyou', now: 'atworkstatesunderway', done: 'atworkstatesdone', closed: 'workflowrunstopped', was: 'cancelled', loops: 'loops', api: 'api', due: 'duedate', start: 'startafter' };
const DOES = /** @type {Record<string, string>} */ ({ makeatask: 'task', sendamessage: 'message', changeavalue: 'value', waitforayes: 'yes' });      // what a step can do, by the handle its entity was born with

/* ---------- pure ---------- */
/** What a step does, from its words as Mench keeps them: { does, waits, named: whom the line that says it names, [{ id, mark }], lines: its other lines }
    @param {any} body @param {Map<number, string>} kinds an entity's number → 'task' | 'message' | 'value' | 'yes' */
function readStep(body, kinds) {
  const out = { does: 'ask', waits: false, named: /** @type {{ id: number, mark: string }[]} */ ([]), lines: /** @type {string[]} */ ([]) }, says = (/** @type {any} */ s) => !!s.ref && s.sign === '@' && !s.prefix && kinds.has(N(s.name));
  for (const ln of Mench.tokenize(String(body || ''))) {
    const first = ln.segs.findIndex(says); if (first < 0) { out.lines.push(ln.raw); continue; }
    for (const [i, s] of ln.segs.entries()) { if (!says(s)) continue; const what = String(kinds.get(N(s.name))); if (what === 'yes') out.waits = true;
      else if (out.does === 'ask') { out.does = what; out.named = ln.segs.slice(i + 1).filter((/** @type {any} */ x) => x.ref && x.sign === '@' && !says(x)).map((/** @type {any} */ x) => ({ id: N(x.name), mark: x.prefix })); } }
    if (ln.segs.slice(0, first).some((/** @type {any} */ s) => s.ref || (s.text || '').trim())) out.lines.push(ln.segs.map((/** @type {any} */ s) => (says(s) ? '' : s.ref ? s.prefix + s.sign + s.name : s.text)).join('').replace(/[ \t]{2,}/g, ' ').trimEnd());      // inside a sentence: the sentence stays
  }
  return out;
}
/** Which intents these lines reference @param {string[]} lines @returns {number[]} */
const leadsIn = lines => [...new Set(Mench.tokenize(lines.join('\n')).flatMap((/** @type {any} */ ln) => ln.segs.filter((/** @type {any} */ s) => s.ref && s.sign === '#' && /^\d+$/.test(s.name)).map((/** @type {any} */ s) => N(s.name))))];
/** The lines, with what came of each intent they reference in its place. `came`: an intent's number → { id } (the intent it made), or { title, words } @param {string[]} lines @param {Map<number, any>} came */
function fill(lines, came) {
  return Mench.tokenize(lines.join('\n')).map((/** @type {any} */ ln) => {
    const of = (/** @type {any} */ s) => (s.ref && s.sign === '#' ? came.get(N(s.name)) : undefined), hits = ln.segs.filter(of); if (!hits.length) return ln.raw;
    const whole = hits.length === 1 && ln.segs.every((/** @type {any} */ s) => s === hits[0] || (!s.ref && !(s.text || '').trim()));
    return ln.segs.map((/** @type {any} */ s) => { const c = of(s); return c ? (c.id ? '#' + c.id : whole ? c.words : c.title) : s.ref ? s.prefix + s.sign + s.name : s.text; }).join('');
  }).join('\n');
}
/** "2", or "2 17:00": so many days from today; anything else as it is @param {any} value @param {string} today */
const inDays = (value, today) => { const m = /^(\d{1,3})(?:[ T](\d{1,2}:\d{2}))?$/.exec(String(value).trim()); return m ? new Date(Date.parse(today) + N(m[1]) * 86400000).toISOString().slice(0, 10) + (m[2] ? ' ' + m[2].padStart(5, '0') : '') : value; };
const titleIn = (/** @type {string} */ text) => (String(text).split('\n').find(l => l.trim()) || '').trim();

/** @param {any} at what apps/3467924.js hands over: its own way to ask a model, and what the site can do in a member's name (`works`, server.js) */
module.exports = ({ q, write, idsOf, pub, Say, Refuse, claims = null, tell = null, log = () => {}, openBody, stepsIn, ask, namesAI, wordsOf, turnOf, works, last = new Map(), halted = () => false }) => {
  const going = new Map();                                   // the runs this server is at: run → { step: the one it is on, input, flow, end: told to end after it, looked }
  const resting = new Map();                                 // those that wait for a task to be done: run → the task
  const at = async () => { const ids = await idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h]) || 0])); };
  const kinds = () => memory.made('what a step of a workflow does', async () => new Map((((await entities.tree(q, 'WorkflowSteps', 1)) || {}).kids || []).filter((/** @type {any} */ k) => DOES[k.born]).map((/** @type {any} */ k) => [k.id, DOES[k.born]])));
  // (a run that was stopped stands on a list of its own. Those stopped before it had one stand on the list of cancelled tasks still, and are read there: `was`)
  const states = (/** @type {any} */ t) => [t.waits, t.now, t.done, t.closed, t.was].filter(Boolean);
  const mine = (/** @type {any} */ me) => { if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const named = async (/** @type {string} */ text) => pub.named(String(text), await pub.lookup(q, [text], []));
  const RUN = (/** @type {any} */ t) => ({ entity_type: LISTED, entity_out: states(t), intent_in: mench.SOME, intent_out: mench.SOME });      // the links that say how a run stands

  /* ---------- how a run stands ---------- */
  /** One step as a run finds it: { id, hashtag, title, does, waits, named, lines, strange: somebody else's hand is the last on it }. `flow`: is the workflow itself as its writer left it? */
  async function stepsAs(me, w, input) {
    const k = await kinds(), list = await stepsIn(me, w, input), hands = new Map((list.length ? await mench.intents(q, { with: { c: 'version' }, id: [w.id, ...list.map((/** @type {any} */ s) => s.id)] }, 'p.id, c.entity_creator AS creator') : []).map((/** @type {any} */ r) => [N(r.id), N(r.creator)])), names = await pub.lookup(q, list.map((/** @type {any} */ s) => s.body), []), out = [];
    for (const s of list) { const is = readStep(s.body, k), refs = Mench.tokenize(s.body).flatMap((/** @type {any} */ ln) => ln.segs.filter((/** @type {any} */ x) => x.ref && x.sign === '@').map((/** @type {any} */ x) => N(x.name)));
      const does = is.does === 'ask' && is.waits && !(await namesAI(refs)) ? 'yes' : is.does; out.push({ id: s.id, hashtag: s.hashtag, body: s.body, title: titleIn(pub.named(is.lines.join('\n'), names)).slice(0, 200) || '#' + s.hashtag, ...is, does, strange: hands.get(s.id) !== me.id || hands.get(w.id) !== me.id }); }
    return out;
  }
  /** A run as it stands, for its member: { id, link, state: 'now' | 'waits' | 'done' | 'closed', why, by, at, began, site, w, input: { id, hashtag, body, title }, steps: [a step, with made: the intent that came of it, changed: [entities], yes, over: is it done] }
      @param {any} me @param {number} id */
  async function read(me, id) {
    const t = await at(); if (!t.run || !me || !me.id) return null;
    // (found by its workflow, which its first interaction says: one that was stopped stands on the list its member's cancelled tasks stand on, which may be thousands)
    const [first] = await mench.interactions(q, { id }, 'entity_creator AS creator, time, entity_domain AS domain, intent_out AS flow'), [l] = first && first.flow ? await mench.links(q, { with: { c: 'id' }, ...RUN(t), entity_in: me.id, intent_out: N(first.flow), if: '(l.id = :run OR l.num = :run)', given: { run: N(id) } }, 'l.id, l.entity_out, l.intent_in, l.intent_out, l.value, c.time', 'l.id DESC', 1) : []; if (!l) return null;
    const open = async (/** @type {number} */ x) => { const [p] = await mench.intents(q, { id: x, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator'), body = p ? await openBody(p, me) : null; return body === null || body === undefined ? null : { id: N(p.id), hashtag: p.hashtag, creator: N(p.creator), body: String(body), title: titleIn(await named(body)).slice(0, 200) }; };
    const w = await open(N(l.intent_out)), input = N(l.intent_in) === N(l.intent_out) ? w : await open(N(l.intent_in)); if (!w || !input) return null;
    const steps = await stepsAs(me, w, input), came = steps.length ? await mench.links(q, { entity_type: LISTED, entity_out: t.run, entity_in: me.id, num: N(id), intent_in: steps.map(s => s.id) }, 'id, intent_in, intent_out, value', 'id') : [];
    const ends = await works.states(came.filter((/** @type {any} */ c) => c.intent_out).map((/** @type {any} */ c) => N(c.intent_out)));
    const all = steps.map(s => { const own = came.filter((/** @type {any} */ c) => N(c.intent_in) === s.id), made = N((own.filter((/** @type {any} */ c) => c.intent_out).pop() || {}).intent_out) || 0, changed = own.filter((/** @type {any} */ c) => isRef(c.value)).map((/** @type {any} */ c) => N(String(c.value).slice(1))), yes = own.some((/** @type {any} */ c) => !c.intent_out && !c.value), task = s.does === 'task' && made ? ends.get(made) || '' : '';
      return { ...s, made, changed, yes, task, over: s.does === 'yes' ? yes : s.does === 'value' ? changed.length > 0 : s.does === 'message' ? !!made : !!made && (!s.waits || yes || task === 'Finished') }; });
    return { id: N(id), link: N(l.id), state: N(l.entity_out) === t.now ? 'now' : N(l.entity_out) === t.waits ? 'waits' : N(l.entity_out) === t.done ? 'done' : 'closed', why: l.value || '', by: N(first.creator), began: new Date(first.time).getTime(), at: new Date(l.time).getTime(), site: N(first.domain), w, input, own: w.id === input.id, steps: all };
  }
  /** How it stands from now on, in place of how it stood: 0 where somebody else said so meanwhile @param {any} site @param {any} me @param {any} r @param {string} state */
  const stands = async (site, me, r, state, why = '') => { const t = await at(); return write(async (/** @type {any} */ run) => { const [now] = await mench.links(run, { ...RUN(t), entity_in: me.id, intent_out: r.w.id, if: '(l.id = :run OR l.num = :run)', given: { run: r.id } }, 'l.id', 'l.id DESC', 1); if (N((now || {}).id || 0) !== r.link) return 0;
    return mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: t[state] || (state === 'closed' && t.was), intent_in: r.input.id, intent_out: r.w.id, num: r.id, value: String(why).slice(0, 400) || null, replaces: r.link }); }); };
  /** What came of a step: a link for each @param {any} site @param {any} me @param {any} r @param {any} s @param {any[]} rows */
  const noted = async (site, me, r, s, rows) => { const t = await at(); return write((/** @type {any} */ run) => mench.writeAll(run, site.id, me.id, rows.map(c => ({ type: LISTED, entity_in: me.id, entity_out: t.run, intent_in: s.id, num: r.id, ...c })))); };
  const told = (/** @type {any} */ me, /** @type {any} */ r, /** @type {string} */ title, body = '') => { if (tell && Date.now() - ((going.get(r.id) || {}).looked || 0) > 5000) Promise.resolve(tell(me, { title, body, to: '/' + r.input.hashtag, tag: 'flow' + r.id })).catch(() => {}); };

  /* ---------- what a step says ---------- */
  const nameOf = async (/** @type {number[]} */ ids) => { const by = new Map((ids.length ? await mench.entities(q, { id: ids }, "id, handle, coalesce(nullif(name, ''), handle) AS name") : []).map((/** @type {any} */ u) => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name }])); return ids.map(id => by.get(id)).filter(Boolean); };
  const ownWords = async (/** @type {any} */ body) => wordsOf(await named(body)).slice(0, MOST.words);
  /** What came of a step, in words @param {any} me @param {any} s */
  async function cameOf(me, s) {
    if (s.changed.length) { const words = (await nameOf([...new Set(s.changed)])).map((/** @type {any} */ u) => u.name).join(', '); return { title: words, words }; }
    const [p] = s.made ? await mench.intents(q, { id: s.made, body: mench.SOME }, 'id, hashtag, body, entity_creator AS creator') : [], body = p ? await openBody(p, me) : null, words = body === null || body === undefined ? '' : await ownWords(body);
    return { title: titleIn(words).slice(0, 200), words, tag: p && p.hashtag, by: p && N(p.creator) };
  }
  // the lines of a step, with what came of the others in the place of each reference to them. A model's words, and a program's, are words: no sign in them is a reference
  async function filled(me, r, s) {
    const came = new Map(), safe = (/** @type {any} */ c) => ({ title: inert(c.title), words: inert(c.words) });
    for (const id of leadsIn(s.lines)) {
      if (id === r.w.id || id === r.input.id) { const words = await ownWords(r.input.body); came.set(id, safe({ title: titleIn(words).slice(0, 200), words })); continue; }
      const x = r.steps.find((/** @type {any} */ y) => y.id === id); if (x) came.set(id, x.made && x.does !== 'ask' ? { id: x.made } : safe(await cameOf(me, x)));
    }
    return fill(s.lines, came);
  }
  /** What a step is about to do, as it will be done: a task { text }, a message { to, words }, values { changes: [{ id, name, handle, field, label, was, to, pms }] }, or, of one that only waits, { words }
      @param {any} site @param {any} me @param {any} r @param {any} s */
  async function prepare(site, me, r, s) {
    const text = await filled(me, r, s);
    if (s.does === 'message') {
      const to = await nameOf([...new Set(/** @type {number[]} */ (s.named.map((/** @type {any} */ x) => x.id)))].filter(id => id !== me.id)); if (!to.length) throw new Say(Sx('SayItNamesNobodyToSendTheMessageToWriteTheirHan2qkj', "It names nobody to send the {message} to: write their {handles} after it, on the same line"));
      const { ids: tongues } = await pub.languages(q), says = text.split('\n').filter(l => { const m = /^[ \t]*([-+!?:;.,|=_~^*]?)@(\d+)[ \t]*$/.exec(l); return !m || (!m[1] && !tongues.has(N(m[2]))); });      // who reads the step, and its language, are the step's own
      const from = says.findIndex(l => l.trim()), under = says.slice(from + 1).join('\n').trim(); return { to, words: await named(under || (says[from] || '').trim()) };
    }
    if (s.does === 'task') {
      const t = await at(), map = await spaces.now(), here = [...Mench.tokenize(text).flatMap((/** @type {any} */ ln) => ln.segs.filter((/** @type {any} */ x) => x.ref && x.sign === '@').map((/** @type {any} */ x) => N(x.name))), ...s.named.map((/** @type {any} */ x) => x.id)].find(id => map.byId.has(id)), today = zones.dayIn((await zones.now(q)).of(here || 0)), [mark] = await nameOf([t.run]);
      const lines = text.split('\n').map(l => { const m = /^([ \t]*@(\d+)[ \t]+)(\S.*)$/.exec(l); return m && [t.due, t.start].includes(N(m[2])) ? m[1] + inDays(m[3], today) : l; });
      return { text: await named([...lines, ...s.named.map((/** @type {any} */ x) => (x.mark || map.byId.has(x.id) ? x.mark + '@' : given.now.mark) + x.id), '@' + mark.handle + ' ' + harness.flowStepSays(r.steps.indexOf(s) + 1, r.steps.length, s.title, r.w.title || '#' + r.w.hashtag)].join('\n')) };
    }
    if (s.does === 'value') {
      const fields = new Set((await memory.made('the fields there are', () => entities.under(q, FORM_SETTINGS))).map((/** @type {any} */ u) => u.id)), sets = [];
      for (const l of text.split('\n')) { const m = /^[ \t]*@(\d+)(?:[ \t]+(.*))?$/.exec(l); if (m && fields.has(N(m[1]))) sets.push({ field: N(m[1]), to: (await named((m[2] || '').trim())).replace(/\u2060/g, '') }); }
      if (!sets.length) throw new Say(Sx('SayItNamesNoFieldAndNoValueWriteEachOnALineOfIt44nn', "It names no field and no value: write each on a line of its own, the field first"));
      const ids = [...new Set(/** @type {number[]} */ (s.named.map((/** @type {any} */ x) => x.id)))], from = ids.length ? ids : (await mench.links(q, { intent_in: r.input.id, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT entity_in', 'entity_in', 60)).map((/** @type {any} */ x) => N(x.entity_in)).filter((/** @type {number} */ id) => !fields.has(id));
      const changes = []; for (const u of await nameOf(from)) { const has = []; for (const x of sets) { const f = await works.value(site, me, u.id, x.field); if (f) has.push({ ...u, field: x.field, label: f.name, was: f.was, to: x.to, pms: f.pms }); else if (ids.length) throw new Say(Sx('SayHasNoField8yk2', "{} has no field {}", u.name, ((await nameOf([x.field]))[0] || {}).name || '')); } if (has.length === sets.length) changes.push(...has); if (changes.length > MOST.named) break; }
      if (!changes.length) throw new Say(Sx('SayItNamesNoEntityWithThatFieldAndNeitherDoesTh7i98', "It names no {entity} with that field, and neither does the {intent} that set the run off"));
      return { changes: changes.slice(0, MOST.named), pms: changes.some(c => c.pms) };
    }
    return { words: wordsOf(await named(text)) };
  }
  /** ...and does it, once @param {any} site @param {any} me @param {any} r @param {any} s @param {any} ready @param {string} [words] what a message says instead, as its member changed it */
  async function perform(site, me, r, s, ready, words) {
    const as = { ...me, viaFlow: true };                                                 // (what it writes sets off no workflow: apps/3467924.js, wakeApps)
    if (s.does === 'task') return noted(site, me, r, s, [{ intent_out: (await works.task(site, as, { text: ready.text })).id }]);
    if (s.does === 'message') return noted(site, me, r, s, [{ intent_out: (await works.message(site, as, { to: ready.to.map((/** @type {any} */ u) => u.handle), text: words && words.trim() ? words.trim() : ready.words })).id }]);
    for (const c of ready.changes) if (c.was !== c.to) await works.value(site, me, c.id, c.field, c.to);
    return noted(site, me, r, s, [...new Set(ready.changes.flatMap((/** @type {any} */ c) => [c.field, c.id]))].map(id => ({ value: '@' + id })));
  }

  /* ---------- a run ---------- */
  // One server at a time is at a run: whoever does something of it holds it. false: it is held
  async function hold(id, here, work) {
    const claim = 'flow:' + id; if (going.has(id) || (claims && !(await claims.take(claim).catch(() => false)))) return false;
    going.set(id, here); try { await work(); return true; } finally { going.delete(id); if (claims) await claims.free(claim).catch(() => {}); }
  }
  /** Does the steps that are left, one after the other, until the run is done, ends or waits @param {any} site @param {any} whose @param {number} id @param {any} [may] */
  const go = (site, whose, id, may = null) => { /** @type {any} */ const here = { member: whose.id, step: 0, input: 0, flow: 0, end: false, looked: 0 }, tried = new Set(); resting.delete(id);
    return hold(id, here, async () => { for (;;) {
      const r = halted() ? null : await read(whose, id); if (!r || r.state !== 'now') return; Object.assign(here, { input: r.input.id, flow: r.w.id });
      const own = r.by === whose.id, me = own ? whose : { ...whose, viaLoop: true }, all = r.steps.length, i = r.steps.findIndex(s => !s.over), s = r.steps[i], n = i + 1, key = whose.id + ':' + (await at()).flow, which = 'the workflow #' + r.w.hashtag + ' of member ' + whose.id + (r.own ? '' : ' at #' + r.input.hashtag);
      const end = async (/** @type {string} */ why) => { if (halted()) return; await stands(site, whose, r, 'closed', why); last.set(key, { ok: false, at: Date.now(), error: why }); log(which + ', ended after ' + i + ' of ' + all + ' steps'); };
      // what could not be done waits for a word where its member set the run off, and ends one that a loop or a program did: nobody is there to give it
      const stop = async (/** @type {string} */ why) => { if (halted()) return; if (!own) return end(why); await stands(site, whose, r, 'waits', why); told(whose, r, Sx('SayAWorkflowWaitsForYourWord', "A workflow waits for your word"), r.w.title + ': ' + why); log(which + ', waits at step ' + n + ' of ' + all); };
      const wait = async () => { await stands(site, whose, r, 'waits'); told(whose, r, Sx('SayAWorkflowWaitsForYourYes', "A workflow waits for your yes"), r.w.title + ': ' + s.title); log(which + ', waits for a yes at step ' + n + ' of ' + all); };
      if (!s) { await stands(site, whose, r, 'done'); last.set(key, { ok: true, at: Date.now(), intent: r.input.hashtag }); if (own && Date.now() - r.began > 60000) told(whose, r, Sx('SayAWorkflowIsDone', "A workflow is done"), r.w.title); return log(which + ', done: ' + all + ' steps'); }
      if (here.end) return end(Sx('SayYouEndedIt5hgk', "you ended it"));
      here.step = s.id;
      if (s.does === 'yes' || (s.does === 'ask' && s.made)) return wait();
      if (s.does === 'task' && s.made) { if (s.task === 'Cancelled') return end(Sx('SayTheTaskOfStepWasCancelled20oo', "the {task} of {step} {} was cancelled", n)); if (s.task) resting.set(id, s.made); return s.task ? undefined : end(Sx('SayTheTaskOfStepIsGone3e6k', "the {task} of {step} {} is gone", n)); }
      if (tried.has(s.id)) return stop(harness.flowStopSays(n)); tried.add(s.id);
      if (s.does === 'ask') {
        const done = []; for (const [j, x] of r.steps.slice(0, i).entries()) if (x.does !== 'yes') { const c = await cameOf(me, x), [by] = c.by ? await nameOf([c.by]) : []; done.push({ n: j + 1, step: x.hashtag, title: x.title, answer: x.does === 'ask' ? c.tag || '' : '', by: x.does === 'ask' && by ? by.handle : '', task: x.does === 'task' ? c.tag || '' : '', state: x.task, message: x.does === 'message' ? c.tag || '' : '', changed: x.does === 'value' ? c.words : '', words: x.does === 'value' ? '' : c.words }); }
        const words = (await named(s.lines.join('\n'))).trim(), also = skill('DoOneStepOfAWorkflow', { workflow: r.w.hashtag, title: r.w.title, member: me.handle, total: all, n, step: s.hashtag, words: words.slice(0, MOST.words), done });
        // the other intents it names are told beside it, each with what it leads to: a step brings what it references, as any intent does. What came of the steps before, and the intent that set the run off, stand in its words already
        const refs = leadsIn(s.lines).filter(x => x !== r.w.id && x !== r.input.id && !r.steps.some(o => o.id === x)), except = [...(await kinds()).keys()];      // (nor are the entities that say what a step does anything it is about)
        const got = await ask(site, me, { run: id, w: r.w, input: r.input, step: s, words, also, refs, except, ids: r.steps.filter(x => x.made && x.does === 'ask').map(x => x.made), says: harness.flowStepSays(n, all, s.title, r.w.title || '#' + r.w.hashtag), n, may: may = may || turnOf(me) });
        if (!got.came) { if (halted()) return; return stop(got.why || harness.flowStopSays(n)); } await noted(site, whose, r, s, [{ intent_out: got.came.id }]); continue;
      }
      try { const ready = await prepare(site, me, r, s); if (s.strange || ready.pms || (s.waits && s.does !== 'task')) return wait(); await perform(site, me, r, s, ready); }
      catch (e) { if (!(e instanceof Say)) throw e; return stop(String(/** @type {any} */ (e).message)); }
    } }); };
  const begin = (/** @type {any} */ site, /** @type {any} */ me, /** @type {number} */ id, /** @type {any} */ may = null) => go(site, me, id, may).catch(async e => { log('the run ' + id + ' of a workflow of member ' + me.id + ' broke off: ' + String((e && e.message) || e).slice(0, 200));
    const r = halted() ? null : await read(me, id).catch(() => null); if (r && r.state === 'now') await stands(site, me, r, r.by === me.id ? 'waits' : 'closed', Sx('SaySomethingWentWrongHere0nke', "something went wrong here")).catch(() => {}); });

  const FLOW = `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :flow AND k.entity_out IS NULL AND k.intent_out IS NULL)`;      // p is a workflow: it references @AIWorkflow. (What a run made says which step it was after @WorkflowRun)
  const row = async (/** @type {any} */ p, /** @type {any} */ me) => { const body = p ? await openBody(p, me) : null; return body === null || body === undefined ? null : { id: N(p.id), hashtag: p.hashtag, body: String(body), creator: N(p.creator) }; };
  /** Is this intent a workflow? @param {any} me @param {number} id */
  const flowAt = async (me, id) => { const t = await at(); return t.flow ? row((await mench.intents(q, { id, body: mench.SOME, if: FLOW, given: { flow: t.flow } }, 'id, hashtag, body, entity_creator AS creator'))[0], me) : null; };
  /** The workflow this intent of a member's replies to, where it is theirs too @param {any} me @param {number} id */
  const above = async (me, id) => { const t = await at(); return t.flow ? row((await mench.links(q, { with: { p: 'intent_out' }, intent_in: id, entity_type: REPLY, entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': me.id, if: FLOW, given: { flow: t.flow } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'l.id', 1))[0], me) : null; };
  /** Does one of these steps do more than ask? @param {any} me @param {any} w @param {any} input */
  const acts = async (me, w, input) => (await stepsAs(me, w, input)).some(s => !['ask', 'yes'].includes(s.does));
  /** A run begins: gives its number, or 0 where this intent has one under way that this server is at @param {any} site @param {any} me @param {any} w @param {any} input @param {any} [may] */
  async function start(site, me, w, input, may = null) {
    const t = await at(); if (!t.run || !t.now) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    for (const o of await mench.links(q, { ...RUN(t), entity_out: [t.now, t.waits], entity_in: me.id, intent_in: input.id, intent_out: w.id }, 'coalesce(num, id) AS run, entity_out', 'id')) {
      if (going.has(N(o.run))) return 0; const r = N(o.entity_out) === t.waits ? await read(me, N(o.run)) : null; if (r) await stands(site, me, r, 'closed', Sx('SayANewerRunTookItsPlace0tif', "a newer run took its place"));      // what still waited for a word is not asked twice
    }
    const id = await write((/** @type {any} */ run) => mench.write(run, site.id, (me.viaLoop && t.loops) || (me.viaKey && t.api) || me.id, LISTED, { entity_in: me.id, entity_out: t.now, intent_in: input.id, intent_out: w.id })); begin(site, me, id, may); return id;
  }

  /** What its member says of it, signed in on the site: run (a workflow), yes (go on; `words` where they changed a message), end @param {any} site @param {any} me @param {{ intent?: string, run?: any, do?: string, words?: any }} body */
  async function act(site, me, body) {
    mine(me); const none = () => new Say(Sx('SayThatIsNoWorkflowOfYours', "That is no workflow of yours"));
    if (body.do === 'run') { const [p] = await mench.intents(q, { named: String(body.intent || '').replace(/^#/, ''), entity_creator: me.id }, 'id'), w = p ? await flowAt(me, N(p.id)) : null; if (!w) throw none();
      if (!(await stepsIn(me, w, w)).length) throw new Say(harness.flowNoneSays('AIWorkflow')); const id = await start(site, me, w, w); if (!id) throw new Say(Sx('SayItIsRunningAlready', "It is running already")); return { ok: true, run: id }; }
    const id = N(body.run), r = await read(me, id); if (!r || !['now', 'waits'].includes(r.state)) throw none();
    if (body.do === 'end') { const here = going.get(id); if (here) here.end = true; else { resting.delete(id); await stands(site, me, r, 'closed', Sx('SayYouEndedIt5hgk', "you ended it")); } return { ok: true }; }
    if (body.do !== 'yes') throw none();
    const s = r.steps.find(x => !x.over), ok = await hold(id, { member: me.id, step: s ? s.id : 0, input: r.input.id, flow: r.w.id, end: false, looked: Date.now() }, async () => {
      const now = await read(me, id); if (!now || now.link !== r.link) return;                                  // it went on meanwhile
      if (s && r.state === 'waits' && !r.why && ['message', 'value', 'task'].includes(s.does) && !s.made) await perform(site, me, r, s, await prepare(site, me, r, s), typeof body.words === 'string' ? body.words.slice(0, 8000) : undefined);
      else if (s && !(r.state === 'waits' && r.why)) await noted(site, me, r, s, [{}]);                        // a yes; to what waits for a task, that it goes on without it
      if (r.state === 'waits') await stands(site, me, r, 'now');
    });
    if (!ok) throw new Say(Sx('SayItIsBeingDoneLookAgainInAMoment462a', "It is being done. Look again in a moment")); begin(site, me, id); return { ok: true };
  }

  /* ---------- what is shown ---------- */
  /** What a page is sent of a run @param {any} site @param {any} me @param {any} r */
  async function shown(site, me, r) {
    const s = r.steps.find((/** @type {any} */ x) => !x.over), here = going.get(r.id), asks = r.state === 'waits' && !r.why && s && !s.made ? await prepare(site, me, r, s).catch(e => ({ error: e instanceof Say ? String(/** @type {any} */ (e).message) : Sx('SaySomethingWentWrongHere0nke', "something went wrong here") })) : undefined, tags = new Map(), ids = r.steps.map((/** @type {any} */ x) => x.made).filter(Boolean);
    for (const p of ids.length ? await mench.intents(q, { id: ids }, 'id, hashtag') : []) tags.set(N(p.id), p.hashtag);
    return { run: r.id, flow: { hashtag: r.w.hashtag, title: r.w.title }, of: r.own ? undefined : { hashtag: r.input.hashtag, title: r.input.title }, state: r.state, why: r.why || undefined, at: r.at, ending: (here && here.end) || undefined, rests: (r.state === 'now' && !here && s && s.does === 'task' && s.made > 0) || undefined, needs: r.state === 'waits' && !r.why && s ? s.does : undefined, asks,
      steps: await Promise.all(r.steps.map(async (/** @type {any} */ x) => ({ hashtag: x.hashtag, title: x.title, does: x.does, waits: x.waits || undefined, made: tags.get(x.made), strange: (x === s && x.strange && !['ask', 'yes'].includes(x.does)) || undefined, changed: x.changed.length ? (await nameOf(x.changed)).map((/** @type {any} */ u) => u.name).join(', ') : undefined, over: x.over || undefined, now: (here && here.step === x.id && r.state === 'now') || undefined }))) };
  }
  /** A workflow as its page says it: { steps: how many, mine, does: [{ hashtag, title, does, waits, strange }], runs }; null where the intent is none @param {any} site @param {any} me @param {number} id */
  async function card(site, me, id) {
    const t = await at(), w = await flowAt(me, id); if (!w) return null; const own = !!me && w.creator === me.id && !me.viaKey, list = own ? await stepsAs(me, w, w) : await stepsIn(me, w, w); if (!list.length) return null;
    const runs = []; for (const l of own ? await mench.links(q, { ...RUN(t), entity_in: me.id, intent_out: w.id }, 'coalesce(num, id) AS run', 'id DESC', MOST.runs) : []) { const r = await read(me, N(l.run)); if (r) runs.push(await shown(site, me, r)); }
    return { steps: list.length, mine: own || undefined, does: own ? list.map((/** @type {any} */ s) => ({ hashtag: s.hashtag, title: s.title, does: s.does, waits: s.waits || undefined, strange: (s.strange && !['ask', 'yes'].includes(s.does)) || undefined })) : undefined, runs: own ? runs : undefined };
  }
  /** The newest run each of these intents set off, where it is another intent than the workflow: Map(intent → [as a page is sent it]) @param {any} site @param {any} me @param {number[]} ids */
  async function atIntents(site, me, ids) {
    const t = await at(), out = new Map(); if (!t.run || !ids.length) return out;
    for (const l of await mench.links(q, { ...RUN(t), entity_in: me.id, intent_in: ids, if: 'l.intent_in <> l.intent_out' }, 'DISTINCT ON (l.intent_in, l.intent_out) l.intent_in, coalesce(l.num, l.id) AS run', 'l.intent_in, l.intent_out, l.id DESC', 40)) { const r = await read(me, N(l.run)); if (r) out.set(r.input.id, [...(out.get(r.input.id) || []), await shown(site, me, r)]); }
    return out;
  }
  /** The runs of a member, for At Work: { waits, now, done }, each a line { kind: 'flow', intent: what set it off, at, flow } @param {any} site @param {any} me @param {number} [since] */
  async function work(site, me, since = 86400000) {
    const t = await at(), /** @type {Record<string, any[]>} */ out = { waits: [], now: [], done: [] }; if (!t.run) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, ...RUN(t), entity_out: [t.waits, t.now, t.done].filter(Boolean), entity_in: me.id, if: '(l.entity_out <> :done OR c.time > :since)', given: { done: t.done, since: new Date(Date.now() - since) } }, 'coalesce(l.num, l.id) AS run', 'l.id DESC', 40)) { const r = await read(me, N(l.run)); if (r && r.state !== 'closed') out[r.state].push({ kind: 'flow', intent: r.input.id, at: r.at, flow: await shown(site, me, r) }); }
    return out;
  }
  /** The runs that are under way and that no server is at: what a restart left, and those whose task is done by now. [{ member, site, run }] */
  async function due() {
    const t = await at(); if (!t.run || !t.now) return [];
    const rows = (await mench.links(q, { with: { c: 'id' }, ...RUN(t), entity_out: t.now, entity_in: mench.SOME }, 'l.entity_in AS member, coalesce(l.num, l.id) AS run, c.entity_domain AS site', 'l.id', 500)).map((/** @type {any} */ r) => ({ member: N(r.member), run: N(r.run), site: N(r.site) })), tasks = await works.states(rows.map((/** @type {any} */ r) => resting.get(r.run)).filter(Boolean));
    return rows.filter((/** @type {any} */ r) => !going.has(r.run) && !['Pending', 'Working'].includes(tasks.get(resting.get(r.run)) || ''));
  }
  /** Is a run under way here that this intent set off, or whose workflow it is? Whoever asks reads along @param {any} me @param {number} id */
  function reads(me, id) { let on = false; for (const x of going.values()) if (x.member === me.id && (x.input === N(id) || x.flow === N(id))) { x.looked = Date.now(); on = true; } return on; }
  return { read, shown, card, above, start, act, acts, atIntents, work, due, begin, reads, going, resting };
};
Object.assign(module.exports, { readStep, fill, leadsIn, inDays, BORN, DOES });
