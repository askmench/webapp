# The site itself

What every site and every page shares: its menu, its words, its addresses, who administers it. What Mench is, in full: https://mench.com/about

## A site's first page

Each domain is an entity on the ledger. The server reads the request's host name, finds the entity that lists it, and loads that entity's home: its name, its picture as the logo and the tab icon, and its background image or video across the whole home page.

Every page has two columns: the menu and the content. The logo at the top of the menu leads home, so the menu has no Home entry, and on the home page itself that logo steps aside for the page's own. Signed out, the menu's one large button signs in; signed in, it writes an intent. A visitor's menu holds only what a visitor can use, the search page and the stats page, each under the name the ledger gives it (`@Search`, `@stats`); Notifications, Saved and the member's own profile come with signing in. `/` or Ctrl/Cmd-K opens the search page from anywhere. A home page opens with the site's logo, name and description at the top of the content column, level with the first entry of the menu. The intents follow straight after, in a tinted, frosted pane that is exactly as tall as the intents, so the picture or video shows through it and below it. The page runs on for one more window below the last intent, so a reader can scroll every intent out of sight and see the whole picture. Nothing is laid over the picture or video itself: no shade and no gradient. The menu and the site's name are kept readable by the shadow of their letters, and a site the ledger lists under `@HomeBlackFont` has them written in black. An intent on a home page shows its author, title and text, without the row of counts it has elsewhere. A visitor sees the intents alone; the two tabs above them, named by `@Home` and `@Followings`, are for someone signed in.

Readers are told that a site runs on Mench in one place only, its sign-in page. Programs are told on every answer: an `X-Powered-By: Mench (https://mench.com)` header, a `generator` line and a comment in the head of each page, and the first lines of `/robots.txt`.

## What a press opens, shown before the press

With a mouse, the whole frame of an intent or of an entity in a list turns a shade darker under the pointer (a shade lighter in the dark, `--hover`), and the pointer is a hand. An intent shown inside an intent is a frame of its own: under the pointer it alone is shaded, not the intent around it. On a phone a touch leaves no shade behind.

## Administrators

