// App 7694844 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ShareHowMuch: { chat: 'ShareHowMuchTheWholeConversationItIsIn', run: 'ShareHowMuchThisNoteAndEverythingUnderIt', intent: 'ShareHowMuchThisNoteOnly' },
  ShareWith: { me: 'ShareWithOnlyYou', space: 'ShareWithATeam', people: 'ShareWithNamedPeople', link: 'ShareWithAnyoneWithItsLink', everyone: 'ShareWithEveryone' },
  WhoCanReadIt: { _: 'names', '1': 'WhoCanReadItOnlyYou', '0': 'WhoCanReadItEveryone' },
};
