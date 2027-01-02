// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The one shape every PMS is brought into. An adapter
// (apps/43017.js) turns what its PMS answers into records of this shape; apps/3900164.pmsimport.js writes them.
// Nothing here is a table: every kind, profile, field and choice below is an entity on Mench, found by the handle it was
// born with. What each is called, how it looks and what it says of itself are Mench's; here is how the code reads them.
//
//   a kind       what a record is (@Listings, @Guests, @Reservations): a dynamic entity, so whatever is placed under it
//                takes on its profiles (apps/42145.js)
//   a profile    the fields a kind is asked: an entity under @DynamicProfiles that lists them in order
//   a field      an entity under @FormSettings with a data type. Its value on one object is the value of the link that
//                places the object under the field, a private value. A field is one entity whatever kind uses it: a listing's
//                city and a guest's city are the same @PMSCity
//   a choice     a field whose answers are entities (a status, a channel, a tag, an amenity): the object is placed under
//                the option. Options a PMS brings that Mench does not hold yet are written as they are met
//   one of a list   a choice of all that stands on a list of Mench (a currency, a language), which its type names. Here it is a field like
//                the others: an app says it in a word, and the object is placed under what the word names (apps/3900164.named.js)
//   one that holds several   a field in which an app says several things of one (the pictures of a home): Mench lists them under @SaidOneByOne, and
//                each is a link of its own, with its place for its number (apps/3900164.several.js)
//   an object    an entity with a random handle and its kind's name, cover and description: what it is called, who it is
//                and every detail are private values, so a list of Mench says that a guest exists and nothing about them
//   an intent    what somebody means to do, ask or say (a task, a conversation, an order), limited to the connection: its first line what
//                it is called, then a line for each thing it names and each of its fields, then its words
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const ID = require('../ids'), born = require('../born'), mench = require('../interactions'), { made } = require('../memory'), { UNDER } = require('../listorder'), { LIST: SEVERAL } = require('../onebyone');

const TYPE = { text: ID.DATA_TEXT, url: ID.DATA_URL, decimal: ID.DATA_DECIMAL, time: ID.DATA_TIME, date: ID.DATA_DATE, phone: ID.DATA_PHONE, email: ID.DATA_EMAIL, one: ID.DATA_SINGLE, many: ID.DATA_MULTI };
// How an option of a choice is written that an account brings and Mench does not hold yet: the word its handle begins with, and what it says of itself
const NEW = {
  ListingType: ['ListingType', () => Sx('SayAWayAListingIsBuilt486n', "A way {a listing} is built.")],
  PropertyType: ['PropertyType', () => Sx('SayAKindOfPropertyAListingCanBe6nld', "A kind of property {a listing} can be.")],
  RoomType: ['RoomType', () => Sx('SayHowMuchOfAPropertyAGuestGets1yhr', "How much of a property {a guest} gets.")],
  ReservationStatus: ['Reservation', () => Sx('SayAStateAReservationCanBeIn4e0i', "A state {a reservation} can be in.")],
  UpdateSchedule: ['PMSUpdate', () => Sx('SayHowOftenAPMSConnectionIsUpdatedByItself3ptr', "How often {a PMS} {connection} is updated by itself.")],
  ListingTags: ['Tag', () => Sx('SayATagAnOperatorGroupsListingsByInTheirPMS8o2v', "A tag an operator groups {listings} by in their {PMS}.")],
  Amenities: ['Amenity', () => Sx('SaySomethingAListingOffersItsGuests0446', "Something {a listing} offers its {guests}.")],
  Channels: ['Channel', () => Sx('SayAWayReservationsReachAPMS465w', "A way {reservations} reach {a PMS}.")] };