Who is an administrator is said on the ledger, not in a setting. An administrator is a member who holds `@SuperpowerOfIdeation` (placed under it, or following it; a superpower cannot be followed by a member's own press, an administrator gives it) and is an active human: placed under `@ActiveMembers`, or under another list that `@ActiveHumans` ("Active Humans") holds. Someone placed under the superpower who is not an active human is not an administrator.

**One superpower**. `@SuperpowerOfIdeation` is the only superpower on the ledger. People are not carried over, since being placed under Ideation makes an administrator: a member who held only one of the two holds none afterwards. Reports are limited to the holders of Ideation, and every app the site places under a superpower is placed under Ideation. A superpower that an intent names (a report limited to it) is left for a person to deal with, and the log says so, since taking the link back would open the intent.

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

The site invents no names, and that holds for its own sentences too. Every text the page or the server writes itself (a label, a heading, a sentence, a refusal, a line of an email) is an entity on the ledger, born with that text as its name, written by the site and listed under `@Words` (itself under `@Interface`): one list for each part of the site (`@WordsTasks`, `@WordsMessages`, `@WordsThePageLogin`, `@WordsWhatTheServerAnswersAboutTasks`, …), each holding its texts in the order they are written. The page and the server say the name the ledger gives that entity today. Rename one on the ledger and every open page shows the new words within seconds, and the server answers in them with no restart; `{}` in a name is where a value goes, so a renamed sentence can put its values elsewhere. Hold Alt and click any text on the page to open its entity.

| In the entity | Where it is used |
|---|---|
| `Hx('SayOpenTheChat', "Open the chat")` | Inside HTML. The words are made safe, a value is put in as it is |
| `Mx('SayPress…609e', "Press <b>New message</b>, then write.")` | Inside HTML, with plain `<b>`, `<i>`, `<code>` and the like kept as tags |
| `Tx('SaySavedItems8liy', "Saved {} items", n)` | A place that takes plain text: a toast, `textContent`, a title |
| `Sx('SayEnterAName', "Enter a name")` | The server (`say.js`): what it answers, an email |

- **Nobody writes these calls by hand.** Write the text plainly and run `node tools/words.js --write`: it reads the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`) with a parser, reads each joined chain of strings as HTML, and wraps what a reader is shown (the words between tags, `aria-label`, `title`, `placeholder` and `alt`, and strings handed to something that shows them). A sentence that runs across a `<b>` or a link stays one text. Run twice, it changes nothing the second time. On a merge conflict in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), keep your own line and run it again. The parser, acorn, is a development package of this project: `npm install` brings it, and nothing the server runs needs it.
- **A text's handle is made from the text** (`handleOf` in `words.js`): `Say` and its words run together, plus four characters when the text is anything but plain sentence case. The same text is the same entity wherever it is written. Edit a text in the source and `node tools/words.js --fix` gives it the handle of its new words, which is a new entity; the old one leaves the ledger at the next start (`registry.leave`), unless anything else is linked to it, and is written again if the site ever says it again.
- **What Mench calls a thing is said by its entity** (`terms.js`): `Hx('SayNobodyElseIsInThisSpace', "Nobody else is in this {space}")`. The word in braces is how the code calls it, and what the page shows is what the entity behind it is called today, one or several, small or capital, with the article it needs. So one name on the ledger, `@Spaces`, changes the word in every text of the site. The entities that hold such a word stand under `@Terminology`. The server sends the page only the words that differ (`terms`, beside `said`), and a page that is open follows within seconds. The braces are no part of a text's handle, so the same text is the same entity with them and without. `node tools/words.js` fails where a term stands bare (AGENTS.md, "Saying what Mench calls a thing").
- **The server's own texts** go through `Sx` (`say.js`). The same tool wraps them, but reads a server source another way, since most of its strings are not for a reader (SQL, keys, lines of the log): a text is wrapped where it is handed to something that answers a person. That is a refusal (`new Say("…")`, `new Refuse("…")`, `new Fail(404, "…")`, `fail(…)`, `pass(…)`) or a property a reader is shown (`error`, `intent`, `why`, `message`, `bad`, `cols`, `rows`, `placeholder`). Anything else a person reads is marked by hand as `Sx('', "…")`, and `--fix` gives it its handle. `node tools/words.js --loose` lists what still reads like words and is not wrapped, to look over.
- **A text is read when it is said**, never once when a file is loaded: a text kept in a table from the start would not follow the ledger. A table of texts is a table of functions (`WAIT`, `APP_STATE`), and an adapter's instructions are a getter. A sentence with a count has its one and its many as two texts ("1 page is waiting…", "{} pages are waiting…"), so each can be reworded whole. A text never runs over several lines: a line break is kept outside it, as markdown's marks are (`'## ' + Sx(…)`).
- **A text that must carry something stays usable.** The sign-in code's message is said as the ledger has it while its words still hold the code, and as it is written in the code once a renamed text has lost its place for it (`Sx.carrying`), so a rename locks nobody out.
- **The server needs no parser.** At its start it finds the calls in the sources (the page, then every source of the server), and `registry.write` writes the ones the ledger never held, as the site. It keeps their names in memory (`memory.js`), tells the page only what changed (`said`, beside the other names the page is given), and says its own texts as renamed.
- **A long text** (over 233 characters, the longest a name may be) is named by its beginning and keeps its whole self in the entity's description, which is then what is shown and what to edit.
- **What is not a text of the site**, and so is not wrapped: what is written on the ledger as content (what waits in `tray.js`; the title and lines an import gives an intent it brings in; the intent that reports an entity); what an AI is told (`ai.js`: its instructions are written for a model, and a reworded one changes what it answers); values kept as words (Yes and No on a field, a task's state); the names in an example intent; and lines of the log.
- **Tests.** `node words.test.js`: handles, the calls, the three functions of the page (a name from the ledger is never read as HTML), what the server says before and after a rename, that every entity that calls `Sx` requires `say.js` and no text runs over several lines, and, where a parser is at hand, that no text of the page and no refusal of the server is written bare.

## A home page chosen on the ledger

A site's home page is its name, its words, its background and the intents it pins. Which page it wears is on the ledger too: a site listed under an entry of `@HomePageTheme` wears that entry.

`@HomeTree` (written once by `registry.js`, with Mench's own site under it) opens a site on its intents as a tree to walk. The site stands at the root, as the entity it is. The intents it pins are its first branches, and each intent branches into the intents it leads to. One node is "here": what it leads to is named beside it, and a press steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press as well. The arrow keys walk it too. A site with one pinned intent opens on that intent.

- **Give a site this home, or take it away.** On `@HomeTree`'s profile, add the site under it or unlink it (see "Managing by hand"). The change shows within five minutes.
- **Grow the tree.** Pin intents to the site, or reference more intents from the ones in it. Nothing is drawn that is not an intent on the ledger, and an intent behind a limit is left out with everything after it.
- **The words.** The line under the site's name is the first line of `@HomeTree`'s description. The button to the document of `#about` says the name of `@LearnMore`. Rename either on the ledger and the page follows.
- `GET /api/forest` answers the tree for the site asked: `{ roots, intents: { hashtag: { title, text, by, next } } }`.

A reader who asked their device for less motion gets the tree standing still.

## Fonts and the size of the text

Three of those fields change how the site looks: `@HeaderFontStyle`, `@BodyFontStyle` and `@FontSize`, asked of a member in Discovery Design and of a site in Website Settings. What each option draws is on the ledger as well (`fonts.js`), where the earlier platform kept it:

- **`@GoogleFontFamily`** lists every font; the value of the link that lists one is what Google Fonts is asked for (`DM+Serif+Display`, `Montserrat:400,700`, `Inter:wght@400;700`).
- **`@CSSFontFamily`** lists every font; the value of that link is its CSS font-family (`'DM Serif Display', serif`). A font with no Google family is drawn from this alone.
- **`@CSSFontSize`** lists the sizes; the value of that link is how large the size draws the text, as a multiple of the usual size (`1` for Small and Medium, `1.15` for Large; a number from 0.7 to 1.6, changed on the ledger alone).

So another font is an entity placed under one of the two fields and listed under the two families, and a size is changed by changing the value of its link: no change to the code.

- **Whose choice a page wears.** The signed-in member's, on every site. Where the member chose none, the site's own. Where neither did, the stylesheet's. Each of the three is decided by itself.
- **From the first moment.** The server puts the reader's design in the head of the page as it sends it (the fonts' stylesheets and a few rules), so a page never opens in one font and changes to another. `GET /api/me` and `/site.json` carry the same choices (`design`), and the page follows them when a member signs in or out or a choice is saved anywhere.
- **Tried before it is saved.** Choosing a font or a size in the Entity Editor shows it at once (`GET /api/fonts` says what each option draws). Save keeps it; closing without saving puts the page back.
- **The header font** is worn by headings (`h1` to `h4`) and the titles of intents; a font that has one weight is drawn in it, not thickened. **The body font** is worn by everything else except code, numbers set in the monospaced font, and the site's own name.
- **The size** multiplies every size of text. `web/styles.css` writes its sizes plainly, in pixels (`font-size: 14px`); the server sends the file with each one multiplied by `--fs`, so nothing written there has to remember the size. Sizes that follow the window (`clamp`, `min`) are left as they are. On a phone, a size under the usual one never takes a box someone types in below 16px.
- **Checked before it reaches a page.** A family is letters, digits and spaces; a size is a number in its range. A value that is anything else is not used, and the server says so in its log at the start, where it lists every font and size the ledger offers and how many chose each.

