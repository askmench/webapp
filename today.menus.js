'use strict';
// The menus of Today: its two days, the parts of its page and the lines of what needs the member, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
// And the tools of Genie's menu that stand inside the page they serve, one list for each such page (Shervin, 18 December 2026: a
// menu entry is a part of the business, and a tool that serves one part is a tab inside it; 22 December, 1:18 pm: "Build the 18
// December menu as it is"). The page draws a list's entries as tabs over each of them (page/today.js, foldTabs): place another app
// under one and it is a tab there; take one out and it is none.
const inside = (M, handle, page, pages) => M(handle, 'Inside ' + page, 'far fa-folder-tree', 'The pages that stand together under ' + page + ' in Genie\'s menu, as tabs at their top.', pages, { kind: 'tabs' });
module.exports = M => [
  M('TodayDays', 'Days of Today', 'far fa-calendar-day',
    'The days Today can show.', [['today', 'Today'], ['tomorrow', 'Tomorrow']], { kind: 'tabs' }),
  M('TodayParts', 'Parts of Today', 'far fa-table-layout',
    'The parts of the page, from the top.', [
    ['needs', 'Needs you now', 'Nothing needs you now.'],
    ['arrivals', 'Arriving', 'Nobody arrives.'],
    ['departures', 'Leaving', 'Nobody leaves.']], { kind: 'names', names: true, tips: true }),
  M('TodayNeeds', 'What needs you', 'far fa-bell-exclamation',
    'What Today counts as needing somebody. The number beside Today in the menu is their sum.', [
    ['guests', 'Guests waiting for a reply', 'They had the last word in the last 7 days.', { cover: 'far fa-comment' }],
    ['cleans', 'Cleans to sort out', 'Missing, doubled, due on another day, or with nobody on them.', { cover: 'far fa-broom' }],
    ['units', 'Arrivals without a unit', 'Booked on a building, and not given a unit of it yet.', { cover: 'far fa-diagram-subtask' }],
    ['unpaid', 'Arrivals who still owe money', 'Airbnb guests are left out: they pay Airbnb.', { cover: 'far fa-credit-card' }],
    ['issues', 'Problems to tell an owner', 'Reported in a home, and the owner has not been told.', { cover: 'far fa-triangle-exclamation' }]], { kind: 'facts', names: true, tips: true }),
  inside(M, 'InsideCalendar', 'Calendar', [['calendar', '@calendar'], ['unassign', '@Unassign']]),
  inside(M, 'InsideReservations', 'Reservations', [['reservations', '@Reservations'], ['agreements', '@Agreements']]),
  inside(M, 'InsideTasks', 'Tasks', [['tasks', '@tasks'], ['taskmapper', '@TaskMapper'], ['supplyorders', '@SupplyOrders']]),
  inside(M, 'InsideListings', 'Listings', [['listings', '@Listings'], ['customfields', '@CustomFields']]),
  inside(M, 'InsideFinance', 'Finance', [['hostfinance', '@HostFinance'], ['geniebilling', '@GenieBilling']]),
  inside(M, 'InsideSkills', 'Skills', [['skills', '@Skill'], ['loops', '@Loops']]),
  inside(M, 'InsideConnectors', 'Connectors', [['pms', '@PMSImporter'], ['vault', '@Credentials']]),
];
