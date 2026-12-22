'use strict';
// The menus of Task Mapper: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('CheckoutsShow', 'Checkouts shown', 'far fa-filter',
    'What the checkouts can be narrowed to, by how their cleaning task stands.', [
    ['', 'Every checkout'], ['look', 'Needs a look'], ['task', 'With a task'], ['none', 'No task'], ['notemplate', 'No template']], { kind: 'choices' }),
  M('CheckoutStates', 'How a checkout stands', 'far fa-broom',
    'How the cleaning task of a checkout stands, in a few words. The first line of each one\'s description is the sentence behind them.', [
    ['linked', 'Linked', 'A task references this reservation, due on its checkout day'],
    ['byhand', 'Made by hand', 'No task references the reservation, but one made by hand or imported is there for this room that day'],
    ['done', 'Done', 'Its cleaning task is finished'],
    ['extended', 'Extended', 'The same guest checks in again here that day: there is no checkout to clean'],
    ['extendedopen', 'Extended, task open', 'The guest stays on, but a task for this checkout is still open: the next checkout sync cancels it'],
    ['later', 'Not yet', 'No task yet: the checkout sync makes them {} days ahead'],
    ['notemplate', 'No template', 'No task: this listing has no Cleaning Task Template in its PMS'],
    ['past', 'Already past', 'No task, and its cleaning time is already over'],
    ['hidden', 'Private task', 'A task is there that you may not open'],
    ['missing', 'Missing', 'No task, though the checkout sync should have made one: run it, or check the listing\'s Cleaning Task Group'],
    ['twice', 'Two tasks', 'More than one open task for this checkout'],
    ['otherday', 'Another day', 'Its task is due on another day than the checkout'],
    ['dropped', 'Task cancelled', 'Its task was cancelled, though the checkout still needs a cleaning']], { kind: 'states', names: true, tips: true }),
  M('CheckoutColumns', 'Columns of the checkouts', 'far fa-table-columns',
    'The columns of the checkouts and their cleaning tasks.', [
    ['out', 'Checkout'], ['listing', '@Listings'], ['booking', 'Reservation'], ['task', 'Cleaning task'], ['state', 'How it stands']], { kind: 'columns' }),
  M('ChangedTaskColumns', 'Columns of the changed tasks', 'far fa-table-columns',
    'The columns of the cleaning tasks that were cancelled or moved.', [
    ['out', 'Checkout'], ['listing', '@Listings'], ['booking', 'Reservation'], ['task', 'Cleaning task'], ['what', 'What happened']], { kind: 'columns' }),
];