## Asking first

Taking something back is asked first. Unfollowing and unsubscribing open a sheet at the foot of the window with the button that does it; removing an entity, an intent or a link opens a window that says what will happen. The server refuses a removal that does not say it was confirmed.

## Every address is on the ledger

A page has an address only if the ledger holds something by that name. There are four shapes and no others:

| Address | What it is on the ledger |
| --- | --- |
| `/` | the home of the site you are on: the entity whose handle is the domain |
| `/@handle` | an entity |
| `/hashtag` | an intent |
| `/handle` of an app | an entity listed under `@apps`, such as `@stats`, `@history`, `@Search`, `@login` |

The code knows each app by its id and reads the handle when it builds a link, so renaming `@history` on the ledger moves the page with it, and the menu on the left is those entities under their own names and covers. Nothing in the menu, and no page, is named by this code.

## What a link says where it is pasted, and a site kept as an app

`sharecard.js`. A link pasted into a message or another network says the page it leads to: an intent its title, its first words and its first photo; an entity its name, the first line of its description and its picture; an app what it is; the home page the site's name, tagline and the picture behind it. All of it is read as a visitor reads it: a limited intent, a photo of one and an address nobody has say the site's name and nothing more. Only programs that read links and people who are not signed in are sent it; the page of a signed-in member names itself once it is drawn.

A site can be kept on a phone or a computer as an app of its own, under its own name and picture: `/manifest.webmanifest` says what a browser needs for it. On Android and on a computer the line at the top of Apps has an Install button once the browser offers it; on an iPhone or an iPad it says how (Share, then Add to Home Screen). It is the site itself without the browser around it: nothing is kept on the phone, and there is nothing to update.

## A picture from another site waits for a press

Whoever keeps a picture learns from its address that an intent was opened, and whatever words were put in that address: an AI model that a web page took over could send out what it was told that way. So a line of an intent that is the address of a picture or a video loads by itself only where the site itself answers, where Mench keeps its files (`home` in `media.js`), or where a connector made for pictures lends it (`pictures` in its adapter: GIPHY's). `LEDGER.pics` holds those. Any other is a button that says whose picture it is, and a press loads it, without saying which page asked (`picOurs` and `picWaits` in `page/renderers.js`, `page/pictures.test.js`). A photo or a video sent to Mench is an entity, and shows as it always did.

## Apps: everything runs through one

File: `applayer.js`.

- **Every view is an app.** The three addresses that are not an app's handle are apps too: `/` is `@Home`, `/@handle` is `@Profile` and `/hashtag` is `@Intent` (`/profile/handle` and `/intent/hashtag` lead to the same pages). The windows that write are apps as well: `@New` (an intent or a reply), `@Editor`, `@NewEntity`, `@EntityEditor`. All of them are in the App Store with what they do; the two editors are listed for administrators only, as the ledger has them, and New Entity for the members who hold the superpower of Ideation, which is who may make an entity. An app that opens on an intent or an entity asks for one when it is pressed there.
- **The app in front.** A page says which app it is with every request (the header `x-mench-app`); a window that is an app is the one in front while it is open, and a listing, booking or person window is its own app's wherever it was opened from. Without the header the server reads the address the request came from. It is an intent of where a thing was done, never a permission: a name that is no app counts as none, and what a member may do is decided as before.
- **Every chain says its app.** Whatever a request leads to is written through `mench.append_via(app, ...)`: the stamp is put on where statements leave for the database, so no writer has to pass it on and none can forget. Work with no page behind it is its app's doing: a loop's run and everything it sets off is Loops', a connection's update and what a PMS or a phone network sends in is Connectors', the month's invoices are Genie Billing's, a batch or an agent's task taken up later is All AI Agents', and anything asked with a key (the API, `/mcp`, `/a2a`) is the API's. An answer an AI writes to an intent is the doing of the app the intent was written in. The server's own start (the registry, the words of the site) writes with no app: 0.
- **Every load is a view** of its app: see "A glance, and visits".
- **Reading it back.** The ledger page shows the app on each chain (the field `@ChainApp`, Chain App) and filters by it: `GET /api/chains?app=<handle>`, or `app=0` for the chains with none. The index `chains_app` covers only chains that have one.
- **A new view** needs three things and nothing else: an entity under `@apps` (the registry writes it), its entry in `APP_VIEWS` in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), and its state in `APP_STATE` in `server.js`. Its loads and its chains are then counted with no further code.

## One window at a time, asked for once

- `page/onewindow.js` holds the rule for every window over the page (each is a `<dialog>` shown with `showModal()`).
- A window that reads from the server first (the Left Menu Editor, the entity editor, changing an intent, an AI app's connection, sorting followers, removing an entity or an intent, a rating, a listing, a booking, a person, a connection's objects, occupancy and settings) shows the loading window, with its bar, the moment it is asked for. Asked for from inside a window, that window shows the same bar along its top edge. The page behind cannot be pressed meanwhile, and a second request is dropped.
- A window shown while another is open closes the other. A confirmation, a choice or a window asked for from inside the open one stays above it, so answering it returns to where the member was.
- The same window asked for twice is shown once.

