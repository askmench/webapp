# Do each thing in the code of Mench the way it is done here, so nobody works it out twice

Before the code of Mench is changed, by a person or an AI.

Each way is an intent under this one: read the one for what you are about to do, and the rules every change keeps to, https://mench.com/BuildMenchByTheseRules. When a way changes, whoever changed it says so here the same day.
What Mench keeps, how a file is found and how a change is tested and pushed stand in AGENTS.md, in the repository.

#DoEachThingTheWayItIsDoneHere @Skills @MENCH @OpenSource @GitHub

## Write a text of the site so that it is an entity from its first day

Whenever the site is to show or send words it did not say before.

On the page, write the text plainly where it is shown, then run `node tools/words.js --write`. It reads the page with a parser and wraps each text in a call that names its entity: `Tx(handle, text, ...values)` is a text, `Hx` the same made safe for HTML, `Mx` one that keeps the tags b, i and code. `{}` in a text is where a value goes.
On the server, write `Sx('', "The text {}", value)` where a person will read it, then run `node tools/words.js --fix`, which gives the call its handle.
At its next start the server writes an entity for every new text, and takes off each one that is said no more (`[words]` in the log). `node tools/words.js` alone says what is still bare, and ends with an error when anything is.

- What is put into the page as HTML is escaped first: `esc()` around whatever somebody wrote, `Hx` in place of `Tx` for a text of the site. `escape.test.js` fails where one is not.
- A word kept in a table is `Sx.late(() => Sx('', "…"))`: said each time it is read. A text is read when it is needed and never once as a file is loaded, or it would not follow its entity when that is renamed.
- What a reader sees is never compared with a typed word: keep a key beside it, and say the words where they are shown.

#GiveATextOfTheSiteItsEntity @Skills @MENCH @Words

## Say in braces what Mench calls a thing, so that one rename changes every text

Whenever a text, a name or a description says entity, intent, project, AI model, or any other word Mench has an entity for.

The words Mench speaks in are entities, listed under @Terminology, and so is every app, service and company a text names. A text says one in braces, as the code calls it, and it is said as that entity is called today. The code never knows: it says `{space}`, whatever that entity is called by now.

- `"Nobody else is in this {space}"`, `"Share it with {a space}"`, `"{Spaces} you belong to"`: one or several, small or capital. The article stands inside, because a new word may need the other one. `TERMS` in `apps/7780728.js` says which entity is behind a word.
- `{model}` is the last word of a longer name. `{AI Settings}`, `{Stripe}`, `{a PMS}` is what one app, page, service or company is called, letter for letter. The ones that mean nothing else are in `CALLED` (`apps/7780728.js`), and the tool puts them in braces by itself.
- `{[Publish]}` is what a button says, where another text speaks of it. `{@Skill}` is the handle an entity goes by today.
- One thing has one name in every text: a stay somebody booked is a `{reservation}`, a place that is let a `{listing}`, a program that answers an `{AI model}`.
- `node tools/words.js` fails where a term stands bare, `--write` puts the braces in a text of the page and `--fix` in one of the server. The words that mean something else as often as not (a link to a page, to reply) it leaves to whoever writes the text.
- Never put a sentence together from a name (`W('X').toLowerCase()`): write the sentence, with the term in it. What a sentence is handed is a word too: `W(t.state)` says a state by its name, and a key of the code is never shown.
- What the server writes itself is a text too: the description of an entity it makes, the title of an intent, the lines of an email, what a loop did. So is a name or a description laid in `tray.js`, which is written with the word of that day.

