// An app that has no code of its own: what its page shows is said by an intent on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent that references @AppPage, with an app on the same line, says what the page of that app shows. Each line of it that opens with one of the entities under @AppPage is a part of the page:

     @AppPage @OrderSupply            the app: an entity that stands under @apps, which gives the page its name, its picture and its address
     @AppForm #SupplyOrderForm        a form: a tree of intents, each asking what it references asks. What a member fills in there becomes one intent of theirs. Several after one another are all forms of it, walked each by its own
                                      hashtag (apps/6016312.trees.js); the page of the app draws the first
     @AppLists @Repair                what it lists: the intents that reference this. Left out, it lists what was written with its form. A type of link lists what is tied by it: one a member presses (@Save) the intents the
                                      reader did, the last first; one a line begins with (@ReportEntity) the intents that have such a line. @InteractionCreator lists what the reader made, entities and intents
     @AppEntities @Countries          in place of intents it lists what stands under this entity, a line each, and its columns are what is said of each of those (apps/7938657.list.js)
     @AppColumns #AStep Home, @X      what is said of each line: what was given at a step of the form, what the line says of an entity, who wrote it (@InteractionCreator) and when (@InteractionTime).
                                      The words after one are what its column is called; two that are given the same words are one column. What is said of an entity is the value after it; or those under it that the line
                                      references; or, of a list of states (@TaskStatus), the one the line is in, and where it is no task itself the one it names, or
                                      what the tasks and the steps it leads to come to (comesTo, apps/3897375.js); or, of a type of link, what the line names by it; or, of the one that gives a task to somebody (given.js), whoever
                                      it is given to. A line opens with what was given at the first step of the form, where that is its first column, and otherwise with its title
                                      Left out where there is no form either, each intent it lists is shown whole, as in any other list of them
     @AppButtons #AnIntent Help       what else can be opened from it
     @AppAdds @todo +@Ann             what each intent written with its form references besides: a task given to somebody, an AI model that answers it, a reply to a workflow
     @AppLaw @BritishColumbia         the law of short-term rentals there (apps/9347229.js): its page shows that, and nothing of the rest. Alone on its line, the law of every place there is
     @AppGoesTo @AListOfSpaces        which space what is written goes to, where its form picks a home: the one of that list nearest to it (apps/3900242.homes.js, goesTo), and to whoever runs it. As a task it is given to
                                      them, due on the day its form chose. Where its form picks none, what is written stays with the space it is written for, and as a task it is given to whoever runs
                                      the first space of that list (teamOf)

   Its title and its other words stand over the page. Whoever may read it may open the app, and is shown of the list what they may read: the one rule of every intent, and no other. It counts where an
   administrator, the site, or whoever made the app's entity was the last to write it; of several, the newest does.
   One a member made for everybody waits for a yes (`waits`): only they, and whoever says yes or no to it, open it until it stands in one of the kinds of apps (@AppKinds) by the hand of whoever may put it there (apps/6287.adds.js), and again
   from the moment they change its page.
   Its form is for whoever may read the first intent of it: a line of that one keeps it to a space, ;@SuperhostCanada, and to nobody else is it shown or taken from.

   The form is walked in the order its tree leads, each intent once:
     the first intent                 its title and its words, over the form
     @SingleChoice, @MultiChoice      one, or several, of the intents it leads to. Where one of these references @PMSCheckOutDate (the day a stay ends) it is a choice of a day: that one is the day the
                                      next guest of the home that was picked checks out, any other is today, each by the clock where the home stands. With no stay booked there it is written without a day, and gets one
                                      as soon as one is (schedule)
     a list, with @TextAnswer         an entity that others stand under: one of them is picked. Of @GenieActivated, one of the homes the member may ask something for (apps/3900242.homes.js), found by its nickname or its address
     a list, with @NumberAnswer       how many of each of those that stand under it
     a list, with @MultiChoice        several of those that stand under it
     @DataTime                        beside @DateAnswer a day and a time of it, beside @TextAnswer a time of day
     @NumberAnswer, @TextAnswer, @DateAnswer, @URLAnswer      written in
     +@PaperTowels                    what the answer to a step is added to: it is written as said of that, @PaperTowels 2, and no longer as said at the step
     @FileUpload                      photos and videos, sent before the form is, each a sealed file (apps/12524.page.js)
     anything else                    a heading over what it leads to. Where it is @Required, something of that is filled in; so it is of a list that is counted, and what that leads to
     @Required                        it is filled in

   What is written, as the member:
     <the form's title>: <what was picked>
     @<what was picked>
     #<an answer chosen> <its day>
     @<one of a list> <how many of it>
     #<a step> <what was written in>, or @<what that step adds it to> <what was written in>
     @<a file>
     <what @AppAdds says>
     ;@<the space it is for>, and @OnlyThisSpace: it goes no further than that space (spaces.js)
   So the page of each step holds everything ever given to it.

   Where it is a task (@AppAdds @todo), what was written in at the first step of words that is @Required says what is to be done, in the member's own words: the title is <what was picked>: <its first line>, and the rest stands
   under it. What was answered at a step of the form is no step of the task, to be checked off (asked). It lists what is still open, and what is closed (@CompletedTasks) only where that is asked for; the number beside the
   app counts what is open. Such an app is a tab of Operations: its page lists, and its form stands in a window, opened there or from a task about a home. */