## The Left Menu Editor, pins among the apps, and the widgets

The cog at the foot of the open menu opens the Left Menu Editor (`@LeftMenuEditor`). On top is everything in the menu in one list, in short rows so all of it shows: apps, pinned entities and pinned intents together, put in order by dragging or with a row's arrows. A pinned entity wears its own picture; a pinned intent wears a hashtag, or the picture of the AI app it references. Under the list is one search: plain words find apps, `@` finds entities, `#` finds intents, and the info button beside it says so. With nothing typed it offers the next twenty apps that are not in the menu. What is added goes into the list on top and blinks there. Nothing is written until Save menu.

**Two columns, sorted widgets, Restore Default Menu**. The window is wider and its top is two columns: on the left everything that is in the menu, on the right what can be added, with the search on top of that column and every app that is not in the menu under it (not twenty of them). A plus puts one into the left column. Each column scrolls by itself, and on a screen under 690px the two stand one above the other and the window takes the whole screen. Under the columns are the widgets, each with its switch and now also put in order, by dragging or with its arrows. *Save menu* saves all of it in one request: `items`, `widgets` (what was turned on or off) and `widgetOrder` (the widgets' handles in order). A widget's place is the number of its link under the member's menu, 1000 and up, written only where it differs from what the member had or from where the ledger's own list has it; a widget the member never touched stands where that list has it. The widgets are drawn under the menu in that order, the three that have code of their own (AI Chats, Recently Created, Who to Follow) included: each box is given its place in the menu's column. "Use the site's menu" is named **Restore Default Menu**: it takes back the member's apps and, now, their widgets too (which are on, and their order); their pinned entities and intents stay. The window's buttons stay in view however long its lists are (its form was laid out as a grid, which pushed them out of a short window).

**Three columns, one line a row, no arrows**. On a wide screen the window is three columns side by side: *In your menu*, *Apps available to add*, and the widgets; on a phone (690px and under) the three stand one under the other and the window takes the whole screen. The window is one size whatever its lists hold, and each list scrolls in its own column. Every row of the three is one line of the same height (22px; 32px under a finger): a picture, a name, an **i** and, last, what its column does with the row: an x that takes it out, a plus that adds it, a switch that turns the widget on or off. The **i** says what the row is, as the writing window's menus do: the name, the handle and the description the ledger keeps for that entity (`GET /api/glance`; for a pinned intent, its title and its own words), on the pointer over it or on a press. A widget's description is no longer written under its name. The line on top of each column has an **i** of its own that says how the column works. There are no up and down arrows: a row of the menu or of the widgets is put in order by dragging it, with a mouse from anywhere on the row, with a finger by the dots at its left edge (so the list still scrolls under a finger anywhere else), and from the keyboard with the up and down arrow keys on those dots. The dots show when the pointer is on a row, and always where there is nothing to hover with. A list longer than its box moves under a row held near its top or its foot. What is saved, and how, is unchanged. On a phone the window opens from the cog at the end of the bar at the foot (see "The bar at the foot of a phone").

**Apps available to add**. The middle column is titled *Apps available to add*, with how many apps the member can add beside it, and its search stands under the title. Its apps are the ones the member can open that are not in their menu: the App Store's featured apps first, in the order `@FeaturedApps` holds them (each app's place there is sent with it from `/api/mymenu` as `featured`), then the site's own menu, then A to Z. The first 55 are drawn; when the reader scrolls to the end of them, 55 more come (the row at the foot, *Show more*, loads them as it comes into view, or when pressed), and so on up to 250. Past 250 the column says so, and the search finds the rest: a search looks through every app, and its results are drawn the same way, 55 at a time. A new search starts again at the top with its first 55; adding an app keeps what is drawn and where the list stands. The server sends every app at once, so a batch is drawn without asking it again.

A place in the order is one number over apps and pins alike: an app's is the number of its link under the member's menu (`mymenu.js`), a pin's is the number of its `@PinnedInMenu` link. `POST /api/mymenu { items: ["@app", "@entity", "#intent", ...], widgets: { handle: true | false } }` writes all of it in one go.

The widgets are the entities the ledger lists under `@LeftMenuWidgets` (`widgets.js`), drawn under the menu's entries: AI Chats, Recently Created and Who to Follow, on for everyone (the value `on` of their link in that list), and Trending Intents, My Tasks Due, Recently Viewed, Saved, Upcoming Events and AI Usage, off until a member turns one on. The editor has a switch for each. A member's choice is for them on that site: a link from their own menu to the widget, after the menu's entries, whose value is `on` or `off`. `GET /api/widgets` reads them with what each shows. Upcoming Events is the member's upcoming events as the Calendar has them; an intent that references Event RSVP says when it is with `@EventDate`, a setting that takes a day and time.

## Pins in the left menu

A member pins any entity, or any intent they can open, under the apps of their own left menu. A pinned entity shows its picture, its name and the number of intents it wrote. A pinned intent is shown by its hashtag alone, wherever it is pinned, with the number of intents in the tree it leads to. A press opens it. Pins are added in the menu's own window (the cog): search entities and intents there, and a pin is saved as it is added; taking one out is asked once more. Twenty-four at the most.

