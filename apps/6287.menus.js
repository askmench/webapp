// The menus of Apps, the App Store (apps/6287.js), as the ledger lists them: what the code calls each choice, and the handle its entity was born with
// (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // Its tabs: every app, then each function an app can have. The three that were apps by themselves go by the key of the page they had (TAB_OF, page/start.js)
  AppsTabs: { _: 'names tips', apps: 'AppsTabsAll', pms: 'PMSImporter', views: 'AppViews', skills: 'Skill', loops: 'Loops' },
  // where a connector stands: connected, ready to be, or one that has to be asked for first
  ConnectorStands: { _: 'names tips', connected: 'ConnectorStandsConnected', ready: 'ConnectorStandsReady', signin: 'ConnectorStandsSignIn', request: 'ConnectorStandsOnRequest' },
  // what the page of an app says of each, a line for each fact, and the same lines whatever it does
  AppFacts: { does: 'AppFactsFunctions', group: 'AppFactsCategory', address: 'AppFactsAddress', takes: 'AppFactsOpensWith', who: 'AppFactsOpenTo', by: 'AppFactsMadeBy', since: 'AppFactsSince', ledger: 'AppFactsLedger' }
};
