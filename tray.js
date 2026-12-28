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
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // a connector described on Mench: what each line of its description says (apps/3900164.said.js)
    { handle: 'HowAConnectorWorks', name: 'How {a Connector} Works', cover: 'far fa-plug', under: [['PMSImporter', 49]], bio: 'What {an intent} says of {a connector} that has no program of its own, a line for each: which {app} it is for, where that is asked, how a key is sent, what it lists, and which of its names fills which field here.' },
    { handle: 'ConnectorSpeaksTo', name: '{Connector} Speaks To', cover: 'far fa-plug', under: [['HowAConnectorWorks', 1]], bio: 'Which {app} {a connector} is for. Behind it: the {app}, one that stands in {Connectors}.' },
    { handle: 'ConnectorAddress', name: 'It Is Asked At', cover: 'far fa-globe', under: [['HowAConnectorWorks', 2]], bio: 'Where the {app} is asked. Behind it: an address that begins with https://. Every path that is named after it stands behind this address, and a key goes to no other.' },
    { handle: 'ConnectorKey', name: 'Its Key Is Sent As', cover: 'far fa-key', under: [['HowAConnectorWorks', 3]], bio: 'How a key is sent. Behind it: a header, with its name, a colon and what it says, or a question mark with a name and what it says, which then stands behind every path. A field in double braces is what whoever connects is asked for.' },
    { handle: 'ConnectorToken', name: 'It Gives a Token At', cover: 'far fa-ticket', under: [['HowAConnectorWorks', 4]], bio: 'Where the {app} gives a token for what was typed. Behind it: the path, a question mark, and the form that is sent there. The token goes with every request from then on.' },
    { handle: 'ConnectorTry', name: 'A Key Is Tried At', cover: 'far fa-circle-check', under: [['HowAConnectorWorks', 5]], bio: 'What is asked to see whether a key works. Behind it: a path. The two lines after it say what in the answer tells the account from others, and what it is called.' },
    { handle: 'ConnectorList', name: 'It Lists', cover: 'far fa-list', under: [['HowAConnectorWorks', 6]], bio: 'Something the {app} lists. Behind it: which kind of ours its rows are, such as {Listings} or {Guests}, and the path. In double braces, from is how many rows were read before, page the number of the page, next what the last answer said of the next page, and values what our {listings} hold in the field a row is found by. The lines after it say how its rows are read.' },
    { handle: 'ConnectorRows', name: 'Its Rows Are In', cover: 'far fa-table-list', under: [['HowAConnectorWorks', 7]], bio: 'Where in an answer the rows are. Behind it: what the {app} calls it, with a dot where it lies deeper. Without this line the answer itself is the list.' },
    { handle: 'ConnectorRowID', name: 'A Row Is Known By', cover: 'far fa-fingerprint', under: [['HowAConnectorWorks', 8]], bio: 'What tells one row from every other. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorRowName', name: 'A Row Is Called', cover: 'far fa-tag', under: [['HowAConnectorWorks', 9]], bio: 'What a row is called where it is shown before it is brought in. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorNext', name: 'The Next Page Is In', cover: 'far fa-forward', under: [['HowAConnectorWorks', 10]], bio: 'Where an answer says the next page. Behind it: what the {app} calls it. It holds an address, or a word that goes into the path.' },
    { handle: 'ConnectorEvery', name: 'Minutes Between Its Readings', cover: 'far fa-clock', under: [['HowAConnectorWorks', 11]], bio: 'How long lies between two readings of a list. Behind it: how many minutes.' },
    { handle: 'ConnectorFinds', name: 'A Row Is Found By', cover: 'far fa-magnifying-glass', under: [['HowAConnectorWorks', 12]], bio: 'For {an app} that has no {listings} of its own: which row is about which of ours. Behind it: the fields that hold a number here, then what the {app} calls that number. What the row says is written on the {listing} that holds it.' },
    { handle: 'ConnectorWhere', name: 'Only For', cover: 'far fa-location-dot', under: [['HowAConnectorWorks', 13]], bio: 'Which of our {listings} a list is about. Behind it: a field, and what it holds, such as a city.' },
    { handle: 'ConnectorUnknown', name: 'Where It Has No Row', cover: 'far fa-circle-question', under: [['HowAConnectorWorks', 14]], bio: 'What is said of {a listing} it was asked about and has nothing on. Behind it: a field, and the words that are written there.' },
    { handle: 'ConnectorLookUp', name: '{An AI Model} May Look Up', cover: 'far fa-book-open', under: [['HowAConnectorWorks', 15]], bio: 'What {an AI model} may look up there. Behind it: a path, then in a few words what it finds, and what each name in double braces stands for. A question mark after a name says that it may be left out.' },
    { handle: 'ConnectorStep', name: 'To Have a Key', cover: 'far fa-list-ol', under: [['HowAConnectorWorks', 16]], bio: 'What whoever connects does to have a key. Behind it: one step. A line for each, in their order.' },
    { handle: 'PagesOfADescribedList', name: 'Pages of a Described List', cover: 'far fa-hashtag', under: [['HospitalityLimits', 103, '400']], bio: 'How many pages of one list {a connector} described on {Mench} reads at most, should {an app} never say which one is the last.' },
    { handle: 'ValuesAskedForAtOnce', name: 'Numbers Asked About at Once', cover: 'far fa-hashtag', under: [['HospitalityLimits', 104, '40']], bio: 'About how many numbers, such as those of {licenses}, {a connector} asks in one request.' },
    { handle: 'MinutesBetweenReadingsOfAList', name: 'Minutes Between Readings of a List', cover: 'far fa-hashtag', under: [['HospitalityLimits', 105, '60']], bio: 'How many minutes lie between two readings of a list where {a connector} described on {Mench} says nothing else.' },
    // what the city says of the license of a listing (portfolio.js, licenses)
    { handle: 'CityLicenseState', name: 'City {License} Status', cover: 'far fa-building-columns', under: [['PMSListingProfile', 72], ['DynamicInputField'], [ID.DATA_TEXT], ['PrivateValues']], bio: 'What the city\'s own list says of the {license} of {a listing}: that it stands, that it waits, or that the list has no such number.' },
    { handle: 'CityLicenseUntil', name: 'City {License} Ends', cover: 'far fa-calendar', under: [['PMSListingProfile', 73], ['DynamicInputField'], [ID.DATA_DATE], ['PrivateValues']], bio: 'The last day of the {license} of {a listing}, as the city has it.' },
    { handle: 'CityLicenseHolder', name: 'City {License} Holder', cover: 'far fa-id-card', under: [['PMSListingProfile', 74], ['DynamicInputField'], [ID.DATA_TEXT], ['PrivateValues']], bio: 'Who holds the {license} of {a listing}, as the city has it.' },
    { handle: 'LicensesShowNotValidAtTheCity', name: 'Not Valid at the City', cover: 'far fa-building-columns', under: [['LicensesShow', 10]], bio: 'The {listings} whose {license} the city says does not stand: it waits, it was cancelled, or the city has no such number. Said where the list of a city is connected.' },
    { handle: 'VancouverLicenses', name: 'City of Vancouver Licenses', cover: 'https://icons.duckduckgo.com/ip3/vancouver.ca.ico', under: [['ResearchApps', 32]], bio: 'The business {licenses} of Vancouver, as the city lists them for everyone and renews them once a day. Each {listing} there that holds {a license} number is told what the city says of it: whether it stands, its last day, and who holds it. Nothing to sign in to and no key to paste.' },
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // a connector may be described by an intent (apps/3900164.said.js)
    { intent: 'ConnectWhatYouUse', by: '', was: 'What cannot be connected yet can be asked for.', now: 'What cannot be connected yet can be asked for, or described in {an intent}: #DescribeAConnector.' },
    { handle: 'MayApproveConnectors', was: 'Say yes or no to a connector that members ask for, so that it is built.', now: 'Say yes or no to {a connector} that {members} ask for, so that it is built, and say in {an intent} how {an app} is asked and where its key is sent.' },
    // what the city says of a license (portfolio.js, licenses)
    { intent: 'KeepEveryLicenseRight', by: '', was: '- Change a number here, and it is sent to your booking system', now: '- For a home in Vancouver, the city itself says whether its {license} stands, its last day and who holds it. Connect City of Vancouver Licenses in {Connectors}: there is nothing to paste.\n- Change a number here, and it is sent to your booking system' },
    { intent: 'KnowWhatOtherServicesMean', by: '', was: 'a caller hides their number: anonymous,', now: 'a license stands: issued, active, valid, current, approved\na caller hides their number: anonymous,' },
    // the left menu of the site that is called Records now
    // what a left menu is, whose it is and what stands in it (leftmenu.js)
    { handle: 'LeftMenu', was: "The menu at the left of every page: its entries and its buttons, in order. An entry is an app with a view, something to open: a connector, a skill or a loop alone is in no menu. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member's own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, the second one, for every member who may open its app); fold, the control that folds the menu; foot, listed at its foot.",
      now: "The {left menu} of everyone whose {site} or {space} has none of its own. What stands under it, in order, is the menu: its {apps}, then its {widgets}. {An app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu. {Members} pin {apps}, {intents} and {entities} over the one they have, and sort them all." },
    { handle: 'SiteLeftMenus', was: "The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is an entity named after its site: the apps placed under it, in the order of their numbers, are the order of that site's menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own. An intent or an entity placed under one stands in that menu with the app that opens it.",
      now: 'The {left menus} of {sites}, one for each {site} that has its own. Each is {an entity} named after its {site}: what stands under it, in the order of its numbers, is the menu of everyone there with none closer to them, its {apps}, {intents} and {entities}, then its {widgets}.' },
    { handle: 'PersonalLeftMenus', was: "The left menus members made for themselves, one for each site they shaped it on. Each is an entity named after its member and its site; the apps placed under it, in the order of their numbers, are that member's left menu there. An intent or an entity placed under one stands in that menu with the app that opens it. Open the cog at the foot of the open menu to make yours.",
      now: 'What {members} pinned and sorted in their {left menus}, one for each {site} they did it on. Each is {an entity} named after its {member} and its {site}, and holds what they changed of the menu they have there: the {apps}, {intents} and {entities} they pinned, and where they put things. Pin from the three dots of {an intent} or {an entity}, and sort with the cog at the foot of the menu.' },
    { handle: 'DefaultLeftMenu', was: "The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site's follows and blocks on the ledger.",
      now: 'The {left menu} of everyone who opens this {site}: its {apps}, {intents} and {entities}, in order, and its {widgets}. {Members} pin and sort over it.' },
    { handle: 'LeftMenuEditor', was: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, entities and intents in it, in one order, and the widgets under them.',
      now: 'The window that changes {a left menu}, opened by any {member} from the cog at the foot of the menu: the {apps}, {intents} and {entities} in it, in one order, and for who may choose them the {widgets} under them.' },
    { handle: 'LeftMenuWidgets', was: 'One whose link here says "on" is shown until a member turns it off; any other is shown once a member turns it on, for themselves, on that site.', now: 'One placed under {a left menu} is on in that menu. Under {Left Menu} itself it is on for everyone whose {site} or {space} says nothing else.' },
    { handle: 'MayChangeMenus', was: 'Customize the Left Menu\nPut apps, entities, intents and widgets in an order of their own in their left menu.', now: 'Change Any {Left Menu}\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it.' },
    { handle: 'FoldMenu', was: 'The choice is kept in the browser.', now: 'The choice goes with you to every device.' },
    { intent: 'ChooseYourMenu', was: "A site's menu shows the apps the site follows. Members who were given it, as Superpowers says, put apps, people, intents and widgets in an order of their own, with the cog at the foot of the menu. While theirs differs from the site's, the window it opens has Reset to default. To be in a menu",
      now: "What you open often belongs in your {left menu}. Press the three dots beside any {intent} or any {entity}, {an app} among them, and pin it there. Then put it in its place among your {apps}: carry it up or down with the mouse, or press the cog at the foot of the menu, on a phone too. What the {site} puts in its menu later still reaches you. While yours differs from the {site}'s, the window of the cog has Reset to default. To be in a menu" },
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on {Mench} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // a connector described on Mench: how it is written, and the first of them, the city's list of licenses (apps/3900164.said.js)
    { key: 'DescribeAConnector', by: '', after: 'ChangeTheSiteOnItsLedger', title: 'Make {a connector} without code', refs: ['PMSImporter'], leads: ['SeeWhatTheCitySaysOfEachLicense'],
      words: '{An app} in {Connectors} that cannot be connected yet is given its {connector} by {an intent}. It says where the {app} is asked, how a key is sent, what the {app} lists, and which of its names fills which field here. {Mench} does the rest: it asks whoever connects for the key, tries it, brings the lists in and keeps them up to date, and lets {an AI model} look things up.\n\nEach line begins with one of these, and what follows says the rest. The lines after a list belong to it, and so do our own fields, each with what the {app} calls it.\n\n@@HowAConnectorWorks\n@@SourceList\n\n- It only reads. Nothing is changed at {an app} by {a connector} made this way.\n- It counts where somebody who may approve {connectors} wrote it and was the last to change it, on the {site} itself. Nobody else says where a key is sent.\n- A key goes to the address it names, and to no other. Where that address is changed, everyone who gave a key is asked for it again before it goes there.\n- What in it cannot work is said as it is saved, and the {connector} goes on as it was until then.' },
    { key: 'SeeWhatTheCitySaysOfEachLicense', by: '', title: 'See what the city says of each {license}, so that none ends unseen', refs: ['PMSImporter'],
      words: 'The city lists every business {license} for everyone, and renews that list once a day. What it says of the number {a listing} holds is written on that {listing}, and {Licenses} shows it: whether the {license} stands, its last day, and who holds it.\n\n@@ConnectorSpeaksTo @@VancouverLicenses\n@@ConnectorAddress https://opendata.vancouver.ca/api/explore/v2.1/catalog/datasets/business-licences\n@@ConnectorList @@Listings /records?limit=100&offset={{from}}&where=licencenumber in ("{{values}}")&order_by=licencersn\n@@ConnectorRows results\n@@ConnectorFinds @@PMSBookingLicenseNumber, @@PMSLicenseNumber licencenumber\n@@ConnectorWhere @@PMSCity Vancouver\n@@ConnectorUnknown @@CityLicenseState Not on the list\n@@ConnectorEvery 720\n@@CityLicenseState status\n@@CityLicenseUntil expireddate\n@@CityLicenseHolder businessname, businesstradename' },
  ]
};
