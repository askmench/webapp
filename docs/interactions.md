# The interactions, and what stands on Mench

Of https://mench.com/@4341 (Interactions).

How an entity, an intent and a link are written, read, changed and counted, whatever the app. What Mench is, in full: https://mench.com/about

Everything that happens on Mench is an interaction, and is one row of `mench.interactions`: an entity or an intent is written, changed, tied to another, or taken back. Nothing else is written, nothing written is changed, and all that Mench shows is made from these rows.

**The database holds four tables.** `mench.interactions` is everything that ever happened. The other three hold only what is active, so that a page finds it at once: `mench.active_entities` and `mench.active_intents` each entity and intent as it is now, `mench.active_links` every link that stands. The database keeps them as each interaction is written (`mench.project` in `db/schema.sql`), deletes from them what is removed or replaced, and can make them again from the interactions alone (`mench.rebuild`). SQL names a table in full. In the code, `mench.entities(q, …)`, `mench.intents(…)`, `mench.links(…)` and `mench.interactions(…)` ask the four (below).

## Reading Mench

**A number in place of a name**. An entity opens at `/@` and its handle or its id, an intent at `/` and its hashtag or its id: `/@43017` leads on to `/@Guesty`, and the page replaces the address with the name Mench gives today. A handle and a hashtag always hold a letter, so a number is never one. `/profile/<id>` and `/intent/<id>` lead the same way, and so do `GET /api/entity/<id>` and `GET /api/intent/<id>`, which answer `{ moved: <the name> }` as they do for a name an entity or an intent had before. An intent its reader may not open is not named: it shows as limited under its number (`api.entity` and `api.intent` in `server.js`).

**One way in the code to read it and to write on it**: `interactions.js`. `mench.entities`, `mench.intents`, `mench.links` and `mench.interactions` each take which rows (`{ entity_in: 5, entity_type: INCLUDE, alone: true }`), which columns, in what order and how many; `mench.write`, `mench.writeAll` and `mench.takeBack` append. The types of link stand in the statement itself and every other value beside it, so that an index that holds a few types alone is found. Its first lines list every word it takes, and https://mench.com/ReadAndWriteMenchInTheSameWords shows them at work. One table is read beside another under `with`: by who or what a link ties (`{ u: 'entity_out' }`), or by any column of each, with rules of its own (`{ l2: { on: { intent_in: 'intent_in' }, entity_type: MENTION } }`). Under `newest` stands how many of a table alone are taken before anything is read beside them, or how many for each of a list. `mench.several` asks several questions of one shape at once, `mench.counts` gives numbers of one moment, and `mench.blank` takes what an interaction says off it, for whoever it is about. What it cannot say (a tree walked in one question, a question asked of what another found) stays in SQL: `node tools/interactions.js --rest` lists each of them.

The `id` of an interaction is the identity of whatever the interaction created (entity 1 is interaction 1), so ids are never renumbered and have gaps. No interaction carries a hash (Mench is not published, so nothing has to be proved to anyone). What keeps it is the database itself: a guard refuses to change or delete an interaction once it is written, and one function, `mench.append()`, writes every interaction, one at a time.

**One thing is taken off it**: what an interaction says, when whoever it is about asks for it. `mench.takedown()` writes an interaction that says who asked and through which app, and then blanks the value; the interaction keeps its number, its time and what it tied together. A password its owner deletes goes that way (`apps/5840354.md`), and so does all of somebody who asks to be erased (`apps/7663199.md`).

An interaction has thirteen columns, and each that names an entity begins with `entity_`: `entity_domain` is the site it was made on, `entity_creator` who made it, `entity_type` what it is, `entity_in` and `entity_out` the entities it ties together, as `intent_in` and `intent_out` are the intents. The three tables of what is active call them the same. `entity_app` is the app it was written through: the id of an entity under `@apps`, or 0 for none, which is every interaction written before that day and what the server writes at its own start. `mench.append_via(app, ...)` takes the app first and then what `mench.append()` takes; `mench.append()` is the same with no app. An app that is not an entity is written as 0 and never refuses an interaction. Like every other column but a sealed value, it cannot be changed once written.

**Its time is when it was written, with one exception.** What a member did on a phone without signal is written when the phone is connected again, by `mench.append_at(moment, app, ...)`, and its time is when they did it (`apps/3901682.phone.js`). Its `id` stands where it was written, so what came since is always asked by `id`, and never by the time.

**An interaction is an entity, an intent, a removal, or a link of a type that stands under one of the four kinds** (`@Follows`, `@Views`, `@Mentions`, `@Ideas`). The database refuses every other (`mench.typed` in `db/schema.sql`, code `MT001`). **A new type is never the way to keep something new**: only whoever made the kinds adds one to them (`MT003`), and what a link is about is said by an entity it names (`#KeepTheTypesOfLinkFew`). The kinds hold the types Mench began with (`linktypes.test.js` holds the code to laying no other, `@TestTypesHeld` Mench to those that stand under a kind). A type stays where it is for as long as a link of it stands (`MT002`). Removing it takes its links along: each is removed first, then the type, in one change. So whatever was written of a type that is gone is removed as well.

**A link joins what its kind joins** (`mench.joins`, code `MT004`): under `@Follows` two entities, under `@Ideas` two intents, under `@Mentions` an intent and an entity it names, and under `@Views` an entity and an intent, with whatever else it says of the two. So two entities are never tied by a type of `@Views` or `@Mentions` (one is pinned to a menu with Pin Entity, `PIN_ENTITY`), and what is said of an intent that has no type of its own is List Intent, with the list it stands on (`listed.js`): an intent somebody follows stands on the list Follow, one they took out of their menu on the list Block. The database refuses anything else, whoever writes it, and a test that stands in for it does too (`tools/standin.js`).

Mench Tests looks at the types of all links that stand every fifteen minutes (`@TestTypesHeld`), and `GET /api/interactions?compare=1` says them beside the caches, and under "ends of links" whether every link that stands joins what its kind does.

