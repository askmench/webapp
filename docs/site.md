# The site itself

Of https://mench.com/@2738 (MENCH).

What every site and every page shares: its menu, its words, its addresses, who administers it. What Mench is, in full: https://mench.com/about

## A site's first page

Each domain is an entity on Mench. The server reads the request's host name, finds the entity that lists it, and loads that entity's home: its name, its picture (or the one `@WebsiteLogo` has for the site) as the logo, the icon of the tab and the icon on a phone, and its background image or video across the whole home page.

Every page has two columns: the menu and the content. The logo at the top of the menu leads home, so the menu has no Home entry, and on the home page itself that logo steps aside for the page's own. Signed out, the menu's one large button signs in; signed in, it writes an intent. A visitor's menu holds only what a visitor can use, the search page and the stats page, each under the name Mench gives it (`@Search`, `@stats`); Messages, Saved and the member's own profile come with signing in. `/` or Ctrl/Cmd-K opens the search page from anywhere. A home page opens with the site's logo, name and description at the top of the content column, level with the first entry of the menu. The intents follow straight after, in a tinted, frosted pane that is exactly as tall as the intents, so the picture or video shows through it and below it. The page runs on for one more window below the last intent, so a reader can scroll every intent out of sight and see the whole picture. Nothing is laid over the picture or video itself. What is written straight on it (the menu, the site's name and logo, its first words) is white and has a black halo that follows its letters and icons, so that it reads on a bright sky too; on a site Mench lists under `@HomeBlackFont` it is black and the halo white (`--halo` for words, `--halo-large` for a title and a logo, in `web/styles.css`). The logo never has a line around it: an emoji stands by itself, and an icon, a picture or a letter keeps the ground it stands on (`siteLogo` in `page/renderers.js`). An intent on a home page shows its author, title and text, without the row of counts it has elsewhere. A visitor sees the intents alone; the two tabs above them, named by `@Home` and `@Followings`, are for someone signed in.

Readers are told that a site runs on Mench in one place only, its sign-in page. Programs are told on every answer: an `X-Powered-By: Mench (https://mench.com)` header, a `generator` line and a comment in the head of each page, and the first lines of `/robots.txt`.

## What a press opens, shown before the press

With a mouse, the whole frame of an intent or of an entity in a list turns a shade darker under the pointer (a shade lighter in the dark, `--hover`), and the pointer is a hand. An intent shown inside an intent is a frame of its own: under the pointer it alone is shaded, not the intent around it. On a phone a touch leaves no shade behind.

## A handle leads to its entity

Wherever a page shows `@Handle`, a press on it opens that entity, and resting on it opens its card. No page has to see to it: `page/handles.js` reads what is drawn as it comes in, before it is seen, and makes a link of each handle that is none yet (`a.at[data-leads]`). It looks as the words around it do, and is underlined under the pointer. Write a handle as any other text.

- **A row that is pressed itself**, a link or a button that opens something, cannot hold a link. A handle that stands by itself in it ("@Ana · 2h", under the name) is a press of its own (`span[data-leads]`), heard before the row. In the row's title (its `<b>`), or in the middle of a sentence there, a press opens the row. A button counts as such a row where it says that it opens something: `aria-expanded`, or `aria-haspopup="dialog"`.
- **Left as it is:** a handle on a button that does something (`.btn`, and every button that says neither of the two), in what is chosen from (`role` option, listbox or menu, a list of answers), in a field, and in a piece of code (`<pre>`).
- **From a window** that only shows, the window closes and the page goes there. From one with something to fill in, and from a walk, the entity opens in a tab beside it, so that nothing is lost.
- **Which words are handles** Mench says. A name that something on the page leads to is one, and of any other the page asks once (`GET /api/handles?name=ana,ben`, which gives those that an entity goes by today and this reader may see). A word nobody goes by stays a word.
- **In an email** it leads there too (`leads` in `apps/7817864.js`): an email that names an entity goes out in a written form beside its plain text, and one that names nobody as plain text alone. In the windows of Mench for Chrome a handle opens its entity in a tab (`leads` in `extension/shared.js`).

## Administrators

