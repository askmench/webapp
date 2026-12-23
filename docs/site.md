# The site itself

What every site and every page shares: its menu, its words, its addresses, who administers it. What Mench is, in full: https://mench.com/about

## A site's first page

Each domain is a user on the ledger. The server reads the request's host name, finds the user that lists it, and loads that user's home: its name, its picture as the logo and the tab icon, and its background image or video across the whole home page.

Every page has two columns: the menu and the content. The logo at the top of the menu leads home, so the menu has no Home entry, and on the home page itself that logo steps aside for the page's own. Signed out, the menu's one large button signs in; signed in, it writes a post. A visitor's menu holds only what a visitor can use, the search page and the stats page, each under the name the ledger gives it (`@Search`, `@stats`); Notifications, Saved and the member's own profile come with signing in. `/` or Ctrl/Cmd-K opens the search page from anywhere. A home page opens with the site's logo, name and description at the top of the content column, level with the first entry of the menu. The posts follow straight after, in a tinted, frosted pane that is exactly as tall as the posts, so the picture or video shows through it and below it. The page runs on for one more window below the last post, so a reader can scroll every post out of sight and see the whole picture. Nothing is laid over the picture or video itself: no shade and no gradient. The menu and the site's name are kept readable by the shadow of their letters, and a site the ledger lists under `@HomeBlackFont` has them written in black. A post on a home page shows its author, title and text, without the row of counts it has elsewhere. A visitor sees the posts alone; the two tabs above them, named by `@Home` and `@Followings`, are for someone signed in.

Readers are told that a site runs on Mench in one place only, its sign-in page. Programs are told on every answer: an `X-Powered-By: Mench (https://mench.com)` header, a `generator` line and a comment in the head of each page, and the first lines of `/robots.txt`.

## What a press opens, shown before the press

With a mouse, the whole frame of a post or of a user in a list turns a shade darker under the pointer (a shade lighter in the dark, `--hover`), and the pointer is a hand. A post shown inside a post is a frame of its own: under the pointer it alone is shaded, not the post around it. On a phone a touch leaves no shade behind.

## Administrators

