# Build Mench by the rules its owner set, so every change keeps to them

Before anything about Mench is changed, by a person or an AI. Each rule is an intent under this one.

#BuildMenchByTheseRules @Skills @MENCH @OpenSource

## Keep Mench the source of truth, so anyone can see and change what it is

Before anything is shown, stored or decided.

#KeepMenchTheSourceOfTruth @Skills @MENCH @OpenSource

### Show nothing that is not an entity or an intent, so anyone can open whatever they see

Whenever something new is to appear on screen.

Every item, title and icon an app shows is an entity or an intent on Mench. It is put there first and shown from there, so whoever sees it can open it, read what it is, and change it where they may.
Shervin, 8 December 2026: "Nothing on screen is made from thin air." A list of words that no entity stands for is not an accepted difference.

#ShowNothingFromThinAir @Skills @MENCH @Interface

### Show every name, picture and description as Mench has it, so the site invents none

Whenever a part of the site stands for an entity.

A part of the site that stands for an entity shows that entity's own name, picture and description, read live. A list is the entities placed under another entity, in the order of the numbers on the links that place them: to change a list, change those links. When an entity is renamed, every place that shows it follows.
Every menu, row of tabs, filter, order, column and state is such a list. Shervin, 21 December 2026: "All the main menus, or any type of menu which represents a form of a decision tree, should be mapped on Mench."

#NameEverythingFromMench @Skills @MENCH @Menus

### Write every instruction the site works by as a skill, so it can be read and improved without touching the code

Whenever the code would tell a model, an agent or a person how to do something.

Every instruction Mench works by, to an AI, to an agent or to whoever builds Mench, is a skill: an intent that references @Skills, the project it belongs to, and each entity it is about. The code finds it by the hashtag it was born with, fills in the values it names, and does as it says. The code holds none of its words.
A skill's title says what it is for. The lines under the title say when it applies. After the first empty line comes what it says.
The code states only what a skill has to hold for the site to work: the values it fills in and the names it reads a reply by. A change that would lose one of them is refused where it is made, with the reason.
Asked for by Shervin, 22 December 2026.

#WriteEveryInstructionOnMench @Skills @MENCH @AIHarness

### Put every entity the code names on Mench, so nothing is known to the code alone

Whenever the code has to name something.

Whatever the code names, an app, a field, a kind of link, a choice, a text, is an entity on Mench with a name, a picture and a description of its own. The code knows it by its number, or by the handle it was born with, and says nothing else of it.
Mench Tests looks for each of them on Mench every day and says which is missing.
Asked for by Shervin, 22 December 2026.

#PutEveryEntityTheCodeNamesOnMench @Skills @MENCH @MenchTests

### Title every intent so that its title alone says what it is for

Whenever an intent is written, by a person, an AI or the site.

The first line of an intent says what the intent is for: what its writer wants to say, ask, decide or get done. It is not a topic, and not the first words that came to mind. Whoever meets the title alone, in a list or as a hashtag, knows why the intent exists.
Shervin, 22 December 2026: "the title of the note is the intention behind that note, to explicitly make it clear what that note's about."

#TitleEveryIntentByWhatItIsFor @Skills @MENCH @IntentHashtagSuggestion

### Keep everything in the Mench tables, as entities, intents and the links between them

Whenever something new has to be kept.

There is no new table and no new column. A thing is an entity or an intent. What happens between them is a link: one intent leading to another, an entity named in an intent with the rest of the line as its value, a member's view of an intent, one entity following another. A setting is a field of a profile. A new kind of event is an entity that a link names, never a new type of link.
How to choose: who or what is an entity, such as a person, a company, a home or a product. Why somebody says, asks or does something is an intent, such as a message, a task, an order or an invoice. What happens between two of them is a link. A link says one fact, and where a fact joins two things the link joins them: its text never stands in for one of them. What a server remembers is a copy of Mench that follows it, and nothing else. What may stand outside Mench at all is a copy, a key of one device, or something on its way to Mench: each is listed with its reason in onlymench.test.js, which fails where the code keeps anything more. It fails too where a list of words is typed in the code, and where two facts are packed into one link.
Shervin, 10 December 2026: "The Mench tables are the only data structure you have to store stuff."
Shervin, 31 December 2026: "The entire knowledge in the world can be communicated as intents or entities, or the links between them, and there's nothing else to it."

#KeepEverythingInTheMenchTables @Skills @MENCH @Marketplace

### Add to Mench and never change or delete what it holds

Whenever something on Mench is to change.

A change is a new interaction that names the one it replaces. Nothing is updated in place and nothing is deleted, so what anything was, who changed it and when can always be read. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The interaction stays where it is, blank, and another says who asked. There is one way to write: the database's own function for it. Everything else the database keeps is a copy made from the interactions, and can be made again.

#AddToMenchAndNeverRewriteIt @Skills @MENCH @OpenSource

### Read from memory what the site uses all the time, and refresh it the moment Mench changes, so no page waits and none shows what was

Whenever the site reads names, menus, texts or skills to do its work.

