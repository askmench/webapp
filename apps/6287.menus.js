// The menus of Apps, the App Store (apps/6287.js), as Mench lists them: what the code calls each choice, and the handle its entity was born with
// (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // Its tabs: every app, then what connects a service, what shows something of Mench, what can be done with them, and what Mench does again and again by itself (all but Views go by the key of the page each had: TAB_OF, page/start.js)
  AppsTabs: { _: 'names', apps: 'AppsTabsAll', pms: 'PMSImporter', views: 'AppViews', skills: 'Skill', loops: 'Loops' },
  // how each stands, the first of what narrows a tab: every one, those in use, those that ask for their member, and what somebody or an AI model suggests, which waits for a yes
  AppStatuses: { _: 'names', all: 'AppsTabsAll', active: 'ActiveApps', attention: 'AppsNeedingAttention', suggested: 'PendingSkills' },
  // what the page of an app says of each, a line for each fact, and the same lines whatever it does
  AppFacts: { does: 'AppFactsFunctions', group: 'AppFactsCategory', address: 'AppFactsAddress', takes: 'AppFactsOpensWith', who: 'AppFactsOpenTo', by: 'AppFactsMadeBy', since: 'AppFactsSince', mench: 'AppFactsOnMench', code: 'AppFactsCode' }
};
