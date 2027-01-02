// App 3904406 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how often a new loop runs, chosen as it is written
  LoopTimes: { _: 'names', daily: 'LoopEveryDay', weekdays: 'LoopEveryWeekday', weekly: 'LoopEveryWeek', monthly: 'LoopEveryMonth', hourly: 'LoopEveryHour', happens: 'LoopWhenSomethingHappens' },
  // how a run of a loop stands, which are the filters of its views too; and an error of the site, which is no run and stands with the loop that repairs them (apps/3904406.repair.js). The two last are no filter: a run under way, and one that was cut off
  LoopViewKinds: { _: 'names', '': 'LoopViewsAll', said: 'LoopViewsSaid', found: 'LoopViewsFound', part: 'LoopViewsPart', trouble: 'LoopViewsTrouble', none: 'LoopViewsNone', error: 'LoopViewsError', open: 'LoopViewsUnderWay', cut: 'LoopViewsCutOff' },
  // the parts of the email of somebody's day, from the top (apps/3904406.day.js)
  YourDaySays: { _: 'server', waits: 'YourDayWaits', messages: 'YourDayMessages', tasks: 'YourDayTasks', homes: 'YourDayHomes', news: 'YourDayNews' },
};
