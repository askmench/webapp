# The ledger, and what stands on it

How a source, a note and a link are written, read, changed and counted, whatever the app. What Mench is, in full: https://mench.com/about

## Reading the ledger

**A number in place of a name**. A user opens at `/@` and its handle or its id, a post at `/` and its hashtag or its id: `/@43017` leads on to `/@Guesty`, and the page replaces the address with the name the ledger gives today. A handle and a hashtag always hold a letter, so a number is never one. `/profile/<id>` and `/post/<id>` lead the same way, and so do `GET /api/user/<id>` and `GET /api/post/<id>`, which answer `{ moved: <the name> }` as they do for a name a user or a post had before. A post its reader may not open is not named: it shows as limited under its number (`api.user` and `api.post` in `server.js`).

`mench.chains` is the ledger. Its `id` is the identity of whatever the chain created (user 1 is chain 1), so ids are never renumbered and have gaps. The view `mench.ledger` adds what a reader expects to see: `position`, counting every chain from 1. No chain carries a hash (the ledger is not published, so nothing has to be proved to anyone). What keeps it is the database itself: a guard refuses to change or delete a chain once it is written, and one function, `mench.append()`, writes every chain, one at a time.

A chain has thirteen columns. The last, `app`, is the app it was written through: the id of a user under `@apps`, or 0 for none, which is every chain written before that day and what the server writes at its own start. `mench.append_via(app, ...)` takes the app first and then what `mench.append()` takes; `mench.append()` is the same with no app. An app that is not a user is written as 0 and never refuses a chain. Like every other column but a sealed value, it cannot be changed once written.

**A chain is a source, a note, a void, or a link of a type that stands under one of the four kinds** (`@Follows`, `@Views`, `@Mentions`, `@Ideas`). The database refuses every other (`mench.typed` in `db/schema.sql`, code `MT001`), so a new type of link is placed under its kind before the first link of it, a hidden one too. A type stays where it is for as long as a link of it stands (`MT002`). Removing it takes its links along: each is voided first, then the type, in one change. So whatever was written of a type that is gone is voided as well. Test Cases looks at the types of all links that stand every fifteen minutes (`@TestTypesHeld`), and `GET /api/chains?compare=1` says them beside the caches.

`/stats` shows the totals and every type of link with its count, read from the ledger's own type tree and checked as often as the ledger says (see "What things are called"). The links of a type that is gone are counted with the voids.

## Notes inside a note

A note that leads on to another, by a `#hashtag` in its words (a Next link), holds that note inside it. One rule says how open:

> **A note is open where you came to read it, and one line where you pass it by.**

| Where it is read | What shows of the notes inside it |
|---|---|
| On its own page | Each one open: its words, its photos, and what it leads on to in turn as one line each |
| As the only reply to the note being read | Open too: the one answer is what its reader came for |
| Everywhere else: a feed, a profile, a search, the conversation above a note, one reply of several | One line each, its title: five of them, and how many more |
| A walk (`@Start`) not begun yet | None, only how many steps it has. Its writer, and an administrator, can open them |

