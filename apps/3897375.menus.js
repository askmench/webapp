// App 3897375 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  TaskMenu: { _: 'names', edit: 'TaskMenuEditTask', duplicate: 'TaskMenuDuplicate', pin: 'PinToLeftMenu', unpin: 'UnpinFromLeftMenu', copyHashtag: 'CopyHashtag', leave: 'TaskMenuStepOffThisTask', space: 'workspace',
    people: 'TaskMenuGivenTo', due: 'DueDate', until: 'TaskMenuAskUntilDone', unarchive: 'TaskMenuBringBack', archive: 'TaskMenuArchive', delete: 'TaskMenuDelete' },
  // (the menu of a space, here and in Spaces; adding a space under one and moving one are Spaces' alone. rules: what its tasks go by, 3897375.page.rules.js)
  TaskTeamMenu: { edit: 'TaskTeamMenuEdit', rules: 'TaskRules', add: 'TeamMenuAddUnder', move: 'TeamMenuMoveUnder', duplicate: 'TaskTeamMenuDuplicate', pin: 'PinToLeftMenu', unpin: 'UnpinFromLeftMenu', copyHandle: 'CopyHandle', unarchive: 'TaskTeamMenuBringBack', archive: 'TaskTeamMenuArchive',
    delete: 'TaskTeamMenuDelete' },
  TaskStatus: { _: 'names', Pending: 'Pending', Working: 'Working', Finished: 'Finished', Cancelled: 'Cancelled' },
  CompletedTasks: { Pending: 'Pending', Working: 'Working', Finished: 'Finished', Cancelled: 'Cancelled' },      // which of them are done: the ones that stand there
  // how a task comes again: a line of it names one of them, with a number after it (3897375.repeats.js)
  TaskRepeats: { week: 'RepeatsOnDaysOfTheWeek', month: 'RepeatsOnDaysOfTheMonth', after: 'RepeatsDaysAfterItIsDone' },
  // what a rule of Tasks measures, and what it says then (3897375.rules.js)
  TaskMeasures: { _: 'server', open: 'StepsStillOpen', done: 'StepsCheckedOff', idle: 'HoursWithNothingDone', ahead: 'HoursBeforeAFreeTaskIsTold' },
  TaskRulesSay: { _: 'server', sealed: 'CannotBeFinished', starts: 'StartsItsClock', stops: 'StopsItsClock', kept: 'KeptToItsPeople', told: 'TellsItsPeople' },
  TaskDueGroups: { _: 'names', past: 'TasksOverdue', today: 'TasksDueToday', tomorrow: 'TasksDueTomorrow', week: 'TasksDueThisWeek', next: 'TasksDueNextWeek', later: 'TasksDueLater', none: 'TasksNoDueDate' },
  // the tabs of the app: the list of the tasks, which is the app itself, the same tasks on their days, and who has how much of them (TAB_OF, page/start.js)
  TasksTabs: { tasks: 'TasksTabsList', calendar: 'calendar', workload: 'Workload' },
  // the tabs under the words of a task in its window (3897375.page.task.js)
  TaskWindowTabs: { steps: 'TaskChecklist', updates: 'TaskUpdates', time: 'TaskTime', history: 'TaskHistory' },
  // what can be reported from a task about a home, such as its cleaning: an app each, whose window opens over the task with that home already chosen
  TaskReports: { supplyorders: 'SupplyOrders', expenses: 'Expenses', fix: 'Fix', inventory: 'Inventory' },
  tasks: { open: 'MyTasks', free: 'UnassignedTasks', done: 'CompletedTasks', archived: 'ArchivedTasks' },      // the lists of Tasks, which stand under the app itself. What is to be done in a space is @PendingTasks
  TasksSelected: { state: 'TaskStatus', due: 'DueDate', people: 'TasksSelectedGivenTo', space: 'workspace', unarchive: 'TasksSelectedBringBack', archive: 'TasksSelectedArchive' },
};
