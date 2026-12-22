'use strict';
// The menus of Issues: its tabs, where an issue stands, who fixes it and who pays, and the names of what is asked. Each is a
// source on the ledger placed under its menu (menus.js says how, and what M takes); a name here is what its source was born with,
// once, as @Shervin (22 December 2026), and what the ledger says since is what shows. What Mench is: https://mench.com/about
module.exports = M => [
  M('IssueTabs', 'Tabs of Issues', 'far fa-triangle-exclamation',
    'Which issues are listed.', [['open', 'Open'], ['closed', 'Closed']], { kind: 'tabs' }),
  M('IssueStages', 'Stages of an issue', 'far fa-stairs',
    'Where an issue stands, from the report to the fix.', [
    ['reported', 'Reported', 'Written down. The owner has not been told.'],
    ['told', 'Owner told', 'The owner knows, and has yet to decide how it is fixed.'],
    ['fixing', 'Being fixed', 'The owner decided who fixes it.'],
    ['fixed', 'Fixed', 'It works again, or was replaced.'],
    ['dropped', 'Dropped', 'Nothing will be done about it.']], { kind: 'states', names: true, tips: true }),
  M('IssueFixers', 'Who fixes an issue', 'far fa-screwdriver-wrench',
    'Who the owner decided fixes it.', [['owner', 'The owner'], ['hired', 'Somebody the owner sends'], ['team', 'Our team']], { kind: 'choices', names: true }),
  M('IssuePayers', 'Who pays for an issue', 'far fa-hand-holding-dollar',
    'Who pays for the fix.', [['owner', 'The owner'], ['guest', 'The guest'], ['site', 'The booking site'], ['team', 'Our team']], { kind: 'choices', names: true }),
  M('IssueFields', 'What an issue says', 'far fa-list-ul',
    'What is asked about an issue.', [['home', 'Home'], ['stay', 'Found during the stay of'], ['text', 'What is wrong'], ['fixer', 'Who fixes it'], ['payer', 'Who pays'], ['cost', 'Cost']], { kind: 'names', names: true }),
];
