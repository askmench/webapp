# The Data: The Technology Behind Mench

Mench is a protocol: a few plain rules for writing down who says what about what, which every person, every program and every AI model can follow.
What do you want to see of it? Tick as many as you like.

[@PlainTextBecomesLinks](https://s3foundation.s3.us-west-2.amazonaws.com/m/3f71938c52ad9c51480c18ca44f3c906cb93b176559ef3f94218fc89ab35d818.mp4) A dark text document box appearing on a dark background, with text typing out and lines connecting to various symbols on the right.

#SeeTheTechnologyBehindMench @PlainTextBecomesLinks @MultipleChoice

## The Database Design of Mench

Exactly four tables.
**interactions** is the primary one. It remembers all that ever happened, one row after another.
The other three are its caches. They hold only what is active now, so that every page is fast:
- **active_entities**
- **active_intents**
- **active_links**
Photos and videos lie beside them, as files.

[@FourTables](https://s3foundation.s3.us-west-2.amazonaws.com/m/bedb5ff4dfa8ed1a5acdf5b8bac9d841495e54a9b4155178750cc0ef3563b447.mp4) A dark screen with a translucent menu showing lists of interactions, active entities, intents, and links.

#TheDatabaseDesignOfMench @FourTables

### Write everything in one place, one interaction after another

Everything that happens on Mench is one interaction: an entity, an intent or a link that is made, changed or removed. It is one row of the table **interactions**, written after the one before it and never changed.
An edit is a new interaction that takes the place of the one before, and a removal is an interaction too, so it is always known who wrote what, and when.
One thing is taken off Mench: what somebody was and wrote, when they ask to be erased. The interaction stays where it is, blank, and another says who asked.
Three more tables hold what stands now, to be read fast. They can be made again from the interactions at any time.

[@TheTableThatOnlyGrows](https://s3foundation.s3.us-west-2.amazonaws.com/m/92a380e16a9e40e2db84a2f8805071d726455056b3cc7bfb47c1d093d09623a3.mp4) A dark screen with a translucent menu showing a list of interactions with text and icons.

#WriteEverythingInOnePlace @TheTableThatOnlyGrows @Interactions @stats

### See what one interaction holds

Every interaction has the same thirteen fields:
- **id**, its number, and **time**, when it was written
- **entity_domain** and **entity_app**, the site and the app it was written through
- **entity_creator**, who wrote it: a member, a site, or the exact version of an AI model
- **entity_type**, what it is: an entity, an intent, a removal, or one of the types of link
- **entity_in**, **entity_out**, **intent_in** and **intent_out**, what it joins
- **num**, a number it carries, such as its place in a list
- **replaces**, the earlier interaction whose place it takes, or that it takes away
- **value**, its words

History shows them one by one, to whoever was given that action.

[@ThirteenFields](https://s3foundation.s3.us-west-2.amazonaws.com/m/922f9a0664172d708a541757e13d5013c2bce1cacffcc491721cadb1e5bf3a28.mp4) A dark screen with a translucent menu displaying text and fields about an id and time.

#SeeWhatOneInteractionHolds @ThirteenFields @InteractionType @history

### Keep what is active close at hand

What was changed or taken back is history. The three cache tables hold only what is active, so a page finds it at once.
The database changes them in the same moment as it writes the interaction, so they are never behind. They are copies: all three can be made again from the interactions, and every night they are compared with them.
What every page asks for is held in the server's memory as well, until an interaction touches it.

[@WhyAPageIsFast](https://s3foundation.s3.us-west-2.amazonaws.com/m/d7b7afe6800923c8a674b747c8f1708ab0bca60bf7d9fbe6b8c0c098f1c8085e.mp4) A software interface diagram with a main window connected to three smaller panels, with several greyed-out bars below on a dark background.

#KeepWhatIsActiveCloseAtHand @WhyAPageIsFast

### See how much is in it

On the last day of 2026 Mench held **6.5 million interactions**.
What was active of all that: **238,000 entities**, **524,000 intents** and **4.3 million links**.
A program reads the numbers of this minute at https://mench.com/api/v1/numbers

#SeeHowMuchIsInIt

## Join them with four kinds of link

A link joins two things. With intents and entities there are four directions, and one kind of link for each. Every kind has a few types, each an entity too. What a link is about is said by what it names, so a new type is hardly ever needed.

@Links:

- **Follows** (@Follows): Links between two entities: follows, memberships, blocks and the rest.
- **Views** (@Views): Links between a member and an intent: views, saves, votes and the steps of a walk.
- **Mentions** (@Mentions): Links between an intent and an entity it names: a plain mention, a limit, an assignment.
- **Ideas** (@Ideas): Links from one intent to another: replies, references and the steps of a tree.
- **Said One by One** (@SaidOneByOne): Lists in which what is said of one entity may be several things, each true by itself, such as the addresses an app is asked at. Each is a link of its own: add a second one beside the first. Several typed at once are taken one by one: what the link that places a list here says is the mark between two of them, a comma, or ↵ where each has a line of its own. Where it says nothing, a blank or a comma parts them.
- **Says of Two** (@SaysOfTwo): The fields and lists whose number names a second entity: the channel a listing does not qualify for, the project a person is paid in. Where an entity is merged into another, what they say of it follows.

[@FourKindsOfLink](https://s3foundation.s3.us-west-2.amazonaws.com/m/6a21237a1f2dcbc3bd8bcd9f1c0e21de88c79ced64ee18f14b74af956816e14a.mp4) Four horizontal rows of connected symbols representing follows, views, mentions, and ideas, with glowing particles moving along the connecting lines on a dark background.

#JoinThemWithLinks @FourKindsOfLink

## Say what a link means, with one mark in front of a name

A plain # leads on to an intent, and a plain @ names an entity. One character in front of the sign says something else: an answer, a limit, work given to somebody. These are all of them, to an intent and to an entity.

@Ideas:

- **Leads To** (@LeadsTo): An intent leads on to another: a #hashtag on a line of its own. Readers walk from intent to intent along these links.
- **Reply** (@Reply): An intent that answers another in public, written with +# and the hashtag.
- **Warning** (@Warning): An intent that adds context to another or disagrees with it, written with !# and the hashtag.
- **Report** (@Report): A member reported an intent to the moderators, written with ?#. Hidden.
- **Viewed All** (@ViewedAll): Limit: only members who have viewed every intent named with :# can read the intent.
- **Viewed Any** (@ViewedAny): Limit: only members who have viewed at least one of the intents named with ;# can read the intent.
- **Unviewed All** (@UnviewedAll): Limit: nobody who has viewed all the intents named with .# can read the intent.
- **Unviewed Any** (@UnviewedAny): Limit: nobody who has viewed any of the intents named with ,# can read the intent.
- **Intent Unview** (@IntentUnview)
- **Intent Copy** (@IntentCopy)

@Mentions:

- **Mention** (@Mention): An intent names an entity with a plain @Handle.
- **Locate** (@Locate)
- **Admin Entity** (@AdminEntity): An intent names an entity with _@ to let them read it, change its words and manage it, whatever its limits.
- **Block Entity** (@BlockEntity): An administrator blocked an entity from the platform. Hidden.
- **Report Entity** (@ReportEntity): A member reported an entity to the moderators, written with ?@. Hidden.
- **Includes All** (@IncludesAll): Limit: only members under every entity named with :@ can read the intent.
- **Includes Any** (@IncludesAny): Limit: only members under at least one of the entities named with ;@ can read the intent. Naming yourself makes it private.
- **Excludes All** (@ExcludesAll): Limit: nobody who is under all the entities named with .@ can read the intent. Its writer still can, and so can whoever it names with _@. Alone, it opens an intent to every other user. Alone, it opens an intent to every other member.
- **Excludes Any** (@ExcludesAny): Limit: nobody under any of the entities named with ,@ can read the intent. Its writer still can, and so can whoever it names with _@. Alone, it opens an intent to every other user. Alone, it opens an intent to every other member.
- **Entity Include** (@EntityInclude): An intent names an entity with +@ to add them to it, as a task adds the people it is given to: they set its status, check its steps and track time on it, and read it whatever its limits, unless one of them leaves them out. They do not rewrite it. On a step of a form it says what the answer is added to: the number given there is written as said of that entity.
- **Entity Exclude** (@EntityExclude)
- **Entity Notify** (@EntityNotify): An intent names an entity with *@ so that they are notified about it.

#SayWhatALinkMeans

## Rename anything without breaking a link

All of Mench shares one namespace: a hashtag belongs to one intent, and a handle to one entity.
A name is only a label. Mench keeps every reference by number, so when an entity or an intent is renamed, every place that references it shows the new name at once, and nothing else is changed. Its old address leads to the new one. The number is an address too: mench.com/@2738 opens @MENCH.

[@OneNameForVancouver](https://s3foundation.s3.us-west-2.amazonaws.com/m/de7f18e106a9b28286f1631bf89d6b8c89e443baa105c2897d22244dcd3e7374.mp4) A white circle with text connected to four surrounding cards against a dark blue background.

#RenameWithoutBreakingALink @OneNameForVancouver

## Decide who reads what, and who may do what

An intent is open to everyone until its writer says otherwise. What comes from an intent, a reply, an answer or a new version of it, is read by whoever may read the intent, until its writer says otherwise. Limit an intent later, and what AI models answered to it is limited with it. An entity is always open: its name, its picture and what it is. Only a photo or a video goes with the intents that show it.

[@WhoMayReadIt](https://s3foundation.s3.us-west-2.amazonaws.com/m/2ac6eed1770f3f12d21c7a37f4c56fda4185e266714e8b069d792b67360107c7.mp4) A yellow square with a hashtag symbol inside, surrounded by a dashed circular boundary and multiple floating symbols on a dark background.

#DecideWhoReadsWhat @WhoMayReadIt

### Choose your readers with one button

As you write, a button says who can read the intent: everyone, only you and administrators, or projects of yours, each with how many people could open it. Choose several to share it with all of them. Only this project leaves out the people of the projects under it. With Public, for a project, everyone can read it and it belongs to the projects you choose there, one or several. Your next intent starts with the same choice, on every device.
A reply starts with the readers of the intent it answers, and so does whatever is written inside an intent: the choices of a question, and the intent a new # name starts. The box under an intent says who reads your reply, and how many people that is. You can name an intent only if it is open to you.

#ChooseYourReaders @NewWho

### Limit an intent to a group

Put one of these marks in front of a name, and your intent opens only to some. The marks stay in the open: anyone can see that an intent is limited and by what, and not what it says.
- @IncludesAny only people under at least one of the entities you name
- @IncludesAll only people under all of them
- @ExcludesAny nobody who is under any of them
- @ExcludesAll nobody who is under all of them
- @ViewedAny only people who read at least one of the intents you name
- @ViewedAll only people who read all of them
- @UnviewedAny nobody who read any of them
- @UnviewedAll nobody who read all of them
The first four say who, the last four say when. Where you use both, both have to fit. An intent that says only who must not read it, or only when, opens to every other user, and to nobody who is not signed in, who may be the very person you leave out.
The first four say who, the last four say when. Where you use both, both have to fit. An intent that says only who must not read it, or only when, opens to every other member, and to nobody who is not signed in, who may be the very person you leave out.

#LimitAnIntentToAGroup

### Know who can open a limited intent

Its writer, the people it names, and the members of a group it names. Where it says only who must not read it, that is every other member. Nobody else reads its words, except an administrator of the site and whoever they gave that action, who can open any intent. Its hashtag is made at random, so its name tells nothing. Two marks let one more person in:
- @AdminEntity whoever runs the intent: they manage it, and read it whatever its limits say, even in a group that it leaves out
- @EntityInclude whoever does its work

#KnowWhoOpensALimitedIntent

### Write to one person, or to a few

A message is an intent limited to the people in its chat. To one person you share a project with, it is limited to whoever runs that project as well: the line over the box says so before you send it. Its photos and videos are kept locked, for whoever can read it.

#WriteToOnePersonOrAFew @Messages

### Keep private what is private

Your email and your phone number are shown to you and to the site's administrators. The key of a connection is locked, and never shown again, to you included. On which lists you stand, such as who came to a camp, is told to you, to whoever runs the list and to the site's administrators. Whom you follow is for everyone. Your credentials are locked with a key that only you have, and open in your own browser alone. The writer of an intent sees who read it, and what you read is shown to you.

#KeepPrivateWhatIsPrivate @PrivateValues @HiddenLinks @Credentials

### Know who may change what

You change what you wrote, and an entity you made. Where somebody else may change an intent of yours, Messages tells you that they changed, archived or removed it. Administrators are named on Mench, not in a setting: they hold the Superpower of Ideation, and lose its rights the moment it is taken back. A loop, an AI agent and a key may do no more than the member they act for. What only some members may do, such as merging two entities, is a key action. An administrator gives a member a superpower, which is for one thing and holds the actions that belong to it, or one action by itself, and Superpowers shows them all with who has each. One for the work of a project holds in the projects its holder is in. Removing asks twice.

#KnowWhoMayChangeWhat @SuperpowerOfIdeation @Superpowers

## Connect programs and AI agents

Whatever a person can read and write here, a program can too. It goes by the same rules, and may do no more than the member it acts for.

[@DoorsForPrograms](https://s3foundation.s3.us-west-2.amazonaws.com/m/6bce6bd44ff5be26619ea444773ed0a9e1774af03d0fa4e4a46064a827bdfaef.mp4) A central yellow and white split circle with symbols, connected by lines to rectangular document labels on a dark background.

#ConnectProgramsAndAIAgents @DoorsForPrograms

### Read Mench as a program

What is open answers without a sign-in, on every site:
/about.md: this page as plain text
/llms.txt: a short index for AI models
/hashtag.md: an open intent and all it leads to, as text
The address of an entity with .md after it: what it is, what is linked to it and the open intents about it, as text
/json/hashtag: the same as data
/@number and /number: an entity or an intent by the number it keeps for good
/api/v1/numbers: the newest interaction, and Mench in numbers

#ReadMenchAsAProgram @JSON

### Read and write from your own code

Make a key in API and send it with each request. Making one is for members who were given it, as Superpowers says. /api.md says how an intent is written and lists every endpoint with an example, /openapi.json says the same to tools, and the API answers at /api/v1.
An AI agent connects at /mcp and works as you, with no more than you may do. Other agents call this site at /a2a.

#WriteFromYourOwnCode @API

### Connect an AI agent to Mench

There are two ways to use an AI agent with Mench, and you can use both.
With partial access the agent comes to Mench. You give Mench a key of your own from the agent's maker, and the agent answers the intents where you reference it. It is shown that intent and what on Mench bears on it, and nothing of your chats with it elsewhere.
With full access Mench goes to the agent. You add Mench as a connector inside the agent's own app. You talk to the agent there, where it remembers every chat you had with it, and it searches, reads and writes Mench as you.
An agent such as Claude Code can also work here in your own browser. What it writes there is yours, and the history names that agent as the app it was done through.
Each of these two is for members who were given it, as Superpowers says.
The steps for each agent are in the replies to this intent, and on Context Server, which says by itself when one works.

#ConnectAnAIAgent @PartialAccess @FullAccess

## Read the code, or run a Mench of your own

Mench is open source. Nobody has to ask to read it, to change it or to run it.

[@AMenchOfYourOwn](https://s3foundation.s3.us-west-2.amazonaws.com/m/de7d12da491869c693f4e2539c73e7521cb41dd2da731337378b0c8f63044ce9.mp4) An animated video showing branching tree diagrams with symbols against a dark blue background.

#RunMenchYourself @AMenchOfYourOwn

### Read the code

Mench is open source under the AGPL-3.0 licence: https://github.com/askmench/webapp
It is plain Node.js and PostgreSQL, with no framework and no build step, so it can be read from top to bottom. AGENTS.md tells a person or an AI where to begin, and every push runs all of its tests.
Every file says the number of the entity it belongs to: `apps/43017.js` is of Guesty, and that number opens it here. The page of an app in Marketplace lists the files that are its own.

#ReadTheCode @GitHub

### Start a Mench of your own

Fork hands you everything a new Mench begins with as one file, and the code is open. The first member to join it is its administrator.

#StartAMenchOfYourOwn @fork
