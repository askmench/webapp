'use strict';
/* The menus of the site, read from the ledger. What Mench is, in full: https://mench.com/about

   A menu (a bar, a row of tabs, the choices of a filter, the columns of a table, the states a thing can be in) is an entity,
   and what stands under it are its entries: the name of each is what it says, its cover the icon it wears, the first line of
   its description what it says when it is pointed at, and its place among the followers where it stands. Rename one, sort
   them, take one out or place another, and the menu follows. All of them stand under @Menus, in a group for each app.

   The code holds what it calls each choice, and nothing else of a menu: { the handle the menu was born with: { key: the
   handle that choice was born with } }. The page decides by the key and says the name (menuChoices, page/start.js). A
   choice with choices of its own is [its handle, { key: handle }]. `_` says what the page needs of a menu besides:
     names   its choices are also looked up one by one, to name a state or a kind (menuSay): one taken out of the list on the
             ledger leaves the menu, and what is still in that state keeps its name
     tips    the page says what each choice says of itself, so it is sent the page
     server  it is no menu of a page but a rule the server keeps (inside.js): the page is not sent it
   An app's own menus are in apps/<its id>.menus.js; what stands here belongs to several apps, or to none. */
const fs = require('fs'), path = require('path'), { UNDER } = require('./ledgerorder');
const low = h => String(h).toLowerCase(), N = Number;
const MENUS = Object.assign({
  EmojiGroups: { _: 'names', 'Smileys & Emotion': 'EmojiGroupsSmileysEmotion', 'People & Body': 'EmojiGroupsPeopleBody', 'Animals & Nature': 'EmojiGroupsAnimalsNature',
    'Food & Drink': 'EmojiGroupsFoodDrink', 'Travel & Places': 'EmojiGroupsTravelPlaces', Activities: 'EmojiGroupsActivities', Objects: 'EmojiGroupsObjects',
    Symbols: 'EmojiGroupsSymbols', Flags: 'EmojiGroupsFlags' },
  NotesInside: { _: 'server', page: ['NotesInsideOnItsPage', { open: 'NotesOpen', closed: 'NotesClosed' }], only: ['NotesInsideOnlyReply', { open: 'NotesOpen', closed: 'NotesClosed' }], else: ['NotesInsideElsewhere', { open: 'NotesOpen', closed: 'NotesClosed' }] },
  CoverKinds: { emoji: 'CoverKindsEmoji', icon: 'CoverKindsIcon', upload: 'FileUpload' },
  // Send to a List (tolist.js): how an intent is sent, how a sending stands, and why somebody is not sent it
  SendToListWays: { _: 'names', email: 'SendToListWaysByEmail', text: 'SendToListWaysByText' },
  SendToListStates: { _: 'names', going: 'SendToListStatesOnItsWay', done: 'SendToListStatesDone', stopped: 'SendToListStatesStopped', unsaid: 'SendToListStatesAmazonDoesNotSay', bounced: 'SendToListStatesTooManyBounced', failing: 'SendToListStatesRefused', noway: 'SendToListStatesNoWayOut', taken: 'SendToListStatesNoLongerYours' },
  NotReached: { _: 'names', had: 'NotReachedHaveItAlready', noaddress: 'NotReachedKeepNoAddress', nophone: 'NotReachedKeepNoPhone', nomail: 'NotReachedTakeNoMail', silent: 'NotReachedAnsweredStop', stopped: 'NotReachedStoppedThese', off: 'NotReachedTurnedOff', failed: 'NotReachedCouldNotBeSent' },
  MergeKeeps: { name: 'MergeKeepsName', handle: 'MergeKeepsHandle', cover: 'MergeKeepsPicture', bio: 'MergeKeepsDescription' },
  SortFollowersBy: { recent: 'SortFollowersByMostRecent', name: 'SortFollowersByName', handle: 'SortFollowersByHandle' },
  MassEditorAsks: { _: 'names tips', entity: 'MassEditorAsksHandle', text: 'MassEditorAsksText', find: 'MassEditorAsksFind', with: 'MassEditorAsksReplaceWith', cover: 'usercover' },
  SearchGuide: { _: 'tips', words: ['SearchGuideWords', { every: 'SearchGuideEveryWord', quotes: 'SearchGuideExactWords', minus: 'SearchGuideLeftOut' }],
    kinds: ['SearchGuideOneKindOnly', { at: 'SearchGuidePeopleAndSources', hash: 'SearchGuideNotes' }], inside: ['SearchGuideInsideAPartOf', { all: 'SearchGuideAllOfThem',
    any: 'SearchGuideAnyOfThem', none: 'SearchGuideNoneOfThem', notall: 'SearchGuideNotAllOfThem', intent: 'SearchGuideOneNote', intents: 'SearchGuideSeveralNotes' }] },
  FirstStepsList: { _: 'tips', people: 'FirstStepsListFollowThreePeople', tags: 'FirstStepsListFollowAHashtag', ai: 'FirstStepsListConnectAnAIModel',
    photo: 'FirstStepsListAddYourPhoto', intents: 'FirstStepsListWriteYourFirstNote' },
  AppStoreGroups: { _: 'tips', live: 'AppStoreGroupsLive', ready: 'AppStoreGroupsReadyToBuild', waiting: 'AppStoreGroupsWaiting', retire: 'AppStoreGroupsToRetire' },
  // the Left Menu window (page/leftmenueditor.js): whose menu it changes, who it is seen as, how it is shown, and the parts of its library beside the kinds of apps (@AppKinds)
  LeftMenuWhose: { _: 'names tips', own: 'LeftMenuWhoseMine', site: 'LeftMenuWhoseEveryone', space: 'LeftMenuWhoseASpace' },
  LeftMenuSeenAs: { it: 'LeftMenuSeenAsWhoItIsFor', visitor: 'LeftMenuSeenAsAVisitor', member: 'LeftMenuSeenAsAMember', space: 'LeftMenuSeenAsASpace', person: 'LeftMenuSeenAsAPerson' },
  LeftMenuViews: { open: 'LeftMenuViewsOpen', slim: 'LeftMenuViewsMinimized', phone: 'LeftMenuViewsOnAPhone' },
  LeftMenuLibrary: { _: 'names tips', all: 'LeftMenuLibraryAll', rest: 'LeftMenuLibraryMoreApps', widgets: 'LeftMenuLibraryWidgets', found: 'LeftMenuLibraryAppsByWhatTheyDo', people: 'LeftMenuLibraryPeopleSpacesAndNotes' },
  Months: { _: 'names', '1': 'MonthsJan', '2': 'MonthsFeb', '3': 'MonthsMar', '4': 'MonthsApr', '5': 'MonthsMay', '6': 'MonthsJun', '7': 'MonthsJul', '8': 'MonthsAug',
    '9': 'MonthsSep', '10': 'MonthsOct', '11': 'MonthsNov', '12': 'MonthsDec' },
  DaysOfTheWeek: { _: 'names', '0': 'DaysOfTheWeekSundays', '1': 'DaysOfTheWeekMondays', '2': 'DaysOfTheWeekTuesdays', '3': 'DaysOfTheWeekWednesdays',
    '4': 'DaysOfTheWeekThursdays', '5': 'DaysOfTheWeekFridays', '6': 'DaysOfTheWeekSaturdays' },
  DaysInShort: { _: 'names', '0': 'DaysInShortSun', '1': 'DaysInShortMon', '2': 'DaysInShortTue', '3': 'DaysInShortWed', '4': 'DaysInShortThu', '5': 'DaysInShortFri',
    '6': 'DaysInShortSat' }
}, ...fs.readdirSync(path.join(__dirname, 'apps')).filter(f => /^\d+\.menus\.js$/.test(f)).map(f => require('./apps/' + f)));
// The bar of the New window (page/writing.js) has several levels, and its entries do things by themselves: the code
// knows these by the handles they were born with, and whatever else somebody places in it is referenced when it is pressed.
const BARS = { NewNoteMenu: ['NewNoteAdd', 'NewNoteUpload', 'NewNoteToSource', 'NewNoteToNote', 'NewNoteEmoji', 'NewNoteGIF', 'NewNoteReply', 'NewNoteAIReplies', 'NewNoteWho', 'NewNoteAsAnswered', 'NewNotePublic', 'NewNoteForTeam', 'NewNoteJustMe'],
  // how the AI an intent asks is to answer it, in groups small enough to choose from on a phone. A command is one because it stands under @AICommands: here is only where the window shows it
  AICommandGroups: ['CommandsOfLength', 'CommandsOfStyle', 'CommandsOfThinking', 'CommandsOfCost', 'CommandsOfTools', 'CommandsOfSeveral', 'CommandsOfMore'] };
