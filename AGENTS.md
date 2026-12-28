# Working on Mench: start here

For whoever opens this repository to work on it, an AI agent or a person, with no memory of what came before. It is the
short orientation: what Mench is, the rules, where things are, how to test and push, and what never to do. What an app does,
in full, is an intent on mench.com, one for each app, under https://mench.com/documents/SeeWhatEachAppDoes. How it does it, and how it sits on the
ledger, is in `apps/<id>.md`, beside its code; what several apps share is in `docs/`.

## What Mench is

An open-source social network and protocol (AGPL-3.0), live at https://mench.com. **The intent `#about`,
https://mench.com/about, is the full account**: the top of a tree of intents on the ledger that says what Mench is, how the
protocol works, how to use it and how to build on it. The app Documents shows the whole tree as one document, at
https://mench.com/documents/about. A program or an AI model reads the same intents as
plain text at https://mench.com/about.md, and a short index of them at https://mench.com/llms.txt. Any intent has such a text (`/Hashtag.md`),
and so has any entity (`/@Handle.md`). Read it before the
code; what follows here is only what someone changing the code needs on top of it.

One Node.js process answers for many domains; each domain is an entity on the ledger.

**The ledger is everything.** One append-only table, `mench.chains`, holds every entity, intent and link ever written.
Nothing in it is updated or deleted: a change is a new chain that names the chain it replaces (`voids`). What a chain says is
blanked for one reason only: whoever it is about asked for it (`mench.takedown()`; `apps/7663199.erase.js`, a password its owner
deletes). Three tables are caches of it (`mench.entities`, `mench.intents`, `mench.links`), kept by the database. There is one way to
write, `mench.append()`, defined in `db/schema.sql`. An entity (`@handle`) is who or what: a person, a place, a page, an app. An intent
(`#hashtag`) is why: what somebody means to say, ask or do. A message, a reply, a task and an AI's answer are each an intent, called by
what they are where they stand. What happens between them is a link of a type that is itself an entity, under one of the four kinds
(`@Follows`, `@Views`, `@Mentions`, `@Ideas`). The database refuses a link of any other type, and a new type from anybody but the owner.

**Everything on screen is on the ledger.** A label, a menu entry, an icon, a list, a setting, an app: each is an entity,
read live with its own name, picture and description. A list is the entities placed under another entity, in the order of
`num` on the links that place them. The site invents no names.

**What a thing is called is the ledger's to say**, today entity, intent, project and AI model, and the texts in the code say it in braces, by the
word they were written with (`{intent}`, `{space}`). The code, the tables and the addresses of the API say entity and intent too. Only the
handle something was **born** with keeps an older word, because it never changes: `'users'` finds @Entities, `'Post'` @Intent, `'NewIdea'` the
button New, `Workspaces` the spaces (`TERMS` and `NAMES` in `terms.js`). No text, name or description says user, post, source, note or AI app
to a reader (`#CallThingsByOneName`; `words.test.js` fails where one would). Nor ledger, chain or void: those are the code's own words (`ledger.js`,
`mench.chains`, `voids`) and these notes', and a reader is told of Mench, of a record and of a removal. See "Saying what Mench calls a thing".

**A handle can change; an id never does.** The code finds an entity by its id, by a name `ids.js` gives it, or by the handle it was born with
(`born.js`), never by the handle it wears today.

## The stack

- Node.js 20 or newer (production runs Node 26). The built-in `http` server: no framework.
- PostgreSQL through `pg`, no ORM: the ledger is read and written in the few words of `ledger.js`, and in plain SQL where they do not reach.
- The page is plain JavaScript: no framework, no bundler, no build step. It is written in parts that the server joins
  (`pageparts.js`).
- Five dependencies (`pg`, three of the AWS SDK, `tinyld`), and two for development only (`acorn`, `@types/node`).

This is deliberate. Do not add a framework, a bundler, a transpiler or a dependency unless the owner asks for it.

## Where things are

| Path | What is there |
|---|---|
| `server.js` | The web server: sites, sign-in, the API's own table (`api`), the request handler, what runs at a start, the background jobs. Still very large; see "Taking an app out of the shared files". |
| `apps/` | **Each app's own files, named by the id of the app's entity on mench.com.** `apps/43017.js` is Guesty. `apps/README.md` is the index: every id, its app, and what each file is. `apps/<id>.md` begins with the address of the intent that says what the app does, and goes on with how it does it: read both before you change the app, and say there what you changed. |
| `page/` | The page's code that every app shares, in parts. `page/order.json` lists every part in the order they are joined: these, and each app's own (`apps/<id>.page.js`). |
| `pageparts.js` | Joins the parts into `/app.js` as a browser asks for it, and leaves out the comments and the spaces lines begin with; every line stays where it was. `node pageparts.js <line>` says which part a line of `/app.js` is in; `node pageparts.js <name>` finds a name. |
| `web/` | What is sent as it is: `index.html`, `styles.css`, the fallback icons, pictures. |
| `engine/mench.js` | The grammar of `#` and `@` references, with no dependencies: which words of a text are references, and the form it is stored in. |
| `db/` | The schema (`schema.sql`), the chains a test's ledger begins with (`first.sql`), what keeps a database to it at each start (`keep.js`), what gives an older one the types of link of today (`types.js`), what is done to it once and then taken out of here (`said.js`), and what the ledger weighs and whether its caches are right (`measure.js`). |
| `tools/` | `words.js` wraps the texts the site writes (below). `test.js` runs every test. `appid.js` renames an app's files when its entity was merged into another (`node tools/appid.js <old id> <new id>`). `suffixes.js` brings the extension's list of shared endings (co.uk, myshopify.com) up to date: run it before a new version of the extension. `ledger.js` finds a question or a write still said in SQL that the root's `ledger.js` can say, and says it (`node tools/ledger.js --write`). `standin.js` reads, for a test that stands in for the database, what it is asked and what is written. `restore.js` opens the locked copy of a night, checks it, and writes it into an empty database. |
| `docs/` | What no app owns: `ledger.md` (how entities, intents and links are written, read and changed), `ai.md` (what an AI model is asked, told and allowed), `site.md` (what every page of a site shares). |
| `types.d.ts`, `jsconfig.json` | The shapes of the ledger for type notes, and what `npm run types` checks. |
| `*.test.js` | A test lies beside the file it tests. `npm test` runs every one. |

