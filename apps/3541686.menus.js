'use strict';
// The menus of Messages: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('MessagesEvery', 'Messages filters, before one is chosen', 'far fa-filter',
    'What each filter of Messages says while it narrows nothing.', [
    ['listing', 'Every property'], ['kind', 'Every kind'], ['assignee', 'Anyone, or no one'], ['source', 'All sources']], { kind: 'filters', names: true }),
  M('MessagesPicked', 'Picked conversations', 'far fa-square-check',
    'What can be done to the conversations picked in Messages, all at once.', [
    ['done', 'Mark as done', '', { cover: 'far fa-check' }], ['pending', 'Mark as pending', '', { cover: 'far fa-clock-rotate-left' }],
    ['read', 'Mark as read', '', { cover: 'far fa-eye' }], ['unread', 'Mark as unread', '', { cover: 'far fa-eye-slash' }],
    ['priority', '@MessagesPriority'], ['star', '@MessagesStar'], ['snooze', '@MessagesSnooze']], { kind: 'actions', names: true }),
  M('MessagesDid', 'What was done to a conversation', 'far fa-comment-check',
    'What Messages says once something was done to a conversation.', [
    ['read', 'Marked as read'], ['unread', 'Marked as unread'], ['priority', 'Flagged as a priority'], ['unpriority', 'Not a priority any more'],
    ['star', 'Starred'], ['unstar', 'Unstarred'], ['snooze', 'Snoozed until {}'], ['unsnooze', 'The snooze is over'], ['assign', 'Assigned'],
    ['unassign', 'Assigned to no one']], { kind: 'states', names: true }),
  'MessagesStatus',
  'MessagesShow',
  'MessagesDates',
  'MessagesGroupBy',
  'MessagesConversationMenu',
];
