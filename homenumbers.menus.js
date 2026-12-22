'use strict';
// The menus of Reports, Owners and Finance (homenumbers.js): the ways to add a month up, the figures the three say, the columns of
// an owner's month and the lines of Finance. Each is a source on the ledger placed under its menu (menus.js says how, and what
// M takes); a name here is what its source was born with, once, as @Shervin (22 December 2026), and what the ledger says since
// is what shows. What Mench is: https://mench.com/about
module.exports = {
  HostReports: M => [
    M('ReportViews', 'Views of Reports', 'far fa-chart-simple',
      'The ways Reports adds a month up.', [['homes', 'By home'], ['channels', 'By channel'], ['owners', 'By owner'], ['months', 'By month']], { kind: 'tabs' }),
    M('ReportFigures', 'Figures of a month', 'far fa-chart-line',
      'What Reports, Owners and Finance say of a month.', [
      ['income', 'Income', 'What guests paid before taxes. Each night counts in the month it falls in.'],
      ['occupancy', 'Occupancy', 'Nights booked out of the nights there were. A night kept free counts as empty.'],
      ['rate', 'Average night', 'Income for each night booked.'],
      ['nights', 'Nights booked', 'The nights of the month that are booked.'],
      ['stays', 'Stays', 'The bookings with a night in the month.'],
      ['change', 'Since last year', 'Income beside the same month last year. A month not over yet is set beside what was booked by this day last year.']], { kind: 'columns', names: true, tips: true })],
  Owners: M => [
    M('OwnerColumns', 'Columns of an owner\'s month', 'far fa-table-columns',
      'What an owner\'s month says of each stay.', [['dates', 'Dates'], ['guest', 'Guest'], ['home', 'Home'], ['nights', 'Nights'], ['income', 'Income'], ['clean', 'Of it, cleaning'], ['tax', 'Taxes']], { kind: 'columns' })],
  HostFinance: M => [
    M('FinanceLines', 'Lines of Finance', 'far fa-money-bill-transfer',
      'What comes in and what goes out, in the order Finance says it.', [
      ['income', 'Income', 'What guests paid before taxes, each night in the month it falls in.'],
      ['clean', 'Of it, cleaning', 'The cleaning fees guests paid.'],
      ['tax', 'Taxes collected', 'What guests paid on top, to be passed on.'],
      ['payroll', 'Payroll', 'The pay periods that end in the month.'],
      ['genie', 'Genie', 'Genie\'s commission on the month\'s income.'],
      ['left', 'Left', 'Income less payroll and Genie. What booking sites keep, what owners are paid and other expenses are not in Mench yet.']], { kind: 'facts', names: true, tips: true })],
};
