# Working on Mench: start here

For whoever opens this repository to work on it, an AI agent or a person, with no memory of what came before. It is the
short orientation: what Mench is, where things are, how to test and push, and what never to do. The rest is on Mench, where anybody can read it and the owner changes it:

- **The rules every change keeps to**: https://mench.com/BuildMenchByTheseRules.md. Read them before you change anything.
- **How each thing is done here**: an intent for each, listed below by when it is needed. Read the one for what you are about to do.
- **What an app does**, in full: an intent for each, under https://mench.com/documents/SeeWhatEachAppDoes. How it does it, and how it sits on Mench, is in `apps/<id>.md`,
  beside its code; what several apps share is in `docs/`.
- **All a chat knows, at one address**: the entity of your chat with `.md` after it, such as https://mench.com/@DBCoreFrameworkChat.md, in a browser where the owner is signed in. What it knows, what was asked there and how far that is,
  what it has in hand, what it told the others. Read it first, and keep it true as you work: `#KeepWhatYourChatKnowsOnMench`.
- **All of one app, at one address**: `https://mench.com/@Handle.md`, such as https://mench.com/@tasks.md. What it does, its rules, what was decided about it, the skills AI models use it by, what changed last, where the server is asked for it, and its files.
  Read it before you change the app. In a browser where somebody is signed in it says what is kept to them as well: what is open on it, and what the other chats said of it.

Where mench.com cannot be reached (a sandbox that allows few hosts), all of them are printed after every push, and once an hour, into the branch `guide` of this repository (`tools/guide.js`):
`git fetch origin guide`, then `git show FETCH_HEAD:BuildMenchByTheseRules.md`, or any other by its hashtag. (Not `origin/guide`: in a clone of `main` alone no fetch brings that up to date.)

## What Mench is

An open-source social network and protocol (AGPL-3.0), live at https://mench.com. **The intent `#about`,
https://mench.com/about, is the full account**: the top of a tree of intents on Mench that says what Mench is, how the
protocol works, how to use it and how to build on it. The app Documents shows the whole tree as one document, at
https://mench.com/documents/about. A program or an AI model reads the same intents as
plain text at https://mench.com/about.md, and a short index of them at https://mench.com/llms.txt. Any intent has such a text (`/Hashtag.md`),
and so has any entity (`/@Handle.md`). Read it before the
code; what follows here is only what someone changing the code needs on top of it.

One Node.js process answers for many domains; each domain is an entity on Mench.

**One table is everything.** It is append-only, `mench.interactions`, and holds every entity, intent and link ever written.
Each of its columns that names an entity begins with `entity_`, and each that names an intent with `intent_`.
Nothing in it is updated or deleted: a change is a new interaction that names the interaction it replaces (`replaces`). What an interaction says is
blanked for one reason only: whoever it is about asked for it (`mench.takedown()`; `apps/7663199.erase.js`, a password its owner
deletes). Three tables are caches of it, `mench.active_entities`, `mench.active_intents` and `mench.active_links`: each holds only what stands
today, and the database keeps it. There is one way to write, `mench.append()`, defined in `db/schema.sql`. An entity (`@handle`) is who or what: a
person, a place, a page, an app. An intent (`#hashtag`) is why: what somebody means to say, ask or do. A message, a reply, a task and an AI's
answer are each an intent, called by what they are where they stand. What happens between them is a link of a type that is itself an entity, under
one of the four kinds (`@Follows`, `@Views`, `@Mentions`, `@Ideas`). The database refuses a link of any other type, and a new type from anybody
but the owner.

**Everything on screen is on Mench.** A label, a menu entry, an icon, a list, a setting, an app: each is an entity,
read live with its own name, picture and description. A list is the entities placed under another entity, in the order of
`num` on the links that place them. The site invents no names.

**What a thing is called is Mench's to say**, today entity, intent, project and AI model, and the texts in the code say it in braces, by the
word they were written with (`{intent}`, `{space}`). The code, the tables and the addresses of the API say entity and intent too. Only the
handle something was **born** with keeps an older word, because it never changes: `'users'` finds @Entities, `'Post'` @Intent, `'NewIdea'` the
button New, `Workspaces` the spaces (`TERMS` and `NAMES` in `apps/7780728.js`). No text, name or description says user, post, source, note or AI app
to a reader (`#CallThingsByOneName`; `apps/3901966.test.js` fails where one would). Whatever happens on Mench is an **interaction**, here, in the code, in the database
and to a reader: writing an entity or an intent, changing it, tying two of them together, taking that back. One that takes the place of another names it
(`replaces`), one that only takes it away is a removal, and what no longer stands is archived. No file has another word for any of it (`layout.test.js`).