Names, menus, texts, skills, sites, models, conversations and counts are read from Mench once and kept in memory. Whatever is written is told to that memory before anything kept is handed out, and what it touches is read again: at once for whoever wrote it, within a second for everybody else. What takes long to put together is shown as it was while it is made anew, so nobody waits for a reading but the first. Should anything ever not have been told, all of it is read again behind whoever asks once it is five minutes old.
What a member has just written, and who may read what, is never served from an old copy.
Shervin, 22 December 2026: "they must be cached and updated once every 5 or 10 minutes or so (and not constantly read from the database to slow the codebase down)."
Shervin, 31 December 2026: "If a certain logic is used frequently, it needs to be cached locally but still synchronized with the Mench interactions"

#ReadMenchFromMemory @Skills @MENCH @BackgroundView

### Keep one order for every reader, written once on Mench

Whenever a list is shown.

The order of a list is written on Mench, once, and every reader sees the same. Nothing sorts a list differently for one page or one person unless that person asked for another order.

#KeepOneOrderForEveryReader @Skills @MENCH @Menus

### Follow every rename, so no text names what no longer goes by that name

Whenever a handle or a hashtag changes.

A rename is one interaction, of the entity or the intent that is renamed, and nothing else is written, changed or offered with it. Whatever references it does so by its number, in an intent, in a description and in what a link says, and shows the new handle or hashtag at once. A name that says the same word, as New Entity does beside Entities, is a name of its own, and is renamed by itself.
Shervin, 31 December 2026: "If an intent or entity is renamed, only that item should be renamed, and all the references (because they reference the intent and entity ID) should immediately adopt the new handle or hashtag."

#FollowEveryRename @Skills @MENCH @Words

### Open every entity and intent by its number too, so an address never breaks

Whenever an address is made or shared.

A handle and a hashtag can change; a number never does. An address written with the number leads on to the name the entity or the intent goes by today.

#OpenByNumberAsWellAsName @Skills @MENCH @API

### Say all of what Mench is in one tree of intents, and keep it up to date

Whenever something a member can do is added, changed or ended.

#about, at mench.com/about, is the full account of Mench, for people and for programs: an intent, and every intent it leads to. A change that adds or ends something a member can do says so there at the same time, in the intent it belongs to or in a new one. Every other document points to it instead of saying it again.
Shervin, 15 December 2026: "reference mench.com/about where we give a further full insight on that about page to all the bots."
Shervin, 22 December 2026: "form a note tree, where all the notes of the about are referenced on Mench as a form of a unified tree that explains Mench."

#SayAllOfMenchOnAbout @Skills @MENCH @OpenSource

### Make every entity and every intent a context, read from Mench as it stands now

Whenever something an AI model is to know has to be found, kept or shown.

The context of an entity is what Mench links to it: what it is, what it stands under, its values, what stands under it, and the intents that reference it. That it wrote an intent, made it or pinned it brings nothing: only a reference does, so every intent says itself whose context it is part of. The context of an intent is its words, the pictures and videos it shows, the intents it leads to, and the entities all of them name. Both are read when they are asked for, so a change on Mench is a change of the context, and what an AI model learns goes back as entities and intents.
What an AI model is told follows the references of the intent that asks, and nothing else: an intent it leads to brings its whole tree, and an entity it references brings what it is, the intents that reference it and what stands under it, as far as its member chose. Beneath that it is told what the links of @WhatBelongsTogether say of those intents. Nothing is built beside the protocol to manage context.
An agent, a project, a loop, a repository or a key gets no store of its own: it is an entity, and what it knows is what is linked to it. An AI model is told only what everybody who reads its answer may read.
Shervin, 22 December 2026: "Mench, as a context manager, enables every single source to become a context (based on its current references to other sources and other notes), and every note to become a context as well (for the sources, the text in it, and the media in it)."
Shervin, 26 December 2026: "make sure that the context of a given entity is only the intents that they are explicitly referenced in, and not the intents that they are the creator of."

#MakeEveryEntityAndIntentAContext @Skills @MENCH @Context

### Keep the types of link few, so each of them keeps its meaning

Whenever something new has to be kept.

A type of link says how two things are connected. A new one is added only where none of those there are can say it, and only @Shervin adds one, by hand: the database refuses it from anybody else.
What a link is about is said by what it names: a field with its value, the intent it answers, the entity it stands under, the list an intent stands on. What is said of an entity is an Include from the field that says it, and an intent stands on a list by a List Intent that names the list. What other links say already is not written again: the newest message of a conversation is the reply with the latest moment, and a private reply is a reply that only some may read.
Shervin, 25 December 2026: "We should not be adding link types so easily because these are such precious elements of the whole system."

#KeepTheTypesOfLinkFew @Skills @MENCH @Links

### Tie what a connection brings in to that connection alone, so that one change says who reads it

Whenever something comes in from another service.