// lists the page reads its own way, so the reading stops at them: long ones, or ones that differ from one member to the next
const STOPS = ['PostType', 'AIApps', 'Mentions', 'Ideas', 'Workspaces', 'Batch', 'CodeSandbox', 'AIBudgetAnswer', 'AIMaxModels'];
const DEPTH = 3, WIDE = 60;                                  // how far under a menu the ledger is read, and how many entries of one list at the most

// { the list's handle, in lower case: { its choice's handle: its key } }, and every handle the menus name
const KEYS = {}, OWN = new Set(), NAMED = new Set();
const read = (menu, of, root = menu) => { const at = KEYS[low(menu)] = {}; NAMED.add(low(menu)); OWN.add(low(menu));
  for (const [key, v] of Object.entries(of)) { if (key === '_') continue; const [handle, more] = Array.isArray(v) ? v : [v, null]; at[low(handle)] = key; NAMED.add(low(handle)); if (more) read(handle, more, root); else if (low(handle).startsWith(low(root))) OWN.add(low(handle)); } };      // (made for the menu: born with its handle and more words after it)
for (const [menu, of] of Object.entries(MENUS)) read(menu, of);
for (const [menu, of] of Object.entries(BARS)) for (const h of [menu, ...of]) { NAMED.add(low(h)); OWN.add(low(h)); }
for (const h of STOPS) NAMED.add(low(h));
const ROOTS = [...Object.keys(BARS), ...Object.keys(MENUS)], flags = menu => String((MENUS[menu] || {})._ || '').split(' ');

