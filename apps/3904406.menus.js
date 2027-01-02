// App 3904406 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how often a new loop runs, chosen as it is written
  LoopTimes: { _: 'names', daily: 'LoopEveryDay', weekdays: 'LoopEveryWeekday', weekly: 'LoopEveryWeek', monthly: 'LoopEveryMonth', hourly: 'LoopEveryHour', happens: 'LoopWhenSomethingHappens' },
  // how a run of a loop stands, which are the filters of its views too; and an error of the site, which is no run and stands with the loop that repairs them (apps/3904406.repair.js). The three last are no filter: one that waits for its writer's yes, one under way, and one that was cut off
  LoopViewKinds: { _: 'names', '': 'LoopViewsAll', said: 'LoopViewsSaid', found: 'LoopViewsFound', part: 'LoopViewsPart', trouble: 'LoopViewsTrouble', none: 'LoopViewsNone', error: 'LoopViewsError', waits: 'LoopViewsWaits', open: 'LoopViewsUnderWay', cut: 'LoopViewsCutOff' },
  // the parts of the email of somebody's day, from the top (apps/3904406.day.js)
  YourDaySays: { _: 'server', waits: 'YourDayWaits', messages: 'YourDayMessages', tasks: 'YourDayTasks', homes: 'YourDayHomes', news: 'YourDayNews' },
  // the four kinds of line of a loop (3904406.lines.js). Under Do stand the works a loop can do
  LoopLines: { _: 'tips', when: 'LoopLinesWhen', if: 'LoopLinesOnlyIf', do: 'LoopLinesDo', ask: 'LoopLinesAskFirst' },
  // the works themselves (WORKS of 3904406.run.js, and the two a run does in its own place). One that does not stand there is done by no loop: a new one is laid under it, and named here
  LoopLinesDo: { _: 'server', checkoutcleaningsync: 'CheckoutCleaningSync', unassigned: 'Unassigned', liveratings: 'LiveRatings', pacereading: 'PaceReading', payrollnextperiod: 'PayrollNextPeriod', newmodels: 'NewModels', newemojis: 'NewEmojis', codecheck: 'CodeCheck', lawcheck: 'LawCheck', lawsecondlook: 'LawSecondLook',
    inspectiontasks: 'InspectionTasks', longstaycleanings: 'LongStayCleanings', damageclaims: 'DamageClaims', payouttasks: 'PayoutTasks', disputetasks: 'DisputeTasks', whatbelongstogether: 'WhatBelongsTogether', yourday: 'YourDay', errorrepair: 'ErrorRepair', whichoneholds: 'WhichOneHolds', whatitshows: 'WhatItShows', emailtasks: 'EmailTasks', sendingreport: 'SendingReport', olderwords: 'OlderWords', oneunitonsale: 'OneUnitOnSale' },
  // what a loop can ask of a measure that is yes or no, each as its line says it
  LoopYesOrNo: { _: 'names', '= 1': 'YesOrNoYes', '= 0': 'YesOrNoNo', '>= 0': 'LoopYesOrNoEitherWay' }
};
