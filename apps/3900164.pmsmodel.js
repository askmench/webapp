// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The one shape every PMS is brought into. An adapter
// (apps/43017.js) turns what its PMS answers into records of this shape; apps/3900164.pmsimport.js writes them.
// Nothing here is a table: every kind, profile, field and choice below is an entity on the ledger, found by the handle it was
// born with. What each is called, how it looks and what it says of itself are the ledger's; here is how the code reads them.
//
//   a kind       what a record is (@Listings, @Guests, @Reservations): a dynamic entity, so whatever is placed under it
//                takes on its profiles (profiles.js)
//   a profile    the fields a kind is asked: an entity under @DynamicProfiles that lists them in order
//   a field      an entity under @FormSettings with a data type. Its value on one object is the value of the link that
//                places the object under the field, a private value. A field is one entity whatever kind uses it: a listing's
//                city and a guest's city are the same @PMSCity
//   a choice     a field whose answers are entities (a status, a channel, a tag, an amenity): the object is placed under
//                the option. Options a PMS brings that the ledger does not hold yet are written as they are met
//   an object    an entity with a random handle and its kind's name, cover and description: what it is called, who it is
//                and every detail are private values, so a list of the ledger says that a guest exists and nothing about them
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger

const TYPE = { text: 4255, url: 4256, decimal: 4319, time: 4318, date: 43939, phone: 42181, email: 32097, one: 33331, many: 33332 };
// The fields, by the type of data each takes. A key is what the code calls the field; its entity was born @PMS and that word, or with the
// handle after the '='. What a field is called, how it looks and what it says of itself are the ledger's
const FIELDS = {
  text: 'AccountName AccountCurrency AccountTimezone AccountCountry Nickname Address Street City State PostalCode Country Timezone Language Currency Tags Notes Active ' +
    'FullName FirstName LastName OtherEmails OtherPhones Company JobTitle Nationality PreferredContact Hometown Gender MaritalStatus GoodToKnow Allergies ' +
    'DietaryPreferences Interests ReturningGuest MarketingConsent BusinessName BusinessType Title Listed CheckInTime CheckOutTime Summary Space GuestAccess Neighborhood ' +
    'Transit ListingNotes HouseRules GuestInteraction CheckInInstructions CleaningInstructions CancellationPolicy Pictures BookingLink PriceSync PricingGroup ' +
    'PricingSubgroup ChannelStatus LicenseNumber BookingLicenseNumber BookingRegistration BookingLicenseHolder BookingLicenseExempt AirbnbRegistration CalendarBlocks ConfirmationCode ' +
    'Source GuestName CancellationReason CanceledBy PlannedArrival PlannedDeparture GuestNotes CleaningNotes OtherNotes SpecialRequests KeyCode FullyPaid TaskTitle ' +
    'TaskStatus TaskType TaskNumber ConversationStatus ConversationID ReplyFolder ReplyType NumberType NumberCan NumberStatus TextsGoTo CallsGoTo VerifiedName ' +
    'QualityRating ViaNumber WhatsAppUser ServiceType ServicePlan Region Runtime Repository Branch AutoDeploy About Visibility CodeLanguage ToolName ToolDoes ' +
    'EventPlace EventGuests EventOrganizer EventAnswer EventID',
  email: 'AccountEmail Email',
  url: 'Picture ChannelProfile AirbnbLink VrboLink WebAddress EventVideo',
  time: 'CreatedAt DeletedAt LastCommunication PricesPushedAt PricesRefreshedAt CheckIn CheckOut BookedAt ConfirmedAt CanceledAt ScheduledFor EndTime CanStartAfter MustFinishBefore ' +
    'FirstMessageAt LastMessageAt ReviewedAt UpdatedAt PushedAt EventStarts EventEnds',
  phone: 'Phone',
  date: 'Birthday BookingLicenseExpires CheckInDate CheckOutDate',
  decimal: 'Kids Latitude Longitude Accommodates Bedrooms Beds Bathrooms Area BasePrice WeekendPrice CleaningFee SecurityDeposit ExtraPersonFee GuestsIncluded ' +
    'WeeklyFactor MonthlyFactor MinNights MaxNights MinPrice MaxPrice RecommendedBasePrice Nights GuestsCount Adults Children Infants Pets AccommodationFare CleaningFare ' +
    'Subtotal TotalTaxes TotalFees HostServiceFee HostPayout TotalPaid TotalRefunded BalanceDue Commission OwnerRevenue NetIncome RecordPrint MessageCount PartNumber ' +
    'MessageAt ReviewRating RatingOutOf RatingCleanliness RatingAccuracy RatingCheckIn RatingCommunication RatingLocation RatingValue RatingComfort RatingFacilities ' +
    'RatingStaff' };
