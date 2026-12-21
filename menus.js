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
/* A menu of one level: a row of tabs, the choices of a filter, the orders a list can stand in.
     M(handle, name, cover, description, [entries])
   An entry is [key, name, description]: a user this file writes, born with the menu's handle and the entry's own words
   after it (@ReservationsOrderByCheckIn), wearing the menu's icon. Or [key, '@Handle']: a user the ledger already holds,
   by the handle it was born with, placed there. `key` is what the code calls the choice (the value a filter sends, the
   name of a tab): the page reads it with the entry (menuChoices, page/start.js) and decides by it, so it never reads a
   handle or a name to know what to do. A user somebody places under the menu on the ledger has no key, and is left out
   where a press on it could mean nothing. */
const pascal = words => String(words).replace(/['\u2019]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
const M = (handle, name, cover, bio, entries) => ({ handle, name, cover, bio, kids: entries.map(([key, said, about]) => String(said).startsWith('@') ? { at: said.slice(1), key }
  : { handle: (handle + pascal(said)).slice(0, 55), name: said, cover, bio: about || '', kids: [], key }) });
// Where every menu stands, so that all of them are found in one place: @Menus, under @Legend beside @Interface. Each
// tree and each menu of one level is placed under it, in the order of this file.
const HOME = { handle: 'Menus', name: 'Menus', cover: 'far fa-list-tree', under: [['Legend', null]],
  bio: 'Every menu of the site that is a tree of sources: its bars, its tabs, the choices of its filters and the orders its lists stand in. A menu says the names of the sources placed under it, in the order of its followers. Rename one, sort them, take one out or place another, and the menu follows.' };
const TREES = [
  // The bar of the New Note window (page/writing.js): the plus, Reply, and who reads the note. Every name below is what
  // the bar said on 21 December 2026, word for word, so nothing changes on screen the day the ledger takes them over.
  { under: [['NewIdea', 1]], root: T('NewNoteMenu', 'New Note Menu', 'far fa-bars-staggered',
    'The bar of the New Note window: what is added to a note, the replies it asks for, and who can read it. Its entries stand in the order of its followers, and each opens the entries placed under it.', [
      T('NewNoteAdd', 'Add to your post', 'far fa-plus', 'What can be added to a note: an upload, a link to a source or to another note, an emoji.', [
        T('NewNoteUpload', 'Upload', 'far fa-cloud-plus fa-sharp', 'A photo or a video from this device, kept as a file and shown where the note references it.'),
        T('NewNoteToSource', 'To a user', 'far fa-at', 'A link from the note to a source. It opens the kinds of link there are, each with the mark that writes it.', ['Mentions']),
        T('NewNoteToNote', 'To a post', 'far fa-hashtag', 'A link from the note to another note. It opens the kinds of link there are, each with the mark that writes it.', ['Ideas']),
        T('NewNoteEmoji', 'Emoji', 'far fa-face-smile', 'An emoji, put where the caret is.'),
      ]),
      T('NewNoteReply', 'Reply', 'far fa-reply', 'The replies a note asks for: from people, through one of the forms, and from AI.', [
        'PostType',                                           // the list of forms, which the ledger names Human Replies
        T('NewNoteAIReplies', 'AI Replies', 'far fa-message-bot fa-sharp', 'The AI that can be asked to answer a note, each with its versions.', ['AIApps']),
      ]),
      T('NewNoteWho', 'Who can read this post', 'far fa-eye', 'Who can read a note: everyone, its writer alone, or the members of one of the writer\'s teams.', [
        T('NewNotePublic', 'Public', 'far fa-globe', 'Everyone can read it'),
        T('NewNoteJustMe', 'Just me', 'far fa-lock', 'Only you can read it'),
        'Workspaces',                                         // the Teams app: the teams of whoever writes the note
      ]),
    ]) },

  // ---- menus of one level, each a row of tabs, the choices of a filter or the orders of a list (21 December 2026) ----
  // Every name is what the page said that day, word for word. The key is what the page's code calls the choice.
  { root: M('ReservationsOrder', 'Order', 'far fa-arrow-down-wide-short', 'The orders the bookings of Reservations can be listed in.', [
    ['', 'Coming up first', 'The stays that begin soonest stand first.'],
    ['in', 'By check-in', 'The bookings stand in the order of the day each stay begins.'],
    ['booked', 'Newest booked first', 'The bookings made most recently stand first.'],
    ['price', 'Highest price first', 'The bookings that cost the most stand first.']]) },
  { root: M('ReservationsQuick', 'Reservations quick views', 'far fa-calendar-day', 'The quick views above the bookings of Reservations: one press narrows them to a day.', [
    ['in-today', 'Today\'s check-ins', 'The stays that begin today.'],
    ['in-tomorrow', 'Tomorrow\'s check-ins', 'The stays that begin tomorrow.'],
    ['out-today', 'Today\'s check-outs', 'The stays that end today.'],
    ['staying', 'Staying today', 'The guests who are staying today.'],
    ['all', 'All dates', 'Every booking, whatever its dates.']]) },
  { root: M('RatingsTabs', 'Ratings tabs', 'far fa-star', 'The tabs of the ratings guests left: what each one shows of them.', [
    ['ratings', 'Ratings', 'Every rating, the latest first.'],
    ['listings', '@Listings'],
    ['patterns', 'Patterns', 'What the ratings find lacking again and again, with the tasks suggested for it.'],
    ['connections', '@PMSConnections'],
    ['channels', 'Channels', 'The ratings by the channel they came through.']]) },
  { root: M('PayrollTabs', 'Payroll tabs', 'far fa-money-check-dollar', 'The tabs of Payroll: whose payroll is shown, and what it is made of.', [
    ['mine', 'My payroll', 'What you are paid for each period: your hours, your tasks and your reimbursements.'],
    ['payroll', 'Team payroll', 'What every member of the team is paid for each period.'],
    ['team', 'Team members', 'The members of the team, each with their rate and what they are paid besides it.'],
    ['tasks', 'Tasks', 'The tasks the payroll counts.']]) },
  { root: M('GenieAITabs', 'Genie AI tabs', 'far fa-wand-magic-sparkles', 'The tabs of Genie AI.', [
    ['chat', 'Chat', 'Ask Genie AI about your properties and your guests.'],
    ['waiting', 'Waiting for you', 'The answers Genie AI wrote for guests and set aside for you to read before they are sent.'],
    ['how', 'How it works', 'How Genie AI answers a guest, and what it reads to do so.']]) },
  { root: M('ChannelsOrder', 'Order', 'far fa-arrow-down-wide-short', 'The orders the listings of Channels can stand in.', [
    ['', 'By name', 'The listings stand by their names.'],
    ['few', 'Fewest live channels first', 'The listings that are live on the fewest channels stand first.'],
    ['many', 'Most live channels first', 'The listings that are live on the most channels stand first.'],
    ['need', 'Most needing attention first', 'The listings with the most channels that need attention stand first.']]) },
  // (each group of the App Store says the first line of its description under its name, as the page said it that day)
  { root: M('AppStoreGroups', 'App Store groups', 'far fa-layer-group', 'The groups the apps of the App Store stand in, by how far each one is.', [
    ['live', 'Live', 'Working here now.'],
    ['ready', 'Ready to build', 'They read what the ledger already holds.'],
    ['waiting', 'Waiting', 'Each one names the piece it waits for.'],
    ['retire', 'To retire', 'Replaced by how this platform works.']]) },
  { root: M('LicensesTabs', 'Licenses tabs', 'far fa-id-card', 'The tabs of Licenses: by listing, or by who holds the license.', [
    ['listings', '@Listings'],
    ['holders', 'License holders', 'Everyone who holds a license, each with the listings it covers.']]) },
  { root: M('LicensesShow', 'Licenses filters', 'far fa-filter', 'What the listings of Licenses can be narrowed to, by how each one\'s license stands.', [
    ['', 'Every listing', 'Every listing, whatever its license.'],
    ['none', 'No license', 'The listings that need a license and have none.'],
    ['soon', 'Expires soon', 'The listings whose license expires soon.'],
    ['expired', 'Expired', 'The listings whose license has expired.'],
    ['unseen', 'Not shown live', 'The listings whose license is not shown on a channel where they are live.'],
    ['exempt', 'License exempt', 'The listings that need no license.'],
    ['unread', 'Not read', 'The listings whose license could not be read.'],
    ['required', 'License Required', 'The listings that need a license.'],
    ['set', 'License Set', 'The listings that have a license.']]) },
  { root: M('SortFollowersBy', 'Put them all in one order', 'far fa-arrow-down-a-z', 'The orders the followers of a source can all be put in at once, in the window that sorts them.', [
    ['recent', 'Most recent', 'The ones placed most recently stand first.'],
    ['name', 'Name', 'By their names, from A to Z.'],
    ['handle', 'Handle', 'By their handles, from A to Z.']]) },
];
// Lists the page reads its own way, so the tree stops at them: a list of the ledger that is long, or that differs from
// one member to the next (their own teams). Each a handle as it was born. A user of the ledger that is a choice of a menu
// of one level (@Listings among the tabs of the ratings) is one too: what stands under it is no part of the menu.
const STOPS = ['PostType', 'AIApps', 'Mentions', 'Ideas', 'Workspaces'];
const DEPTH = 3, WIDE = 60;                                  // how far under a root the ledger is read, and how many entries of one list at the most

const low = h => String(h).toLowerCase();
// an entry that is a user the ledger already holds: 'Handle' or 12345, or { at: 'Handle', key } where the code has a name for the choice
const held = k => typeof k === 'string' || typeof k === 'number' ? k : k && k.at !== undefined ? k.at : null;
const mine = k => !!k && typeof k === 'object' && k.at === undefined;      // a user this file writes
const walk = (node, fn, up = null, at = 1) => { fn(node, up, at); (node.kids || []).forEach((k, i) => { if (mine(k)) walk(k, fn, node, i + 1); }); };
// every user the trees write, and every placement they make of a user the ledger already holds
function treeSpec() {
  const users = [{ handle: HOME.handle, name: HOME.name, cover: HOME.cover, bio: HOME.bio, under: HOME.under }], place = [];
  TREES.forEach((t, i) => {
    walk(t.root, (n, up, at) => {
      users.push({ handle: n.handle, name: n.name, cover: n.cover, bio: n.bio, under: up ? [[up.handle, at]] : [...(t.under || []), [HOME.handle, i + 1]] });
      n.kids.forEach((k, j) => { if (!mine(k)) place.push([n.handle, held(k), j + 1, null]); });
    });
    place.push([HOME.handle, t.root.handle, i + 1, null]);  // (a tree the ledger held before @Menus was there is placed under it too)
  });
  return { users, place };
}
const spec = () => { const t = treeSpec(); return { users: t.users, place: [...MENUS.flatMap(([app, items]) => items.map((h, i) => [app, h, i + 1, null])), ...t.place] }; };
// the handles a tree names: its own users, and the users of the ledger it places under them
// every list the read stops at, by the handle it was born with in lower case
const stops = () => { const out = new Set(STOPS.map(low)); for (const t of TREES) walk(t.root, n => { for (const k of n.kids) if (k && typeof k === 'object' && k.at !== undefined && typeof k.at === 'string') out.add(low(k.at)); }); return [...out]; };
const named = () => { const out = new Set(STOPS.map(low)); for (const t of TREES) walk(t.root, n => { out.add(low(n.handle)); for (const k of n.kids) if (typeof held(k) === 'string') out.add(low(held(k))); }); return [...out]; };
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
     node = { k, id, handle, name, cover, about, kids }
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
  for (const t of TREES) {
    const key = low(t.root.handle), id = Number(ids[key]) || 0, on = id ? at.get(String(id)) : null;
    if (on && on.kids.length) { out[key] = on; continue; }
    if (!known) { known = new Map(); const there = Object.entries(ids).filter(([, v]) => Number(v) > 0);
      for (const r of there.length ? await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [there.map(([, v]) => Number(v))]) : []) known.set(keyOf.get(Number(r.id)), r); }
    out[key] = plain(t.root, known);
  }
  return out;
}

// every tree as this file has it: what the page is given where the ledger cannot be read
const plains = () => Object.fromEntries(TREES.map(t => [low(t.root.handle), plain(t.root)]));

module.exports = { MENUS, TREES, STOPS, HOME, spec, treeSpec, named, stops, tree, plain, plains, KEYS };
