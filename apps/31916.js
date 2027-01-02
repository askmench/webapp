// The menu under an entity and under an intent: which lists its page shows, in which order, and who says so. What Mench is, in full: https://mench.com/about
'use strict';
/* Under every entity and every intent stands a row of lists, one for each kind of link it has. Each is an entity, with its own name, picture and
   description, and the page knows what to list for it (apps/5736774.js, apps/5736771.js):

     an entity    @Followings and @Followers, the links between two entities from both of their ends; @Views, @Mentions, @Ideas; and beside the
                  kinds of link the @Intents it wrote, the @Entities it made, and what it made others follow (@Follows)
     an intent    @PreviousIntents and @NextIntents, the links between two intents from both of their ends; @Views, @Mentions, @Follows; and its @Context

   What a menu can hold stands under @EntityMenuChoices and @IntentMenuChoices. The code knows those above. Any other entity placed there is a list that is said on Mench alone (`parts`), a part of
   one of them. What stands under it says what it lists:

     a type of link       only what is linked by it (@LocateEntity: what lies in a place), or by one of several
     what a link says     only what is linked by a link whose value names it, or one of several: a field of @Facts, or an entity of @WhatLinksSay (of these a reader is shown the links whose value is theirs to read)
     a list of intents    of an entity, the intents that stand on it for that entity: those on one of the lists of @WhatBelongsTogether, such as what is about it (apps/3904406.ties.js)
     anything else        only what stands under that (@Listings), or under one of several; and of intents only those that reference it (@todo)

   Its value there names the list it is a part of, where that is not plain: @Followings is what an entity stands under, by those types, and @Followers, what stands under it, is meant where nothing
   is said. Of intents @NextIntents is meant, and @PreviousIntents can be said. It shows no more than that list shows the same reader, is searched and added to as that one is, and may be put in the
   default menu, or in the menu of one page, as every other. So the homes of a city are a list of its page, and no line of code says so.

   What a menu holds is said in one of two places:

     the default          what stands under @EntityMenu, and under @IntentMenu, in its order. Whoever may take the key action @MayChangeMenus changes it, in the
                          Entity Editor of @Entities and of @Intents, where it shows as the field @DefaultMenu (`said`, apps/42145.js)
     one page's own       is said of that entity by the field @PageMenu: an Include from the field to it for each list, whose value names the list (@42279) and
                          whose number is its place. An intent stands on @PageMenu once for each list, for that list, by a List Intent with its place. Whoever
                          made or runs the entity or the intent chooses it: Customize Menu, in the three dots of its page

   The App Menu of a site is kept and changed the same way, as a third kind, `phone`: which apps its phone app holds, in their order, the first of them the one it opens on. It is said of the
   site by the field @AppMenu, and what it can hold stands under @PhoneApps, and beside that every app whose page is said on Mench (apps/7938657.js), which a phone shows with no code of its own. There is no default: a site that says nothing has no phone app.
   A company on a site that is there for many of them (Talk To Genie) has one too, said of its space: whoever works there has that menu in the phone app of the site. Where it says none, they have the one of the site. Whoever runs the site changes it, in Website Settings
   (`saidOfPhone`), and a phone reads it with everything else it holds (apps/3901682.phone.js). Where its one link names @LeftMenu in place of an app, the phone app has the menu of its website
   (`same`): the apps of the site's left menu, in its order, without those a phone cannot show yet. Whoever changes that one has changed both.

   One page's own is the whole of its menu. Taken back, or chosen just as the default is, the page has the default again, whatever that becomes.

   It says what a page shows, and closes nothing: a list that is left out still opens at its address, for whoever may read it, and a program reads it as before. One with
   nothing in it is not shown. A page opens on the first that holds something; until the default was saved here once, what says which comes first are the two older lists
   @EntityLoadingOrder and @IntentLoadingOrder. Where the default holds, an entity under which something stands opens on what it holds, and not on @Followings (apps/5736774.js).

     offers(kind)                what a menu of this kind ('entity', 'intent' or 'phone') can hold
     of(kind, id)                what the page of this one holds: { entries, own, same: it is the menu of its website }
     holds(kind, id)             what one of them lists on such a page, in a few words; '' where that is said on Mench alone
     parts(kind)                 those: [{ id, of: the list it is a part of, types, says, open, among, lists }], by their numbers. Where it names no type it shows every one of that list. `says`: what its links have to say,
                                 `open` those of these anybody may read, `lists` the lists its intents stand on, and `among` what else stands under it
     mayOf(kind, me, row)        may this member say what the page of this one holds? `row` is { id, creator }
     state(site, me, kind, name) what the window opens with (apps/31916.page.js): one page's, by its handle or its hashtag, or the default where no name is given
     save(site, me, kind, name, { entries: [ids in their order] }, { same: true } or { reset: true })
     said(me, u)                 what the Entity Editor says of the default, for the entities that stand for all of them; null for any other
     saidOfPhone(me, u)          what it says of the App Menu of a site; null for an entity that is none */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), { may, needs } = require('../rights');
