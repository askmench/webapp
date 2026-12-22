// App 3445693 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  LedgerOrders: { new: 'LedgerOrdersNewestFirst', old: 'LedgerOrdersOldestFirst', late: 'LedgerOrdersLatestFirst', early: 'LedgerOrdersEarliestFirst',
    long: 'LedgerOrdersLongestFirst' },
  LedgerStanding: { '': 'LedgerStandingAny', live: 'LedgerStandingNoItStillStands', voided: 'LedgerStandingYesALaterChainVoidedIt' },
};