// The choices, whose answers are entities: [key, the handle its entity was born with, one or many, the word a new option's handle begins with,
// what a new option says of itself]. An option an account brings that the ledger does not hold yet is written as it is met
const CHOICES = [
  ['ListingType', 'PMSListingType', 'one', 'ListingType', () => Sx('SayAWayAListingIsBuilt486n', "A way {a listing} is built.")],
  ['PropertyType', 'PMSPropertyType', 'one', 'PropertyType', () => Sx('SayAKindOfPropertyAListingCanBe6nld', "A kind of property {a listing} can be.")],
  ['RoomType', 'PMSRoomType', 'one', 'RoomType', () => Sx('SayHowMuchOfAPropertyAGuestGets1yhr', "How much of a property {a guest} gets.")],
  ['ReservationStatus', 'PMSReservationStatus', 'one', 'Reservation', () => Sx('SayAStateAReservationCanBeIn4e0i', "A state {a reservation} can be in.")],
  ['UpdateSchedule', 'PMSUpdateSchedule', 'one', 'PMSUpdate', () => Sx('SayHowOftenAPMSConnectionIsUpdatedByItself3ptr', "How often {a PMS} {connection} is updated by itself.")],
  ['ListingTags', 'ListingTags', 'many', 'Tag', () => Sx('SayATagAnOperatorGroupsListingsByInTheirPMS8o2v', "A tag an operator groups {listings} by in their {PMS}.")],
  ['Amenities', 'Amenities', 'many', 'Amenity', () => Sx('SaySomethingAListingOffersItsGuests0446', "Something {a listing} offers its {guests}.")],
  ['Channels', 'Channels', 'many', 'Channel', () => Sx('SayAWayReservationsReachAPMS465w', "A way {reservations} reach {a PMS}.")]];

const PERSON = ['FullName', 'FirstName', 'LastName', 'Nickname', 'Email', 'OtherEmails', 'Phone', 'OtherPhones', 'Company', 'JobTitle', 'Address', 'City', 'State', 'PostalCode', 'Country', 'Language', 'Timezone',
  'Picture', 'Birthday', 'Nationality', 'PreferredContact', 'Tags', 'Notes', 'Active', 'CreatedAt', 'DeletedAt'];