- Each entity an import makes stands under its connection and under nothing else, and each intent names that connection alone. The connection stands under its site, its projects and whoever made it. So who reads what it brought in is changed in one place.
- A person, a home and a reservation are entities. A message, a review, a task and a saved reply are intents. A conversation is a thread: each message is an intent of its own, in the name of whoever sent it.
- What comes in through two connections is one entity.
- Every field an import fills is on Mench before the first import, so it is known what everything will be tied to.
- A new connection begins with the most its service allows, which is read and write where it takes a change. Its member takes from that, kind by kind: nothing, read, or read and write.
- How often it is read is no setting: as often as the service bears, and at once where the service says that something changed.

Decided by Shervin between 9 and 11 December 2026.

#TieWhatAConnectionBringsToItAlone @Skills @MENCH @Connectors

## Write who did what on every interaction, so it can always be traced

Before anything is written on Mench.

#WriteWhoDidWhatOnEveryInteraction @Skills @MENCH @Views

### Write what a person asks for as that person, not as the site

Whenever a person asks for something to be done on Mench.

The person who asked is the creator of the interaction, whoever or whatever carried it out. The site writes in its own name only what nobody asked for: its own upkeep.

#WriteWhatAPersonAsksForAsThem @Skills @MENCH @OpenSource

### Write an AI's change as that AI, its model and its exact version

Whenever an AI writes or changes something.

What an AI wrote is written by the entity that stands for its exact model, and names the person who asked. So who did what, with which version and when, can always be read.

#WriteAnAIsChangeAsThatAI @Skills @MENCH @AIModels @AllModelVersions

### Say on every interaction which app it was made through

Whenever anything is written or looked at.

Every page of Mench is an app, and every interaction names the app it was made through. The app says where a thing was done. It is never a permission.
Shervin, 12 December 2026: "Apps are used for everything on Mench."

#StampTheAppOnEveryInteraction @Skills @MENCH @Marketplace

### Publish nothing in a person's name that they have not read or asked for

Whenever words are published for somebody.

What an AI drafts for a person is a draft of theirs until they read it and publish it themselves, or until they ask for it to be published. What was written in their name is then listed for them, so they can read and change it.
What the site itself says, its icons and what About says are asked for once, for all of them, and written in the name of its owner.
Shervin, 25 December 2026: "From now on, write new sentences of the site, its icons and About's notes in my name."

#PublishOnlyWhatItsAuthorHasRead @Skills @MENCH @AIModels

## Let Mench decide who may see and do what, never a setting on the server

Whenever something is open to some and not to others.

#LetMenchDecideWhoMay @Skills @MENCH @Projects

### Read who is an administrator from Mench, so no setting on the server names them

Whenever something only an administrator may do is asked for.

An administrator is an active human who holds the superpower of Ideation, which Mench says by a follow. What it lets somebody do is divided into key actions. Each can be given by itself, or with one of the other superpowers, which is for one thing and stands under the key actions it gives: whatever is for some and not for others asks for its action, and never whether somebody is an administrator.

#ReadAdministratorsFromMench @Skills @MENCH @SuperpowerOfIdeation

### Include by following and leave out by blocking, everywhere on Mench

Whenever a list, a menu or an app is for some and not for others.

Who sees something is whoever follows what stands for it, or is placed under it. Who is left out is whoever is blocked from it. It is said on Mench by these two links and in no other way: a list has a Block to what it leaves out, and no link that places something says that it is not there. The Block a member presses is their own, and every list they are shown goes by it. What a left menu holds is what is placed under it, and nothing else adds to it or takes from it.
Shervin, 10 December 2026: "the same logic we want to apply throughout Mench."

#IncludeByFollowingAndLeaveOutByBlocking @Skills @MENCH @Follow @Block

### Let the writer of an intent choose who reads it

Whenever an intent is written or shown.

An intent is open to everyone unless its writer limits it. An intent limited to somebody is read by them alone, wherever it would appear: in a list, a search, a count or an answer of an AI.

#LetTheWriterChooseWhoReads @Skills @MENCH @Projects

### Let nothing that acts by itself do more than its member may

Whenever a loop, an agent or a key acts for a member.

A loop, an agent and an API key do only what their member may do, and none of them opens a member's credentials. What would change something outside Mench is put before the member, who approves it.

#ActWithNoMoreThanAMembersRights @Skills @MENCH @Loops @API

### Let access go down to every project under a project, so nobody has to be added twice

Whenever something is kept to a project, or somebody may do something in one.

Whoever is in a project opens what is kept to it and to every project under it, down to one that is closed. Whoever runs a project runs every project under it: its members, its settings, and who its tasks are given to, their dates and their status.
It does not go up. Whoever is only in a project below reads the intents kept to the project above, and opens nothing else of it.
One file of the code says so (spaces.js), and every screen and every check asks it. None works it out again.
Shervin, 22 December 2026: "access control is also transferred through hierarchies"

#LetAccessGoDown @Skills @MENCH @Projects

### Keep on a phone only what its member may read, and stop showing it once Mench has not been reached for days

Whenever a phone app keeps something, so that it works without signal.

