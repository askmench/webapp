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
];
// Lists the page reads its own way, so the tree stops at them: a list of the ledger that is long, or that differs from
// one member to the next (their own teams). Each a handle as it was born.
const STOPS = ['PostType', 'AIApps', 'Mentions', 'Ideas', 'Workspaces'];
const DEPTH = 3, WIDE = 60;                                  // how far under a root the ledger is read, and how many entries of one list at the most

const low = h => String(h).toLowerCase();
const walk = (node, fn, up = null, at = 1) => { fn(node, up, at); (node.kids || []).forEach((k, i) => { if (k && typeof k === 'object') walk(k, fn, node, i + 1); }); };
// every user the trees write, and every placement they make of a user the ledger already holds
function treeSpec() {
  const users = [], place = [];
  for (const t of TREES) walk(t.root, (n, up, at) => {
    users.push({ handle: n.handle, name: n.name, cover: n.cover, bio: n.bio, under: up ? [[up.handle, at]] : (t.under || []) });
    n.kids.forEach((k, i) => { if (typeof k !== 'object') place.push([n.handle, k, i + 1, null]); });
  });
  return { users, place };
}
const spec = () => { const t = treeSpec(); return { users: t.users, place: [...MENUS.flatMap(([app, items]) => items.map((h, i) => [app, h, i + 1, null])), ...t.place] }; };
// the handles a tree names: its own users, and the users of the ledger it places under them
const named = () => { const out = new Set(STOPS.map(low)); for (const t of TREES) walk(t.root, n => { out.add(low(n.handle)); for (const k of n.kids) if (typeof k === 'string') out.add(low(k)); }); return [...out]; };

// A tree as this file has it, for a ledger that does not hold it yet (the minutes of a start before the registry has
// written it, or where it could not write): the same shape the ledger answers in, so the page draws it the same way.
// `held` is what the ledger says of the users it already holds, by the handle each was born with in lower case: a list
// the tree places (the forms, the AI) is named as the ledger names it even then.
const plain = (n, held = new Map()) => {
  if (typeof n === 'object') return { k: low(n.handle), id: 0, handle: n.handle, name: n.name, cover: n.cover, about: n.bio, kids: n.kids.map(k => plain(k, held)) };
  const u = typeof n === 'string' ? held.get(low(n)) : null;
  return { k: typeof n === 'string' ? low(n) : '', id: u ? Number(u.id) : typeof n === 'number' ? n : 0, handle: u ? u.handle : typeof n === 'string' ? n : '', name: u ? u.name || u.handle : '', cover: u ? u.cover || '' : '', about: u ? u.about || '' : '', kids: [] };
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
  const roots = TREES.map(t => Number(ids[low(t.root.handle)]) || 0).filter(Boolean), stops = STOPS.map(h => Number(ids[low(h)]) || 0).filter(Boolean);
  const rows = roots.length ? await q(`WITH RECURSIVE t(id, depth, pos, path, above) AS (
      SELECT r.id, 0, 0::bigint, r.id::text, ''::text FROM unnest($1::bigint[]) AS r(id)
      UNION ALL
      SELECT k.id, t.depth + 1, k.pos, t.path || '.' || k.pos::text, t.path FROM t CROSS JOIN LATERAL (
        SELECT l.user_out AS id, row_number() OVER (ORDER BY ${order('l')}) AS pos FROM mench.links l
         WHERE l.user_in = t.id AND l.type = $2 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY pos LIMIT ${WIDE}) k
       WHERE t.depth < ${DEPTH} AND NOT (t.id = ANY($3::bigint[])))
    SELECT t.id, t.depth, t.pos, t.path, t.above, u.handle, u.name, u.cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about
      FROM t JOIN mench.users u ON u.id = t.id ORDER BY t.depth, t.above, t.pos`, [roots, include, stops]) : [];
  const at = new Map();                                      // a place in a tree (the path to it) → its node
  for (const r of rows) {
    const n = { k: keyOf.get(Number(r.id)) || '', id: Number(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover || '', about: r.about || '', kids: [] };
    at.set(r.path, n);
    const up = at.get(r.above); if (up) up.kids.push(n);
  }
  let held = null;                                           // what the ledger says of the users a tree places, read only where a tree is not on the ledger yet
  for (const t of TREES) {
    const key = low(t.root.handle), id = Number(ids[key]) || 0, on = id ? at.get(String(id)) : null;
    if (on && on.kids.length) { out[key] = on; continue; }
    if (!held) { held = new Map(); const known = Object.entries(ids).filter(([, v]) => Number(v) > 0);
      for (const r of known.length ? await q(`SELECT id, handle, name, cover, split_part(coalesce(bio, ''), E'\\n', 1) AS about FROM mench.users WHERE id = ANY($1::bigint[])`, [known.map(([, v]) => Number(v))]) : []) held.set(keyOf.get(Number(r.id)), r); }
    out[key] = plain(t.root, held);
  }
  return out;
}

// every tree as this file has it: what the page is given where the ledger cannot be read
const plains = () => Object.fromEntries(TREES.map(t => [low(t.root.handle), plain(t.root)]));

module.exports = { MENUS, TREES, STOPS, spec, treeSpec, named, tree, plain, plains };