// [the handle a profile was born with, its fields in order]
const PROFILES = [
  ['PMSAccountProfile', 'AccountName AccountEmail AccountCurrency AccountTimezone AccountCountry UpdateSchedule'.split(' ')],
  ['PMSPersonProfile', PERSON],
  ['PMSGuestProfile', 'Hometown Gender MaritalStatus Kids GoodToKnow Allergies DietaryPreferences Interests ReturningGuest MarketingConsent LastCommunication ChannelProfile'.split(' ')],
  ['PMSOwnerProfile', 'BusinessName BusinessType'.split(' ')],
  ['PMSListingProfile', ('Title Nickname ListingType PropertyType RoomType Active Listed Address Street City State PostalCode Country Latitude Longitude Timezone Accommodates Bedrooms Beds ' +
    'Bathrooms Area CheckInTime CheckOutTime Summary Space GuestAccess Neighborhood Transit ListingNotes HouseRules GuestInteraction CheckInInstructions ' +
    'CleaningInstructions BasePrice WeekendPrice Currency CleaningFee SecurityDeposit ExtraPersonFee GuestsIncluded WeeklyFactor MonthlyFactor MinNights MaxNights ' +
    'CancellationPolicy Picture Pictures AirbnbLink BookingLink VrboLink ListingTags Amenities Channels CreatedAt MinPrice MaxPrice RecommendedBasePrice PriceSync ' +
    'PricesPushedAt PricesRefreshedAt PricingGroup PricingSubgroup ChannelStatus LicenseNumber BookingLicenseNumber BookingRegistration BookingLicenseExpires ' +
    'BookingLicenseHolder BookingLicenseExempt AirbnbRegistration CalendarBlocks DeletedAt').split(' ')],
  ['PMSComplexProfile', 'Title Nickname Tags'.split(' ')],
  ['PMSReservationProfile', ('ConfirmationCode ReservationStatus Channels Source GuestName CheckInDate CheckOutDate CheckIn CheckOut Nights GuestsCount Adults Children Infants Pets BookedAt ' +
    'ConfirmedAt CanceledAt CancellationReason CanceledBy PlannedArrival PlannedDeparture GuestNotes CleaningNotes OtherNotes SpecialRequests KeyCode Currency ' +
    'AccommodationFare CleaningFare Subtotal TotalTaxes TotalFees HostServiceFee HostPayout TotalPaid TotalRefunded BalanceDue FullyPaid Commission OwnerRevenue NetIncome DeletedAt').split(' ')],
  ['PMSTaskProfile', 'TaskTitle TaskStatus TaskType TaskNumber ScheduledFor EndTime CanStartAfter MustFinishBefore'.split(' ')],
  ['PMSConversationProfile', 'ConversationStatus ConversationID MessageCount PartNumber FirstMessageAt LastMessageAt MessageAt RecordPrint'.split(' ')],
  ['PMSReviewProfile', ('ReviewRating RatingOutOf ReviewedAt RatingCleanliness RatingAccuracy RatingCheckIn RatingCommunication RatingLocation RatingValue RatingComfort RatingFacilities ' +
    'RatingStaff Language MessageAt RecordPrint').split(' ')],
  ['PMSSavedReplyProfile', 'ReplyFolder ReplyType Language RecordPrint'.split(' ')],
  ['PMSEmailProfile', 'MessageAt RecordPrint'.split(' ')],
  ['PMSPhoneNumberProfile', 'Phone Nickname NumberType NumberCan Country NumberStatus TextsGoTo CallsGoTo VerifiedName QualityRating CreatedAt'.split(' ')],
  ['PMSMessageProfile', 'Phone ViaNumber WhatsAppUser MessageAt RecordPrint'.split(' ')],
  ['PMSServiceProfile', 'Title ServiceType ServicePlan Region Runtime WebAddress Repository Branch AutoDeploy Active CreatedAt UpdatedAt'.split(' ')],
  ['PMSRepositoryProfile', 'Title About Visibility CodeLanguage Branch WebAddress Active PushedAt CreatedAt UpdatedAt'.split(' ')],
  ['PMSToolProfile', 'Title About ToolName ToolDoes'.split(' ')],
  ['PMSAgentSkillProfile', 'Title About Tags'.split(' ')],
  ['PMSCalendarProfile', 'Title About Timezone Visibility'.split(' ')],
  ['PMSEventProfile', 'EventStarts EventEnds EventPlace EventGuests EventOrganizer EventAnswer EventVideo WebAddress EventID RecordPrint'.split(' ')]];

