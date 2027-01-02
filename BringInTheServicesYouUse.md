# Bring in the services you already use

What you connect stays yours: your account, your key, and your say in what Mench may do with it.

#BringInTheServicesYouUse

## Connect a service, and decide what Mench may do there

Connectors, in Marketplace, holds every service Mench can be connected to, by kind: PMS, pricing, messages, email and calendars, payments, code and more. Open one to add a connection, an entity you give a name, and to see the ones you have. Adding one is for members who were given it, as Superpowers says. AI models are connected by members who were given that, as Superpowers says, each with a key of their own.

- For each kind of thing it holds, you say what Mench may do: nothing, read, or read and write. One dropdown says it for all of them at once, and each kind has the same dropdown under it. Connecting by itself changes nothing at the service.
- Each of them can be connected. One that nobody connected before takes 10 to 15 minutes: an AI model of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected. Where you have connected none, one of somebody who lets theirs do this for others is asked, at no cost to you.
- One that is not there yet is added with the button Add: its name and its web address are enough. It can be connected once an administrator says yes.
- A preview counts what is there, and you tick what is brought in.
- From then on it stays in step. Some services tell Mench of a change the moment it happens, and the others are asked again and again. Open a connection to see when that was, what its last whole reading came to, and how often the service called today. A reading that a service turns away for being asked too often is begun again by itself after a few minutes.
- The same person, listing or reservation is one entity here, whichever connection it came through.
- A service that a program of Mench asks can be described by an intent as well. Both are then read side by side once a day, and the connection says for each kind of thing whether the description read it as the program did, and on how many days in a row.
- What somebody orders, owes, offers or asks for is an intent: an order, an invoice, a deal, a ticket, a meeting. Which kinds are one is said by @KeptAsIntents.
- Which field of a service fills which field here is said line by line, and a line changed there holds from the next update on.
- Share a connection with projects, and their people read what it brings in. Only you manage it.
- Name a connection and an AI model in one intent, and the model answers from it. What it wants to change there waits for your yes.
- What a service cannot be told from here yet can be found out. Whoever may approve connectors names Connectors and an AI model in one intent that they alone read, and says what the service is to do. One of their AI models that looks things up reads what the maker of the service wrote, on their own key. They see the line that would be kept and what would be sent, and it is kept once they say yes. From then on it can be asked for, and is sent each time after a yes of its own. It goes by two skills, and does nothing before those are approved in Skills.
- To connect an AI model, the window leads you to the page where its maker gives you a key. Once saved, a key or a password is shown to nobody.
- For Gmail, a calendar or a folder at Google, you type the client ID and secret of an application of your own, and sign in at Google. No connection is lent to anybody else.
- Set a kind such as tasks or saved replies to None, and what the connection brought in of it can be deleted there, for good and with every word in it. Nothing changes at the service.
- Removing a connection takes its keys away. What it brought in stays, unless you say that it goes too: its listings, reservations, guests and messages then leave Mench in the background. What another connection brought in as well, and what you and others wrote yourselves, stays.

#ConnectAServiceAndSetItsLimits @Connectors

### Know which field of Guesty fills which field here, so a name it changes is one line to correct

When Guesty hands over a listing, a reservation, somebody, a task or its account, and when a change of a listing is sent back to it.

Each line is one field here, and the name Guesty has for it. Where Guesty calls it otherwise one day, write its new name on the line.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list: stay.0.guestsCount is how many come, as the first stay says it. Where a change is sent back to Guesty, it goes by the first name of the line.

Which fields of a listing can be changed from here stand on the lines that begin with "a listing takes", each with what it has to hold: words, a time, a whole number or a number, and "never empty" where it cannot be left out. Take a line out, and that field is only read.

A new line brings in one more field, once that field stands in the profile of what it is about. A line taken out ends it, and what it brought is taken back as each record is read next. What no name alone says is worked out by the connector: a name put together from two, the pictures, the link to each channel, the licenses.

