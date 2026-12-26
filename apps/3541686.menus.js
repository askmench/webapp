// App 3541686 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  MessagesEvery: { _: 'names', listing: 'MessagesEveryEveryProperty', kind: 'MessagesEveryEveryKind', assignee: 'MessagesEveryAnyoneOrNoOne', source: 'MessagesEveryAllSources' },
  MessagesPicked: { _: 'names', done: 'MessagesPickedMarkAsDone', pending: 'MessagesPickedMarkAsPending', read: 'MessagesPickedMarkAsRead',
    unread: 'MessagesPickedMarkAsUnread', priority: 'MessagesPriority', star: 'MessagesStar', snooze: 'MessagesSnooze' },
  MessagesDid: { _: 'names', read: 'MessagesDidMarkedAsRead', unread: 'MessagesDidMarkedAsUnread', priority: 'MessagesDidFlaggedAsAPriority',
    unpriority: 'MessagesDidNotAPriorityAnyMore', star: 'MessagesDidStarred', unstar: 'MessagesDidUnstarred', snooze: 'MessagesDidSnoozedUntil',
    unsnooze: 'MessagesDidTheSnoozeIsOver', assign: 'MessagesDidAssigned', unassign: 'MessagesDidAssignedToNoOne' },
  MessagesStatus: { pending: 'MessagesPending', done: 'MessagesDone', all: 'MessagesAll', snoozed: 'MessagesSnoozed' },
  MessagesShow: { '': 'MessagesShowEvery', unread: 'MessagesShowUnread', priority: 'MessagesShowPriority', starred: 'MessagesShowStarred', assigned: 'MessagesShowAssigned' },
  MessagesDates: { _: 'values', '': 'MessagesAnyTime', today: 'MessagesToday', yesterday: 'MessagesYesterday', between: 'MessagesBetweenDates' },      // the others: the last so many days
  MessagesGroupBy: { '': 'MessagesNewestFirst', date: 'MessagesByDate', listing: 'MessagesByProperty', source: 'MessagesByConnection', kind: 'MessagesByKind', state: 'MessagesByStatus' },
  MessagesConversationMenu: { read: 'MessagesMarkRead', snooze: 'MessagesSnooze', priority: 'MessagesPriority', star: 'MessagesStar', done: 'MessagesMarkDone', more: 'MessagesMore' },
  MessagesSnooze: { _: 'values', at: 'MessagesSnoozeCustom' },      // the others: for so many hours
};
