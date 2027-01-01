# Make every menu a list of entities, so it is sorted, renamed and added to on Mench

Whenever somebody is to choose or read from a list: a menu, tabs, a filter, the columns of a table, the states of a thing, a dropdown.

`apps/7748583.typed.test.js` fails where one is typed in the page.

1. Lay the menu and its new entries in `tray.js`: the menu under its app's group, which stands under @Menus, each entry under the menu with its place in it. An entry that is there already is a line under `links`.
2. Say what the code calls each choice, and nothing else: `{ TheMenu: { key: 'TheHandleOfTheEntry' } }`, an app's own in `apps/<id>.menus.js`, one of several apps or none in `apps/7748583.js`. `_: 'names'` where the page asks for one name at a time (`menuSay`), `_: 'tips'` where it says the descriptions. A choice with choices of its own is `['ItsHandle', { key: 'Handle' }]`. A choice that stands for a number (3 hours, the last 30 days, 7 am) is not named at all: `_: 'values'`, and its key is the value of the link that places it, so whoever places another there with its number offers one more. The one that holds where nothing was chosen stands under @WhereNothingWasChosen too. Where the code knows none of them (`_: 'all'`), whichever entity stands there is a choice, and its key is its number.
3. On the page, by the handle the menu was born with, and each time it is drawn, never once as a file is loaded: `menuPairs('X', { key: extra }, { key: [values] })` gives the key, the name (safe for HTML) and the extra of each choice; `menuOpts('X', now)` the options of a select; `menuHeads('X')` the headings of a table and `menuCells('X', { key: html })` one row of it in the same order; `menuSay('X', key, ...values)` one name, as plain text; `menuChoices('X')` the choices whole, each with `key, name, cover, about, handle, kids`. For a tree, `menuKids(...)` gives the entries: decide what a press does by `e.k`. An entry with no `k` was placed there by somebody since: draw it where a press can mean something (it is referenced). The menu's own title is `W('X')`.
4. Type no title in the page: not the menu's, not an entry's.
5. Never place a menu under an app's own entity: what stands there often means something else (the reservations under Reservations).
6. An entry of a dropdown (on an entity, an intent, a link) is an entity placed under that dropdown, named in `DOES` or `BORN_DOES` of `apps/31912.js`, with who may in `mayDo` (`page/managing.js`).
7. A list on the page of an entity or an intent (what stands under it by one type of link, what one of its links says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.

The trees are part of the legend (`LEGEND.tree` on the page, `(await legend()).tree` on the server), kept in memory: sort a menu on Mench, rename an entry or take one out, and every page follows within seconds.

#MakeAMenuAListOfEntities @Skills @MENCH @Menus