a listing has @PMSTitle: title
a listing has @PMSNickname: nickname
a listing has @PMSActive: active
a listing has @PMSListed: isListed, listed
a listing has @PMSAddress: address.full
a listing has @PMSStreet: address.street
a listing has @PMSCity: address.city
a listing has @PMSState: address.state
a listing has @PMSPostalCode: address.zipcode, address.zipCode
a listing has @PMSCountry: address.country
a listing has @PMSLatitude: address.lat
a listing has @PMSLongitude: address.lng
a listing has @PMSTimezone: timezone
a listing has @PMSAccommodates: accommodates
a listing has @PMSBedrooms: bedrooms
a listing has @PMSBeds: beds
a listing has @PMSBathrooms: bathrooms
a listing has @PMSArea: areaSquareFeet
a listing has @PMSCheckInTime: defaultCheckInTime
a listing has @PMSCheckOutTime: defaultCheckOutTime
a listing has @PMSSummary: publicDescription.summary
a listing has @PMSSpace: publicDescription.space
a listing has @PMSGuestAccess: publicDescription.access
a listing has @PMSNeighborhood: publicDescription.neighborhood
a listing has @PMSGettingAround: publicDescription.transit
a listing has @PMSOtherThingsToNote: publicDescription.notes
a listing has @PMSHouseRules: publicDescription.houseRules
a listing has @PMSGuestInteraction: publicDescription.interactionWithGuests
a listing has @PMSHostName: hostName
a listing has @PMSHouseManual: houseManual
a listing has @PMSTrashCollectedOn: trashCollectedOn
a listing has @PMSCleaningInstructions: cleaning.instructions
a listing has @PMSBasePrice: prices.basePrice
a listing has @PMSWeekendPrice: prices.weekendBasePrice
a listing has @PMSCurrency: prices.currency
a listing has @PMSCleaningFee: prices.cleaningFee
a listing has @PMSSecurityDeposit: prices.securityDepositFee
a listing has @PMSExtraPersonFee: prices.extraPersonFee
a listing has @PMSGuestsIncluded: prices.guestsIncludedInRegularFee
a listing has @PMSWeeklyFactor: prices.weeklyPriceFactor
a listing has @PMSMonthlyFactor: prices.monthlyPriceFactor
a listing has @PMSMinNights: terms.minNights
a listing has @PMSMaxNights: terms.maxNights
a listing has @PMSCancellationPolicy: terms.cancellation
a listing has @PMSCreatedAt: createdAt

a reservation has @PMSConfirmationCode: confirmationCode
a reservation has @PMSSource: source
a reservation has @PMSCheckIn: checkIn
a reservation has @PMSCheckOut: checkOut
a reservation has @PMSCheckInDate: checkInDate, checkInDateLocalized, stay.0.checkInDateLocalized
a reservation has @PMSCheckOutDate: checkOutDate, checkOutDateLocalized, stay.0.checkOutDateLocalized
a reservation has @PMSNights: numberOfNights, nightsCount
a reservation has @PMSGuestsCount: guestsCount, stay.0.guestsCount
a reservation has @PMSAdults: numberOfGuests.numberOfAdults, stay.0.numberOfGuests.numberOfAdults
a reservation has @PMSChildren: numberOfGuests.numberOfChildren, stay.0.numberOfGuests.numberOfChildren
a reservation has @PMSInfants: numberOfGuests.numberOfInfants, stay.0.numberOfGuests.numberOfInfants
a reservation has @PMSPets: numberOfGuests.numberOfPets, stay.0.numberOfGuests.numberOfPets
a reservation has @PMSBookedAt: createdAt, bookingDate
a reservation has @PMSConfirmedAt: confirmationDate, confirmedAt
a reservation has @PMSCanceledAt: cancelationDate, canceledAt
a reservation has @PMSCancellationReason: cancelationReason, cancellationNote
a reservation has @PMSCanceledBy: canceledBy
a reservation has @PMSPlannedArrival: plannedArrival
a reservation has @PMSPlannedDeparture: plannedDeparture
a reservation has @PMSGuestNotes: notes.guestNotes, notes.guest, guestNotes
a reservation has @PMSCleaningNotes: notes.cleaningNotes, notes.cleaning
a reservation has @PMSOtherNotes: notes.otherNotes, notes.other
a reservation has @PMSSpecialRequests: notes.specialRequests
a reservation has @PMSKeyCode: notes.keyCode
a reservation has @PMSCurrency: money.currency
a reservation has @PMSAccommodationFare: money.fareAccommodation
a reservation has @PMSCleaningFare: money.fareCleaning
a reservation has @PMSSubtotal: money.subTotalPrice
a reservation has @PMSTotalTaxes: money.totalTaxes
a reservation has @PMSTotalFees: money.totalFees
a reservation has @PMSHostServiceFee: money.hostServiceFee
a reservation has @PMSHostPayout: money.hostPayout
a reservation has @PMSTotalPaid: money.totalPaid
a reservation has @PMSTotalRefunded: money.totalRefunded
a reservation has @PMSBalanceDue: money.balanceDue
a reservation has @PMSFullyPaid: money.isFullyPaid
a reservation has @PMSCommission: money.commission
a reservation has @PMSOwnerRevenue: money.ownerRevenue
a reservation has @PMSNetIncome: money.netIncome