### The shared modules at the root

A file is at the root, under a name of its own, when it serves several apps or none. (`layout.test.js` fails when a file
here is not named below: add its line, or move it to `apps/` under its app's id.)

**The ledger and the site**

- `server.js` the web server (above).
- `ledger.js` the one way to read the ledger and to write on it: `mench.links(q, { entity_in: id, type: INCLUDE, alone: true }, 'entity_out')`, `mench.write(run, site.id, me.id, type, { … })`. See "Reading and writing the ledger".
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
- `tray.js` what the code needs and the ledger does not hold yet: entities, links, texts, skills and intents to be written once, and words of a description a change makes untrue. Usually empty. See "Adding an entity the code needs".
- `registry.js` writes what is in the tray, once, where the ledger never held it.
- `memory.js` what the server has read of the ledger's entities and lists, kept: read once, again every five minutes behind whoever asks, and at once when a chain changes what it was made of. See "Reading the ledger from memory".
- `listed.js` what a link says without a type of its own, as SQL: a field said of an entity, an intent on a list, two entities joined by a type whose value names what for; and the 54 types of link there are.
- `named.js` what a link says by naming an entity, in place of a word typed in the code: `const ROLE = require('./named')({ admin: 'TeamRolesAdministrator' })`, then `ROLE.admin` is what the link
  says and `ROLE.of(value)` reads it. See "Saying what a link is about".
- `entities.js` an entity by its birth, what stands under it, and a tree of both, as the ledger says them now.
- `ids.js` the entities this code knows by their number (Include, Void, Mention, the email a member signs in with), each named there: `const { INCLUDE, VOID } = require('./ids')`. No other
  file types the number of one (`ids.test.js`), and none is added: an entity made since is found by its birth.
- `born.js` finding an entity by the handle it was born with, and who made this Mench (`born.OWNER`: whoever wrote the entity of its home site). In SQL, `IS('u', …)` finds one (from an index); `BORN('u')` only says the birth of an entity already found: compared, it reads every entity there is.
- `refnames.js` names that follow a rename: every text that names an entity or an intent by its handle or hashtag.
- `ledgerorder.js` the one order of a list on the ledger, in SQL and in JavaScript.
- `spaces.js` who is in a space, what that opens and who runs it: the one rule. Every screen and every check asks it (`of`,
  `readers`, `ran`; in SQL, `GRANTED` in `server.js`), and none works it out again. What is changed about a space is
  `apps/5734145.js`.
- `zones.js` what day it is, and what time, where a space works and where a home stands: a space's own time zone (chosen in Spaces), else that of the one above
  it, else the site's (`@SpaceTimeZone`); a home's own before any of them. Whatever asks for today, for a month or for when a period began asks it, and none types a city.
- `rights.js` who may take a key action of the site: what only some members may do is an entity under `@KeyActions`, whoever an administrator placed under it may
  do it, and an administrator may do them all. Every gate asks it, `may(me, 'MayMergeEntities')` on the server and `given('MayMergeEntities')` on the page, and none asks for an
  administrator by itself. See "Letting only some members do a thing".
- `given.js` who the work of an intent is given to: `+@` (Entity Include), and `_@` (Admin Entity) as a task was given before. No intent names its own writer as its admin.
- `versions.js` the versions of an intent: what of it a model may write again, a new one saved, the ones before read and brought back.
- `readers.js` who reads a reply: whoever may read the intent it answers, until its writer says otherwise. And what an AI may be told for
  it: only what everybody who reads the answer may read (`everyone`, `tells`). Every part of what an AI is told asks here.
- `keeps.js` what a member keeps for themselves and finds again on every device: how wide a menu is and which are folded, the emoji they used last, the phone their calls ring on. The page keeps with `keepSoon` (`page/start.js`).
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
- `media.js` photos and videos: checked, stripped, named by their SHA-256, kept in a bucket.
- `pictures.js` the pictures other companies serve (`@PicturesFromElsewhere`), of entities and behind home pages, copied into that bucket.
- `sharecard.js` how a site shows itself outside its own pages: what a pasted link says, and the site kept on a phone as an app.
- `mail.js` who an email is from, and how it says it can be stopped.
- `reach.js` who may still be written to, and what became of what was sent: emails stopped with one press, addresses that bounced or reported one as spam, phones that answered STOP, sign-in texts that did not arrive. Every email to a member but a sign-in code goes out through `writeTo` in `server.js`, which asks it first.
- `sitekey.js` the site key (`MENCH_SITE_KEY`): sessions, sign-in codes, fingerprints, and the lock of what a connection holds of its service (`lock`, `unlock`).
- `applayer.js` the app layer: which app the work now running belongs to, stamped on every chain it writes.
- `claims.js` what one server is doing that no other may do meanwhile.
- `numbers.js` every number the site decides by (how often, how many, how long, how large), read from the ledger: `const MOST = require('./numbers')({ title: 'CharactersInTheTitleOfAnAnswer' })`. See "Adding a number that decides".
- `handover.js` what a server has in its memory and the ledger does not hold, such as how often somebody did a thing this hour, handed to the server that takes its place at
  an update: `handover.map('name', map)`.
- `often.js` how often somebody may do a thing: so many times in an hour. `const intents = often(() => MAY.intents); if (!intents(me.id)) throw …`
- `shape.js` how long a tree of intents is to walk.
- `lang.js` which language a text is written in, worked out offline: by its letters, or by the small words each language has on the ledger (`#TellALanguageByItsSmallWords`).
- `answers.js` the answers to an intent that asks several things at once: each a link of its own, on the list of the form that asked, and how they are read together.

**The words of the site**

- `words.js` what the site says in its own words, as entities on the ledger: which texts, in which lists.
- `say.js` the server's side of it: `Sx()`.
- `terms.js` the words the texts take from entities: `{space}`, `{a space}` and `{Spaces}` are all said by the one entity that names it, so that
  renaming that entity changes every text. See "Saying what Mench calls a thing".

**Menus and looks**

- `leftmenu.js` the left menus, apps, intents and entities in one list: everyone's, a site's, a space's, and what a member pinned and
  sorted over the one they have; each one entity on the ledger. Which one somebody has, and who may change it. The window that changes
  them is `page/leftmenueditor.js`; pinning from an extended menu and sorting in the menu itself is `page/leftmenupins.js`.
- `saidapp.js` an app that has no code of its own: an intent on the ledger says what its page shows (`@AppPage`), its form, what it lists, its columns and its buttons. The page draws it with
  `page/saidapp.js`. Supplies is one. See "Adding a screen (an app)".
- `pins.js` what an intent or an entity in a left menu opens on: its own page, or an app (Documents with `#about`, Tasks with one space).
- `menucount.js` the number beside each entry of the left menu: what each app's counts, as the ledger says it (`@MenuNumbers`), and when it is counted again. How each is
  counted is `menuCount` in `server.js`. See "Adding a screen (an app)".
- `menus.js` every other menu, as the ledger lists it: the bar of the New window (a tree), and every row of tabs,
  filter, order, column and state the site shows, in one group for each app. It loads each app's own from
  `apps/<id>.menus.js`. See "Adding a menu".
- `iconfor.js` an icon for a thing by the words of its name, where nobody chose a picture and no emoji is called that (`#SuggestAnIconForAName`).
- `emoji.js` every emoji, an entity under its group: what the emoji list is made of, and Unicode's own list read once a day for new ones.
- `fonts.js` the header font, the body font and the size of the text.
- `colors.js` the colors the site is drawn in, each an entity under `@Colors` with how it looks on a light page and on a dark one. See "Drawing in a color".
- `ranges.js` the ranges of time a page adds its numbers up over.

**AI**

- `skills.js` the instructions the site works by: each a skill on the ledger, an intent that references `@Skill`, read from memory. See "Telling a model something".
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

**Hospitality (what the PMS connections brought in)**

- `portfolio.js` Listings, People, Reservations, Reviews, Channels and their calendars: one file for several apps.
- `bookings.js` where a booking stands, how a listing is built and which booking site a channel is: by the entity a PMS's word belongs to, and never by the word.

**The page**

- `pageparts.js` the page's parts, joined (above).

## The rules every change follows

**The rules are on the ledger, not in this file**. Each is an intent, a skill of the space @MENCH, titled by its
intention, and all of them stand under one intent:

    https://mench.com/BuildMenchByTheseRules         as a page
    https://mench.com/BuildMenchByTheseRules.md      as text: read it before you change anything

A rule is changed there, by whoever may change any intent, and holds from then on. A new rule is a new intent under one of these. What
follows is only which rules there are, so that you know what to look for:

- **Keep Mench the source of truth, so anyone can see and change what it is** (`#KeepMenchTheSourceOfTruth`): `#KeepTheTypesOfLinkFew`, `#ShowNothingFromThinAir`, `#NameEverythingFromMench`, `#WriteEveryInstructionOnMench`, `#PutEveryEntityTheCodeNamesOnMench`, `#TitleEveryIntentByWhatItIsFor`, `#KeepEverythingInTheMenchTables`, `#AddToMenchAndNeverRewriteIt`, `#ReadMenchFromMemory`, `#KeepOneOrderForEveryReader`, `#FollowEveryRename`, `#OpenByNumberAsWellAsName`, `#SayAllOfMenchOnAbout`, `#MakeEveryEntityAndIntentAContext`.
- **Write who did what on every record, so it can always be traced** (`#WriteWhoDidWhatOnEveryRecord`): `#WriteWhatAPersonAsksForAsThem`, `#WriteAnAIsChangeAsThatAI`, `#StampTheAppOnEveryRecord`, `#PublishOnlyWhatItsAuthorHasRead`.
- **Let Mench decide who may see and do what, never a setting on the server** (`#LetMenchDecideWhoMay`): `#LetAccessGoDown`, `#ReadAdministratorsFromMench`, `#IncludeByFollowingAndLeaveOutByBlocking`, `#LetTheWriterChooseWhoReads`, `#ActWithNoMoreThanAMembersRights`.
- **Speak in words Mench holds, and call each thing by one name** (`#SpeakInTheWordsOfMench`): `#MakeEveryTextAnEntity`, `#CallThingsByOneName`, `#LetAReferenceDecideAndNeverAWord`, `#FindWhatIsThereBeforeMovingARule`, `#LeaveEnglishUnsaid`, `#ShowAnIntentAsItWasWritten`.
- **Spend AI tokens with care, and only the member's own** (`#SpendAITokensWithCare`): `#LetMembersBringTheirOwnAI`, `#SpendNoTokenARuleCanSave`, `#WriteOnEachAnswerWhatItTook`, `#KeepOneEntityForOneModel`.
- **Keep secrets secret, and every other setting on Mench** (`#KeepSecretsSecret`): `#KeepTwoSettingsOnTheServer`, `#ShowAPrivateValueToNobodyElse`, `#NeverPutASecretInTheCode`, `#NeverShareTheDatabase`.
- **Make every screen behave the same way, so what is learned once holds everywhere** (`#MakeEveryScreenBehaveTheSame`): `#ConfirmBeforeTakingAnythingBack`, `#CloseAWindowByItsX`, `#OpenOneWindowAtATime`, `#ShowOrganisationsSquareAndPeopleRound`, `#LetAListGoOnByItself`, `#GiveEveryAppOneKindOfAddress`, `#PinOnlyAppsWithAView`.
- **Keep the code small, plain and tested, so anyone can follow it** (`#KeepTheCodeSmallAndPlain`): `#MakeTheCodeAsSmallAsItCanBe`, `#NameAnAppsFilesByItsNumber`, `#AddNoFrameworkAndNoBuildStep`, `#TestEveryChangeBesideWhatItTests`, `#PushKnowingItIsLive`.

## How to

### Saying something to a reader

On the page, write the text plainly where it is shown, then run `node tools/words.js --write`: it reads the page with
a parser and wraps each text in a call that names its entity. `Tx(handle, text, ...values)` is a text, `Hx` the same made
safe for HTML, `Mx` one that keeps a few tags of its own (`<b>`, `<i>`, `<code>`). A `{}` in the text is where a value
goes. On the server, write `Sx('', "The text {}", value)` where a person will read it, then run
`node tools/words.js --fix`, which gives the call its handle. At the next start the server writes an entity for every new
text, and takes off the ledger each one that is said no more (`[words]` in the log). `node tools/words.js` alone says what is still bare, and ends with an error when anything is.

What is put into the page as HTML is escaped first: `esc()` around whatever somebody wrote, `Hx` in place of `Tx` for a text of the site
(`escape.test.js` fails where one is not).

A word kept in a table (the maker of an AI model, where a key is made) is `Sx.late(() => Sx('', "…"))`: said each time it is read.
What a reader sees is never compared with a typed word: keep a key beside it, and say the words where they are shown.

A text is read when it is needed, never once when a file is loaded: a text kept in a table from the start would not
follow the ledger when its entity is renamed.

### Saying what Mench calls a thing

The words Mench speaks in (intent, entity, space, AI model, connector, site, listing, invoice and the rest) are entities, listed under `@Terminology`,
and so is every app, service and company a text names. A text says one in braces, as the code calls it, and it is said as that entity is called
today. So renaming one entity changes it everywhere, and the code never knows: it says `{space}`, whatever `@Spaces` is called by now.

- `"Nobody else is in this {space}"`, `"Share it with {a space}"`, `"{Spaces} you belong to"`: one or several, small or capital. The article stands
  inside, because a new word may need the other one (an intent, an idea). `TERMS` in `terms.js` says which entity is behind a word.
- `{model}` is the last word of a longer name (AI Models). `{AI Settings}`, `{Stripe}`, `{a PMS}` is what one app, page, service or company is called,
  letter for letter; the ones that mean nothing else are in `CALLED` (`terms.js`), and the tool puts them in braces by itself.
- `{[Publish]}` is what a button says: the button's own text, where another text speaks of it.
- One thing has one name in every text: a stay somebody booked is a `{reservation}`, a place that is let a `{listing}`, a program that answers an `{AI model}`.
  `{@Skill}` is the handle an entity goes by today.
- `node tools/words.js --write` puts the braces in a new text of the page and `--fix` in one of the server; `node tools/words.js` fails where a term
  stands bare. It leaves the words that mean something else as often as not (a link to a page, to reply) to whoever writes the text.
- Never put a sentence together from a name (`W('X').toLowerCase()`): write the sentence, with the term in it.
- What a sentence is handed is a word too. A key of the code is never shown: `W(t.state)` says a state by its name, and a text each stands for
  `'entities'` or `'stopped'`.
- A name or a description laid in `tray.js` says a term in braces too, and is written on the ledger with the word of that day.
- What the server writes itself is a text too: the description of an entity it makes, the title of an intent, the lines of an email, what a loop did.

**An entity whose name comes from another follows it, the value of that link being `@NamedAfter`**: New Entity follows Entities. Whoever renames Entities is shown New Entity
and every other in the new words, with the descriptions and intents that say it, and changes them together (`related.js`). A new entity whose name
holds such a word says so where it is laid in `tray.js`: `named: 'users'`, the handle the one behind it was born with.

**The word is left out where it is plain without it.** An intent is what everything here is, so the button says New, a dropdown Delete, and a line
"Only you can read this". It is said where a reader would otherwise ask what is meant: "2 intents", "That intent does not exist".

### Telling a model something

Nothing a model, an agent or a guest-facing assistant is told is typed in the code: each instruction is a skill, an intent on the
ledger that references `@Skill`, `@MENCH` and each entity it is about (`skills.js`; `skills.test.js` fails where one is typed).

1. Beside the code that needs it, say what the skill has to hold: `const skill = require('./skills').reads({ ReviewAnAnswer:
   { needs: 'answer', may: 'by' } })`. `needs` are the values the code fills in and the skill must keep, `may` the ones it may
   leave out, `lists` what it repeats, `holds` the names the reply is read by, `both` that a line of dashes parts what is told
   from what is shown. Then read it: `skill('ReviewAnAnswer', { answer, by })`.
2. Write its first words in `tray.js`, under `skills`: the hashtag it is born with, a title that says its intention, one line that says
   when it applies, the entities it is about, what it says, and `after`, the intent of the tree it stands under
   (https://mench.com/documents/ImproveWhatMenchTellsAIs), where whoever wants to change it finds it. The server writes it once at its next start, in
   the site's own name; once the owner has read it, a `by` of its own says so.
3. Once it is on mench.com, take it out of the tray. From then on it is changed on the ledger, like any intent, and the
   site does as it says within five minutes. A change that loses what the code needs is refused where it is made.
4. To give a skill something new the code needs, edit the intent on mench.com first, then push the code that needs it.

In a test, `require('./skills').stub()` stands each skill in as the bare list of what it holds, since a test has no ledger.

### Adding an entity the code needs

Nothing the ledger holds is said again in the code: no name, no picture, no description, no order. The code names an entity by
the handle it was born with, which never changes.

1. Lay it in `tray.js`, under `entities`: its handle, name, cover, description, and what it stands under. Two entities the
   ledger holds already are placed by a line under `links`. All of it is written in the owner's name, as he asked for the site's sentences, its icons and what About says.
2. At its next start the server writes it, in the name the tray says (`by`), where the ledger never held it (`[registry]` in the log). Find it with
   `born.idOf(q, 'TheHandleItWasBornWith')`, or with what it is called and what stands under it (`entities.js`).
3. Once mench.com holds it, take it out of the tray. From then on it is changed there.
   **It is never a new type of link** (#KeepTheTypesOfLinkFew): only the owner adds one, by hand, and the database refuses it from anybody else.
   What a link is about is said by the entity it names (`listed.js`). A setting or a state of an entity is an Include from the field that says it: `saysOf('l', field)` reads
   it. A state of an intent is a list it stands on: `onList('l', list)` reads it. A field of an intent is a line of it, a Mention with a value. Two entities are tied by an
   Include or a Follow whose value names what ties them (`for$`; `docs/ledger.md`). What other links say already is not written again. What Mench calls a
   thing stands in braces in the tray too (`{a space}`), and is written as its entity is called that day.
4. A description on the ledger that your change makes untrue is said anew by a line under `changes`: `{ handle, was, now }`, the
   words it says today and the words that take their place. Only where it still says them, so what somebody wrote there since stands.

### Deciding what the site does

Never by a word (`#LetAReferenceDecideAndNeverAWord`): not by what an entity is called, what an intent says or what a text begins with.
Whoever renames an entity or writes in another language would change what the site does, and nobody would see it.
`wordsdecide.test.js` reads every file and fails where a new word decides.

- **What stands under an entity** decides: whether a booking holds its nights is the stage its status is placed under (`bookings.js`),
  what a number counts is the unit its term is placed under. Moving the entity changes what the site does; renaming it does not.
- **What an intent references** decides what is done with it.
- **A word that comes from elsewhere** (a booking system, an AI maker, a person on WhatsApp) is matched once to what it means here,
  by a line of the skill `#KnowWhatOtherServicesMean`: `means('credit', text)`. Where it stands for an entity, the line references that entity: `G.which('channel', word)` (`theirwords.js`).
- **What is kept by its name**, because it was read from another service, is found by every name its entity was ever called (`called` in `entities.js`).
- **What a member keeps for themselves** goes on the ledger (`keeps.js`), never in one browser alone.

### Saying what a link is about

What tells one link from another of the same type (who runs a space, whose key paid for an answer, what became of a message) is never a word in its value: it is an entity the value names by its
number, `@123`, with the rest after a space (`named.js`). So it has a name and a description anybody can read and change, it is said in the reader's words, and it lists every link that says it.

1. See first whether there is one: the state a menu shows (`named(menus.births('SendToListStates'))`), a field, a kind. Where there is none, lay it in `tray.js` under `WhatLinksSay`.
2. `const SAID = require('./named')({ sent: 'GenieAnswerSent' })`; write `SAID.sent`, or `SAID.say('piece', of, n)` with more after it; read it with `SAID.of(value)` and `SAID.rest(value)`; ask for
   it in SQL with `SAID.is('l.value', 'sent')` and `SAID.at(…)`. `{ marks: true }` where an app writes it on a line of a text: such a line is no words of its writer.
3. Read `SAID.sent` where it is needed, never once as a file is loaded. A fact beside it that is a number, a time or another entity has a place of its own in the link (`num`, `entity_in`), where a
   question can find it.

### Letting only some members do a thing

What not every member may do is a key action, an entity under `@KeyActions` (`rights.js`). No file asks whether somebody is an administrator: `rights.test.js` fails where one does.

1. Lay it in `tray.js`: its handle begins with `May` (`MayMergeEntities`), its name says the action, its description what whoever has it may do and
   what it leaves out, and it stands under `KeyActions`. An app under a superpower that it opens is placed under it by a line under `links`.
2. Ask for it where the thing is done: `needs(me, 'MayMergeEntities')` refuses with the one sentence every such gate says; `may(me, …)` only answers;
   `rights.can(id, …)` answers for a member by their number, for a loop. On the page `given('MayMergeEntities')` says whether to draw what does it.
3. What would let somebody take more than they were given stays an administrator's: who stands under a superpower or a key action
   (`rights.kept`), signing in as whoever has one, a loop somebody else wrote. That alone is asked with `mayAll(me)`, in the files the test names.
4. Say in the table of `apps/10957.md` what asks for it (`rights.test.js` holds that every action the code names is there). The app Superpowers shows it by itself, with who has it.

### Reading and writing the ledger

Every file does both in the same few words (`const mench = require('./ledger')`, whose first lines list them all):

```js
const [u] = await mench.entities(q, { named: handle }, 'id, handle, creator');                       // by its handle, capitals aside
const rows = await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, type: INCLUDE, alone: true }, 'u.id, u.name, l.value', UNDER('l'), 200);
const id = await mench.write(run, site.id, me.id, INCLUDE, { entity_in: list, entity_out: u.id, voids: had && had.id });      // a change names the chain it takes the place of
await mench.takeBack(run, site.id, me.id, rows.map(r => r.id));                                      // several at once
```

- A rule of another module stands under `if`, and names its values by name: `if: GRANTED('p', ':me'), given: { me: me.id }`.
- What joins tables by more than what a link names, adds up over several, or walks a tree stays in SQL (`node tools/ledger.js --rest` lists each, and why).
- `node tools/ledger.js` finds what is written out and need not be, and `ledger.test.js` fails where there is one: `--write` says it anew by itself. After a merge that
  met another change in a question, keep your side of it and run that.
- A test that stands in for the database reads both forms with `tools/standin.js`: `links.filter(fits(sql, args))`, `writes(sql, args, c => …)`.

### Reading the ledger from memory

What an entity is called and what stands under a list are asked for on every page, and change a few times a day. They are read
once and kept (`memory.js`): `made('what it is', async () => …)` keeps what the function makes of the ledger's entities, and
makes it again when a chain changes one of the entities or lists it read. Never keep an intent, a link with an intent in it, a count
of either, or who may read what: those are asked of the database each time (`q`). While one page is put together, the same
question is asked of the database once.

### Adding a number that decides

How many, how often, how long, how large, after how many days: a number a person could want otherwise is an entity on the ledger, in one of the lists under
`@NumbersThatDecide`, and never typed where it decides (`numbers.test.js` fails where one is).

1. Lay it in `tray.js`: `{ handle: 'IntentsAnHour', name: '{Intents} an Hour', cover, under: [['MemberLimits', 40, '30']], bio }`. How much it is, is the value of the
   link that places it in its list, as a person says it: minutes, MB, percent. Its name says what it is a number of. Add it to `numbers.test.json` too: a test has no ledger.
2. Read it where it decides: `const MAY = require('./numbers')({ intents: 'IntentsAnHour', wait: ['MinutesAnAnswerMayTake', 60000] })`, then `MAY.intents`. The second of a
   pair is what the number is taken times (minutes to milliseconds). Never as a file is loaded: the ledger is not read yet, and the number may change. Where a function
   takes it once, hand over what reads it: `often(() => MAY.intents)`.
3. Several numbers to choose from are one value, `10, 100, 1000`, read as a list. A list of choices that each stand for a number (the delays of an AI model, how often
   a connection is updated) is read on the server with `require('./numbers').choices('AIResponseDelay')`.
4. A sentence that says the number is given it: `Sx('', "At most {} {intents} an hour", MAY.intents)`.

What stays in the code is what is no decision: a type's id, a day in milliseconds, what another service or a standard fixes, how the program goes about its own work.

### Drawing in a color

Every color is an entity under `@Colors`, and how it looks is the value of the link that places it there: `#1f6bff, #5b93ff`, on a light page and on a dark one. Neither the
sheet nor the page writes one (`colors.test.js` fails where one is).

- In `web/styles.css`, name it: `var(--blue)` is the entity born `ColorBlue`. A part of it is `color-mix(in srgb, var(--blue) 12%, transparent)`. White and black stand as they
  are over a picture and in a shadow.
- On the server, where there is no sheet (an email): `colors.of('blue')`.
- Use one there is. A new one is a line of `tray.js`, `{ handle: 'ColorTeal', name, cover, under: [['Colors', 17, '#0a7d7d, #4fc3c3']], bio }`, and one of `colors.test.json`.

### Giving the server something to do by itself

What the server does with nobody asking is a loop that Mench keeps for itself: an intent says what it is for, how many seconds lie between two of its runs and
which work it is, and `jobs.add` in `server.js` does the work. No timer of its own is ever set: what stands on no list is known to nobody when it fails. How, step by
step, is in `apps/6172865.md`.

### Adding a screen (an app)

**First see whether it needs code at all.** An app that draws a form and lists what was written with it, or lists the intents that reference something, is said on the ledger and nowhere else: an entity under `@apps`, and an
intent that references `@AppPage` with that entity on the same line and says the rest on lines of its own (`@AppForm`, `@AppLists`, `@AppColumns`, `@AppButtons`, `@AppAdds`). `saidapp.js` reads it within seconds, and the app has its
page, its place in Apps and in every menu, and its number. Placed under the tabs of another app, it is one of them. https://mench.com/MakeAnAppWithoutCode says how, and `#ShowTheSuppliesOrdered` is one. What such an
app cannot do yet is best added to `saidapp.js`, for all of them.

One that does need code is three things: an entity under `@apps` (laid in `tray.js`), whose description says what the app is, its entry in `APP_VIEWS` (`page/start.js`), and its
handle in `DRAWN` (`apps/6287.js`): what this code has a page or a window for. Whether it is open is the ledger's to say. An app placed under another group of
`@AppStoreGroups` than Live is closed to everyone, with all it does; one under a superpower is open to whoever was given it (`rights.js`). Only an app with a view, a page
of its own (`page` in `DRAWN`), can stand in a left menu (`hasView`, `server.js`): a connector, a skill or a loop alone cannot. Then give the app its own files from the first day:

1. Start the server once so the entity is written, and read its id (`GET /api/apps` on mench.com after the
   deploy; on a development copy the id differs, so use mench.com's).
2. The server's side goes in `apps/<id>.js`, as a function that is handed what it needs
   (`module.exports = ({ pool, q, pub }) => ({ … })`) and is required once in `server.js`.
   What its page reads is one line in `READS` (`server.js`): its address, under whom it answers (`anyone`, `member`, `here`: signed in
   on the site itself, `known`: a refusal for anybody else), and what it gives. What a member writes through it goes through a door: one
   line in `DOORS`, its address under whom it opens to (`anyone`, `member`, `here`, `person`: signed in on the site, and no loop). What
   either does gives back the answer, or throws what it has to say: `pub.Say` for a mistake, `pub.Refuse` for what is not theirs to do.
   `doors.test.js` holds that every address the page asks for is there, and that each belongs to its app (`DOING`, `server.js`), so that an app that is closed is closed whole.
3. The page's side goes in `apps/<id>.page.js`, added to `page/order.json` where it belongs in the order.
4. Its tests go in `apps/<id>.test.js`. Say what the app does in an intent of its own ("Saying what an app does"), how it does it in `apps/<id>.md`, and add its
   line to `apps/README.md`.
5. Say what the number beside it counts, for whoever puts it in their menu: an entity born `Count` and a name under `@NumbersOfHowMany`, or under `@NumbersThatWait` for what
   waits for the member, with the app under it (both laid in `tray.js`, each with a line in `menucount.test.json`), and how it is counted in `menuCount` (`server.js`). An app
   with nothing to count stands under `@AppsWithoutANumber`. `menucount.test.js` names a page that does neither, and so do the Test Cases of the site.

An app that is a tab of another (Licenses, in Listings) is all of the above, with its entity placed in the row of tabs of that app on the ledger (`@ListingsTabs`; `ROWS` in `menus.js` names each) and nothing in the code to say so: its own address then leads to
the tab, and taken out of there it is an app by itself. One that is an app by itself as well (Tasks, in Operations) stands under `@TabsThatStandAlone` too, one shown only while it has something under `@TabsWhileThereAreAny`. What an app opens on (one intent, one entity) is listed
the same way, under `@AppsThatOpenOnAnIntent` and `@AppsThatOpenOnAnEntity`. A tab that is only a part of its app (a kind of person, in People) is
an entry of that menu and nothing more: `partAt('people')` says which one the address opens, and `partNums` keeps the number each shows.

Until the id is known the files may carry a working name at the root; rename them before the work is called done.

### Adding a menu

A menu, a row of tabs, the choices of a filter, the columns of a table, the states a thing can be in, the lines of a
dropdown: whatever a person chooses or reads from is a list of entities on the ledger, never a list typed in the page.
`menus.typed.test.js` fails where one is typed.

1. Lay the menu and its new entries in `tray.js`: the menu under its app's group, which stands under `@Menus`, each entry under
   the menu with its place in it. An entry the ledger holds already is a line under `links`. A new name says intent and entity, or neither where it is plain without.
2. Say what the code calls each choice, and nothing else: `{ TheMenu: { key: 'TheHandleOfTheEntry' } }`, an app's own in
   `apps/<id>.menus.js` (every such file is read by itself; give it its line in `apps/README.md`), one of several apps or none in
   `menus.js`. `_: 'names'` where the page asks for one name at a time (`menuSay`), `_: 'tips'` where it says the descriptions; the
   tests say so when it is missing. A choice with choices of its own is `['ItsHandle', { key: 'Handle' }]`.
   A choice that stands for a number (3 hours, the last 30 days, 7 am) is not named at all: `_: 'values'`, and its key is the value of the link that places
   it, so whoever places another there with its number offers one more. `7, default` is the one that holds where nothing was chosen.
   Where the code knows none of them (`_: 'all'`), whichever entity stands there is a choice, and its key is its number.
3. On the page (`page/start.js`), by the handle the menu was born with:
   - `menuPairs('X', { key: extra }, { key: [values] })` gives `[key, name (safe for HTML), extra]` for each choice;
     `menuOpts('X', now)` the options of a select; `menuHeads('X')` the headings of a table and `menuCells('X', { key: html })`
     one row of it, in the same order; `menuSay('X', key, ...values)` one name, as plain text.
   - `menuChoices('X')` gives the choices whole, each `{ key, name, cover, about, handle, kids }`: decide by `e.key`, say
     `e.name` (escaped). For a tree, `menuKids(...)` gives the entries, each `{ k, id, handle, name, cover, about, kids }`:
     decide what a press does by `e.k`. An entry with no `k` was placed on the ledger by somebody since: draw it where a
     press can mean something (it is referenced).
   - The menu's own title is `W('X')`.
   Read a menu when it is drawn, never once when a file is loaded.
4. Type no title in the page: not the menu's, not an entry's.
5. Never place a menu under an app's own entity: what stands under an app often means something else (the reservations
   under `@Reservations`, the apps under `@apps`). Every menu stands in its app's group, under `@Menus`.
6. An entry of a dropdown (on an entity, an intent, a link) is an entity placed under that dropdown, named in `DOES` or `BORN_DOES` of `manage.js`, with who may in `mayDo` (`page/managing.js`).

The trees are part of the legend (`LEDGER.tree` on the page, `(await legend()).tree` on the server), which is kept in memory:
sort a menu on the ledger, rename an entry or take one out, and every page follows within seconds.

### Changing About

About is where every person and every bot is sent (`/about`, `/about.md`, `/llms.txt`), so it is kept up to date with the
code: a change that adds or ends something a member can do is said there the same day. It is no app, no page of the code's and
no file. It is the intent `#about` on mench.com, at its own address like any intent, and the intents it leads to. The app Documents
(`apps/44348.js`) shows them all as one document at `/documents/about`, which is what the left menu of mench.com opens.

- **To change what it says**, edit that intent on mench.com, like any intent. About follows at once.
- **To add to it**, write an intent titled by its intention and lead to it from the branch it belongs to, on a line of its
  own. When it goes live with a push, lay it in `tray.js` under `intents` instead: `{ key: 'ItsHashtag', title, words, refs,
  after: 'TheBranchItStandsUnder' }`. In `words`, `@@Handle` references an entity by the handle it was born with, `##Hashtag`
  an intent, and any other sign is only a sign. The server writes it once, in the name the tray says (the site's
  own until the owner has read it). Once mench.com holds it, take it out of the tray.
- **To show a list the ledger holds** (the kinds of link, the AI models), reference the entity that lists it alone on a line,
  and reference `@EntityList`: never write the list out.
- **Which references make an intent act** (`@start`, `@todo`, `@Domains`, an AI model) is on the pages of those entities: name
  one in an intent of About and the intent does what it says.

### Saying what an app does

What each app does, in full, is said on mench.com and not here: an intent for each, titled by what it is for, in a tree of its own that About names
(https://mench.com/documents/SeeWhatEachAppDoes; as text, https://mench.com/SeeWhatEachAppDoes.md). The first lines of `apps/<id>.md` say its address (`layout.test.js`).

- **When a change of the code makes a line of it untrue, or adds what a member can do**, the intent says so the same day: edit it on mench.com, or lay
  `{ intent: 'ItsHashtag', was, now }` in `tray.js` under `changes`, and it is written with the push.
- **A new app** gets one laid under `intents`: `{ key, title, words, refs: ['TheApp'], after: 'TheGroupItStandsIn' }`. Say what it shows, what one can do in it, who
  may, and what it keeps, a line for each, in words a member knows: no name of a file, of a table or of a function.
- **An entity that would make the intent act** (`@todo`, `@start`, `@Loops`, `@Skill`, `@Domains`, an AI model, a command to one) is written as `{@todo}`: its handle
  of the day, and no reference.

### Keeping the privacy policy true

https://mench.com/PrivacyPolicy (as text, https://mench.com/PrivacyPolicy.md) says what Mench keeps of a person, who else sees it, and what stays when
they are erased. It is in the owner's name, and the Chrome Web Store holds Mench for Chrome to it. On the ledger it is the intent `#PrivacyPolicy` and the seven it leads to, one for each part.

- **Read it before you change what is kept, sent or shown of a person**: a new field, a cookie, a company that a browser or the server asks, who reads
  what, how long a copy lies there.
- **A change that makes a line of it untrue waits for the owner.** He reads the new words first, and they go up with the change. What matters to people is said on Mench
  before it takes effect, as the policy promises.

### Changing the page

Find the part: `node pageparts.js <a name in the code>`. Edit it. A part is a run of whole statements inside one
function that all parts share, so every part reads every other part's names, a `const` exists only for the lines under
it in the joined order, and each line keeps the two spaces it begins with. A browser's error names a line of `/app.js`:
`node pageparts.js <line>` says which part that is. A new part is listed in `page/order.json`.

### Making an address

An app opened on something has it behind its own address, as Mench calls it: `/context/@Handle`, `/documents/Hashtag`, `/tasks/@Space/Hashtag`. Write it with
`appOn('context', '@' + u.handle, { tab })` and read it with `onOf(arg)`, `arg` being what a view is handed (`views.context = async arg => …`). An app with nothing behind
it is `urlOf('context')`. Never put one together by hand, type one, or write `%40` (`page/addresses.test.js`). See "Every address is on the ledger" in `docs/site.md`.

### Opening a window over the page

Every window is a `<dialog>` shown with `showModal()`, and `page/onewindow.js` keeps one rule for all of them: one window
at a time, asked for once. A window shown while another is open closes the other, unless it was asked for from inside
it (a confirmation or a step, which stays above it). A function that reads from the server before it shows its window
is handed to `windowOnce` on the line above its declaration (`menuEdit = windowOnce(menuEdit);`): the press shows the
loading window at once, and a second press while the first is on its way does nothing. Never show a window from a
click after an `await` without it.

### Taking an app out of the shared files

`server.js` still holds much that belongs to single apps. Moving it is ordinary work, one app at
a time, with no change in what the site does:

- **On the page**, a run of statements that only one app uses moves to `apps/<id>.page.js` by cutting the file at
  statement boundaries and listing the new part in `page/order.json` at the same place in the order. The joined
  program must stay the same, statement for statement. A screen is `views.<name> = async () => { … }` in its app's part
  (`views` is made in `page/start.js`).
- **On the server**, a group of functions moves to `apps/<id>.js` as a function handed what it reads from `server.js`
  (see `apps/44348.js`).

`names.test.js` fails where a file uses a name it does not declare, and `handed.test.js` where it asks another file, or what it is handed, for a function that is not there.
Check with `npm test`, then start the server on a development copy and compare what it answers before and after.

### Type notes

There is no TypeScript to build. A file that begins with `// @ts-check` is checked by `npm run types` from its JSDoc
notes (`@param`, `@returns`) and the shapes in `types.d.ts` (`Mench.Entity`, `Mench.Chain`, `Mench.Query`). To bring a
file in: add the line, run `npm run types`, and note what it asks for. A line the checker is wrong about is marked
`// @ts-expect-error` with the reason.

## Test before you push

```bash
npm install
npm test                 # every *.test.js in the repository, half a minute; MENCH_TEST_PG names a scratch database for the ones that write
node tools/words.js      # no text is written bare
npm run types            # the files that begin with // @ts-check
```

Every push to GitHub runs these three by itself (`.github/workflows/tests.yml`); a red mark on a commit is one of
them failing.

To look at the site, give it a PostgreSQL database of your own with the `mench` schema (`db/schema.sql`, or a fork made
by the Fork app) and start it with `MENCH_DEV=1 DATABASE_URL=… npm start`. Never point a development server at the
live database.

## Pushing

- **`main` is production.** A push to `main` is built and deployed at once, and the site restarts.
- **Several people and agents push to `main` every day.** Fetch and rebase on `origin/main` right before pushing, and
  run the tests again after the rebase.
- Say in the commit what changed for someone who uses the site, and who asked for it and when. A commit an AI wrote
  names the model in a `Co-Authored-By` line. A comment says what the code does and why, and never who asked or on which day
  (`layout.test.js`).
- After the deploy, read the start of the server's log for errors, and open what you changed.

## Never

- **Never commit a secret**: a key, a token, a password, a database address. This repository is public. The server has
  two settings, `DATABASE_URL` and `MENCH_SITE_KEY`, and both live only with the host. Every other credential is a
  connection a member made, kept on the ledger and locked under the site key (`lock` in `sitekey.js`).
- **Never write to the ledger except through `mench.append()`** (`ledger.js` does it: `write`, `writeAll`, `takeBack`), and never `UPDATE` or `DELETE` a chain. To blank what one says is `mench.takedown()`, for whoever it is about alone.
- **Never change or delete the site key.** It signs every session and opens every private value.
- **Never print a private value** (a credential, a sign-in code, a member's email or phone) in a log, a test or a commit.
- **Never spend AI tokens on the site's own account.**
- **Never rewrite the history of `main`** (no force push).
- **Never publish text in the owner's name that he has not read or asked for.** The site's own sentences, its icons and what About says he
  asked for, once for all of them (`by` in `tray.js`). An instruction to an AI, a message, or anything a person reads as his own words he reads first.
- **Never write a Markdown file that does not point to https://mench.com/about.** It is where what Mench is gets said
  in full, and `layout.test.js` holds every `.md` to it.