- **Kept on the ledger.** The list `@NotesInside` holds the three places, and each place holds the choice that counts there, `@NotesOpen` or `@NotesClosed`: move one, and every page follows. A note that references `@NotesOpen` or `@NotesClosed` says so for itself wherever it is read, a walk too. A walk's `References` name its steps to its writer alone, and only its writer is offered to read it as one document.
- **One line for each, the same open and closed.** A toggle, its title, its reference as it is written with what the line says of it, and whose it is where somebody else wrote it. A press on the line opens it where it stands and closes it again; a press on its words or its hashtag goes to it. The line along the side of an open one closes it too, from however far down, and its title comes back into view.
- **As deep as a reader likes.** The notes inside one that is opened are lines in turn, read when they are pressed, and nothing moves from under the pointer. A note is never shown inside itself: where it leads back to one it stands in, the reference is a link. The same note referenced twice shows where it is referenced first.
- **Remembered while the page is open**, for each view: gone to a note and back, what was open is open. Nothing of it is written to the ledger.
- **A question's answers** (`@SingleChoice`, `@MultipleChoice`) are the notes inside it, each with a Choose beside its title. A poll's options are the poll.
- **Nothing said twice.** A line about a source that the outer note says word for word (`@ToDo`, who asked an AI) is not said again in each note inside it.
- **What a reader may not open** shows its hashtag and a lock, and nothing else of it is sent.
- **How much.** Of an open one, 1,500 characters, or 280 where a list shows it open because its writer says so, with Show more in place. The lines stand under a preview however much of the words is shown. A list sends titles only, and a note is read when it is opened: `GET /api/post/<hashtag>?inside=lines` gives one note with its notes as lines, `?inside=all` with all of them open.
- **Expand all, Minimize all.** One light gray line above the first of two or more, there once their reader has opened or closed one.
- **Only a plain `#`.** What a reply answers (`+#`) stands above it, and a copy's original (`=#`) or a limit (`:#` and the rest) is not what a note says. A site's home page, Focus, a document and chats read notes their own way.
- **Code.** `inside.js` (the rule, and what of a note's notes is sent; `present(rows, { embeds: 'page' | 'only' | 'else' })` says where they are read), `bodyOf`, `embedBlock` and `rich` in `page/posts.js`, `.emb` in `web/styles.css`.

## An app referenced is a shortcut to it

A post's plain reference to an app that opens on a post leads to that app with this post in it. `@Forms` leads to `/forms/<hashtag>`, `@tasks` to `/tasks?task=<hashtag>`, `@Loops` to `/loops?loop=<hashtag>`, and so on for each live app with an address that takes a post (`APP_OPEN` in `server.js`), by the handle the app has today. The page reads them from `/api/legend` (`appsOnPost`). A pointer resting on the reference still shows the app's user. A reference to a user that is not an app still leads to that user, and a limit (`;@` and the rest) is drawn as it was. In every post view: the post's page, cards, the posts shown inside them and the card a pointer opens.

**What an app reads beside itself**. `@ToDo` is no app: it is the user that makes a post a task, and Tasks reads it. The ledger says so with a link of the type `@AppReads` ("App Reads", a user under `@Follows`) from the app to the user, and a reference to a user an app reads leads to that app with the post, as a reference to the app does. So a post's `@ToDo` opens that task in its window over Tasks (`/tasks?task=<hashtag>`), in a card, on the post's page and for each step shown inside a task. Another such link, from any app that opens on a post to any user, adds a shortcut with no change to the code; taking the link back ends it. An app's own handle is never taken by this (`appsOnPost` in `server.js`).

## Nothing is decided by a word

What the site does hangs on a source, on a list of them, or on what a note references, and never on the words something is called by. Renaming a source changes what is read on the screen and nothing else; moving it to another list changes what the site does. Where a word of another service has to be understood, one note says what it means here, a line for each meaning (`#KnowWhatOtherServicesMean`; `theirwords.js`): that a listing is live on a channel, that an AI maker is out of credit or was asked too often, that somebody on WhatsApp wants no more messages. `wordsdecide.test.js` reads every file and fails where a new word decides something; what it lets stand is listed there with the reason (a format, a word this code writes itself, how something was written long ago).

What a member keeps for themselves is on the ledger too, so it is there on every device (`keeps.js`): the emoji they used last, the phone their calls ring on, how wide a menu is, whether Model Arena hides the names. Whether a chat has something unread is read from the views of its messages. One browser keeps only how its own screen stands: which menus are folded, light or dark before the page is drawn, and a copy of names it can read again.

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
- **A file that is neither a photo nor a video.** My Data keeps the file a member was given by another AI service: a `.zip` or a `.json`, up to 300 MB (`takeData`). It is known by its first bytes like every other file, and it is kept sealed or not at all: AES-256-CTR under a key made from the site key, named `s` and a keyed fingerprint of its hash, so its name says nothing of what is in it. It is never given an open name, never shown in a post, and the server opens it for the member who sent it alone, as a download. See "My Data".

| Setting | Default | |
|---|---|---|
| `MEDIA_PREFIX` | `m/` | The folder inside the bucket. |
| `MEDIA_DIR` | | Development only: keep files in this local folder instead. |

At start the server writes one one-pixel picture to the bucket and says in its log whether uploads are ready and whether the bucket's files are open: look for the lines that start with `[media]`.

## Trees

A post and everything it leads to is read level by level to its whole depth, each post once however many ways lead to it, up to 2,000 posts (`TREE_MOST` in `server.js`). That is what the Tree Map, `/documents/hashtag`, `/json/hashtag` and `GET /api/tree/hashtag` show. A tree that is cut off says so.

## A glance, and visits

Resting the pointer on an `@user` or a `#post` anywhere, or reaching it with the keyboard, opens a small card (`GET /api/glance`): who or what it is, the start of its text, and its numbers. Each number is a button that opens its first eight, so a reader can look through a user's followers or a post's replies without leaving the page.

When a signed-in member opens a profile or a post's page, the visit is written to the ledger by that member (`POST /api/seen`):

| Link | Shape |
| --- | --- |
| `@UserSeen` View User | the viewer placed under the user seen (`user_in` the user, `user_out` the viewer) |
| `@CreatorView` View Post | the member on the post (`user_in` the member, `post_in` the post) |
| `@ViewApp` View App | the member placed under the app (`user_in` the app, `user_out` the member) |

The same profile or post opened again within half an hour is the same visit. A member's own profile, a glance, and a visitor write nothing. View Post counts among a post's views, as the ledger lists it under `@Views`. View User is kept out of the lists of who is above and under a user.

**Every load is a view of its app**. Each time a page arrives, or a window that is an app opens, the member's View App is written (`POST /api/seen` with `load`): once a load, so a page opened twice is two, and drawing the same page again is none. What the member opened there is the View User or View Post above, by the rule of a visit. A member can so have viewed a post, a user, an app, or any of these at once, and each of those chains says in its own `app` which app it was seen in: a post read in the feed is a View Post through Feed, the same post on its own page a View Post through Post. The pages the server draws itself (Logout, JSON) write theirs on the server. View App is under `@HiddenTransaction`, so the ledger page leaves it out until asked.

## Whether a name is free

Mench is a name server: a handle names one user and a hashtag one post. `GET /api/names?q=&kind=` says whether a name is taken and gives the nearest taken names that contain it. New Post asks it for a hashtag, and the window that makes or changes a user asks it for a handle, as the name is typed. A post behind a limit is named, since its hashtag is taken all the same, but its title is kept back.

## A user's cover and handle

A user's picture is one line on the ledger: an emoji, icon classes (`far fa-unicorn`), the https address of an image (administrators), or a reference to a user that stands for a photo (`@Image0ba0…`). The editor draws what the line stands for as it is typed and offers three buttons: an emoji from the full set, a sample icon that shows how the code is written, and a photo. A photo sent from there becomes a user of its own first (or is found, if the ledger holds that file already) and the cover references it. The ledger keeps the reference; every answer the server gives carries the picture's address in its place, with the reference beside it as `coverRef`.

A handle is checked against every handle on the ledger while it is typed, in the new-user window and in the editor.

**Organisations are square.** A user placed under one of the kinds `@OrganizationTypes` lists (For-Profit Incorporations, Limited Liability Company LLCs, Partnerships, Sole Proprietorships, Non-Profit Organizations, Government Organization) is drawn with a square picture; every other user, a person above all, keeps a round one. The profile, the lists and the cards are the same for both: only the shape of the picture says which it is. To make a user an organisation, place it under one of those kinds (it then takes on the Organization Profile too); a kind placed under `@OrganizationTypes` counts at once. The server sends the organisations' handles with the ledger's words (`orgs` in `/api/legend`), so a change shows on the next beat of the pulse.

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

## Points: what discovering is worth

`points.js`. A member who goes through a note somebody else wrote earns a point, and so does whoever wrote it: once for each member and note, never for a note of one's own. Points stand on a person's profile, under their description, and at the end of a walk. Nothing is written for them. They are counted from the links a walk leaves (`@Start` and `@Continue`), so they hold everything discovered since the first day, and a step taken back takes its point with it. How many each side earns is the value of its link under `@Points`; change it there and everybody's points follow. A tree is walked by a member signed in on the site alone, so an API key, an agent or a loop earns nobody anything. They are a count and no money. What a writer's notes earned is counted again every ten minutes; what a member discovered, every time it is asked. `GET /api/points/<handle>`.

## Lists

- **They go on by themselves.** Where a list has more (a profile's posts and links, a post's links, the home feed, the chains on the ledger page), the next batch loads when the reader comes within a window's height of its end. There is nothing to press; the button stays in the page for a browser that cannot watch the scroll.
- **Only what holds something is offered.** A profile shows the entries of its menu that have something in them, and so does a post: an entry with nothing in it is not offered. An administrator, who can add to them, is offered the ones the ledger lists under `@ShowEvenifEmpty` all the same. With no entry asked for, or an empty one, the one the ledger's loading order names first opens.
- **A page is as long as the ledger says.** The number of rows in a batch is the value the ledger keeps for `@ItemsPerPage` under `@PlatformDefault` (34).
- **A list cannot end early.** The users a list is made of are joined before a page is cut from it, so a link whose user is gone neither shortens a page nor is counted.
- **A profile is plain.** The picture, the name, the words and the counts. A background belongs to a site's home page, not to a profile.
- **One order, the followers' order**. What stands under a user is read in one order everywhere: the order its Followers tab shows. First what was numbered by hand (Sort followers numbers the links 1, 2, 3 ...), then what has no number or 0 (Reset order writes 0), the newest first; equal numbers, the newest first. `ledgerorder.js` writes that order once (`UNDER`), and every query that reads a list uses it, so the left menu, the dropdowns, a member's own menu, the apps of Drive, the feed's tabs, the fields a PMS asks for and the rest can never stand in another order than the followers of their user. What a post leads to has its own one order (`LEADS`: the number, then the oldest first). `ledgerorder.test.js` reads every file and fails on any query that orders by a link's number by hand.
- **A menu of the page is drawn in that order too.** The page is given the order of every list among the users it names (`under` in `/api/legend`), and a menu made of one list's users is drawn through `inOrder`: the Tasks menu and a space's tabs (`@tasks`: TODO, DONE, Archived, Unassigned as the ledger lists them), the status menu (`@TaskStatus`), the permissions of a connector (`@ConnectorPermissions`), the spaces in the Tasks menu (`@Space`). Re-sorting the followers of the list re-sorts the menu.

## Merge

From a user's dropdown, for holders of the superpower of Ideation. `merge.js`.

- **Where**: "Merge" in the dropdown of another user's page (born `@MergeUsers`, under the user dropdown). The window shows the user, then a box to type the user to keep, with suggestions as it is typed. Picking one (or Enter) shows both side by side, what moves, what is taken back, a warning when the user merged away signs in with its own email or phone, and which name, handle, picture and description the merged user keeps (only where the two differ; the kept user's by default, the other's where the kept one has none). "Merge into @…" writes it and opens the merged user. Enter never merges.
- **On the ledger**: one chain, a link of type `@MergedInto` from the user merged away to the user kept, written by the administrator, that voids the first user's own version. `mench.project` reads that shape: the first user ends; every user, post and link it wrote reads as the kept user's; every link that named it names the kept user; the kept user's counts are made again. The chains keep what they said, and `mench.rebuild()` comes to the same caches by reading the merge in its place. A merge is never undone, not by a void of its chain either. A chain naming the merged user cannot be written after it (it is no user).
- **Before the merge, in the same transaction**: a link between the two is taken back (it would link the kept user to itself), and a link that, once it names the kept user, is the same as one the kept user has (type, writer, ends, value) is taken back as many times as the kept user has it. Views are moments and are never taken back. **After it**: the kept user's new version with the details chosen.
- **What leads there**: an old handle of the merged user (`formerly`), and its id in a post's words (`publish.lookup`), lead to the kept user, followed through several merges.
- **Who**: a member who holds the superpower of Ideation, signed in on the site; the dropdown offers Merge to them alone. **Never merged away**: the member doing it, a member who holds the superpower, a user the ledger's chains use as a type of link (every link of that type keeps naming it as its type), or a site (every chain written on it keeps naming it as its domain). An app, and a user the site's code looks for by the handle it was born with, are merged like any other, and the window says what follows.
- **An app or a known user merged away** (`born.js`): the handle it was born with leads to the user it was merged into, so the code finds that user, and the registry, which reads births from the chains, never writes it again. Where the kept user's own birth is no app's, it answers to the app's birth in every query that asks which user is which (`born.settle`, read at a start and after each merge): an app merged into a field is that app, at the kept user's address, with its menu entry, its count and its page. The views of the app counted before the merge stay counted on the user merged away.
- **Its files follow its id**: an app's files are named by its id, and merged it has the kept user's. `node tools/appid.js <old id> <new id>` renames `apps/<old>.*` and writes the new number wherever the code, the lists and the notes name the old one; `--dry` says what it would do. Until it is pushed, the server says at each start: `[apps] the files apps/<old>.* are an app that was merged into user <new>: run node tools/appid.js <old> <new>`.
- **The write path** is `mench.project` in `db/schema.sql`.

- **The users that share an email or a phone number** are gone through in Duplicate Contacts (`/duplicatecontacts`, below), ten groups a page, each user merged into the one kept as Merge does it.
- **One of each**: after a merge, an email or phone number the kept user now holds twice (written by different people, or typed differently) is kept once, the first written. Every merge does this.

`GET /api/manage/merge?from=<handle>&into=<handle>` the plan; `POST /api/manage/merge/<handle> { into, keep: { name, handle, cover, bio }, confirmed: true }` the merge.

## Mass Edit Links

On a user's page: every post that references the user, each with the value written after it on its lines, in one window, saved together (`linkvalues.js`).

- **Where**: "Mass Edit Links" in the dropdown of a user's page (the entry is born `@MassEditLinks`, placed under the user dropdown). It is offered when the profile says so (`linkValues` in `GET /api/user/<handle>`): the member may change the user and at least one post that references it.
- **Who may**: change the user as the User Editor allows (an administrator, the user itself, the maker of a space) and change each post as the Post Editor allows (its author, an administrator, a task's admins). A limited post is listed only to a reader who may open it: an administrator does not change a limited post that is not theirs. The window says how many other posts reference the user.
- **What a value is**: a post's link to a user carries a value only when the post names the user at the start of a line; the rest of that line is the value (`@FixedPayoutCAD 110`). Each such line is a field. A reference inside a sentence carries none and is only counted. A line that names another user or post after it is shown locked, since a new value would take that reference away.
- **Saving**: each post that changed is edited once, as the member, through the same publishing as the Post Editor (its rules, a task's guard included): its lines take the new values and nothing else changes. Before writing, the edit is previewed: it must take away and write again exactly as many links as values changed, all of them this user's. A value that names a user or a post is refused. A line that no longer says what the window opened with, or a post the edit would change in any other way, is left as it was and named in the window with why, its fields still changed. The server takes 200 posts at most in one request; the window sends 25 at a time and says how far it is, so any number can be saved at once.
- **In the window**: every post, the first 200 at once and the rest by themselves; one value for every field shown (the find narrows them; it waits until all are there, and Enter puts it in without saving), a find over titles and hashtags, and how many values and posts are changed. It closes only by its buttons, asking first while something is changed.

`GET /api/manage/linkvalues/<handle>?before=` the posts and their values; `POST /api/manage/linkvalues/<handle> { changes: [{ post, k, was, value }] }` the save (`k`: which of the post's lines that start with the user).

## One press: like, save, reply, follow

The number beside each button, and each number on a user's row, opens the first eight of what it counts, there in the list, with the way to the whole list (`GET /api/peek?post=|user=&what=`). Replies, followers, followings and a user's posts are for everyone. Who liked, saved or viewed a post is for its author and administrators; anyone else is told the number alone.

Under every post there is a row named by the ledger's own types: Public Reply, Vote Up, Save. A member's press writes a link of that type, and pressing again appends its void. On a profile, Follow places the member under the user, the way the ledger has always placed a follower; Subscribe, Mute and Block are in the profile's dropdown. **In a list of users, Follow stands beside each real person the reader does not follow yet**, just left of the row's menu: a real person is a member of the group `@ActiveHumans`, that is, placed under one of the lists it holds (`@ActiveUsers`, `@EmailOnlyNoSMS`). One press follows in place; a visitor is taken to sign in.

| Press | What is written |
|---|---|
| Vote Up | the member → the post (`user_in` the member, `post_out` the post) |
| Save | the member → the post (`user_in` the member, `post_in` and `post_out` the post). `/saved` lists them. |
| Follow, Subscribe, Mute, Block | a link with the user above and the member under it |
| Reply | a post like any other, whose text names the post it answers with `+#` (Public Reply). A reply to a limited post carries that post's limits (`readers.js`), so it is not public |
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
| `@DuplicateCopy` Duplicate | Opens a copy to finish before anything is written. A post opens in the writing window with its text as it was typed; a user opens in the new-user window with its picture and words, its name ending in "copy". Saving writes a new post or a new user. A copy of a user also takes every link the user has to other users, in the order they were written, with the same type, number and value, each written by the administrator who duplicates (at first by whoever wrote the original; that copied links are written as the one who duplicates): who follows it, whom it follows, the lists it is in, the users under it. Not copied: views, links to posts (references, discoveries), its email and phone number (each belongs to one user), private values, and links to a user that is gone; the toast says how many came and how many did not. A post: for its author and administrators. A user: for administrators. |
| `@history` History | Opens the ledger page on what the dropdown is about: every chain that names that user or that post, or the chain of that link, shown whole. For administrators (see "The ledger page"). |

On a profile's Followings and Followers an administrator also has a box to add with: `@handle` links a user that exists, a name makes a new user first (handle from the name, the plain picture), and the type is any type of link between two users.

Nothing is edited in place. A change is a new version that voids the one before, a removal is a void, and each is appended through `mench.append()` by the member who did it, in one transaction. The ledger keeps all of it.

- **Who.** An administrator may do all of it. A member edits their own name, handle, picture and words. An author edits and removes their own post. The server decides again on every request.
- **Removing a user.** An administrator, or whoever made that user themselves (a photo they sent, say). The one who made it may remove it only while it is not a member and nobody else has linked to it: once another person's post shows that photo, only an administrator can take it away. Nobody else is offered the removal or told what it would take.
- **Asked first.** Every removal, of a user or a post, opens a window that says what goes with it, and the server refuses a removal that does not say it was confirmed.
- **Kept safe.** Every handle can be changed: the code finds the users it needs by id, or by the handle each was born with, never by the handle it has today. A site, a user the code finds by its id, and a user who still has posts are not removed. Where the user is a type of link, an administrator removes it with the links of it. A removal that voids more than 25 links asks for the name to be typed, and one removal voids 3,000 links at most. A member's contact is shown as private and is never changed here.
- **Renaming what others are named after** (`related.js`). A source whose name comes from another follows it with the link `@NamedAfter` ("Named After", one of the Follows): New Note follows Note, Only This Space follows Spaces. The window that edits a source shows an administrator what comes from it, and once a new name is typed, everything that would change with it: each such name and its handle in the new words, the descriptions, the words on links and the notes of the platform that say it, each ticked and shown as before and after. What only has the word and may mean something else by it is listed apart, unticked; a name ticked there follows the source from then on. The names, descriptions and links are written in the one transaction that renames the source, each as a new version by whoever renamed it, and each note right after as an edit of its own. Only what the platform itself wrote is looked through (born or last written on the home site, no file, no person); the texts of the site say the word by reference and need nothing. A source with another number of the same word (Space beside Spaces) offers the family of the one the texts go by.
- **Pictures.** An emoji or icon classes for everyone; the https address of an image for administrators.

## The value on a link

A link carries a value only when a user is on it.

- **A post and a user.** When a line of a post starts with a reference to a user, the rest of that line is the value of the link: `@Ada plays the lead` links the post to `@Ada` with the value "plays the lead". The post lists it beside the user under Mentions, and the user's profile lists it on the post's card.
- **Two users.** The value is typed when the link is added, in the box beside the type.
- **Two posts.** No value: the posts themselves say everything. Whatever follows a `#reference` on its line stays text and is never stored on the link.

A value is changed from the row of its link, not from the user or the post on its own. The User Editor opened on a profile has no value in it; opened from a row that is a link, it carries that link's value under the user's fields (an administrator). For a link between two users the new link voids the old one. For a post's link the value is written into the post's text, on the line that references the user, and saved as an edit of that post, since a post's links are what its text says. An author changes the values of their own post in the Post Editor, on those lines. A private value, and a value of a limited post, is never shown or changed here.

## Many at once

On any page that lists users or posts an administrator has a **Select** button at the foot of the window. While selecting, a press on a row picks it (a second lets it go, "All on this page" picks every row), and one action is chosen for all of them. What can be chosen is read from the ledger: the entries of `@PlayerApps` for users and `@IdeaApps` for posts that this code can carry out, in the ledger's order and under the ledger's names, followed by the removals and the unlinking of the dropdowns.

| On | Entries carried out |
|---|---|
| Users | Following Add, Following Remove (place under a user, take out from under it), User Title Replace, Add Prefix, Add Postfix, User Cover Update All, Update If None, Replace, Deleted Users |
| Posts | Post Link Users, Post Unlink Users (a reference to a user, written into each post's text or taken out of it), Delete Post |
| Rows that are links | Unlink |

The other entries of those two lists are on the ledger and not carried out yet, so they are not offered. Each selected user or post is changed by the same function, and the same rules, as one at a time: its own chain, by the administrator who did it. What could not be changed is named with the reason and the rest goes on. A removal of many asks for their number to be typed. One request takes up to 200 (`POST /api/manage/bulk`).

A user in a list carries its counts as a post does: followers, following and posts, each under the ledger's name for it. A visitor's counts are of Follow links, which everyone may see; an administrator's take in every type, as their lists do.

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

## Private values

Nothing on the ledger is encrypted. The ledger is not published: the database stays private to whoever runs it, so every value is written as it reads, and users and posts are indexed and searched in one way. What is nobody else's to see stays private because the server never shows it:

- **The fields and link types whose values are private** are the users under `@PrivateValues`: a PMS's credentials and what a connection keeps on itself, a member's API keys and drafts, and (in the code) every field and kind of the model an import writes into. A member's email and phone, and a key on a Follow of an AI app, are kept the same way. A value under one of them is never shown in a list, the history or a download; the code that needs it reads it for the member it belongs to.
- **A limited post** is given only to its author and the members its limits name: its words, the values of its links and its files. Its hashtag is made at random. A search finds its words only for a reader who may read it.
- **The fingerprint.** A record an import brought in, and the member an API key belongs to, are found again by a keyed digest kept as the link's number (`sitekey.blind`). The key is the site key, the setting `MENCH_SITE_KEY`. It also signs sessions, sign-in codes and the passes of apps beside Mench.
- **Files of a limited post** are kept encrypted in the store of files, which is a public bucket, and handed out by the site alone, to who sent them and to whoever may open a post that shows them. The window knows who will read the note as it sends the file, and sends it once more where that changed (`sealFiles` in `page/media.js`); a program says `?sealed=1`. A file everyone reads has an address of its own in the bucket.
- **No post shows a file that is not open to its writer** (`shut` in `social.js`), named by its handle or by its number: a post opens what it shows to its own readers.
