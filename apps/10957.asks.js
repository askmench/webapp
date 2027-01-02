// @ts-check
// App 10957 on mench.com: Superpowers (@Superpowers). What waits for somebody's yes: a superpower that is asked for, and what whoever holds one with a yes first wants to do.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody meets a door that is shut to them (rights.js, `lacks`), and there are two ways on:

     they have no superpower for it     they ask for it. A yes gives it to them as they asked: for the space the door was in, or for everything where it was in none
     they have it with a yes first      what they pressed is kept as it was, and waits. A yes carries it out as them, with the superpower for just as long as that takes, and a no leaves everything as it is

   Either is a message from them to whoever may say yes: who answers for the space, and where there is none an administrator. It is an intent like any other, read by those who are in the conversation, so the two can talk about it there, and it waits in
   Messages until it was answered. What it is about is said by links that are written with it and that stand on lists of their own, each by way of what it is about and with the space as its number (0: none):

     @SuperpowersAskedFor     by way of the superpower
     @WaitsForAYes            by way of the key action that is needed, and what they saw as they pressed, in words
     @WaitsForAYesDoor        ... the address of the site that does it
     @WaitsForAYesWith        ... what it is done with, a link for each thing (facts.js)
     @WaitsForAYesStands      what was said to it, by whoever said it, and what came of it: "@ActionApproved", then "@ActionCarriedOut" or "@ActionNotTaken That night was taken meanwhile"; or "@ActionDeclined"

   Nothing is written over, so who asked, who said yes, when, and what came of it can be read back for good. All but the first are private values: whoever is in the conversation reads them on the message, and no list, search or download does.

   Nothing is carried out twice: a yes is written under the lock every writing takes, where none stands. What did not work can be said yes to again, and then whatever it asks back is answered with that yes. */