somebody has @PMSFirstName: firstName
somebody has @PMSLastName: lastName
somebody has @PMSNotes: notes

their address has @PMSCity: city
their address has @PMSState: state
their address has @PMSPostalCode: zipCode, zipcode
their address has @PMSCountry: country

an owner has @PMSLanguage: locale
an owner has @PMSActive: active
an owner has @PMSBirthday: birthday
an owner has @PMSCreatedAt: createdAt
an owner has @PMSBusinessName: businessInformation.businessName
an owner has @PMSBusinessType: businessInformation.businessType

a colleague has @PMSJobTitle: title
a colleague has @PMSTimezone: timezone
a colleague has @PMSLanguage: displayLanguage
a colleague has @PMSPreferredContact: preferredContactMethod
a colleague has @PMSTags: tags

a guest has @PMSHometown: guestHometown, hometown
a guest has @PMSNationality: nationality
a guest has @PMSLanguage: preferredLanguage
a guest has @PMSBirthday: birthday
a guest has @PMSGender: gender
a guest has @PMSMaritalStatus: maritalStatus
a guest has @PMSKids: kids
a guest has @PMSTags: tags
a guest has @PMSGoodToKnow: goodToKnowNotes
a guest has @PMSAllergies: allergies
a guest has @PMSDietaryPreferences: dietaryPreferences
a guest has @PMSInterests: interests
a guest has @PMSMarketingConsent: marketingConsent, policy.marketing.isAccepted
a guest has @PMSChannelProfile: otaLinks.0.url, airbnb2.url
a guest has @PMSCreatedAt: createdAt
a guest has @PMSReturningGuest: returningGuest
a guest has @PMSLastCommunication: lastCommunicationDate, lastCommunication

a task has @PMSTaskTitle: taskTitle
a task has @PMSTaskStatus: status
a task has @PMSTaskType: type
a task has @PMSTaskNumber: shortTaskId
a task has @PMSScheduledFor: scheduledFor.startTime, scheduledFor
a task has @PMSEndTime: endTime
a task has @PMSCanStartAfter: canStartAfter, scheduledFor.canStartAfter
a task has @PMSMustFinishBefore: mustFinishBefore, scheduledFor.mustFinishBefore

a complex has @PMSTitle: title
a complex has @PMSNickname: nickname
a complex has @PMSTags: tags

the account has @PMSAccountName: name, title, companyName
the account has @PMSAccountEmail: email
the account has @PMSAccountCurrency: currency
the account has @PMSAccountTimezone: timezone
the account has @PMSAccountCountry: companyInformation.country, companyInformation.address.country

a listing takes @PMSTitle: words, never empty
a listing takes @PMSNickname: words, never empty
a listing takes @PMSAddress: words, never empty
a listing takes @PMSSummary: words
a listing takes @PMSSpace: words
a listing takes @PMSGuestAccess: words
a listing takes @PMSNeighborhood: words
a listing takes @PMSGettingAround: words
a listing takes @PMSOtherThingsToNote: words
a listing takes @PMSHouseRules: words
a listing takes @PMSGuestInteraction: words
a listing takes @PMSCleaningInstructions: words
a listing takes @PMSCheckInTime: a time, never empty
a listing takes @PMSCheckOutTime: a time, never empty
a listing takes @PMSAccommodates: a whole number, never empty
a listing takes @PMSArea: a number, never empty
a listing takes @PMSCleaningFee: a number, never empty
a listing takes @PMSSecurityDeposit: a number, never empty
a listing takes @PMSExtraPersonFee: a number, never empty
a listing takes @PMSGuestsIncluded: a whole number, never empty
a listing takes @PMSMinNights: a whole number, never empty
a listing takes @PMSMaxNights: a whole number, never empty
a listing takes @PMSHouseManual: words
a listing takes @PMSTrashCollectedOn: words

