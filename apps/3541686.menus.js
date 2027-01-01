// App 3541686 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
// what one entity can do that another is told of (3541686.actions.js), and what happens to a booking (3541686.js)
const ACTIONS = { task: 'ActionTaskGiven', sign: 'ActionSignature', mention: 'ActionMention', reply: 'ActionReply', closed: 'ActionTaskClosed', handed: 'ActionTaskHandedOn', moved: 'ActionDateMoved', paid: 'ActionPayment', placed: 'ActionAddedToSpace', asks: 'ActionAsksToJoin',
  free: 'ActionTaskToTake', trouble: 'ActionModelSilent', loopfail: 'ActionLoopFailed', asked: 'ActionBookingAsked', review: 'ActionReview', fixed: 'ActionGuestTaskDone', booked: 'ActionBooked', dates: 'ActionStayMoved', guests: 'ActionGuestsChanged', status: 'ActionBookingStatus', hush: 'ActionNoReplyNeeded',
  arrive: 'ActionCheckIn', depart: 'ActionCheckOut', left: 'ActionTakenOut', state: 'ActionTaskStatus', loop: 'ActionLoopRan', like: 'ActionLike', follow: 'ActionFollow', erase: 'ActionAskedToBeErased', erasing: 'ActionErasingWaits', sides: 'ActionBothSides',
  changed: 'ActionIntentChanged', shelved: 'ActionIntentArchived', removed: 'ActionIntentRemoved' };
module.exports = {
  // the tabs of the app (TABS, page/start.js): how a conversation stands. After them stand the views a member made for themselves (3541686.views.js)
  MessagesTabs: { pending: 'MessagesPending', done: 'MessagesDone', snoozed: 'MessagesSnoozed' },
  // Which actions make a conversation new, and which are only shown in it. Each may stand in either, and one that stands in neither is not shown: an administrator moves it from the one to the other
  ActionsThatCount: { _: 'names tips', ...ACTIONS },
  ActionsOnlyShown: { _: 'names tips', ...ACTIONS },
  ActionsThatAsk: { _: 'server', ...ACTIONS },      // of those that count, which do so whoever did it, an AI model, an agent and a loop too
  // whom a conversation of the member's own is with (3541686.own.js), beside the connections in the choice of what the list shows
  MessagesWith: { _: 'names', people: 'MessagesWithPeople', groups: 'MessagesWithGroups', ai: 'MessagesWithAI', spaces: 'MessagesWithSpaces', apps: 'MessagesWithApps', between: 'MessagesBetweenOthers', requests: 'MessageRequests' },
  MessagesOnly: { '': 'MessagesOnlyEverything', msgs: 'MessagesOnlyWords', acts: 'MessagesOnlyActions' },
  // what narrows the list, in the order it is offered: each choice is the filter it names. The code knows none of the others, which are lists of entities somebody placed there, such as the channels guests write by: each is
  // found by its number, and shows the conversations that name one of its entities (3541686.js, listsOf)
  MessagesFilters: { _: 'all', state: 'MessagesStatus', space: 'Workspaces', source: 'MessagesByConnection', who: 'MessagesByPerson', mark: 'MessagesShow', listing: 'MessagesByProperty', kind: 'MessagesByKind', assignee: 'MessagesAssignTo', date: 'MessagesDates', group: 'MessagesGroupBy', words: 'MessagesByWords' },
  MessagesChannels: { _: 'server all' },      // where whoever is on the other side writes: whichever entities stand there
  MessagesEvery: { _: 'names', listing: 'MessagesEveryEveryProperty', kind: 'MessagesEveryEveryKind', assignee: 'MessagesEveryAnyoneOrNoOne', source: 'MessagesEveryAllSources', space: 'MessagesEveryEverySpace', who: 'MessagesEveryAnybody' },
  MessagesPicked: { _: 'names', done: 'MessagesPickedMarkAsDone', pending: 'MessagesPickedMarkAsPending', read: 'MessagesPickedMarkAsRead',
    unread: 'MessagesPickedMarkAsUnread', priority: 'MessagesPriority', star: 'MessagesStar', snooze: 'MessagesSnooze' },
  MessagesDid: { _: 'names', read: 'MessagesDidMarkedAsRead', unread: 'MessagesDidMarkedAsUnread', priority: 'MessagesDidFlaggedAsAPriority',
    unpriority: 'MessagesDidNotAPriorityAnyMore', star: 'MessagesDidStarred', unstar: 'MessagesDidUnstarred', snooze: 'MessagesDidSnoozedUntil',
    unsnooze: 'MessagesDidTheSnoozeIsOver', assign: 'MessagesDidAssigned', unassign: 'MessagesDidAssignedToNoOne', mine: 'MessagesDidMine', back: 'MessagesDidBack' },
  MessagesStatus: { pending: 'MessagesPending', done: 'MessagesDone', all: 'MessagesAll', snoozed: 'MessagesSnoozed' },
  MessagesShow: { '': 'MessagesShowEvery', unread: 'MessagesShowUnread', priority: 'MessagesShowPriority', starred: 'MessagesShowStarred', assigned: 'MessagesShowAssigned' },
  MessagesDates: { _: 'values', '': 'MessagesAnyTime', today: 'MessagesToday', yesterday: 'MessagesYesterday', between: 'MessagesBetweenDates' },      // the others: the last so many days
  MessagesGroupBy: { '': 'MessagesNewestFirst', date: 'MessagesByDate', listing: 'MessagesByProperty', source: 'MessagesByConnection', kind: 'MessagesByKind', state: 'MessagesByStatus' },
  MessagesConversationMenu: { read: 'MessagesMarkRead', snooze: 'MessagesSnooze', priority: 'MessagesPriority', star: 'MessagesStar', done: 'MessagesMarkDone', more: 'MessagesMore' },
  MessagesSnooze: { _: 'values', at: 'MessagesSnoozeCustom' },      // the others: for so many hours
  QuickReactions: { _: 'all' },      // the emoji offered first when somebody reacts to a message: whichever stand there
  // the emails Mench writes to a member, each of which they can stop (apps/7817864.reach.js). A sign-in code is not among them
  EmailsYouGet: { _: 'tips', messages: 'EmailsYouGetMessages', answers: 'EmailsYouGetAnswers', loops: 'EmailsYouGetLoops', free: 'EmailsYouGetFreeTasks', yours: 'EmailsYouGetYourTasks', requests: 'EmailsYouGetRequests', alerts: 'EmailsYouGetAlerts', told: 'EmailsYouGetTold', domains: 'EmailsYouGetDomains', newsletters: 'EmailsYouGetNewsletters', safety: 'EmailsYouGetSafety', leads: 'EmailsYouGetLeads' },
};
