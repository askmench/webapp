'use strict';
// The menus of Payroll: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('PayrollTabs', 'Payroll tabs', 'far fa-money-check-dollar',
    'The tabs of Payroll: whose payroll is shown, and what it is made of.', [
    ['mine', 'My payroll', 'What you are paid for each period: your hours, your tasks and your reimbursements.'],
    ['payroll', 'Team payroll', 'What every member of the team is paid for each period.'],
    ['team', 'Team members', 'The members of the team, each with their rate and what they are paid besides it.'],
    ['tasks', 'Tasks', 'The tasks the payroll counts.']]),
  M('PayrollEvery', 'How often', 'far fa-calendar-days',
    'How often a team is paid.', [
    ['weekly', 'Every week'], ['biweekly', 'Every two weeks'], ['semimonthly', 'Twice a month'], ['monthly', 'Once a month']], { names: true }),
  M('PayrollColumns', 'Columns of a payroll', 'far fa-table-columns',
    'The columns of the payroll of a team.', [
    ['person', 'Person'], ['tasks', 'Tasks'], ['hours', 'Hours'], ['extra', 'Reimbursements and adjustments'], ['rent', 'Rent'], ['pay', 'To pay']], { kind: 'columns' }),
  M('PayrollTeamColumns', 'Columns of the team members', 'far fa-table-columns',
    'The columns of the members of a team in Payroll.', [
    ['person', 'Person'],
    ['in', 'In', 'How the person is in the team.'],
    ['rate', 'Hourly rate'],
    ['rent', 'Rent each payroll', 'What is taken off every payroll for rent.']], { kind: 'columns' }),
  M('PayrollAdds', 'Kind', 'far fa-plus-minus',
    'What can be added to a payroll beside the tasks and the hours.', [
    ['expense', 'Reimbursement', 'Money a person spent for the team, paid back.'],
    ['adjustment', 'Adjustment', 'An amount added or taken off.']], { kind: 'choices' }),
  M('PayrollTasksBy', 'Tasks grouped', 'far fa-layer-group',
    'How the tasks of a payroll are grouped.', [['person', 'By person'], ['group', 'By team']], { kind: 'choices' }),
];