A pin is a link of the hidden type `@PinnedInMenu`: from the entity to the member, or from the member at the intent. `GET /api/pins` reads them with their counts; `POST /api/pins { add | remove: "@handle" | "#hashtag" }` writes one.

### An app with what it opens on

An app that opens on an intent or an entity stands in a left menu with that one chosen, so it is one press away: Documents with `#about`, Tasks with one space, Presentation with an intent (`pins.js`). It wears the picture of the app and says the hashtag of the intent or the name of the entity.

- **In the Left Menu Editor.** Every pinned intent or entity has a choice in its row, *Its own page* or one of the apps that can open it. And an app that has no page of its own (Documents, Presentation, Sheet, Forms) is among the apps to add: its plus asks which intent it opens, and it can be added again with another.
- **Which apps, and where they open**, is said once, in `OPENS_ON` of `apps/6287.js`: with an intent, Documents, Presentation, JSON, Context, a Sheet its reader may open, Forms for a form, Tasks for a task, Loops for a loop; with an entity, Context, Tasks and Spaces for a space of theirs, Messages for a member. History is for administrators, and a hidden app is not offered.
- **On the ledger** it stands under the entity that keeps the menu, so it is in that menu alone (a pin with no app is in every menu of its member). An intent: a link of the type `@Pin` from the menu to the intent, as a site pins an intent on its home. An entity: placed as an app is, its value beginning with `pin`. The number is its place; the value names the app by its number (`@44348`), so a rename changes nothing, and an app merged into another is followed.
- **In a site's menu** it is there for everyone who has the site's menu, at its place, or after the entries when it has none. An intent has to be open to everyone, and an app that asks for a sign-in is shown to members alone. Whoever runs the site writes it: `POST /api/pins { site: true, add | remove: "#about @Documents", num }`.
- **In a member's own menu**: `POST /api/mymenu { items: ["@Search", "#about @Documents", ...] }`. `GET /api/pins?of=%23about` says which apps can open one.
- An app that is gone, or not open to its reader, leaves the page of the intent or the entity itself behind the entry.

## The back arrow

The arrow at the top of an intent, a profile, a form, a document, a sheet or a presentation does what the browser's back does: it goes one page back while the page before is one of the site's own, whether it was reached inside the site or loaded whole from one of its pages. On the first page of a visit (a bookmark, a typed address, a link from another site, a new tab) it goes where its address says, home or the app it belongs to. Every entry the page writes in the tab's history carries how many of the site's pages lie behind it (`mDepth`), so a reload keeps it.

## The left menu

**The left menu is the entities the ledger places under `@LeftMenu`, in the order of the numbers on those links** (`leftmenu.js`). The page holds no list of its own. Open `@LeftMenu` and every entry and button of the menu is there; open any of them (All Agents, say) and `@LeftMenu` is among the entities it is placed under. So the menu is changed on the ledger: place an app under `@LeftMenu` and it is offered, take it away and it is gone from every menu (its page still opens by its address), change the number on its link and it moves, rename it or change its cover and the menu follows.

What the link that places an entry says (its value) decides whose menu it is in and which part of the menu it is. Words are separated by commas; with none, the entry is in the menu of everyone who can open it.

| The link says | The entry |
| --- | --- |
| nothing | is in the menu of everyone who can open it: Search, Notifications, Messages, Saved, Tasks, Apps |
| `follow` | is in the menu of a member who follows it, and of everyone on a site that follows it. Every other app that is a page of its own is listed this way (All Agents, Connectors, Feed, AI Usage and the rest), so the list holds every entry a menu can have |
| `no bar` | changes nothing: the bar at the foot of a phone holds the whole menu and scrolls (until then it left the entry out of that bar, which showed six: Saved) |
| `profile` | stands for the member's own profile (`@MyProfile`): shown under their own name, leading to their own page |
| `button` | is the big button under the menu, for a member (`@New`, born `@NewIdea`); with `visitor`, the one a visitor sees (`@login`); with `admin`, the second one (`@NewEntity`, born `@NewSource`), for every member who may open its app: every signed-in member; an app the ledger places under a superpower is shown to its holders alone |
| `fold` | is the control that folds the menu to its icons (`@MinimizeMenu`) |
| `foot` | is listed at the foot of the menu (`@WhoToFollow`) |

Who is offered an entry is the ledger's to say too. An entry of everyone's menu is not offered to a visitor when the ledger keeps the app for members (`@ForSignedInMembersOnly`). An entry had by following is in the menu of the member who follows it; on a site that follows it, it is in the menu of everyone there who may open the app: members where it is under `@ForSignedInMembersOnly`, administrators alone where it is under a superpower. A site or a member that blocks an app leaves it out of their menu. The server only adds an app that becomes a page of its own: what is taken away stays away. A ledger without the list falls back on the six entries the page used to hold.

**A member's own menu on a site** (`mymenu.js`). In the open menu a cog stands beside the fold (`@MinimizeMenu`, named Minimize Menu). It opens a window on the menu the member has, the site's until they make one, where they search the apps to add, take entries out and put them in order. Saving writes an entity of its own, as the member: named after them and the site, placed under `@PersonalLeftMenus` and under the site's entity, with each app placed under it by a link whose number is its place. From then on that list is their menu on that site, followed by their profile; the big button, the fold and the list at the foot stay as `@LeftMenu` has them. Each site has its own. "Use the site's menu" voids the entries (asked once more first) and keeps the entity for the next one. What can be added is every app the member can open at an address of its own.

