// App 3900164 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ConnectionStages: { _: 'names', errors: 'ConnectionStagesConnectionErrors', initiating: 'ConnectionStagesInitiating', live: 'ConnectionStagesLiveConnections' },
  ConnectorPermissions: { _: 'names', none: 'ConnectorNone', read: 'ConnectorRead', write: 'ConnectorReadWrite' },      // what a connection may do: with each kind of thing it reads, and with all of them as one choice
  HowFarBack: { _: 'names values' },      // each so many days
  PhoneAnsweredHere: { _: 'names', chats: 'PhoneAnsweredHereAnsweredOnMench', assistant: 'PMSAssistant', texts: 'PhoneAnsweredHereTextsAnsweredOnMench',
    calls: 'PhoneAnsweredHereCallsAnsweredOnMench' },
  ChangeColumns: { _: 'names', now: 'ChangeColumnsNow', after: 'ChangeColumnsAfter' },
};
