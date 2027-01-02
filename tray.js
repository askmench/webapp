// @ts-check
// https://mench.com/@4341 Interactions
// The tray: what the code needs and Mench does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are Mench's. A change that needs a new one lays it here, once. At its
   next start the server writes what Mench never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'). It says where a name comes from, which an AI model is
               told beside what an entity is. A rename changes nothing but the one that is renamed
     links     [the entity it stands under, the entity, its place, what the link says]: two entities Mench holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with, and name more of them the same way. A fifth, '': the site itself writes it, and not whom `by` names
               A sixth, the number of an interaction: two that stood so before it, and were taken apart, do so again (registry.js)
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. { intent, to } alone gives it another hashtag, so that an app can have its address. An entity or an intent in one is written with one sign, @Handle or #Hashtag, by what it was born with. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on, alone where nothing else of an entity changes (`from`: the handle it goes by now, where that is not the one it was born with)
     named     [the entity a name comes from, the entity]: two Mench holds already, the second named after the first from now on
     blocked   [a list, the entity]: what that list leaves out from now on (listed.js, leftOut), such as what the feed does not show
     apart     [the entity it stands under, the entity]: two that no longer go together, taken apart where the one stands under the other still. A third: the type of the link that is taken back, where it is another (ID.BLOCK)
     merged    [the entity, the one it is from now on]: two that turned out to be one. The first ends, what names it names the other, and its address leads there (merge.js)
     moved     [the entity it stands under, the entity, the place it had, its place from now on]: one that stands at another place in a list Mench holds. Only where it stands at the one it had still
               A fifth: what that link says from now on, as in `links`
               An entity in any of these is named by the handle it was born with, or by its number, where another was born with the same
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     waits     what the code looks for and is not to be written yet: { its handle: what it waits for }. Mench Tests does not miss it, and nobody else can take the handle (born.js, kept)
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by, waits } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him. With `waits: true` it is only proposed: it is there to be read, in Skills and in At Work, with a Yes and a No, and nobody goes by it before that yes
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity (@@6683 to one the code knows by its number, ids.js) and ##Name to an intent, one of this tray too; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A list goes here by the handle it was born with, or by its number (ids.js). What it is called today finds nothing, and the start says so in its log: "was not placed under".

   A new app stands under 'apps', under 'InputsNothing' where its page asks for nothing, under 'RequireMemberApps' where it is
   for members alone. One with a view, an interface to whoever reads, is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
