// App 5736774 on mench.com: Profile (@Profile).
// Everything the page of an entity shows: who or what it is, and each kind of link it has.
'use strict';
const mench = require('../interactions'), { createHash } = require('crypto'), { made } = require('../memory');
const answersOf = require('./6016312.answers'), known = require('./5736774.facts'), born = require('../born'), { intentHolds, entityHolds, valueHolds } = require('./3898679.listbar'), leftmenu = require('./3904759'), { narrowed } = require('./31916'), { onLists } = require('../listed'), listOrder = require('../listorder'), pub = require('../publish'), spaces = require('../spaces'), { may } = require('../rights');

const SHOWS = require('../numbers')({ order: 'EntitiesSortedByHand' });
const WAIT = 250;                                            // how long a page waits for the numbers that take long to count, all of them together, in milliseconds
module.exports = ({ past = async () => false, articleOf = async () => null, slides = async () => false, factCheck = { at: async () => undefined, on: async () => '' }, listBar, opensAll, HIDDEN_VALUE, READABLE, pageMenu, CARD, COUNTS_ONLY, EVERY_LIST, EMAIL, FILE_SEEN, GRANTED, BROUGHT_IN, IMPORTED, LEGEND, LIMITS, NOISE, OPEN, PHONE, T, erasable = async () => false,
  TITLE, ai, countOf, counted, countsOf, fileShut, mayBeShut, filesAmong, formerly, hiddenTypes, hiddenValue, importedNames,
  legend, linkValues, listedPrivate, lookup, merging, named, ownContact, pms, portfolio, present, privateFields, privateValues,
  q, realPeople, sideTypes, social, spacesApp, typesNow, under, viaOf, viewless, websiteOf }) => {
  // A profile, laid out by its menu (apps/31916.js): what @EntityMenu lists, in its order, or what whoever runs this entity chose for it.
  // What each entry lists:
  //   @Intents       the intents this entity wrote                      @Entities       the entities this entity created
  //   @Ideas       the links between intents this entity made         @Followings  the entities this one is under
  //   @Mentions    the intents that reference this entity             @Followers   the entities under this one
  //   @Views       what this entity did on intents, and what          @Follows     the links this entity made between
  //                was sent to or by them                                      two other entities
  // and any list that is said on Mench alone, a part of one of these (`parts`, apps/31916.js).
  // An entry with nothing in it is not offered. Visitors see the intents and the mentions that are open to everyone; the
  // member themselves, and whoever may read private values (rights.js), see every entry. The first that holds something opens first. `tab` is an entry's handle.
  // `find`: what is looked for in that list, `alone`: the list and nothing beside it, `first`: the link that stands first in it, which was added just now: the line over the list (apps/3898679.listbar.js).
  // `soon`: a page of the site, which opens without the numbers that take long to count (`late`) and asks for them once it is drawn: `numbers`, and nothing beside them.
  async function entity(site, handle, me, tab, before, only, { find = '', alone = false, first: added = '', soon = false, numbers = false } = {}) {
    // An entity's id in place of its handle (/@43017): it leads to the entity's own address. A handle always holds a
    // letter, so a number is never one.
    // The id of an entity since merged into another leads to that one, as the handles it had do (apps/7688806.js).
    if (/^\d{1,18}$/.test(String(handle))) {
      let [byId] = await mench.entities(q, { id: handle }, 'handle');
      if (!byId) { const into = (await merging.mergedInto([Number(handle)]).catch(() => new Map())).get(Number(handle)); if (into) [byId] = await mench.entities(q, { id: into }, 'handle'); }
      return byId ? { moved: byId.handle } : null;
    }
    await privateFields(); const [u] = await mench.entities(q, { named: handle }, `u.id, u.handle, u.name, u.cover, u.bio, u.entity_creator AS creator, ${BROUGHT_IN('u')} AS brought`);
    if (!u) { const now = await formerly('@', handle); return now ? { moved: now } : null; }      // a handle it had before: the page goes on to the one it has now
    if (mayBeShut(u) && await fileShut(u.id, me)) return null;      // a photo or a video of an intent this reader may not open, or a page looked up for one
    const typeTree = await typesNow();
    const own = !!me && me.id === Number(u.id), any = may(me, 'MayOpenLimitedIntents'), personal = may(me, 'MayReadPrivateValues'), every = own || personal, places = may(me, 'MayPlaceEntities'), mine = me ? me.id : 0;
    const set = await legend(), PER = set.perPage, K = pub.KIND, kindTypes = key => typeTree.kinds.find(k => k.key === key).types.map(t => t.id), HIDE = await hiddenTypes();
    const IS_OPEN = OPEN.replace('$L', '$3'), SEEN = any ? '$3::bigint[] IS NOT NULL' : `(${IS_OPEN} OR p.entity_creator = ${Number(mine)} OR ${GRANTED('p', mine)})`, ALL = '$2::bigint[] IS NOT NULL AND $3::bigint[] IS NOT NULL';
    const FILES = a => own || any ? 'TRUE' : FILE_SEEN(a, mine);      // a list leaves out the files its reader may not see
    // what a private field says of an entity (listed.js) is no place that entity stands under, whoever reads: who may read the history is told how many
    // there are (rest, below), and the entity's own page of such a field lists nobody to anybody else
    const shut = await listedPrivate(), SAID = `l.entity_in <> ALL('{${[...shut].join(',')}}'::bigint[])`, NOBODY = !every && shut.has(Number(u.id)) ? ' AND FALSE' : '';
    // What a connection brought in (a listing, a booking, a guest) is read by who reads that connection, its links as much as
    // its values: which guest and which home a booking belongs to is said to nobody else, whatever name somebody gave one of them since. `reads`: the connections this reader
    // reads, and the reader (what they wrote is theirs to see); null where they may read every private value
    const reads = personal ? null : me ? [mine, ...(await portfolio.keepersOf(me).catch(() => []))].map(Number) : [];
    const READS = `'{${(reads || []).join(',')}}'::bigint[]`, KEPT = a => `(${a}.entity_creator <> ALL(${READS}) AND ${BROUGHT_IN(a)})`;
    // on the page of a record kept from this reader, only the links written by what they read; anywhere else, none to or from one
    const closed = !!reads && u.brought && !reads.includes(Number(u.creator));
    const TOLD = (...ends) => !reads ? '' : closed ? ` AND l.entity_creator = ANY(${READS})` : ends.length ? ` AND (l.entity_creator = ANY(${READS}) OR NOT (${ends.map(KEPT).join(' OR ')}))` : '';
    // where somebody is placed is told to them and to few others, and to everybody only where whoever runs it says so (spaces.js): on the page of what they stand in, on theirs, and on that of whoever placed them there
    await spaces.now(); const IN_ONE = own && !me.viaLoop || personal ? '' : ` AND NOT ${spaces.UNTOLD('l', mine)}`;
    // a link is read only where the reader can open the intents on its ends: an intent with a limit keeps its links to itself
    const MAY_INTENT = col => own || any ? 'TRUE' : `(${col} IS NULL OR EXISTS (SELECT 1 FROM mench.active_intents p WHERE p.id = ${col} AND ${SEEN}))`;
    // a member's own left menu, and what they pinned in it, is in no list: neither of what they made or did, nor on what they pinned (apps/3904759.js)
    const menus = Number(await born.idOf(q, leftmenu.KINDS.own).catch(() => 0)) || 0, apart = leftmenu.unlisted(menus), pages = Number(await born.idOf(q, 'PageMenu').catch(() => 0)) || 0;
    const QUIET = await social.unheard(me);                 // what somebody wrote whom the reader muted or blocked, or who blocked them, is among no mentions
    // What the words of a search are looked for in, as SQL (apps/3898679.listbar.js): the words of an intent only where this request opens them, else its hashtag alone, and the value on a link only where this list shows it to this reader
    if (find) await privateFields();
    const words = (p, w) => `CASE WHEN ${opensAll() ? 'true' : READABLE(me, p)} THEN ${intentHolds(p, w)} ELSE ${p}.hashtag ILIKE ${w.like} END`, ends = w => `EXISTS (SELECT 1 FROM mench.active_intents e WHERE e.id IN (l.intent_in, l.intent_out) AND ${words('e', w)})`;
    const hides = find ? HIDDEN_VALUE('l') : '', plain$ = find && mine ? `${every ? '' : `l.entity_creator = ${mine} AND `}NOT ${hides} AND l.value !~ '${NOISE.source}'` : 'false', shows = find ? `((${plain$}) OR (${hides} AND l.value !~ '${NOISE.source}' AND ${await valuesOpen(me)}))` : '', value = w => `(${shows} AND ${valueHolds('l.value', w)})`;
    // a fact that ties two entities (apps/5736774.facts.js) is a kind of its own in the lists of both: whose capital it is, who was born there. The page of its field, @Capital, lists every link that says it: whom of, and which it names
    const tells = await known.ties(q), itself = '@' + Number(u.id), UNDER_IT = tells.by.has(itself) ? `(l.entity_in = $1 OR (l.value = '${itself}' AND ${known.NAMES} AND l.entity_type = ${pub.INCLUDE}))` : 'l.entity_in = $1';
    // what the code knows how to list: who may see it, what it is made of ($1 the entity, $2 the entry's types, $3 the types that limit an intent), and its order. `what`: the entity or the intent in each of its rows
    const KNOWN = {
      [LEGEND.intents]: { open: true, shape: 'intents', what: ['#', 'p.id'], holds: w => words('p', w), from: `mench.active_intents p WHERE p.entity_creator = $1 AND $2::bigint[] IS NOT NULL AND ${SEEN}`, at: 'p.id' },
      [K.ideas]: { shape: 'ideas', holds: ends, types: () => kindTypes('ideas'), from: `mench.active_links l WHERE l.entity_creator = $1 AND l.entity_type = ANY($2) AND l.intent_in IS NOT NULL AND l.intent_out IS NOT NULL AND $3::bigint[] IS NOT NULL AND ${MAY_INTENT('l.intent_in')} AND ${MAY_INTENT('l.intent_out')}`, at: 'l.id' },
      [K.mentions]: { open: true, shape: 'mentions', what: ['#', 'p.id'], holds: w => `(${words('p', w)} OR (${opensAll() ? 'true' : READABLE(me)} AND ${valueHolds('l.value', w)}))`, types: () => kindTypes('mentions'), from: `mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND l.entity_type = ANY($2) AND l.entity_out IS NULL AND ${own ? '$3::bigint[] IS NOT NULL' : SEEN}${QUIET}`, at: 'l.id' },
      [K.views]: { shape: 'views', what: ['#', 'coalesce(l.intent_in, l.intent_out)'], holds: w => `(${ends(w)} OR EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id IN (l.entity_in, l.entity_out) AND o.id <> $1 AND ${entityHolds('o', w)}) OR (${every ? plain$ : 'false'} AND ${answersOf.SAYS('l', v => valueHolds(v, w))}))`, types: () => kindTypes('views'), from: `mench.active_links l WHERE (l.entity_creator = $1 OR l.entity_in = $1 OR l.entity_out = $1) AND l.entity_type = ANY($2) AND $3::bigint[] IS NOT NULL AND l.entity_out IS DISTINCT FROM ${pages} AND ${MAY_INTENT('l.intent_in')} AND ${MAY_INTENT('l.intent_out')}${apart.link('l')}${TOLD()}`, at: 'l.id' },      // (what the menu of an intent's page holds is no view of it)
      [LEGEND.entities]: { shape: 'entities', what: ['@', 'x.id'], holds: w => entityHolds('x', w), from: `mench.active_entities x WHERE x.entity_creator = $1 AND x.id <> $1 AND ${ALL} AND ${FILES('x')}${apart.entity('x.id')}${reads ? ' AND NOT ' + KEPT('x') : ''}`, at: 'x.id' },
      [LEGEND.followings]: { shape: 'up', what: ['@', 'o.id'], says: true, holds: w => `(${entityHolds('o', w)} OR ${value(w)})`, some: [social.TYPE.follow], types: () => sideTypes(LEGEND.followings), from: `mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_in WHERE l.entity_out = $1 AND l.entity_type = ANY($2) AND $3::bigint[] IS NOT NULL AND ${SAID}${TOLD('o')}${IN_ONE}`, byNum: true },
      [LEGEND.followers]: { shape: 'down', what: ['@', 'o.id'], says: true, holds: w => `(${entityHolds('o', w)} OR ${value(w)})`, some: [social.TYPE.follow], types: () => sideTypes(LEGEND.followers), from: `mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_out WHERE ${UNDER_IT} AND l.entity_type = ANY($2) AND $3::bigint[] IS NOT NULL AND ${FILES('o')}${NOBODY}${TOLD('o')}${IN_ONE}`, byNum: true },
      [K.follows]: { shape: 'between', what: ['@', 'o.id'], says: true, holds: w => `(${entityHolds('o', w)} OR ${entityHolds('i', w)} OR ${value(w)})`, types: () => kindTypes('follows'), from: `mench.active_links l JOIN mench.active_entities o ON o.id = l.entity_out JOIN mench.active_entities i ON i.id = l.entity_in WHERE l.entity_creator = $1 AND l.entity_type = ANY($2) AND l.entity_in <> $1 AND l.entity_out <> $1${menus ? ' AND l.entity_in <> ' + menus : ''} AND $3::bigint[] IS NOT NULL AND ${FILES('o')}${every ? '' : ' AND ' + SAID}${TOLD('o', 'i')}${IN_ONE}`, at: 'l.id' } };
    narrowed(KNOWN, await pageMenu.parts('entity'), { shut, reads: every ? 'true' : mine ? `l.entity_creator = ${Number(mine)}` : 'false',
      stands: lists => ({ from: `mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND $2::bigint[] IS NOT NULL AND ${onLists('l', `'{${lists.map(Number).join(',')}}'::bigint[]`)} AND ${own ? '$3::bigint[] IS NOT NULL' : SEEN}${QUIET}` }) });      // (what is tied to it: apps/3904406.ties.js)
    // Every entry is open to everyone, with the types Mench hides (@HiddenLinks) left out: the member, and
    // whoever may read private values, read those too. A value on a link stays theirs, since it may be personal.
    // (the entities a list is made of are joined before a page is cut from it, so a link whose entity is gone neither shortens a page
    // nor ends the list early) `some`: the types of an entry that everyone may see (who follows whom). The rest of it, and every
    // value, is theirs. a copy of each entry for this request. The list is shared by every request;
    // written onto directly, a profile read at the same moment as another (crawlers read them all day) could have its entries'
    // entity and types replaced by the other's, and be given that entity's empty list.
    // old addresses still lead somewhere: ?tab=following, ?tab=activity and the rest name the entry they became
    const every$ = tab === EVERY_LIST, OLD = { first: LEGEND.intents, all: LEGEND.intents, mentions: K.mentions, activity: K.views, following: LEGEND.followings, followers: LEGEND.followers };
    const asked = every$ || tab === COUNTS_ONLY ? '' : String(tab || '').toLowerCase(), isAsked = t => !!asked && ((t.key || t.handle).toLowerCase() === asked || String(t.name).toLowerCase() === asked || t.id === OLD[asked]);
    const chose = every$ ? { entries: await pageMenu.offers('entity') } : await pageMenu.of('entity', Number(u.id)), menu = chose.entries.filter(e => KNOWN[e.id]).map(e => ({ ...e }));
    if (asked && !menu.some(isAsked)) menu.push(...(await pageMenu.offers('entity')).filter(e => KNOWN[e.id] && isAsked(e)).slice(0, 1).map(e => ({ ...e })));      // (a list its menu leaves out still opens at its address)
    for (const e of menu) { const k = KNOWN[e.id]; e.types = k.types ? await k.types() : []; e.hidden = e.types.filter(t => HIDE.has(t)); if (!every) e.types = e.types.filter(t => !HIDE.has(t)); e.args = [u.id, e.types, LIMITS]; }
    const paging = /^(o?\d{1,18})$/.test(before || ''), lone = alone && !!asked;      // (lone: the list that is asked for by itself, as its line searches it)
    /* How many each list holds, and of which types: one question for each list, as this reader sees it. What takes long to count is kept until something is written that this entity, or whoever
       reads, has a part in (memory.js, `long`), a minute at the most: on an entity with hundreds of thousands of links under it, one of them takes seconds. A page of the site waits for no number longer than WAIT */
    const own$ = own || (any && personal) ? [u.id] : [u.id, mine], many = (what, sql, args, of = own$) => made(`how many ${what} ${createHash('sha256').update(sql + JSON.stringify(args)).digest('base64')}`, () => counted(sql, args), { of, long: true, lasts: 60000 });
    const until = Date.now() + WAIT, inTime = async p => { if (!soon) return p; let t; try { return await Promise.race([p, new Promise(r => { t = setTimeout(r, Math.max(20, until - Date.now())); })]); } finally { clearTimeout(t); } };      // (undefined: not counted by then)
    // TYPED: the kind of a link in a list, which is the fact it says, or its type
    const ENDS = k => k.shape === 'up' || k.shape === 'down', TYPED = k => (tells.by.size && ENDS(k) ? `CASE WHEN ${tells.is('l')} THEN substr(l.value, 2)::bigint ELSE l.entity_type END` : 'l.entity_type');
    const BY_TYPE = (k, looked = '') => `SELECT ${TYPED(k)} AS type, count(*) AS n FROM ${k.from}${looked} GROUP BY 1 ORDER BY ${k.shape === 'views' ? `(l.entity_type = ${T.start}) DESC, ` : ''}2 DESC`, all = rows => rows && rows.reduce((n, r) => n + Number(r.n), 0);
    const totals = new Map(), total = e => { if (!totals.has(e.id)) totals.set(e.id, many(e.handle, e.types.length ? BY_TYPE(KNOWN[e.id]) : `SELECT count(*) AS n FROM ${KNOWN[e.id].from}`, e.args)); return totals.get(e.id); };      // (null: not known, and the entry stands without a number)
    const counts = {};
    if (!lone) {
      // four at a time: a profile is counted in the time of its slowest few entries, not of all of them one after another
      const todo = [...menu], counting = async () => { for (let e; (e = todo.shift());) counts[e.id] = all(await total(e)); };
      await inTime(Promise.all([counting(), counting(), counting(), counting()]));
    }
    // which list the page opens on: the first in Mench's order that holds something, or else in the menu's own. Whether one holds anything is asked where its number is not there yet. What the entity stands
    // under opens its page only where nothing stands under it: a list, a place, a project opens on what it holds (who follows it is nothing it holds). A menu of its own is followed as it stands
    const order = chose.own ? [] : (await under(LEGEND.entityOrder)).map(x => x.id), some = n => (n === undefined ? !lone : n === null || n > 0), holds = async (id, but = '') => (await q(`SELECT 1 FROM ${KNOWN[id].from}${but} LIMIT 1`, menu.find(e => e.id === id).args)).length > 0;
    let opensOn = 0;
    if (!every$ && !lone) for (const id of new Set([...order.filter(id => menu.some(e => e.id === id)), ...menu.map(e => e.id)])) {
      if (soon && !asked && counts[id] === undefined && !(await holds(id))) counts[id] = 0;
      if (!some(counts[id]) || (id === LEGEND.followings && !chose.own && some(counts[LEGEND.followers]) && await holds(LEGEND.followers, ` AND l.entity_type <> ALL('{${social.SELF.join(',')}}'::bigint[])`))) continue;
      opensOn = id; break;
    }
    // An entry with nothing in it is not offered. Mench names the ones to offer all the same (@ShowEvenifEmpty); here that
    // holds for whoever may add to them.
    const evenEmpty = places ? (await under(LEGEND.evenEmpty)).map(x => x.id) : [];
    // a list with nothing in it, for whoever may add to it: its page offers it, and it opens at its address with the line to add the first (apps/3898679.listbar.js)
    const empty = every$ || lone || tab === COUNTS_ONLY || !mine ? [] : await listBar.empties('entity', me, u, menu.filter(e => !some(counts[e.id]) && !evenEmpty.includes(e.id)));
    const tabs = menu.filter(e => every$ || some(counts[e.id]) || evenEmpty.includes(e.id) || (isAsked(e) && empty.includes(e))).map(e => ({ key: e.handle, id: e.id, name: e.name, cover: e.cover, about: e.about, count: counts[e.id] === undefined ? null : counts[e.id],      // (null: not known, or not yet)
      closed: every && e.types.length > 0 && e.hidden.length === e.types.length, partly: every && e.hidden.length > 0 && e.hidden.length < e.types.length }));      // closed: all of it is hidden from others; partly: others see all but the hidden types
    if (every$) return { id: Number(u.id), name: '@' + u.handle, tabs, customizes: await pageMenu.mayOf('entity', me, u) };      // every list it could show, for whoever chooses among them
    const first = tabs.find(t => t.id === opensOn) || tabs.find(t => some(t.count)) || tabs[0] || null;
    if (tab === COUNTS_ONLY) return { tabs, first: first ? first.key : '' };        // a glance: the entries, how many each holds and which its page opens on, nothing more
    const now = tabs.find(isAsked) || (paging || lone ? menu.map(e => ({ key: e.handle, id: e.id })).find(isAsked) : null) || first;
    const out = { id: Number(u.id), handle: u.handle, name: u.name, cover: u.cover || '', bio: u.bio || '', own, tab: now ? now.key : '', first: first ? first.key : '', asked: !!now && isAsked(now) || undefined, tabs, shape: '', intents: [], rows: [], more: null, only: null };
    if (empty.length && !paging) out.empty = empty.filter(e => !tabs.some(t => t.id === e.id)).map(e => ({ key: e.handle, name: e.name, cover: e.cover }));
    if (!paging && !lone && !numbers) {                                                        // what the page shows beside the list, asked all at once
      const [contact, files, aiState, around, website, lv, isPms, people, shut, erases, waits, checked, article, was, leads, said] = await Promise.all([
        own ? ownContact(Number(u.id)) : null,                                        // opened for the member themselves, never for anyone else
        filesAmong([Number(u.id)]),                                                   // an entity that stands for a photo or a video shows it
        ai.stateOf(me, u.id),                                                         // an AI app: whether this member is connected to it. Never the key
        social.around(me, u.id, !soon),                                               // (how many follow it, and whom it follows, its page says on its lists: only an app that asks the API is told both here)
        websiteOf(Number(u.id)).catch(() => ''),                                      // a website it has proven is its own
        mine ? linkValues.any(me, u).catch(() => false) : false,                      // Mass Edit Links: this member may change the entity and an intent that references it
        mine ? pms.isPms(Number(u.id)).catch(() => false) : false,                    // a PMS: its page lists the member's connections to it, asked only there
        realPeople([u.id]).catch(() => null),                                         // a person: their points are asked for once the page is drawn
        ai.retired.said(Number(u.id)).catch(() => null),
        !own && may(me, 'MayEraseEntities') ? erasable(Number(u.id)).catch(() => false) : false,
        mine ? factCheck.at(me, u).catch(() => undefined) : undefined,                // what somebody proposes that it say: to whoever may say yes or no, and to whoever proposed it (apps/12518957.js)
        closed ? '' : factCheck.on(Number(u.id)).catch(() => ''),                     // the day its facts were last held against Wikidata
        articleOf(Number(u.id)).catch(() => null),
        mine ? past(me, u).catch(() => false) : false,                                // whether this member sees it as it was on a day (apps/12759919.js)                                     // the article that is written together about it (apps/44348.articles.js)
        closed ? false : slides(Number(u.id)).catch(() => false),                     // whether Slide goes through what stands under it (apps/44172.js)
        closed ? null : known.of(q, Number(u.id)).catch(() => null)]);                            // an AI model with a last day: when, and who answers in its place
      if (own) out.contact = contact;
      out.made = !!mine && Number(u.creator) === mine && !own;                        // the reader wrote this entity (a photo they sent): they are offered to remove it
      if (mine) out.customizes = (await pageMenu.mayOf('entity', me, u).catch(() => false)) || undefined;      // who says which of these lists its page shows: Customize Menu
      if (mine) out.runs = (await spacesApp.runsSpace(me, u).catch(() => false)) || undefined;      // a space or a site they run: they are offered to edit it too, as the server lets them (apps/31912.js, `owns`)
      out.file = files.get(Number(u.id)) || null; if (out.file && out.file.sealed && out.file.kind === 'photo') out.cover = out.file.url;      // (a locked photo wears itself, from the address that opens it here)
      if (aiState) out.ai = aiState;
      out.social = around;
      if (people && people.human.has(Number(u.id))) out.person = true;
      if (said && said.where.length) out.where = said.where; const called = async id => ((await pageMenu.offers('entity')).find(e => e.id === id) || { handle: '' }).handle; if (said && said.facts.length) { out.facts = said.facts; if (said.facts.some(f => f.n)) out.factsIn = await called(LEGEND.followings); } if (said && said.others.length) out.others = { list: said.others, tab: await called(LEGEND.followers) };      // where it is, and what anybody may read of it
      out.website = website || undefined; if (article) out.article = article.tag; if (leads) out.slides = true; if (waits) out.waits = waits; if (checked && out.facts) out.checked = checked;
      if (mine) { out.linkValues = lv || undefined; out.past = was || undefined; }
      if (isPms) out.pms = true;
      if (shut) out.shut = shut;
      if (erases) out.erases = true;                                                  // a person, whom this reader may erase (apps/7663199.erase.js)
      if ((await viewless('entity', [u.id])).size) out.view = false;                  // an app with nothing to open, which is pinned in no menu
    }
    if (!paging && !numbers && mine && (places || own || Number(u.creator) === mine)) { const e = menu.find(x => x.id === LEGEND.followers), n = (e && counts[e.id] === undefined && !lone ? Number((await q(`SELECT count(*) AS n FROM (SELECT 1 FROM ${KNOWN[e.id].from} LIMIT ${SHOWS.order + 1}) s`, e.args))[0].n) : counts[LEGEND.followers]) || 0; if (n > 1 && n <= SHOWS.order) out.sortable = n; }      // who follows it can be put in order by hand                         // how many follow and are followed, and what this reader has pressed
    if (!now) return out;
    const k = KNOWN[now.id], e = menu.find(x => x.id === now.id);
    out.shape = k.shape;
    // the line over it (apps/3898679.listbar.js): what this reader may add to this list. And what is looked for in it, which narrows all that is read of it from here on
    if (!paging && !lone && !numbers) out.takes = (await listBar.takes('entity', now.id, me, u)) || undefined;
    const cut$ = find ? await listBar.finds(find, k.holds, me, e.args.length, async most => Number((await q(`SELECT count(*) AS n FROM (SELECT 1 FROM ${k.from} LIMIT ${most}) s`, e.args))[0].n)) : null, looked = cut$ ? cut$.sql : '', args = cut$ ? [...e.args, ...cut$.args] : e.args; if (cut$) out.find = find;
    // the totals by type (the chips above the list): of the whole list as they were counted above, of what is looked for in it asked now, beside the page of the list, and read at the end
    const typesAsk = paging || !e.types.length ? null : (cut$ ? counted(BY_TYPE(k, looked), args) : total(e)).catch(err => err), foundAsk = cut$ && !paging && !e.types.length ? countOf(`SELECT count(*) AS n FROM ${k.from}${looked}`, args).catch(() => null) : null;
    // and what else the interaction holds on this side of it, by the kinds this list leaves out, for who may read the history (an impression is no place under anybody: how often it was seen is in its views)
    const side = k.shape === 'up' ? 'entity_out' : k.shape === 'down' ? 'entity_in' : '', restAsk = may(me, 'MayReadHistory') && side && !k.of && !paging && !lone && !cut$ && !only ? many('of other kinds', `SELECT l.entity_type AS type, count(*) AS n FROM mench.active_links l
      WHERE l.${side} = $1 AND l.entity_type <> ALL($2) AND l.entity_in IS NOT NULL AND l.entity_out IS NOT NULL AND l.intent_in IS NULL AND l.intent_out IS NULL GROUP BY 1 ORDER BY 2 DESC`, [u.id, [...e.types, social.TYPE.seenEntity, social.TYPE.listedEntity]], [u.id]).catch(() => null) : null;
    // with it, what private fields say of this entity: each by its name, never what it says
    const saidAsk = restAsk && k.shape === 'up' ? mench.links(counted, { with: { u: 'entity_in' }, entity_out: u.id, entity_in: [...shut], entity_type: pub.INCLUDE, alone: true, by: '1, 2' }, `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, count(*) AS n`, '3 DESC, 2').catch(() => null) : null;
    // the numbers beside the list, and whether any is not there yet (`late`)
    const said$ = async () => {
      if (typesAsk) { const rows = await (cut$ || lone ? typesAsk : inTime(typesAsk)); if (rows instanceof Error) throw rows; if (rows) out.types = rows.map(r => { const f = ENDS(k) && tells.by.get('@' + r.type); return { id: Number(r.type), ...(f ? { name: (k.shape === 'down' && f.id !== Number(u.id) && f.other) || f.name } : viaOf(r.type) || { name: '' }), count: Number(r.n) }; }); if (rows === undefined) out.late = true; }
      if (restAsk) { const rows = await inTime(restAsk); if (rows === undefined) out.late = true; else out.rest = [...(rows || []).map(r => ({ id: Number(r.type), name: (viaOf(r.type) || {}).name || '', count: Number(r.n) })), ...((await saidAsk) || []).map(r => ({ up: r.handle, name: r.name, count: Number(r.n) }))].filter(t => t.name); }
      if (!lone) for (const t of tabs) if (t.count === null) { const n = counts[t.id]; if (n > 0) t.count = n; else if (n !== null) out.late = true; }      // (what was counted meanwhile is said; a list that holds nothing after all is taken out with the numbers)
      return out;
    };
    if (numbers) return said$();
    const startFirst = k.shape === 'views' && !paging && !cut$ && only !== 'all' && e.types.includes(T.start) && (await q(`SELECT 1 FROM ${k.from} AND l.entity_type = ${T.start} LIMIT 1`, e.args)).length > 0;      // views open on Start when there are any
    const pick = /^\d{1,18}$/.test(only || '') && (e.types.includes(Number(only)) || (ENDS(k) && tells.by.has('@' + only))) ? Number(only) : startFirst ? T.start : null;
    out.only = pick;
    // a page of a list: by id, newest first, going on from the last one shown; a list Mench keeps in its own order goes on by position
    const skip = k.byNum && /^o\d+$/.test(before || '') ? Number(String(before).slice(1)) : 0;
    const cut = looked + (!pick ? '' : tells.by.has('@' + pick) ? ` AND l.entity_type = ${pub.INCLUDE} AND l.value = '@${pick}' AND ${known.NAMES}` : ` AND l.entity_type = ${pick}${pick === pub.INCLUDE ? ` AND NOT ${tells.is('l')}` : ''}`) + (!k.byNum && /^\d+$/.test(before || '') ? ` AND ${k.at} < ${before}` : '');
    const LATER = u.brought && k.shape === 'up' && privateValues.imported.size ? `(l.num IS NOT NULL AND l.entity_in = ANY('{${[...privateValues.imported].map(Number).join(',')}}'::bigint[])), ` : '';      // (of what a connection brought in, a field that says several things of it, such as the pictures of a home, comes after the ones that say one: apps/3900164.several.js)
    const ORDER = k.byNum ? `ORDER BY ${added ? `(l.id = ${added}) DESC, ` : ''}${LATER}${listOrder.UNDER('l')} LIMIT ${PER + 1} OFFSET ${skip}` : `ORDER BY ${k.at} DESC LIMIT ${PER + 1}`;      // sorted by hand (1, 2, 3 ...), else the newest first
    const page = (rows, id) => { out.more = rows.length > PER ? (k.byNum ? 'o' + (skip + PER) : String(rows[PER - 1][id])) : null; return rows.slice(0, PER); };
    await privateFields();
    const TIME = `(SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time`, shown = r => hiddenValue(r) || NOISE.test(r.value || '') ? '' : answersOf.plain(r.value).slice(0, 400);
    const opens = await valueOpener(me), plainOf = r => NOISE.test(r.value || '') ? '' : String(r.value || '').slice(0, 400);
    // a private value this reader may read is shown, marked private; one they may not is said to be there, and kept back
    const valueOf = r => { if (tells.by.has(r.value) && Number(r.type) === pub.INCLUDE) return { value: r.value === itself ? '@' + r.entity_in : r.value }; const priv = !!r.value && hiddenValue(r), may = priv && opens(r);      // (what a fact is, anybody may read)
      return may ? { value: plainOf(r), private: true } : { hidden: every && priv || undefined, value: every || Number(r.creator) === mine ? shown(r) : '' }; };      // (what somebody wrote on a link themselves they read there)
    const typeOf = r => viaOf(r.type) || { name: '' }, bareOf = async rows => { const none = await leftmenu.viewless(q, 'intent', rows.map(r => r.intent).filter(Boolean)); return r => (none.has(Number(r.intent)) ? false : undefined); };      // view: false, a skill or a loop, which stands in no left menu
    if (k.shape === 'intents') {
      out.intents = await present(page(await q(`SELECT ${CARD}, (${IS_OPEN}) AS open FROM ${k.from}${cut} ${ORDER}`, args), 'id'), { embeds: 'else' });
    } else if (k.shape === 'mentions') {
      out.intents = await present(page(await q(`SELECT ${CARD}, (${IS_OPEN}) AS open, ${GRANTED('p', mine)} AS granted, l.id AS link, l.entity_type AS via, l.value AS said FROM ${k.from}${cut} ${ORDER}`, args), 'link'), { embeds: 'else' });
      // an intent this reader may not open is listed, since the link is theirs, but its words are kept back
      if (!any) out.intents = out.intents.map(c => c.limited && !c.granted && c.author.id !== mine ? { ...c, title: '', text: '', known: [], files: [], locked: true, said: undefined, hidden: undefined } : c);
      out.intents = out.intents.map(c => ({ ...c, of: u.handle }));                         // whose link it is: the value on it is changed from this row
    } else if (k.shape === 'entities') {
      out.rows = page(await q(`SELECT x.id, x.id AS uid, x.handle, x.name, x.cover, (SELECT c.time FROM mench.interactions c WHERE c.id = x.id) AS time FROM ${k.from}${cut} ${ORDER}`, args), 'id')
        .map(r => ({ id: String(r.id), uid: Number(r.uid), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '' }));      // (an entity has no link: its row goes by its own number)
    } else if (k.shape === 'ideas') {
      const rows = await q(`SELECT l.id, l.entity_type AS type, ${TIME}, a.hashtag AS from_tag, b.id AS intent, b.hashtag, ${TITLE('b.body', me)} AS title, ${any ? 'true' : `(b.id IS NULL OR ${IS_OPEN.replace('p.id', 'b.id')} OR b.entity_creator = ${Number(mine)} OR ${GRANTED('b', mine)})`} AS may
        FROM (SELECT l.* FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.active_intents a ON a.id = l.intent_in LEFT JOIN mench.active_intents b ON b.id = l.intent_out ORDER BY l.id DESC`, args);
      const names = await lookup(rows.filter(r => r.may).map(r => r.title)), bare = await bareOf(rows);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag || '', title: r.may ? named(r.title, names) : '', locked: !r.may || undefined, from: r.from_tag || '', view: bare(r) }));
    } else if (k.shape === 'views') {
      const rows = await q(`SELECT l.id, l.entity_type AS type, l.entity_in, ${answersOf.SAID('l')} AS value, ${TIME}, p.id AS intent, p.hashtag, ${TITLE('p.body', me)} AS title, x.hashtag AS chose, o.handle AS other
        FROM (SELECT l.* FROM ${k.from}${cut} ${ORDER}) l LEFT JOIN mench.active_intents p ON p.id = coalesce(l.intent_in, l.intent_out)
        LEFT JOIN mench.active_intents x ON x.id = l.intent_out AND l.intent_in IS NOT NULL LEFT JOIN mench.active_entities o ON o.id = CASE WHEN l.entity_out = $1 THEN l.entity_in ELSE l.entity_out END AND o.id <> $1 ORDER BY l.id DESC`, args);
      const names = await lookup(rows.map(r => r.title)), bare = await bareOf(rows);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), type: typeOf(r), time: r.time, hashtag: r.hashtag || '', view: bare(r), title: named(r.title, names), chose: r.chose || '', other: r.other || '', hidden: every && !!r.value && hiddenValue(r) || undefined, value: every ? shown(r) : '' }));
    } else if (k.shape === 'between') {
      const rows = await q(`SELECT l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.entity_creator AS creator, l.value, ${TIME}, o.id AS uid, o.handle, o.name, o.cover, (SELECT x.entity_creator FROM mench.active_entities x WHERE x.id = l.entity_out) AS made, i.handle AS above FROM ${k.from}${cut} ${ORDER}`, args);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), uid: Number(r.uid), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', other: r.above, ...valueOf(r) }));
    } else {                                                                         // up, down: the entities above this one, the entities under it
      // the time a follow began: a link written again to put it in order keeps the time of the first one. Asked of the lines of this page alone, once they are known: asked with them, the database looked it up for every link of the list before it took the first few
      const SINCE = `(SELECT c.time FROM mench.interactions c WHERE c.id = (SELECT min(f.id) FROM mench.interactions f WHERE f.entity_type = l.entity_type AND f.entity_in = l.entity_in AND f.entity_out = l.entity_out AND f.intent_in IS NULL AND f.intent_out IS NULL)) AS time`;
      const rows = await q(`SELECT l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.entity_creator AS creator, l.value, l.num, o.id AS uid, o.handle, o.name, o.cover, o.entity_creator AS maker, (SELECT x.entity_creator FROM mench.active_entities x WHERE x.id = l.entity_out) AS made FROM ${k.from}${cut} ${ORDER}`, args);
      const began = new Map(rows.length ? (await mench.links(q, { id: rows.map(r => r.id) }, `l.id, ${SINCE}`)).map(r => [String(r.id), r.time]) : []); for (const r of rows) r.time = began.get(String(r.id)) || null;
      const theirs = own || Number(u.creator) === mine, ours = r => theirs && Number(r.type) === pub.INCLUDE && (Number(r.uid) === mine || Number(r.maker) === mine);
      out.rows = page(rows, 'id').map(r => ({ id: String(r.id), uid: Number(r.uid), type: typeOf(r), time: r.time, handle: r.handle, name: r.name || '', cover: r.cover || '', num: Number(r.num) || undefined, ours: (!!mine && ours(r)) || undefined, ...valueOf(r) }));      // (num: its place, as the link holds it; ours: both ends are this reader's own, who takes the link out again as they put it there: apps/31912.js)
    }
    // a value that is one entity, by its number (what ties two listings: @123), is said by the handle that entity has today, as a reference in a text is
    const tied = ['up', 'down', 'between'].includes(k.shape) ? out.rows.filter(r => /^@\d+( |$)/.test(r.value || '')) : [];
    if (tied.length) { const names = await lookup(tied.map(r => r.value)); for (const r of tied) r.value = named(r.value, names); }
    if (['entities', 'up', 'down', 'between'].includes(k.shape)) {
      // what a connection brought in is listed by what it is called (a listing's title, a guest's name) for a reader who may read it
      const objs = out.rows.filter(r => IMPORTED.test(r.handle)).map(r => ({ id: r.uid, handle: r.handle })), uids = out.rows.map(r => r.uid);
      const [, cs, people, none] = await Promise.all([objs.length ? importedNames(objs, me, personal).catch(() => {}) : null, countsOf(uids, personal), realPeople(uids, mine), viewless('entity', uids)]);
      if (objs.length) { const t = new Map(objs.filter(o => o.title).map(o => [o.id, o.title])); out.rows = out.rows.map(r => t.has(r.uid) ? { ...r, name: t.get(r.uid) } : r); }
      // a real person the reader does not follow yet is offered to be followed right in the list
      out.rows = out.rows.map(r => ({ ...r, counts: cs.get(r.uid), human: people.human.has(r.uid) || undefined, followed: people.followed.has(r.uid) || undefined, view: none.has(r.uid) ? false : undefined }));      // (view: false, an app with nothing to open: it is pinned in no menu)
    }
    await said$();
    if (cut$ && !paging) out.found = foundAsk ? await foundAsk : out.types ? out.types.filter(t => !pick || t.id === pick).reduce((n, t) => n + t.count, 0) : null;      // (how many there are, of the type that is chosen; null where counting took too long)
    return out;
  }
  // Which of those values this reader may read where a list shows them. The same rule as search:
  //   - a member's email or phone: who may read private values, for every entity; anyone else, for themselves and the entities they made;
  //   - what a connection brought in (its fields, and the fields an operator added in the PMS): who may read private values, for every
  //     connection; anyone else, for the connections they read in the space they are in, and what they changed of it themselves;
  //   - a credential, a key, a draft, a vault entry, a connection's own state, what a member keeps on their Follow
  //     of an app: nobody at all. A secret is never shown again once it is sent.
  // Only for a member signed in on the site: an API key, a loop and an AI app read lists as before. Rows need entity_in, type,
  // creator (who wrote the link), entity_out and made (who made the entity it is about). Call privateFields() first.
  // (of what the connections they read brought in, how a guest is reached and what a stay came to only where they are told that: apps/3900176.js, valuesOf)
  const brought = me => portfolio.valuesOf(me).catch(() => ({ keepers: [], told: () => false, sql: () => '' }));
  async function valueOpener(me) {
    const onSite = !!me && !me.viaKey && !me.viaLoop, all = onSite && may(me, 'MayReadPrivateValues'), mine = onSite ? Number(me.id) : 0;
    if (!onSite) return () => false;
    const reads = all ? null : await brought(me), keepers = reads && new Set(reads.keepers.map(Number));
    return r => {
      if (!r || Number(r.type) === social.TYPE.follow) return false;
      const f = Number(r.entity_in);
      if (f === EMAIL || f === PHONE) return all || Number(r.entity_out) === mine || Number(r.made) === mine;
      if (privateValues.imported.has(f)) return all || Number(r.creator) === mine || (keepers.has(Number(r.creator)) && reads.told(f, r.creator, r.entity_out));
      return false;
    };
  }
  // The same rule as SQL, of the link `l`: which of the private values a search through a list may find for this reader. Call privateFields() first.
  async function valuesOpen(me) {
    if (!me || me.viaKey || me.viaLoop) return 'false';
    const all = may(me, 'MayReadPrivateValues'), mine = Number(me.id), reads = all ? null : await brought(me), keepers = reads ? [mine, ...reads.keepers.map(Number)] : [], among = list => `'{${[...list].map(Number).join(',')}}'::bigint[]`;
    return `(l.entity_type <> ${Number(social.TYPE.follow)} AND ((l.entity_in IN (${Number(EMAIL)}, ${Number(PHONE)})${all ? '' : ` AND (l.entity_out = ${mine} OR EXISTS (SELECT 1 FROM mench.active_entities own WHERE own.id = l.entity_out AND own.entity_creator = ${mine}))`}) OR (l.entity_in = ANY(${among(privateValues.imported)})${all ? '' : ` AND l.entity_creator = ANY(${among(keepers)})${reads.sql('l')}`})))`;
  }
  // Which of these entities are tied to one another, as [the one over it, the one under it], by the links their pages list to this reader and by no other: the rule above, for several at once. Link Map asks it
  async function tied(ids, me) {
    const personal = may(me, 'MayReadPrivateValues'), mine = me ? Number(me.id) : 0, reads = personal ? null : me ? [mine, ...(await portfolio.keepersOf(me).catch(() => []))].map(Number) : [], HIDE = await hiddenTypes(), shut = await listedPrivate(); await spaces.now();
    const READS = `'{${(reads || []).join(',')}}'::bigint[]`, KEPT = a => `(${a}.entity_creator <> ALL(${READS}) AND ${BROUGHT_IN(a)})`, types = (await sideTypes(LEGEND.followers)).filter(t => personal || !HIDE.has(t)); if (ids.length < 2 || !types.length) return [];
    const rows = await mench.links(q, { with: { u: 'entity_in' }, entity_in: ids, entity_out: ids, entity_type: types, alone: true, if: `l.entity_in <> ALL('{${[...shut].join(',')}}'::bigint[])${personal ? '' : ` AND NOT ${spaces.UNTOLD('l', mine)}`}${reads ? ` AND (l.entity_creator = ANY(${READS}) OR NOT (${KEPT('u')} OR EXISTS (SELECT 1 FROM mench.active_entities o WHERE o.id = l.entity_out AND ${KEPT('o')})))` : ''}` }, 'DISTINCT l.entity_in AS a, l.entity_out AS b');
    return rows.map(r => [Number(r.a), Number(r.b)]);
  }
  return { entity, tied, valueOpener };
};