**A handle can change; an id never does.** The code finds an entity by its id, by a name `ids.js` gives it, or by the handle it was born with
(`born.js`), never by the handle it wears today.

## The stack

- Node.js 20 or newer (production runs Node 26). The built-in `http` server: no framework.
- PostgreSQL through `pg`, no ORM: Mench is read and written in the few words of `interactions.js`, and in plain SQL where they do not reach.
- The page is plain JavaScript: no framework, no bundler, no build step. It is written in parts that the server joins
  (`pageparts.js`).
- Five dependencies (`pg`, three of the AWS SDK, `tinyld`), and two for development only (`acorn`, `@types/node`).

This is deliberate. Do not add a framework, a bundler, a transpiler or a dependency unless the owner asks for it.

## Where things are

**Every file belongs to one entity on Mench, and says which by its number**: in its name (`apps/43017.js` is of Guesty), or, where the whole site stands on it, in its first lines (`// https://mench.com/@4341 Interactions`). From an entity to its
files leads its text, `https://mench.com/@Handle.md`. `layout.test.js` takes no file that says nobody's.

| Path | What is there |
|---|---|
| `server.js` | The web server: sites, sign-in, the API's own table (`api`), the request handler, what runs at a start, the background jobs. Still very large (`#MoveAnAppOutOfTheSharedFiles`). |
| `*.js` at the root | What the whole site stands on: `docs/files.md` says what each is, a line for each. |
| `apps/` | **Each entity's own files, named by its id on mench.com**: an app's, a list's, a command's. `apps/43017.js` is Guesty's, `apps/3467924.js` that of the AI models. `apps/README.md` is the index: every id, whose it is, and what each file is. `apps/<id>.md` begins with the address of the intent that says what the app does, and goes on with how it does it: read both before you change the app, and say there what you changed. |
| `page/` | The page's code that every page shares, in parts. `page/order.json` lists every part in the order they are joined: these, and each app's own (`apps/<id>.page.js`). `page/bring.js` brings the code of an app when it is needed, and `page/alike.js` holds what several apps say alike. |
| `pageparts.js` | Joins the parts as a browser asks for them, and leaves out the comments and the spaces lines begin with; every line stays where it was. What every page shares is `/app.js`; what is one app's own is `/app.<id>.js`, which comes when a page of the app opens, something it does is called, or something it answers is pressed. Its styles come with it: `apps/<id>.css` dresses what that app's parts alone draw, `web/styles.css` what several do (`sheets.test.js`). So do the names and menus of Mench that it alone says (`told`), which is why a name is written out whole: `W('TaskStatus')`. So **a shared part says no name of an app's own, and an app's part says another app's only through `late('taskOpen', …)`, or with that app beside its own in `page/needs.json`** (`#ChangeAPageInItsPart`; `page/bring.test.js` names each line that does otherwise). `node pageparts.js <line>` says which part a line of `/app.js` is in, `node pageparts.js <id>:<line>` of an app's own; `node pageparts.js <name>` finds a name. |
| `web/` | What is sent as it is: `index.html`, `styles.css` (the styles every page shares; an app's own are `apps/<id>.css`), the fallback icons, pictures. |
| `engine/mench.js` | The grammar of `#` and `@` references, with no dependencies: which words of a text are references, and the form it is stored in. |
| `db/` | The schema (`schema.sql`), the interactions a test's Mench begins with (`first.sql`), what keeps a database to it at each start (`keep.js`), and what Mench weighs and whether its caches are right (`measure.js`). |
| `tools/` | `words.js` wraps the texts the site writes (`#GiveATextOfTheSiteItsEntity`). `guide.js` prints the rules and the ways of working from mench.com. `test.js` runs every check there is before a push, and `pushed.js` waits for GitHub's after it. `live.js` puts what was pushed live, together (`.github/workflows/live.yml`). `trial.js` finds which of the changes a loop proposed to the code pass every test (`.github/workflows/trial.yml`). `names.js` reads which names a program declares and which it says, for the tests that hold one to the other (`names.test.js`, `page/bring.test.js`). `appid.js` renames an app's files when its entity was merged into another (`node tools/appid.js <old id> <new id>`). `sizes.js` puts the name of a size of text or of a corner where a sheet says it in pixels (`node tools/sizes.js --fix`). `suffixes.js` brings the extension's list of shared endings (co.uk, myshopify.com) up to date: run it before a new version of the extension. `interactions.js` finds a question or a write still said in SQL that the root's `interactions.js` can say, and says it (`node tools/interactions.js --write`). `standin.js` reads, for a test that stands in for the database, what it is asked and what is written. `begin.js` runs before a host starts the server of a Mench of its own (`render.yaml`): it fills an empty database from the file of the app Fork, and one that began from it takes over what is new here since. `proof.js` changes ten things on a new Mench and waits for the site to follow, and `newcustomer.js` has somebody new join one, connect a made-up Guesty (`guesty.js`) and open every page (both after every push whose tests pass, `.github/workflows/proof.yml`). `iphone.js` presses through the left menu in Safari on an iPhone, every night (`.github/workflows/iphone.yml`; `docs/site.md`, "Every night the menu is tried on an iPhone"). `superpowers.js` tries every superpower on a new Mench, with it and without, every night too, and after every push (`.github/workflows/superpowers.yml`; `apps/10957.md`): who makes a superpower says there how it is tried. `restore.js` opens the locked copy of a night, checks it, and writes it into an empty database. `connector.js` says whether a text that describes a connector can work, and how it is understood. `film.js` draws a film of Mench anew, as the drawings beside it say it (`film.stage.js`, and a file of films for each tree): the site makes a task of a film whose intent was changed since it was drawn, and `apps/12853345.md` says how the new one takes its place. |
| `docs/` | What no app owns: `files.md` (what each shared file is), `interactions.md` (how entities, intents and links are written, read and changed), `ai.md` (what an AI model is asked, told and allowed), `site.md` (what every page of a site shares), `connector.md` (a connector described from its first line to its last, for an app that does not exist). |
| `types.d.ts`, `jsconfig.json` | The shapes of Mench for type notes, and what `npm run types` checks. |
| `*.test.js` | A test lies beside the file it tests. `npm test` runs every one. |

## The rules every change follows

**The rules are on Mench, not in this file**. Each is an intent, a skill of the space @MENCH, titled by its
intention, and all of them stand under one intent:

    https://mench.com/BuildMenchByTheseRules         as a page
    https://mench.com/BuildMenchByTheseRules.md      as text: read it before you change anything

A rule is changed there, by whoever may change any intent, and holds from then on. A new rule is a new intent under one of these. What
follows is only which rules there are, so that you know what to look for:

- **Keep Mench the source of truth, so anyone can see and change what it is** (`#KeepMenchTheSourceOfTruth`): `#KeepTheTypesOfLinkFew`, `#ShowNothingFromThinAir`, `#NameEverythingFromMench`, `#WriteEveryInstructionOnMench`, `#PutEveryEntityTheCodeNamesOnMench`, `#TitleEveryIntentByWhatItIsFor`, `#KeepEverythingInTheMenchTables`, `#AddToMenchAndNeverRewriteIt`, `#ReadMenchFromMemory`, `#KeepOneOrderForEveryReader`, `#FollowEveryRename`, `#OpenByNumberAsWellAsName`, `#SayAllOfMenchOnAbout`, `#MakeEveryEntityAndIntentAContext`, `#TieWhatAConnectionBringsToItAlone`.
- **Write who did what on every interaction, so it can always be traced** (`#WriteWhoDidWhatOnEveryInteraction`): `#WriteWhatAPersonAsksForAsThem`, `#WriteAnAIsChangeAsThatAI`, `#StampTheAppOnEveryInteraction`, `#PublishOnlyWhatItsAuthorHasRead`.
- **Let Mench decide who may see and do what, never a setting on the server** (`#LetMenchDecideWhoMay`): `#LetAccessGoDown`, `#ReadAdministratorsFromMench`, `#IncludeByFollowingAndLeaveOutByBlocking`, `#LetTheWriterChooseWhoReads`, `#ActWithNoMoreThanAMembersRights`, `#KeepOnAPhoneOnlyWhatItsMemberMayRead`, `#WriteOnlyToWhoeverWantsIt`.
- **Speak in words Mench holds, and call each thing by one name** (`#SpeakInTheWordsOfMench`): `#MakeEveryTextAnEntity`, `#CallThingsByOneName`, `#LetAReferenceDecideAndNeverAWord`, `#FindWhatIsThereBeforeMovingARule`, `#LeaveEnglishUnsaid`, `#ShowAnIntentAsItWasWritten`, `#SayATermByItsEntity`, `#GiveEachNameToOneThingAlone`, `#SayOnlyWhatIsTrueToday`.
- **Spend AI tokens with care, and only the member's own** (`#SpendAITokensWithCare`): `#LetMembersBringTheirOwnAI`, `#SpendNoTokenARuleCanSave`, `#WriteOnEachAnswerWhatItTook`, `#KeepOneEntityForOneModel`.
- **Keep secrets secret, and every other setting on Mench** (`#KeepSecretsSecret`): `#KeepTwoSettingsOnTheServer`, `#ShowAPrivateValueToNobodyElse`, `#NeverPutASecretInTheCode`, `#NeverShareTheDatabase`.
- **Make every screen behave the same way, so what is learned once holds everywhere** (`#MakeEveryScreenBehaveTheSame`): `#ConfirmBeforeTakingAnythingBack`, `#CloseAWindowByItsX`, `#OpenOneWindowAtATime`, `#ShowAChangeAtOnce`, `#ShowOrganisationsSquareAndPeopleRound`, `#LetAListGoOnByItself`, `#KeepEveryPageInOneColumn`, `#LetEveryHandleLeadToItsEntity`, `#GiveEveryAppOneKindOfAddress`, `#PinOnlyAppsToALeftMenu`, `#SayWhatIsLinkedInOneLine`, `#DrawEveryMenuInAnAppAlike`, `#KeepTheLeftMenuSteady`.
- **Keep each app the way its owner decided, so that no change undoes another** (`#KeepEachAppAsItWasDecided`): `#KeepTasksPlain`, `#KeepMessagesToWhatWaits`, `#KeepTheWindowNewSmall`, `#CountTheHomesGenieIsOnFor`, `#OpenAnEntityOnWhatItFollows`, `#KeepPayoutMonitorToWhatIsOwed`. Each references its app, so the page of the app leads to it: read the one of the app before you change its page.
- **Keep the code small, plain and tested, so anyone can follow it** (`#KeepTheCodeSmallAndPlain`): `#MakeTheCodeAsSmallAsItCanBe`, `#NameAnAppsFilesByItsNumber`, `#AddNoFrameworkAndNoBuildStep`, `#TestEveryChangeBesideWhatItTests`, `#PushKnowingItIsLive`.

## How each thing is done here

**Each way is on Mench too**, an intent for each, under https://mench.com/DoEachThingTheWayItIsDoneHere. Before you do one of these, read its text at
`https://mench.com/<Hashtag>.md` (or in the branch `guide`, above). Whoever changes a way says so there, the same day.

| Before you change or add | read |
|---|---|
| anything, as a chat begins; and whenever its owner asks for something | `#KeepWhatYourChatKnowsOnMench` |
| anything: what is left to do, who is on it, and what was decided | `#WorkFromTheOneListOfWhatIsLeft` |
| and before each push: what the other chats have to be told, and what they tell you | `#TellTheOtherChatsWhatTheyHaveToMind` |
| words the site did not say before | `#GiveATextOfTheSiteItsEntity` |
| entity, intent, project or any other word Mench has an entity for, in a text | `#SayInBracesWhatMenchCallsAThing` |
| an instruction to a model, an agent or an assistant | `#TellAModelSomethingThroughASkill` |
| an entity, a link, an intent or other words on Mench that the code needs | `#LayInTheTrayWhatTheCodeNeeds` |
| one thing done for some entities or intents and another for others | `#LetWhatStandsWhereDecide` |
| two links of one type that say different things, or several facts of one event | `#SayWhatALinkIsAboutByAnEntity` |
| something that not every member may do | `#LetOnlySomeMembersDoAThing` |
| a question to the database, or a write | `#ReadAndWriteMenchInTheSameWords` |
| a name, a list, a count or anything else that is asked for often | `#KeepInMemoryWhatEveryPageAsksFor` |
| a number a person could want otherwise | `#GiveANumberThatDecidesItsEntity` |
| a color, a size of text or a round corner | `#DrawInAColorOfMench` |
| work the server does with nobody asking | `#GiveTheServerWorkOfItsOwn` |
| a new app, page or tab | `#AddAnAppToMench` |
| a menu, tabs, a filter, columns, states, a dropdown | `#MakeAMenuAListOfEntities` |
| something a member can do is new, or is no more | `#KeepAboutTrueToTheCode` |
| what an app does changes | `#SayWhatAnAppDoesInAnIntent` |
| what is kept, sent or shown of a person | `#KeepThePrivacyPolicyTrue` |
| what a page shows or does | `#ChangeAPageInItsPart` |
| a press that changes something | `#ShowAChangeAtOnce` |
| a link to an app, or an app opened on something | `#WriteAnAddressByItsApp` |
| a search box, a filter, or a list that can come out empty | `#KeepASearchInTheAddress` |
| a window over the page | `#OpenAWindowOverAPage` |
| an app whose code is in a file several apps share | `#MoveAnAppOutOfTheSharedFiles` |
| a file that begins with `// @ts-check` | `#SayTheTypesOfAFile` |

## Test before you push

```bash
npm install
npm test                 # all that is checked: every *.test.js, that no text is written bare (tools/words.js), and the type notes (npm run types)
npm run pushed           # right after a push to main: waits for what GitHub's checks say of it, and says what failed and why (the tests take five minutes, the second check until it is live)
```

Name a scratch database in `MENCH_TEST_PG` for `npm test`: about seventy tests write on one, and without it they are only tried in part. Two of them, with a space between, take less time.

GitHub runs the same tests on every push to `main` and every pull request (`.github/workflows/tests.yml`), and then changes ten things on a new Mench to see that the site follows
(`proof.yml`). **What fails there is mailed to the owner, and again with every push after it, whoever made that.** So whoever pushed waits for both, and mends what failed before anything
else. Who changes how a page is told of Mench (`told` in `pageparts.js`, `tell` in `page/start.js`), or what every request goes through (`answer` in `server.js`), runs that second check before the push: `node tools/proof.js`, on a copy of their own.

To look at the site, give it a PostgreSQL database of your own with the `mench` schema (`db/schema.sql`, or a fork made
by the Fork app) and start it with `MENCH_DEV=1 DATABASE_URL=… npm start`. Never point a development server at the
live database.

## Pushing

- **What is on `main` is live within a quarter of an hour.** The host builds the branch `live`, and GitHub moves that up to `main` after a push, fifteen minutes after it last did at the earliest (`tools/live.js`): so what many push
  goes live together and the site restarts once for all of it, and in a quiet hour a push goes live at once. What cannot wait, a repair of what is broken, is put live by hand: `git push origin origin/main:live`. Nothing but a
  commit of `main` is ever pushed to `live`. (Which branch is built is said on Render, among the settings of the service. While `main` stands there, each push goes live by itself.)
  A third branch, `proven`, moves to what the second check passed on, and the Mench of Talk To Genie runs that (`apps/3585139.render.yaml`).
- **Several people and agents push to `main` every day.** Fetch and rebase on `origin/main` right before pushing, and
  run the tests again after the rebase.
- Say in the commit what changed for someone who uses the site, and who asked for it and when. A commit an AI wrote
  names the model in a `Co-Authored-By` line, and in two more which chat made it and which step of the one list it is for: `Mench-Chat: HandleOfYourChat`
  (one of those under https://mench.com/@ClaudeChats) and `Mench-Step: 11257699`. That is the number of the step and never its hashtag: everybody reads the code, and not the list.
  A comment says what the code does and why, and never who asked or on which day (`layout.test.js`).
- A loop on Mench reads the code every night, and puts what it changed live by itself once every test passes (`apps/3904406.md`, The code check). Its merges name it.
- After the push, wait for GitHub's checks (`npm run pushed`). Once it is live, read the start of the server's log for errors, and open what you changed. Which build the site runs says `x-build`, a header of https://mench.com/healthz.

## What you do on mench.com for somebody

What an AI agent writes on mench.com in the browser of whoever asked for it is written as that person. **Send the header `x-mench-app: ClaudeCode` with every such request**, and the history names
Claude Code as the app it was done through (`@AppsThatActForAMember`; `docs/site.md`, "Apps: everything runs through one"). Another agent names itself, once its entity stands in that list.

## Never

- **Never commit a secret**: a key, a token, a password, a database address. This repository is public. The server has
  two settings, `DATABASE_URL` and `MENCH_SITE_KEY`, and both live only with the host. Every other credential is a
  connection a member made, kept on Mench and locked under the site key (`lock` in `sitekey.js`).
- **Never write to Mench except through `mench.append()`** (`interactions.js` does it: `write`, `writeAll`, `takeBack`), and never `UPDATE` or `DELETE` an interaction. To blank what one says is `mench.takedown()`, for whoever it is about alone.
- **Never change or delete the site key.** It signs every session and opens every private value.
- **Never print a private value** (a credential, a sign-in code, a member's email or phone) in a log, a test or a commit.
- **Never spend AI tokens on the site's own account.**
- **Never rewrite the history of `main`** (no force push).
- **Never publish text in the owner's name that he has not read or asked for.** The site's own sentences, its icons and what About says he
  asked for, once for all of them (`by` in `tray.js`). An instruction to an AI, a message, or anything a person reads as his own words he reads first.
- **Never write a Markdown file that does not point to https://mench.com/about.** It is where what Mench is gets said
  in full, and `layout.test.js` holds every `.md` to it.