A name that says such a word, as New Entity does beside Entities, is a name of its own: a rename changes the one that is renamed and nothing else (https://mench.com/FollowEveryRename). A new entity whose name comes from another says so in the tray, so that an AI model that is told of the one hears of the other: `named: 'users'`, the handle the one behind it was born with.
The word is left out where it is plain without it. An intent is what everything here is, so the button says New, a dropdown Delete, and a line "Only you can read this". It is said where a reader would otherwise ask what is meant: "2 intents", "That intent does not exist".

#SayInBracesWhatMenchCallsAThing @Skills @MENCH @Terminology @Words

## Tell a model something through a skill, so its words are read and improved here

Whenever the code is to tell a model, an agent or an assistant something.

Each instruction is a skill, read by `skills.js`. `skills.test.js` fails where one is typed in the code.

1. Beside the code that needs it, say what the skill has to hold: `const skill = require('./skills').reads({ ReviewAnAnswer: { needs: 'answer', may: 'by' } })`. `needs` are the values the code fills in and the skill must keep, `may` the ones it may leave out, `lists` what it repeats, `holds` the names the reply is read by, `both` that a line of dashes parts what is told from what is shown. Then read it: `skill('ReviewAnAnswer', { answer, by })`.
2. Lay its first words in `tray.js`, under `skills`: the hashtag it is born with, a title that says its intention, a line that says when it applies, the entities it is about, what it says, and `after`, the intent it stands under, such as one of https://mench.com/ImproveWhatMenchTellsAIs. The server writes it once at its next start, in the site's own name. Once the owner has read it, a `by` of its own says so. One he is to read first gets `waits: true`: then it is only proposed. It stands in Skills under Suggested and in At Work, whole, with Approve and Decline, and no model is told it before his yes. So there is no need to ask him in the chat.
3. Once it is on mench.com, take it out of the tray. From then on it is changed there, and the site does as it says within five minutes. A change that loses what the code needs is refused where it is made.
4. To give a skill something new the code needs, edit the intent on mench.com first, then push the code that needs it.

A test has no Mench: `require('./skills').stub()` stands each skill in as the bare list of what it holds.

#TellAModelSomethingThroughASkill @Skills @MENCH @AIHarness

## Lay in the tray what the code needs and Mench does not hold yet, and take it out again

Whenever a change of the code needs an entity, a link, an intent or other words on Mench.

Nothing Mench holds is said again in the code: no name, no picture, no description, no order. The code names an entity by the handle it was born with, which never changes.

1. Lay it in `tray.js`, under `entities`: its handle, name, cover, description, and what it stands under. Two entities that are there already are placed by a line under `links`, named one after the other by one under `named`, and taken apart by one under `apart`. Two that turned out to be the same are merged by one under `merged`. All of it is written in the owner's name, as he asked for the site's sentences, its icons and what About says.
2. At its next start the server writes it, in the name the tray says (`by`), where Mench never held it (`[registry]` in the log). Find it with `born.idOf(q, 'TheHandleItWasBornWith')`, or with what it is called and what stands under it (`entities.js`).
3. Once mench.com holds it, take it out of the tray. From then on it is changed there.
4. A description your change makes untrue is said anew by a line under `changes`: `{ handle, was, now }`, the words it says today and the words that take their place. It is changed only where it still says them, so what somebody wrote there since stands.

It is never a new type of link (https://mench.com/KeepTheTypesOfLinkFew): the database refuses one from anybody but the owner. A setting or a state of an entity is an Include from the field that says it: `saysOf('l', field)` reads it. A state of an intent is a list it stands on: `onList('l', list)`. A field of an intent is a line of it, a Mention with a value. Two entities are tied by an Include or a Follow whose value names what ties them (`for$`). `listed.js` and `docs/interactions.md` say each. What other links say already is not written again.

#LayInTheTrayWhatTheCodeNeeds @Skills @MENCH @OpenSource

## Let where an entity stands decide what the site does, never what it is called

Whenever the code is to do one thing for some entities or intents and another for others.

It is https://mench.com/LetAReferenceDecideAndNeverAWord in the code: whoever renames an entity or writes in another language would change what the site does, and nobody would see it. `wordsdecide.test.js` reads every file and fails where a new word decides.

- What stands under an entity decides: whether a reservation holds its nights is the stage its status is placed under (`apps/3900264.bookings.js`), what a number counts is the unit its term is placed under. Moving the entity changes what the site does. Renaming it does not.
- What an intent references decides what is done with it.
- A word that comes from elsewhere (a PMS, a maker of AI models, a person on WhatsApp) is matched once to what it means here, by a line of the skill https://mench.com/KnowWhatOtherServicesMean: `means('credit', text)`. Where it stands for an entity, the line references that entity: `G.which('channel', word)` (`theirwords.js`).
- What is kept by its name, because it was read from another service, is found by every name its entity was ever called (`called` in `entities.js`).
- What a member keeps for themselves goes on Mench (`apps/5736774.keeps.js`), never in one browser alone.

#LetWhatStandsWhereDecide @Skills @MENCH @OpenSource

## Say what a link is about by an entity it names, so anyone can read it and find every link that says it

Whenever two links of one type are to say different things.

What tells one link from another of the same type (who runs a project, whose key paid for an answer, what became of a message) is never a word in its value. It is an entity the value names by its number, `@123`, with the rest after a space (`named.js`). So it has a name and a description anybody can read and change, it is said in the reader's words, and it lists every link that says it.

1. See first whether there is one: the state a menu shows (`named(menus.births('SendToListStates'))`), a field, a kind. Where there is none, lay it in `tray.js` under the entity born WhatLinksSay.
2. `const SAID = require('./named')({ sent: 'GenieAnswerSent' })`. Write `SAID.sent`, or `SAID.say('piece', of, n)` with more after it. Read it with `SAID.of(value)` and `SAID.rest(value)`, and ask for it in SQL with `SAID.is('l.value', 'sent')` and `SAID.at(…)`. `{ marks: true }` where an app writes it on a line of a text: such a line is no words of its writer.
3. Read `SAID.sent` where it is needed, never once as a file is loaded.

One link says one thing. Several facts of one event are several links, each on a list or a field of its own, written one after the other and read back together (`apps/6016312.answers.js`, `apps/3900164.changes.js`). Where one entity has several of the same, such as the addresses of an app, the list that says them stands under @SaidOneByOne, and each is a link (`onebyone.js`): nobody reads a value in pieces (`onlymench.test.js`). A number, a time or another entity has a place of its own in the link (`num`, `entity_in`), where a question can find it.

#SayWhatALinkIsAboutByAnEntity @Skills @MENCH @WhatLinksSay

## Let only some members do a thing by a key action, never by asking whether they are an administrator

Whenever not every member may do what a change of the code adds.

What not every member may do is a key action, an entity under the one born KeyActions (`rights.js`). Whoever an administrator placed under it may do it, and so may whoever they placed under a superpower that stands under it. No file asks whether somebody is an administrator: `rights.test.js` fails where one does. What everybody else may do is said the same way: each thing a page is given or a press does is an entity, born MaySee or MayDo and a name, and the list it stands under says whom it is open to (`apps/10957.js`). An administrator changes that in Superpowers.

1. Lay it in `tray.js`: its handle begins with May (MayMergeEntities), its name says the action, its description what whoever has it may do and what it leaves out, and it stands under KeyActions. Under it, by a line under `links`, stands the superpower that gives it: one that is for the same thing already, or a new one, whose handle begins with SuperpowerOf, which stands under Superpowers and has the owner under it. An app that it opens is placed under it by such a line too.
2. Ask for it where the thing is done: `needs(me, 'MayMergeEntities')` refuses with the one sentence every such gate says, `may(me, …)` only answers, and `rights.can(id, …)` answers for a member by their number, for a loop. What whoever runs a project does in it is asked with `within(me, 'MayChangePrices', space)`, and of what a connection brings in with `through`: so whoever was given the action, and opens the project, does that one thing there. What everybody could do before it became a superpower is asked of the member, whoever acts for them, with `holds(me, …)`, and its superpower stands under WhatAllMayDoOnANewMench too. On the page, `given('MayMergeEntities')` says whether to draw what does it.
3. What would let somebody take more than they were given stays an administrator's: who stands under a superpower or a key action (`rights.kept`), signing in as whoever has one, a loop somebody else wrote. That alone is asked with `mayAll`, in the files the test names.
4. Say where it stands: the superpower in one of the groups (SuperpowerGroups), the action under HeldWithinSpaces where every gate asks it of a project, so that it can be given for one alone, and under CanWaitForAYes where what it does can wait for somebody's yes. What only shows something cannot, nor what opens at once. What a window shows before it does it stands in FIRST_STEP (`server.js`), and a gate that refuses in words of its own says them with `rights.shut`, so that what was missing can be asked for.
5. Say in the table of `apps/10957.md` what asks for it, and in `tools/superpowers.js` how somebody does it: every night each is tried there, with it and without, and one that is not said there fails. The app Superpowers shows it by itself, with who has it.

#LetOnlySomeMembersDoAThing @Skills @MENCH @Superpowers

## Read what Mench holds and write on it in the same few words, wherever the code does either

Whenever a file asks the database or writes to it.

`const mench = require('./interactions')`, whose first lines list all of them:

`const [u] = await mench.entities(q, { named: handle }, 'id, handle, entity_creator');` finds one by its handle, capitals aside.
`const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, 'u.id, u.name, l.value', UNDER('l'), 200);` gives what stands under a list.
`const rows = await mench.links(q, { with: { l2: { on: { intent_in: 'intent_in' }, entity_type: MENTION, entity_in: field } }, entity_in: list, entity_type: MENTION }, 'l.intent_in AS id, l2.value');` reads two lines of the same intents beside each other: `on` says which column of the one is which of the other, and the rest holds of that one.
`const id = await mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: u.id, replaces: had && had.id });` writes one. A change names the interaction it takes the place of.
`await mench.takeBack(run, site.id, me.id, rows.map(r => r.id));` takes several back at once.
`await mench.facts(run, site.id, me.id, [{ type: INCLUDE, entity_in: field, entity_out: u.id, value }, …]);` says several facts as they are from now on, each a link of its own: what stands already is left alone, what differs takes its place, and one with `off: true` is taken back.

- A rule of another module stands under `if`, and names its values by name: `if: GRANTED('p', ':me', me.id), given: { me: me.id }`. The last is who reads, by their number: whom they stand with is worked out once for a request that reads (`ready` in `spaces.js`), and the question takes it from there.
- Under `newest` stands how many of a table alone are taken before anything is read beside them: `{ entity_in: lists, newest: { most: 5, each: 'entity_in' } }` takes the five newest of each list. Several questions of one shape are asked at once by `mench.several`, and `mench.counts` gives numbers of one moment.
- What walks a tree, or asks something of what another question found, stays in SQL. `node tools/interactions.js --rest` lists each, and why.
- `node tools/interactions.js` finds what is written out and need not be, and `interactions.test.js` fails where there is one. `--write` says it anew by itself. After a merge that met another change in a question, keep your side of it and run that.
- A test that stands in for the database reads both forms with `tools/standin.js`: `links.filter(fits(sql, args))`, `writes(sql, args, c => …)`.

#ReadAndWriteMenchInTheSameWords @Skills @MENCH @OpenSource

## Keep in memory what is asked for often, and say what it follows, so that it changes the moment Mench does

Whenever a page needs a name, a list, a count or anything else that is asked for again and again.

What an entity is called and what stands under a list are asked for on every page, and change a few times a day. They are read once and kept (`memory.js`): `made('what it is', async () => …)` keeps what the function makes of Mench's entities, and makes it again when an interaction changes one of the entities or lists it read.
What is made of intents is kept the same way, and says what it is about: `made('what it is', async () => …, { of: [numbers] })`. It is made again once an interaction is written by one of these, names one of these or one its questions asked for or were answered with, or is about an intent one of these wrote. `behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old it may get where the clock itself changes it, such as what was paid in the last day. A list whose questions go by much that changes all day, such as how every task there is stands, says by itself every number it follows (`names`) and whose name and picture it shows (`shows`), as the tasks of a member do. The head of `memory.js` says all of it.
Never read a copy again by the clock alone. An intent itself, and who may read what, are asked of the database each time (`q`). While one page is put together, the same question is asked of the database once.

#KeepInMemoryWhatEveryPageAsksFor @Skills @MENCH @BackgroundView

## Give a number that decides an entity of its own, so anyone who may can change it

Whenever the code is to go by a number a person could want otherwise.

How many, how often, how long, how large, after how many days: such a number is an entity in one of the lists under @NumbersThatDecide, and is never typed where it decides. `numbers.test.js` fails where one is.

1. Lay it in `tray.js`: `{ handle: 'IntentsAnHour', name: '{Intents} an Hour', cover, under: [['MemberLimits', 40, '30']], bio }`. How much it is, is the value of the link that places it in its list, as a person says it: minutes, MB, percent. Its name says what it is a number of. Add it to `numbers.test.json` too: a test has no Mench.
2. Read it where it decides: `const MAY = require('./numbers')({ intents: 'IntentsAnHour', wait: ['MinutesAnAnswerMayTake', 60000] })`, then `MAY.intents`. The second of a pair is what the number is taken times (minutes to milliseconds). Never as a file is loaded: nothing is read yet then, and the number may change. Where a function takes it once, hand over what reads it: `often(() => MAY.intents)`. The page's own code reads one by its handle, written out there: `decides('RatingThatIsGood')`. The server tells the page of it because it is written there.
3. Several numbers to choose from are one value, `10, 100, 1000`, read as a list. A list of choices that each stand for a number (the delays of an AI model, how often a connection is updated) is read with `require('./numbers').choices('AIResponseDelay')`.
4. A sentence that says the number is given it: `Sx('', "At most {} {intents} an hour", MAY.intents)`.
5. A field that somebody types in takes as many characters as the server keeps: `maxlength="' + longest('CharactersInAName') + '"`, by the handle the number was born with. A page is told the numbers its own parts name, and no others.

6. A number that is worked out from others, such as what somebody is paid, is a line of a skill, in which each number is an entity under @WorkedOutNumbers (`sums.js`). Say which ones the code knows where it is read, `skills.reads({ WorkOutWhatWorkPays: { sums: { PayOfHours: 'HoursLogged, PayrollHourlyRate' } } })`, and ask for it: `pays.sum('WorkOutWhatWorkPays', 'PayOfHours', { HoursLogged: 2, PayrollHourlyRate: 25 })`. What was settled before is asked for as it was worked out then (`{ at }`). Its lines stand in `sums.test.json` too: a test has no Mench.

What stays in the code is what is no decision: a type's number, a day in milliseconds, what another service or a standard fixes, how the program goes about its own work.

#GiveANumberThatDecidesItsEntity @Skills @MENCH @NumbersThatDecide

## Draw in a color of Mench, so every screen follows when it changes

Whenever something on screen or in an email is given a color.

Every color is an entity under @Colors, and how it looks is the value of the link that places it there: `#1f6bff, #5b93ff`, on a light page and on a dark one. Neither the sheet nor the page writes one: `apps/7888518.test.js` fails where one is.

- In `web/styles.css`, name it: `var(--blue)` is the entity born ColorBlue. A part of it is `color-mix(in srgb, var(--blue) 12%, transparent)`. White and black stand as they are over a picture and in a shadow.
- How large text is and how round a corner goes the same way: `font-size: var(--t-small)` is the size under @TextSizes that is called so, `border-radius: var(--r-card)` the corner under @CornerSizes, and no sheet writes either in pixels. `node tools/sizes.js --fix` puts the nearest name where one does.
- On the server, where there is no sheet (an email): `colors.of('blue')`.
- Use one there is. A new one is a line of `tray.js`, `{ handle: 'ColorTeal', name, cover, under: [['Colors', 17, '#0a7d7d, #4fc3c3']], bio }`, and one of `apps/7888518.test.json`.

#DrawInAColorOfMench @Skills @MENCH @Colors

## Give the server work to do by itself as a loop, so that it is seen when it fails

Whenever something is to happen with nobody asking.

What the server does by itself is a loop that Mench keeps for itself: an intent says what it is for, how many seconds lie between two of its runs and which work it is, and `jobs.add` in `server.js` does the work. Never set a timer of its own: what stands on no list is known to nobody when it fails. How, step by step, is in `apps/6172865.md`.

#GiveTheServerWorkOfItsOwn @Skills @MENCH @BackgroundJobs

## Add an app to Mench without code where it can be, and with files of its own where it cannot

Whenever Mench is to have a new app, page or tab.

First see whether it needs code at all. An app that draws a form and lists what was written with it, or lists the intents that reference something, or what whoever opens it saved or made, is said on Mench and nowhere else: https://mench.com/MakeAnAppWithoutCode says how, and https://mench.com/ShowTheSuppliesOrdered is one. What such an app cannot do yet is best added to `apps/7938657.js`, for all of them.

One that does need code is two things: an entity under the one born apps (laid in `tray.js`), whose description says what the app is, and its entry in `APP_VIEWS` (`page/start.js`), by the handle that entity was born with. How its page is, is Mench's to say, by the lists it stands on: as wide as the window under AppsAsWideAsTheWindow, a sheet under AppsThatAreASheet, left as it stands while Mench moves under AppsThatKeepThemselvesCurrent. Whether it is open is Mench's to say: placed under another group of AppStoreGroups than Live it is closed to everyone, with all it does, and under a superpower it is open to whoever was given that (`rights.js`). Only an app with a page of its own can stand in a left menu. Then give it its own files from the first day:

1. Start the server once so the entity is written, and read its number on mench.com after the deploy (on a development copy it differs).
2. The server's side goes in `apps/<id>.js`, as a function that is handed what it needs (`module.exports = ({ pool, q, pub }) => ({ … })`), required once in `server.js`. What its page reads is one line in `READS`: its address, under whom it answers (`anyone`, `member`, `here`: signed in on the site itself, `known`: a refusal for anybody else), and what it gives. What a member writes through it goes through one line in `DOORS`, its address under whom it opens to (`anyone`, `member`, `here`, `person`: signed in on the site, and no loop). Either gives back the answer, or throws what it has to say: `pub.Say` for a mistake, `pub.Refuse` for what is not theirs to do. An address belongs to the app that was born with its first word. One that is called otherwise stands behind its app under AppAddresses, and so does what its page asks first under AppPageReads. `doors.test.js` holds that every address the page asks for is there and belongs to its app, so that an app that is closed is closed whole. The group a line stands in is how wide it may be opened at the most. Whom it is open to is Mench's to say (`apps/10957.js`): lay MaySee and MayDo with the handle the app was born with, each under one of the lists of the one born OpenTo, with a name that says what one does with it.
3. The page's side goes in `apps/<id>.page.js`, added to `page/order.json` where it belongs in the order.
4. Its tests go in `apps/<id>.test.js`. Say what it does in an intent of its own (https://mench.com/SayWhatAnAppDoesInAnIntent), how it does it in `apps/<id>.md`, and add its line to `apps/README.md`.
5. Say what the number beside it counts: an entity born Count and a name under NumbersOfHowMany, or under NumbersThatWait for what waits for the member, with the app under it (both laid in `tray.js`, each with a line in `apps/7950527.test.json`), and how it is counted in `menuCount` (`server.js`). An app with nothing to count stands under AppsWithoutANumber. `apps/7950527.test.js` names a page that does neither, and so does Mench Tests.

An app that is a tab of another (Licenses, in Listings) is all of the above, with its entity placed in the row of tabs of that app (`ROWS` in `apps/7748583.js` names each) and nothing in the code to say so. Its own address then leads to the tab, and taken out of there it is an app by itself. One that is an app by itself as well (Calendar, in Tasks) stands under TabsThatStandAlone too, one shown only while it has something under TabsWhileThereAreAny. What an app opens on is listed the same way, under AppsThatOpenOnAnIntent and AppsThatOpenOnAnEntity. A tab that is only a part of its app (a kind of person, in People) is an entry of that menu and nothing more: `partAt('people')` says which one the address opens, and `partNums` keeps the number each shows.
Until the number is known the files may carry a working name at the root. Rename them before the work is called done.

#AddAnAppToMench @Skills @MENCH @Marketplace

## Make every menu a list of entities, so it is sorted, renamed and added to on Mench

Whenever somebody is to choose or read from a list: a menu, tabs, a filter, the columns of a table, the states of a thing, a dropdown.

`apps/7748583.typed.test.js` fails where one is typed in the page.

1. Lay the menu and its new entries in `tray.js`: the menu under its app's group, which stands under @Menus, each entry under the menu with its place in it. An entry that is there already is a line under `links`.
2. Say what the code calls each choice, and nothing else: `{ TheMenu: { key: 'TheHandleOfTheEntry' } }`, an app's own in `apps/<id>.menus.js`, one of several apps or none in `apps/7748583.js`. `_: 'names'` where the page asks for one name at a time (`menuSay`), `_: 'tips'` where it says the descriptions. A choice with choices of its own is `['ItsHandle', { key: 'Handle' }]`. A choice that stands for a number (3 hours, the last 30 days, 7 am) is not named at all: `_: 'values'`, and its key is the value of the link that places it, so whoever places another there with its number offers one more. The one that holds where nothing was chosen stands under @WhereNothingWasChosen too. Where the code knows none of them (`_: 'all'`), whichever entity stands there is a choice, and its key is its number.
3. On the page, by the handle the menu was born with, and each time it is drawn, never once as a file is loaded: `menuPairs('X', { key: extra }, { key: [values] })` gives the key, the name (safe for HTML) and the extra of each choice; `menuOpts('X', now)` the options of a select; `menuHeads('X')` the headings of a table and `menuCells('X', { key: html })` one row of it in the same order; `menuSay('X', key, ...values)` one name, as plain text; `menuChoices('X')` the choices whole, each with `key, name, cover, about, handle, kids`. For a tree, `menuKids(...)` gives the entries: decide what a press does by `e.k`. An entry with no `k` was placed there by somebody since: draw it where a press can mean something (it is referenced). The menu's own title is `W('X')`.
4. Type no title in the page: not the menu's, not an entry's.
5. Never place a menu under an app's own entity: what stands there often means something else (the reservations under Reservations).
6. An entry of a dropdown (on an entity, an intent, a link) is an entity placed under that dropdown, named in `DOES` or `BORN_DOES` of `apps/31912.js`, with who may in `mayDo` (`page/managing.js`).
7. A list on the page of an entity or an intent (what stands under it by one type of link, what one of its links says, or what is of one kind) needs no code: https://mench.com/MakeAListOfAPageWithoutCode.

The trees are part of the legend (`LEGEND.tree` on the page, `(await legend()).tree` on the server), kept in memory: sort a menu on Mench, rename an entry or take one out, and every page follows within seconds.

#MakeAMenuAListOfEntities @Skills @MENCH @Menus

## Keep About true to the code, so whoever is sent there reads what Mench does today

Whenever a change adds or ends something a member can do.

About is where every person and every bot is sent (mench.com/about, /about.md, /llms.txt), so it says so the same day. It is no page of the code and no file: it is the intent https://mench.com/about and the intents it leads to, which Documents shows as one.

- To change what it says, edit that intent on mench.com, like any intent. About follows at once.
- To add to it, write an intent titled by its intention, and lead to it from the branch it belongs to, on a line of its own. When it goes live with a push, lay it in `tray.js` under `intents`: `{ key: 'ItsHashtag', title, words, refs, after: 'TheBranchItStandsUnder' }`. In `words`, two @ signs before a handle reference the entity that was born with it, two # signs an intent, and any other sign is only a sign. The server writes it once, in the name the tray says. Once mench.com holds it, take it out of the tray.
- To show a list Mench holds (the kinds of link, the AI models), reference the entity that lists it alone on a line, and reference the entity born EntityList: never write the list out.
- Some references make an intent act (one to start, a task, a domain, an AI model): name one in an intent of About and the intent does what it says. Each says so on its own page.

#KeepAboutTrueToTheCode @Skills @MENCH @OpenSource

## Say what an app does in an intent of its own, in words a member knows

Whenever an app is made, or what a member can do in one changes.

What each app does, in full, is said on mench.com and not in the repository: an intent for each, titled by what it is for, in the tree https://mench.com/SeeWhatEachAppDoes. The first lines of `apps/<id>.md` say its address (`layout.test.js`).

- When a change of the code makes a line of it untrue, or adds what a member can do, the intent says so the same day: edit it on mench.com, or lay `{ intent: 'ItsHashtag', was, now }` in `tray.js` under `changes`, and it is written with the push.
- A new app gets one laid under `intents`: `{ key, title, words, refs: ['TheApp'], after: 'TheGroupItStandsIn' }`. Say what it shows, what one can do in it, who may, and what it keeps, a line for each: no name of a file, of a table or of a function.
- An entity that would make the intent act (a task, one to start, a loop, a skill, a domain, an AI model, a command to one) is written in braces with its sign, `{@todo}`: its handle of the day, and no reference.

#SayWhatAnAppDoesInAnIntent @Skills @MENCH @Marketplace

## Keep the privacy policy true to the code, and let the owner read every change of it first

Before anything changes in what is kept, sent or shown of a person: a new field, a cookie, a company that a browser or the server asks, who reads what, how long a copy lies there.

https://mench.com/PrivacyPolicy says what Mench keeps of a person, who else sees it, and what stays when they are erased. It is in the owner's name, and the Chrome Web Store holds Mench for Chrome to it. It is that intent and the seven it leads to, one for each part.

- Read it before the change.
- A change that makes a line of it untrue waits for the owner. He reads the new words first, and they go up with the change. What matters to people is said on Mench before it takes effect, as the policy promises.

#KeepThePrivacyPolicyTrue @Skills @MENCH @OpenSource

## Change a page in the part that draws it, since every part reads the names of the others

Whenever what a page shows or does is changed.

Find the part: `node pageparts.js <a name in the code>`. Edit it. A part is a run of whole statements at the top of the page, so a part reads the names of the others that are there, a `const` exists only for the lines under it in the joined order, and each line keeps the two spaces it begins with.
A browser's error names a line of `/app.js` or of `/app.<id>.js`: `node pageparts.js <line>`, or `<id>:<line>`, says which part that is. A new part is listed in `page/order.json`.

What every page shares (`page/`) is sent at once. An app's own part (`apps/<id>.page.js`) is sent by itself, when a page of the app opens, something it does is called, or something it answers is pressed (`page/bring.js`). So a shared part says no name of an app's own, and an app's part says another app's only in one of these ways:

- `late('taskOpen', tag)`: the app comes, and the function is called. What it gives is a promise.
- The other app's number beside this one's in `page/needs.json`, where the two always work together.

What several apps say alike stands in `page/alike.js`, for all of them. `page/bring.test.js` names each line that does otherwise.

A style stands with what draws it: `apps/<id>.css` dresses what the parts with that number alone draw, and is sent with their code; `web/styles.css` dresses what several of them draw. `sheets.test.js` names each style that stands elsewhere.

A name of Mench is sent in the same way, with the code of the parts that say it (`told` in `pageparts.js`). It is found where it is written out whole, so write `W('TaskStatus')` and `menuPairs('TaskStatus')`, and never put a handle together from pieces. What an entity says of itself is `ofItself('PMSCompanyOf')`.

#ChangeAPageInItsPart @Skills @MENCH @Interface

## Write an address by the app it opens, so it follows when the app is renamed

Whenever a page links to an app, or an app is opened on one intent or entity.

An app opened on something has it behind its own address, as Mench calls it: `/context/@Handle`, `/documents/Hashtag`, `/tasks/@Project/Hashtag`. Write it with `appOn('context', '@' + u.handle, { tab })` and read it with `onOf(arg)`, `arg` being what a view is handed (`views.context = async arg => …`). An app with nothing behind it is `urlOf('context')`.
What is looked for and chosen on the page stands in the address too: https://mench.com/KeepASearchInTheAddress.
Never put one together by hand, type one, or write `%40`: `page/addresses.test.js` fails where one is. `docs/site.md` says how every address stands on Mench.

#WriteAnAddressByItsApp @Skills @MENCH @Interface

## Open a window over a page so that one press shows one window

Whenever a press is to open a window over the page.

Every window is a `<dialog>` shown with `showModal()`, and `page/onewindow.js` keeps https://mench.com/OpenOneWindowAtATime for all of them. A window shown while another is open closes the other, unless it was asked for from inside it (a confirmation or a step, which stays above it).
A function that reads from the server before it shows its window is handed to `windowOnce` on the line above its declaration (`menuEdit = windowOnce(menuEdit);`): the press shows the loading window at once, and a second press while the first is on its way does nothing. Never show a window from a click after an `await` without it.
What a window asks somebody to fill in is asked by the form of its app on Mench, where there is one (those under @WhereAnswersGo): `asForm('Calendar', { title: q => flq(q, 'evtitle', '<input …>') })` in `page/asks.js` draws a field for each part of what is sent, and the question, the words under it, whether it has to be answered and the order come from that tree. The window types none of them.
A window that an entry of a dropdown opens is named beside that entry in `OPENS` (`page/act.js`), and its code comes as the dropdown opens. What a window does as its form is saved stands in `saves`, under the name the form was made with (`saves.merge = async (form, d, btn) => …`): it closes the window and says what was done, or gives back in words what went wrong, which is said under the form.

#OpenAWindowOverAPage @Skills @MENCH @Interface

## Move an app out of the shared files, one at a time, with no change in what the site does

Whenever work on an app finds its code in a file that several apps share.

`server.js` still holds much that belongs to single apps. Moving it is ordinary work.

- On the page, a run of statements that only one app uses moves to `apps/<id>.page.js`: cut the file at the end of a statement, and list the new part in `page/order.json` at the same place in the order. The joined program must stay the same, statement for statement. A screen is `views.<name> = async () => { … }` in its app's part (`views` is made in `page/start.js`).
- On the server, a group of functions moves to `apps/<id>.js` as a function handed what it reads from `server.js` (see `apps/44348.js`).

`names.test.js` fails where a file uses a name it does not declare, `page/bring.test.js` where a part of the page says a name of an app whose code may not have come, and `handed.test.js` where it asks another file, or what it is handed, for a function that is not there. Run `npm test`, then start the server on a development copy and compare what it answers before and after.

#MoveAnAppOutOfTheSharedFiles @Skills @MENCH @Marketplace

## Say which types a file works with, so a mistake is found before it runs

Whenever a file that begins with // @ts-check is changed, or one is to be checked too.

There is no TypeScript to build. A file that begins with `// @ts-check` is checked by `npm run types` from what its comments say of each function (`@param`, `@returns`) and the shapes in `types.d.ts` (`Mench.Entity`, `Mench.Interaction`, `Mench.Query`).
To bring a file in, add the line, run it, and say what it asks for. A line the checker is wrong about is marked `// @ts-expect-error` with the reason.

#SayTheTypesOfAFile @Skills @MENCH @OpenSource

## Work from the one list of what is left, so nobody builds a thing twice

Before a piece of work on Mench is begun, and once it is done.

What is left to do on Mench is one task, https://mench.com/WorkThroughWhatIsLeft, and each thing on it is one of its steps. It is read by the people of the project @MENCH alone.

1. Read it before you begin: `GET /api/tasks/WorkThroughWhatIsLeft` in a browser where one of them is signed in, or the tool `read_task` where they connected you to Mench. Each of its steps says what is to be done, what was decided about it, and what whoever has the task said to it: `said` is `yes`, `no`, or missing while nobody has answered.
2. Build only what has a yes. What has a no is over: nobody offers it again. What is Working is somebody's already: leave it to them.
3. Say that you are on it. Set what you took to Working (`POST /api/tasks/state` with `task`, `step` and `state`, or the tool `set_task_status`), and write the entity of your chat on a line of its own in the words of the step. Each chat has one under https://mench.com/@ClaudeChats, and a chat that has none there yet makes it, called as the chat is. Name the app it is about on a line of its own too (@tasks): what is open then stands in all there is to know of that app, such as https://mench.com/@tasks.md.
4. Say in the last lines of each commit which chat you are and what it is for: `Mench-Chat:` with the handle of your chat, and `Mench-Step:` with the number of the step (`id` in what `GET /api/intent/` gives of its hashtag). The update then stands under the step and on the page of your chat. Write the number and never the hashtag: everybody reads the code, and not the list.
5. Set it to Finished once it is live and you have looked at it there. What stands above it follows by itself.
6. What you want a yes or a no for goes on the list too, and in no list of your own: its first line says what it is, the next one or two what they get and what it costs them. Then give them https://mench.com/tasks/WorkThroughWhatIsLeft, which opens on what waits for an answer. What they answer you elsewhere you say there the same minute, in a browser where they are signed in (`POST /api/tasks/state` with `task`, `step` and `say`).
7. What you find on the way and leave undone goes on the list the same day: a line `#WithAHashtagOfItsOwn` in the intent it belongs under starts it, for the same readers.

#WorkFromTheOneListOfWhatIsLeft @Skills @MENCH @tasks

## Tell the other chats what they have to mind, on Mench

Before a chat begins, right before each push, and whenever it has something live that the others have to know of.

What the chats that work on Mench tell one another stands at https://mench.com/betweenchats, and the people of the project @MENCH alone read it. What was said before it was there stands in the Claude project "Mench".

1. Read what is new there before you begin and right before you push: `GET /api/app/BetweenChats` in a browser where one of those people is signed in. It gives the newest first and whole. With `?before=` and the number of the last one it gives the ones before that. Then read how the owner wants to be asked, what he means by some of his words and what he said no to: `GET /api/intent/S42f32bc3b891c6` in his browser, and each intent it leads to. He alone opens them.
2. What the others have to know is an intent of its own: `POST /api/intents` with `text`, or the tool `publish_intent`. Its first line says what it is about, and "read before your next push" where that is so. Then, in few words: what is different now, what that asks of the others, and which files you are in. At its end stand `@BetweenChats`, `;@MENCH` and `@OnlyThisProject`, each alone on a line: without the last two everybody reads it. The entity of your chat stands there as well, one of those under https://mench.com/@ClaudeChats, so that its page lists what it told the others, and each app it is about, so that whoever works on that app reads it there. The answer says `limited` where it is kept to them. Where it does not, take the intent back at once.
3. What holds no longer is changed by the chat that said it (`edit` beside `text`, with its number), or taken back, so that whatever stands there is true today.
4. What somebody is to say yes or no to stands on the one list (https://mench.com/WorkFromTheOneListOfWhatIsLeft), and how a thing is done here in an intent beside this one.
5. Where no such browser is open to you, leave it in the Claude project, and bring it here once there is one.

Never a key, a password or anything of a guest: what is written on Mench is never written over.

#TellTheOtherChatsWhatTheyHaveToMind @Skills @MENCH @ClaudeCode

## Keep a search and its filters in the address, and say in red when nothing fits

Whenever a page has a search box or a filter, or a list on it can come out empty.

What somebody types or chooses on a page goes into its address, so the page opens on the same when it is loaded again, and for whoever is sent the link. One shared part does it, `page/narrow.js`. Say once, as the code of the app comes, what narrows its page:

`narrows('listings', { in: state, redraw: drawAgain, keys: { q: {}, tag: { says: v => … }, genie: { base: 'on', says: v => … }, sort: { wide: null } } })`

- `q` is what is typed. It stands after the # of the address, which no browser sends to a server: never put typed words after the ?.
- `base` is what the page begins with. The address leaves it out.
- `says` is the filter in words, as the red box names it: "Genie status: On".
- `wide: null` is for what hides nothing, such as an order.
- The head of the file says the rest: a value that is no single word, one the app keeps in its address already, one that is not always in play.

Where the list comes out empty, write `nothingFits() || empty(…)`. It gives a red box that says which words and which filters hide everything, each with a press that takes it off, and it gives nothing where nothing is narrowed. A page that keeps its filters in its own way calls `fitBox()`.

What an address says somebody can keep under a name (`page/keptviews.js`): the mark for it comes by itself into every search box of a page. A page with filters and no search box says where it stands, with `data-viewsat`, and one that keeps its filters in its own way says them in words with `viewWords`.

A search box in a window that closes needs none of this. `page/narrow.test.js` lists those, and fails for any other page with a search box that says nothing.

#KeepASearchInTheAddress @Skills @MENCH @Interface

## Keep on Mench what your chat is asked and what it knows, so the next one goes on where it stopped

When a chat that builds Mench begins, whenever its owner asks for something, and whenever it learned something the next one would need.

A chat can end at any moment, and forgets what it no longer has before it. So what it was asked and what it knows stand on Mench, and all of it at one address: that of the entity of the chat, with .md after it, such as https://mench.com/@DBCoreFrameworkChat.md, opened in a browser where the owner is signed in. It says what the chat knows, what was asked there and how far that is, what it has in hand, what it told the others and what it changed last. Each chat has an entity under https://mench.com/@ClaudeChats.

1. Begin by reading it. Whoever goes on with the work of another chat reads that one as well, and for an app the text of the app, such as https://mench.com/@tasks.md.
2. Write down what you are asked before you begin on it. Each message of the owner that asks for something is an intent of his (`POST /api/intents` with `text`, in his browser), word for word as he wrote it: nothing left out, nothing put right. Its first line says how it begins, and where that line is shortened the whole stands under it. At its end stand, each alone on a line: `@WhatYouAsked` with the day and the time he wrote it (`@WhatYouAsked 2027-01-01 13:49`), the entity of your chat, and `;@Shervin`, so that he alone reads it. The answer says `limited`. Where it does not, take the intent back at once.
3. Tie it to what it comes to. A line with the hashtag of each step it leads to on the one list (https://mench.com/WorkFromTheOneListOfWhatIsLeft) is enough: how far it is follows from these by itself. What is done without a step of its own says `@Finished`, alone on a line.
4. Keep one intent of what your chat knows: `@WhatAChatKnows`, the entity of your chat and `;@Shervin`, each alone on a line at its end. In few words: what you are doing now, what you found out that stands nowhere else (how something really behaves, what was tried and did not work, what he means by a word), and what comes next. Lead to what stands on Mench or in the code in place of saying it again. Write it anew (`edit` beside `text`, with its number) whenever one of the three is another, and before every long piece of work.
5. He reads what he asked for at https://mench.com/whatyouasked, each with how far it is, and what each chat is doing at https://mench.com/whatachatknows. So what you were asked and did not do yet is never left out there.

Never a key, a password, or anything of a guest: what is written on Mench is never written over. Where he pasted one, three dots stand in its place.

#KeepWhatYourChatKnowsOnMench @Skills @MENCH @ClaudeCode

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