**The Default Left Menu of a site**. A site's entity has the field *Default Left Menu* (`@DefaultLeftMenu`) in its `@WebsiteSettings`, of the data type `@DataMenuApps` (under `@DataTypes`): every app a menu can show, one line each with a box, two columns on a wide screen and one on a phone, the apps in the menu checked and first, in the menu's order, the rest after them A to Z, with how many are checked above. Saving the profile writes nothing new to keep it: what is checked becomes the site's follows and blocks, the same links the menu has always been read from (`leftmenu.checklist`, `leftmenu.setChecklist`). Checking an entry of everyone's menu voids the site's block of it; checking any other app follows it; unchecking an entry of everyone's menu blocks it, and unchecking any other app voids the site's follows of it. Only what changed is written, as whoever saved, and taking an app out is asked once more first. At least one app stays checked. Only an administrator changes it; others see it with its boxes off limits.

**A site's order and widgets**. The field has two parts, the apps and the widgets, each in two lists side by side (one under the other on a phone): *In the menu* / *Widgets shown*, checked, in their order, and *Apps to add* / *Widgets to add*, A to Z. Checking one puts it at the foot of the first list; unchecking one takes it back to the second. What is in the menu is put in order by dragging, as in the Left Menu Editor: a mouse anywhere on the row, a finger on the grip at its left edge, or the up and down arrows on the grip (`page/rowsorter.js`, which the editor uses too). Which apps are in the menu stays the site's follows and blocks, so an app another change has the site follow still shows. The order and the widgets are an entity of the site's own, written by whoever saves the first time: named "<site> Default Left Menu", placed under `@SiteLeftMenus` and under the site's entity, with each app placed under it numbered 1, 2, 3 ... and every widget placed with `on` or `off` and a number from 1000 (`leftmenu.siteDefault`, `setOrder`). The page draws the site's entries in that order, any entry the site has that it does not name after them as before, then the member's profile (`page/shell.js`). A member's widgets are their own choice where they made one, else the site's, else everyone's (`widgetsHere` in `server.js`); the Left Menu Editor opens on the site's. Turning a widget off is asked once more, as taking an app out is.

**Reset to default, always in the Left Menu Editor**. The button at the foot of the editor (until now *Restore Default Menu*, shown only once a member had saved something) is always there. With a menu or widget choices of their own on the site, it asks once more and then voids them: their apps and widgets are the site's again, in its order; their pinned entities and intents stay. With nothing of their own saved, it puts the site's menu back in the window and writes nothing.

**For now, only holders of Ideation customize a menu**. The cog that opens the Left Menu Editor is drawn only for a member who holds `@SuperpowerOfIdeation` (`ME.ideation`), on a wide screen and in a phone's bar. The server says the same (`customizes()` in `server.js`): for anyone else `/api/me` gives no menu of their own and no pins, the widgets are the site's, and saving a menu, a pin or a widget is refused with the reason. What a member saved before stays on the ledger, unread until the role is widened; until then they see their site's Default Left Menu.

**One height, open or minimized**. Minimized, the menu loses its words and nothing else: each entry keeps its row, its size of text and its icon's size, and its name stays in the line with no width (so a screen reader still hears it). A row is 25px either way, 29px under a finger, so twenty entries and the buttons under them fit a window 700px high; a pinned entity's picture is the size of the icons around it, and the logo's row, the buttons and the row of Minimize Menu and the cog keep their heights too: everything ends at the same pixel open or minimized, whatever the font, the size of text or the length of the site's name. A window of 691 to 960px, which shows the menu as its icons whatever the member keeps, has the same rows.

**Icons on the middle of the words**. In the menu's entries, its buttons and Minimize Menu, and on the button that signs in on a phone, an icon stands on the middle of the capitals beside it, in any font and any size of text, and a number on the same line. Letters sit up to a pixel and a half high in the box of their line, so centring that box left the icons low; `text-box` in `web/styles.css` centres the letters themselves. In a phone's bar, which has no words, the icons stand in the middle of the bar.

**A tenth narrower**. The open menu is 225px wide (it was 250) and the page beside it 685px (it was 660): the two are `--menu` and `--page` in `web/styles.css`, and together they are the site's one width, 910px, which the page takes alone, less the 76px of the icons, when the menu is minimized. A site name of ten letters or more is set in the smaller size in the menu, so it stays on one line.

**The bar at the foot of a phone**. At 690px and under the left menu is the bar at the foot. First, and always there, is the button that writes an intent, a filled circle with a plus so it is not taken for an entry (a visitor has the button that signs in there); then the member's own profile, always there too; then every entry of the menu, in the menu's order, in a strip that moves sideways. As many entries show as fit at 40 to 50px each, and the last of them is cut in half by the screen's edge, which says there is more: six and a half on a narrow phone, seven and a half from 400px, nine and a half from 480px, eleven and a half from 600px. With few entries they share the strip. The strip stays where the reader left it from page to page, and arriving on a page whose entry is past the edge it opens on that entry. Last in the strip is the cog that opens the Left Menu Editor. The floating button that wrote an intent is gone: the plus in the bar is on every page, Messages and Tasks included. Only a count of what is new is shown in the bar.

**The menu keeps its width**. Open or folded is one choice for every page, kept in the browser, and only the fold changes it: opening Tasks or Messages does not. Their second menu starts folded beside an open first menu and open beside a folded one, and the reader's own choice is kept for each of the two. At 960 pixels and under the first menu is its icons, and on a phone it is the bar at the foot.

