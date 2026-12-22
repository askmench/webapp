'use strict';
// Menus on the ledger (Shervin, 13 December 2026, 6:30 pm and 7:33 pm): "all menus and navigation across any app are
// reflected on-chain, and the followers of that app and the user ... You should always be making these edits on-chain
// and not directly to an app logic file."
//
// Each menu an app draws from users the ledger already holds: [the app's user, [its entries, in the order they start
// in]], each a handle as it was born. They are placed under the app's user once, as @Shervin, numbered 1, 2, 3...: the
// Followers tab of that user shows them, and sorting them there sorts the menu, since the page draws them in the
// followers' order (the page's code inOrder, from the legend's `under`) with their own names and icons. A placement the
// ledger ever held is not made again, so what is changed on the ledger since stands.
const MENUS = [
  // People: the kinds of person, the chips under its search
  ['People', ['Guests', 'TeamUsers', 'HomeOwners', 'Vendors', 'PhoneBook']],
];

/* ---------- menus of several levels: a tree on the ledger ----------
   Shervin, 21 December 2026, 11:06 am: "All the main menus, or any type of menu which represents a form of a decision
   tree, should be mapped on Mench ... first create that tree structure ... where we have all the sources created. The
   title of the very top source would end up becoming a reply, and that would follow the other two sources, which are
   human reply or AI reply. They each have their subsequent sources ... that would give us a platform that has very
   little code or any titles written inside of it. Rather, all of that is stored on-chain, and there's only code that
   reads the chain ... an administrator would want to change any kind of title or button ... They should be able to
   search that on-chain ... and be able to control it with the chain (for example, reprioritize or reorder a list)."

   A tree is a user (its root) and the users placed under it, and under those, level by level. Each entry of a menu is
   one user: its name is what the entry says, its cover the icon it wears, the first line of its description what it
   says when the pointer rests on it, and its place among its parent's followers where it stands. The page draws a
   menu from the tree as the ledger holds it now (tree(), below, which the server keeps with the rest of what it
   remembers of the ledger's names and lists), and nothing of it is typed in the page:

     rename a user          the entry says the new name
     sort the followers     the entries stand in the new order
     unlink one             it leaves the menu
     place another user     it joins the menu: pressed, it is referenced in the note (and one that has users under it
                            opens them one level further)

   What the code keeps is what an entry does, for the entries it knows by the handle they were born with (an upload opens
   the file chooser, Public takes the limits out of the note).

   T(handle, name, cover, description, [what stands under it]) is a user this file writes, once, as @Shervin, with what
   stands under it in that order. A string or a number in that list is a user the ledger already holds, by the handle it
   was born with or by its id: it is placed there, once. A placement the ledger ever held is not made again, and a user
   it ever held is not written again, so every change made on the ledger since stands. */
const T = (handle, name, cover, bio, kids = []) => ({ handle, name, cover, bio, kids });
/* A menu of one level: a row of tabs, the choices of a filter, the orders a list can stand in, the columns of a table, the
   names of the states a thing can be in.
     M(handle, name, cover, description, [entries], { kind, names, tips })
   An entry is [key, name, description, { cover, kids, step }]: a user this file writes, born with the menu's handle and the
   entry's own words after it (@ReservationsOrderByCheckIn), wearing the menu's icon unless it has a `cover` of its own. Or
   [key, '@Handle']: a user the ledger already holds, by the handle it was born with, placed there. `key` is what the code
   calls the choice (the value a filter sends, the name of a tab): the page reads it with the entry (menuChoices,
   page/start.js) and decides by it, so it never reads a handle or a name to know what to do. A user somebody places under
   the menu on the ledger has no key, and is left out where a press on it could mean nothing.
     kids    entries under the entry, a level further, each with a key of its own
     step    the entry is a step told in a sentence: its handle takes this number, not the sentence's words
     kind    what the entries are, for the description of one that has none: tabs, filters, choices, columns, facts, states,
             names, actions, steps
     names   its entries are also looked up one by one, to name a state or a kind (menuSay): one taken out of the list on the
             ledger leaves the menu, and what is still in that state keeps its name
     tips    the page says each entry's description too (its first line), so it is sent the page */
