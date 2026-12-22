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
};