A phone app holds a copy of a few intents and entities, with the links between them: what its member needs these days, and may read. The copy can be thrown away and made again, so Mench stays the one place where anything is kept. The phone keeps no setting, no list and no word that Mench does not hold.
What is done on the phone is written on Mench through the same code as on the site, as the member, with the rights they have at that moment, and with the time it was done.
A right that is taken back ends on the phone as well. A copy that has not reached Mench for as many days as @DaysAPhoneShowsItsCopy says is not shown any more, and signing out takes it off the phone.

#KeepOnAPhoneOnlyWhatItsMemberMayRead @Skills @MENCH @API

### Write by email and by text only to whoever wants it, so that what Mench sends arrives

Whenever an email or a text goes out to somebody.

The services that carry an email or a text watch how many bounce and how many are reported. Once it is too many they carry nothing more, and nobody gets the code to sign in.

- A list of people is written to by whoever made it or runs it, and by nobody else. A loop and an agent write to nobody their member may not write to.
- Everything but a code to sign in can be stopped with one press, and a text with the word STOP.
- An address that took no mail, or reported some, is left alone. Only a code to sign in still goes to one that reported.
- A long list goes out in steps: the first hundred, then the rest once it is clear that they arrived.
- Each email and each text is of a kind its reader can see and stop. A new kind stands under @EmailsYouGet from its first day.

Decided by Shervin, 6 and 12 December 2026.

#WriteOnlyToWhoeverWantsIt @Skills @MENCH @SendToList @EmailsYouGet

## Speak in words Mench holds, and call each thing by one name

Whenever the site says something.

#SpeakInTheWordsOfMench @Skills @MENCH @Words

### Make every text the site says an entity, so it can be reworded without touching the code

Whenever the site shows a label, a heading, a sentence or a message.

Every text of the site is an entity under @Words. Rename the entity and the site says the new words, for everyone. The code names the text by its handle.

#MakeEveryTextAnEntity @Skills @MENCH @Words

### Call an entity an entity, an intent an intent, a project a project, and an AI model an AI model

Whenever something new is named or written about.

An entity is anything with an @handle: a person, a company, a place, an app, an AI. An intent is anything with a #hashtag. A group of people who work together is a project, whether it was called a team, a project, a workspace or a company before. An AI that answers is an AI model. Everything that happens on Mench is an interaction, and taking one back is a removal.
Agreed with Shervin on 18 and 27 December 2026. No new text, handle or name uses the words these took the place of.

#CallThingsByOneName @Skills @MENCH @Projects @AllModelVersions

### Let a reference decide what Mench does with an intent, never a word in it

Whenever the site acts on an intent.

Nothing a member writes in plain words sets anything off: the word "rank" ranks nothing and the word "email" sends nothing. An entity the intent references does, such as AI Ranking or Email Answer. Words that come from an outside service, such as the statuses of a PMS, are turned into entities once, where they come in.

#LetAReferenceDecideAndNeverAWord @Skills @MENCH @AICommands

### Find what Mench already holds before a rule moves, so nothing that worked stops

Whenever what decides something changes.

Before a rule moves from the code to Mench, or from one entity to another, everything written under the old rule is found first. Either it is given the new reference, or it goes on being read as it was written. Two such moves on 13 December 2026 each stopped something that had worked.

#FindWhatIsThereBeforeMovingARule @Skills @MENCH @MenchTests

### Leave English unsaid, and reference any other language

Whenever an intent is written or translated.

English is the language an intent is in when it says nothing. An intent in another language references that language.

#LeaveEnglishUnsaid @Skills @MENCH @Languages @English

### Show an intent as it was written, with each picture where the intent names it

Whenever an intent is shown.

Every reference reads as its writer typed it. Markdown in its words shows as what it means: bold, a heading, a list, a quote, a table. What only looks like Markdown stays as it was typed, and a line left empty begins a paragraph. In a list of intents a title is plain words. A photo or a video shows at the place in the words where it is referenced.

#ShowAnIntentAsItWasWritten @Skills @MENCH @Interface

### Say what Mench calls a thing by its entity, so that renaming one entity changes it everywhere

Whenever a text of the site, a menu or an instruction says what Mench calls a thing.

