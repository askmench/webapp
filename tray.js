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
     waits     what the code looks for and is not to be written yet: { its handle: what it waits for }. Test Cases does not miss it, and nobody else can take the handle (born.js, kept)
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity (@@6683 to one the code knows by its number, ids.js) and ##Name to an intent, one of this tray too; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view, an interface to whoever reads, is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // where the answers of a form go (apps/6016312.trees.js): what a form can be of, the app that takes it, and what each answer becomes
    { handle: 'GoesTo', name: 'Goes To', cover: 'far fa-arrow-right-to-bracket', under: [['Facts', 61]], bio: 'The {app} that something is sent to, such as the answers of {a form}.' },
    { handle: 'AnswersComeHere', name: 'Answers That Come Here', cover: 'far fa-inbox', under: [['GoesTo'], ['FromTheOtherEnd', 26]], bio: 'The {forms} whose answers go to {an app}.' },
    { handle: 'WhereAnswersGo', name: 'Where the Answers of {a Form} Go', cover: 'far fa-route', under: [['Forms']], bio: 'What {a form} of {an app} can be of, each with the {app} its answers go to. Under each stands what a question can add its answer to, and behind that the part of what is sent the answer becomes. So another tree is {a form} of that {app} once its questions say with +@ what they ask for, in whatever words and order. Place one more here with the same part behind it, and a question can add to that one too.' },
    { handle: 'AnswersOfTasks', name: 'A New {Task}', cover: 'far fa-list-check', under: [['WhereAnswersGo', 1]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'TaskTitle', name: 'Title of {a Task}', cover: 'far fa-pen-field', under: [['AnswersOfTasks', 1, 'title']], bio: 'What is to be done, in a few words.' },
    { handle: 'TaskDetails', name: 'More About {a Task}', cover: 'far fa-pen-field', under: [['AnswersOfTasks', 2, 'details']], bio: 'Whatever whoever does {a task} should know beside its title.' },
    { handle: 'AnswersOfTimeTracking', name: 'Time for {a Task}', cover: 'far fa-stopwatch', under: [['WhereAnswersGo', 2]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfReservations', name: 'A New {Reservation}', cover: 'far fa-calendar-plus', under: [['WhereAnswersGo', 3]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'GuestFirstName', name: 'First Name of a {Guest}', cover: 'far fa-pen-field', under: [['AnswersOfReservations', 9, 'guest.first']], bio: 'As it stands on the {reservation}.' },
    { handle: 'GuestLastName', name: 'Last Name of a {Guest}', cover: 'far fa-pen-field', under: [['AnswersOfReservations', 10, 'guest.last']], bio: 'As it stands on the {reservation}.' },
    { handle: 'ReservationWords', name: 'Words Kept With {a Reservation}', cover: 'far fa-pen-field', under: [['AnswersOfReservations', 17, 'note']], bio: 'What is kept with {a reservation} for whoever looks after it.' },
    { handle: 'AnswersOfReservationChanges', name: 'A Change of {a Reservation}', cover: 'far fa-calendar-pen', under: [['WhereAnswersGo', 4]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'TimeTheyLeave', name: 'Time They Leave', cover: 'far fa-pen-field', under: [['AnswersOfReservationChanges', 6, 'time']], bio: 'When a {guest} leaves on the day they check out, where it is another time than usual.' },
    { handle: 'WhyAReservationChanges', name: 'Why {a Reservation} Changes', cover: 'far fa-pen-field', under: [['AnswersOfReservationChanges', 10, 'why']], bio: 'One line that is kept with the change.' },
    { handle: 'AnswersOfBlockReasons', name: 'Nights to Block', cover: 'far fa-calendar-xmark', under: [['WhereAnswersGo', 5]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'FirstNightBlocked', name: 'First Night Blocked', cover: 'far fa-pen-field', under: [['AnswersOfBlockReasons', 2, 'in']], bio: 'The first night {a listing} is not for sale.' },
    { handle: 'DayItIsFreeAgain', name: 'Day It Is Free Again', cover: 'far fa-pen-field', under: [['AnswersOfBlockReasons', 3, 'out']], bio: 'The day after the last night {a listing} is not for sale.' },
    { handle: 'AnswersOfCalendar', name: 'A New Event', cover: 'far fa-calendar-day', under: [['WhereAnswersGo', 6]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'EventTitle', name: 'Title of an Event', cover: 'far fa-pen-field', under: [['AnswersOfCalendar', 2, 'title']], bio: 'What an event is called in a {calendar}.' },
    { handle: 'EventWords', name: 'What an Event Is About', cover: 'far fa-pen-field', under: [['AnswersOfCalendar', 7, 'words']], bio: 'What whoever is invited reads under its title.' },
    { handle: 'AnswersOfNewIdea', name: 'A First Tree', cover: 'far fa-sitemap', under: [['WhereAnswersGo', 7]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'FirstTreeAsks', name: 'What a First Tree Asks', cover: 'far fa-pen-field', under: [['AnswersOfNewIdea', 1, 'asks']], bio: 'The question at the top of the first tree somebody writes.' },
    { handle: 'FirstTreeOneAnswer', name: 'One Answer of a First Tree', cover: 'far fa-pen-field', under: [['AnswersOfNewIdea', 2, 'one.says']], bio: 'The first of two answers somebody can give.' },
    { handle: 'FirstTreeAfterOne', name: 'What Comes After One Answer', cover: 'far fa-pen-field', under: [['AnswersOfNewIdea', 3, 'one.next']], bio: 'What whoever gives the first answer reads next.' },
    { handle: 'FirstTreeOtherAnswer', name: 'Another Answer of a First Tree', cover: 'far fa-pen-field', under: [['AnswersOfNewIdea', 4, 'two.says']], bio: 'The second of two answers somebody can give.' },
    { handle: 'FirstTreeAfterOther', name: 'What Comes After the Other Answer', cover: 'far fa-pen-field', under: [['AnswersOfNewIdea', 5, 'two.next']], bio: 'What whoever gives the second answer reads next.' },
    { handle: 'AnswersOfJoin', name: 'Somebody Who Wants to Work Here', cover: 'far fa-user-plus', under: [['WhereAnswersGo', 8]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfEarn', name: 'Somebody Whose Home Could Earn', cover: 'far fa-house-circle-check', under: [['WhereAnswersGo', 9]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'LeadHomeCity', name: 'City of a Home', cover: 'far fa-pen-field', under: [['AnswersOfEarn', 1, 'city']], bio: 'Where the home of {a lead} is, by which homes like it are found.' },
    { handle: 'LeadHomeBedrooms', name: 'Bedrooms of a Home', cover: 'far fa-pen-field', under: [['AnswersOfEarn', 2, 'beds']], bio: 'How many bedrooms the home of {a lead} has.' },
    { handle: 'AnswersOfGuestList', name: 'Somebody Who Wants Offers', cover: 'far fa-envelope-open-text', under: [['WhereAnswersGo', 10]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfWorkspaces', name: 'A New {Space}', cover: 'far fa-people-group', under: [['WhereAnswersGo', 11]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'SpaceName', name: 'Name of {a Space}', cover: 'far fa-pen-field', under: [['AnswersOfWorkspaces', 1, 'name']], bio: 'What a new {space} is called.' },
    { handle: 'SpacePurpose', name: 'What {a Space} Is For', cover: 'far fa-pen-field', under: [['AnswersOfWorkspaces', 2, 'bio']], bio: 'The description of a new {space}.' },
    { handle: 'AnswersOfLicenses', name: '{Licenses} of {a Listing}', cover: 'far fa-id-card', under: [['WhereAnswersGo', 12]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfPayroll', name: 'An Amount on the {Payroll}', cover: 'far fa-money-check-dollar', under: [['WhereAnswersGo', 13]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfDistill', name: 'Something to Distill', cover: 'far fa-filter', under: [['WhereAnswersGo', 14]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfKnowledgeSources', name: 'A Web Page to Know', cover: 'far fa-book-open', under: [['WhereAnswersGo', 15]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfCustomAgents', name: 'A New {AI Agent}', cover: 'far fa-robot', under: [['WhereAnswersGo', 16]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AgentName', name: 'Name of {an AI Agent}', cover: 'far fa-pen-field', under: [['AnswersOfCustomAgents', 1, 'name']], bio: 'What a new {AI agent} is called.' },
    { handle: 'AgentPurpose', name: 'What {an AI Agent} Is For', cover: 'far fa-pen-field', under: [['AnswersOfCustomAgents', 2, 'about']], bio: 'Who it is, what it does and how it answers. The {AI model} is told so each time it answers as it.' },
    { handle: 'AnswersOfShareResults', name: 'A Copy to Share', cover: 'far fa-share-from-square', under: [['WhereAnswersGo', 17]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'IntentToShare', name: '{Intent} to Share', cover: 'far fa-pen-field', under: [['AnswersOfShareResults', 1, 'from']], bio: 'The {intent} a copy is made of.' },
    { handle: 'WhoGetsACopy', name: 'Who Gets a Copy', cover: 'far fa-pen-field', under: [['AnswersOfShareResults', 5, 'to.people']], bio: 'The people a copy is shared with, by their {handles}.' },
    { handle: 'AnswersOfExpenses', name: 'A New {Expense}', cover: 'far fa-receipt', under: [['WhereAnswersGo', 18]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfGenieAI', name: 'A New {Skill}', cover: 'far fa-wand-magic-sparkles', under: [['WhereAnswersGo', 19]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'SkillName', name: 'Name of {a Skill}', cover: 'far fa-pen-field', under: [['AnswersOfGenieAI', 2, 'name']], bio: 'What a new {skill} is called.' },
    { handle: 'WhenASkillApplies', name: 'When {a Skill} Applies', cover: 'far fa-pen-field', under: [['AnswersOfGenieAI', 3, 'when']], bio: 'The situation or the question {a skill} answers. What a {guest} writes is matched to it.' },
    { handle: 'WhatASkillSays', name: 'What {a Skill} Says', cover: 'far fa-pen-field', under: [['AnswersOfGenieAI', 4, 'how']], bio: 'What holds true, and how to answer.' },
    { handle: 'AnswersOfContext', name: 'Something to Remember', cover: 'far fa-brain', under: [['WhereAnswersGo', 20]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'WhatToRemember', name: 'What to Remember', cover: 'far fa-pen-field', under: [['AnswersOfContext', 1, 'words']], bio: 'What the {AI models} of somebody are told from then on.' },
    { handle: 'AnswersOfDomains', name: 'A New {Site}', cover: 'far fa-globe', under: [['WhereAnswersGo', 21]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'SiteDomainAsked', name: 'Domain of a New {Site}', cover: 'far fa-pen-field', under: [['AnswersOfDomains', 1, 'domain']], bio: 'The address a new {site} goes by, such as mybrand.com.' },
    { handle: 'SiteNameAsked', name: 'Name of a New {Site}', cover: 'far fa-pen-field', under: [['AnswersOfDomains', 2, 'name']], bio: 'What a new {site} is called. Left empty, it is named after its {domain}.' },
    { handle: 'SiteLineAsked', name: 'New {Site} in One Line', cover: 'far fa-pen-field', under: [['AnswersOfDomains', 3, 'line']], bio: 'What a new {site} says of itself under its name.' },
    { handle: 'SiteFirstIntentAsked', name: 'First {Intent} of a New {Site}', cover: 'far fa-pen-field', under: [['AnswersOfDomains', 5, 'intent']], bio: 'What stands at the top of a new {site}.' },
    { handle: 'AnswersOfDirectRentals', name: 'What a Home Is Rented For', cover: 'far fa-file-signature', under: [['WhereAnswersGo', 22]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfInventoryItems', name: 'An Item to Keep Track Of', cover: 'far fa-box', under: [['WhereAnswersGo', 23]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfInventoryReports', name: 'A Count to Ask For', cover: 'far fa-hand', under: [['WhereAnswersGo', 24]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    { handle: 'AnswersOfInventoryReport', name: 'A Count of a Home', cover: 'far fa-clipboard-check', under: [['WhereAnswersGo', 25]], bio: 'What {a form} of this kind sends, and what each answer of it is added to.' },
    // which choice holds until somebody chooses another (entities.js, usual), and which app a site's own texts, email, files and payments go through (apps/3900164.siteuses.js)
    // a task that repeats (apps/3897375.repeats.js)
    // a task of each payment somebody disputes at their bank (apps/20326.disputes.js)
    // a lead's next step, in Today (apps/7970729.js)
    { handle: 'TodayPartsLeads', name: '{Leads} to reach', cover: 'far fa-user-plus', under: [['TodayParts', 7]], bio: 'People you would like to win whose next step is due, the oldest first.' },
    { handle: 'TodayNeedsLeads', name: '{Leads} to reach', cover: 'far fa-user-plus', under: [['TodayNeeds', 7]], bio: 'Their next step in {Leads} is due.' },
    // who else a home has: whoever rents it out, and whoever holds its license (apps/5699101.leads.js, tie)
    { handle: 'Landlords', name: 'Landlords', cover: '🏘️', under: [['PeopleTabs', 6], ['LeadKinds', 5], ['Terminology', 78]], bio: 'Whoever rents {a space} the homes it looks after, with the homes that are theirs. They are added by hand, from a list, or as {Arbitrage} names them.' },
    { handle: 'LicenseHolders', name: 'License Holders', cover: '🪪', under: [['PeopleTabs', 7], ['LeadKinds', 6], ['Terminology', 79]], bio: 'Whoever the {license} of a home is issued to, with the homes it is for. They are added by hand, from a list, or as {Licenses} names them.' },
    { handle: 'LeadHomes', name: 'Homes', cover: 'far fa-house', under: [['LeadFields', 8]], bio: 'The homes somebody belongs to: as their owner, as their {landlord}, or as whoever holds their {license}.' },
    // what a space offers its guests of its own (apps/7970737.own.js)
    { handle: 'UpsellOwn', name: 'Something of Your Own', cover: 'far fa-gift', under: [['UpsellOffers', 5]], bio: 'Whatever else you offer your {guests}, in your own words: a crib, a place to park, a ride from the airport. Each is {an intent} of yours, with what it costs and the {listings} it is for.' },
    { handle: 'UpsellPer', name: 'What the Price of an Upsell Is For', cover: 'far fa-tag', under: [['ReservationsMenus']], bio: 'What {a space} offers of its own costs its price once, or for each night of the stay.' },
    { handle: 'UpsellWholeStay', name: 'The whole stay', cover: 'far fa-suitcase', under: [['UpsellPer', 1]], bio: 'It costs its price once, however long the {guest} stays.' },
    { handle: 'UpsellEachNight', name: 'Each night', cover: 'far fa-moon', under: [['UpsellPer', 2]], bio: 'It costs its price for each night of the stay. What {a space} offers references this on a line of its own.' },
    { handle: 'DisputeTasks', name: '{Tasks} for Disputed Payments', cover: 'far fa-scale-balanced', under: [['Loops', 11], ['Reconciliation'], ['OnlyWhoRunsTheTeam']], bio: 'Reference @DisputeTasks in {a loop}: each run keeps one {task} for each payment somebody disputes at their bank, of the {Stripe} accounts of the {space} the {loop} is kept to. It says why, what the payment was for and by when {Stripe} has to have your answer, and then how the bank decided. Whoever it is given to, with +@ before their handle, has the {tasks}; otherwise whoever runs that {space}.' },
    // what a guest ticks beside the scores of a review (apps/43017.js, apps/3900252.sentiment.js)
    { handle: 'PMSReviewLiked', name: 'Liked by the {Guest}', cover: 'far fa-thumbs-up', under: [['PMSReviewProfile', 12, ''], [ID.DATA_MULTI], [ID.FORM_SETTINGS]], bio: 'What {a guest} ticked beside the scores of their {review} because it pleased them, such as that it looked like the photos. {Airbnb} offers the words.' },
    { handle: 'PMSReviewDisliked', name: 'Disliked by the {Guest}', cover: 'far fa-thumbs-down', under: [['PMSReviewProfile', 12, ''], [ID.DATA_MULTI], [ID.FORM_SETTINGS]], bio: 'What {a guest} ticked beside the scores of their {review} because it did not please them, such as that it was smaller than expected. {Airbnb} offers the words.' },
    { handle: 'ReviewColumnsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['ReviewColumns', 6]], bio: 'What the {guest} ticked beside their scores, which {Airbnb} alone offers: what pleased them, and what did not.' },
    { handle: 'RatingFactsTicked', name: 'Ticked', cover: 'far fa-list-check', under: [['RatingFacts', 6]] },
    { handle: 'PictureOfSomebodyErased', name: 'Somebody Erased', cover: 'far fa-user-slash', under: [['PicturesForNewThings', 21]], bio: 'What stands where somebody was erased.' },
    // the list Tasks opens on (apps/3897375.page.js), the app a site opens as somebody signs in (apps/4269.js), and who is shown the line of skills over an app (apps/6287.js)
    { handle: 'MyTasks', name: 'My {Tasks}', cover: 'far fa-list-check', named: 'tasks', under: [['tasks', 1]], bio: 'What you have to do: the open {tasks} given to you, by when they are due, and under them what nobody has taken yet in your {spaces}. {Tasks} opens on this list.' },
    { handle: 'OpensAfterSignIn', name: 'Opens After Signing In', cover: 'far fa-door-open', under: [[ID.DATA_SINGLE], [ID.FORM_SETTINGS], ['WebsiteSettings', 5]], bio: 'The {app} that somebody is taken to as they sign in on {a site}. Whoever was on their way to a page goes on there. Where {a site} chose none, they are taken to what its {agent} says to them, or to their own page. Place another {app} here, and any {site} can choose it.' },
    { handle: 'MayReadSkillsInPlay', name: 'See What Is in Play', cover: 'far fa-award-simple', under: [['KeyActions', 38]], bio: 'The line over {an app} that says how many {skills}, {loops} and {goals} are in play there and how many {agents} work with it, and opens on them. What they do holds for everybody, whoever sees that line, and {Marketplace} shows each to whoever may read it.' },
    { handle: 'TestCasesToldAgain', name: '{Test Cases} Told Again', cover: 'far fa-envelope', under: [['PrivateValues']], bio: 'Written once {administrators} were told by email that many more {test cases} fail than at first, so nobody is told that twice. Taken back once all is well.' },

    // how far back the agents one was begun from are followed (apps/7694826.parts.js)
    { handle: 'AgentsOneIsBegunFrom', name: '{Agents} One Is Begun From', cover: 'far fa-code-branch', under: [['AgentLimits', 34, '3']], bio: 'How many {agents} back {an agent} goes by: the one it was begun from, the one that one was begun from, and so on.' }
  ],
  /** @type {any[][]} */ links: [
    // where the answers of a form go (apps/6016312.trees.js): what a form can be of, the app that takes it, and what each answer becomes
    ['Tasks', 'AnswersOfTasks', undefined, '@@GoesTo'], ['AnswersOfTasks', 'Workspaces', 3, 'space'], ['AnswersOfTasks', 'Members', 4, 'people'], ['AnswersOfTasks', 'DueDate', 5, 'due'],
    ['Tasks', 'AnswersOfTimeTracking', undefined, '@@GoesTo'], ['AnswersOfTimeTracking', 'Tasks', 1, 'task'], ['AnswersOfTimeTracking', 'TimeStarted', 2, 'start'], ['AnswersOfTimeTracking', 'TimeEnded', 3, 'end'],
    ['Reservations', 'AnswersOfReservations', undefined, '@@GoesTo'], ['AnswersOfReservations', 'NewReservationKinds', 1, 'kind'], ['AnswersOfReservations', 'GenieActivated', 2, 'listing'],
    ['AnswersOfReservations', 'PMSCheckInDate', 3, 'in'], ['AnswersOfReservations', 'PMSCheckOutDate', 4, 'out'], ['AnswersOfReservations', 'NewReservationGuestsAdults', 5, 'guests.adults'],
    ['AnswersOfReservations', 'NewReservationGuestsChildren', 6, 'guests.children'], ['AnswersOfReservations', 'NewReservationGuestsInfants', 7, 'guests.infants'],
    ['AnswersOfReservations', 'NewReservationGuestsPets', 8, 'guests.pets'], ['AnswersOfReservations', 'PMSEmail', 11, 'guest.email'], ['AnswersOfReservations', 'PMSPhone', 12, 'guest.phone'],
    ['AnswersOfReservations', 'NewReservationStates', 13, 'status'], ['AnswersOfReservations', 'PMSAccommodationFare', 14, 'fare'], ['AnswersOfReservations', 'PMSCleaningFee', 15, 'cleaning'],
    ['AnswersOfReservations', 'HomeOwners', 16, 'owner'], ['Reservations', 'AnswersOfReservationChanges', undefined, '@@GoesTo'], ['AnswersOfReservationChanges', 'Reservations', 1, 'booking'],
    ['AnswersOfReservationChanges', 'ReservationChanges', 2, 'do'], ['AnswersOfReservationChanges', 'PMSCheckInDate', 3, 'in'], ['AnswersOfReservationChanges', 'PMSCheckOutDate', 4, 'out'],
    ['AnswersOfReservationChanges', 'GenieActivated', 5, 'listing'], ['AnswersOfReservationChanges', 'ReservationChangePrices', 7, 'price'], ['AnswersOfReservationChanges', 'PMSAccommodationFare', 8, 'amount'],
    ['AnswersOfReservationChanges', 'ReservationChangeBy', 9, 'by'], ['Reservations', 'AnswersOfBlockReasons', undefined, '@@GoesTo'], ['AnswersOfBlockReasons', 'GenieActivated', 1, 'listing'],
    ['AnswersOfBlockReasons', 'BlockReasons', 4, 'reason'], ['AnswersOfBlockReasons', ID.TEXT, 5, 'why'], ['Calendar', 'AnswersOfCalendar', undefined, '@@GoesTo'], ['AnswersOfCalendar', 'PMSCalendars', 1, 'calendar'],
    ['AnswersOfCalendar', 'PMSEventStarts', 3, 'start'], ['AnswersOfCalendar', 'PMSEventEnds', 4, 'end'], ['AnswersOfCalendar', 'PMSEventPlace', 5, 'place'], ['AnswersOfCalendar', 'PMSEventGuests', 6, 'guests'],
    ['NewIdea', 'AnswersOfNewIdea', undefined, '@@GoesTo'], ['AnswersOfNewIdea', 'WhoCanReadIt', 6, 'who'], ['Join', 'AnswersOfJoin', undefined, '@@GoesTo'], ['AnswersOfJoin', 'LeadName', 1, 'values.name'],
    ['AnswersOfJoin', 'LeadPhone', 2, 'values.phone'], ['AnswersOfJoin', 'LeadEmail', 3, 'values.email'], ['AnswersOfJoin', 'LeadPlace', 4, 'values.place'], ['AnswersOfJoin', 'LeadDetails', 5, 'values.details'],
    ['AnswersOfJoin', 'DaysOfTheWeek', 6, 'days'], ['Earn', 'AnswersOfEarn', undefined, '@@GoesTo'], ['AnswersOfEarn', 'LeadName', 3, 'values.name'], ['AnswersOfEarn', 'LeadPhone', 4, 'values.phone'],
    ['AnswersOfEarn', 'LeadEmail', 5, 'values.email'], ['AnswersOfEarn', 'LeadPlace', 6, 'values.place'], ['AnswersOfEarn', 'LeadDetails', 7, 'values.details'], ['GuestList', 'AnswersOfGuestList', undefined, '@@GoesTo'],
    ['AnswersOfGuestList', 'LeadName', 1, 'values.name'], ['AnswersOfGuestList', 'LeadPhone', 2, 'values.phone'], ['AnswersOfGuestList', 'LeadEmail', 3, 'values.email'], ['AnswersOfGuestList', 'LeadPlace', 4, 'values.place'],
    ['AnswersOfGuestList', 'LeadDetails', 5, 'values.details'], ['Workspaces', 'AnswersOfWorkspaces', undefined, '@@GoesTo'], ['AnswersOfWorkspaces', 'Workspaces', 3, 'under'],
    ['Licenses', 'AnswersOfLicenses', undefined, '@@GoesTo'], ['AnswersOfLicenses', 'GenieActivated', 1, 'listing'], ['AnswersOfLicenses', 'PMSLicenseNumber', 2, 'set.LicenseNumber'],
    ['AnswersOfLicenses', 'PMSBookingLicenseNumber', 3, 'set.BookingLicenseNumber'], ['AnswersOfLicenses', 'PMSBookingRegistration', 4, 'set.BookingRegistration'],
    ['AnswersOfLicenses', 'PMSBookingLicenseExpires', 5, 'set.BookingLicenseExpires'], ['AnswersOfLicenses', 'PMSBookingLicenseHolder', 6, 'set.BookingLicenseHolder'], ['Payroll', 'AnswersOfPayroll', undefined, '@@GoesTo'],
    ['AnswersOfPayroll', 'Workspaces', 1, 'space'], ['AnswersOfPayroll', 'Members', 2, 'person'], ['AnswersOfPayroll', 'PayrollAdds', 3, 'way'], ['AnswersOfPayroll', 'PayrollAdjustment', 4, 'amount'],
    ['AnswersOfPayroll', ID.TEXT, 5, 'note'], ['AnswersOfPayroll', 'PayrollOften', 6, 'often'], ['AnswersOfPayroll', 'PayrollStart', 7, 'first'], ['AnswersOfPayroll', 'PayrollEnd', 8, 'last'],
    ['Distill', 'AnswersOfDistill', undefined, '@@GoesTo'], ['AnswersOfDistill', ID.TEXT, 1, 'from'], ['AnswersOfDistill', 'AIModels', 2, 'to'], ['KnowledgeSources', 'AnswersOfKnowledgeSources', undefined, '@@GoesTo'],
    ['AnswersOfKnowledgeSources', ID.URL, 1, 'url'], ['CustomAgents', 'AnswersOfCustomAgents', undefined, '@@GoesTo'], ['AnswersOfCustomAgents', 'AIModels', 3, 'to'],
    ['ShareResults', 'AnswersOfShareResults', undefined, '@@GoesTo'], ['AnswersOfShareResults', 'ShareHowMuch', 2, 'scope'], ['AnswersOfShareResults', 'ShareWith', 3, 'to.kind'],
    ['AnswersOfShareResults', 'Workspaces', 4, 'to.space'], ['Expenses', 'AnswersOfExpenses', undefined, '@@GoesTo'], ['AnswersOfExpenses', 'GenieActivated', 1, 'listing'], ['AnswersOfExpenses', 'PayrollExpense', 2, 'amount'],
    ['AnswersOfExpenses', ID.TEXT, 3, 'words'], ['AnswersOfExpenses', ID.FILE, 4, 'files'], ['Skill', 'AnswersOfGenieAI', undefined, '@@GoesTo'], ['AnswersOfGenieAI', 'Workspaces', 1, 'space'],
    ['AnswersOfGenieAI', 'GenieActivated', 5, 'listings'], ['Context', 'AnswersOfContext', undefined, '@@GoesTo'], ['AnswersOfContext', 'Workspaces', 2, 'of'], ['AnswersOfContext', 'WhoCanReadIt', 3, 'who'],
    ['Domains', 'AnswersOfDomains', undefined, '@@GoesTo'], ['AnswersOfDomains', 'SiteKinds', 4, 'kind'], ['DirectRentals', 'AnswersOfDirectRentals', undefined, '@@GoesTo'],
    ['AnswersOfDirectRentals', 'GenieActivated', 1, 'listing'], ['AnswersOfDirectRentals', 'DirectRentalRent', 2, 'rent'], ['AnswersOfDirectRentals', 'DirectRentalHydro', 3, 'hydro'],
    ['AnswersOfDirectRentals', 'DirectRentalDeposit', 4, 'deposit'], ['AnswersOfDirectRentals', 'DirectRentalLandlord', 5, 'landlord'], ['Inventory', 'AnswersOfInventoryItems', undefined, '@@GoesTo'],
    ['AnswersOfInventoryItems', ID.TEXT, 1, 'name'], ['AnswersOfInventoryItems', 'InventoryColumnsShouldBe', 2, 'should'], ['AnswersOfInventoryItems', 'GenieActivated', 3, 'listings'],
    ['Inventory', 'AnswersOfInventoryReports', undefined, '@@GoesTo'], ['AnswersOfInventoryReports', 'GenieActivated', 1, 'listings'], ['AnswersOfInventoryReports', 'Members', 2, 'who'],
    ['AnswersOfInventoryReports', 'DueDate', 3, 'due'], ['AnswersOfInventoryReports', ID.TEXT, 4, 'note'], ['Inventory', 'AnswersOfInventoryReport', undefined, '@@GoesTo'],
    ['AnswersOfInventoryReport', 'InventoryReports', 1, 'home'], ['AnswersOfInventoryReport', 'InventoryItems', 2, 'counts'], ['AnswersOfInventoryReport', ID.TEXT, 3, 'note'],
    // an open sheet asks what is new by itself, and is not read whole again with every pulse (apps/13790.live.js)
    ['AppsThatKeepThemselvesCurrent', 'sheet'],
    // what a site can open as somebody signs in, and that superhost.management opens Tasks
    ['OpensAfterSignIn', 'tasks', 1], ['OpensAfterSignIn', 'Messages', 2], ['tasks', 43210],
    // what a guest ticks beside their scores is a choice of several, as every field is one of its type (apps/3900252.md)
    [ID.DATA_MULTI, 'PMSReviewLiked'], [ID.FORM_SETTINGS, 'PMSReviewLiked'], [ID.DATA_MULTI, 'PMSReviewDisliked'], [ID.FORM_SETTINGS, 'PMSReviewDisliked']
  ],
  /** @type {any[][]} */ named: [],
  /** @type {any[][]} */ blocked: [],
  /** @type {any[][]} */ apart: [
    [ID.SETTINGS, ID.NAME_MAX]
  ],
  /** @type {any[][]} */ moved: [
    // as what whoever sends one of these pages comes in (apps/5699101.pages.js, would)
    ['LeadPages', 'Join', 1, 1, '@@TeamUsers'], ['LeadPages', 'Earn', 2, 2, '@@HomeOwners'], ['LeadPages', 'GuestList', 3, 3, '@@Guests'],
    // which of them holds where nothing was chosen is a link of its own (entities.js, usual), and no word behind these four any more
    ['TimeRange', 'RangeLast30Days', 4, 4, 'last 30'], ['CalendarDayStartsAt', 'CalendarDayFrom7', 3, 3, '7'], ['CalendarOpensOn', 'CalendarOpensWeek', 2, 2, ''], ['ContextDepth', 'ContextNotes', 2, 2, '24000']
  ],
  /** @type {any[][]} */ merged: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {Record<string, string>} */ waits: { MessageBegun: 'the owner reads what the privacy policy is to say of it first (apps/3541686.md)', GuestPages: 'the owner reads what the privacy policy is to say of the page of a stay first (apps/7966811.md)' },
  /** @type {any[]} */ changes: [
    // a name ends where its word ends, and stays one in bold (engine/mench.js)
    { intent: 'WriteAnIntentInPlainText', was: 'and three backticks above and below what is to stay as it is', now: 'and three backticks above and below what is to stay as it is\n- A name stays a name in all of these: `**@Ann**` names Ann, in bold. It ends where its word ends, so `@Zoë` is not `@Zo`.' },
    // what each question of a form of an app asks for, said by an entity its answer is added to (apps/6016312.trees.js)
    { intent: 'OpenAnIntentAsAForm', was: 'a 3 at the step of the paper towels is said of that entity.', now: 'a 3 at the step of the paper towels is said of that {entity}. The {forms} of the {apps} say so too: what {an expense} cost, whom {a task} is for. Where each of these goes stands on {Mench}, under @WhereAnswersGo. So {an administrator} can write another tree for the same {app}, in other words and another order, and its answers arrive where they should.' },
    { intent: 'WhatIsToBeDone', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@TaskTitle' },
    { intent: 'MoreAboutTheTask', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@TaskDetails' },
    { intent: 'GuestsFirstName', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@GuestFirstName' },
    { intent: 'GuestsLastName', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@GuestLastName' },
    { intent: 'AnythingToKeepOnTheReservation', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@ReservationWords' },
    { intent: 'WhenDoTheyLeave', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@TimeTheyLeave' },
    { intent: 'WhyDoesTheReservationChange', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@WhyAReservationChanges' },
    { intent: 'TheFirstNightToBlock', was: '@' + ID.DATE, now: '@' + ID.DATE + '\n+@FirstNightBlocked' },
    { intent: 'TheDayItIsFreeAgain', was: '@' + ID.DATE, now: '@' + ID.DATE + '\n+@DayItIsFreeAgain' },
    { intent: 'WhatIsTheEventCalled', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@EventTitle' },
    { intent: 'WhatIsTheEventAbout', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@EventWords' },
    { intent: 'TheQuestionOfYourTree', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@FirstTreeAsks' },
    { intent: 'OneAnswerToYourQuestion', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@FirstTreeOneAnswer' },
    { intent: 'WhatComesAfterThatAnswer', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@FirstTreeAfterOne' },
    { intent: 'AnotherAnswerToYourQuestion', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@FirstTreeOtherAnswer' },
    { intent: 'WhatComesAfterTheOtherAnswer', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@FirstTreeAfterOther' },
    { intent: 'WhichCityIsYourHomeIn', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@LeadHomeCity' },
    { intent: 'HowManyBedroomsHasYourHome', was: '@' + ID.NUMBER, now: '@' + ID.NUMBER + '\n+@LeadHomeBedrooms' },
    { intent: 'TheNameOfTheProject', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SpaceName' },
    { intent: 'WhatTheProjectIsFor', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SpacePurpose' },
    { intent: 'TheNameOfYourAgent', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@AgentName' },
    { intent: 'WhatYourAgentIsFor', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@AgentPurpose' },
    { intent: 'WhichIntentDoYouShare', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@IntentToShare' },
    { intent: 'WhoGetsTheCopy', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@WhoGetsACopy' },
    { intent: 'TheNameOfTheSkill', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SkillName' },
    { intent: 'WhenTheSkillApplies', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@WhenASkillApplies' },
    { intent: 'WhatGenieSaysOrDoes', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@WhatASkillSays' },
    { intent: 'WhatIsToBeRemembered', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@WhatToRemember' },
    { intent: 'WhichDomainIsYours', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SiteDomainAsked' },
    { intent: 'TheNameOfYourSite', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SiteNameAsked' },
    { intent: 'YourSiteInOneLine', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SiteLineAsked' },
    { intent: 'TheFirstIntentOfYourSite', was: '@' + ID.TEXT, now: '@' + ID.TEXT + '\n+@SiteFirstIntentAsked' },
    // landlords and license holders in People (apps/5699101.leads.js)
    { handle: 'People', was: 'homeowners and guests, and your projects', now: 'homeowners, {guests}, {landlords} and {license holders}, and your {spaces}' },
    { intent: 'KnowEveryGuestAndOwner', was: 'the people who work in it, homeowners and guests.', now: 'the people who work in it, homeowners and {guests}. {Landlords} and {license holders}, whom no booking system names, have a tab each too.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'One search goes through all three kinds of people, and says', now: 'One search goes through every kind of people, and says' },
    { intent: 'KnowEveryGuestAndOwner', was: 'whoever you would like as a teammate, a homeowner or a guest next.', now: 'whoever you would like as {a teammate}, a homeowner, {a guest} or {a landlord} next.' },
    { intent: 'KnowEveryGuestAndOwner', was: '- Let them come to you, with three pages', now: '- Whoever is {a landlord}, {a license holder}, a homeowner or {a guest} of yours already is added in that tab: one by one, from a list, or with one press the ones your {listings} name. Tick the homes that are theirs, and each of those homes names them too.\n- Let them come to you, with three pages' },
    { intent: 'KeepEveryLicenseRight', was: '- Change a number here,', now: '- Where your booking system does not say who holds one, it is whoever you tied to the home among {License Holders}, in {People}.\n- Change a number here,' },
    { intent: 'SeeWhatARentedHomeLeaves', was: '- The income of a month is', now: '- {A landlord} you tied to a home in {People} stands on its line, and a press on their name says how to reach them. Whoever you wrote there yourself comes into {Landlords} with one press.\n- The income of a month is' },
    { intent: 'KeepEveryListingInOnePlace', was: 'its window shows everything that is kept about it.', now: 'its window shows everything that is kept about it, and who belongs to it: its owner, its {landlord}, and whoever holds its {license}.' },
    // an open sheet follows Mench (apps/13790.live.js)
    { intent: 'ReadEveryAnswerInOneSheet', was: 'and the history of the question still has what was answered first.', now: 'and the history of the question still has what was answered first.\n- It stays up to date by itself. What somebody answers or changes while you have it open shows about a second later and shines for a moment, and a cell you are typing in is left alone.' },
    { intent: 'KeepEveryListingInOnePlace', was: 'which says how many changes it sends to your booking system.', now: 'which says how many changes it sends to your booking system. It stays up to date by itself: what somebody else changes, here or in your booking system, shows about a second after it is on {Mench}.' },
    // Tasks opens on My Tasks, a new task has a window, and a site chooses what opens as somebody signs in
    { intent: 'GiveWorkAndSeeItDone', was: '- To add one, write its title, name who does it, say when it is due and choose its project.', now: '- {Tasks} opens on yours, with what is done and your {spaces} beside it. On a phone one button opens those.\n- To add one, press New {task}. A window opens for its title, its {space}, who does it and when it is due.' },
    { intent: 'StayInControlOfYourSignIns', was: '- Sign Out ends every session of yours on that site', now: '- {A site} can choose the {app} that opens as you sign in, in its Website Settings. If you were on your way to a page, you go on there.\n- Sign Out ends every session of yours on that site' },
    { intent: 'SeeTheSkillsInPlay', was: 'Press the line to see them all.', now: 'Press the line to see them all. It shows to {administrators}, and to whoever they let see it in {Superpowers}. Everybody else sees the {app} alone.' },
    // an agent, a rule or a skill is taken on, and made one's own (apps/7694826.parts.js, apps/7704290.taken.js)
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Its page says what it works with and what for:', now: '- Adopt it with one press, for yourself or for {a space} you run. Nothing is copied: what its maker improves is yours the same day. Switch a part off, or put your own in its place. When the original of a part you changed gets better, you see both and keep one.\n- Each part says who wrote it and who improved it, and what an answer was told says whose skills it went by.\n- Its page says what it works with and what for:' },
    { intent: 'AskAnAgentOrMakeOneOfYourOwn', was: '- Choose which AI model speaks as it.', now: '- Or begin one from any other {agent}, under a new name. It goes by whatever that one goes by and by what you change, and says where it comes from.\n- Choose which {AI model} speaks as it.' },
    { intent: 'GuideAIWithGoalsRulesSkillsAndLoops', was: 'Where two rules disagree, the one from above holds:', now: 'What others wrote is there to be adopted, with one press and for as long as you like: {an agent}, or one {rule}, {skill} or {loop} of theirs, for you or for {a space} you run. Nothing is copied. Change or leave out any part of {an agent}: yours counts for you, that of your {space} for the {space}, and the shared one for everybody else. Only {a rule} from above always holds.\n\nWhere two {rules} disagree, the one from above holds:' },
    { intent: 'SayWhatMustAlwaysOrNeverHappen', was: '- What a stranger writes holds for nobody but them.', now: '- What a stranger writes holds for nobody but them, and for whoever adopts it: press Use it beside {a rule}, and say for whom, you or {a space} you run. What they change in it later waits until you have read it.' },
    { intent: 'WriteDownHowGuestsAreAnswered', was: '- A skill can lead to others, and stands above them.', now: '- {A skill} can lead to others, and stands above them.\n- One that somebody shares with everybody has a button, Use it. Press it and say for whom, you or {a space} you run. What its writer changes later waits until you have read it.' },
    // two lines of it were written again at every start while both stood here, each before the same third one: each stands once
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- A loop that references @PayoutTasks keeps one task for each channel whose payouts are overdue: it names them, is brought up to date each time the loop runs, and is finished once nothing is overdue any more. Payout Monitor links to those tasks, and begins such a loop for you.\n- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n', now: '' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The window of a reservation and that of a listing say what is still to come of it, wherever you open them.\n- The number beside it is how many payouts are overdue, and Today says the same.', now: '- The window of {a reservation} and that of {a listing} say what is still to come of it, wherever you open them.\n- {A loop} that references @PayoutTasks keeps one {task} for each {channel} whose payouts are overdue: it names them, is brought up to date each time the {loop} runs, and is finished once nothing is overdue any more. Payout Monitor links to those {tasks}, and begins such {a loop} for you.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '#ReconcileByTheseRules\n#ReconcileByTheseRules', now: '#ReconcileByTheseRules' },
    // how a list that takes long to count is kept (memory.js), and that a list of a page needs no code (apps/31916.js)
    { intent: 'KeepInMemoryWhatEveryPageAsksFor', by: '', was: '`behind: true` hands out what takes long as it was while it is made anew, and `lasts` says how old', now: '`behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old' },
    { intent: 'MakeAMenuAListOfEntities', by: '', was: 'with who may in `mayDo` (`page/managing.js`).', now: 'with who may in `mayDo` (`page/managing.js`).\n7. A list on the page of {an entity} or {an intent} (what stands under it by one type of {link}, what one of its {links} says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.' },
    // a lead with a next step is a task too (apps/5699101.leads.js)
    { handle: 'LeadNextStep', was: 'On that day it stands first in the list.', now: 'On that day it stands first in the list. While {a lead} has one it is {a task} too, so it stands in {Tasks}, {Calendar} and {Today}.' },
    { handle: 'Today', was: 'what is to be fixed, and the money that is late.', now: 'what is to be fixed, whom you would like to win and should reach now, and the money that is late.' },
    { intent: 'KnowEveryGuestAndOwner', was: 'Say how each stands and when the next step is due: whoever is due stands first.', now: 'Say how each stands and when the next step is due: whoever is due stands first. Until it is done, that step stands in {Tasks}, {Calendar} and {Today} too. Finish it there, and that person waits for the next one.' },
    { intent: 'BeginTheDayWithWhatNeedsYou', was: 'what is to be fixed by now, and guests who have not paid all of it.', now: 'what is to be fixed by now, {guests} who have not paid all of it, and {leads} you should reach.' },
    { intent: 'GiveWorkAndSeeItDone', was: '- Press a title, and the task opens: what it is,', now: '- {A lead} with a next step is {a task} as well, and stands here until that step is done.\n- Press a title, and the {task} opens: what it is,' },
    // what a space offers of its own, and a yes that changes the reservation too (apps/7970737.own.js, apps/7970737.js)
    { handle: 'Upsells', was: 'the empty nights beside their stay and a longer stay. Each is offered where the home is free, and nothing is charged before you say yes.', now: 'the empty nights beside their stay, a longer stay, and whatever else you offer, such as a crib or a place to park. Nights and hours are offered where the home is free, and nothing is charged before you say yes.' },
    { handle: 'UpsellPrice', was: 'What a guest was told that it costs when they asked for something beside their stay.', now: 'What {a guest} was told that it costs when they asked for something beside their stay. On what {a space} offers of its own: what it costs, in the currency of the stay.' },
    { intent: 'OfferGuestsMoreOfTheirStay', was: '- Each is offered only where the calendar has room for it:', now: '- Add whatever else you offer, in your own words: a crib, a place to park, a ride from the airport. Say what it costs, for the whole stay or for each night, and which homes it is for.\n- Each of the four is offered only where the calendar has room for it:' },
    { intent: 'OfferGuestsMoreOfTheirStay', was: '- What they ask waits for you. Say yes, and change the reservation. Say no, and they see that on their page.', now: '- What they ask waits for you. Say yes to {a guest} who booked with you directly, and the same press changes the {reservation} in {Guesty}: its nights, its hour or what is charged on it. You read what changes before you press, and if {Guesty} says no, nothing is charged. Say no, and they see that on their page.' },
    // what a lead can be, how it can stand, and what the three pages ask are read from Mench (apps/5699101.leads.js, apps/5699101.pages.js)
    { handle: 'LeadStages', was: 'How a lead stands, from the day somebody finds it to the day it is won, in this order.', now: 'How {a lead} stands, from the day somebody finds it to the day it is won, in this order. Place another one here, and {a lead} can be on it too. There is nothing more to win on @LeadWon, on @LeadNotNow and on whatever stands under that one as well.' },
    { handle: 'LeadKinds', was: 'What a lead would be once it is won. People narrows its leads by it.', now: 'What {a lead} would be once it is won. People narrows its {leads} by it. Place another one here, and {a lead} can be that too.' },
    { handle: 'LeadPages', was: 'The pages a project may have for whoever has no account, in this order. Whoever runs the project turns them on in Leads.', now: 'The pages {a space} may have for whoever has no account, in this order. Whoever runs the {space} turns them on in {Leads}. The {link} from here to each says which kind of {lead} comes in by it, and {a form} that names the page says what it asks.' },
    // somebody with an account shows as their own entity does, and is changed from their line (apps/5699101.page.js)
    { intent: 'KnowEveryGuestAndOwner', was: '- Each line says what ties somebody to you:', now: '- Somebody with an account shows with the photo and the name of their own {entity}, before what your booking system has. Press the pen beside their handle to change either right there, if you may change {entities}.\n- Each line says what ties somebody to you:' },
    { intent: 'KnowEveryGuestAndOwner', was: 'Whoever sends one stands first among your leads, and you are told at once.', now: 'Whoever sends one stands first among your {leads}, and you are told at once. What each page asks is {an intent} for each question: say it in other words, leave one out, or add your own.\n- The stages of {a lead} are yours to change: place another under @LeadStages, such as a visit to the home, and put them in the order you work in.' },
    // a task of each payment somebody disputes at their bank: how Stripe says one stands, what a key needs, and what Payout Monitor does of it (apps/20326.disputes.js)
    { intent: 'KnowWhatOtherServicesMean', by: '', was: 'a license stands: issued, active, valid, current, approved', now: 'a license stands: issued, active, valid, current, approved\na dispute waits for an answer: [warning/appeal] needs response\na dispute is looked at: [warning/appeal] under review\na dispute is won: won, warning closed, prevented\na dispute is lost: lost, charge refunded' },
    { intent: 'ReadThePaymentsOfStripe', was: 'and read on Charges and Refunds, and copy it', now: 'and read on Charges and Refunds and on Disputes, and copy it' },
    { intent: 'SeeThatEveryReservationIsPaidOut', was: '- The number beside it is how many payouts are overdue, and Today says the same.', now: '- {A loop} that references @DisputeTasks makes {a task} of each payment somebody disputes at their bank: why, which {reservation} it was for, and by when {Stripe} has to have your answer. The {task} then says how the bank decided. Payout Monitor begins such {a loop} for you once {Stripe} is connected.\n- The number beside it is how many payouts are overdue, and Today says the same.' },
    // what guests tick beside their scores on Airbnb (apps/3900252.sentiment.js)
    { intent: 'LearnFromEveryRating', was: 'what they rate best and lowest and how each of it moves, what they write about,', now: 'what they rate best and lowest and how each of it moves, what they ticked beside their scores on {Airbnb}, what they write about,' },
    // how an app opens is said on Mench, and no more in three lists of the code (apps/6287.js)
    // a task that repeats (apps/3897375.repeats.js)
    // what is named after another is not renamed with it (apps/31912.refnames.js), and this list said so still
    { intent: 'ChangeTheSiteOnMench', was: '@NamedAfter what takes its name from another entity, as New Entity does from Entities. Rename Entities, and New Entity is shown to you in the new words\n', now: '' },
    // for how many a home is got ready (apps/3900242.homes.js, comes)
    { intent: 'GiveWorkAndSeeItDone', was: 'such as its cleaning, names its listing right after its status, and has a button', now: 'such as its cleaning, names its {listing} right after its status, and under it who comes next: how many {guests}, from which day to which. So beds, towels and the rest are set for as many. It has a button' },
    { intent: 'GiveEveryCheckoutItsCleaning', was: '- What the listing tells its cleaner comes with it.', now: '- It says how many {guests} come next to that home, and when, so beds and towels are set for as many. That is read anew each time it is opened.\n- What the {listing} tells its cleaner comes with it.' },
    // a message becomes a task in one press (apps/3897375.said.js)
    { intent: 'GiveWorkAndSeeItDone', was: 'What you chose stays for the next task.', now: 'What you chose stays for the next {task}.\n- {A message} becomes {a task} with one press on the list beside it, whether a {guest} wrote it or {a member}. Its words, the home and the booking are in the {task} already, and so is the {space} that looks after that home. The {task} leads back to the {message}, and the {message} opens its {task}.' },
    { intent: 'AnswerEveryoneFromOneInbox', was: "- A guest's conversation shows the booking too: made, moved or called off, the check-in, the check-out and the review.", now: "- A {guest}'s {conversation} shows the booking too: made, moved or called off, the check-in, the check-out and the review.\n- Press the list beside {a message} to make {a task} of it. A green one says that it became one, and opens it." },
    // Genie AI answers from the listing and the stay where no skill fits, leaves only the rest to a person, and says which facts it went by (apps/7704294.js)
    { handle: 'GenieSkillUsed', was: 'A reading without it found no skill that fits.', now: 'A reading without it found no {skill} that fits: it was answered from the {listing} and the stay alone, or left to a person.' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // what the three pages ask whoever has no account, a question each (apps/5699101.forms.js): a question several of them ask is one intent
    { key: 'AskWhoWantsToWorkWithYou', by: '', after: 'WalkMembersThroughAJob', title: 'Join our team', words: 'What @@Join asks whoever would like to work with {a space}.\n\n@@4235\n@@Join', leads: ['WhatIsYourName', 'WhatIsYourPhoneNumber', 'WhatIsYourEmailAddress', 'WhereAreYou', 'WhichDaysCanYouWork', 'WhatHaveYouDoneBefore'] },
    { key: 'AskWhoseHomeCouldEarn', by: '', after: 'WalkMembersThroughAJob', title: 'What would my home earn?', words: 'What @@Earn asks whoever has a home. The city and the bedrooms are asked first: they say which homes are like it.\n\n@@4235\n@@Earn', leads: ['WhichCityIsYourHomeIn', 'HowManyBedroomsHasYourHome', 'WhatIsYourName', 'WhatIsYourPhoneNumber', 'WhatIsYourEmailAddress', 'WhereIsYourHome', 'WhatShouldWeKnowOfYourHome'] },
    { key: 'AskWhoWantsOffers', by: '', after: 'WalkMembersThroughAJob', title: 'Book direct next time', words: 'What @@GuestList asks {a guest} who wants to hear from {a space}. Their yes is asked beside it, in words that are kept with it.\n\n@@4235\n@@GuestList', leads: ['WhatIsYourName', 'WhichAddressDoOffersGoTo', 'WhereWouldYouLikeToStay'] },
    { key: 'WhatIsYourName', title: 'Your name', by: '', words: '\n@@6683\n+@@LeadName\n@@28239' },
    { key: 'WhatIsYourPhoneNumber', title: 'Phone number', by: '', words: '\n@@6683\n+@@LeadPhone' },
    { key: 'WhatIsYourEmailAddress', title: 'Email address', by: '', words: '\n@@6683\n+@@LeadEmail' },
    { key: 'WhereAreYou', title: 'Where are you?', by: '', words: 'The city, or the neighborhood.\n\n@@6683\n+@@LeadPlace' },
    { key: 'WhichDaysCanYouWork', title: 'Which days can you work?', by: '', words: '\n@@7231\n@@DaysOfTheWeek' },
    { key: 'WhatHaveYouDoneBefore', title: 'What would you like to do, and what have you done before?', by: '', words: '\n@@6683\n+@@LeadDetails' },
    { key: 'WhichCityIsYourHomeIn', title: 'Which city is it in?', by: '', words: '\n@@6683\n@@28239' },
    { key: 'HowManyBedroomsHasYourHome', title: 'Bedrooms', by: '', words: '\n@@31794' },
    { key: 'WhereIsYourHome', title: 'Where your home is', by: '', words: 'The street and the number, if you like.\n\n@@6683\n+@@LeadPlace' },
    { key: 'WhatShouldWeKnowOfYourHome', title: 'Anything they should know', by: '', words: '\n@@6683\n+@@LeadDetails' },
    { key: 'WhichAddressDoOffersGoTo', title: 'Email address', by: '', words: '\n@@6683\n+@@LeadEmail\n@@28239' },
    { key: 'WhereWouldYouLikeToStay', title: 'Where would you like to stay, and when?', by: '', words: '\n@@6683\n+@@LeadDetails' }
  ]
};