Who is an administrator is said on the ledger, not in a setting. An administrator is a member who holds `@SuperpowerOfIdeation` (placed under it, or following it; a superpower cannot be followed by a member's own press, an administrator gives it) and is an active human: placed under `@ActiveUsers`, or under another list that `@ActiveSubscriber` ("Active Humans") holds. Someone placed under the superpower who is not an active human is not an administrator.

**One superpower**. `@SuperpowerOfIdeation` is the only superpower on the ledger. People are not carried over, since being placed under Ideation makes an administrator: a member who held only one of the two holds none afterwards. Reports are limited to the holders of Ideation, and every app the site places under a superpower is placed under Ideation. A superpower that a post names (a report limited to it) is left for a person to deal with, and the log says so, since taking the link back would open the post.

- The server reads the list from the ledger before sign-in opens and again every minute, and checks a member afresh as they sign in or join, so their session carries what the chain says. Taking someone out from under the superpower ends their administrator rights within a minute.
- An API key made as Administrator carries those rights only while its member is one.
- On a new Mench (a fork), the first member to join a ledger with no other member and no administrator is given the superpower by the site.

## A deploy

Several people and agents push all day, and each push starts a new server (59 times).

- **The port opens last** (`warmUp` and `openDoors` in `server.js`). Render sends every reader to a new server the moment its port is open, and stops the old one two minutes later. The first to come used to wait 3.3 seconds for the page's code, compressed while they waited, a second for a page, and longer for Listings, People and Reservations. A server now does its start, then asks itself for all of that through a door nobody else can reach, and opens its port when it is done (after three quarters of a minute whatever happened). Until then the server before it answers everybody.
- **A sign-in code outlives it** (`apps/4269.js`). A code was kept in the memory of the server it was asked of, so one asked for just before a deploy was called wrong just after it. Whoever asks is now handed a slip with it, signed with the site key over the address, the code and when it expires, which any server can check. A code is still good once, and for five tries.
- **What was there before**: AI answers under way are given 22 seconds and asked again if they were cut off, loops cut off are run again, calls of a PMS that wait are kept on the ledger, and an import is taken up again.
- **No question to the database runs without a limit** (the same request; `server.test.js` holds it): 4 seconds for a count on a page, 30 for a page, five minutes for what is written and for what works by itself. A question of more than three seconds is a line `[slow]` in the log, which says when it was waiting for a connection and not for its answer.

## The words of the site

The site invents no names, and that holds for its own sentences too. Every text the page or the server writes itself (a label, a heading, a sentence, a refusal, a line of an email) is a user on the ledger, born with that text as its name, written by the site and listed under `@Words` (itself under `@Interface`): one list for each part of the site (`@WordsTasks`, `@WordsMessages`, `@WordsThePageLogin`, `@WordsWhatTheServerAnswersAboutTasks`, …), each holding its texts in the order they are written. The page and the server say the name the ledger gives that user today. Rename one on the ledger and every open page shows the new words within seconds, and the server answers in them with no restart; `{}` in a name is where a value goes, so a renamed sentence can put its values elsewhere. Hold Alt and click any text on the page to open its user.

| In the source | Where it is used |
|---|---|
| `Hx('SayOpenTheChat', "Open the chat")` | Inside HTML. The words are made safe, a value is put in as it is |
| `Mx('SayPress…609e', "Press <b>New message</b>, then write.")` | Inside HTML, with plain `<b>`, `<i>`, `<code>` and the like kept as tags |
| `Tx('SaySavedItems8liy', "Saved {} items", n)` | A place that takes plain text: a toast, `textContent`, a title |
| `Sx('SayEnterAName', "Enter a name")` | The server (`say.js`): what it answers, an email |

- **Nobody writes these calls by hand.** Write the text plainly and run `node tools/words.js --write`: it reads the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`) with a parser, reads each joined chain of strings as HTML, and wraps what a reader is shown (the words between tags, `aria-label`, `title`, `placeholder` and `alt`, and strings handed to something that shows them). A sentence that runs across a `<b>` or a link stays one text. Run twice, it changes nothing the second time. On a merge conflict in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), keep your own line and run it again. The parser, acorn, is a development package of this project: `npm install` brings it, and nothing the server runs needs it.
- **A text's handle is made from the text** (`handleOf` in `words.js`): `Say` and its words run together, plus four characters when the text is anything but plain sentence case. The same text is the same user wherever it is written. Edit a text in the source and `node tools/words.js --fix` gives it the handle of its new words, which is a new user; the old one leaves the ledger at the next start (`registry.leave`), unless anything else is linked to it, and is written again if the site ever says it again.
- **The server's own texts** go through `Sx` (`say.js`). The same tool wraps them, but reads a server source another way, since most of its strings are not for a reader (SQL, keys, lines of the log): a text is wrapped where it is handed to something that answers a person. That is a refusal (`new Say("…")`, `new Refuse("…")`, `new Fail(404, "…")`, `fail(…)`, `pass(…)`) or a property a reader is shown (`error`, `note`, `why`, `message`, `bad`, `cols`, `rows`, `placeholder`). Anything else a person reads is marked by hand as `Sx('', "…")`, and `--fix` gives it its handle. `node tools/words.js --loose` lists what still reads like words and is not wrapped, to look over.
- **A text is read when it is said**, never once when a file is loaded: a text kept in a table from the start would not follow the ledger. A table of texts is a table of functions (`WAIT`, `APP_STATE`), and an adapter's instructions are a getter. A sentence with a count has its one and its many as two texts ("1 page is waiting…", "{} pages are waiting…"), so each can be reworded whole. A text never runs over several lines: a line break is kept outside it, as markdown's marks are (`'## ' + Sx(…)`).
- **A text that must carry something stays usable.** The sign-in code's message is said as the ledger has it while its words still hold the code, and as it is written in the source once a renamed text has lost its place for it (`Sx.carrying`), so a rename locks nobody out.
- **The server needs no parser.** At its start it finds the calls in the sources (the page, then every source of the server), and `registry.write` writes the ones the ledger never held, as the site. It keeps their names in memory (`memory.js`), tells the page only what changed (`said`, beside the other names the page is given), and says its own texts as renamed.
- **A long text** (over 233 characters, the longest a name may be) is named by its beginning and keeps its whole self in the user's description, which is then what is shown and what to edit.
- **What is not a text of the site**, and so is not wrapped: what is written on the ledger as content (what waits in `tray.js`; the title and lines an import gives a post it brings in; the post that reports a user); what an AI is told (`ai.js`: its instructions are written for a model, and a reworded one changes what it answers); values kept as words (Yes and No on a field, a task's state); the names in an example post; lines of the log; and `/robots.txt`.
- **Tests.** `node words.test.js`: handles, the calls, the three functions of the page (a name from the ledger is never read as HTML), what the server says before and after a rename, that every source that calls `Sx` requires `say.js` and no text runs over several lines, and, where a parser is at hand, that no text of the page and no refusal of the server is written bare.

## A home page chosen on the ledger

A site's home page is its name, its words, its background and the posts it pins. Which page it wears is on the ledger too: a site listed under an entry of `@HomePageTheme` wears that entry.

`@HomeTree` (written once by `registry.js`, with Mench's own site under it) opens a site on its posts as a tree to walk. The site stands at the root, as the user it is. The posts it pins are its first branches, and each post branches into the posts it leads to. One node is "here": what it leads to is named beside it, and a press steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press as well. The arrow keys walk it too. A site with one pinned post opens on that post.

- **Give a site this home, or take it away.** On `@HomeTree`'s profile, add the site under it or unlink it (see "Managing by hand"). The change shows within five minutes.
- **Grow the tree.** Pin posts to the site, or reference more posts from the ones in it. Nothing is drawn that is not a post on the ledger, and a post behind a limit is left out with everything after it.
- **The words.** The line under the site's name is the first line of `@HomeTree`'s description. The button to `/about` says the name of `@LearnMore`. Rename either on the ledger and the page follows.
- `GET /api/forest` answers the tree for the site asked: `{ roots, posts: { hashtag: { title, text, by, next } } }`.

A reader who asked their device for less motion gets the tree standing still.

## Fonts and the size of the text

Three of those fields change how the site looks: `@HeaderFontStyle`, `@BodyFontStyle` and `@FontSize`, asked of a member in Discovery Design and of a site in Website Settings. What each option draws is on the ledger as well (`fonts.js`), where the earlier platform kept it:

- **`@GoogleFontFamily`** lists every font; the value of the link that lists one is what Google Fonts is asked for (`DM+Serif+Display`, `Montserrat:400,700`, `Inter:wght@400;700`).
- **`@CSSFontFamily`** lists every font; the value of that link is its CSS font-family (`'DM Serif Display', serif`). A font with no Google family is drawn from this alone.
- **`@CSSFontSize`** lists the sizes; the value of that link is how large the size draws the text, as a multiple of the usual size (`1` for Small and Medium, `1.15` for Large; a number from 0.7 to 1.6, changed on the ledger alone).

So another font is a user placed under one of the two fields and listed under the two families, and a size is changed by changing the value of its link: no change to the code.

- **Whose choice a page wears.** The signed-in member's, on every site. Where the member chose none, the site's own. Where neither did, the stylesheet's. Each of the three is decided by itself.
- **From the first moment.** The server puts the reader's design in the head of the page as it sends it (the fonts' stylesheets and a few rules), so a page never opens in one font and changes to another. `GET /api/me` and `/site.json` carry the same choices (`design`), and the page follows them when a member signs in or out or a choice is saved anywhere.
- **Tried before it is saved.** Choosing a font or a size in the User Editor shows it at once (`GET /api/fonts` says what each option draws). Save keeps it; closing without saving puts the page back.
- **The header font** is worn by headings (`h1` to `h4`) and the titles of posts; a font that has one weight is drawn in it, not thickened. **The body font** is worn by everything else except code, numbers set in the monospaced font, and the site's own name.
- **The size** multiplies every size of text. `web/styles.css` writes its sizes plainly, in pixels (`font-size: 14px`); the server sends the file with each one multiplied by `--fs`, so nothing written there has to remember the size. Sizes that follow the window (`clamp`, `min`) are left as they are. On a phone, a size under the usual one never takes a box someone types in below 16px.
- **Checked before it reaches a page.** A family is letters, digits and spaces; a size is a number in its range. A value that is anything else is not used, and the server says so in its log at the start, where it lists every font and size the ledger offers and how many chose each.

## Asking first

Taking something back is asked first. Unfollowing and unsubscribing open a sheet at the foot of the window with the button that does it; removing a user, a post or a link opens a window that says what will happen. The server refuses a removal that does not say it was confirmed.

## Every address is on the ledger

A page has an address only if the ledger holds something by that name. There are four shapes and no others:

| Address | What it is on the ledger |
| --- | --- |
| `/` | the home of the site you are on: the user whose handle is the domain |
| `/@handle` | a user |
| `/hashtag` | a post |
| `/handle` of an app | a user listed under `@apps`, such as `@stats`, `@history`, `@Search`, `@login` |

The code knows each app by its id and reads the handle when it builds a link, so renaming `@history` on the ledger moves the page with it, and the menu on the left is those users under their own names and covers. Nothing in the menu, and no page, is named by this code.

## What a link says where it is pasted, and a site kept as an app

`sharecard.js`. A link pasted into a message or another network says the page it leads to: a note its title, its first words and its first photo; a source its name, the first line of its description and its picture; an app what it is; the home page the site's name, tagline and the picture behind it. All of it is read as a visitor reads it: a limited note, a photo of one and an address nobody has say the site's name and nothing more. Only programs that read links and people who are not signed in are sent it; the page of a signed-in member names itself once it is drawn.

A site can be kept on a phone or a computer as an app of its own, under its own name and picture: `/manifest.webmanifest` says what a browser needs for it. On Android and on a computer the line at the top of Apps has an Install button once the browser offers it; on an iPhone or an iPad it says how (Share, then Add to Home Screen). It is the site itself without the browser around it: nothing is kept on the phone, and there is nothing to update.

## Apps: everything runs through one

File: `applayer.js`.

- **Every view is an app.** The three addresses that are not an app's handle are apps too: `/` is `@Home`, `/@handle` is `@Profile` and `/hashtag` is `@Post` (`/profile/handle` and `/post/hashtag` lead to the same pages). The windows that write are apps as well: `@NewPost` (a post or a reply), `@PostEditor`, `@NewUser`, `@UserEditor`. All of them are in the App Store with what they do; the two editors are listed for administrators only, as the ledger has them, and New User for the members who hold the superpower of Ideation, which is who may make a user. An app that opens on a post or a user asks for one when it is pressed there.
- **The app in front.** A page says which app it is with every request (the header `x-mench-app`); a window that is an app is the one in front while it is open, and a listing, booking or person window is its own app's wherever it was opened from. Without the header the server reads the address the request came from. It is a note of where a thing was done, never a permission: a name that is no app counts as none, and what a member may do is decided as before.
- **Every chain says its app.** Whatever a request leads to is written through `mench.append_via(app, ...)`: the stamp is put on where statements leave for the database, so no writer has to pass it on and none can forget. Work with no page behind it is its app's doing: a loop's run and everything it sets off is Loops', a connection's update and what a PMS or a phone network sends in is Connectors', the month's invoices are Genie Billing's, a batch or an agent's task taken up later is All AI Agents', and anything asked with a key (the API, `/mcp`, `/a2a`) is the API's. An answer an AI writes to a post is the doing of the app the post was written in. The server's own start (the registry, the words of the site) writes with no app: 0.
- **Every load is a view** of its app: see "A glance, and visits".
- **Reading it back.** The ledger page shows the app on each chain (the field `@ChainApp`, Chain App) and filters by it: `GET /api/chains?app=<handle>`, or `app=0` for the chains with none. The index `chains_app` covers only chains that have one.
- **A new view** needs three things and nothing else: a user under `@apps` (the registry writes it), its entry in `APP_VIEWS` in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), and its state in `APP_STATE` in `server.js`. Its loads and its chains are then counted with no further code.

## One window at a time, asked for once

- `page/onewindow.js` holds the rule for every window over the page (each is a `<dialog>` shown with `showModal()`).
- A window that reads from the server first (the Left Menu window, the user editor, changing a post, an AI app's connection, sorting followers, removing a user or a post, a rating, a listing, a booking, a person, a connection's objects, occupancy and settings) shows the loading window, with its bar, the moment it is asked for. Asked for from inside a window, that window shows the same bar along its top edge. The page behind cannot be pressed meanwhile, and a second request is dropped.
- A window shown while another is open closes the other. A confirmation, a choice or a window asked for from inside the open one stays above it, so answering it returns to where the member was.
- The same window asked for twice is shown once.

## The Left Menu window

One window changes every left menu (`page/leftmenueditor.js`). It opens from the cog at the foot of the open menu, from the cog at the end of a phone's bar, and from *Change the left menu* in a site's Website Settings, for that site.

- **At the top**, whose menu it is: *Mine*, *everyone's* on this site, or a team's (teams as the tree has them, a dot beside each that has a menu). Beside it, who sees it.
- **At the left**, the menu itself, as wide as the real one and in rows of its height. A row is dragged into place with a mouse from anywhere on it, with a finger by the dots at its left edge, or moved with the up and down arrow keys on those dots (`page/rowsorter.js`). Pointing at one shows its **i** (what the ledger says of it) and the x that takes it out. *See it as* shows the menu a visitor, a member, somebody in a team, or one person would have with what stands in the window, before anything is saved, and says why where it is not simply this one. Three buttons show it open, minimized, or on a phone.
- **At the right**, everything a menu can hold, by kind: the sources under `@AppKinds`, each with its apps in order, then the widgets. A plus puts one in, a check takes it out, a switch turns a widget on or off, and a row is dragged straight into its place in the menu. The search reads what an app does as well as its name, and says where the words stand; it finds people, teams and notes too, which stand in a menu among the apps. An app only administrators open wears a lock, one hidden from Apps a crossed eye.
- **At the foot**, Reset, how much was changed with Undo beside it, and *Save menu*. Nothing is written before that, and leaving with changes asks first.

On a phone (690px and under) it is one column: the menu, with the library in a sheet over it. Every choice in the window is a source: `@LeftMenuWhose`, `@LeftMenuSeenAs`, `@LeftMenuViews` and `@LeftMenuLibrary`.

`GET /api/leftmenu?of=own|site|team&team=&site=` opens it; `&find=` is its search for people, teams and notes. `POST /api/leftmenu { of, team, site, items: ["@app", "@source", "#note", ...], widgets: [["handle", true], ...] }` saves one, with `reset: true` empties it, and with `as` says how it would look to somebody and writes nothing. A menu holds 40 apps and 24 people, teams and notes at the most.

**The widgets** are the sources under `@LeftMenuWidgets`, drawn under the menu's entries: a few lines of an app. AI Chats and Recently Created are on for everyone (the value `on` of their link in that list); Who to Follow is on where a site turns it on; Trending Posts, My Tasks Due, Recently Viewed, Saved, Upcoming Events and AI Spend are off until a menu turns one on. `GET /api/widgets` reads a member's with what each shows. Upcoming Events is the member's upcoming events as the Calendar has them; a post that references Event RSVP says when it is with `@EventDate`, a setting that takes a day and time.

**Pins.** A member puts a person, a team or a note they can open into their own menu, among its apps; where their menu is not their own, their pins stand after its entries. A pin is a link of the hidden type `@MenuPin`: from the user to the member, or from the member at the post. `GET /api/pins` reads them; `POST /api/pins { add | remove: "@handle" | "#hashtag" }` writes one.

## The back arrow

The arrow at the top of a post, a profile, a form, a document, a sheet or a presentation does what the browser's back does: it goes one page back while the page before is one of the site's own, whether it was reached inside the site or loaded whole from one of its pages. On the first page of a visit (a bookmark, a typed address, a link from another site, a new tab) it goes where its address says, home or the app it belongs to. Every entry the page writes in the tab's history carries how many of the site's pages lie behind it (`mDepth`), so a reload keeps it.

## The left menu

**One place holds a menu** (`leftmenu.js`). A menu is one source on the ledger: what stands under it, in the order of its numbers, is the menu, and nothing else adds to it or takes from it: what a site or a member follows or blocks changes no menu.

| Whose menu | The source that keeps it |
| --- | --- |
| everyone's | `@LeftMenu`, which also holds the frame of every other menu: its buttons, the member's own profile, the control that folds it |
| a site's | one under `@SiteLeftMenus` and under the site ("Talk To Genie Default Left Menu") |
| a team's, on one site | one under `@TeamLeftMenus` and under the site, which the team follows |
| a member's, on one site | one under `@PersonalLeftMenus` and under the site, written by the member |

Under a menu stand its apps, numbered 1, 2, 3 ...; a person, a team or any other source among them, with the value `pin`; a note, pinned as a site pins one on its home; and each widget, `on` or `off`, numbered from 1000. A source is made the first time a menu is saved, and after that only what differs is written.

**Which one somebody has: the closest, whole.** Their own on that site, else their team's or that of the team above it, else the site's, else everyone's. A menu with no entry says nothing of the entries, and a widget a menu does not name is as the next one has it, so **Reset** (`reset: true`, which takes back everything under a menu and keeps its source and the member's pins) goes back one step along that line.

**A team can have a menu of its own.** Whoever is in the team has it, and whoever is in a team under it with none closer. In several teams a member has the menus of all of them joined, the first team's on top, nothing twice; where one of those teams stands above another, the one under counts. Whoever runs a team keeps the menu they would have without it, and what the team's menu adds comes after: a manager who gives the cleaners four entries is not left with four.

What the link that places an entry under `@LeftMenu` says (its value) decides which part of the menu it is. Words are separated by commas.

| The link says | The entry |
| --- | --- |
| nothing | is in everyone's menu: Search, Notifications, Messages, Saved, Tasks, Apps |
| `follow` | is in a menu only where somebody puts it in. Every other app that is a page of its own is listed this way, so the list holds every entry a menu can have |
| `profile` | stands for the member's own profile (`@MyProfile`): shown under their own name, leading to their own page |
| `button` | is the big button under the menu, for a member (`@NewPost`, born `@NewIdea`); with `visitor`, the one a visitor sees (`@login`); with `admin`, the second one (`@NewUser`, born `@NewSource`), for every member who may open its app: every signed-in member; an app the ledger places under a superpower is shown to its holders alone |
| `fold` | is the control that folds the menu to its icons (`@FoldMenu`) |
| `foot` | is listed at the foot of the menu; with `site`, a widget that is off until a site turns it on (`@WhoToFollow`) |
| `no bar` | changes nothing: the bar at the foot of a phone holds the whole menu |

Who is shown an entry is the ledger's to say too: a visitor none that it keeps for members (`@RequireMemberApps`), and anyone but an administrator none that sits under a superpower. Rename an app or change its cover and every menu follows. A ledger without the list falls back on the six entries the page used to hold.

**Who may change which menu, one step at a time.** Holders of `@SuperpowerOfIdeation` change any menu. For anyone else there are four steps, each a source under `@LeftMenuAccess`. A step is open to whoever stands under it: a person, a team or a list they are in, a site (everyone signed in there) or Active Humans (every member). With nobody under it, it is closed, as all of them start; a block under it leaves someone out. The steps are read whole and kept (`leftmenu.access`, `menuMay` in `server.js`), and the page shows the gear to whoever they say (`ME.menu.may`).

| Step | Open, it lets |
| --- | --- |
| `@SiteMenuAccess` | whoever runs a site change its menu, where they already set its name, picture, fonts and background |
| `@TeamMenuAccess` | whoever runs a team change the menu of that team and of the teams under it |
| `@OwnMenuAccess` | a member make a menu of their own on a site |
| `@PinMenuAccess` | a member pin people, teams and notes in it |

Somebody who is no administrator is offered no app only administrators open, and one an administrator put in a menu stays in its place when they save. Closing a step takes nothing off the ledger: a member's own menu and pins are kept and not shown, and come back when it opens again; a site's or a team's menu stays as it was last saved. Whoever first saved a menu made the source that keeps it, and that gives them no say over it once they no longer run the site or the team.

**A copy of a site has a menu of its own**, which says the same as the original's (`leftmenu.copy`); the menus of members and teams stay with the original. **A new site** (Domains) starts with everyone's entries and what its kind adds before Apps, as its preview shows it (`leftmenu.begin`).

**A number only where something waits** (`menucount.js`, `page/menucount.js`). Nothing waiting, no number.

| Beside | What waits |
| --- | --- |
| Notifications | unread ones |
| Messages | guests who had the last word in the last 7 days, in conversations nobody closed, and chats with unread messages. The page lists the guests under *Waiting* |
| Genie AI | its answers that wait to be sent or set aside |
| Tasks | the member's own, due today or late |
| Reservations, Unassign | bookings parked on a multi-unit, with no unit yet |
| Licenses | active listings with no license, or an expired one |
| Teams | people who asked to join a team the member runs |
| Payroll | payrolls of the teams they run whose period is over, until the pay day |
| Genie Billing | invoices to pay |
| Connectors | their connections whose last import stopped |
| Drive, Agreements | agreements that wait for their signature |
| Loops | their loops whose last run failed |
| Task Mapper, Duplicate Contacts, Test Cases | what each finds that needs a look |

How many an app holds in all (listings, people, open tasks, the share of channels live) is on its page, and is said where the pointer rests on its entry, with what waits there in words. Minimized, the entry's name comes first. The server reads what waits for the entries the page drew in one request (`GET /api/menucounts?for=`), and a total when somebody rests on an entry (`?total=`); both are kept a minute for each member. In a phone's bar the number stands on the icon.

**One height, open or minimized**. Minimized, the menu loses its words and nothing else: each entry keeps the open menu's size of text, its icon's size and its five pixels of air above and below, and its name stays in the line with no width (so a screen reader still hears it). A row is 31.75px either way, a pinned user's picture is the size of the icons around it, and the logo's row, the buttons and the row of Minimize Menu and the cog keep their heights too: everything ends at the same pixel open or minimized, whatever the font, the size of text or the length of the site's name. A window of 691 to 960px, which shows the menu as its icons whatever the member keeps, has the same rows. Minimized, an entry says its name where the pointer rests on it, and so do the lists of Tasks and the conversations of Messages when folded.

**The widths**. The open menu is 225px wide and the page beside it 685px: the two are `--menu` and `--page` in `web/styles.css`, and together they are the site's one width, 910px, which the page takes alone, less the 76px of the icons, when the menu is minimized. A site name of ten letters or more is set in the smaller size in the menu, so it stays on one line. The second menu inside Tasks is 241px wide and the one inside Messages 365px, until a member drags its edge.

**Messages and Tasks use the empty space at their right**. The menu and the page's left edge stand where they do on every page, and the page of these two goes on to 24px from the window's edge, 1180px wide at the most: at 1440 it is 926px instead of 685, at 1920 1166px. `body.roomy` in `web/styles.css`; every other page keeps the one width. The second menu starts open wherever the page beside it keeps 480px, which an open first menu leaves from a window of about 1030px on; in Messages it gives way down to 240px for that, and a width of the member's own leaves the page 360px. A tablet has the same (`fold2`, `sideFits` in `page/shell.js`).

**A menu taller than the window**. The menu scrolls by itself. The site's logo stays at its top; the two buttons, Minimize Menu and the gear (`#railkeep`) stand after the last entry, or at the foot of the window while there are entries past it, at the same place open and minimized. An edge with entries past it fades (`railFit` in `page/shell.js`), and a page arrived at whose own entry is past an edge brings it in. The widgets come after the four: scrolling on past the last entry brings them up, one with four lines or more scrolling within itself and never less than its heading and three of them. The Tab key's first stop is "Skip to the page", past the menu.

**The bar at the foot of a phone**. At 690px and under the left menu is the bar at the foot. First, and always there, is the button that writes a post, a filled circle with a plus so it is not taken for an entry (a visitor has the button that signs in there); then the member's own profile, always there too; then every entry of the menu, in the menu's order, in a strip that moves sideways. Five entries show whole and the sixth is cut in half by the screen's edge, which says there is more (seven and a half from 480px, nine and a half from 600px); with few entries they share the strip. The strip stays where the reader left it from page to page, and arriving on a page whose entry is past the edge it opens on that entry. Last in the strip is the cog that opens the Left Menu window. A number stands on an icon where something waits there.

**On a phone, the whole menu pulls up from the bar**. On the bar's middle stands a small handle, to pull or to press; a swipe up anywhere on the bar does the same, and a swipe sideways moves its strip. It brings the menu over the page, which is dimmed and waits: every entry with its name and what waits there, two side by side in the menu's order (three from 480px), the open page's entry marked, then New Source. Each is 44px high, down to 40 on a low screen, so that twenty-four fit without scrolling on a phone 640px high. At its foot a field goes anywhere: typing narrows the entries, those that open with the word first, and finds the other apps, people, teams, listings, guests and reservations, then notes (`GET /api/search?go=1`, which leaves out the site's own words and every other source unless an `@` comes first); Enter goes to the first, or to Search where there is none. While the phone's keys are up, the menu stands on them. Pulled down, a press beside it, Escape, an Android phone's Back or going somewhere puts it away, and the bar stays in reach all the while. A visitor's bar is the button that signs in, and has no handle. `page/wholemenu.js`, tested by `page/wholemenu.test.js`.