// What each kind is on Mench. `as`: an object (an opaque entity), an intent, an option (a named entity under a choice), a field
// (a named entity that is itself a field), a part (fields on another kind's records), or self (values on the connection). Who or what
// something is, is an entity: a person, a home, a company, a payment. What somebody means to do, ask or say is an intent: a task, a
// conversation, an order, a ticket, a meeting. Which of the two it is, is Mench's to say for every kind this code has no ways of its own
// for (`either`): the ones placed under @KeptAsIntents are intents, and any other an entity (take, below). `rel`: what an object is placed under, by
// the kind of the other one; `over` turns it around (a complex holds its listings). `title` and `sub`: the fields an
// object is called by where its owner reads it.
//
// How what is brought in is tied together:
//   a listing        under each of its owners, under the multi-unit it is a unit of, under each tag, amenity and channel
//                    it has, under its type, its property type and its room type; a complex holds its listings
//   a booking        under its guest, its status and its channel, and under every listing it names: the unit it was
//                    given and the multi-unit that unit belongs to, both
//   a task, a conversation, a review
//                    name (reference) the listings, bookings, guests and team entities they are about. One that names a
//                    booking names that booking's listings and guest too, and one that names a unit names its
//                    multi-unit, whether the PMS repeated them or not: so a conversation is found from its booking,
//                    from the listing itself and from the guest
//   a saved reply    names the listings it is kept for
const KINDS = {
  PMSAccount: { as: 'self', profiles: ['PMSAccountProfile'], title: ['AccountName'] },
  // the fields an operator added in their PMS, two kinds of them: on a listing, and on a booking. `of`: the kind whose
  // records hold their values, and `also` one whose records may hold them too: what a booking's field says on a listing is what the
  // bookings of that listing begin with
  ListingCustomFields: { as: 'field', of: 'Listings', prefix: 'CustomField', about: () => Sx('SayAFieldAnOperatorAddedToListingsInTheirPMS47e3', "A field an operator added to {listings} in their {PMS}.") },
  ReservationCustomFields: { as: 'field', of: 'Reservations', also: 'Listings', prefix: 'ReservationField', about: () => Sx('SayAFieldAnOperatorAddedToReservationsInTheirPM041k', "A field an operator added to {reservations} in their {PMS}.") },
  ListingTags: { as: 'option', choice: 'ListingTags' },
  Amenities: { as: 'option', choice: 'Amenities' },
  Channels: { as: 'option', choice: 'Channels' },
  HomeOwners: { as: 'object', one: () => Sx('SayHomeOwner1giq', "{Home Owner}"), people: true, group: 'people', profiles: ['PMSPersonProfile', 'PMSOwnerProfile'], title: ['FullName', 'BusinessName', 'Email'], sub: ['Email', 'Phone'],
    about: () => Sx('SayAnOwnerOfAListingAPMSManagesWhoTheyAreIsShow1a91', "An owner of {a listing} {a PMS} manages. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  TeamUsers: { as: 'object', one: () => Sx('SayTeammate', "{Teammate}"), people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Email'], sub: ['JobTitle', 'Email'],
    about: () => Sx('SayAPersonWhoWorksInAPMSAccountWhoTheyAreIsShow5p65', "A person who works in {a PMS} account. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  // somebody an app knows (a customer, a lead, a subscriber), and whoever writes to a connected phone number, WhatsApp or mailbox and is known as nobody else yet (apps/3900164.pmsimport.js)
  PhoneBook: { as: 'object', one: () => Sx('SayContact', "Contact"), people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Company', 'Email'], sub: ['Company', 'Phone'],
    about: () => Sx('SaySomebodyAConnectedAppKnowsOrWhoWroteToOrCall8tjl', "Somebody a connected {app} knows, or who wrote to or called a connected number or mailbox. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  Listings: { as: 'object', one: () => Sx('SayListing', "{Listing}"), group: 'properties', profiles: ['PMSListingProfile'], title: ['Nickname', 'Title'], sub: ['City', 'Title'], custom: true,
    rel: { HomeOwners: {}, Listings: {} },
    about: () => Sx('SayAListingAPMSHoldsWhatItIsCalledWhereItIsAndE2bt1', "{A listing} {a PMS} holds. What it is called, where it is and everything else about it are shown to the {members} of the {connection} that brought it in.") },
  // A part of another kind's records: its own None, Read, or Read and write, read by itself, and written as fields of the
  // records of `of` that its connection brought in. The kind `of` never writes these fields, nor takes them back.
  PMSLicenses: { as: 'part', of: 'Listings', one: () => Sx('SayLicense', "{License}"), keys: ['LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration'],
    about: () => Sx('SayTheLicenseAListingCarriesInThePMSItsOwnLicen55uy', "The {license} {a listing} carries in the {PMS}: its own {license} number, what {Booking.com} was given, and where its registration stands with {Airbnb}.") },
  // the nights a listing is blocked in the PMS's calendar without a booking of its own on it, and why: Multi Calendar draws them
  // (`numbered`: what is said of one block is in a field for each part of it, and the number of the link says which block it is of: apps/43017.js, blocksRec)
  PMSBlocks: { as: 'part', of: 'Listings', one: () => Sx('SayCalendarBlock8ee5', "{Calendar} Block"), keys: ['CalendarBlocks', 'BlockedFrom', 'BlockedTo', 'BlockedReservation', 'BlockedListing', 'BlockedBecause'], numbered: true,
    about: () => Sx('SayTheNightsAListingIsBlockedInThePMSsCalendarW3qt8', "The nights {a listing} is blocked in the {PMS}'s {calendar} without {a reservation} of its own, and why.") },
  // how booked a listing is and how booked its market is, as its pricing tool counts them (3904545.js). Occupancy shows them (3900164.js)
  PMSOccupancies: { as: 'part', of: 'Listings', one: () => Sx('SayOccupancyNumbers0ul6', "Occupancy Numbers"), keys: ['OccupancyNext30', 'OccupancyMarket30', 'OccupancyNext7', 'OccupancyMarket7', 'OccupancyIndex30', 'OccupancyLastBooked', 'OccupancyPickup7', 'OccupancyPickup30', 'OccupancyAdjusted', 'PricingTags', 'PricingHidden'],
    about: () => Sx('SayHowBookedAListingIsAndHowBookedItsMarketIsAs0omu', "How booked {a listing} is and how booked its market is, as its pricing tool counts them, with the tags it has there.") },
  Complexes: { as: 'object', one: () => Sx('SayComplex', "{Complex}"), profiles: ['PMSComplexProfile'], title: ['Title', 'Nickname'], sub: ['Nickname'], rel: { Listings: { over: true } },
    about: () => Sx('SayABuildingOrAGroupOfListingsInAPMSItsNameIsSh0q5s', "A building or a group of {listings} in {a PMS}. Its name is shown to the {members} of the {connection} that brought it in.") },
  Guests: { as: 'object', one: () => Sx('SayGuest', "{Guest}"), people: true, group: 'people', profiles: ['PMSPersonProfile', 'PMSGuestProfile'], title: ['FullName', 'Email', 'Phone'], sub: ['Email', 'Phone'],
    about: () => Sx('SayAGuestInAPMSWhoTheyAreIsShownToTheMembersOfT3spl', "{A guest} in {a PMS}. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  Reservations: { as: 'object', one: () => Sx('SayReservation', "{Reservation}"), group: 'reservations', profiles: ['PMSReservationProfile'], title: ['ConfirmationCode', 'GuestName'], sub: ['GuestName', 'CheckInDate', 'CheckOutDate'], custom: true,
    rel: { Listings: {}, Guests: {} },
    about: () => Sx('SayAReservationInAPMSItsGuestItsDatesAndItsMone6rt8', "{A reservation} in {a PMS}. Its {guest}, its dates and its money are shown to the {members} of the {connection} that brought it in.") },
  // a task kept in a PMS is a task here: an intent that references @todo, in a space of its connection's own, with the state the
  // PMS gives it and when it is due. The task engine (apps/3897375.js) reads it as any other
  PMSTasks: { as: 'intent', one: () => Sx('SayPMSTask25px', "{PMS Task}"), group: 'intents', task: true, profiles: ['PMSTaskProfile'], rel: { Listings: {}, Reservations: {}, TeamUsers: {} } },
  // an intent: limited to the connection, open to the members of the connection's company and the member
  // the import is made for. `rel`: the objects it names. `fields`: the values it carries, each on a line of its own.
  // `thread`: each message is an intent of its own, written in the name of whoever sent it, and each answers the one before it. The
  // first message starts the thread and stands for the whole: it names what the thread is about, and it is what a person tags
  // @PMSConversationDone. A review is a thread too: the guest's words, then the host's answer. (`known`: the field its first intent
  // says the app's own id of it in; `thing`: a thread that is one thing by itself, and no talk with somebody)
  Conversations: { as: 'intent', one: () => Sx('SayConversation', "{Conversation}"), group: 'intents', thread: true, known: 'ConversationID', profiles: ['PMSConversationProfile'], rel: { Guests: {}, Reservations: {}, Listings: {} } },
  GuestReviews: { as: 'intent', one: () => Sx('SayGuestReview5m1k', "{Guest Review}"), group: 'intents', thread: true, thing: true, known: 'ReviewID', profiles: ['PMSReviewProfile'], rel: { Reservations: {}, Listings: {}, Guests: {} } },
  // an email thread of a connected mailbox: each email an intent of its own, in the name of whoever sent it, found on Mench
  // by their address; what the mailbox sent is the connection's own, and names whom it was sent to. Its first intent says what the mailbox knows the
  // thread by, in the field a conversation says it in: an answer from Messages is sent there
  PMSEmails: { as: 'intent', one: () => Sx('SayEmail', "Email"), group: 'intents', thread: true, way: 'email', known: 'ConversationID', profiles: ['PMSEmailProfile'], rel: {} },
  // messaging apps. A number of the account is an object like any other: what it is and where it answers are private values on
  // it. What is said through it is a thread for each person it talks with, every text, call or chat message an intent in the name
  // of whoever sent it: someone one of the member's connections already holds under that number (a guest a PMS brought in), or
  // a contact of the connection; and, for what was sent from Mench, the member or the AI model that sent it. A thread names
  // the number it runs through
  PhoneNumbers: { as: 'object', one: () => Sx('SayPhoneNumber4hia', "{Phone Number}"), profiles: ['PMSPhoneNumberProfile'], title: ['Nickname', 'VerifiedName', 'Phone'], sub: ['Phone', 'NumberType'],
    about: () => Sx('SayAPhoneNumberOfAMessagingAccountTheNumberItse62o2', "A phone number of a messaging account. The number itself and where what it receives goes are shown to the {members} of the {connection} that brought it in.") },
  // DevOps apps and coding apps. A service and a repository are objects like any other: what each is called and where it stands
  // are private values on it. Nothing of what a repository holds is written on Mench: its code is read from its service when
  // an AI app is asked about it, through the connection (apps/5699954.js)
  PMSServices: { as: 'object', one: () => Sx('SayService', "{Service}"), profiles: ['PMSServiceProfile'], title: ['Title'], sub: ['ServiceType', 'Region'],
    about: () => Sx('SayAServiceOfAHostingAccountWhatItIsCalledAndWh5y0d', "A service of a hosting account. What it is called and where it runs are shown to the {members} of the {connection} that brought it in.") },
  PMSRepositories: { as: 'object', one: () => Sx('SayRepository', "{Repository}"), profiles: ['PMSRepositoryProfile'], title: ['Title'], sub: ['Visibility', 'CodeLanguage'],
    about: () => Sx('SayARepositoryOfACodeAccountWhatItIsCalledAndWh6455', "{A repository} of a code account. What it is called and what it holds are shown to the {members} of the {connection} that brought it in.") },
  // a folder of a member's Google Drive (apps/20144.folder.js), whose documents Knowledge keeps in step: what it is called is all that is written of it here
  PMSFolders: { as: 'object', one: () => Sx('SayFolder', "Folder"), profiles: ['PMSFolderProfile'], title: ['Title'], sub: [],
    about: () => Sx('SayAFolderOfAConnectedAccountWhatItIsCalledIsSh60gj', "A folder of a connected account. What it is called is shown to the {members} of the {connection} that brought it in.") },
  // AI tool apps. A tool of an MCP server, by what it does: what it is called is its title, and the rest a line each. What a tool answers is never written on Mench: it is read from the server when an AI app is asked, through
  // the connection (apps/5699954.js, apps/5707023.js)
  PMSTools: { as: 'object', either: true, known: 'ToolName', one: () => Sx('SayTool', "{Tool}"), profiles: ['PMSToolProfile'], title: ['Title'], sub: ['ToolDoes', 'ToolName'],
    about: () => Sx('SayAToolOfAConnectedMCPServerWhatItIsCalledAndW112v', "A tool of a connected {MCP server}. What it is called and what it does are shown to the {members} of the {connection} that brought it in.") },
  // A skill of an A2A agent: what its card says of it. What the agent answers is an intent of its own, published under the intent that
  // asked (apps/5707369.a2aout.js)
  PMSAgentSkills: { as: 'object', either: true, one: () => Sx('SayAgentSkill1wwl', "{Agent Skill}"), profiles: ['PMSAgentSkillProfile'], title: ['Title'], sub: ['Tags'],
    about: () => Sx('SayASkillOfAConnectedA2AAgentWhatItIsCalledAndW27ot', "{A skill} of a connected A2A {agent}. What it is called and what it is for are shown to the {members} of the {connection} that brought it in.") },
  // Google Calendar (apps/5711512.js). A calendar is an object like any other; an event is an intent kept to
  // its connection, with when it starts and ends as dated values, which is what Calendar reads (apps/44349.js)
  PMSCalendars: { as: 'object', one: () => Sx('SayCalendar', "Calendar"), profiles: ['PMSCalendarProfile'], title: ['Title'], sub: ['Timezone', 'Visibility'],
    about: () => Sx('SayACalendarOfAConnectedAccountWhatItIsCalledIs6bki', "A calendar of a connected account. What it is called is shown to the {members} of the connection that brought it in.") },
  PMSEvents: { as: 'intent', one: () => Sx('SayEvent', "Event"), group: 'intents', known: 'EventID', profiles: ['PMSEventProfile'], rel: { PMSCalendars: {} } },
  // what came into a bank account or was paid through Stripe (apps/20144.js, apps/7930792.js, apps/20326.js), for Payout Monitor: only money that came in. `shut`: opened to whoever made the connection and to
  // whoever runs a space it is shared with, and not to the others in that space
  PMSTransactions: { as: 'object', one: () => Sx('SayTransaction', "Transaction"), profiles: ['PMSTransactionProfile'], title: ['TransactionText'], sub: ['TransactionDate', 'TransactionAmount'], shut: true,
    about: () => Sx('SayMoneyThatCameIntoAConnectedAccountHowMuchItI9tgy', "Money that came into a connected account. How much it is and what it says are shown to whoever made the {connection} that brought it in, and to nobody else.") },
  PMSTexts: { as: 'intent', one: () => Sx('SayTextConversation9wjc', "Text {Conversation}"), group: 'intents', thread: true, way: 'sms', profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // (`arrives`: its service keeps no list of them to ask for. A chat is written as it arrives, so none is ever counted as gone from the service)
  PMSWhatsApp: { as: 'intent', one: () => Sx('SayWhatsAppChat7x4a', "{WhatsApp Chat}"), group: 'intents', thread: true, arrives: true, way: 'whatsapp', profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // a saved reply is a skill: it references Mench's own skill entity, so Genie knows it for one and it names the listings it
  // is kept for, where the PMS says which
  SavedReplies: { as: 'intent', one: () => Sx('SaySavedReply8td4', "{Saved Reply}"), group: 'intents', names: ['skill', 'Skills'], profiles: ['PMSSavedReplyProfile'], rel: { Listings: {} }, most: 400 }
};
/* What any app may keep, whatever it is for (a connector described on Mench, 3900164.said.js): each an entity or an intent, as Mench says, with the fields of one profile, @AppThingProfile. A list of something none of these
   is says so with AppThings and @AppThingType. What one says it belongs to is another of these above it, or somebody or a home the same connection brought in */
const THINGS = { AppCompanies: () => Sx('SayCompany', "Company"), AppBoards: () => Sx('SayBoard', "Board"), AppProducts: () => Sx('SayProduct', "Product"), AppDevices: () => Sx('SayDevice', "Device"), AppForms: () => Sx('SayFormOrSurvey', "Form or survey"), AppCampaigns: () => Sx('SayCampaign', "Campaign"),
  AppDeals: () => Sx('SayDeal', "Deal"), AppOrders: () => Sx('SayOrder', "Order"), AppInvoices: () => Sx('SayInvoiceOrBill', "{Invoice} or bill"), AppPayments: () => Sx('SayPayment', "Payment"), AppTickets: () => Sx('SayTicket', "Ticket"), AppMeetings: () => Sx('SayAppointment', "Appointment"), AppPages: () => Sx('SayPageOrFile', "Page or file"),
  AppFormAnswers: () => Sx('SayAnswerToAForm', "Answer to a form"), AppFeedback: () => Sx('SayFeedback', "Feedback"), AppThings: () => Sx('SaySomethingElse', "Something else") };
{ const people = ['PhoneBook', 'TeamUsers', 'Guests', 'HomeOwners'], homes = ['Listings', 'Reservations'], born = Object.keys(THINGS);
  for (const [i, k] of born.entries()) KINDS[k] = { as: 'object', either: true, one: THINGS[k], profiles: ['AppThingProfile'], title: ['Title', 'AppThingNumber', 'AppThingPeople'], sub: ['AppThingStatus', 'AppThingAmount', 'AppThingStarts', 'AppThingDue'], rel: Object.fromEntries([...people, ...homes, ...born.slice(0, i)].map(x => [x, {}])),
    about: () => Sx('SaySomethingAConnectedAppKeepsWhatItSaysIsShown72uh', "Something a connected {app} keeps. What it says is shown to the {members} of the {connection} that brought it in, and to nobody else.") };
  for (const k of ['AppBoards', 'AppCompanies']) KINDS.PMSTasks.rel[k] = {}; }
// the order kinds are written in: what others point at comes first
const ORDER = ['PMSAccount', 'ListingCustomFields', 'ReservationCustomFields', 'ListingTags', 'Amenities', 'Channels', 'HomeOwners', 'TeamUsers', 'PhoneBook', 'Listings', 'PMSLicenses', 'PMSOccupancies', 'Complexes', 'Guests', 'Reservations', 'PMSBlocks', ...Object.keys(THINGS), 'PMSTasks', 'SavedReplies', 'GuestReviews', 'Conversations', 'PMSEmails',
  'PhoneNumbers', 'PMSTexts', 'PMSWhatsApp', 'PMSServices', 'PMSRepositories', 'PMSFolders', 'PMSTools', 'PMSAgentSkills', 'PMSCalendars', 'PMSEvents', 'PMSTransactions'];
// what a task is on Mench, by the handles the task engine's entities were born with
const TASK = { todo: 'todo', space: 'Workspaces', due: 'DueDate', start: 'StartAfter', states: Object.values(require('./3897375.menus').TaskStatus).slice(1) };
// what the import itself keeps on a connection, by the handles they were born with
const OWN = ('PMSImport PMSUpdate PMSStop PMSRunning PMSImportReports PMSCompanyOf PMSChangePrices PMSPriceChanges PMSChanges PMSConversationDone PMSHowFarBack PMSWebhook PMSOccupancy ' +
  'PMSLines PMSAssistant PMSSendMessage PMSCall PMSNewThread PMSActions PMSCallsWaiting').split(' ');

/* Which fields a profile asks, in which order, and the type of data each takes, are Mench's to say: read here (look), and again when an interaction changes one of them. A field is
   what stands under a profile and under a type of data; one under Single or Multiple Choice is a choice, and where that link says which list it chooses from ("@8453201") a field of that list. Its key is the handle
   it was born with, without PMS. A field taken out of a profile is written no more; it is still known, by every profile it ever stood in, so that what was written of it stays as private as it was (server.js, privateFields) */
// of the fields that hold several, those that say each of something a choice offers: how a listing stands, on each of its channels. Its line begins with what that is called
const SAYS_OF = { ChannelStatus: 'Channels' };
const fieldOf = new Map(), choiceOf = new Map(), profileOf = new Map(), byBirth = new Map(), PROFILES = [...new Set(Object.values(KINDS).flatMap(k => k.profiles || []))];
const keyOf = handle => handle.replace(/^PMS(?=[A-Z])/, ''), isChoice = type => type === 'one' || type === 'many';
// { profiles: { a profile: [its fields] }, types: { every field: its type }, lists: { a field that chooses from a list: the list, by its number }, intents: [the kinds that are intents], several: { a field that holds several things of one: the mark that stands between two of them (onebyone.js) } }, all by the handles they were born with
function take({ profiles, types, lists = {}, intents = [], several = {} }) {
  const lacks = PROFILES.filter(p => !(profiles[p] || []).length); if (lacks.length) throw new Error('Mench lists no fields under @' + lacks.join(', @'));
  fieldOf.clear(); choiceOf.clear(); profileOf.clear(); byBirth.clear();
  for (const [handle, type] of Object.entries(types)) { const key = keyOf(handle), list = isChoice(type) ? Number(lists[handle]) || 0 : 0; if (list) fieldOf.set(key, { key, handle, type: 'text', list, many: type === 'many' }); else if (isChoice(type)) choiceOf.set(key, { key, handle, many: type === 'many', prefix: (NEW[key] || [key])[0], about: (NEW[key] || [])[1] || (() => '') }); else fieldOf.set(key, { key, handle, type }); }
  for (const h of Object.keys(types)) byBirth.set(h.toLowerCase(), keyOf(h)); for (const [h, by] of Object.entries(several)) { const f = fieldOf.get(keyBorn(h)); if (f) Object.assign(f, { several: true, by: String(by || '').trim(), names: SAYS_OF[f.key] || '' }); }
  for (const p of PROFILES) profileOf.set(p, { handle: p, fields: profiles[p].map(keyOf) });
  const means = new Set(intents.map(h => h.toLowerCase())); for (const [k, spec] of Object.entries(KINDS)) if (spec.either) spec.as = means.has(k.toLowerCase()) ? 'intent' : 'object';
}
/** @param {Mench.Query} q */
async function ask(q) {
  const at = await born.idsOf(q, PROFILES), named = new Map(PROFILES.filter(p => at[p.toLowerCase()]).map(p => [Number(at[p.toLowerCase()]), p])), typed = new Map(Object.entries(TYPE).map(([k, id]) => [Number(id), k])), profiles = {}, types = {}, lists = {};
  const typeOf = r => { if (types[r.born]) return; types[r.born] = typed.get(Number(r.type)); const m = /^@(\d+)$/.exec(String(r.list || '').trim()); if (m) lists[r.born] = Number(m[1]); };
  // (an entity is born by the interaction whose number it has: its first line is the handle it was born with, as it was written)
  const OF = (from, now) => `SELECT l.entity_in AS at, l.entity_out AS id, substr(split_part(b.value, E'\n', 1), 2) AS born, t.entity_in AS type, t.value AS list, ${now} AS now FROM ${from} l JOIN mench.interactions b ON b.id = l.entity_out
    JOIN mench.active_links t ON t.entity_out = l.entity_out AND t.entity_in = ANY($2::bigint[]) AND t.entity_type = ${ID.INCLUDE} AND t.intent_in IS NULL AND t.intent_out IS NULL WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = ${ID.INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL`;
  const args = [[...named.keys()], [...typed.keys()]];
  for (const r of await q(OF('mench.active_links', true) + ` ORDER BY ${UNDER('l')}`, args)) { const p = named.get(Number(r.at)); typeOf(r); (profiles[p] = profiles[p] || []).includes(r.born) || profiles[p].push(r.born); }
  for (const r of await q(OF('mench.interactions', false) + ' ORDER BY l.id', args)) typeOf(r);
  const kinds = await born.idsOf(q, ['KeptAsIntents', SEVERAL, ...Object.keys(KINDS)]), list = Number(kinds.keptasintents) || 0, holds = Number(kinds[SEVERAL.toLowerCase()]) || 0;
  const several = Object.fromEntries((holds ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: holds, entity_type: ID.INCLUDE, alone: true }, `${born.BORN('u')} AS born, l.value`, UNDER('l')) : []).map(r => [r.born, r.value || '']));
  const those = new Set(list ? (await mench.links(q, { entity_in: list, entity_type: ID.INCLUDE, alone: true }, 'l.entity_out')).map(l => Number(l.entity_out)) : []);
  return { profiles, types, lists, several, intents: Object.keys(KINDS).filter(k => those.has(Number(kinds[k.toLowerCase()]))) };
}
/** the key of the field born with this handle, in any case */
const keyBorn = born => byBirth.get(String(born || '').toLowerCase());
const look = async q => take(await made('the fields of what a connection brings in', () => ask(q)));
if (/\.test\.js$/.test(process.argv[1] || '')) take(require('./3900164.pmsmodel.test.json'));      // a test has no database: the lists as they were on the day this was written
// every field and choice a kind's profiles list, in order, once
const keysOf = kind => { const k = KINDS[kind], seen = new Set(), out = []; for (const p of (k && k.profiles) || []) for (const key of (profileOf.get(p) || { fields: [] }).fields) if (!seen.has(key)) { seen.add(key); out.push(key); } return out; };
// the fields of a kind's records that a part of it holds, and writes itself (PMSLicenses, PMSBlocks and PMSOccupancies on Listings)
const partKeys = kind => new Set(Object.values(KINDS).filter(k => k.as === 'part' && k.of === kind).flatMap(k => k.keys));

// what a connection may say ties two listings, besides one being a unit of the other: a pricing tool gives one the other's prices, a PMS closes the calendar of
// one while the other is booked. By the handles of the entities that name them (the list @ListingLinks): one of these is what the link between the two says in its value
const TIES = ['MirrorPricing', 'CalendarSync'];

// the field kinds whose fields a record kind may carry the values of: { Listings: ['ListingCustomFields', 'ReservationCustomFields'], Reservations: ['ReservationCustomFields'] }
/** @type {Record<string, string[]>} */ const CUSTOM = {}; for (const [born, k] of Object.entries(KINDS)) if (k.as === 'field') for (const of of [k.of, k.also]) if (of) (CUSTOM[of] = CUSTOM[of] || []).push(born);
// The ways somebody writes that are no booking site, as a message of a service says it (`way`), each by the entity it is. A thread of a kind with a `way` comes by nothing else; any other stands on @MessagesChannels
// for each its other side wrote by (3900164.pmsimport.js, thread)
const WAYS = { email: 'WrittenByEmail', sms: 'WrittenByText', whatsapp: 'Whatsapp' };
// Which way a message of a thread went, each by the list it stands on: what the other side wrote, what went out to them, and what is not for them (3900164.went.js)
const WENT = { in: 'MessagesThatCameIn', out: 'MessagesThatWentOut', note: 'LinesNotForTheOtherSide' };

module.exports = { TYPE, KINDS, WAYS, WENT, THINGS: Object.keys(THINGS), ORDER, OWN, TASK, CUSTOM, TIES, PROFILES, fieldOf, choiceOf, keysOf, partKeys, keyBorn, look, ask, take };
