'use strict';
// The menus of Tasks: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('TaskMenu', 'Menu of a task', 'far fa-ellipsis',
    'What can be done to a task, from the dots beside it.', [
    ['edit', 'Edit task', '', { cover: 'far fa-feather' }], ['duplicate', 'Duplicate', '', { cover: 'far fa-plus' }], ['copyHashtag', '@CopyHashtag'],
    ['leave', 'Step off this task', '', { cover: 'far fa-right-from-bracket' }], ['workspace', '@workspace'],
    ['people', 'Given to', '', { cover: 'far fa-user' }], ['start', '@StartAfter'], ['due', '@DueDate'],
    ['unarchive', 'Bring back', '', { cover: 'far fa-box-archive' }], ['archive', 'Archive', '', { cover: 'far fa-box-archive' }],
    ['delete', 'Delete', '', { cover: 'far fa-times' }]], { kind: 'actions', names: true }),
  M('TaskTeamMenu', 'Menu of a team in Tasks', 'far fa-ellipsis',
    'What can be done to a team, from the dots beside it in Tasks.', [
    ['edit', 'Edit {}', '', { cover: 'far fa-feather' }], ['duplicate', 'Duplicate', '', { cover: 'far fa-plus' }], ['copyHandle', '@CopyHandle'],
    ['unarchive', 'Bring back', '', { cover: 'far fa-box-archive' }], ['archive', 'Archive', '', { cover: 'far fa-box-archive' }],
    ['delete', 'Delete', '', { cover: 'far fa-times' }]], { kind: 'actions' }),
  M('TasksSelected', 'Change the selected tasks', 'far fa-list-check',
    'What can be changed on every selected task at once.', [
    ['state', '@TaskStatus'], ['due', '@DueDate'], ['people', 'Given to', '', { cover: 'far fa-user' }], ['workspace', '@workspace'],
    ['unarchive', 'Bring back', '', { cover: 'far fa-box-archive' }], ['archive', 'Archive', '', { cover: 'far fa-box-archive' }]], { kind: 'actions' }),
  'TaskDueGroups',
];
