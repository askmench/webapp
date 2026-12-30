# Which shared file is what

The modules at the root of the repository, a line for each. What Mench is, in full: https://mench.com/about. Where everything else is: `AGENTS.md`.

A file is at the root, under a name of its own, when it serves several apps or none. (`layout.test.js` fails when a file
here is not named below: add its line, or move it to `apps/` under its app's id.)

## The ledger and the site

- `server.js` the web server (above).
- `ledger.js` the one way to read the ledger and to write on it: `mench.links(q, { entity_in: id, type: INCLUDE, alone: true }, 'entity_out')`, `mench.write(run, site.id, me.id, type, { … })`. How: `#ReadAndWriteMenchInTheSameWords`.
- `together.js` one change on the ledger, all of it or none, under the writer lock: `await together(pool, async run => { … })`. Whatever writes
  is written with it, and no file takes the lock by hand.
- `publish.js` writing an intent: what a member typed becomes one intent chain and one link chain per reference.
- `setsoff.js` what a change sets off: whoever writes says what happened, `await after('WhenATaskIsWritten', { site, me, done })`, and what is done then is a list on the ledger
  (`@WhatAChangeSetsOff`). No other file asks an AI, emails or tells anybody after a write by itself (`setsoff.test.js`).
- `naming.js` the hashtag of an intent, made from its own title by fixed rules. Which words count for nothing is a skill on the ledger (`#NameAnIntentFromItsTitle`).
- `rules.js` rules, each an intent on the ledger that references the entity its kind goes by (`@PaceRules`): a line that names a measure with a number says when it holds, one that names a
  setting says what follows. The code knows the measures and the settings, and no rule.
- `warns.js` what is late, what ends soon and what asks to be looked at, by rules of that kind (`@AttentionRules`): `warns.of('tasks').says({ past: 2 })` gives what follows, and the
  code knows the measures and what follows, never the number (`#CallThingsLateByTheseRules`).
- `phrases.js` phrases as an intent on the ledger says them, made into a pattern: what `naming.js` and `theirwords.js` read by.
- `theirwords.js` what the words of other services mean here (a listing is live, out of credit, write to me no more): a skill on the ledger (`#KnowWhatOtherServicesMean`).
  A service that says much in words of its own has a skill to itself (`of`), such as `#KnowWhatGuestyMeans`, and so has a thing told by its name (`#TellWhatAModelIsForByItsName`):
  a line may stand for an entity there, such as which channel, which rating, which list. A test reads them from `theirwords.test.json`.
- `theirfields.js` which field of another service fills which field here, a line for each: `a listing has @City: address.city`. Guesty's are a skill of their own
  (`#KnowWhichFieldOfGuestyIsWhich`), the services with a few each share one (`#KnowWhichFieldOfAServiceIsWhich`). A test reads them from `theirfields.test.json`.
- `manage.js` changing the ledger by hand: editing and removing entities and intents, and the links between entities.
- `related.js` what changes with a name: the entities named after the one being renamed, and the descriptions, links and intents that say it, shown in
  the new words in the window that renames it and written with it.
- `tray.js` what the code needs and the ledger does not hold yet: entities, links, texts, skills and intents to be written once, and words of a description a change makes untrue. Usually empty. How: `#LayInTheTrayWhatTheCodeNeeds`.
- `registry.js` writes what is in the tray, once, where the ledger never held it.
- `memory.js` what the server has read of the ledger's entities and lists, kept: read once, again every five minutes behind whoever asks, and at once when a chain changes what it was made of. How: `#KeepInMemoryWhatEveryPageAsksFor`.
- `listed.js` what a link says without a type of its own, as SQL: a field said of an entity, an intent on a list, what a list leaves out, two entities joined by a type whose value names what for; and the 54 types of link there are.
- `named.js` what a link says by naming an entity, in place of a word typed in the code: `const ROLE = require('./named')({ admin: 'TeamRolesAdministrator' })`, then `ROLE.admin` is what the link
  says and `ROLE.of(value)` reads it. How: `#SayWhatALinkIsAboutByAnEntity`.
- `entities.js` an entity by its birth, what stands under it, and a tree of both, as the ledger says them now.
- `ids.js` the entities this code knows by their number (Include, Void, Mention, the email a member signs in with), each named there: `const { INCLUDE, VOID } = require('./ids')`. No other
  file types the number of one (`ids.test.js`), and none is added: an entity made since is found by its birth.
- `born.js` finding an entity by the handle it was born with, and who made this Mench (`born.OWNER`: whoever wrote the entity of its home site). In SQL, `IS('u', …)` finds one (from an index); `BORN('u')` only says the birth of an entity already found: compared, it reads every entity there is.
- `refnames.js` names that follow a rename: every text that names an entity or an intent by its handle or hashtag.
- `ledgerorder.js` the one order of a list on the ledger, in SQL and in JavaScript.
- `spaces.js` who is in a space, what that opens and who runs it: the one rule. Every screen and every check asks it (`of`,
  `readers`, `ran`; in SQL, `GRANTED` in `server.js`), and none works it out again. What is changed about a space is
  `apps/5734145.js`.
- `rates.js` what one of each currency is worth in US dollars, kept on the ledger under `@ExchangeRates` and read by a job of the server, so that money in several currencies adds up to one sum.
- `zones.js` what day it is, and what time, where a space works and where a home stands: a space's own time zone (chosen in Spaces), else that of the one above
  it, else the site's (`@SpaceTimeZone`); a home's own before any of them. Whatever asks for today, for a month or for when a period began asks it, and none types a city.
- `rights.js` who may take a key action of the site: what only some members may do is an entity under `@KeyActions`, whoever an administrator placed under it may
  do it, and an administrator may do them all. Every gate asks it, `may(me, 'MayMergeEntities')` on the server and `given('MayMergeEntities')` on the page, and none asks for an
  administrator by itself. How: `#LetOnlySomeMembersDoAThing`.
- `given.js` who the work of an intent is given to: `+@` (Entity Include), and `_@` (Admin Entity) as a task was given before. No intent names its own writer as its admin.
- `versions.js` the versions of an intent: what of it a model may write again, a new one saved, the ones before read and brought back.
- `readers.js` who reads a reply: whoever may read the intent it answers, until its writer says otherwise. And what an AI may be told for
  it: only what everybody who reads the answer may read (`everyone`, `tells`). Every part of what an AI is told asks here.
- `keeps.js` what a member keeps for themselves and finds again on every device: how wide a menu is and which are folded, the emoji they used last, the phone their calls ring on. The page keeps with `keepSoon` (`page/start.js`).
- `fieldlines.js` the fields of an intent (`@DueDate 2026-12-31`): which lines give a value to one, what it holds, as the ledger says by where the field stands, and the change of one where it is read. How: `docs/ledger.md`, "The fields of an intent".
- `inside.js` the intents inside an intent: which of the intents it leads on to show with it, and how open. One rule, a list on the ledger (`@IntentsInside`).
- `timed.js` what took the time of a page: whoever may run the background jobs and sends the header `x-timing: 1` with any address is told in `Server-Timing` how long
  the database was at work, how many questions it was asked, and the six longest, each with the line of the code that asks it. With
  `x-timing: plan` the log says besides how the database went about the longest.
- `pulse.js` the ledger's pulse: what the newest chain is, asked once a second at the most, and what the new ones are about, which `memory.js` is told, and whose they are, which `menucount.js` is told.
- `merge.js` Merge, from an entity's dropdown: one entity into another.
- `linkvalues.js` Mass Edit Links, from an entity's dropdown: the value on each intent that references an entity.
- `unique.js` Unique per Entity: an email or a phone number belongs to one entity.
- `profiles.js` dynamic profiles: the fields the ledger asks of an entity, read from the ledger's own lists.
- `points.js` points: what a member earned by discovering intents, and by writing intents others discover, counted from the ledger.
- `social.js` what a member does with one press: like, save, follow, subscribe, mute, block, report.
- `copies.js` a locked copy of the whole ledger, every night, in the bucket the site keeps its files in: only what came or changed is written, and part of it is read
  back to prove that it opens. A night is kept as long as `@DaysACopyIsKept` says. `tools/restore.js` opens a night and writes it into an empty database.
- `media.js` photos and videos: checked, stripped, named by their SHA-256, kept in a bucket. A receipt may be a PDF: only where the sender says so, and only locked.
- `pictures.js` the pictures other companies serve (`@PicturesFromElsewhere`), of entities and behind home pages, copied into that bucket.
- `sharecard.js` how a site shows itself outside its own pages: what a pasted link says, and the site kept on a phone as an app.
- `mail.js` who an email is from, and how it says it can be stopped.
- `reach.js` who may still be written to, and what became of what was sent: emails stopped with one press, addresses that bounced or reported one as spam, phones that answered STOP, sign-in texts that did not arrive. Every email to a member but a sign-in code goes out through `writeTo` in `server.js`, which asks it first.
- `sitekey.js` the site key (`MENCH_SITE_KEY`): sessions, sign-in codes, fingerprints, and the lock of what a connection holds of its service (`lock`, `unlock`).
- `applayer.js` the app layer: which app the work now running belongs to, stamped on every chain it writes.
- `claims.js` what one server is doing that no other may do meanwhile.
- `numbers.js` every number the site decides by (how often, how many, how long, how large), read from the ledger: `const MOST = require('./numbers')({ title: 'CharactersInTheTitleOfAnAnswer' })`. How: `#GiveANumberThatDecidesItsEntity`.
- `handover.js` what a server has in its memory and the ledger does not hold, such as how often somebody did a thing this hour, handed to the server that takes its place at
  an update: `handover.map('name', map)`.
- `often.js` how often somebody may do a thing: so many times in an hour. `const intents = often(() => MAY.intents); if (!intents(me.id)) throw …`
- `shape.js` how long a tree of intents is to walk.
- `lang.js` which language a text is written in, worked out offline: by its letters, or by the small words each language has on the ledger (`#TellALanguageByItsSmallWords`).
- `answers.js` the answers to an intent that asks several things at once: each a link of its own, on the list of the form that asked, and how they are read together.

## The words of the site

- `words.js` what the site says in its own words, as entities on the ledger: which texts, in which lists.
- `say.js` the server's side of it: `Sx()`.
- `terms.js` the words the texts take from entities: `{space}`, `{a space}` and `{Spaces}` are all said by the one entity that names it, so that
  renaming that entity changes every text. How: `#SayInBracesWhatMenchCallsAThing`.

## Menus and looks

- `leftmenu.js` the left menus, apps, intents and entities in one list: everyone's, a site's, a space's, and what a member pinned and
  sorted over the one they have; each one entity on the ledger. Which one somebody has, and who may change it. The window that changes
  them is `page/leftmenueditor.js`; pinning from an extended menu and sorting in the menu itself is `page/leftmenupins.js`.
- `homes.js` the homes somebody may ask something for, and how one is found by its nickname or its address: what the reports of a home pick from (`page/homepick.js`): Request Fix, Order Supply, Log Expense and a check of Inventory. `among` says which home a task names, `called` what homes are called to whoever looks after them. Units and single homes, no multi-units, and listings mapped as one arbitrage as one home.
- `forms.js` the forms of the apps, each a tree of intents: what a form asks, for the page of its app and for whoever walks it on Mench, how what was filled in is sent to the app, and the list of them all
  (`/api/forms`). What an app with code of its own sends is said in `apps/<id>.forms.js`.
- `formlists.js` what a member picks from at a step of such a form where the list is their own: their projects and the people in them, their calendars, reservations, tasks and AI models, and whether they have
  anything to fill a form in for.
- `saidapp.js` an app that has no code of its own: an intent on the ledger says what its page shows (`@AppPage`), its form, what it lists, its columns and its buttons. The page draws it with
  `page/saidapp.js`, whose lists the other tabs of Operations are drawn by too (`page/reports.js`). Order Supply and Request Fix are two. It also gives what waits for a home's next checkout its day (`@JobNextCheckouts`), and writes what a guest reports as the guest (`report`). How: `#AddAnAppToMench`.
- `pins.js` what an intent or an entity in a left menu opens on: its own page, or an app (Documents with `#about`, Tasks with one space).
- `menucount.js` the number beside each entry of the left menu: what each app's counts, as the ledger says it (`@MenuNumbers`), and when it is counted again. How each is
  counted is `menuCount` in `server.js`. How: `#AddAnAppToMench`.
- `menus.js` every other menu, as the ledger lists it: the bar of the New window (a tree), and every row of tabs,
  filter, order, column and state the site shows, in one group for each app. It loads each app's own from
  `apps/<id>.menus.js`. How: `#MakeAMenuAListOfEntities`.
- `iconfor.js` an icon for a thing by the words of its name, where nobody chose a picture and no emoji is called that (`#SuggestAnIconForAName`).
- `emoji.js` every emoji, an entity under its group: what the emoji list is made of, and Unicode's own list read once a day for new ones.
- `fonts.js` the header font, the body font and the size of the text.
- `discoveryapps.js` which app a tree of intents opens in, Slide or Discover, as a member or a site chose.
- `colors.js` the colors the site is drawn in, each an entity under `@Colors` with how it looks on a light page and on a dark one. How: `#DrawInAColorOfMench`.
- `ranges.js` the ranges of time a page adds its numbers up over.

## AI

- `skills.js` the instructions the site works by: each a skill on the ledger, an intent that references `@Skill`, read from memory. How: `#TellAModelSomethingThroughASkill`.
- `ai.js` who answers an intent, asking them, and the reply they write: the AI models it references, each with a member's own key.
- `aimakers.js` how each maker of AI models is asked, and what comes back: an answer, a picture, a video, what a key can use. It reads no ledger.
- `severalais.js` several AI models at one intent: a team, a step of a workflow, a ranking.
- `translate.js` an intent in another language, by an AI model its reader connected.
- `answer.js` what an answer is made of, the one standard for every model: each thing with a name an entity, each idea an intent of one kind (`@IntentKinds`),
  and how both are read back from an intent's own lines.
- `misses.js` which AI models have stopped answering a member: the last two answers asked of one did not come, read from the ledger. They are told once, and a loop and
  Auto leave it out.
- `things.js` the entity behind a name, for an answer, a ranking, a draft and Distill: found by its letters, without its maker, or by a name it had before,
  and made under its kind (`@EntityKinds`) where there is none.
- `agree.js` what several models answered to one intent, side by side: what most put first, each thing with its place in every answer, and the ideas that say the
  same, found by one press of whoever asked.
- `stream.js` an AI model's answer, read while its maker writes it: the pieces of each service put together, and what an answer that was cut off had taken.
- `tally.js` what an answer took and what that cost, as the lines it ends with.
- `job.js` an AI job (`@AIJob`): work a model plans, its member says yes to with the most it may cost, and it does step by step. The plan is an answer, its steps the intents it leads
  to, and one link says how it stands, so a restart loses nothing but the step it was on.
- `workflow.js` a workflow (`@AIWorkflow`): the steps an intent leads to, each asked of a model, or a task, a message, a value or a yes by what it references under `@WorkflowSteps`. Every step
  that is done is a link on the ledger, so a run goes on where it stood after a restart.
- `harness.js` the harness as the ledger holds it: routing, budgets, fallbacks, and what one intent says over its writer's settings (`settings`).
- `commands.js` AI commands: what an intent references beside its AI to say how it is answered. One that only changes what the model is told
  needs no code: an entity under `@AICommands`, and a skill that references it.
- `context.js` the context of an intent: what it references, and nothing else. The one rule of what an AI model is told: an intent it leads to with
  its whole tree, an entity it references with that entity's intents, as far as its member goes, and only what everybody who reads the answer may read.
- `sendpreview.js` what an answer to an intent is made of and what each part comes to, counted before the intent is published.
- `guard.js` guardrails: what is masked before a model sees an intent, and what an answer is held back for.
- `rank.js` a ranking: several models rank the same things.
- `replies.js` who answers a reply to an intent an AI wrote.
- `conversation.js` a conversation: the intents above a reply up to the first, and how much of them an AI is told. An answer, what is shown before
  one is asked for, and the page of an intent all read it here.
- `tolist.js` Send to a List, from an intent's dropdown: its writer sends it by email or by text to a space they run or a list they made, once to each, in steps.
- `aiedit.js` AI Edit, from an intent's dropdown: up to three of a member's models write a new version of the intent, or of the intents inside it too, and the member keeps the parts that are better.
- `webpages.js` a page of the web as an entity under `@WebPages`, found by its address or written once: those a member brings on with Mench for Chrome, and those an AI
  model's answer cites, which it references. Who sees one that was looked up for a closed intent is asked as it is of a photo.
- `acts.js` AI actions: an AI app acts through the apps its member connected. What each action does, and what it is given, is a skill of its own (`is`, `actions` in `skills.js`).
- `lookin.js` what an AI model may look up on Mench itself, as the member who asks and only to read: who arrives, which listings there are, which nights are free, who somebody is, the
  tasks and the calendar. One more is an action in this file and its skill under `#LookIntoMench`.
- `hostacts.js` what an AI model may do at Guesty, PriceLabs and Twilio: look at a reservation, at the nights and at the prices of a listing, and propose a change of them, an answer to a guest or a text. Each goes
  through the function the member's own press goes through, and nothing happens before they approve it. One more action is an entry there and a skill of its own.
- `outbound.js` a request to an address somebody typed: https and a public host only.
- `lanes.js` how a connection asks another service no faster than it allows: one lane to an account, its requests a gap apart.
- `oauth.js` signing an AI agent in (OAuth 2.1, as the Model Context Protocol asks).
- `google.js` signing in at Google and asking it, for each connector to Google (Gmail, Google Calendar, Google Drive).
- `mcp.js` `/mcp`: the API as tools inside an agent.
- `a2a.js` `/a2a`: this site as an agent other agents call.

## Hospitality (what the PMS connections brought in)

- `portfolio.js` Listings, People, Reservations, Reviews, Channels and their calendars: one file for several apps.
- `bookings.js` where a booking stands, how a listing is built and which booking site a channel is: by the entity a PMS's word belongs to, and never by the word.

## The page

- `pageparts.js` the page's parts as they are sent: what every page shares, and each app's own by itself (above, and `docs/site.md`).
