// App 7930776 on mench.com, Financials: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app: each an app, and the view it opens (TAB_OF, page/start.js)
  FinancialsTabs: { reconciliation: 'Reconciliation', cashflow: 'CashFlow', pacereport: 'PaceReport', hostreports: 'HostReports', owners: 'Owners', expenses: 'Expenses', payroll: 'Payroll', directrentals: 'DirectRentals', geniebilling: 'GenieBilling' },
  // the amounts of a reservation: its total payout, and the parts of that down to what its homeowner gets, which add up to it (split, apps/7930776.js). They head what each currency, each channel and each listing come to (apps/7930782.page.course.js)
  UpcomingAmounts: { _: 'names tips', total: 'UpcomingAmountsTotalIncome', fee: 'UpcomingAmountsChannelCommission', taxes: 'UpcomingAmountsTaxes', cleaning: 'UpcomingAmountsCleaningFee', commission: 'UpcomingAmountsManagementCommission', owner: 'UpcomingAmountsHomeownerPayout', rest: 'UpcomingAmountsRest' },
};
