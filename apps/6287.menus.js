// The menus of Marketplace (apps/6287.js), as Mench lists them: what the code calls each choice, and the handle its entity was born with
// (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // Its tabs: what shows something of Mench, what connects a service, who does a kind of work with them, what can be done with them, what Mench does again and again by itself, and what is to be reached (all but `views`, the apps, go by the key of the page each had: TAB_OF,
  // page/start.js). It opens on the first
  AppsTabs: { _: 'names', views: 'AppViews', pms: 'PMSImporter', customagents: 'CustomAgents', skills: 'Skill', loops: 'Loops', goals: 'Goals', rules: 'RulesThatAreSkills' },
  // how each stands, the first of what narrows a tab: every one, those in use, those that ask for their member, and what somebody or an AI model suggests, which waits for a yes
  AppStatuses: { _: 'names', all: 'AppsTabsAll', active: 'ActiveApps', attention: 'AppsNeedingAttention', suggested: 'PendingSkills' },
  // in which order the agents stand, where it is not by their groups
  AgentsOrder: { _: 'names', '': 'AgentsOrderByGroup', taken: 'AgentsOrderMostAdopted', right: 'AgentsOrderMostOftenRight', reached: 'AgentsOrderMostGoalsReached', answers: 'AgentsOrderMostAsked' },
  // what a field of a new app can hold (apps/7938657.js, HOLDS), in the window that makes one
  AppAsks: { _: 'tips', text: 'AppAsksText', number: 'AppAsksNumber', date: 'AppAsksDate', url: 'AppAsksWebAddress', choice: 'AppAsksChoice', several: 'AppAsksSeveral', listing: 'AppAsksListing', photo: 'AppAsksPhoto' },
  // what the page of an app says of each, a line for each fact, and the same lines whatever it does
  AppFacts: { does: 'AppFactsFunctions', group: 'AppFactsCategory', address: 'AppFactsAddress', takes: 'AppFactsOpensWith', who: 'AppFactsOpenTo', by: 'AppFactsMadeBy', since: 'AppFactsSince', mench: 'AppFactsOnMench', code: 'AppFactsCode' }
};
