// App 3897375 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  TaskMenu: { _: 'names', edit: 'TaskMenuEditTask', duplicate: 'TaskMenuDuplicate', copyHashtag: 'CopyHashtag', leave: 'TaskMenuStepOffThisTask', workspace: 'workspace',
    people: 'TaskMenuGivenTo', start: 'StartAfter', due: 'DueDate', unarchive: 'TaskMenuBringBack', archive: 'TaskMenuArchive', delete: 'TaskMenuDelete' },
  TaskTeamMenu: { edit: 'TaskTeamMenuEdit', duplicate: 'TaskTeamMenuDuplicate', copyHandle: 'CopyHandle', unarchive: 'TaskTeamMenuBringBack', archive: 'TaskTeamMenuArchive',
    delete: 'TaskTeamMenuDelete' },
  TasksSelected: { state: 'TaskStatus', due: 'DueDate', people: 'TasksSelectedGivenTo', workspace: 'workspace', unarchive: 'TasksSelectedBringBack', archive: 'TasksSelectedArchive' },
};
