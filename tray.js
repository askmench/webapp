// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities the ledger holds already
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    { handle: 'NotificationTabs', name: 'Tabs of Notifications', cover: 'far fa-table-columns', under: [['NotificationsMenus', 2]], bio: 'The tabs of {Notifications}: what others did that concerns a {member}, and what is at work for them.' },
    { handle: 'WhatsNew', name: "What's New", cover: 'far fa-bell', under: [['NotificationTabs', 1]], bio: 'What others did that concerns you.' },
    { handle: 'AtWork', name: 'At Work', cover: 'far fa-list-check', under: [['NotificationTabs', 2]], bio: 'What waits for your word, what is being done for you, what did not work and what is done: questions to {AI models}, {loops}, {connections}, and people who wait for you.' },
    { handle: 'AtWorkStates', name: 'What At Work tells', cover: 'far fa-list-ul', under: [['NotificationsMenus', 3]], bio: 'The parts of At Work, in the order they are shown.' },
    { handle: 'AtWorkStatesWaitsForYou', name: 'Waits for You', cover: 'far fa-hand', under: [['AtWorkStates', 1]], bio: 'Nothing waits for you.' },
    { handle: 'AtWorkStatesUnderWay', name: 'Under Way', cover: 'far fa-spinner', under: [['AtWorkStates', 2]], bio: 'What is being done at this moment.' },
    { handle: 'AtWorkStatesDidNotWork', name: 'Did Not Work', cover: 'far fa-triangle-exclamation', under: [['AtWorkStates', 3]], bio: 'What did not come in the last days, and why.' },
    { handle: 'AtWorkStatesDone', name: 'Done', cover: 'far fa-circle-check', under: [['AtWorkStates', 4]], bio: 'What came of it in the last day.' },
    { handle: 'DaysWhatFailedIsShown', name: 'Days What Did Not Work Is Shown', cover: 'far fa-calendar', under: [['PageLimits', 90, '7']], bio: 'For how many days At Work shows an answer that did not come.' },
    { handle: 'HoursWhatIsDoneIsShown', name: 'Hours What Is Done Is Shown', cover: 'far fa-stopwatch', under: [['PageLimits', 91, '24']], bio: 'For how many hours At Work shows what is done.' },
    { handle: 'LinesOfWorkAtOnce', name: 'Lines of Work at Once', cover: 'far fa-list-ul', under: [['PageLimits', 92, '60']], bio: 'How many lines each part of At Work shows.' },
    { handle: 'DeviceKinds', name: 'Kinds of devices', cover: 'far fa-mobile', under: [['NotificationsMenus', 4]], bio: 'What a phone or a computer a {member} is told on is called.' },
    { handle: 'DeviceKindsIPhone', name: 'iPhone', cover: 'fab fa-apple', under: [['DeviceKinds', 1]], bio: 'A phone of Apple.' },
    { handle: 'DeviceKindsIPad', name: 'iPad', cover: 'fab fa-apple', under: [['DeviceKinds', 2]], bio: 'A tablet of Apple.' },
    { handle: 'DeviceKindsAndroid', name: 'Android', cover: 'fab fa-android', under: [['DeviceKinds', 3]], bio: 'A phone or a tablet that runs Android.' },
    { handle: 'DeviceKindsMac', name: 'Mac', cover: 'fab fa-apple', under: [['DeviceKinds', 4]], bio: 'A computer of Apple.' },
    { handle: 'DeviceKindsWindows', name: 'Windows', cover: 'fab fa-windows', under: [['DeviceKinds', 5]], bio: 'A computer that runs Windows.' },
    { handle: 'DeviceKindsOther', name: 'Another device', cover: 'far fa-mobile', under: [['DeviceKinds', 6]], bio: 'Any other phone or computer.' },
    { handle: 'PhonesToTell', name: 'Devices That Are Told', cover: 'far fa-mobile', under: [['PrivateValues', null, '']], bio: 'The phones and computers a {member} chose to be told on while {Mench} is not open there. The value of each link holds the address its browser gave for it, which nobody is shown.' },
    { handle: 'DevicesToTell', name: 'Devices to Tell', cover: 'far fa-mobile', under: [['MemberLimits', 90, '8']], bio: 'How many phones and computers one {member} can be told on.' },
    { handle: 'HoursADeviceIsWaitedFor', name: 'Hours a Device Is Waited For', cover: 'far fa-stopwatch', under: [['MemberLimits', 91, '12']], bio: 'How long a message waits for a phone or a computer that is off.' },
    { handle: 'RatingsAveragedAtATime', name: "{Ratings} Averaged at a Time", cover: 'far fa-star', under: [['HospitalityLimits', 90, '10, 100, 1000']], bio: "How many of the latest {ratings} make up {a rating}: each number is one of the choices in Channels, with a comma between them. Another number added here is one more choice." },
    { handle: 'DaysOfCheckoutsToChooseFrom', name: "Days of Checkouts to Choose From", cover: 'far fa-broom', under: [['HospitalityLimits', 91, '7, 14, 30, 60']], bio: "How many days ahead the checkouts of Task Mapper can be shown: each number is one of the choices, with a comma between them. Another number added here is one more choice." }
  ],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
