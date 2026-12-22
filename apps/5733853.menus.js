'use strict';
// The menus of Genie Billing: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('BillingPropertyColumns', 'Columns of the Genie properties', 'far fa-table-columns',
    'The columns of the properties Genie is billed for.', [
    ['property', 'Property'],
    ['through', 'Connected through'],
    ['rate', 'Rate'],
    ['on', 'Genie on', 'The part of the month Genie was on.'],
    ['income', 'Income'],
    ['fee', 'Fee']], { kind: 'columns' }),
  M('BillingInvoiceColumns', 'Columns of the invoices', 'far fa-table-columns',
    'The columns of the invoices of Genie Billing.', [
    ['month', 'Month'], ['amount', 'Amount'], ['status', 'Status'], ['paid', 'Paid on'], ['card', 'Card']], { kind: 'columns' }),
  M('BillingTeamColumns', 'Columns of the billed teams', 'far fa-table-columns',
    'The columns of every team Genie Billing bills, for administrators.', [['team', 'Team'], ['invoices', 'Invoices'], ['unpaid', 'Unpaid']], { kind: 'columns' }),
];