/* The menus as the ledger holds them now: { the menu's handle as it was born, in lower case: node }.
     node = { k, key, id, handle, name, cover, about, kids }, and `off` where the menu is one of names: its choices that are
     not in it now
   `k` is the handle the entity was born with where the code knows it, whatever it is called today, and '' for one somebody
   placed there on the ledger. One question for all of them, and one more for the choices taken out.
     q         asks the database (or the memory)
     idsOf     born.idsOf: the id of an entity by the handle it was born with
     include   the type that places an entity under another */
async function tree(q, { idsOf, include }) {
  const ids = await idsOf(q, [...NAMED]), keyOf = new Map(Object.entries(ids).map(([h, id]) => [N(id), h])), idOf = h => N(ids[low(h)]) || 0, some = list => [...list].map(idOf).filter(Boolean);
  const roots = some(ROOTS), stops = [...new Set([...some(STOPS), ...some([...NAMED].filter(h => !OWN.has(h)))])], at = new Map(), out = {};
  // what stands under a menu or an entry of its own is read level by level. An entity the ledger held already and a menu holds
  // is a choice, and what stands under it is no part of the menu; what stands under one placed since is read one level further
  const rows = roots.length ? await q(`WITH RECURSIVE t(id, depth, pos, path, above, own, upown) AS (
      SELECT r.id, 0, 0::bigint, r.id::text, ''::text, true, true FROM unnest($1::bigint[]) AS r(id)
      UNION ALL
      SELECT k.id, t.depth + 1, k.pos, t.path || '.' || k.pos::text, t.path, k.id = ANY($4::bigint[]), t.own FROM t CROSS JOIN LATERAL (
        SELECT l.entity_out AS id, row_number() OVER (ORDER BY ${UNDER('l')}) AS pos FROM mench.links l
         WHERE l.entity_in = t.id AND l.type = $2 AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY pos LIMIT ${WIDE}) k
       WHERE t.depth < ${DEPTH} AND (t.own OR (t.upown AND NOT (t.id = ANY($3::bigint[])))))
    SELECT t.id, t.depth, t.pos, t.path, t.above, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about
      FROM t JOIN mench.entities u ON u.id = t.id ORDER BY t.depth, t.above, t.pos`, [roots, include, stops, some(OWN)]) : [];
  const node = (r, up) => { const k = keyOf.get(N(r.id)) || '', key = k && up && KEYS[up.k] ? KEYS[up.k][k] : undefined; return { k, ...(key === undefined ? {} : { key }), id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', kids: [] }; };
  for (const r of rows) { const up = at.get(r.above), n = node(r, up); at.set(r.path, n); if (up) up.kids.push(n); else out[n.k] = n; }
  const gone = [];
  for (const m of ROOTS) { const n = out[low(m)]; if (!n || !flags(m).includes('names')) continue; n.off = []; for (const h of Object.keys(KEYS[low(m)])) if (idOf(h) && !n.kids.some(x => x.k === h)) gone.push([n, idOf(h)]); }
  if (gone.length) { const is = new Map((await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.entities WHERE id = ANY($1::bigint[])`, [gone.map(x => x[1])])).map(r => [N(r.id), r])); for (const [n, id] of gone) if (is.has(id)) n.off.push(node(is.get(id), n)); }
  return out;
}

/* What the page is sent of them. A bar goes as it is. A menu goes in as few words as say it, since every page carries every
   menu: { h: its handle, n: its name, c: its icon, s: [entries], o: [the ones not in it now] }, an entry being [key, name] or
   [key, name, { c: an icon that is not the menu's, a: what it says of itself, where the page says it, h: the handle of an
   entity the menu holds but was not made for it, s: what stands under it }]. An entity somebody placed there has no key and is
   not sent: a press on it could mean nothing. `menuNode` (page/start.js) opens it again. */
function wire(trees) {
  const out = {}, plainly = /, a menu of the site\.$/;       // (a description that only says which menu the choice is of is not said)
  for (const m of ROOTS) {
    const n = trees[low(m)]; if (!n || flags(m).includes('server')) continue;
    if (BARS[m]) { out[low(m)] = n; continue; }
    const tips = flags(m).includes('tips');
    const entry = (e, cover) => { const more = {}, kids = e.kids.filter(k => k.key !== undefined);
      if (e.cover && e.cover !== cover) more.c = e.cover;
      if (tips && e.about && !plainly.test(e.about)) more.a = e.about;
      if (!OWN.has(e.k)) more.h = e.handle;
      if (kids.length) more.s = kids.map(k => entry(k, e.cover));
      return Object.keys(more).length ? [e.key, e.name, more] : [e.key, e.name]; };
    const s = n.kids.filter(e => e.key !== undefined).map(e => entry(e, n.cover)), o = (n.off || []).map(e => entry(e, n.cover));
    out[low(m)] = { h: n.handle, n: n.name, c: n.cover, s, ...(o.length ? { o } : {}) };
  }
  return out;
}

// The menus with no ledger to read them from (a test, a page drawn before the database answers): each name as its handle reads
const words = (h, menu) => { const own = low(h).startsWith(low(menu)) && h.length > menu.length ? h.slice(menu.length) : h; return own.replace(/([a-z0-9])([A-Z])/g, '$1 $2'); };
const plain = (menu, of, root = menu) => Object.entries(of).filter(([key]) => key !== '_').map(([key, v]) => { const [h, more] = Array.isArray(v) ? v : [v, null]; return { k: low(h), key, id: 0, handle: h, name: words(h, root), cover: '', about: '', kids: more ? plain(h, more, root) : [] }; });
const plains = () => ({ ...Object.fromEntries(Object.entries(MENUS).map(([menu, of]) => [low(menu), { k: low(menu), id: 0, handle: menu, name: words(menu, ''), cover: '', about: '', kids: plain(menu, of), ...(flags(menu).includes('names') ? { off: [] } : {}) }])) });

module.exports = { MENUS, BARS, ROOTS, KEYS, tree, wire, plains, own: h => OWN.has(low(h)), entries: () => [...OWN].filter(h => !ROOTS.some(r => low(r) === h)) };
