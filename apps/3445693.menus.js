// App 3445693 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  InteractionOrders: { new: 'InteractionOrdersNewestFirst', old: 'InteractionOrdersOldestFirst', late: 'InteractionOrdersLatestFirst', early: 'InteractionOrdersEarliestFirst',
    long: 'InteractionOrdersLongestFirst' },
  InteractionStanding: { '': 'InteractionStandingAny', live: 'InteractionStandingNoItStillStands', archived: 'InteractionStandingYesALaterOneTookItsPlace' },
  // the kinds of things a story tells of (3445693.page.story.js)
  StoryKinds: { '': 'StoryWhole', stays: 'Reservations', talks: 'Messages', tasks: 'tasks', reviews: 'GuestReviews', changes: 'PMSChanges' },
};
