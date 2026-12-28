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
    // a folder of a connected account, as a thing a connection brings in (apps/3900164.pmsmodel.js)
    { handle: 'PMSFolderProfile', name: 'Folder {Profile}', cover: '📁', named: 'Profile', under: [['DynamicProfiles', 930]], bio: 'What a connected account holds about a folder of its files.' },
    { handle: 'PMSFolders', name: 'Folders', cover: '📁', under: [['PMSObjects', 31], ['DynamicSources'], ['PMSFolderProfile']], bio: 'The folder of a connected account whose documents {Knowledge} can keep in step. Read lets {Knowledge} read what is in it, once you add it there. Nothing in it is changed, and no other folder is read.' },
    // an app that has no code of its own: what its page shows is said by an intent (saidapp.js)
    { handle: 'AppPage', name: '{App} Page', cover: 'far fa-table-layout', named: 'apps', under: [['NewNoteAdd', 7]], bio: 'The page of {an app}, said in {an intent}.\n{An intent} that references this, with {an app} after it on the same line, says what the page of that {app} shows: its {form}, what it lists, in which columns, and which buttons it has, each on a line of its own that begins with one of the {entities} under this. No code is needed. The title of the {intent} and its other words stand over the page. Whoever may read the {intent} may open the {app}, and is shown what they may read. It counts where {an administrator}, or whoever made the {entity} of the {app}, was the last to write it. The {app} is {an entity} under {Apps}, and stands among the tabs of another {app} once it is placed there.' },
    { handle: 'AppForm', name: 'Form of {an App}', cover: 'far fa-input-text', under: [['AppPage', 1]], bio: '{A form} on the page of {an app}.\nWrite the {intent} it begins with after this reference, on the same line. What {a member} fills in becomes one {intent} of theirs, kept to the {space} they choose, that leads to each {step} with what was given there. {A step} asks what it references asks: a number, a text, a date, a web address, one or several of its answers. {A step} that asks for a text and references {an entity} with others under it has one of them picked. {A step} that asks nothing is a heading.' },
    { handle: 'AppLists', name: 'What {an App} Lists', cover: 'far fa-list', under: [['AppPage', 2]], bio: 'What the page of {an app} lists.\nWrite {an entity} after this reference, on the same line. The {intents} that reference that {entity} are listed, the newest first, each to whoever may read it. Without this, the {app} lists what was written with its {form}.' },
    { handle: 'AppColumns', name: 'Columns of {an App}', cover: 'far fa-table-columns', under: [['AppPage', 3]], bio: 'The columns of what {an app} lists.\nWrite them after this reference, on the same line, in their order, each with the words it is called by behind it. {A step} of the {form} shows what was given there, and a heading adds up what was given under it. {An entity} shows what the {intent} says of it: the value behind it, or those of the {entities} under it that the {intent} references. The writer and the time of {a chain} show who wrote the {intent}, and when. Where the first is no {step} of the {form}, each line opens with the title of its {intent}.' },
    { handle: 'AppButtons', name: 'Buttons of {an App}', cover: 'far fa-arrow-pointer', under: [['AppPage', 4]], bio: 'What else opens from the page of {an app}.\nWrite {intents} and {apps} after this reference, on the same line, each with the words of its button behind it.' },
    { handle: 'AppAdds', name: 'What {an App} Adds', cover: 'far fa-circle-plus', under: [['AppPage', 5]], bio: 'What {an app} adds to each {intent} written with its {form}.\nWrite the references after this one, on the same line. With what makes {an intent} {a task}, and who it is given to, each becomes {a task} of theirs. With {an AI model}, that {model} answers each. A due date is written as so many days after the day the {form} is filled in.' },
    { handle: 'LinesOfAnAppShown', name: 'Lines of {an App} Shown at Once', cover: 'far fa-hashtag', under: [['IntentLimits', 42, '100']], bio: 'How many lines {an app} whose page is said in {an intent} shows at once. More follow as one goes down the list.' },
    { handle: 'ChoicesOfAListInAForm', name: 'Choices of a List in {a Form}', cover: 'far fa-hashtag', under: [['IntentLimits', 43, '500']], bio: 'How many {entities} of a list {a step} of {a form} lets one pick from, on the page of {an app}.' },
    // the pictures other companies serve, copied into the site's own storage (pictures.js)
    { handle: 'PicturesFromElsewhere', name: 'Pictures From Elsewhere', cover: 'far fa-images', under: [['MENCHPlatform', 60]], bio: 'The companies whose pictures are copied into the storage of the {site}, so that nobody who looks at one is sent there, and it stays when it is taken down there. Each stands here with its addresses. Place another here, and its pictures are copied too.' },
    { handle: 'JobPictures', name: 'Copy Pictures Here', cover: 'far fa-image', under: [['BackgroundJobs', 23]], bio: 'The work of the {loop} #KeepThePicturesWeShow.' },
  ],
  /** @type {any[][]} */ links: [
    ['PMSFolderProfile', 'PMSTitle', 1],
    ['PicturesFromElsewhere', 'Cloudinary', 1, 'res.cloudinary.com'], ['PicturesFromElsewhere', 'Google', 2, 'google.com gstatic.com googleusercontent.com'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // Supplies has no code of its own any more: its page is said in an intent (saidapp.js)
    { intent: 'OrderSuppliesForAHome', was: '- Each order is an intent the people of the project read. You see your own orders, and whoever runs the project sees all of them.', now: '- Each order is {an intent} the people of the {space} read. All of them stand in a list under the {form}: which home, when it comes, how many things, who ordered it and when. Find one by a word, and put the list in the order you like.\n- What the page shows is said in {an intent} as well: its {form}, and the columns of its list. Change that, and the page follows.' },
    // only an app with a view stands in a left menu
    { intent: 'ChooseYourMenu', was: 'An app can stand in a menu with', now: 'To be in a menu {an app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone has none. {An app} can stand there with' },
    { handle: 'LeftMenu', was: 'its entries and its buttons, in order.', now: 'its entries and its buttons, in order. An entry is {an app} with {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
    { intent: 'ConnectAServiceAndSetItsLimits', was: '- The same person, listing or reservation is one entity here, whichever connection it came through.', now: '- The same person, {listing} or {reservation} is one {entity} here, whichever {connection} it came through.\n- Which field of a service fills which field here is said line by line, and a line changed there holds from the next update on.\n#KnowWhichFieldOfGuestyIsWhich\n#KnowWhichFieldOfAServiceIsWhich' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    // which field of a service fills which field here (theirfields.js)
    { key: 'KnowWhichFieldOfGuestyIsWhich', by: '', after: 'KnowWhatWordsMeanAtNoCost', refs: ['Guesty', 'PMSImporter'],
      title: 'Know which field of {Guesty} fills which field here, so a name it changes is one line to correct', when: 'When {Guesty} hands over {a listing}, {a reservation}, somebody, {a task} or its account, and when a change of {a listing} is sent back to it.',
      words: `Each line is one field here, and the name {Guesty} has for it. Where {Guesty} calls it otherwise one day, write its new name on the line.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list: stay.0.guestsCount is how many come, as the first stay says it. Where a change is sent back to {Guesty}, it goes by the first name of the line.

A new line brings in one more field, once that field stands in the profile of what it is about. A line taken out ends it, and what it brought is taken back as each record is read next. What no name alone says is worked out by the connector: a name put together from two, the pictures, the link to each {channel}, the licenses.

a listing has @@PMSTitle: title
a listing has @@PMSNickname: nickname
a listing has @@PMSActive: active
a listing has @@PMSListed: isListed, listed
a listing has @@PMSAddress: address.full
a listing has @@PMSStreet: address.street
a listing has @@PMSCity: address.city
a listing has @@PMSState: address.state
a listing has @@PMSPostalCode: address.zipcode, address.zipCode
a listing has @@PMSCountry: address.country
a listing has @@PMSLatitude: address.lat
a listing has @@PMSLongitude: address.lng
a listing has @@PMSTimezone: timezone
a listing has @@PMSAccommodates: accommodates
a listing has @@PMSBedrooms: bedrooms
a listing has @@PMSBeds: beds
a listing has @@PMSBathrooms: bathrooms
a listing has @@PMSArea: areaSquareFeet
a listing has @@PMSCheckInTime: defaultCheckInTime
a listing has @@PMSCheckOutTime: defaultCheckOutTime
a listing has @@PMSSummary: publicDescription.summary
a listing has @@PMSSpace: publicDescription.space
a listing has @@PMSGuestAccess: publicDescription.access
a listing has @@PMSNeighborhood: publicDescription.neighborhood
a listing has @@PMSTransit: publicDescription.transit
a listing has @@PMSListingNotes: publicDescription.notes
a listing has @@PMSHouseRules: publicDescription.houseRules
a listing has @@PMSGuestInteraction: publicDescription.interactionWithGuests
a listing has @@PMSCleaningInstructions: cleaning.instructions
a listing has @@PMSBasePrice: prices.basePrice
a listing has @@PMSWeekendPrice: prices.weekendBasePrice
a listing has @@PMSCurrency: prices.currency
a listing has @@PMSCleaningFee: prices.cleaningFee
a listing has @@PMSSecurityDeposit: prices.securityDepositFee
a listing has @@PMSExtraPersonFee: prices.extraPersonFee
a listing has @@PMSGuestsIncluded: prices.guestsIncludedInRegularFee
a listing has @@PMSWeeklyFactor: prices.weeklyPriceFactor
a listing has @@PMSMonthlyFactor: prices.monthlyPriceFactor
a listing has @@PMSMinNights: terms.minNights
a listing has @@PMSMaxNights: terms.maxNights
a listing has @@PMSCancellationPolicy: terms.cancellation
a listing has @@PMSCreatedAt: createdAt

a reservation has @@PMSConfirmationCode: confirmationCode
a reservation has @@PMSSource: source
a reservation has @@PMSCheckIn: checkIn
a reservation has @@PMSCheckOut: checkOut
a reservation has @@PMSCheckInDate: checkInDate, checkInDateLocalized, stay.0.checkInDateLocalized
a reservation has @@PMSCheckOutDate: checkOutDate, checkOutDateLocalized, stay.0.checkOutDateLocalized
a reservation has @@PMSNights: numberOfNights, nightsCount
a reservation has @@PMSGuestsCount: guestsCount, stay.0.guestsCount
a reservation has @@PMSAdults: numberOfGuests.numberOfAdults, stay.0.numberOfGuests.numberOfAdults
a reservation has @@PMSChildren: numberOfGuests.numberOfChildren, stay.0.numberOfGuests.numberOfChildren
a reservation has @@PMSInfants: numberOfGuests.numberOfInfants, stay.0.numberOfGuests.numberOfInfants
a reservation has @@PMSPets: numberOfGuests.numberOfPets, stay.0.numberOfGuests.numberOfPets
a reservation has @@PMSBookedAt: createdAt, bookingDate
a reservation has @@PMSConfirmedAt: confirmationDate, confirmedAt
a reservation has @@PMSCanceledAt: cancelationDate, canceledAt
a reservation has @@PMSCancellationReason: cancelationReason, cancellationNote
a reservation has @@PMSCanceledBy: canceledBy
a reservation has @@PMSPlannedArrival: plannedArrival
a reservation has @@PMSPlannedDeparture: plannedDeparture
a reservation has @@PMSGuestNotes: notes.guestNotes, notes.guest, guestNotes
a reservation has @@PMSCleaningNotes: notes.cleaningNotes, notes.cleaning
a reservation has @@PMSOtherNotes: notes.otherNotes, notes.other
a reservation has @@PMSSpecialRequests: notes.specialRequests
a reservation has @@PMSKeyCode: notes.keyCode
a reservation has @@PMSCurrency: money.currency
a reservation has @@PMSAccommodationFare: money.fareAccommodation
a reservation has @@PMSCleaningFare: money.fareCleaning
a reservation has @@PMSSubtotal: money.subTotalPrice
a reservation has @@PMSTotalTaxes: money.totalTaxes
a reservation has @@PMSTotalFees: money.totalFees
a reservation has @@PMSHostServiceFee: money.hostServiceFee
a reservation has @@PMSHostPayout: money.hostPayout
a reservation has @@PMSTotalPaid: money.totalPaid
a reservation has @@PMSTotalRefunded: money.totalRefunded
a reservation has @@PMSBalanceDue: money.balanceDue
a reservation has @@PMSFullyPaid: money.isFullyPaid
a reservation has @@PMSCommission: money.commission
a reservation has @@PMSOwnerRevenue: money.ownerRevenue
a reservation has @@PMSNetIncome: money.netIncome

somebody has @@PMSFirstName: firstName
somebody has @@PMSLastName: lastName
somebody has @@PMSNotes: notes

their address has @@PMSCity: city
their address has @@PMSState: state
their address has @@PMSPostalCode: zipCode, zipcode
their address has @@PMSCountry: country

an owner has @@PMSLanguage: locale
an owner has @@PMSActive: active
an owner has @@PMSBirthday: birthday
an owner has @@PMSCreatedAt: createdAt
an owner has @@PMSBusinessName: businessInformation.businessName
an owner has @@PMSBusinessType: businessInformation.businessType

a colleague has @@PMSJobTitle: title
a colleague has @@PMSTimezone: timezone
a colleague has @@PMSLanguage: displayLanguage
a colleague has @@PMSPreferredContact: preferredContactMethod
a colleague has @@PMSTags: tags

a guest has @@PMSHometown: guestHometown, hometown
a guest has @@PMSNationality: nationality
a guest has @@PMSLanguage: preferredLanguage
a guest has @@PMSBirthday: birthday
a guest has @@PMSGender: gender
a guest has @@PMSMaritalStatus: maritalStatus
a guest has @@PMSKids: kids
a guest has @@PMSTags: tags
a guest has @@PMSGoodToKnow: goodToKnowNotes
a guest has @@PMSAllergies: allergies
a guest has @@PMSDietaryPreferences: dietaryPreferences
a guest has @@PMSInterests: interests
a guest has @@PMSMarketingConsent: marketingConsent, policy.marketing.isAccepted
a guest has @@PMSChannelProfile: otaLinks.0.url, airbnb2.url
a guest has @@PMSCreatedAt: createdAt
a guest has @@PMSReturningGuest: returningGuest
a guest has @@PMSLastCommunication: lastCommunicationDate, lastCommunication

a task has @@PMSTaskTitle: taskTitle
a task has @@PMSTaskStatus: status
a task has @@PMSTaskType: type
a task has @@PMSTaskNumber: shortTaskId
a task has @@PMSScheduledFor: scheduledFor.startTime, scheduledFor
a task has @@PMSEndTime: endTime
a task has @@PMSCanStartAfter: canStartAfter, scheduledFor.canStartAfter
a task has @@PMSMustFinishBefore: mustFinishBefore, scheduledFor.mustFinishBefore

a complex has @@PMSTitle: title
a complex has @@PMSNickname: nickname
a complex has @@PMSTags: tags

the account has @@PMSAccountName: name, title, companyName
the account has @@PMSAccountEmail: email
the account has @@PMSAccountCurrency: currency
the account has @@PMSAccountTimezone: timezone
the account has @@PMSAccountCountry: companyInformation.country, companyInformation.address.country` },
    { key: 'KnowWhichFieldOfAServiceIsWhich', by: '', after: 'KnowWhatWordsMeanAtNoCost', refs: ['PMSImporter', 'PriceLabs', 'GitHub', 'Render', 'Whatsapp', 'Twilio', 'GoogleCalendar', 'Stripe'],
      title: 'Know which field of another service fills which field here, so a name it changes is one line to correct', when: 'When {PriceLabs}, {GitHub}, {Render}, {WhatsApp}, {Twilio}, {Google} {Calendar} or {Stripe} hands something over.',
      words: `Each line is one field here, and the name the service has for it. Where the service calls it otherwise one day, write its new name on the line.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list. Where a change is sent back to the service, it goes by the first name of the line. What {Guesty} calls its fields stands in ##KnowWhichFieldOfGuestyIsWhich.

a PriceLabs listing has @@PMSBasePrice: base
a PriceLabs listing has @@PMSMinPrice: min
a PriceLabs listing has @@PMSMaxPrice: max
a PriceLabs listing has @@PMSCurrency: currency
a PriceLabs listing has @@PMSRecommendedBasePrice: recommended_base_price, recommended_base, recommendedBasePrice
a PriceLabs listing has @@PMSPriceSync: push_enabled
a PriceLabs listing has @@PMSPricesPushedAt: last_date_pushed
a PriceLabs listing has @@PMSPricesRefreshedAt: last_refreshed_at
a PriceLabs listing has @@PMSPricingGroup: group
a PriceLabs listing has @@PMSPricingSubgroup: subgroup

a GitHub repository has @@PMSTitle: full_name
a GitHub repository has @@PMSAbout: description
a GitHub repository has @@PMSCodeLanguage: language
a GitHub repository has @@PMSBranch: default_branch
a GitHub repository has @@PMSWebAddress: html_url
a GitHub repository has @@PMSPushedAt: pushed_at
a GitHub repository has @@PMSCreatedAt: created_at

a Render service has @@PMSTitle: name
a Render service has @@PMSServicePlan: serviceDetails.plan
a Render service has @@PMSRegion: serviceDetails.region
a Render service has @@PMSRuntime: serviceDetails.runtime, serviceDetails.env
a Render service has @@PMSWebAddress: serviceDetails.url
a Render service has @@PMSRepository: repo
a Render service has @@PMSBranch: branch
a Render service has @@PMSCreatedAt: createdAt
a Render service has @@PMSUpdatedAt: updatedAt

a WhatsApp number has @@PMSNickname: verified_name
a WhatsApp number has @@PMSVerifiedName: verified_name
a WhatsApp number has @@PMSNumberStatus: status
a WhatsApp number has @@PMSQualityRating: quality_rating

a Twilio number has @@PMSNickname: friendly_name
a Twilio number has @@PMSNumberType: type
a Twilio number has @@PMSNumberStatus: status
a Twilio number has @@PMSCreatedAt: date_created

a Google calendar has @@PMSTitle: summaryOverride, summary, id
a Google calendar has @@PMSAbout: description
a Google calendar has @@PMSTimezone: timeZone
a Google calendar has @@PMSVisibility: accessRole

a Google event has @@PMSEventPlace: location
a Google event has @@PMSEventVideo: hangoutLink
a Google event has @@PMSWebAddress: htmlLink

a Stripe account has @@PMSAccountName: settings.dashboard.display_name, business_profile.name, id
a Stripe account has @@PMSAccountEmail: email
a Stripe account has @@PMSAccountCurrency: default_currency
a Stripe account has @@PMSAccountCountry: country` },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // what the page of Supplies shows (saidapp.js), and how anybody makes such an app
    { key: 'ShowTheSuppliesOrdered', title: 'Order supplies, and see every order', words: '@@AppPage @@SupplyOrders\n@@AppForm ##SupplyOrderForm\n@@AppColumns ##SupplyOrderProperty Home, ##SupplyOrderDelivery Delivery, ##SupplyOrderItems Items, @@ChainUserCreator Ordered by, @@ChainTime Ordered' },
    { key: 'MakeAnAppWithoutCode', after: 'ChangeTheSiteOnItsLedger', title: 'Make {an app} without code', words: "Say in one {intent} what the page of {an app} shows, and the {app} is there: {a form} people fill in, a list of what they wrote, its columns and its buttons.\n\n1. Make {an entity} for the {app}, with its name and its picture, and have {an administrator} place it under {Apps}.\n2. Write its {form}: {an intent} for each thing it asks, each leading to the next.\n3. Write {an intent} that references the {app} behind {App} Page, and says the rest on lines of its own.\n\nWhoever may read that {intent} may open the {app}. What is filled in there is {an intent} of whoever wrote it, kept to the {space} they choose. It can be {a task} of somebody at once, or go to {an AI model}. {Supplies} works this way: ##ShowTheSuppliesOrdered is all there is to its page.", refs: ['AppPage'] },
    { key: 'KeepThePicturesWeShow', by: '', title: 'Keep the pictures we show', words: "Where the picture of {an entity} is served by another company, it is copied into the storage of the {site}, and the {entity} shows the copy. So nobody who looks at it is sent to that company, and it stays when it is taken down there. Which companies these are, @@PicturesFromElsewhere says.\n\n@@Loops 600\n@@JobPictures", after: 'WatchWhatMenchDoesByItself' },
    { key: 'PinOnlyAppsWithAView', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'LeftMenu', 'apps'],
      title: 'Pin only {apps} with {a view} to {a left menu}, so every entry of it opens something',
      words: 'Whenever {an app} can come into {a left menu}, in whatever way.\n\n{An app} has one function or several: {a connector}, {a view}, {a skill}, {a loop}. {A view} is something to open, so only {an app} that has one stands in {a left menu}, {a member}\'s or {a site}\'s. One without is not offered there, cannot be pinned, and is not shown where a menu still holds it. {An app} that opens on {an intent} or {an entity} stands there with that one.\nShervin, 27 December 2026: "only {apps} with the view function are allowed to be pinned to the {left menu}"' },
  ]
};
