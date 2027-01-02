# Keep Mench the source of truth, so anyone can see and change what it is

Before anything is shown, stored or decided.

#KeepMenchTheSourceOfTruth @Skills @MENCH @OpenSource

## Show nothing that is not an entity or an intent, so anyone can open whatever they see

Whenever something new is to appear on screen.

Every item, title and icon an app shows is an entity or an intent on Mench. It is put there first and shown from there, so whoever sees it can open it, read what it is, and change it where they may.
Shervin, 8 December 2026: "Nothing on screen is made from thin air." A list of words that no entity stands for is not an accepted difference.

#ShowNothingFromThinAir @Skills @MENCH @Interface

## Show every name, picture and description as Mench has it, so the site invents none

Whenever a part of the site stands for an entity.

A part of the site that stands for an entity shows that entity's own name, picture and description, read live. A list is the entities placed under another entity, in the order of the numbers on the links that place them: to change a list, change those links. When an entity is renamed, every place that shows it follows.
Every menu, row of tabs, filter, order, column and state is such a list. Shervin, 21 December 2026: "All the main menus, or any type of menu which represents a form of a decision tree, should be mapped on Mench."

#NameEverythingFromMench @Skills @MENCH @Menus

## Write every instruction the site works by as a skill, so it can be read and improved without touching the code

Whenever the code would tell a model, an agent or a person how to do something.

Every instruction Mench works by, to an AI, to an agent or to whoever builds Mench, is a skill: an intent that references @Skills, the project it belongs to, and each entity it is about. The code finds it by the hashtag it was born with, fills in the values it names, and does as it says. The code holds none of its words.
A skill's title says what it is for. The lines under the title say when it applies. After the first empty line comes what it says.
The code states only what a skill has to hold for the site to work: the values it fills in and the names it reads a reply by. A change that would lose one of them is refused where it is made, with the reason.
Asked for by Shervin, 22 December 2026.

#WriteEveryInstructionOnMench @Skills @MENCH @AIHarness

## Put every entity the code names on Mench, so nothing is known to the code alone

Whenever the code has to name something.

Whatever the code names, an app, a field, a kind of link, a choice, a text, is an entity on Mench with a name, a picture and a description of its own. The code knows it by its number, or by the handle it was born with, and says nothing else of it.
Mench Tests looks for each of them on Mench every day and says which is missing.
Asked for by Shervin, 22 December 2026.

#PutEveryEntityTheCodeNamesOnMench @Skills @MENCH @MenchTests

## Title every intent so that its title alone says what it is for

Whenever an intent is written, by a person, an AI or the site.

The first line of an intent says what the intent is for: what its writer wants to say, ask, decide or get done. It is not a topic, and not the first words that came to mind. Whoever meets the title alone, in a list or as a hashtag, knows why the intent exists.
Shervin, 22 December 2026: "the title of the note is the intention behind that note, to explicitly make it clear what that note's about."

#TitleEveryIntentByWhatItIsFor @Skills @MENCH @IntentHashtagSuggestion

## Keep everything in the Mench tables, as entities, intents and the links between them

Whenever something new has to be kept.

There is no new table and no new column. A thing is an entity or an intent. What happens between them is a link: one intent leading to another, an entity named in an intent with the rest of the line as its value, a member's view of an intent, one entity following another. A setting is a field of a profile. A new kind of event is an entity that a link names, never a new type of link.
How to choose: who or what is an entity, such as a person, a company, a home or a product. Why somebody says, asks or does something is an intent, such as a message, a task, an order or an invoice. What happens between two of them is a link. A link says one fact, and where a fact joins two things the link joins them: its text never stands in for one of them. What a server remembers is a copy of Mench that follows it, and nothing else. What may stand outside Mench at all is a copy, a key of one device, or something on its way to Mench: each is listed with its reason in onlymench.test.js, which fails where the code keeps anything more. It fails too where a list of words is typed in the code, and where two facts are packed into one link.
Shervin, 10 December 2026: "The Mench tables are the only data structure you have to store stuff."
Shervin, 31 December 2026: "The entire knowledge in the world can be communicated as intents or entities, or the links between them, and there's nothing else to it."

#KeepEverythingInTheMenchTables @Skills @MENCH @Marketplace

## Add to Mench and never change or delete what it holds

Whenever something on Mench is to change.

A change is a new interaction that names the one it replaces. Nothing is updated in place and nothing is deleted, so what anything was, who changed it and when can always be read. One thing is taken off it: what somebody was and wrote, when they ask to be erased. The interaction stays where it is, blank, and another says who asked. There is one way to write: the database's own function for it. Everything else the database keeps is a copy made from the interactions, and can be made again.

#AddToMenchAndNeverRewriteIt @Skills @MENCH @OpenSource

## Read from memory what the site uses all the time, and refresh it the moment Mench changes, so no page waits and none shows what was

Whenever the site reads names, menus, texts or skills to do its work.

Names, menus, texts, skills, sites, models, conversations and counts are read from Mench once and kept in memory. Whatever is written is told to that memory before anything kept is handed out, and what it touches is read again: at once for whoever wrote it, within a second for everybody else. What takes long to put together is shown as it was while it is made anew, so nobody waits for a reading but the first. Should anything ever not have been told, all of it is read again behind whoever asks once it is five minutes old.
What a member has just written, and who may read what, is never served from an old copy.
Shervin, 22 December 2026: "they must be cached and updated once every 5 or 10 minutes or so (and not constantly read from the database to slow the codebase down)."
Shervin, 31 December 2026: "If a certain logic is used frequently, it needs to be cached locally but still synchronized with the Mench interactions"