Who is an administrator is said on Mench, not in a setting. An administrator is a member who holds `@SuperpowerOfIdeation` (placed under it, or following it; a superpower cannot be followed by a member's own press, an administrator gives it) and is an active human: placed under `@ActiveMembers`, or under another list that `@ActiveHumans` ("Active Humans") holds. Someone placed under the superpower who is not an active human is not an administrator.

**One superpower**. `@SuperpowerOfIdeation` is the only superpower on Mench. People are not carried over, since being placed under Ideation makes an administrator: a member who held only one of the two holds none afterwards. Reports are limited to the holders of Ideation, and every app the site places under a superpower is placed under Ideation. A superpower that an intent names (a report limited to it) is left for a person to deal with, and the log says so, since taking the link back would open the intent.

- The server reads the list from Mench before sign-in opens, again whenever a link of it changes (`follow` in `server.js`) and every minute, and checks a member afresh as they sign in or join, so their session carries what the interaction says. Taking someone out from under the superpower ends their administrator rights with their next request.
- An API key made as Administrator carries those rights only while its member is one.

**Key actions.** What only some members may do is an entity of its own under `@KeyActions` (`rights.js`). An administrator may do them all, and gives one of them to a member by placing them under it. The app Superpowers shows every one with who may take it, and `apps/10957.md` says what asks for each. Every gate asks for one, and no file asks whether somebody is an administrator but for what stays theirs. Where these notes say an administrator may read or do something, it is whoever may take the action for it.
- On a new Mench (a fork), the first member to join a Mench with no other member and no administrator is given the superpower by the site.

## What a page is sent

A page is sent what every page shares, `/app.js` (the parts of `page/`) and `/styles.css` (`web/styles.css`), and of the one app it opens its code, `/app.<id>.js` (that app's own parts, `apps/<id>.page*.js`), and its styles, `/app.<id>.css` (`apps/<id>.css`). Another app's code and styles come when they are needed, once, together: `page/bring.js` asks for it, by the page's own address where a page of the app opens (`viewAt`), by a call (`late('taskOpen', tag)`), or by a press on something the app answers and another drew, which is held until the app is there and then given again. The server names the code and the styles of the address asked for in the page's head (`codeOf`), so they are on their way with the page's own, and the page is dressed before it is seen.

- **What is where is read out of the parts themselves** (`map` in `pageparts.js`): which app draws a view, has a function that is called late, and answers a `data-` attribute. The page is told it as it is sent (`MENCH_PARTS`). Only which apps come together is written down: `page/needs.json`, where two apps say one another's names all over (Tasks and Spaces, Connectors and Apps).
- **The shared code names no app's own.** What an app asks of the page around it, it says as its code comes: `beats` (a page that reads itself again), `leaving` (what is done as a page is left), `holds` (something in hand, so the page is not drawn again under it), `backs` (what the way back closes), and on its view `patch` and `beside` (it draws in place). What several apps say alike is in `page/alike.js`.
- **A style stands with what draws it.** What the parts of one app alone name (a class, an id, a `data-` attribute) is dressed in `apps/<id>.css`; what a shared part names, or the parts of two apps, in `web/styles.css`. An app's sheet comes after the shared one, so of two rules as exact as each other the app's holds. `sheets.test.js` says which style stands where it does not belong, and which dresses what nobody draws.
- **So does what Mench says.** What every page is told, the names, icons and menus several parts say, is `/words.js`; what the parts of one app alone say stands at the beginning of that app's code (`told` in `pageparts.js`, `tell` in `page/start.js`), and what no part says is sent to nobody. Which is which is read out of the code, so a name is written out whole wherever it is said, `W('TaskStatus')`, and never put together from pieces. What a word says of itself, its description, is sent only where a part asks for it by its name: `ofItself('PMSCompanyOf')`. `pageparts.test.js` says which line does otherwise.
- **Each is a script at the top of the page**, where scripts share their names, so no name may be one a browser has already. `page/bring.test.js` holds all of this, and says which line does otherwise.
- **A browser keeps each until it changes**, over an update of the site too: its address holds a version made of what it says. So have the words (`/words.js`), the styles and the icons. A page that is open while the site is updated may know an app by a version that is no longer sent: the server answers 409, and the page is loaded anew at the address it is on, but never under an open window.

## A deploy

Several people and agents push all day, and each push starts a new server (59 times).

- **The port opens last** (`warmUp` and `openDoors` in `server.js`). Render sends every reader to a new server the moment its port is open, and stops the old one two minutes later. The first to come used to wait 3.3 seconds for the page's code, compressed while they waited, a second for a page, and longer for Listings, People and Reservations. A server now does its start, then asks itself for all of that through a door nobody else can reach, and opens its port when it is done (after three quarters of a minute whatever happened). Until then the server before it answers everybody.
- **A sign-in code outlives it** (`apps/4269.js`). A code was kept in the memory of the server it was asked of, so one asked for just before a deploy was called wrong just after it. Whoever asks is now handed a slip with it, signed with the site key over the address, the code and when it expires, which any server can check. A code is still good once, and for five tries.
- **What was there before**: AI answers under way are given 22 seconds and asked again if they were cut off, loops cut off are run again, calls of a PMS that wait are kept on Mench, and an import is taken up again.
- **No question to the database runs without a limit** (the same request; `server.test.js` holds it): 4 seconds for a count on a page, 30 for a page, five minutes for what is written and for what works by itself. A question of more than three seconds is a line `[slow]` in the log, which says when it was waiting for a connection and not for its answer.
- **Who may read is worked out once for a request.** Whether an intent opens to its reader (`GRANTED` in `server.js`) hangs on whom that reader stands with: the entities they are placed under, and the projects above and under those. A request that only reads has this ready as it begins (`ready` in `spaces.js`, out of the memory), and each of its questions takes it from there; it was most of what such a question took, and a page asks dozens. So a question names the member beside the place of its parameter: `GRANTED('p', ':me', me.id)`. One that does not is answered the same, only slower, and a request that writes asks it every time.
- **What took the time of an answer** is told to whoever may run the background work: a request sent with the header `x-timing: 1` is answered with `Server-Timing`, which holds the whole, how long of it the server itself was computing, the database's part, how many questions there were, the six longest and the six lines that ask the most, each with its place in the code. With `x-timing: plan` the log also says how the database went about the longest, and with `x-timing: code` in which functions the server computed meanwhile (`apps/6172865.timed.js`).

## The words of the site

The site invents no names, and that holds for its own sentences too. Every text the page or the server writes itself (a label, a heading, a sentence, a refusal, a line of an email) is an entity on Mench, born with that text as its name, written by the site and listed under `@Words` (itself under `@Interface`): one list for each part of the site (`@WordsTasks`, `@WordsMessages`, `@WordsThePageLogin`, `@WordsWhatTheServerAnswersAboutTasks`, …), each holding its texts in the order they are written. The page and the server say the name Mench gives that entity today. Rename one on Mench and every open page shows the new words within seconds, and the server answers in them with no restart; `{}` in a name is where a value goes, so a renamed sentence can put its values elsewhere. Hold Alt and click any text on the page to open its entity.

| In the entity | Where it is used |
|---|---|
| `Hx('SayOpenTheChat', "Open the chat")` | Inside HTML. The words are made safe, a value is put in as it is |
| `Mx('SayPress…609e', "Press <b>New message</b>, then write.")` | Inside HTML, with plain `<b>`, `<i>`, `<code>` and the like kept as tags |
| `Tx('SaySavedItems8liy', "Saved {} items", n)` | A place that takes plain text: a toast, `textContent`, a title |
| `Sx('SayEnterAName', "Enter a name")` | The server (`say.js`): what it answers, an email |

- **Nobody writes these calls by hand.** Write the text plainly and run `node tools/words.js --write`: it reads the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`) with a parser, reads each joined interaction of strings as HTML, and wraps what a reader is shown (the words between tags, `aria-label`, `title`, `placeholder` and `alt`, and strings handed to something that shows them). A sentence that runs across a `<b>` or a link stays one text. Run twice, it changes nothing the second time. On a merge conflict in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), keep your own line and run it again. The parser, acorn, is a development package of this project: `npm install` brings it, and nothing the server runs needs it.
- **A text's handle is made from the text** (`handleOf` in `apps/3901966.js`): `Say` and its words run together, plus four characters when the text is anything but plain sentence case. The same text is the same entity wherever it is written. Edit a text in the source and `node tools/words.js --fix` gives it the handle of its new words, which is a new entity; the old one leaves Mench at the next start (`registry.leave`), unless anything else is linked to it, and is written again if the site ever says it again.
- **What Mench calls a thing is said by its entity** (`apps/7780728.js`): `Hx('SayNobodyElseIsInThisSpace', "Nobody else is in this {space}")`. The word in braces is how the code calls it, and what the page shows is what the entity behind it is called today, one or several, small or capital, with the article it needs. So one name on Mench, `@Spaces`, changes the word in every text of the site. The entities that hold such a word stand under `@Terminology`. The server sends the page only the words that differ (`terms`, beside `said`), and a page that is open follows within seconds. The braces are no part of a text's handle, so the same text is the same entity with them and without. `node tools/words.js` fails where a term stands bare (https://mench.com/SayInBracesWhatMenchCallsAThing).
- **The server's own texts** go through `Sx` (`say.js`). The same tool wraps them, but reads a server source another way, since most of its strings are not for a reader (SQL, keys, lines of the log): a text is wrapped where it is handed to something that answers a person. That is a refusal (`new Say("…")`, `new Refuse("…")`, `new Fail(404, "…")`, `fail(…)`, `pass(…)`) or a property a reader is shown (`error`, `intent`, `why`, `message`, `bad`, `cols`, `rows`, `placeholder`). Anything else a person reads is marked by hand as `Sx('', "…")`, and `--fix` gives it its handle. `node tools/words.js --loose` lists what still reads like words and is not wrapped, to look over.
- **A text is read when it is said**, never once when a file is loaded: a text kept in a table from the start would not follow Mench. A table of texts is a table of functions, and an adapter's instructions are a getter. A sentence with a count has its one and its many as two texts ("1 page is waiting…", "{} pages are waiting…"), so each can be reworded whole. A text never runs over several lines: a line break is kept outside it, as markdown's marks are (`'## ' + Sx(…)`).
- **A text that must carry something stays usable.** The sign-in code's message is said as Mench has it while its words still hold the code, and as it is written in the code once a renamed text has lost its place for it (`Sx.carrying`), so a rename locks nobody out.
- **The server needs no parser.** At its start it finds the calls in the sources (the page, then every source of the server), and `registry.write` writes the ones Mench never held, as the site. It keeps their names in memory (`memory.js`), tells the page only what changed (`said`, beside the other names the page is given), and says its own texts as renamed.
- **A long text** (over 233 characters, the longest a name may be) is named by its beginning and keeps its whole self in the entity's description, which is then what is shown and what to edit.
- **What is not a text of the site**, and so is not wrapped: what is written on Mench as content (what waits in `tray.js`; the title and lines an import gives an intent it brings in; the intent that reports an entity); what an AI is told (`apps/3467924.js`: its instructions are written for a model, and a reworded one changes what it answers); values kept as words (Yes and No on a field, a task's state); the names in an example intent; and lines of the log.
- **Tests.** `node apps/3901966.test.js`: handles, the calls, the three functions of the page (a name from Mench is never read as HTML), what the server says before and after a rename, that every entity that calls `Sx` requires `say.js` and no text runs over several lines, and, where a parser is at hand, that no text of the page and no refusal of the server is written bare.

## A home page chosen on Mench

A site's home page is its name, its words, its background and the intents it pins. Which page it wears is on Mench too: a site listed under an entry of `@HomePageTheme` wears that entry.

`@HomeTree` (written once by `registry.js`, with Mench's own site under it) opens a site on its intents as a tree to walk. The site stands at the root, as the entity it is. The intents it pins are its first branches, and each intent branches into the intents it leads to. One node is "here": what it leads to is named beside it, and a press steps there. The way walked is drawn in yellow and listed beside the tree, where a step back is a press as well. The arrow keys walk it too. A site with one pinned intent opens on that intent.

- **Give a site this home, or take it away.** On `@HomeTree`'s profile, add the site under it or unlink it (see "Managing by hand"). The change shows at once.
- **Grow the tree.** Pin intents to the site, or reference more intents from the ones in it. Nothing is drawn that is not an intent on Mench, and an intent behind a limit is left out with everything after it.
- **The words.** The line under the site's name is the first line of `@HomeTree`'s description. The button to the document of `#about` says the name of `@LearnMore`. Rename either on Mench and the page follows.
- `GET /api/forest` answers the tree for the site asked: `{ roots, intents: { hashtag: { title, text, by, next } } }`.

A reader who asked their device for less motion gets the tree standing still.

`@GenieHome` opens a site on what Genie does: one tree of intents, `#GenieFinishesTheJob`, told part by part, with something to try in each and a card to sign up on. Its intents are changed like any other, and the page says them anew. How it is drawn: `apps/7970506.md`.

## Fonts and the size of the text

Three of those fields change how the site looks: `@HeaderFontStyle`, `@BodyFontStyle` and `@FontSize`, asked of a member in Discovery Design and of a site in Website Settings. What each option draws is on Mench as well (`apps/42582.fonts.js`), where the earlier platform kept it:

- **`@GoogleFontFamily`** lists every font; the value of the link that lists one is what Google Fonts is asked for (`DM+Serif+Display`, `Montserrat:400,700`, `Inter:wght@400;700`).
- **`@CSSFontFamily`** lists every font; the value of that link is its CSS font-family (`'DM Serif Display', serif`). A font with no Google family is drawn from this alone.
- **`@CSSFontSize`** lists the sizes; the value of that link is how large the size draws the text, as a multiple of the usual size (`1` for Small and Medium, `1.15` for Large; a number from 0.7 to 1.6, changed on Mench alone).

So another font is an entity placed under one of the two fields and listed under the two families, and a size is changed by changing the value of its link: no change to the code.

- **Whose choice a page wears.** The signed-in member's, on every site. Where the member chose none, the site's own. Where neither did, the stylesheet's. Each of the three is decided by itself.
- **From the first moment.** The server puts the reader's design in the head of the page as it sends it (the fonts' stylesheets and a few rules), so a page never opens in one font and changes to another. `GET /api/me` and `/site.json` carry the same choices (`design`), and the page follows them when a member signs in or out or a choice is saved anywhere.
- **Tried before it is saved.** Choosing a font or a size in the Entity Editor shows it at once (`GET /api/fonts` says what each option draws). Save keeps it; closing without saving puts the page back.
- **The header font** is worn by headings (`h1` to `h4`) and the titles of intents; a font that has one weight is drawn in it, not thickened. **The body font** is worn by everything else except code, numbers set in the monospaced font, and the site's own name.
- **The size** multiplies every size of text. The sheets (`web/styles.css`, `apps/<id>.css`) write their sizes plainly, in pixels (`font-size: 14px`); the server sends each with every size multiplied by `--fs`, so nothing written there has to remember it. Sizes that follow the window (`clamp`, `min`) are left as they are. On a phone, a size under the usual one never takes a box someone types in below 16px.
- **Checked before it reaches a page.** A family is letters, digits and spaces; a size is a number in its range. A value that is anything else is not used, and the server says so in its log at the start, where it lists every font and size Mench offers and how many chose each.

## Colors

The colors are the entities under `@Colors` (`apps/7888518.js`): each one's name says what it is for (Background, Text, Quiet Text, Blue), and the value of its link is how it looks, on a light page and, after a comma, on a dark one. One value alone holds on both.

- **Changing one** changes every page within seconds: the server sends the styles with the colors of now under a new address, the shared ones and each app's, and a page that is open takes the new ones by itself (`designOwn` in `page/shell.js`).
- **A site wears its own** where a link leads from a color to the site with a value of its own: it holds on that site alone, over the others.
- **Dark by itself.** What lies over a photo is dark on every page, a light one too: `.ondark` wears the dark ones (Slide, `apps/44172.md`).
- **What is no color is not worn**: a color given a value that is none, or taken off the list, goes on as the last it had. An email, which knows no stylesheet, has its colors written into it.

## The app a tree opens in

A tree of intents is gone through one at a time, and more than one app shows it: Slide (`apps/44172.md`) and Discover (`apps/44328.md`). They stand under `@DiscoveryApps`, which is a field with one choice, asked of a site in its Website Settings and of a member in their Discovery Design (`apps/7989085.js`).

- **Whose choice it is.** The reader's own, on every site; where they chose none, the site's; where the site chose none, that of Mench's own site; and else the first app of the list. `/site.json` and `GET /api/me` carry the two (`discovers`), so a page that is open follows a choice as it is made.
- **An address goes before it**: `/slide/Hashtag` opens Slide, and `/discoverytree/Hashtag` Discover, whatever was chosen. So does an entry of an intent's menu.
- **An app that is closed** (`apps/6287.js`) opens nothing, whoever chose it.

## The agent that welcomes

A site may choose an agent in its Website Settings (`@AgentThatWelcomes`). Whoever logs in there for the first time finds a message of it in Messages, and is taken to it (`apps/7694826.greet.js`; "The agent that welcomes on a site" in `apps/7694826.md`).

## Asking first

Taking something back is asked first. Unfollowing and unsubscribing open a sheet at the foot of the window with the button that does it; removing an entity, an intent or a link opens a window that says what will happen. The server refuses a removal that does not say it was confirmed.

## Every address is on Mench

A page has an address only if Mench holds something by that name. There are five shapes and no others:

| Address | What it is on Mench |
| --- | --- |
| `/` | the home of the site you are on: the entity whose handle is the domain |
| `/@handle` | an entity |
| `/hashtag` | an intent |
| `/handle` of an app | an entity listed under `@apps`, such as `@stats`, `@history`, `@Search`, `@login` |
| `/handle/@handle`, `/handle/hashtag` | an app opened on an entity, or on an intent |

**What an app opens on stands behind it as Mench calls it**, the same way in every app: an entity with its `@`, an intent by its hashtag, and both where an app takes both. So `/context/@MENCH`, `/documents/about`, and `/tasks/@Space/Hashtag` for a task over the list of a space. What else was chosen (a tab, a filter) comes after a `?`. The rule on Mench is [#GiveEveryAppOneKindOfAddress](https://mench.com/GiveEveryAppOneKindOfAddress).

- **On the page** `appOn('context', '@' + handle)` writes such an address and `onOf(arg)` reads it, from what `route` hands a view (`page/start.js`, `page/shell.js`). No page puts one together itself: `page/addresses.test.js` fails where one does, where one is typed, and where one asks for a page there is none of.
- **On the server** Marketplace says it once (`ON` in `apps/6287.js`): what a left menu pins and what a reference to an app loads open the same way.
- **An `@` is written `@`**, never `%40`: it may stand in an address as it is. Where a link that led here had it the other way, the reader sees it plainly (the two functions of the history are wrapped, at the top of `page/start.js`).
- **An address from before** (`/tasks?ws=…&task=…`, `/history?entity=…`, `/messages/Ana`) still leads there, and is shown as it is written now (`WAS` in `page/shell.js`). So does one with a handle an app had before, which no file says: Mench knows every name an entity ever had (`hadAddress` in `apps/6287.js`), and the page goes on to the app with whatever stood behind it (`movedApp` in `apps/5736771.page.js`). An app that is in another now, and has no page by itself, stands under `@AppsThatBecameAnother`, where its link names that other one: `/notifications` leads to Messages.

The code knows each app by its id and reads the handle when it builds a link, so renaming `@history` on Mench moves the page with it, and the menu on the left is those entities under their own names and covers. Nothing in the menu, and no page, is named by this code.

## What a link says where it is pasted, and a site kept as an app

`apps/7763693.sharecard.js`. A link pasted into a message or another network says the page it leads to: an intent its title, its first words and its first photo; an entity its name, the first line of its description and its picture; an app what it is; the home page the site's name, tagline and the picture behind it. All of it is read as a visitor reads it: a limited intent, a photo of one and an address nobody has say the site's name and nothing more. Only programs that read links and people who are not signed in are sent it; the page of a signed-in member names itself once it is drawn.

**One address for each intent and each entity.** Every site shows the same ones, so to a search engine they look like copies. The head of each page names the one address that is its own (`rel="canonical"`): at the site it was written on, while that has an address, else at Mench's own (`atHome`, `server.js`). An intent opened in an app names the same page there; the page of an app and the front of a site are each their own; a page that shows nothing of anybody names none. The text of an intent (`/Hashtag.md`) says it in a header.

A site can be kept on a phone or a computer as an app of its own, under its own name and picture: `/manifest.webmanifest` says what a browser needs for it. On Android and on a computer the line at the top of Marketplace has an Install button once the browser offers it; on an iPhone or an iPad it says how (Share, then Add to Home Screen). It is the site itself without the browser around it: nothing is kept on the phone, and there is nothing to update.

## Markdown in the words of an intent

An intent is typed in Markdown and shown as it, wherever its words are shown (`rich` in `page/intents.js`, with `page/markdown.js`): bold, italics, struck through, code, links, headings, lists with bullets, numbers or boxes, quotes, a line across, tables and blocks of code. Nothing of it is kept: what stands on Mench is what was typed, and so do a program, an AI model and the Editor read it.

- **The two signs keep their meaning.** `#Name` and `-#Name` name an intent; `# Name`, with a space, is a heading, and `- #Name` an entry of a list that names one. A reference, an address, a link and a piece of code are put aside before a mark is looked for, so none is ever found in them.
- **What only looks like Markdown stays as it was typed**: `5*3*2`, `my_file_name`, a star that nothing closes, a block of code that is never closed. A mark stands outside a word and around one.
- **A number is the one that was typed**, so a list that goes on after a photo or a line of its own keeps counting.
- **In a chat** a line is somebody's own way of writing ("# 5 is broken"): there only words and lists are read so (`few`).
- **A title is plain words in every list** (`bare` in `publish.js`), and as it was typed on the page of the intent and in a chat (`head` of a card).
- **What leaves Mench shows it too**: an email with an intent's words, a copy somebody shared, a Word file (`blocksOf` and `blockHtml` in `apps/7694844.outside.js`).
- **Nothing typed is ever HTML**: all of it is made safe before a mark is read, and a link leads to https, http or a page of this site alone. `page/markdown.test.js` holds it.

## A picture from another site waits for a press

Whoever keeps a picture learns from its address that an intent was opened, and whatever words were put in that address: an AI model that a web page took over could send out what it was told that way. So a line of an intent that is the address of a picture or a video loads by itself only where the site itself answers, or where Mench keeps its files (`home` in `apps/12524.js`; `LEGEND.pics` says where that is). Any other is a button that says whose picture it is, and a press loads it, without saying which page asked (`picOurs` and `picWaits` in `page/renderers.js`, `page/pictures.test.js`). A photo or a video sent to Mench is an entity, and shows as it always did.

## Apps: everything runs through one

File: `apps/6287.layer.js`.

- **Every view is an app.** The three addresses that are not an app's handle are apps too: `/` is `@Home`, `/@handle` is `@Profile` and `/hashtag` is `@Intent` (`/profile/handle` and `/intent/hashtag` lead to the same pages). The windows that write are apps as well: `@New` (an intent or a reply), `@Editor`, `@NewEntity`, `@EntityEditor`. All of them are in Marketplace with what they do; the two editors are listed for administrators only, as Mench has them, and New Entity for the members who hold the superpower of Ideation, which is who may make an entity. An app that opens on an intent or an entity asks for one when it is pressed there.
- **The app in front.** A page says which app it is with every request (the header `x-mench-app`); a window that is an app is the one in front while it is open, and a listing, booking or person window is its own app's wherever it was opened from. Without the header the server reads the address the request came from. It is an intent of where a thing was done, never a permission: a name that is no app counts as none, and what a member may do is decided as before.
- **An app that acts for a member** in the member's own browser is listed on Mench under `@AppsThatActForAMember`: Claude Code is. It names itself in the same header (`x-mench-app: ClaudeCode`), and then everything the request does is that app's doing, whichever page or window of the site it goes through, until the request is answered. The member is the one who wrote it, as they asked for it. Another assistant is one more entity in that list.
- **Every interaction says its app.** Whatever a request leads to is written through `mench.append_via(app, ...)`: the stamp is put on where statements leave for the database, so no writer has to pass it on and none can forget. Work with no page behind it is its app's doing: a loop's run and everything it sets off is Loops', a connection's update and what a PMS or a phone network sends in is Connectors', the month's invoices are Genie Billing's, a batch or an agent's task taken up later is All AI Agents', and anything asked with a key (the API, `/mcp`, `/a2a`) is the API's. An answer an AI writes to an intent is the doing of the app the intent was written in. The server's own start (the registry, the words of the site) writes with no app: 0.
- **Every load is a view** of its app: see "A glance, and visits".
- **Reading it back.** History shows the app on each interaction (the field born `@InteractionApp`, Interaction App) and filters by it: `GET /api/interactions?app=<handle>`, or `app=0` for the interactions with none. The index `interactions_entity_app` covers only interactions that have one.
- **A new view** needs three things and nothing else: an entity under `@apps` (the registry writes it), its entry in `APP_VIEWS` in the page's code (`page/` and `apps/<id>.page.js`, joined by `pageparts.js`), and its handle in `DRAWN` in `apps/6287.js`. What the app is, its own description says; whether it is open, Mench does (`@AppStoreGroups`, `rights.js`). Its loads and its interactions are then counted with no further code.

## One window at a time, asked for once

- `page/onewindow.js` holds the rule for every window over the page (each is a `<dialog>` shown with `showModal()`).
- A window that reads from the server first (the Left Menu window, the entity editor, changing an intent, an AI app's connection, sorting followers, removing an entity or an intent, a rating, a listing, a booking, a person, a connection's objects, occupancy and settings) shows the loading window, with its bar, the moment it is asked for. Asked for from inside a window, that window shows the same bar along its top edge. The page behind cannot be pressed meanwhile, and a second request is dropped.
- A window shown while another is open closes the other. A confirmation, a choice or a window asked for from inside the open one stays above it, so answering it returns to where the member was.
- The same window asked for twice is shown once.
- A new report of a home (Request Fix, Order Supply, Log Expense, a check of Inventory, a payroll) is written in a window wherever it is asked for: a button with `data-report="<the app>"` opens it, and `data-home` says the home it is about (`apps/7938657.page.reports.js`, `apps/7929278.md`).

## The Left Menu window

One window changes every left menu (`apps/7661209.page.js`, `@LeftMenuEditor`). It opens from the cog at the foot of the open menu and from the cog at the end of a phone's bar, for every signed-in member, and from *Change the left menu* in a site's Website Settings, for that site.

- **At the top**, for who may change more than their own, whose menu it is: *Mine*, *everyone's* on this site, or a space's (spaces as the tree has them, a dot beside each that has a menu). Beside it, who sees it.
- **At the left**, the menu itself, as wide as the real one and in rows of its height: apps, intents and entities in one list. A row is dragged into place with a mouse from anywhere on it, with a finger by the dots at its left edge, or moved with the up and down arrow keys on those dots (`page/rowsorter.js`). Pointing at one shows its **i** (what Mench says of it), the arrow that says what opens an intent or an entity (its own page, or an app that can), and the x that takes it out. In a member's own menu the x is on what they pinned: what the site or their space put there stays, and is moved like the rest. *See it as*, for a site's menu and a space's, shows the menu a visitor, a member, somebody in a space, or one person would have with what stands in the window, before anything is saved, and says why where it is not simply this one. Three buttons show it open, minimized, or on a phone.
- **At the right**, everything a menu can hold, by kind: the apps under each entity of `@AppKinds`, in order, one that only opens on something (Documents, Slide) among them; the spaces and intents close at hand; and the widgets, for who may choose them. A plus puts one in, a check takes it out, a switch turns a widget on or off, and a row is dragged straight into its place in the menu. The search reads what an app does as well as its name, and says where the words stand; it finds people, spaces, intents and every other entity too. An app that opens on an intent or an entity and has no page of its own (Documents, Presentation) asks which. A widget that has nothing it could show has no switch: its row says *No list of its own*. A connector, a skill or a loop is found as the entity or the intent it is: it has no plus, its row says *No view of its own*, and a press on it says why. An app only administrators open wears a lock, one hidden from Apps a crossed eye.
- **At the foot**, how much was changed with Undo beside it, and *Save menu*. Nothing is written before that, and leaving with changes asks first.

On a phone (690px and under) it is one column: the menu, with the library in a sheet over it. Every choice in the window is an entity: `@LeftMenuWhose`, `@LeftMenuSeenAs`, `@LeftMenuViews` and `@LeftMenuLibrary`.

**Reset to default, while there is something to reset.** The window holds what stands in it against the menu underneath: the same entries in the same order, each opened by the same app, and the same widgets on, in the same order (`isStd`). As long as they are the same there is no button. At the slightest difference it comes in at the foot, with a line beside it that says what the menu is changed from; putting it back by hand takes both away again. It asks once more, then closes the window at once and takes back everything under the menu, whose entity stays. Saving a menu that was put back by hand does the same, so nobody keeps a copy of a menu that no longer follows it.

`GET /api/leftmenu?of=own|site|space&space=&site=` opens it; `&find=` is its search for entities and intents, `&near=1` what is close at hand, `&fits=%23about` the apps that can open one. `POST /api/leftmenu { of, space, site, items: ["@app", "@entity", "#intent", "#intent @App", ...], out: [...], widgets: [["@handle", true], ["#hashtag", false], ...] }` saves one, leaving a widget that is not said as it is, with `reset: true` empties it, and with `as` says how it would look to somebody and writes nothing. How many apps a menu holds at the most, and how many intents and entities, are two numbers on Mench (`@EntriesInALeftMenu`, `@PinsOfAMember`).

**The widgets** stand under the menu's entries: a few lines of something each. Which there are is what stands under `@LeftMenuWidgets`, in that order: an entity that is placed there, and an intent that references `@LeftMenuWidgets`, where whoever may change any intent wrote that line (one that a member writes in an intent of theirs counts for nothing), offered to those who may open it. What each shows is worked out in one file (`apps/7661211.js`):

- **Nine that the code reads**: AI Chats, AI Spend, Recently Created, Who to Follow, Trending Intents, My Tasks Due, Recently Viewed, Recently Saved and Upcoming Events. The title of one leads to the app that stands under it (Calendar under Upcoming Events), or to itself where it is an app.
- **Any other shows the latest of its list**, with no code: a project its open tasks and those of the projects under it, an app made without code what its page lists, and a person, a list, any other entity or an intent the list its own page opens on. Each line is read as its reader may read it, so a widget shows nobody more than that page does. The page of an app with code is no list this can read, unless the title of one of the nine leads to it (Tasks shows My Tasks Due).

How many lines a widget shows is the number on the link that places it under `@LeftMenuWidgets` (*10*); one that says none shows `@LinesOfAWidget` (8). Upcoming Events looks as many days ahead as `@DaysAheadOfUpcomingEvents` says (118), and Trending Intents weighs the latest `@InteractionsWeighedForTrending` (300,000). An intent that references Event RSVP says when it is with `@EventDate`, a setting that takes a day and time.

One is on where it stands under the menu, numbered from 1000, which is how a menu tells its widgets from its entries: Tasks can be both. AI Chats and Recently Created stand so under `@LeftMenu`, and everyone has them until a menu closer to them says otherwise. `GET /api/widgets` reads a member's with what each shows, and only those that are on.

A widget's title is one line: how many it counts, and its name (*78 AI Chats*, *1 AI Chat*, *1,204 Recently Created*). `total` in what `/api/widgets` gives is that number, all of them and not only the lines shown; a widget that counts nothing (Who to Follow, Trending Intents, Recently Viewed, AI Spend) has no `total`, and its title is its name alone, as it is where there is none yet. A plus, where a widget has one, stands at the far right: it ends at the pixel where the numbers of the menu above end, and so do the numbers of the lines below it.

## Pinned in the left menu

Every signed-in member pins any intent and any entity, an app among them, in their own left menu, and sorts it all together.

- **From its extended menu.** *Pin to Left Menu* stands in all eight dropdowns of an intent and an entity (on its page, on a card, on a row of a list), and in the menus of a task and of a space, in Tasks and in Spaces; once it is in the menu, *Unpin from Left Menu* stands there instead. What the site or a space put in the menu offers neither, except to who may take entries out. The line that says it was done sorts the menu, or takes back what was unpinned, at its place (`page/leftmenupins.js`).
- **Where it goes.** What is pinned comes last, before the member's own profile, until they sort it.
- **Sorting.** An entry is carried up or down in the menu itself with a mouse, open or minimized, which is saved at once and can be undone. A menu taller than the window scrolls under it: held near the logo or the buttons, it brings on the entries past them. The window of the cog sorts on every screen.
- **How it is drawn.** A pinned entity shows its picture, its name and the number of intents it wrote; a pinned intent its hashtag alone, or its title where the hashtag was made at random and says nothing, as that of an intent kept to some is (`calledBy`, `apps/7697939.js`), with the number of intents in the tree it leads to. The pointer is told the whole name. Their numbers are asked for with the others of the menu, by where a pin leads (`/@handle`, `/hashtag`).
- **On the server.** `POST /api/pins { add | remove: "@handle" | "#hashtag" }`, with the app that opens it after a space (`"#about @Documents"`), and `num` for its place. It is a member's own setting: they are signed in on the site itself, and an API key pins nothing.

### Only what has a page

An app is something to open (a view in the code). A connector (a member's account somewhere else), a skill and a loop alone are not, and stand in no left menu, whoever's it is. The rule on Mench is [#PinOnlyAppsToALeftMenu](https://mench.com/PinOnlyAppsToALeftMenu).

- **What has a page to open** is asked in one place, `hasView` in `server.js`: those with a page of their own that this code draws (`page` in `DRAWN`, `apps/6287.js`), while the app is open. An app that is a tab of another (Licenses) is had through that other one, and an app that opens on an intent or an entity (Documents) with that one chosen (below).
- **What is an app** is Mench's to say (`listed` and `viewless` in `apps/3904759.js`): an entity placed under `@apps`, or in one of the groups of `@ConnectorGroups`; an intent that is a skill, or a loop. One with no page to open cannot be pinned as the entity or the intent it is either. Every other entity (a person, a project, an AI model that stands in neither list) and every other intent is pinned.
- **Every way into a menu asks it**: the apps the window offers (`menuOffer` in `server.js`), a menu or a pin that is saved (`opens` in `apps/3904759.js` refuses one with none, and says so), and whatever a menu held before (`drawn` in `apps/3904759.pins.js`). An app that loses its page is out of every menu that holds it, and stands where it stood once it has one again. The extended menu of one offers no pin: such an entity comes to the page with `view: false`, and so does such an intent.

### An app with what it opens on

An app that opens on an intent or an entity stands in a left menu with that one chosen, so it is one press away: Documents with `#about`, Tasks with one space, Presentation with an intent (`apps/3904759.pins.js`). It wears the picture of the app and says the hashtag of the intent or the name of the entity.

- **Which apps, and where they open**, is listed on Mench, under `@AppsThatOpenOnAnIntent` and `@AppsThatOpenOnAnEntity` (`opensOn`, `apps/6287.js`). What the link that lists one names is what it takes: Forms an intent that references `@start`, Tasks one that references `@ToDo`, or a space of its reader, Messages a member. A Sheet is one its reader may open. History is for administrators, and a hidden app is not offered.
- **An app that asks for a sign-in** is shown to members alone, and an intent in a site's menu has to be open to everyone.
- **An app that is gone**, or not open to its reader, leaves the page of the intent or the entity itself behind the entry (none, where that is an app with no view).

## The back arrow

The arrow at the top of an intent, a profile, a form, a document, a sheet or a presentation does what the browser's back does: it goes one page back while the page before is one of the site's own, whether it was reached inside the site or loaded whole from one of its pages. On the first page of a visit (a bookmark, a typed address, a link from another site, a new tab) it goes where its address says, home or the app it belongs to. Every entry the page writes in the tab's history carries how many of the site's pages lie behind it (`mDepth`), so a reload keeps it.

## The left menu

**One place holds a menu** (`apps/3904759.js`). A menu is one entity on Mench: what stands under it, in the order of its numbers, is the menu, apps, intents and entities in one list, and after them its widgets. Nothing else adds to it or takes from it: what a site or a member follows or blocks changes no menu.

| Whose menu | The entity that keeps it |
| --- | --- |
| everyone's | `@LeftMenu` |
| a site's | one under `@SiteLeftMenus` and under the site |
| a space's, on one site | one under `@SpaceLeftMenus` and under the site, which follows the space |
| a member's own, on one site | one under `@PersonalLeftMenus`, written by the member; the link that places it there names the site by its number (`@2738`) |

**What stands under a menu.** An app is placed under it, as anything is placed under a list, and so is a widget, numbered from 1000. An intent or an entity is pinned there, by a link of the type `@Pin` as a site pins an intent on its home. The number of the link is its place. The entity is made the first time a menu is saved, and after that only what differs is written.

**What such a link says besides, it says by naming an entity by its number**, never by a word, so a rename changes nothing:

| The link names | It says |
| --- | --- |
| an app (`@44348`) | the intent or the entity is opened by it: Documents with `#about`. An app that was merged into another is followed. With none, it leads to its own page |
| `@LeftMenuSorted` | in a member's own menu: it is an entry of the menu underneath, at the place they gave it |

**What is out of a menu is blocked from it**: a Block from the menu to a widget the menu underneath has, or in a member's own to an entry of it (`listed.js`, `leftOut`).

**What stands around every menu** is under `@LeftMenuFrame`: five places, each an entity that holds one app. The member's own profile, shown under their own name (`@LeftMenuFrameProfile`); the big button, for a member and for a visitor (`@LeftMenuFrameButton`, `@LeftMenuFrameVisitorsButton`); the second button, for every member who may open its app (`@LeftMenuFrameSecondButton`); and what folds the menu to its icons (`@LeftMenuFrameFold`). Place another app under one, and it stands there on every site.

**Which one somebody has: the closest, whole.** Their space's or that of the space above it, else the site's, else everyone's. A menu with no entry says nothing of the entries, and a widget a menu does not name is as the next one has it, so **Reset**, which takes back everything under a menu and keeps its entity, goes back one step along that line.

**A member's own is no copy of it.** It holds only what they changed: what they pinned, where they put things and, for who may, what they took out. So an entry the site adds or drops later reaches them as well. Everything in it is a pin, an app too. What they pinned stays whatever the site does; with no number it comes last, before their profile. While the menu's own entries stand in the order they came, only pins have a number, and whatever the site adds goes where it belongs; once those are sorted too, everything has one. A pin of a member's own is on no list of what it is on, and their menu on no list of what they made (`unlisted`): a person's page does not say who pinned them. Mench holds both, as it holds everything.

**A space can have a menu of its own.** Whoever is in the space has it, and whoever is in a space under it with none closer. In several spaces a member has the menus of all of them joined, the first space's on top, nothing twice; where one of those spaces stands above another, the one under counts. Whoever runs a space keeps the menu they would have without it, and what the space's menu adds comes after: a manager who gives the cleaners four entries is not left with four.

Who is shown an entry is Mench's to say too: a visitor none that it keeps for members (`@ForSignedInMembersOnly`), nobody one that sits under a superpower they were not given, and nobody an intent they may not open. Rename an app or change its cover and every menu follows. A Mench without the list falls back on the entries the page used to hold.

**Who may change which menu.** Every signed-in member pins and sorts in their own. Whoever may take the key action `@MayChangeMenus` changes any menu. There are three steps more, each a key action (`rights.js`), given to nobody until somebody is placed under it:

| Key action | It lets |
| --- | --- |
| `@MayChangeTheirSitesMenu` | whoever runs a site change its menu, where they already set its name, picture, fonts and background |
| `@MayChangeTheirSpacesMenu` | whoever runs a space change the menu of that space and of the spaces under it |
| `@MayChangeTheirWholeMenu` | a member take the menu's own entries out of theirs, and choose its widgets |

Somebody who is no administrator is offered no app only administrators open, and one an administrator put in a menu stays in its place when they save. Taking a step back takes nothing off Mench: what somebody took out of their own menu is kept and not followed, and counts again when they have it again; a site's or a space's menu stays as it was last saved. Whoever first saved a menu made the entity that keeps it, and that gives them no say over it once they no longer run the site or the space.

**A copy of a site has a menu of its own**, which says the same as the original's (`leftmenu.copy`); the menus of members and spaces stay with the original. **A new site** (Domains) starts with everyone's entries and what its kind adds before Marketplace, as its preview shows it (`leftmenu.begin`).

**One height, open or minimized**. Minimized, the menu loses its words and nothing else: each entry keeps its row, its size of text and its icon's size, and its name stays in the line with no width (so a screen reader still hears it). A row is as high as `@HeightOfAMenuEntry` says either way (25px), and as `@HeightOfAMenuEntryForAFinger` (29px) under a finger, so twenty entries and the buttons under them fit a window 700px high; a pinned entity's picture is the size of the icons around it, and the logo's row, the buttons and the row of Minimize Menu and the cog keep their heights too: everything ends at the same pixel open or minimized, whatever the font, the size of text or the length of the site's name. A window of 691 to 960px, which shows the menu as its icons whatever the member keeps, has the same rows.

**Icons on the middle of the words**. In the menu's entries, its buttons and Minimize Menu, and on the button that signs in on a phone, an icon stands on the middle of the capitals beside it, in any font and any size of text, and a number on the same line. Letters sit up to a pixel and a half high in the box of their line, so centring that box left the icons low; `text-box` in `web/styles.css` centres the letters themselves. In a phone's bar, which has no words, the icons stand in the middle of the bar.

**The widths**. The menu stands at the window's left edge, 225px wide where it is open and 76px where it is its icons, and beside it stands the page: one column, with what is left of the window free at its right. How wide a page is at the most is 1080px, and 1280px for a wide one. These, the height of an entry, the icons a phone shows and the lists in Tasks and in Messages are numbers on Mench, under `@MenuSizes` and `@PageLimits`. Each has a name at the head of `web/styles.css` (`--menu` is `@WidthOfTheLeftMenu`), and the server writes Mench's number there as it sends the sheet (`apps/3898679.sizes.js`): change one, and every open page follows. Each is held between two ends, so a slip of the hand makes no page on which it could not be put right, and no rule and no file types the number itself. Which pages are wider is said in `page/shell.js`: `WIDE`, a list with a menu of its own beside it (Messages); `FULL`, all that the menu leaves, a home page, whose intents are the one column all the same under its picture, Tasks, whose lines have columns, a month (Calendar), and what has a column for each day, each field or each block (the calendar of every listing, Custom Fields, Business Model); and `SHEETS`, below. No page sets a width of its own. What hangs over a page, a word of the site or the bar of what was picked, hangs from the page's own middle (`--mid`). A site name of ten letters or more is set in the smaller size in the menu, so it stays on one line. The second menu inside Tasks is 241px wide (`@WidthOfTheListInTasks`) and the one inside Messages 365px (`@WidthOfTheListInMessages`), until a member drags its edge. It starts open wherever the page beside it keeps 480px, which an open first menu leaves from a window of about 1030px on; in Messages it gives way down to 240px for that, and a width of the member's own leaves the page 360px. A tablet has the same (`fold2`, `sideFits` in `page/shell.js`).

**What a page does with its width**. One thing to a line, the same on every page, so that it reads as one simple list and what is learned on one holds on the next. `page/onecolumn.test.js` says where the sheet does otherwise.

- **A list is one column**, whatever it lists: intents, entities, what a search found, listings, people, reservations, files. A wide window never puts two lines beside each other.
- **What belongs to something stands under it**, never beside it: the menu and the lists of somebody under who they are, what was said to an intent under the intent, what a form made under the form, the chosen day under the month.
- **Small squares** stand as many to a line as fit: the apps, photos, folders, a number with its name, the short fields of a form.
- **What has columns of its own keeps them**: a table, a sheet, the answers Model Arena compares, the second menu of Tasks and of Messages, the tree of a document. A task is one line where its list is 880px wide or more, with its status, its dates and its project in columns, and two where it is not. A day of the calendar of every listing is as wide as the page makes it, 34px at the least.
- **Words** stay as long as one reads with ease: 50em in a document, 720px in a message. The tabs of a page stand at its left, beside the menu, and seven or more of them closer to each other, so that all of them are in sight. Two of them, as Tasks has, stand on the line of the name, at its right end, and the button that begins something new right beside the name (`few` in `appHead`, `page/renderers.js`).

On a phone (690px and under) it is the same column, over the bar at the foot. A page is looked at with a window of 1920, 1440, 1100, 820 and 390px before it goes live, and nothing on it may run past the edge.

**The counts under an intent**. An icon and its number are the two halves of one capsule (`.actg`, `web/styles.css`): a press of the icon does it (a reply, a repost, a like, a save), a press of the number shows who did (`page/glance.js`). The two touch and never lie on each other, and what the pointer is on takes a tint that is seen through, so neither is ever covered, on a card of any shade.

**A sheet has the whole window**. The Editor of Listings and the sheet of an intent go from the menu's icons to the right edge of the window, and down to its foot: what stands over the sheet keeps its height, with the name of the app and its tabs on one line, and the sheet has the rest and scrolls within itself (`SHEETS` in `page/shell.js`, `body.sheets` in `web/styles.css`). The menu is its icons there whatever the member keeps, and its arrow opens the whole of it over the page, as on a tablet; leaving the sheet, it is as it was.

**A menu taller than the window**. The menu scrolls by itself. The site's logo stays at its top; the two buttons, Minimize Menu and the cog (`#railkeep`) stand after the last entry, or at the foot of the window while there are entries past it, at the same place open and minimized. An edge with entries past it fades (`railFit` in `page/shell.js`), and a page arrived at whose own entry is past an edge brings it in. The widgets come after the four: scrolling on past the last entry brings them up, one with four lines or more scrolling within itself and never less than its heading and three of them. The Tab key's first stop is "Skip to the page", past the menu.

**What each number counts** is said on Mench, under `@MenuNumbers`. Each thing the site can count is an entity in one of two lists: `@NumbersThatWait`, what waits for the member, the only numbers in a phone's bar, and `@NumbersOfHowMany`, how many there are, or how large a share. The apps that show a number stand under it, two of them under one where they show the same; one placed under two shows the number it was placed under last. Its name is what the pointer is told where it rests on the number, and its description says how that is worked out. So an administrator who places an app under another of them gives it that number, on every page within seconds, and one who moves a number to the other list says that it waits. An app with nothing to count stands under `@AppsWithoutANumber`. How each is counted is `menuCount` in `server.js`, under the handle the entity was born with; a share of a hundred is marked there, and is shown in percent. Test Cases names a number the server cannot count, and an app with a page that stands in none of the lists (`@TestMenuNumbers`).

**The numbers follow**. An open page asks for the numbers of the entries it drew (`/api/menucounts`, `page/menucount.js`) as it is drawn, at once after whatever it writes, whenever Mench moved or the member did something on another device (both heard with `/api/pulse`, every five seconds), and when it comes back into sight. The server counts again only what may have changed. What the member did themselves, and what was written about them or about an intent of theirs, is counted at once; what others wrote otherwise after `@SecondsAMenuNumberIsKept` (20), since it may be one of theirs all the same, a booking a connection brought in; and where nobody wrote anything after a minute, for what changes with the clock alone. An answer waits a tenth of a second at the most: a number that takes longer to count keeps no other waiting, and `again` in the answer says when to ask for it. A tab that is there only while it has something (`@TabsWhileThereAreAny`) is there while it has a number, 0 too: what counts nothing for a member gives none. The tabs that are parts of an app and no app themselves (the kinds of person, in People) are counted by that app's own page, and where another app that stands among them is the one open, that page is asked for them behind it (`partsDrawn`). So nothing else keeps a number, neither the file that counts it nor the page: a count kept anywhere besides would stand still after a change. The lists at the foot are read again with them (`footAgain`), at once after what the member did and every twenty seconds at the most otherwise.

**The bar at the foot of a phone**. At 690px and under the left menu is the bar at the foot. First, and always there, is the button that writes an intent, a filled circle with a plus so it is not taken for an entry (a visitor has the button that signs in there); then the member's own profile, always there too; then every entry of the menu, in the menu's order, in a strip that moves sideways. As many entries show as fit at 40 to 50px each, and the last of them is cut in half by the screen's edge, which says there is more: six and a half on a narrow phone (`@IconsInTheBarOfAPhone`), one more from 400px, three more from 480px and five more from 600px. With few entries they share the strip. The strip stays where the reader left it from page to page, and arriving on a page whose entry is past the edge it opens on that entry. Last in the strip is the cog that opens the Left Menu window. Only a count of what is new is shown in the bar.

**The keys that open something** stand under `@KeyboardKeys` (`apps/3898679.keys.js`): what stands there is what a key opens, and the link that places it says the key, or several (*S, Cmd+K*). N opens New, U New Entity, S Search and / Marketplace until somebody says otherwise there. An app opens as its button in the menu does, and any other entity its page. One key by itself is heard wherever nothing is being typed and no window is open; one held with Cmd, or with Ctrl on any other computer, is heard while something is typed too. The keys with Cmd that select, copy, paste, cut and undo are never taken. A button of the menu says its own key where the pointer rests on it.

**On a phone, the whole menu pulls up from the bar**. On the bar's middle stands a small handle, to pull or to press; a swipe up anywhere on the bar does the same, and a swipe sideways moves its strip. It brings the menu over the page, which is dimmed and waits: every entry with its name and its number, two side by side in the menu's order (three from 480px), the open page's entry marked, then New Entity. Each is 44px high, down to 40 on a low screen, so that twenty-four fit without scrolling on a phone 640px high. At its foot a field goes anywhere: typing narrows the entries, those that open with the word first, and finds the other apps, people, spaces, listings, guests and reservations, then intents (`GET /api/search?go=1`, which leaves out the site's own words and every other entity unless an `@` comes first); Enter goes to the first, or to Search where there is none. While the phone's keys are up, the menu stands on them. Pulled down, a press beside it, Escape, an Android phone's Back or going somewhere puts it away, and the bar stays in reach all the while. A visitor's bar is the button that signs in, and has no handle. `page/wholemenu.js`, tested by `page/wholemenu.test.js`.

**On a tablet, the menu opens over the page**. From 691 to 960px the menu is its icons, with its arrow under them. One press on the arrow opens the whole menu over the page: every name and number, with New, New Entity and Minimize Menu always in view, as on a wide window. Its icons stay where they are, and so does the page, dimmed and waiting. A press beside it, Escape, Minimize Menu, Back or going somewhere closes it. The choice a member keeps for wide windows is not touched (`railOverSet` in `page/shell.js`).

**The menu keeps its width**. Open or folded is one choice for every page, kept with the member on every device (`@FoldedMenus`, `apps/5736774.keeps.js`; a visitor's in their browser), and only the fold changes it: opening Tasks or Messages does not. Their second menu starts open where there is room for it (above), and the reader's own choice is kept, one beside an open first menu and one beside a folded one. At 960 pixels and under the first menu is its icons, and on a phone it is the bar at the foot.

The other menus were on Mench already: the entries of a profile and of an intent (`@EntityMenu` and `@IntentMenu`), every three-dot menu (the lists under Mench's dropdowns), the lists of Tasks (`@PendingTasks`, `@CompletedTasks`, `@ArchivedTasks` under `@tasks`), the groups of Connectors (`@ConnectorGroups`) and the ranges of AI Usage (`@TimeRange`).

Four pages this code needed had no entity. Two were written as entities of the platform (`registry.js`): `@saved`, `@moderation`. Two existed and were only placed under `@apps`: `@Search` and `@Media`. A page that has no entity is not built: writing an intent is a window over the page you are on, not an address.

An app takes precedence over an intent with the same name, as it did on the old platform. What is not a page is not on Mench: `/api/...` is how the web app talks to the server, and files such as `/app.js`, `/robots.txt`, `/healthz` and `/site.json` are read by programs.

## What things are called

Mench is the source of truth for names as well as for content. A part of the site that stands for an entity on Mench shows that entity's own name, cover and description, read live: the search page is `@Search`, the stats page is `@stats` ("Interactions"), the button that signs in is `@login`, the way out is `@logout`, "See More" under a list is `@SeeMore`. Rename one on Mench and every open page follows within seconds, with no deploy. The code holds the ids it has to find (`LEGEND` and `WORDS` in `server.js`), never what they are called. Because a word is kept by its id, a handle changed on Mench is followed like a changed name, and the addresses a page builds use the handle of the day.

Every icon the page draws is an entity's cover too. An app, a field or a person shows its own; an icon of the interface (a lock, a check, a cross) is the cover of the entity born `@Icon` and the icon's name (`@IconLock`, `@IconCheck`), listed under `@Interface`, which is placed under `@Legend`. Change a cover there and the icon changes on every page. Icons are Font Awesome's, whose kit comes from its own servers after the page: until then each is drawn from a small free set (`web/icons.js`) and says which one it stands for (`data-fa`), and once the kit's styles and fonts are there, those take their places where they stand (`kitDraws` in `page/icons.js`). The page is not asked for or drawn again. `npm test` fails when the page asks for an icon that has no such entity in `registry.js`.

**What something new looks like** where nobody chose a picture for it is chosen on Mench too: each kind of thing the site makes (a person, a space, a web page, an AI model, a left menu) is an entity under `@PicturesForNewThings`, and its own picture is the one the next of that kind gets (`apps/3898679.pictures.js`). What was made before keeps its own. No file types such a picture: `apps/3898679.pictures.test.js` fails where one does.

**A menu is a tree of entities**. A menu of several levels is an entity, the entities placed under it, and the entities placed under those. Each entry is one entity: its name is what the entry says, its cover the icon it wears, the first line of its description what it says when the pointer rests on it, and its number among its parent's followers where it stands. Mench alone says what the menu holds:

| On Mench | In the menu |
|---|---|
| rename an entry's entity | the entry says the new name |
| change its cover | it wears the new icon |
| sort the followers of the entity above it (Sort followers, in that entity's menu) | the entries stand in the new order |
| unlink an entry | it leaves the menu, and the next start does not put it back |
| place another entity under an entry | it joins: pressed, it is referenced in the intent; one that has entities under it opens them one level further |

The first tree is the bar of the New window, `@NewMenu`, placed under `@New`. Under it stand its three buttons, `@NewAdd` (the plus), `@NewAsk` and `@NewWho` (who can read the intent). Under the plus: `@NewUpload`, `@NewToEntity` (which holds `@Mentions`, Mench's kinds of link to an entity), `@NewToIntent` (which holds `@Ideas`, the kinds of link to an intent) and `@NewEmoji`. Under Ask (`@NewAsk`, named Reply, since Reply also means answering an intent): the list of forms Mench names Human Replies, and `@NewAIReplies`, which holds the list of AI. Under who can read it: `@NewAsAnswered`, `@NewPublic`, `@NewForProject`, `@NewJustMe` and the Spaces app, where the writer's own spaces stand. The page types none of these titles: it reads the tree (`menuKids`, `page/start.js`) and keeps only what a press on an entry does, found by the handle the entry was born with, so a renamed handle moves nothing. The server reads every tree in one question (`menus.tree`) and keeps it with the rest of what it remembers of Mench's names (the legend, below), so drawing a menu asks the database nothing.

**Menus of one level, and where every menu is found.** Everything a person chooses or reads from is a menu too, of one level: a row of tabs, the choices of a filter, the orders a list can stand in, the columns of a table, the lines of a list of facts, the states a thing can be in, the entries of a dropdown, the steps of a guide, the months. Each is an entity for the menu and one for each choice (`M(...)`). Each choice carries a key, which is what the page's code calls it (the name of a tab, the value a filter sends); the page reads the choices with their keys, decides by the key and says the name, so renaming, sorting or unlinking one on Mench changes the menu and nothing else: sort the columns of a table there and the cells move with their headings. An entity somebody places under such a menu has no key and is left out, since a press on it could mean nothing.

No list is typed in the page any more: 128 menus with their choices stand on Mench. All of them are found under `@Menus`, which stands under `@Legend` beside `@Interface`: under it one group for each app (`@ReservationsMenus`, `@PayrollMenus`, `@IntentsMenus`), and in the group the app's menus, with the menus Mench held before (the views of Calendar, the filters of Messages, the dropdowns, the left menu) beside them. An app's own menus are declared in its own file, `apps/<id>.menus.js`; those of several apps or none in `apps/7748583.js`. An entry that is an app or a field already (`@Listings` among the tabs of the ratings, `@DueDate` in the menu of a task) is that entity itself, placed in the menu.

- **What the page is sent.** A menu that several apps draw goes with every page, one that a single app draws with that app's code, in as few words as say it (`menus.wire`; `menuOpen` in `page/start.js` opens it): a choice's icon only where it is not its menu's, its description only where the page says it. The server keeps it with the names (the legend, below), so no menu asks the database anything.
- **A state keeps its name.** A menu of names (the states of a task, why an answer did not come) is also asked for one name at a time. One taken out of its list on Mench leaves the filters, and what is still in that state says its name.
- **Kept out of the way.** The choices are entities like any other, but the list that opens on an `@` in an intent, and a member's search, leave them out, as they do the texts of the site. An administrator's search finds them by name, and anyone finds them by their handles.
- **The dropdowns** on an entity, an intent and a link hold every entry they show since that day: Subscribe, Mute, Block, Report, Sort followers (`@SortFollowers`) and Mass editor (`@MassEditor`) were added by the code before.
- **A list typed again fails the tests**: `apps/7748583.typed.test.js` reads the page with a parser and names any list written out in it; `apps/7748583.test.js` holds every menu to being declared, drawn, and asked for by keys it has.

What stays a text of the page is a sentence, a button of its own (Save, Cancel) and the label of a field: each is an entity under `@Words` (apps/3901966.js), and the words in the code are only what it was born with.

The same holds for structure. `/stats` is `@stats` as Mench lays it out: how many interactions are active, and under that number its two parts, each with a line for what it is made of (`apps/33292.js`): the nodes, which are the entities and the intents, and the four kinds of link, in Mench's order (the number on the listing link, and among equal numbers the newest link first). How many are archived, and how many both make, stand short beside the name of the number. How often the page refreshes is the value Mench keeps for `@stats` under `@PlatformDefault`.

The two menus are Mench's as well (`apps/31916.js`). A profile's is `@EntityMenu` ("Entity Menu") and an intent's is `@IntentMenu` ("Intent Menu"): the entries each lists, in its order, under their own names, covers and descriptions. That is the default, of every page nobody chose a menu for. What an entry holds:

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
| Intent | `@NextIntents` Next | What comes after it: the intents that answer it, the newest first, then those it leads to, in the order its author gave them |
| Intent | `@PreviousIntents` Previous | What comes before it: the one it answers, then those that lead to it |
| Intent | `@Mentions` Mentions | The entities it references, with what each reference says |
| Intent | `@Views` Views | What people did on it |
| Intent | `@Follows` Follows | Who follows its hashtag, for its author and whoever may read private values |
| Both | `@Context` Context | What an AI model is told of it (`apps/7723776.md`) |

**The App Menu of a site** is a third menu of the same kind (`KINDS.phone` in `apps/31916.js`): which apps the phone app of that site holds, in which order. Each is an Include from `@AppMenu` to the site, whose value is the app and whose `num` its place, and `@PhoneApps` lists what can be chosen. It is changed in the window of Website Settings, by whoever may change the left menu of that site. A site with none has no phone app, and what a phone keeps follows it (`apps/3901682.md`).

**Two of a kind are linked in two directions**, and each has a list of its own. For entities the link says which stands above the other. For intents it depends on what the link says: one that leads to another comes before it, and one that answers another, notes something on it, copies it or waits for it comes after it.

An entry is asked for by its handle (`/@handle?tab=Followers`, `/hashtag?links=NextIntents`), or by its name, and the types inside it are offered as filters. The entry that opens first is the first that holds something. Until the default was saved in its own window once, `@EntityLoadingOrder` and `@IntentLoadingOrder` say which comes first; saving it takes back what stands there.

**Who says what a menu holds.** What a page knows how to list stands under `@EntityMenuChoices` and `@IntentMenuChoices`. An entry placed under a menu that is not among them is passed over.

| Menu | Who | Where | On Mench |
|---|---|---|---|
| the default, of every entity or every intent | whoever may take the key action `@MayChangeMenus` | the field Default Menu in the Entity Editor of `@Entities` or `@Profile`, and of `@Intents` or `@Intent` | what stands under `@EntityMenu`, `@IntentMenu`, by number |
| one entity's own | itself, whoever made it or runs it as a space, whoever may change any | Customize Menu, in the three dots of its page | an Include from the field `@PageMenu` to it for each list: the value names the list (`@42279`), the number is its place |
| one intent's own | its writer, whom it names as its administrator (`_@`), whoever may change any | the same | a List Intent on `@PageMenu` for each list, with its place |

One page's own is the whole of its menu, so what is added to the default later does not reach it. Reset to default takes it back, and so does choosing just what the default is. It says what a page shows and closes nothing: a list that is left out still opens at its address, for whoever may read it, and the API reads it as before. `@PageMenu` stands under `@PrivateValues`, so the choice itself is on no list of what the entity stands under, and in no list of views.

`GET /api/manage/menu/<entity|intent>/<name>` gives what the window offers, with how much each list holds; `POST` there takes `{ entries: [ids, in order] }` or `{ reset: true }`. Without a name both are about the default.

**One line over each list searches it and adds to it** (`apps/3898679.listbar.js`, `apps/3898679.page.js`), the same on the page of an entity and of an intent, over every list but Context.

- *Searching.* Plain words are looked for in the whole list, on the server: in what each entry is called, in an intent's words, writer and references, and in the value on the link that puts it there. Every word has to be there; `"two words"` stand together, `-word` leaves out, and a sign before a name is no part of it. The chips and the count follow. What a reader is not shown finds nothing: a limited intent they may not open is found by its hashtag alone, and a value kept from them not at all (`HIDDEN_VALUE` in `server.js` and `valuesOpen` in `apps/5736774.js` say in SQL what `hiddenValue` and `valueOpener` say of a row, so a change of one is a change of both). The words stand in the page's address after a `#`, which no server's log keeps.
- *Adding.* The sign a line begins with says the type of link: chosen in the menu at its start, or typed. Behind it the names there are, by `GET /api/manage/add`, and behind a whole name the value of its link. A name nobody has is a new entity, or a new intent under its own title. `POST /api/manage/add` writes it. What may be added to which list, and in whose words the line then stands, is `LISTS` in `apps/3898679.listbar.js`:

| Page | List | Takes | Where it is written |
|---|---|---|---|
| Entity | Followings, Followers | `@`, `+@` and every other sign under `@Follows` | a link between the two; whom a member follows, mutes or blocks is their own press |
| Entity | Mentions | `#`, `;#`, `_#` … | the words of the intent that is picked: `;@Crew` |
| Entity | Intents, Entities | a new one alone, on a member's own page | |
| Intent | Next | `#` | its own words |
| Intent | Next | `+#`, `!#` … | those of the intent that is picked, or a new one: `+#ThisIntent` |
| Intent | Previous | the same two the other way round | |
| Intent | Mentions | `@`, `;@`, `_@` … | its own words |

- *Who may.* Whoever may change the words a line goes into: the intent's writer, whom it names as its administrator, whoever may change any (`apps/4592.js`, `writes`), and never what an AI model answered or a connection keeps. Between two entities whoever may take `@MayPlaceEntities`, and a member where both are their own. Views, Ideas and Follows are searched and take nothing.
- *A list with nothing in it* is not among the tabs. For whoever may add to it a + stands at their end, and opens it.

**Every kind of link between two entities is seen on the page of both**, and none stands on Mench that no page shows. Followings and Followers hold the kinds Mench places under those two entries and every other kind under `@Follows` that it does not hide (`sideTypes` in `server.js`), so a new kind is seen from its first day. A line says the place its link holds in a list sorted by hand (Interaction Number: the spaces under a space, the entries of a menu), and at the foot an administrator reads which kinds the list still leaves out, such as the ones an app keeps to itself, each leading to its interactions in History.

`GET /api/legend` answers all the words the pages borrow. Those that every page needs also come with it, as `/words.js` (`window.MENCH_WORDS`), and an app's own at the beginning of its code, so a menu is named from its first moment. Each is asked for by a version made of what it says, so a browser keeps it until something in it changes, and a rename is taken anew only by what says that name.

`#about` explains Mench as a tree of intents, which the app Documents shows whole at `/documents/about`, with the names of the kinds and types as Mench has them (`apps/44348.md`).

`registry.js` lists the few entities the platform needs to exist (the entity of a new app, for one). The server writes one, in the name `tray.js` gives, only when Mench has never held that handle. After that Mench decides: an entity renamed or removed there is not put back.

## Staying current

Nothing the site shows is written into the code. What a page or an answer of the API needs is read from the database when it is asked for, or from the server's memory, which follows every interaction. So one added through `mench.append()` from anywhere (the site, a script, a database client) is on the site at the next request, a second later at most.

- **The pulse.** `GET /api/pulse` answers with the id of the newest interaction that is more than a view. The server asks for it once a second at the most, and with it what the new interactions are about: which entities were written or tied together, and all that they name, with who wrote them (`apps/4341.pulse.js`). A write of the server's own is told before whoever made it reads anything back (`stood` in `apps/6287.layer.js`). A change made straight in a cache table, past Mench, is not seen by it: nothing writes there.
- **What is asked for often is kept in memory** (`memory.js`), and nothing there goes by the clock. Before anything kept is handed out, the memory is told what was written since, and lets go of what that touches. A name or a list is made of entities, and goes when one it holds or asked for was written about: a rename shows at once, and an import that writes a thousand entities drops nothing it has no part in. What is made of intents, such as the conversations of a member, what they paid for answers or the forms of an app, says what it is about, and goes when an interaction is written by one of these, names one of these or one its questions asked for or were answered with, or is about an intent one of these wrote. What takes long to make is handed out as it was while it is made anew. Only what the clock itself changes has a time: what was paid in the last day, or a conversation that comes back at nine. Should anything ever not have been told, all of it is read again behind whoever asks once it is five minutes old. An intent and who may read what are asked of the database each time.
- **What a server alone knows is handed to the next one** (`apps/6172865.handover.js`). An update of the site ends one server and begins another, many times a day. How often somebody did a thing in the last hour (`often.js`), when a key and a browser were last used, and how the latest answers of the AI models went are in its memory and not on Mench. So a server that starts asks the one that still answers, before it answers anybody itself: `GET /api/handover`, signed with the site key and good for a minute. Nothing of it is written down, and a server that ended by itself takes it along.
- **The mark.** Each reading of the legend carries a mark, twelve characters made from what it holds. A page is told it as it is sent (`MENCH_MARK`). `GET /api/pulse` repeats the mark of the server's reading beside the pulse (`l`), and an open page asks for the legend again, all of it, only when the mark it holds is another: writing an intent no longer has every open page fetch every name again. `GET /status.json` says how often the legend was read from Mench since the server started (`names.read`) and when last.
- **Open pages.** Every five seconds an open page asks for the pulse. When it has moved, the page reads its content again and, if the answers differ, shows the new reading in place: a new intent appears, a removed one leaves, a renamed site changes its name in the menu. The reader keeps their place. A page someone is writing on is left alone, and a list lengthened with "Show more" keeps its rows and offers the latest instead.

One limit: an email address or phone number is found at sign-in in its one plain form (lower case; a phone number with its country code), so one typed straight into the database in another form is not found.

## Who may be written to

An address that bounces, or whose reader reports an email as spam, is recorded and left alone, and every email but a sign-in code can be stopped with one press. Of a sign-in text it is recorded whether it arrived, and STOP is respected. The keeping of it is `apps/7817864.reach.js`; nothing is sent from there.

- **One way out.** Every email to a member but a sign-in code goes through `writeTo` in `server.js`: a message, an AI's answer, a loop's answer, a request for a connector and what was decided, an alert on spending, news of a domain, an intent sent to a list. It is not sent to a member who snoozed or unsubscribed in their profile, who stopped that kind, or whose every address bounced or reported us, and the log says which. A member who keeps several addresses is written to at the newest that takes mail. What Test Cases tells an administrator when the site fails is read ahead, so that it can go out when nothing can be read any more, and is stopped the same way.
- **Stopped with one press.** The last line of each email is the address that stops it, and two headers say the same to the reader's mail service (`List-Unsubscribe`, `List-Unsubscribe-Post`, RFC 8058), whose own Unsubscribe button then does it with nothing opened. The address, `/api/stop/<member>.<kind>.<sender>.<signature>`, is signed with the site key and never runs out. Opened by a person it stops that email by itself, says so, and offers it back; asked for by a mail service that only looks at the links, it stops nothing.
- **Which emails there are** is a menu on Mench, `@EmailsYouGet` (under `@NotificationsMenus`), each with its name and what it is. The same page lists them, each to stop or get, and every one at once. A member signed in reaches it from the foot of At Work (`/api/stop`). One loop, or one list, can be stopped by itself: an email a loop sends stops that loop alone.
- **On Mench** `@EmailStopped` is said of the member, by themselves, its number the kind, `@EmailsYouGet` for every email, or a list; a loop's intent stands on it for them. It is taken back when they want the email again.
- **What went out is kept**, each email and each text: a link of the type `@Email` or `@SMS` from whom it went to (the site, where the address is nobody's yet) at which one it was, a kind of `@EmailsYouGet`, `@LoginCode` or the app that sent it. The site writes it once it went (`wentOut` in `apps/7817864.reach.js`), and nothing of what it said nor the address is in it. What went to a list is kept with its sending. The privacy policy says that this much is kept.
- **An address that takes no mail, or reported an email as spam.** Amazon keeps a list of both where the account lets it (its account-level suppression list). `@JobEmailReturns` reads it every ten minutes, and for each new address `@EmailBounced` or `@EmailReported` is said, by `@AWS`, of the member whose address it is or of the site where it is nobody's: its value the address (private), its `num` the address's fingerprint, by which it is found before an email goes out. Where Amazon does not keep that list, the connection's own line in Connectors says so and offers "Have Amazon keep them" (`PutAccountSuppressionAttributes`, by whoever made the connection). The key needs `ses:GetAccount`, `ses:ListSuppressedDestinations` and, for that button, `ses:PutAccountSuppressionAttributes`.
- **Sign-in codes** still go to an address that reported us. A member's address that bounced, or a phone that cannot be texted, gives way to their other one; the page tells everyone alike where else to look, so it never says who is a member.
- **Whether a sign-in text arrived.** Twilio is given an address with each one (`/api/msg/hook/<connection's word>/fate`) and calls it, signed, when the text is delivered or fails. `@SignInText` is then said by `@twilio` of the member, or of the site for someone new, its value `delivered`, or `undelivered` or `failed` with Twilio's own number for why. No phone number is in it.
- **STOP.** A phone that answers a text with one of the words of the line "write to me no more" of `#KnowWhatOtherServicesMean` gets no text through that connection, from a member or from the site, until it sends START or UNSTOP, the two words Twilio itself takes: `@TextStopped` is said of the connection. Where the number is not answered on Mench a START would not be heard, so Twilio is asked each time: it refuses while the STOP stands (21610, which is noted the same way), and the first text it lets through ends it.
- **Seen in Test Cases**: Email goes says how many addresses took no mail and how many people reported an email in thirty days, and whether Amazon keeps them; Texts go, how many sign-in texts arrived and did not, and fails when most do not.

## Send to a List

An intent goes out as a newsletter or a text to a space its writer runs or a list they made. It is an entry of an intent's dropdown, `@SendToList`, for whoever wrote the intent (`apps/7817951.js`, the window `apps/7817951.page.js`, `POST /api/tolist`).

- **To whom.** A space they run, or an entity they made that people stand under: the rule a loop's email goes by (`mayWrite` and `standsFor` in `apps/7817864.reach.js`). An entity that says something of everybody under it, such as First Name, is a field and is not offered. Five thousand people at the most.
- **From which site.** What goes to a space goes out from its own site, or from that of the nearest space above it that has one (`siteFor`): in that site's name, from its address, through its connections, with links that lead there, whichever site its writer is on. A list goes out from the site its writer is on. The window says which.
- **Seen first.** The window says how many get it, how many do not and why (`@NotReached`: have it already, keep no address, turned their notifications off, stopped these, take no mail, answered STOP), and what they read. "Send it to me first" sends it to its writer alone. Send names how many people it goes to; if the list changed since, it says so and sends nothing.
- **By email** it goes as the intent reads: its words without the lines that only reference something, its photos, and the intents it leads on to. At the foot stand who sent it and through which list, the postal address its writer gave (kept on the list, under `@PMSAddress`; the law in Canada and the United States asks for one), and the address that stops this list with one press. Its kind is Newsletters, in `@EmailsYouGet`.
- **By text** it goes through the Twilio connection the site uses, which has to have Texts & Calls at Read and write: the site's name, the title, the first 900 letters, a link, and "Reply STOP to stop." The window says how many texts one counts as. Whoever stopped the list gets no text of it either.
- **What each logs in with.** `{their_email}` and `{their_phone}` in the words are filled in for each person alone: the newest email and phone number of theirs that lead to their own account (`own` in `apps/7817951.js`; one that several hold logs in whoever had it first, so it is said to nobody else). A line that names one somebody has not is left out for them. The window and "Send it to me first" show the writer's own.
- **Where it leads.** A message ends with a link to the intent, so that it can be read and answered there. Where its words give the address of the site itself (`https://superhost.management`, with no page of it named), that is where they send whoever reads them, and there is no second link (`sends` in `apps/7817951.js`). A text that leaves something out, because it is too long or holds photos or other intents, always says where the rest is.
- **Once each.** A person gets an intent once by each way, on however many lists they are.
- **In steps.** The first hundred emails go, then none for ten minutes, while Amazon says which addresses took no mail (`@JobEmailReturns`). Where more than four in a hundred took none it is held there, so that a stale list does not cost the account its right to send, sign-in codes included; else the rest goes. Where Amazon does not say, a hundred is all that goes, and the window says how to change that. `@JobSendToLists` takes each a stretch further every minute, and a server that stops in the middle is followed by one that goes on with whoever has none. Its writer can stop one on its way, and take it up again.
- **On Mench** the intent stands on `@SentToList` for the list it went to (its `num` how many people, its value the way, how it stands, how many got it and how many did not), and on `@SentToMember` for each person (its `num` the sending, its value the way it went, or why it did not, each an entity: `@SendToListWays`, `@NotReached`).
