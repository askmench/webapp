'use strict';
// The widgets of the left menu, and the window that edits the menu.
//
// The five he then chose from a list, off by default too: My Tasks Due, Recently Viewed, Saved Intents, Upcoming Events, AI
// Spend. (mymenu.js, and pins in server.js).
//
// On the ledger:
//
//     @LeftMenuEditor   ->  @PersonalLeftMenus     the menus members made (mymenu.js)
//     @LeftMenuEditor   ->  @LeftMenuWidgets       the widgets a menu can show under its entries
//     @LeftMenuWidgets  ->  a widget, num 1 .. n   in the order they are drawn; value "on": shown unless turned off
//     a member's menu   ->  a widget, value on|off  that member's choice on that site, after the menu's entries
//
// A widget is an entity: an app that exists (AI Chats, Recently Created, Who to Follow) or one written here. Which widgets
// there are, their names, pictures and order are read from the list, so one added or renamed on the ledger follows.
// What each new widget shows is read by server.js (it knows who may open what); this file knows only the list.
const born = require('./born');
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const terms = require('./terms');

const { INCLUDE } = require('./ids');
const N = Number;
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const HOLD = 'LeftMenuWidgets', EDITOR = 'LeftMenuEditor';

module.exports = ({ q }) => {
  // every widget, in the list's order: { id, born, handle, name, one (its name where it counts a single one: AI Chat), cover, about, on (by default) }
  const list = () => made('the widgets', async () => {
    const hold = N(await born.idOf(q, HOLD).catch(() => 0)) || 0;
    return !hold ? [] : (await q(`SELECT u.id, ${born.BORN('u')} AS born, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [hold, INCLUDE]))
      .map(r => ({ id: N(r.id), born: r.born, handle: r.handle, name: r.name, one: r.name.replace(/\S+$/, terms.one), cover: r.cover, about: r.about, on: String(r.value || '').trim().toLowerCase() === 'on' }));
  });
  // the same list as one member has it on one site: `chosen` is their own choices (id -> true|false), from their menu
  const forMember = (rows, chosen) => rows.map(w => ({ ...w, by: chosen && chosen.has(w.id) ? 'member' : 'default', on: chosen && chosen.has(w.id) ? chosen.get(w.id) : w.on }));
  return { HOLD, EDITOR, list, forMember };
};
