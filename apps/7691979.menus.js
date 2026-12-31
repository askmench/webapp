// App 7691979 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  CheckoutsShow: { _: 'names', '': 'CheckoutsShowEveryCheckout', look: 'CheckoutsShowNeedsALook', task: 'CheckoutsShowWithATask', none: 'CheckoutsShowNoTask',
    notemplate: 'CheckoutsShowNoTemplate', cancelled: 'CheckoutsShowCancelled' },
  CheckoutStates: { _: 'names tips', linked: 'CheckoutStatesLinked', byhand: 'CheckoutStatesMadeByHand', done: 'CheckoutStatesDone', extended: 'CheckoutStatesExtended',
    extendedopen: 'CheckoutStatesExtendedTaskOpen', leftout: 'CheckoutStatesLeftOut', later: 'CheckoutStatesNotYet', notemplate: 'CheckoutStatesNoTemplate', past: 'CheckoutStatesAlreadyPast',
    hidden: 'CheckoutStatesPrivateTask', missing: 'CheckoutStatesMissing', twice: 'CheckoutStatesTwoTasks', otherday: 'CheckoutStatesAnotherDay', elsewhere: 'CheckoutStatesAnotherListing',
    dropped: 'CheckoutStatesTaskCancelled' },
  // why a cleaning was cancelled, moved or set going again: the comment on it names one of them (7691979.checkout.js)
  CleaningWhys: { _: 'names', extended: 'CleaningWhysStayExtended', cancelled: 'CleaningWhysReservationCancelled', deleted: 'CleaningWhysReservationDeleted', elsewhere: 'CleaningWhysAnotherListing', another: 'CleaningWhysAnotherGuest', moved: 'CleaningWhysCheckoutMoved',
    late: 'CleaningWhysLateCheckout', usual: 'CleaningWhysUsualTime', again: 'CleaningWhysBookedAgain', leftout: 'CleaningWhysNoneWanted' },
  // the columns before the days, in the order they stand in there, and the one after them
  CheckoutColumns: { _: 'names', listing: 'Listings', intents: 'CheckoutColumnsIntents', entities: 'CheckoutColumnsEntities', task: 'tasks' },
};
