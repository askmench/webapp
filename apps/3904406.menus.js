// App 3904406 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how often a new loop runs, chosen as it is written
  LoopTimes: { _: 'names', daily: 'LoopEveryDay', weekdays: 'LoopEveryWeekday', weekly: 'LoopEveryWeek', monthly: 'LoopEveryMonth', hourly: 'LoopEveryHour', happens: 'LoopWhenSomethingHappens' },
  // how a run of a loop stands, which are the filters of its views too. The two last are no filter: a run under way, and one that was cut off
  LoopViewKinds: { _: 'names', '': 'LoopViewsAll', said: 'LoopViewsSaid', found: 'LoopViewsFound', trouble: 'LoopViewsTrouble', none: 'LoopViewsNone', open: 'LoopViewsUnderWay', cut: 'LoopViewsCutOff' },
};