**Two types rest on Mench alone** (`mench.rests` in `db/schema.sql`): `@Email` and `@SMS`, the emails and the texts that went out. Each is a link of two entities, from whom it went to (the site, where the address is nobody's yet) at which one it was: a kind of `@EmailsYouGet`, a sign-in code (`@LoginCode`), or the app that sent it. The site writes it once it went (`wentOut` in `apps/7817864.reach.js`), with nothing of what it said and no address. What goes to a list is kept with its sending (`apps/7817951.js`). No cache holds one and no count counts one; History and My Data read their interactions.

**A change is one interaction.** A link that takes the place of another names it in `replaces`: a line of an intent whose value changed, a member's own field, a field an import read again (`addMany` in `apps/3900164.pmsimport.js`). History shows it as one line, from this to that. Only what is gone, with nothing in its place, is taken back by an interaction of its own.

**A rename is one interaction too, because a reference is a number.** Renaming an entity or an intent writes its new version and nothing else. Whatever references it holds its number, which nobody can change, and shows the name it goes by today:

| What names it | How that is written | Where the name comes from |
|---|---|---|
| the words of an intent | `@2738` and `#114452`; the links of the intent say which are references (`publish.js`) | put back each time the intent is shown (`lookup` and `named` in `publish.js`) |
| the picture and the description of an entity | `@{2738}` and `#{114452}`, in braces, since no link says there what is a reference and what is room #1205 | the cache holds what a reader sees: `mench.append()` turns a name into the number (`mench.by_number`), `mench.project()` the number into the name (`mench.by_name`), and a rename says the new name in the caches of all that name it (`mench.renamed`) |
| a link that says something by an entity | `@2738` at the beginning of its value (`named.js`) | read when it is shown |
| a sentence of the site | `{project}` and `{@Skill}` (`apps/7780728.js`) | what that entity is called |

So no code turns a name into a number by itself, and a description is read from `mench.active_entities` as it reads. An entity merged into another is shown by the other's name, and one that is gone by the last it had. A name nobody ever went by is words, and stays as it was written: whoever takes it one day is named by it from the next start of a server (`sweep` in `apps/31912.refnames.js`), which gives their number to all descriptions that name somebody by a name still. No interaction says that a description reads otherwise since a rename, so the pulse asks which do, and tells the server's memory (`naming`, `apps/4341.pulse.js`).

**What a link is about is said by an entity it names, and never by a type of its own** (`listed.js`). A setting, a state or a note needs an entity, and whoever renames that entity renames what is said:

- **Of an entity**, by placing it under what is said of it: an Include link whose `entity_in` is what is said and whose `entity_out` is whom it is said of. `num` is a second entity it names or a place, `value` the rest. "`@AIAgentBudget` is said of the agent, the amount its value" is such a link. What only its member and administrators may read is a field under `@PrivateValues`. A second entity follows a merge where the field is on the list `@SaysOfTwo`.
- **Of an intent**, by putting it on a list: a link of the type `@ListIntent` (a hidden one), `entity_out` the list, `entity_in` for whom or for what it stands there, the intent in `intent_in` or `intent_out` (the other one says within which), `num` and `value` the rest. "The task stands on `@Finished` for the member" is such a link.
- **Of what a list leaves out**, by a Block from the list to it: an app from `@apps`, a kind of intent from `@feed`, an entry or a widget from a left menu, somebody from the space they made and left, a member from an AI feature they turned off. What is in a list is placed under it, and no link that places something says that it is not there (`leftOut` in `listed.js`, `blocked` in `entities.js`). The Block a member presses on an entity is their own, and says nothing of anybody else's lists.
- **Of two entities**, by a type that says how they are connected and a value that references the entity that says what for, by its number (`@123`), which no rename changes. Two listings with one price, two that close one another's calendar, two that are one rental unit and two under one lease are four values of Include, and not four types; who wrote the link is where it comes from (`apps/3900242.md`). An entity's page and History say such a value by the handle its entity has today (`@MirrorPricing`). A project under another is an Include whose value is `@SubProject`, a name that comes from another a Follow whose value is `@NamedAfter`.
- **That something was looked at**, by a person, a loop or a job: View Entity and View Intent.

**One link says one thing.** Two entities are tied once by each type, so that nobody stands twice in a list, and what else there is to say has a list, a field or a place of its own: how many characters an answer was told is the number of its link and what that cost the value (`apps/7723776.context.js`), the card of a deposit, the sum and the customer at Stripe are three links (`apps/7966811.deposit.js`). Where a list says several things of one entity that are each true by themselves, such as the addresses an app is asked at, it stands under `@SaidOneByOne` and each is a link (`onebyone.js`); `values` of `entities.js` has them all. `onlymench.test.js` fails where a value is written of several parts, or read in pieces, and names the few that are one thing to everybody: a stretch of time, an amount with its currency, a text.

**What tells one link from another of the same type is said the same way** (`named.js`): its value names an entity by its number, with the rest after it. Who runs a space (`@TeamRolesAdministrator`), whose key paid for an
answer (`@AskedWithOwnKey`), what became of a message Genie read (`@GenieAnswerSent`), what a document was read from (`@KnowledgePage`). Those that stood nowhere yet stand under `@WhatLinksSay`: rename one, and every link that says
it says it in the new words; open one, and it lists them. A value typed by hand with a handle is kept by the number (`apps/31912.js`), and shown with the handle again.

What a member does with a press has its type: Follow, Mute, Vote Up, Vote Down, Save, Pin.

`/stats` shows the totals and every type of link with its count, read from Mench's own type tree and checked as often as Mench says (see "What things are called"). The links of a type that is gone are counted with the removals.

## A locked copy, every night

Every interaction is copied each night into the bucket the site keeps its files in, by one server (`apps/7880109.js`, the job `@JobNightlyCopy`; an administrator makes one at once in Background View). The copy holds the interactions and nothing else: all that Mench shows is made from them.

- **In blocks.** The interactions of 50,000 numbers in a row are one file, named by its place and the SHA-256 of its lines. A night is a list of files. A block that says what it said the night before is not written again, so a night costs what came since, and each night stays there to be opened, for as many days as `@DaysACopyIsKept` says. An interaction that was changed by hand shows: its block is written anew, beside the older one.
- **Locked.** Each file is compressed and locked with a key made from the site key before it leaves the server, and opens only under its own name. The files lie in the folder `copies/`, under a name made from the site key, outside the folder whose files are handed to everyone.
- **Proved.** The night's list and one block are read back and held against what Mench said, and what the pages read is made again from every interaction and compared (`mench.compare`). Two tests say what came of it: `@TestRecordsCopied` and `@TestRecordCaches`.
- **Not for good.** After the copy of a night the ones that are too old are deleted, each with the blocks only it names, so whoever was erased is gone from the copies as well by then. Nothing is deleted while the newest night is not in the bucket, nor where a list does not open. The key of the bucket has to be allowed `s3:DeleteObject`: where it is not, the log says so at the start, and the case `@TestFilesKept` fails.
- **Back.** `node tools/restore.js s3://<bucket>` (or a folder that holds `copies`) opens the last night and checks every file of it; a date opens that night; `--into` writes it into the empty database `DATABASE_URL` names. It takes the same `MENCH_SITE_KEY`: without it nothing opens. A night from before somebody was erased holds them still. Where their request is in it, the job erases them again by itself, since their day has passed; whoever asked later than that night is erased again by hand.

## Intents inside an intent

An intent that leads on to another, by a `#hashtag` in its words (a Next link), holds that intent inside it. One rule says how open:

> **An intent is open where you came to read it, and one line where you pass it by.**

| Where it is read | What shows of the intents inside it |
|---|---|
| On its own page | Each one open: its words, its photos, and what it leads on to in turn as one line each |
| As the only reply to the intent being read | Open too: the one answer is what its reader came for |
| Everywhere else: a feed, a profile, a search, the conversation above an intent, one reply of several | One line each, its title: five of them, and how many more |
| A walk (`@Start`) not begun yet | None, only how many steps it has. Its writer, and whoever may change any intent, can open them |

- **Kept on Mench.** The list `@IntentsInside` holds the three places, and each place holds the choice that counts there, `@IntentsOpen` or `@IntentsClosed`: move one, and every page follows. An intent that references `@IntentsOpen` or `@IntentsClosed` says so for itself wherever it is read, a walk too. A walk's `References` name its steps to its writer alone, and only its writer is offered to read it as one document.
- **One line for each, the same open and closed.** A toggle, its title, its reference as it is written with what the line says of it, and whose it is where somebody else wrote it. A press on the line opens it where it stands and closes it again; a press on its words or its hashtag goes to it. The line along the side of an open one closes it too, from however far down, and its title comes back into view.
- **As deep as a reader likes.** The intents inside one that is opened are lines in turn, read when they are pressed, and nothing moves from under the pointer. An intent is never shown inside itself: where it leads back to one it stands in, the reference is a link. The same intent referenced twice shows where it is referenced first.
- **Remembered while the page is open**, for each view: gone to an intent and back, what was open is open. Nothing of it is written to Mench.
- **A question's answers** (`@SingleChoice`, `@MultipleChoice`) are the intents inside it, each with a Choose beside its title. A poll's options are the poll.
- **Nothing said twice.** A line about an entity that the outer intent says word for word (`@ToDo`, who asked an AI) is not said again in each intent inside it.
- **What a reader may not open** shows its hashtag and a lock, and nothing else of it is sent.
- **How much.** Of an open one, 1,500 characters, or 280 where a list shows it open because its writer says so, with Show more in place. The lines stand under a preview however much of the words is shown. A list sends titles only, and an intent is read when it is opened: `GET /api/intent/<hashtag>?inside=lines` gives one intent with its intents as lines, `?inside=all` with all of them open.
- **Expand all, Minimize all.** One light gray line above the first of two or more, there once their reader has opened or closed one.
- **Only a plain `#`.** What a reply answers (`+#`) stands above it, and a copy's original (`=#`) or a limit (`:#` and the rest) is not what an intent says. A site's home page, Focus, a document and chats read intents their own way.
- **Code.** `apps/7766231.js` (the rule, and what of an intent's intents is sent; `present(rows, { embeds: 'page' | 'only' | 'else' })` says where they are read), `bodyOf`, `embedBlock` and `rich` in `page/intents.js`, `.emb` in `web/styles.css`.

## An app referenced can be loaded beside its reference

A reference to an app leads to the app's entity, as every other reference does. Right after it stands a second, smaller link, Load app, which says that the entity is an app and loads it. An app that opens on an intent is loaded with the intent that names it: `/forms/<hashtag>` beside `@Forms`, `/tasks/<hashtag>` beside `@Tasks` (`APP_OPEN` in `apps/6287.js`). Any other live app is loaded at its own page, and one that is a tab of another at its tab. The page reads both from `/api/legend` (`appsOnIntent`), by the handle the app has today.

- **Where.** An intent's title and words, on its page, on cards, in the intents shown inside them and on the card a pointer opens. Not in a walk, a message, a task or Documents, which draw the reference alone.
- **Left out.** A reference with a mark (`;@` and the rest), an app that needs a superpower for whoever does not hold it, the pages that sign in and out, and the entities whose address is the intent itself (`@Intent`, the walk).

**What an app reads beside itself**. `@ToDo` is no app: it is the entity that makes an intent a task, and Tasks reads it. Mench says so with a Follow: the app follows the entity, the value of that link being `@AppReads`. Load app beside such an entity loads that app with the intent. So beside an intent's `@ToDo` it opens that task in its window over Tasks. Another such link, from any app that opens on an intent to any entity, adds one with no change to the code; taking the link back ends it. An app's own handle is never taken by this.

## What a change sets off is a list

`@WhatAChangeSetsOff` holds what can happen (an intent is written or changed, a message is sent, a task is written, changed or commented on, or stands otherwise, a guest writes, an AI model is done, a connector is requested, somebody asks to be erased, or is to be), and under each stands what is done then, in its order: the AI models it names are asked, somebody is emailed, a phone is told, Genie AI reads it. Whoever writes says only what happened, `await after('WhenATaskIsWritten', { site, me, done })` (`apps/7931624.js`), so a new way to write sets off the same as the others. Taking a work off a list ends it there; placing one under another does it there too, where what happened has what the work needs. The works themselves are code (`sets` in `server.js`). What sets nothing off (an import, an AI's own answer, a rename) is named with its reason in `apps/7931624.test.js`, which fails where a file writes an intent without a word about it.

What somebody is told in Messages needs no work: it is read from Mench as it stands (`@ActionsThatCount`). A loop that starts when a reservation changes stands in the same list, and is done by `apps/3904406.starts.js`.

## Nothing is decided by a word

What the site does hangs on an entity, on a list of them, or on what an intent references, and never on the words something is called by. Renaming an entity changes what is read on the screen and nothing else; moving it to another list changes what the site does. Where a word of another service has to be understood, one intent says what it means here, a line for each meaning (`#KnowWhatOtherServicesMean`; `theirwords.js`): that a listing is live on a channel, that an AI maker is out of credit or was asked too often, that somebody on WhatsApp wants no more messages, where the mail before begins in an answer, that a page asks for a person. A service with many words of its own has a skill to itself, and a line of it references the entity a word stands for (`booked through @Airbnb: ... airbnb* ...`, `#KnowWhatGuestyMeans`): a channel added there is known from the next read on. What a thing is for is told by its name the same way: which list a new AI model goes on (`#TellWhatAModelIsForByItsName`). Such a table names an entity and says nothing of it, so no AI model is told it as context. `wordsdecide.test.js` reads every file and fails where a new word decides something; what it lets stand is listed there with the reason (a format, a word this code writes itself, how something was written long ago).

What a member keeps for themselves is on Mench too, so it is there on every device (`apps/5736774.keeps.js`): the emoji they used last, the phone their calls ring on, how wide a menu is, which menus and projects they folded, whether Model Arena hides the names. Each is a link from what it is about (`@FoldedMenus`) to the member, whose value names the thing chosen by its number and nothing else (`@7661209 1`, folded), so it follows the thing however it is called, and a choice changed is one link. Whether a chat has something unread is read from the views of its messages. One browser keeps only how its own screen stands: which menus are folded, light or dark before the page is drawn, and a copy of names it can read again.

**A type of link is known by its entity, not by its sign.** The sign a type is written with (`;@`, `+#`) is the cover of its entity, changed there like any cover. From then on the box somebody types in, the lock beside a reference and whatever is written go by the new sign, and what was written with the one before goes on being read as that type, as long as no other type wears it (`readTypes` in `publish.js`).

## What day it is

A time on Mench is what the clock on the wall says there (`2026-12-25 16:00`), and names no zone. So whatever asks whether it is past, which month it is or when a period began asks the clock of the place, and only there (`zones.js`).

- **A space** says its time zone in Spaces, beside its currency and its language: an Include from `@SpaceTimeZone` to the space whose value is the zone's name (`America/Los_Angeles`). One that says none goes by the nearest space above it that does, and where none does, by the site's: the value `@SpaceTimeZone` has itself under `@PlatformDefault`.
- **A home** goes by the time zone its PMS says it stands in (a room that says none, by its multi-unit's), and only without one by that of a space its connection is shared with.
- **By the space's clock:** when the periods of its payroll begin and end and which period work and reimbursements fall in, and which month its invoices from Genie are for and when that month is over.
- **By the home's clock:** which checkouts get a cleaning and which cleanings are over (Task Mapper), the day a supply order is for, the day the task of an unassigned booking is due, and where in their stay a guest is, which is what Genie may tell them by.
- **By the site's clock:** the day an invoice through PayPal is made and the day it is due ("14 days"), from when it is late, and in the left menu the events still to come and what AI models cost today and this month (`zones.today`).
- **By the reader's own:** what a page counts for whoever reads it (who is staying now, how soon somebody arrives).

## Photos and videos

**Every photo and every video is an entity on Mench**, and an intent shows one by referencing that entity. An intent never holds a file's address.

A member adds a file in the composer: the Upload button (named by `@FileUpload`), a file dropped on the composer, or a picture pasted into the text. The server keeps the file and answers the entity that stands for it, and the composer writes `@handle` on a line of its own. Whatever the member types after it on that line is the link's value, shown as the caption.

- **The entity.** Listed under `@Image` or `@Video`, written by the member who sent the file. Its cover is the file's address. Its handle and name carry the start of the file's hash (`@Image2418d2ddc167`, "Image 2418d2dd"). What is known of the file it says by facts of its own, each a link from the field Mench has for it under `@MediaInformation` (`apps/12524.facts.js`): its format (it stands under the one of `@MediaFormat` that is called as the ending of its name), its bytes (`@MediaSizeBytes`), how wide and high a photo or a film is (`@MediaWidth`, `@MediaHeight`), how long a film or a sound is where the server has ffmpeg to read it (`@MediaDuration`), and the whole SHA-256 (`@MediaeTag`). So its description is free for what somebody says of it, and the files of the earlier platform, which say theirs by the same fields, read alike. A locked file says none of these: its description says that it is locked. The first files kept here said all of it in one sentence of their description: at each start some of those are said anew by facts, in the name of whoever sent them, until none is left (`sweep`). Its page shows the file and lists the intents that reference it.
- **A picture another company serves is copied here** (`apps/7937350.js`). The picture of an entity may be any address. Where it belongs to a company under `@PicturesFromElsewhere` (Cloudinary and Google, each with its hosts as the value of the link that places it there), the loop `#KeepThePicturesWeShow` copies it into the bucket and the entity shows the copy: a new version, written by the site. What cannot be read there is left and counted in the log. GIPHY's GIFs stay at GIPHY, as it asks. The earlier platform showed a photo as a square of 377 pixels cut of it, and that is what was copied: a picture an intent shows gets the photo itself, whole and up to `@PixelsOfAPhotoMadeWhole` on its longer side, while it can still be had at Cloudinary.
- **One file, one entity.** The same bytes sent again, by anyone, are answered with the entity that already stands for them, and nothing is written. Two people sending the same new file at the same moment still make one entity. For that reason a photo is sent as it is, and drawn smaller in the browser only when it is past the size limit.
- **In an intent.** A card shows the files of the entities its intent references, in the intent's order. One is shown whole. Two stand side by side, three as one tall and two stacked, four as two rows of two, and more than four as the first four with the last counting the rest. A press opens the one pressed large, over the page, with the others an arrow away, what the intent says about it, and a link to its entity. An entity is shown as a file only when Mench lists it under `@Image` or `@Video`.
- **What is taken.** JPEG, PNG, GIF and WebP up to 25 MB; MP4, MOV and WebM up to 300 MB. A file is known by its first bytes, never by its name or by what the sender calls it, so a page or a script dressed as a picture is refused. HEIC is refused with an intent to send a JPEG. Forty files an hour for one member.
- **What is taken out.** The server removes from every JPEG, PNG and WebP what the camera wrote beside the picture: where it was taken, on which device, when, comments. Which way up a JPEG is stays. A video is kept as sent: its own record of where it was filmed is **not** removed.
- **Its name is its hash.** A file is kept as `<SHA-256 of its bytes>.<ext>`, taken after the cleaning above, so anyone can check that a file is the one its entity says it is.
- **Where it is kept.** An S3 bucket: the bucket of the AWS connection the home site uses (see "The connection a site uses"). With no such connection uploads are off and the button is not shown; nothing is read from the server's settings. A connection should name the bucket the files are already in: the ones kept before stay where they are. If the bucket hands its files to anyone who asks, the entity's cover is the bucket's own address. If it keeps them closed, the cover is `https://<site>/media/<name>`, which passes each reader on to the file for an hour.
- **A file that is neither a photo nor a video.** My Data keeps the file a member was given by another AI service: a `.zip` or a `.json`, up to 300 MB (`takeData`). It is known by its first bytes like every other file, and it is kept sealed or not at all: AES-256-CTR under a key made from the site key, named `s` and a keyed fingerprint of its hash, so its name says nothing of what is in it. It is never given an open name, never shown in an intent, and the server opens it for the member who sent it alone, as a download. See "My Data".

| Setting | Default | |
|---|---|---|
| `MEDIA_PREFIX` | `m/` | The folder inside the bucket. |
| `MEDIA_DIR` | | Development only: keep files in this local folder instead. |

At start the server writes one one-pixel picture to the bucket and says in its log whether uploads are ready and whether the bucket's files are open: look for the lines that start with `[media]`.

## Trees

An intent and everything it leads to is read level by level to its whole depth, each intent once however many ways lead to it, up to 2,000 intents (`TREE_MOST` in `server.js`). That is what the Tree Map, `/documents/hashtag`, `/json/hashtag` and `GET /api/tree/hashtag` show. A tree that is cut off says so.

## A glance, and visits

Resting the pointer on an `@entity` or a `#intent` anywhere, or reaching it with the keyboard, opens a small card (`GET /api/glance`): who or what it is, the start of its text, and its numbers. Each number is a button that opens its first eight, so a reader can look through an entity's followers or an intent's replies without leaving the page.

When a signed-in member opens a profile or an intent's page, the visit is written to Mench by that member (`POST /api/seen`):

| Link | Shape |
| --- | --- |
| `@ViewEntity` View Entity | the viewer placed under the entity seen (`entity_in` the entity, `entity_out` the viewer) |
| `@ViewIntent` View Intent | the member on the intent (`entity_in` the member, `intent_in` the intent) |
| `@ViewApp` View App | the member placed under the app (`entity_in` the app, `entity_out` the member) |

The same profile or intent opened again within half an hour is the same visit. A member's own profile, a glance, a visitor, and an AI agent that looks at pages in a browser of its own (`docs/site.md`, An app that acts for a member) write nothing. View Intent counts among an intent's views, as Mench lists it under `@Views`. View Entity is kept out of the lists of who is above and under an entity.

**Every load is a view of its app**. Each time a page arrives, or a window that is an app opens, the member's View App is written (`POST /api/seen` with `load`): once a load, so a page opened twice is two, and drawing the same page again is none. What the member opened there is the View Entity or View Intent above, by the rule of a visit. A member can so have viewed an intent, an entity, an app, or any of these at once, and each of those interactions says in its own `app` which app it was seen in: an intent read in the feed is a View Intent through Feed, the same intent on its own page a View Intent through Intent. The pages the server draws itself (Logout, JSON) write theirs on the server. View App is under `@HiddenLinks`, so History leaves it out until asked.

## Whether a name is free

Mench is a name server: a handle names one entity and a hashtag one intent. `GET /api/names?q=&kind=` says whether a name is taken and gives the nearest taken names that contain it. New Intent asks it for a hashtag, and the window that makes or changes an entity asks it for a handle, as the name is typed. An intent behind a limit is named, since its hashtag is taken all the same, but its title is kept back.

## An entity's cover and handle

An entity's picture is one line on Mench: an emoji, icon classes (`far fa-unicorn`), the https address of an image (administrators), or a reference to an entity that stands for a photo (`@Image0ba0…`). The editor draws what the line stands for as it is typed and offers three buttons: an emoji from the full set, a sample icon that shows how the code is written, and a photo. A photo sent from there becomes an entity of its own first (or is found, if Mench holds that file already) and the cover references it. Mench keeps the reference; every answer the server gives carries the picture's address in its place, with the reference beside it as `coverRef`.

A handle is checked against every handle on Mench while it is typed, in the new-entity window and in the editor.

**Organisations are square.** An entity placed under one of the kinds `@OrganizationTypes` lists (For-Profit Incorporations, Limited Liability Company LLCs, Partnerships, Sole Proprietorships, Non-Profit Organizations, Government Organization) is drawn with a square picture; every other entity, a person above all, keeps a round one. The profile, the lists and the cards are the same for both: only the shape of the picture says which it is. To make an entity an organisation, place it under one of those kinds (it then takes on the Organization Profile too); a kind placed under `@OrganizationTypes` counts at once. The server sends the organisations' handles with Mench's words (`orgs` in `/api/legend`), so a change shows on the next beat of the pulse.

## Dynamic profiles

An entity is asked more than its handle, name, picture and description when Mench says so. Nothing in the code names a profile or a field: `apps/42145.js` reads Mench's lists each time the editor opens.

- **`@DynamicEntities`** lists the entities whose members take on a profile: a site (`@AtlasCamp`), every member (`@ActiveMembers`), a kind of organisation, every space (`@Workspaces`). A member of one is an entity placed under it (Include or Pin).
- **The settings of a space are its profile.** Its currency, its language and its time zone are the fields of one profile (`@TeamDefaults`), which every space has, since `@Workspaces` is one of the dynamic entities. So each setting collects the spaces that say it, each with what it says, and the Entity Editor and the window of a space ask the same (`asked` and `settings` in `apps/5734145.js`). Closing it to the spaces above it, and showing everybody who is in it, are two fields of it as well, each with a rule of its own for who may say it (`fixed`) and when (`wrong`). Whoever was given the settings of a space opens that one profile of it in the Entity Editor, and no other, such as what its AI models go by (`part` in `apps/31912.js`). Another setting is another field placed there, with no code. A setting that stands on the list `@SettingsThatComeDown` as well comes down: a space that does not say it goes by what the nearest space above it says, as every space does for its time zone, and its window says whose word that is (`comesDown`, `goesBy` and `unsaid` in `apps/5734145.js`). The currency and the language do, so a payroll, an expense and whatever else asks for the currency of a space (`money`) are answered with the one it goes by.
- **`@DynamicProfiles`** ("Profiles") lists the profiles. A profile lists the dynamic entities it is for and, after them, its fields.
- **`@FormSettings`** lists every field. A profile's fields are the entities under it that are also listed there, in the profile's order; a field is shown once, in the first profile that holds it.
- **A field's data type** is the one it is placed under among `@AllDataTypes` and `@DataTypes`: text, a number, a date, a link, an email, a phone, a switch, or a choice. The value of that link is what the empty box says; `@HTMLInputTypes` says how each type is typed in.
- **A choice** (of one, `@DataSingleChoice`, or of several, `@MultiChoice`) offers the entities placed under the field, in its order. An answer is the entity being placed under the option. An option placed under a superpower is offered to administrators only. Where the link to its data type names a list (`@Languages`), what stands there is offered, all of it (`@OptionsOfAWholeList`), and the answer is a link from the field to the entity: with the option as its number where the field is one that says two things (`@SaysOfTwo`), and with what the option is called there as its value where it is a text as well.
- **Any other answer** is the value of the link that places the entity under the field. A changed value is a new link that replaces the one before.
- **`@Required`** and **`@Uneditable`** mark a field; `@MaximumDynamicFields` (a value under `@PlatformDefault`) is the most one editor holds. A member's email and phone are shown to the member, locked: they are changed by signing in.

The Entity Editor shows them under the standard fields, each profile a part that opens, under its own name and picture. On a site, the profiles pinned to that site come first and are open: on atlascamp.org a member is asked the Burner and Atlas profiles before the rest. Only the fields someone changed are sent. Giving an answer up (emptying a box, unchecking an option) is named and asked once more before it is removed. A member's own profile has an Edit Profile button, named by `@EditProfile`.

`@NotificationLevel` is one of those fields, and the server honours it: a member is an entity placed under any of its options, not only `@ActiveMembers`; a member who snoozed (1, 3 or 6 months) or unsubscribed is not emailed a direct message; signing in again ends "Unsubscribe (until I log back in)".

When the server starts it says in its log what Mench holds: each profile, who it is for, its fields and their data types, and any field it does not show because Mench gives it no data type the code asks for yet.

## Points: what discovering is worth

`apps/7764008.js`. A member who goes through an intent somebody else wrote earns a point, and so does whoever wrote it: once for each member and intent, never for an intent of one's own. Points stand on a person's profile, under their description, and at the end of a walk. Nothing is written for them. They are counted from the links a walk leaves (`@Start` and `@Continue`), so they hold everything discovered since the first day, and a step taken back takes its point with it. How many each side earns is the value of its link under `@Points`; change it there and everybody's points follow. A tree is walked by a member signed in on the site alone, so an API key, an agent or a loop earns nobody anything. They are a count and no money. What a writer's intents earned is counted again every ten minutes; what a member discovered, every time it is asked. `GET /api/points/<handle>`.

## Lists

- **They go on by themselves.** Where a list has more (a profile's intents and links, an intent's links, the home feed, the interactions on History), the next batch loads when the reader comes within a window's height of its end. There is nothing to press; the button stays in the page for a browser that cannot watch the scroll.
- **Only what holds something is offered.** A profile shows the entries of its menu that have something in them, and so does an intent: an entry with nothing in it is not offered. An administrator, who can add to them, is offered the ones Mench lists under `@ShowEvenifEmpty` all the same. With no entry asked for, or an empty one, the one Mench's loading order names first opens.
- **A page is as long as Mench says.** The number of rows in a batch is the value Mench keeps for `@ItemsPerPage` under `@PlatformDefault` (34).
- **A list cannot end early.** The entities a list is made of are joined before a page is cut from it, so a link whose entity is gone neither shortens a page nor is counted.
- **A profile is plain.** The picture, the name, the words and the counts. A background belongs to a site's home page, not to a profile.
- **One order, the followers' order**. What stands under an entity is read in one order everywhere: the order its Followers tab shows. First what was numbered by hand (Sort followers numbers the links 1, 2, 3 ...), then what has no number or 0 (Reset order writes 0), the newest first; equal numbers, the newest first. `listorder.js` writes that order once (`UNDER`), and every query that reads a list uses it, so the left menu, the dropdowns, a member's own menu, the apps of Drive, the feed's tabs, the fields a PMS asks for and the rest can never stand in another order than the followers of their entity. What an intent leads to has its own one order (`LEADS`: the number, then the oldest first). `listorder.test.js` reads every file and fails on any query that orders by a link's number by hand.
- **A menu of the page is drawn in that order too.** Each is read as a tree whose entries stand as their followers do (`apps/7748583.js`): the Tasks menu and a space's tabs (`@tasks`: My Tasks, DONE, Archived, Unassigned as Mench lists them), the status menu (`@TaskStatus`), the permissions of a connector (`@ConnectorPermissions`). Re-sorting the followers of the list re-sorts the menu.

## Merge

From an entity's dropdown, for whoever may take the key action `@MayMergeEntities` (`rights.js`). `apps/7688806.js`.

- **Where**: "Merge" in the dropdown of another entity's page (born `@MergeUsers`, under the entity dropdown). The window shows the entity, then a box to type the entity to keep, with suggestions as it is typed. Picking one (or Enter) shows both side by side, what moves, what is taken back, a warning when the entity merged away signs in with its own email or phone, and which name, handle, picture and description the merged entity keeps (only where the two differ; the kept entity's by default, the other's where the kept one has none). "Merge into @…" writes it and opens the merged entity. Enter never merges.
- **On Mench**: one interaction, an Include link from the entity merged away to the entity kept, written by the administrator, that replaces the first entity's own version. No other link does, so `mench.project` knows a merge by that shape: the first entity ends; every entity, intent and link it wrote reads as the kept entity's; every link that named it names the kept entity; the kept entity's counts are made again. The interactions keep what they said, and `mench.rebuild()` comes to the same caches by reading the merge in its place. A merge is never undone, not by a removal of its interaction either. An interaction naming the merged entity cannot be written after it (it is no entity).
- **Before the merge, in the same transaction**: a link between the two is taken back (it would link the kept entity to itself), and a link that, once it names the kept entity, is the same as one the kept entity has (type, writer, ends, value) is taken back as many times as the kept entity has it. Views are moments and are never taken back. **After it**: the kept entity's new version with the details chosen.
- **What leads there**: an old handle of the merged entity (`formerly`), and its id in an intent's words (`publish.lookup`), lead to the kept entity, followed through several merges.
- **Who**: whoever may take `@MayMergeEntities`, signed in on the site; the dropdown offers Merge to them alone. One who is no administrator merges no superpower, no key action, and nobody who was given one. **Never merged away**: the member doing it, a member who holds the superpower, an entity Mench's interactions use as a type of link (every link of that type keeps naming it as its type), or a site (every interaction written on it keeps naming it as its domain). An app, and an entity the site's code looks for by the handle it was born with, are merged like any other, and the window says what follows.
- **An app or a known entity merged away** (`born.js`): the handle it was born with leads to the entity it was merged into, so the code finds that entity, and the registry, which reads births from the interactions, never writes it again. Where the kept entity's own birth is no app's, it answers to the app's birth in every query that asks which entity is which (`born.settle`, read at a start and after each merge): an app merged into a field is that app, at the kept entity's address, with its menu entry, its count and its page. The views of the app counted before the merge stay counted on the entity merged away.
- **Its files follow its id**: an app's files are named by its id, and merged it has the kept entity's. `node tools/appid.js <old id> <new id>` renames `apps/<old>.*` and writes the new number wherever the code, the lists and the intents name the old one; `--dry` says what it would do. Until it is pushed, the server says at each start: `[apps] the files apps/<old>.* are an app that was merged into entity <new>: run node tools/appid.js <old> <new>`.
- **The write path** is `mench.project` in `db/schema.sql`.

- **Two entities that share an email or a phone number** are named by a test of Mench Tests, `@TestNobodyStandsTwice` (`overlaps` in `apps/7660794.js`). Each two are one person, and are merged; or they are two people, and the one blocks `@UniquePerEntity`: on its page, in the line over Followings, a Block of that entity.
- **One of each**: after a merge, an email or phone number the kept entity now holds twice (written by different people, or typed differently) is kept once, the first written. Every merge does this.

`GET /api/manage/merge?from=<handle>&into=<handle>` the plan; `POST /api/manage/merge/<handle> { into, keep: { name, handle, cover, bio }, confirmed: true }` the merge.

## Mass Edit Links

The value every intent gives one entity, changed in one window or by one sentence: [apps/7686812.md](../apps/7686812.md).

## One press: like, save, reply, follow

The number beside each button, and each number on an entity's row, opens the first eight of what it counts, there in the list, with the way to the whole list (`GET /api/peek?intent=|entity=&what=`). Replies, followers, followings and an entity's intents are for everyone. Who liked, saved or viewed an intent is for its author and administrators; anyone else is told the number alone.

Under every intent there is a row named by Mench's own types: Public Reply, Vote Up, Save. A member's press writes a link of that type, and pressing again takes it back. On a profile, Follow places the member under the entity, the way Mench has always placed a follower; Subscribe, Mute and Block are in the profile's dropdown. **In a list of entities, Follow stands beside each real person the reader does not follow yet**, just left of the row's menu: a real person is a member of the group `@ActiveHumans`, that is, placed under one of the lists it holds (`@ActiveMembers`, `@EmailOnlyNoSMS`). One press follows in place; a visitor is taken to sign in.

| Press | What is written |
|---|---|
| Vote Up | the member → the intent (`entity_in` the member, `intent_out` the intent) |
| Save | the member → the intent (`entity_in` the member, `intent_in` and `intent_out` the intent). `/saved` lists them. |
| Follow, Subscribe, Mute, Block | a link with the entity above and the member under it |
| Reply | an intent like any other, whose text names the intent it answers with `+#` (Public Reply). A reply to a limited intent carries that intent's limits (`readers.js`), so it is not public |
| Message of a thread | a reply to the **first** message of its thread, and never to the one before it. It says there when it was sent and which message of its service it is, `+#Thread 1766690400.52188`: the second is the link's number, the whole its value. So one link says which thread, in what order and when, and one index (`active_links_thread`) reads a thread in its order and finds its newest message (`listorder.js`, `NEWEST`). Nothing else is written of either |
| Report | an intent the reporter writes with `?@handle` or `?#hashtag`, limited with `;@` to whoever holds `@SuperpowerOfIdeation` and to whoever was given `@MayReadReports`, who read them at `/moderation`. |

- **Who sees what.** Public replies and community notes are read by everyone who can open the intent; the hidden types among what comes next and what came before stay with its author and whoever may read private values. Who follows whom (the Follow type alone, without values) is public on a profile, with the two counts; every other link there stays private.
- **Mute and block.** What somebody wrote is out of the lists of whoever muted them, and of either where one blocked the other: the feed, replies, a search, the intents that name an entity, the hashtags offered while one types, and what an AI model is told. Where one blocked the other, neither is offered to the other as a person: in a search, in the names offered, in Who to Follow. Whoever types the whole handle still finds them, to take a block back. All of it is asked of `apps/3453406.js` (`unheard`, `unmet`). Blocking ends the following both ways, and the blocked cannot follow again or reference the blocker's intents.
- **Not membership.** The links a member places on themselves with a press never count as being in a group, so following a group does not open what is limited to it.
- **Views open on Start.** A list of views opens on the Start type when there are any, with All beside it.

## Managing by hand

An entity, an intent or a link carries a dropdown where the reader may change it. The dropdowns are Mench's own: the eight lists under `@Dropdowns` (`@EntityDropdown` for an entity, `@IntentDropdown` for an intent, and the six for an entity or an intent met inside a link), each shown under its own name and picture. The page offers the entries this code can carry out, in Mench's order and under Mench's names:

| Entry | What it does |
|---|---|
| `@EntityEditor` Entity Editor | Handle, name, picture and words of an entity. Opened on a link between two entities, it also holds that link's type, value and number. |
| `@Editor` Editor | Opens the intent in a window over the page. An intent's references to entities and intents are written in its text, and that is where they are changed. |
| `@CustomizeMenu` Customize Menu | Which lists the page of this entity or intent shows, and in which order, for whoever made or runs it (`apps/31916.js`, `docs/site.md`). |
| `@TreeMap` Tree Map | The whole tree an intent leads to, nested in the author's order, in a window. An intent reached from two places sits under the first and is named again under the second. For the intent's author and administrators. |
| `@Unlink` Unlink | Removes a link between two entities, or a view. A member who may place no others replaces an Include between two that are theirs, which they may make as well (`apps/3898679.listbar.js`). |
| `@DeleteEntity` Delete Entity | Removes an entity: every link it has is removed but the ones that keep an intent closed to it, then the entity. |
| `@DeleteIntent` Delete | Removes an intent: every link to it and from it is removed but the ones that keep another intent closed to whoever saw it, then the intent. |
| `@DuplicateCopy` Duplicate | Opens a copy to finish before anything is written. An intent opens in the writing window with its text as it was typed; an entity opens in the new-entity window with its picture and words, its name ending in "copy". Saving writes a new intent or a new entity. A copy of an entity also takes every link the entity has to other entities, in the order they were written, with the same type, number and value, each written by the administrator who duplicates (at first by whoever wrote the original; that copied links are written as the one who duplicates): who follows it, whom it follows, the lists it is in, the entities under it. Not copied: views, links to intents (references, discoveries), its email and phone number (each belongs to one entity), private values, and links to an entity that is gone; the toast says how many came and how many did not. An intent: for its author and administrators. An entity: for administrators. |
| `@history` History | Opens History on what the dropdown is about: every interaction that names that entity or that intent, or the interaction of that link, shown whole. For whoever may take `@MayReadHistory` (see "History"). |

On a profile's Followings and Followers whoever may take `@MayPlaceEntities` also has a box to add with: `@handle` links an entity that exists, a name makes a new entity first (handle from the name, the plain picture), and the type is any type of link between two entities.

Nothing is edited in place. A change is a new version that replaces the one before, a removal is one that takes it away, and each is appended through `mench.append()` by the member who did it, in one transaction. Mench keeps all of it.

- **Who.** An administrator may do all of it, and a member those of it they were given: `@MayChangeEntities`, `@MayPlaceEntities`, `@MayRemoveEntities`, `@MayChangeIntents`, `@MayRemoveIntents` (`rights.js`). A member edits their own name, handle, picture and words. An author edits and removes their own intent. Whoever the intent names as its admin with `_@` edits its words as they do (`adminOf` in `apps/3897375.js`; a task has rules of its own), but removes it not, changes no loop, and adds nothing that would make it act in its writer's name: that is what stands under `@OnlyItsWriterAdds`. The server decides again on every request.
- **Removing an entity.** Whoever may take `@MayRemoveEntities`, or whoever made that entity themselves (a photo they sent, say). The one who made it may remove it only while it is not a member and nobody else has linked to it: once another person's intent shows that photo, only an administrator can take it away. Nobody else is offered the removal or told what it would take.
- **It opens nothing.** An intent that was for somebody alone, for a space, or for whoever saw another intent stays closed when that is deleted: the link that says who reads it stands, nobody stands behind it any more, and whoever wrote the intent reads it alone. It stays so through every change of its words, for as long as they name who is gone, by number; the window says so, and whoever wrote it names somebody else, or takes the line away. A copy of such an intent, or an earlier version of one, is not taken where it would be open (`goneReaders` in `publish.js`). Once a night intents are looked for that a deletion opened before this held (`opened` in `readers.js`; the case `@TestClosedStays`).
- **What is changed says who reads it.** Where a link alone says so, as in some intents of an earlier Mench, its line is handed out with the words that are to be changed (`api.source` in `server.js`, `still` in `readers.js`), so whoever saves them, a person or a program, opens nothing by it.
- **Asked first.** Every removal, of an entity or an intent, opens a window that says what goes with it, and the server refuses a removal that does not say it was confirmed.
- **Kept safe.** Every handle can be changed: the code finds the entities it needs by id, or by the handle each was born with, never by the handle it has today. A site, an entity the code finds by its id, and an entity who still has intents are not removed. Where the entity is a type of link, an administrator removes it with the links of it. A removal that removes more than 25 links asks for the name to be typed, and one removal removes 3,000 links at most. A member's contact is shown as private and is never changed here.
- **A rename changes one thing.** The window writes the entity and nothing else: whatever references it shows the new name ("A rename is one interaction too", above). Where a name comes from another one, a Follow whose value is `@NamedAfter` says so: New Entity follows Entities. An AI model that is told of the one hears of the other, and renaming the one leaves the other as it is.
- **Pictures.** An emoji or icon classes for everyone; the https address of an image for administrators.

## Two who change the same thing at once

Every version stays, so nothing was ever lost where two people changed one thing at the same time. But the one who saved last had their words stand alone, and the other's change was gone from the page without a word to anybody. So whoever changes something says what they began from, and the server puts the two changes together (`merge.js`, `page/newer.js`).

| What is changed | says what its writer began from | and the server |
|---|---|---|
| The words of an intent, `POST /api/intents` | `from` (the interaction they stood in, `v` of `/api/source/<Hashtag>`), `was` (the words) and `tag` (the hashtag) | puts both together line by line (`writeIntent`, `server.js`) |
| An entity, `POST /api/manage/entity/<id>` | `from` (`v` of what the editor opens with) and `was` (handle, name, picture, words) | goes by each of the four by itself, and by the lines of its words (`saveEntity`, `apps/31912.js`) |
| A day or the status of a task, `POST /api/tasks/edit` and `/state` | `was` (`due`, `start`, `state`: what the page showed) | compares it with what stands (`setSince`, `apps/3897375.js`) |
| Who has a task, `/edit` and `/assign` | `was.people`, `were` (whom the page showed) | puts people on it and takes them off one by one, so nobody somebody else put on it meanwhile is taken off by it, and nothing is asked |

- **Both changes stand** where they are of different lines, or of different fields. Lines that both added at one place stand one after the other. Nobody is asked anything.
- **Where both changed the same** nothing is written. The answer is `{ ok: false, newer }`: the interaction that stands now (`v`), whose it is and since when, and each place with `theirs` and `mine`. The page shows them in a sheet (`newerAsk`), and sends the change again with `seen: v` and `stands: 'mine'` or `'theirs'`. That is a yes to those words alone: where it was changed once more since, they are asked again. Or they go on writing, and nothing of theirs is gone.
- **Nothing slips in between.** An intent is written on top of the interaction the two were put together from (`begins`, `writeOne` in `publish.js`), which is looked at under the one writer lock. Where another stands by then, both are put together once more.
- **Who says nothing of what they began from** writes as before: an app that acts for a member, and several tasks changed at once. What a member changed themselves in another window is put together in the same way, and only a day or a status of theirs is not asked about.
- **A draft** of a change that waited (What was begun, `apps/44403.md`) goes on from the words it was begun on: `/api/source/<Hashtag>?at=<moment>` gives them as they were then.
- **Texts of more than `@LinesOfTwoChangesPutTogether` lines** are not put together: the two are shown whole.

## The value on a link

A link carries a value only when an entity is on it.

- **An intent and an entity.** When a line of an intent starts with a reference to an entity, the rest of that line is the value of the link: `@Ada plays the lead` links the intent to `@Ada` with the value "plays the lead". The intent lists it beside the entity under Mentions, and the entity's profile lists it on the intent's card.
- **Two entities.** The value is typed when the link is added, in the box beside the type.
- **Two intents.** No value: the intents themselves say everything. Whatever follows a `#reference` on its line stays text and is never stored on the link.

A value is changed from the row of its link, not from the entity or the intent on its own. The Entity Editor opened on a profile has no value in it; opened from a row that is a link, it carries that link's value under the entity's fields (an administrator). For a link between two entities the new link replaces the old one. For an intent's link the value is written into the intent's text, on the line that references the entity, and saved as an edit of that intent, since an intent's links are what its text says. An author changes the values of their own intent in the Intent Editor, on those lines. A private value, and a value of a limited intent, is never shown or changed here.

## The fields of an intent

A line that opens with a reference to a field gives the rest of the line to it: `@DueDate 2026-12-31 17:00`. An intent is shown as it was written, so the reference stands there as it is, and what follows it is said as a person says it: "Thu, Dec 31, 2026, 5:00 PM, in 2 days" (`page/fieldvalues.js`). Whoever may change the intent presses it, and changes it there (`apps/4592.js`, and the Editor's own `apps/31911.page.js`). It is said so wherever the words of an intent are shown, and changed on its page, in a list of intents, inside another intent and in the window of a task.

Which entity is a field, and what it holds, is said on Mench by where it stands:

| It stands under | What it is | How it is changed |
|---|---|---|
| a data type (`@DataTypes`) | a value: a day, a day and an hour, a number, a percentage, yes or no, a phone number, an email address, a web address, words | a day in the calendar of Tasks, yes or no in a menu, the rest typed in its place |
| what a number counts (`@NumberUnits`) | minutes ("150 min (2 h 30 min)"), or an amount in a currency ("112.50 CAD"). Under `@UnitMoney`, in the currency the same intent names | typed in its place |
| a setting of a form that stands under `@DataSingleChoice` (`@Currency`, `@PriceCountedBy`) | one of several, on a line of its own | a menu of them |
| a form, as one of `@FormSettings` that holds nothing (`@Required`) | on, where the intent has the line | a switch. Off, its line is out of the intent, and stays on the page until its reader goes elsewhere, so that a press puts it back where it stood |

- **A value that is not what its field holds** (`@DueDate next Friday`) stands as it was written, and is changed all the same. A line that names anything else besides is changed in the Editor, and one that only names a field (`@GitHub`) gives it nothing: there it is a reference like any other.
- **What the page is told** stands behind the name of the reference, as the address of a page of the web does (`present` in `server.js`): `known: ['@DueDate :date hour', '@Price :decimal CAD']`. Whoever may change the intent is told `edits: true`, and which references are a choice or a switch: `@CanadianDollars :one Currency Currency`, `@Required :on`.
- **Who.** Whoever the Editor lets change the intent, and whoever the intent itself names as its admin with `_@`, be it a task or not. What a connection keeps is not changed here, nor what an AI model answered (what it took stands in it), and a loop is by its writer and administrators alone.
- **What is written** is an edit of the intent by that member, through the way every intent is written, so every rule of an edit holds. It touches the link of that line and no other (`only`, `publish.js`): an old intent whose words name what no link says, or whose links say what its words do not, keeps both as they are. Where the line says something else by now, nothing is written and the page shows how it stands. A member has `@FieldChangesAnHour` of them.

`POST /api/intents/field { intent, field, nth, was, and one of value, gone: true, to, on }` changes one line (`change` in `apps/4592.js` says what each is). `GET /api/intents/choices?of=Currency` is what a choice can be.

**Two fields say for how long an intent holds**, `@HoldsUntil` and `@CheckAgainOn`: once their day is over no AI model goes by it (`apps/7723776.until.js`). Any intent takes them.

**A field that is not there yet** is added on the page of the intent: Add a field, under its words, for whoever may change it. It offers the settings of the forms the intent references, and after them what stands under `@FieldsToAdd`, each once, in the order of Mench, and none the intent has. The one that is picked opens in its place as a value that is changed does, and is written on a line of its own behind the last one that gives a field or names a form. `GET /api/intents/lacks?of=Hashtag` is what it can have, and `POST /api/intents/field { intent, field, adds: true, value }` adds one (of a choice, `field` is the one that is chosen).

## Many at once

On any page that lists entities or intents whoever may change, place or delete them has a **Select** button at the foot of the window. While selecting, a press on a row picks it (a second lets it go, "All on this page" picks every row), and one action is chosen for all of them. What can be chosen is read from Mench: the entries of `@EntityMassUpdates` for entities and `@IntentMassUpdates` for intents that this code can carry out, in Mench's order and under Mench's names, followed by the removals and the unlinking of the dropdowns.

| On | Entries carried out |
|---|---|
| Entities | Following Add, Following Remove (place under an entity, take out from under it), Entity Title Replace, Add Prefix, Add Postfix, Entity Cover Update All, Update If None, Replace, Deleted Entities |
| Intents | Intent Link Entities, Intent Unlink Entities (a reference to an entity, written into each intent's text or taken out of it), Delete Intent |
| Rows that are links | Unlink |

The other entries of those two lists are on Mench and not carried out yet, so they are not offered. Each selected entity or intent is changed by the same function, and the same rules, as one at a time: its own interaction, by the administrator who did it. What could not be changed is named with the reason and the rest goes on. A removal of many asks for their number to be typed. One request takes up to 200 (`POST /api/manage/bulk`).

An entity in a list carries its counts as an intent does: followers, following and intents, each under Mench's name for it. A visitor's counts are of Follow links, which everyone may see; an administrator's take in every type, as their lists do.

## Who sees what

**What a type of link does to who may read is said on Mench** (`limits.js`). A type that stands under Entity Filters (`@EntityFilters2`) or Intent Filters (`@IntentFilters`) closes the intent it is in; one that also stands under List Exclusions (`@ListExclusions`) keeps out whom it names, and every other lets them in; and where the link that places it says `@AllOfThem`, it asks for all it names and not for one of them. **The marks before an entity say who, those before an intent say when, and both have to fit**: where an intent says whom it is for (`;@`, `:@`), nobody else reads it; where it says only whom it is not for (`,@`, `.@`), or only when, it is for every other member. Somebody who is not signed in reads none of these, since they may be the very person it leaves out. To have read an intent is to have seen it or answered it in a walk (`viewed` in `limits.js`). The whole rule stands at the top of `limits.js`, and `spaces.test.js` asks it of a database, row by row. The lock on the page, the readers of a reply, the sheet of an intent and every question about who may read (`GRANTED` in `server.js`) go by that and by no type of their own. **What a type does is not said otherwise while a link of it stands** (`mench.append_via`, code `MT005`), whoever says it: so what was closed stays closed. Only what the code lays (`tray.js`) may, which says so with `mench.lays`.

| What | Who |
|---|---|
| A profile, its open intents, the open intents that mention it | Everyone |
| An intent with a limit on it (`:@`, `;@`, `.@`, `,@`, `:#`, `;#`, `.#`, `,#`: a link of a type under Entity Filters or Intent Filters, `limits.js`) | Its author, whoever runs it (`_@`), whoever does its work (`+@`) unless it leaves them out, whoever its limits let in, and whoever may take `@MayOpenLimitedIntents` |
| The other entries of a profile's menu: Ideas, Views, Players, Followings, Followers, Follows | That member, and whoever may take `@MayReadPrivateValues`. They hold what a member did and the values kept about them, so the site keeps them closed although Mench asks no superpower for them. |
| An intent's Next, Previous and Mentions | Everyone who can open the intent. An intent there they may not open is left out where it is the one that says so, and named by its hashtag alone where this one says it |
| An intent's Views | Its author, and whoever may take `@MayReadPrivateValues`, read all of it. Everybody else reads the types Mench does not hide, without what was said |
| Who follows an intent's hashtag | Its author, and whoever may take `@MayReadPrivateValues`. Everybody else reads how many |
| A member's email and phone | That member alone, on their own profile |
| Changing an entity, an intent or a link | See "Managing by hand" |
| What Mench holds, and its latest interaction (`/history`) | Everyone |
| Mench one interaction after another, and one interaction shown whole (`/history`, `/history/123`, `GET /api/interactions`) | Administrators. On Mench `@history` sits under the Administration superpower. A private value, and anything under the email and phone fields, stays hidden there too. |

## Private values

Mench is not published: the database stays private to whoever runs it, so a value is written as it reads, and entities and intents are indexed and searched in one way. What is nobody else's to see stays private because the server never shows it. Two kinds of value lie locked besides, so that a copy of the database alone opens none of them:

- **What a connection holds of its service**: the keys, passwords and other answers it was made with, its token, and the secret its service signs its calls with. Each is locked as it is written and opened as it is used (`lock` and `unlock` in `sitekey.js`: AES-256-GCM, under a key made from the site key, for that connection alone). The value then begins with `k1.`. The test `@TestNothingSealed` counts what a connection holds and does not lie locked, on any interaction.
- **The credentials a member keeps**, locked in their own browser with a key only they have (`apps/5840354.md`). The site key does not open them.

And this is how the rest stays private:

- **The fields whose values are private** are the entities under `@PrivateValues`: a PMS's credentials and what a connection keeps on itself, a member's API keys and drafts, and (in the code) every field and kind of the model an import writes into. A member's email and phone, and a key on a Follow of an AI app, are kept the same way. A value under one of them is never shown in a list, the history or a download; the code that needs it reads it for the member it belongs to.
- **A limited intent** is given only to its author, to whoever runs it and to the members its limits name: its words, the values of its links and its files. Whoever runs it is named on it with `_@` (`@AdminEntity`), and reads it whatever else it says: kept to a space they are not in, or to all of several, or leaving out a group they are in (`GRANTED` in `server.js`; `spaces.test.js`). A list names it, by its words, to whoever may read it (`TITLE(col, me)` in `publish.js`), and to nobody else. Whoever may take `@MayOpenLimitedIntents` (an administrator, or who was given it) and opens a page of the site, signed in there, reads it too (`readFor` in `server.js`); a key, a loop and an AI that works for them open only what they may read as a member, and no list fetches it for them. Its hashtag is made at random. A search finds its words only for a reader who may read it.
- **The fingerprint.** A record an import brought in, and the member an API key belongs to, are found again by a keyed digest kept as the link's number (`sitekey.blind`). The key is the site key, the setting `MENCH_SITE_KEY`. It also signs sessions, sign-in codes and the passes of apps beside Mench.
- **Files of a limited intent** are kept encrypted in the store of files, which is a public bucket, and handed out by the site alone, to who sent them and to whoever may open an intent that shows them. The window knows who will read the intent as it sends the file, and sends it once more where that changed (`sealFiles` in `page/media.js`); a program says `?sealed=1`. A file everyone reads has an address of its own in the bucket.
- **No intent shows a file that is not open to its writer** (`shut` in `apps/3453406.js`), named by its handle, by one it had before or by its number: an intent opens what it shows to its own readers. What a text names is asked of the grammar there too (`parse` in `publish.js`), and of no pattern beside it, so nothing is named past the check.

**Who is written first** (`together.js`). What somebody writes goes ahead of what is brought in. What is brought in (the addresses `BRINGS` in `server.js`) and what the server does by itself (`behind`) stand in a line of their own: one piece at a time goes to the database, once nobody's own change waits or is being written, or after `@SecondsWhatIsBroughtInStepsAside` at most. So a person waits for one piece of an import, and not for all that stand in line. Bring a great deal in as many small pieces, each a change of its own.