const listOrder = require('../listorder');
const Sx = require('../say');
const ID = require('../ids'), { INCLUDE, GRANT, LISTED_INTENT } = ID;
const { onList, saysOf } = require('../listed');
const N = Number, FIELD = 'PageMenu', DEFAULTS = 'MayChangeMenus';
// `same`: what is named in place of an entry, where the menu is another one's (`website`). `first`: the older list that said which entry opens first. `all` and `app`: the two entities that stand for every one of them, @Entities with its app @Profile, and @Intents with @Intent
const KINDS = { entity: { menu: ID.ENTITY_MENU, first: ID.ENTITY_ORDER, choices: 'EntityMenuChoices', all: ID.ENTITY, app: 'Profile' }, intent: { menu: ID.INTENT_MENU, first: ID.INTENT_ORDER, choices: 'IntentMenuChoices', all: ID.INTENT, app: 'Post' }, phone: { field: 'AppMenu', choices: 'PhoneApps', same: 'LeftMenu' } };
// the list that one said on Mench is a part of, where its value names none: by the kind of link it shows, or by nothing but what it lists (`_`)
const PART_OF = { entity: { _: ID.FOLLOWERS, mentions: ID.MENTIONS, views: ID.VIEWS, ideas: ID.IDEAS }, intent: { _: 'nextintents', mentions: ID.MENTIONS, views: ID.VIEWS, follows: ID.FOLLOWS } };
// what each list holds, as the window says it, by the number of its entity or the handle that was born with
const HOLDS = {
  entity: { [ID.FOLLOWINGS]: Sx.late(() => Sx('SayWhatItStandsUnderAndWhomItFollows8ez7', "What it stands under, and whom it follows")), [ID.FOLLOWERS]: Sx.late(() => Sx('SayWhatStandsUnderItAndWhoFollowsIt9sin', "What stands under it, and who follows it")), [ID.VIEWS]: Sx.late(() => Sx('SayWhatItDidOnIntentsOpenedLikedSavedAnsweredAS87ns', "What it did on {intents}: opened, liked, saved, answered {a step} of {a form}")),
    [ID.MENTIONS]: Sx.late(() => Sx('SayTheIntentsThatReferenceIt', "The {intents} that reference it")), [ID.IDEAS]: Sx.late(() => Sx('SayTheLinksItMadeBetweenTwoIntents', "The {links} it made between two {intents}")), [ID.INTENT]: Sx.late(() => Sx('SayTheIntentsItWrote', "The {intents} it wrote")), [ID.ENTITY]: Sx.late(() => Sx('SayTheEntitiesItMade', "The {entities} it made")),
    [ID.FOLLOWS]: Sx.late(() => Sx('SayTheLinksItMadeBetweenTwoOtherEntities', "The {links} it made between two other {entities}")) },
  intent: { previousintents: Sx.late(() => Sx('SayWhatComesBeforeItTheOneItAnswersAndTheIntent32cs', "What comes before it: the one it answers, and the {intents} that lead to it")), nextintents: Sx.late(() => Sx('SayWhatComesAfterItTheIntentsThatAnswerItAndTho43lc', "What comes after it: the {intents} that answer it, and those it leads to")),
    [ID.VIEWS]: Sx.late(() => Sx('SayWhatMembersDidOnItOpenedLikedSavedAnsweredAS46c3', "What {members} did on it: opened, liked, saved, answered {a step} of {a form}")), [ID.MENTIONS]: Sx.late(() => Sx('SayTheEntitiesItReferences', "The {entities} it references")), [ID.FOLLOWS]: Sx.late(() => Sx('SayWhoFollowsItsHashtag', "Who follows its {hashtag}")), context: Sx.late(() => Sx('SayWhatAnAIModelIsToldOfIt6yb4', "What {an AI model} is told of it")) }
};

