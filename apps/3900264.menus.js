// App 3900264 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ReservationsQuick: { 'in-today': 'ReservationsQuickTodaysCheckIns', 'in-tomorrow': 'ReservationsQuickTomorrowsCheckIns', 'out-today': 'ReservationsQuickTodaysCheckOuts',
    staying: 'ReservationsQuickStayingToday', all: 'ReservationsQuickAllDates' },
  ReservationsOrder: { '': 'ReservationsOrderComingUpFirst', in: 'ReservationsOrderByCheckIn', booked: 'ReservationsOrderNewestBookedFirst',
    price: 'ReservationsOrderHighestPriceFirst' },
  // the tabs of the app: each the view it opens (TAB_OF, page/start.js)
  ReservationsViews: { _: 'names', reservations: 'ReservationsViewsList', multicalendar: 'ReservationsViewsCalendar', unassign: 'Unassigned' },
  ReservationsFilters: { _: 'names', in: 'ReservationsFiltersCheckIn', out: 'ReservationsFiltersCheckOut', stay: 'ReservationsFiltersStaying',
    booked: 'ReservationsFiltersBookedOn', status: 'ReservationsFiltersStatus', channel: 'ReservationsFiltersChannel', listing: 'ReservationsFiltersListing',
    nights: 'ReservationsFiltersNights', guests: 'ReservationsFiltersGuests', price: 'ReservationsFiltersPrice' },
  ReservationsDates: { today: 'ReservationsDatesToday', tomorrow: 'ReservationsDatesTomorrow', yesterday: 'ReservationsDatesYesterday', next7: 'ReservationsDatesNext7Days',
    next30: 'ReservationsDatesNext30Days', month: 'ReservationsDatesThisMonth', nextmonth: 'ReservationsDatesNextMonth', last7: 'ReservationsDatesLast7Days',
    last30: 'ReservationsDatesLast30Days', lastmonth: 'ReservationsDatesLastMonth' },
  ReservationsStayModes: { on: 'ReservationsStayModesOnADay', between: 'ReservationsStayModesBetweenTwoDays' },
  ReservationsDateModes: { on: 'ReservationsDateModesOnADate', between: 'ReservationsDateModesBetweenTwoDates', before: 'ReservationsDateModesBeforeADate',
    after: 'ReservationsDateModesAfterADate' },
  ReservationsNumberModes: { is: 'ReservationsNumberModesExactly', min: 'ReservationsNumberModesAtLeast', max: 'ReservationsNumberModesAtMost',
    between: 'ReservationsNumberModesBetween' },
  ReservationsPriceOf: { total: 'ReservationsPriceOfTheWholeStay', night: 'ReservationsPriceOfANight', payout: 'ReservationsPriceOfThePayout' },
  ReservationsStatuses: { booked: 'ReservationsStatusesBooked', all: 'ReservationsStatusesEveryStatus' },
  NewReservationKinds: { guest: 'NewReservationKindsAGuestsBooking', owner: 'NewReservationKindsAnOwnersStay', family: 'NewReservationKindsAnOwnersFriendsAndFamily' },
  NewReservationStates: { _: 'names', confirmed: 'NewReservationStatesConfirmed', reserved: 'NewReservationStatesReservedHoldsTheNights',
    awaiting_payment: 'NewReservationStatesAwaitingPayment', inquiry: 'NewReservationStatesInquiryHoldsNoNights' },
  NewReservationGuest: { _: 'names', none: 'NewReservationGuestNobodyNamed', owner: 'NewReservationGuestTheOwner', same: 'NewReservationGuestTheSameGuest',
    find: 'NewReservationGuestAGuestYouAlreadyHave', new: 'NewReservationGuestANewGuest' },
  NewReservationGuests: { adults: 'NewReservationGuestsAdults', children: 'NewReservationGuestsChildren', infants: 'NewReservationGuestsInfants',
    pets: 'NewReservationGuestsPets' },
  NewReservationReview: { what: 'NewReservationReviewWhat', listing: 'NewReservationReviewListing', nights: 'NewReservationReviewNights', who: 'NewReservationReviewWhoStays',
    owner: 'NewReservationReviewOwner', guest: 'NewReservationReviewGuest', state: 'NewReservationReviewState', price: 'NewReservationReviewPrice',
    skip: 'NewReservationReviewPassedOver', note: 'NewReservationReviewNote', through: 'NewReservationReviewThrough' },
};
