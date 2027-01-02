// The menus of Goals (apps/9884069.js), as Mench lists them: what the code calls each choice, and the handle its entity was born with
// (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how a goal keeps up with its time, which narrows the dashboard as well: as far as its time, further back than that, past its day, reached, and one that says no day (paceOf)
  GoalPaces: { _: 'names tips', track: 'GoalOnTrack', behind: 'GoalBehind', late: 'GoalLate', reached: 'GoalReached', open: 'GoalWithoutADay' },
  // under the three dots of a key result: other words or numbers, left out, and counted again
  KeyResultActions: { change: 'ChangeAKeyResult', cancel: 'LeaveOutAKeyResult', back: 'CountAKeyResultAgain' },
  // the numbers a key result takes by itself, each reckoned in apps/9884069.numbers.js
  KeyResultNumbers: { _: 'names tips', cancelled: 'CancellationRate', occupancy: 'OccupancyOfTheLastDays', direct: 'DirectNights', income: 'IncomeOfTheLastDays', night: 'PriceOfANight', made: 'ReservationsMade', length: 'NightsOfAStay', rating: 'AverageRatingOfHomes', ratings: 'RatingsReceived', homes: 'HomesOnMench', answered: 'GuestsAnsweredInTime', wait: 'MinutesUntilAnswered', quick: 'AppsOpenedInTime', intime: 'EmailTasksInTime' }
};
