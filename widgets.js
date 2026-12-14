'use strict';
// The widgets of the left menu, and the window that edits the menu (Shervin, 13 December 2026).
//
// 1:44 pm: "rename this model to the left menu editor, and create the users and all the relations that are needed on the
// Mench chain to have it properly mapped."
// 2:02 pm: "AI Chats, Recently Created, and Who to Follow are three widgets that belong to the left menu. We can create a
// new user called Left Menu Widgets and add those three to that user ... In that menu, you're going to show all the
// available widgets and a toggle on/off button for each widget, indicating which one is on or off for that user and for
// that domain. Whatever widget they choose to turn on or off, you would also store it at the bottom of their left menu.
// Widgets are always loaded after the main left menu items".
// 2:03 pm: "Add a fourth widget called Trending Posts ... off by default for everyone unless they want to select that
// widget." The five he then chose from a list (2:13 pm), off by default too: My Tasks Due, Recently Viewed, Saved Posts,
// Upcoming Events, AI Spend.
// 2:17 pm: "for the user and pin selector ... add those to the main menu items that are apps, so that they can all be
// controlled in the same section and sorted in the same section among the apps" (mymenu.js, and pins in server.js).
//
// On the ledger:
//
//     @LeftMenuEditor   ->  @PersonalLeftMenus     the menus members made (mymenu.js)
//     @LeftMenuEditor   ->  @LeftMenuWidgets       the widgets a menu can show under its entries
//     @LeftMenuWidgets  ->  a widget, num 1 .. n   in the order they are drawn; value "on": shown unless turned off
//     a member's menu   ->  a widget, value on|off  that member's choice on that site, after the menu's entries
//
// A widget is a user: an app that exists (AI Chats, Recently Created, Who to Follow) or one written here. Which widgets
// there are, their names, pictures and order are read from the list, so one added or renamed on the ledger follows.
// What each new widget shows is read by server.js (it knows who may open what); this file knows only the list.
const born = require('./born');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown

const INCLUDE = 4230, N = Number;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const HOLD = 'LeftMenuWidgets', EDITOR = 'LeftMenuEditor';
const NEW = [
  ['TrendingPosts', 'Trending Posts', 'far fa-fire', 'The posts open to everyone that the most members viewed lately, the most viewed first.'],
  ['MyTasksDue', 'My Tasks Due', 'far fa-list-check', 'Your open tasks that have a due date, the soonest first.'],
  ['RecentlyViewed', 'Recently Viewed', 'far fa-clock-rotate-left', 'The posts you opened last, to get back to them.'],
  ['UpcomingEvents', 'Upcoming Events', 'far fa-calendar-day', 'Your upcoming events, as the Calendar has them: the posts that bear on you with a date that is not over, the soonest first.']];
// (Saved posts and AI spend are apps the ledger has already, @saved and @AIUsage: they are placed in the list as they are)
const SPEC = {
  users: [
    { handle: EDITOR, name: 'Left Menu Editor', cover: 'far fa-sliders', under: [['Interface', null]],
      bio: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, users and posts in it, in one order, and the widgets under them.' },
    { handle: HOLD, name: 'Left Menu Widgets', cover: 'far fa-table-cells-large', under: [[EDITOR, 2]],
      bio: 'The widgets a left menu can show under its entries, in the order they are drawn. One whose link here says "on" is shown until a member turns it off; any other is shown once a member turns it on, for themselves, on that site.' },
    ...NEW.map(([handle, name, cover, bio], i) => ({ handle, name, cover, bio, under: [[HOLD, [4, 5, 6, 8][i]]] })),
    { handle: 'EventDate', name: 'Event Date', cover: 'far fa-calendar-day', under: [['Event', null], [42179, null], [4318, null]],
      bio: 'The day and time of an event. A post that references Event RSVP says when it is with this setting; Upcoming Events lists it until then.' }],
  place: [[EDITOR, 'PersonalLeftMenus', 1, null], [HOLD, 'AIChats', 1, 'on'], [HOLD, 'RecentlyCreated', 2, 'on'], [HOLD, 'WhoToFollow', 3, 'on'], [HOLD, 'saved', 7, null], [HOLD, 'AIUsage', 9, null]] };

module.exports = ({ pool, q, registry, pulse = async () => 0, log = () => {} }) => {
  const memo = { at: -1, rows: [] };
  const ensure = ({ domain, creator, by = 'Shervin' }) => registry.model(pool, { domain, creator, by, spec: SPEC, log });
  // every widget, in the list's order: { id, born, handle, name, cover, about, on (by default) }
  async function list() {
    const v = await pulse().catch(() => 0);
    if (memo.at === v && v) return memo.rows;
    const hold = N(await born.idOf(q, HOLD).catch(() => 0)) || 0;
    memo.rows = !hold ? [] : (await q(`SELECT u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [hold, INCLUDE]))
      .map(r => ({ id: N(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: String(r.value || '').trim().toLowerCase() === 'on' }));
    memo.at = v;
    return memo.rows;
  }
  // the same list as one member has it on one site: `chosen` is their own choices (id -> true|false), from their menu
  const forMember = (rows, chosen) => rows.map(w => ({ ...w, by: chosen && chosen.has(w.id) ? 'member' : 'default', on: chosen && chosen.has(w.id) ? chosen.get(w.id) : w.on }));
  return { SPEC, HOLD, EDITOR, ensure, list, forMember };
};
module.exports.SPEC = SPEC;
