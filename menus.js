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
const spec = () => ({ users: [], place: MENUS.flatMap(([app, items]) => items.map((h, i) => [app, h, i + 1, null])) });
module.exports = { MENUS, spec };
