// App 3900164 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  ConnectionStages: { _: 'names', errors: 'ConnectionStagesConnectionErrors', initiating: 'ConnectionStagesInitiating', live: 'ConnectionStagesLiveConnections' },
  ConnectorPermissions: { none: 'ConnectorNone', read: 'ConnectorRead', write: 'ConnectorReadWrite' },      // what may be done with each kind of thing a connection reads
  ConnectorLevels: { _: 'names tips', read: 'ConnectorLevelsRead', answer: 'ConnectorLevelsAnswer', change: 'ConnectorLevelsChange', both: 'ConnectorLevelsBoth' },      // what a connection may do, as one choice
  HowFarBack: { _: 'names values' },      // each so many days
  PhoneAnsweredHere: { _: 'names', chats: 'PhoneAnsweredHereAnsweredOnMench', assistant: 'PMSAssistant', texts: 'PhoneAnsweredHereTextsAnsweredOnMench',
    calls: 'PhoneAnsweredHereCallsAnsweredOnMench' },
  ChangeColumns: { _: 'names', now: 'ChangeColumnsNow', after: 'ChangeColumnsAfter' },
};