const mench = require('../interactions'), born = require('../born'), entities = require('../entities'), spaces = require('../spaces'), together = require('../together'), { made } = require('../memory'), { facts, given } = require('../facts'), rightsOf = require('../rights');
const Sx = require('../say');
const { INCLUDE, INCLUDES_ANY, LISTED_INTENT: LISTED } = require('../ids'), { HOW, STANDS, IDEATION, mayAll } = rightsOf;
const N = Number, low = (/** @type {any} */ h) => String(h ?? '').replace(/^[@#]/, '').trim().toLowerCase(), NAMED = `id, handle, coalesce(nullif(name, ''), handle) AS name`;
const LISTS = { power: 'SuperpowersAskedFor', does: 'WaitsForAYes', door: 'WaitsForAYesDoor', with: 'WaitsForAYesWith', stands: 'WaitsForAYesStands' };
const MOST = require('../numbers')({ ask: 'PeopleAskedForAYes', why: 'CharactersInWhyAChangeIsProposed', open: 'YesesAMemberWaitsFor', with: 'ThingsThatWaitWithAYes', line: 'CharactersInAValue', yes: ['MinutesAYesTakes', 60000] });
// what opens at once for whoever presses, so that a yes that comes later would open it for nobody: a call
const AT_ONCE = new Set(['msg/call']);
// what a page sends beside what it is about: which of its steps it is at, and that it was asked once more
const STEPS = new Set(['do', 'confirm', 'confirmed', 'sure', 'seen', 'once']);

/** @typedef {{ id: number, tag: string, creator: number, site: number, time: number, kind: 'power' | 'does', of: number, space: number, words: string, stands: { id: number, how: string, said: string, by: number, time: number }[] }} Ask */
/** How one stands: 'open', 'done', 'no', 'not' (a yes was said, and it did not work) or 'busy' (it is being carried out). Pure @param {{ stands: { how: string, time: number }[] }} a @param {number} [now] */
function standsAs(a, now = Date.now()) { const last = a.stands[a.stands.length - 1]; return !last ? 'open' : last.how === 'done' ? 'done' : last.how === 'declined' ? 'no' : last.how === 'refused' || now - last.time > MOST.yes ? 'not' : 'busy'; }
const LEFT = new Set(['open', 'not']);      // what a yes or a no can still be said to

/* q, pool        the database
   pub            Say and Refuse, and words that name nothing (inert)
   rights         who may do what (rights.js);  person(id)  is this a person with an account
   send(site, me, { to, text, space })   a message, as whoever writes one sends it (apps/3541686.chats.js)
   settled(site, me, key, id)            a conversation of theirs is dealt with up to this message (apps/3541686.own.js). `key`: whom it is with, "Ana+Bo"
   titles(me, tags)  what these intents say first, to this reader: Map(hashtag in small letters → words)
   called(rows, me)  says on each of these entities what it is called for this reader (`title`), where a connection brought it in under no name of its own: a home, a guest
   as(id)         the session of a member by their number, with what they may do, or null for one who is gone
   run(site, as, door, body)             does what a press does, at the address `door`, on the site of that number */
/** @param {{ q: Mench.Query, pool: any, pub: any, rights: any, person: (id: number) => Promise<boolean>, send: (site: any, me: any, body: any) => Promise<any>, settled: (site: any, me: any, key: string, id: number) => Promise<any>, titles: (me: any, tags: string[]) => Promise<Map<string, string>>, called?: (rows: any[], me: any) => Promise<any>,
    as: (id: number) => Promise<any>, run: (site: number, as: any, door: string, body: any) => Promise<any>, log?: (line: string) => void }} at */
module.exports = ({ q, pool, pub, rights, person, send, settled, titles, called = async () => {}, as, run, log = () => {} }) => {
  const { Say, Refuse } = pub;
  const lists = () => made('the lists of what waits for a yes', async () => { const at = await born.idsOf(q, Object.values(LISTS)); return Object.fromEntries(Object.entries(LISTS).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); });
  const ready = async () => { const at = await lists(); if (!Object.values(at).every(Boolean)) throw new Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet")); return at; };

  // which intents ask for a yes, or did: asked for every page that shows intents. What one asks for is read where it is shown
  const known = () => made('which intents wait for a yes, or did', async () => { const at = await lists(); return new Set(at.power && at.does ? (await mench.links(q, { entity_type: LISTED, entity_out: [at.power, at.does], intent_in: mench.SOME }, 'DISTINCT l.intent_in')).map(r => N(r.intent_in)) : []); }, { of: [] });
  /** What these ask for, or what one member asked for, the newest first @param {Record<string, any>} where @returns {Promise<Ask[]>} */
  async function asks(where) {
    const at = await lists(); if (!at.power || !at.does || !at.stands) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in', c: 'id' }, entity_type: LISTED, entity_out: [at.power, at.does], entity_in: mench.SOME, if: 'l.entity_creator = p.entity_creator', ...where }, 'l.entity_out AS list, l.entity_in AS of, l.num, l.value, p.id, p.hashtag, p.entity_creator AS creator, c.time, c.entity_domain AS site', 'l.id DESC'); if (!rows.length) return [];
    const said = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: at.stands, intent_in: rows.map(r => N(r.id)) }, 'l.id, l.intent_in, l.value, l.entity_creator AS by, c.time', 'l.id');
    return rows.map(r => ({ id: N(r.id), tag: r.hashtag, creator: N(r.creator), site: N(r.site), time: new Date(r.time).getTime(), kind: /** @type {'power' | 'does'} */ (N(r.list) === at.power ? 'power' : 'does'), of: N(r.of), space: N(r.num) || 0, words: String(r.value || ''), stands: said.filter(s => N(s.intent_in) === N(r.id)).map(stood).filter(s => s.how) }));
  }
  const stood = (/** @type {any} */ s) => ({ id: N(s.id), how: STANDS.of(s.value), said: STANDS.rest(s.value), by: N(s.by), time: new Date(s.time).getTime() });

  /* Who is asked for a yes: whoever answers for the space, and where nobody but the one who asks does, an administrator */
  async function deciders(/** @type {any} */ me, /** @type {number} */ space) {
    const p = await spaces.now(), others = (/** @type {any[]} */ ids) => ids.map(N).filter(id => id !== N(me.id)), heads = space ? others(spaces.heads(p, space, N(me.id))) : [], ids = (heads.length ? heads : others(await rights.who(''))).slice(0, MOST.ask);      // (who(''): whoever may take every one)
    if (!ids.length) throw new Say(Sx('SayThereIsNobodyHereToSayYesToThat', "There is nobody here to say yes to that")); return mench.entities(q, { id: ids }, NAMED);
  }
  // May this member say yes or no to it: an administrator, whoever runs the space it is for, and whoever may give that superpower. Nobody to what they asked for themselves
  const mayDecide = async (/** @type {any} */ me, /** @type {Ask} */ a) => !!me && N(me.id) !== a.creator && (await rights.yes(me, a.space) || (a.kind === 'power' && await rights.mayGive(me, a.of)));
  const signed = (/** @type {any} */ me) => { if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); };
  const mine = async (/** @type {any} */ me) => (me ? (await asks({ 'p.entity_creator': N(me.id) })).filter(a => ['open', 'busy'].includes(standsAs(a))) : []);
  // the message, and behind it the links that say what it is about
  async function ask(/** @type {any} */ site, /** @type {any} */ me, /** @type {number} */ space, /** @type {string} */ text, /** @type {(at: any) => any[]} */ says) {
    const at = await ready(); if ((await mine(me)).length >= MOST.open) throw new Say(Sx('SayOfYoursWaitForAYesAlreadyWaitForAnAnswerToOn1ki2', "{} of yours wait for a yes already. Wait for an answer to one of them", MOST.open));
    const to = await deciders(me, space), t = space ? (await spaces.now()).byId.get(space) : null, done = await send(site, me, { to: to.map(u => u.handle), text, ...(t ? { space: t.handle } : {}) });
    await together(pool, run => mench.writeAll(run, site.id, N(me.id), says(at).map(l => ({ type: LISTED, intent_in: N(done.id), ...(space ? { num: space } : {}), ...l })))); return { tag: done.hashtag, says: Sx('SayItWaitsForTheYesOf0kvr', "It waits for the yes of {}", to.map(u => u.name).join(', ')) };
  }
  const shaped = (/** @type {any} */ text, /** @type {number} */ most) => pub.inert(String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().slice(0, most));

  /* ---------- a superpower that is asked for ---------- */
  /** POST { do: 'ask', power, space, why } @param {any} site @param {any} me @param {any} body */
  async function askFor(site, me, body) {
    signed(me); const p = (await rights.list(me)).powers.find((/** @type {any} */ x) => String(x.id) === String(body.power)); if (!p || p.all) throw new Say(Sx('SayChooseASuperpower', "Choose {a superpower}")); if (p.own === 'one' || mayAll(me)) throw new Say(Sx('SayYouHoldThatOneAlready', "You hold that one already"));
    const t = low(body.space) ? spaces.find(await spaces.now(), body.space) : null; if (low(body.space) && !(t && p.one && (await spaces.of(me)).opens.has(t.id))) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const space = t ? N(t.id) : 0; if ((await mine(me)).some(a => a.kind === 'power' && a.of === N(p.id) && a.space === space)) throw new Say(Sx('SayYouAskedForThatAlreadyItWaitsForAnAnswer5b9m', "You asked for that already. It waits for an answer"));
    const r = await ask(site, me, space, [t ? Sx('SayMayIHaveIn12v5', "May I have {} in {}?", p.name, t.name) : Sx('SayMayIHave857i', "May I have {}?", p.name), shaped(body.why, MOST.why)].filter(Boolean).join('\n'), at => [{ entity_out: at.power, entity_in: N(p.id) }]);
    log('member ' + me.id + ' asked for @' + p.handle + (space ? ' in space ' + space : '') + ': #' + r.tag); return { ok: true, ask: r.tag, says: r.says };
  }
  /** What somebody was refused, as their page is told it: the superpower that would do, which they can ask for, and the space it is for. Nothing where no superpower gives it @param {any} me */
  async function lacking(me) {
    const l = me && me.lacks; if (!l || l.waits || me.viaKey || me.viaLoop) return undefined; const all = (await rights.powers()).filter((/** @type {any} */ x) => x.born !== IDEATION), opens = (/** @type {any} */ x) => !!l.app && x.under.some((/** @type {any} */ y) => y.app === l.app);      // (an app stands under the superpower that opens it, or under the action it does)
    if (l.power) { const one = all.find((/** @type {any} */ x) => x.id === N(l.power)); return one ? { power: one.id, name: one.name } : undefined; }      // (their own Follow of a superpower: that one is what they lack)
    const a = (await rights.actions()).find((/** @type {any} */ x) => (l.app ? opens(x) : x.born === l.action)), p = all.find(opens) || (a && all.find((/** @type {any} */ x) => a.under.some((/** @type {any} */ y) => y.id === x.id))); if (!p) return undefined;
    const t = l.space ? (await spaces.now()).byId.get(l.space) : null; return { power: p.id, name: p.name, ...(t ? { space: t.handle } : {}) };
  }

  /* ---------- what waits for a yes before it is done ---------- */
  /** What a press was refused for, where whoever pressed holds it with a yes first: it waits, and their page is told so. null where it cannot wait @param {any} site @param {any} me @param {string} door @param {any} body @param {string} words what they saw as they pressed */
  async function hold(site, me, door, body, words = '') {
    const l = me && me.lacks; if (!l || !l.waits || AT_ONCE.has(door)) return null; const a = (await rights.actions()).find((/** @type {any} */ x) => x.born === l.action); if (!a || !(await rights.waits(a.id))) return null;
    const what = facts(body && typeof body === 'object' ? body : {}); if (what.length > MOST.with || what.some(x => x.length > MOST.line)) throw new Say(Sx('SayThatIsTooMuchToWaitForAYesAtOnceDoItInParts7bx3', "That is too much to wait for a yes at once. Do it in parts"));
    for (const x of await mine(me)) if (x.kind === 'does' && x.of === N(a.id)) { const was = await heldOf(x.id); if (was && was.door === door && JSON.stringify(facts(was.body)) === JSON.stringify(what)) throw new Say(Sx('SayThatWaitsForAYesAlready', "That waits for a yes already")); }
    const space = N(l.space) || 0, t = space ? (await spaces.now()).byId.get(space) : null, seen = shaped(words, MOST.why * 3);
    const r = await ask(site, me, space, [t ? Sx('SayMayIDoThisIn4qb4', "May I do this in {}? {}", t.name, a.name) : Sx('SayMayIDoThis7o6f', "May I do this? {}", a.name), seen].filter(Boolean).join('\n'), at => [{ entity_out: at.does, entity_in: N(a.id), value: seen.split('\n')[0].slice(0, 200) || a.name }, { entity_out: at.door, entity_in: N(a.id), value: door }, ...what.map(x => ({ entity_out: at.with, entity_in: N(a.id), value: x }))]);
    log('member ' + me.id + ' waits for a yes to ' + a.born + ' at /api/' + door + ': #' + r.tag); return { ok: false, waits: r.tag, error: r.says };
  }
  /** What would be done: { door, body }, as whoever asked for it wrote it @param {number} id */
  async function heldOf(id) {
    const at = await ready(), rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: LISTED, entity_out: [at.door, at.with], intent_in: id, if: 'l.entity_creator = p.entity_creator' }, 'l.entity_out AS list, l.value', 'l.id'), door = rows.find(r => N(r.list) === at.door);
    return door ? { door: String(door.value), body: given(rows.filter(r => N(r.list) === at.with).map(r => String(r.value))) } : null;
  }

  /* ---------- as it is shown, and the yes or the no ---------- */
  /** Which of these intents ask for something, for their cards, to whoever reads them: Map(its number → { kind, what, space, state, who: who said it, when, said: why it did not work, yours: they say yes or no to it, mine, first: a yes may be one with a yes first, facts }) @param {any} me @param {any[]} ids */
  async function among(me, ids) {
    const all = me && !me.viaKey ? await known() : new Set(), want = ids.map(N).filter(id => all.has(id)), some = want.length ? await asks({ intent_in: want }) : []; if (!some.length) return new Map();
    const p = await spaces.now(), names = new Map((await mench.entities(q, { id: [...new Set(some.flatMap(a => [a.of, ...a.stands.map(s => s.by)]))] }, NAMED + `, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about`)).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover, about: u.about }])), out = new Map();
    for (const a of some) {
      const state = standsAs(a), t = a.space ? p.byId.get(a.space) : null, yours = LEFT.has(state) && await mayDecide(me, a), held = a.kind === 'does' ? await heldOf(a.id).catch(() => null) : null, last = a.stands[a.stands.length - 1], word = [...a.stands].reverse().find(s => ['approved', 'declined'].includes(s.how));
      out.set(a.id, { kind: a.kind, what: names.get(a.of), space: t ? { handle: t.handle, name: t.name } : undefined, state, who: word ? names.get(word.by) : undefined, when: word ? new Date(word.time).toISOString() : undefined, said: last && last.how === 'refused' ? last.said : undefined, yours: yours || undefined, mine: a.creator === N(me.id) || undefined, first: (a.kind === 'power' && yours && await rights.waits(a.of)) || undefined, facts: held ? await read(me, held.body) : undefined });
    }
    return out;
  }
  /* What it would be done with, for whoever decides: each thing as the page calls it, and what it is, an entity or an intent Mench holds by its name. What only says which step of a window it is at is left out */
  async function read(/** @type {any} */ me, /** @type {any} */ body) {
    const rows = facts(body).map(x => { const i = x.indexOf(': '); return { key: x.slice(0, i), says: x.slice(i + 2).replace(/^"([^]*)"$/, '$1') }; }).filter(x => !STEPS.has(x.key.split(/[.[]/)[0]) && !['', 'null', 'false'].includes(x.says)).slice(0, MOST.with);
    const words = rows.map(x => x.says), ids = words.filter(v => /^\d{3,18}$/.test(v)), tags = words.filter(v => /^#?S[0-9a-f]{14}$/.test(v)).map(low), handles = words.filter(v => /^@?[A-Za-z][A-Za-z0-9]{1,59}$/.test(v)).map(low);
    const [by, at, said] = await Promise.all([ids.length ? mench.entities(q, { id: ids }, NAMED) : [], handles.length ? mench.entities(q, { named: handles }, NAMED) : [], tags.length ? titles(me, tags) : new Map()]); await called([...by, ...at], me);
    return rows.map(x => { const v = low(x.says), u = by.find(y => String(y.id) === v) || at.find(y => low(y.handle) === v), key = x.key.replace(/\[\d+\]/g, '').split('.').pop(); return u ? { key, handle: u.handle, says: u.title || u.name } : said.has(v) ? { key, tag: x.says.replace(/^#/, ''), says: said.get(v) || x.says } : { key, says: x.says.slice(0, 300) }; });
  }

  /** What the page Superpowers is told beside who holds which (rights.js, list): { asked: the superpowers this member asked for and has no answer to yet, [{ power, space }], groups: in which the superpowers stand, each with their numbers, spaces: those they are in, as
      deep as each stands, `runs`: the ones whose people they may give one to } @param {any} me */
  async function page(me) {
    const [mine$, kinds, p, how] = await Promise.all([mine(me).catch(() => []), entities.tree(q, 'SuperpowerGroups', 2), spaces.now(), spaces.of(me)]);
    return { asked: mine$.filter(a => a.kind === 'power').map(a => ({ power: a.of, space: (p.byId.get(a.space) || {}).handle })), groups: ((kinds && kinds.kids) || []).map(g => ({ handle: g.handle, name: g.name, cover: g.cover, about: g.about || '', has: (g.kids || []).map(k => N(k.id)) })),
      spaces: spaces.order(p).map(id => p.byId.get(id)).filter(t => (how.opens.has(t.id) || how.runs.has(t.id)) && ![t.id, ...spaces.above(p, t.id)].some(id => p.byId.get(id).archived)).map(t => ({ handle: t.handle, name: t.name, deep: spaces.level(p, t.id), runs: how.runs.has(t.id) || undefined, in: how.opens.has(t.id) || undefined })) };
  }

  const say = (/** @type {any} */ run, /** @type {any} */ site, /** @type {number} */ by, /** @type {any} */ at, /** @type {Ask} */ a, /** @type {string} */ how, /** @type {string} */ said = '') => mench.write(run, site.id, by, LISTED, { entity_out: at.stands, entity_in: a.of, intent_in: a.id, value: STANDS.say(how, said), ...(a.space ? { num: a.space } : {}) });
  /** POST { do: 'answer', ask, yes, first: give it with a yes first } @param {any} site @param {any} me @param {any} body */
  async function answer(site, me, body) {
    signed(me); const at = await ready(), [a] = low(body.ask) ? await asks({ 'p.hashtag': mench.SOME, if: 'l.entity_creator = p.entity_creator AND lower(p.hashtag) = :tag', given: { tag: low(body.ask) } }) : []; if (!a) throw new Say(Sx('SayNothingByThatNameWaitsForAYes', "Nothing by that name waits for a yes")); if (!(await mayDecide(me, a))) throw new Refuse(Sx('SayOnlyWhoeverRunsTheSpaceOrAnAdministratorSays6ma0', "Only whoever runs the {space}, or {an administrator}, says yes or no to that"));
    const yes = body.yes === true, first = yes && a.kind === 'power' && body.first === true; if (first && !(await rights.waits(a.of))) throw new Say(Sx('SayThatOneCannotWaitForAYes', "That one cannot wait for a yes"));
    await together(pool, async run => {
      const said = (await mench.links(run, { with: { c: 'id' }, entity_type: LISTED, entity_out: at.stands, intent_in: a.id }, 'l.id, l.value, l.entity_creator AS by, c.time', 'l.id')).map(stood); if (!LEFT.has(standsAs({ stands: said }))) throw new Say(Sx('SayThatWasDecidedAlready', "That was decided already"));
      await say(run, site, N(me.id), at, a, yes ? 'approved' : 'declined'); if (yes && a.kind === 'power') { await place(run, site, me, { power: a.of, who: a.creator, space: a.space, first }); await say(run, site, N(me.id), at, a, 'done'); }
    });
    log('member ' + me.id + ' said ' + (yes ? 'yes' : 'no') + ' to #' + a.tag); const r = yes && a.kind === 'does' ? await carry(a) : { state: yes ? 'done' : 'no', said: '', got: null };
    if (yes && a.kind === 'does') { await together(pool, run => say(run, site, a.creator, at, a, r.state === 'done' ? 'done' : 'refused', r.said)); log('#' + a.tag + (r.state === 'done' ? ' was carried out' : ' was not carried out')); }
    await theirs(a, me).then(key => settled(site, me, key, a.id)).catch(e => log('#' + a.tag + ' still waits in Messages: ' + e.message)); return r.state === 'not' ? { ok: false, error: r.said, state: r.state } : { ok: true, state: r.state, ...(r.got && r.got.hashtag ? { into: r.got.hashtag } : {}) };
  }
  // whom the conversation is with that it stands in, for one of those who are in it
  const theirs = async (/** @type {Ask} */ a, /** @type {any} */ me) => { const p = await spaces.now(); return (await mench.links(q, { with: { u: 'entity_in' }, intent_in: a.id, entity_type: INCLUDES_ANY, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT u.id, u.handle')).filter(u => N(u.id) !== N(me.id) && !p.byId.has(N(u.id))).map(u => u.handle).join('+'); };
  // does it, as whoever asked for it: with what they hold, and for this once what it takes. What it asks back is answered by whoever reads that and says yes once more
  async function carry(/** @type {Ask} */ a) {
    const held = await heldOf(a.id), who = held && await as(a.creator), act = (await rights.actions()).find((/** @type {any} */ x) => x.id === a.of), not = (/** @type {string} */ said) => ({ state: 'not', said, got: null }); if (!held || !who || !act) return not(Sx('SayWhoeverAskedForItIsGone', "Whoever asked for it is gone"));
    const again = a.stands.some(s => s.how === 'refused') ? { confirm: true, confirmed: true, sure: true } : {};
    try { const r = await rights.letting(who, act.born, a.space, (/** @type {any} */ may) => run(a.site, may, held.door, { ...held.body, ...again })); return r && r.ok === false ? not(String(r.error || [].concat(r.ask || []).join(', ') || Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"))) : { state: 'done', said: '', got: r }; }
    catch (e) { const known = e instanceof Say; if (!known) log('#' + a.tag + ' failed: ' + /** @type {any} */ (e).message); return not(known ? /** @type {any} */ (e).message : Sx('SayThatDidNotWorkTryAgainInAMoment8jzs', "That did not work. Try again in a moment")); }
  }

  /* ---------- giving one, and for less than everything ---------- */
  /* the link that gives it, in place of the ones that gave it otherwise for the same place, where they are this member's to take back: an administrator's all of them, whoever runs a space the ones for it, and anybody's their own */
  async function place(/** @type {any} */ run, /** @type {any} */ site, /** @type {any} */ me, /** @type {{ power: number, who: number, space: number, first: boolean }} */ x) {
    const heads = !!x.space && spaces.stand(spaces.held(), N(me.id)).runs.has(x.space), had = (await mench.links(run, { entity_type: INCLUDE, entity_in: x.power, entity_out: x.who, alone: true }, 'id, num, value, entity_creator AS by', 'id'))
      .filter(l => (x.space ? HOW.of(l.value) && N(l.num) === x.space : !HOW.of(l.value) || (HOW.of(l.value) === 'first' && !N(l.num)))).filter(l => mayAll(me) || heads || N(l.by) === N(me.id)), value = x.first ? HOW.first : x.space ? HOW.one : null;
    if (had.some(l => (l.value || null) === value && N(l.by) === N(me.id))) return; await mench.write(run, site.id, N(me.id), INCLUDE, { entity_in: x.power, entity_out: x.who, ...(value ? { value } : {}), ...(x.space ? { num: x.space } : {}), ...(had.length ? { replaces: N(had[had.length - 1].id) } : {}) }); if (had.length > 1) await mench.takeBack(run, site.id, N(me.id), had.slice(0, -1).map(l => N(l.id)));
  }
  const notTheirs = (/** @type {any} */ me) => new Refuse(rights.shut(me, 'MayGiveSuperpowers', 0, rights.theirs()));
  /** POST { do: 'give', power, who, space: '' for all of them, first }, which also changes how somebody has it there; or { do: 'take', power, link }. A superpower, or a key action by itself @param {any} site @param {any} me @param {any} body */
  async function give(site, me, body) {
    signed(me); const all$ = await rights.list(me), p = [...all$.powers, ...all$.actions].find((/** @type {any} */ x) => String(x.id) === String(body.power)); if (!p || p.all) throw new Say(Sx('SayChooseASuperpower', "Choose {a superpower}"));
    if (body.do === 'take') {
      const x = p.people.find((/** @type {any} */ y) => y.link === String(body.link)); if (!x || !(x.yours || x.mine || mayAll(me))) throw notTheirs(me);
      await together(pool, run => mench.takeBack(run, site.id, N(me.id), [N(x.link)])); console.log('[probe] ' + Date.now() + ' took @' + p.handle + ' back from @' + x.handle + ', link ' + x.link); log('member ' + me.id + ' took @' + p.handle + ' back from @' + x.handle); return { ok: true };
    }
    const shape = await spaces.now(), t = low(body.space) ? spaces.find(shape, body.space) : null, first = body.first === true, heads = !!t && !!p.heads && (await spaces.of(me)).runs.has(t.id); if (low(body.space) && !t) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!mayAll(me) && !p.give && !heads) throw notTheirs(me); if (t && !p.one) throw new Say(Sx('SayThatOneIsGivenEverywhereOrNotAtAll', "That one is given everywhere or not at all")); if (first && !p.waits) throw new Say(Sx('SayThatOneCannotWaitForAYes', "That one cannot wait for a yes"));
    const [u] = low(body.who) ? await mench.entities(q, { named: low(body.who) }, NAMED) : []; if (!u || !(await person(N(u.id)))) throw new Say(Sx('SayNoMemberHasThatHandle', "No {member} has that {handle}"));
    if (t && !spaces.stand(shape, N(u.id)).opens.has(t.id)) throw new Say(Sx('SayIsNotIn51gb', "{} is not in {}", u.name, t.name)); if (N(u.id) === N(me.id) && !mayAll(me)) throw new Say(Sx('SayNobodyGivesThemselvesOne', "Nobody gives themselves one"));
    await together(pool, run => place(run, site, me, { power: N(p.id), who: N(u.id), space: t ? N(t.id) : 0, first })); console.log('[probe] ' + Date.now() + ' gave @' + p.handle + ' to @' + u.handle); log('member ' + me.id + ' gave @' + p.handle + ' to @' + u.handle + (t ? ' in space ' + t.id : '') + (first ? ', with a yes first' : '')); return { ok: true, who: u.name };
  }
  /** What a press on the page Superpowers does, or on a message that waits @param {any} site @param {any} me @param {any} body */
  const act = async (site, me, body) => (body.do === 'ask' ? askFor(site, me, body) : body.do === 'answer' ? answer(site, me, body) : body.do === 'give' || body.do === 'take' ? give(site, me, body) : undefined);

  return { act, hold, lacking, among, page };
};
Object.assign(module.exports, { LISTS, standsAs });