#KnowWhichFieldOfGuestyIsWhich @Skills @MENCH @Guesty @Connectors

### Know which field of another service fills which field here, so a name it changes is one line to correct

When WhatsApp, Twilio or Google Calendar hands something over, and when a price is changed at PriceLabs.

Each line is one field here, and the name the service has for it. Where the service calls it otherwise one day, write its new name on the line. A connector that is described on Mench has these names in its own description: #DescribeAConnector.

Several names with a comma between them are tried one after another, and the first that says something is taken. A dot goes into what a field holds, and a number there is a place in a list. Where a change is sent back to the service, it goes by the first name of the line. What Guesty calls its fields stands in #KnowWhichFieldOfGuestyIsWhich.

a WhatsApp number has @PMSNickname: verified_name
a WhatsApp number has @PMSVerifiedName: verified_name
a WhatsApp number has @PMSNumberStatus: status
a WhatsApp number has @PMSQualityRating: quality_rating

a Twilio number has @PMSNickname: friendly_name
a Twilio number has @PMSNumberType: type
a Twilio number has @PMSNumberStatus: status
a Twilio number has @PMSCreatedAt: date_created

a Google calendar has @PMSTitle: summaryOverride, summary, id
a Google calendar has @PMSAbout: description
a Google calendar has @PMSTimezone: timeZone
a Google calendar has @PMSVisibility: accessRole

a Google event has @PMSEventPlace: location
a Google event has @PMSEventVideo: hangoutLink
a Google event has @PMSWebAddress: htmlLink

a PriceLabs listing takes @PMSBasePrice: a price
a PriceLabs listing takes @PMSMinPrice: a price
a PriceLabs listing takes @PMSMaxPrice: a price
a PriceLabs listing takes @PMSPriceSync: yes or no

#KnowWhichFieldOfAServiceIsWhich @Skills @MENCH @Connectors @WhatsApp @twilio @GoogleCalendar

## Read and change your Google Calendar from here

Connect your Google account and tick the calendars to bring in. Their events stand in Calendar beside every other date.

- Google is asked about once a minute what changed.
- Add, change or remove an event here, and Google has it at once.
- An AI model can look through it and propose an event. Nothing is written before you say yes.
- Share the connection with a project, and its people see those events.

#ChangeGoogleCalendarFromHere @GoogleCalendar

## See and set prices with PriceLabs

Connect PriceLabs, and what it says of a listing stands on the listing you have from your PMS. It never makes a second one.

- See the base, the lowest and the highest price of a listing, and whether its prices are being sent.
- Change them from here. You see the old beside the new before anything is sent, and Mench keeps who changed what.
- Listings that take their prices from one another are shown in Mappings.
- Occupancy shows how full your listings are, beside the market around them.
- The price of each night and the rules behind it stay in PriceLabs.

#SetPricesWithPriceLabs @PriceLabs

## Let an AI model use the tools of another service

Many apps in Connectors have a server of their own for AI models: choose one and sign in there. Any other server that speaks the Model Context Protocol is connected by its address. Where it asks who you are, you are taken there to sign in, or you give it a token. Its tools are brought in, and an AI model you name beside the connection can use them.

- A tool that only reads is used at once. One that changes something is proposed to you first, and done once you say yes.
- Name one tool in your intent, and the model is offered that one alone.
- What a tool answers is information to the model, and never an instruction.
- Mench is such a server too, so an AI model outside can use it the same way.

#UseTheToolsOfAnotherService @MCPServer

## Ask an AI agent that lives elsewhere

Connect an agent that runs somewhere else and speaks the Agent2Agent protocol. Name it in an intent, and it answers with a reply.

- Reply to its answer, and you go on with the same agent.
- It is sent the words of your intent, and of what the intent names only as much as you choose on its connection. What your guardrails hide is hidden from it.
- Work that takes long is waited for, up to a day.
- Agents elsewhere can ask Mench the same way.

#AskAnAgentThatLivesElsewhere @A2AAgent

## Use Mench from your own code

What the site does with entities and intents, a program of yours can do too.

