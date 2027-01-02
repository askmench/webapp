# Which shared file is what

Of https://mench.com/@2738 (MENCH).

The modules at the root of the repository, a line for each. What Mench is, in full: https://mench.com/about. Where everything else is: `AGENTS.md`.

Every file of the code belongs to one entity on Mench, and says which by its number. What is one entity's own (an app's, a list's, a command's) lies in `apps/`, its name begun with that number: `apps/README.md` has
a line for each. What the whole site stands on is here, under a name of its own, and its first line is the address of its entity, `// https://mench.com/@4341 Interactions`; the parts of the page every app shares (`page/`)
and the files of every other folder say theirs in the same way. `apps/6287.code.js` reads which is whose, for `layout.test.js`, for the page of an app and for the text of an entity (`/@Handle.md`), which list the files that
are its own. (`layout.test.js` fails where a file says nobody's number, and where one at the root is not named below.)

## Mench and the site

- `server.js` the web server (above).
- `interactions.js` the one way to read Mench and to write on it: `mench.links(q, { entity_in: id, type: INCLUDE, alone: true }, 'entity_out')`, `mench.write(run, site.id, me.id, type, { … })`. How: `#ReadAndWriteMenchInTheSameWords`.
- `together.js` one change on Mench, all of it or none, under the writer lock: `await together(pool, async run => { … })`. Whatever writes
  is written with it, and no file takes the lock by hand.
- `publish.js` writing an intent: what a member typed becomes one interaction for the intent and one for each reference.
- `merge.js` two changes of one text that began from the same words, put together line by line: whoever saves says which interaction they began from, and is asked only where both changed the same lines (`page/newer.js`).
- `theirwords.js` what the words of other services mean here (a listing is live, out of credit, write to me no more): a skill on Mench (`#KnowWhatOtherServicesMean`).
  A service that says much in words of its own has a skill to itself (`of`), such as `#KnowWhatGuestyMeans`, and so has a thing told by its name (`#TellWhatAModelIsForByItsName`):
  a line may stand for an entity there, such as which channel, which rating, which list. A test reads them from `theirwords.test.json`.
- `tray.js` what the code needs and Mench does not hold yet: entities, links, texts, skills and intents to be written once, and words of a description a change makes untrue. Usually empty. How: `#LayInTheTrayWhatTheCodeNeeds`.
- `registry.js` writes what is in the tray, once, where Mench never held it.
- `memory.js` what the server has read of Mench, kept: names and lists, and what is made of intents, each made once and again as soon as an interaction changes what it was made of. How: `#KeepInMemoryWhatEveryPageAsksFor`.
- `onlymench.test.js` what may stand outside Mench at all, each with why: a copy of what it holds, a key of one device, or something on its way there. It fails where code makes a table, writes a file on the server, reads a new
  setting of it, or keeps anything else in a browser. The rule: `#KeepEverythingInTheMenchTables`.
- `listed.js` what a link says without a type of its own, as SQL: a field said of an entity, an intent on a list, what a list leaves out, two entities joined by a type whose value names what for; and the 54 types of link there are.
- `onebyone.js` what a list says of one entity, one by one: an app has an address, a company a website, each a link of its own, so nobody reads a value in pieces. Which lists those are stands under `@SaidOneByOne`, with the mark that stands between two things
  typed there at once, which are taken apart as they are saved. What stood packed is said anew at a start of the server.
- `limits.js` what a type of link does to who may read an intent (closes it, lets in or keeps out, asks for one or for all of what it names), as three lists of Mench say it: Entity Filters, Intent Filters and List Exclusions. The whole rule of who may read stands in its first lines. `LIMITS` is the one list of the types that close, which changes in place; `limits.of({ by, out, all })` and `limits.does(type)` say the rest, `limits.lets()` the types that say whom an intent is for, `limits.viewed()` by which links somebody has read one, and `limits.whom(q, ids)` whom each of these is for and whom it leaves out.
- `facts.js` whatever a program keeps of something, however deep it is, said one thing at a time: `facts({ service: { name: 'web' } })` is `['service.name: web']`, a link for each, and `given(those)` is the same thing again. No link keeps a text only a program reads.
- `named.js` what a link says by naming an entity, in place of a word typed in the code: `const ROLE = require('./named')({ admin: 'TeamRolesAdministrator' })`, then `ROLE.admin` is what the link
  says and `ROLE.of(value)` reads it. How: `#SayWhatALinkIsAboutByAnEntity`.
- `entities.js` an entity by its birth, what stands under it, and a tree of both, as Mench says them now.
- `ids.js` the entities this code knows by their number (Include, Removal, Mention, the email a member signs in with), each named there: `const { INCLUDE, REMOVAL } = require('./ids')`. No other
  file types the number of one (`ids.test.js`), and none is added: an entity made since is found by its birth.
- `born.js` finding an entity by the handle it was born with, and who made this Mench (`born.OWNER`: whoever wrote the entity of its home site). In SQL, `IS('u', …)` finds one (from an index); `BORN('u')` only says the birth of an entity already found: compared, it reads every entity there is.
- `listorder.js` the one order of a list on Mench, in SQL and in JavaScript.
- `spaces.js` who is in a space, what that opens and who runs it: the one rule. Every screen and every check asks it (`of`,
  `readers`, `ran`; in SQL, `GRANTED` in `server.js`, which takes whom a reader stands with from `ready`, once for a request), and none works it out again. What is changed about a space is
  `apps/5734145.js`.
- `zones.js` what day it is, and what time, where a space works and where a home stands: a space's own time zone (chosen in Spaces), else that of the one above
  it, else the site's (`@SpaceTimeZone`); a home's own before any of them. Whatever asks for today, for a month or for when a period began asks it, and none types a city.
- `rights.js` who may take a key action of the site: what only some members may do is an entity under `@KeyActions`, whoever an administrator placed under it, or under a superpower that stands under it, may
  do it, and an administrator may do them all. Every gate asks it, `may(me, 'MayMergeEntities')` on the server and `given('MayMergeEntities')` on the page, and none asks for an
  administrator by itself. What belongs to a space is asked of that space (`within`, `inside`, `through`), so that one given for it alone holds there. A refusal says on the session what was missing (`lacks`): that is what somebody can ask
  for, or what waits for a yes (`apps/10957.asks.js`). How: `#LetOnlySomeMembersDoAThing`.
- `given.js` who runs an intent, `_@` (Admin Entity), and reads it whatever it says of who may; and who its work is given to, `+@` (Entity Include), or `_@` as a task was given before `@TaskAdministrators` stood on Mench. Whoever gives a task writes `now.mark`; whoever asks who has one asks `works` or `WORKS`. No intent names its own writer as its admin.
- `readers.js` who reads a reply: whoever may read the intent it answers, until its writer says otherwise. And what an AI may be told for
  it: only what everybody who reads the answer may read (`everyone`, `tells`). Every part of what an AI is told asks here.
- `sitekey.js` the site key (`MENCH_SITE_KEY`): sessions, sign-in codes, fingerprints, and the lock of what a connection holds of its service (`lock`, `unlock`).
- `numbers.js` every number the site decides by (how often, how many, how long, how large), read from Mench: `const MOST = require('./numbers')({ title: 'CharactersInTheTitleOfAnAnswer' })`, and in the page `longest('CharactersInAName')`, or `decides('RatingThatIsGood')` where a part decides by it. How: `#GiveANumberThatDecidesItsEntity`.
- `once.js` what is sent is done once, however often it arrives: `await once(who, name, work)`. A page names what it sends (`x-mench-once`), and sends it again under that name where no answer came; whoever calls the API may too.
- `often.js` how often somebody may do a thing: so many times in an hour. `const intents = often(() => MAY.intents); if (!intents(me.id)) throw …` What somebody did before this server was there is known from what they wrote on Mench (`{ of: … }`).

## The words of the site

- `say.js` the server's side of it: `Sx()`.

## Menus and looks


## AI

- `skills.js` the instructions the site works by: each a skill on Mench, an intent that references `@Skill`, read from memory. How: `#TellAModelSomethingThroughASkill`.
- `sums.js` how a number is worked out from others, as a line of a skill says it: what somebody is paid, what Genie costs, what a rented home leaves. How: `#GiveANumberThatDecidesItsEntity`.
- `fromhere.js` what a page needs of another company, such as a font or an icon: asked for once by the server, and sent from here.
- `outbound.js` a request to an address somebody typed: https and a public host only.

## Hospitality (what the PMS connections brought in)


## The page

- `pageparts.js` the page's parts as they are sent: what every page shares, and each app's own by itself, with the styles and the names of Mench that it alone uses (above, and `docs/site.md`).
