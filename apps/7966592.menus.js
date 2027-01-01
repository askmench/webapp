// App 7966592 on mench.com, Monthly Report: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the ways it adds a month up
  ReportViews: { homes: 'ReportViewsByHome', cities: 'ReportViewsByCity', owners: 'ReportViewsByOwner', channels: 'ReportViewsByChannel', leases: 'ReportViewsByLease', months: 'ReportViewsByMonth' },
  // what is said of a month
  ReportFigures: { _: 'names tips', income: 'ReportFiguresIncome', occupancy: 'ReportFiguresOccupancy', goal: 'ReportFiguresGoal', rate: 'ReportFiguresAverageNight', nights: 'ReportFiguresNightsSold', stays: 'ReportFiguresStays', change: 'ReportFiguresSinceLastYear' },
  // what is left of a month, after what the line on Mench takes away (apps/7966592.left.js)
  ReportLeft: { _: 'names tips', left: 'LeftAfterCosts', night: 'LeftOfANight', even: 'NightsToBreakEven' },
  // what is typed of a home: what it costs a month, and one cleaning of it
  ReportCosts: { _: 'names tips', rent: 'DirectRentalRent', hydro: 'DirectRentalHydro', staff: 'HomeCostStaff', clean: 'HomeCostCleaning' },
};