// What each kind is on the ledger. `as`: an object (an opaque entity), an option (a named entity under a choice), a field
// (a named entity that is itself a field), or self (values on the connection). `rel`: what an object is placed under, by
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
  // records hold their values
  ListingCustomFields: { as: 'field', of: 'Listings', prefix: 'CustomField', about: () => Sx('SayAFieldAnOperatorAddedToListingsInTheirPMS47e3', "A field an operator added to {listings} in their {PMS}.") },
  ReservationCustomFields: { as: 'field', of: 'Reservations', prefix: 'ReservationField', about: () => Sx('SayAFieldAnOperatorAddedToReservationsInTheirPM041k', "A field an operator added to {reservations} in their {PMS}.") },
  ListingTags: { as: 'option', choice: 'ListingTags' },
  Amenities: { as: 'option', choice: 'Amenities' },
  Channels: { as: 'option', choice: 'Channels' },
  HomeOwners: { as: 'object', one: () => Sx('SayHomeOwner1giq', "{Home Owner}"), people: true, group: 'people', profiles: ['PMSPersonProfile', 'PMSOwnerProfile'], title: ['FullName', 'BusinessName', 'Email'], sub: ['Email', 'Phone'],
    about: () => Sx('SayAnOwnerOfAListingAPMSManagesWhoTheyAreIsShow1a91', "An owner of {a listing} {a PMS} manages. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  TeamUsers: { as: 'object', one: () => Sx('SayTeamUser5ict', "{Team User}"), people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Email'], sub: ['JobTitle', 'Email'],
    about: () => Sx('SayAPersonWhoWorksInAPMSAccountWhoTheyAreIsShow5p65', "A person who works in {a PMS} account. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  PhoneBook: { as: 'object', one: () => Sx('SayContact', "Contact"), people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['FullName', 'Company', 'Email'], sub: ['Company', 'Phone'],
    about: () => Sx('SayAContactAPMSAccountKeepsWhoTheyAreIsShownToT5jon', "A contact {a PMS} account keeps. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  Vendors: { as: 'object', one: () => Sx('SayVendor', "{Vendor}"), people: true, group: 'people', profiles: ['PMSPersonProfile'], title: ['Company', 'FullName', 'Email'], sub: ['FullName', 'Phone'],
    about: () => Sx('SayAnOutsideServiceProviderOfAPMSAccountWhoThey1386', "An outside service provider of {a PMS} account. Who they are is shown to the {members} of the {connection} that brought them in, and to nobody else.") },
  Listings: { as: 'object', one: () => Sx('SayListing', "{Listing}"), group: 'properties', profiles: ['PMSListingProfile'], title: ['Nickname', 'Title'], sub: ['City', 'Title'], custom: true,
    rel: { HomeOwners: {}, Listings: {} },
    about: () => Sx('SayAListingAPMSHoldsWhatItIsCalledWhereItIsAndE2bt1', "{A listing} {a PMS} holds. What it is called, where it is and everything else about it are shown to the {members} of the {connection} that brought it in.") },
  // A part of another kind's records: its own None, Read, or Read and write, read by itself, and written as fields of the
  // records of `of` that its connection brought in. The kind `of` never writes these fields, nor takes them back.
  PMSLicenses: { as: 'part', of: 'Listings', one: () => Sx('SayLicense', "{License}"), keys: ['LicenseNumber', 'BookingLicenseNumber', 'BookingRegistration', 'BookingLicenseExpires', 'BookingLicenseHolder', 'BookingLicenseExempt', 'AirbnbRegistration'],
    about: () => Sx('SayTheLicenseAListingCarriesInThePMSItsOwnLicen55uy', "The {license} {a listing} carries in the {PMS}: its own {license} number, what {Booking.com} was given, and where its registration stands with {Airbnb}.") },
  // the nights a listing is blocked in the PMS's calendar without a booking of its own on it, and why: Multi Calendar draws them
  PMSBlocks: { as: 'part', of: 'Listings', one: () => Sx('SayCalendarBlock8ee5', "{Calendar} Block"), keys: ['CalendarBlocks'],
    about: () => Sx('SayTheNightsAListingIsBlockedInThePMSsCalendarW3qt8', "The nights {a listing} is blocked in the {PMS}'s {calendar} without {a reservation} of its own, and why.") },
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
  // says the app's own id of it in)
  Conversations: { as: 'intent', one: () => Sx('SayConversation', "{Conversation}"), group: 'intents', thread: true, known: 'ConversationID', profiles: ['PMSConversationProfile'], rel: { Guests: {}, Reservations: {}, Listings: {} } },
  GuestReviews: { as: 'intent', one: () => Sx('SayGuestReview5m1k', "{Guest Review}"), group: 'intents', thread: true, profiles: ['PMSReviewProfile'], rel: { Reservations: {}, Listings: {}, Guests: {} } },
  // an email thread of a connected mailbox: each email an intent of its own, in the name of whoever sent it, found on the ledger
  // by their address; what the mailbox sent is the connection's own, and names whom it was sent to
  PMSEmails: { as: 'intent', one: () => Sx('SayEmail', "Email"), group: 'intents', thread: true, profiles: ['PMSEmailProfile'], rel: {} },
  // messaging apps. A number of the account is an object like any other: what it is and where it answers are private values on
  // it. What is said through it is a thread for each person it talks with, every text, call or chat message an intent in the name
  // of whoever sent it: someone one of the member's connections already holds under that number (a guest a PMS brought in), or
  // a contact of the connection; and, for what was sent from Mench, the member or the AI model that sent it. A thread names
  // the number it runs through
  PhoneNumbers: { as: 'object', one: () => Sx('SayPhoneNumber4hia', "{Phone Number}"), profiles: ['PMSPhoneNumberProfile'], title: ['Nickname', 'VerifiedName', 'Phone'], sub: ['Phone', 'NumberType'],
    about: () => Sx('SayAPhoneNumberOfAMessagingAccountTheNumberItse62o2', "A phone number of a messaging account. The number itself and where what it receives goes are shown to the {members} of the {connection} that brought it in.") },
  // DevOps apps and coding apps. A service and a repository are objects like any other: what each is called and where it stands
  // are private values on it. Nothing of what a repository holds is written on the ledger: its code is read from its service when
  // an AI app is asked about it, through the connection (acts.js)
  PMSServices: { as: 'object', one: () => Sx('SayService', "{Service}"), profiles: ['PMSServiceProfile'], title: ['Title'], sub: ['ServiceType', 'Region'],
    about: () => Sx('SayAServiceOfAHostingAccountWhatItIsCalledAndWh5y0d', "A service of a hosting account. What it is called and where it runs are shown to the {members} of the {connection} that brought it in.") },
  PMSRepositories: { as: 'object', one: () => Sx('SayRepository', "{Repository}"), profiles: ['PMSRepositoryProfile'], title: ['Title'], sub: ['Visibility', 'CodeLanguage'],
    about: () => Sx('SayARepositoryOfACodeAccountWhatItIsCalledAndWh6455', "{A repository} of a code account. What it is called and what it holds are shown to the {members} of the {connection} that brought it in.") },
  // AI tool apps. A tool of an MCP server is an object like any other: what it is called and what it does are private values
  // on it. What a tool answers is never written on the ledger: it is read from the server when an AI app is asked, through
  // the connection (acts.js, apps/5707023.js)
  PMSTools: { as: 'object', one: () => Sx('SayTool', "{Tool}"), profiles: ['PMSToolProfile'], title: ['Title'], sub: ['ToolDoes', 'ToolName'],
    about: () => Sx('SayAToolOfAConnectedMCPServerWhatItIsCalledAndW112v', "A tool of a connected {MCP server}. What it is called and what it does are shown to the {members} of the {connection} that brought it in.") },
  // A skill of an A2A agent is an object too: what its card says of it. What the agent answers is never an object: it is
  // an intent, published under the intent that asked (apps/5707369.a2aout.js)
  PMSAgentSkills: { as: 'object', one: () => Sx('SayAgentSkill1wwl', "{Agent Skill}"), profiles: ['PMSAgentSkillProfile'], title: ['Title'], sub: ['Tags'],
    about: () => Sx('SayASkillOfAConnectedA2AAgentWhatItIsCalledAndW27ot', "{A skill} of a connected A2A {agent}. What it is called and what it is for are shown to the {members} of the {connection} that brought it in.") },
  // Google Calendar (apps/5711512.js). A calendar is an object like any other; an event is an intent kept to
  // its connection, with when it starts and ends as dated values, which is what Calendar reads (apps/44349.js)
  PMSCalendars: { as: 'object', one: () => Sx('SayCalendar', "Calendar"), profiles: ['PMSCalendarProfile'], title: ['Title'], sub: ['Timezone', 'Visibility'],
    about: () => Sx('SayACalendarOfAConnectedAccountWhatItIsCalledIs6bki', "A calendar of a connected account. What it is called is shown to the {members} of the connection that brought it in.") },
  PMSEvents: { as: 'intent', one: () => Sx('SayEvent', "Event"), group: 'intents', known: 'EventID', profiles: ['PMSEventProfile'], rel: { PMSCalendars: {} } },
  PMSTexts: { as: 'intent', one: () => Sx('SayTextThread2l46', "Text Thread"), group: 'intents', thread: true, profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // (`arrives`: its service keeps no list of them to ask for. A chat is written as it arrives, so none is ever counted as gone from the service)
  PMSWhatsApp: { as: 'intent', one: () => Sx('SayWhatsAppChat7x4a', "{WhatsApp Chat}"), group: 'intents', thread: true, arrives: true, profiles: ['PMSMessageProfile'], rel: { PhoneNumbers: {} } },
  // a saved reply is a skill: it references the ledger's own skill entity, so Genie knows it for one and it names the listings it
  // is kept for, where the PMS says which
  SavedReplies: { as: 'intent', one: () => Sx('SaySavedReply8td4', "{Saved Reply}"), group: 'intents', names: ['skill', 'Skills'], profiles: ['PMSSavedReplyProfile'], rel: { Listings: {} }, most: 400 }
};
// the order kinds are written in: what others point at comes first
const ORDER = ['PMSAccount', 'ListingCustomFields', 'ReservationCustomFields', 'ListingTags', 'Amenities', 'Channels', 'HomeOwners', 'TeamUsers', 'PhoneBook', 'Vendors', 'Listings', 'PMSLicenses', 'Complexes', 'Guests', 'Reservations', 'PMSBlocks', 'PMSTasks', 'SavedReplies', 'GuestReviews', 'Conversations', 'PMSEmails',
  'PhoneNumbers', 'PMSTexts', 'PMSWhatsApp', 'PMSServices', 'PMSRepositories', 'PMSTools', 'PMSAgentSkills', 'PMSCalendars', 'PMSEvents'];
// what a task is on the ledger, by the handles the task engine's entities were born with
const TASK = { todo: 'todo', space: 'Workspaces', due: 'DueDate', start: 'StartAfter', states: ['Pending', 'Working', 'Finished', 'Cancelled'] };
// what the import itself keeps on a connection, by the handles they were born with
const OWN = ('PMSImport PMSUpdate PMSStop PMSRunning PMSImportReports PMSCompanyOf PMSChangePrices PMSPriceChanges PMSChanges PMSConversationDone PMSHowFarBack PMSWebhook PMSOccupancy ' +
  'PMSLines PMSAssistant PMSSendMessage PMSCall PMSNewThread PMSActions PMSCallsWaiting').split(' ');

const fieldOf = new Map(Object.entries(FIELDS).flatMap(([type, words]) => words.split(' ').map(w => { const [key, handle] = w.split('='); return [key, { key, handle: handle || 'PMS' + key, type }]; })));
const choiceOf = new Map(CHOICES.map(([key, handle, how, prefix, about]) => [key, { key, handle, many: how === 'many', prefix, about }]));
const profileOf = new Map(PROFILES.map(([handle, fields]) => [handle, { handle, fields }]));
// every field and choice a kind's profiles list, in order, once
const keysOf = kind => { const k = KINDS[kind], seen = new Set(), out = []; for (const p of (k && k.profiles) || []) for (const key of profileOf.get(p).fields) if (!seen.has(key)) { seen.add(key); out.push(key); } return out; };
// the fields of a kind's records that a part of it holds, and writes itself (PMSLicenses and PMSBlocks on Listings)
const partKeys = kind => new Set(Object.values(KINDS).filter(k => k.as === 'part' && k.of === kind).flatMap(k => k.keys));

// what a connection may say ties two listings, besides one being a unit of the other: a pricing tool gives one the other's prices, a PMS closes the calendar of
// one while the other is booked. By the handles of the entities that name them (the list @ListingLinks): one of these is what the link between the two says in its value
const TIES = ['MirrorPricing', 'CalendarSync'];

// the field kind whose fields a record kind carries the values of: { Listings: 'ListingCustomFields', Reservations: 'ReservationCustomFields' }
const CUSTOM = Object.fromEntries(Object.entries(KINDS).filter(([, k]) => k.as === 'field' && k.of).map(([born, k]) => [k.of, born]));
module.exports = { TYPE, KINDS, ORDER, OWN, TASK, CUSTOM, TIES, fieldOf, choiceOf, keysOf, partKeys };
