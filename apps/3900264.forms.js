// Where the forms of app 3900264 on mench.com, Reservations, are sent: the address that takes them, and what its code does with what comes (apps/6016312.trees.js). What each answer becomes stands on Mench, under @WhereAnswersGo.
// What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // each is looked at once more in the window of its app before anything is made at the PMS (apps/3900264.page.reserve.js, apps/3900264.page.change.js)
  Reservations: { to: 'reservations/new', then: 'pfnWalked' },
  ReservationChanges: { to: 'reservations/change', then: 'pfcWalked' },
  BlockReasons: { to: 'reservations/nights', then: 'pfbWalked' }
};
