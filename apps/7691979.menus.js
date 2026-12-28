// App 7691979 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  CheckoutsShow: { '': 'CheckoutsShowEveryCheckout', look: 'CheckoutsShowNeedsALook', task: 'CheckoutsShowWithATask', none: 'CheckoutsShowNoTask',
    notemplate: 'CheckoutsShowNoTemplate' },
  CheckoutStates: { _: 'names tips', linked: 'CheckoutStatesLinked', byhand: 'CheckoutStatesMadeByHand', done: 'CheckoutStatesDone', extended: 'CheckoutStatesExtended',
    extendedopen: 'CheckoutStatesExtendedTaskOpen', leftout: 'CheckoutStatesLeftOut', later: 'CheckoutStatesNotYet', notemplate: 'CheckoutStatesNoTemplate', past: 'CheckoutStatesAlreadyPast',
    hidden: 'CheckoutStatesPrivateTask', missing: 'CheckoutStatesMissing', twice: 'CheckoutStatesTwoTasks', otherday: 'CheckoutStatesAnotherDay', elsewhere: 'CheckoutStatesAnotherListing',
    dropped: 'CheckoutStatesTaskCancelled' },
  CheckoutColumns: { out: 'CheckoutColumnsCheckout', listing: 'Listings', booking: 'CheckoutColumnsReservation', task: 'CheckoutColumnsCleaningTask',
    state: 'CheckoutColumnsHowItStands' },
  ChangedTaskColumns: { out: 'ChangedTaskColumnsCheckout', listing: 'Listings', booking: 'ChangedTaskColumnsReservation', task: 'ChangedTaskColumnsCleaningTask',
    what: 'ChangedTaskColumnsWhatHappened' },
};
