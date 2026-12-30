// App 7930787 on mench.com, Pace Report: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  PaceViews: { report: 'PaceViewReport', calendar: 'PaceViewCalendar', pickup: 'PaceViewPickup', suggestions: 'PaceViewSuggestions' },
  PaceOrders: { behind: 'PaceOrderBehind', stake: 'PaceOrderStake', booked: 'PaceOrderBooked', name: 'PaceOrderName' },
  // the windows a line of the report has, and what stands beside them; and, in the window of one home, what each of its windows is compared with
  PaceColumns: { _: 'names', listing: 'Listings', last30: 'PaceColumnsLast30', next30: 'PaceColumnsNext30', next90: 'PaceColumnsNext90', picked: 'PaceColumnsBooked7', price: 'PaceColumnsPrice', does: 'PaceColumnsToDo' },
  PaceCompares: { _: 'names', booked: 'PaceComparesBooked', need: 'PaceComparesNeeded', market: 'PaceComparesMarket', year: 'PaceComparesYearAgo', rate: 'PaceComparesRate', earned: 'PaceComparesEarned' },
  // the days Pickup looks back over: each a number of days, the value of the link that places it
  PacePickupDays: { _: 'values' },
  /* What is measured of a home, or of the homes that are priced together. A rule asks about these by naming one (apps/7949897.rules.js), so whatever stands here can be asked about in an intent. What each
     is, in full, is said by its own entity; how it is worked out is in apps/7930787.pace.js, under the same keys */
  PaceMeasures: { _: 'names tips', last30: 'PaceLast30', next7: 'PaceNext7', next30: 'PaceNext30', next90: 'PaceNext90', behind30: 'PaceBehindGoal30', behind90: 'PaceBehindGoal90', market30: 'PaceMarket30', behindMarket: 'PaceBehindMarket30',
    behindYear: 'PaceBehindLastYear30', quiet: 'PaceDaysWithoutABooking', picked: 'PaceNightsBooked7', lost: 'PaceNightsCancelled7', open7: 'PaceOpenNights7', gaps: 'PaceGapNights30', weekends: 'PaceOpenWeekends30', weekdays: 'PaceOpenWeekdays30',
    overRecommended: 'PaceAboveRecommended', room: 'PaceAboveMinimum', unsent: 'PaceDaysPricesNotSent', atMinimum: 'PaceNightsAtMinimum30', rate: 'PaceRateAgainstLastYear30' },
  // What a rule may propose: a setting of the pricing tool, the price of some of the nights, or a look at the home
  PaceChanges: { _: 'names tips', base: 'PMSBasePrice', recommended: 'PaceTowardRecommended', min: 'PMSMinPrice', max: 'PMSMaxPrice', sync: 'PMSPriceSync', soon: 'PaceNights7', fortnight: 'PaceNights14', weekendNights: 'PaceWeekendNights30', weekdayNights: 'PaceWeekdayNights30',
    gapNights: 'PaceGapNightsPriced', look: 'PaceLookAtTheListing' },
};