The words Mench speaks in, such as intent, entity, project and AI model, are the entities under @Terminology. A text of the site never types one of them. It holds a place for it, and what that entity is called today stands there. One entity is behind every form of a word, so renaming it changes one and several, small and capital, at once.
A name that says the word, as New Entity does beside Entities, is a name of its own, and is renamed by itself (https://mench.com/FollowEveryRename).

#SayATermByItsEntity @Skills @MENCH @Terminology

### Give each name to one thing alone, with at least one letter in it

Whenever a handle or a hashtag is made or changed.

All of Mench has one list of handles and one of hashtags. A name belongs to no project and to no site, so it leads everybody to the same thing.

- An app and an intent both open right after the slash, as in mench.com/Name. So no intent takes the name of an app, and no app that of an intent.
- A name has at least one letter. One of digits alone would be taken for the number of something else.
- No name is fixed. Whoever may change the thing may change what it is called. Every reference follows, and the old address leads on to the new one.

Decided by Shervin between 6 and 10 December 2026.

#GiveEachNameToOneThingAlone @Skills @MENCH @URLStructure

### Say of Mench and of Genie only what is true today, wherever everybody reads it

Whenever a home page, About or a description says what something does, or how much of it there is.

A home page promises nothing that cannot be done on that day, and gives no number that nobody counted. What is planned is said as planned, or left out. Where something ends, its sentence goes the same day.

The home page of talktogenie.ai, and any other that speaks for a company, is changed once its owner has read the new words.

Asked for by Shervin, 28 December 2026.

#SayOnlyWhatIsTrueToday @Skills @MENCH @GenieHome

## Spend AI tokens with care, and only the member's own

Before anything asks an AI.

#SpendAITokensWithCare @Skills @MENCH @AIHarness

### Let members bring their own AI, so Mench itself pays for none

Whenever an AI could be used.

Every question to an AI is asked with the key of the member it is asked for, or with one that another member shares with their project or gave to the agent that answers. It is never the site's own. What the site would do with an AI on its own account is done without one, or not at all: a text's language is worked out by a program, and a translation is for members who connected an AI.

#LetMembersBringTheirOwnAI @Skills @MENCH @AIModels

### Spend no token on what a fixed rule can decide

Whenever something has to be chosen, matched or checked.

Which model answers, which memory applies, which skill fits, and whether a guardrail holds something back are decided by fixed rules, which cost nothing and decide the same way every time. An AI is asked only for what no rule can do.
Every use of an AI is written on Mench, with what it was for.

#SpendNoTokenARuleCanSave @Skills @MENCH @AIHarness

### Write on each answer what it took, so a member's total is true

Whenever an AI has answered.

The tokens an answer took in and gave out, and what they cost, are written on the answer itself. A member's total is the sum of these, so it can be checked by anyone who may read them.

#WriteOnEachAnswerWhatItTook @Skills @MENCH @AIModels

### Keep one entity for one AI model

Whenever a new model is added.

A model is one entity, listed under the app of its maker. A model Mench already holds is never written a second time, whatever it is called this time.

#KeepOneEntityForOneModel @Skills @MENCH @AllModelVersions

## Keep secrets secret, and every other setting on Mench

Whenever a key, a password or a member's private detail is involved.

#KeepSecretsSecret @Skills @MENCH @Connectors

### Keep two settings on the server, and everything else on Mench

Whenever something would be set on the server.

The server is told where its database is and holds one key of its own, which signs every session and opens every private value. That key is never changed or deleted: everything private would be lost with it. Everything else is on Mench: who the administrators are, each site's texts, and every outside service as a connection a member made, its credentials kept as private values.
Agreed with Shervin on 12 December 2026.

#KeepTwoSettingsOnTheServer @Skills @MENCH @Connectors

### Show a private value to nobody it is not for

Whenever an email address, a phone number, a credential or a limited intent is read.

A private value is shown to the member it belongs to and to whoever they let read it. It never appears in a log, a test, a commit or an answer of an AI. On which lists somebody stands is told to them, to whoever runs that list and to administrators, and whom they follow to everybody. A credential is opened one at a time, by its member, signed in on the site: never by a key, an agent or a loop.

#ShowAPrivateValueToNobodyElse @Skills @MENCH @Connectors

### Never put a key, a password or an address of the database in the code, which anyone can read

Before anything is added to the repository.

The code of Mench is public. A key, a token, a password or a database's address that is written there is known to everyone from that moment, and stays in its history. What needs one asks Mench for the connection a member made.

#NeverPutASecretInTheCode @Skills @MENCH @OpenSource @GitHub

### Never share the database: a Mench of one's own starts from a fork

Whenever somebody wants a copy of Mench or of its data.

A fork carries the structure and the basic entities and skills, and nothing of any member. The database itself is reached by the server alone.

#NeverShareTheDatabase @Skills @MENCH @fork

## Make every screen behave the same way, so what is learned once holds everywhere

Whenever a page, a window or a list is built.

#MakeEveryScreenBehaveTheSame @Skills @MENCH @Interface

### Confirm in a second step before anything is taken back

Whenever something is removed, undone or ended.

Removing, ending or taking back is asked twice. The second step says what will happen and to what.

#ConfirmBeforeTakingAnythingBack @Skills @MENCH @Interface

### Close a window by its X only, so nothing typed is lost to a stray press

Whenever a window opens over the page.

A press beside a window does nothing. The window closes by its X, or when what it was opened for is done.

#CloseAWindowByItsX @Skills @MENCH @Interface

### Open one window at a time, and ask for it once

Whenever a press opens a window.

The press shows at once that the window is on its way. Pressing again does nothing until it is there. A window that opens while another is open takes its place, unless it was asked for from inside it.

#OpenOneWindowAtATime @Skills @MENCH @Interface

### Show organisations with square pictures and everyone else with round ones

Whenever a picture of an entity is shown.

The shape says at a glance whether an entity is a company, a site or an app, or a person.

#ShowOrganisationsSquareAndPeopleRound @Skills @MENCH @Interface

### Let a list go on by itself as it is read, with nothing to press for more

Whenever a list is longer than the page.

The next part of a list is there before its end is reached. No button asks for more.

#LetAListGoOnByItself @Skills @MENCH @Interface

### Give every app one kind of address, so each link says what it opens

Whenever the address of an app is written, read or shared.

What an app opens on stands behind it as Mench calls it: an entity with its @, an intent by its hashtag, and both where the app takes both. So /context/@MENCH, /documents/about, and /tasks/ with a project and then a task. The @ is written as it is, never as %40. What else was chosen comes after a question mark. A link that was written another way before still leads there, and its reader sees the address as it is written now.
Shervin, 26 December 2026: "Apps can either take intents or entities as their inputs, and when they take an entity as their input, the URL would be /apphandle/@entityhandle"

#GiveEveryAppOneKindOfAddress @Skills @MENCH @Interface @URLStructure

### Pin only apps to a left menu, so every entry of it opens something

Whenever an app can come into a left menu, in whatever way.

An app is a page or a window, something to open. A connector, a skill and a loop are not, so only an app stands in a left menu, a member's or a site's. What has no page is not offered there, cannot be pinned, and is not shown where a menu still holds it. An app that opens on an intent or an entity stands there with that one.
Shervin, 27 December 2026: "only apps with the view function are allowed to be pinned to the left menu"

#PinOnlyAppsToALeftMenu @Skills @MENCH @LeftMenu @Marketplace

### Keep every page in one column, so it reads as one simple list

Whenever a page, or something on a page, is laid out.

The left menu stands at the far left of the window on every page, and beside it the page: one column, as wide as @WidthOfAPage says. What is left of a wider window stays free at its right. That is better than a page split in two.

What is on a page stands in it the same way everywhere:

- One thing to a line: intents, entities, what a search found, listings, people, reservations, files.
- What belongs to something stands under it, never beside it: the menu and the lists of somebody under who they are, what was said to an intent under the intent, what a form made under the form.
- Small squares stand as many to a line as fit: the apps, photos, a number with its name.
- A list with a menu of its own is as wide as @WidthOfAWidePage says. A home page, Tasks, whose lines have columns, a month, and what has a column for each day or each field have all that the menu leaves. A sheet has the whole window.
- An app with two tabs has them on the line of its name, at the right end of it, and what begins something new stands right beside the name.

On a phone it is the same column, and nothing runs past the edge.
Before a page goes live it is looked at on a wide screen, a laptop, a tablet and a phone. How the code does each is in `docs/site.md`, under What a page does with its width.

#KeepEveryPageInOneColumn @Skills @MENCH @Interface

### Let every handle lead to its entity, wherever it is shown

Whenever a page shows the handle of an entity.

A press on a handle opens the entity that goes by it: in a list, on a card, in a window, in a line that says what was done. The page sees to it by itself, so a handle is written as any other text (`page/handles.js`).

- In a row that opens something else, the handle stands under the name, by itself, and is a press of its own. The rest of the row opens what it opens.
- A button that does something, and a list to choose from, say a name and no handle: there a press does what the button says.
- A word with an @ before it that nobody on Mench goes by stays a word.

#LetEveryHandleLeadToItsEntity @Skills @MENCH @Interface

### Say in one line which skills, loops and goals an app has, and to administrators alone

Whenever a page tells its reader that a skill, a loop or a goal has to do with what it shows.

Over every app a single line says how many of each are in play there. It is one line on a phone too, and ends in dots where there is no room for more. A press opens it on all of them.

- Only whoever has the key action @MayReadSkillsInPlay sees it: administrators, and whoever they give it to. Nobody else is told that there is any.
- What the line over the app says already is not said again further down. Where an app has more to say of one, such as what its last run came to, it does so with `linkedLine` (`page/inview.js`): a line of the same kind, which opens on the rest.
- What somebody works with is no such line: which skill a draft of Genie goes by, for whoever answers the guest, or that a loop of their own could not do its work.

Shervin, 31 December 2026: "make sure that initial notification is not more than one line, with a brief overview of what it's been linked to", and "only to give this notification to super admins and no one else".

#SayWhatIsLinkedInOneLine @Skills @MENCH @Interface

### Show a change at once, and save it behind

Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.

What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.

- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.
- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.
- What is read from the server never takes back what was changed after the reading began.
- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what an AI model says, what another service took. It says that it is waiting.

One shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.
Shervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."

#ShowAChangeAtOnce @Skills @MENCH @Interface

### Draw every menu inside an app like the first one, with the filters and the search on one line

Whenever an app has tabs, tabs under its tabs, or a list that can be narrowed.

What somebody learned in one app holds in the next.

- Every row of tabs looks like the first, in every app: the tab that is open is underlined in yellow.
- What belongs to a tab stands below the row of tabs, and nothing of it above.
- What narrows a list is one line: the filters first, and the search at its end.
- Wherever homes are chosen, the list has a search and the same two filters: whether Genie is on, and whether the PMS keeps the home active.

Decided by Shervin, 26 and 31 December 2026.

#DrawEveryMenuInAnAppAlike @Skills @MENCH @Interface @Menus

### Keep the left menu as its reader left it, with one number beside each entry

Whenever the left menu or the bar at the foot of a phone is changed, and whenever an app is added to it.

- Open or folded is the choice of whoever reads, kept for them on every device. No press on an entry changes it.
- It is as high folded as it is open, so no entry moves.
- Beside each entry stands one number: how many wait for the reader, or how many there are. Which of the two, and of what, is said by where the app stands under @MenuNumbers. The number follows what it counts within seconds.
- On a phone it is the bar at the foot: the entries first, in the order of the menu, then the reader's own picture, then the plus at the far right for whoever has it. Each has the same room, and no line stands between them.
- Where the bar of a phone cannot show every entry at once, the whole menu comes up from it, with a search. Where every entry is in sight there is no handle, and nothing comes up.
- What stands in it, and in which order, is said on Mench for each site, and never in the code.
- Reset to default is there only while a menu differs from its default. It asks once, then the window closes and the default is back.
- The title of a widget begins with its number, and its plus stands at the far right.
- Whoever was given it changes a menu, and nobody else.

Decided by Shervin between 9 and 31 December 2026.

#KeepTheLeftMenuSteady @Skills @MENCH @LeftMenu @MenuNumbers

## Keep the code small, plain and tested, so anyone can follow it

Whenever the code of Mench is changed.

#KeepTheCodeSmallAndPlain @Skills @MENCH @OpenSource @GitHub

### Make the code as small and as fast as it can be, and keep it so

Whenever the code of Mench is changed.

What Mench says is not said in the code. What no longer runs is taken out. What two parts do is written once. A page asks the database for as little as it can, once.
Shervin, 22 December 2026: "simplify the codebase and minimize it as much as possible to make it efficient and faster."

#MakeTheCodeAsSmallAsItCanBe @Skills @MENCH @OpenSource

### Name an app's own files by the number of its entity, so a rename never moves them

Whenever a file is added.

Every file belongs to one entity on Mench, and says which by its number. What is one entity's own, an app's, a list's, a command's, begins its name with that number and lies in `apps/`: `apps/43017.js` is of Guesty. What the whole site stands on keeps a name that says what it does, and its first line is the address of its entity: `// https://mench.com/@4341 Interactions`.
So a file leads to its entity, and an entity to its files: its text at `/@Handle.md` lists them, and so does the page of an app. `layout.test.js` takes no file that says nobody's number, and Mench Tests asks every fifteen minutes that both sides still hold.
Shervin, 15 December 2026: "for me as a human, I can always know which file on the server is mapping to which app on Mench."

#NameAnAppsFilesByItsNumber @Skills @MENCH @Marketplace

### Add no framework, no build step and no dependency the owner did not ask for

Whenever something could be brought in from outside.

Mench is plain JavaScript and plain SQL, run as it is written. What it needs from others is five small packages. Anyone who can read the language can read all of it.

#AddNoFrameworkAndNoBuildStep @Skills @MENCH @OpenSource

### Test every change, beside what it tests, before it goes live

Whenever the code of Mench is changed.

A test lies beside the file it tests. All of them run before a change is pushed and again on every push. What only a live site can show, Mench Tests looks at by the clock.

#TestEveryChangeBesideWhatItTests @Skills @MENCH @MenchTests

### Push a change knowing that it goes live by itself, and that others push too

Before a change is pushed.

What is on the main branch goes live by itself within a quarter of an hour, together with what others pushed, so that the site restarts once for all of it. What cannot wait, a repair of what is broken, is put live by hand: `git push origin origin/main:live`. Several people and agents push to the main branch every day, so fetch what they pushed first, put your change on top of it, and run the tests again. Say in the commit what changed for whoever uses the site, who asked for it and when, and which AI wrote it. Afterwards wait for what the checks on GitHub say of it (`npm run pushed` waits for them), and mend what failed before anything else: every push after it fails too, whoever made it, and each failure is mailed to the owner. Read the server's log, and open what you changed. Never rewrite the history of the main branch.

#PushKnowingItIsLive @Skills @MENCH @GitHub

## Keep each app the way its owner decided, so that no change undoes another

Before the page of an app is changed.

What was decided about one app is an intent here, which references that app. So the page of the app leads to it, and so does the line over the app that says what is in play there.

Read the one of an app before you change its page. What is decided next is written there the same day. What holds for every page is said elsewhere (https://mench.com/MakeEveryScreenBehaveTheSame).

#KeepEachAppAsItWasDecided @Skills @MENCH @Marketplace

### Keep Tasks so plain that whoever cleans a home finds their own work at once

Before the list of Tasks, a task or its calendar is changed.

- It opens on My Tasks. Over the list stands the search, and nothing else.
- A new task is written in a window that a press opens, never in fields on the page.
- A task has one box at its left, and nothing else stands in line with it. One that begins and ends on the same day shows that day once, with its hours.
- What is for whoever runs Mench shows to them alone: which skills are in play, Pin to Left Menu and Copy Hashtag among the three dots, and changing the day with a press in the list. Everybody else changes the day in the task or from its three dots.
- Whoever has a task can leave it. That is the word, on every button and in every text.
- Its calendar opens on the week. On a phone the whole week is on the screen, with a title on each task.

Decided by Shervin, 31 December 2026.

#KeepTasksPlain @Skills @MENCH @tasks

### Keep Messages to what waits for an answer, with everything else one press away

Before the list of Messages or a conversation is changed.

- It opens on what is pending, whichever page somebody comes from. A conversation is pending, done or snoozed, and there is no tab for all of them.
- On the line of its name stand the plus that begins a message, right beside the name, and pending, done and snoozed at the far end, as Tasks has its own. On a phone too.
- What narrows the list stands under Filters. The page itself has no menu of projects, people or agents. At the end of that line stands the search: it looks through what is done and snoozed as well. What somebody looks for again and again is a view of their own, behind the plus.
- Genie, or any other agent, stands in the list as a person does, once it wrote to somebody or was written to. Nothing is put at the top by hand.
- What an AI model, an agent or a loop reports by itself is never pending. What asks for a yes, or went wrong, is.
- A guest whose task is done is pending again until somebody wrote to them, or said that it is done.
- What somebody did stands between the messages as what it was: a task given, a mention, a payment. It is never written anew as a message. Once read, it stays.
- Everything that was said and done with one person or one guest is one conversation, in the order it happened.

Shervin, 31 December 2026: "the messages become a very clean base where the focus is really on just the new inbound pending messages".

#KeepMessagesToWhatWaits @Skills @MENCH @Messages

### Keep the window New small, so that the words come first

Before the window an intent is written in, or one of its menus, is changed.

Room is scarce there, above all on a phone.

- The lines of its menus are low and their letters small. A second level opens as one column.
- A menu of one column has no headline, since the button that opened it says what it is. The two lists of Reply stand beside each other, on a phone too. A long list of projects begins with a search.
- What an entry is, its information button says, in the words of its description and nothing more. Resting on the entry itself opens nothing.
- The settings of a form stand with its reference, under the words, and go when the reference leaves the words. They have no X, and neither has a picture that is referenced. Pictures stand in the order of their references.
- The button says New and nothing behind it: an intent is what one writes here.

Decided by Shervin between 12 and 24 December 2026.

#KeepTheWindowNewSmall @Skills @MENCH @New

### Count and show the homes Genie is on for, in every app about homes

Whenever an app counts or lists something of homes, such as reviews, reservations, guests or channels.

To turn Genie on for a listing is the first step of working with it here. So what an app counts, and what it shows as it opens, is of the homes Genie is on for. The others are one press away, in a filter that says so.

The number beside the app counts the same homes as its page.

Decided by Shervin, 11 December 2026.

#CountTheHomesGenieIsOnFor @Skills @MENCH @GenieActivated @Listings @Reviews @Reservations @People @Channels

### Open the page of an entity on what it follows, with its mentions next and its views last

Before the page of an entity is changed.

Under who or what it is stands one row of lists: its followings first, then its followers, its mentions, and its views last. The page has no link to its context, which has an app of its own.

Whoever made or runs the entity can put its lists in another order, with Customize Menu among the three dots.

Decided by Shervin, 28 and 31 December 2026.

#OpenAnEntityOnWhatItFollows @Skills @MENCH @Entities

### Keep Payout Monitor to what is still to come: how much, by when, and why

Before the page of Payout Monitor or of another tab of Financials is changed.

- What is still to come stands first, on every one of its tabs: in one bar, then by listing, by days and over time. The lists stand under it. What the reservations ahead bring in is a part of it, and no tab of its own.
- When a payout is due is said by skills: one for each channel, and those of a project, which come first. What differs from one reservation to the next is said by a field of the PMS, with the default its listing has there. It is read from the PMS alone, and no list of it is kept here.
- It counts from the day somebody said, and opens on all from that day on. Nothing that began before it is counted anywhere.
- One that was canceled and still owes something counts. A press shows how much of it all is confirmed and how much canceled. One whose stay ended before it got a home counts no more.
- What was done about a payout is written right on it, as an intent. What changed since somebody last looked stands over the numbers.
- No loop makes tasks of overdue payouts by itself. It takes somebody who begins one.
- Money is told from the total payout of the PMS down to the homeowner payout of the PMS, which is what a home really earned. What comes off between them is told each by itself: what the channel keeps, taxes, cleaning fees and what the management keeps. All of it adds up to the total.
- Cash Flow goes by the same numbers, and says what it does not know: what is overdue, what was not booked yet, what is a guess. Financials has no tab for taxes.

Decided by Shervin, 30 December 2026 to 1 January 2027.

#KeepPayoutMonitorToWhatIsOwed @Skills @MENCH @PayoutMonitor @CashFlow

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
