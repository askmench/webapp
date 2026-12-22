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
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown

const INCLUDE = 4230, N = Number;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
const HOLD = 'LeftMenuWidgets', EDITOR = 'LeftMenuEditor';

module.exports = ({ q }) => {
  // every widget, in the list's order: { id, born, handle, name, cover, about, on (by default) }
  const list = () => made('the widgets', async () => {
    const hold = N(await born.idOf(q, HOLD).catch(() => 0)) || 0;
    return !hold ? [] : (await q(`SELECT u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [hold, INCLUDE]))
      .map(r => ({ id: N(r.id), born: r.born, handle: r.handle, name: r.name, cover: r.cover, about: r.about, on: String(r.value || '').trim().toLowerCase() === 'on' }));
  });
  // the same list as one member has it on one site: `chosen` is their own choices (id -> true|false), from their menu
  const forMember = (rows, chosen) => rows.map(w => ({ ...w, by: chosen && chosen.has(w.id) ? 'member' : 'default', on: chosen && chosen.has(w.id) ? chosen.get(w.id) : w.on }));
  return { HOLD, EDITOR, list, forMember };
};