#ReadMenchFromMemory @Skills @MENCH @BackgroundView

## Keep one order for every reader, written once on Mench

Whenever a list is shown.

The order of a list is written on Mench, once, and every reader sees the same. Nothing sorts a list differently for one page or one person unless that person asked for another order.

#KeepOneOrderForEveryReader @Skills @MENCH @Menus

## Follow every rename, so no text names what no longer goes by that name

Whenever a handle or a hashtag changes.

A rename is one interaction, of the entity or the intent that is renamed, and nothing else is written, changed or offered with it. Whatever references it does so by its number, in an intent, in a description and in what a link says, and shows the new handle or hashtag at once. A name that says the same word, as New Entity does beside Entities, is a name of its own, and is renamed by itself.
Shervin, 31 December 2026: "If an intent or entity is renamed, only that item should be renamed, and all the references (because they reference the intent and entity ID) should immediately adopt the new handle or hashtag."

#FollowEveryRename @Skills @MENCH @Words

## Open every entity and intent by its number too, so an address never breaks

Whenever an address is made or shared.

A handle and a hashtag can change; a number never does. An address written with the number leads on to the name the entity or the intent goes by today.

#OpenByNumberAsWellAsName @Skills @MENCH @API

## Say all of what Mench is in one tree of intents, and keep it up to date

Whenever something a member can do is added, changed or ended.

#about, at mench.com/about, is the full account of Mench, for people and for programs: an intent, and every intent it leads to. A change that adds or ends something a member can do says so there at the same time, in the intent it belongs to or in a new one. Every other document points to it instead of saying it again.
Shervin, 15 December 2026: "reference mench.com/about where we give a further full insight on that about page to all the bots."
Shervin, 22 December 2026: "form a note tree, where all the notes of the about are referenced on Mench as a form of a unified tree that explains Mench."

#SayAllOfMenchOnAbout @Skills @MENCH @OpenSource

## Make every entity and every intent a context, read from Mench as it stands now

Whenever something an AI model is to know has to be found, kept or shown.

The context of an entity is what Mench links to it: what it is, what it stands under, its values, what stands under it, and the intents that reference it. That it wrote an intent, made it or pinned it brings nothing: only a reference does, so every intent says itself whose context it is part of. The context of an intent is its words, the pictures and videos it shows, the intents it leads to, and the entities all of them name. Both are read when they are asked for, so a change on Mench is a change of the context, and what an AI model learns goes back as entities and intents.
What an AI model is told follows the references of the intent that asks, and nothing else: an intent it leads to brings its whole tree, and an entity it references brings what it is, the intents that reference it and what stands under it, as far as its member chose. Beneath that it is told what the links of @WhatBelongsTogether say of those intents. Nothing is built beside the protocol to manage context.
An agent, a project, a loop, a repository or a key gets no store of its own: it is an entity, and what it knows is what is linked to it. An AI model is told only what everybody who reads its answer may read.
Shervin, 22 December 2026: "Mench, as a context manager, enables every single source to become a context (based on its current references to other sources and other notes), and every note to become a context as well (for the sources, the text in it, and the media in it)."
Shervin, 26 December 2026: "make sure that the context of a given entity is only the intents that they are explicitly referenced in, and not the intents that they are the creator of."

#MakeEveryEntityAndIntentAContext @Skills @MENCH @Context

## Keep the types of link few, so each of them keeps its meaning

Whenever something new has to be kept.

A type of link says how two things are connected. A new one is added only where none of those there are can say it, and only @Shervin adds one, by hand: the database refuses it from anybody else.
What a link is about is said by what it names: a field with its value, the intent it answers, the entity it stands under, the list an intent stands on. What is said of an entity is an Include from the field that says it, and an intent stands on a list by a List Intent that names the list. What other links say already is not written again: the newest message of a conversation is the reply with the latest moment, and a private reply is a reply that only some may read.
Shervin, 25 December 2026: "We should not be adding link types so easily because these are such precious elements of the whole system."

#KeepTheTypesOfLinkFew @Skills @MENCH @Links

## Tie what a connection brings in to that connection alone, so that one change says who reads it

Whenever something comes in from another service.

- Each entity an import makes stands under its connection and under nothing else, and each intent names that connection alone. The connection stands under its site, its projects and whoever made it. So who reads what it brought in is changed in one place.
- A person, a home and a reservation are entities. A message, a review, a task and a saved reply are intents. A conversation is a thread: each message is an intent of its own, in the name of whoever sent it.
- What comes in through two connections is one entity.
- Every field an import fills is on Mench before the first import, so it is known what everything will be tied to.
- A new connection begins with the most its service allows, which is read and write where it takes a change. Its member takes from that, kind by kind: nothing, read, or read and write.
- How often it is read is no setting: as often as the service bears, and at once where the service says that something changed.

Decided by Shervin between 9 and 11 December 2026.

#TieWhatAConnectionBringsToItAlone @Skills @MENCH @Connectors