const mench = require('../interactions'), { made } = require('../memory'), { picture } = require('./3898679.pictures'), terms = require('./7780728'), together = require('../together');
const { may, needs } = require('../rights');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const Mench = require('../engine/mench.js'), spaces = require('../spaces'), zones = require('../zones'), entities = require('../entities'), { clean } = require('./44328'), { inDays } = require('./5706747'), { LEADS, UNDER } = require('../listorder'), gives = require('../given'), { nextOut } = require('./3900242.homes');
const ID = require('../ids'), { INCLUDE, MENTION, NEXT, LISTED_INTENT: LISTED } = ID, { onList } = require('../listed'), N = Number, low = v => String(v || '').replace(/^[@#]/, '').toLowerCase();
const SHOWS = require('../numbers')({ rows: 'LinesOfAnAppShown', picks: 'ChoicesOfAListInAForm', files: 'FilesAtAStepOfAForm', name: 'CharactersInTheNameOfAField', about: 'CharactersInADescription', fields: 'FieldsOfANewApp', most: 'LargestAmountTyped' });
const PARTS = { apppage: 'app', appform: 'form', applists: 'lists', appcolumns: 'columns', appbuttons: 'buttons', appadds: 'adds', appgoesto: 'goes', applaw: 'law', appentities: 'rows' };      // what a line says, by the handle its first entity was born with
const BORN = [...Object.keys(PARTS), 'AppKinds', 'GenieActivated', 'PMSCheckOutDate', 'RequireMemberApps', 'DueDate', 'StartAfter', 'todo', 'CompletedTasks', 'Finished'];
const ASK = [ID.SINGLE, ID.MULTI, ID.TEXT, ID.NUMBER, ID.DATE, ID.URL, ID.FILE, ID.REQUIRED];      // what a step asks is said by these: none of them is a list to pick from
// what a field of a new app can hold (the menu @AppAsks, apps/6287.menus.js), by what the step that asks for it references: an id, or the handle one was born with
const HOLDS = { text: [ID.TEXT], number: [ID.NUMBER], date: [ID.DATE], url: [ID.URL], choice: [ID.SINGLE], several: [ID.MULTI], listing: [ID.TEXT, 'GenieActivated'], photo: [ID.FILE] };
const WAITS = 300;                                           // how many that wait for a checkout are looked at in one turn, the newest first
const LONG = 120;                                            // a title is no longer than this: of a longer first line it says how it begins, and all of it stands under it
const givesWork = (d, t) => !!t.todo && d.adds.some(x => x.sign === '@' && x.id === t.todo);      // whether what is written with its form is a task

/* ---------- pure ---------- */
const oneOf = name => { const at = name.lastIndexOf(' ') + 1; return name.slice(0, at) + terms.one(name.slice(at)); };      // one of what an app lists: Idea, of Ideas
// a name as a handle or a hashtag: its words run together, each with a capital, without accents
const camel = v => String(v || '').normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
// a member's words as they are put into an intent: a sign before a name is kept apart from it, so that none of them is a reference
const inert = v => Mench.inert(String(v || '').replace(/[ \t]+/g, ' ').trim());
/** What a member wrote of something that is to be done, as a title and what stands under it @param {any} v @returns {{ title: string, rest: string[] }} */
function titled(v) {
  const lines = String(v || '').split('\n').map(inert).filter(Boolean), [top = '', ...rest] = lines; if (top.length <= LONG) return { title: top, rest };
  const cut = top.slice(0, LONG - 10), at = cut.lastIndexOf(' '); return { title: (at > 40 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-]+$/, '') + '…', rest: lines };
}
// an intent's words without the lines that only reference (what it asks, what that is added to, where it leads, who reads it): those Mench says it references, with a mark before them or without
const wordsOf = c => { const refs = new Set((c.known || []).map(k => String(k).split(' ')[0].toLowerCase())); return String(c.text || '').split('\n').filter(l => !refs.has(l.trim().split(/\s+/)[0].replace(/^[^@#A-Za-z0-9]{1,2}(?=[@#])/, '').toLowerCase())).join('\n').trim(); };
/** What an intent says of an app's page, from its words as Mench keeps them (references by number): { app, forms, form: the first of them, lists, columns, rows, buttons, adds, goes, law, words }, each thing it names { sign, id, mark, words }
    @param {any} body @param {Map<number, string>} parts an entity's number → what its line says */
function readPage(body, parts) {
  const out = { app: 0, form: 0, forms: [], lists: [], columns: [], rows: [], buttons: [], adds: [], goes: [], law: -1, words: '' }, words = [];
  for (const ln of Mench.tokenize(String(body || ''))) {
    const first = ln.segs.find(s => s.ref || (s.text || '').trim()), part = first && first.ref && first.sign === '@' && !first.prefix ? parts.get(N(first.name)) : '';
    if (!part) { if (ln.segs.some(s => !s.ref && (s.text || '').trim()) || !ln.segs.some(s => s.ref)) words.push(ln.raw); continue; }      // (a line that only references wires the intent)
    const named = []; let at = null; for (const s of ln.segs.slice(ln.segs.indexOf(first) + 1)) { if (s.ref) { at = N(s.name) > 0 ? { sign: s.sign, id: N(s.name), mark: s.prefix || '', words: '' } : null; if (at) named.push(at); } else if (at) at.words += s.text; }      // (a name nobody has is no number: it says nothing, and neither do the words after it)
    for (const x of named) x.words = x.words.trim().replace(/[,;·]+$/, '').trim();
    if (part === 'app') out.app = (named.find(x => x.sign === '@') || {}).id || out.app; else if (part === 'form') out.forms.push(...named.filter(x => x.sign === '#').map(x => x.id)); else if (part === 'law') out.law = (named.find(x => x.sign === '@') || {}).id || 0; else out[part].push(...named);
  }
  out.words = words.join('\n').trim(); out.form = out.forms[0] || 0; return out;
}
/** What a page lists, by the entities after @AppLists: `by`, what an intent references; of the types of link, `lines`, how a line of an intent begins, and `did`, what a reader does with an intent; `made`: what its reader made
    @param {any[]} lists @param {Map<number, any>} types each type of link by its number */
function listedBy(lists, types) {
  const out = { by: /** @type {number[]} */ ([]), lines: /** @type {number[]} */ ([]), did: /** @type {number[]} */ ([]), made: false };
  for (const { sign, id } of lists) { if (sign !== '@') continue; const { kind } = types.get(id) || {}; if (id === ID.INTERACTION_CREATOR) out.made = true; else out[kind === 'views' ? 'did' : kind === 'mentions' || kind === 'ideas' ? 'lines' : 'by'].push(id); }
  return out;
}
/** What was given at each step of a form, from the words of a line as Mench keeps them: an intent's number → what stands after it, where it opens a line. (An entity keeps what is said of it on its
    link; after an intent it is only words) @param {any} body */
function givenOf(body) {
  const out = new Map(); for (const ln of Mench.tokenize(String(body || ''))) { const s = ln.segs.find(x => x.ref || (x.text || '').trim()); if (s && s.ref && s.sign === '#' && !s.prefix && !out.has(N(s.name))) out.set(N(s.name), ln.raw.slice(s.start + 1 + s.name.length).trim()); }
  return out;
}
/** The tree of a form as its page shows it: the steps in the order a member meets them, each intent once. `kids`: id → the ids it leads to, in order; `cards`: id → { hashtag, title, text }; `asks`: id →
    { inputs, required }; `picks`: id → the list it picks from; `days`: the ids that stand for the day a stay ends. A step: { id, kind, hashtag, title, text, need, in: the headings it stands under } */
function shapeOf(root, { kids, cards, asks, picks = new Map(), days = new Set(), times = new Set() }) {
  const steps = [], seen = new Set(), said = id => ({ id: N(id), ...cards.get(id) });
  const walk = (id, depth, under) => {
    if (seen.has(id) || !cards.has(id)) return; seen.add(id);
    const a = asks.get(id) || { inputs: [] }, next = (kids.get(id) || []).filter(k => cards.has(k)), of = { ...said(id), need: a.required || undefined, in: under }, many = a.inputs.includes('multi');
    const options = depth && !picks.has(id) && (many || a.inputs.includes('single')) ? next.filter(k => !seen.has(k)) : [];
    if (options.length) {
      steps.push({ kind: many ? 'several' : 'choice', ...of, day: options.some(k => days.has(k)) || undefined, options: options.map(k => ({ ...said(k), out: days.has(k) || undefined })) });
      for (const k of options) seen.add(k); for (const k of options) for (const g of kids.get(k) || []) walk(g, depth + 2, under); return;
    }
    const kind = !depth ? 'intro' : picks.has(id) ? (a.inputs.includes('number') ? 'counts' : many ? 'picks' : 'pick') : ['number', 'text', 'date', 'url', 'file'].find(k => a.inputs.includes(k)) || 'words'; steps.push({ kind, ...of, ...(picks.has(id) && depth ? { list: picks.get(id) } : {}), ...(times.has(id) && (kind === 'date' || kind === 'text') ? { time: true } : {}) });
    for (const k of next) walk(k, depth + 1, kind === 'words' || kind === 'counts' ? [...under, N(id)] : under);
  };
  walk(String(root), 0, []); return steps;
}
const ASKED = new Set(['pick', 'picks', 'counts', 'choice', 'several', 'number', 'text', 'date', 'url', 'file']);      // the steps something is filled in at

/** @param {any} at what the server hands over: how it reads an intent for somebody (`reads`), writes one as a member (`write`) and one again (`change`), the words of one as its writer has them (`source`), which entities
    are files (`IS_FILE`) and where each opens (`files`), where an app is (`placeOf`), how one is offered to everybody (`offer`: apps/6287.adds.js), what a member made (`created`: apps/5736954.js), who keeps the
    connection that brought an entity in (`keeper`: apps/6016312.visits.js), and how many whole intents stand on a page (`perPage`) */
module.exports = ({ q, pool = null, born, pub, spacesApp, homes, present, marksOf, CARD, LIMITS, OPEN, GRANTED, seen = () => 'true', reads, write, change, source, files = async () => new Map(), IS_FILE = () => 'false', placeOf, apps, home = () => 0, byWhom, created = async () => ({ total: 0, rows: [] }), keeper = async () => null, from = { task: async () => null }, perPage = async () => SHOWS.rows, laws = null, comesTo = async () => new Map(), listed: grid = null, offer = { kinds: async () => [], yes: async () => true, put: async () => ({}) }, moved = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub;
  const at = async () => { const ids = await born.idsOf(q, BORN); return Object.fromEntries(BORN.map(h => [low(h), N(ids[low(h)]) || 0])); };
  /* ---------- the apps that are said on Mench ---------- */
  // Each by the handle its app's entity was born with. `now` is what was known of them last, at once: before a page is put together they are looked at (fresh, server.js)
  const held = { all: new Map(), pages: [], text: '' };
  const said = () => made('the apps that are said on Mench', async () => {
    const t = await at(), parts = new Map(Object.entries(PARTS).map(([h, what]) => [t[h], what])), out = new Map(), hands = new Set((await byWhom()).map(N));
    const ids = t.apppage ? (await mench.links(q, { entity_type: MENTION, entity_in: t.apppage, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT intent_in')).map(r => N(r.intent_in)) : [];
    const pages = (ids.length ? await mench.intents(q, { with: { c: 'version' }, id: ids, body: mench.SOME }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, c.entity_creator AS hand', 'p.id DESC') : []).map(r => ({ id: N(r.id), version: N(r.version), hashtag: r.hashtag, body: String(r.body), creator: N(r.creator), hand: N(r.hand), ...readPage(r.body, parts) })).filter(p => p.app);
    const found = new Map((pages.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: apps, entity_out: [...new Set(pages.map(p => p.app))], entity_type: INCLUDE, alone: true, given: { member: t.requirememberapps, hands: [...hands], apps, kinds: t.appkinds } }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator, ${born.BORN('u')} AS born, (SELECT max(x.id) FROM mench.active_links x WHERE x.entity_out = u.id AND x.entity_type = ${INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL AND ((x.entity_in = :apps AND x.entity_creator = ANY(:hands::bigint[])) OR EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = :kinds AND k.entity_out = x.entity_in AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL))) AS yes,
      EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = :member AND x.entity_out = u.id AND x.entity_type = ${INCLUDE} AND x.intent_in IS NULL AND x.intent_out IS NULL) AS members`) : []).map(u => [N(u.id), { id: N(u.id), born: u.born, handle: u.handle, name: u.name, cover: u.cover, creator: N(u.creator), members: !!u.members, yes: N(u.yes) || 0 }]));
    const types = pages.length ? (await pub.types(q)).byId : new Map(), limits = new Map(); for (const l of pages.length ? await mench.links(q, { entity_type: LIMITS, intent_in: pages.map(p => p.id) }, 'intent_in, entity_in, entity_type AS type') : []) limits.set(N(l.intent_in), [...(limits.get(N(l.intent_in)) || []), { id: N(l.entity_in), any: N(l.type) === ID.INCLUDES_ANY }]);
    for (const p of pages) { const app = found.get(p.app), theirs = x => hands.has(x) || x === app.creator || x === app.id; if (app && !out.has(app.born) && theirs(p.creator) && theirs(p.hand)) out.set(app.born, { ...p, app, of: listedBy(p.lists, types), limits: limits.get(p.id) || null, waits: !limits.has(p.id) && !hands.has(app.creator) && app.yes < (hands.has(p.hand) ? 1 : p.version) }); }
    return { all: out, pages: ids };      // (pages: every intent that says a page, one that no longer counts too)
  }, { of: [] });
  async function look() {
    const got = await said(); if (got.all === held.all) return held.all; const text = JSON.stringify([...got.all].map(([b, d]) => [b, d.app.handle, d.waits])), first = !held.text, other = text !== held.text; Object.assign(held, got, { text });
    if (other) { moved(first); log('[apps] said on Mench: ' + ([...got.all.values()].map(d => '@' + d.app.handle + ' by #' + d.hashtag).join(', ') || 'none')); }
    return held.all;
  }
  const now = () => held.all;
  const kept = born => { const d = held.all.get(born); return !!d && (!!d.limits || d.waits); };      // opened by some alone: it stands in no list that is everybody's
  const bornOf = name => { const h = low(decodeURIComponent(name)); return held.all.has(h) ? h : ([...held.all].find(([, d]) => low(d.app.handle) === h) || [''])[0]; };      // by the handle its entity has today, or the one it was born with
  const of = async handle => { const all = await look(), h = low(handle); return all.get(h) || [...all.values()].find(d => low(d.app.handle) === h) || null; };
  // Whoever may read what says the page may open it: its words, or null. One that waits for a yes is its maker's, and theirs who say it
  const opens = async (d, me) => { if (d.waits && !(me && (N(me.id) === d.app.creator || may(me, 'MayPlaceEntities')))) return null; const body = await reads({ id: d.id, body: d.body, creator: d.creator }, me); return body === null || body === undefined ? null : body; };
  const fills = async (f, me, anybody = false) => !!f && !!f.first && (!!me || anybody) && (await opens(f.first, me)) !== null;      // and whoever may read the first intent of its form may fill it in; with no account only where its app takes that (`anybody`)

  /* ---------- the form ---------- */
  const form = async d => (!d.form ? null : made('the form ' + d.form + ' of the app ' + d.app.id + ', which picks from ' + (d.from ? [...d.from.keys()].join('+') : 'what stands in it'), async () => {
    const kids = new Map(), met = new Set([String(d.form)]), t = await at(); let front = [...met];
    for (let level = 0; front.length && level < 20 && met.size < 400; level++) {
      const rows = await mench.links(q, { entity_type: NEXT, intent_in: front, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in AS parent, l.intent_out AS id', LEADS('l')); front = [];
      for (const r of rows) { const k = String(r.parent), id = String(r.id); if (!kids.has(k)) kids.set(k, []); if (!kids.get(k).includes(id)) kids.get(k).push(id); if (!met.has(id) && met.size < 400) { met.add(id); front.push(id); } }
    }
    const ids = [...met], rows$ = await mench.intents(q, { id: ids, body: mench.SOME }, CARD), top = rows$.find(r => N(r.id) === d.form), first = top ? { id: d.form, body: top.body, creator: top.creator } : null, cards = new Map((await present(rows$)).map(c => [String(c.id), { hashtag: c.hashtag, title: c.title || '', text: wordsOf(c) }])), marks = await marksOf(ids), picks = new Map(), days = new Set(), times = new Set();
    // what its answer is added to (+@Name), with the picture that one has
    for (const l of await mench.links(q, { with: { u: 'entity_in' }, entity_type: ID.ENTITY_INCLUDE, intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE }, "l.intent_in, l.entity_in, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS t, coalesce(u.cover, '') AS cover", 'l.id')) { const c = cards.get(String(l.intent_in)); if (c) Object.assign(c, { adds: [...(c.adds || []), N(l.entity_in)], into: [...(c.into || []), { h: l.h, t: l.t }], cover: c.cover || l.cover || undefined }); }
    // what each references besides what it asks: the list it picks from, and the day a stay ends
    for (const r of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: { not: [...ASK, d.app.id] }, intent_out: mench.NONE, entity_out: mench.NONE, if: `(l.entity_in IN (:out, :genie) OR l.entity_in = ANY(:own::bigint[]) OR EXISTS (SELECT 1 FROM mench.active_links x WHERE x.entity_in = l.entity_in AND x.entity_type = ${INCLUDE} AND x.entity_out IS NOT NULL AND x.intent_in IS NULL AND x.intent_out IS NULL))`, given: { out: t.pmscheckoutdate, genie: t.genieactivated, own: d.from ? [...d.from.keys()].filter(x => x > 0) : [] } }, 'intent_in, entity_in', 'l.id')) {
      const id = String(r.intent_in), e = N(r.entity_in); if (e === t.pmscheckoutdate) days.add(id); else if (e === ID.DATA_TIME) times.add(id); else if (((marks.get(id) || {}).inputs || []).some(k => ['text', 'single', 'multi', 'number'].includes(k)) && !picks.has(id)) picks.set(id, e); }
    const steps = shapeOf(d.form, { kids, cards, asks: new Map([...marks].map(([id, m]) => [String(id), { inputs: m.inputs || [], required: !!m.required }])), picks, days, times });
    return { root: d.form, first, ids: new Set(ids.map(N)), kids, steps, homes: steps.some(s => s.kind === 'pick' && s.list === t.genieactivated), any: steps.some(s => s.list === t.genieactivated), genie: t.genieactivated };
  }, { of: [d.form] }));
  // The steps of the forms that write tasks, by their numbers: what was answered at one of them is no step of the task it stands in, to be checked off (apps/3897375.js)
  async function asked() { const t = await at(), out = new Set(); for (const d of (await look()).values()) if (givesWork(d, t)) for (const root of d.forms) for (const id of (await form({ ...d, form: root })).ids) if (id !== root) out.add(id); return out; }
  // The spaces something written with it can be for: those the member is in; where the page is kept to some, those. `open`: or for everyone, which what a page sends to somebody (@AppGoesTo) never is. Where a home is picked nobody is asked: the home decides it (goesTo)
  async function spacesFor(me, d, f) {
    const kept = d.limits && d.limits.filter(l => l.any).map(l => l.id), out = []; if (!me || (f && f.homes)) return { list: out, open: false };
    for (const p of await spacesApp.brief(me)) if (!p.archived && !(kept && !kept.includes(N(p.id)))) out.push({ id: N(p.id), handle: p.handle, name: p.name, cover: p.cover });
    return { list: out, open: !d.limits && !d.goes.length };
  }
  // Where what is written for a home goes: the space of the list the page names that is nearest to it, or the one the home is in, with whoever runs it: { id, handle, name, heads }
  async function goesTo(me, d, home) {
    const p = await spaces.now(), lists = d.goes.filter(x => x.sign === '@').map(x => x.id), among = new Set((lists.length ? await mench.links(q, { entity_in: lists, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out') : []).map(l => N(l.entity_out)).filter(id => p.byId.has(id)));
    const id = (among.size && (await homes.goesTo(me, home, among))) || home.at[0], t = p.byId.get(N(id)); return t ? { id: t.id, handle: t.handle, name: t.name, heads: spaces.heads(p, t.id) } : null;
  }
  // Where its form picks no home: the first space of the lists the page names, in Mench's order, with whoever runs it: { id, handle, name, heads }, or null where none stands there
  async function teamOf(d) {
    const p = await spaces.now(), lists = d.goes.filter(x => x.sign === '@').map(x => x.id), [l] = (lists.length ? await mench.links(q, { entity_in: lists, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'entity_out', UNDER('l')) : []).filter(x => p.byId.has(N(x.entity_out)));
    const t = l ? p.byId.get(N(l.entity_out)) : null; return t ? { id: t.id, handle: t.handle, name: t.name, heads: spaces.heads(p, t.id) } : null;
  }
  // What each step that picks can pick from: its hashtag → [{ h, t, … }], or null while the listings are still being read
  async function choices(me, f, from) {
    await spaces.now(); const known = `AND NOT ${spaces.UNTOLD('l', N(f.first && f.first.creator))}`;      // (of the people of a space, a form offers what its maker is told)
    let why = ''; const out = new Map(), got = f.any && !(from && from.has(f.genie)) ? await homes.of(me, { next: f.steps.some(s => s.day) }) : null;
    for (const s of f.steps.filter(x => x.list)) out.set(s.hashtag, from && from.has(s.list) ? await from.get(s.list)(me).catch(e => { const told = e instanceof Say || e instanceof Refuse; if (!told) log('[forms] what can be picked at #' + s.hashtag + ' was not read: ' + (e && e.message)); why = why || (told ? e.message : Sx('SayThatCouldNotBeReadJustNowTryAgain8lfy', "That could not be read just now. Try again.")); return []; }) : s.list === f.genie ? got && got.rows
      : await listed(me, s, known));
    return { of: out, checkouts: got ? got.checkouts : undefined, why: why || undefined };      // (why there is nothing to pick from, in the words of the app that has it)
  }
  const listed = async (me, s, known) => (await mench.links(q, { with: { u: 'entity_out' }, entity_in: s.list, entity_type: INCLUDE, alone: true, if: `${seen('u', me ? me.id : 0)} ${known}` }, `u.id, u.handle AS h, coalesce(nullif(u.name, ''), u.handle) AS t${s.kind === 'counts' ? `, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS about` : ''}`, UNDER('l'), SHOWS.picks)).map(u => ({ ...u, id: N(u.id) }));
  /** What somebody with no account picks from, at a form that is open to them: of each list that is neither the homes nor one an app reads for its member, what everybody may see @param {any} f @param {Map<number, any>} [from] */
  async function openChoices(f, from) {
    await spaces.now(); const known = `AND NOT ${spaces.UNTOLD('l', N(f.first && f.first.creator))}`, out = new Map();
    for (const s of f.steps.filter(x => x.list && x.list !== f.genie && !(from && from.has(x.list)))) out.set(s.hashtag, await listed(null, s, known));
    return { of: out };
  }

  const isIt = h => { const want = low(h); return o => low(o.h) === want || (o.all || []).some(x => low(x.h) === want); };      // (a home may be listed more than once: it is the same by any of them)

  /* ---------- what it lists ---------- */
  const MAY = me => `(${OPEN.replace('$L', ':lim')} OR p.entity_creator = :me OR ${GRANTED('p', ':me', me ? me.id : 0)})`;      // (asked each time: whom a space opens to follows its shape, which moves)
  const HAS = rule => `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND ${rule})`;
  const which = (d, f, me, more = {}) => {
    const { by, lines } = d.of, steps = f ? f.steps.flatMap(s => [...(ASKED.has(s.kind) && !s.options ? [s.id] : []), ...(s.options || []).map(o => o.id)]) : []; if (!by.length && !lines.length && !steps.length) return null;
    const rules = [by.length ? HAS('o.entity_type = :mention AND o.entity_in = ANY(:by::bigint[]) AND o.entity_out IS NULL AND o.intent_out IS NULL') : '', lines.length ? HAS('o.entity_type = ANY(:lines::bigint[])') : ''].filter(Boolean);
    if (!rules.length) rules.push(HAS('o.entity_type = :next AND o.intent_out = ANY(:steps::bigint[]) AND o.entity_in IS NULL AND o.entity_out IS NULL'));
    return { body: mench.SOME, id: { not: [...held.pages, ...(f ? f.ids : [])] }, ...more, if: `${MAY(me)} AND (${rules.join(' OR ')}) AND (:before::bigint = 0 OR p.id < :before)`, given: { lim: LIMITS, me: me ? me.id : 0, mention: MENTION, next: NEXT, by, lines, steps, before: 0, ...(more.given || {}) } };
  };
  // What its reader did something with (@Save): each by their link to it, the last first. Whoever may open any limited intent opens the ones they saved, too
  const theirs = (d, me, what, { before = 0, order = '', most = undefined } = {}) => mench.links(q, { with: { p: 'intent_in' }, entity_type: d.of.did, entity_in: me.id, entity_out: mench.NONE, if: `${may(me, 'MayOpenLimitedIntents') ? 'true' : MAY(me)} AND (:before::bigint = 0 OR l.id < :before)`, given: { lim: LIMITS, me: me.id, before: N(before) || 0 } }, what, order, most);
  // Its columns, each with what it is called and how it is read
  async function columnsOf(d, f, me) {
    const work = givesWork(d, await at()), says = work && f ? f.steps.find(s => s.kind === 'text' && s.need) : null, want = d.columns.length ? d.columns : [{ sign: '@', id: ID.INTERACTION_CREATOR, words: '' }, { sign: '@', id: ID.INTERACTION_TIME, words: '' }], t = await pub.types(q), of$ = sign => want.filter(c => c.sign === sign).map(c => c.id), named = await pub.lookup(q, of$('#').map(id => '#' + id), of$('@')), kids = await entities.lists(q, of$('@')), out = [];
    const below = [...new Set([...kids.values()].flat().map(x => x.id))], lists = new Set((below.length ? await mench.links(q, { entity_type: ID.LISTED_INTENT, entity_out: below, intent_in: mench.SOME, newest: { most: 1, each: 'entity_out', order: '' } }, 'l.entity_out AS id') : []).map(r => N(r.id)));      // the states among them: lists that intents stand on
    const es = new Map((await mench.entities(q, { id: of$('@') }, "id, coalesce(nullif(name, ''), handle) AS name")).map(u => [N(u.id), u]));
    for (const c of want) {
      const s = c.sign === '#' && f ? f.steps.find(x => x.id === c.id) : null, tag = c.sign === '#' ? named.pn.get(c.id) : '', u = es.get(c.id); if (!s && !tag && !u) continue;      // (what is gone from Mench is no column any more)
      const under = (kids.get(c.id) || []).map(x => x.id), how = c.sign === '#' ? (s ? ['intro', 'words', 'counts'].includes(s.kind) ? 'sum' : s.kind === 'pick' || s.kind === 'picks' ? 'entity' : s.options ? 'choice' : s === says ? 'title' : s.kind : 'given') : c.id === ID.INTERACTION_TIME ? 'time' : c.id === ID.INTERACTION_CREATOR ? 'by' : gives.TYPES().includes(c.id) ? 'given' : t.byId.has(c.id) ? 'linked' : under.some(id => lists.has(id)) ? 'state' : under.length ? 'entity' : 'said';
      const col = { ...c, key: c.sign + c.id, step: s, how, under, states: how === 'state' ? kids.get(c.id) : undefined, name: c.words || (s ? s.title : u ? u.name : tag ? '#' + tag : ''), also: [] }, same = c.words && out.find(x => x.words === c.words); if (same) same.also.push(col); else out.push(col);
    }
    if (!out.length || !out[0].step) out.unshift({ sign: '', id: 0, words: '', key: 'title', step: null, how: 'title', under: [], name: Sx('SayTitle', "Title"), also: [] });      // a line opens with what was given at the first step of its form, and otherwise with its title
    return out;
  }
  async function linesOf(d, f, me, { before = 0, names = new Map(), done = false, at: homed = new Set() } = {}) {
    if (d.of.made) return madeBy(d, me, before); const w = which(d, f, me), t = await at(), work = givesWork(d, t) || undefined, did = d.of.did.length > 0; if (!w && !did) return { columns: [], rows: [] }; if (w) w.given.before = N(before) || 0; if (w && work) still(w, t, done);
    const whole = !d.form && !d.columns.length, most = whole ? await perPage() : SHOWS.rows, found = did ? await theirs(d, me, CARD + ', l.id AS link', { before, order: 'l.id DESC', most: most + 1 }) : await mench.intents(q, w, CARD, 'p.id DESC', most + 1);
    const page = found.slice(0, most), last = found.length > most ? page[page.length - 1] : null, more = last ? N(last.link || last.id) : undefined; if (whole) return { columns: [], intents: await present(page, { embeds: 'else' }), more };
    const columns = await columnsOf(d, f, me); if (!page.length) return { columns, rows: [] };
    const linked = columns.flatMap(c => [c, ...c.also]).filter(c => c.how === 'linked').map(c => c.id), cards = new Map((await present(page)).map(c => [N(c.id), c])), links = new Map(), states = new Map(), at$ = await pub.types(q), said = new Map(page.map(p => [N(p.id), givenOf(p.body)])), inside = await pub.lookup(q, [...said.values()].flatMap(m => [...m.values()]), []);
    for (const m of said.values()) for (const [k, v] of m) m.set(k, pub.named(v, inside));
    for (const l of await mench.links(q, { intent_in: page.map(p => p.id), entity_out: mench.NONE, entity_type: [...new Set([MENTION, NEXT, ...at$.kinds.find(k => k.key === 'mentions').types.map(x => x.id), ...linked])] }, 'id, intent_in, entity_type AS type, entity_in, intent_out, value', 'id')) { const id = N(l.intent_in); links.set(id, [...(links.get(id) || []), { id: N(l.id), type: N(l.type), u: N(l.entity_in), p: N(l.intent_out), v: l.intent_out ? said.get(id).get(N(l.intent_out)) || '' : String(l.value || '').trim() }]); }
    const ways = [...new Set(columns.flatMap(c => (c.how === 'state' ? c.under : [])))]; for (const l of ways.length ? await mench.links(q, { entity_type: LISTED, intent_in: page.map(p => p.id), entity_out: ways }, 'intent_in, entity_out', 'id') : []) { const id = N(l.intent_in); states.set(id, [...(states.get(id) || []), N(l.entity_out)]); }
    // (what is no task has no state of its own: it says one, or what it leads to does)
    const none = ways.length ? page.map(p => N(p.id)).filter(id => !states.has(id)) : []; for (const id of none) { const says = (links.get(id) || []).filter(l => l.type === MENTION && ways.includes(l.u)).map(l => l.u); if (says.length) states.set(id, says); }
    for (const [id, x] of none.length ? await comesTo(none.filter(id => !states.has(id)), me) : []) { const is = columns.flatMap(c => c.states || []).find(s => s.born === low(x.state)); if (is) states.set(id, [N(is.id)]); }
    // (what a step picked is known by the list it stands under, whatever else the line names)
    const counted = c => (c.step && c.step.kind === 'counts' ? [c.step] : c.how === 'sum' ? f.steps.filter(s => s.kind === 'counts' && (c.step.kind === 'intro' || s.in.includes(c.id))) : []), lists = [...new Set(columns.flatMap(c => (c.how === 'entity' && c.step ? [c.step] : counted(c))).map(s => s.list))], all = [...new Set([...links.values()].flat().map(l => l.u).filter(Boolean))], stands = new Set((lists.length && all.length ? await mench.links(q, { entity_in: lists, entity_out: all, entity_type: INCLUDE, alone: true }, 'entity_in, entity_out') : []).map(l => N(l.entity_in) + ':' + N(l.entity_out)));
    const who = new Map((all.length ? await mench.entities(q, { id: all, if: seen('u', me ? me.id : 0) }, "u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name") : []).map(u => [N(u.id), { h: u.handle, t: names.get(u.handle.toLowerCase()) || u.name }])), title = new Map(f ? f.steps.flatMap(s => (s.options || []).map(o => [o.id, o.title])) : []), shows = all.length && columns.some(c => c.how === 'file') ? await files(all) : new Map();
    // (an intent another names by a type of link: by its title to whoever may read it, else by its hashtag)
    const tied = [...new Set([...links.values()].flat().filter(l => l.p && linked.includes(l.type)).map(l => l.p))], told = tied.length ? await mench.intents(q, { id: tied }, `p.id, p.hashtag, ${pub.TITLE('p.body', me)} AS title`) : []; await pub.titled(q, told); const those = new Map(told.map(r => [N(r.id), { t: r.title || '#' + r.hashtag, tag: r.hashtag }]));
    const saidAt = (s, L) => L.find(l => l.type === NEXT && l.p === s.id) || (s.adds && L.find(l => l.u && l.type === MENTION && s.adds.includes(l.u)));      // at the step, or of what the step adds it to
    const cell = (c, L, card, S) => {
      const people = list => { const x = list.map(id => who.get(id)).filter(Boolean); return x.length ? { t: x.map(u => u.t).join(', '), h: x.length === 1 ? x[0].h : undefined } : null; };
      if (c.how === 'title') { const said = card.title || '#' + card.hashtag, of = work && c.step ? L.map(l => who.get(l.u)).find(u => u && said.startsWith(u.t + ': ')) : null; return { t: of ? said.slice(of.t.length + 2) : said }; }      // (what was picked opens the title of a task, and has a column of its own)
      if (c.how === 'file') { const got = [...new Set(L.filter(l => l.u && l.type === MENTION).map(l => l.u))].map(id => shows.get(id)).filter(Boolean).map(({ url, kind, handle }) => ({ url, kind, handle, says: '' })); return got.length ? { f: got } : null; } if (c.how === 'time') return { w: card.time }; if (c.how === 'by') return card.author ? { t: card.author.name || card.author.handle, h: card.author.handle } : null;
      if (c.how === 'entity') return people(L.filter(l => l.u && l.type === MENTION && (c.step ? stands.has(c.step.list + ':' + l.u) || (c.step.list === f.genie && homed.has(low((who.get(l.u) || {}).h))) : c.under.includes(l.u))).map(l => l.u).slice(0, c.step && c.step.kind === 'pick' ? 1 : 20));
      if (c.how === 'given') return people(L.filter(l => l.u && gives.works(l)).map(l => l.u));
      if (c.how === 'linked') { const to = L.filter(l => l.type === c.id), x = to.map(l => those.get(l.p)).filter(Boolean); return x.length ? { t: x.map(o => o.t).join(', '), tag: x.length === 1 ? x[0].tag : undefined } : people(to.filter(l => l.u).map(l => l.u)); } if (c.how === 'state') { const on = S.filter(id => c.under.includes(id)).pop(), is = on ? c.states.find(x => x.id === on) : c.states.find(x => x.born === 'pending') || c.states[0]; return is ? { t: is.name || is.handle, s: is.born } : null; }      // (a task nobody began yet is @Pending, wherever that stands among its states)
      if (c.how === 'choice') { const got = c.step.options.map(o => ({ o, l: L.find(l => l.type === NEXT && l.p === o.id) })).filter(x => x.l); return got.length ? { t: got.map(x => x.o.title).join(', '), d: c.step.day && got[0].l.v ? got[0].l.v : undefined, wait: (c.step.day && got[0].o.out && !got[0].l.v) || undefined } : null; }
      if (c.how === 'sum') { const inside = f.steps.filter(s => ASKED.has(s.kind) && s.kind !== 'counts' && s.kind !== 'file' && (c.step.kind === 'intro' || s.in.includes(c.id))), got = inside.map(s => [s, saidAt(s, L)]).filter(([, l]) => l && l.v), each = counted(c).flatMap(s => L.filter(l => l.u && N(l.v) > 0 && stands.has(s.list + ':' + l.u)).map(l => [{ kind: 'number', title: (who.get(l.u) || {}).t || '' }, l])), all$ = [...each, ...got], nums = all$.filter(([s]) => s.kind === 'number');
        return all$.length ? { n: nums.reduce((a, [, l]) => a + (N(l.v) || 0), 0) || undefined, k: nums.length || undefined, also: all$.length - nums.length || undefined, tip: all$.map(([s, l]) => s.title + ': ' + l.v).join('\n').slice(0, 1200) } : null; }
      const l = c.step ? saidAt(c.step, L) : L.find(x => (c.sign === '#' ? x.type === NEXT && x.p === c.id : x.u === c.id)); return l ? (l.v ? { t: title.get(N(l.v)) || l.v } : { on: true }) : null;
    };
    return { columns, rows: page.filter(p => cards.has(N(p.id))).map(p => { const card = cards.get(N(p.id)), L = links.get(N(p.id)) || []; return { id: N(p.id), hashtag: card.hashtag, title: card.title || '#' + card.hashtag, task: work, in: (card.limits || []).map(x => x.name || x.handle).filter(Boolean), cells: columns.map(c => [c, ...c.also].reduce((/** @type {any} */ had, x) => had || cell(x, L, card, states.get(N(p.id)) || []), null)) }; }), more };
  }
  // What its reader made, the newest first: an entity by its picture and its name, an intent by how it begins
  async function madeBy(d, me, before) {
    const columns = await columnsOf(d, null, me), r = await created(me, before, SHOWS.rows);
    return { columns, rows: r.rows.map(x => { const u = x.kind === 'entity' ? { handle: x.handle, name: x.name, cover: x.cover } : undefined, title = u ? u.name : x.line; return { id: N(x.id), hashtag: x.hashtag, href: u ? '/@' + u.handle : undefined, title, cells: columns.map(c => (c.how === 'title' ? { t: title, u } : c.how === 'time' ? { w: x.at } : null)) }; }), more: N(r.more) || undefined, total: r.total, parts: { entities: r.entities, intents: r.intents } };
  }

  /* ---------- the page ---------- */
  const shownList = ({ rows, intents, more }) => (intents ? { shape: 'intents', intents, more } : { rows, more });
  const shownStep = ({ id, list, in: _, adds, into, ...s }) => ({ ...s, ...(s.kind === 'number' && into ? { of: into.map(x => x.h) } : {}), ...(s.options ? { options: s.options.map(({ id: x, adds: __, into: ___, ...o }) => o) } : {}) }), heads = list => list.map(c => ({ key: c.key, name: c.name, how: c.how }));
  /** What a form asks this member: its steps, what can be picked at each, and the spaces it can be for. The page of its app draws it whole; walked on Mench it is one intent at a time (apps/6016312.trees.js)
      @param {any} me @param {any} d whose form it is: { form, app, goes, limits }, and `from`: what the lists that are the member's own hold, by the number of their entity @param {any} [space] the one that was chosen */
  async function asks(me, d, space) {
    const f = await form(d), mine = await fills(f, me), { list, open } = await spacesFor(me, d, f), want = low(space), p = list.find(x => low(x.handle) === want) || (open && space === '' ? null : list[0]) || null, free = !mine && !me && !!f && (await opens(f.first, me)) !== null, pick = mine ? await choices(me, f, d.from) : free ? await openChoices(f, d.from) : { of: new Map() }, own = f && f.homes ? f.steps.find(s => s.kind === 'pick' && s.list === f.genie) : null, theirs = own && mine ? pick.of.get(own.hashtag) : null;
    return { f, mine, own, pick, shown: { form: f && (mine || free) ? f.steps.map(shownStep) : undefined, mayFill: mine && (own ? !theirs || theirs.length > 0 : list.length > 0 || open), spaces: list.map(({ id, ...s }) => s), space: p ? p.handle : '', open, files: SHOWS.files,
      picks: Object.fromEntries([...pick.of].filter(([k]) => !own || k !== own.hashtag).map(([k, all]) => [k, all && all.map(({ id, all: _, words: __, at: ___, ...x }) => x)])), homes: own ? own.hashtag : undefined, why: pick.why, today: zones.dayIn((await zones.now(q)).of(p ? p.id : 0)) } };
  }
  /** GET /api/app/<the app>: its words, its form and what can be picked there, what it lists, and what else it opens; of tasks, how many are `pending` and how many are `settled`, of anything else how many there are (`total`). ?form=1: its form alone, for its window over another page; ?done=1: of tasks, those that are settled @param {any} me @param {string} handle @param {any} query */
  async function page(me, handle, query = {}) {
    const d = await of(handle); if (!d) return null; const words = await opens(d, me); if (words === null || (!me && d.app.members)) return me ? { ok: false, locked: true, error: Sx('SayThisAppIsKeptToOthers', "This {app} is kept to others") } : { signin: true };
    if (!me && (d.of.made || d.of.did.length)) return { signin: true }; if (d.law >= 0 && laws) return { ok: true, name: d.app.name, cover: d.app.cover, by: d.hashtag, law: await laws.page(me, d.law, query.on) };
    if (d.rows.length && grid) return listPage(me, d, words, query);
    const { f, mine, own, pick, shown } = await asks(me, d, query.space);
    if (query.for) { const home = own && mine ? await homes.one(me, query.for, { next: true }) : null, to = home && await goesTo(me, d, home), who = to && to.heads.length ? await mench.entities(q, { id: to.heads }, `id, coalesce(nullif(name, ''), handle) AS name`) : []; return { ok: true, to: to ? { name: to.name, heads: who.map(u => u.name) } : null }; }
    const names = new Map([...pick.of.values()].flat().filter(Boolean).flatMap(x => [...(x.all || []).map(o => [low(o.h), x.t]), [low(x.h), x.t]]));      // (a home by its name, whichever of its listings a line says)
    const at$ = new Set(((own && pick.of.get(own.hashtag)) || []).flatMap(x => [x, ...(x.all || [])].map(o => low(o.h))));      // (and the homes there are: a unit of a listing Genie is on for stands under no list itself)
    if (query.form) return { ok: true, name: d.app.name, cover: d.app.cover, ...shown }; const done = !!query.done;
    if (query.before) { const l = await linesOf(d, f, me, { before: query.before, names, done, at: at$ }); return { ok: true, ...shownList(l) }; }
    const named = await pub.lookup(q, [words, d.words, ...d.buttons.map(b => b.sign + b.id)], []), [title, ...about] = pub.named(d.words, named).split('\n'), work = givesWork(d, await at()), [lines, held$, settled, opened] = await Promise.all([linesOf(d, f, me, { names, done, at: at$ }), d.of.made ? undefined : count(me, handle), work ? count(me, handle, true) : undefined, d.buttons.length ? buttonsOf(d, me) : []]);
    return { ok: true, app: { handle: d.app.handle, name: d.app.name, cover: d.app.cover }, by: d.hashtag, edits: may(me, 'MayChangeIntents') || (!!me && N(d.app.creator) === N(me.id)) || undefined, title: title.trim(), about: about.join('\n').trim(), ...shown, columns: heads(lines.columns), ...shownList(lines), ...(work ? { pending: held$, settled } : { total: d.of.made ? lines.total : held$ === null ? undefined : held$, parts: lines.parts }), buttons: opened };
  }
  // the page of one that lists what stands under an entity: its words, and the lines its list says
  async function listPage(me, d, words, query) {
    let only = {}; try { only = Object.fromEntries(String(query.only || '').split(';').filter(x => x.includes(':')).map(x => x.split(':').map(decodeURIComponent))); } catch (e) { /* an address somebody cut short narrows nothing */ }
    const r = await grid.page(me, d, { q: query.q, only, sort: query.sort, at: query.before }); if (query.before) return { ok: true, rows: r.rows, more: r.more };
    const named = await pub.lookup(q, [words, d.words, ...d.buttons.map(b => b.sign + b.id)], []), [title, ...about] = pub.named(d.words, named).split('\n');
    return { ok: true, app: { handle: d.app.handle, name: d.app.name, cover: d.app.cover }, by: d.hashtag, edits: may(me, 'MayChangeIntents') || (!!me && N(d.app.creator) === N(me.id)) || undefined, title: title.trim(), about: about.join('\n').trim(), files: 0, picks: {}, mayFill: false, buttons: d.buttons.length ? await buttonsOf(d, me) : [], of: await mench.entities(q, { id: d.rows.map(x => x.id) }, `handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`), ...r };
  }
  /** The newest of what it lists, and how many there are, for the widget it is under the left menu (apps/7661211.js) @param {any} me @param {string} handle @param {number} most */
  async function latest(me, handle, most) {
    const d = await of(handle); if (!d || d.law >= 0 || (!me && (d.app.members || d.of.made || d.of.did.length)) || (await opens(d, me)) === null) return { rows: [] };
    if (d.rows.length && grid) { const r = await grid.page(me, d); return { total: r.total, rows: r.rows.slice(0, most).map(x => ({ href: x.href, title: x.title, cover: (x.cells[0].u || {}).cover, handle: x.h })) }; }
    const l = await linesOf(d, await form(d), me), total = d.of.made ? l.total : await count(me, handle), who = r => (r.cells || []).map(c => c && c.u).find(Boolean) || {};      // (what somebody made can be an entity, which its first cell shows)
    return { total: total || 0, rows: [...(l.intents || []), ...(l.rows || [])].slice(0, most).map(r => ({ href: r.href || '/' + r.hashtag, title: r.title || '#' + r.hashtag, cover: who(r).cover, handle: who(r).handle })) };
  }
  async function buttonsOf(d, me) {
    const out = [], ps = new Map((await mench.intents(q, { id: d.buttons.filter(b => b.sign === '#').map(b => b.id), if: MAY(me), given: { lim: LIMITS, me: me ? me.id : 0 } }, `p.id, p.hashtag, ${pub.TITLE('p.body', me)} AS title`)).map(r => [N(r.id), r])), us = new Map((await mench.entities(q, { id: d.buttons.filter(b => b.sign === '@').map(b => b.id) }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, ${born.BORN('u')} AS born`)).map(r => [N(r.id), r]));
    await pub.titled(q, [...ps.values()]);
    for (const b of d.buttons) { const p = b.sign === '#' && ps.get(b.id), u = b.sign === '@' && us.get(b.id); if (p) out.push({ name: b.words || p.title || '#' + p.hashtag, href: '/' + p.hashtag }); else if (u) out.push({ name: b.words || u.name, cover: u.cover, href: placeOf(u.born, u.handle) || '/@' + u.handle }); }
    return out;
  }

  /** The app as the form of it that somebody filled in makes it: of several, the one of this hashtag, else the first @param {any} d @param {any} [tag] */
  async function formOf(d, tag) { const [p] = tag && d.forms.length > 1 ? await mench.intents(q, { named: low(tag), id: d.forms }, 'id') : []; return p ? { ...d, form: N(p.id) } : d; }
  /** POST /api/app/<the app> { form: of several, the hashtag of the one it is, space, given: { a step's hashtag: what was filled in there } }: one intent, written as the member. For somebody who is none it is written as `writer`, and `me` is
      whose rights choose the home. `also`: entities it references besides, by their handles; `says`: what stands under their words @param {any} site @param {any} me @param {string} handle @param {any} body
      @param {{ id: number, handle: string } | null} [writer] @param {{ also?: string[], says?: string, answers?: string }} [more] `answers`: the task it answers, by its hashtag; `body.from` says the same of a task its sender has open */
  async function add(site, me, handle, body = {}, writer = null, { also = [], says = '', answers = '' } = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const app = await of(handle); if (app && app.rows.length && grid && (body.set || body.put)) { if ((await opens(app, me)) === null) throw new Refuse(Sx('SayThisAppIsKeptToOthers', "This {app} is kept to others")); return body.set ? grid.set(site, me, app, body.set) : grid.add(site, me, app, body.put); }      // what stands in a line of its list, or one more line
    const d = app && await formOf(app, body.form), f = d && (await opens(d, me)) !== null ? await form(d) : null; if (!(await fills(f, me))) throw new Say(Sx('SayThisAppHasNoFormToFillIn', "This {app} has no {form} to fill in"));
    const { list, open } = await spacesFor(me, d, f), p = list.find(x => low(x.handle) === low(body.space)); if (!p && !(f && f.homes) && !(open && !body.space)) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const pick = await choices(me, f), into = (await pub.lookup(q, [], f.steps.flatMap(s => s.adds || []))).un, given = body.given && typeof body.given === 'object' ? body.given : {}, lines = [], heads = [], under = [], filled = new Set(), t = await at(), work = givesWork(d, t), today = zones.dayIn((await zones.now(q)).of(p ? p.id : 0)); let home = null, first = '', on = '', does = '';
    for (const s of f.steps) {
      if (!ASKED.has(s.kind)) continue; const raw = given[s.hashtag], none = raw === undefined || raw === null || !String(raw).trim() || (Array.isArray(raw) && !raw.length) || (s.kind === 'number' && N(raw) === 0) || (s.kind === 'counts' && !Object.values(raw).some(v => N(v) > 0));
      if (none) { if (s.need && s.kind !== 'counts') throw new Say(Sx('SayIsStillToBeFilledIn0yqa', "{} is still to be filled in", s.title)); continue; } filled.add(s.id);
      if (s.kind === 'pick') {
        const all = pick.of.get(s.hashtag); if (!all) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
        const x = all.find(isIt(raw)); if (!x) throw new Say(Sx('SayChooseOneFromTheList95u9', "{}: choose one from the list", s.title)); if (s.list === f.genie) home = x; heads.push(x.t); lines.push('@' + x.h);
      } else if (s.kind === 'picks') {
        const all = pick.of.get(s.hashtag) || []; for (const h of [...new Set([].concat(raw))]) { const x = all.find(isIt(h)); if (!x) throw new Say(Sx('SayChooseOneFromTheList95u9', "{}: choose one from the list", s.title)); lines.push('@' + x.h); }
      } else if (s.kind === 'counts') {
        const all = pick.of.get(s.hashtag) || []; for (const [h, v] of Object.entries(raw)) { if (!(N(v) > 0)) continue; const x = all.find(o => low(o.h) === low(h)); if (!x || !(N(v) <= SHOWS.most)) throw new Say(Sx('SayANumberAbove08vhz', "{}: a number above 0", x ? x.t : s.title)); lines.push('@' + x.h + ' ' + Math.round(N(v) * 100) / 100); }
      } else if (s.options) {
        const got = [...new Set((s.kind === 'several' && Array.isArray(raw) ? raw : [raw]).map(low))].map(h => s.options.find(o => low(o.hashtag) === h)); if (got.includes(undefined)) throw new Say(Sx('SayChooseOneOfItsAnswers2a46', "{}: choose one of its answers", s.title));
        for (const o of got) {
          let day = s.day ? (home && home.day) || today : '';
          if (o.out) { if (!home) throw new Say(Sx('SayChooseTheListing', "Choose the {listing}")); day = nextOut(home) || ''; }      // (no stay is booked there yet, or its reservations are still being read: it gets its day later)
          if (day) on = day; lines.push('#' + o.hashtag + (day ? ' ' + day : ''));
        }
      } else if (s.kind === 'file') {      // only their own: a sealed file opens for whoever reads an intent that shows it, so nothing of somebody else's is shown here
        const want = [...new Set([].concat(raw).map(low).filter(Boolean))].slice(0, SHOWS.files), own = new Map((await mench.entities(q, { named: want, entity_creator: (writer || me).id, if: IS_FILE('u') }, 'u.handle')).map(u => [low(u.handle), u.handle]));
        for (const h of want) { if (!own.has(h)) throw new Say(Sx('SayThatFileIsNotOnMenchSendItAgain0fjs', "That file is not on {Mench}. Send it again")); lines.push('@' + own.get(h)); }
      } else {
        const { v, bad } = clean(s.kind, raw); if (bad) throw new Say(s.title + ': ' + bad); if (s.kind === 'number' && !(N(v) > 0)) throw new Say(Sx('SayANumberAbove08vhz', "{}: a number above 0", s.title));
        if (work && s.kind === 'text' && s.need && !does) { const { title, rest } = titled(v); does = title; under.push(...rest); continue; }
        const text = inert(String(v).split('\n').map(x => x.trim()).filter(Boolean).join(' / ')); if (s.kind === 'text' && !first) first = text; const at = (s.adds || []).map(id => into.get(id)).filter(Boolean).map(u => '@' + u.handle); for (const x of at.length ? at : ['#' + s.hashtag]) lines.push(x + ' ' + (s.kind === 'url' ? v : text));
      }
    }
    for (const s of f.steps) if (s.need && (s.kind === 'words' || s.kind === 'counts') && !filled.has(s.id) && !f.steps.some(x => x.in.includes(s.id) && filled.has(x.id))) throw new Say(Sx('SayFillInAtLeastOneThingUnder6ox6', "Fill in at least one thing under “{}”", s.title));
    if (!filled.size) throw new Say(Sx('SayNothingIsFilledInYet', "Nothing is filled in yet"));
    // what it says of every line written with its form: a day as so many days from today
    const names = await pub.lookup(q, d.adds.map(x => x.sign + x.id), []); for (const x of d.adds) lines.push(x.mark + x.sign + (x.sign === '@' ? (names.un.get(x.id) || {}).handle : names.pn.get(x.id)) + (x.words ? ' ' + ([t.duedate, t.startafter].includes(x.id) ? inDays(x.words, today) : x.words) : ''));
    // sent from a task about this home, such as its cleaning: it answers that task and names its stay (apps/7938657.from.js)
    const at$ = body.from && home && !writer ? await from.task(me, body.from) : null, its = at$ && home.all.some(x => at$.about.includes(N(x.id))) ? at$ : null, named = [...new Set([...also, ...(its && its.stay ? [its.stay] : [])])], to$ = answers || (its ? its.tag : '');
    lines.push(...named.map(h => '@' + h)); if (to$) lines.push('+#' + to$); if (says) under.push(says);
    const own = d.of.by.filter(id => !d.adds.some(y => y.id === id)).slice(0, 1), listed = own.length ? await pub.lookup(q, [], own) : null; for (const id of own) lines.push('@' + (listed.un.get(id) || {}).handle);      // what it lists, it lists by this
    // what is written for a home goes to the space that takes care of it: as a task, it is given to whoever runs that space, unless the page names somebody, for the day the form chose
    const to = home ? await goesTo(me, d, home) : null; if (home && !to) throw new Say(Sx('SayNobodyTakesCareOfThatListingYetAskWhoeverRun5n5e', "Nobody takes care of that {listing} yet. Ask whoever runs your {space}"));
    // where its form picks no home, a task stays with the space it is written for, and is given to whoever runs the first space of the list the page names (teamOf)
    const gets = to || (work && !home && d.goes.length ? await teamOf(d) : null);
    if (gets && work) { const who = new Map((await mench.entities(q, { id: [...gets.heads, t.duedate].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])); if (!d.adds.some(x => x.mark)) for (const id of gets.heads) if (who.has(id)) lines.push(gives.now.mark + who.get(id)); if (on && who.has(t.duedate) && !d.adds.some(x => x.id === t.duedate)) lines.push('@' + who.get(t.duedate) + ' ' + on); }
    const where = to || p, limits = where ? [spaces.held().marks.kept, ';@' + where.handle].filter(Boolean) : [], head = heads.length ? heads.join(', ') : first.slice(0, 120);
    const done = await write(site, writer || me, [does ? inert([...heads, does].join(': ')) : inert(f.steps[0].title + (head ? ': ' + head : '')), ...(under.length ? ['', ...under] : []), '', ...lines, ...limits].join('\n'), !!writer);
    log('[apps] ' + (writer ? 'somebody with no account' : 'member ' + me.id) + ' wrote with @' + d.app.handle + ': ' + filled.size + ' filled in' + (where ? ', for space ' + where.id : '')); const its$ = home && to ? (await spaces.now()).byId.get(N(home.at[0])) : null;      // whose home it is: what somebody with no account is told, who knows no project inside it
    return { ...done, ok: true, app: d.app.handle, to: gets ? { name: gets.name } : undefined, of: its$ ? { name: its$.name } : undefined };
  }
  /** One of these about a home, with nobody at its form: for an agent, once its member said yes (apps/5699954.doing.js); and for the page of a stay (Guest Stay), written as somebody who is no member (`writer`), where `me` is whose rights choose the home.
      It is for now, the first of the answers that is no day to come; `later`: for the one that is
      @param {any} site @param {any} me @param {string} handle @param {{ home: string, words: string, files?: string[], later?: boolean, says?: string }} about @param {{ id: number, handle: string }} [writer] */
  async function report(site, me, handle, { home, words, files: shows = [], later = false, says: under = '' }, writer) {
    const d = await of(handle), f = d ? await form(d) : null; if (!f) throw new Say(Sx('SayThisAppHasNoFormToFillIn', "This {app} has no {form} to fill in")); const given = {}, texts = f.steps.filter(s => s.kind === 'text'), says = texts.find(s => s.need) || texts[0];      // (what is said goes where the form asks for words, and where it only counts things, where it takes others)
    for (const s of f.steps) if (s.list === f.genie) given[s.hashtag] = home; else if (s === says) given[s.hashtag] = words; else if (s.kind === 'file' && shows.length) given[s.hashtag] = shows; else if (s.options && s.need) given[s.hashtag] = (s.options.find(o => !!o.out === !!later) || s.options[0]).hashtag;
    return add(site, me, handle, { given }, writer, { says: under });
  }
  // Not one that is closed: finished or cancelled, one of the states under @CompletedTasks (`:over`)
  const OPENED = `NOT EXISTS (SELECT 1 FROM mench.active_links s JOIN mench.active_links o ON o.entity_in = :over AND o.entity_out = s.entity_out AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL WHERE s.entity_type = ${LISTED} AND s.intent_in = p.id AND s.intent_out = p.id)`;
  const still = (w, t, closed = false) => { w.if += ' AND ' + (closed ? 'NOT ' : '') + OPENED; w.given.over = t.completedtasks; return w; };      // of tasks, those that are open, or those that are closed
  /** May this member fill in its form for this home (apps/3900242.homes.js), and does somebody take what is sent? @param {any} me @param {string} handle @param {any} home */
  async function takes(me, handle, home) { const d = await of(handle), f = d && (await opens(d, me)) !== null ? await form(d) : null; return !!f && !!f.homes && await fills(f, me) && !!(await goesTo(me, d, home)); }
  // The number beside it in a menu: how many it lists for this member; of tasks, those that are open, or those that are closed (`done`)
  async function count(me, handle, done = false) {
    const d = await of(handle); if (!d || !me || (await opens(d, me)) === null) return null; if (d.law >= 0) return laws ? laws.count(d.law) : null; if (d.rows.length) return grid ? grid.count(me, d) : null; if (d.of.made) return (await created(me, 0, 1)).total; if (d.of.did.length) return N((await theirs(d, me, 'count(*) AS n'))[0].n); const w = which(d, await form(d), me), t = await at(); if (!w) return null;
    if (givesWork(d, t)) still(w, t, done); return N((await mench.intents(q, w, 'count(*) AS n'))[0].n);
  }

  /** For another app that says what is open in one that writes tasks (Today, of Fix): each of these a member may read, with the day it is due, '' where it has none yet, and the entities it is about, by number: [{ hashtag, title, day, by, time, about }] @param {any} me @param {string} handle */
  async function open(me, handle) {
    const d = await of(handle), t = await at(); if (!d || !me || !givesWork(d, t) || (await opens(d, me)) === null) return []; const w = which(d, await form(d), me); if (!w) return []; still(w, t);
    const cards = await present(await mench.intents(q, w, CARD, 'p.id DESC', SHOWS.rows)), due = new Map(), about = new Map();
    for (const l of cards.length ? await mench.links(q, { entity_type: MENTION, intent_in: cards.map(c => N(c.id)), entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id') : []) if (N(l.entity_in) === t.duedate) due.set(N(l.intent_in), String(l.value || '').slice(0, 10)); else if (!l.value) about.set(N(l.intent_in), [...(about.get(N(l.intent_in)) || []), N(l.entity_in)]);
    return cards.map(c => ({ hashtag: c.hashtag, title: c.title || '#' + c.hashtag, day: due.get(N(c.id)) || '', by: c.author ? c.author.name || c.author.handle : '', who: N(c.author && c.author.id), time: c.time, about: about.get(N(c.id)) || [] }));
  }

  /** And what was finished there in some days, for a report of them (apps/11211337.js), the latest first: [{ hashtag, title, at, about }]. The days are of that zone @param {any} me @param {string} handle @param {string} from @param {string} to @param {string} zone */
  async function closed(me, handle, from, to, zone) {
    const d = await of(handle), t = await at(); if (!d || !me || !t.finished || !givesWork(d, t) || (await opens(d, me)) === null) return []; const w = which(d, await form(d), me); if (!w) return []; still(w, t, true);
    const rows = await mench.intents(q, w, 'p.id, p.hashtag, p.body', 'p.id DESC', 2000), when = new Map(); if (!rows.length) return [];
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: t.finished, intent_in: rows.map(r => N(r.id)), if: 'l.intent_out = l.intent_in' }, 'l.intent_in, c.time', 'l.id')) when.set(N(l.intent_in), new Date(l.time).getTime());
    const names = await pub.lookup(q, rows.map(r => r.body), []), inside = x => { const day = zones.dayIn(zone, x); return day >= from && day <= to; }, some = rows.filter(r => when.has(N(r.id)) && inside(when.get(N(r.id)))), about = new Map(some.map(r => [N(r.id), /** @type {number[]} */ ([])]));
    for (const l of some.length ? await mench.links(q, { entity_type: MENTION, intent_in: [...about.keys()], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id') : []) /** @type {number[]} */ (about.get(N(l.intent_in))).push(N(l.entity_in));
    return some.map(r => ({ hashtag: r.hashtag, title: pub.named(String(r.body || ''), names).split('\n')[0].trim(), at: new Date(when.get(N(r.id))).toISOString(), about: about.get(N(r.id)) })).sort((a, b) => b.at.localeCompare(a.at));
  }

  /** And what was written there in some days, whatever became of it since (Today, of a day that is over), the first one first: [{ hashtag, title, by, time, done: it is closed by now, about }]. The days are of that zone @param {any} me @param {string} handle @param {string} from @param {string} to @param {string} zone */
  async function written(me, handle, from, to, zone) {
    const d = await of(handle), t = await at(); if (!d || !me || (await opens(d, me)) === null) return []; const w = which(d, await form(d), me); if (!w) return [];
    const inside = x => { const day = zones.dayIn(zone, new Date(x).getTime()); return day >= from && day <= to; }, when = new Map((await mench.intents(q, { ...w, with: { c: 'id' } }, 'p.id, c.time', 'p.id DESC', 2000)).filter(r => inside(r.time)).map(r => [N(r.id), new Date(r.time).toISOString()])), ids = [...when.keys()]; if (!ids.length) return [];
    const shut = new Set(givesWork(d, t) ? (await mench.intents(q, still({ ...w, given: { ...w.given }, id: ids }, t, true), 'p.id')).map(r => N(r.id)) : []), cards = await present(await mench.intents(q, { id: ids }, CARD, 'p.id')), about = new Map(ids.map(id => [id, /** @type {number[]} */ ([])]));
    for (const l of await mench.links(q, { entity_type: MENTION, intent_in: ids, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id')) /** @type {number[]} */ (about.get(N(l.intent_in))).push(N(l.entity_in));
    return cards.map(c => ({ hashtag: c.hashtag, title: c.title || '#' + c.hashtag, by: c.author ? c.author.name || c.author.handle : '', time: when.get(N(c.id)), done: shut.has(N(c.id)) || undefined, about: about.get(N(c.id)) || [] }));
  }

  /* ---------- a new one ---------- */
  /** GET /api/app: what the window that makes a new app needs (?list=Countries: what the entities of a list say, for one that shows a list). `lists`: whether an app can show one; `kinds`: the categories one that is for everybody stands in; `yes`: whether it is there at once, or waits for one @param {any} me */
  /** Of a table of homes, how many of its columns say something of one of them: the number beside Custom Fields @param {any} me @param {string} handle @returns {Promise<number | null>} */
  async function full(me, handle) { const d = await of(handle); if (!d || !d.rows.length || !grid || !me || (await opens(d, me)) === null) return null; const r = await grid.page(me, d); return r.loading ? null : r.columns.filter((/** @type {any} */ c) => c.n).length; }
  const offers = async (me, of$ = '') => { needs(me, 'MayMakeApps'); if (of$ && grid) return grid.fields(me, of$); return { ok: true, lists: !!grid && N((await at()).appentities) > 0, homes: grid ? await grid.homesOf(me) : undefined, name: SHOWS.name, about: SHOWS.about, fields: SHOWS.fields, kinds: (await offer.kinds()).map(g => ({ handle: g.handle, name: g.name })), yes: await offer.yes(me), spaces: (await spacesApp.brief(me)).filter(p => !p.archived).map(p => ({ handle: p.handle, name: p.name })) }; };
  /** POST /api/app { make: { name, handle, cover, about, title, space, group, fields: [{ name, kind, optional, options }] } }: a new app, as whoever makes it (@MayMakeApps), all of it or none: its entity, placed under @apps;
      an intent for each thing its form asks; and the one that says what its page shows. It lists the intents that reference it. With `list` and `columns`, by their handles, it shows what stands under that entity instead, and has no form. `space`: it is for that space alone. For everybody it stands in `group`, a kind of apps, or waits for a yes to that @param {any} site @param {any} me @param {any} said */
  async function make(site, me, said = {}) {
    needs(me, 'MayMakeApps'); const line = (v, most = SHOWS.name) => inert(String(v ?? '').replace(/\s+/g, ' ')).slice(0, most), name = line(said.name), about = line(said.about, SHOWS.about), X = String(said.handle || '').replace(/^@/, '').trim() || camel(name).slice(0, 30);
    if (name.length < 2) throw new Say(Sx('SayGiveTheAppAName', "Give the {app} a name")); if (!/^[A-Za-z0-9]{2,30}$/.test(X) || !/[A-Za-z]/.test(X)) throw new Say(Sx('SayTheHandleOfAnAppIsLettersAndDigits2To30OfThe0hnd', "The {handle} of {an app} is letters and digits, 2 to 30 of them, with at least one letter"));
    const space = said.space ? (await spacesApp.brief(me)).find(p => !p.archived && low(p.handle) === low(said.space)) : null; if (said.space && !space) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); const group = space ? null : (await offer.kinds()).find(g => low(g.handle) === low(said.group)); if (!space && !group) throw new Say(Sx('SayChooseACategory', "Choose a category"));
    const shows = said.list ? await listShown(said) : null, fields = (!shows && Array.isArray(said.fields) ? said.fields : []).slice(0, SHOWS.fields).map(f => { const kind = String((f && f.kind) || ''), label = line(f && f.name), picks = kind === 'choice' || kind === 'several'; if (!Object.hasOwn(HOLDS, kind)) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
      if (!label) throw new Say(Sx('SayGiveEveryFieldAName', "Give every field a name")); const options = picks ? [...new Set(String(f.options || '').split(/[,\n]/).map(o => line(o)).filter(Boolean))].slice(0, SHOWS.fields) : []; if (picks && options.length < 2) throw new Say(Sx('SayWriteWhatCanBeAtLeastTwoWithACommaBetweenThe7jrk', "Write what {} can be, at least two, with a comma between them", label));
      return { label, kind, options, need: !f.optional }; });
    if (fields.filter(f => f.kind === 'listing').length > 1) throw new Say(Sx('SayAListingCanBeAskedForOnceInAnApp', "{A listing} can be asked for once in {an app}")); if ((await mench.entities(q, { named: X }, 'id')).length || await born.typedOf(q, X)) throw new Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", X));      // (an entity born with it goes by another today)
    const ids = await born.idsOf(q, [...Object.keys(PARTS), 'GenieActivated', 'InputsNothing', 'RequireMemberApps', 'OpenToMembersHere']), of$ = h => (typeof h === 'number' ? h : N(ids[low(h)]) || 0), known = [...Object.keys(PARTS), ...Object.values(HOLDS).flat(), ID.REQUIRED, ID.INTERACTION_CREATOR, ID.INTERACTION_TIME];
    const today = new Map((await mench.entities(q, { id: [...new Set(known.map(of$).filter(Boolean))] }, 'id, handle')).map(u => [N(u.id), '@' + u.handle])), at$ = h => today.get(of$(h)) || ''; let interactions = 0;
    await together(pool, async run => {
      const lay = async (tag, title, lines) => { const r = await pub.writeOne(run, { site, me: { id: me.id }, text: [title, ...lines, ...(space ? ['', ';@' + space.handle] : [])].join('\n'), hashtag: space ? undefined : await pub.freeTag(run, tag.slice(0, 50)), trusted: true }); interactions += r.interactions || 0; return '#' + r.hashtag; };      // (one that is kept to a space has a hashtag that says nothing)
      const entity = async (handle, called, cover, bio = '') => { interactions++; return mench.write(run, site.id, me.id, ID.ENTITY, { value: mench.entityOf({ handle, cover, name: called, bio }) }); }, place = async (list, id, by = me.id) => { if (list) { interactions++; await mench.write(run, site.id, by, INCLUDE, { entity_in: list, entity_out: id }); } };
      const app = await entity(X, name, await spacesApp.coverOf(run, said.cover, picture('PictureOfAnApp')), about); for (const list of [apps, of$('InputsNothing'), of$('RequireMemberApps')]) await place(list, app);
      if (of$('OpenToMembersHere')) for (const [w, called, cover] of [['See', Sx('SayOpen3uj6', "Open {}", name), picture('PictureOfOpeningAnApp')], ['Do', Sx('SayAddTo9rm9', "Add to {}", name), picture('PictureOfAddingToAnApp')]]) if (!(await mench.entities(run, { named: 'May' + w + X }, 'id')).length) await place(of$('OpenToMembersHere'), await entity('May' + w + X, called, cover), home());      // whom it is open to, as this site says it of every app until an administrator says otherwise in Superpowers (apps/10957.js)
      if (shows) { await lay(X + 'Page', about || name, [at$('AppPage') + ' @' + X, at$('AppEntities') + ' @' + shows.of, ...(shows.columns.length ? [at$('AppColumns') + ' ' + shows.columns.map(h => '@' + h).join(', ')] : [])]); return; }
      const asks = async (tag, f) => { const to = []; for (const [i, o] of f.options.entries()) to.push(await lay(tag + (camel(o) || i + 1), o, [])); return lay(tag, f.label, [...HOLDS[f.kind].map(at$), f.need ? at$(ID.REQUIRED) : '', ...to].filter(Boolean)); };
      const title = await asks(X + 'Title', { label: line(said.title) || Sx('SayTitle', "Title"), kind: 'text', options: [], need: true }); for (const [i, f] of fields.entries()) f.step = await asks(X + (camel(f.label) || 'Field' + (i + 1)), f);
      const form$ = await lay(X + 'Form', oneOf(name), [title, ...fields.map(f => f.step)]);
      await lay(X + 'Page', about || name, [at$('AppPage') + ' @' + X, at$('AppForm') + ' ' + form$, at$('AppLists') + ' @' + X, at$('AppColumns') + ' ' + [title, ...fields.map(f => f.step), at$(ID.INTERACTION_CREATOR) + ' ' + Sx('SayWrittenBy', "Written by"), at$(ID.INTERACTION_TIME) + ' ' + Sx('SayWhen', "When")].join(', ')]);
    });
    const given = group ? await offer.put(site, me, { handle: X, does: 'view', group: group.handle }) : {}; log('[apps] member ' + me.id + ' made @' + X + ' in ' + interactions + ' interactions' + (space ? ', for space ' + space.id : '')); await look(true); return { ok: true, handle: X, name, interactions, waits: given.waits };
  }

  // the list a new app shows and its columns, each by the handle it has today
  async function listShown({ list: of$, columns = [] }) {
    const want = [of$, ...(Array.isArray(columns) ? columns : []).slice(0, SHOWS.fields * 2)].map(low).filter(Boolean), found = new Map((await mench.entities(q, { named: want }, 'handle')).map(u => [low(u.handle), u.handle])); if (!found.has(low(of$))) throw new Say(Sx('SayThereIsNo0o05', "There is no {}", String(of$).slice(0, 80)));
    return { of: found.get(low(of$)), columns: [...new Set(want.slice(1).map(h => found.get(h)).filter(Boolean))] };
  }

  /* ---------- the day of what waits for a checkout ---------- */
  /** @JobNextCheckouts: what was written for the day the next guest of a home checks out, where no stay was booked yet, gets its day as soon as one is; and what has a day follows the stay while that day is still to come:
      a guest who stays on, one who cancelled, another who comes before. The day after the choice is changed, and the day it is due where that is the same one: nothing else. As its writer, who asked for just that
      @param {any} site @returns {Promise<string>} what was done, for Background View */
  async function schedule(site) {
    const t = await at(), all = [...(await look()).values()], due = t.duedate ? ((await mench.entities(q, { id: t.duedate }, 'handle'))[0] || {}).handle : '', first = l => low(l.trim().split(/\s+/)[0]), past = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10); let moved = 0;
    for (const d of all) {
      const f = d.form ? await form(d) : null, outs = f && f.homes ? f.steps.filter(s => s.day).flatMap(s => s.options.filter(o => o.out)) : []; if (!outs.length) continue; const work = givesWork(d, t), people = new Map();
      const rows = await mench.intents(q, { body: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_type = :next AND l.intent_out = ANY(:outs::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL)` + (work ? ' AND ' + OPENED : ''), given: { next: NEXT, outs: outs.map(o => o.id), over: t.completedtasks } }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator', 'p.id DESC', WAITS), handles = new Map((rows.length ? await mench.entities(q, { id: [...new Set(rows.map(r => N(r.creator)))] }, 'id, handle') : []).map(u => [N(u.id), u.handle]));
      for (const r of rows) {
        const said = givenOf(r.body), o = outs.find(x => said.has(x.id)); if (!o) continue; const was = (/^\d{4}-\d{2}-\d{2}/.exec(said.get(o.id)) || [''])[0], me = { id: N(r.creator), handle: handles.get(N(r.creator)) }; if (was && was < past) continue;
        if (!people.has(me.id)) { const own = await homes.of(me, { next: true }), by = own && !own.rows.length ? await keeper(me.id).catch(() => null) : null; people.set(me.id, by ? await homes.of(by, { next: true }) : own); } const got = people.get(me.id); if (!got || !got.checkouts) continue;      // (what they may ask something for, read as they would see it, or for a guest, who has no account, as whoever keeps the connection they came by; not read yet: at the next turn)
        const names = new Set([...String(r.body).matchAll(/@(\d+)/g)].map(m => N(m[1]))), home = got.rows.find(h => (h.all || [h]).some(x => names.has(x.id))), day = home ? nextOut(home) || '' : was; if (!home || day === was || (was && was <= home.day)) continue;
        try {
          const src = await source(site, r.hashtag, me); if (!src) continue; const lines = String(src.text).split('\n'), at$ = lines.findIndex(l => l.trim().startsWith('#') && first(l) === low(o.hashtag)), by = due ? lines.findIndex(l => l.trim().startsWith('@') && first(l) === low(due)) : -1; if (at$ < 0) continue;
          lines[at$] = '#' + o.hashtag + (day ? ' ' + day : ''); if (by >= 0 && was && lines[by].includes(was)) { if (day) lines[by] = lines[by].replace(was, day); else lines.splice(by, 1); }
          else if (work && by < 0 && !was && due) { const todo = lines.findIndex(l => l.trim().startsWith('@') && first(l) === 'todo'); lines.splice(todo >= 0 ? todo + 1 : at$ + 1, 0, '@' + due + ' ' + day); }
          await change(site, me, N(r.id), lines.join('\n')); moved++; log('[apps] #' + r.hashtag + ' of @' + d.app.handle + (day ? ' is for ' + day : ' waits for a checkout again') + (was ? ', and was for ' + was : ''));
        } catch (e) { log('[apps] #' + r.hashtag + ' did not get its day: ' + String((e && e.message) || e).slice(0, 200)); }
      }
    }
    return moved ? moved + (moved === 1 ? ' day set' : ' days set') : '';
  }
  return { look, now, kept, bornOf, of, report, opens: async (handle, me) => { const d = await of(handle); return !!d && (await opens(d, me)) !== null; }, page, asks, fills, spacesFor, takes, add, count, latest, form, asked, open, closed, written, schedule, offers, full, make };
};
require('../numbers').live(module.exports, { PARTS, HOLDS, readPage, listedBy, shapeOf, givenOf, inert, titled, wordsOf, get FILES() { return SHOWS.files; } });
