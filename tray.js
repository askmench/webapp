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
               { intent, was, now }: the same of an intent the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // the emails Mench writes to a member, each of which they can stop (reach.js)
    { handle: 'NotificationsMenus', name: 'Notifications menus', cover: 'far fa-list-tree', named: 'Notifications', bio: 'Every menu, filter, column and name that {Notifications} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.', under: [['Menus', 37]] },
    { handle: 'EmailsYouGet', name: 'Emails', cover: 'far fa-envelope', bio: 'What {Mench} writes to {a member} about by email. Every email says how to stop it, and there {a member} chooses which of these they get. A sign-in code is not one of them: it comes when it is asked for.', under: [['NotificationsMenus', 1]] },
    { handle: 'EmailsYouGetMessages', name: 'Messages', cover: 'far fa-comment', named: 'Messages', bio: 'Someone wrote to you directly.', under: [['EmailsYouGet', 1]] },
    { handle: 'EmailsYouGetAnswers', name: 'Answers', cover: 'far fa-robot', bio: '{An AI model} you asked has answered.', under: [['EmailsYouGet', 2]] },
    { handle: 'EmailsYouGetLoops', name: 'Loops', cover: 'far fa-arrows-rotate', named: 'Loops', bio: 'What came of {a loop}, sent to the people it is for.', under: [['EmailsYouGet', 3]] },
    { handle: 'EmailsYouGetRequests', name: 'Requests', cover: 'far fa-plug', bio: '{A connector} somebody asked for, and what was decided.', under: [['EmailsYouGet', 4]] },
    { handle: 'EmailsYouGetAlerts', name: 'Spending alerts', cover: 'far fa-gauge', bio: 'What you spend on AI comes near a limit you set.', under: [['EmailsYouGet', 5]] },
    { handle: 'EmailsYouGetDomains', name: 'Your domains', cover: 'far fa-globe', named: 'Domains', bio: 'How {a domain} you are bringing to {Mench} stands.', under: [['EmailsYouGet', 6]] },
    { handle: 'EmailStopped', name: 'Email Stopped', cover: 'far fa-bell-slash', bio: 'An email {a member} no longer wants: a link to them from what they stopped, a kind of email, every email, or the list or the {loop} that sends it. Taken back when they want it again. One of the hidden types.', under: [['Follows'], ['HiddenTransaction']] },
    { handle: 'EmailBounced', name: 'Email Bounced', cover: 'far fa-envelope-open', bio: 'An address that takes no mail, as Amazon found when it tried: a link to the {member} whose address it is, or to the site where it is nobody\'s. Nothing more is sent there. Its value, the address, is private. One of the hidden types.', under: [['Follows'], ['HiddenTransaction'], ['PrivateValues']] },
    { handle: 'EmailReported', name: 'Email Reported as Spam', cover: 'far fa-flag', bio: 'An address whose reader reported an email of ours as spam: a link to the {member} whose address it is, or to the site where it is nobody\'s. Nothing more is sent there but the sign-in code they ask for. Its value, the address, is private. One of the hidden types.', under: [['Follows'], ['HiddenTransaction'], ['PrivateValues']] },
    { handle: 'TextStopped', name: 'Texts Stopped', cover: 'far fa-ban', bio: 'A phone that answered STOP: a link to the connection whose number it answered. No text goes there until it sends START. Its value, the number, is private. One of the hidden types.', under: [['Follows'], ['HiddenTransaction'], ['PrivateValues']] },
    { handle: 'SignInText', name: 'Sign-in Text', cover: 'far fa-comment-dots', bio: 'What became of one sign-in code sent by text: a link to the {member} it was for, or to the site for someone new. Its value says whether it arrived and, if not, the number {Twilio} gives the reason. One of the hidden types.', under: [['Follows'], ['HiddenTransaction'], ['PrivateValues']] },
    { handle: 'IconLocationDot', name: 'Place', cover: 'far fa-location-dot', bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 128]] },
    { handle: 'IconVideo', name: 'Video', cover: 'far fa-video', bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 129]] },
    { handle: 'IconEnvelope', name: 'Envelope', cover: 'far fa-envelope', bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 130]] },
    // Google Calendar (apps/5711512.js): its two kinds, their profiles and the fields the ledger lacked
    { handle: 'PMSCalendarProfile', name: 'Calendar Profile', cover: '📅', named: 'calendar', bio: 'What a connected account holds about one of its calendars: what it is called, the clock it keeps and what you may do with it.', under: [['DynamicProfiles', 918]] },
    { handle: 'PMSCalendars', name: 'Calendars', cover: '📅', named: 'calendar', bio: 'The calendars of a connected account that its {member} has ticked there.', under: [['PMSObjects', 28], ['DynamicSources'], ['PMSCalendarProfile']] },
    { handle: 'PMSEvents', name: 'Events', cover: '📆', bio: 'The events of a connected calendar, each {an intent} with when it starts and ends. Read shows them in {Calendar}. Read and write also lets you add, change and remove them from there, and lets {an AI model} you ask propose one, which waits for your yes.', under: [['PMSObjects', 29]] },
    { handle: 'PMSEventProfile', name: 'Event Profile', cover: '📆', named: 'Profile', bio: 'What a connected calendar holds about an event besides its title and its words.', under: [['DynamicProfiles', 919]] },
    { handle: 'PMSEventStarts', name: 'Starts', cover: '🟢', bio: 'When an event starts, by the clock of its calendar. A day alone where it lasts whole days.', under: [['PMSEventProfile', 1], ['DynamicInputField'], ['Time']] },
    { handle: 'PMSEventEnds', name: 'Ends', cover: '🔴', bio: 'When an event ends. For whole days, the last of them.', under: [['PMSEventProfile', 2], ['DynamicInputField'], ['Time']] },
    { handle: 'PMSEventPlace', name: 'Place', cover: '📍', bio: 'Where an event is.', under: [['PMSEventProfile', 3], ['DynamicInputField'], ['Text']] },
    { handle: 'PMSEventGuests', name: 'Guests', cover: '👥', bio: 'Who is invited to an event.', under: [['PMSEventProfile', 4], ['DynamicInputField'], ['Text']] },
    { handle: 'PMSEventOrganizer', name: 'Organizer', cover: '🙋', bio: 'Who made an event, where it is somebody else.', under: [['PMSEventProfile', 5], ['DynamicInputField'], ['Text']] },
    { handle: 'PMSEventAnswer', name: 'Your answer', cover: '✋', bio: 'What you answered to an invitation: accepted, tentative or needsAction.', under: [['PMSEventProfile', 6], ['DynamicInputField'], ['Text']] },
    { handle: 'PMSEventVideo', name: 'Video call', cover: '🎥', bio: 'Where the video call of an event is.', under: [['PMSEventProfile', 7], ['DynamicInputField'], ['URL']] },
    { handle: 'PMSEventID', name: 'Event ID', cover: '🔑', bio: 'The id its service gives an event, by which it is found there again.', under: [['PMSEventProfile', 9], ['DynamicInputField'], ['Text']] },
    // an intent sent to a list by email or by text (tolist.js)
    { handle: 'SendToList', name: 'Send to a List', cover: 'far fa-paper-plane', bio: 'On {an intent} of yours: send it by email or by text to {a space} you run or a list you made. Each person gets it once, and can stop hearing from that list with one press.', under: [[11047, 21]] },
    { handle: 'EmailsYouGetNewsletters', name: 'Newsletters', cover: 'far fa-newspaper', bio: '{An intent} sent to {a space} or a list you are on.', under: [['EmailsYouGet', 7]] },
    { handle: 'SentToList', name: 'Sent to a List', cover: 'far fa-paper-plane', bio: '{An intent} its writer sent to a list: a link at the {intent} to that list. Its number is how many people it was for, and its value says by which way, how it stands and how many got it. One of the hidden types.', under: [['Follows'], ['HiddenTransaction']] },
    { handle: 'SentToMember', name: 'Sent to a Member', cover: 'far fa-envelope-circle-check', named: 'Members', bio: 'Who got {an intent} that was sent to a list: a link at the {intent} to each person, whose value says by which way it went, or why it did not. One of the hidden types.', under: [['Follows'], ['HiddenTransaction']] },
    { handle: 'SendToListWays', name: 'How it is sent', cover: 'far fa-paper-plane', bio: 'The ways {an intent} can be sent to a list.', under: [['NotesMenus']] },
    { handle: 'SendToListWaysByEmail', name: 'By email', cover: 'far fa-envelope', bio: 'As an email, with its photos and the {intents} it leads on to.', under: [['SendToListWays', 1]] },
    { handle: 'SendToListWaysByText', name: 'By text', cover: 'far fa-comment-dots', bio: 'As a text, with a link to the {intent}.', under: [['SendToListWays', 2]] },
    { handle: 'SendToListStates', name: 'How a sending stands', cover: 'far fa-list-check', bio: 'How far {an intent} that was sent to a list is.', under: [['NotesMenus']] },
    { handle: 'SendToListStatesOnItsWay', name: 'On its way', cover: 'far fa-spinner', bio: 'It goes to one person after the other.', under: [['SendToListStates', 1]] },
    { handle: 'SendToListStatesDone', name: 'Done', cover: 'far fa-circle-check', bio: 'It went to everybody it could.', under: [['SendToListStates', 2]] },
    { handle: 'SendToListStatesStopped', name: 'Stopped', cover: 'far fa-circle-stop', bio: 'Its writer stopped it.', under: [['SendToListStates', 3]] },
    { handle: 'SendToListStatesAmazonDoesNotSay', name: 'Held after the first 100: Amazon does not say yet whose address takes no mail', cover: 'far fa-hand', bio: 'The rest can follow once Amazon keeps the addresses that bounce.', under: [['SendToListStates', 4]] },
    { handle: 'SendToListStatesTooManyBounced', name: 'Held: too many of the first addresses take no mail', cover: 'far fa-hand', bio: 'More than four in a hundred took none. Those are left out from now on.', under: [['SendToListStates', 5]] },
    { handle: 'SendToListStatesRefused', name: 'Held: eight in a row could not be sent', cover: 'far fa-hand', bio: 'Something is wrong with the way it is sent. {Background View} says what.', under: [['SendToListStates', 6]] },
    { handle: 'SendToListStatesNoWayOut', name: 'Held: this site cannot text now', cover: 'far fa-hand', bio: 'Its {Twilio} connection is gone, or may no longer send.', under: [['SendToListStates', 7]] },
    { handle: 'SendToListStatesNoLongerYours', name: 'Held: that list is no longer yours to write to', cover: 'far fa-hand', bio: 'Its writer no longer runs the {space}, or the list is gone.', under: [['SendToListStates', 8]] },
    { handle: 'NotReached', name: 'Why somebody is not sent it', cover: 'far fa-user-slash', bio: 'Why {an intent} does not go to somebody on the list it is sent to.', under: [['NotesMenus']] },
    { handle: 'NotReachedHaveItAlready', name: '{} have it already', cover: 'far fa-check', bio: '{An intent} goes to one person once by each way, on however many lists they are.', under: [['NotReached', 1]] },
    { handle: 'NotReachedKeepNoAddress', name: '{} keep no email address', cover: 'far fa-at', bio: 'Their {profile} holds none.', under: [['NotReached', 2]] },
    { handle: 'NotReachedKeepNoPhone', name: '{} keep no phone number', cover: 'far fa-phone-slash', bio: 'Their {profile} holds none.', under: [['NotReached', 3]] },
    { handle: 'NotReachedTakeNoMail', name: '{} have an address that takes no mail, or reported an email as spam', cover: 'far fa-envelope-open', bio: 'Amazon said so when an email was tried.', under: [['NotReached', 4]] },
    { handle: 'NotReachedAnsweredStop', name: '{} answered STOP to a text', cover: 'far fa-ban', bio: 'No text goes there until they send START.', under: [['NotReached', 5]] },
    { handle: 'NotReachedStoppedThese', name: '{} stopped these', cover: 'far fa-bell-slash', bio: 'They stopped every email, newsletters, or this list.', under: [['NotReached', 6]] },
    { handle: 'NotReachedTurnedOff', name: '{} turned their notifications off', cover: 'far fa-bell-slash', bio: 'In their {profile}, for some months or until they sign in again.', under: [['NotReached', 7]] },
    { handle: 'NotReachedCouldNotBeSent', name: '{} could not be sent it', cover: 'far fa-circle-exclamation', bio: 'Amazon or {Twilio} refused it.', under: [['NotReached', 8]] },
    { handle: 'JobSendToLists', name: 'Send to Lists', cover: 'far fa-paper-plane', bio: 'Every minute, the {intents} on their way to a list go a stretch further: first a hundred emails, then the rest once Amazon has said which addresses took no mail.', under: [['BackgroundJobs', 15]] },
    // what a price may say beside its amount, and what waits for a payment (apps/43758.js): the rules of a price, as entities anyone can read
    { handle: 'PriceCountedBy', name: 'Counted By', cover: 'far fa-calculator', bio: 'What a price can be counted by. {An intent} with a price references one of these, and it is that price for each. The {intent} that asks how many references the same one, and is answered with a number, or with two dates for nights.', under: [['PayPalInvoice']] },
    { handle: 'PerNight', name: 'Per Night', cover: 'far fa-moon', bio: 'A price for each night. How many nights is asked as a number, or as the day of arriving and the day of leaving.', under: [['PriceCountedBy', 1]] },
    { handle: 'PerPerson', name: 'Per Person', cover: 'far fa-user', bio: 'A price for each person. How many people is asked as a number. Several such questions are added up: adults and children.', under: [['PriceCountedBy', 2]] },
    { handle: 'InvoiceTax', name: 'Tax', cover: 'far fa-percent', bio: 'The tax on a price, with its name and percent after it: GST 5%. On the {intent} that starts the {invoice} it holds for every line, on {an intent} with a price for that line alone, where 0% is none. It is worked out after the discount.', under: [['PayPalInvoice']] },
    { handle: 'AfterPayment', name: 'After Payment', cover: 'far fa-lock-open', bio: '{An intent} that opens once the {invoice} before it is paid, and closes again when the money is given back. With a percent after it, once that much is paid: 25%.', under: [['PayPalInvoice']] },
    // the invoices of a member, and how each stands (apps/43758.page.js)
    { handle: 'InvoicesMenus', name: 'PayPal Invoice menus', cover: 'far fa-list-tree', named: 'PayPalInvoice', bio: 'Every menu, filter, column and name that {PayPal Invoice} shows as a list of {entities}. Each says the names of the {entities} under it, in the order of its {followers}.', under: [['Menus', 38]] },
    { handle: 'InvoicesTabs', name: 'Invoices', cover: 'far fa-file-invoice-dollar', named: 'Invoice', bio: 'The lists {PayPal Invoice} shows {a member}\'s {invoices} in: what they owe and what they are owed.', under: [['InvoicesMenus', 1]] },
    { handle: 'InvoicesTabsOwed', name: 'Owed', cover: 'far fa-hourglass-half', bio: 'Sent, and not paid in full yet.', under: [['InvoicesTabs', 1]] },
    { handle: 'InvoicesTabsLate', name: 'Late', cover: 'far fa-clock', bio: 'The day it was due has passed, and it is not paid in full.', under: [['InvoicesTabs', 2]] },
    { handle: 'InvoicesTabsPaid', name: 'Paid', cover: 'far fa-circle-check', bio: 'Paid in full, or the payment is on its way.', under: [['InvoicesTabs', 3]] },
    { handle: 'InvoicesTabsCancelled', name: 'Cancelled', cover: 'far fa-circle-xmark', bio: 'Cancelled, or paid back in full.', under: [['InvoicesTabs', 4]] },
    { handle: 'InvoicesTabsClosedSales', name: 'Closed sales', cover: 'far fa-lock', bio: '{Intents} that took a payment on the earlier platform. Nobody can buy them until whoever wrote them sells them again.', under: [['InvoicesTabs', 5]] },
    { handle: 'InvoiceStates', name: 'How an invoice stands', cover: 'far fa-file-invoice', named: 'Invoice', bio: 'How {an invoice} stands, as {PayPal} says.', under: [['InvoicesMenus', 2]] },
    { handle: 'InvoiceStatesNotPaidYet', name: 'Not paid yet', cover: 'far fa-hourglass-half', bio: 'Sent, and nothing is paid on it yet.', under: [['InvoiceStates', 1]] },
    { handle: 'InvoiceStatesPartlyPaid', name: 'Partly paid', cover: 'far fa-circle-half-stroke', bio: 'Some of it is paid.', under: [['InvoiceStates', 2]] },
    { handle: 'InvoiceStatesOnItsWay', name: 'Payment on its way', cover: 'far fa-paper-plane', bio: 'Paid, and {PayPal} has not cleared the payment yet.', under: [['InvoiceStates', 3]] },
    { handle: 'InvoiceStatesPaid', name: 'Paid', cover: 'far fa-circle-check', bio: 'Paid in full.', under: [['InvoiceStates', 4]] },
    { handle: 'InvoiceStatesPartlyRefunded', name: 'Partly refunded', cover: 'far fa-rotate-left', bio: 'Paid, and part of it given back.', under: [['InvoiceStates', 5]] },
    { handle: 'InvoiceStatesRefunded', name: 'Refunded', cover: 'far fa-rotate-left', bio: 'Given back in full.', under: [['InvoiceStates', 6]] },
    { handle: 'InvoiceStatesCancelled', name: 'Cancelled', cover: 'far fa-circle-xmark', bio: 'Cancelled before it was paid.', under: [['InvoiceStates', 7]] },
    { handle: 'JobInvoices', name: 'Ask PayPal About Open Invoices', cover: 'far fa-file-invoice-dollar', named: 'Invoice', bio: '{PayPal} says when {an invoice} is paid, refunded or cancelled. Every half hour the server also asks about the ones still open, in case it missed one.', under: [['BackgroundJobs', 14]] },
    { handle: 'JobEmailReturns', name: 'Read What Email Comes Back', cover: 'far fa-envelope-circle-check', bio: 'Every ten minutes the server asks Amazon which addresses took no mail and who reported an email as spam, and writes them down, so nothing more is sent there.', under: [['BackgroundJobs', 13]] }
  ],
  /** @type {any[][]} */ links: [
    // what connecting Google Calendar asks for, in the words Google Workspace asks it in
    ['GoogleCalendar', 'ClientID', 1, 'Client ID\nIn Google Cloud, under APIs & Services, Credentials: the OAuth client of the type Web application you made for Mench. It ends in .apps.googleusercontent.com.'],
    ['GoogleCalendar', 'ClientSecret', 2, 'Client Secret\nShown with the client ID.'],
    // the fields a calendar and an event share with other records
    ['PMSCalendarProfile', 'PMSTitle', 1], ['PMSCalendarProfile', 'PMSAbout', 2], ['PMSCalendarProfile', 'PMSTimezone', 3], ['PMSCalendarProfile', 'PMSVisibility', 4], ['PMSEventProfile', 'PMSWebAddress', 8],
    // PayPal Invoice has a page of its own now, which asks for nothing and can stand in a left menu
    ['InputsNothing', 'PayPalInvoice'], ['LeftMenu', 'PayPalInvoice', null, 'follow'],
    // at {an intent} its app has deleted, this field is the type of the link that says so, as @PMSLastMessageAt is of the latest message: without a kind the database refuses it
    ['Ideas', 'PMSDeletedAt'], ['HiddenTransaction', 'PMSDeletedAt']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    // what an AI model is told of Google Calendar (apps/5711512.js, acts.js)
    { key: 'WorkInGoogleCalendar', title: 'Say what an AI may do in a Google Calendar, and what each action needs', refs: ['GoogleCalendar', 'PMSActions'],
      when: 'When an AI may act through a connection to Google Calendar. An action whose line is taken out is not offered.',
      words: `list_events: The events of the calendars, from one day to another, earliest first: each with its id, when it starts and ends, where, and who is invited. A time is by the clock of the member's own calendar.
  from: the first day, as 2026-12-24
  to: the last day, as 2026-12-31
  words: only the events that hold these words
add_event: Propose an event. It is NOT added: it waits on your answer until the member approves it. Look at the days first with list_events, and say when something else is there at that time.
  title: what it is called
  start: when it starts: 2026-12-24 15:30, or 2026-12-24 alone for a whole day
  end: when it ends, written the same way: an hour later unless said
  place: where it is
  words: what it is about, as plain text
  guests: whom to invite, by their email addresses. Google does not email them
  calendar: the name of the calendar: the member's own unless said
change_event: Propose a change to an event. It is NOT changed until the member approves it. Say only what changes.
  event: the id of the event, as list_events gives it
  title: its new title
  start: when it starts now
  end: when it ends now
  place: where it is now
  words: what it is about now: these words replace the ones before
  guests: everyone invited now, by their email addresses
remove_event: Propose to remove an event. It is NOT removed until the member approves it.
  event: the id of the event, as list_events gives it` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ intents: [
    { key: 'ChooseWhatMenchEmailsYou', title: 'Choose what {Mench} emails you', after: 'TakeYourFirstSteps',
  words: `Every email says at its foot how to stop it, and one press does. The foot of {Notifications} lists what else {Mench} writes to you about, each to stop or to get again. Only a sign-in code always comes, because you asked for it.`,
  refs: ['notifications'] },
    { key: 'SellSomethingAndSeeItPaid', title: 'Sell something, and see it paid', after: 'GetWorkDoneAsATeam',
  words: `Reference @@PayPalInvoice in the {intent} that starts the part of a path {an invoice} is made from. What a reader picks there that has a price is added up, and {PayPal} emails them the {invoice} when they finish that part. A price can be for each night or each person, with a tax, a discount, and a part due now. {An intent} that references @@AfterPayment opens only once they have paid.

Your {invoices} then stand in one list: who owes, who is late, and who has paid, as soon as {PayPal} says so.`,
  refs: ['PayPalInvoice', 'AfterPayment'] },
    { key: 'SendAnIntentToAList', title: 'Send {an intent} to a list, by email or by text', after: 'GetWorkDoneAsATeam',
  words: `The menu of {an intent} you wrote sends it to {a space} you run or a list you made. Before anything goes you see who gets it, who does not and why, and what they will read. Each person gets it once, and can stop hearing from that list with one press.` },
    { key: 'KeepYourGoogleCalendarHere', title: 'Keep your {Google Calendar} here, and change it from here', after: 'GetWorkDoneAsATeam',
  words: `Connect your {Google Calendar}, and its events stand in {Calendar} beside every other date that concerns you. Add one, change it or remove it there, and {Google Calendar} has it at once. What changes in {Google Calendar} shows here within a minute or so.`,
  refs: ['calendar', 'GoogleCalendar'] }
  ]
};