/* pages { entity, intent, phone }: (site, me, name) → what its page can list for this reader: { id, name, tabs, customizes }, or null, { locked } or { moved }. owns(me, u): who changes an entity besides
   whoever may change any. under(id): what stands under an entity, in its order. said(me): the apps whose page is said on Mench, and of these, where somebody is named, the ones they may open. website(id): the apps of a site's left menu, in its order: [{ id, name }]. Say, Refuse: publish.js */
module.exports = ({ q, pool, under, pages, owns, types, website = async () => [], said: pagesSaid = async () => [], Say, Refuse, moved = () => {}, log = () => {} }) => {
  const field = async kind => N(await born.idOf(q, KINDS[kind].field || FIELD).catch(() => 0)) || 0, byDefault = async kind => (KINDS[kind].menu ? under(KINDS[kind].menu) : []);
  const offers = async (kind, me) => { const id = await born.idOf(q, KINDS[kind].choices).catch(() => 0), all = id ? await under(id) : []; return kind === 'phone' && id ? [...all, ...(await pagesSaid(me)).filter(a => !all.some(e => e.id === a.id))] : all; };
  const twin = async kind => (KINDS[kind].same ? N(await born.idOf(q, KINDS[kind].same).catch(() => 0)) || 0 : 0);
  const base = async kind => { const can = new Set((await offers(kind)).map(e => e.id)); return (await byDefault(kind)).filter(e => can.has(e.id)); };
  /** what was chosen for one page, in its order: [{ link, entry, num }] */
  async function chosen(run, kind, id) {
    const at = await field(kind); if (!at) return [];
    const rows = await mench.links(run, kind === 'intent' ? { intent_in: id, if: onList('l', at) } : { entity_out: id, if: saysOf('l', at) }, `l.id, l.num, ${kind === 'intent' ? 'l.entity_in' : 'l.value'} AS entry`, listOrder.UNDER('l'));
    return rows.map(r => ({ link: N(r.id), num: N(r.num), entry: N(String(r.entry || '').replace(/^@/, '')) || 0 }));
  }
  async function of(kind, id) {
    const had = await chosen(q, kind, id); if (!had.length) return { entries: await byDefault(kind), own: false };
    const can = new Map((await offers(kind)).map(e => [e.id, e])), like = await twin(kind), same = (!!like && had.some(x => x.entry === like)) || undefined, entries = [...new Set(same ? (await website(id)).map(a => a.id) : had.map(x => x.entry))].filter(e => can.has(e)).map(e => can.get(e));
    return entries.length ? { entries, own: true, same } : { entries: await byDefault(kind), own: false, same };
  }
  async function mayOf(kind, me, row) {
    if (!me || me.viaKey || me.viaLoop) return false;
    if (kind === 'entity') return N(row.id) === N(me.id) || may(me, 'MayChangeEntities') || !!(await owns(me, row));
    return N(row.creator) === N(me.id) || may(me, 'MayChangeIntents') || (await mench.links(q, { intent_in: row.id, entity_type: GRANT, entity_in: me.id, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0;      // (its writer, whoever may change any, and whom it names as its administrator)
  }

  async function parts(kind) {
    const all = await offers(kind), known = await Promise.all(all.map(e => holds(kind, e.id))), news = all.filter((e, i) => !known[i]); if (!news.length) return [];
    const { byId } = await types(q), at = await born.idsOf(q, ['NextIntents', 'Facts', 'WhatLinksSay', 'WhatBelongsTogether']), [facts, said, tied] = await Promise.all([at.facts, at.whatlinkssay, at.whatbelongstogether].map(async id => new Set(id ? (await under(N(id))).map(x => x.id) : []))), its = new Set(all.filter((e, i) => known[i]).map(e => e.id)), out = [];
    for (const e of news) {
      const says = await under(e.id), named = N((/^@(\d+)$/.exec(e.value || '') || [])[1]), linked = says.filter(x => byId.has(x.id)).map(x => byId.get(x.id)); if (!says.length && !its.has(named)) continue;      // (one that says nothing is no list)
      const rest = says.map(x => x.id).filter(id => !byId.has(id)), lists = rest.filter(id => tied.has(id)), spoken = rest.filter(id => facts.has(id) || said.has(id));
      const of = its.has(named) ? named : lists.length ? PART_OF[kind].mentions : PART_OF[kind][linked.length ? linked[0].kind : '_'] || PART_OF[kind]._;
      out.push({ id: e.id, of: N(of === 'nextintents' ? at.nextintents : of), types: linked.map(t => t.id), says: spoken, open: spoken.filter(id => facts.has(id)), lists, among: rest.filter(id => !spoken.includes(id) && !lists.includes(id)) });
    }
    return out;
  }

  /** the page a name leads to, for whoever may say what it holds */
  async function page(site, me, kind, name) {
    if (!me || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    let r = await pages[kind](site, me, name); if (r && r.moved) r = await pages[kind](site, me, r.moved);
    if (!r || !r.id) return null;
    if (!r.customizes) throw new Refuse(kind === 'phone' ? Sx('SayOnlyWhoeverRunsSaysWhatItsAppHolds2dxb', "Only whoever runs {} says what its app holds", r.name) : kind === 'entity' ? Sx('SayOnlyWhoeverMadeOrRunsSaysWhatItsPageShows68dj', "Only whoever made or runs {} says what its page shows", r.name) : Sx('SayOnlyWhoeverWroteOrRunsSaysWhatItsPageShows8a2v', "Only whoever wrote or runs {} says what its page shows", r.name));
    return r;
  }
  /** what the list `id` holds on a page of this kind; '' where nothing is said of it here */
  async function holds(kind, id) { const at = await born.idsOf(q, ['Context', 'PreviousIntents', 'NextIntents']), birth = Object.keys(at).find(h => N(at[h]) === N(id)); return String((HOLDS[kind] || {})[id] || (HOLDS[kind] || {})[birth] || ''); }
  // the rows of the window: what is in the menu, in its order, and then what it could hold besides
  const rows = async (kind, all, on, counts) => { const says = new Map(await Promise.all(all.map(async e => [e.id, await holds(kind, e.id) || e.about]))), at = new Map(all.map(e => [e.id, e])), said = (e, is) => ({ id: e.id, name: e.name, cover: e.cover, about: says.get(e.id), on: is, count: counts ? counts.get(e.id) : undefined }), in$ = on.filter(id => at.has(id));
    return [...in$.map(id => said(at.get(id), true)), ...all.filter(e => !in$.includes(e.id)).map(e => said(e, false))]; };
  async function state(site, me, kind, name) {
    if (!Object.hasOwn(KINDS, kind)) return undefined;
    const all = await offers(kind, me); if (!all.length || !(await field(kind))) throw new Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
    if (!name && !KINDS[kind].menu) return null;
    if (!name) { needs(me, DEFAULTS); return { ok: true, kind, name: '', own: false, entries: await rows(kind, all, (await base(kind)).map(e => e.id), null) }; }
    const r = await page(site, me, kind, name); if (!r) return null;
    const can = new Set((r.tabs || all).map(t => t.id)), now = await of(kind, r.id), web = await twin(kind) ? (r.company ? [] : await website(r.id)) : null;      // (what the page cannot list for whoever looks is not offered)
    return { ok: true, kind, name: r.name, own: now.own, ...(web ? { same: !!now.same, website: web.filter(a => can.has(a.id)).map(a => a.id), lacks: web.filter(a => !can.has(a.id)).map(a => a.name) } : {}), entries: await rows(kind, all.filter(e => can.has(e.id)), now.entries.map(e => e.id), r.tabs ? new Map(r.tabs.map(t => [t.id, t.count])) : null) };
  }

  // Writes a list of entries as links: each at its place, the ones that say so already left as they are, and what is not in it taken back
  async function lay(run, site, me, had, want, link) {
    const kept = new Set();
    for (const [i, e] of want.entries()) { const old = had.find(h => h.entry === e && !kept.has(h.link)); if (old) kept.add(old.link);
      if (!old || old.num !== i + 1) { const [type, says] = link(e, i + 1, old); await mench.write(run, site.id, me.id, type, { ...says, replaces: old && old.link }); } }
    const gone = had.filter(h => !kept.has(h.link)).map(h => h.link); if (gone.length) await mench.takeBack(run, site.id, me.id, gone);
  }
  async function save(site, me, kind, name, body = {}) {
    if (!Object.hasOwn(KINDS, kind)) return undefined;
    const K = KINDS[kind], can = new Set((await offers(kind)).map(e => e.id)), like = body.same === true ? await twin(kind) : 0, want = body.reset === true ? [] : like ? [like] : [...new Set((Array.isArray(body.entries) ? body.entries : []).map(N))];
    const there = () => { if (!want.length) throw new Say(kind === 'phone' ? Sx('SayLeaveAtLeastOneAppInTheMenu', "Leave at least one app in the menu") : Sx('SayLeaveAtLeastOneListInTheMenu', "Leave at least one list in the menu")); if (!like && want.some(e => !can.has(e))) throw new Say(kind === 'phone' ? Sx('SayOneOfTheseAppsIsNotThereAnyMoreOpenTheWindow8py5', "One of these apps is not there any more. Open the window again") : Sx('SayOneOfTheseListsIsNotThereAnyMoreOpenTheWindo3l08', "One of these lists is not there any more. Open the window again")); };
    if (!name && !K.menu) return null;
    if (!name) {
      needs(me, DEFAULTS); there();
      await together(pool, async run => {
        const had = (await mench.links(run, { entity_in: K.menu, entity_out: [...can], entity_type: INCLUDE, alone: true }, 'l.id, l.num, l.value, l.entity_out AS entry', listOrder.UNDER('l'))).map(r => ({ link: N(r.id), num: N(r.num), entry: N(r.entry), value: r.value }));
        await lay(run, site, me, had, want, (e, num, old) => [INCLUDE, { entity_in: K.menu, entity_out: e, num, value: old && old.value }]);
        const first = (await mench.links(run, { entity_in: K.first, entity_type: INCLUDE, alone: true }, 'l.id')).map(r => N(r.id)); if (first.length) await mench.takeBack(run, site.id, me.id, first);      // (the menu says it from now on)
      });
      moved(); log('[menus] member ' + me.id + ' changed the default menu of every ' + kind); return { ok: true, own: false };
    }
    const r = await page(site, me, kind, name); if (!r) return null;
    const at = await field(kind); if (!at) throw new Say(Sx('SayThatIsNotSetUpOnThisMenchYet2m05', "That is not set up on this {Mench} yet"));
    if (body.reset !== true) there(); if (like && !(await website(r.id)).some(a => can.has(a.id))) throw new Say(Sx('SayTheLeftMenuOfHoldsNoAppAPhoneCanShowYet1lv6', "The {left menu} of {} holds no {app} a phone can show yet", r.name));
    const list = String(want) === String((await base(kind)).map(e => e.id)) ? [] : want;      // chosen as the default is, it is the default's
    await together(pool, async run => lay(run, site, me, await chosen(run, kind, r.id), list, (e, num) => kind === 'intent' ? [LISTED_INTENT, { entity_in: e, entity_out: at, intent_in: r.id, num }] : [INCLUDE, { entity_in: at, entity_out: r.id, num, value: '@' + e }]));
    moved(); log('[menus] member ' + me.id + (like ? ' gave phone app of site ' + r.id + ' the menu of its website' : list.length ? ' chose what the ' + (kind === 'phone' ? 'phone app of site ' + r.id + ' holds' : 'page of ' + kind + ' ' + r.id + ' shows') : ' took back the menu of ' + kind + ' ' + r.id)); return { ok: true, own: list.length > 0 };
  }

  async function said(me, u) {
    const at = await born.idsOf(q, Object.values(KINDS).map(k => k.app).filter(Boolean)), kind = Object.keys(KINDS).find(k => KINDS[k].menu && [KINDS[k].all, N(at[KINDS[k].app.toLowerCase()])].includes(N(u.id))); if (!kind) return null;
    return { may: may(me, DEFAULTS), on: true, page: kind, names: (await base(kind)).map(e => e.name) };
  }
  async function saidOfPhone(me, u) {
    const r = await field('phone') ? await pages.phone(null, me, u.handle) : null; if (!r) return null;
    const { entries } = await of('phone', r.id); return { may: !!r.customizes, on: entries.length > 0, page: 'phone', of: u.handle, names: entries.map(e => e.name) };
  }
  return { offers, of, mayOf, holds, parts, state, save, said, saidOfPhone };
};
/** SQL that is true of what stands under one of these entities, or of an intent that references one of them. `what`: [@ or #, the number of what is listed, as SQL] */
module.exports.among = ([sign, id], ids) => { const list = `'{${ids.map(N).join(',')}}'::bigint[]`;
  return sign === '#' ? `EXISTS (SELECT 1 FROM mench.active_links am WHERE am.intent_in = ${id} AND am.entity_in = ANY(${list}) AND am.entity_out IS NULL AND am.intent_out IS NULL)`
    : `EXISTS (SELECT 1 FROM mench.active_links am WHERE am.entity_out = ${id} AND am.entity_in = ANY(${list}) AND am.entity_type = ${INCLUDE} AND am.intent_in IS NULL AND am.intent_out IS NULL)`; };
/** SQL that is true of a link `l` whose value names one of these. `open`: those anybody may read; of the others only what `reads` allows, SQL that is true of a link whose value this reader may read */
module.exports.saying = (says, open, reads) => { const names = ids => `coalesce(l.value ~ '(^|\\s)@(${ids.map(N).join('|')})(?![0-9])', false)`, kept = says.filter(id => !open.includes(id));
  return '(' + [...(open.length ? [names(open)] : []), ...(kept.length ? [`(${names(kept)} AND ${reads})`] : [])].join(' OR ') + ')'; };
/** The lists of a page that are said on Mench, added to the ones it knows (`known`, by their numbers): each is one of those, narrowed. `shut`: the entities whose links say what is private, and which narrow no
    list; `reads`: as `saying` has it, for the lists whose links say something (`says`); `stands`: (lists) → what is known of the intents that stand on them for this one, where a page lists such */
module.exports.narrowed = (known, parts, { shut = new Set(), reads = 'false', stands = null } = {}) => {
  for (const p of parts) {
    if ((p.lists || []).length) { if (stands && known[p.of] && !known[p.id]) known[p.id] = { ...known[p.of], types: undefined, ...stands(p.lists), of: p.of }; continue; }
    const k = known[p.of], among = p.among.filter(id => !shut.has(id)), says = p.says.filter(id => !shut.has(id)); if (!k || known[p.id] || k.shape === 'context' || (p.among.length && !(among.length && k.what)) || (p.says.length && !(says.length && k.says))) continue;
    known[p.id] = { ...k, of: p.of, types: k.types && (async () => (await k.types()).filter(t => !p.types.length || p.types.includes(t))), from: k.from + (says.length ? ' AND ' + module.exports.saying(says, p.open, reads) : '') + (among.length ? ' AND ' + module.exports.among(k.what, among) : '') };
  }
  return known;
};
