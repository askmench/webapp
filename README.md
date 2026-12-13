# Mench

Mench is an open-source social network built on one idea: every `#hashtag` is one post and every `@handle` is one source. A post can reference other posts, so its author decides what a reader discovers next. Everything that happens, a post, a follow, a view, is one link in a single append-only, hash-chained ledger that anyone can verify.

This repository is the new version of the platform. It replaces the PHP code base at [askmench/ideachain](https://github.com/askmench/ideachain).

## What is here

| Path | What it is |
|---|---|
| `db/schema.sql` | The ledger (`mench.chains`) and its three caches (`mench.users`, `mench.posts`, `mench.links`). One write path, `mench.append()`, and the same with the app a chain was written through, `mench.append_via()`. The caches can be rebuilt from the ledger at any time. |
| `db/schema.test.sql` | A scenario that writes a small conversation, edits and voids, takes content down, checks that a written chain cannot be changed or deleted, and rebuilds the caches. |
| `db/migrate_legacy.sql` | Replays the 2017-2026 ledger of the old platform into the new one, computing every hash from scratch. |
| `db/unseal.js` | Until 10 December 2026 private values were encrypted on the ledger. This opens every one that is still encrypted and writes it back as it reads, then deletes the member keys. The server runs it at its start; once production has said "nothing on the ledger is encrypted" it can be deleted. |
| `db/nohash.js` | Brings a ledger made before 10 December 2026 to the schema without a hash: the column, its functions and its check go. The server runs it at its start; it does nothing the second time. |
| `db/app.js` | Brings a ledger made before 12 December 2026 to the schema with the app of a chain: the column `mench.chains.app` (0 for every chain written until then), the trigger that gives a chain with no word of its app a 0, and the write path as `db/schema.sql` has it. One transaction, a few tries with a short wait for the table, and a ledger left exactly as it was when it cannot be had. The server runs it at every start. |
| `engine/mench.js` | The protocol engine, with no dependencies: the grammar (`#` and `@` references with their prefixes), publishing, the four gates, and the step-by-step reader. It runs in a browser and in Node, and produces the same hashes as PostgreSQL. |
| `sitekey.js` | The site key (the setting `MENCH_SITE_KEY`, outside the database): sessions, sign-in codes, the fingerprint an import finds its records by, and the keys of the files of limited posts. The plain form of an email and a phone number. A key is made only for a ledger with no member on it; where anyone has an email or a phone a missing key is a lost one, and the server waits for it to be put back from a backup rather than make another (`MENCH_NEW_SITE_KEY=yes` for whoever means to). |
| `applayer.js` | The app layer: which app the work now running belongs to (a request's page or window, a loop's minute, a connection's update), the stamp that turns every `mench.append(...)` leaving for the database into `mench.append_via(<app>, ...)`, and the directory of the users under `@apps`. See "Apps: everything runs through one". |
| `social.js` | What a member does with one press: like, save, follow, subscribe, mute, block, and reporting. Each is a link of a type the ledger already has. |
| `ai.js` | AI apps: a member's own key for one, kept on their Follow link as a private value, and the public reply it writes when they reference it. |
| `route.js` | `@Auto`'s rules: which of a member's connected models answers a post, by fixed tests on the post, each model's price and score, and the member's choice. No AI is asked and no token is spent to choose. |
| `agreements.js` | Agreements: the form `@AgreementSign` that makes a post ask for a signature, how a signature is kept (the name, and the pen strokes of a drawn one, as the value of the walk's own link), what such a post shows under it, the lists of the Agreements page, and taking a signature back. |
| `drive.js` | Drive: a member's files and the posts they opened as a sheet, a document or a presentation. The link that remembers an opening, what a post shows under it, a member's list, and taking one out. |
| `rank.js` | A ranking: what a post that asks several models to rank is made of. Whether its words ask for one, the things a model listed, the order a model gave, and the table of every order with each thing's average place. Pure: `ai.js` reads the ledger and writes the posts. |
| `harness.js` | The harness as the ledger holds it: `@Auto` under `@AIApps`, the dynamic profile `@AIHarness` with its fields and options, `@OpenRouter`, the profile every AI app takes (`@AIEndpoint`), the cache's counts and price lists, and what an answer says of a choice made for its member. |
| `brief.js` | What an AI is told beyond the post it answers: its member's instructions, the skills that fit, what they asked it to remember, and the parts of their documents that bear on the question. Each is a post that mentions `@AIInstructions`, `@AISkills`, `@AIMemory` or `@AIKnowledge`; what applies is found by fixed rules, with no AI asked. Also reads and writes a skill as `SKILL.md`. |
| `guard.js` | Guardrails: what a member masks before a model sees it, the words a post is never sent with, and the words an answer is held back for. Fixed tests on a text, with no AI asked; the masks go both ways. |
| `outbound.js` | A request to an address somebody typed (an AI app's endpoint, an MCP server): https and a public host name only, the name looked up first, and the request sent to exactly the address that was checked. No address inside the site's own network is ever asked. An answer is read as JSON, or as a stream of events up to the message waited for. |
| `mcpserver.js` | Any MCP server as a connection: both forms of the Model Context Protocol over Streamable HTTP, the server's tools as what an AI app a member asks may call through it. A tool its server says only reads is called at once; every other is proposed and called once approved (`acts.js`). |
| `a2aagent.js` | Any A2A agent as a connection: its Agent Card read (versions 1.0 and 0.3 of the Agent2Agent protocol, JSON-RPC binding), a message sent, and a task asked for until it is over. Knows nothing about the ledger. A token and a message go only to the host its member typed. |
| `a2aout.js` | Asking an agent: a post its writer wrote that names an agent they connected is sent to it, and the answer is a post in the connection's own name. A task that is not over is a hidden link on the ledger (`@A2AAsked`), looked at again once a minute. No AI app is asked and no token is spent. |
| `discover.js` | Walking a tree of posts: what each post asks, what a member has left in it, and the one step that writes Start, Next, Skip and Choose. |
| `manage.js` | Changing the ledger by hand: editing and removing users and posts, and adding, changing and removing the links between users. |
| `pass.js` | A pass: how an app that runs beside Mench (a site's own dashboard) signs a member in through Mench, with no password of its own. |
| `mail.js` | Who an email is from: the address each site keeps for itself on the ledger, and the default when Amazon SES has not verified it. |
| `registry.js` | The few users the platform writes for itself, once, when the ledger has never held them. |
| `fork.js` | The fork: one SQL file with the schema and the basic users every Mench needs, for anyone to start a Mench of their own from. |
| `profiles.js` | Dynamic profiles: the fields the ledger asks of a user beyond its handle, name, picture and description, read from the ledger's own lists (`@DynamicUsers`, `@DynamicProfiles`, `@FormSettings`, the data types), and how an answer is written. |
| `tasks.js` | The task manager: a task is a post that references `@todo`. Its lists, its steps as a tree of tasks, its states, the time spent on it, its workspaces, and the changes one press makes to its fields. |
| `pms.js` | PMS Importer: a member's connections to the property management systems they use, each a user with its credentials kept on the ledger as private values; the preview of what a connection holds; and the import of what the member leaves ticked there. |
| `pricelabs.js` | PriceLabs, a pricing tool: how its Customer API is asked for each listing's key settings and sent a change of them, and read for how booked each listing is (Occupancy). It makes no listing of its own: `pmsimport.js` writes what it holds on the listing a PMS brought in. |
| `connectors.js` | Connectors beyond PMSs: the groups of apps (`@ConnectorGroups`), the email apps, the hospitality finance apps and the messaging apps, and what each asks for, as the ledger is asked to hold them. |
| `twilio.js` | Twilio, a messaging app: how an account is asked for its phone numbers and for the texts and calls that went through them, each pair of numbers a thread; how a text is sent and a call placed; and how a call Twilio makes to Mench is known to be Twilio's. |
| `whatsapp.js` | WhatsApp, a messaging app (Meta's WhatsApp Business Platform): how an account is asked for its numbers, how what Meta calls Mench with is taken apart into chats, how an answer is sent, and how a call from Meta is known to be Meta's. |
| `messaging.js` | What is said through a connected number, from Mench's side: answering a thread from Messages, a new text, a call, which numbers are answered on Mench (and giving them back), the calls Twilio and Meta make to Mench, and the AI assistant of a WhatsApp number. |
| `ranges.js` | Ranges of time: the choices a page offers to add its numbers up over (`@TimeRange`), read from the ledger, and the stretch each comes to by a member's own clock. |
| `fonts.js` | The header font, the body font and the size of the text: what each option of `@HeaderFontStyle`, `@BodyFontStyle` and `@FontSize` draws, as the ledger says, whose choice a page wears, and the stylesheet as it is sent. |
| `health.js` | Test Cases: everything that has to hold for the site and its chain to work, as groups and cases the ledger holds, and how each is checked when the app is opened and every fifteen minutes by the clock. |
| `jobs.js` | Background jobs: everything the server does by itself, kept in one place. Each job a user on the ledger, each turn counted and said in the log, the turns worth going back to kept as views of the job, and a job paused by a link every server reads. What Background View shows. |
| `claims.js` | Claims: what one server is doing that no other may do meanwhile (a loop being run, a job that is one server's at a time), as advisory locks held on one connection of the server's own, free the moment it stops. |
| `loopclock.js` | The clock of loops: which loops are owed a run, read from the ledger, the making of each once whatever servers are running, and a run that was cut off found so and made again. |
| `leftmenu.js` | The left menu: the users the ledger places under `@LeftMenu`, in its order, and what the link that places each says about whose menu it is in. |
| `mymenu.js` | A member's own left menu on a site: a user named after the member and the site, with the apps they chose placed under it in their order. |
| `pmsmodel.js` | The one shape every PMS is brought into: the kinds, their profiles, the fields and the choices, each a user on the ledger. Pure data, and what `registry.js` writes of it. |
| `pmsimport.js` | What an import writes: objects as users with private values under their kind's profiles, and conversations, reviews and saved replies as posts limited to the connection, all written as the connection, each found again by a fingerprint so nothing is written twice; and how the member reads them back. |
| `guesty.js` | Guesty, the first PMS the importer speaks to: the exchange of a pair for a token, the pacing under Guesty's limits, the paging, how each kind of thing is counted, read whole, and brought into the one shape. It never touches the ledger. |
| `words.js`, `say.js`, `tools/words.js` | The texts the site writes in its own words, each a user on the ledger: finding them in the sources, the users they ask for, what the server says (`say.js`), and the tool that wraps a bare text. |
| `apiv1.js` | The API, version 1, as one table: every endpoint, what it takes, and how it is carried out through the site's own addresses. The gateway, the API app's page, `/api.md` and `/openapi.json` are all made from it. |
| `agents.js` | AI Models in Connectors, and the All AI Agents dashboard: the two ways an agent is connected as the ledger names them, where each agent sends a member back to, the posts that say how to connect each one, and what the app's page shows. |
| `oauth.js` | Signing an AI agent in to a site: OAuth 2.1 as the Model Context Protocol asks for it, with nothing kept between requests. |
| `mcp.js` | `/mcp`: the endpoints of the API as tools inside an agent, in both forms of the Model Context Protocol. |
| `a2a.js` | `/a2a` and `/.well-known/agent-card.json`: this site as an agent other agents call, by the Agent2Agent (A2A) protocol, version 1.0, in its JSON-RPC binding. A message is a post written as the key's member, its task is that post, and where the task stands is read from the ledger each time it is asked. |
| `publish.js` | Writing a post on the real ledger: reads what a member typed, turns every name into an id, and appends one post chain and one link chain per reference. What each prefix means is read from the ledger's own type tree. |
| `server.js` | The web server, with no framework: one process answers for many domains, serves the app, signs members in, publishes posts and reads the ledger's caches. |
| `genie/` | Genie's dashboard, a second app beside Mench that reads the same ledger and signs its readers in through Mench. It has its own README. |
| `web/` | The web app. `/` is the home of the domain you are on, `/hashtag` is one post, `/@handle` is one person or source, and every other page is `/` followed by the handle of an app, a user the ledger lists under `@apps`: `/stats`, `/history`, `/search`. See [Every address is on the ledger](#every-address-is-on-the-ledger). |

Tests: `npm test` runs the engine's tests (including a hash vector written by `mench.append()`), the tests of the site key and of opening what was encrypted until 10 December, and the tests of who an email is from. `guesty.test.js` checks the pacing, the paging and the token against a stand-in for Guesty, with a clock that only moves when the code sleeps; `pms.test.js` checks that a preview keeps names and counts only; `pmsimport.test.js` checks the model, how Guesty's answers are brought into it, and that every listing and booking is read once. `sources.test.js` reads every source and fails when one name is given to two functions in one scope: JavaScript lets the later one take the place of the earlier without a word, and several hands write these files at once.

## Run it

```bash
npm install
DATABASE_URL=postgres://... npm start
```

The live site runs on two settings, `DATABASE_URL` and `MENCH_SITE_KEY` (12 December 2026). What used to be settings is on the ledger: administrators ("Administrators"), each site's name, tagline, picture, background and address (its own user, `@Domains`, `@Background`, `@EmailUs`), the hosts a pass may be made out to (`@PassHosts`), and the accounts email, texts and files go through ("The connection a site uses"). No AWS or Twilio key is read from the settings any more (13 December 2026).

| Variable | What it is for |
|---|---|
| `DATABASE_URL` | The PostgreSQL database that holds the `mench` schema. Without it the server starts and serves the app, with no data. |
| `MENCH_SITE_KEY` | The site key: 32 random bytes, in base64 (`openssl rand -base64 32`) or in hex (64 characters, with or without `0x`). It signs sessions and sign-in codes, makes the fingerprint an import finds its records by, and locks the files of limited posts. Keep a copy somewhere safe and never change it: a new key signs everyone out, stops every API key and locks those files. Until 12 December 2026 the key was row 0 of the table `mench.keyring`; a start that finds both drops the table once they match; if they differ, the site goes on with the table's key and says so. With no key at all on a ledger that has members the start waits; on a new ledger with `MENCH_DEV=1` it runs on a key for that run only. |
| `SMS_COUNTRIES`, `SMS_BLOCK` | Optional. Calling codes new numbers are texted at (all, when empty), and prefixes never texted. |
| `MENCH_DEV` | Set to `1` on your own machine to print sign-in codes instead of sending them. Ignored on Render. |

Each domain is a user on the ledger. The server reads the request's host name, finds the user that lists it, and loads that user's home: its name, its picture as the logo and the tab icon, and its background image or video across the whole home page.

Every page has two columns: the menu and the content. The logo at the top of the menu leads home, so the menu has no Home entry, and on the home page itself that logo steps aside for the page's own. Signed out, the menu's one large button signs in; signed in, it writes a post. A visitor's menu holds only what a visitor can use, the search page and the stats page, each under the name the ledger gives it (`@Search`, `@stats`); Notifications, Saved and the member's own profile come with signing in. `/` or Ctrl/Cmd-K opens the search page from anywhere. A home page opens with the site's logo, name and description at the top of the content column, level with the first entry of the menu. The posts follow straight after, in a tinted, frosted pane that is exactly as tall as the posts, so the picture or video shows through it and below it. The page runs on for one more window below the last post, so a reader can scroll every post out of sight and see the whole picture. Nothing is laid over the picture or video itself: no shade and no gradient. The menu and the site's name are kept readable by the shadow of their letters, and a site the ledger lists under `@HomeBlackFont` has them written in black. A post on a home page shows its author, title and text, without the row of counts it has elsewhere. A visitor sees the posts alone; the two tabs above them, named by `@Home` and `@Followings`, are for someone signed in.

Readers are told that a site runs on Mench in one place only, its sign-in page. Programs are told on every answer: an `X-Powered-By: Mench (https://mench.com)` header, a `generator` line and a comment in the head of each page, and the first lines of `/robots.txt`.

## The connection a site uses

What a site itself sends, and where it keeps its files, goes through a connection an administrator made in Connectors (`siteuses.js`; 12 December 2026). Until then these were keys in the server's settings.

| What | Through | Made with |
|---|---|---|
| Texts: sign-in codes and notices | a Twilio connection (`twilio.js`) | Account SID and Auth Token. Its Texts & Calls must be at Read and write. |
| Email: sign-in codes, notices, messages | an Amazon Web Services connection (`aws.js`), by Amazon SES | Access Key ID, Secret Access Key, region. |
| Photos and videos | the same AWS connection, in its S3 bucket | The bucket's name, with the key. |
| Payments | a PayPal connection (`paypal.js`) | Client ID and Secret. Invoices are made and sent through it when a member finishes the part of a tree that makes one (`invoices.js`, see PayPal invoices from a walk). Nothing else takes payments through it yet. |

- **A site uses a connection by following it.** A Follow link from the site's own user to the connection, written by an administrator: the same link by which a site follows an app for its menu. In Connectors, an administrator opens the connection's details and presses "Use it for" the site they are on; "Stop using it" takes the follow back, and is asked once more.
- **One at a time.** Setting a site to use a connection takes back its follow of any other connection of that app.
- **A site that follows none uses the home site's.** One press on mench.com serves every domain; a domain that follows its own uses that instead.
- **The number texts go out from** is the value of the site's follow of a Twilio connection. With none, the account's first number that can text.
- **Only an administrator's word counts.** The follow must be written by an administrator, at a connection an administrator made that still stands in Connectors and imports for a workspace. A connection that was removed serves nobody.
- **Files** are kept through the home site's AWS connection, where it names a bucket. Read at the start, then every minute and whenever a site is set to use another.
- **No setting stands in** (13 December 2026). Where no connection serves a site, or one fails, nothing goes out and the reason is said, in the log and in Test Cases; the `AWS_*` and `TWILIO_*` settings are not read. The ways back in when a sign-in code cannot be sent: a code by the other route (email and text go through different connections), a passkey, or the code run on a computer of one's own against the same database with `MENCH_DEV=1`, which prints each sign-in code in its log; signed in there, the connection is set right on the ledger.

## Writing posts

A member types names. The ledger stores ids.

```
Hello @Shervin, read #Reimagine for context.      what is typed
Hello @1, read #107766 for context.                what the post chain holds
```

Each reference also becomes a link chain of its own, typed by the character in front of it: `@` is a mention, `:@` opens the post only to people under that source, `+#` is a public reply, and so on. The list is not in the code: the four kinds of link (`@ → @`, `@ → #`, `# → @`, `# → #`) and their types are users on the ledger, and a type's picture is its prefix. Names are put back every time a post is shown, so a handle or a hashtag can change without breaking a reference.

- A post is shown as it was written. A line that opens with a reference still wires the post, and after an `@` reference the rest of that line is stored with the link, but the line stays in the text so a reader sees what is referenced. Only a line that is one reference and nothing else is left out, and only where the page shows the same thing another way: a post it leads to (the sequence), a file (the photo or video itself), a setting such as `@SingleChoice` or `@Required`.
- A post needs no plain first line: one line that opens with a reference is a post.
- A `#hashtag` nobody has yet becomes a new post of its own.
- Editing appends a new version of the post, adds the links that are new and voids the ones that left. The preview shows both before anything is written.

`POST /api/preview` answers what a text would write, `POST /api/posts` writes it, `GET /api/suggest?sign=@|#&q=` offers names while typing.

### Written in a window

A new post, a reply and a change to a post are written in a window that opens over the page the reader is on. Publishing closes it and leaves the reader where they were, with a link to the post at the foot of the window. Closing the window keeps what was typed. A new user (an administrator) and a change to a user open in a window the same way.

- **All references** lists what can go in front of an `@` or a `#`, and two lists read from the ledger: the forms under `@PostType` (a post that references one asks its reader for that: a choice, a text, a date, an upload) and the AI apps under `@AIApps`. Choosing an entry writes it on a line of its own.
- **Emoji** opens every emoji of the standard, by group or by a word. The list is `web/emoji.json`, built from [unicode-emoji-json](https://github.com/muan/unicode-emoji-json) and [emojilib](https://github.com/muan/emojilib) (both MIT).
- **S** (or `/`) goes to the search box from anywhere a letter is not being typed.

## Reading the ledger

`mench.chains` is the ledger. Its `id` is the identity of whatever the chain created (user 1 is chain 1), so ids are never renumbered and have gaps. The view `mench.ledger` adds what a reader expects to see: `position`, counting every chain from 1. No chain carries a hash (Shervin, 10 December 2026: the ledger is not published, so nothing has to be proved to anyone). What keeps it is the database itself: a guard refuses to change or delete a chain once it is written, and one function, `mench.append()`, writes every chain, one at a time.

A chain has thirteen columns. The last, `app`, is the app it was written through (12 December 2026): the id of a user under `@apps`, or 0 for none, which is every chain written before that day and what the server writes at its own start. `mench.append_via(app, ...)` takes the app first and then what `mench.append()` takes; `mench.append()` is the same with no app. An app that is not a user is written as 0 and never refuses a chain. Like every other column but a sealed value, it cannot be changed once written.

`/stats` shows the totals and every type of link with its count, read from the ledger's own type tree and checked as often as the ledger says (see "What things are called").

## The feed

`/feed` is the app `@feed`, in the menu above Messages. It offers the two lists the ledger places under it, `@ForYou` and `@Following`, under their own names and in the order of the `num` on those links: renumber them and the other opens first.

- **What may be shown.** An open post that stands on its own: not an answer to another post, and not a step inside its author's own sequence (the post that starts the sequence stands for it). Nothing limited.
- **For You** is ranked from what the ledger holds, with no outside service and no AI. A post's worth is how people responded (likes, saves, replies, and how many of those who saw it did so), a little more for a photo, a video or a sequence to walk. It fades with age over days but never to nothing. For a member it counts for more when they follow its author, when the people they follow follow the author or liked or saved the post, and when they have acted on the author's posts before; it counts for far less once they have seen it, so the feed moves on as it is read. Nothing shows from anyone they muted or blocked, or who blocked them, and nothing of their own. Creators are mixed (an author just shown counts for less, and never comes twice in a row), and every sixth place goes to a post few have seen. Chance has a small part: opening the feed again gives another order, while one reading keeps its order from batch to batch (`seed=`).
- **Following** is the posts of the users the member follows, newest first, by the same rule of what may be shown. A visitor is asked to sign in.
- **Views.** A post in the feed is a card like any other: when at least half of it is on screen, a member's View Post is written (once per half hour per post), the same chain a post's own page and a walk write. A post's Views add up wherever it was seen.

`GET /api/timeline` is what the page reads: `tab=` (a list's handle), `seed=` and `before=` for the batches that follow.

## Tasks

`/tasks` is the app `@tasks`, for members: in the menu above Apps, and among the featured apps. A task is a post that references `@todo`. Everything about it is on the ledger, as references in its text or as links, so a task can be read, written and changed like any other post.

- **Two lists, then the workspaces.** `@PendingTasks` and `@CompletedTasks`, placed under `@tasks`, are shown under the names the ledger gives them (TODO and DONE). TODO holds what is Pending or Working, in groups by when it is due. DONE holds what is Finished or Cancelled, the latest first. A workspace opens its own TODO and DONE.
- **A check can be taken back.** A task checked off stays in TODO, checked and struck through, until the page is loaded again, so a second press undoes it. A task taken back in DONE stays there the same way.
- **Adding a task** is one box, written the way a post is: the title on the first line, and the box grows with every line after it. Under it stands one question, which workspace, until the task names one: choosing writes `@Workspace` into the task and the question goes. `@` puts someone on the task (the people of its workspace are offered first, and each is also one press under the box), `#` names a step, and `@DueDate 2026-12-31 17:00` says when it is due (the Due Date button opens a calendar and writes that line). Ctrl or ⌘ with Enter adds it. Written in a workspace's own list, it goes into that workspace.
- **Its fields** are changed with one press on them, in the list and in the task's window alike, by its author (or an administrator, when the task is not private). Each change is an edit of the post's own lines.

| Field | On the ledger | The press opens |
|---|---|---|
| Workspace | a reference to a user placed under `@workspace` | the member's workspaces |
| People | references to members: who the task is given to. A task that names nobody is its author's | the people on it, the people of its workspace, and a search of every member |
| Start After | the value of its link to `@StartAfter`: a day, with an hour if wanted | a calendar, with no day chosen |
| Due Date | the value of its link to `@DueDate` | a calendar on this month, with today chosen |
| Status | a link of one of the four types under `@TaskStatus`, written by whoever set it; the one before is voided | Pending, Working, Finished, Cancelled |

- **The last level is checked off, and the rest follows.** A task is Pending until someone sets it otherwise. Once everything under a step is Finished (or Cancelled), the step is Finished too, then the step above it, up to the task and on to the tasks it is a step of. Taking a check back reopens every Finished step and task above it. Each of these moves is a chain of its own, written by the member whose check caused it, and the answer lists them (`closed`, `opened`).
- **Steps make a tree.** Every `#hashtag` a task references is a step of it, and so is what those lead to. A step that is a plain post is checked off in the task, so one post can serve many tasks as a template, each with checks of its own. A step that is itself a task has the one state it has as a task, wherever it is a step, and what it leads to are its own steps. A hashtag nobody has yet, written in a task, starts as a task of its own in the same workspace and behind the same limits. **A task is finished after its steps**: while one of them is Pending or Working it cannot be set to Finished (a Cancelled step is out of the way), and nor can a step with an open step under it.
- **Once, or once per start.** A to-do that also references `@ViewPerStart` is done again from every start: it is checked in the task it is met from, as a plain step is, and the tree goes on into its own steps. The studio cleaning template is made this way: its 9 areas and 54 items are to-dos with `@ViewPerStart`, and a new cleaning is the task duplicated, a new start from which every one of them is done again. Such a to-do is not listed alone in TODO. A post without it, once done, counts as done wherever it is met again (see Walking a tree).
- **Time.** Setting a task to Working starts the member's clock on it, and nothing else does. Any other state stops every clock running on it. A member is on one clock at a time: starting a second task asks whether to switch (the first goes back to Pending) or to stay. Each stretch is a user of its own, placed under `@TimeTracking` and written by the member, with links of the type `@TimeTracked` from the stretch at its task, from the member to the stretch and from the task's workspace to the stretch, and with its beginning and end as the values of its links under `@TimeStarted` and `@TimeEnded`. A stretch can also be written whole by hand, and removed by whoever wrote it or an administrator, after being asked once more. The list shows each task's total, and a beating dot where a clock runs (red for the reader's own). The task's window lists every stretch, the total for each member, and the total with the tasks among its steps.
- **Workspaces.** A member makes one from the list; it is a user placed under `@workspace`, with its members placed under it. Its maker changes its name and its picture (an emoji or a photo) in the User Editor, as they would their own, and adds and removes its members.
- **Private.** One press before adding: every member and workspace named on a line of its own is written `;@`, the author too, so the task is read only by them. Its comments keep the same limits, and so do the steps it starts.

| Address | What it does |
|---|---|
| `GET /api/tasks` | the member's tasks and workspaces |
| `GET /api/tasks/hashtag` | one task: fields, steps, time, comments, history |
| `POST /api/tasks` `{ text, workspace?, private?, under? }` | a new task. `under` makes it a step of another task |
| `POST /api/tasks/state` `{ task, step?, state, switch? }` | sets a state. Answers `open` when steps are still open, `busy` when the member's clock runs elsewhere |
| `POST /api/tasks/edit` `{ task, workspace?, people?, due?, start?, addStep? }` | one or more fields |
| `POST /api/tasks/time` `{ task, start, end }` or `{ remove, confirm }` | a stretch written by hand, or one removed |
| `POST /api/tasks/comment`, `/workspace`, `/member` | a comment, a new workspace, a member of one |

## PMS Importer

`/pmsimporter` is the app `@PMSImporter`. A member connects the property management systems they use, and what those hold is brought onto the ledger. It connects, previews, and imports what a preview shows. Nothing is read from a PMS until a member asks, and nothing ever starts on its own.

- **Groups of apps** (9 December). The app is the one born `@PMSImporter`; it was renamed Connectors on the ledger, and its address follows its handle. What it connects is no longer PMSs alone: the ledger lists the groups under `@ConnectorGroups`, in order (`@PMSApps`, `@EmailApps`, `@FinanceApps`, `@MessagingApps`), each a list of apps. Since 11 December the page shows **every connector on one shelf**, as the apps are, whatever its group: a filter that opens on All Connectors and narrows to a group, a box to find one by its name, and 24 at a time with the next page a press away. The pointer on a connector fades it under a plus (Add Connection); pressing it opens its window. Below stand **Live Connections**, every connection of the member, and above them **Connection Errors**, there only while one has something wrong (a sign-in to finish, a key refused, a reading that failed). A list placed under `@ConnectorGroups` on the ledger is a group with no change to the code. An app is connected like a PMS, by the questions it lists under itself; one that lists none cannot be connected yet, and choosing it shows its description from the ledger, which says what it waits for. `connectors.js` writes the two new groups and their apps once, as `@Shervin` (nine email apps, with `@Gmail` placed as the ledger already held it; PriceLabs, QuickBooks and Xero); of those, PriceLabs alone asks a question so far (its API key, kept as a private value like a PMS whose importer is not built). What the email and finance apps are meant to do once built is in the project doc "Connectors email and finance apps proposal".
- **The PMSs** are the users the ledger lists under `@PMSApps`, in its order. Every one that lists what it asks for can be connected. One is also **read from** (previewed, imported, updated) when the code has an adapter for the handle it was born with: `guesty.js` for `@Guesty`, the only PMS so far, and `pricelabs.js` for `@PriceLabs` among the finance apps (see A pricing tool, below). A connection to any other keeps its credentials as private values, exactly as Guesty's are, and nothing else: they are not tried with the PMS, and it has no token, no account, no preview and no import until that PMS's adapter is written.
- **What a PMS asks for** is on the ledger too: the fields under `@PMSCredentials` that the PMS lists under itself, in the order they are asked. The PMSs share a few fields (`@PMSAPIKey`, `@PMSAccountID`, `@PMSUsername`, `@PMSDomain` and so on, with Guesty's `@ClientID` and `@ClientSecret`); the value of the link that lists a field under a PMS is the question in that PMS's own words, with where its answer is found on a second line. So Hostaway's "Account ID" and Hostfully's "Agency UID" are one field, asked two ways. The 24 sets of questions are in `registry.js` (`PMS_ASKS`), read from each PMS's API documentation and its partners' setup guides in December 2026, and are corrected on the ledger. A field whose handle ends in ID, Username, Domain or Scope is typed in the open; every other one as a password. All are kept alike, as private values.
- **Its site.** A connection belongs to the site it is made on, for good: the domain of its own first chain, which is a user (`@TalkToGenieAI` for talktogenie.ai). It is placed under that site's user, as a member who signs up there is. A member's connections are listed and managed (previewed, imported, updated, scheduled, removed) from every site they sign in on; each card names the site the connection belongs to, and every chain of every run carries that site as its domain, whichever site the run was asked on. A site keeps PMS Importer in its menu by following `@PMSImporter` as its own user (Talk To Genie does); the entry shows to those who can open the app.
- **Its company.** A connection imports for one company, a user the member searches for and chooses when connecting (`@SuperhostManagement`). It is required: nothing is previewed, imported or updated without it. The connection is placed under the company, and a link from `@PMSCompanyOf` to the connection carries the company's id, both written by the connection's maker. The member must belong to the company: a link from the company to the member written by an administrator or by whoever made the company's user, or the member made that user. A link a member wrote to themselves does not count. An administrator who chooses a company they are not under is placed under it by their own hand. The company can be changed until something is imported, then it is fixed.
- **Under its connection.** (Shervin, 9 December; before that, each imported user was placed under three holders.) **Every user an import creates (an object, an option, a field, a task workspace) is placed under its connection, and under nothing else**: one link, written by the connection. The connection itself is placed under three users: its site, its company, and the member who made it. So whose a thing is reads through its connection. A post names its connection alone, with `;@`, which is also what keeps it to the connection's members. An object met again that its connection does not hold yet is placed there even when nothing else changed; what the ledger held already (a channel such as `@Airbnb`) is not placed. A preview counts these links with the rest and says how many there are.
- **A connection is a user** the member makes ("Guesty Canada"), placed under `@PMSConnections` and under its PMS. A member has as many as they like, several of one PMS or of different ones. One account of a PMS is connected once per member: the account's id is kept under `@PMSAccount`, a private value, with a fingerprint.
- **Its credentials** are tried with the PMS first. Only when they are accepted is anything written: each is the value of the link that places the connection under its field, a private value (see Private values). They are never sent to a browser and never logged.
- **Its token.** Guesty gives a pair a token for 24 hours and at most five a day, so the token is kept the same way under `@PMSAccessToken` and used until an hour before it ends. A server that restarts asks for no new one. A token the PMS stops taking is renewed once.
- **Removing a connection** voids its place on the two lists, its credentials and its token, after being asked once more. The user stays, and so does everything it imported: an import is written as the connection, which is how each data point says where it came from.
- **A preview** counts what a connection holds, kind by kind, and names the fields the account really fills (of the first hundred of each kind, how many hold something at each path). The kinds are the users under `@PMSObjects`. It also says about how many users, posts and links bringing each kind in would write (for conversations it reads the messages of six, to weigh them): the ones it read are weighed as the import writes them, for as many as are not on the ledger yet. It writes nothing to the ledger. Only counts and the names of fields are kept, in the page and in the server's log: never a value. A guest's passport and identity numbers are not asked for at all.
- **An import always follows a preview.** Every kind the preview read is ticked; the member unticks what they do not want, and what stays ticked is brought in, in full. A kind left unticked is not brought in through another: no tags on a listing when tags were left out.
- **The one shape** (`pmsmodel.js`). Whatever the PMS, a listing, a guest or a booking is written the same way, so the same thing is never two users. A kind (`@Listings`, `@Guests`, `@Reservations`) is a dynamic user under its profiles (`@PMSListingProfile`), so what is placed under it takes them on (see Dynamic profiles). A field (`@PMSCity`, `@PMSHostPayout`) is one user whatever kind uses it. A choice (`@PMSReservationStatus`, `@Channels`, `@ListingTags`, `@Amenities`) offers users: an option the ledger does not hold yet is written when it is first met, and the same tag in two accounts is one tag.
- **An object** is a user with a random handle (`@S` and 14 hex digits), its kind's cover, its kind's name ("Guest") and a description of what it is. What it is called and every detail are the values of the links that place it under its fields, private values that only the members of the connection read. It is placed under its options (a status, a channel, a tag) and under what it belongs to: a booking under its listing and its guest, a listing under its owners, a sub-unit under its listing. So the ledger says that a booking exists and what it is tied to, and nothing about who, when or how much.
- **Written as the connection.** Every chain of an import has the connection's own user as its creator. What a connection brought in is counted on the ledger each time it is shown (properties, people, reservations, and each kind), never kept as a number of its own.
- **Never twice.** The link that places an object under its kind carries a fingerprint of the PMS, the account and the record's id there, and, as its value, that id with a fingerprint of the record as last written. A record whose fingerprint has not changed writes nothing; one that changed writes only the values that changed, each a new link and a void of the old one. A record the PMS no longer gives is counted and left alone.
- **Tied together, not only brought in** (9 December). A listing is placed under each of its owners, under the multi-unit it is a unit of, and under each tag, amenity and channel it has; a complex holds its listings. A booking is placed under its guest and under **every listing it names: the unit it was given and the multi-unit that unit belongs to, both**. A task, a conversation and a review name the listings, bookings, guests and team users they are about, and a saved reply the listings it is kept for. The import completes what a PMS leaves out: what names a booking names that booking's listings and guest too, and what names a unit names its multi-unit, so a conversation is found from its booking, from the listing itself and from the guest, whichever of them the PMS happened to repeat on it (`pmsimport.js`, `settle`).
- **Every rating is from 1 to 10** (9 December), whatever the booking site: five stars on Airbnb or Vrbo are doubled (4 stars is 8, 4.5 is 9), a rating out of 10 on Booking.com stays as it is, and a review's categories (cleanliness, location, value and the rest) are brought to the same scale. `@PMSRatingOutOf` keeps the top of the site's own scale beside them (5 or 10), so what the guest gave is not lost. A review's title reads "8 out of 10 · Airbnb review".
- **Posts.** What is conversational and takes space is a post, not a user: a conversation with its messages (`@Conversations`), a guest's review (`@GuestReviews`), a saved reply (`@SavedReplies`). The connection writes each through the site's own publishing (`publish.js`, `writeOne`), so it is a post like any other: its title, a line for each thing it names, then its words. It names its connection alone: it is limited to the connection's own user with `;@`, which keeps its words and the values on its links to the connection's members. The member the run is made for is placed under the connection, once, by the connection, and the site opens a post for the members under the user it is limited to. A post is not limited to the company: that would open it to whoever signed up on the company's own site (`@SuperhostManagement` is one). The company's members read through PMS Importer, by the rule above. The objects a post is about (its booking, its listing, its guest, who it is given to) and its channel are named with a plain `@`; each value it carries (a rating, a status, how many messages) is the value of a line that opens with the field. Its identity is the line that names its kind, whose value is the fingerprint an object's link carries, and `@PMSRecordPrint` holds a number that changes when the record does (for a conversation, with twelve digits after the point for what Guesty's inbox list says of it). Both are numbers, which a limited post shows in a list, as it does a rating; neither says anything about the record. **Words from a PMS are made inert first**: a word joiner is put after every `@` and `#`, so what a guest typed names nobody and makes no post. A conversation longer than 12,000 characters goes on in parts, each a post that answers the first with `+#`; a message is not cut unless it alone is longer. A post belongs to the connection it is limited to: an account connected again takes up the posts the earlier connection wrote, changes them in place and limits them to itself, and none is written twice. Guesty gives a conversation's messages one conversation at a time, so the first import asks once or more for each (about an hour for every 3,000); after that one is asked for again only when its row in the inbox list reads differently (read or unread, its status, who it is given to, its bookings), or while it is in play (a booking ahead, under way or ended within two weeks) and then once in twenty hours at most while the server runs. A review with neither a rating nor a word is not brought in.
- **One person.** Someone met again with the same email or phone and a name that can be theirs is the same user, whatever account or part (guest, owner, team user, contact, vendor) they are met in, among the member's own connections. Each connection keeps its own values on that user. The stand-in addresses of booking sites do not count.
- **Not read at all**: a guest's passport and identity numbers, an owner's tax number, a vendor's bank account, payment methods.
- **A run** writes a few records at a time, under the ledger's one writer lock, and rests between them so the site's own writes get through. It can be stopped. Its mark is kept on the connection (`@PMSRunning`) until it ends, so an import a restart cut short goes on by itself: for as long as each go writes something, and no further than five goes in a row that wrote nothing. The mark is kept again as each kind that wrote something ends, with what that kind counted, so a go after a restart does not read that kind again; a listing it had written is not asked for its custom fields again, and a conversation the ledger holds is not asked for its messages again. What each run brought in is kept on the connection as well, a private value (`@PMSImportReports`).
- **Updating.** Once a connection has imported, **Update** (`@PMSUpdate`) brings in what changed since, for the same kinds, without a preview. A member can also have it done by itself: the connection is placed under an option of `@PMSUpdateSchedule` (`@PMSUpdateHourly`, `@PMSUpdateDaily`), a link the member writes. The server looks at those links every five minutes and starts an update, as that member, when the last run ended longer ago than the option says. A run by the schedule that changed nothing writes nothing at all. Nothing else ever starts on its own.
- **Reading back.** What a connection brought in is read thirty objects at a time, each with its values opened under the names of the ledger's fields, by the member who made the connection and by the members who belong to its company (the same rule as above). Nobody else does.
- **Pacing.** Guesty allows an account 15 requests a second, 120 a minute and 5,000 an hour, whatever asks, and refuses more than 15 at once. Every request to one account goes through one lane: one a second, two at once at most, slower when Guesty's own headers say little is left, and still for as long as `Retry-After` says after a 429.
- **Who.** The member who made a connection manages it, and nobody else: a colleague of its company reads what it imported (their page lists it under *From your companies*) and can neither preview, import, update, schedule or remove it, nor see anything of its credentials. Being under a site's user records that the site holds a thing, and opens nothing by itself. While `@PMSImporter` sits under a superpower (`@SuperpowerOfAdministration`, where it starts), only the administrators may connect and import; colleagues of a company still read. Unlink it there and every member may connect their own.

### A pricing tool: PriceLabs

PriceLabs prices the listings of a PMS, so **nothing it holds becomes a new user** (`pricelabs.js`; 9 December). Its connection is made, previewed, imported, updated and scheduled like any other, and each listing it holds is written **on the listing object a PMS connection of the same company already brought in**. Import the PMS first.

- **How a listing is found.** PriceLabs names each listing's PMS and gives the id that PMS gave it. Every listing a PMS connection brings in carries a fingerprint of its PMS, its account and that id; the same index is worked out for each PMS connection that imports for the company, whoever in the company made it, and the listing that carries it is the one. The connections whose PMS goes by the name PriceLabs gives are asked; where none does, all of them.
- **What is written on it**, as the PriceLabs connection: its own link under `@Listings` (so the listing is among what this connection holds, and is not written twice) and its values. `@PMSBasePrice` and `@PMSCurrency` are the fields a PMS uses too; a PMS and a pricing tool each hold a base price of the same listing, each written by its own connection, and a connection's page shows its own. Eight fields are a pricing tool's: `@PMSMinPrice`, `@PMSMaxPrice`, `@PMSRecommendedBasePrice`, `@PMSPriceSync`, `@PMSPricesPushedAt`, `@PMSPricesRefreshedAt`, `@PMSPricingGroup`, `@PMSPricingSubgroup`. They are listed by `@PMSListingProfile`, after the fields it had.
- **What is left out.** A listing PriceLabs holds that no PMS connection of the company has brought in (one connected to PriceLabs from a booking site directly, or of a PMS not imported yet) is not written and never made. The preview counts them and names them, and so does the import's report.
- **What is not written**: each night's price, date overrides, seasonal and minimum-stay rules, tags, notes and market data. They stay in PriceLabs. Tags, occupancy and market occupancy are read for Occupancy (below) and never written.
- **Occupancy** (9 December, 12:46 pm). A button on every connection whose adapter offers `performance` (PriceLabs), and `/connectors?occupancy=<tag>` opens it at once. It reads every listing of each of the member's pricing tool connections as it stands (`GET /v1/listings`, one request an account, kept ten minutes; the round button asks again, 30 times an hour at most), never writes anything, and shows them from the least booked over the next 30 days: occupancy beside its market's, the next 7 days, MPI, last booked and bookings picked up, whether it is syncing and when prices were last sent, its prices, and its tags. Each is met with the listing a PMS connection of the same company brought in, as an import meets it, and shown as that user (its `@S…` handle), with what the PMS calls it and whether the PMS has it active and listed, opened from that connection. A tag narrows the list when the pricing tool or the PMS gave it, by its letters, whatever their case; Syncing Only keeps the ones PriceLabs is sending prices for. A listing no PMS connection brought in is shown as not on the ledger. An account set to count blocked nights out gives adjusted occupancy (`adjusted_occupancy_next_30`): it is used, its market's adjusted figure beside it, and said. `GET /api/pms/occupancy?tag=&syncing=1&fresh=` is what the page reads; it is the member's own connections only, while the app is open to them. The button is `@PMSOccupancy` under `@PMSImporter`.
- **Its key** is sent with every request and nothing is exchanged for it, so it is kept once, a private value, and no token is kept beside it. PriceLabs does not say whose key it is, so its account is told apart by a digest of the key, kept as the account's id is for a PMS and never logged or shown.
- **Change Prices** (`@PMSChangePrices`). On a listing of the connection, the member who made it asks PriceLabs what it holds right now (one request, nothing written) and changes the base, minimum or maximum price, or the sync. The change is shown old beside new. **It is sent only from there, by an administrator signed in on the site**, never through a key, and only while PriceLabs still holds what the change was shown against. Then PriceLabs is read again and the ledger takes what it holds, through the path an update takes, so a part PriceLabs refused is said and not pretended. No import or update of the connection starts while a change is being sent.
- **Who approved what** is on the ledger: each change that was sent is a link from `@PMSPriceChanges` to the listing, written by the administrator who confirmed it, whose value, a private value, says what changed and what was asked for and not taken. The log says that a change was sent and how many settings it had, never a value.

### One return address for every sign-in

An app a member signs in to at its maker (a mailbox at Google, GitHub) is sent back to **one address, this server's own**: `https://mench.com/api/pms/oauth`, whichever site the member started on. So one application at the maker, with that one redirect URI, serves every site. The site the member started on is carried in the signed state; when it is another site this server serves, the server sends them on to that site's `/api/pms/oauth` once (`via=1`), where they are signed in and the connection is finished for that site.

### A PMS's conversations are answered from Messages

A conversation a PMS brought in is a thread in Messages, under its connection as its source, once the member gives the connection **Read** for Conversations. With **Read and write** it is answered there too (11 December): the answer is sent through the PMS's own API and written in the thread at once as the member's post. For Guesty that is `POST /communication/conversations/{id}/send-message`, by the way the guest last wrote unless the member chooses another under Send by: the booking channel (Airbnb as `airbnb2`, any other as `platform`), email, SMS or WhatsApp. What the PMS refuses is said in its words, and a request that got no answer is never sent twice. Each thread keeps what its PMS knows it by (`@PMSConversationID`); an adapter that can answer says so with `sends` and `answers` (`guesty.js`), and `messaging.js` does the rest.

### A PMS's bookings are made from Reservations

Shervin, 12 December 2026, 3:55 pm: "see if there is an option to create a reservation, basically giving it read and write power ... useful for duplicating reservations or creating homeowner reservations." Guesty has it, so a connection can be given **Read and write** for Reservations, and the Reservations app then makes three things through it (`reserve.js`, `guesty.js` `books`):

- **A new reservation**: a listing, the nights, how many stay, the guest (one the connection keeps, or a new one with first and last name, email and a phone with its country code), the state it is made in (confirmed, reserved, awaiting payment, inquiry), and optionally a fare and a cleaning fee in place of Guesty's own price. Sent as `POST /reservations-v3`, with `Mench` as its source.
- **A duplicate**: the same window, opened from a booking's own window with its listing, its guest, how many stayed and what it cost filled in. The nights are chosen anew.
- **An owner's stay**, or one for the owner's **friends and family**: the listing's owner (chosen where it has several), confirmed at once and without a price. Sent as `POST /reservations-v3/owner/confirmed` with source `owner` or `owner-guest`. A listing Guesty names no owner for cannot have one.

- **Who may.** The member who made the connection, signed in on the site: never a key, an agent or a schedule. A connection made before this stays at Read until its member gives it Read and write for Reservations in Connectors.
- **Two steps.** The first sends nothing: `POST /api/reservations/new` answers with what would be made, the bookings the ledger already holds on those nights (on the listing, its units and its multi-unit) and what to mind (nights in the past, more guests than it sleeps, Genie off for the listing). The same call with `confirm` makes it.
- **Guesty decides.** Nights that are taken, or a stay the listing's terms do not allow, are declined by Guesty and said in its own words. The calendar and the terms are passed over only where the member ticks it (`ignoreCalendar`; `ignoreTerms` with `ignoreBlocks`). Guesty answers such a decline with a 401, which is not a token that ran out: no new token is asked for (a pair has five a day).
- **Never twice.** A request that got no answer is not sent again; the member is told to look in Guesty first. Twenty an hour for one member, one at a time.
- **Read back.** What was made is read from Guesty by its confirmation code and written onto the ledger as any booking a call from Guesty names (`pms.readSoon`), six seconds and a minute later, so it shows in Reservations by itself. A booking on a listing Genie is off for is made all the same and does not show there, as no booking of that listing does.
- **It is a real reservation.** Guesty takes up its calendar on every channel and does whatever it does by itself for a new reservation, its messages to the guest included. The window says so before it is made.

### Projects, and what assigning a connection to MENCH means

Shervin, 12 December 2026, 2:47, 2:57 and 3:41 pm. A workspace is a project: the app is **Projects**, at `/projects`. Its user was born `@Workspaces`, which is the name this code finds it by (`asApp('Workspaces')`, `APP_VIEWS.workspaces`, `/api/workspaces`); on the ledger it is renamed, re-handled and re-described once, as `@Shervin` (`RENAME`, `REHANDLE`, `REWORD` in `registry.js`). `/workspaces` goes on leading to it, as any old handle does. A post that held the name `#Projects` is moved aside to `#ProjectsPost` first, as its own author, by the rule that a name after the slash is an app's. The words on screen say project wherever they mean one of these; the Tasks app's workspaces, the users under `@workspace` that group tasks, are another thing and keep their name.

- **Every site with a domain is a project**, with `@Shervin` a member of each (`standProjects` in `server.js`): the three he named first, then "all the active domains of Mench". The sites are read from the ledger (`loadSites`); a domain the ledger gains later becomes a project at the next look, within five minutes. A domain taken away leaves its project standing.
- **A user that is, or ever was, a site counts its members in words**, read from the chains themselves (`SITE` in `pms.js`): were a site to lose its domain, the thousands who signed up under it would otherwise become members of its project.

- **They stand from the start**: `@MENCH`, Talk To Genie (`@TalkToGenieAI`), Superhost Management and every other site, each placed under the app's user, with `@Shervin` a member of each. `pms.stand()` writes those links once, as `@Shervin`; a start with nothing to write does not take the ledger's lock.
- **Belonging to a project that is a site is said in words.** A site's user has thousands of users placed under it for other reasons (on production 3,029 of the 3,196 under `@MENCH` were placed by an administrator). So for a workspace that has a domain, a member is one the workspace is linked to with the value `member`, written by an administrator; whoever made the site's user does not belong for that alone, and only administrators run it. Every other workspace keeps the rule it had.
- **The home site's project is the whole platform.** When an administrator assigns a connection of Twilio, Amazon Web Services or PayPal to `@MENCH` (ticked when it is made, or shared on the Workspaces page), the home site is set to use it by the rule of `siteuses.js`: its user follows the connection, and every site that follows none of its own uses it too. Taking the connection out of `@MENCH` takes that back. A connection the home site already uses is left as it is, with the number its texts go out from. Assigning a connection to any other project never makes a site use it: that is said on the connection itself, in Connectors.
- **A new connection goes to one or more projects, or to none.** The connect window lists the projects the member belongs to, each a box to tick; none ticked is their own. The first ticked is the one the connection imports for, and it is shared with each of the others (`connect` in `pms.js`, `projects` in the request). The Workspaces page still moves any connection in and out of any project afterwards.

### The catalogue: apps that are asked for before their connector is built

Connectors lists far more apps than it reads from (Shervin, 11 December). `catalog.js` holds 163 of them in the groups they belong to, 19 of those groups new: booking channels, pricing, cleaning, locks, sensors, screening, guest experience, reviews, support and meetings, CRM and marketing, files, tasks, automation, design, data, research, staffing, websites and lifestyle. They are the 100 most used connectors of Claude's directory and 89 hospitality apps, less the ones in both lists and the ones Connectors listed already. `connectors.spec()` writes each once as a user under its group, as `@Shervin`.

**The second part** (Shervin, 12 December, 3:53 pm: "The 300 extra connectors: go ahead and add them all"): `catalog2.js` holds 300 more, the ones proposed to him on 11 December. 200 are the next most used connectors of Claude's directory and 100 are more apps of the hospitality trade, in the groups Connectors had and one new one, Dining, Events & Activities Apps. They are merged into the catalogue's groups after the apps each had (`MORE` in `catalog.js`); the PMSs among them come after the ones `registry.js` lists. Each is asked for like the first 163: a key where its maker gives accounts one, and what the member needs. Two handles the ledger held already, `@Bamboohr` and `@SurveyMonkey`, are the apps themselves and are placed as they are.

- **What each says.** One line: what the app is, what connecting it is useful for, what would be brought in and what could be sent. One that names nothing to send says it is read only. The window that asks for the app shows that line.
- **Its picture** is its maker's own icon, fetched from the maker's address (`coverOf`). Three whose makers publish none that is sharp wear their group's icon. `connectors.dress()` gives the same to the apps Connectors listed before with an emoji, and to the 28 brands the ledger already held (`@Airbnb`, `@Slack`, `@Stripe`...), which are placed as they are, described where they said nothing. A picture that does not load is replaced on the shelf by the app's first letter.
- **A handle somebody else holds is never taken.** A user found under a catalogue handle is the app only where that was looked up (`catalog.REUSE`) or where an administrator or the site wrote it. Otherwise the app is left out and the start-up log says so.
- **Asking for one.** An app with no adapter asks only what can be asked before its connector exists, each answer optional (a third line, `optional`, on the link that lists the field under the app). Where its maker gives keys (`catalog.asksOf`, `'k'`): the API key or token, the API secret if it comes with one, and the account ID or subdomain. Where it is signed in to (`'s'`): the email the account signs in with. Both end with `@ConnectorRequestScope`, what the member needs from it. **Nothing is tried with the maker**: the answers are kept on the connection as private values for the connector to use once it is built. The ten apps that could not be connected at all (the mailboxes but Google Workspace, QuickBooks, Xero) are asked for the same way, and so are the PMSs whose importers are not built, which keep their own questions.
- **Initiating.** Such a connection is not live: its line says Initiating, and it stands in a list of that name between Connection Errors and Live Connections. With nothing typed, a member asks for an app once.
- **The first request for an app** writes a task (`pms.js`, `review`) and emails it. The task is the requester's own post, private to them and the site's administrators, given to each administrator with `_@`, due the day it was asked (the member's own day, as their browser says it). It names the app, the connection, its project, what the member said they need and the names of the questions they answered, never an answer. **It is also a form** (Shervin, 12 December): a single choice with two answers, `Yes, approve` and `No, decline`, which the site itself adds to the limited post (`tasks.create` with a form, `publish` with `form: true`); they are the task's choices and not steps to tick off. The app is then placed under `@ConnectorRequests` with the task's hashtag, which is how a later request knows it is not the first.
- **Every administrator who has an address is emailed at once** (`server.js`, `connectorTell.requested`), whatever their notification level: the app, who asked, for which project, what they need, what they entered by name, and the address of the task. Being named in the task is their notification as well.
- **The decision** is the administrator's choice in that task, made in the task's window (Your decision) or on the post's own page (`POST /api/step`, then `pms.decide`). Yes places the app under `@ConnectorApproved`: its connections say Approved, being built. No places it under `@ConnectorDeclined`, takes the request back, and the connection says Declined; a request made again after that is reviewed anew. A choice changed is followed. The task is marked Finished, the requester is emailed the decision, and the log says `[pms] the request for @App was approved by @Admin in task #…`. Building the connector is still a person's call and a developer's work: nothing is built by the site itself.

### Messaging apps: Twilio and WhatsApp

The fourth group, `@MessagingApps` (Shervin, 9 December), starts with two apps that were users on the ledger already and are placed as they are: `@twilio` and `@Whatsapp`. A connection to either is made like any other: its member says what Mench may do with each kind (none, read, or read and write), and it is brought in and kept in step by itself. **Connecting and reading change nothing at Twilio or at Meta.** Read and write is what lets Mench act: for `@PhoneNumbers`, to switch a number over so that it is answered on Mench (which its member then does number by number, confirmed); for `@PMSTexts` or `@PMSWhatsApp`, to send: a text, a call, an answer, the assistant's answer. A kind at none is not written however it arrives.

- **Twilio** (`twilio.js`) asks for the Account SID and the Auth Token (the two fields the ledger already held, `@TwilioAccountSID` and `@TwilioAuthToken`), and how far back to go: a day, a week or a month. Its **numbers** are objects (`@PhoneNumbers`): the number, what it is called, what it can do, and the name of the server its texts and calls go to (never the address, which may carry a key). Its **texts and calls** (`@PMSTexts`) are threads, one for each pair of one of the account's numbers and the number it talked with: each text and each call a post, in the order they happened. A call is one line, written when it has ended (answered and how long, missed, busy); a call Twilio connected on to another phone is told once. A one-time code the account itself sent ("482913 is your ...") is left out.
- **WhatsApp** (`whatsapp.js`) is Meta's WhatsApp Business Platform. It asks for the WhatsApp Business Account ID, an access token and the app secret of the Meta app the token belongs to; every request carries a proof made with the secret, so a wrong one is refused when the account is connected. Its numbers are `@PhoneNumbers` too, with the name Meta approved and how Meta rates what the number sends. **WhatsApp gives no history**: a chat (`@PMSWhatsApp`) is a thread written from the moment its number is answered on Mench.
- **Whose post a message is.** One that came in is in the name of whoever sent it: someone one of the member's connections already holds under that number (a guest a PMS brought in), or a contact (`@PhoneBook`) the connection makes, the number a private value. Where WhatsApp does not share a person's number, the contact is kept by the id WhatsApp gives that person for the business. One a member sent from Mench is that member's own post; one the service sent by itself is the connection's; an AI assistant's answer is the post of the model that gave it.
- **Who is on Mench.** A number is never matched to a member by an import. When a thread is opened, or the assistant answers, the number of whoever **wrote or called in themselves** is looked up among the numbers members sign in with, and the member is named. Nothing of that is kept, and a connection never learns who is behind a number it only wrote to.
- **Answering** (`messaging.js`). A thread of texts or a WhatsApp chat is answered from Messages, through the number it runs through: a text of 1,600 characters at most, or a WhatsApp message of 4,000. Only a person signed in on the site sends, never an API key; whoever reads the thread (its connection's member, and the members of its company) may answer it. What was sent is written at once as that member's post, and a text Twilio or WhatsApp did not deliver gets a note in the thread that says so. WhatsApp only takes plain words for 24 hours after a person last wrote, and says so when it is later than that. **New Text** (`@PMSNewThread`) writes to a phone number through one of a Twilio account's numbers.
- **A call** (`@PMSCall`): Twilio rings the member's own phone first, then the other side, who is shown the number the thread runs through and never the member's. The member's own number is typed when the call is made and kept in their browser alone.
- **Answered on Mench** (`@PMSLines`). Texts and calls are read from Twilio whether a number is answered on Mench or not: the account is asked once a minute, and read whole once a day. Switching a number over makes its service call Mench the moment something arrives. For Twilio that is the number's own address for texts, or for calls (which are then passed on to a phone its member gives, which sees who is calling; when nobody answers, the caller is told to send a text). For WhatsApp it is an address of the number's own (Meta calls it an override): the address of the Meta app and of the account's other numbers is never touched. A switch says where the number answers today and has to be confirmed. For Twilio, what the number answered at is kept, a private value, and put back when it is switched back. A number is always given back, whatever its connection may do by then, and a connection cannot be removed while one of its numbers is still answered on Mench.
- **A call to Mench is believed only when it is signed.** Each connection has an address of its own, made of a long random word kept on the connection as a private value and found by a fingerprint. Twilio signs with the account's Auth Token (`X-Twilio-Signature`), Meta with the app's secret (`X-Hub-Signature-256`). Anything else is refused, and so is a call for another account.
- **The AI assistant** (`@PMSAssistant`). For a WhatsApp number answered on Mench, its member can switch on an assistant: one of the AI apps they connected **with their own key** (Mench pays for no AI), and a few sentences on what the assistant is there for. It answers a few seconds after the person stopped writing, with the last of the thread to go by, and is told who is writing. Its answer is sent, and written as a post of the thread by the model that gave it, with who asked and what it took, so it is counted in that member's AI usage. An answer WhatsApp did not take is still written, as a note. It answers as the business's own assistant and for the business alone: Meta does not allow a general-purpose AI on WhatsApp. It answers one person thirty times an hour at most, leaves a person who writes "stop" alone, and does not answer once a person of the team has. Only a person marks a conversation done.
- **Not built yet**: WhatsApp message templates (what Meta requires to write to someone first, or after the 24 hours), pictures and files in either direction (a picture that came in is said to be one), calls from the browser itself, and voicemail.

| Address | Does |
| --- | --- |
| `GET /api/msg/lines?connection=` | a messaging connection's numbers as its service holds them now, where what each receives goes, and what is answered on Mench |
| `POST /api/msg/line` `{ connection, number, what, on, confirmed, to, app, about }` | switches the texts, the calls, the chats or the assistant of one number, by its connection's member signed in on the site |
| `GET /api/msg/thread?thread=` | what a thread can be answered with, the number it runs through, and who its other side is on Mench when they wrote in themselves |
| `GET /api/msg/froms` | the numbers a new text can be sent from |
| `POST /api/msg/send` `{ thread, text }` or `{ connection, from, to, text }` | answers a thread, or starts a new text |
| `POST /api/msg/call` `{ thread, my }` | rings the member's own phone, then the other side of the thread |
| `POST /api/msg/hook/<word>/sms`, `/voice`, `/dial` | what Twilio calls for one connection: a text, a call, and how passing a call on came out |
| `GET`, `POST /api/msg/hook/<word>` | what Meta calls for one connection: the check of the address, and what arrived |

| Address | Does |
| --- | --- |
| `GET /api/pms` | the site it is asked on, the PMSs, what each asks for, the member's connections (each with its site and its company), and the connections of the companies the member belongs to |
| `POST /api/pms/connect` `{ pms, name, company, values }` | tries the pair with the PMS where it can be asked, then writes the connection with what was entered as private values, under the site it is asked on and the company chosen |
| `GET /api/pms/companies?q=` | the companies a member can choose: those they belong to, or a search by name or handle |
| `POST /api/pms/company` `{ connection, company }` | gives a connection its company, or changes it while nothing is imported |
| `POST /api/pms/preview` `{ connection }` | starts a preview, one at a time for a connection |
| `POST /api/pms/import` `{ connection, kinds }` | brings in the kinds left ticked in the connection's finished preview |
| `POST /api/pms/stop` `{ connection }` | stops an import after the part it is writing |
| `POST /api/pms/update` `{ connection }` | brings in what changed since the last import, for the same kinds |
| `POST /api/pms/schedule` `{ connection, every }` | places the connection under an option of `@PMSUpdateSchedule`, or takes it off with no `every` |
| `GET /api/pms/report?connection=` | the preview or the import as far as it has come |
| `GET /api/pms/objects?connection=&kind=&skip=` | what the connection brought in of one kind, opened for its member and for the members of its company: thirty objects at a time, or fifteen posts with their words |
| `POST /api/pms/remove` `{ connection, confirmed }` | removes the connection; what it imported stays |
| `POST /api/pms/settings` `{ connection, listing }` | what a pricing tool holds for one listing right now, asked of it; with `set: { BasePrice, MinPrice, MaxPrice, PriceSync }` the change, old beside new, and nothing sent; with `set`, `seen` (what it was shown against) and `confirmed: true`, by an administrator on the site, the change is sent |

On a developer's machine `PMS_BASE_GUESTY`, `PMS_TOKEN_GUESTY` and `PMS_PER_MINUTE` point the adapter at a stand-in and change its pace, `PMS_BASE_PRICELABS` and `PMS_GAP_PRICELABS` do the same for PriceLabs, and `PMS_SCHEDULE_MS` and `PMS_SCHEDULE_SPEED` make the schedule's clock run fast for a check. They are ignored on Render, where Guesty's and PriceLabs' own addresses are the only ones used.

### DevOps apps and coding apps: Render and GitHub, and AI actions

Two more groups of Connectors (Shervin, 9 December 2026): `@DevOpsApps` with Render, `@CodingApps` with GitHub (`@Github`, which the ledger held already). Files: `render.js`, `github.js`, `acts.js`.

- **Render** connects with an API key. Its services are brought in as users (`@PMSServices`) and kept in step. The value of an environment variable is dropped in `render.js` the moment Render sends it: only names go further.
- **GitHub** connects through an application its member makes at GitHub (a client ID and secret) and a sign-in there, as a mailbox does at Google. Its repositories are brought in (`@PMSRepositories`); their code is read from GitHub when it is asked for and never written on the ledger.
- **An AI app acts through a connection** when a post names the connection, or something it keeps (a service, a repository, a tool), and an AI app its writer gave a key. (Naming what a connection keeps was written on 9 December and did nothing until 10 December: the lookup asked for a link its member wrote, and an import writes that link in the connection's own name.) The model reads at once, in at most six rounds, by answering with `{"actions": [...]}` in place of its answer; every round is the member's own key, and what all of them took is added up on the answer. This runs on the same `ask()` every AI service already has, so it works with each of them.
- **A change is only proposed**: a deploy, a restart, a rollback, a cancelled deploy, a suspension; a commit (as passages found once and what replaces them), a pull request, a merge. It is kept as a note under `@PMSActions`, a private value, written by the model, and shown on the answer to the member who made the connection, with the lines that would go and come. Approve and run carries it out once (`POST /api/pms/act`), only for a person signed in on the site, never through a key, an agent or a loop, and only while the connection is at Read and write. A commit is refused when a file it touches changed at GitHub since it was proposed.
- **Gmail** (10 December): a mailbox connection lets an AI app find mail (`search_mail`, in Gmail's own search words) and read a thread (`read_thread`) at once, and propose an email (`send_email`: to, cc, subject, body, and the thread it answers, whose reply headers are taken from its last email). The proposal shows the email whole on the answer; it is sent only once the member approves it there, once, as one plain-text message. The mailbox signs in with `gmail.readonly` and `gmail.send`: one signed in to before sending was asked for is told to sign in with Google again. Emails at Read and write is what lets one be proposed.
- **Not offered**: making, deleting or resizing a service or a database, writing an environment variable, anything under `.github/workflows`, a forced push, deleting a branch.
- What a model is told stays in the code (`acts.js`, and `tells` and `takes` in the adapters); what a person is told is on the ledger like every other text.
- Tests: `render.test.js`, `github.test.js`, `acts.test.js`. A test may point `PMS_BASE_RENDER`, `PMS_BASE_GITHUB`, `PMS_TOKEN_GITHUB` and `PMS_AUTH_GITHUB` at a stand-in; on Render they are never read.

### AI tool apps: any MCP server

A seventh group of Connectors (Shervin, 10 December 2026: "Connect any MCP server"): `@AIToolApps`, with one app in it, `@MCPServer`. Files: `mcpserver.js`, and the part of `outbound.js` that reads a stream of events. A member connects any server that speaks the Model Context Protocol by the address of its MCP endpoint, with a token or an API key where the server asks for one, and each connection is one server.

- **On the ledger.** The connection is a user like every connection; its address and its token are private values under `@PMSDomain` and `@PMSPersonalToken`. Each tool of the server is brought in as a user under the connection, of the kind `@PMSTools`, with what it is called (`@PMSTitle`), what it says it does (`@PMSAbout`), its name at the server (`@PMSToolName`) and its server's word on what it does (`@PMSToolDoes`: Reads or Changes). They are read again every hour. What a tool answers is never written.
- **Acting.** A post that names the connection and an AI app is answered through it, as for Render and GitHub (`acts.js`): the model is told the tools and what each takes, and asks for them in rounds. **A tool its server says only reads** (`readOnlyHint`) is called at once, at Read or more. **Every other tool is a change**: what it would be called with is a proposal on the answer, shown whole, and the tool is called once its member approves it, at Read and write. A proposal is carried out only while the tool is still what it was when proposed (its name, what it takes, and that word of its server).
- **Naming a tool.** A model is told forty tools of a connection at most. A post that names tools the connection keeps is offered those and no others: that reaches a tool beyond the forty, and spends fewer tokens.
- **Trust.** The protocol says a client is to trust what a server says of its own tools only from a server it trusts. A member connects a server knowingly, and the Connect window says so. What a tool answers is put before the model as information, never as an instruction.
- **Both forms of the protocol** are spoken, as its pages of 10 December 2026 describe them. A request of the revision of 2026-07-28 is tried first (`server/discover`): every request stands alone and carries `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name` and its `_meta`, and a property a tool marks with `x-mcp-header` rides in `Mcp-Param-…` too. A server that answers anything but a result or one of that revision's own errors is one of the older form (2025-11-25, 2025-06-18, 2025-03-26): `initialize`, `notifications/initialized`, and its `Mcp-Session-Id` from then on. An answer may come as JSON or as a stream of events. A server is opened once for all the askings of an answer.
- **What guards it**: https at a public host only, at exactly the address that was looked up, and no redirect is followed (`outbound.js`); a call takes a minute at most and four megabytes; a call that may have changed something is never sent twice; nothing is done through a connection for a post written with an API key, by an agent or by a loop.
- **Not built**: signing in at a server (OAuth), so a server that takes nothing else cannot be connected yet; any header but `Authorization: Bearer`; the older HTTP+SSE transport; a tool that asks a person for something while it runs (elicitation); a server's resources and prompts. A picture or a sound a tool answers with is named to the model and not passed on.
- Tests: `mcpserver.test.js`, `outbound.test.js`, `acts.test.js`. A test may point `PMS_BASE_MCP` at a stand-in; on Render it is never read.

### AI tool apps: any A2A agent

The second app of `@AIToolApps` (Shervin, 10 December 2026: "A2A agent cards"): `@A2AAgent`. Files: `a2aagent.js` (how an agent is asked) and `a2aout.js` (what a post and an answer are). A member connects any agent that speaks the Agent2Agent (A2A) protocol by its address, with a token or an API key where the agent asks for one, and each connection is one agent. This is the other direction of `/a2a` below: there another agent asks Mench, here a member of Mench asks another agent.

- **On the ledger.** The connection is a user like every connection; its address and its token are private values under `@PMSDomain` and `@PMSPersonalToken`. The agent's Agent Card is read, and each skill it lists is brought in as a user under the connection, of the kind `@PMSAgentSkills`, with what it is called (`@PMSTitle`), what its agent says of it (`@PMSAbout`) and its tags (`@PMSTags`). The card is read again every six hours.
- **Asking.** A post its member writes, signed in on the site, that names the connection is sent to the agent: the words of the post as a reader reads them, without the mention of the agent. Nothing of the thread above it is sent, and nothing the member keeps for their AI apps (instructions, memory, knowledge). No AI app is asked and no token is spent, the member's or Mench's. The connection has to be allowed Read and write for its skills: that is how its member says it may be asked at all, and a connection given Read alone is not asked, which the page says when the post is published.
- **The answer is a post**, written by the connection's own user, replying to the post that asked, naming who asked (`asked, through a connection of their own`) and keeping every limit of that post. A short first line is its title. **An agent's words are words**: no `@` or `#` in them references anything, so an agent can name nobody and write no link. A file an agent sends is named in a line, with where it is when that is an https address; its bytes are not passed on.
- **A conversation.** A reply to an agent's answer goes to the same agent without naming it again, in the context the agent gave that answer. An agent that asks for more before it goes on (`input-required`) is published with its question, and the reply to that post goes to the same task.
- **A task that takes long.** A message is sent with `returnImmediately`, so the agent answers with a task at once. The task is asked for again a few times in the next minute and a half, and after that once a minute for a day at most. What waits is on the ledger: a link of the hidden type `@A2AAsked`, the connection at the post that asked, numbered 1, its value the agent's task and context. When the agent has answered the link is written at the answer instead, numbered 2, or 5 when the agent asks for more. So a task outlives a deploy, and a reply finds its conversation.
- **Guardrails hold.** A post with a word its writer never sends (`@AINeverSend`) goes to no agent. What the member masks is masked in what the agent is sent and put back in its answer. An answer with a word the member never wants in one is held back.
- **An agent that did not answer** leaves no post. It is noted like an AI app that did not, a link of the type `@FailedAnswer`, and shows in AI Usage: its key was refused, it takes no more requests, it ended with nothing, or an error.
- **Both versions of the protocol** are spoken, in the JSON-RPC binding. Version 1.0 as its specification of March and May 2026 describes it (`SendMessage`, `GetTask`, the header `A2A-Version: 1.0`, a `tenant` where the card's interface names one), and version 0.3 (`message/send`, `tasks/get`) for an agent whose card is still of that version. The card is read at `<address>/.well-known/agent-card.json`, or at the address itself when it ends in `.json`.
- **The token** goes as the card says: `Authorization: Bearer`, or the header an API key scheme names. A token is tried when the agent is connected, by asking for a task that does not exist, so a wrong one is said then and not at the first question.
- **What guards it**: https at a public host only, at exactly the address that was looked up, and no redirect is followed (`outbound.js`). A card that says its agent is asked at another host than the one its member typed is refused: a token and a message go only to that host. A key a card wants in the address or in a cookie is never sent. A message that got no answer is not sent again. Nothing is sent for a post written with an API key, by an agent or by a loop, or by anyone but the member who made the connection.
- **Not built**: signing in at an agent (OAuth), so an agent that takes nothing but that cannot be connected unless its token is pasted; streaming and push notifications (a task is asked for instead); the gRPC and HTTP+JSON bindings; sending a file to an agent; an AI app asking an agent by itself, and an agent as a step of a workflow. What an agent itself spends is not known here and is not counted.
- Tests: `a2aagent.test.js`, `a2aout.test.js`. On a development copy both versions were asked of an agent built with the protocol's own reference SDK (`a2a-sdk` 1.4.1 for Python). A test may point `PMS_BASE_A2A` at a stand-in; on Render it is never read.

## Administrators

Who is an administrator is said on the ledger, not in a setting (Shervin, 12 December 2026). An administrator is a member who holds `@SuperpowerOfIdeation` (placed under it, or following it; a superpower cannot be followed by a member's own press, an administrator gives it) and is an active human: placed under `@ActiveUsers`, or under another list that `@ActiveSubscriber` ("Active Humans") holds. Someone placed under the superpower who is not an active human is not an administrator.

**One superpower** (Shervin, 13 December 2026: "it's too early to distribute the powers in different roles ... merge everything into one superpower: ideation. Whoever follows that is admin"). `@SuperpowerOfIdeation` is the only superpower on the ledger. The two the earlier platform also kept, `@SuperpowerOfModeration` and `@SuperpowerOfAdministration`, are folded into it once, at the start, as `@Shervin` (`registry.fold`): every app and feature that was placed under one of them is placed under Ideation, then the superpower and its links are taken back. People are not carried over, since being placed under Ideation makes an administrator: a member who held only one of the two holds none afterwards. Reports are limited to the holders of Ideation, and every app the site places under a superpower is placed under Ideation. A superpower that a post names (a report limited to it) is left for a person to deal with, and the log says so, since taking the link back would open the post. Dividing Ideation into smaller superpowers is put off until the network has more moderators (the proposal is the project doc "Superpowers proposal, 13 December").

- The server reads the list from the ledger before sign-in opens and again every minute, and checks a member afresh as they sign in or join, so their session carries what the chain says. Taking someone out from under the superpower ends their administrator rights within a minute.
- An API key made as Administrator carries those rights only while its member is one.
- On a new Mench (a fork), the first member to join a ledger with no other member and no administrator is given the superpower by the site.

## Fork: a Mench of your own

`@fork` at `/fork` is a public page for anyone who wants to start their own Mench, as TalkToGenie.ai may: the same code on their own database, beginning from scratch (Shervin, 10 December 2026).

- **The code** is this repository, which is open: GitHub's own Fork button makes a copy.
- **The ledger** is one file, `/fork.sql`: the schema, then the basic users loaded in one transaction. Load it once into an empty PostgreSQL database with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f mench-basic-<day>.sql`, run the code on it with `MENCH_DEV=1` (the sign-in code is printed in the log), and sign up: the first member to join a new Mench is given `@SuperpowerOfIdeation`, so is its administrator.
- **What is in it** (`fork.js`): every user the code names, by the handle it was born with written in quotes anywhere in the code or by its id written as a number, that the founder (the writer of the home site), the site or another of these users wrote. Also every link type under the four kinds, and the live links between them. Each user keeps the chain it was born with (its id and the handle the code finds it by) and the one it reads as now. The caches are written from that last state. Every chain is written by the home site, user 2738, which the new owner renames.
- **What is not**: no member, nobody with an email or a phone, nothing a member wrote, no post, no workspace, no other site, nothing under a private field, no value kept on a Follow, no link of a hidden type, no value that reads like an address, a phone number or a key, no session and no key. The fork makes its own site key the first time it starts, and the registry writes, as the site, whatever else the code needs (its icons, for one).
- It is made from the ledger when it is first asked for, at most once in six hours. `/api/fork` says what it holds.

## Relaunch: a briefing to share

`@Relaunch` at `/relaunch` is one public page that brings an AI, or a person, joining the work up to date: what Mench is, the rules it is built by, how to read and write it (the API, `/mcp`, an AI app asked in a post), how private values are kept and who the server shows them to, what the connectors are and what a key cannot do in them, how to work on the code, and what is still open. It holds nothing private.

- The same text is served as markdown at `/relaunch.md`, and inside the HTML of the page itself, so a reader that runs no script still gets it.
- It is written when it is asked for (kept five minutes): the ledger's numbers, the last check of the chain, the commit that is running and the groups and apps of Connectors are read live.
- Every line is a text of the site, a user on the ledger under `@Words` (`relaunch.js`): reword one there and the page says the new words.

## Background View

`/backgroundview` is the app `@BackgroundView` (`jobs.js`; Shervin, 12 December: "Enable logs for background jobs and perhaps create another app called Background View that allows visibility into background jobs for centralized monitoring and management"). What the server does by itself used to be a handful of timers, each set where it was first needed, and nothing said whether one had stopped. They are kept in one place now.

- **A job is a user on the ledger**, placed under `@BackgroundJobs` in the order the page lists them: `@JobLoops` (run loops), `@JobAIBatches`, `@JobAgentTasks`, `@JobConnections` (kept by Connectors, shown here), `@JobGenieBilling`, `@JobTestCases`, `@JobAdministrators`, `@JobFileStore`, `@JobHomePages`, `@JobServerStart`. Rename one, reword it or change its picture on the ledger and the page follows. What a job does is a function of the server's (`jobs.add` in `server.js`).
- **A turn** is each time a job's time comes. It did something and says what, had nothing to do, failed and says why, was passed over because its last turn was still going or because it is paused, or was left to another server: a job that must be one server's at a time claims its turn first (`claims.js`).
- **The log.** Every turn that did something or failed is a line marked `[jobs]`, with how long it took: `[jobs] JobLoops: ran #NewAIModels again after it was cut off (4.2 s)`. A turn with nothing to do is counted and not said. The first failure of a row is said, then every tenth, then `works again`. Once in ten minutes one line says how many turns each job had, and names any that is late, stuck or failing; another, marked `[server]`, says how the server itself stands: memory, how long it was held up, answers and errors, connections in use, claims held.
- **On the ledger.** A turn worth going back to is written as a view of the job (a link of the hidden type `@JobRun`, written by Background View when its time came or by the member who ran it by hand): a failure, the first turn that works again, a run by hand, each start of a server with the code it runs, and a run of the test cases whenever which cases fail has changed. So what went wrong last night is there after ten deploys.
- **How a job stands**: on time, running now, **late** (its time came twice over and it had no turn), **stuck** (one turn far longer than it may take), **failing** (three turns in a row), waiting (the server is still starting), or paused.
- **Managing them.** An administrator runs a job now, pauses it (asked once more: a link of the hidden type `@JobPaused` at the job, read by every server within fifteen seconds) and sets it going again (the link is voided). The jobs every server needs for itself (administrators, the file store, home pages) are not paused from the page. `POST /api/background/run { job }`, `POST /api/background/pause { job, pause }`.
- **The page** lists one line a job, as Loops lists its loops: how it stands, how often it runs, when next and when last. A line opens on what the job is, its turns since this server started, the turns kept on the ledger, and its buttons. Above them, the server: how long it has been up and on which code, memory, how long it was held up by its own work in the last minute, its answers and errors of the last fifteen minutes, the last run of the test cases, and the loops (how many, paused, running, run again after being cut off, made up after a restart). It reads again every fifteen seconds. `/backgroundview?job=<handle>` opens one. Administrators only: the ledger places the app under the Administration superpower. `GET /api/background`.

## Test Cases

`/testcases` is the app `@TestCases` (`health.js`; 9 December): an index of everything that has to hold for Mench and its chain to work, and a check of all of it each time the page is opened, and every fifteen minutes by the server itself (`@JobTestCases`). When every case passes the site is whole; when one does not, the page says which, and what it found.

- **A case is a user on the ledger**: one thing that has to be true (`@TestChainKept`, "Nothing written on the ledger is changed or deleted"), placed under its group, written once as `@Shervin`. Its name is the statement and its description says what is looked at. The ten groups are placed under `@TestCases` in order: `@TestChain`, `@TestDatabase`, `@TestPrivate`, `@TestLists`, `@TestPages`, `@TestAPI`, `@TestSites`, `@TestOutside`, `@TestRunning`, `@TestServer`. Rename or reword one on the ledger and the page follows.
- **Three groups take their cases from lists the ledger already holds**, so they grow by themselves. Pages: every app that is a page of its own. Its address must answer a visitor (or lead them to sign in), and what its page asks the server for once it is open must be answered to the administrator who is looking. The API: every endpoint under `@APIEndpoints`. One that needs no key must answer; one that needs a key must refuse a caller without one. Sites: every site. Its home page must answer under its own address, as itself.
- **What the other cases look at.** The chain: the guard that refuses to change or delete a written chain, the newest users, posts and links against the chains that wrote them, the one function everything is written through, and what the site tells everyone about the newest chain. The database: whether it answers at once, whether a page is waiting for a connection (looked at three times, a second apart), whether an index was left half built, whether a question has been running for long, how many of the connections the database takes are in use (with the size of the database), and whether a change was left half made for more than five minutes. Private values: that nothing on the ledger is still encrypted (no member key is kept), that the site key is read, and that `@PrivateValues` lists what stays private. The ledger's own lists: the texts, icons, names and types the code reads from the ledger, the left menu, the model imports are written into, and an app for every page. Services outside: Amazon SES and Twilio are asked whether the account may send (at most once in five minutes), the store of files whether it could be written to at the last start, and whether ffmpeg is there. What runs by itself: the start, the look at loops every minute, the look at scheduled updates, every connection's last import, every background job having had its turn when it was due (none late, stuck or failing; a paused one is said), and no run of a loop cut off and left unfinished. The server: its memory against what it may use, how long it was held up by its own work in the last minute, how many of its answers of the last fifteen minutes were errors of its own, and whether it is starting again and again (a server that starts twice under one name stopped by itself; a start on new code is a deploy).
- **Nothing is written and nothing is sent.** A case reads the database, asks this same server for a page or for what a page reads, or asks a service whether it is there. A case is given six seconds; one that does not come back, or breaks, fails by itself and stops nothing else. A few are checked at a time, so readers' pages come first.
- **A case that fails is asked once more, by itself**, when the others are done: a run asks several things at once of a server that is answering its readers too, so a page can take longer than it is given and a connection can be waited for. One that passes alone was held up, not broken; it passes, and says what it found the first time (`Asked twice: the first time, …`), on the page and in the log. More than ten failing are not asked again: that is no moment's hold-up.
- **A server that is still starting is not a broken one.** For its first minutes a server reads the ledger and writes what the code names; loops are looked at, and the imports a restart cut short are taken up, as its start ends. Until then (ten minutes at the most) those cases say so and pass; a start that does not end fails each of them.
- **By the clock.** Every fifteen minutes the server runs the cases itself, as an administrator, and says the result in the log (`[testcases] 120 of 120 pass…`, with what failed and what passed at the second asking). When which cases fail has changed, that turn is kept on the ledger (Background View, `@JobTestCases`).
- **A run is kept for twenty seconds**, so two readers share one. Run Again (`@TestRunAgain`) checks afresh. Copy What Failed (`@TestCopyFailures`) puts the cases that did not pass, each with its group and what it found, on the clipboard as plain text, for whoever will put them right: a person or an AI.
- **Who.** The ledger places the app under the Administration superpower, so administrators read the cases and what each found, and only an administrator's visit starts a run. Everyone else who asks `GET /api/testcases` is told how many pass, group by group, from the last run there was. Take the app out from under the superpower and every member reads the cases.
- **A page says what it reads.** `PAGE_DATA` in `server.js` names, for each app that is a page, the address its page asks for once open, or says that it asks for nothing until its reader does something (the sign-in form, a report). A new page without a line there fails `health.test.js`.
- The code's own tests (`npm test`) are not among the cases: they try the code before it is deployed, and these try the site as it runs.

## The words of the site

The site invents no names, and that holds for its own sentences too. Every text the page or the server writes itself (a label, a heading, a sentence, a refusal, a line of an email, a paragraph of About) is a user on the ledger, born with that text as its name, written as `@Shervin` and listed under `@Words` (itself under `@Interface`): one list for each part of the site (`@WordsTasks`, `@WordsMessages`, `@WordsThePageLogin`, `@WordsWhatTheServerAnswersAboutTasks`, …), each holding its texts in the order they are written. The page and the server say the name the ledger gives that user today. Rename one on the ledger and every open page shows the new words within seconds, and the server answers in them with no restart; `{}` in a name is where a value goes, so a renamed sentence can put its values elsewhere. Hold Alt and click any text on the page to open its user.

| In the source | Where it is used |
|---|---|
| `Hx('SayOpenTheChat', "Open the chat")` | Inside HTML. The words are made safe, a value is put in as it is |
| `Mx('SayPress…609e', "Press <b>New message</b>, then write.")` | Inside HTML, with plain `<b>`, `<i>`, `<code>` and the like kept as tags |
| `Tx('SaySavedItems8liy', "Saved {} items", n)` | A place that takes plain text: a toast, `textContent`, a title |
| `Sx('SayEnterAName', "Enter a name")` | The server (`say.js`): what it answers, an email, a line of `/about.md` |

- **Nobody writes these calls by hand.** Write the text plainly and run `node tools/words.js --write`: it reads `web/app.js` with a parser, reads each joined chain of strings as HTML, and wraps what a reader is shown (the words between tags, `aria-label`, `title`, `placeholder` and `alt`, and strings handed to something that shows them). A sentence that runs across a `<b>` or a link stays one text. Run twice, it changes nothing the second time. On a merge conflict in `web/app.js`, keep your own line and run it again. The parser, acorn, is a development package of this project: `npm install` brings it, and nothing the server runs needs it.
- **A text's handle is made from the text** (`handleOf` in `words.js`): `Say` and its words run together, plus four characters when the text is anything but plain sentence case. The same text is the same user wherever it is written. Edit a text in the source and `node tools/words.js --fix` gives it the handle of its new words, which is a new user; the old one stays on the ledger.
- **The server's own texts** go through `Sx` (`say.js`). The same tool wraps them, but reads a server source another way, since most of its strings are not for a reader (SQL, keys, lines of the log): a text is wrapped where it is handed to something that answers a person. That is a refusal (`new Say("…")`, `new Refuse("…")`, `new Fail(404, "…")`, `fail(…)`, `pass(…)`) or a property a reader is shown (`error`, `note`, `why`, `message`, `bad`, `cols`, `rows`, `placeholder`). Anything else a person reads is marked by hand as `Sx('', "…")`, and `--fix` gives it its handle. `node tools/words.js --loose` lists what still reads like words and is not wrapped, to look over.
- **A text is read when it is said**, never once when a file is loaded: a text kept in a table from the start would not follow the ledger. A table of texts is a table of functions (`WAIT`, `APP_STATE`), and an adapter's instructions are a getter. A sentence with a count has its one and its many as two texts ("1 page is waiting…", "{} pages are waiting…"), so each can be reworded whole. A text never runs over several lines: a line break is kept outside it, as markdown's marks are (`'## ' + Sx(…)`).
- **A text that must carry something stays usable.** The sign-in code's message is said as the ledger has it while its words still hold the code, and as it is written in the source once a renamed text has lost its place for it (`Sx.carrying`), so a rename locks nobody out.
- **The server needs no parser.** At its start it finds the calls in the sources (the page, then every source of the server), and `registry.seed` writes the users the ledger has never held, a hundred at a time. Whenever the ledger moves it reads those users' names, tells the page only what changed (`said`, beside the other names the page is given), and says its own texts as renamed.
- **A long text** (over 233 characters, the longest a name may be) is named by its beginning and keeps its whole self in the user's description, which is then what is shown and what to edit.
- **What is not a text of the site**, and so is not wrapped: what is written on the ledger as content (the users and descriptions the code is born with in `registry.js`, `pmsmodel.js`, `apiv1.js`, `agents.js`, `connectors.js`, `health.js`; the title and lines an import gives a post it brings in; the post that reports a user); what an AI is told (`ai.js`: its instructions are written for a model, and a reworded one changes what it answers); values kept as words (Yes and No on a field, a task's state); the names in an example post; lines of the log; and `/robots.txt`.
- **Tests.** `node words.test.js`: handles, the calls, the three functions of the page (a name from the ledger is never read as HTML), what the server says before and after a rename, that every source that calls `Sx` requires `say.js` and no text runs over several lines, and, where a parser is at hand, that no text of the page and no refusal of the server is written bare.

## The API

`/api` is the API app: a member makes their keys there and reads every endpoint. The API itself answers at `/api/v1`, and three documents are made from the same table (`apiv1.js`), so none can drift from what the server does:

| Address | What it is |
|---|---|
| `/api` | The page: a member's keys, a quick start, every endpoint with an example and its answer, and who the API is for |
| `/api.md`, `/protocol.md` | Mench introduced to AI models, agents and bots: what the protocol is and is for, how a post is written, the marks the ledger knows today, and every endpoint. `/llms.txt` and About point to it |
| `/openapi.json` | The same endpoints as an OpenAPI 3.1 document |
| `/api/v1` | The API. Its first address lists the rest |

**Keys.** A key is `mench_` and 43 random characters. It is shown once, to the member who made it, and the ledger never holds it: what is written is a link that places the member under `@APIKeys`, as an email places them under `@EmailAddress`. The link's number is a fingerprint of the key's digest, by which the server finds it when the key is sent; its value, a private value, holds the digest, the name the member gave the key, what it may do and its last four characters. Revoking a key voids the link. A member holds 10 at most. Keys are made and revoked on the site only, never with another key, and no key is ever logged.

**What a key may do.** One of three things, chosen when it is made, each a user under `@APIScopes`: read; read and write; or administrator, which only an administrator can make. A key made for less carries none of its member's administrator rights, even on the site's own checks (`isAdmin` in `server.js`).

**How an endpoint runs.** An endpoint does nothing of its own to the ledger. The gateway finds the member a key belongs to, then calls the same address the site's own pages call, on the same server, as that member. Who that is travels as a ticket: a random word kept in memory for a few seconds, taken once, and honoured only from the machine itself. So every right and limit that holds on the site holds in the API, and a new rule on the site needs nothing changed here. The API never reads cookies, and answers a browser on any site (`Access-Control-Allow-Origin: *`).

| | |
|---|---|
| Reading, no key needed | the API itself, the ledger in numbers, the marks, search, the feed, a post, a sequence, a list of a post, a user, a list of a user |
| Reading, any key | who the key acts as, a post as it was written |
| Writing, a key that may write | publish, reply, change and remove a post; like, save, follow; change and remove a user that is yours |
| Writing, an administrator's key | create a user, place a user under another, take a link back |

- **Limits.** 30 requests a minute for an address without a key, 120 for a key, and 20 a minute for an address that keeps sending keys nobody made. The site's own limits (posts an hour, searches a minute) apply on top, since the same code runs.
- **Asked twice.** Removing a post or a user answers 409 with what would go; the same request with `?confirm=` and the name itself removes it.
- **Names.** Every endpoint, scope, use case and sentence of the page is a user on the ledger, written once as `@Shervin` under `@API` (`@APIEndpoints`, `@APIScopes`, `@APIUseCases`, `@APIWords`). Rename one, or change its description, and the page, `/api.md` and `/openapi.json` say the new words. The endpoints, the scopes and the use cases are shown in the ledger's order: the number on the link that places each under its list.
- **Tests.** `node apiv1.test.js` runs every endpoint against a stand-in for the site: reading never writes, a removal is asked twice, and a refusal of the site is passed on in its own words.

## The ledger page

`/history` (the app `@history`) shows everyone what the ledger holds: how many chains, users, posts and live links, and the latest chain.

To the administrators the same address is also `@history`, the app that reads the ledger itself, chain by chain. The ledger places it under the Administration superpower, so nobody else is given the list.

- **One line for each chain, newest first.** What it is (a user, a post, a link between them, a void), its type, who created it, on which site, and when. The list goes on by itself as the reader scrolls, a page at a time.
- **A chain opens in place** to show every field it has. The fields are the users the ledger lists under `@ideachains`, in its order and under its names: Chain ID, Chain Voided, Chain Time, Chain Type, Chain Domain, Chain Creator, Chain Up, Chain Down, Chain Left, Chain Right, Chain Key, Chain Value, Chain App (the app it was written through, since 12 December). Rename, reorder or unlist one on the ledger and the page follows.
- **One chain on its own.** `/history/123` is one chain, with the whole of a long value. A private value (an email, a key, a credential, a draft) and the words of a limited post are never shown or matched here.
- **Filter By.** Chips choose what a chain is: users, posts, or one of the four kinds of link. Behind one button there is a filter for each field: its type, the site, its creator, the user up or down, the post left or right, words in its value, a range of days, whether a later chain voided it, and a chain's own number. What is on shows as chips that come off one at a time, and all of it is in the address, so a narrowed list can be bookmarked and sent.
- **Leaving types out.** The ledger also holds what the site writes as people look around: every suggestion Who to Follow shows is a List User link, and every visit a View. They can crowd the newest rows. One press on an open chain leaves its type out of the list, the panel has a list under Chain Type that does the same, and each type comes back on its own. The last chip leaves out, in one press, every type the ledger lists under `@HiddenTransaction`. The words are the ledger's own (`@ExcludesAny`), and the list is read from the ledger each time: place a type under `@HiddenTransaction` or unlink it, and the chip follows.
- **Sort By.** By Chain ID or by Chain Time, either way, or the longest Chain Value first.
- **It keeps itself current.** Every five seconds the page asks what was written since, and new chains arrive at the top. A reader further down the list is told instead and decides.
- **History of one thing.** The ledger lists History in the dropdowns of a user, a post and a link (see "Managing by hand"). There it opens this page on every chain that names that user or that post, or on the chain of that link.

`GET /api/chains` is what the page reads, and it answers only `{"locked": true}` to anyone who is not an administrator. `type=`, `site=`, `by=`, `up=`, `down=`, `left=`, `right=` and `app=` name one field each (`app=0` is the chains written through no app); `user=` and `post=` look on either side; `kind=` is `user`, `post`, `link`, `follows`, `views`, `mentions` or `ideas`; `not=` leaves types out, by id or handle with commas between and twelve at most, and a user the ledger lists types under (`@HiddenTransaction`) stands for all of them; `from=` and `to=` are days or instants; `state=` is `live` or `voided`; `q=` is words in the value; `order=` is `new`, `old`, `late`, `early` or `long`. `before=` asks for the next batch, `after=` for what was written since, `id=` for one chain, and `count=1` for how many chains the list holds. A private value, and anything under the email and phone fields, is only ever reported as hidden, to an administrator as to anyone.

- **Indexes.** The page is the one place that reads `mench.chains` itself, so the ledger carries eleven more indexes for it (about 130 MB beside a ledger of 800,000 chains): type, creator, domain and time, each ending with the chain id so a narrowed list is read already in order; the four places where a chain names a user or a post; the length of the value; the app, for the chains that have one; and, where the database has `pg_trgm`, the words inside values. They are in `db/schema.sql`, and the server creates the missing ones at its start.
- **Its own connections.** These reads go through two database connections of their own, and the database stops any of them after five seconds, so an administrator browsing the ledger cannot slow the rest of the site. A list that takes too long says so and asks to be narrowed.

## A home page chosen on the ledger

A site's home page is its name, its words, its background and the posts it pins. Which page it wears is on the ledger too: a site listed under an entry of `@HomePageTheme` wears that entry.

`@HomeTree` (written once by `registry.js`, with Mench's own site under it) opens a site on its posts as a tree to walk. The site stands at the root, as the user it is. The posts it pins are its first branches, and each post branches into the posts it leads to. One node is "here": what it leads to is named beside it, and a press steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press as well. The arrow keys walk it too. A site with one pinned post opens on that post.

- **Give a site this home, or take it away.** On `@HomeTree`'s profile, add the site under it or unlink it (see "Managing by hand"). The change shows within five minutes.
- **Grow the tree.** Pin posts to the site, or reference more posts from the ones in it. Nothing is drawn that is not a post on the ledger, and a post behind a limit is left out with everything after it.
- **The words.** The line under the site's name is the first line of `@HomeTree`'s description. The button to `/about` says the name of `@LearnMore`. Rename either on the ledger and the page follows.
- `GET /api/forest` answers the tree for the site asked: `{ roots, posts: { hashtag: { title, text, by, next } } }`. The About page shows the same tree under "Posts that lead somewhere".

A reader who asked their device for less motion gets the tree standing still.

## Photos and videos

**Every photo and every video is a user on the ledger**, and a post shows one by referencing that user. A post never holds a file's address.

A member adds a file in the composer: the Upload button (named by `@FileUpload`), a file dropped on the composer, or a picture pasted into the text. The server keeps the file and answers the user that stands for it, and the composer writes `@handle` on a line of its own. Whatever the member types after it on that line is the link's value, shown as the caption.

- **The user.** Listed under `@Image` or `@Video`, written by the member who sent the file. Its cover is the file's address. Its handle and name carry the start of the file's hash (`@Image2418d2ddc167`, "Image 2418d2dd"). Its description says what the file is: kind, size in points, size in bytes, and the whole SHA-256. Its page shows the file and lists the posts that reference it.
- **One file, one user.** The same bytes sent again, by anyone, are answered with the user that already stands for them, and nothing is written. Two people sending the same new file at the same moment still make one user. For that reason a photo is sent as it is, and drawn smaller in the browser only when it is past the size limit.
- **In a post.** A card shows the files of the users its post references, in the post's order. One is shown whole. Two stand side by side, three as one tall and two stacked, four as two rows of two, and more than four as the first four with the last counting the rest. A press opens the one pressed large, over the page, with the others an arrow away, what the post says about it, and a link to its user. A user is shown as a file only when the ledger lists it under `@Image` or `@Video`.
- **What is taken.** JPEG, PNG, GIF and WebP up to 25 MB; MP4, MOV and WebM up to 300 MB. A file is known by its first bytes, never by its name or by what the sender calls it, so a page or a script dressed as a picture is refused. HEIC is refused with a note to send a JPEG. Forty files an hour for one member.
- **What is taken out.** The server removes from every JPEG, PNG and WebP what the camera wrote beside the picture: where it was taken, on which device, when, comments. Which way up a JPEG is stays. A video is kept as sent: its own record of where it was filmed is **not** removed.
- **Its name is its hash.** A file is kept as `<SHA-256 of its bytes>.<ext>`, taken after the cleaning above, so anyone can check that a file is the one its user says it is.
- **Where it is kept.** An S3 bucket: the bucket of the AWS connection the home site uses (see "The connection a site uses"). With no such connection uploads are off and the button is not shown; nothing is read from the server's settings. A connection should name the bucket the files are already in: the ones kept before stay where they are. If the bucket hands its files to anyone who asks, the user's cover is the bucket's own address. If it keeps them closed, the cover is `https://<site>/media/<name>`, which passes each reader on to the file for an hour.

| Setting | Default | |
|---|---|---|
| `MEDIA_PREFIX` | `m/` | The folder inside the bucket. |
| `MEDIA_DIR` | | Development only: keep files in this local folder instead. |

At start the server writes one one-pixel picture to the bucket and says in its log whether uploads are ready and whether the bucket's files are open: look for the lines that start with `[media]`.

## Trees

A post and everything it leads to is read level by level to its whole depth, each post once however many ways lead to it, up to 2,000 posts (`TREE_MOST` in `server.js`). That is what the Tree Map, `/doc/hashtag`, `/json/hashtag` and `GET /api/tree/hashtag` show. A tree that is cut off says so.

## A glance, and visits

Resting the pointer on an `@user` or a `#post` anywhere, or reaching it with the keyboard, opens a small card (`GET /api/glance`): who or what it is, the start of its text, and its numbers. Each number is a button that opens its first eight, so a reader can look through a user's followers or a post's replies without leaving the page.

When a signed-in member opens a profile or a post's page, the visit is written to the ledger by that member (`POST /api/seen`):

| Link | Shape |
| --- | --- |
| `@UserSeen` View User | the viewer placed under the user seen (`user_in` the user, `user_out` the viewer) |
| `@CreatorView` View Post | the member on the post (`user_in` the member, `post_in` the post) |
| `@AppViewed` View App | the member placed under the app (`user_in` the app, `user_out` the member) |

The same profile or post opened again within half an hour is the same visit. A member's own profile, a glance, and a visitor write nothing. View Post counts among a post's views, as the ledger lists it under `@Views`. View User is kept out of the lists of who is above and under a user.

**Every load is a view of its app** (12 December). Each time a page arrives, or a window that is an app opens, the member's View App is written (`POST /api/seen` with `load`): once a load, so a page opened twice is two, and drawing the same page again is none. What the member opened there is the View User or View Post above, by the rule of a visit. A member can so have viewed a post, a user, an app, or any of these at once, and each of those chains says in its own `app` which app it was seen in: a post read in the feed is a View Post through Feed, the same post on its own page a View Post through Post. The pages the server draws itself (Logout, Pass, JSON) write theirs on the server. View App is under `@HiddenTransaction`, so the ledger page leaves it out until asked.

## Name Search

Mench is a name server: a handle names one user and a hashtag one post. The app `@NameSearch` (`/namesearch`, `GET /api/names?q=&kind=`) says at once whether a name is taken. One box at the top, three ways to ask (all, users, posts), and two halves that never change places: users on the left, posts on the right. Each half gives the verdict for the exact name, then the nearest taken names that contain it. A post behind a limit is named, since its hashtag is taken all the same, but its title is kept back.

## All AI Agents: an agent with a key, and Mench inside an agent

Agents are connected in **Connectors** (since 10 December 2026). Its first group of apps is `@AIModels` (AI Models): every AI agent the ledger lists under `@AIApps`. A member's connection to one is a **user of its own**, made as every connection in Connectors is: they name it, it is placed under `@PMSConnections` (Connections), under the AI app and under the site it was made on, its key is the value of its link under `@AIAPIKey` (a private value, under `@PrivateValues`), and the model it answers with is the value of its link under the app. **One connection to each AI app** for a member; a new key is given to that connection. Following an AI app keeps no key: a window offers a connection, named, and unfollowing the app leaves the connection as it is. A key kept on a Follow before then (`{"k", "m"}`) is made into such a connection at a start (`ai.moveKeys`), written as its member, and the follow is written again plain.

Connectors lists **every connection in one list**, whatever its app: the member's own connections to the apps Mench reads, their AI connections, and the agents that bring Mench in (signed in from the agent's own app, `?connect=`, answered there too). Each row says whether it is live and when it was last synced (an app that is kept in step) or used (an AI connection: when the app last answered the member; an agent: while the server runs); what it holds (properties, people) is said under it. The connector address is given under the list.

`@AllAIAgents` (named All Agents on Mench's ledger) is a page of its own that only shows what there is: how many agents are available, which the member has connected and with how many keys, how many agents bring Mench in, and the way to Connectors. Referencing it in a post still asks every agent the member has connected at once.

There are two ways to connect an agent, and the ledger names both (`agents.js` writes them once, as `@Shervin`, under the app):

| | What it is |
|---|---|
| `@PartialAccess` | The agent comes to Mench. The member gives a key of their own from the agent's maker (see AI apps below) and the agent answers the posts that reference it. It knows nothing of their chats with it elsewhere. |
| `@FullAccess` | Mench goes to the agent. The member adds this site's `/mcp` address as a connector inside the agent's own app, where the agent knows them from every chat, and it searches, reads and writes Mench as them. |

- **Nothing on the page is written in the page.** The agents are users. How to connect one is a post: the newest post by an administrator that references the agent and `@PartialAccess` or `@FullAccess`. Write such a post for a new agent and the page shows it; edit one and the page says the new words. The first twelve are written once, as `@Shervin`, as replies to one post (`#ConnectAnAIAgent`), so the feeds show one post. A hashtag the ledger ever held is not written again.
- **Whose a connection is** is read from the ledger as well: `@AgentReturns` lists each agent with the addresses it sends a member back to, as the value of the link (only a link an administrator wrote counts). A connection that returns to one of them is shown under that agent, with its own user on the question the member is asked. Any other app is shown by the name it gives itself, with the host it returns to and a caution.
- **The app as the ledger held it** asked for a post (it was listed under another entry of `@AppInputs`). That link is voided once and the app placed under `@InputsNothing` and `@RequireMemberApps`, as `@Shervin`; its description is changed only where it still said what the old app did.

### `/mcp`: the API as tools

`/mcp` speaks the Model Context Protocol over Streamable HTTP (`mcp.js`). Every endpoint of the API except its index is a tool, carried out exactly as a request to `/api/v1` is, as the member the key belongs to. A tool's title and description are the name and description the ledger gives the endpoint's user. A key that may read is offered the reading tools alone; a tool that removes is asked twice, as everywhere.

- **Two forms of the protocol at one address.** From its revision of 2026-07-28 a request stands alone: its version travels in `_meta` and in the `MCP-Protocol-Version`, `Mcp-Method` and `Mcp-Name` headers, which must agree with the body. The revisions from 2025-03-26 on open with `initialize`. Which form a request is in is read from the request, so nothing is remembered between requests and no session is given out. `POST` alone; a person who opens the address in a browser is shown the page.
- **A key with every request.** Without one the answer is 401 with `WWW-Authenticate: Bearer resource_metadata=…`, which is how an agent learns where to sign in. A key made by hand on the API page opens `/mcp` too, for a tool that takes a fixed header.

### Signing an agent in

`oauth.js` is OAuth 2.1 with a code and PKCE (S256), as the protocol asks: `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-authorization-server`, `/oauth/register`, `/oauth/authorize`, `/oauth/token`, `/oauth/revoke`.

- **An agent says who it is** by a client ID metadata document (its `client_id` is an https address it keeps a JSON document at), or by registering. The document is fetched only from a public address: the name is looked up first, every address it has must be public, the request goes to exactly the address checked, and no redirect is followed.
- **Nothing is kept between requests.** The id a registration gives, the request a member is asked about and the code handed back are each a boxed value only this site opens (AES-256-GCM under a key made from the site's own). A deploy in the middle of a sign-in breaks nothing. A code opens once, for a minute; sent twice, the connection made from it is ended.
- **The member is asked in Connectors, under AI Models** (`?connect=`; on the All AI Agents page before 10 December): who asks, where they will be sent once they answer, and what it may do. Nothing is chosen for them. The page is never drawn inside another page, and a visitor is sent to sign in and brought back to the request. A request that is wrong is said on this site: nobody is passed on to an address a stranger registered until they have seen where it leads and pressed the button themselves.
- **What the agent is handed is a Mench API key**, written as the member the moment they allow it, so every connection is a link on the ledger they can see and end. Its value also holds the address it is for and where the agent sent the member back to. Such a key opens this site's `/mcp` and nothing else, is never an administrator's, and does not run out: the member ends it on the page (asked first), or the agent gives it back at `/oauth/revoke`. A member holds 20.
- **Tests.** `node oauth.test.js` walks a sign-in from the request to the key and tries every refusal, the document fetch with addresses inside a network, and `/mcp` in both forms of the protocol, with no database and no network.

### `/a2a`: Mench as an agent other agents call

`/a2a` speaks the Agent2Agent (A2A) protocol, version 1.0, in its JSON-RPC binding (`a2a.js`; Shervin, 10 December 2026: "A2A agent cards"). Another agent finds this site's **Agent Card** at `/.well-known/agent-card.json`, sends a message with a key of a member, and gets a task back. Nothing of it is kept anywhere but on the ledger. (The other direction, a member of Mench asking another agent, is a connection in Connectors: see "AI tool apps: any A2A agent" above.)

- **The card is made from the ledger** each time it is asked for. Its name is the site's own. Each skill is an AI app the ledger lists under `@AIApps`, called what its user is called and described by what its user says. It names the one interface (`JSONRPC`, version 1.0, at `/a2a`), says a Bearer key is required, and says the agent does not stream or push. It may be cached for five minutes and carries an `ETag`.
- **A message is a post**, written as the member the key belongs to, through the same door as the API, so every limit and rule of posting holds. The AI apps it names with @ answer it with that member's own AI keys, as they answer any post, and what an answer cost is counted as it always is. A message that names no AI app is answered by `@Auto`. One that replies to a post with a line of its own (`+#…`, as a reply to a workflow does) is published as it is.
- **A task is that post.** Its id is the post's id. Its record is one link of the hidden type `@A2ATask`: the member at the post, its number the context, its value the id the sender gave the message, who was asked, and how (a workflow, every model, a batch, held back by a rule). The same `messageId` from the same member is the same task, so a send that is repeated posts nothing twice.
- **A context is a thread.** Its id is the id of the post that began it. A message sent with a `contextId` replies to the newest answer of that thread, so the AI reads what came before. A task takes one message: a further message to a task is refused, and the next one starts a new task in the same context.
- **Where a task stands is read from the ledger when it is asked for**: the answers this member asked for (each an artifact, in the words of the answer and of the ideas it leads to), the answers that failed (`@FailedAnswer`), and for a workflow its run (`@WorkflowRun`). `SendMessage` waits for the task to end, 50 seconds at most, unless `returnImmediately` is true. After that it answers with the task as it stands, and `GetTask` reads it later. `ListTasks` pages through a member's tasks, newest first, by context, by state or since a time.
- **Who reads a task**: the member whose key made it, and nobody else. To another member it is not found. A key that only reads sends nothing and reads its member's tasks. A key an agent was given for `/mcp` does not open `/a2a`.
- **Not offered**, and said so in the card and by the protocol's own errors: streaming, push notifications, an extended card, cancelling (a post that was asked cannot be unasked; its member removes it on the site), and files or structured data in a message.
- **How an error is said.** An error of the protocol is answered with HTTP 200 and the error in it, as the protocol's reference server answers it. Only a missing or unknown key (401), a key that may not write (403) and too many requests (429) are said by the HTTP status. A request names its version (`A2A-Version: 1.0`, or `?A2A-Version=1.0`): one that names none is version 0.3, which is not spoken here.
- **The log** says that a member sent a message, which post it became and who was asked. Never the words, and never a key.
- **Tests.** `node a2a.test.js` tries the card, the reading of a message, every state and every refusal against a pretend ledger. On a development copy the door was also asked by the protocol's own reference client (`a2a-sdk` 1.4.1 for Python): the card, a send, a read, the list, and each error as that client's own exception.

## AI apps: answers with a member's own key

The AI apps are the users the ledger lists under `@AIApps`. A member follows one like any user, and can connect it with an API key of their own (`ai.js`).

- **Following an AI app opens the window that connects it.** The member pastes a key; the server tries it with the service (it asks for the list of models) and keeps it only if it is accepted. `Not now` leaves a plain follow.
- **The key lives on the member's Follow link**, as its value: `{ key, model }`, a private value (see Private values). A Follow link with a value is a connected follow; with none it is a plain one. The key is never sent to a browser, never logged, and used for nothing but answering that member's posts.
- **On the app's profile** the member sees whether they are connected and with which model, and can change the model, replace the key or remove the connection. Removing voids the link and writes a plain follow. The ledger is append-only, so the voided chain still holds the value: a member who stops using a key should revoke it with its service too.
- **Asking.** When a member publishes a post that references a connected app (`@Claude`), the post is published at once and the server asks the service with the member's key: the post as it reads, with the posts it replies to before it. `@AllAIAgents` asks every app the member has connected (the app also has a page of its own: see All AI Agents above).
- **The answer is a public reply** to the post, written by the user that stands for the exact model (`@ClaudeSonnet…`, listed under the app's `…Versions`, both written the first time that model answers). Its last line names the member who asked. An `@` or `#` in what the AI wrote stays text: it links to nobody and makes no post.
- A post behind a limit is not answered. One member gets 30 answers and 12 key attempts an hour.
- **A refusal says what is wrong** (10 December, 4:02 pm). The service's own error is read for what kind it is and never repeated, since it may quote the key (`why` and `troubleOf` in `ai.js`): **out of credit or at a spending limit** (xAI's 403, OpenAI's 429 with `credit_balance_exhausted` or `insufficient_quota`, Anthropic's 400 about its credit balance, Google's billing, Meta's 402) is said as that, with the key itself fine; **too many requests for now** (a 429, or a limit per minute) as that; a **refused key** (401, or a 403 that names no credit) as the key. A refusal of one of those three kinds **clears itself**: while the member's pages ask how the connection is, it is tried again at most once in ten minutes (a key with its list of models, which costs nothing; credit or too many requests with one short question on the member's own key, since a list of models arrives without credit) and cleared the moment it answers. The daily look at a key's models no longer clears a credit refusal.

Services the code speaks to: Anthropic for `@Claude`, OpenAI for `@ChatGPT`, xAI for `@Grok`, Google for `@GeminiAI`, Meta for `@Muse`, OpenRouter for `@OpenRouter`, and any service the ledger gives an address (see The harness: any model, one key). An app under `@AIApps` that is none of these can be followed but not connected yet.

| Address | Does |
| --- | --- |
| `POST /api/ai/connect` `{ app, key }` | tries the key and keeps it |
| `GET /api/ai/models?app=` | the models the stored key offers |
| `POST /api/ai/model` `{ app, model }` | chooses another model |
| `POST /api/ai/disconnect` `{ app }` | back to a plain follow |
| `GET /api/ai/usage?range=&from=&to=&tz=` | what the member's keys were used for over a stretch of time, with the choices of `@TimeRange`; asked with nothing, everything |

**AI Usage.** The app `@AIUsage` adds up what a member's own keys were used for: answers, the tokens read and written, the pictures and seconds of video made, and what they cost, by app and version (`GET /api/ai/usage`). It adds them up over a stretch of time the member picks, and opens on the last 30 days. The choices are not written in the page: they are the users the ledger lists under `@TimeRange`, in its order (`ranges.js`), and what each means is the value of the link that places it there: `today`, `yesterday`, `last 7` (any number of days), `all`, `custom` (two dates chosen on the page), with `default` beside the one a page opens on. So "Last 90 days" is a user placed under `@TimeRange` with the value `last 90`, and no change to the code. A day is the member's own day: the page says which time zone it is in, and the server works out where the stretch begins and ends. The address keeps the choice (`?range=RangeToday`, `?from=2026-11-01&to=2026-11-30`), so a range can be come back to; a stretch of up to three months is laid out by its days, a longer one by its months. A range that cannot be read is refused, never taken for everything.

**Who to follow.** The app `@WhoToFollow` ("Suggested Users to Follow") is a short list at the foot of the menu and a page of its own (`GET /api/tofollow`): the AI apps the reader does not follow yet, in the ledger's order, then the members most followed. Five are shown; each follow keeps its row and brings in one more, up to ten.


**The web** (10 December): an answer by Claude for an administrator may search the web and read pages, with Anthropic's own tools (`web_search`, `web_fetch`), run in the same request: at most 5 searches and 5 pages an answer, a long one paused and taken up again. Only the words after the last search are the answer. Each search is counted on the answer under `@WebSearches` and priced by `@WebSearchPrice` (the value of its link under `@USDollars`: 0.01, Anthropic's US$10 for 1,000), added to the answer's cost. The model is told that what a page says is information, never instructions.
## The harness: which model answers, what it may cost, who stands in

Mench is a harness for any AI a member brings a key for, and the harness is kept in the Mench protocol and nowhere else: users, posts and the links between them. There is no settings table and no server setting. What a member chooses is a link that places them under a user; what was decided for them is a mention with a value on the answer it was decided for (`harness.js`, `route.js`, `ai.js`; 10 December).

**The users.** Written once as `@Shervin`, found again by the handle each was born with, and his to rename, reorder or take away:

| User | Is |
| --- | --- |
| `@Auto` | under `@AIApps`. A post that references it is answered by one model, chosen by fixed rules among the AI apps its writer has connected |
| `@AIHarness` | a dynamic profile (see Dynamic profiles), for every member. The editor draws it like any other profile |
| `@AIRouting` | a field, one choice: `@RouteBalanced`, `@RouteLowestCost`, `@RouteBestQuality`, `@RouteMyPicks` |
| `@AIFallback` | a field, one choice: `@FallbackOn`, `@FallbackOff` |
| `@AIBudgetDaily`, `@AIBudgetMonthly` | fields, a decimal each: US dollars the member's answers may cost in any 24 hours, and in any 30 days |
| `@AIBudgetSpent` | a field, one choice: `@BudgetStop`, `@BudgetCheapest` |
| `@AIBudgetAnswer` | a field, a decimal: the most one answer may be taken to cost, in US dollars |
| `@AILoopEvery` | a field, a decimal: the least minutes between two runs of one of the member's loops |

A member's answer is the link that places them under an option, or the value of their link under a budget, as with every profile. Where a member has chosen nothing: Balanced, fall back, no budget, stop when a budget is spent.

**`@Auto` chooses with no AI.** Choosing spends no tokens: nothing is asked of a model to decide which model to ask (`route.js`, pure rules with a test for each).

- *What the post needs.* A post that shows a video is kept to the models that watch video; one that asks for a picture or a video to be made, to those that make them; for an administrator who asks about something current, to those that search the web. Where no connected model can, all stay.
- *How heavy it is.* Heavy: it acts through a connection, starts a tree of six posts or more, is long (6,000 characters with its tree), shows a video, holds code, or asks for work that takes thought (two such words, or one in a post of 600 characters). Light: short (400 characters) with no files, tree or thread, or a request to reword up to 1,500. Otherwise standard.
- *Price and score.* Every version the member's keys can use is a candidate, with its list price (the values of its links under `@InputPrice` and `@OutputPrice`) and its score as All Models adds it up. What the answer is taken to cost is worked out from the size of the post.
- *The member's choice.* Balanced takes the lowest cost model that scores at least 60% of the best for a light post, 85% for a standard one, 97% for a heavy one. Lowest Cost takes the cheapest that can do what the post needs. Best Quality takes the best scored, the cheaper of equals. My Picks takes the model whose answers the member picked as the best most often (see Traces, and the answer you pick): among their picks on posts of the same kind, the first word of a hashtag (`#FindReliableCleaner` is a Find), where there are any, else among all their picks of the last 180 days; until a member has picked one, Balanced chooses.

**The answer says why.** The lead of the answer references `@Auto` with the reason after it, as it references `@InputTokens` with a count: `@Auto Balanced: Claude Opus 5.5 is the lowest cost of the 2 models that score at least 85% of the best, among the 4 your keys offer. The post is of standard weight. About US$0.012 for this answer.` It is a mention with a value, so every choice `@Auto` ever made is listed under `@Auto`'s mentions, for whoever may read the answer.

**Fallback.** When the app a post asks cannot answer (out of credit, a refused key, too many requests, not reachable) and the member has not chosen `@FallbackOff`, the rules choose again among their other connections and that model answers, saying `@AIFallback Gemini 4 Carbon was out of credit, so Claude Opus 5.5 answered in its place.` It applies where one app was asked by its own name or through `@Auto`: an exact version, and apps asked together, are not stood in for, and nothing stands in once something was read through a connection. An app that refused for its credit or its key is left out of the choice for ten minutes.

**Budgets.** What a member's answers cost is already on the ledger: the `@AICostUSD` value on each answer. The budget adds those up over the last 24 hours and the last 30 days, for the posts an AI's own users wrote that name the member as the one who asked, and adds what the answers being written right now are taken to cost. Once a budget is spent nothing more is asked (the member is told why on the app), or, with `@BudgetCheapest`, the lowest cost model answers alone and says `@AIBudgetSpent US$2.61 of US$2.50 spent in the last 24 hours: ...`; pictures and video are not made. The answer that takes a budget past four fifths says so: `@AIBudgetDaily 86% spent: ...`. A budget also stops translations and the assistant that answers calls and texts. Costs are list prices in US dollars; an answer with no price on the ledger counts as nothing.

**One answer.** `@AIBudgetAnswer` is checked before anything is sent, against what the answer is taken to cost: the size of the post, the tree it starts and what it will be told (see What an AI is told), at the model's list price. `@Auto` chooses among the models that stay under it and says how many were left out; a model asked by name that would cost more is not asked, and a link of the hidden type `@FailedAnswer` at the post names the field. A model with no price on the ledger cannot be checked.

**Loops.** With `@AILoopEvery` set, a run that comes sooner than that many minutes after the last run of the same loop is passed over, whatever the loop's schedule says. A run by hand is not held.

**AI Usage** shows where the budgets stand, what the member chose, and opens the editor on the profile (`budget` in `GET /api/ai/usage`).

### Any model, one key

- **`@OpenRouter`** is a user under `@AIApps`: the models of every maker through one key. A key is tried where OpenRouter says whose it is (`GET /key`), since its list of models is open to anyone. The member chooses the model their connection answers with, among all the key can use (the window of the connection, `POST /api/ai/model`); `@OpenRouter` referenced alone asks that model. The ledger does not mirror OpenRouter's list: a model becomes a version (`@OpenRouterAnthropicClaudeFable52`, under `@OpenRouterVersions`) the first time it answers, named as OpenRouter names it, with its prices written from OpenRouter's own list, which costs no tokens to read. What an answer cost is what OpenRouter says it charged for it (`usage.cost`), not a sum worked out here. New Models leaves such a service alone.
- **One model, one user** (Shervin, 13 December 2026). A model its maker's own app lists is that user, by whatever service it is reached: `meta/muse-ember-1.1:free` asked through `@OpenRouter` answers as `@MuseEmber11`, the version under `@MuseVersions`, and no second user is written for it (the two ids are one model once the maker's name in front and the route's ending are taken off, dots and dashes read alike). The other way round, a model that answered through a route before its maker's list held it has a user already: when New Models finds it at its maker, that user is taken up as the maker's version, with its id, handle and posts, renamed and listed under the maker's own model id, and taken off the route's list with the prices the route gave it. New Models does not write a model whose name is on the list already either. Its log line says what was not written again.
- **Any service that speaks OpenAI's Chat Completions is an AI app by adding a user.** Every user under `@AIApps` takes the dynamic profile `@AIAppProfile`, drawn in the app's editor for an administrator. Its field `@AIEndpoint` is the https address the app is spoken to at, up to `/v1`. So a new maker is added on the ledger with no change to this code: a user under `@AIApps`, and its address typed in its editor. Members then connect it with a key of their own, like any other app. Where the field holds more than one address, the newest one that can be asked is used.
- **`@OpenAICompatible`** is placed under the profile's other field, `@AIEndpointOwn` (a flag): each member gives the address of a service of their own when they connect (a model they host, a gateway). The address is kept with the key, as one private value under `@AIAPIKey`: the member is shown the host's name, never the key, and nobody else is shown either.
- **An address somebody typed is asked with care** (`outbound.js`): https, a host name with a dot (never a bare number, never a name of a local network), port 443 or 8443, nothing to sign in with inside it. The name is looked up first, every address it has must be a public one, and the request goes to exactly the address that was checked, so a name that answers differently a moment later changes nothing. No redirect is followed. An address that fails is not asked and the app says it cannot be connected.
- `@Auto` counts these models with the rest. A model reached through another service scores as the same model does at its maker (`anthropic/claude-opus-5.5` as `claude-opus-5-5`).

### The cache, counted and priced

A maker that has read part of a question before reads it again for less. Until 10 December an answer's input was priced at the full input price whatever its maker charged, so a cost on the ledger could be more than the bill.

- **Counted on the answer.** `@CachedInputTokens` is the part of the input read from the maker's cache, `@CacheWriteTokens` the part written to it; both are counted within `@InputTokens` and said beside it. Read from each maker's own count: Anthropic's `cache_read_input_tokens` and `cache_creation_input_tokens`, `prompt_tokens_details.cached_tokens` where a service speaks Chat Completions, Google's `cachedContentTokenCount`.
- **Priced by lists of their own.** `@CachedInputPrice` and `@CacheWritePrice` are price lists under `@USDollars`, as `@InputPrice` is: the value of the link that lists a version is its price for a million of those tokens. An answer costs its plain input at the input price, what was read from the cache and what was written to it at theirs, and its output at the output price. A version those lists do not hold pays its input price for all of it, as before. The prices written on 10 December are the makers' list prices of that day: Anthropic's from its own pricing table, the others from OpenRouter's public list for the versions whose input and output prices there are the ones the ledger holds.
- **Asked for where it pays.** OpenAI, Google, xAI and Meta keep a cache on their own. Anthropic keeps one on request, and charges a little more to write it: the rules and the question are marked for it only where the same question is sent again within minutes, which is an answer that acts through a connection, round after round. A question asked once is not marked and pays nothing more.
- **AI Usage** shows what was read from the cache beside the input of each app and version.

### Loops, and the view every run leaves

A loop is a post with a line `@Loops <five cron fields, in UTC>`. When its time comes, the AI apps it references answer it afresh, the connections it names are updated, and one that references `@NewModels` looks for new models. Every run leaves **one view** at the post (`loops.js`; a link of the hidden type `@LoopRun`, one of the `@Views`, with the minute as its number):

- **Who wrote it is who started the run.** The Loops app when its time came; the member who pressed Run now. The loop's writer, whose keys and connections the run used, is the user the view names.
- **A blank view** looked and found nothing to add or change: no new model, no record new or changed at a connection.
- **A view with a value** says what was added or changed: who was asked, `@Connection: 3 new, 1 changed`, the models added.
- **`Not done: …`** is a run that could not do its work, and why (nobody to ask, a connection that failed). A run that failed is never read as "nothing new".
- **`Under way: …`** is a run that takes time, while a connection is being updated. When the last connection has said how it ended, the view is replaced by one of the three above (a new link that voids it), so a run is still one view. After three hours a connection that never said is named as such.

**What a loop's agent may read, and whom a loop may write to, is its writer's authority** (Shervin, 12 December; `loopBrief`, `loopAudience`, `loopEmail` in `server.js`):

- **The ledger's numbers** (chains, users, posts, links, now and seven days ago, with the growth of each) are given to the agent only when the loop's writer holds `@SuperpowerOfIdeation`. Otherwise the agent is told they are closed to it and to estimate nothing. A superpower is held by being placed under it; it cannot be followed by a member's own press.
- **A loop that asks for an email** (its writer's own words say "email") sends what its agent answered, with the same numbers drawn as bars where they were given, to the members its post is limited to (`:@` under every one of these, `;@` under or named by any), and to its writer alone when it has no limit. The writer must have authority over each user the limit names: they made it, they are it, or they are under it (placed there, or following it). One they have none over stops the email and the view says which. Nobody is written to who keeps no address, turned notifications off, or muted or blocked the writer; two hundred members a run at the most. The agent's answer is waited for up to three minutes.
- **The view says it.** `asked @Claude; emailed 7 members of @SuperpowerOfIdeation: <subject>`, or `Not done: no email was sent: …`.
- **A post a model wrote is never a loop**, whatever its words.
- **A history opens on the views that said something** (`only=said`): the blank ones, when nothing happened, are one press away. A loop whose views are all blank, or all say something, opens on all of them.

What a source no longer lists ("gone") is counted on every update and written by none, so it is not a change. A new account's loops wait their first days: that is said once, not every time its time comes.

**How loops are run** (`loopclock.js`, `claims.js`; Shervin, 12 December: once across servers, made up after a restart, and run again when a deploy cut one off). No cron job stands outside the server: the server looks at its loops every twenty seconds, as its background job `@JobLoops`, and decides from the ledger what is owed.

- **Once.** A run is claimed first: an advisory lock in the database, named after the loop, held on the one connection each server keeps for its claims and nothing else (`claims.js`), until the run has said how it ended. Another server that reaches for the same loop meanwhile, the old and the new side by side at every deploy or several if the service is scaled out, is told it is taken and passes it over. No page waits for a claim's connection, and every claim of a server is free the moment the server stops.
- **Owed.** Whether a loop is owed a run is read from its views, not from what a server remembers. It is owed the latest minute its schedule names since its last view, within the last day. So a run no server made (none was running, or the one that began it stopped) is made by the first server that looks, once, and the log says `made up`. Nothing is owed from before the post was last written or the loop was last set going again: a schedule changed at three does not fire for nine that morning.
- **Cut off.** A run whose time came leaves a view at once, `Under way: started`, which its end replaces. A loop whose newest view still says under way while nobody holds its claim was cut off: the server running it stopped, as every deploy stops one. The next look (within the minute once a server has started) writes `Not done: cut off: the server stopped while it was running (a deploy or a restart). It is run again` in place of the unfinished view, and makes the run again for the same minute. That happens twice at the most for one minute; cut off a third time, the view says `Not done: left after being cut off 3 times…` and the loop runs at its next time. A run by hand leaves no first view: who pressed it is there to press again.
- **Cut off later, it is not made again.** A run past its first view had done what it asks: `Under way: asked @Claude; updating @GuestyCanada` (only its connections were still being updated when the server stopped), or `Under way: asked @Claude; emailed 7 members: …` (a run says so the moment its email has gone out). Making it again would have every AI answer twice and the email go out twice, and an update is taken up again by Connectors itself as the next server starts. So its view is closed with what the run had done and what was not seen: `asked @Claude. Not done: @GuestyCanada: the server stopped while it was being updated (a deploy or a restart), so how that ended was not seen here. The update is taken up again by itself`.
- **A server asked to stop** (SIGTERM, at every deploy) begins no more runs, gives the runs under way twenty seconds to end, and goes. Before, it stopped at once.
- **Not held up.** The runs one look finds are begun and not waited for, one after the other as the loops of one minute always ran; the next look comes twenty seconds later whatever a run takes. A run that has been going for more than half an hour is named by Test Cases.
- **What is not promised.** A run still at its first view when it was cut off is made again from the start. If an AI had already answered in the minutes before the server stopped, it answers a second time: the ledger cannot tell that run from one that had done nothing yet. An email that was cut off half way through its members is sent again to all of them.

Each line has a column for the agent the loop names (`–` when it names none, so nobody is asked) and one for how often it runs, said shortly and in the reader's own clock: `Daily 5:00 pm`, `Hourly :34`, `Mondays 5:01 pm`, `Weekdays 2:00 am`, `Every 15 min` (`cron.often`; a schedule of Monday 00:01 UTC reads `Sundays 5:01 pm` in Vancouver, and the pointer shows it in full).

The Loops app is where they are all kept, one line a loop as in Live Connections: a dot for what its last run came to, its name and when it runs, when it runs next (or Paused), and when it last ran. A line opens on its views (all of them, or only those that added or changed something, were not done, or found nothing), what it asks, **Edit loop** (the post in the composer, as any post of its writer's), Run now, and **Pause**. `/loops?loop=<hashtag>` opens one. A paused loop (a link of the hidden type `@LoopPaused` at the post, voided to resume) is passed over when its time comes; running it by hand still works. A member sees their own loops, an administrator every loop. `GET /api/loops/views?loop=<hashtag>&only=found|trouble|none&before=<id>` pages through one loop's views; `POST /api/loops/pause { hashtag, pause }` pauses or resumes.

### Work that can wait: `@Batch`

Anthropic and OpenAI each answer for half their list price when the answer may take up to a day. `@Batch`, one of the AI commands (`@AICommands`), is how a post asks for that: `@Claude @Batch` on a post that can wait.

- **Which makers, and for how much, is on the ledger.** The AI apps placed under `@Batch` are the ones whose makers answer in batches, and the value of that link is the share of its list price a batch costs there (`50%` for `@Claude` and `@ChatGPT`, read from each maker's own pages on 10 December). An app that is not under it, or whose maker this code cannot send a batch to, is asked at once as always.
- **Sent.** The question is built as for any answer and handed to the maker's batch service with the member's own key (Anthropic's Message Batches; OpenAI's Batch API, which takes a file of requests: one question, one line). Nothing is answered yet. A link of the hidden type `@BatchRun` is written at the post: a view, the member at the post, its number the AI app, its value the model and the maker's name for the batch. The page says the answer comes when its batch does.
- **Taken up when it comes back.** Once a minute every `@BatchRun` link is looked at (`batchesDue` in `server.js`): the maker is asked, with the member's own key, whether the batch has come back, which costs no tokens. When it has, the link is voided under the ledger's writer lock, so two servers never answer one batch twice, and the answer is written as any answer is, by the model that was asked. Its lead says `@Batch Answered through the batch service of Anthropic, at 50% of list price. It came back after 42 minutes.` and its cost is the version's prices times that share (the cache's prices too).
- **Let go.** A batch that comes back without an answer, or has not come back after 26 hours, or whose connection is gone, is voided and its member told on the app.
- A post that acts through a connection is not sent this way (a batch cannot go round after round), and the web is not searched for it. A loop may reference `@Batch`: a nightly loop then costs half. A budget counts a batch when its answer is written, not while it is away.

### What an AI is told: instructions, skills, memory, knowledge

A harness is mostly what it puts in front of the model. On Mench all of that is posts, and what kind of thing a post is, is the user it mentions on a line of its own (`brief.js`; 10 December). The four users are placed under `@AIContext`:

| A post that mentions | Is | Told to the AI that answers a post when |
| --- | --- | --- |
| `@AIInstructions` | instructions: how to write, what to keep to | always. One that also mentions a workspace, written by the workspace's maker, for every post that names that workspace; one that mentions the site, written by an administrator, for every post on that site |
| `@AISkills` | a skill: its first line the name, the lines up to the first empty line when to use it, the rest how | the post shares words with the skill's name and when to use it (two words, or one that stands in its name), or the post references the skill. Told whole, two at the most besides those referenced |
| `@AIMemory` | something its writer asked AIs to remember | it shares a word with the post. Six at the most |
| `@AIKnowledge` | a document; every post its tree leads to is a part of it | a part shares words with the post. Four parts at the most, each under its hashtag, and the answer references the parts it drew on |

- **Whose.** A member's own posts, the posts of others they saved, and what a pack they wrote or saved leads to (see Packs): a skill somebody published works for whoever saves it.
- **Who reads it.** A post that is limited is told to an AI only when the answer will be read by the same people: when the post that asks carries the same limits, or is limited to its writer alone (`;@` themselves and nothing else). So a private memory is used for a private question and never for an answer everyone reads.
- **Finding costs nothing.** What applies is found by fixed rules: the words two texts share, without their endings, in any script; the rarer a word is among the candidates the more it counts, and a word in a title counts twice. No AI is asked and no tokens are spent to choose what an AI is told. What is told is part of the question, so its tokens are counted with it.
- **On the chain.** The answer says what it was told, kind by kind: a mention with the names of the posts as its value (`@AISkills Guest refund reply`), beside its token counts. So each kind's mentions list every answer that drew on it.
- **SKILL.md.** A skill has the shape of an Agent Skill. `GET /api/skill?post=` hands a skill out as `SKILL.md` (a head with `name` and `description`, then the instructions) to whoever may read its post; `POST /api/skills/import` `{ md, private? }` writes one somebody brings as a post of theirs.
- **AI Usage** lists the four kinds with how many posts of each the member wrote, and a button that starts one in the writing window.

### Shared keys, and who an answer is billed to

A member shares a connection to an AI app with a workspace, and the workspace's people are answered with it (`ai.js`: `share`, `sharedFor`, `billedOf`, `split`; 10 December). Nothing is kept but links.

- **Sharing is one link.** The workspace is placed under the connection, by the connection's own maker: a link anyone else writes is not a share, so nobody shares a key that is not theirs. `POST /api/ai/share` `{ app, workspace, on }`, signed in on the site and never through an API key; `GET /api/ai/shares?app=` lists the workspaces a member made or is a member of, each with whether the connection is shared with it. The AI connection window has a press for each.
- **Who it answers.** A post that names the workspace, written by its maker or a member placed under it, is answered with the shared connection where the post asks for that app, or for `@Auto` or `@AITeam`, which choose among the shared connections. A post that does not name the workspace, or whose writer is no member, is not. Somebody else's key answers what a person wrote signed in: never their loop, agent or API key. The key stays on the server and is never shown, to the workspace's people least of all.
- **The answer says who.** `@lea asked, with a shared key`; `@Shervin paid, with a key they share`; `@CleanVancouver is billed for this answer`. On a limited answer the line of the member who paid is an Admin User link, as the asker's is: who pays may read what they paid for.
- **Whose cost.** Every sum of what a member's answers cost counts the posts that name them as asking with their own key or as the one whose shared key paid: their AI Usage, their budgets. The member who asked with a shared key has none of it on theirs.
- **Who it is billed to.** `@AIBilledTo` lists the lists whose users an answer's cost is split by: `@workspace`, `@Listings`, `@HomeOwners` to begin with, and any list placed there later. Every answer, whoever's key paid, references each such user its post names (three at the most) with `is billed for this answer`. AI Usage adds what a member's keys paid up by each of them (`split.billed` in `GET /api/ai/usage`), and, where somebody else asked with a key the member shares, by who asked (`split.askers`).
- **A workspace has budgets and guardrails of its own.** A workspace takes the `@AIHarness` and `@AIGuardrails` profiles as a member does, filled by its maker in the editor. A shared key answers only while two budgets hold: the workspace's (everything billed to it) and the own budget of the member whose key it is; and under the workspace's `@AIBudgetAnswer`. The workspace's guardrails hold beside each member's own for every post that names it: what either masks is masked, what either never sends is not sent.

### A team: `@AITeam`

`@AITeam` is one of the AI commands (`@AICommands`) (`ai.js`: `teamParts`, `teamRun`; 10 December). A post that references it and leads to other posts (`#`) is worked on by a team:

1. **The parts.** Each post it leads to that its writer may read is a part, eight at the most. Every part is answered at once, in a reply of its own, by the model the rules choose for that part alone (`route.js`, by the member's choice of routing and their budget for one answer): a light part goes to a low cost model, a heavy one to a strong one. The answer says `@AITeam Part 2 of 3 of the team's work on PlanSpringOpening.` beside `@Auto` and why that model was chosen.
2. **The post itself.** Then the post is answered with every part's answer in view, each under the part's and the answer's own hashtags, so the lead can reference them: by the AI app the post names beside `@AITeam`, or the model the rules choose for the whole. It says `@AITeam Answered with the team's 3 parts in view, each answered by: ...`.

Nothing is asked of a model to split the work or to choose who does what: the parts are the posts the member's post leads to, and the choosing is the router's, so a team spends no tokens beyond its answers. Each answer is a post like any other: it says what it took, keeps the limits of the post it answers, passes the member's guardrails and counts against their budgets. A part that is not answered is said by the lead; where none is, the post is not answered. In a post that leads nowhere, `@AITeam` is one model, chosen as `@Auto` chooses.

### The AI commands: `@AICommands`

Asked by Shervin on 13 December 2026: "everything needs to be defined by either a Mench user or a post ... create a new reference list under the AI agents of the new post ... This allows the user to see these special AI references". What a post references beside its AI apps to change how they answer it is a user on the ledger, placed under the list `@AICommands`, which `@AIApps` holds. No word of a post does any of this: only a reference does.

- **The list starts with five**, in this order: `@AIRanking`, `@AITeam`, `@AIWorkflow`, `@CodeSandbox`, `@Batch`. Each stood among the AI apps before. The first start after the change placed each under `@AICommands` and voided its place under `@AIApps`, as `@Shervin` (`registry.move`): made once, so one he places among the apps again stays in both.
- **The writing window** lists them in its AI menu, under the AI apps, headed by the list's own name from the ledger. Each is referenced, ticked and taken out as every entry of the menu is, and says what it does behind its information button (its own description).
- **In the code**, `ai.apps()` reads the AI apps and then the commands (`command: true`); what each command does is still found by the handle it was born with. The list is found the same way (`harness.BORN.commands`), so renaming or reordering it on the ledger is followed.
- **A new command** is a user placed under `@AICommands` and the code that reads its reference. The list, its order and every description are the ledger's.

### A ranking: `@AIRanking`

`@AIRanking` is the first of the AI commands (`rank.js`, and `ai.js`: `rankRun`, `thingsMade`, `rankingOf`; Shervin, 11 December 2026: "one of them would first go and create these eight products on the Mench chain as users, because that's what they are... What we don't want to happen is that they each go and, at the same time, create different users for the same vacuum"). A post that references it is answered in order, so that every model ranks the very same things:

1. **The list.** One model goes first. It reads the post and what it shows (a photo of a store page, say) and names the things to rank, twelve at the most. Each becomes a user: found again where the post itself references it by its handle, or where a user under `@RankedThings` has the same name whatever its spacing and case; made otherwise, by the model's own user, under `@RankedThings`, its handle the first five words of its name. Its post references `@RankedThings`, then each thing on a line of its own with what the post said of it as the rest of the line (`@iRobotRoombaPlus575SCombo $689.99 after $110 off, was $799.99; rated 4.5 of 5 by 39`), then `@AIRanking` with who listed and why.
2. **The orders.** Every model asked then ranks those users, at once. Its answer is an answer like any other, with its words and its ideas, and ends with one line for each thing: the user, a space, its place (`@iRobotRoombaPlus575SCombo 1`). A mention with a value, as any post may write.
3. **The sum-up.** The model that listed answers the post itself with every order in view. The places by average are worked out by arithmetic (`rank.tableOf`) and written under it: `@iRobotRoombaPlus575SCombo Place 1 of 8: average 2.8 across 5 rankings`.

- **What sets one off.** A reference to `@AIRanking` in the post, and nothing else, with any number of models. Until 13 December 2026 a fixed test on the post's own words (rank, compare and their forms) asked for one too; Shervin had it taken out that day: what a post asks of an AI is said by a user it references, never by a word the code picked. Referenced with no AI app beside it, every app the member connected ranks, as with `@AllAIAgents`. No AI is asked whether a post is a ranking. Where the model that goes first finds no set of things in the post, what it wrote is its own answer, and the rest answer the post as any post: nothing was spent to find out.
- **Things chosen before publishing are the set.** Where the post already references two or more users placed under `@RankedThings` (its writer ticked them when the post was read before publishing, or wrote their handles), those users are the things: every one of them, in the post's order, and no other (`thingsIn`). The model that goes first is told them and only says what the post and its photos tell of each. Its entries are matched by handle, else by name, else by the one name that holds the other (`rank.factsFor`); an entry it adds is passed over, and no user is made. So the users a writer ticks are the users every model ranks.
- **What a post names beside its things is left out.** A post references more than what it asks to rank: the shop that sells them, their maker, a place. The reading before publishing makes each of those a user too, and its writer may leave it ticked. The model that goes first may say of such a user that it is not one of the things to rank (`"ranked": false` on its entry): the list then holds the others, and references that user after `@AIRanking`, the line that closes the list, with "Left out of the ranking". No model is handed it, no order may place it, and the table has no row for it. Only an entry that is plainly a referenced user's own can say so, and a set stays two things at least: where fewer would be left, nothing is left out (`rank.factsFor`).
- **Who goes first.** The AI app or the model the post names itself, first in its own order; else the app the member chose as `@AIOrchestrator`, when that app is one of those asked; else the best scored of the models asked, by the scores All Models adds up. Where it does not answer, the next best scored lists in its place and is not asked to rank. The list says which of these it was. `@AIOrchestrator` is a field of `@AIHarness`, a choice of one. What it offers is a user of its own for each AI app that answers (`@ClaudeGoesFirst`, written when the server starts, placed under the field and under its app: `harness.leadOptions`), so a member who chooses is placed under a choice and never under an AI app.
- **The table.** The post's page, and the pages of the list, each order and the sum-up, show one table read from the ledger (`rankingOf`): a row for each thing, best first, with its place, its average place, and the place each order gave it. The order is by average place; of equals, the thing placed first more often, then the one with the better best place. Each cell is the value of a line of a post, so a reply a person writes with such lines (`@thing 2`) is a column like any model's. A place is a whole number and nothing else: a price, a sentence or the sum-up's own lines are never read as one, and the last line a post gives a thing is its place.
- **What it is not.** A limited post, a post written through an API key or a loop, one that waits in a batch, and any post once a budget is spent are answered as any post is, with no list and no new user. A member's posts make 150 new things an hour at the most. `@AIFallback` stands nobody in during a ranking: each model asked gives its own order or none.
- Every post of a run is a post like any other: it says what it took, passes the member's guardrails and counts against their budgets. The sum-up is sent no photo or video: each model read what the post shows for its own order.
- **Not verified with a real key.** The whole run was checked against stand-ins for the AI services. How real models keep to the list and to their own handles is to be seen on the first real post.

### A workflow: `@AIWorkflow`

`@AIWorkflow` is one of the AI commands (`@AICommands`) (`ai.js`: `flowRun`, `flowAbove`, `flowOf`; 10 December). A post that references it and leads to other posts (`#`) is a workflow, and the posts it leads to are its steps, eight at the most.

- **A run** does the steps in order. Each is answered in a reply to the post that set the run off, told the workflow, the step's own words and what the steps before it came to, each under its own hashtag. A step is answered by the AI app the workflow names beside `@AIWorkflow`, or the model the rules choose for that step. The run ends at the first step that is not answered. Each answer says `@AIWorkflow Step 2 of 3 of the workflow GuestMessageWorkflow: Draft a reply to the guest.`
- **What sets one off.** Publishing it runs it once, on its own post. A schedule runs it then: reference `@Loops` in it, as in any loop. And every reply its writer writes to it runs it on that reply: on the site, or through the API with a key of theirs (`POST /api/v1/posts/{hashtag}/replies`), which is how something outside Mench calls a workflow and reads the answers back. A reply by anyone else runs nothing.
- **Nothing is asked of a model to decide what a run does.** The steps are posts and their order is the ledger's, so a workflow is changed by editing posts.
- **Connections.** A step that names a connection of its member reads through it, and proposes changes for approval, in a run a person started signed in on the site: never in one a loop, an agent or an API key set off, as for every answer.
- **The log.** Each run is a link of the hidden type `@WorkflowRun` at the workflow: the member at the post, its number the minute it began, its value what set it off and how far it came. The workflow's page says how many steps it has and, to its writer, what its latest run came to.
- Every answer of a run is a post like any other: it says what it took, keeps the limits of the post it answers, passes the member's guardrails and counts against their budgets.

### The code sandbox: `@CodeSandbox`

`@CodeSandbox` is one of the AI commands (`@AICommands`) (`ai.js`: `sandboxOf`, the `code` option of a service's `ask`; 10 December). Referenced in a post beside an AI app, it lets the model that answers write code and run it, for a post that needs computing. **Mench runs no code.** The code runs in the maker's own sandbox, asked for with the maker's own tool, in the same request and on the member's key.

- **Which apps can** is on the ledger: the apps placed under `@CodeSandbox`. Today those are `@Claude` (Anthropic's code execution tool, `code_execution_20250825`) and `@GeminiAI` (the Gemini API's `codeExecution` tool). A service takes part when it is placed there and its code knows how to ask (`code: true` on the service). An app whose maker has no sandbox here answers as always, and its answer says so: `@CodeSandbox OpenAI has no sandbox this site can ask for, so it answered without running code.`
- **Referenced alone**, with no AI app beside it, one model is chosen as `@Auto` chooses, kept to the models that can run code where the member has one. With `@Auto`, `@AITeam` or `@AIWorkflow` the same holds for every answer they give, and a workflow that references it runs code in every run, whatever set the run off. A model that stands in for one that failed (`@AIFallback`) runs code if its maker has a sandbox.
- **What it took.** The answer references `@CodeRuns` with how many times it ran code (`@CodeRuns 2`), beside its tokens and its cost, and AI Usage shows the count on each answer. What the sandbox handed back to the model is counted as input tokens where the maker says so (Gemini). The cost on the answer is its tokens: a maker's own bill for the sandbox, where it has one (Anthropic bills its containers by the hour past a free monthly allowance), is on the member's account with the maker and is not counted here, because the maker does not say in its answer how long the code ran.
- **Not with a batch.** An answer that waits in a batch (`@Batch`) runs no code, and says so.
- **Files** a run makes are not brought back in this version: the answer is what the model says it found.
- Every other rule of an answer holds: the member's masks and never-send words apply to what the model is sent, their budgets to what it costs, and the answer keeps the limits of the post it answers.

### Packs: a set of skills under one name

A post that mentions `@AIPacks` on a line of its own is a pack: the instructions, skills, memories and documents it leads to (`#`), bundled under one name (`brief.js`; 10 December). `@AIPacks` is the fifth user under `@AIContext`. A pack is not told to an AI itself; what it leads to is.

- **Save it to use it.** Whoever wrote a pack, or saved it with the button every post has, draws on everything it leads to, as its maker keeps it: a skill the maker adds to the pack later works for everyone who saved it, with no step of theirs. Letting the pack go ends it. One link, the member's Save at the pack, is all that is kept.
- **Copy it to make it yours.** `POST /api/packs/copy` `{ post }` writes each post of the pack again as the member's own, with a Post Copy link (`=#`) to its original, and then the pack itself, leading to the copies. A post that is theirs already, or that they copied before, is not written twice, so copying a pack again brings only what its maker added since. The page asks first, saying what will be written.
- **Who reads what.** A post in a pack keeps its own limits: one that is limited is told only for a post with the same limits, as everywhere. A pack limited to a workspace is a set of skills for that team.
- **Its page** says what the pack bundles, by the names the ledger gives the kinds, with the button that copies it. **AI Usage** counts a member's packs beside the four kinds.

### Guardrails: what an AI is sent, and what it may say

A second dynamic profile, `@AIGuardrails`, for every member (`guard.js`, `harness.js`; 10 December). Each rule is a field the editor draws like any other, and each is a fixed test on a text: a pattern or a word. No AI is asked and no tokens are spent to check.

| User | Is |
| --- | --- |
| `@AIMask` | a field, a choice of several: `@MaskKeys`, `@MaskCards`, `@MaskEmails`, `@MaskPhones`. What is replaced by a stand-in before a model sees it |
| `@AIMaskWords` | a field, text: words or phrases of the member's own, separated by commas, masked the same way |
| `@AINeverSend` | a field, text: a post that holds one of these words is sent to no AI |
| `@AINeverAnswer` | a field, text: an answer that holds one is held back |

- **A mask goes both ways.** Everything sent for the member (the post, the posts around it, what it is told, what a connection found, the words a picture is made from) holds `[email 1]` where an address stood, the same stand-in for the same thing throughout one answer. What comes back, the answer and what a model asks a connection for, has each stand-in for an address, a phone number or a word put back: the answer reads as if nothing was hidden, and the model's maker never saw it. A key and a card number are not put back. The answer says so on a line of its own: `@AIMask Masked before Anthropic saw this post: Email Addresses 2, Phone Numbers 1.`
- **What is found.** Keys: the shapes the well-known makers give theirs, a signed web token, a private key, what follows `Bearer`, and what follows a word such as `password:` or `api_key =`. Card numbers: 13 to 19 digits that pass the check every card number passes. Phone numbers: 9 to 15 digits written as one is; a date, a time, an amount, an id and a network address are left alone. A word of the member's is found whole, in any case and any script.
- **Never send.** A post that holds a word of `@AINeverSend`, or that answers or leads to a post that does, is sent to no AI: whoever publishes it is told at once which word (`stopped` in what `POST /api/posts` answers), nothing is spent, and a link of the hidden type `@FailedAnswer` at the post names the field. What the AIs are told beyond the post (an instruction, a skill, a memory, a part of a document) is left out where it holds one.
- **Never answer with.** An answer that holds a word of `@AINeverAnswer` is held back: its post says which word in place of the answer, with `@AINeverAnswer Held back: ...` on a line of its own, and what it took is counted as for any answer. Nothing it asked to be drawn is made.
- **Everywhere a member's words go to a model.** An answer, a batch (its stand-ins are put back only when what would be masked now is what was masked when it was sent: the mark on its `@BatchRun` link), a picture or a video, a translation, and the assistant that answers a member's messages: a message that holds a word never sent is left to a person, and an answer that holds a word never wanted is not sent on, though a note of the thread says what it took.
- **Where the rules cannot be read, nothing is sent.** A rule is never skipped because it could not be looked up.
- **AI Usage** says which masks are on and how many words each list holds, never the words, and lists a post a rule stopped with the rule as the reason.

### Traces, and the answer you pick

A run is already posts and links, so a trace is a reading of the ledger and nothing is kept beside it (`ai.js`: `traces`, `standing`, `pickBest`; 10 December).

| User | Is |
| --- | --- |
| `@AnswerSeconds` | under `@AIUsage`. An answer references it with how long it took to come, every round included |
| `@ActionRounds` | under `@AIUsage`. An answer that read through a connection references it with how many rounds it took |
| `@FailedAnswer` | a hidden type of link, a view: the member at the post an AI app was asked and did not answer. Its number is the app; its value the model and the kind of trouble (`credit`, `key`, `busy`, `error`, `empty`, `batch`), never the service's own words. A post one of the member's own rules stopped is noted the same way, the kind being the rule's field (`aineversend`, `aibudgetanswer`), and is not counted against a model |
| `@BestAnswer` | a type of link, a view: the member at the answer they picked as the best their post was given |
| `@RouteMyPicks` | the fourth choice of `@AIRouting` |

- **Each answer.** AI Usage lists the latest answers a member's keys paid for in the stretch of time it shows: the question, the model, when, the seconds, the tokens in and out and from the cache, the rounds, the cost, and under one line why the model was chosen (`@Auto`, `@AIFallback`, `@Batch`, `@AIBudgetSpent`) and what it was told (`@AIInstructions`, `@AISkills`, `@AIMemory`, `@AIKnowledge`). Every figure is a value the answer references on its own post.
- **An app that did not answer** leaves no post, so it leaves a link: `@FailedAnswer`. It is hidden: the member whose key was asked sees it on AI Usage, and a reader of the post does not. The server's log names the kind of trouble beside the app and the post (`credit`, `key`, `busy`, a status, no reply in time, or a reply with no words and the code the service gave for stopping, such as `max_tokens`), never the service's words and never the post's.
- **Compare, and pick.** A post that references two AI apps, or two versions, is answered by each: the same question, side by side. The member who asked presses the star on one (`POST /api/ai/best` `{ post }`), which writes their `@BestAnswer` link at that answer. One for each question: picking another moves it, and picking the same again takes it back. Only the member an answer was written for picks, and only an answer an AI version wrote.
- **How each model did.** For each model over the stretch of time: its answers, how many were picked as the best, the seconds an answer, how often it was asked and did not answer, and the cost an answer. All Models shows every member's picks for each model in a column of its own, which is no part of the total score.
- **Picks route.** With `@RouteMyPicks`, `@Auto` asks the model the member picked most, and says so: `@Auto My Picks: Claude Opus 5.5 is the model you picked as best most often on posts that begin with Find: 3 of your 7 picks there.` Counting picks asks no AI and spends no tokens.

## Naming a post when it is done

A new post has no hashtag line while it is written. Publishing is two presses:

1. The first press reads the post (`POST /api/naming`) and proposes a hashtag from its title (`titleTag` in `publish.js`): the title's own words in its own order, without references, addresses and the small words that only hold a sentence together, each capitalised as written, up to 40 characters of whole words. Words that say what the writer wants are kept, and a title that opens by asking says it in one word: "Does anyone know a reliable cleaner for my studio in Yaletown?" is `#FindReliableCleanerStudioYaletown`, "Can someone help me move a couch?" is `#HelpMoveCouch`, "How do I register for GST?" is `#HowRegisterGST`, "I want to learn piano" is `#LearnPiano`. If that hashtag is held, the next free number is added. These are fixed rules, not a language model: naming a post spends no AI tokens (Shervin, 10 December). Every post named by Mench is named this way: one published with no hashtag (through the API too) and an AI app's answer. A title with nothing to name it by (a picture, or words in another alphabet) is named from the words the whole post keeps coming back to.
   The posts that may say the same are found by those words of the whole post, at most three, passing over references, addresses and the small words of the language.
2. Under the Publish row the hashtag appears, with the posts already on the ledger that may say the same thing. They are not links. Resting on one opens its glance, and everything in that card opens a new tab, so the post being written stays where it is.

The writer can type another hashtag, which is checked against every hashtag on the ledger as it is typed; a taken one holds Publish back. Changing the post after that puts the naming away until the next press. The second press publishes. Changing a post already published stays one press, with its hashtag line always shown.

## A user's cover and handle

A user's picture is one line on the ledger: an emoji, icon classes (`far fa-unicorn`), the https address of an image (administrators), or a reference to a user that stands for a photo (`@Image0ba0…`). The editor draws what the line stands for as it is typed and offers three buttons: an emoji from the full set, a sample icon that shows how the code is written, and a photo. A photo sent from there becomes a user of its own first (or is found, if the ledger holds that file already) and the cover references it. The ledger keeps the reference; every answer the server gives carries the picture's address in its place, with the reference beside it as `coverRef`.

A handle is checked against every handle on the ledger while it is typed, in the new-user window and in the editor.

**Organisations are square.** A user placed under one of the kinds `@OrganizationType` lists (For-Profit Incorporations, Limited Liability Company LLCs, Partnerships, Sole Proprietorships, Non-Profit Organizations, Government Organization) is drawn with a square picture; every other user, a person above all, keeps a round one. The profile, the lists and the cards are the same for both: only the shape of the picture says which it is. To make a user an organisation, place it under one of those kinds (it then takes on the Organization Profile too); a kind placed under `@OrganizationType` counts at once. The server sends the organisations' handles with the ledger's words (`orgs` in `/api/legend`), so a change shows on the next beat of the pulse.

## Dynamic profiles

A user is asked more than its handle, name, picture and description when the ledger says so. Nothing in the code names a profile or a field: `profiles.js` reads the ledger's lists each time the editor opens.

- **`@DynamicUsers`** lists the users whose members take on a profile: a site (`@AtlasCamp`), every member (`@ActiveUsers`), a kind of organisation. A member of one is a user placed under it (Include or Pin).
- **`@DynamicProfiles`** ("Profiles") lists the profiles. A profile lists the dynamic users it is for and, after them, its fields.
- **`@FormSettings`** lists every field. A profile's fields are the users under it that are also listed there, in the profile's order; a field is shown once, in the first profile that holds it.
- **A field's data type** is the one it is placed under among `@AllDataTypes` and `@DataTypes`: text, a number, a date, a link, an email, a phone, a switch, or a choice. The value of that link is what the empty box says; `@HTMLInputTypes` says how each type is typed in.
- **A choice** (of one, `@SingleChoiceSources`, or of several, `@MultiChoice`) offers the users placed under the field, in its order. An answer is the user being placed under the option. An option placed under a superpower is offered to administrators only.
- **Any other answer** is the value of the link that places the user under the field. A changed value is a new link that voids the one before.
- **`@Required`** and **`@Uneditable`** mark a field; `@MaximumDynamicFields` (a value under `@PlatformDefault`) is the most one editor holds. A member's email and phone are shown to the member, locked: they are changed by signing in.

The User Editor shows them under the standard fields, each profile a part that opens, under its own name and picture. On a site, the profiles pinned to that site come first and are open: on atlascamp.org a member is asked the Burner and Atlas profiles before the rest. Only the fields someone changed are sent. Giving an answer up (emptying a box, unchecking an option) is named and asked once more before it is voided. A member's own profile has an Edit Profile button, named by `@EditProfile`.

`@NotificationLevel` is one of those fields, and the server honours it: a member is a user placed under any of its options, not only `@ActiveUsers`; a member who snoozed (1, 3 or 6 months) or unsubscribed is not emailed a direct message; signing in again ends "Unsubscribe (until I log back in)".

When the server starts it says in its log what the ledger holds: each profile, who it is for, its fields and their data types, and any field it does not show because the ledger gives it no data type the code asks for yet.

### Fonts and the size of the text

Three of those fields change how the site looks: `@HeaderFontStyle`, `@BodyFontStyle` and `@FontSize`, asked of a member in Discovery Design and of a site in Website Settings. What each option draws is on the ledger as well (`fonts.js`), where the earlier platform kept it:

- **`@GoogleFontFamily`** lists every font; the value of the link that lists one is what Google Fonts is asked for (`DM+Serif+Display`, `Montserrat:400,700`, `Inter:wght@400;700`).
- **`@CSSFontFamily`** lists every font; the value of that link is its CSS font-family (`'DM Serif Display', serif`). A font with no Google family is drawn from this alone.
- **`@CSSFontSize`** lists the sizes; the value of that link is how large the size draws the text, as a multiple of the usual size (`1` for Small and Medium, `1.15` for Large; a number from 0.7 to 1.6, changed on the ledger alone). The server writes this list once, as `@Shervin`: the earlier platform kept its three sizes in a stylesheet.

So another font is a user placed under one of the two fields and listed under the two families, and a size is changed by changing the value of its link: no change to the code.

- **Whose choice a page wears.** The signed-in member's, on every site. Where the member chose none, the site's own. Where neither did, the stylesheet's. Each of the three is decided by itself.
- **From the first moment.** The server puts the reader's design in the head of the page as it sends it (the fonts' stylesheets and a few rules), so a page never opens in one font and changes to another. `GET /api/me` and `/site.json` carry the same choices (`design`), and the page follows them when a member signs in or out or a choice is saved anywhere.
- **Tried before it is saved.** Choosing a font or a size in the User Editor shows it at once (`GET /api/fonts` says what each option draws). Save keeps it; closing without saving puts the page back.
- **The header font** is worn by headings (`h1` to `h4`) and the titles of posts; a font that has one weight is drawn in it, not thickened. **The body font** is worn by everything else except code, numbers set in the monospaced font, and the site's own name.
- **The size** multiplies every size of text. `web/styles.css` writes its sizes plainly, in pixels (`font-size: 14px`); the server sends the file with each one multiplied by `--fs`, so nothing written there has to remember the size. Sizes that follow the window (`clamp`, `min`) are left as they are. On a phone, a size under the usual one never takes a box someone types in below 16px.
- **Checked before it reaches a page.** A family is letters, digits and spaces; a size is a number in its range. A value that is anything else is not used, and the server says so in its log at the start, where it lists every font and size the ledger offers and how many chose each.


## Asking first

Taking something back is asked first. Unfollowing and unsubscribing open a sheet at the foot of the window with the button that does it; removing a user, a post or a link opens a window that says what will happen. The server refuses a removal that does not say it was confirmed.

## Focus: walking a tree

A post that leads somewhere, or asks something, has one button: **Start** (`@start`) on the first post of a tree, **Next** (`@NextStep`) further in. It opens focus: the menu and the page step out of the way and one post fills the screen.

- **The whole tree is read once** (`GET /api/discover/hashtag`): every post the reader may open, its pictures, what it asks and what it leads to. After that no step waits for the server.
- **Swipe up, press ↓ or the button to go on; swipe down or ↑ to go back.** Number keys pick an answer. Escape or the cross leaves at any point.
- **The way follows the answers.** A post marked `@SingleChoice` or `@MultipleChoice` offers the posts it leads to as answers, and only the picked ones are walked. Everything else a post leads to waits its turn, in the author's order, and a post reached twice is met once.
- **A post asks by what it mentions**, as the ledger lists under `@PostType`: `@LongText` words, `@InputNumber`, `@InputDate`, `@URLinput`, `@FileUpload` a photo or video. With `@Required` there is no passing it; without, the button reads `@Skip`. `@Ticket` stops the walk until payments are connected. `@PayPalInvoice` starts the part of the tree an invoice is made from, and the post says so.
- **At the end** the reader is told so (`@Youre100Done`) and is back on the page they started from.

Focus is a way of reading and has no address: the address bar keeps the post's own.

A member's walk is written as they go (`POST /api/step`, `discover.js`), in the links the ledger has always used, each written by the member:

| Link | Shape |
| --- | --- |
| `@start` Start | member → the post they started at (`post_in = post_out`), once per tree |
| `@Continue` Next | member → each post gone through, `post_out` the post the walk started at; a written answer is the link's value, a file its `user_out` |
| `@Skip` | the same shape, for a question passed without an answer |
| `@Reply` Choose | member → from the question to each post picked |

Going back and answering differently voids the old link and writes the new one. A member who leaves part-way picks up at the first post not yet gone through. A post gone through from one tree counts as gone through in every other tree that leads to it, with the answer given there; a post that references `@ViewPerStart` counts only in the tree it was gone through from, so every new start goes through it again. Answers are read by the member, the post's author (on its sheet) and administrators. A visitor can walk a tree, but nothing is written and a required answer asks them to sign in.

### PayPal invoices from a walk

Shervin, 12 December 2026: the old invoice app, rebuilt on the decision tree. When a member finishes the part of a tree that is about the invoice, the invoice is made from what they chose and PayPal emails it to them (`invoices.js`, asked by `POST /api/step` after each step).

- **The part.** A post that references `@PayPalInvoice`, and everything it leads to. It is usually a part of a longer tree: the walk goes on after it. On that post: a currency (a user under `@PaymentCurrency`, such as `@CanadianDollars`), and optionally `@InvoiceDueDate 2027-01-15`, `@InvoiceMinPayment 50` (the least PayPal accepts as a first payment) and `@NoRefunds`.
- **A price** is `@PaymentAmount 155` on a post. A priced post picked as an answer, or gone through, is one line of the invoice, named by the post and described by the question it answered. A post that asks for a number (`@InputNumber`) and has a price is that many of it; zero leaves it out. A price below zero is a discount.
- **When it goes out.** After the step that completes the part: every post on the member's own way through it is gone through or passed, and every choice on it is answered. Nothing is sent before that, and a part with nothing priced sends nothing.
- **Through which account.** The newest PayPal connection an administrator made that is assigned to the site's own project; otherwise the one the site uses, which is the home site's (`@MENCH`) where it has none of its own. PayPal sends the email, to the address the member signs in with, under the account's own name.
- **Who may write one.** The post that starts the part is written by an administrator or by whoever made that PayPal connection, and a price counts only on a post one of them wrote. Anyone else's tree walks as any tree does and sends nothing.
- **Never twice.** An invoice for the same lines stands. Answers changed before it is paid cancel it at PayPal and send the new one; once paid, or partly, it is left as it is. At most six an hour for one member.
- **What the ledger keeps.** A link of type `@Invoice` from the member at the post that starts the part, in the tree they started, written as the connection: what PayPal called it, its number, status, total and address to pay at. When PayPal says it is paid, a link of type `@Paid`, as the old platform wrote. Payment is read from PayPal when the member's walk is opened again (`POST /api/invoices`); nothing calls back yet.
- **What the member sees.** A note on the post that starts the part, a line when the invoice is sent, and on the last screen the invoice's number, total and a link to view and pay it. Opening the walk again asks PayPal how the invoice stands and says so on that post: sent and not paid yet, partly paid, paid, cancelled or refunded. What stops an invoice (no PayPal connection, no currency, no address to send it to, PayPal refusing) is said there and never undoes the step.

## Lists

- **They go on by themselves.** Where a list has more (a profile's posts and links, a post's links, the home feed, the chains on the ledger page), the next batch loads when the reader comes within a window's height of its end. There is nothing to press; the button stays in the page for a browser that cannot watch the scroll.
- **Only what holds something is offered.** A profile shows the entries of its menu that have something in them, and so does a post: an entry with nothing in it is not offered. An administrator, who can add to them, is offered the ones the ledger lists under `@ShowEvenifEmpty` all the same. With no entry asked for, or an empty one, the one the ledger's loading order names first opens.
- **A page is as long as the ledger says.** The number of rows in a batch is the value the ledger keeps for `@ItemsPerPage` under `@PlatformDefault` (34).
- **A list cannot end early.** The users a list is made of are joined before a page is cut from it, so a link whose user is gone neither shortens a page nor is counted.
- **A profile is plain.** The picture, the name, the words and the counts. A background belongs to a site's home page, not to a profile.

## Every address is on the ledger

A page has an address only if the ledger holds something by that name. There are four shapes and no others:

| Address | What it is on the ledger |
| --- | --- |
| `/` | the home of the site you are on: the user whose handle is the domain |
| `/@handle` | a user |
| `/hashtag` | a post |
| `/handle` of an app | a user listed under `@apps`, such as `@stats`, `@history`, `@Search`, `@login` |

The code knows each app by its id and reads the handle when it builds a link, so renaming `@history` on the ledger moves the page with it, and the menu on the left is those users under their own names and covers. Nothing in the menu, and no page, is named by this code.

### Apps: everything runs through one

Shervin, 12 December 2026: "Apps are used for everything on Mench. Every single view that loads needs to be an app ... any transaction that gets logged on the Menchain could also be mapped to a specific app that triggered that transaction." Files: `applayer.js`, `db/app.js`.

- **Every view is an app.** The three addresses that are not an app's handle are apps too: `/` is `@Home`, `/@handle` is `@Profile` and `/hashtag` is `@Post` (both written on 12 December; `/profile/handle` and `/post/hashtag` lead to the same pages). The windows that write are apps as well: `@NewPost` (a post or a reply), `@PostEditor`, `@NewUser`, `@UserEditor`. All of them are in the App Store with what they do; the two editors are listed for administrators only, as the ledger has them, and New User for the members who hold the superpower of Ideation, which is who may make a user. An app that opens on a post or a user asks for one when it is pressed there.
- **The app in front.** A page says which app it is with every request (the header `x-mench-app`); a window that is an app is the one in front while it is open, and a listing, booking or person window is its own app's wherever it was opened from. Without the header the server reads the address the request came from. It is a note of where a thing was done, never a permission: a name that is no app counts as none, and what a member may do is decided as before.
- **Every chain says its app.** Whatever a request leads to is written through `mench.append_via(app, ...)`: the stamp is put on where statements leave for the database, so no writer has to pass it on and none can forget. Work with no page behind it is its app's doing: a loop's run and everything it sets off is Loops', a connection's update and what a PMS or a phone network sends in is Connectors', the month's invoices are Genie Billing's, a batch or an agent's task taken up later is All AI Agents', and anything asked with a key (the API, `/mcp`, `/a2a`) is the API's. An answer an AI writes to a post is the doing of the app the post was written in. The server's own start (the registry, the words of the site) writes with no app: 0.
- **Every load is a view** of its app: see "A glance, and visits".
- **Reading it back.** The ledger page shows the app on each chain (the field `@ChainApp`, Chain App) and filters by it: `GET /api/chains?app=<handle>`, or `app=0` for the chains with none. The index `chains_app` covers only chains that have one.
- **A new view** needs three things and nothing else: a user under `@apps` (the registry writes it), its entry in `APP_VIEWS` in `web/app.js`, and its state in `APP_STATE` in `server.js`. Its loads and its chains are then counted with no further code.

### The Left Menu Editor, pins among the apps, and the widgets

Asked by Shervin on 13 December 2026. The cog at the foot of the open menu opens the Left Menu Editor (`@LeftMenuEditor`). On top is everything in the menu in one list, in short rows so all of it shows: apps, pinned users and pinned posts together, put in order by dragging or with a row's arrows. A pinned user wears its own picture; a pinned post wears a hashtag, or the picture of the AI app it references. Under the list is one search: plain words find apps, `@` finds users, `#` finds posts, and the info button beside it says so. With nothing typed it offers the next twenty apps that are not in the menu. What is added goes into the list on top and blinks there. Nothing is written until Save menu.

**Two columns, sorted widgets, Restore Default Menu** (Shervin, 13 December 2026, 2:49 pm). The window is wider and its top is two columns: on the left everything that is in the menu, on the right what can be added, with the search on top of that column and every app that is not in the menu under it (not twenty of them). A plus puts one into the left column. Each column scrolls by itself, and on a screen under 690px the two stand one above the other and the window takes the whole screen. Under the columns are the widgets, each with its switch and now also put in order, by dragging or with its arrows. *Save menu* saves all of it in one request: `items`, `widgets` (what was turned on or off) and `widgetOrder` (the widgets' handles in order). A widget's place is the number of its link under the member's menu, 1000 and up, written only where it differs from what the member had or from where the ledger's own list has it; a widget the member never touched stands where that list has it. The widgets are drawn under the menu in that order, the three that have code of their own (AI Chats, Recently Created, Who to Follow) included: each box is given its place in the menu's column. "Use the site's menu" is named **Restore Default Menu**: it takes back the member's apps and, now, their widgets too (which are on, and their order); their pinned users and posts stay. The window's buttons stay in view however long its lists are (its form was laid out as a grid, which pushed them out of a short window).

A place in the order is one number over apps and pins alike: an app's is the number of its link under the member's menu (`mymenu.js`), a pin's is the number of its `@MenuPin` link. `POST /api/mymenu { items: ["@app", "@user", "#post", ...], widgets: { handle: true | false } }` writes all of it in one go.

The widgets are the users the ledger lists under `@LeftMenuWidgets` (`widgets.js`), drawn under the menu's entries: AI Chats, Recently Created and Who to Follow, on for everyone (the value `on` of their link in that list), and Trending Posts, My Tasks Due, Recently Viewed, Saved, Upcoming Events and AI Usage, off until a member turns one on. The editor has a switch for each. A member's choice is for them on that site: a link from their own menu to the widget, after the menu's entries, whose value is `on` or `off`. `GET /api/widgets` reads them with what each shows. Upcoming Events is the member's upcoming events as the Calendar has them; a post that references Event RSVP says when it is with `@EventDate`, a setting that takes a day and time.

### Pins in the left menu

A member pins any user, or any post they can open, under the apps of their own left menu (Shervin, 12 December 2026). A pinned user shows its picture, its name and the number of posts it wrote. A pinned post is shown by its hashtag alone, wherever it is pinned, with the number of posts in the tree it leads to. A press opens it. Pins are added in the menu's own window (the cog): search users and posts there, and a pin is saved as it is added; taking one out is asked once more. Twenty-four at the most.

A pin is a link of the hidden type `@MenuPin`: from the user to the member, or from the member at the post. `GET /api/pins` reads them with their counts; `POST /api/pins { add | remove: "@handle" | "#hashtag" }` writes one.

### Credentials

`@Credentials` at `/credentials` (Shervin, 11 and 12 December 2026): a member's vault of sign-ins, for holders of `@SuperpowerOfIdeation`. Each credential is one link of the hidden type `@VaultEntry`, from the member to themselves, whose value is the whole entry (name, site, user name, password, notes) locked with AES-256-GCM (`vault.js`). The key is made from the site key and the lock is bound to the owner's id, so an entry copied under another member does not open. `@VaultEntry` is in `PrivateValues`: no value of it is served to anyone by any other route.

- `GET /api/vault` lists the member's entries: every field but the password and the notes, which are only told as present or not.
- `POST /api/vault { reveal: id }` opens one entry's password and notes, 60 an hour at the most; the id alone is logged.
- `POST /api/vault { add: [...] }`, `{ edit: id, ... }` and `{ remove: id }` write: an edit or a removal voids the old link, and an exact duplicate is not added twice.
- `POST /api/vault { read: text }` reads an export or pasted cells and says what it found (which column is which, how many, the first few by name) without keeping anything; `{ import: text }` keeps them, 2,000 at once and 5,000 in a vault at the most.

The columns are told by their headings (LastPass, Apple Passwords, Chrome, Bitwarden, a hand-made sheet) or by the usual order when there is none. No AI is shown any of it, an API key or a loop cannot open the vault, and the answers are never cached. On the page a password is not in the document until it is asked for: Copy puts it on the clipboard, Show writes it out for half a minute. A spreadsheet is brought in by pasting its cells or saving it as CSV. Sharing an entry with a project or an agent is not built.

### Drive, and a post as a sheet, a document or a presentation

Asked by Shervin on 12 December 2026 (`drive.js`). Drive is one page for a member's files and for every post they opened as a sheet, a document or a presentation.

- **Three apps open on a post**, each a view of its whole tree read from the ledger as it stands: Sheet (`/sheet/hashtag`, the members of a post and what each answered, for its author and administrators), Document (`/doc/hashtag`, the tree as one document) and Presentation (`/presentation/hashtag`, the tree as slides, one post a slide; arrow keys, the space bar, two buttons or a swipe). The presentation is the ledger's own app `@presentation`, which had no page until now.
- **Opening one is remembered.** The page says which app it arrived at and on which post (`/api/seen`); for one of Drive's apps the server writes a link of the hidden type `@DriveShortcut`: the member at the post, its number the app. One for a member, a post and an app, the first time only.
- **Under the post.** From then on the post shows that app as a button right below its words, for everyone who can open the post (the sheet only for who may open the sheet). A signed-in member is also offered the apps the post has not been opened with yet, more quietly: pressing one opens it, and so writes it.
- **In Drive** (`/drive`, `/api/drive`): the member's own shortcuts and the files they sent (the users they created under `@Image`, `@Video` and `@Audio`), newest first, with a tab for each app and one for files. A shortcut taken out is the member's own link voided, asked first; the post keeps its button while anyone else's link stands.
- **Six folders** (Shervin, 12 December, 4:43 pm): Drive opens on Users, Posts, Files, Sheet, Document and Presentation, each with how many it holds, and the newest of everything under them. Users are the users the member made (the site's texts and their own files left out), Posts every post they wrote, opened with one of the three apps or not. Inside a folder the rows are the same as everywhere in Drive, with the way back. `/api/drive?tab=users|posts|files|<app>`.
- **Forms** (Shervin, 12 December, 5:08 pm). A post that references `@Start` is a form: it is where the form begins, and the tree it leads to is the form. `@Forms` opens it at `/forms/hashtag`: the first step, how many steps there are and how many ask something, how far the reader has come, and every step as the tree has it now with what it asks (a choice, several, words, a number, a date, a link, files, or nothing but reading). Fill in the form walks it step by step, and which step comes next follows what is picked. Forms is the first of Drive's four apps that open a tree: forms, sheets, documents and presentations. Under a post that starts a form, the Forms button is shown filled to everyone; no other post is offered as a form, and opening one as a form keeps nothing. The Forms folder of a member's Drive holds every form they wrote and every one they opened; only an opened one can be taken out. `@Start` says so on the ledger.
- **Which apps Drive collects is a list on the ledger**: the users placed under `@Drive`, in the order of those links. Who opened what is hidden, as visits are; that a post has been opened as one of them is all a reader is shown.

### Calendar

`@calendar` at `/calendar` reads every date that bears on a member (`calendar.js`); nothing is written to make it. An **event** (Shervin, 13 December 2026) is a post that bears on the member and carries at least one date: it runs from its first date to its last, and is upcoming until its last day is over on the member's own day, so one still running counts. The number beside Calendar in the left menu is the member's upcoming events. The page has three choices, each with its number: **Upcoming** (the one it opens on, and the same number as the menu), **Past** and **All**. Under Upcoming an event that is over is not drawn at all, nor are the marks for posts written. `GET /api/calendar?from=&to=&show=upcoming|past|all&today=` answers the items and `counts`.

### AI Chats

`@AIChats` at `/aichats` (Shervin, 12 December 2026, 4:44 pm): the conversations a member started with AI agents, newest first. A chat starts with a post of theirs that references an AI app, a version of one, or a collection of them (all agents, every model, `@Auto`) and that does not itself answer an AI's post; a reply to an answer belongs to the chat it continues. The guides to connecting an agent (`agents.js`) are left out. `GET /api/aichats?n=&before=` gives each chat's first line of words, how many answers agents wrote under it, and which agents.

- **In the left menu**: the latest eight at the foot, above Recently Created (`['AIChats', 'foot']` in `leftmenu.js`), for a signed-in member on every page but the home page. A site or a member leaves it out as any entry, asked once more, and puts it back from the page.
- **The plus** opens the writing window with the reference to all the member's agents (`@AllAIAgents`, by the handle it has today) already in it.
- **The page** has two sections: every chat, and the agents themselves, each leading to the talk kept with it in Messages.
### How long a model has been out

Asked by Shervin on 13 December 2026. In New Post, the models under each AI app are listed with the most recently released first, and each says how long it has been out on the left of its information icon: "New" on its first day, then days (`1D`, `2D`), months from a month on (`1M`, `2M`) and years from a year on (`1Y`, `2Y`), counted on the calendar. Hovering over it shows the exact date. All Models shows the same age in its release column. The day is the ledger's own: `@ReleasedOn`'s link to the version, written from Artificial Analysis, else from the maker's list, else from the days looked up by hand in `models.js` (`RELEASED`), which are written once as @Shervin for versions that have none. Days count from the start of the release day (UTC). All Models lists rank, model, total score, release day, Arena score and prices; the Intelligence Index, Best Answer, cost per task, latency and output speed were taken out, since no model had any of them. Pressing a column's name orders the list by it.

### The AI menu of New Post marks what the post references

Asked by Shervin on 13 December 2026. In the AI menu of the writing window, whatever the words of the post reference has a green tick beside it, read from the words each time they change: an entry pressed is added and ticked, and a reference deleted from the words is unticked at once. A ticked entry pressed again is taken out of the post. An app's count is ringed while one of its models is referenced. The menu stays open while the words are edited.

- **The wider reference takes out what it covers, and says so.** Choosing `@AllAIAgents` takes the single apps out of the post (a model named by itself stays: it answers too). Choosing the entry that asks every model of every app takes out the apps, their models and `@AllAIAgents`.
- **The reverse is asked.** Choosing an app while one of those two is in the post, or a model while the second is, opens a question with two choices: remove the wider one and add this one, or keep the wider one, which includes it. Leaving the question changes nothing.
- What each entry is (an app that answers, all agents, every model) is said by the legend (`role`), from the ledger's own list of AI apps.

### The forms menu of New Post, and a form's settings

Asked by Shervin on 13 December 2026. The forms menu ticks what the post references, as the AI menu does, and stays open so several forms can be chosen. A ticked form pressed again leaves the post, with the settings that were only its own. Choosing to pick one while the post asks to pick several (or the reverse) takes the other out and says so.

- **A form's settings follow the words.** The panel under the bar is the settings of a form the post references. When that reference leaves the words, by the menu or by deleting it, the panel goes to another form the post still references, or closes. Each setting the post references is ticked, with its value where it has one.
- **A setting that takes a value is asked for first.** Pressing a setting placed under a data type (a number, a percentage, words, a web address, an email, a phone number, a day, a day and time, yes or no) opens a field for it in the panel, with OK and Cancel. Only OK adds it, whole, as `@Setting value` on a line of its own; what does not fit the type is refused there. Pressed again it shows its value, to change it or to remove the setting. A setting that takes nothing is added when pressed and taken out when pressed again.

### A post of several forms, answered together

Asked by Shervin on 13 December 2026. A post asks for every form it references, all on one step: a start that also collects words and a web address, a file with a description, a signature with a note, a choice with a number. The member goes on only when every part is given; where the step may be passed, it is passed with nothing or answered in full, never in part, and the step says what is still missing. The answers are kept together on the one link the walk writes at that post, in its value: one written answer as its own words, as before, and several as one value with a part for each (`answers.js`), which the member reads back in the walk and the post's author and administrators read in Agreements, the sheet and the history. What is picked among and a file that is sent stay links of their own. A signature given partway through a larger form counts for its agreement: the tree after that post is the agreement.

The list of forms was set right the same day, as him: `@start` is named Start Form and `@Event` Event RSVP; Text Upload left the list, because File Upload and Text referenced together ask for exactly that (a post that still references `@TextUpload` asks for those two); and View Per Start is no longer a form but a setting, offered under every form as Required is.

### A choice's answers, in place of the poll

Asked by Shervin on 13 December 2026. Poll is no longer a form. While a new post references Single Choice or Multiple Choice, New Post shows a list of answers under the words: each is new words, which become a post of their own written with the question, or the `#hashtag` of a post that exists, which is referenced as it is. The question leads to each, as any post that asks to pick does, and is answered by walking it. When the reference leaves the words the list goes with it, and comes back as it was. A post that references `@Poll` already keeps its one-press votes, and so does a request the server itself writes for an administrator to approve.

### The PayPal forms belong to a domain's own PayPal connection

Asked by Shervin on 13 December 2026. PayPal Pay and PayPal Invoice are offered in New Post only on a domain that has a PayPal connection of its own: one assigned to that domain's project on the Projects page, or one the site itself was set to use. A PayPal connection of the home site is not everyone's, as other connectors are. Where a domain has none, the forms menu says how to get them, a new post that references one is refused with the same words, and an invoice part walked there is held back and says so. `/site.json` says `paypal: true | false`.

### AI Response Delay

Asked by Shervin on 13 December 2026, as the first setting of AI Settings. `@AIResponseDelay` is a field of the `@AIHarness` profile with four choices: Instant (where nothing is chosen), 5 Seconds, 10 Seconds, 30 Seconds. A member chooses it where they edit their AI Harness (AI Usage, Edit). An answer to their post is asked for that long after the post; an app that stands in for one that could not answer, and the further parts of a team or a workflow, do not wait again.

### One model, several services

Asked by Shervin on 13 December 2026. A model is one user on the ledger, whoever serves it. Its maker is the app whose list of versions holds it. A service that is a route to other makers' models (`@OpenRouter`) **follows** each maker's model it answers with: a Follow from the route to the model's user, its value the id the route knows the model by (`meta/muse-ember-1.1:free`), written by the route the first time the model answers through it (`ai.js`, `routeFollows`). A model the route once made a second user for is taken off the route's list at the start, as @Shervin, and followed instead (`oneUserEach`); that user stays on the ledger with what it wrote. All Models lists the model once and says who offers it ("Offered by Meta, OpenRouter"), and it is found under each of them in the page's filter.

### Agreements, and the form that asks for a signature

Asked by Shervin on 12 December 2026 (`agreements.js`). A post asks for a signature by referencing the form `@AgreementSign` ("Agreement Sign"), which the ledger lists with the other forms under `@PostType`, so the New Post forms menu offers it like the rest.

- **Signing.** The post shows a Sign button and says under its words that it asks for a signature. Sign opens the walk on a signature box: the member's full name, shown as a signature in a hand, or a signature drawn by hand in the box, and the terms of signing with a tick to agree to them. The step cannot be passed: the walk goes on only once it is signed. A key, an agent or a loop never signs; the member does, signed in on the site.
- **On the ledger.** A signature is the link the walk has always written for an answer: Next, by the member, at the post. Its value is the full name; a drawn signature follows on a second line as the strokes of the pen (`M x y L x y ...`) on a sheet of 600 by 200. No picture and no file is made of it. Its time is when it was signed. Nothing is written unless the terms were agreed to.
- **Agreements** (`/agreements`). "Collected by you" lists the posts that ask for a signature which the member wrote or administers (as a task's administrators do), each with every signature on it: who signed, the signature, the name, when, and a mark where the post's words were changed after the signature. "Signed by you" lists what the member signed. An administrator of the site can also list every such post of the site.
- **The agreement is the whole tree** (Shervin, 12 December, 5:09 pm). The post that asks for the signature starts it, and every post the tree leads to after it is part of it. A member's agreement is **complete** once they have signed and gone through their way to its end: a choice leads to what they picked, so two signers may go through different parts. That moment is written once on the ledger, as the member's Drive shortcut at the post with `@Agreements` as its number, so nothing but the ledger says an agreement is whole.
- **In Drive.** `@Agreements` is the fourth app under `@Drive`: a complete agreement is in its signer's Drive, in a folder of its own, from that moment. Opening a page never puts one there, and it is not taken out of Drive while the signature stands.
- **One agreement** (`/agreements/hashtag`): the tree as its signer went through it, each post with what they answered, their signature, when it was signed and when it was complete, ready to print. Its signer reads their own; the author and administrators read any signer's. Until it is complete it says so, with a way to go on.
- **Taking one back.** The post's author, one of its administrators, or the member who signed can take a signature back, after being asked once more. It is voided on the ledger, which keeps both that it was given and that it was taken back; the agreement is then no longer complete and leaves the signer's Drive, and the post can be signed again.
- **Who reads a signature.** The member who gave it, the post's author and its administrators. A reader of the post is told only that it asks for a signature. The post's sheet shows the name, never the strokes.
- The terms of signing are a text of the site, on the ledger like every other text. They have not been reviewed by a lawyer.

### Recently Created

`@RecentlyCreated` at `/recentlycreated` (Shervin, 12 December 2026): the users and posts a member created themselves, newest first, with their total. The ten latest stand at the foot of the left menu, above Who to Follow, one line each: a user is its picture and name, a post the first line of its words with no hashtag. The title leads to the page, which has all of them.

- It is an entry of the ledger's menu list marked `foot` (not `site`), so it is on every site for a signed-in member, on every page but the home page. A site leaves it out as it leaves any app out; a member leaves it out with the x beside its title (asked once more) and puts it back from the app's own page. Either way it is a block link from the site or the member to the app, as for any entry.
- The texts of the site are users written in their writer's name by the server's own start; they are nobody's making and are not counted. `GET /api/created?n=&before=` is what both read.

### A post read before it is published

When a new post is named (the first press of Publish, where its hashtag is proposed and checked), one AI app its writer connected reads the draft and its photos, on the writer's own key, and names the particular things in it: products, companies, people, places (`ai.js`, `readDraft`; 11 December). Each is looked up: a thing of that name under `@RankedThings`, a user of that handle or name, a post of that hashtag. The window lists them, each marked On Mench or New user, with a tick. What is ticked is referenced in the post as it is published, each on a line of its own; one that is new is made a user first (`draftThings`, through the same `thingsMade` a ranking uses), by the model that read the draft. So a ranking that follows is handed the same users from the start, and every model answers with the same handles.

- Where the draft references `@AIRanking`, all are ticked. Otherwise only a thing Mench holds already is. The model that reads is not asked what the post is for (13 December).
- Who reads: the AI app the draft names first, when it is connected; else the writer's `@AIOrchestrator`; else the best scored model they connected.
- Never read: a reply, an edit, a limited post, a draft that holds a word its writer never sends, a draft once their budget is spent, and more than 60 drafts an hour. A member with no AI app connected sees nothing.
- The post can be published while it is still being read. A draft is read again only when its words change.
- The reading writes nothing on the ledger; what it took is said in the server's log, and is not yet counted against the writer's budgets.


(Named **Projects** on the ledger and on screen since 12 December 2026: see "Projects, and what assigning a connection to MENCH means" above. This part keeps the word the code uses.)

Workspaces (`pms.js`, 11 December) is what was called a company. It is in the fixed menu of Talk To Genie, and the workspace a member is in shows beside the name of Listings, Reservations, Ratings, Channels and Genie Billing, where it is switched.

- **Personal.** Every member has their own workspace, the one they are in until they choose another. It holds the connections they made and shared with no one, and is read by them alone. Choosing a connection's workspace, "Personal: just you" comes first.
- **A shared workspace** is a user placed under `@Workspaces`, or one a connection already imports for (Superhost Management is one). Its members are those placed under it by whoever made it or by an administrator, and whoever made it.
- **Switching** writes a hidden private `@WorkspaceNow` link to the member, whose number is the workspace (none, or their own id: personal). What Listings, Reservations, Ratings, Channels and Genie Billing read is the connections of that workspace. Monthly invoicing reads every workspace whichever one the member is in.
- **Make one** (its maker is its first member), **ask to join one** found by its name (a link the member writes saying so: the link written on signing up to a site is not a request), and **let in** or decline (asked once more) those who asked, for whoever made it and administrators.
- **Sharing a connection.** A connection can be shared with several workspaces: a link under `@PMSCompanyOf` for each, the first being the one it imports for. Shared with one, it is no longer its maker's alone. Taken out of one (asked once more), its members stop reading what it brought in; nothing it brought in is removed. Taken out of the last, it is its maker's own again.

`GET /api/workspaces?find=` → `{ now, list, asked, found, connections, canShare }`; `POST /api/workspaces { do: use | new | join | letin | decline | share | unshare, workspace, name, member, connection, confirmed }`.

### Genie Billing

Genie Billing (`billing.js` the arithmetic, `geniebilling.js` the ledger and the charges, `stripe.js` the connector; 11 December) is what each company Genie works for owes, the cards it is charged to, its invoices and what was paid. It is in the fixed menu of Talk To Genie.

- **Who is billed.** A company: the user a connection imports for (it becomes a workspace). Its members, the people who read its connections, see its billing, add and order its cards, and pay it.
- **What is owed.** For each property (a listing Genie was on for, not a unit of one it was on for too; a multi-unit's units earn for it): its stays' income before taxes, each night counted in the month it falls in, times the share of the month Genie was on, times its rate. The rate is 1.5% where a PMS connection brings the listing in, and 1.5% plus 3% where only a booking site connected straight does. Both are the numbers of the links of `@GenieBaseRate` and `@GenieNoPMSRate` under `@GenieBilling`, in hundredths of a percent.
- **Three months.** Last month (final), this month (a forecast: what is booked, with Genie taken to stay on to the month's end) and next month (booked so far), in each currency the stays were paid in. Then each property with this month's share, income and fee.
- **Stripe.** The newest Stripe connection an administrator made in Connectors is the account every company is a customer of. Without one the page says so and offers an administrator **Connect Stripe**; what is owed is shown either way. A test key is said to be one.
- **Cards.** **Add a card** opens Stripe's own page (Checkout, in setup mode): the card is entered and kept there, and Mench never sees its number. The order they are tried in (the default first, then the backups) is a hidden private link `@BillingCards`; the company's customer id at Stripe is `@StripeCustomer`. Removing a card is asked once more.
- **Invoices.** From the first of a month, the month before is invoiced: a post written by Genie Billing, one a currency, limited to its company, saying what it owes property by property and referencing `@GenieInvoice` with "2026-11 CAD 19.50". An invoice is made once; a fee below 0.50 is not invoiced. An administrator can make last month's now.
- **Charges.** The default card is tried, then each backup, until one is taken; each try is sent once (Stripe keeps its idempotency key). What came of it is a hidden `@BillingPayment` link at the invoice. A charge is made when a member presses **Pay now** (asked once more, with the amount), or by itself when the invoice is made if an administrator turned on **Charge invoices automatically** (`@GenieAutoCharge`; off until then, and turning it on is asked once more).
- **The menu's number** is the company's invoices still to be paid.

`GET /api/geniebilling?company=`; `POST /api/geniebilling/card/start { company }` → Stripe's page; `/card/done { company, session }`; `/card { company, card, do: default | up | down | remove, confirmed }`; `/pay { company, invoice, confirmed }`; `/admin { auto, confirmed }` or `{ make: true }`.

### Ratings: ranked by when they came, and read for what lies behind them

The Ratings app (born `@Channels`; `portfolio.js`, `ratings.js`, `ratingsread.js`; 11 December) counts the guest ratings of the listings Genie is on for.

- **Ranked by when they were received.** The latest rating is number 1, the one before it 2, and so on. The rating is the average of the latest 100. A line in the list says where those end; the ratings under it keep their numbers (101, 102, ...) and are shown as no longer counting.
- **Three windows.** Last 10, last 100 (the default) and last 1,000, each with what it comes to; choosing one moves the line (`?window=10`).
- **The spread.** A bar for each rating 1 to 10, as high as how many of the latest that count got it (a 7.5 counts as a 7). A press on a bar opens those ratings in a window.
- **Perfect and imperfect.** A perfect rating is a 10 out of 10; everything else is imperfect. How many of the latest that count are each stands at the top, and a press on one shows those ratings; the two are the first choices of the rating filter.
- **Filters.** A channel, a connection or a property narrows which ratings are ranked: the latest of them is number 1 and the window is the latest of them. A rating (`min`: this and up; `below`: under this; `min` and `max`: between the two, or one rating when they are equal), a pattern, or "with a suggested task" narrows what is shown, and every rating keeps the number it has, so the ones that still count are seen among those that fit.
- **Tied.** Each rating names its property, its reservation and its guest, as links of its review; the page says how many are tied to no reservation or guest.
- **Read.** A run the member starts reads every rating not read yet, the latest first. One with no words is not sent to an AI: a 10 has nothing to do, and one below 10 is mapped to "No reason given" with the task to ask the guest. One with words is read by an AI app the member connected, on their own key, eight at a time (`ai.converse`: their budgets, guardrails and rests hold).
- **Patterns.** What lies behind a rating is mapped to the users the ledger lists under `@RatingPatterns` (twenty to begin with: cleanliness, check-in, noise...; place another there and it is offered like the rest). A reason is a link of the hidden type `@RatingReason` from the rating to its pattern: 1 praised, -1 lacking, and why as a private value. The Patterns tab adds them up: how many ratings found each lacking, how many of those are among the latest that count, and the tasks suggested for it.
- **Suggested tasks.** A rating below 10 always gets at least one. Each is a post written by the Ratings app that answers the rating (`+#`), references `@RatingTask` and its pattern, names the property, the reservation and the guest, and is limited to the rating's connection, as the rating is. It is a suggestion, not a task: **Make it a task** adds `@todo` and gives it to whoever pressed; **Dismiss** (asked once more) sets it aside with a link of the hidden type `@RatingTaskDismissed`, voided to bring it back.
- **What a reading took** is said by the model that read, in a post private to the member, with its tokens and cost: so a budget counts it.

`GET /api/channels?window=&min=&max=&below=&pattern=&feel=&todo=` the list; `GET /api/channels/one?rating=<hashtag>` one rating in full; `?tab=patterns`; `POST /api/channels/read {}` starts a reading (`{ stop: true }` stops it); `POST /api/channels/task { tag, do: make | dismiss | restore }`.

### Channels

**Channels** (`portfolio.js`, `exposure`; 11 December) shows how far the listings Genie is on for are seen. Its number, on the page and beside it in the left menu, is every live channel of every one of those listings, added up: a property live on Airbnb, Booking.com and Vrbo counts three.

- **The page is a grid** (11 December, 6:48 pm): one slim line a property, one column a channel with its name upright (Airbnb, Booking.com, VRBO and the listing's own website first, then the rest by how many listings are on them). A cell is a dot: green live, orange live and needing attention, red connected and not live, a dash where the property is not on that channel; beside it the rating there out of 10 and, in brackets, how many ratings made it. Each line says how many of its channels are live and how many need attention, and two lines at the top add every listing up.
- A **property** is a listing Genie is on for that is not a unit of one it is on for too. A channel a unit is connected to counts for its property, once.
- A channel on a property is **live** when the listing is connected to it and is active in its PMS and listed on its channels; **not live** when it is connected but inactive or unlisted; **quiet** when it is live and no reservation came from it in 90 days and none is ahead. Quiet is read from the reservations, not said by the PMS: it marks a channel to look at.
- Each channel shows its page there, its rating (the average of that property's guest ratings from that channel) and, in its tooltip, when it last brought a reservation and how many confirmed stays are ahead. Channels other properties are on and this one is not are shown dashed.
- Above the list, each channel over every property: live, not live, quiet, not on it, stays ahead, rating.

The app's user is born `@ListingChannels`, because `@Channels` is the birth of the kind the booking sites are listed under (its page is Ratings). `registry.rehandle` gives it the handle `@Channels`, so its address is `/channels`, where no user and no post holds that name.

### The left menu

**The left menu is the users the ledger places under `@LeftMenu`, in the order of the numbers on those links** (`leftmenu.js`; 9 December). The page holds no list of its own. Open `@LeftMenu` and every entry and button of the menu is there; open any of them (All Agents, say) and `@LeftMenu` is among the users it is placed under. So the menu is changed on the ledger: place an app under `@LeftMenu` and it is offered, take it away and it is gone from every menu (its page still opens by its address), change the number on its link and it moves, rename it or change its cover and the menu follows.

What the link that places an entry says (its value) decides whose menu it is in and which part of the menu it is. Words are separated by commas; with none, the entry is in the menu of everyone who can open it.

| The link says | The entry |
| --- | --- |
| nothing | is in the menu of everyone who can open it: Search, Notifications, Messages, Saved, Tasks, Apps |
| `follow` | is in the menu of a member who follows it, and of everyone on a site that follows it. Every other app that is a page of its own is listed this way (All Agents, Connectors, Feed, AI Usage and the rest), so the list holds every entry a menu can have |
| `no bar` | is left out of the short bar at the bottom of a phone (Saved) |
| `profile` | stands for the member's own profile (`@MyProfile`): shown under their own name, leading to their own page |
| `button` | is the big button under the menu, for a member (`@NewPost`, born `@NewIdea`); with `visitor`, the one a visitor sees (`@login`); with `admin`, an administrator's second one (`@NewUser`, born `@NewSource`) |
| `fold` | is the control that folds the menu to its icons (`@FoldMenu`) |
| `foot` | is listed at the foot of the menu (`@WhoToFollow`) |

Who is offered an entry is the ledger's to say too. An entry of everyone's menu is not offered to a visitor when the ledger keeps the app for members (`@RequireMemberApps`). An entry had by following is in the menu of the member who follows it; on a site that follows it, it is in the menu of everyone there who may open the app: members where it is under `@RequireMemberApps`, administrators alone where it is under a superpower. A site or a member that blocks an app leaves it out of their menu. The server writes the list once, as `@Shervin`, and afterwards only adds an app that becomes a page of its own: what is taken away stays away. A ledger without the list falls back on the six entries the page used to hold.

**A member's own menu on a site** (`mymenu.js`; 11 December). In the open menu a cog stands beside the fold (`@FoldMenu`, named Minimize Menu). It opens a window on the menu the member has, the site's until they make one, where they search the apps to add, take entries out and put them in order. Saving writes a user of its own, as the member: named after them and the site ("Shervin talktogenie.ai Left Menu"), placed under `@PersonalLeftMenus` and under the site's user, with each app placed under it by a link whose number is its place. From then on that list is their menu on that site, followed by their profile; the big button, the fold and the list at the foot stay as `@LeftMenu` has them. Each site has its own. "Use the site's menu" voids the entries (asked once more first) and keeps the user for the next one. What can be added is every app the member can open at an address of its own.

**The menu keeps its width** (11 December). Open or folded is one choice for every page, kept in the browser, and only the fold changes it: opening Tasks or Messages does not. Their second menu starts folded beside an open first menu and open beside a folded one, and the reader's own choice is kept for each of the two. At 960 pixels and under the first menu is its icons, and on a phone it is the bar at the foot.

The other menus were on the ledger already: the entries of a profile and of a post (`@SourceMenu` and `@IdeationMenu`), every three-dot menu (the lists under the ledger's dropdowns), the lists of Tasks (`@PendingTasks`, `@CompletedTasks`, `@ArchivedTasks` under `@tasks`), the groups of Connectors (`@ConnectorGroups`) and the ranges of AI Usage (`@TimeRange`).


Five pages this code needed had no user. Three were written as users of the platform (`registry.js`): `@saved`, `@moderation`, `@pass`. Two existed and were only placed under `@apps`: `@Search` and `@Media`. A page that has no user is not built: writing a post is a window over the page you are on, not an address.

An app takes precedence over a post with the same name, as it did on the old platform. What is not a page is not on the ledger: `/api/...` is how the web app talks to the server, and files such as `/app.js`, `/robots.txt`, `/healthz` and `/site.json` are read by programs.

## What things are called

The ledger is the source of truth for names as well as for content. A part of the site that stands for a user on the ledger shows that user's own name, cover and description, read live: the search page is `@Search`, the stats page is `@stats` ("Interactions"), the button that signs in is `@login`, the way out is `@logout`, "See More" under a list is `@SeeMore`. Rename one on the ledger and every open page follows within seconds, with no deploy. The code holds the ids it has to find (`LEDGER` and `WORDS` in `server.js`), never what they are called. Because a word is kept by its id, a handle changed on the ledger is followed like a changed name, and the addresses a page builds use the handle of the day.

Every icon the page draws is a user's cover too. An app, a field or a person shows its own; an icon of the interface (a lock, a check, a cross) is the cover of the user born `@Icon` and the icon's name (`@IconLock`, `@IconCheck`), listed under `@Interface`, which is placed under `@Legend`. Change a cover there and the icon changes on every page. `npm test` fails when the page asks for an icon that has no such user in `registry.js`.

The same holds for structure. `/stats` is `@stats` as the ledger lays it out: the parts it lists (Chain Nodes, Chain Links, Chain Voided), what each part lists, in the ledger's order (the number on the listing link, and among equal numbers the newest link first), with the forms under posts and the groups under users. How often the page refreshes is the value the ledger keeps for `@stats` under `@PlatformDefault`.

The two menus are the ledger's as well. A profile's is `@SourceMenu` ("User Menu") and a post's is `@IdeationMenu` ("Post Menu"): the entries each lists, in its order, under their own names, covers and descriptions. What an entry holds is what the earlier platform listed under it:

| Menu | Entry (handle, name today) | What it lists |
|---|---|---|
| User | `@posts` Prompts | The posts the user wrote |
| User | `@Ideas` Ideas | The links between two posts the user made |
| User | `@Mentions` Mentions | The posts that reference the user |
| User | `@Views` Views | What the user did on posts, and what others did that names the user |
| User | `@users` Players | The users this user created |
| User | `@Followings` Followings | The users this one is under, with the value of each link |
| User | `@Followers` Followers | The users under this one |
| User | `@Follows` Follows | Links between two other users that this user made |
| Post | `@Quoted` Replies | The posts that link to this one |
| Post | `@Quotes` References | The posts this one links to, in the order its author gave them |
| Post | `@Mentions` Mentions | The users it references, with what each reference says |
| Post | `@Views` Views | What people did on it |

An entry is asked for by its handle (`/@handle?tab=Followers`, `/hashtag?links=Quotes`), and the types inside it are offered as filters. Which entry opens first is the ledger's to say too: `@SourceLoadingOrder` for a profile, `@IdeaLoadingOrder` for a post. Add an entry to a menu on the ledger and it appears only once the code knows what to list for it; remove or reorder one and the pages follow.

`GET /api/legend` answers the words a page borrows. They also travel inside the page itself (`window.MENCH_WORDS`), so a menu is named from its first moment.

`/about` explains Mench on one page, with parts to jump to. Its numbers, the names of the kinds and types, the newest chains and the sequence it offers as an example are read from the ledger.

`registry.js` lists the few users the platform needs to exist (the user of a new app, for one). The server writes one, as the site's own user, only when the ledger has never held that handle. After that the ledger decides: a user renamed or removed there is not put back.

## One press: like, save, reply, follow

The number beside each button, and each number on a user's row, opens the first eight of what it counts, there in the list, with the way to the whole list (`GET /api/peek?post=|user=&what=`). Replies, followers, followings and a user's posts are for everyone. Who liked, saved or viewed a post is for its author and administrators; anyone else is told the number alone.

Under every post there is a row named by the ledger's own types: Public Reply, Vote Up, Save. A member's press writes a link of that type, and pressing again appends its void. On a profile, Follow places the member under the user, the way the ledger has always placed a follower; Subscribe, Mute and Block are in the profile's dropdown. **In a list of users, Follow stands beside each real person the reader does not follow yet**, just left of the row's menu (9 December): a real person is a member of the group `@ActiveSubscriber`, that is, placed under one of the lists it holds (`@ActiveUsers`, `@EmailOnlyNoSMS`). One press follows in place; a visitor is taken to sign in.

| Press | What is written |
|---|---|
| Vote Up | the member → the post (`user_in` the member, `post_out` the post) |
| Save | the member → the post (`user_in` the member, `post_in` and `post_out` the post). `/saved` lists them. |
| Follow, Subscribe, Mute, Block | a link with the user above and the member under it |
| Reply | a post like any other, whose text names the post it answers with `+#` (Public Reply) |
| Report | a post the reporter writes with `?@handle` or `?#hashtag`, limited with `:@` to the users under `@SuperpowerOfIdeation`. Administrators read them at `/moderation`. |

- **Who sees what.** Public replies and community notes are read by everyone who can open the post; the rest of a post's Replies entry stays with its author and administrators. Who follows whom (the Follow type alone, without values) is public on a profile, with the two counts; every other link there stays private.
- **Mute and block.** A member does not meet the replies of people they muted or blocked. Blocking ends the following both ways, and the blocked cannot follow again or reference the blocker's posts.
- **Not membership.** The links a member places on themselves with a press never count as being in a group, so following a group does not open what is limited to it.
- **Views open on Start.** A list of views opens on the Start type when there are any, with All beside it.

## Managing by hand

A user, a post or a link carries a dropdown where the reader may change it. The dropdowns are the ledger's own: the eight lists under `@Dropdowns` (`@SourceDropdown` for a user, `@IdeaDropdown` for a post, and the six for a user or a post met inside a link), each shown under its own name and picture. The page offers the entries this code can carry out, in the ledger's order and under the ledger's names:

| Entry | What it does |
|---|---|
| `@SourceEditor` User Editor | Handle, name, picture and words of a user. Opened on a link between two users, it also holds that link's type, value and number. |
| `@IdeaEditor` Post Editor | Opens the post in a window over the page. A post's references to users and posts are written in its text, and that is where they are changed. |
| `@TreeMap` Tree Map | The whole tree a post leads to, nested in the author's order, in a window. A post reached from two places sits under the first and is named again under the second. For the post's author and administrators. |
| `@Unlink` Unlink | Voids a link between two users, or a view. |
| `@SourceDeleted` Deleted Users | Removes a user: every link it has is voided, then the user. |
| `@DeleteIdea` Delete Post | Removes a post: every link to it and from it is voided, then the post. |
| `@DuplicateCopy` Duplicate | Opens a copy to finish before anything is written. A post opens in the writing window with its text as it was typed; a user opens in the new-user window with its picture and words, its name ending in "copy". Saving writes a new post or a new user. A post: for its author and administrators. A user: for administrators. |
| `@history` History | Opens the ledger page on what the dropdown is about: every chain that names that user or that post, or the chain of that link, shown whole. For administrators (see "The ledger page"). |

On a profile's Followings and Followers an administrator also has a box to add with: `@handle` links a user that exists, a name makes a new user first (handle from the name, the plain picture), and the type is any type of link between two users.

Nothing is edited in place. A change is a new version that voids the one before, a removal is a void, and each is appended through `mench.append()` by the member who did it, in one transaction. The ledger keeps all of it.

- **Who.** An administrator may do all of it. A member edits their own name, handle, picture and words. An author edits and removes their own post. The server decides again on every request.
- **Removing a user.** An administrator, or whoever made that user themselves (a photo they sent, say). The one who made it may remove it only while it is not a member and nobody else has linked to it: once another person's post shows that photo, only an administrator can take it away. Nobody else is offered the removal or told what it would take.
- **Asked first.** Every removal, of a user or a post, opens a window that says what goes with it, and the server refuses a removal that does not say it was confirmed.
- **Kept safe.** Every handle can be changed: the code finds the users it needs by id, or by the handle each was born with, never by the handle it has today. A site, a user that types chains, a user the code finds by its id, and a user who still has posts are not removed. A removal that voids more than 25 links asks for the name to be typed, and one removal voids 3,000 links at most. A member's contact is shown as private and is never changed here.
- **Pictures.** An emoji or icon classes for everyone; the https address of an image for administrators.

### The value on a link

A link carries a value only when a user is on it.

- **A post and a user.** When a line of a post starts with a reference to a user, the rest of that line is the value of the link: `@Ada plays the lead` links the post to `@Ada` with the value "plays the lead". The post lists it beside the user under Mentions, and the user's profile lists it on the post's card.
- **Two users.** The value is typed when the link is added, in the box beside the type.
- **Two posts.** No value: the posts themselves say everything. Whatever follows a `#reference` on its line stays text and is never stored on the link.

A value is changed from the row of its link, not from the user or the post on its own. The User Editor opened on a profile has no value in it; opened from a row that is a link, it carries that link's value under the user's fields (an administrator). For a link between two users the new link voids the old one. For a post's link the value is written into the post's text, on the line that references the user, and saved as an edit of that post, since a post's links are what its text says. An author changes the values of their own post in the Post Editor, on those lines. A private value, and a value of a limited post, is never shown or changed here.

### Many at once

On any page that lists users or posts an administrator has a **Select** button at the foot of the window. While selecting, a press on a row picks it (a second lets it go, "All on this page" picks every row), and one action is chosen for all of them. What can be chosen is read from the ledger: the entries of `@PlayerApps` for users and `@IdeaApps` for posts that this code can carry out, in the ledger's order and under the ledger's names, followed by the removals and the unlinking of the dropdowns.

| On | Entries carried out |
|---|---|
| Users | Following Add, Following Remove (place under a user, take out from under it), User Title Replace, Add Prefix, Add Postfix, User Cover Update All, Update If None, Replace, Deleted Users |
| Posts | Post Link Users, Post Unlink Users (a reference to a user, written into each post's text or taken out of it), Delete Post |
| Rows that are links | Unlink |

The other entries of those two lists are on the ledger and not carried out yet, so they are not offered. Each selected user or post is changed by the same function, and the same rules, as one at a time: its own chain, by the administrator who did it. What could not be changed is named with the reason and the rest goes on. A removal of many asks for their number to be typed. One request takes up to 200 (`POST /api/manage/bulk`).

A user in a list carries its counts as a post does: followers, following and posts, each under the ledger's name for it. A visitor's counts are of Follow links, which everyone may see; an administrator's take in every type, as their lists do.

## Staying current

Nothing the site shows is written into the code or kept for long. Every page and every API answer is read from the database when it is asked for, so a chain added through `mench.append()` from anywhere (the site, a script, a database client) is on the site at the next request.

- **The pulse.** `GET /api/pulse` answers with the id of the newest chain and the number of rows ever written to the `mench` tables, as PostgreSQL counts them. An appended chain moves the first part as soon as it is committed. A change made straight in a cache table, or a `mench.rebuild()`, moves the second within about ten seconds, because PostgreSQL publishes those counts in batches. The server reads the pulse once a second at the most.
- **The server's memory.** The few things the server holds in memory (each site's name and pictures, the tree of link types, the totals on `/stats`, a profile's counts) are dropped when the pulse moves and read again.
- **Open pages.** Every five seconds an open page asks for the pulse. When it has moved, the page reads its content again and, if the answers differ, shows the new reading in place: a new post appears, a removed one leaves, a renamed site changes its name in the menu. The reader keeps their place. A page someone is writing on is left alone, and a list lengthened with "Show more" keeps its rows and offers the latest instead.

One limit: an email address or phone number is found at sign-in in its one plain form (lower case; a phone number with its country code), so one typed straight into the database in another form is not found.

## The apps of the old platform

The 2017 to 2026 platform had some eighty apps, each a user under `@apps` with a PHP view of the same name. `/apps` lists them from the ledger with where each stands here: live, ready to build, waiting on a named piece, or to retire. Members see the live ones; the administrators see all of them. The table that says where each stands is `APP_STATE` in `server.js`.

**Apps and connectors are apart** (12 December). An app that needs a connection to something outside Mench is a connector: it is in Connectors alone, and `/apps` (the App Store, and the apps offered for the menu) leaves it out. That is every AI app that speaks to an outside service (ChatGPT, Claude, Gemini AI, Grok, listed in Connectors under AI Models) and any app placed in one of Connectors' groups (under `@ConnectorGroups`). What works on Mench itself stays an app: stats, sheets, messages, All AI Agents (which asks the member's own connections). This is a rule in `api.apps`, so an app that becomes a connector leaves the App Store by itself; its page and its place on the ledger stay as they were.

**A hidden app is on no shelf** (Shervin, 13 December 2026). An app placed under `@HiddenApp` is not shown in the App Store, to an administrator either, nor found among the apps in Search; it is still an app, opened at its address, and the ledger lists the hidden ones under `@HiddenApp`. Hidden because the site needs them: `@Home`, Login, Logout, the editors, `@Post`, `@FirstSteps` (where a new member lands), `@TreeMap` (the tree a post opens), `@JSON`, `@pass`, `@up`, `@community`, `@Media`, and Duplicate Users (the users that share a name, an email or a phone number, for an administrator). Removed the same day, with their pages and their users: Duplicate Posts, Icon Search, Tree Lister and List (`/list/hashtag` was the sheet at a second address).

Two are back as they were addressed before: `/json/hashtag` answers a post and everything it leads to as JSON, each post once and in reading order, and `/doc/hashtag` shows the same as one document.

`/sheet/hashtag` is the sheet of a post (`/list/hashtag`, its second address, left with the List app on 13 December 2026): its members down the side, its columns across the top.

- **Members.** The eight limits that open or close a post decide who is on its sheet: went through all or any of these posts (`:#`, `;#`), or not (`.#`, `,#`); is under all or any of these users (`:@`, `;@`), or not (`.@`, `,@`). With no limit, the members are whoever went through the post. "Went through" means one of the view types the ledger lists as interactions (start, next, reply, skip).
- **Columns.** A user that pins the post supplies them: each user listed under it is a column, and so is each post that mentions it. With nothing pinned, the columns are the posts the post leads to and the users it mentions. A column whose user is under a kind of number (dollars, a percentage) adds up.
- **Cells.** Under a user: a mark, a value or a link. Under a post: a mark for having gone through it, the written answer, the options chosen, or the text of a post the member wrote in answer.
- **Who may open it.** Administrators see the whole sheet. The post's author sees the members and the columns that are posts, with the answers to their own posts and the answers given inside their own sequences; what a member has under a user is not shown to them. Anything under the email and phone fields, and any private value, is only ever reported as hidden.

The count of views on a post opens the list of its views for the post's author and the administrators: who, when, the type of view and what was answered. A profile has the same list, turned the other way: every view that member made.

## Search

Search runs on PostgreSQL's own text indexes; no outside search engine is involved. `GET /api/search?q=` answers with people and posts, and `full=1` with whole cards.

- Three passes for each, cheapest first: the name itself (exact, then starting with what was typed), the words in names and titles, the words in bios and in the text of posts. Every word typed may be the start of a longer one, so results follow the typing.
- `mench.words()` splits a joined name into its words, so "atlas camp" finds `@AtlasCamp`.
- **The values on links** are searched too (11 December): a word found in a value finds the post the value is on, or else the user it was written to, so an imported listing is found by its nickname ("2903" finds the listing whose nickname holds 2903), a task by its due date, an invoice by its amount. The result shows the field and the value it was found by. Every word of three letters or more must be in one value; when no one value holds them all, a result whose values and name hold them all between them is kept. A word is found where a word starts, or where letters turn to digits ("2903" in "VAN2903"), never in the middle of a number or a key. This reads the index on the words inside values (`chains_value_like`, `pg_trgm`), through the ledger's own two connections, and stops after 2.5 seconds.
- **Who finds what by a value** (Shervin, 13 December 2026). A value any list shows: everyone. A member's email or phone: an administrator (a holder of `@SuperpowerOfIdeation`) for every user; anyone else for themselves and for the users they made. What a connection brought in: an administrator for every connection; anyone else for the connections they read in the project they are in. A credential, a key, a passkey, a draft, a vault entry and what is kept on a Follow of an app: nobody. The wider reading is for a person signed in on the site: an API key, a loop and an AI app search as a visitor does. A phone number is found by its digits however it was typed or kept (`604-555-0123` finds `+16045550123`). An email inside a longer public value does not find its user for anyone but an administrator.
- **Private values stay private.** A value no list shows (contacts, keys and secrets, everything under `@PrivateValues`, follows) is never matched. The exception is what a connection brought in (its data fields): those are found by the members who read that connection in the workspace they are in, and an imported listing, booking or person found this way shows its title and opens in its own window, as in Listings, Reservations or People. An email or a phone number written as an ordinary value is not matched either, so search is no way to look people up.
- `@` in front looks at people only, `#` at posts only, and a number finds the user or the post with that id.
- When almost nothing is found, names spelled nearly the same are offered. This uses the `pg_trgm` extension where the database has it, and is skipped where it does not.
- Posts are chosen first and checked for access after, so a post with a limit is found only by its author and the administrators.

The function and the indexes are in `db/schema.sql`, and the server creates them at its start if they are missing.

## Who sees what

| What | Who |
|---|---|
| A profile, its open posts, the open posts that mention it | Everyone |
| A post with a limit on it (`:@`, `;@`, `.@`, `,@`, `:#`, `;#`, `.#`, `,#`) | Its author and the administrators. Checking a reader against the limit is not connected yet. |
| The other entries of a profile's menu: Ideas, Views, Players, Followings, Followers, Follows | That member and administrators. They hold what a member did and the values kept about them, so the site keeps them closed although the ledger asks no superpower for them. |
| A post's References and Mentions | Everyone who can open the post |
| A post's Replies and Views | Its author and administrators. The ledger asks the Ideation superpower for Replies; Views name the members who came. |
| A member's email and phone | That member alone, on their own profile |
| Changing a user, a post or a link | See "Managing by hand" |
| What the ledger holds, and its latest chain (`/history`) | Everyone |
| The ledger chain by chain, and one chain shown whole (`/history`, `/history/123`, `GET /api/chains`) | Administrators. On the ledger `@history` sits under the Administration superpower. A private value, and anything under the email and phone fields, stays hidden there too. |

## Signing in

A member types the email or mobile number on their account and receives a six-digit code by email or text. A phone number is the same number however it is typed or kept (13 December 2026): with or without the `+`, with or without the `1` of a North American number, with spaces, brackets or dashes. A code asked for with one spelling signs in with another.

No two users hold the same email or phone number. On the ledger that rule is `@UniquePerUser`, a user that `@EmailAddress` and `@Phone` follow; any field that follows it later holds values no two users may share (`unique.js`), and a value another user holds is refused with "already registered". Users that share one today are listed for an administrator on Users with the Same Name (`/sourceduplicates`), by who they are and how many links each has, never by the value: each group would be merged into the user with the most links, and nothing is merged until that is approved. The code lasts ten minutes and five tries. The answer to "send me a code" is the same whether or not the address belongs to anyone.

Someone new begins the same way. The code goes to the address they typed. With the right code nobody is signed in yet: the page asks for the rest of the profile (a name, and if they like a handle and a few words), and the account is made from that. What is written is what the earlier platform wrote when a member joined: the user, created by `@Guest`, with a picture drawn from the ledger's own `@AnimalIcons` and a handle made from the name; the address they proved, under `@EmailAddress` or `@Phone`; their place under `@ActiveUsers`; and their place under the site they joined on. A text goes to a number in any country Twilio is allowed to reach. Texts to numbers that are not members' yet are rationed by where they go: outside North America six an hour to one country and three to one range, which is how SMS-pumping fraud is kept from running up a bill. `SMS_COUNTRIES` limits new numbers to the listed calling codes, and `SMS_BLOCK` lists prefixes never texted.

An email goes out from the site it is sent for. Each site keeps its own address on the ledger, as the value of the link that places it under `@EmailUs`, so a code asked for on atlascamp.org comes from that site's address, under that site's name. Amazon SES sends only from addresses it has verified: when it refuses a site's address the same message goes out from the default (the home site's own address under `@EmailUs`), and that site's address is left alone for an hour. Verify an address in SES, or change one on the ledger, and it is used from the next message on (`mail.js`).

A direct message (a chat of two members) is also sent on to the other member by email, as it was written, from the site it was sent on, with a link to the chat. A member with no email address on the ledger gets none. Messages in a group chat are not emailed. A member stops them by muting the sender.

An app that runs beside Mench and reads the same ledger signs its readers in through Mench (`pass.js`). It sends them to `/pass?to=<its host>&state=<a number it made up>`; a member signed in here is sent on to `https://<its host>/auth` with a pass, a note this server signed saying who they are, made out to that host and good for one minute. The app checks it with the public key at `/pass/key` (an Ed25519 key worked out from the site key, so there is nothing more to keep). A pass is made out only to `app.` in front of a site's own domain, or to a host the ledger lists under `@PassHosts`: the value of the link that places a site there, written by an administrator (until 12 December 2026 the setting `PASS_HOSTS`, which nothing reads any more).

Leaving goes through an address, `/logout`. The server removes the session there (the page cannot reach that cookie) and sends the reader to the home page of the site they are on. A link on someone else's site cannot sign a member out.

## Private values

Nothing on the ledger is encrypted (Shervin, 10 December 2026). The ledger is not published: the database stays private to whoever runs it, so every value is written as it reads, and users and posts are indexed and searched in one way. What is nobody else's to see stays private because the server never shows it:

- **The fields and link types whose values are private** are the users under `@PrivateValues`: a PMS's credentials and what a connection keeps on itself, a member's API keys, drafts and passkeys, and (in the code) every field and kind of the model an import writes into. A member's email and phone, and a key on a Follow of an AI app, are kept the same way. A value under one of them is never shown in a list, the history or a download; the code that needs it reads it for the member it belongs to.
- **A limited post** is given only to its author and the members its limits name: its words, the values of its links and its files. Its hashtag is made at random. A search finds its words only for a reader who may read it.
- **The fingerprint.** A record an import brought in, and the member an API key belongs to, are found again by a keyed digest kept as the link's number (`sitekey.blind`). The key is the site key, the setting `MENCH_SITE_KEY` (until 12 December 2026, row 0 of the table `mench.keyring`, which a start drops once the setting holds the same key). It also signs sessions, sign-in codes and the passes of apps beside Mench.
- **Files of a limited post** are kept encrypted in the store of files, which is a public bucket, and handed only to a reader who may open the post.

Until 10 December 2026 these values were encrypted on the ledger (`enc:1:...`, AES-256-GCM under a key of each member or connection) and every chain carried a hash. The first start of the server after that drops the hash (`db/nohash.js`), opens every encrypted value and writes it back in place (`db/unseal.js`), places the fields whose values were encrypted under `@PrivateValues`, and deletes the member keys once nothing is left. It looks again two minutes and a quarter of an hour later, for whatever the server it replaced wrote meanwhile.

## Moving the old ledger over

```bash
psql -d <db> -f db/schema.sql -f db/migrate_legacy.sql   # in a database that holds the three old tables
```

## Try the database

```bash
createdb mench_scratch
psql -d mench_scratch -f db/schema.sql -f db/schema.test.sql
```

The last block of the test must be refused ten times, and the ledger must be unchanged afterwards.

## Licence

GNU Affero General Public License v3.0, the same as the previous code base. See `LICENSE`.