// Genie AI's own lines (apps/7704294.tray.json)
const genie = require('./apps/7704294.tray.json');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // an app that is a list of what stands on Mench (apps/7938657.list.js)
    { handle: 'AppEntities', name: 'List an App Shows', cover: 'far fa-table-list', under: [['AppPage', 3]], bio: 'The list the page of {an app} is.\nWrite {an entity} after this reference, on the same line. What stands under that {entity} is shown, a line each, such as every country under @Countries. The columns are what is said of each: after @AppColumns, a field, a fact that names another such as @Capital, or an {entity} others stand under, of which each line says the one it stands under too. Such {an app} needs no form and no code.' },
    // who counts as somebody where it is asked who may know on which lists a person stands (spaces.js, SOMEBODY)
    { handle: 'ListsOfPeople', name: 'Lists of People', cover: 'far fa-users-rectangle', under: [['PlatformDefault', 32]], bio: 'Whoever stands on one of these lists is a person, with an account on {Mench} or without one. Where a person stands is told to them, to whoever runs that list, and to {administrators}, and to nobody else. Whoever has an account is one anyway.' },
    // two changes of one text that began from the same words (merge.js)
    { handle: 'LinesOfTwoChangesPutTogether', name: 'Lines of Two Changes Put Together', cover: 'far fa-code-merge', under: [['ServerLimits', 101, '2500']], bio: 'Where two people change the same text at once both changes are put together line by line. A text with more lines than this is not: whoever comes second is shown the two whole, and chooses.' },
    // how close the guess of Cash Flow was (checked, apps/12779729.weeks.js)
    { handle: 'CashFlowChecks', name: 'How Close the Guess Was', cover: 'far fa-bullseye', under: [['CashFlowMenus', 16]], bio: 'What {Cash Flow} says of each past week to show how close its guess was, in this order.' },
    { handle: 'CashFlowGuessed', name: 'Guessed', cover: 'far fa-wand-magic-sparkles', under: [['CashFlowChecks', 2]], bio: 'What {Cash Flow} would have said comes in that week, some weeks before it began: what was booked by then, and what was likely.' },
    { handle: 'CashFlowCame', name: 'Came', cover: 'far fa-circle-check', under: [['CashFlowChecks', 3]], bio: 'What the payouts of that week came to, as its {reservations} stand today.' },
    { handle: 'CashFlowOffBy', name: 'Off by', cover: 'far fa-arrows-left-right', under: [['CashFlowChecks', 4]], bio: 'How far the guess was from what came, in hundredths of what came. Above zero the guess was too high.' },
    { handle: 'DaysAheadAGuessIsCheckedAt', name: 'Days Ahead a Guess Is Checked At', cover: 'far fa-hashtag', under: [['HospitalityLimits', 150, '28']], bio: 'How many days before a week began the guess of {Cash Flow} is taken that is held against what the week came to.' },
    { handle: 'WeeksAGuessIsCheckedFor', name: 'Weeks a Guess Is Checked For', cover: 'far fa-hashtag', under: [['HospitalityLimits', 151, '8']], bio: 'For how many past weeks {Cash Flow} shows how close its guess was.' },
    // the last decisions of Cash Flow and of a dropped statement that the code made (apps/12779729.js, apps/7930782.file.js)
    { handle: 'HomeownersArePaidByCheckOut', name: 'Homeowners Are Paid by Check-Out', cover: 'far fa-right-from-bracket', under: [['BillDays', 3]], bio: 'A rule that says on which day homeowners are paid and references this has them paid what the {reservations} that ended in the month before brought them. Without it, what those that began in it brought them.' },
    { handle: 'StatementColumns', name: 'What a Column of a Statement Can Be', cover: 'far fa-table-columns', under: [['ReconciliationMenus', 12]], bio: 'What a column of a file that is dropped in {Payout Monitor} can be said to hold, in this order. Take one away, and it is offered no more.' },
    { handle: 'TransactionsOfAStatementWrittenAtOnce', name: 'Transactions of a Statement Written at Once', cover: 'far fa-hashtag', under: [['HospitalityLimits', 149, '200']], bio: 'How many transactions of a file that is dropped in {Payout Monitor} are written together.' },
    // what a described app can be told to do, and what it tells by itself (apps/3900164.does.js)
    { handle: 'ConnectorOne', name: 'One of Them Is At', cover: 'far fa-crosshairs', under: [['HowAConnectorWorks', 27]], bio: 'Where one row of a list is asked for by itself, under that list. Behind it: a path with id in double braces, then where in the answer it lies, a dot for the answer itself. What the {app} calls about is read so, and what was changed from here is read back so.' },
    { handle: 'ConnectorRowChanged', name: 'A Row Was Changed At', cover: 'far fa-clock-rotate-left', under: [['HowAConnectorWorks', 28]], bio: 'Where a row says when it was last changed, under its list. Behind it: what the {app} calls it. The {messages} of {a conversation} are then asked for only where it was written in since.' },
    { handle: 'ConnectorMessages', name: 'Its {Messages} Are At', cover: 'far fa-comments', under: [['HowAConnectorWorks', 29]], bio: 'Under a list of {Conversations}: where what was said in one of them is asked for. Behind it: a path with id in double braces. The lines after it are of its {messages}: where they lie, what tells one from another, the next page, its words, when it was sent and who wrote it.' },
    { handle: 'ConnectorSays', name: 'Its Words Are In', cover: 'far fa-quote-left', under: [['HowAConnectorWorks', 30]], bio: 'Where {a message} or {a review} holds its words. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorSentAt', name: 'It Was Sent At', cover: 'far fa-clock', under: [['HowAConnectorWorks', 31]], bio: 'Where {a message} or {a review} says when it was written. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorByGuest', name: 'The {Guest} Wrote It Where', cover: 'far fa-person-walking-luggage', under: [['HowAConnectorWorks', 32]], bio: 'What shows that {a message} came from the {guest}. Behind it: what the {app} calls that, then the words it says there, as in isIncoming 1. With no words: anything but nothing, zero and no.' },
    { handle: 'ConnectorBy', name: 'It Was Written By', cover: 'far fa-signature', under: [['HowAConnectorWorks', 33]], bio: 'Where {a message} or {a review} says the name of whoever wrote it. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorVia', name: 'It Came By', cover: 'far fa-route', under: [['HowAConnectorWorks', 34]], bio: 'Where {a message} says which way it went, such as a text or an email. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorFiles', name: 'Its Photos and Files Are In', cover: 'far fa-paperclip', under: [['HowAConnectorWorks', 35]], bio: 'Where {a message} says at which addresses its photos and files lie. Behind it: what the {app} calls it, with a dot where it lies deeper, as in attachments.url.' },
    { handle: 'ConnectorAnswer', name: 'An Answer Is Sent To', cover: 'far fa-reply', under: [['HowAConnectorWorks', 36]], bio: 'Where an answer to {a guest} goes out, after the lines about {messages}. Behind it: POST and a path with id in double braces. @ConnectorAsks under it is what is sent, with words in double braces where the answer goes, and way where there are several ways. Nothing goes out before somebody presses Send or says yes.' },
    { handle: 'ConnectorWays', name: 'It Can Be Sent By', cover: 'far fa-shuffle', under: [['HowAConnectorWorks', 37]], bio: 'The ways an answer can go. Behind it: the word the {app} has for each, a colon and what it is called here, with a comma between two, as in sms: Text, email: Email.' },
    { handle: 'ConnectorReply', name: 'It Was Answered With', cover: 'far fa-reply-all', under: [['HowAConnectorWorks', 38]], bio: 'Under a list of {reviews}: where the answer of the host stands. Behind it: what the {app} calls it.' },
    { handle: 'ConnectorShut', name: 'A Night Is Closed Where', cover: 'far fa-calendar-xmark', under: [['HowAConnectorWorks', 39]], bio: 'Under a list of {calendar} blocks whose rows are the nights of one home: what shows that a night was closed by hand. Behind it: what the {app} calls it, then the words it says there, as in status blocked, closed. The path of that list holds each, first and last in double braces: the home, and from which night to which.' },
    { handle: 'ConnectorTaken', name: 'A Night Is Taken Where', cover: 'far fa-calendar-check', under: [['HowAConnectorWorks', 40]], bio: 'The same of a night that somebody has booked. Behind it: what the {app} calls it, then the words it says there.' },
    { handle: 'ConnectorSaves', name: 'It Is Changed At', cover: 'far fa-pen-to-square', under: [['HowAConnectorWorks', 41]], bio: 'Which fields of a list are changed from {Mench}, and where that is sent. Behind it: our fields, with a comma between them, then POST, PUT or PATCH and a path with id in double braces. Each goes by the name its row has for it. @ConnectorAsks under it says it otherwise, with fields in double braces where they go.' },
    { handle: 'ConnectorChange', name: 'It Takes a Change At', cover: 'far fa-bolt', under: [['HowAConnectorWorks', 42]], bio: 'Something the {app} can be told to do. Behind it: which kind of ours it changes, then POST, PUT, PATCH or DELETE and the path, then in a few words what it does and what each name in double braces stands for. @ConnectorAsks under it is what is sent. A kind in double braces, such as @GuestReviews, stands for the one that is meant, and goes out as the number it has at the {app}. {An AI model} only proposes it: nothing is sent before its {member} says yes.\nThree of them are also made with a press. @PMSBlocks: nights closed, and opened again, with @Listings, first, last and free in double braces. @Reservations and @PMSReservationCanceled: one called off. @Reservations, @PMSCheckInDate and @PMSCheckOutDate: other nights, with arrives and leaves in double braces.' },
    { handle: 'ConnectorCalls', name: 'It Is Asked to Call At', cover: 'far fa-bell-on', under: [['HowAConnectorWorks', 43]], bio: 'Where the {app} is asked to call {Mench} the moment something happens there. Behind it: POST and the path. @ConnectorAsks under it is what is sent, with address in double braces for what it is to call, and secret for what nobody else knows. @ConnectorRowID says what it calls that. An {app} that cannot be asked is set up by hand: then the words behind it say how.' },
    { handle: 'ConnectorCallsEnd', name: 'Its Calls End At', cover: 'far fa-bell-slash', under: [['HowAConnectorWorks', 44]], bio: 'Where it is told to call no more. Behind it: DELETE and a path with id in double braces.' },
    { handle: 'ConnectorSecret', name: 'It Signs Its Calls With', cover: 'far fa-key', under: [['HowAConnectorWorks', 45]], bio: 'For an {app} that makes the secret of its calls itself: where its answer says it, once it was asked to call. Behind it: what the {app} calls it. It is kept locked.' },
    { handle: 'ConnectorSigned', name: 'Its Calls Are Proven By', cover: 'far fa-shield-check', under: [['HowAConnectorWorks', 46]], bio: 'How a call shows that it comes from the {app}. Behind it: a header, a colon and what it says, with secret in double braces, or sha256 for the call signed with it. Where more than the call is signed: of, and what that is, with time and call in double braces. A call that does not show it is refused.' },
    { handle: 'ConnectorCall', name: 'A Call Is About', cover: 'far fa-tower-broadcast', under: [['HowAConnectorWorks', 47]], bio: 'What a call of the {app} is about. Behind it: which kind of ours, and where in the call its number lies. Where it calls about several things: what tells this one, a colon and the words, as in event: made, changed. Nothing in a call is taken for true: it says what to read, and that is read with the key of the {connection}.' },
    { handle: 'PMSReviewID', name: '{Review} ID', cover: '🆔', under: [['PMSReviewProfile', 16], [ID.DATA_TEXT], [ID.FORM_SETTINGS]], bio: 'What an {app} knows {a review} by. An answer to it is sent there.' },
    // a loop that waits for what an app brings in (apps/3904406.news.js)
    { handle: 'WhenAnAppBringsSomethingNew', name: 'An {App} Brings Something New', cover: 'far fa-sparkles', under: [['WhatAChangeSetsOff', 22]], bio: 'A connected {app} brought in something {Mench} did not hold: {a review}, {a task}, an order, a payment. It starts {a loop} within seconds where the {app} calls {Mench}, and at its next reading where it cannot. Name a {connection}, a home or a kind beside it, such as @GuestReviews, and it waits for that alone.' },
    { handle: 'WhenAnAppChangesSomething', name: 'An {App} Changes Something', cover: 'far fa-arrows-rotate', under: [['WhatAChangeSetsOff', 23]], bio: 'Something a connected {app} brought in says something else now, or is gone there. It starts {a loop} that names what it waits for: a {connection}, a home, or a kind such as @GuestReviews. What you changed from {Mench} yourself starts none.' },
    { handle: 'ThingsToldToALoopOneByOne', name: 'Things Told to {a Loop} One by One', cover: 'far fa-hashtag', under: [['LoopLimits', 76, '3']], named: 'Loops', bio: 'How many things that come in at once from {an app} start {a loop} each by itself. Where more came they are told together, in one run.' },
    { handle: 'ThingsToldToALoopAtOnce', name: 'Things Told to {a Loop} at Once', cover: 'far fa-hashtag', under: [['LoopLimits', 77, '25']], named: 'Loops', bio: 'How many things {a loop} is told of in one run. It is told how many more there are.' },
    // every payout from its total down to what the homeowner gets, each part by itself (split, apps/7930776.js)
    { handle: 'UpcomingAmountsChannelCommission', name: 'Channel commission', cover: 'far fa-percent', under: [['UpcomingAmounts', 2]], bio: 'What the {channel} keeps of the total payout, as the {PMS} says it. A {channel} that takes its commission before it pays has none here: its total payout is what is left.' },
    { handle: 'UpcomingAmountsManagementCommission', name: 'Management commission', cover: 'far fa-briefcase', under: [['UpcomingAmounts', 5]], bio: 'What the management keeps of the total payout, where the {PMS} says it. A {PMS} that calls the whole payout its commission says nothing of it: what the management keeps is then in the rest.' },
    { handle: 'UpcomingAmountsRest', name: 'Rest', cover: 'far fa-scale-balanced', under: [['UpcomingAmounts', 7]], bio: 'What the other parts leave of the total payout, so that all of them add up to it. Above zero it stays with the management. Below zero the {PMS} gives the homeowner more than is left.' },
    // the formats of files the store keeps that Mench did not list yet: the place of each under @MediaFormat says the ending of the name of such a file (apps/12524.facts.js)
    { handle: 'FormatGif', name: 'gif', cover: 'far fa-file-image', under: [['MediaFormat', 20, 'gif']], bio: 'A picture, still or moving, in the format GIF.' },
    { handle: 'FormatWebm', name: 'webm', cover: 'far fa-file-video', under: [['MediaFormat', 21, 'webm']], bio: 'A film in the format WebM.' },
    { handle: 'FormatWeba', name: 'weba', cover: 'far fa-file-audio', under: [['MediaFormat', 22, 'weba']], bio: 'A sound in the format WebM, as a browser records a voice note.' },
    { handle: 'FormatM4a', name: 'm4a', cover: 'far fa-file-audio', under: [['MediaFormat', 23, 'm4a']], bio: 'A sound in the format MPEG-4, as a phone records a voice note.' },
    // what breaks on a page, on anybody's phone or computer (apps/3904955.broke.js)
    { handle: 'ErrorsHeardFromOneAddressAnHour', name: 'Errors Heard From One Address an Hour', cover: 'far fa-hashtag', under: [['MemberLimits', 100, '20']], bio: 'How many errors of the pages are heard in an hour from one address on the internet. What comes after that is not heard, so that nobody can fill the list of them.' },
    // how long the apps take to open for whoever uses them (apps/3904955.slow.js), and what a goal counts of it (apps/9884069.numbers.js)
    { handle: 'SlowOpenings', name: 'Opened Slowly', cover: 'far fa-snail', under: [['PrivateValues']], bio: 'Each time {an app} took longer to open than @MillisecondsAnAppMayTakeToOpen says, for somebody who was on {Mench} already. Each is a {link} from here to the {app}: how many milliseconds it took is its number, and behind it stands the kind of device. It says nothing of who waited.' },
    { handle: 'SlowFirstPages', name: 'Opened Slowly at First', cover: 'far fa-snail', under: [['PrivateValues']], bio: 'The same as @SlowOpenings, for the first page of a visit: what it took from the moment the address was opened, with all that a page needs to begin.' },
    // the numbers Messages decides by that were typed in its code (apps/3541686.find.js, .names.js, .fixed.js, .page.begun.js)
    { handle: 'WordsASearchOfMessagesLooksFor', name: 'Words a Search of {Messages} Looks For', cover: 'far fa-magnifying-glass', under: [['PageLimits', 164, '6']], bio: 'How many of the words somebody typed the search of {Messages} looks for: the first of them.' },
    { handle: 'LettersAWordBeginsAnotherFrom', name: 'Letters a Word Begins Another From', cover: 'far fa-magnifying-glass', under: [['PageLimits', 165, '3']], bio: 'From how many letters on a word that is looked for in {Messages} also finds the words that begin with it. A shorter one finds itself alone.' },
    { handle: 'CharactersShownBeforeWhatWasFound', name: 'Characters Shown Before What Was Found', cover: 'far fa-magnifying-glass', under: [['PageLimits', 166, '16']], bio: 'How much of {a message} is shown before the word a search of {Messages} found in it: a word or two, so that what was found stands in a narrow list too.' },
    { handle: 'NamesOfOthersKeptAfterAnAt', name: 'Names of Others Kept After an @', cover: 'far fa-at', under: [['PageLimits', 167, '2']], bio: 'How many of the names that are offered after an @ in {Messages} are kept for everybody and everything else on {Mench}, after the people, the {spaces} and the homes of whoever types.' },
    { handle: 'DaysLookedBackForATaskOfAGuest', name: 'Days Looked Back for {a Task} of {a Guest}', cover: 'far fa-calendar-days', under: [['PageLimits', 168, '400']], bio: 'How many days {Messages} looks back for {a task} that was made of what {a guest} wrote and is done, where no rule says how long the {message} of {a guest} waits.' },
    { handle: 'SecondsAMessageBegunRestsBeforeItIsKept', name: 'Seconds {a Message} Begun Rests Before It Is Kept', cover: 'far fa-hourglass-half', under: [['PageLimits', 169, '8']], bio: 'How long somebody has to stop writing {a message} before what they began is kept for their other devices. What is begun to {a guest} is kept at once, so that whoever else may answer sees it.' },
    { handle: 'MillisecondsAnAppMayTakeToOpen', name: 'Milliseconds {an App} May Take to Open', cover: 'far fa-hashtag', under: [['PageLimits', 160, '1000']], bio: 'How long {an app} may take to open on somebody\'s phone or computer, from the press that leads there until what it shows stands. What took longer is counted as slow.' },
    { handle: 'DaysOfOpeningsLookedAt', name: 'Days of Openings Looked At', cover: 'far fa-hashtag', under: [['PageLimits', 161, '7']], bio: 'Over how many days it is counted how often {an app} opened in time.' },
    { handle: 'OpeningsUntilAnAppIsJudged', name: 'Openings Until {an App} Is Judged', cover: 'far fa-hashtag', under: [['PageLimits', 162, '20']], bio: 'How often {an app} has to have been opened in those days before {Mench Tests} says that it falls behind.' },
    { handle: 'ShareOfOpeningsInTime', name: 'Share of Openings in Time', cover: 'far fa-percent', under: [['PageLimits', 163, '80']], bio: 'Of 100 times {an app} is opened, how often it has to stand in time. One that does less often fails a test of {Mench Tests}, and so becomes {a task}.' },
    { handle: 'SlowPagesHeardFromOneAddressAnHour', name: 'Slow Pages Heard From One Address an Hour', cover: 'far fa-hashtag', under: [['MemberLimits', 101, '100']], bio: 'How many slow openings are heard in an hour from one address on the internet. What comes after that is not counted.' },
    { handle: 'TestAppsOpenInTime', name: 'No {app} keeps people waiting as it opens', cover: 'far fa-gauge-high', under: [['TestServer', 7]], bio: 'How long the {apps} took to open on the phones and computers of whoever used them in the last days. One that stood in time too seldom is named: how often it did, how long the slow ones took, and on what kind of device.' },
    { handle: 'AppsOpenedInTime', name: '{Apps} opened in time', cover: 'far fa-gauge-high', under: [['KeyResultNumbers', 13]], bio: 'Of 100 times somebody opened {an app}, how often it stood within as many milliseconds as @MillisecondsAnAppMayTakeToOpen says, on whatever phone or computer they use. For whoever may run {Mench Tests}.' },
    // how often each page of a tree was opened by people who are not signed in (apps/44328.opened.js)
    { handle: 'OpenedByVisitors', name: 'Opened by Visitors', cover: 'far fa-eye', under: [['tree']], bio: 'How often each page of a tree was opened by people who are not signed in. Each is a {link} from here to the page, one for each day, written by the site it was opened on: its number is how many times that day, and it names the tree the page was opened in. Nothing in it says who they were.' },
    { handle: 'PagesCountedFromOneAddressAnHour', name: 'Pages Counted From One Address an Hour', cover: 'far fa-hashtag', under: [['MemberLimits', 99, '600']], bio: 'How many pages of trees are counted in an hour for one address on the internet that opens them without signing in. What comes after that is not counted. Phones on one network often share an address.' },
    { handle: 'JobPagesOpened', name: 'Count What Visitors Open', cover: 'far fa-eye', under: [['BackgroundJobs', 63]], bio: 'The work of the {loop} #CountThePagesVisitorsOpen.' },
    // the films the code draws, and the work that makes a task of one whose intent was changed since it was drawn (apps/12853345.js)
    { handle: 'DrawnFilms', name: 'Drawn Films', cover: 'far fa-film', under: [['Media']], bio: 'The films the code of {Mench} draws. Each stands under here, and the {link} that places it says the name of its drawing. Where {an intent} that shows one is changed after the film was drawn, the {site} makes {a task} of it for whoever sent the film: to see whether the film still says what the {intent} says, and to draw it anew where it does not (tools/film.js).' },
    { handle: 'JobDrawnFilms', name: 'See Which Films Are to Be Drawn Anew', cover: 'far fa-film', under: [['BackgroundJobs', 64]], bio: 'The work of the {loop} #SeeWhichFilmsAreToBeDrawnAnew.' },
    // a guest nobody answers, in Alerts (apps/11267321.js)
    { handle: 'AlertGuestWaits', name: '{A guest} waits too long for an answer', cover: 'far fa-hourglass-half', under: [['AlertsAbout', 7]], bio: 'Nobody answered what they wrote, for as many minutes as you say.' },
    { handle: 'MinutesAnAlertLetsAGuestWait', name: 'Minutes {an Alert} Lets {a Guest} Wait', cover: 'far fa-hashtag', under: [['HospitalityLimits', 176, '30']], named: 'Alerts', bio: 'After how many minutes without an answer {an alert} says that {a guest} waits, where whoever writes it says no other number.' },
    { handle: 'MostMinutesAnAlertLetsAGuestWait', name: 'Most Minutes {an Alert} Lets {a Guest} Wait', cover: 'far fa-hashtag', under: [['HospitalityLimits', 177, '2880']], named: 'Alerts', bio: 'The largest number of minutes that can be said there.' },
    // the photos and files that come with the messages of a connection (apps/3541686.files.js)
    { handle: 'FilesOfOneMessage', name: 'Files of One {Message}', cover: 'far fa-file-arrow-up', under: [['FileLimits', 40, '10']], named: 'Messages', bio: 'How many photos and files of one {message} are brought in from the {app} it came by.' },
    { handle: 'LargestFileOfAMessageInMB', name: 'Largest File of {a Message} in MB', cover: 'far fa-file-arrow-up', under: [['FileLimits', 41, '25']], named: 'Messages', bio: 'How large a photo or a file may be that came with {a message}. A larger one is to be seen in the {app} it came by.' },
    { handle: 'MinutesUntilFilesAreAskedForAgain', name: 'Minutes until Files Are Asked for Again', cover: 'far fa-file-arrow-up', under: [['FileLimits', 42, '60']], named: 'Messages', bio: 'After how many minutes the files of {a message} are asked for once more, where they could not be had.' },
    { handle: 'DaysOfFilesBroughtIn', name: 'Days of Files Brought In', cover: 'far fa-file-arrow-up', under: [['FileLimits', 43, '30']], named: 'Messages', bio: 'How old {a message} may be for its photos and files to be brought in by themselves. Those of an older one come once somebody opens its {conversation}.' },
    // the story of a home, a guest or a booking (apps/3445693.story.js)
    { handle: 'Story', name: 'Story', cover: 'far fa-timeline', bio: 'All that happened to a home, {a guest} or {a reservation}, in order and with who did it: {reservations}, {messages}, {tasks}, repairs, {reviews} and changes.' },
    { handle: 'StoryKinds', name: 'What a {Story} Tells Of', cover: 'far fa-timeline', under: [['HistoryMenus', 3]], bio: 'The kinds of things that happen to a home, {a guest} or {a reservation}, as {Story} shows them.' },
    { handle: 'StoryWhole', name: 'The Whole {Story}', cover: 'far fa-timeline', under: [['StoryKinds', 1]], bio: 'Everything that happened, one after another.' },
    { handle: 'ToldInAStory', name: 'Told in {a Story}', cover: 'far fa-timeline', under: [['HistoryMenus', 4]], bio: 'The fields of {a listing} and of {a reservation} whose changes are told in its story. A number that is counted anew every day is left out: that is no event. Every {custom field} is told, and of a private one only that it was changed.' },
    { handle: 'DaysOfAStoryAtOnce', name: 'Days of {a Story} at Once', cover: 'far fa-timeline', under: [['ActionLimits', 90, '30']], named: 'Story', bio: 'How many days of a story are read at a time. Where little happened in them, more are.' },
    { handle: 'LinesAStoryBeginsWith', name: 'Lines {a Story} Begins With', cover: 'far fa-timeline', under: [['ActionLimits', 91, '20']], named: 'Story', bio: 'How many things a story shows at least before it stops looking further back by itself.' },
    { handle: 'DaysOfAStoryToldByItself', name: 'Days of {a Story} Told by Themselves', cover: 'far fa-timeline', under: [['ContextLimits', 90, '7']], named: 'Story', bio: 'How many of the last days of a home, {a guest} or {a reservation} {an AI model} is told without asking, where you name one and nobody but you reads the answer.' },
    { handle: 'LinesOfAStoryToldByItself', name: 'Lines of {a Story} Told by Themselves', cover: 'far fa-timeline', under: [['ContextLimits', 91, '25']], named: 'Story', bio: 'How many things that happened in those days it is told at most, the newest first.' },
    // the widgets of a left menu that their own app draws: of these the server says only that they are there (apps/7661211.js)
    { handle: 'WidgetsTheirAppDraws', name: 'Widgets Their App Draws', cover: 'far fa-table-cells-large', under: [['LeftMenuEditor']], bio: 'The {widgets} of the {left menu} that are drawn by the {app} they belong to, and not as a list of lines. One that is taken out of here is read as any other {widget} is: the latest of what its own page lists.' },
    // how a cleaner's cleanings were found by whoever looked at one afterwards, on the tab Cleaners of Reviews (apps/3900252.cleaned.js, of)
    { handle: 'StarsAnAnswerGives', name: 'Stars an Answer Gives', cover: 'far fa-star', under: [[ID.DATA_DECIMAL]], bio: 'Of an answer of {a form}: how many stars out of 5 it gives, on a line of its own with that number. What is sent with such an answer about a cleaning counts for whoever did that cleaning, in the column Inspected of {Reviews}.' },
    { handle: 'RatingsCleanerColumnsInspected', name: 'Inspected', cover: 'far fa-clipboard-check', under: [['RatingsCleanerColumns', 5]], bio: 'How their cleanings were found by whoever inspected one afterwards: the average of the latest stars as the share of a perfect 5, and how many of their cleanings were inspected.' },
    // what each home really earned (apps/7966592.left.js)
    { handle: 'ExpensesOfAHome', name: 'Expenses of the Home', cover: 'far fa-receipt', under: [['WorkedOutNumbers', 40]], bio: 'What was spent on a home in a month, as far as {Payroll} has it: the {expenses} that were approved, and what was paid for work there that is no cleaning of a stay, such as a repair.' },
    { handle: 'DaysACleaningMayTake', name: 'Days a Cleaning May Take', cover: 'far fa-hashtag', under: [['HospitalityLimits', 254, '14']], bio: 'How many days after {a guest} left the cleaning may still be finished, and count as what the cleaning of that stay cost in {Monthly Report}.' },
    // what a rule of Listing Studio asks, made into a task with a step for each listing (apps/7970733.tasks.js)
    { handle: 'JobListingTasks', name: 'Finish What {Listings} Do by Now', cover: 'far fa-list-check', under: [['BackgroundJobs', 47]], bio: 'The work of the {loop} #FinishWhatWasAskedOfAListing.' },
    { handle: 'LinesTakenOutOfTheTrayAtOnce', name: 'Lines Taken Out of the Tray at Once', cover: 'far fa-hashtag', under: [['LoopLimits', 83, '60']], bio: 'How many lines of the tray the nightly check of the code takes out in one run, of those {Mench} holds by now.' },
    { handle: 'MinutesSomebodyIsWriting', name: 'Minutes Somebody Is Writing', cover: 'far fa-hashtag', under: [['HospitalityLimits', 254, '5']], bio: 'For how many minutes somebody who last wrote something in an answer to {a guest}, and did not send it, counts as writing it. Whoever may answer that {guest} as well sees that they are, and nothing of what they write.' },
    ...genie.entities,
    // a week and a month in Day by Day (apps/12775756.js)
    { handle: 'DaySpans', name: 'Spans of {Day by Day}', cover: 'far fa-calendar-range', under: [['DayByDayMenus', 2]], bio: 'How much of the calendar {Day by Day} shows at once, in this order. Take one away, and it is offered no more.' },
    { handle: 'DaySpanDay', name: 'Day', cover: 'far fa-calendar-day', under: [['DaySpans', 1]], bio: 'One day, whole.' },
    { handle: 'DaySpanWeek', name: 'Week', cover: 'far fa-calendar-week', under: [['DaySpans', 2]], bio: 'The week a day is in, in short: the newest of each part, how many there were in all, and how many on each day. It begins on the day your calendar begins a week with.' },
    { handle: 'DaySpanMonth', name: 'Month', cover: 'far fa-calendar', under: [['DaySpans', 3]], bio: 'The month a day is in, in short: the newest of each part, how many there were in all, and how many on each day.' },
    { handle: 'LinesOfAWeekOrMonth', name: 'Lines of a Week or a Month', cover: 'far fa-hashtag', under: [['PageLimits', 153, '40']], bio: 'How many lines of each part {Day by Day} holds of a week or of a month: the newest. How many there were in all stands beside them.' },
    { handle: 'InteractionsReadOfAWeekOrMonth', name: '{Interactions} Read of a Week or a Month', cover: 'far fa-hashtag', under: [['ServerLimits', 108, '5000']], bio: 'How many {interactions} of each part {Day by Day} reads of a week or of a month at most, to count them by day. Where there are more, the number it shows ends in a plus.' },
    // a run of a workflow that was stopped, and an AI job that was left, stand on lists of their own, apart from cancelled tasks (apps/5706747.js, apps/7888390.js)
    { handle: 'WorkflowRunStopped', name: 'Workflow Run Stopped', cover: 'far fa-circle-stop', under: [['WhatLinksSay']], bio: 'The list a run of a workflow stands on once it was stopped, or could not go on. One stopped earlier stands among the cancelled {tasks} still.' },
    { handle: 'AIJobLeft', name: 'AI Job Left', cover: 'far fa-circle-stop', under: [['WhatLinksSay']], bio: 'The list the plan of an AI job stands on once whoever asked for it left it. One left earlier stands among the cancelled {tasks} still.' },
    // where a task is opened and where a check is somebody's own (apps/3897375.opened.js, apps/3897375.js), and two numbers of apps/7704290.keep.js and apps/3897375.said.js: all four stood typed there
    { handle: 'WhereATaskIsOpened', name: 'Where {a Task} Is Opened', cover: 'far fa-eye', under: [['TasksMenus', 90]], named: 'tasks', bio: 'The {apps} in which a view of {a task} counts as opening it, by which its window says who opened it. A view written in any other, such as on a page that only lists it, passed it. Place {an app} here, and what is opened there counts too.' },
    { handle: 'WhereACheckIsYourOwn', name: 'Where a Check in {Tasks} Is Your Own', cover: 'far fa-stopwatch', under: [['TasksMenus', 91]], named: 'tasks', bio: 'The {apps} in which somebody checks a step of {a task} themselves, so that the first check can start their clock. What is checked through any other {app} starts none.' },
    { handle: 'WordsAnUpdateNeedsToBeOfferedAsASkill', name: 'Words an Update Needs to Be Offered as {a Skill}', cover: 'far fa-hashtag', under: [['IntentLimits', 131, '5']], bio: 'How many words what somebody wrote under {a task} about a home has at least, to be offered to be kept as {a skill}.' },
    { handle: 'CharactersOfAHomeInTheTitleOfATask', name: 'Characters of a Home in the Title of {a Task}', cover: 'far fa-hashtag', under: [['IntentLimits', 132, '40']], bio: 'How many characters of what a home is called stand at most before the title of {a task} that is made from a message.' },
    // what makes tasks by itself, and what says where the tasks of one go (apps/3897375.makers.js)
    { handle: 'WhatMakesTasks', name: 'What Makes {Tasks}', cover: 'far fa-gear', under: [['TasksMenus', 92]], named: 'tasks', bio: 'What makes {tasks} that nobody typed, in this order: {an app}, or what a {loop} that makes them references. Behind the gear of {Tasks}, whoever runs {a space} reads each of them, and says where the {tasks} go of those that ask. Place {an entity} here, and it stands in that window.' },
    { handle: 'WhereMadeTasksGo', name: 'Where Made {Tasks} Go', cover: 'far fa-signs-post', under: [['TasksMenus', 93]], named: 'tasks', bio: 'What says to which {space} the {tasks} go that something makes by itself: {an intent} that references this, what makes them and that {space}. It is written behind the gear of {Tasks} by whoever runs {a space}, is kept to that {space}, and holds there and in every {space} under it. Of several, the one of the nearest {space} counts.' },
    // which apps say in At Work how many things wait in them (apps/7887041.js)
    { handle: 'AppsThatWaitInAtWork', name: 'Apps That Wait in At Work', cover: 'far fa-hourglass-half', under: [['Menus']], named: 'AtWork', bio: 'The {apps} whose number of waiting things is a line of {At Work}, in this order. Place {an app} here, and what waits in it shows there too, where it has such a number.' },
    // what Today (apps/7970729.js) says of a day that is over
    { handle: 'TodayPartsReported', name: 'Reported', cover: 'far fa-wrench', under: [['TodayParts', 8]], bio: 'What was reported as broken on a day that is over, and whether it is finished by now.' },
    { handle: 'TodayPartsFixed', name: 'Fixed', cover: 'far fa-check', under: [['TodayParts', 9]], bio: 'What was finished on that day of what had been reported.' },
    { handle: 'TodayPartsSpent', name: 'Spent', cover: 'far fa-receipt', under: [['TodayParts', 10]], bio: 'What was paid for the homes on that day, as it was logged.' },
    { handle: 'TodayPartsStaying', name: 'Staying', cover: 'far fa-bed', under: [['TodayParts', 11]], bio: 'Who slept there that night, and had come before.' },
    // numbers that stood typed where they decide: each as much as it was
    { handle: 'LinesShownOfAStatement', name: 'Lines Shown of a Statement', cover: 'far fa-hashtag', under: [['HospitalityLimits', 250, '4']], bio: 'How many lines of a bank statement somebody brings in are shown before they say yes to it, those that belong to a stay first.' },
    { handle: 'DaysAheadInDayPlan', name: 'Days Ahead in {Day Plan}', cover: 'far fa-hashtag', under: [['HospitalityLimits', 251, '7']], bio: 'How many days the phone apps offer in {Day Plan}, today among them.' },
    { handle: 'QuestionsShownAgainInAHome', name: 'Questions Shown Again in a Home', cover: 'far fa-hashtag', under: [['HospitalityLimits', 252, '10']], bio: 'How many of the questions {a guest} asked at the code of a home are shown again, with their answers, when they come back to it.' },
    { handle: 'AnswersThatFoundPeople', name: 'Answers That Found People', cover: 'far fa-hashtag', under: [['HospitalityLimits', 253, '30']], bio: 'How many answers of {AI models} that found people or companies to talk to wait in People at the same time, the newest first.' },
    { handle: 'AnswersToChooseFrom', name: 'Answers to Choose From', cover: 'far fa-hashtag', under: [['IntentLimits', 130, '20']], bio: 'How many answers a question may offer to choose from while it is written.' },
    { handle: 'DaysATaskSaysWhatSomebodyDoes', name: 'Days {a Task} Says What Somebody Does', cover: 'far fa-hashtag', under: [['AgentLimits', 60, '60']], bio: 'For how many days after it was done {a task} still counts for what somebody does here, when {an agent} greets them.' },
    // a page as it was on a day (apps/12759919.js)
    { handle: 'AsItWas', name: 'As It Was', cover: 'far fa-calendar-clock', bio: 'Any page as it was on a day you choose: what it said then, where it stood, and what is different today.' },
    { handle: 'LinksShownAsTheyWere', name: 'Links Shown as They Were', cover: 'far fa-calendar-clock', under: [['ServerLimits', 93, '1500']], bio: 'How many links of {an entity} {As It Was} reads at most, those of that day and those of today each.' },
    { handle: 'DaysOfChangeShown', name: 'Days of Change Shown', cover: 'far fa-calendar-clock', under: [['IntentLimits', 93, '14']], bio: 'How many of the last days on which a page was changed {As It Was} offers.' },
    // what is near each home, and how far (apps/11256405.js)
    { handle: 'LookedForNearHomes', name: 'Looked For Near Homes', cover: 'far fa-map-location-dot', under: [['ListingsMenus', 60]], bio: 'The kinds of places that are looked for around every home, in this order. What the {link} of each says is how many of it and within how far, and what OpenStreetMap calls it where {Mench} does not hold it itself.' },
    { handle: 'GroceryStores', name: 'Grocery Stores', cover: 'far fa-cart-shopping', under: [['LookedForNearHomes', 1, '2 within 3 km: shop=supermarket']], bio: 'Where somebody who stays buys what they need: the stores near the homes.' },
    { handle: 'Pharmacies', name: 'Pharmacies', cover: 'far fa-prescription-bottle-medical', under: [['LookedForNearHomes', 2, '1 within 3 km: amenity=pharmacy']], bio: 'The pharmacies near the homes.' },
    { handle: 'TrainStations', name: 'Train & Subway Stations', cover: 'far fa-train-subway', under: [['LookedForNearHomes', 3, '1 within 5 km: railway=station']], bio: 'The stations near the homes, of trains, subways and the SkyTrain.' },
    { handle: 'BusStops', name: 'Bus Stops', cover: 'far fa-bus', under: [['LookedForNearHomes', 4, '1 within 1 km: highway=bus_stop']], bio: 'The bus stops near the homes.' },
    { handle: 'LookedAround', name: 'Looked Around', cover: 'far fa-map-location-dot', under: [['ListingsMenus', 61], ['PrivateValues']], bio: 'Of a home: the day it was last looked for what is near it, and where it stood then, to some hundred meters. One that moved is looked around again.' },
    { handle: 'PlaceOnOpenStreetMap', name: 'OpenStreetMap', cover: 'far fa-map', under: [['Facts', 99], [ID.DATA_URL]], bio: 'Where a place is on OpenStreetMap, the map everybody draws and anybody may use (ODbL). Its makers are named wherever it is shown.' },
    { handle: 'DaysBetweenLooksAround', name: 'Days Between Looks Around', cover: 'far fa-calendar-check', under: [['HospitalityLimits', 190, '180']], bio: 'After how many days a home is looked around again for what is near it.' },
    { handle: 'BoxesLookedAroundAtOnce', name: 'Boxes Looked Around at Once', cover: 'far fa-map-location-dot', under: [['HospitalityLimits', 191, '3']], bio: 'For how many boxes of some kilometers OpenStreetMap is asked in one turn.' },
    { handle: 'JobNearHomes', name: 'Look Around the Homes', cover: 'far fa-map-location-dot', under: [['BackgroundJobs', 61]], bio: 'The work of the {loop} #FindWhatIsNearEachHome.' },
    // what was asked for in a chat, and what a chat knows (apps/7723776.chat.js)
    // when the server does what it does at night, and how many days lie between two times (nightly, server.js); and what a chat is held to (TestChatsKeepTheirMemory, apps/3904955.js)
    { handle: 'HourNightWorkBegins', name: 'Hour Night Work Begins', cover: 'far fa-moon', under: [['ServerLimits', 301, '10']], bio: 'The hour, by the clock of UTC, from which the server does what it keeps for the night, such as weighing the database and making its indexes again. 10 is 3 in the morning in Vancouver.' },
    { handle: 'HoursOfNightWork', name: 'Hours of Night Work', cover: 'far fa-moon', under: [['ServerLimits', 302, '3']], bio: 'For how many hours from then on such work may begin.' },
    { handle: 'DaysBetweenWeighingTheDatabase', name: 'Days Between Weighing the Database', cover: 'far fa-weight-scale', under: [['ServerLimits', 303, '7']], bio: 'After how many days the server says again what the database weighs.' },
    { handle: 'DaysBetweenTidyingTheIndexes', name: 'Days Between Tidying the Indexes', cover: 'far fa-broom', under: [['ServerLimits', 304, '28']], bio: 'After how many days the indexes of the database are made again, one by one.' },
    { handle: 'DaysOfWorkAChatIsHeldTo', name: 'Days of Work a Chat Is Held To', cover: 'far fa-comments', under: [['ServerLimits', 305, '7']], bio: 'A chat that builds {Mench} and did something within so many days is looked at by {Mench Tests}: whether it wrote down what it knows.' },
    { handle: 'HoursAChatMayWorkBeforeWritingItDown', name: 'Hours a Chat May Work Before Writing It Down', cover: 'far fa-comments', under: [['ServerLimits', 306, '12']], bio: 'How many hours may lie between the last thing a chat did and what it wrote down of what it knows, before {Mench Tests} names it.' },
    { handle: 'SecondsWhatIsBroughtInStepsAside', name: 'Seconds What Is Brought In Steps Aside', cover: 'far fa-people-arrows', under: [['ServerLimits', 307, '3']], bio: 'What is brought in, and what the server does by itself, lets the change of a person be written first. For how many seconds at most one piece of it waits for that, before it is written all the same.' },
    { handle: 'TestChatsKeepTheirMemory', name: 'Every chat keeps what it knows on Mench', cover: 'far fa-comments', under: [['TestChain']], bio: 'A chat that builds {Mench} writes down what it is doing, what it found out and what comes next, so that another goes on where it stopped. One that worked within @DaysOfWorkAChatIsHeldTo days and wrote none of it since is named here, and nothing fails: it is that chat\'s to do.' },
    // what the database weighs, said once a week (weighDatabase, server.js)
    { handle: 'JobMeasureDatabase', name: 'Measure the Database', cover: 'far fa-weight-scale', under: [['BackgroundJobs']], bio: 'Says once a week what the database weighs, how much of that its indexes are, how much it keeps in memory, how many {interactions} there are and how many came in seven days, and how many questions to it are slow.' },
    // the addresses this server answers no more, and the robots it answers nothing (apps/7763693.shut.js)
    { handle: 'ClosedDomains', name: 'Closed Domains', cover: 'far fa-ban', bio: 'The addresses this server answers no more: whoever asks for anything at one is told that it is closed. Place {an entity} here that is named as the address is written, such as app.talktogenie.ai. Take it away, and the address opens again.' },
    { handle: 'RobotsKeptOut', name: 'Robots Kept Out', cover: 'far fa-robot', bio: 'The robots no {site} here answers. Place {an entity} here that is named as the robot calls itself with every request, such as ExaSearchBot. It is told so in /robots.txt, and gets nothing else. Take it away, and it is answered again.' },
    { handle: 'AppTalkToGenieAI', name: 'app.talktogenie.ai', cover: 'far fa-globe', under: [['ClosedDomains', 1]], bio: 'An address that led to {Mench} and was no {site} of its own. Closed on January 1, 2027.' },
    { handle: 'ExaSearchBot', name: 'ExaSearchBot', cover: 'far fa-spider', under: [['RobotsKeptOut', 1]], bio: 'The crawler of the search engine Exa, by the name it gives itself. It asked for tens of thousands of files in ten minutes on January 1, 2027.' },
    { handle: 'WhatYouAsked', name: 'What You Asked', cover: 'far fa-quote-left', under: [['apps'], ['AppsOfMench'], ['InputsNothing'], ['RequireMemberApps']], bio: 'What you asked for in the chats that build {Mench}: each in your own words, with the day, the chat you asked it in, and how far it is. {An intent} that names it on a line of its own, with the day and the time after it, is something you asked for. Only you read yours.' },
    { handle: 'WhatAChatKnows', name: 'What Each Chat Knows', cover: 'far fa-brain', under: [['apps'], ['AppsOfMench'], ['InputsNothing'], ['RequireMemberApps']], bio: 'The working memory of each chat in which Claude builds {Mench}: what it is doing, what it found out, and what comes next. {An intent} that names it and the chat, each on a line of its own, is what that chat knows. The newest one counts. Another chat reads it to go on where that one stopped.' },
    // icons the pages draw where one of several is chosen, and one of a key result that takes its number by itself (page/icons.js)
    { handle: 'IconCircleNodes', name: 'Tied together', cover: 'far fa-circle-nodes', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },
    { handle: 'IconStopwatch', name: 'Clock running', cover: 'far fa-stopwatch', under: [['Interface']], bio: 'An icon of the site: its cover is the picture drawn.' },      // (whose clock runs now, in Workload: apps/11662710.page.js),
    { handle: 'FoundAsItIsTyped', name: 'Found as It Is Typed', cover: 'far fa-at', named: 'users', bio: 'The kinds of {entities} whose names are found in {an intent} while it is written, with no @ before them: companies, places, and whatever else has a name of its own. Place a kind here, and its names are offered. Take it away, and each of them has to be typed with an @. A link that says 2 counts the lists under it too.' },
    { handle: 'FirstDayOff', name: 'First Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The first of the days somebody is off.' },
    { handle: 'LastDayOff', name: 'Last Day Off', cover: 'far fa-umbrella-beach', under: [[ID.DATA_DATE]], named: 'Workload', bio: 'The last of the days somebody is off.' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // what a guest wrote in an app of somebody else's, answered by Genie AI through the API (apps/7704294.js, guest)
    // an AI model of whoever allows it builds new apps for members who have connected none (apps/3895805.js, apps/3900164.builds.js)
    { handle: 'BuildAppsForOthers', name: 'Build New {Apps} for Others', cover: 'far fa-hand-holding-heart', under: [['AIFeatures', 4, '90']], bio: 'Somebody who has connected no {AI model} connects {an app} nobody had connected before. Yours finds out how it is asked, on your key, for a few dollars at the most. What they typed is never shown to it.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    // a question by the links: how a fact has to stand, what may be asked beside the facts, and the questions somebody may begin with (apps/7256.links.js)
    { handle: 'QuestionsByLinks', name: 'Questions by the {Links}', cover: 'far fa-circle-nodes', under: [['SourcesMenus', 6]], bio: 'What somebody may ask first where Search finds things by their {links}, each a press away.' },
    { handle: 'AskGuestsWhoSpeakSpanish', name: '{Guests} who stay and come from where Spanish is spoken', cover: 'far fa-language', under: [['QuestionsByLinks', 1]], bio: 'A question to begin with: what {a guest} speaks is known by the country they are from.' },
    { handle: 'AskHomesNearAnAirport', name: 'Homes with an airport within 10 km', cover: 'far fa-plane', under: [['QuestionsByLinks', 2]], bio: 'A question to begin with: what is near a home, and how far.' },
    { handle: 'AskCountriesOfSpanish', name: 'Countries where Spanish is official, the most people first', cover: 'far fa-flag', under: [['QuestionsByLinks', 3]], bio: 'A question to begin with: a fact that names a language, in the order of another.' },
    { handle: 'AskOldestAirlines', name: 'Airlines that began before 1950, the oldest first', cover: 'far fa-clock-rotate-left', under: [['QuestionsByLinks', 4]], bio: 'A question to begin with: a year, and what comes before it.' },
    { handle: 'AskUniversitiesInAPlace', name: 'Universities in British Columbia', cover: 'far fa-graduation-cap', under: [['QuestionsByLinks', 5]], bio: 'A question to begin with: what lies in a place, or in something that does.' },
    { handle: 'WaysAFactIsAsked', name: 'Ways a Fact Is Asked', cover: 'far fa-equals', under: [['SourcesMenus', 7]], bio: 'How what is said has to stand in a line of a question by the {links}.' },
    { handle: 'AskedIs', name: 'Is', cover: 'far fa-equals', under: [['WaysAFactIsAsked', 1]], bio: 'It is that one, or begins so.' },
    { handle: 'AskedIsMore', name: 'Is more than', cover: 'far fa-greater-than', under: [['WaysAFactIsAsked', 2]], bio: 'It is a larger number, or a later year.' },
    { handle: 'AskedIsLess', name: 'Is less than', cover: 'far fa-less-than', under: [['WaysAFactIsAsked', 3]], bio: 'It is a smaller number, or an earlier year.' },
    { handle: 'AskedIsNot', name: 'Is not', cover: 'far fa-not-equal', under: [['WaysAFactIsAsked', 4]], bio: 'It is not that one, or nothing says what it is.' },
    { handle: 'AskedIsSaid', name: 'Is said', cover: 'far fa-check', under: [['WaysAFactIsAsked', 5]], bio: 'Something is said, whatever it is.' },
    { handle: 'AskedIsNotSaid', name: 'Is not said', cover: 'far fa-xmark', under: [['WaysAFactIsAsked', 6]], bio: 'Nothing says what it is.' },
    { handle: 'AskedBesideFacts', name: 'Asked Beside Facts', cover: 'far fa-location-dot', under: [['SourcesMenus', 8]], bio: 'What a question by the {links} may ask beside the facts that are said of something.' },
    { handle: 'AskedLiesIn', name: 'Lies in', cover: 'far fa-location-dot', under: [['AskedBesideFacts', 1]], bio: 'In that place, or in one that lies in it.' },
    { handle: 'AskedStandsIn', name: 'Stands in the list', cover: 'far fa-list', under: [['AskedBesideFacts', 2]], bio: 'In that list as well.' },
    { handle: 'AskedIsNear', name: 'Is within this many km of', cover: 'far fa-ruler', under: [['AskedBesideFacts', 3]], bio: 'Something of that kind, or that very place, is so near.' },
    { handle: 'AskedOfGuests', name: 'Asked of {Guests}', cover: 'far fa-suitcase', under: [['SourcesMenus', 9]], bio: 'What a question by the {links} may ask of the {guests} who stay.' },
    { handle: 'AskedSpeaks', name: 'Speaks', cover: 'far fa-language', under: [['AskedOfGuests', 1]], bio: 'What is spoken officially in the country they are from.' },
    { handle: 'AskedComesFrom', name: 'Comes from', cover: 'far fa-earth-americas', under: [['AskedOfGuests', 2]], bio: 'The town or the country they are from.' },
    { handle: 'AskedNights', name: 'Nights', cover: 'far fa-moon', under: [['AskedOfGuests', 3]], bio: 'How many nights they stay.' },
    { handle: 'AskedChannel', name: 'Channel', cover: 'far fa-bullhorn', under: [['AskedOfGuests', 4]], bio: 'Where they booked.' },
    { handle: 'AskedHome', name: 'Home', cover: 'far fa-house', under: [['AskedOfGuests', 5]], bio: 'Where they stay.' },
    { handle: 'AskedOfHomes', name: 'Asked of Homes', cover: 'far fa-house', under: [['SourcesMenus', 10]], bio: 'What a question by the {links} may ask of the homes of whoever asks.' },
    { handle: 'AskedBedrooms', name: 'Bedrooms', cover: 'far fa-bed', under: [['AskedOfHomes', 1]], bio: 'How many bedrooms it has.' },
    { handle: 'AskedBathrooms', name: 'Bathrooms', cover: 'far fa-bath', under: [['AskedOfHomes', 2]], bio: 'How many bathrooms it has.' },
    { handle: 'AskedSleeps', name: 'Sleeps', cover: 'far fa-users', under: [['AskedOfHomes', 3]], bio: 'How many people may sleep there.' },
    { handle: 'FoundByTheirLinks', name: 'Found by Their {Links}', cover: 'far fa-circle-nodes', under: [['PageLimits', 92, '100']], bio: 'How many of what a question by the {links} finds are shown.' },
    { handle: 'LinesOfAQuestion', name: 'Lines of a Question', cover: 'far fa-list', under: [['PageLimits', 93, '8']], bio: 'How many things one question by the {links} may ask at once.' },
    { handle: 'StaysAQuestionGoesThrough', name: 'Stays a Question Goes Through', cover: 'far fa-calendar-days', under: [['PageLimits', 94, '1500']], bio: 'How many stays of the days it asks for a question about {guests} looks at, at the most.' },
    // what is proposed for entities, how complete each list is, and the facts held against their source (apps/12518957.js)
    { handle: 'FactCheck', name: 'Fact Check', cover: 'far fa-clipboard-check', bio: 'Whether what {Mench} says of the world is true and whole. What people and {AI models} propose waits here for a yes, each list says how complete it is, and a {loop} holds the facts against Wikidata every week.' },
    { handle: 'ProposedFacts', name: 'Proposed Facts', cover: 'far fa-lightbulb', bio: 'What somebody, {an AI model} or the weekly check would have {an entity} say, or stand under: a fact, a {link} or a picture. It waits until whoever runs the {entity} says yes or no, and holds for nobody before that.' },
    { handle: 'DeclinedFacts', name: 'Declined Facts', cover: 'far fa-circle-xmark', bio: 'What was proposed for {an entity} and got a no. It is not proposed again.' },
    { handle: 'LookedUpInVain', name: 'Looked Up in Vain', cover: 'far fa-magnifying-glass-minus', bio: 'What {an AI model} looked up for {an entity} and did not find, or where the {entity} is its own answer, as Spotify is who makes Spotify. It is not looked up again until this is taken away.' },
    { handle: 'FactsChecked', name: 'Facts Checked', cover: 'far fa-calendar-check', bio: 'How far the facts of the world are held against Wikidata: the last {entity} that was looked at for its number, and the day this round began.' },
    { handle: 'FactCheckMenus', name: '{Fact Check} menus', cover: 'far fa-clipboard-check', under: [['Menus']], named: 'FactCheck', bio: 'What {Fact Check} keeps, and what its page lists.' },
    { handle: 'FactCheckViews', name: 'Parts of {Fact Check}', cover: 'far fa-table-columns', under: [['FactCheckMenus', 1]], named: 'FactCheck', bio: 'What {Fact Check} shows, each part a press away, in this order.' },
    { handle: 'FactCheckWaiting', name: 'Waiting', cover: 'far fa-hourglass-half', under: [['FactCheckViews', 1]], bio: 'What people, {AI models} and the weekly check propose, for every {entity} you may change. Nothing of it holds before your yes.' },
    { handle: 'FactCheckLists', name: 'Lists', cover: 'far fa-list-check', under: [['FactCheckViews', 2]], bio: 'How many in each list say which fact, and an {AI model} of yours that looks up what is missing.' },
    { handle: 'WhereItSaysSo', name: 'Where It Says So', cover: 'far fa-link', under: [['FactCheckMenus', 5]], named: 'FactCheck', bio: 'The page on the web that says what is proposed for {an entity}. The number of its link is that proposal.' },
    { handle: 'FactsOnAPage', name: 'Facts on a Page', cover: 'far fa-clipboard-check', under: [['IntentLimits', 92, '50']], bio: 'How many of what waits for a yes or a no {Fact Check} shows at a time, and one press takes.' },
    { handle: 'FactsLookedUpAtOnce', name: 'Facts Looked Up at Once', cover: 'far fa-magnifying-glass', under: [['AnswerLimits', 91, '25']], bio: 'For how many that lack a fact {an AI model} looks it up in one go, the best known first.' },
    { handle: 'FactsLookedUpForAPage', name: 'Facts Looked Up for a Page', cover: 'far fa-magnifying-glass', under: [['AnswerLimits', 92, '200']], bio: 'For how many that lack a fact {an AI model} looks it up after one press, at the most. It stops before that once a page of what it found waits for a yes.' },
    { handle: 'FieldsOfAListShown', name: 'Facts of a List Shown', cover: 'far fa-list-check', under: [['PageLimits', 91, '12']], bio: 'How many of the facts that a list says most are named on its line in {Fact Check}.' },
    { handle: 'FactsCheckedAtOnce', name: 'Facts Checked at Once', cover: 'far fa-calendar-check', under: [['ServerLimits', 91, '600']], bio: 'How many {entities} one turn of the weekly check holds against Wikidata.' },
    { handle: 'ShareANumberMayMove', name: 'Share a Number May Move', cover: 'far fa-percent', under: [['ServerLimits', 92, '40']], bio: 'By how many percent a number, such as a population, may have moved at Wikidata to be brought up to date by itself. One that moved further may be a slip, and stays as it is.' },
    { handle: 'DaysBetweenTwoChecks', name: 'Days Between Two Checks', cover: 'far fa-calendar-check', under: [['ServerLimits', 93, '7']], bio: 'How many days after a round of the check began the next one begins.' },
    { handle: 'JobCheckFacts', name: 'Check the Facts', cover: 'far fa-calendar-check', under: [['BackgroundJobs', 60]], bio: 'The work of the {loop} #KeepTheFactsOfTheWorldTrue.' },
    { handle: 'CountFactsProposed', name: 'Facts That Wait for Your Yes', cover: 'far fa-clipboard-check', under: [['NumbersThatWait', 12]], named: 'FactCheck', bio: 'What somebody, {an AI model} or the weekly check proposes for {entities} you may change.' },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },

    // a record a connection brought in brings the records it stands under, a stay its home and its guest (apps/7723776.context.js, of)
    { handle: 'RecordsFollowedFromARecord', name: 'Records Followed from a Record', cover: 'far fa-diagram-project', under: [['ContextLimits', 54, '4']], bio: 'How many records {an AI model} is told of beside a record an {intent} references, such as the home and the {guest} of a {reservation}, each with what it says of itself.' },
    // of a rule that does not bear on what is asked, its first line (apps/10430366.js, of)
    { handle: 'RulesToldWholeOfAnAnswer', name: '{Rules} Told Whole of an Answer', cover: 'far fa-scale-balanced', under: [['ContextLimits', 55, '8']], bio: 'How many {rules} that bear on what is asked one answer is told with all they say. {A rule} for what the question references, or for the {agent} that answers, is always told whole, and of any other its first line, which says what always or never happens.' },
    // a setting of a space that comes down to the spaces under it (apps/5734145.js, comesDown). It stands with the lists of Spaces, which is 7755031 on mench.com
    { handle: 'SettingsThatComeDown', name: 'Settings That Come Down', cover: 'far fa-arrow-down-to-line', under: [[7755031, 3]], bio: 'What {a space} says of one of these holds for the {spaces} under it as well, until one of them says its own. Place a setting of {a space} here, and it comes down from then on. Its time zone always does.' },
    // a stay an intent references brings its home and its guest along (apps/11550558.js)
    { handle: 'GenieAStayBringsItsHomeAndGuest', name: 'Every stay brings its home and its guest along', cover: 'far fa-diagram-project', under: [['GenieTestsGuests', 6]], bio: '{An AI model} that is asked about a stay is told of its home and of its {guest}, each with what is known of it. A few stays are looked at, other ones each hour.' },
  ],
  /** @type {any[][]} */ links: [
    ['ListsOfPeople', 'FirstName', 1], ['ListsOfPeople', 3291, 2], ['ListsOfPeople', 3292, 3], ['ListsOfPeople', 30063, 4], ['ListsOfPeople', 42930, 5],
    // it was written with no place, since its group was named by what it is called today
    ['TestChain', 'TestChatsKeepTheirMemory'],
    ['CashFlowChecks', 'CashFlowWeek', 1],
    ['StatementColumns', 'PMSTransactionDate', 1], ['StatementColumns', 'PMSTransactionAmount', 2], ['StatementColumns', 'PMSTransactionText', 3], ['StatementColumns', 'PMSTransactionReservation', 4], ['StatementColumns', 'PMSCurrency', 5], ['StatementColumns', 'PMSTransactionDetails', 6], ['StatementColumns', 'PMSTransactionAccount', 7],
    ['StatementColumns', 'PMSTransactionCategory', 8], ['StatementColumns', 'PMSTransactionProperty', 9], ['StatementColumns', 'PMSCheckInDate', 10], ['StatementColumns', 'PMSCheckOutDate', 11], ['StatementColumns', 'PMSTransactionTags', 12], ['StatementColumns', 'PMSTransactionID', 13],
    // the currency and the language of a space come down to the spaces under it (apps/5734145.js)
    ['SettingsThatComeDown', 'ProjectCurrency', 1], ['SettingsThatComeDown', 'ProjectLanguage', 2],
    ['AlertsLookedForAtOnce', 'AlertGuestWaits', 4],
    // Story, as an app, and the kinds of what it tells of
    ['apps', 'Story'], ['AppsProperties', 'Story', 41], ['RequireMemberApps', 'Story'], ['AppsWithoutANumber', 'Story', 42],
    ['StoryKinds', 'Reservations', 2], ['StoryKinds', 'Messages', 3], ['StoryKinds', 'tasks', 4], ['StoryKinds', 'GuestReviews', 5], ['StoryKinds', 'PMSChanges', 6],
    ...['PMSTitle', 'PMSNickname', 'PMSActive', 'PMSListed', 'PMSAddress', 'PMSAccommodates', 'PMSBedrooms', 'PMSCheckInTime', 'PMSCheckOutTime', 'PMSHouseRules', 'PMSBasePrice', 'PMSWeekendPrice', 'PMSMinPrice', 'PMSMaxPrice', 'PMSPriceSync', 'PMSCleaningFee', 'PMSSecurityDeposit', 'PMSMinNights', 'PMSMaxNights', 'PMSCancellationPolicy',
      'PMSLicenseNumber', 'PMSBookingLicenseNumber', 'PMSAirbnbRegistration', 'CityLicenseState', 'PMSCheckInDate', 'PMSCheckOutDate', 'PMSGuestsCount', 'PMSPlannedArrival', 'PMSPlannedDeparture', 'PMSSpecialRequests', 'PMSCancellationReason', 'PMSCanceledBy'].map((h, i) => ['ToldInAStory', h, i + 1]),
    ['WidgetsTheirAppDraws', 'AIChats', 1], ['WidgetsTheirAppDraws', 'RecentlyCreated', 2], ['WidgetsTheirAppDraws', 'WhoToFollow', 3],
    ...genie.links,
    // the apps that stood typed in apps/3897375.opened.js and apps/3897375.js
    ['WhereATaskIsOpened', 'tasks', 1], ['WhereATaskIsOpened', 'Post', 2], ['WhereATaskIsOpened', 'API', 3], ['WhereACheckIsYourOwn', 'tasks', 1], ['WhereACheckIsYourOwn', 'API', 2],
    // what makes tasks by itself, in the order of the window behind the gear of Tasks (apps/3897375.makers.js)
    ['WhatMakesTasks', 'CheckoutCleaningSync', 1], ['WhatMakesTasks', 'InspectionTasks', 2], ['WhatMakesTasks', 'LongStayCleanings', 3], ['WhatMakesTasks', 'DamageClaims', 4], ['WhatMakesTasks', 'Unassigned', 5], ['WhatMakesTasks', 'Fix', 6], ['WhatMakesTasks', 'SupplyOrders', 7],
    ['WhatMakesTasks', 'Expenses', 8], ['WhatMakesTasks', 'Inventory', 9], ['WhatMakesTasks', 'Reviews', 10], ['WhatMakesTasks', 'ChannelTask', 11], ['WhatMakesTasks', 'PayoutTasks', 12], ['WhatMakesTasks', 'DisputeTasks', 13], ['WhatMakesTasks', 'TestCases', 14], ['WhatMakesTasks', 'DrawnFilms', 15],
    ['WhatMakesTasks', 'Expenses', 8], ['WhatMakesTasks', 'Inventory', 9], ['WhatMakesTasks', 'Channels', 10], ['WhatMakesTasks', 'ChannelTask', 11], ['WhatMakesTasks', 'PayoutTasks', 12], ['WhatMakesTasks', 'DisputeTasks', 13], ['WhatMakesTasks', 'TestCases', 14],
    // the three that stood typed in apps/7887041.js
    ['AppsThatWaitInAtWork', 'GenieAI', 1], ['AppsThatWaitInAtWork', 'ContextServer', 2], ['AppsThatWaitInAtWork', 'FactCheck', 3],
    // the homes of a day in their order can stand in an App Menu too (apps/11663436.onphone.js)
    ['apps', 'AsItWas'], ['AppsOfMench', 'AsItWas', 12], ['RequireMemberApps', 'AsItWas'], ['AppsWithoutANumber', 'AsItWas', 41], ['AppsThatOpenOnAnEntity', 'AsItWas', 21], ['AppsThatOpenOnAnIntent', 'AsItWas', 21], [ID.ENTITY_DROPDOWN, 'AsItWas', 32], [ID.INTENT_DROPDOWN, 'AsItWas', 14],
    // what is near each home (apps/11256405.js): of what Mench holds itself, the nearest by where it stands
    ['LookedForNearHomes', 'InternationalAirports', 5, '3 within 120 km'], ['LookedForNearHomes', 'Landmarks', 6, '3 within 10 km'], ['LookedForNearHomes', 'Universities', 7, '1 within 10 km'],
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
    // Fact Check: what it keeps, where it stands, and the entry of an entity that proposes what it should say (apps/12518957.js)
    ['FactCheckMenus', 'ProposedFacts', 2], ['FactCheckMenus', 'DeclinedFacts', 3], ['FactCheckMenus', 'FactsChecked', 4], ['FactCheckMenus', 'LookedUpInVain', 6], ['apps', 'FactCheck'], ['AppsOfMench', 'FactCheck', 11], ['InputsNothing', 'FactCheck'], ['RequireMemberApps', 'FactCheck'], ['AppsThatKeepThemselvesCurrent', 'FactCheck'],
    ['CountFactsProposed', 'FactCheck', 1], [ID.ENTITY_DROPDOWN, 'ProposeAChange', 33],
    // the address a question by the links is asked at is Search's, and its lists stand with those of Entities (apps/7256.links.js)
    ['AppAddresses', 'search', 40, 'asklinks'], ['SourcesMenus', 'QuestionsByLinks', 6], ['SourcesMenus', 'WaysAFactIsAsked', 7], ['SourcesMenus', 'AskedBesideFacts', 8], ['SourcesMenus', 'AskedOfGuests', 9], ['SourcesMenus', 'AskedOfHomes', 10],
    // what is only proposed stands in no list of an entity, and no AI model is told it as though it held
    ['PrivateValues', 'ProposedFacts'], ['PrivateValues', 'DeclinedFacts'], ['PrivateValues', 'LookedUpInVain'], ['PrivateValues', 'WhereItSaysSo'], ['PrivateValues', 'FactsChecked'], ['FieldsNoAIIsTold', 'FactCheckMenus'],
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [
    // the plus menu of New offers the marks there is a use for. What does no more than a plain name, and what a press writes by itself, is read as ever where it is typed, and not offered
    ['NewNoteToSource', 3484644], ['NewNoteToSource', 3464720], ['NewNoteToSource', 41949], ['NewNoteToSource', 26600], ['NewNoteToSource', 10573], ['NewNoteToSource', 26599],
    ['NewNoteToNote', 3464734], ['NewNoteToNote', 44162], ['NewNoteToNote', 32304], ['NewNoteToNote', 32247]
  ],
  /** @type {any[][]} */ apart: [
    ...genie.apart,
    [ID.SETTINGS, ID.NAME_MAX],
  ],
  /** @type {any[][]} */ moved: [
    ['UpcomingAmounts', 'UpcomingAmountsHomeownerPayout', 2, 6],
    ['UpcomingAmounts', 'UpcomingAmountsCleaningFee', 3, 4],
    ['UpcomingAmounts', 'UpcomingAmountsTaxes', 4, 3],
    // the new column of the tab Cleaners stands after Reviews, so the two behind it move on by one (apps/3900252.page.cleaned.js)
    ['RatingsCleanerColumns', 'RatingsCleanerColumnsCleanings', 5, 6], ['RatingsCleanerColumns', 'RatingsCleanerColumnsLatest', 6, 7],
    ['AlertsAbout', 'AlertAnswerWaits', 5, 6],
    // the one list of what is left holds more than 300 steps: the newest of them were not read any more (apps/3897375.js)
    ['IntentLimits', 'StepsReadOfATask', 38, 38, '600'],
    ['ServerLimits', 'ShareANumberMayMove', 92, 92, '40'],      // (from 20: in five or ten years a small town may well grow by a third),
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000'],
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: {},
  /** @type {any[]} */ changes: [
    // two who change the same thing at once (merge.js, page/newer.js)
    { intent: 'WriteAnIntentInOneWindow', was: 'A change is a new version, and the ones before it stay on Mench.', now: 'A change is a new version, and the ones before it stay on {Mench}. Where somebody else changes the same {intent} while you do, both changes are kept, and of a line you both changed you are shown the two and choose.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'What you change shows at once, and is saved behind it.', now: 'What you change shows at once, and is saved behind it. Where somebody else set the same thing just before you, you see what they set and choose.' },
    { intent: 'HaveAnIntentWrittenAgain', was: 'Everyone reads the newest, AI models too.', now: 'Everyone reads the newest, {AI models} too. Where two people change it at once, both changes are in the newest, and whoever comes second chooses where they changed the same line.' },
    { handle: 'EntityEditor', was: 'picture and description are changed.', now: 'picture and description are changed. Where somebody else changed it meanwhile, you see what they wrote and choose.' },
    // a line that was laid again each time the word for a member changed: the last one stays
    { intent: 'GiveWorkAndSeeItDone', was: '- A message becomes a task with one press on the list beside it, whether a guest wrote it or an user. Its words, the home and the booking are in the task already, and so is the project that looks after that home. The task leads back to the message, and the message opens its task.\n', now: '' },
    { intent: 'GiveWorkAndSeeItDone', was: '- A message becomes a task with one press on the list beside it, whether a guest wrote it or a user. Its words, the home and the booking are in the task already, and so is the project that looks after that home. The task leads back to the message, and the message opens its task.\n', now: '' },
    // Payout Monitor counts from the day somebody said, and no longer only the last days: what an AI model is told of it says so
    { intent: 'SeeWhatChangedInThePayouts', was: 'of the last days and of the ones ahead.', now: 'since the day counting begins, or of the last days where nobody said one, and of the ones ahead.', by: '' },
    { intent: 'SeeWhichPayoutsHaveNotArrived', was: 'of the stays of the last days and of the ones ahead:', now: 'of the stays since the day counting begins, or of the last days where nobody said one, and of the ones ahead:', by: '' },
    // an app that is a list of Mench (apps/7938657.list.js)
    { intent: 'MakeAnAppWithoutCode', was: 'Saved, Moderation and Recently Created are said this way.', now: 'Saved, Moderation and Recently Created are said this way.\n\nOr an app shows a list that stands on {Mench} already, such as the countries or the makers of apps: choose that in the same window, name the list, and tick what is said of each thing in it. Each is a column, with search, filters and counts. Whoever may change the list changes a value right where it stands, and anybody else proposes it.' },
    // where somebody stands is told to them, to whoever runs that list and to administrators (spaces.js, UNTOLD)
    { intent: 'KeepPrivateWhatIsPrivate', was: 'Your credentials are locked with', now: "On which lists you stand, such as who came to a camp, is told to you, to whoever runs the list and to the site's {administrators}. Whom you follow is for everyone. Your {credentials} are locked with" },
    { intent: 'ShowAPrivateValueToNobodyElse', by: '', was: 'A credential is opened one at a time', now: 'On which lists somebody stands is told to them, to whoever runs that list and to {administrators}, and whom they follow to everybody. {A credential} is opened one at a time' },
    { handle: 'SpacesThatShowTheirPeople', was: 'Without this, only whoever opens it reads its list of {members}.', now: 'Without this, only whoever opens {a space} reads its list of {members}, and only whoever runs a list reads who stands on it.' },
    // Cash Flow shows how close its guess was
    { intent: 'SeeWhatComesInAndGoesOut', was: 'One press counts only what is booked.', now: 'One press counts only what is booked.\n- Under the weeks it shows how close that guess was: what it would have said of each past week four weeks before it began, beside what the week came to.' },
    // a week of Cash Flow begins on the day a member's calendar begins one with, and a rule says by which day of a stay its homeowner is paid
    { intent: 'KnowWhenEachBillIsPaid', was: 'In a month that has no such day it is the last one.', now: 'In a month that has no such day it is the last one. A {space} can have them paid what the {reservations} that ended in the month before brought them: its own rule then references the {entity} that is called Homeowners Are Paid by Check-Out.', by: '' },
    { handle: 'HomeownersArePaidOn', was: 'brought them.', now: 'brought them, or those that ended in it, where its rule says they are paid by check-out.' },
    { intent: 'SeeWhatComesInAndGoesOut', was: '- The week with the least is marked.', now: '- A week begins on the day your {calendar} begins a week with. The week with the least is marked.' },
    { intent: 'SeeWhatComesInAndGoesOut', was: '- Say on which day of a month you pay rent and homeowners.', now: '- Say on which day of a month you pay rent and homeowners. A line of the same {skill} has homeowners paid by the day a stay ended, and not by the day it began.' },
    // what an app an intent describes can be told to do is said in the words of these skills too, whichever app it is (apps/5699954.hosts.js)
    { intent: 'SeeWhatHoldsTheNightsOfAListing', was: 'Asked of the calendar of Guesty itself, so it is right to the minute.', now: 'Asked of the calendar of the {app} itself, so it is right to the minute.' },
    // About says what an app an intent describes can be told, and that an app starts a loop (apps/3900164.said.js, apps/3904406.news.js)
    { intent: 'ConnectWhatYouUse', was: 'How an app is asked can be said in an intent too: #DescribeAConnector.', now: 'How an {app} is asked can be said in {an intent} too, with what it may be told to do once you say yes, and how it tells {Mench} the moment something happens: #DescribeAConnector.' },
    { intent: 'LetWorkRunByItself', was: 'and it runs each time that does.', now: 'and it runs each time that does. A connected {app} starts one too, as it brings in something new or changes something: @WhenAnAppBringsSomethingNew, @WhenAnAppChangesSomething.' },
    { intent: 'LetAnAIModelActForYou', was: 'in PriceLabs a price, in Twilio a text.', now: 'in {PriceLabs} a price, in {Twilio} a text, and in any {app} that {an intent} describes what that {intent} says it can be told to do.' },
    // Hostaway is the second PMS that can be connected (its description, above)
    { handle: 'PMSApps', was: '{Guesty} is the first it can connect.', now: '{Guesty} is the first it can connect, and Hostaway the second.' },
    // the top line is the total payout of the PMS, and every other amount a part of it
    { handle: 'UpcomingAmountsTotalIncome', was: 'Total income', now: 'Total payout' },
    { handle: 'UpcomingAmountsTotalIncome', was: 'What the whole stay comes to, its cleaning, its fees and its taxes with it, as the', now: 'What the host is paid for the whole stay, its cleaning, its fees and its taxes with it, as the' },
    { handle: 'UpcomingAmountsCleaningFee', was: 'It is part of the total income.', now: 'It is part of the total payout.' },
    { handle: 'UpcomingAmountsTaxes', was: 'part of the total income.', now: 'part of the total payout.' },
    { handle: 'UpcomingAmounts', was: ' and all together.', now: ', by {listing} and all together. The amounts after the total payout are its parts, and add up to it.' },
    { handle: 'PayoutCardsReservationsAhead', was: "the whole stay, and what of it is the homeowner's, the cleaning fee and the taxes.", now: 'the total payout, and each part of it down to what the homeowner gets: what the {channel} keeps, the taxes, the cleaning fee, what the management keeps and the rest. They add up to the total.' },
    { intent: 'WorkOutWhatAWeekLeaves', was: '= @PayoutsOfAWeek + @LikelyPayouts', now: '= @PayoutsOfAWeek − @UpcomingAmountsChannelCommission + @LikelyPayouts', by: '' },
    { intent: 'WorkOutWhatAWeekLeaves', was: 'Each of these is what falls in that week, by the day it is due.', now: 'Each of these is what falls in that week, by the day it is due. What a {channel} keeps of a payout, as the {PMS} says it, is taken off in the week of that payout.', by: '' },
    { intent: 'SeeWhatEachWeekLeaves', was: 'What is overdue is in no week, and is told by itself.', now: 'What is overdue is in no week, and is told by itself. What a {channel} keeps of a payout is taken off in its week, as the {PMS} says it.', by: '' },
    { intent: 'SeeWhatComesInAndGoesOut', was: 'the payouts that are still to come, by your payment policy;', now: 'the payouts that are still to come, by your payment policy, less what a {channel} keeps of them, as your {PMS} says it;' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- Write down what was done about a payout, right on it:', now: '- What the {reservations} ahead bring in is told from the total payout of your {PMS} down to what the homeowner gets, each part by itself: what the {channel} keeps, the taxes, the cleaning fee, what the management keeps, and the rest. By currency, by {channel} and by {listing}, and all of it adds up to the total.\n- Write down what was done about a payout, right on it:' },
    { intent: 'KeepPayoutMonitorToWhatIsOwed', was: '- Cash Flow goes by the same numbers,', now: '- Money is told from the total payout of the {PMS} down to the homeowner payout of the {PMS}, which is what a home really earned. What comes off between them is told each by itself: what the {channel} keeps, taxes, cleaning fees and what the management keeps. All of it adds up to the total.\n- Cash Flow goes by the same numbers,', by: '' },
    // what breaks on a page is heard, as what goes wrong on the server is (apps/3904955.broke.js). The line of the privacy policy was read by the owner before
    { intent: 'PrivacyWhatWeKeep', was: 'Nothing in that number says who they are.', now: 'Nothing in that number says who they are.\n- When a page breaks or is slow, your browser tells us which page and on what kind of device, and not who you are.' },
    { intent: 'PrivacyWhatWeKeep', was: 'When a page breaks, your browser tells us', now: 'When a page breaks or is slow, your browser tells us' },
    { intent: 'CheckThatAllOfMenchWorks', was: 'An error that comes back again and again is one of them, wherever it comes from.', now: 'An error that comes back again and again is one of them, wherever it comes from: the server, or a page on anybody\'s phone or computer. Such a page says where in the code it broke, in which {app} and on what kind of device, and not whose it is.' },
    { intent: 'CheckThatAllOfMenchWorks', was: 'on what kind of device, and not whose it is.', now: 'on what kind of device, and not whose it is.\n- {An app} that keeps people waiting as it opens is one too: how long it took is counted on their own phones and computers, without saying whose. {A goal} can count it as well, as how many of 100 openings were in time.' },
    { handle: 'KeyResultNumbers', was: 'from your bookings, your ratings and your homes.', now: 'from your bookings, your {ratings} and your homes, and for whoever may run {Mench Tests} from how quickly the {apps} open.' },
    { handle: 'ErrorsThatCame', was: 'Each time something went wrong on the server, until it came as often within a day as @ErrorsOfAKind says: then Mench Tests names it. Behind it: what the server said, without names, numbers and addresses.', now: 'Each time something went wrong on the server or broke on a page, until it came as often within a day as @ErrorsOfAKind says: then {Mench Tests} names it. Behind it: what was said of it, without names, numbers and addresses, and of a page the kind of device it was on.' },
    // Follow on a superpower asks for it, each is tried after every push as well, and a space goes by the currency and the language of the one above it (apps/3453406.js, .github/workflows/superpowers.yml, apps/5734145.js)
    { intent: 'DecideWhoMayDoWhat', was: '- Whoever may not do a thing asks for it where they meet it.', now: '- Whoever may not do a thing asks for it where they meet it, or presses Follow on the {superpower}, which asks for it as well.' },
    { intent: 'DecideWhoMayDoWhat', was: '- Every night each superpower is tried on a new Mench, with it and without.', now: '- Every night, and after every change of the code, each {superpower} is tried on a new {Mench}, with it and without.' },
    { intent: 'PutPeopleInProjects', was: 'and a home whose PMS says where it stands by the clock there.', now: 'and a home whose {PMS} says where it stands by the clock there. Its currency and its language come down the same way: {a space} that says none goes by those of the one above it, and its settings say whose they are.' },
    // how cleanings were found by whoever inspected one, beside what guests said (apps/3900252.cleaned.js)
    { intent: 'LearnFromEveryRating', was: 'The tab Cleaners shows how each of them does.', now: 'The tab Cleaners shows how each of them does, and beside it how their cleanings were found by whoever inspected one.' },
    // what Mench only proposes that AI models are to be told waits for a yes (skills.js, apps/7704290.js)
    { handle: 'Skill', was: 'what it tells an AI, and the rules it is built by.', now: 'what it tells an AI, and the rules it is built by. One that {Mench} only proposes waits for the yes of whoever runs it.' },
    // a guest nobody answers, in Alerts (apps/11267321.js)
    { intent: 'HearOfWhatHappensInYourHomes', was: 'who writes that something is wrong, or an answer of', now: 'who writes that something is wrong, {a guest} nobody answered for as many minutes as you say, or an answer of' },
    { handle: 'EmailsYouGetTold', was: '{a guest} who needs somebody.', now: '{a guest} who needs somebody or waits too long for an answer.' },
    // the photos and files guests send (apps/3541686.files.js). The line of the privacy policy was read by the owner before it went up: #KeepThePrivacyPolicyTrue
    { intent: 'PrivacyWhatWeKeep', was: 'the documents of a folder or the payments of an account. Whoever connected it decides who sees them.', now: 'the documents of a folder or the payments of an account. Whoever connected it decides who sees them. Photos and files sent in those {messages} are locked: they open only for whoever may read the {message}. {An AI model} that reads the {message} for them sees its photos too.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- The photos and files they send stand with their {message}. One press reports it as something to be mended." },
    // who is writing to a guest (apps/3541686.marks.js, writing). The line of the privacy policy was read by the owner before it went up
    { intent: 'PrivacyWhatWeKeep', was: 'so that it waits for you on every device. Nobody you write to sees it.', now: 'so that it waits for you on every device. Nobody you write to sees it. While you write to {a guest}, whoever may answer that {guest} as well sees that you are writing, and nothing of what you write.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: 'waits for you in its conversation, on every device. Nobody you write to sees it.', now: 'waits for you in its {conversation}, on every device. Nobody you write to sees it. While you write to {a guest}, whoever may answer that {guest} as well sees that you are, over the box and in the list, and nothing of what you write. So no two of you answer the same one.' },
    { handle: 'MessageBegun', was: 'Only whoever wrote it reads it.', now: 'Only whoever wrote it reads it. Of an answer to {a guest}, whoever may answer that {guest} as well sees that somebody is writing, and nothing of what they write.' },
    { handle: 'CodeCheck', was: 'Each part is written up in a reply to the loop.', now: 'Each part is written up in a reply to the {loop}. What was laid in the code for {Mench} to take up, and {Mench} holds by now, it takes out of the code again.' },
    ...genie.changes,
    // what guests tick beside their scores counts toward the pattern it stands under (apps/3900252.ratings.js, withTicks)
    { intent: 'LearnFromEveryRating', was: '- Patterns shows what comes up again and again, and at which listings.', now: '- Patterns shows what comes up again and again, and at which {listings}. What {guests} tick beside their scores on {Airbnb} counts there too, even where they wrote nothing: each word they can tick stands under its pattern, and counts where you put it.' },
    // what a rule asks of the listings is made into a task (apps/7970733.tasks.js)
    { intent: 'MakeEachListingAsGoodAsItCanBe', was: '- Open {a listing} for its photos and its words,', now: '- Any of these is made into {a task} with one press, with {a step} for each {listing} that does not do it yet. You can give any {step} to somebody else, and each is finished by itself once its {listing} does what is asked.\n- Open {a listing} for its photos and its words,' },
    // what each home really earned: what payrolls paid for its cleanings, its expenses and the fee of Genie come off by themselves, and a rent that changes leaves the months before as they were (apps/7966592.left.js, 7816010.when.js)
    { intent: 'WorkOutWhatAMonthLeaves', by: '', was: 'Work out what a month leaves, by {channel} and by lease', now: 'Work out what a month leaves, by home, by {channel} and by lease' },
    { intent: 'WorkOutWhatAMonthLeaves', by: '', was: '− @CleaningCosts − @DirectRentalRent − @DirectRentalHydro − @HomeCostStaff', now: '− @CleaningCosts − @ExpensesOfAHome − @GenieFeeOfAMonth − @DirectRentalRent − @DirectRentalHydro − @HomeCostStaff' },
    { intent: 'WorkOutWhatAMonthLeaves', by: '', was: '+ @HomeCostStaff) ÷ ((@PaidByGuests − @KeptByTheChannel − @CleaningCosts) ÷ @NightsSold)', now: '+ @HomeCostStaff + @ExpensesOfAHome) ÷ ((@PaidByGuests − @KeptByTheChannel − @CleaningCosts − @GenieFeeOfAMonth) ÷ @NightsSold)' },
    { intent: 'WorkOutWhatAMonthLeaves', by: '', was: 'The first line is a month of one {channel}, or of one home you rent. What nobody said of a home counts as 0. Among {channels}, the rent, the hydro and the staff of a home are shared out by the nights each of them sold in it.',
      now: 'The first line is a month of one home, or of one {channel}. From the first month {a payroll} paid for whole, the cleaning of a stay is what was paid for it, and the {expenses} are those that were approved, with what was paid for other work at the home, such as a repair. Before that month, and for a cleaning nobody was paid for yet, what one is said to cost counts or, until somebody says that, what {guests} paid for it. The fee of {Genie} is the one {Billing} works out.\n\nWhat nobody said of a home counts as 0. Among {channels}, the rent, the hydro, the staff and the {expenses} of a home are shared out by the nights each of them sold in it.' },
    { intent: 'SeeWhatYourHomesEarn', was: '- By {channel} it says what each one really leaves: what {guests} pay, less what the {channel} keeps, the cleaning, and the rent, hydro and staff of the home, shared out by the nights. By lease it says the same of each home you rent, and how many nights have to be sold to pay for it. Press the pen beside a home to say what it costs. How it is worked out',
      now: '- By home it says what each one really leaves: what {guests} pay, less what the {channel} keeps, the cleaning, the {expenses}, what {Genie} costs and, of a home you rent, the rent, the hydro and the staff. From the first month {Payroll} paid for whole, the cleaning is what it paid for it, and the {expenses} are those that were approved. By {channel} it says the same of each {channel}, and what a home costs is shared out by the nights. By lease it says it of each home you rent, and how many nights have to be sold to pay for it.\n- Press the pen beside a home to say what it costs. An amount you change counts from the month you look at, and the months before keep what it was, unless you say it is from the beginning. How it is worked out' },
    { intent: 'SeeWhatARentedHomeLeaves', was: '- The income of a month is', now: '- A rent or a hydro you change counts from this month on, which stands under it, and the months before keep what it was. To change it from another month on, open that month in {Monthly Report}, by lease.\n- The income of a month is' },
    { handle: 'CleaningCosts', was: 'What the cleanings of a month cost. Until you say what one costs, it is what guests paid for it.', now: 'What the cleanings of a month cost: what {Payroll} paid for them, from the first month it paid for whole. Where it paid for none yet, it is what you said one costs and, until you say that, what {guests} paid for it.' },
    { handle: 'HomeCostCleaning', was: 'in the currency of the listing.', now: 'in the currency of the {listing}. It counts where {Payroll} paid nothing for a cleaning yet.' },
    { handle: 'HomeCostStaff', was: 'cost each month, in the currency', now: 'cost each month besides what {Payroll} pays, in the currency' },
    { handle: 'ReportLeft', was: 'says by channel and by lease,', now: 'says by home, by {channel} and by lease,' },
    // any day in Today (apps/7970729.js), and the listings where reservations wait for a home, which are none (apps/7703989.md)
    { intent: 'BeginTheDayWithWhatNeedsYou', was: '- Look at tomorrow the same way, the evening before.', now: '- Look at tomorrow the same way, the evening before, or at any other day: over the page stand the day before, the day after and a calendar. A day that is over says what was: who came and who left, who cleaned, who stayed on, what was reported and what was fixed, and what was spent. {Genie} can be asked about it too.' },
    { intent: 'SeeWhatYourHomesEarn', was: '- A home that is listed twice counts once.', now: '- {A reservation} that has no home yet stands on a line of its own, after every home. Once it is over without having got one it counts for nothing, and under the lines stands how many those were and what they said.\n- A home that is listed twice counts once.' },
    { intent: 'GiveEveryBookingAUnit', was: 'that wears the tag counts.', now: 'that wears the tag counts. They are counted as homes nowhere, and nobody is offered one.' },
    { handle: 'DayByDay', was: 'A page for each day: what you asked and decided,', now: 'A page for each day, each week and each month: what you asked and decided,' },
    { intent: 'SeeAnyDayOnOnePage', was: 'Ask an AI model about a day, such as what did I decide last Friday, and it reads the same page.', now: 'A week and a month stand there the same way, in short: the newest of each part, how many there were in all, and each of their days with its numbers, a press away. A week begins on the day your calendar begins one with.\n\nAsk {an AI model} about a day, such as what did I decide last Friday, and it reads the same page.' },
    // a name written with two signs is no reference: each of these is one again (registry.test.js)
    { intent: 'HaveWorkRepeatItself', was: 'Give it a last day with @@HoldsUntil,', now: 'Give it a last day with @HoldsUntil,' },
    { intent: 'SeeWhatWaitsForYou', was: 'for the days @@DaysAProposalWaits says.', now: 'for the days @DaysAProposalWaits says.' },
    { intent: 'MakeEveryEntityAndIntentAContext', by: '', was: 'what the links of @@WhatBelongsTogether say', now: 'what the links of @WhatBelongsTogether say' },
    // an App Menu can hold any app whose page is said on Mench, and a company has one of its own (apps/31916.js)
    // a part that is said only where there is something to say is written with if and end (skills.js)
    { intent: 'LookUpWhatIsMissing', by: '', was: '[[about: What it says: {{about}}\n]]', now: '{{if about}}\nWhat it says: {{about}}\n{{end}}' },
    { intent: 'LookUpWhatIsMissing', by: '', was: 'one name, one number, one address. A number is written plainly,', now: 'one name, one number, one address. A name is written as people say it, without Inc., Ltd or GmbH: Microsoft. Where the thing is its own answer, as Spotify is who makes Spotify, write = in its place, with the page that says so. A number is written plainly,' },
    // Search finds things by their other names, and by what their links say (apps/7256.links.js, 5736774.facts.js)
    { intent: 'FindItByAWordOrANumber', was: '- When almost nothing is found, names spelled nearly the same are offered.', now: '- It knows what something is called besides: NYC and Big Apple lead to New York City, Persian to Farsi, YVR to the airport of Vancouver.\n- Ask by the links, beside the box, asks what a word cannot say: which {guests} of this week come from where Spanish is spoken, which homes have an airport within 10 km, in which countries Spanish is official. Choose a list and what has to be said of each, and the answer says of every one why it is there. {An AI model} that answers you asks the same way.\n- When almost nothing is found, names spelled nearly the same are offered.' },
    // what is near each home is told to guests (apps/11256405.js)
    { intent: 'GiveEachGuestAPageOfTheirStay', was: '- They read about the home, ask Genie AI, and report what is broken.', now: '- They read about the home and what is around it, with how far each is: the nearest grocery stores, pharmacy, station, airport and sights. They ask {Genie AI}, which knows the same, and report what is broken.' },
    { intent: 'HaveGuestsAnsweredFromSkills', was: '- Where no skill fits, it answers from what is known of the listing and the stay, and names what is left for a person.', now: '- Where no {skill} fits, it answers from what is known of the {listing} and the stay, and of what is near: the closest grocery stores, pharmacy, station, airport and sights, with how far each is. It names what is left for a person.' },
    // which connectors work together (apps/12761238.js)
    { intent: 'FindWhatIsNearEachHome', was: 'for a box some kilometers wide, and never for an address.', now: 'for a box some kilometers wide, or around a corner of a grid that is the same for everybody, and never for an address.' },
    { intent: 'OpenTheAppsYouNeed', was: '- Hospitality comes first among the categories, in every tab: whatever helps to run a hotel, a motel, a vacation rental, a campground or a long stay.', now: '- Hospitality comes first among the categories, in every tab: whatever helps to run a hotel, a motel, a vacation rental, a campground or a long stay.\n- Among the {connectors} you can also choose what works together with one, such as {Guesty} or Hostaway, as their makers say on their own pages. The page of {a connector} says it too, those you use first.' },
    // the weekly check goes by the day of a number, and not by its rank at Wikidata (apps/12518957.check.js)
    { intent: 'KeepTheFactsOfTheWorldTrue', by: '', was: 'A number that moved a little, such as a population, is brought up to date.', now: 'A number that Wikidata has a newer one for, such as a population, is brought up to date where it moved a little.' },
    { intent: 'KeepTheFactsOfTheWorldTrue', by: '', was: 'is brought up to date where it moved a little. Anything else,', now: 'is brought up to date by itself, but for one that moved so far that it may be a slip. Anything else,' },
    { handle: 'ShareANumberMayMove', was: 'One that moved further waits for a yes.', now: 'One that moved further may be a slip, and stays as it is.' },
    { intent: 'KeepWhatIsKnownTrue', was: 'A number that moved a little is brought up to date.', now: 'A number that Wikidata has a newer one for is brought up to date where it moved a little.' },
    // whoever may not change an entity proposes what it should say (apps/12518957.js)
    { handle: 'FactsChecked', was: 'How far the facts of the world are held against their source: the last entity that was looked at for its number, and the day this round began. One round takes about a week.', now: 'How far the facts of the world are held against Wikidata: the last {entity} that was looked at for its number, and the day this round began.' },
    // all there is to know of an app stands at one address (apps/7723776.app.js)
    { intent: 'SeeWhatAnAIModelIsTold', was: '- Optimize Context has a model of yours shorten,', now: '- All there is to know of an app stands at one address: the address of its {entity} with .md after it, such as mench.com/@tasks.md. What it does, what it goes by and what was decided about it, what is open on it, what changed last. Open it, copy it, and give it to any AI. What is kept to you stands in it only while you are signed in, and says so.\n- Optimize Context has a model of yours shorten,' },
    // Day Plan leaves out whoever is off that day, as Workload says (apps/11663436.js)
    { intent: 'PlanWhoGoesWhereOnADay', was: '- Press Plan this day, and say who works.', now: '- Press Plan this day, and say who works. Whoever is off, as Workload has it, is not ticked, and what they have goes to somebody else.' },
    // on a phone the whole menu comes up from the bar only where that cannot show every entry at once (page/wholemenu.js)
    { intent: 'OpenTheWholeMenu', was: 'holds your left menu, its first entries in view. Pull it up by the small handle on its middle, or press the handle: every entry', now: 'holds your {left menu}. Where the menu has more entries than are in view at once, a small handle stands on its middle. Pull the menu up by it, or press it: every entry' },
    { intent: 'WorkFromTheOneListOfWhatIsLeft', by: '', was: 'on a line of its own too (@@tasks):', now: 'on a line of its own too (@tasks):' },
    { intent: 'TellTheOtherChatsWhatTheyHaveToMind', by: '', was: 'so that its page lists what it told the others.', now: 'so that its page lists what it told the others, and each {app} it is about, so that whoever works on that {app} reads it there.' },
    { intent: 'KeepTheLeftMenuSteady', by: '', was: 'Each has the same room, and no line stands between them.', now: 'Each has the same room, and no line stands between them.\n- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.' },
    // what was decided about each app stands in rules of its own (AGENTS.md)
    { intent: 'KeepEachAppAsItWasDecided', by: '', was: 'What holds for every page stands under #MakeEveryScreenBehaveTheSame.', now: 'What holds for every page is said elsewhere (https://mench.com/MakeEveryScreenBehaveTheSame).' },
    // what a guest broke is claimed from them (apps/7691979.follows.js)
    // the day a connected browser was last used is kept as a key's is (apps/7722704.js)
    { handle: 'KeyLastUsed', was: 'The day each key a member made for the API, and each connection an agent signed in for, was last used.', now: 'The day each key {a member} made for the API, each connection an agent signed in for, and each browser {a member} connected was last used.' },
    // how pay, the fee of Genie and what a rented home leaves are worked out is a line of a skill (sums.js)
    { handle: 'SuperpowerOfErasingOnRequest', was: 'Say yes or no to whoever asks to be erased. After a yes, what they are and wrote here is blanked for good.', now: 'Confirm that whoever asks to be erased is erased. Nobody can refuse it. What they are and wrote here is then blanked for good.' },
    { handle: 'LeftMenuFrameSecondButton', was: 'The button under the big one, for every member who may open its app.', now: 'The button under the big one, for {members} who were given it, as {Superpowers} says.' },
    // what a limit says alone (limits.js)
    { handle: ID.INTENT_FILTERS, was: 'An intent that has one of these is closed as one with a filter of the other kind is, and having viewed the other opens it to nobody yet.', now: 'These say when, as @' + ID.ENTITY_FILTERS + ' say who, and where {an intent} has both, both have to fit. With these alone it opens to every {member} who has viewed, or has not viewed yet, what they name.' },
    { handle: ID.ENTITY_FILTERS, was: 'and whom its links let in. Place a type here', now: 'and whom its links let in. Where they say only whom it is not for, those are all the other {members}. Place a type here' },
    { handle: ID.EXCLUDES_ANY, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { handle: ID.EXCLUDES_ALL, was: 'and so can whoever it names with _@.', now: 'and so can whoever it names with _@. Alone, it opens {an intent} to every other {member}.' },
    { intent: 'LimitAnIntentToAGroup', was: 'nobody who read all of them', now: 'nobody who read all of them\nThe first four say who, the last four say when. Where you use both, both have to fit. {An intent} that says only who must not read it, or only when, opens to every other {member}, and to nobody who is not signed in, who may be the very person you leave out.' },
    { intent: 'KnowWhoOpensALimitedIntent', was: 'and the members of a group it names. Nobody else', now: 'and the {members} of a group it names. Where it says only who must not read it, that is every other {member}. Nobody else' },
    // where nothing answers what a guest asks, the app that asked is told so (apps/7704294.js, guest)
    // which homes the form of a report offers (apps/3900242.homes.js)
    { intent: 'ReportWhatYourHomesNeed', was: 'The first four open over every cleaning task too, with its home already chosen.', now: 'The first four open over every cleaning {task} too, with its home already chosen.\n- You choose from the homes your {space} cleans, as their {listings} say, and from those of the same cities that name no {space} yet. Whoever is in the {space} the {listings} came in for chooses from all of them.' },
    // a list of bare numbers, each asked for at an address of its own (apps/3900164.said.js)
    { handle: 'ConnectorEach', was: '(a dash where the answer itself is the list), then what is taken of each.', now: '(a dash where the answer itself is the list), then what is taken of each (a dash where each is nothing but its ID, as in a list of bare numbers). A number at the end says how many of them are asked for at the most, the first ones.' },
    { handle: 'ConnectorRows', was: 'Without this line the answer itself is the list.', now: 'Without this line the answer itself is the list. A dot alone where the answer is one thing and no list, as where something is asked for one at a time, and a dot at the end where that one thing lies deeper.' },
    // ...and it is said to whoever connects one, and to whoever could allow it
    { intent: 'ConnectAServiceAndSetItsLimits', was: 'an AI model of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected.', now: 'an {AI model} of yours finds out how it is asked, on your own key, it is tried with what you pasted, and you are emailed once it is connected. Where you have connected none, one of somebody who lets theirs do this for others is asked, at no cost to you.' },
    { intent: 'SetOnceHowAIWorksForYou', was: 'Each is off until you turn it on, and says what it costs.', now: 'Each is off until you turn it on, and says what it costs. One of them builds new {apps} for {members} who have no {AI model} of their own, on your key.' },
    // an open sheet follows Mench (apps/13790.live.js)
    { intent: 'ReadEveryAnswerInOneSheet', was: 'and the history of the question still has what was answered first.', now: 'and the history of the question still has what was answered first.\n- It stays up to date by itself. What somebody answers or changes while you have it open shows about a second later and shines for a moment, and a cell you are typing in is left alone.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'which says how many changes it sends to your booking system.', now: 'which says how many changes it sends to your booking system. It stays up to date by itself: what somebody else changes, here or in your booking system, shows about a second after it is on {Mench}.' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // somebody with an account shows as their own entity does, and is changed from their line (apps/5699101.page.js)
    { intent: 'KnowEveryGuestAndOwner', was: '- Each line says what ties somebody to you:', now: '- Somebody with an account shows with the photo and the name of their own {entity}, before what your booking system has. Press the pen beside their handle to change either right there, if you may change {entities}.\n- Each line says what ties somebody to you:' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // the saved replies of a connection, offered where a guest is answered (apps/3541686.replies.js). And a line that stood there twice stands once
    { intent: 'AnswerEveryoneFromOneInbox', was: '- Over the box where you ask {an AI model} stands what it goes by: you, {a space}, a home. Press one away and it is told nothing of it from then on, add another, or ask off the record.', now: '- Over the box where you ask {an AI model} stands what it goes by: you, {a space}, a home. Press one away and it is told nothing of it from then on, add another, or ask off the record.\n- What you name in plain words is found while you write to another {teammate}, {a space}, {an AI model} or an agent: a home by what you call it, a company, a place. It stands under the box as a link, and one press leaves it out. Somebody who would be told is asked for first, and what you write to {a guest} stays words.' },
    // what whoever builds Mench asked for in their chats, out of an export of Claude (apps/7663199.asked.js)
    { intent: 'BringYourHistoryFromOtherAI', was: '- Choose the same files again, and it goes on where it stopped.', now: '- Whoever builds {Mench} in chats with {Claude} is offered what they asked for there, chat by chat. What they tick stands in {What You Asked}, in their own words.\n- Choose the same files again, and it goes on where it stopped.' },
    // who opened a task is told to whoever runs its project (apps/3897375.opened.js): the sentence of the privacy policy its owner read, and what the entity and About say of it
    { intent: 'PrivacyWhatWeKeep', was: 'The writer of {an intent} sees who opened, liked or saved it.', now: 'The writer of {an intent} sees who opened, liked or saved it. Whoever runs the {space} of {a task} sees who opened it, and when.' },
    { handle: 'OpenedBy', was: 'Whoever wrote it and runs its {space} reads it in the window of the {task}', now: 'Whoever runs its {space} reads it in the window of the {task}' },
    { intent: 'GiveWorkAndSeeItDone', was: 'In the window of {a task} that you wrote in {a space} you run stands who opened it, and when they last did.', now: 'In the window of {a task} of {a space} you run stands who opened it, and when they last did.' },
    // Workload says whose clock runs, and who did not open their tasks yet (apps/11662710.js)
    { intent: 'SeeWhoHasTooMuchToDo', was: '- A line says how many {tasks} are late, how many are open, and how many hours are due in the next seven days.', now: '- A line says how many {tasks} are late, how many are open, and how many hours are due in the next seven days. Where somebody\'s clock runs at this moment, it says on which {task} and since when. Where you run the {space}, it says how many of their {tasks} they did not open yet.' },
    { intent: 'GiveWorkAndSeeItDone', was: 'how much is due on each of the next seven days, and the days they are off.', now: 'how much is due on each of the next seven days, the days they are off, on which {task} their clock runs at this moment, and how many of their {tasks} they did not open yet.' },
    // the gear of Tasks: what makes tasks by itself, and where its tasks go (apps/3897375.makers.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'such as whether the steps come first and whether the first one starts the clock.', now: 'such as whether the steps come first and whether the first one starts the clock.\n- Some {tasks} nobody types: {a reservation} that has no home, what a review found, a count of what a home has in stock. Behind the gear beside New {task}, whoever runs {a space} reads everything that makes such {tasks}, and says to which of their {spaces} the {tasks} of one go. The others say it themselves: a form in its {app}, a cleaning by its home.' },
    // it is said for one space, and holds in every space under it
    { intent: 'GiveWorkAndSeeItDone', was: 'and says to which of their {spaces} the {tasks} of one go.', now: 'and says for one of their {spaces} where the {tasks} go that one of them makes there. It holds in every {space} under it too, until one of those says otherwise.' },
    { handle: 'WhereMadeTasksGo', was: 'It is written behind the gear of {Tasks} by whoever runs the {space}, and holds for their company.', now: 'It is written behind the gear of {Tasks} by whoever runs {a space}, is kept to that {space}, and holds there and in every {space} under it. Of several, the one of the nearest {space} counts.' },
    // a reservation an intent references brings its home and its guest (apps/7723776.context.js, of)
    { intent: 'KnowWhatAnAIModelIsShown', was: 'what people wrote before what {AI models} answered.', now: 'what people wrote before what {AI models} answered. {A reservation} brings its home and its {guest} along, each with what is known of it, for whoever may read them.' },
    // of a rule that does not bear on what is asked, its first line (apps/10430366.js, of)
    { intent: 'SayWhatMustAlwaysOrNeverHappen', was: '- Every answer shows which {rules} it was told, under what it was told.', now: '- The first line of {a rule} is always told. What stands below it is told where the {rule} is for what you ask about, or bears on your question, so write in the first line what must hold.\n- Every answer shows which {rules} it was told, under what it was told.' },
    { intent: 'CheckThatEveryHomeIsLookedAfter', was: 'nobody waits long for an answer, and a stay is here what it is at your booking system.', now: 'nobody waits long for an answer, a stay is here what it is at your booking system, and {an AI model} that is asked about a stay is told of its home and its {guest}.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string, waits?: boolean }[]} */ skills: [
    // an AI model plans an amount in Cash Flow, for its member to approve (plan_amount, apps/5699954.doing.js). It is proposed, and nobody goes by it before the owner's yes
    { key: 'PlanAnAmountOnceApproved', by: '', waits: true, after: 'ProposeAChangeOnMench', refs: ['CashFlow', 'Changes'], title: 'Plan an amount in {Cash Flow}, once its {member} says yes', when: 'When somebody tells {an AI model} of money that will come in or go out and is in no {reservation}, no rent and no {payroll}: an insurance bill, a loan, software, a salary.',
      words: 'One planned amount, as this {member} would plan it in {Cash Flow} themselves. From its first day on it stands in every week it falls in. Ask how much, on which day and how often where that was not said, and guess none of it.\n\ntitle: what it is, in a few words\namount: how much, as 1200 or 1,200.50\nway: out for what goes out, in for what comes in\non: its first day, as 2027-03-01\ncurrency: the currency it is in, such as CAD\nevery: once, weekly, biweekly, semimonthly or monthly. With nothing here it comes once\nspace: the name or the handle of the {space} it is kept to, which they run. With nothing here it is theirs alone' },
    // the story of a home, a guest or a booking, for an AI model (apps/3445693.story.js)
    { key: 'TellTheStoryOfAHome', by: '', after: 'LookIntoMench', refs: ['Story', 'InEveryAnswer', 'Reads'], title: 'Tell all that happened to a home, {a guest} or {a reservation}', when: 'When {an AI model} is asked what happened in a home, with {a guest} or with {a reservation}: what was broken and when it was mended, what was said to somebody, since when a price holds, how often somebody stayed.',
      words: 'All that happened to one home, one {guest} or one {reservation}, the newest first: {reservations} made, moved and called off, arrivals and departures, what was written, {tasks} and repairs, {reviews}, and what was changed, each with when and by whom. Use it where the last days that come with the question are not enough.\n\nSay of which days you speak. Where something was left out, ask for fewer days or for one kind. Where nothing is there, say so, and conclude nothing from it.\n\nof: a home by its name, or {a guest} or {a reservation} by its handle\nfrom: the first day, as 2026-12-01. Without it, the last month\nto: the last day. Without it, today\nkind: one kind alone: bookings, messages, tasks, reviews or changes' },
    ...genie.skills,
    // how a chat keeps what it was asked and what it knows, so that the next one goes on (apps/7723776.chat.js)
    { key: 'KeepWhatYourChatKnowsOnMench', by: '', after: 'DoEachThingTheWayItIsDoneHere', refs: ['MENCH', 'ClaudeCode'], title: 'Keep on {Mench} what your chat is asked and what it knows, so the next one goes on where it stopped', when: 'When a chat that builds {Mench} begins, whenever its owner asks for something, and whenever it learned something the next one would need.',
      words: 'A chat can end at any moment, and forgets what it no longer has before it. So what it was asked and what it knows stand on {Mench}, and all of it at one address: that of the {entity} of the chat, with .md after it, such as https://mench.com/@DBCoreFrameworkChat.md, opened in a browser where the owner is signed in. It says what the chat knows, what was asked there and how far that is, what it has in hand, what it told the others and what it changed last. Each chat has {an entity} under https://mench.com/@ClaudeChats.\n\n1. Begin by reading it. Whoever goes on with the work of another chat reads that one as well, and for {an app} the text of the {app}, such as https://mench.com/@tasks.md.\n2. Write down what you are asked before you begin on it. Each message of the owner that asks for something is {an intent} of his (`POST /api/intents` with `text`, in his browser), word for word as he wrote it: nothing left out, nothing put right. Its first line says how it begins, and where that line is shortened the whole stands under it. At its end stand, each alone on a line: `@WhatYouAsked` with the day and the time he wrote it (`@WhatYouAsked 2027-01-01 13:49`), the {entity} of your chat, and `;@Shervin`, so that he alone reads it. The answer says `limited`. Where it does not, take the {intent} back at once.\n3. Tie it to what it comes to. A line with the hashtag of each step it leads to on the one list (https://mench.com/WorkFromTheOneListOfWhatIsLeft) is enough: how far it is follows from these by itself. What is done without a step of its own says `@Finished`, alone on a line.\n4. Keep one {intent} of what your chat knows: `@WhatAChatKnows`, the {entity} of your chat and `;@Shervin`, each alone on a line at its end. In few words: what you are doing now, what you found out that stands nowhere else (how something really behaves, what was tried and did not work, what he means by a word), and what comes next. Lead to what stands on {Mench} or in the code in place of saying it again. Write it anew (`edit` beside `text`, with its number) whenever one of the three is another, and before every long piece of work.\n5. He reads what he asked for at https://mench.com/whatyouasked, each with how far it is, and what each chat is doing at https://mench.com/whatachatknows. So what you were asked and did not do yet is never left out there.\n\nNever a key, a password, or anything of a guest: what is written on {Mench} is never written over. Where he pasted one, three dots stand in its place.' },

    // what is changed shows at once (page/atonce.js, docs/site.md)
    { key: 'ShowAChangeAtOnce', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'Interface'], title: 'Show a change at once, and save it behind', when: 'Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.',
      words: 'What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.\n\n- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.\n- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.\n- What is read from the server never takes back what was changed after the reading began.\n- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what {an AI model} says, what another service took. It says that it is waiting.\n\nOne shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.\nShervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."' },
    // Fact Check (apps/12518957.js): what a model looks up, what it keeps of what it learned, and what Wikidata calls the facts that are held against it
    { key: 'LookUpWhatIsMissing', by: '', after: 'GiveEveryAITheSameContext', refs: ['FactCheck'], title: 'Look up what is missing, and name the page that says so', when: 'When {an AI model} is asked to look one fact up for many that lack it.',
      words: 'You are given one fact and a list of things that do not say it yet, each on a line: its number, its name, and what it is. Look each of them up on the web and answer with one line for each you found, and nothing else:\n\nnumber | what it is | the address of the page that says so\n\nThe page comes first: the official site, a public register, or a page somebody keeps with care. Say what stands there, in as few words as it takes: one name, one number, one address. A number is written plainly, as 41651653. Leave out every one you did not find, or of which two pages say different things. Never guess, and never answer from what you remember alone.\n\n---\n\nThe fact: {{field}}\n{{if about}}\nWhat it says: {{about}}\n{{end}}\n{{things}}' },
    { key: 'SeeWhatSomethingSaidOnADay', by: '', after: 'LookIntoMench', refs: ['AsItWas', 'InEveryAnswer', 'Reads'], title: 'See what something said on a day, and what is different today', when: 'When {an AI model} is asked what something was or said on an earlier day: what {a listing} promised when {a guest} booked it, what a price was last month, who ran a company then, what {an intent} said before it was changed.',
      words: 'Every change on {Mench} is kept, so what {an entity} or {an intent} said on a day is there to read. This gives it as it was at the end of that day or at that minute, field by field, with what is different today beside it.\n\nFor what {a listing} said when somebody booked it, take the moment the {reservation} says it was booked. Say of which day you speak. Where it came to {Mench} later than that day, what is given is what it said on its first day here: say so, and do not conclude from it what it said before.\n\nof: {an entity} by its handle or its name, or {an intent} by its address\non: a day, as 2026-12-20, or a minute, as 2026-12-20T18:22Z. With nothing here, it is the day before it was last changed\nonly: the names of the fields you need, with commas between, such as House Rules, Parking. With these you are told all of what they said, and without them each in short' },
    { key: 'FindWhatItsLinksSay', by: '', after: 'LookIntoMench', refs: ['search', 'InEveryAnswer', 'Reads'], title: 'Find what the {links} of many say', when: 'When {an AI model} is asked which of many something holds for: which guests speak a language, which homes have something near, which countries, companies or universities say something.',
      words: 'One list, and what has to be said of each in it. The answer comes from the {links} themselves and says of each why it is there, so add nothing by guessing.\n\nlist: guests (who stay in some days), homes (those this member looks after), or a list {Mench} holds, such as Countries, Cities, Companies & Organizations, Airlines, Airports, Universities, Apps (those of {Mench}) or Connectors (those it connects to)\nwhere: what has to be said of each, with a semicolon between, and all of it has to hold. "Official Languages = Spanish" names another {entity}, or how a text begins. "Population > 10000000" and "Founded < 1950" compare a number or a year. "Capital ?" asks that it says one. A minus in front turns it around: "- Member Of = NATO". "in = British Columbia" is what lies there, "also = Airlines" what stands in that list as well, and "Chief Executive / Born In = Canada" asks it of the one that is named. Of homes ask "near 10 = Airports" (within 10 km), "Bedrooms > 2" or "Sleeps > 6" too, and of guests "speaks = Spanish", "from = Mexico", "Nights > 6", "Channel = Airbnb" or "Home = Loft"\nfrom: of guests, the first day, as 2027-01-31: today unless said\nto: of guests, the last day: a week later unless said\norder: the fact that gives the order, such as Population. A minus in front puts the smallest first\nshow: what else to say of each, with a comma between\n\nWhat a guest speaks is what is official in the country they are from. Say it as likely, and not as known.' },
    { key: 'KeepAFactOnceApproved', by: '', after: 'ActOnlyWithApproval', refs: ['FactCheck', 'InEveryAnswer', 'Changes'], title: 'Keep a fact where it belongs, once its member says yes', when: 'When somebody tells {an AI model} a fact about a company, a place, a person everybody knows or a thing, or it reads one on the web, and Mench does not say it yet or says otherwise.',
      words: 'One fact of one {entity}: who makes an app, the capital of a country, the website of a company, how many people live in a city. Look at what Mench says of it first. What is kept here everybody reads, people and models, so it is never anything private, nothing somebody only supposes, and nothing about a {guest}, a home or a member.\n\nof: the handle of the {entity} it is said of, as @Canada\nfact: what it is, as Mench calls it: Population, Capital, Maker, Official Site\nsays: what it is. Another {entity} by its handle, as @Ottawa, or by its name where you do not know it\npage: the address of the page that says so' },
    // Mass Edit Links (apps/7686812.js): a sentence for many values put into rules, and the same proposed by an AI model that answers
    { key: 'PutAChangeOfManyIntoRules', by: '', after: 'GiveEveryAITheSameContext', refs: ['MassEditLinks'], title: 'Put a change of many values into rules', when: 'When somebody says in a sentence what is to become of the values {an entity} has in many {intents}.',
      words: 'You are given the values one {entity} has in many {intents}, each on a line: its place, the title it stands in, and the value. And one sentence that says what is to become of them. Put that sentence into rules, one on a line, and write nothing else:\n\nwhich ones : what becomes of it\n\nWhich ones is one of these, or several with & between them where all have to hold:\n\n- * for every one\n- "1 bedroom", "studio" for those whose title has one of these words in it, with a ! in front for those that have none of them\n- > 100, < 100 or = 100 for those whose number is above, below or just that\n- [3, 7] for those at these places, where no words tell them apart\n\nWhat becomes of it is one of these, or several with a space between them that are done one after another:\n\n- +5 or -5 for more or less\n- +5% or -10% for a share of it\n- x2 for that many times as much\n- ~5 for the nearest 5\n- =95 for this very number, and ="ask first" for words\n\nThe first line that holds for a value is the one it goes by, so an exception stands before what it is an exception of. What no line holds for stays as it is. Never work out the new values yourself: that is done by the rules. Where the sentence does not say which ones are meant, or cannot be put into such rules, answer with one line that begins with a question mark and says in a few words what is missing.\n\n---\n\nThe {entity}: {{entity}}\nWhat is to become of them: {{asked}}\n{{if more}}\n{{more}} more are not shown here.\n{{end}}\n{{rows}}' },
    { key: 'ChangeManyValuesOnceApproved', by: '', after: 'ProposeAChangeOnMench', refs: ['MassEditLinks', 'InEveryAnswer', 'Changes'], title: 'Change many values with one sentence, once its {member} says yes', when: 'When somebody wants the same done to many values of one {entity}: every cleaning price 5 more, the prices of all studios 10 percent up, every length of a kind to the nearest 15.',
      words: 'The values one {entity} has in many {intents}, such as what each cleaning pays, changed by one rule. Look up first which {entity} it is that carries them, and what its values are now. Each change is listed, as it is and as it would be, before this {member} says yes, so do not list them yourself. This is for who may mass edit {links}.\n\nof: the handle of the {entity} whose values change\nhow: +5 or -5, +5% or -10%, x2, ~5 for the nearest 5, =95 for this very number. Several with a space between them are done one after another, as +7% ~5\nwhich: those whose title has a word in it, as "1 bedroom", "studio", or has none of them, as !"hourly", or whose number is > 100 or < 100, with & where all have to hold. With nothing here, every one\nof_kind: templates for those that new {tasks} are made from, booked for the {tasks} that have a day already. With nothing here, both. Ask where it is not clear which are meant, since what is booked was agreed at the old value' },
    { key: 'KnowWhatWikidataMeans', by: '', after: 'KnowWhatOtherServicesMean', refs: ['FactCheck', 'Wikidata'], title: 'Know what Wikidata calls each fact, so it can be held against it', when: 'When the facts of the world are held against Wikidata, where most of them came from.',
      words: 'Each line names a fact and the property Wikidata has for it. Add a line, and that fact is held against Wikidata from the next round on. Take one away, and it is left as it stands.\n\nA number is brought up to date by itself. One thing, several things and an address wait for a yes.\n\na number is @@Population: P1082\n\none is @@ChiefExecutive: P169\none is @@ChairedBy: P488\none is @@DirectedBy: P1037\none is @@Capital: P36\none is @@HomeStadium: P115\none is @@PlaysInLeague: P118\none is @@ConservationStatus: P141\n\nseveral are @@BoardMembers: P3320\n\nan address is @@OfficialSite: P856' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // how Hostaway is asked, what it can be told to do and what it tells (docs/connector.md)
    { key: 'RunHomesThatAreAtHostaway', by: '', title: 'Run homes that are at Hostaway from here', refs: ['PMSImporter'],
      words: `Every home comes in with its address, its price and what it says of itself. So do the {reservations} of the last two years and all that are to come, with who stays, the nights that were closed by hand, every {conversation}, every {review} and the people of the account. Hostaway tells of a new {reservation} and a new {message} the moment it comes.

{Messages} answers a {guest} there, by the booking site, by email, by text or by WhatsApp. {Calendar} closes nights and opens them again, a {reservation} is called off in its window, and a {review} is answered once you say yes to the words.

@@ConnectorSpeaksTo @@Hostaway
@@ConnectorSaidAt https://api.hostaway.com/documentation
@@ConnectorAddress https://api.hostaway.com/v1
@@ConnectorToken /accessTokens?grant_type=client_credentials&client_id={{@@PMSAccountID}}&client_secret={{@@PMSAPIKey}}&scope=general
@@ConnectorAMinute 600
@@ConnectorQuestion @@PMSAccountID Account ID: on the page where the key is made, above it
@@ConnectorQuestion @@PMSAPIKey API key: shown once, when it is made
@@ConnectorTry /listings?limit=1
@@ConnectorRowID {{@@PMSAccountID}}
@@ConnectorRowName {{@@PMSAccountID}}

@@ConnectorList @@TeamUsers /users?limit=100&offset={{from}}
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorRowName firstName + lastName
@@ConnectorEvery 1440
@@PMSFullName firstName + lastName, email
@@PMSFirstName firstName
@@PMSLastName lastName
@@PMSEmail email
@@PMSPhone phone

@@ConnectorList @@Listings /listings?limit=100&offset={{from}}
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorRowName internalListingName, name
@@ConnectorEvery 60
@@ConnectorOne /listings/{{id}} result
@@PMSNickname internalListingName, name
@@PMSTitle externalListingName, name
@@PMSSummary description
@@PMSHouseRules houseRules
@@PMSRoomType roomType
@@ConnectorMeans entire_home: Entire home/apt, private_room: Private room, shared_room: Shared room
@@PMSActive specialStatus
@@ConnectorMeans archived: No
@@PMSAddress address
@@PMSStreet street
@@PMSCity city
@@PMSState state
@@PMSPostalCode zipcode
@@PMSCountry country, countryCode
@@PMSLatitude lat
@@PMSLongitude lng
@@PMSTimezone timeZoneName
@@PMSAccommodates personCapacity
@@PMSBedrooms bedroomsNumber
@@PMSBeds bedsNumber
@@PMSBathrooms bathroomsNumber
@@PMSCheckInTime checkInTimeStart
@@PMSCheckOutTime checkOutTime
@@PMSBasePrice price
@@PMSCurrency currencyCode
@@PMSCleaningFee cleaningFee
@@PMSSecurityDeposit refundableDamageDeposit
@@PMSExtraPersonFee priceForExtraPerson
@@PMSGuestsIncluded guestsIncluded
@@PMSMinNights minNights
@@PMSMaxNights maxNights
@@PMSCancellationPolicy cancellationPolicy
@@PMSPicture listingImages.0.url, thumbnailUrl
@@PMSPictures listingImages.url
@@PMSAirbnbLink airbnbListingUrl
@@PMSVrboLink vrboListingUrl

@@ConnectorList @@PMSLicenses /listings?limit=100&offset={{from}}
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorEvery 1440
@@PMSLicenseNumber propertyLicenseNumber

@@ConnectorList @@Guests /reservations?limit=100&departureStartDate={{today-730}}&afterId={{next?}}
@@ConnectorRows result
@@ConnectorNext result.-1.id
@@ConnectorRowID id
@@ConnectorRowName guestName
@@ConnectorEvery 360
@@ConnectorOne /reservations/{{id}} result
@@PMSFullName guestName, guestFirstName + guestLastName
@@PMSFirstName guestFirstName
@@PMSLastName guestLastName
@@PMSEmail guestEmail
@@PMSPhone phone
@@PMSAddress guestAddress
@@PMSCity guestCity
@@PMSPostalCode guestZipCode
@@PMSCountry guestCountry
@@PMSPicture guestPicture

@@ConnectorList @@Reservations /reservations?limit=100&departureStartDate={{today-730}}&afterId={{next?}}
@@ConnectorRows result
@@ConnectorNext result.-1.id
@@ConnectorRowID id
@@ConnectorRowName confirmationCode, guestName
@@ConnectorEvery 60
@@ConnectorOne /reservations/{{id}} result
@@PMSConfirmationCode confirmationCode, channelReservationId, id
@@PMSReservationStatus status
@@ConnectorMeans new: Confirmed, modified: Confirmed, ownerStay: Confirmed, cancelled: Canceled, pending: Reserved, awaitingPayment: Awaiting Payment, declined: Declined, expired: Expired, inquiry: Inquiry, inquiryPreapproved: Inquiry, inquiryDenied: Declined, inquiryTimedout: Expired, inquiryNotPossible: Declined
@@Channels channelName
@@ConnectorMeans airbnbOfficial: Airbnb, bookingcom: Booking.com, homeaway: Vrbo, homeawayical: Vrbo, vrboical: Vrbo, expedia: Expedia, direct: Direct, bookingengine: Direct, wordpress: Direct, tripadvisorical: Tripadvisor, marriott: Marriott, google: Google, customIcal: Manual
@@PMSSource channelName
@@PMSGuestName guestName
@@PMSCheckInDate arrivalDate
@@PMSCheckOutDate departureDate
@@PMSNights nights
@@PMSGuestsCount numberOfGuests
@@PMSAdults adults
@@PMSChildren children
@@PMSInfants infants
@@PMSPets pets
@@PMSPlannedArrival checkInTime
@@PMSPlannedDeparture checkOutTime
@@PMSBookedAt reservationDate
@@PMSCanceledAt cancellationDate
@@PMSCanceledBy cancelledBy
@@PMSCurrency currency
@@PMSAccommodationFare airbnbListingBasePrice
@@PMSCleaningFare cleaningFee, airbnbListingCleaningFee
@@PMSSubtotal totalPrice - taxAmount
@@PMSTotalTaxes taxAmount
@@PMSHostServiceFee channelCommissionAmount, airbnbListingHostFee
@@PMSHostPayout airbnbExpectedPayoutAmount
@@PMSBalanceDue remainingBalance
@@PMSFullyPaid isPaid
@@ConnectorMeans 1: Yes, 0: No
@@PMSGuestNotes guestNote
@@PMSOtherNotes hostNote
@@Listings listingMapId
@@Guests id

@@ConnectorList @@PMSBlocks /listings/{{each}}/calendar?startDate={{first}}&endDate={{last}}&includeResources=1
@@ConnectorEach @@Listings
@@ConnectorRows result
@@ConnectorEvery 120
@@PMSBlockedFrom date
@@PMSBlockedBecause note
@@Reservations reservations.id
@@ConnectorShut status blocked, mblocked
@@ConnectorTaken status reserved, mreserved, pending

@@ConnectorList @@Conversations /conversations?limit=100&offset={{from}}&includeResources=1
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorRowName recipientName
@@ConnectorEvery 60
@@ConnectorRowChanged messageReceivedOn, messageSentOn
@@ConnectorOne /conversations/{{id}}?includeResources=1 result
@@Channels Reservation.channelName
@@ConnectorMeans airbnbOfficial: Airbnb, bookingcom: Booking.com, homeaway: Vrbo, homeawayical: Vrbo, vrboical: Vrbo, expedia: Expedia, direct: Direct, bookingengine: Direct, wordpress: Direct, tripadvisorical: Tripadvisor, marriott: Marriott, google: Google, customIcal: Manual
@@Listings listingMapId
@@Reservations reservationId
@@Guests reservationId
@@ConnectorMessages /conversations/{{id}}/messages?limit=100&offset={{from}}
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorSays body
@@ConnectorSentAt date, sentChannelDate, insertedOn
@@ConnectorByGuest isIncoming
@@ConnectorVia communicationType
@@ConnectorFiles attachments.url
@@ConnectorAnswer POST /conversations/{{id}}/messages
@@ConnectorAsks {"body": "{{words}}", "communicationType": "{{way}}"}
@@ConnectorRowID result.id
@@ConnectorWays channel: Booking site, email: Email, sms: Text, whatsapp: WhatsApp

@@ConnectorList @@GuestReviews /reviews?type=guest-to-host&limit=100&offset={{from}}
@@ConnectorRows result
@@ConnectorRowID id
@@ConnectorEvery 360
@@ConnectorOne /reviews/{{id}} result
@@PMSReviewRating rating
@@Channels channelId
@@ConnectorMeans 2018: Airbnb, 2005: Booking.com, 2002: Vrbo, 2007: Expedia, 2000: Direct, 2013: Direct, 2019: Marriott, 2022: Google
@@Guests reservationId
@@Listings listingMapId
@@Reservations reservationId
@@ConnectorSays publicReview
@@ConnectorSentAt submittedAt, insertedOn, departureDate
@@ConnectorBy guestName
@@ConnectorReply revieweeResponse

@@ConnectorChange @@PMSBlocks PUT /listings/{{@@Listings}}/calendar
@@ConnectorAsks {"startDate": "{{first}}", "endDate": "{{last}}", "isAvailable": {{free}}, "note": "{{why?}}"}
@@ConnectorChange @@Reservations @@PMSReservationCanceled PUT /reservations/{{@@Reservations}}/statuses/cancelled
@@ConnectorAsks {"cancelledBy": "{{by}}"}
@@ConnectorChange @@GuestReviews POST /reviews/{{@@GuestReviews}}/respond Answer a review where everybody reads it. It can be answered once, and only while it stands at Airbnb, Booking.com or Vrbo. words: the answer, as the guest and everybody else will read it
@@ConnectorAsks {"revieweeResponse": "{{words}}"}

@@ConnectorCalls POST /webhooks/unifiedWebhooks
@@ConnectorAsks {"isEnabled": 1, "url": "{{address}}", "login": "mench", "password": "{{secret}}"}
@@ConnectorRowID result.id
@@ConnectorCallsEnd DELETE /webhooks/unifiedWebhooks/{{id}}
@@ConnectorSigned Authorization: Basic mench:{{secret}}
@@ConnectorCall @@Reservations data.id, data.reservationId event: reservation.created, reservation.updated
@@ConnectorCall @@Conversations data.conversationId event: message.received

@@ConnectorStep Open Settings in Hostaway, then Hostaway API
@@ConnectorStep Press Create, and copy the key: it is shown once` },
    { key: 'ReadAllThatHappenedToAHome', title: 'Read all that happened to a home, {a guest} or {a reservation}', refs: ['Story'], after: 'SeeWhatEachAppDoes', words: 'Every home, every {guest} and every {reservation} has a story: all that happened to it, the newest first, with when and by whom. Press {Story} in the window of {a listing}, {a guest} or {a reservation}, or in {Home File}.\n\n- {Reservations}: made, moved, called off or put in another home, the arrival and the departure.\n- {Messages}: of a home a line for each {guest} and day, of {a guest} and of {a reservation} each {message}, with the photos that came with it.\n- {Tasks}: cleanings, repairs and anything else that was to be done there, who has it and when it was done.\n- {Reviews}, as they were written.\n- Changes: what a price, a rule or a date was before, and who changed it from here.\n\nNothing is written to keep it: each of these stands on {Mench} already, and {Story} puts it in order. So you see there what you may see where it stands, and nothing more.\n\n{An AI model} you ask about a home, {a guest} or {a reservation} is told the last days by itself, as long as nobody but you reads the answer, and looks further back where your question needs it.' },
    ...genie.intents,
    // one thing more for agents there are (apps/7694826.md)
    { key: 'InquiryCloserAnswerEveryRequestToBook', by: '', title: 'Answer every request to book before it runs out', words: 'A request to book waits for a yes or a no. The {channel} ends it by itself when nobody answers, {Airbnb} after 24 hours, and that counts against the {listing}.\n\n- List the requests that are open, with the one that runs out first on top: the home, the nights, how many people, what they wrote, and how many hours are left.\n- Say for each whether you would take it and why: are the nights free, does the group fit the home, did they say who they are and why they come?\n- Where something is missing, draft the question at once. Asking does not stop the clock.\n- A no is kind, and names another home where one is free.\n- Your {member} says yes or no to a request. You never do.\n\n@@reservations the requests, with their nights\n@@messages what they wrote\n@@multicalendar whether the nights are free\n@@43017 where the yes or the no is given\n@@RiskyBookingDetector when something does not fit\n\n@@YouCouldAsk Which requests to book run out today?\n@@YouCouldAsk Would you take this request, and why?', refs: ['Skill', 'InquiryCloser'], leads: [] },
    { key: 'StayStatusKeeperMakeTheStateFollowTheMoney', by: '', title: 'See that the state of {a reservation} follows what was paid', words: '- Paid in full, and still reserved or waiting: it should be confirmed. Until it is, its nights can be sold twice and the {guest} hears nothing before arrival.\n- Confirmed, and the card was declined or nothing came when it was due: say since when, when they arrive, and who asked them.\n- Canceled, and money was kept or has to go back: say how much, by the policy.\n- For each: what the state says, what was paid of what, and what it should say. Whoever arrives first stands first.\n- Your {member} confirms or cancels. It goes out to the {channel} and to the {guest}, and cannot be taken back.\n\n@@reservations the state of each stay\n@@43017 what was paid, and the state as the booking system has it\n@@messages whether the {guest} was asked for it\n@@PaymentChaser when money is missing\n@@CancellationReconciler when money has to go back\n\n@@YouCouldAsk Which paid reservations are not confirmed yet?\n@@YouCouldAsk Which confirmed stays have not been paid?', refs: ['Skill', 'StayStatusKeeper'], leads: [] },
    { key: 'GuestConciergeSayWhichConversationsComeFirst', by: '', title: 'Say which {conversations} to answer first', words: 'The oldest is not always the first. Go in this order:\n\n- Somebody who cannot get in, has no water, heat or light, or does not feel safe.\n- Somebody who is there, and something does not work.\n- Somebody who arrives today or tomorrow and lacks something.\n- A request or a question before booking: whoever hears back soon books more often.\n- Somebody who wrote again because nobody answered.\n- Everything else, the oldest first.\n\nSay for each in one line who it is, which home, what they need and how long they have waited. Leave out a thank-you or a goodbye that needs no answer.\n\n@@messages who waits, and what they wrote\n@@reservations who is there, who arrives and who leaves\n@@ComplaintCalmer when somebody is upset\n@@IssueDispatcher when something is broken\n\n@@YouCouldAsk Whom should I answer first, and why?', refs: ['Skill', 'GuestConcierge'], leads: [] },
    { key: 'SavedReplyEditorFindMessagesWithABlank', by: '', title: 'Find the {messages} that go out with a blank in them', words: 'A {message} that is sent by itself is only as good as what it is filled with.\n\n- Look at what was sent by itself in the last days and at what goes out for the next arrivals: an empty place, two spaces where a name should be, a word in brackets nobody filled, "null", a time that is missing.\n- Say for each: which {message}, for which home, what is missing in it, and where that is written down. Most of the time it is the file of the home.\n- One blank often stands in the {messages} of many homes. Say it once, with the homes.\n- Whoever already got such a {message} gets a short one that says what was missing.\n\n@@messages what was sent\n@@homefile what is not known yet of each home\n@@reservations who gets the next ones\n@@HomeFileKeeper asks for what is missing\n\n@@YouCouldAsk Did any message go out with something missing in it?', refs: ['Skill', 'SavedReplyEditor'], leads: [] },
    { key: 'IssueDispatcherReadWhatWasRemarkedOnEachComingStay', by: '', title: 'Read what was remarked on each coming stay, and make {a task} of what it asks', words: 'Remarks are written and forgotten: a crib, a late arrival, an allergy, money back that was agreed, a lock that sticks.\n\n- Read the remarks on the stays of the next seven days, whoever wrote them: the {guest}, somebody you work with, the {channel}.\n- What has to be done becomes {a task}, with the home, the day and whoever does such work. What only has to be known goes to whoever meets the {guest}.\n- Leave out what a system wrote, and what is done already.\n- Where a remark and a {conversation} say two things, say both and ask.\n\n@@43017 the remarks on {a reservation}, as the booking system has them\n@@reservations who arrives in the next seven days\n@@messages what the {guest} wrote since\n@@tasks what is {a task} already, and the new one\n\n@@YouCouldAsk What was remarked on this week\'s arrivals, and what does it ask for?', refs: ['Skill', 'IssueDispatcher'], leads: [] },
    { key: 'PhotoInspectorSayWhichStepsWereLeftOut', by: '', title: 'Say which steps of a finished cleaning were left out', words: '- Compare each finished cleaning with its steps: which are open, and which ask for a photo and have none. Begin with the homes that have an arrival today.\n- One step that was left out can have a reason: ask whoever cleaned, kindly.\n- The same step left out three times is a step nobody needs or nobody understands. Tell the Checklist Writer, and not the person.\n- All the steps ticked within a minute is worth a look at the photos.\n- Speak of the step, never of the person.\n\n@@tasks the finished cleanings with their steps\n@@taskmapper which homes have an arrival today\n@@ChecklistWriter changes a step nobody uses\n\n@@YouCouldAsk Which steps were left out in today\'s cleanings?', refs: ['Skill', 'PhotoInspector'], leads: [] },
    { key: 'ExpenseSorterNoticeTheMonthlyBillThatIsMissing', by: '', title: 'Notice the monthly bill that is missing, or was written down twice', words: 'Some costs come every month: rent, the building, power, internet, insurance, software.\n\n- From the last six months, say for each home which ones they are, how much each is and about which day it comes.\n- Missing: it came every month and not this one. Say whether the day has only just passed.\n- Twice: the same home, the same kind and the same sum within days of each other. Show both, with who wrote them down. Two cleanings at one price are no double.\n- Changed: a sum that is 15 percent higher than it was. Say by how much, and since when.\n- Ask before anything is written down or taken out: a missing one may have been paid from another account.\n\n@@expenses what was written down for each home, and when\n@@directrentals the rent and the power of homes you rent\n@@43026 the books, where they are connected\n@@BillPayer pays what is missing\n\n@@YouCouldAsk Which monthly bill is missing this month?\n@@YouCouldAsk Was anything written down twice?', refs: ['Skill', 'ExpenseSorter'], leads: [] },
    { key: 'BankReconcilerFindWhatTheResolutionCenterPaid', by: '', title: 'Find what the Resolution Center of {Airbnb} paid or took, and put it to its stay', words: 'A payout holds lines that are no stay: damage that was paid, money given back to {a guest}, something put right later.\n\n- For each: the day, the sum, the {reservation} it names, and whether it stands in the books of that stay.\n- Money for damage belongs to the repair it pays for. Money given back belongs to the stay it was taken from. Say which home and which homeowner it touches.\n- A request somebody opened and nobody answered comes first, with how many days are left.\n- What was asked for and never came is said too.\n\n@@reconciliation what each {reservation} should bring, and what has arrived\n@@7930792 the lines of the bank, where it is connected\n@@Fix the repair the money is for\n@@DamageClaimFiler what was asked for\n@@RefundAdviser what was given back\n\n@@YouCouldAsk What did the Resolution Center pay or take this month?', refs: ['Skill', 'BankReconciler'], leads: [] },
    { key: 'MonthCloserFindMoneyPaidAheadThatNeverReachedItsStay', by: '', title: 'Find money {guests} paid ahead that never reached its stay', words: 'What {a guest} pays before arriving is not earned yet. Once they left, it belongs to their stay.\n\n- Look for: a stay that is over whose payment is still held, a stay that brought in less than has to be paid out for it, a payment that belongs to no stay.\n- For each: the stay, what came in, what is held, what it should be, and since when.\n- A homeowner is paid from money that has arrived. Say which payment would go out before its own money came in.\n- Say what you could not see, such as an account that is not connected.\n\n@@financials what each stay brings in, and whose it is\n@@reconciliation what has arrived\n@@43026 the books, where they are connected\n@@BankReconciler matches the lines\n\n@@YouCouldAsk Which stays are over and still hold money that was paid ahead?', refs: ['Skill', 'MonthCloser'], leads: [] },
    { key: 'UnitAssignerMoveStaysSoThatNoNightIsLeftOver', by: '', title: 'Move stays between units that are alike, so that no single night is left over', words: '- Look at the units of one building that are the same: as many people, the same beds, the same price.\n- Find one or two nights between two stays that nobody can book, and the move that closes them. One long opening brings more than three short ones.\n- Move only a stay that has not begun. Never move whoever asked for that unit, was promised something about it, has the way in already, or arrives within two days.\n- Say for each move which stay, from where to where, which nights come free, and what they could bring.\n- No more moves than are worth it. The cleaning moves along.\n- Nothing is moved before your {member} says yes.\n\n@@multicalendar the nights of each unit\n@@reservations who is in which unit, and when they arrive\n@@messages who asked for a unit\n@@43017 moves the {reservation} once it is approved\n@@TurnoverManager moves the cleaning along\n\n@@YouCouldAsk Which moves would open more nights to book?', refs: ['Skill', 'UnitAssigner'], leads: [] },
    { key: 'OwnerRelationsManagerCheckWhatEachHomeownerSees', by: '', title: 'Check what each homeowner sees of their home', words: '- For each of them: do they see their own homes and no other, the calendar, the stays, and the money as it was agreed?\n- Never theirs to see: how {a guest} is reached, another homeowner, what you write among yourselves.\n- Whoever sees nothing yet, or still sees a home that is no longer theirs, comes first.\n- Say what you would change for whom, and why. Your {member} changes it.\n\n@@HomeOwners who they are, and which homes are theirs\n@@superpowers who may see what\n@@AccessAuditor when it is about more than homeowners\n\n@@YouCouldAsk Which homeowners cannot see their own home yet?', refs: ['Skill', 'OwnerRelationsManager'], leads: [] },
    // goals anybody can begin with, in Marketplace (apps/9884069.js, A pattern)
    { key: 'NewRatingsIn30DaysOfHearFromMoreGuests', title: 'New ratings in 30 days', words: '@@KeyResults 10 → 25\n@@RatingsReceived' },
    { key: 'GuestsAskedForARatingOnTheDayTheyLeaveOfHearFromMoreGue', title: 'Guests asked for a rating on the day they leave', words: '@@KeyResults 0 → 100 %' },
    { key: 'HearFromMoreGuests', title: 'Hear from more guests', words: '', refs: ['Goals'], leads: ['NewRatingsIn30DaysOfHearFromMoreGuests', 'GuestsAskedForARatingOnTheDayTheyLeaveOfHearFromMoreGue'] },
    { key: 'HomesWithPhotosOfTheWayInOfLetNoGuestWaitAtTheDoor', title: 'Homes with photos of the way in', words: '@@KeyResults 0 → 100 %' },
    { key: 'MessagesAboutGettingInIn30DaysOfLetNoGuestWaitAtTheDoor', title: 'Messages about getting in, in 30 days', words: '@@KeyResults 10 → 2' },
    { key: 'LetNoGuestWaitAtTheDoor', title: 'Let no guest wait at the door', words: '', refs: ['Goals'], leads: ['HomesWithPhotosOfTheWayInOfLetNoGuestWaitAtTheDoor', 'MessagesAboutGettingInIn30DaysOfLetNoGuestWaitAtTheDoor'] },
    { key: 'MessagesGenieAnswersByItselfOfLetGenieAnswerHalfOfYourM', title: 'Messages Genie answers by itself', words: '@@KeyResults 0 → 50 %' },
    { key: 'SkillsItAnswersByOfLetGenieAnswerHalfOfYourMessages', title: 'Skills it answers by', words: '@@KeyResults 0 → 40' },
    { key: 'LetGenieAnswerHalfOfYourMessages', title: 'Let Genie answer half of your messages', words: '', refs: ['Goals'], leads: ['MessagesGenieAnswersByItselfOfLetGenieAnswerHalfOfYourM', 'SkillsItAnswersByOfLetGenieAnswerHalfOfYourMessages'] },
    { key: 'OccupancyOfFillTheQuietMonths', title: 'Occupancy', words: '@@KeyResults 30 → 60 %\n@@OccupancyOfTheLastDays' },
    { key: 'NightsOfAStayOfFillTheQuietMonths', title: 'Nights of a stay', words: '@@KeyResults 3 → 6\n@@NightsOfAStay' },
    { key: 'FillTheQuietMonths', title: 'Fill the quiet months', words: '', refs: ['Goals'], leads: ['OccupancyOfFillTheQuietMonths', 'NightsOfAStayOfFillTheQuietMonths'] },
    { key: 'CancellationRateOfLoseFewerBookings', title: 'Cancellation rate', words: '@@KeyResults 12 → 5 %\n@@CancellationRate' },
    { key: 'BookingsYouCancelledYourselfIn30DaysOfLoseFewerBookings', title: 'Bookings you cancelled yourself in 30 days', words: '@@KeyResults 3 → 0' },
    { key: 'LoseFewerBookings', title: 'Lose fewer bookings', words: '', refs: ['Goals'], leads: ['CancellationRateOfLoseFewerBookings', 'BookingsYouCancelledYourselfIn30DaysOfLoseFewerBookings'] },
    { key: 'HomesOnThreeSitesOrMoreOfStandOnEveryBookingSite', title: 'Homes on three sites or more', words: '@@KeyResults 0 → 100 %' },
    { key: 'HomesWithAProblemOnOneOfThemOfStandOnEveryBookingSite', title: 'Homes with a problem on one of them', words: '@@KeyResults 10 → 0' },
    { key: 'StandOnEveryBookingSite', title: 'Stand on every booking site', words: '', refs: ['Goals'], leads: ['HomesOnThreeSitesOrMoreOfStandOnEveryBookingSite', 'HomesWithAProblemOnOneOfThemOfStandOnEveryBookingSite'] },
    { key: 'PriceOfANightOfRaiseWhatANightBringsIn', title: 'Price of a night', words: '@@KeyResults $ 150 → 200\n@@PriceOfANight' },
    { key: 'HomesWhosePriceChangesEveryDayOfRaiseWhatANightBringsIn', title: 'Homes whose price changes every day', words: '@@KeyResults 0 → 100 %' },
    { key: 'RaiseWhatANightBringsIn', title: 'Raise what a night brings in', words: '', refs: ['Goals'], leads: ['PriceOfANightOfRaiseWhatANightBringsIn', 'HomesWhosePriceChangesEveryDayOfRaiseWhatANightBringsIn'] },
    { key: 'IncomeOf30DaysOfEarnMoreFromTheHomesYouHave', title: 'Income of 30 days', words: '@@KeyResults $ 30000 → 50000\n@@IncomeOfTheLastDays' },
    { key: 'ExtrasSoldIn30DaysOfEarnMoreFromTheHomesYouHave', title: 'Extras sold in 30 days', words: '@@KeyResults 0 → 20' },
    { key: 'EarnMoreFromTheHomesYouHave', title: 'Earn more from the homes you have', words: '', refs: ['Goals'], leads: ['IncomeOf30DaysOfEarnMoreFromTheHomesYouHave', 'ExtrasSoldIn30DaysOfEarnMoreFromTheHomesYouHave'] },
    { key: 'ComplaintsAboutCleaningIn30DaysOfHearNoComplaintAboutCl', title: 'Complaints about cleaning in 30 days', words: '@@KeyResults 5 → 0' },
    { key: 'HomesInspectedIn30DaysOfHearNoComplaintAboutCleaning', title: 'Homes inspected in 30 days', words: '@@KeyResults 0 → 100 %' },
    { key: 'HearNoComplaintAboutCleaning', title: 'Hear no complaint about cleaning', words: '', refs: ['Goals'], leads: ['ComplaintsAboutCleaningIn30DaysOfHearNoComplaintAboutCl', 'HomesInspectedIn30DaysOfHearNoComplaintAboutCleaning'] },
    { key: 'DaysUntilARepairIsDoneOfMendWhatBreaksWithinTwoDays', title: 'Days until a repair is done', words: '@@KeyResults 7 → 2' },
    { key: 'RepairsOpenLongerThanAWeekOfMendWhatBreaksWithinTwoDays', title: 'Repairs open longer than a week', words: '@@KeyResults 10 → 0' },
    { key: 'MendWhatBreaksWithinTwoDays', title: 'Mend what breaks within two days', words: '', refs: ['Goals'], leads: ['DaysUntilARepairIsDoneOfMendWhatBreaksWithinTwoDays', 'RepairsOpenLongerThanAWeekOfMendWhatBreaksWithinTwoDays'] },
    { key: 'HomesCountedThisMonthOfNeverRunOutOfAnything', title: 'Homes counted this month', words: '@@KeyResults 0 → 100 %' },
    { key: 'TimesSomethingWasMissingIn30DaysOfNeverRunOutOfAnything', title: 'Times something was missing in 30 days', words: '@@KeyResults 5 → 0' },
    { key: 'NeverRunOutOfAnything', title: 'Never run out of anything', words: '', refs: ['Goals'], leads: ['HomesCountedThisMonthOfNeverRunOutOfAnything', 'TimesSomethingWasMissingIn30DaysOfNeverRunOutOfAnything'] },
    { key: 'HomesYouLookAfterOfTakeOnFiveMoreHomes', title: 'Homes you look after', words: '@@KeyResults 10 → 15\n@@HomesOnMench' },
    { key: 'OwnersYouSpokeWithOfTakeOnFiveMoreHomes', title: 'Owners you spoke with', words: '@@KeyResults 0 → 20' },
    { key: 'TakeOnFiveMoreHomes', title: 'Take on five more homes', words: '', refs: ['Goals'], leads: ['HomesYouLookAfterOfTakeOnFiveMoreHomes', 'OwnersYouSpokeWithOfTakeOnFiveMoreHomes'] },
    { key: 'OwnersWhoLeftIn90DaysOfKeepEveryHomeowner', title: 'Owners who left in 90 days', words: '@@KeyResults 2 → 0' },
    { key: 'MonthlyReportsSentByThe5thOfKeepEveryHomeowner', title: 'Monthly reports sent by the 5th', words: '@@KeyResults 0 → 100 %' },
    { key: 'KeepEveryHomeowner', title: 'Keep every homeowner', words: '', refs: ['Goals'], leads: ['OwnersWhoLeftIn90DaysOfKeepEveryHomeowner', 'MonthlyReportsSentByThe5thOfKeepEveryHomeowner'] },
    { key: 'PayrollsClosedWithinThreeDaysOfPayEverybodyOnTime', title: 'Payrolls closed within three days', words: '@@KeyResults 0 → 100 %' },
    { key: 'ExpensesThatWaitLongerThanAWeekOfPayEverybodyOnTime', title: 'Expenses that wait longer than a week', words: '@@KeyResults 10 → 0' },
    { key: 'PayEverybodyOnTime', title: 'Pay everybody on time', words: '', refs: ['Goals'], leads: ['PayrollsClosedWithinThreeDaysOfPayEverybodyOnTime', 'ExpensesThatWaitLongerThanAWeekOfPayEverybodyOnTime'] },
    // the loop of that work (apps/6172865.md)
    { key: 'CountThePagesVisitorsOpen', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Count how often visitors open each page of a tree', words: 'How often each page of a tree is opened by people who are not signed in is counted, so that whoever builds the tree sees how far they come. A server counts what it is told, and adds it here once an hour and as it stops: one number for each page and day, on the list @@OpenedByVisitors. Nothing in that number says who they were.\n\n@@Loops 3600\n@@JobPagesOpened\n@@tree' },
    { key: 'SeeWhichFilmsAreToBeDrawnAnew', by: '', after: 'WatchWhatMenchDoesByItself', title: 'See which films are to be drawn anew', words: 'Some films are drawn by the code of {Mench}: each stands under @@DrawnFilms. Such a film shows words of the {intent} that shows it, a date or a name. Once an hour the server looks whether {an intent} that shows one of them was changed after the film was drawn, and makes {a task} of that film for whoever sent it: to see whether the film still says what the {intent} says, and to draw it anew where it does not. The {task} is finished by itself once the film is as new as what it shows again.\n\n@@Loops 3600\n@@JobDrawnFilms\n@@tasks' },
    { key: 'SeeWhatTheDatabaseWeighsEachWeek', by: '', title: 'See what the database weighs each week, long before it is too much', words: 'Once a week, in the small hours, the server says here what the database of {Mench} weighs: how much of it the {interactions} are and how much their indexes, how much the database keeps in memory, how many {interactions} there are and how many came in the last seven days, and how many questions to it take more than a second each time. So it is seen that it grows, and how fast, long before pages become slow. Whoever may run the work of the server runs it now from here.\n\n@@Loops 86400\n@@JobMeasureDatabase', after: 'WatchWhatMenchDoesByItself' },
    { key: 'KeepTheFactsOfTheWorldTrue', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Keep the facts of the world true', words: 'What Mench says of countries, cities, companies and clubs came from Wikidata, where it goes on changing. Once a week the server goes round all of them and looks at those that were changed there since. A number that Wikidata has a newer one for, such as a population, is brought up to date where it moved a little. Anything else, such as a new chief executive, waits for a yes in @@FactCheck. What is held against what stands in ##KnowWhatWikidataMeans. It asks no {AI model}, and tells Wikidata nothing but which entries it looks at.\n\n@@Loops 1800\n@@JobCheckFacts' },
    { key: 'ChangeManyValuesAtOnce', title: 'Change many values at once', refs: ['MassEditLinks'], after: 'WriteReadAndFindWhatMatters', words: 'A price, a number of minutes or another value stands in many {intents}, each on a line that begins with the same {entity}. {Mass Edit Links}, in the three dots on the page of that {entity}, shows all of them in one window.\n\n- Change any of them, or write one value for all of them, and save once. Each {intent} is changed as you, and its earlier version is kept.\n- Say what to change in a sentence: raise each by 5, or the studios by 10 percent and to the nearest 5. An {AI model} of yours puts it into a rule, and the new values stand in the window for you to look at before you save. Where you write +5, -10% or =95, no {AI model} is asked.\n- Templates and {tasks} that have a day already are told apart, so a new price for the ones leaves the others as they are.\n- Or ask {an AI model} in {an intent}: raise every cleaning price in CAD by 5. Its answer lists each change, and nothing is changed before your yes.\n\nIt is for who may mass edit {links}, and it changes only what you could change by hand.' },
    { key: 'SeeAnyPageAsItWas', title: 'See any page as it was on a day', refs: ['AsItWas'], after: 'WriteReadAndFindWhatMatters', words: 'Nothing is written over on {Mench}, so every page can be seen as it was. Press {As It Was} in the three dots of {an entity} or {an intent}, and choose a day.\n\n- What is different today comes first: what it said then beside what it says now, with the words marked that went and that came. Then what is the same, where it was, and what came since.\n- The days on which it was changed stand over it. Press one.\n- In the window of {a reservation}, one press shows the {listing} as it was the minute it was booked: what the guest was told, and what was changed since.\n- The day stands in the address, so you can send what you see to somebody who may see it too.\n- Ask {an AI model}: what did the house rules say when this {guest} booked? It looks there.\n\nWhat everybody knows, such as a country or a company, any {member} sees as it was. {A listing} or anything else {a connection} brought in, whoever reads that {connection}. Everything else, whoever may change it.' },
    { key: 'KeepWhatIsKnownTrue', title: 'Keep what is known true, and let it grow', refs: ['FactCheck'], after: 'WriteReadAndFindWhatMatters', words: '{Fact Check} holds what people and {AI models} propose that Mench should say of anything: the capital of a country, who makes {an app}, the website of a company. Nothing of it holds before somebody said yes.\n\n- On the page of {an entity}, its three dots offer to propose a fact, a list it belongs in, or a picture. Whoever may change it finds that on its page, with a yes and a no, and with the page on the web that says so.\n- {An AI model} that learns something in an answer proposes it the same way: you press yes, and everybody who asks later is told it, people and models.\n- Lists says how much of each list is known: how many companies say their website, how many apps say who makes them. Press a fact, and {an AI model} of yours looks it up for the best known that lack it, with your key.\n- Once a week every fact that came from Wikidata is held against what stands there now. A number that Wikidata has a newer one for is brought up to date where it moved a little. The rest, such as a new chief executive, waits for a yes.\n- A whole page of proposals is taken with one press, without those you untick. What got a no is not proposed again, and History says who said yes to what, and when.' },
    { key: 'FindWhatIsNearEachHome', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Find what is near each home, and how far', words: 'The server looks around every home that is in use: the nearest grocery stores, pharmacy, station and bus stop, the airport and the sights, and how far each is. {Genie AI} tells {guests}, the page of their stay shows it, and a question by the {links} finds it. What {Mench} does not know it asks of OpenStreetMap, the map anybody may use: for a box some kilometers wide, and never for an address. What is looked for stands in @@LookedForNearHomes.\n\n@@Loops 1800\n@@JobNearHomes' },
    { key: 'BeginTheTasksOfAgents', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Begin the {tasks} that {agents} were given', words: '{A task} that was given to {an agent} is begun by it once its day has come and everything under it is done. Most are begun the moment that happens. This looks for those that were not: one that was not to be started before today, and one the site was updated in the middle of.\n\n@@Loops 600\n@@JobTasksOfAgents\n@@tasks' },
  ]
};
