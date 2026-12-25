// App 3898351 on mench.com: Notifications. Its menus: under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are the ledger's (menus.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // the tabs of the app (TABS, page/start.js), and what At Work is told in (apps/3898351.work.js)
  NotificationTabs: { news: 'WhatsNew', work: 'AtWork' },
  DeviceKinds: { _: 'names', iphone: 'DeviceKindsIPhone', ipad: 'DeviceKindsIPad', android: 'DeviceKindsAndroid', mac: 'DeviceKindsMac', windows: 'DeviceKindsWindows', other: 'DeviceKindsOther' },
  AtWorkStates: { _: 'tips', waits: 'AtWorkStatesWaitsForYou', now: 'AtWorkStatesUnderWay', failed: 'AtWorkStatesDidNotWork', done: 'AtWorkStatesDone' },
  // the emails Mench writes to a member, each of which they can stop (reach.js). A sign-in code is not among them
  EmailsYouGet: { _: 'tips', messages: 'EmailsYouGetMessages', answers: 'EmailsYouGetAnswers', loops: 'EmailsYouGetLoops', requests: 'EmailsYouGetRequests', alerts: 'EmailsYouGetAlerts', domains: 'EmailsYouGetDomains', newsletters: 'EmailsYouGetNewsletters', safety: 'EmailsYouGetSafety' },
};