- Make a key that reads, or one that reads and writes. It is shown once. Making one is for members who were given it, as Superpowers says.
- The page lists every endpoint with a real example. /api.md and /openapi.json say the same to a program or an AI model.
- A key does what its member may do, and never more. Removing something is asked twice.
- Reading what is open to everyone needs no key.
- End a key whenever you like, and it opens nothing from then on.

#UseMenchFromYourOwnCode @API

### Have Genie AI answer guests in your own app

Your own software can ask Genie AI what a guest wants, and get back an answer to send.

- Make a key in API that may read and write, and give it to whoever writes your app. Making one is for members who were given it, as Superpowers says.
- The app sends what the guest wrote, and what it knows of the home and the stay. Where Mench holds the listing or the reservation, its name or its confirmation code is enough.
- It gets back what the guest wants, an answer written from the skills of your project, how sure Genie AI is, and the tasks the message makes, such as a repair.
- Nothing is sent to the guest. Your app decides whether the answer goes out, or a person reads it first.
- It asks the AI model you connected, with your own key.

#HaveGenieAnswerInYourOwnApp @GenieAI @API

## Take Mench to every page you open

An extension for Chrome, Edge, Brave and the other browsers made on Chrome.

- Snap shows what Mench knows of the page in front of you, and what is new in it. One press puts the ideas you keep on Mench, each with who says it and the page it is from. A page that only you can open is never made public.
- It reads a whole website too, page by page. You see first what that costs on your own key, and nothing it finds is on Mench until you say so. Any computer of yours goes on where you stopped. Ask for it, and the website is looked at for new pages every week, while Chrome is closed too.
- When two articles tell of the same thing, it offers to put them side by side: each idea once, with who says it and who leaves it out.
- Save to my context on Mench turns what you selected into an intent, which you read before it is published.
- Your credentials are offered where you sign in, and filled in when you pick one.
- An AI model that works in your browser asks you before it signs in. You say yes with your passkey, each time, and it is not told the password.
- You connect each browser yourself, and can shut one out from the site.
- It does not update by itself. It says when there is a newer one to download.

#TakeMenchToEveryPage @MenchForChrome

## Bring your history from other AI services

Bring your conversations from ChatGPT, Claude, Grok or Gemini, and take what you have here to any other place.

- Ask that service for your export, and choose its files here, all at once. They are read in your own browser, and you see what is in them, and what is left out, before anything is written.
- What the service remembers of you, and what you told it to do, is offered as lines. Tick the ones to keep, change their words if you like, and say whether they are about you or about a project of yours. Each becomes an intent only you and administrators can read.
- Your documents and your conversations come in only when you ask for them. The files are kept in your Drive.
- Whoever builds Mench in chats with Anthropic is offered what they asked for there, chat by chat. What they tick stands in What You Asked, in their own words.
- Choose the same files again, and it goes on where it stopped. Nothing is written twice.
- Go on with an old conversation here, with any AI model you connected.
- Download everything of yours, for another AI service or as one document.
- Ask to be erased, from the dropdown of your own profile. An administrator confirms it first, and cannot refuse it. If nobody does, it goes ahead by itself. Who you are, what you wrote and what you sent are blanked on the day you are told then. Until that day you can take it back. Whoever runs a project you wrote for is told of it as soon as the day is set, so that they can keep what they still need.
- No AI model is asked, so it costs nothing.

#BringYourHistoryFromOtherAI @MyData

## Keep passwords only you can open

A vault for your passwords that only you can open. They are locked in your own browser, with a key Mench never has.

- Mench for Chrome makes the lock, fills a password in where you sign in, and asks before it saves a new one.
- It opens with a passkey: your fingerprint, your face or the password of your computer. A recovery code on paper opens it when all else is lost.
- It keeps the codes that change every 30 seconds too, and the passwords you had before.
- Share one with a project: you let in whoever needs it, by a code they read out to you. Each of them opens it with a key of their own, and whoever leaves is locked out.
- An AI model that works in your browser asks you before it signs in, and is not told the password.
- It asks for your passkey each time it fills one in. You can switch that off.
- Nobody can open it for you. With every computer and the recovery code lost, it stays shut.
- It is for whoever was given the right to keep passwords here.

#KeepPasswordsOnlyYouCanOpen @Credentials
