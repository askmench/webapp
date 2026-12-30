// App 7930776 on mench.com, Financials: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app: each an app, and the view it opens (TAB_OF, page/start.js), but for the first, which is a part of this one
  FinancialsTabs: { upcoming: 'Upcoming', reconciliation: 'Reconciliation', pacereport: 'PaceReport', hostreports: 'HostReports', expenses: 'Expenses', payroll: 'Payroll', directrentals: 'DirectRentals', geniebilling: 'GenieBilling' },
  // a reservation in the list of Upcoming: what is said of it, and its amounts. The same amounts head what each currency and each channel come to
  UpcomingColumns: { _: 'names', stay: 'UpcomingColumnsStay', guest: 'UpcomingColumnsGuest', listing: 'UpcomingColumnsListing', channel: 'UpcomingColumnsChannel' },
  UpcomingAmounts: { _: 'names tips', total: 'UpcomingAmountsTotalIncome', owner: 'UpcomingAmountsHomeownerPayout', cleaning: 'UpcomingAmountsCleaningFee', taxes: 'UpcomingAmountsTaxes' },
};