**On a tablet, the menu opens over the page**. From 691 to 960px the menu is its icons, with its arrow under them. One press on the arrow opens the whole menu over the page: every name and number, with New Note, New Source and Minimize Menu always in view, as on a wide window. Its icons stay where they are, and so does the page, dimmed and waiting. A press beside it, Escape, Minimize Menu, Back or going somewhere closes it. The choice a member keeps for wide windows is not touched (`railOverSet` in `page/shell.js`).

**The menu keeps its width**. Open or folded is one choice for every page, kept in the browser, and only the fold changes it: opening Tasks or Messages does not. Their second menu starts open where there is room for it (above), and the reader's own choice is kept, one beside an open first menu and one beside a folded one.

The other menus were on the ledger already: the entries of a profile and of a post (`@SourceMenu` and `@IdeationMenu`), every three-dot menu (the lists under the ledger's dropdowns), the lists of Tasks (`@PendingTasks`, `@CompletedTasks`, `@ArchivedTasks` under `@tasks`), the groups of Connectors (`@ConnectorGroups`) and the ranges of AI Usage (`@TimeRange`).

Four pages this code needed had no user. Two were written as users of the platform (`registry.js`): `@saved`, `@moderation`. Two existed and were only placed under `@apps`: `@Search` and `@Media`. A page that has no user is not built: writing a post is a window over the page you are on, not an address.

An app takes precedence over a post with the same name, as it did on the old platform. What is not a page is not on the ledger: `/api/...` is how the web app talks to the server, and files such as `/app.js`, `/robots.txt`, `/healthz` and `/site.json` are read by programs.

## What things are called

The ledger is the source of truth for names as well as for content. A part of the site that stands for a user on the ledger shows that user's own name, cover and description, read live: the search page is `@Search`, the stats page is `@stats` ("Interactions"), the button that signs in is `@login`, the way out is `@logout`, "See More" under a list is `@SeeMore`. Rename one on the ledger and every open page follows within seconds, with no deploy. The code holds the ids it has to find (`LEDGER` and `WORDS` in `server.js`), never what they are called. Because a word is kept by its id, a handle changed on the ledger is followed like a changed name, and the addresses a page builds use the handle of the day.

Every icon the page draws is a user's cover too. An app, a field or a person shows its own; an icon of the interface (a lock, a check, a cross) is the cover of the user born `@Icon` and the icon's name (`@IconLock`, `@IconCheck`), listed under `@Interface`, which is placed under `@Legend`. Change a cover there and the icon changes on every page. `npm test` fails when the page asks for an icon that has no such user in `registry.js`.

**A menu is a tree of users**. A menu of several levels is a user, the users placed under it, and the users placed under those. Each entry is one user: its name is what the entry says, its cover the icon it wears, the first line of its description what it says when the pointer rests on it, and its number among its parent's followers where it stands. The ledger alone says what the menu holds:

| On the ledger | In the menu |
|---|---|
| rename an entry's user | the entry says the new name |
| change its cover | it wears the new icon |
| sort the followers of the user above it (Sort followers, in that user's menu) | the entries stand in the new order |
| unlink an entry | it leaves the menu, and the next start does not put it back |
| place another user under an entry | it joins: pressed, it is referenced in the note; one that has users under it opens them one level further |

The first tree is the bar of the New Note window, `@NewNoteMenu`, placed under `@NewPost`. Under it stand its three buttons, `@NewNoteAdd` (the plus), `@NewNoteReply` and `@NewNoteWho` (who can read the note). Under the plus: `@NewNoteUpload`, `@NewNoteToSource` (which holds `@Mentions`, the ledger's kinds of link to a user), `@NewNoteToNote` (which holds `@Ideas`, the kinds of link to a post) and `@NewNoteEmoji`. Under Ask (`@NewNoteReply`, named Reply, since Reply also means answering a note): the list of forms the ledger names Human Replies, and `@NewNoteAIReplies`, which holds the list of AI. Under who can read it: `@NewNoteAsAnswered`, `@NewNotePublic`, `@NewNoteForTeam`, `@NewNoteJustMe` and the Teams app, where the writer's own teams stand. The page types none of these titles: it reads the tree (`menuKids`, `page/start.js`) and keeps only what a press on an entry does, found by the handle the entry was born with, so a renamed handle moves nothing. The server reads every tree in one question (`menus.tree`) and keeps it with the rest of what it remembers of the ledger's names (the legend, below), so drawing a menu asks the database nothing.

**Menus of one level, and where every menu is found.** Everything a person chooses or reads from is a menu too, of one level: a row of tabs, the choices of a filter, the orders a list can stand in, the columns of a table, the lines of a list of facts, the states a thing can be in, the entries of a dropdown, the steps of a guide, the months. Each is a user for the menu and one for each choice (`M(...)`). Each choice carries a key, which is what the page's code calls it (the name of a tab, the value a filter sends); the page reads the choices with their keys, decides by the key and says the name, so renaming, sorting or unlinking one on the ledger changes the menu and nothing else: sort the columns of a table there and the cells move with their headings. A user somebody places under such a menu has no key and is left out, since a press on it could mean nothing.

No list is typed in the page any more: 128 menus with their choices stand on the ledger. All of them are found under `@Menus`, which stands under `@Legend` beside `@Interface`: under it one group for each app (`@ReservationsMenus`, `@PayrollMenus`, `@NotesMenus`), and in the group the app's menus, with the menus the ledger held before (the views of Calendar, the filters of Messages, the dropdowns, the left menu) beside them. An app's own menus are declared in its own file, `apps/<id>.menus.js`; those of several apps or none in `menus.js`. An entry that is an app or a field already (`@Listings` among the tabs of the ratings, `@DueDate` in the menu of a task) is that user itself, placed in the menu.

- **What the page is sent.** Every menu goes with every page, in as few words as say it (`menus.wire`; `menuOpen` in `page/start.js` opens it): a choice's icon only where it is not its menu's, its description only where the page says it. The server keeps it with the names (the legend, below), so no menu asks the database anything.
- **A state keeps its name.** A menu of names (the states of a task, why an answer did not come) is also asked for one name at a time. One taken out of its list on the ledger leaves the filters, and what is still in that state says its name.
- **Kept out of the way.** The choices are sources like any other, but the list that opens on an `@` in a note, and a member's search, leave them out, as they do the texts of the site. An administrator's search finds them by name, and anyone finds them by their handles.
- **The dropdowns** on a source, a note and a link hold every entry they show since that day: Subscribe, Mute, Block, Report, Sort followers (`@SortFollowers`) and Mass editor (`@MassEditor`) were added by the code before.
- **A list typed again fails the tests**: `menus.typed.test.js` reads the page with a parser and names any list written out in it; `menus.test.js` holds every menu to being declared, drawn, and asked for by keys it has.

What stays a text of the page is a sentence, a button of its own (Save, Cancel) and the label of a field: each is a user under `@Words` (words.js), and the words in the code are only what it was born with.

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

**Every kind of link between two sources is seen on the page of both** (who had put his teams under each other and "went on-chain to see if those relationships are made and if those orders are recorded on-chain. I didn't see them there": they were on it, as links of a kind that stood in neither list). Followings and Followers hold the kinds the ledger places under those two entries and every other kind under `@Follows` that it does not hide (`sideTypes` in `server.js`), so a new kind is seen from its first day. A line says the place its link holds in a list sorted by hand (Chain Number: the teams under a team, the entries of a menu), and at the foot an administrator reads which kinds the list still leaves out, such as the ones an app keeps to itself, each leading to its chains in History.

`GET /api/legend` answers the words a page borrows. They also travel inside the page itself (`window.MENCH_WORDS`), so a menu is named from its first moment.

`/about` explains Mench as a tree of notes, which the app Documents shows with the names of the kinds and types as the ledger has them. See "Documents, and About".

`registry.js` lists the few users the platform needs to exist (the user of a new app, for one). The server writes one, as the site's own user, only when the ledger has never held that handle. After that the ledger decides: a user renamed or removed there is not put back.

## Staying current

Nothing the site shows is written into the code or kept for long. Every page and every API answer is read from the database when it is asked for, so a chain added through `mench.append()` from anywhere (the site, a script, a database client) is on the site at the next request.

- **The pulse.** `GET /api/pulse` answers with the id of the newest chain that is more than a view. The server asks for it once a second at the most, and with it what the new chains are about. A change made straight in a cache table, past the ledger, is not seen by it: nothing writes there.
- **Names and lists are kept in memory** (`memory.js`). What a source is called, the icon it wears and what stands under a list are read once and kept. An answer more than five minutes old is given as it is and read again behind whoever asked. The pulse tells the memory which sources the new chains are about, and only what was made of those is read again: a rename shows at once, and an import that writes a thousand sources drops nothing it has no part in. A note, a link with a note in it, a count of either, and who may read what are never kept.
- **The mark.** Each reading of the legend carries a mark, twelve characters made from what it holds. `GET /api/pulse` repeats the mark of the server's reading beside the pulse (`l`), and an open page asks for the legend again only when the mark it holds is another: writing a post no longer has every open page fetch every name again. `GET /status.json` says how often the legend was read from the ledger since the server started (`names.read`) and when last.
- **Open pages.** Every five seconds an open page asks for the pulse. When it has moved, the page reads its content again and, if the answers differ, shows the new reading in place: a new post appears, a removed one leaves, a renamed site changes its name in the menu. The reader keeps their place. A page someone is writing on is left alone, and a list lengthened with "Show more" keeps its rows and offers the latest instead.

One limit: an email address or phone number is found at sign-in in its one plain form (lower case; a phone number with its country code), so one typed straight into the database in another form is not found.
