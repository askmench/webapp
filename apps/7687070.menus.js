// App 7687070 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  PayrollTabs: { mine: 'PayrollTabsMyPayroll', payroll: 'PayrollTabsTeamPayroll', members: 'PayrollTabsTeamMembers', tasks: 'PayrollTabsTasks' },
  PayrollEvery: { _: 'names', weekly: 'PayrollEveryEveryWeek', biweekly: 'PayrollEveryEveryTwoWeeks', semimonthly: 'PayrollEveryTwiceAMonth', monthly: 'PayrollEveryOnceAMonth' },
  PayrollColumns: { person: 'PayrollColumnsPerson', tasks: 'PayrollColumnsTasks', hours: 'PayrollColumnsHours', extra: 'PayrollColumnsReimbursementsAndAdjustments',
    rent: 'PayrollColumnsRent', pay: 'PayrollColumnsToPay' },
  PayrollTeamColumns: { person: 'PayrollTeamColumnsPerson', in: 'PayrollTeamColumnsIn', rate: 'PayrollTeamColumnsHourlyRate', rent: 'PayrollTeamColumnsRentEachPayroll' },
  PayrollAdds: { paid: 'PayrollAddsPaid', off: 'PayrollAddsTakenOff' },
  PayrollOften: { once: 'PayrollOftenOnce', every: 'EveryPayroll' },
  PayrollTasksBy: { person: 'PayrollTasksByByPerson', group: 'PayrollTasksByByTeam' },
};