The other menus were on the ledger already: the entries of a profile and of an intent (`@EntityMenu` and `@IntentMenu`), every three-dot menu (the lists under the ledger's dropdowns), the lists of Tasks (`@PendingTasks`, `@CompletedTasks`, `@ArchivedTasks` under `@tasks`), the groups of Connectors (`@ConnectorGroups`) and the ranges of AI Usage (`@TimeRange`).

Four pages this code needed had no entity. Two were written as entities of the platform (`registry.js`): `@saved`, `@moderation`. Two existed and were only placed under `@apps`: `@Search` and `@Media`. A page that has no entity is not built: writing an intent is a window over the page you are on, not an address.

An app takes precedence over an intent with the same name, as it did on the old platform. What is not a page is not on the ledger: `/api/...` is how the web app talks to the server, and files such as `/app.js`, `/robots.txt`, `/healthz` and `/site.json` are read by programs.

## What things are called

The ledger is the source of truth for names as well as for content. A part of the site that stands for an entity on the ledger shows that entity's own name, cover and description, read live: the search page is `@Search`, the stats page is `@stats` ("Interactions"), the button that signs in is `@login`, the way out is `@logout`, "See More" under a list is `@SeeMore`. Rename one on the ledger and every open page follows within seconds, with no deploy. The code holds the ids it has to find (`LEDGER` and `WORDS` in `server.js`), never what they are called. Because a word is kept by its id, a handle changed on the ledger is followed like a changed name, and the addresses a page builds use the handle of the day.

Every icon the page draws is an entity's cover too. An app, a field or a person shows its own; an icon of the interface (a lock, a check, a cross) is the cover of the entity born `@Icon` and the icon's name (`@IconLock`, `@IconCheck`), listed under `@Interface`, which is placed under `@Legend`. Change a cover there and the icon changes on every page. `npm test` fails when the page asks for an icon that has no such entity in `registry.js`.

**A menu is a tree of entities**. A menu of several levels is an entity, the entities placed under it, and the entities placed under those. Each entry is one entity: its name is what the entry says, its cover the icon it wears, the first line of its description what it says when the pointer rests on it, and its number among its parent's followers where it stands. The ledger alone says what the menu holds:

| On the ledger | In the menu |
|---|---|
| rename an entry's entity | the entry says the new name |
| change its cover | it wears the new icon |
| sort the followers of the entity above it (Sort followers, in that entity's menu) | the entries stand in the new order |
| unlink an entry | it leaves the menu, and the next start does not put it back |
| place another entity under an entry | it joins: pressed, it is referenced in the intent; one that has entities under it opens them one level further |

The first tree is the bar of the New window, `@NewMenu`, placed under `@New`. Under it stand its three buttons, `@NewAdd` (the plus), `@NewAsk` and `@NewWho` (who can read the intent). Under the plus: `@NewUpload`, `@NewToEntity` (which holds `@Mentions`, the ledger's kinds of link to an entity), `@NewToIntent` (which holds `@Ideas`, the kinds of link to an intent), `@NewEmoji` and `@NewGIF` (shown where a GIPHY connection serves the site). Under Ask (`@NewAsk`, named Reply, since Reply also means answering an intent): the list of forms the ledger names Human Replies, and `@NewAIReplies`, which holds the list of AI. Under who can read it: `@NewAsAnswered`, `@NewPublic`, `@NewForProject`, `@NewJustMe` and the Spaces app, where the writer's own spaces stand. The page types none of these titles: it reads the tree (`menuKids`, `page/start.js`) and keeps only what a press on an entry does, found by the handle the entry was born with, so a renamed handle moves nothing. The server reads every tree in one question (`menus.tree`) and keeps it with the rest of what it remembers of the ledger's names (the legend, below), so drawing a menu asks the database nothing.

**Menus of one level, and where every menu is found.** Everything a person chooses or reads from is a menu too, of one level: a row of tabs, the choices of a filter, the orders a list can stand in, the columns of a table, the lines of a list of facts, the states a thing can be in, the entries of a dropdown, the steps of a guide, the months. Each is an entity for the menu and one for each choice (`M(...)`). Each choice carries a key, which is what the page's code calls it (the name of a tab, the value a filter sends); the page reads the choices with their keys, decides by the key and says the name, so renaming, sorting or unlinking one on the ledger changes the menu and nothing else: sort the columns of a table there and the cells move with their headings. An entity somebody places under such a menu has no key and is left out, since a press on it could mean nothing.

No list is typed in the page any more: 128 menus with their choices stand on the ledger. All of them are found under `@Menus`, which stands under `@Legend` beside `@Interface`: under it one group for each app (`@ReservationsMenus`, `@PayrollMenus`, `@IntentsMenus`), and in the group the app's menus, with the menus the ledger held before (the views of Calendar, the filters of Messages, the dropdowns, the left menu) beside them. An app's own menus are declared in its own file, `apps/<id>.menus.js`; those of several apps or none in `menus.js`. An entry that is an app or a field already (`@Listings` among the tabs of the ratings, `@DueDate` in the menu of a task) is that entity itself, placed in the menu.

- **What the page is sent.** Every menu goes with every page, in as few words as say it (`menus.wire`; `menuOpen` in `page/start.js` opens it): a choice's icon only where it is not its menu's, its description only where the page says it. The server keeps it with the names (the legend, below), so no menu asks the database anything.
- **A state keeps its name.** A menu of names (the states of a task, why an answer did not come) is also asked for one name at a time. One taken out of its list on the ledger leaves the filters, and what is still in that state says its name.
- **Kept out of the way.** The choices are entities like any other, but the list that opens on an `@` in an intent, and a member's search, leave them out, as they do the texts of the site. An administrator's search finds them by name, and anyone finds them by their handles.
- **The dropdowns** on an entity, an intent and a link hold every entry they show since that day: Subscribe, Mute, Block, Report, Sort followers (`@SortFollowers`) and Mass editor (`@MassEditor`) were added by the code before.
- **A list typed again fails the tests**: `menus.typed.test.js` reads the page with a parser and names any list written out in it; `menus.test.js` holds every menu to being declared, drawn, and asked for by keys it has.

What stays a text of the page is a sentence, a button of its own (Save, Cancel) and the label of a field: each is an entity under `@Words` (words.js), and the words in the code are only what it was born with.

The same holds for structure. `/stats` is `@stats` as the ledger lays it out: the parts it lists (Chain Nodes, Chain Links, Chain Voided), what each part lists, in the ledger's order (the number on the listing link, and among equal numbers the newest link first), with the forms under intents and the groups under entities. How often the page refreshes is the value the ledger keeps for `@stats` under `@PlatformDefault`.

The two menus are the ledger's as well. A profile's is `@EntityMenu` ("Entity Menu") and an intent's is `@IntentMenu` ("Intent Menu"): the entries each lists, in its order, under their own names, covers and descriptions. What an entry holds is what the earlier platform listed under it:

| Menu | Entry (handle, name today) | What it lists |
|---|---|---|
| Entity | `@Intents` Intents | The intents the entity wrote |
| Entity | `@Ideas` Ideas | The links between two intents the entity made |
| Entity | `@Mentions` Mentions | The intents that reference the entity |
| Entity | `@Views` Views | What the entity did on intents, and what others did that names the entity |
| Entity | `@Entities` Entities | The entities this entity created |
| Entity | `@Followings` Followings | The entities this one is under, with the value of each link |
| Entity | `@Followers` Followers | The entities under this one |
| Entity | `@Follows` Follows | Links between two other entities that this entity made |
| Intent | `@Replies` Replies | The intents that link to this one |
| Intent | `@References` References | The intents this one links to, in the order its author gave them |
| Intent | `@Mentions` Mentions | The entities it references, with what each reference says |
| Intent | `@Views` Views | What people did on it |

An entry is asked for by its handle (`/@handle?tab=Followers`, `/hashtag?links=Quotes`), and the types inside it are offered as filters. Which entry opens first is the ledger's to say too: `@EntityLoadingOrder` for a profile, `@IntentLoadingOrder` for an intent. Add an entry to a menu on the ledger and it appears only once the code knows what to list for it; remove or reorder one and the pages follow.

**Every kind of link between two entities is seen on the page of both** (who had put his spaces under each other and "went on-chain to see if those relationships are made and if those orders are recorded on-chain. I didn't see them there": they were on it, as links of a kind that stood in neither list). Followings and Followers hold the kinds the ledger places under those two entries and every other kind under `@Follows` that it does not hide (`sideTypes` in `server.js`), so a new kind is seen from its first day. A line says the place its link holds in a list sorted by hand (Chain Number: the spaces under a space, the entries of a menu), and at the foot an administrator reads which kinds the list still leaves out, such as the ones an app keeps to itself, each leading to its chains in History.

`GET /api/legend` answers the words a page borrows. They also travel inside the page itself (`window.MENCH_WORDS`), so a menu is named from its first moment.

`#about` explains Mench as a tree of intents, which the app Documents shows whole at `/documents/about`, with the names of the kinds and types as the ledger has them (`apps/44348.md`).

`registry.js` lists the few entities the platform needs to exist (the entity of a new app, for one). The server writes one, as the site's own entity, only when the ledger has never held that handle. After that the ledger decides: an entity renamed or removed there is not put back.

## Staying current

Nothing the site shows is written into the code or kept for long. Every page and every API answer is read from the database when it is asked for, so a chain added through `mench.append()` from anywhere (the site, a script, a database client) is on the site at the next request.

- **The pulse.** `GET /api/pulse` answers with the id of the newest chain that is more than a view. The server asks for it once a second at the most, and with it what the new chains are about. A change made straight in a cache table, past the ledger, is not seen by it: nothing writes there.
- **Names and lists are kept in memory** (`memory.js`). What an entity is called, the icon it wears and what stands under a list are read once and kept. An answer more than five minutes old is given as it is and read again behind whoever asked. The pulse tells the memory which entities the new chains are about, and only what was made of those is read again: a rename shows at once, and an import that writes a thousand entities drops nothing it has no part in. An intent, a link with an intent in it, a count of either, and who may read what are never kept.
- **The mark.** Each reading of the legend carries a mark, twelve characters made from what it holds. `GET /api/pulse` repeats the mark of the server's reading beside the pulse (`l`), and an open page asks for the legend again only when the mark it holds is another: writing an intent no longer has every open page fetch every name again. `GET /status.json` says how often the legend was read from the ledger since the server started (`names.read`) and when last.
- **Open pages.** Every five seconds an open page asks for the pulse. When it has moved, the page reads its content again and, if the answers differ, shows the new reading in place: a new intent appears, a removed one leaves, a renamed site changes its name in the menu. The reader keeps their place. A page someone is writing on is left alone, and a list lengthened with "Show more" keeps its rows and offers the latest instead.

One limit: an email address or phone number is found at sign-in in its one plain form (lower case; a phone number with its country code), so one typed straight into the database in another form is not found.
