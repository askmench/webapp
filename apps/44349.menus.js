// App 44349 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
const SEEN = (shown, hidden) => ({ shown, hidden });
module.exports = {
  CalendarShow: { upcoming: 'CalendarUpcoming', past: 'CalendarPast', all: 'CalendarAll' },
  CalendarViews: { month: 'CalendarMonthView', week: 'CalendarWeekView', day: 'CalendarDayView' },
  CalendarKinds: { mine: 'MyCalendar', multi: 'MultiCalendar' },
  // the day a week starts on (0 is Sunday), 12 or 24 hours and the hour a day starts at are the numbers of their links
  CalendarSettings: { _: 'values', weekStart: ['CalendarWeekStarts', {}], opens: ['CalendarOpensOn', { month: 'CalendarOpensMonth', week: 'CalendarOpensWeek', day: 'CalendarOpensDay' }], hours: ['CalendarTimeFormat', {}],
    weekends: ['CalendarWeekends', SEEN('CalendarWeekendsShown', 'CalendarWeekendsHidden')], dayFrom: ['CalendarDayStartsAt', {}], past: ['CalendarPastEvents', { gray: 'CalendarPastGray', hidden: 'CalendarPastHidden' }],
    written: ['CalendarWrittenPosts', SEEN('CalendarWrittenShown', 'CalendarWrittenHidden')], weekNumbers: ['CalendarWeekNumbers', SEEN('CalendarWeekNumbersShown', 'CalendarWeekNumbersHidden')] },
};