const pascal = words => String(words).replace(/['\u2019]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
const KIND = { tabs: 'A tab of', filters: 'A filter of', columns: 'A column of', facts: 'A line of', states: 'A state in', names: 'A name in', actions: 'An entry of', steps: 'A step of' };
const M = (handle, name, cover, bio, entries, { kind = 'choices', names = false, tips = false } = {}) => {
  const taken = new Set([low(handle)]);
  const born = (said, key, more) => { const own = (handle + (more.step ? 'Step' + more.step : pascal(said))).slice(0, 55); let h = own; for (let n = 0; taken.has(low(h)); n++) h = own.slice(0, 40) + (n ? n + 1 : pascal(key) || 'Other'); taken.add(low(h)); return h; };
  const node = ([key, said, about = '', more = {}]) => String(said).startsWith('@') ? { at: String(said).slice(1), key }
    : { handle: born(said, key, more), name: said, cover: more.cover || cover, bio: about || (KIND[kind] || 'A choice of') + ' “' + name + '”, a menu of the site.', plainly: !about, kids: (more.kids || []).map(node), key };
  return { handle, name, cover, bio, kids: entries.map(node), flat: true, names, tips };
};
const low = h => String(h).toLowerCase();
// Where every menu stands, so that all of them are found in one place: @Menus, under @Legend beside @Interface. Under it
// stands one group for each app (@ReservationsMenus), and under the group the app's menus, in the order of these files.
// A group is for finding them: the page never draws it.
const HOME = { handle: 'Menus', name: 'Menus', cover: 'far fa-list-tree', under: [['Legend', null]],
  bio: 'Every menu of the site that is a tree of sources: its bars, its tabs, the choices of its filters and the orders its lists stand in. A menu says the names of the sources placed under it, in the order of its followers. Rename one, sort them, take one out or place another, and the menu follows.' };
// An app's own menus are in its own file, apps/<the app's id>.menus.js. What stands here belongs to several apps or to none.
// A string or a number among them is a menu the ledger held before this file did: it is placed in its group, and what it
// holds is read by whoever draws it.
const own = id => require('./apps/' + id + '.menus')(M);
const GROUPS = [
  ['Notes', [
  // The bar of the New Note window (page/writing.js): the plus, Reply, and who reads the note. Every name below is what
  // the bar said on 21 December 2026, word for word, but four that said post or user and say note or source since the next
  // day (Shervin, 22 December 2026: "Yes"; RENAMES, below).
  { ...T('NewNoteMenu', 'New Note Menu', 'far fa-bars-staggered',
    'The bar of the New Note window: what is added to a note, the replies it asks for, and who can read it. Its entries stand in the order of its followers, and each opens the entries placed under it.', [
      T('NewNoteAdd', 'Add to your note', 'far fa-plus', 'What can be added to a note: an upload, a link to a source or to another note, an emoji.', [
        T('NewNoteUpload', 'Upload', 'far fa-cloud-plus fa-sharp', 'A photo or a video from this device, kept as a file and shown where the note references it.'),
        T('NewNoteToSource', 'To a source', 'far fa-at', 'A link from the note to a source. It opens the kinds of link there are, each with the mark that writes it.', ['Mentions']),
        T('NewNoteToNote', 'To a note', 'far fa-hashtag', 'A link from the note to another note. It opens the kinds of link there are, each with the mark that writes it.', ['Ideas']),
        T('NewNoteEmoji', 'Emoji', 'far fa-face-smile', 'An emoji, put where the caret is.'),
      ]),
      T('NewNoteReply', 'Ask', 'far fa-reply', 'The replies a note asks for: from people, through one of the forms, and from AI.', [
        'PostType',                                           // the list of forms, which the ledger names Human Replies
        T('NewNoteAIReplies', 'AI Replies', 'far fa-message-bot fa-sharp', 'The AI that can be asked to answer a note, each with its versions.', ['AIApps']),
      ]),
      T('NewNoteWho', 'Who can read this note', 'far fa-eye', 'Who can read a note: everyone, its writer alone, or the members of one of the writer\'s teams.', [
        T('NewNoteAsAnswered', 'Same as the note', 'far fa-reply', 'Whoever can read the note it answers can read your reply'),      // in a reply to a limited note alone (readers.js)
        T('NewNotePublic', 'Public', 'far fa-globe', 'Everyone can read it'),
        T('NewNoteForTeam', 'Public, for a team', 'far fa-people-group', 'Everyone can read it, and it belongs to one of your teams'),      // Shervin, 22 December 2026, 1:27 pm: "a team's note, but public"
        T('NewNoteJustMe', 'Just me', 'far fa-lock', 'Only you can read it'),
        'Workspaces',                                         // the Teams app: the teams of whoever writes the note
      ]),
    ]), under: [['NewIdea', 1]] },
  // How the AI a note asks is to answer it: the AI commands (commands.js), in groups small enough to choose from on a phone
  // (Shervin, 22 December 2026, 1:27 pm: "How someone who has never seen them finds the right one in New Note"). A command
  // is one because it stands under @AICommands; here is only where the window shows it. One that stands in no group is shown in the last
  T('AICommandGroups', 'How it answers', 'far fa-sliders', 'What a note can ask of the AI it names, beside an answer. The New Note window shows these groups under the AI as soon as a note names one.', [
    T('CommandsOfLength', 'Length', 'far fa-ruler-horizontal', 'How long the answer is.', ['AnswerLengthShort', 'AnswerLengthLong']),
    T('CommandsOfStyle', 'Style', 'far fa-pen-nib', 'How the answer is written.', ['StepByStep', 'ExplainSimply', 'ProsAndCons', 'DevilsAdvocate', 'AskMeFirst']),
    T('CommandsOfThinking', 'Thinking', 'far fa-brain', 'How hard the AI thinks before it answers.', ['QuickAnswer', 'DeepThinking']),
    T('CommandsOfCost', 'Cost', 'far fa-coins', 'What the answer may cost, and how many AIs give one.', ['AIBudgetAnswer', 'AIMaxModels', 'Batch']),
    T('CommandsOfTools', 'Tools', 'far fa-toolbox', 'What the AI may use, and what it makes.', ['WebSearch', 'CodeSandbox', 'MakePicture', 'MakeVideo', 'VideoLength']),
    T('CommandsOfSeveral', 'Several AIs', 'far fa-people-group', 'How several AIs work on one note.', ['AIRanking', 'AITeam', 'AIWorkflow', 'AIReview', 'AIConsensus']),
    T('CommandsOfMore', 'More', 'far fa-ellipsis', 'Every command that stands in no other group.', ['OffTheRecord', 'EmailAnswer']),
  ]),
    M('EmojiGroups', 'Groups of emoji', 'far fa-face-smile',
      'The groups of the emoji list, as Unicode names them, each with the icon that stands for it.', [
      ['Smileys & Emotion', 'Smileys & Emotion', '', { cover: 'far fa-face-smile' }], ['People & Body', 'People & Body', '', { cover: 'far fa-hand' }],
      ['Animals & Nature', 'Animals & Nature', '', { cover: 'far fa-paw' }], ['Food & Drink', 'Food & Drink', '', { cover: 'far fa-burger' }],
      ['Travel & Places', 'Travel & Places', '', { cover: 'far fa-plane' }], ['Activities', 'Activities', '', { cover: 'far fa-futbol' }],
      ['Objects', 'Objects', '', { cover: 'far fa-lightbulb' }], ['Symbols', 'Symbols', '', { cover: 'far fa-heart' }],
      ['Flags', 'Flags', '', { cover: 'far fa-flag' }]], { kind: 'names', names: true })]],
  ['Sources', [
    M('CoverKinds', 'Kinds of cover', 'far fa-image-portrait',
      'What the cover of a source can be chosen from.', [['emoji', '😀 Emoji'], ['icon', '🦄 Icon'], ['upload', '@FileUpload']], { kind: 'choices' }),
    M('MergeKeeps', 'What the merged source keeps', 'far fa-code-merge',
      'The details chosen between when two sources are merged, where they differ.', [
      ['name', 'Name'], ['handle', 'Handle'], ['cover', 'Picture'], ['bio', 'Description']]),
    M('SortFollowersBy', 'Put them all in one order', 'far fa-arrow-down-a-z',
      'The orders the followers of a source can all be put in at once, in the window that sorts them.', [
      ['recent', 'Most recent', 'The ones placed most recently stand first.'],
      ['name', 'Name', 'By their names, from A to Z.'],
      ['handle', 'Handle', 'By their handles, from A to Z.']]),
    M('MassEditorAsks', 'What the Mass editor asks for', 'far fa-square-check',
      'What a change to many sources or notes at once asks for. The first line of each one\'s description stands in its box.', [
      ['user', 'Handle', '@handle of the source'],
      ['text', 'Text', 'The text to add'],
      ['find', 'Find', 'The text to look for'],
      ['with', 'Replace with', 'What to put in its place'],
      ['cover', '@usercover']], { kind: 'facts', names: true, tips: true }),
    M('SearchGuide', 'How to search', 'far fa-magnifying-glass',
      'The guide under the search box, in parts, each with its examples. The first line of an example\'s description says what it finds.', [
      ['words', 'Words', '', { kids: [
        ['every', 'Every word', 'Every word must be there, in any order.'],
        ['quotes', 'Exact words', 'In quotes: these exact words, side by side.'],
        ['minus', 'Left out', 'A minus leaves out whatever holds that word. It works on quotes too: <code>-"two words"</code>.']] }],
      ['kinds', 'One kind only', '', { kids: [
        ['at', 'People and sources', 'Starts with @: people and sources only.'],
        ['hash', 'Notes', 'Starts with #: notes only.']] }],
      ['inside', 'Inside a part of {}', 'A note is limited to some readers with a mark in front of a name. The same marks narrow a search to what belongs to that name.', { kids: [
        ['all', 'All of them', 'Only what belongs to this source: the people under it, and the notes that reference it or that they wrote. Name several and all must hold.'],
        ['any', 'Any of them', 'What belongs to any of them.'],
        ['none', 'None of them', 'Leave out what belongs to it.'],
        ['notall', 'Not all of them', 'Leave out only what belongs to all of them.'],
        ['post', 'One note', 'Only the notes joined to this note: the ones it leads to, and the ones that reply to it or reference it.'],
        ['posts', 'Several notes', 'With {}, {} and {} a note narrows a search as a source does: any, none, not all.']] }]], { kind: 'steps', tips: true })]],
  ['First steps', [
    M('FirstStepsList', 'The first steps', 'far fa-shoe-prints',
      'What a new member is shown to do first. The first line of each one\'s description is said under it.', [
      ['people', 'Follow three people', '{} followed so far. Their notes come into your Following.'],
      ['tags', 'Follow a hashtag', 'A #hashtag is one note. Follow it and every note that references it comes into your Following.'],
      ['ai', 'Connect an AI model', 'Follow one and add your own key. It then answers the notes where you reference it, in public, on your key.'],
      ['photo', 'Add your photo', 'A real photo gets you followed far more often than an icon.'],
      ['posts', 'Write your first note', 'Say who you are or what you are working on. Reference @handles and #hashtags as you write.']], { kind: 'steps', tips: true })]],
  ['Listings', own(3900242)], ['People', own(5699101)], ['Reservations', own(3900264)], ['Reviews', own(3900252)], ['Channels', own(5709957)],
  ['Messages', own(3541686)], ['Tasks', own(3897375)], ['Calendar', ['CalendarViews', 'CalendarShow', 'CalendarSettings', 'CalendarKinds']], ['Teams', own(5734145)],
  ['Payroll', own(7687070)], ['Task Mapper', own(7691979)], ['Licenses', own(7676676)], ['Genie Billing', own(5733853)], ['Genie AI', own(7704294)],
  ['All Models', own(3895802)], ['AI Settings', own(3895805)], ['Context', own(7694814)], ['Connectors', own(3900164)], ['Credentials', own(5840354)],
  ['My Data', own(7663199)], ['Forms', own(6016312)], ['Agreements', own(7660434)], ['Share Results', own(7694844)], ['Duplicate Contacts', own(7704966)],
  ['About', own(3895523)], ['History', own(3445693)], ['Mench for Chrome', own(7722704)], ['Domains', own(7763693)], ['Background View', own(6172865)], ['Loops', ['LoopViewKinds']],
  ['Apps', [
    M('AppStoreGroups', 'App Store groups', 'far fa-layer-group',
      'The groups the apps of the App Store stand in, by how far each one is.', [
      ['live', 'Live', 'Working here now.'],
      ['ready', 'Ready to build', 'They read what the ledger already holds.'],
      ['waiting', 'Waiting', 'Each one names the piece it waits for.'],
      ['retire', 'To retire', 'Replaced by how this platform works.']], { tips: true })]],
  ['Sites', [
    M('SiteMenuParts', 'Parts of a site\'s menu', 'far fa-bars',
      'The groups a site\'s Default Left Menu is set in.', [
      ['apps', 'In the menu'], ['appsadd', 'Apps to add'], ['widgets', 'Widgets shown'], ['widgetsadd', 'Widgets to add']], { kind: 'names', names: true }),
    'LeftMenu', 'LeftMenuWidgets', 14980]],                    // (14980 is @Dropdowns: the menus on a source, a note and a link, which manage.js reads)
  ['Dates', [
    M('Months', 'Months', 'far fa-calendar',
      'The twelve months, as a short date says them.', [
      ['1', 'Jan'], ['2', 'Feb'], ['3', 'Mar'], ['4', 'Apr'], ['5', 'May'], ['6', 'Jun'], ['7', 'Jul'], ['8', 'Aug'], ['9', 'Sep'], ['10', 'Oct'],
      ['11', 'Nov'], ['12', 'Dec']], { kind: 'names', names: true }),
    M('DaysOfTheWeek', 'Days of the week', 'far fa-calendar-week',
      'The days of the week, as something that comes back every week says them.', [
      ['0', 'Sundays'], ['1', 'Mondays'], ['2', 'Tuesdays'], ['3', 'Wednesdays'], ['4', 'Thursdays'], ['5', 'Fridays'], ['6', 'Saturdays']], { kind: 'names', names: true }),
    M('DaysInShort', 'Days in short', 'far fa-calendar-week',
      'The days of the week in three letters.', [
      ['0', 'Sun'], ['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat']], { kind: 'names', names: true })]],
].map(([app, menus]) => ({ handle: pascal(app) + 'Menus', name: app + ' menus', cover: 'far fa-list-tree', menus,
  bio: 'Every menu, filter, column and name that ' + app + ' shows as a list of sources. Each says the names of the sources under it, in the order of its followers.' }));
const TREES = GROUPS.flatMap(g => g.menus.filter(m => typeof m === 'object').map(root => ({ root, group: g.handle, under: root.under || [] })));
// The eleven menus of 21 December stood under @Menus themselves; each stands in its app's group since the next day, when
// there were more than a hundred. registry.move takes the first link back once the second is there.
const MOVES = ['NewNoteMenu', 'ReservationsOrder', 'ReservationsQuick', 'RatingsTabs', 'PayrollTabs', 'GenieAITabs', 'ChannelsOrder', 'AppStoreGroups', 'LicensesTabs', 'LicensesShow', 'SortFollowersBy']
  .map(h => [HOME.handle, TREES.find(t => t.root.handle === h).group, [h], 'Shervin']);
// Four entries of the New Note bar said post and user. Shervin, 22 December 2026, 1:07 am, of the four names proposed to him
// the day before: "Yes". [the user, its name before, its name now, who asked] (registry.rename)
const RENAMES = [['NewNoteAdd', 'Add to your post', 'Add to your note', 'Shervin'], ['NewNoteToSource', 'To a user', 'To a source', 'Shervin'], ['NewNoteToNote', 'To a post', 'To a note', 'Shervin'],
  ['NewNoteWho', 'Who can read this post', 'Who can read this note', 'Shervin'],
  // Shervin, 22 December 2026, 1:27 pm, of the word proposed to him on 18 December, since Reply also means answering a note
  ['NewNoteReply', 'Reply', 'Ask', 'Shervin']];
// Lists the page reads its own way, so the tree stops at them: a list of the ledger that is long, or that differs from
// one member to the next (their own teams). Each a handle as it was born. A user of the ledger that is a choice of a menu
// of one level (@Listings among the tabs of the ratings) is one too: what stands under it is no part of the menu.
const STOPS = ['PostType', 'AIApps', 'Mentions', 'Ideas', 'Workspaces', 'Batch', 'CodeSandbox', 'AIBudgetAnswer', 'AIMaxModels'];
const DEPTH = 3, WIDE = 60;                                  // how far under a root the ledger is read, and how many entries of one list at the most

// an entry that is a user the ledger already holds: 'Handle' or 12345, or { at: 'Handle', key } where the code has a name for the choice
const held = k => typeof k === 'string' || typeof k === 'number' ? k : k && k.at !== undefined ? k.at : null;
const mine = k => !!k && typeof k === 'object' && k.at === undefined;      // a user this file writes
const walk = (node, fn, up = null, at = 1) => { fn(node, up, at); (node.kids || []).forEach((k, i) => { if (mine(k)) walk(k, fn, node, i + 1); }); };
// every user the trees write, and every placement they make of a user the ledger already holds
function treeSpec() {
  const users = [{ handle: HOME.handle, name: HOME.name, cover: HOME.cover, bio: HOME.bio, under: HOME.under }], place = [];
  GROUPS.forEach((g, i) => {
    users.push({ handle: g.handle, name: g.name, cover: g.cover, bio: g.bio, under: [[HOME.handle, i + 1]] });
    g.menus.forEach((m, at) => { if (typeof m !== 'object') place.push([g.handle, m, at + 1, null]); });
  });
  for (const t of TREES) {
    const g = GROUPS.find(x => x.handle === t.group), spot = g.menus.indexOf(t.root) + 1;
    walk(t.root, (n, up, at) => {
      users.push({ handle: n.handle, name: n.name, cover: n.cover, bio: n.bio, under: up ? [[up.handle, at]] : [...t.under, [t.group, spot]] });
      n.kids.forEach((k, j) => { if (!mine(k)) place.push([n.handle, held(k), j + 1, null]); });
    });
    place.push([t.group, t.root.handle, spot, null]);        // (a menu the ledger held before its group was there is placed in it too)
  }
  return { users, place };
}
const spec = () => { const t = treeSpec(); return { users: t.users, place: [...MENUS.flatMap(([app, items]) => items.map((h, i) => [app, h, i + 1, null])), ...t.place] }; };
// every list the read stops at, by the handle it was born with in lower case
const stops = () => { const out = new Set(STOPS.map(low)); for (const t of TREES) walk(t.root, n => { for (const k of n.kids) if (k && typeof k === 'object' && k.at !== undefined && typeof k.at === 'string') out.add(low(k.at)); }); return [...out]; };
// the handles a tree names: its own users, and the users of the ledger it places under them
const named = () => { const out = new Set(STOPS.map(low)); for (const t of TREES) walk(t.root, n => { out.add(low(n.handle)); for (const k of n.kids) if (typeof held(k) === 'string') out.add(low(held(k))); }); return [...out]; };
// the entries the trees write, without the menus themselves: what a search leaves out for whoever only looks for a source
const entries = () => { const out = []; for (const t of TREES) walk(t.root, (n, up) => { if (up) out.push(n.handle); }); return out; };
// what the code calls an entry of a menu: { the menu's handle as it was born, in lower case: { the entry's: its key } }
const KEYS = () => { const out = {}; for (const t of TREES) walk(t.root, n => { for (const k of n.kids) if (k && typeof k === 'object' && k.key !== undefined) (out[low(n.handle)] || (out[low(n.handle)] = {}))[low(mine(k) ? k.handle : k.at)] = k.key; }); return out; };

// A tree as this file has it, for a ledger that does not hold it yet (the minutes of a start before the registry has
// written it, or where it could not write): the same shape the ledger answers in, so the page draws it the same way.
// `held` is what the ledger says of the users it already holds, by the handle each was born with in lower case: a list
// the tree places (the forms, the AI) is named as the ledger names it even then.
const plain = (n, known = new Map()) => {
  if (mine(n)) return { k: low(n.handle), ...(n.key !== undefined ? { key: n.key } : {}), id: 0, handle: n.handle, name: n.name, cover: n.cover, about: String(n.bio || '').split('\n')[0], kids: n.kids.map(k => plain(k, known)) };
  const at = held(n), u = typeof at === 'string' ? known.get(low(at)) : null;
  return { k: typeof at === 'string' ? low(at) : '', ...(n && typeof n === 'object' && n.key !== undefined ? { key: n.key } : {}), id: u ? Number(u.id) : typeof at === 'number' ? at : 0, handle: u ? u.handle : typeof at === 'string' ? at : '',
    name: u ? u.name || u.handle : '', cover: u ? u.cover || '' : '', about: u ? u.about || '' : '', kids: [] };
};

/* The trees as the ledger holds them now: { <the root's handle as it was born, in lower case>: node }.
     node = { k, id, handle, name, cover, about, kids }, and `off` where the menu is one of names: its entries that are not
     in it now, so what is still in that state is named
   `k` is the handle the user was born with, in lower case, where this file names it (so the code knows what the entry
   does whatever it is called today), and '' for a user somebody placed there on the ledger. One read for all of them.
     q         asks the database
     idsOf     born.idsOf: the id of a user by the handle it was born with
     include   the id of the type that places a user under another (Include)
     order     ledgerorder.UNDER: the order of a list on the ledger */
async function tree(q, { idsOf, include, order }) {
  const out = {};
  if (!TREES.length) return out;
  const ids = await idsOf(q, named()), keyOf = new Map(Object.entries(ids).map(([h, id]) => [Number(id), h]));
  const roots = TREES.map(t => Number(ids[low(t.root.handle)]) || 0).filter(Boolean), stopIds = stops().map(h => Number(ids[h]) || 0).filter(Boolean);
  const own = []; for (const t of TREES) walk(t.root, n => { const id = Number(ids[low(n.handle)]) || 0; if (id) own.push(id); });      // the users this file wrote
  // What stands under a user this file wrote is read level by level. A user of the ledger placed among them is an entry,
  // and what stands under it is read one level further (so one somebody placed since can open its own), unless it is a
  // list the read stops at; nothing is read under those again.
  const rows = roots.length ? await q(`WITH RECURSIVE t(id, depth, pos, path, above, own, upown) AS (
      SELECT r.id, 0, 0::bigint, r.id::text, ''::text, true, true FROM unnest($1::bigint[]) AS r(id)
      UNION ALL
      SELECT k.id, t.depth + 1, k.pos, t.path || '.' || k.pos::text, t.path, k.id = ANY($4::bigint[]), t.own FROM t CROSS JOIN LATERAL (
        SELECT l.user_out AS id, row_number() OVER (ORDER BY ${order('l')}) AS pos FROM mench.links l
         WHERE l.user_in = t.id AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY pos LIMIT ${WIDE}) k
       WHERE t.depth < ${DEPTH} AND (t.own OR (t.upown AND NOT (t.id = ANY($3::bigint[])))))
    SELECT t.id, t.depth, t.pos, t.path, t.above, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about
      FROM t JOIN mench.users u ON u.id = t.id ORDER BY t.depth, t.above, t.pos`, [roots, include, stopIds, own]) : [];
  const at = new Map(), keys = KEYS();                       // a place in a tree (the path to it) → its node
  for (const r of rows) {
    const n = { k: keyOf.get(Number(r.id)) || '', id: Number(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', kids: [] };
    at.set(r.path, n);
    const up = at.get(r.above); if (!up) continue;
    const key = n.k && up.k && keys[up.k] ? keys[up.k][n.k] : undefined; if (key !== undefined) n.key = key;      // what the code calls it, in the menu it was born in
    up.kids.push(n);
  }
  let known = null;                                          // what the ledger says of the users a tree places, read only where a tree is not on the ledger yet
  const off = [];
  for (const t of TREES) {
    const key = low(t.root.handle), id = Number(ids[key]) || 0, on = id ? at.get(String(id)) : null;
    if (on && on.kids.length) {
      out[key] = on;
      if (t.root.names) { on.off = []; for (const k of t.root.kids) { const h = low(mine(k) ? k.handle : k.at); if (!on.kids.some(x => x.k === h)) off.push([on, k, Number(ids[h]) || 0]); } }
      continue;
    }
    if (!known) { known = new Map(); const there = Object.entries(ids).filter(([, v]) => Number(v) > 0);
      for (const r of there.length ? await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [there.map(([, v]) => Number(v))]) : []) known.set(keyOf.get(Number(r.id)), r); }
    out[key] = plain(t.root, known);
  }
  if (off.length) {
    const is = new Map(), look = off.map(x => x[2]).filter(Boolean);
    for (const r of look.length ? await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [look]) : []) is.set(Number(r.id), r);
    for (const [on, k, id] of off) { const p = plain(k), r = is.get(id); on.off.push(r ? { ...p, id, handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', kids: [] } : { ...p, kids: [] }); }
  }
  return out;
}

/* What the page is sent of them. A bar (T) goes as it is. A menu of one level goes in as few words as say it, since every
   page carries every menu: { h: its handle, n: its name, c: its icon, s: [entries], o: [the ones not in it now] }, an entry
   being [key, name] or [key, name, { c: an icon that is not the menu's, a: its description where the page says it, h: the
   handle of a user the menu holds but did not write, s: what stands under it }]. A user somebody placed there has no key
   and is not sent: the page has nothing to do with it. `menuNode` (page/start.js) opens it again. */
function wire(trees) {
  const out = {};
  for (const t of TREES) {
    const key = low(t.root.handle), n = trees[key]; if (!n) continue;
    if (!t.root.flat) { out[key] = n; continue; }
    const wrote = new Set(), auto = new Map(); walk(t.root, x => { wrote.add(low(x.handle)); if (x.plainly) auto.set(low(x.handle), x.bio); });      // (a description this file only put together from the menu's name is not said)
    const entry = (e, cover) => { const more = {};
      if (e.cover && e.cover !== cover) more.c = e.cover;
      if (t.root.tips && e.about && e.about !== auto.get(e.k)) more.a = e.about;
      if (!wrote.has(e.k) && e.handle) more.h = e.handle;
      if (e.kids && e.kids.some(k => k.key !== undefined)) more.s = e.kids.filter(k => k.key !== undefined).map(k => entry(k, e.cover));
      return Object.keys(more).length ? [e.key, e.name, more] : [e.key, e.name]; };
    const o = (n.off || []).map(e => entry(e, n.cover));
    out[key] = { h: n.handle, n: n.name, c: n.cover, s: n.kids.filter(k => k.key !== undefined).map(e => entry(e, n.cover)), ...(o.length ? { o } : {}) };
  }
  return out;
}

// every tree as this file has it: what the page is given where the ledger cannot be read
const plains = () => Object.fromEntries(TREES.map(t => [low(t.root.handle), plain(t.root)]));

module.exports = { M, MENUS, GROUPS, TREES, STOPS, HOME, MOVES, RENAMES, spec, treeSpec, named, stops, tree, wire, plain, plains, entries, KEYS };
