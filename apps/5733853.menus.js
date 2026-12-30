// App 5733853 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  BillingPropertyColumns: { property: 'BillingPropertyColumnsProperty', through: 'BillingPropertyColumnsConnectedThrough', rate: 'BillingPropertyColumnsRate',
    on: 'BillingPropertyColumnsGenieOn', income: 'BillingPropertyColumnsIncome', fee: 'BillingPropertyColumnsFee' },
  BillingInvoiceColumns: { month: 'BillingInvoiceColumnsMonth', amount: 'BillingInvoiceColumnsAmount', status: 'BillingInvoiceColumnsStatus',
    paid: 'BillingInvoiceColumnsPaidOn', card: 'BillingInvoiceColumnsCard' },
  BillingTeamColumns: { space: 'BillingTeamColumnsTeam', invoices: 'BillingTeamColumnsInvoices', unpaid: 'BillingTeamColumnsUnpaid' },
};
