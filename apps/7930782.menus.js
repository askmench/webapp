// App 7930782 on mench.com, Payout Monitor (born @Reconciliation): its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // what stands over the lists: how a payout can stand, its numbers, its parts, and the days it can look at, each so many back or 'all'
  PayoutStands: { _: 'names tips', late: 'PayoutStandsOverdue', wait: 'PayoutStandsWaiting', now: 'PayoutStandsDueNow', later: 'PayoutStandsNotDueYet', paid: 'PayoutStandsPaid', never: 'PayoutStandsNothingToCome' },
  // what changed in the payouts since somebody last looked (apps/7930782.then.js), in the order it is said
  PayoutNews: { _: 'names tips', paid: 'PayoutStandsPaid', late: 'PayoutStandsOverdue', off: 'PMSReservationCanceled', fresh: 'PayoutNewsBooked' },
  PayoutTiles: { _: 'names tips', owed: 'PayoutTilesOutstanding', reservations: 'PayoutTilesUnpaidReservations', listings: 'PayoutTilesUnpaidListings', highest: 'PayoutTilesHighestBalance' },
  PayoutCards: { _: 'names tips', most: 'PayoutCardsMostUnpaid', highest: 'PayoutCardsHighestBalance', days: 'PayoutCardsDaysSinceCheckIn', soon: 'PayoutCardsDaysAhead', course: 'PayoutCardsOverTime', ahead: 'PayoutCardsReservationsAhead' },
  PayoutDaysBack: { _: 'names values' },
  // the views of the app
  ReconcileViews: { payouts: 'ReconcileViewPayouts', open: 'ReconcileViewOpen', done: 'ReconcileViewDone', transactions: 'ReconcileViewTransactions', accounts: 'ReconcileViewAccounts' },
  // what ties a transaction to a reservation: the value of the link between the two names one of these
  ReconciledBy: { _: 'names', code: 'ReconciledByCode', amount: 'ReconciledByAmount', together: 'ReconciledTogether', parts: 'ReconciledInParts', hand: 'ReconciledByHand', short: 'ReconciledShort', apart: 'ReconciledApart' },
  TransactionStates: { _: 'names', open: 'TransactionStateOpen', part: 'TransactionStatePart', done: 'TransactionStateDone', aside: 'TransactionStateAside' },
  ReconcileOrders: { oldest: 'ReconcileOrderOldest', newest: 'ReconcileOrderNewest', largest: 'ReconcileOrderLargest' },
  // what is said of a transaction, each a field of it (apps/3900164.pmsmodel.js)
  ReconcileColumns: { _: 'names', day: 'PMSTransactionDate', cents: 'PMSTransactionAmount', acct: 'PMSTransactionAccount', details: 'PMSTransactionDetails', category: 'PMSTransactionCategory', tags: 'PMSTransactionTags', code: 'PMSTransactionReservation', place: 'PMSTransactionProperty', tid: 'PMSTransactionID' },
  // what a column of a statement somebody drops in can be said to hold, each a field of a transaction or of its reservation, by the key the model calls it (apps/7930782.file.js)
  StatementColumns: { _: 'names', TransactionDate: 'PMSTransactionDate', TransactionAmount: 'PMSTransactionAmount', TransactionText: 'PMSTransactionText', TransactionReservation: 'PMSTransactionReservation', Currency: 'PMSCurrency', TransactionDetails: 'PMSTransactionDetails', TransactionAccount: 'PMSTransactionAccount',
    TransactionCategory: 'PMSTransactionCategory', TransactionProperty: 'PMSTransactionProperty', CheckInDate: 'PMSCheckInDate', CheckOutDate: 'PMSCheckOutDate', TransactionTags: 'PMSTransactionTags', TransactionID: 'PMSTransactionID' },
  // what a payout rule says (apps/7949897.rules.js): where the money comes in, how many days after which day it is sent, how long it takes, how much may come off, and how often a part of it comes; or that none comes
  PayoutTerms: { _: 'server', bank: 'PayoutIntoTheBank', stripe: 'Stripe', booked: 'PayoutDaysAfterBooking', in: 'PayoutDaysAfterCheckIn', out: 'PayoutDaysAfterCheckOut', arrives: 'PayoutDaysToArrive', less: 'PayoutPercentOff', every: 'PayoutInPartsEvery', never: 'NoPayoutComes' },
};
