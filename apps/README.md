# apps/: each app's own files, named by the app's id

Asked for by Shervin on 15 December 2026: "only create files on the server that are named after the ID of the user that is
corresponding to that file's app ... By having an ID, you don't worry about the username or user handle changing ... for me as
a human, I can always know which file on the server is mapping to which app on Mench, because it's the ID. If the file did
not match an app with a specific ID, then you're just going to have it as a standard filename."

What Mench is, and how its apps fit the protocol, is said in full on its About page: https://mench.com/about (as plain
text: https://mench.com/about.md).

So:

- **A file here belongs to exactly one app**, and its name begins with the id of that app's user on mench.com. An app is a
  user the ledger lists in the App Store (under `@apps`, hidden ones included), a connector app of Connectors (Guesty,
  Stripe, an MCP server), or an AI app.
- **A file that serves several apps, or none, is not here.** It keeps a name of its own at the root (`server.js`,
  `portfolio.js`, `publish.js`) or in `page/`. `AGENTS.md` says what each of those is.
- **The id never changes.** An app's name and handle can be changed on the ledger at any time; the names in the table
  below are what mench.com called each app on 15 December 2026, and "born" is the handle the code finds it by (`born.js`).
- **These are mench.com's ids.** A fork keeps the id of every user that existed when it was made (`apps/5705313.js`), so
  the names hold there too. An app written after a fork was made gets another id on that fork.

## How a file is named

| Name | What it is |
|---|---|
| `<id>.js` | the app's own module on the server |
| `<id>.<part>.js` | a further module of the same app; the word says which part |
| `<id>.page.js` | the app's part of the page, joined into `/app.js` in the order `page/order.json` lists (`pageparts.js`) |
| `<id>.page.<part>.js` | a further part of the app's page |
| `<id>.menus.js` | the app's menus on the ledger: every tab, choice, order, column and state it shows, each a source (`menus.js` loads them all) |
| `<id>.browser.js` | a script the browser asks for by itself |
| `….test.js` | the tests of the file of the same name; `npm test` runs them all (`tools/test.js`) |

`layout.test.js` holds every file here to these names, and to a line in the table below.

## The apps with files here

| Id | App | Files |
|---|---|---|
| 5707369 | **A2A Agent** `@A2AAgent`<br>an AI tool app of Connectors | `5707369.js` how an A2A agent is asked (was `a2aagent.js`)<br>`5707369.a2aout.js` a post sent to a connected A2A agent, and its answer published (was `a2aout.js`)<br>tests: `5707369.test.js`, `5707369.a2aout.test.js` |
| 7660434 | **Agreements** `@Agreements`<br>an app of the App Store | `7660434.js` agreements signed on a post, and the page that lists them (was `agreements.js`)<br>`7660434.page.js` its part of the page<br>`7660434.menus.js` its menus on the ledger<br>tests: `7660434.test.js` |
| 5992479 | **AI Chats** `@AIChats`<br>a hidden app | `5992479.js` the conversations a member began with an AI model<br>`5992479.page.js` its part of the page |
| 3895805 | **AI Settings** `@AISettings`, born `@AIUsage`<br>an app of the App Store | `3895805.js` its AI Features: the list on the ledger, who does each for a member, their choices, how a suggested hashtag is read<br>`3895805.test.js` its tests<br>`3895805.page.js` its part of the page<br>`3895805.menus.js` its menus on the ledger |
| 3467947 | **All Agents** `@AllAgents`, born `@AllAIAgents`<br>a hidden app | `3467947.js` the page of every AI agent the ledger lists (was `agents.js`)<br>`3467947.page.js` its part of the page<br>tests: `3467947.test.js` |
| 3895802 | **All Models** `@AllModels`<br>an app of the App Store | `3895802.js` the index of AI models: prices, dates, shortcuts (was `models.js`)<br>`3895802.news.js` the new models a loop finds, and the email that tells of them<br>`3895802.page.js` its part of the page<br>`3895802.page.table.js` the table of models<br>`3895802.menus.js` its menus on the ledger |
| 19997 | **Amazon Web Services** `@AWS`<br>a DevOps app of Connectors | `19997.js` how Amazon Web Services is asked (was `aws.js`)<br>tests: `19997.test.js` |
| 3901682 | **API** `@API`<br>an app of the App Store | `3901682.js` the Mench API, version 1: keys, endpoints and their documentation (was `apiv1.js`)<br>`3901682.keys.js` a member's keys, and the gateway that answers `/api/v1`<br>`3901682.page.js` its part of the page<br>tests: `3901682.test.js` |
| 5705432 | **Auto** `@Auto`<br>an AI app of Connectors | `5705432.js` which model answers a post, chosen by fixed rules (was `route.js`)<br>tests: `5705432.test.js` |
| 6172865 | **Background View** `@BackgroundView`<br>an app of the App Store | `6172865.js` the log of background jobs (was `jobs.js`)<br>`6172865.page.js` its part of the page<br>`6172865.menus.js` its menus on the ledger<br>tests: `6172865.test.js` |
| 44403 | **New Note** `@NewPost` (born `NewIdea`)<br>an app of the App Store | `44403.js` who read a member's last new note (everyone, only them, or teams of theirs), kept on the ledger for the next one<br>`44403.drafts.js` what a member began to write and did not publish yet<br>tests: `44403.test.js` |
| 44349 | **Calendar** `@calendar`<br>an app of the App Store | `44349.js` every date on the ledger that bears on a member (was `calendar.js`)<br>`44349.page.js` its part of the page |
| 5709957 | **Channels** `@Channels`, born `@ListingChannels`<br>an app of the App Store | `5709957.page.js` its part of the page<br>`5709957.menus.js` its menus on the ledger |
| 3900164 | **Connectors** `@Connectors`, born `@PMSImporter`<br>an app of the App Store | `3900164.js` a member's connections, and the ledger's side of an import (was `pms.js`)<br>`3900164.pmsmodel.js` the one shape every PMS is brought into (was `pmsmodel.js`)<br>`3900164.siteuses.js` the connection a site uses for its texts, email and files (was `siteuses.js`)<br>`3900164.pmsimport.js` what an import writes on the ledger (was `pmsimport.js`)<br>`3900164.page.js` its part of the page<br>`3900164.page.connections.js` a connection: its loops, its runs, an import as it goes, its settings, and the shelf of apps<br>`3900164.page.customfields.js` mapping a PMS's custom fields<br>`3900164.menus.js` its menus on the ledger<br>tests: `3900164.test.js`, `3900164.siteuses.test.js`, `3900164.pmsimport.test.js` |
| 5840354 | **Credentials** `@Credentials`<br>an app of the App Store | `5840354.js` the credentials a member keeps, each one locked (was `vault.js`)<br>`5840354.keep.js` a member's credentials: listed, opened, changed, brought in<br>`5840354.page.js` its part of the page<br>`5840354.page.view.js` the screen itself<br>`5840354.menus.js` its menus on the ledger<br>tests: `5840354.test.js` |
| 7692156 | **Custom Fields** `@CustomFields`<br>an app of the App Store | `7692156.page.js` its part of the page |
| 7703601 | **Supply Orders** `@SupplyOrders`<br>an app of the App Store | `7703601.js` a supply order for a Genie property, drawn from the form #SupplyOrderForm, which it writes once as @Shervin; delivered today or at the property's next checkout<br>`7703601.page.js` its part of the page<br>tests: `7703601.test.js` |
| 7704294 | **Genie AI** `@GenieAI`<br>an app of the App Store | `7704294.js` a guest's message read by its member's own AI: matched to a skill of the project and answered in a draft; the chat that asks as a guest would; a guest's new message read as a connection writes it, what waits for a person, and what is sent by itself where a project says so<br>`7704294.page.js` its part of the page<br>`7704294.menus.js` its menus on the ledger<br>tests: `7704294.test.js` |
| 7704290 | **Skills** `@Skill`<br>an app of the App Store | `7704290.js` the skills of a project: every post that references @Skill (and the saved replies a PMS connection brought in), which project each belongs to, the properties it applies to, who wrote it; one added as the member, kept to its project<br>`7704290.page.js` its part of the page<br>tests: `7704290.test.js` |
| 7703989 | **Unassign** `@Unassign`<br>an app of the App Store | `7703989.js` the reservations a PMS holds on a multi-unit itself, under @Unassigned, kept by a loop that references it (read again from the PMS), with a task for the administrators of each one's project<br>`7703989.page.js` its part of the page<br>tests: `7703989.test.js` |
| 44328 | **Discovery Tree** `@tree`<br>an app of the App Store | `44328.js` walking a tree of posts, one post at a time (was `discover.js`)<br>`44328.page.js` its part of the page |
| 44348 | **Documents** `@Documents`, born `@doc`<br>an app of the App Store | `44348.js` a note and every note it leads to, read as one document: for the page, as Markdown (`/hashtag.md`) and as the index `/llms.txt`. About is one: the note `#about`<br>`44348.page.js` its page, and the tree beside it<br>tests: `44348.test.js` |
| 5990204 | **Drive** `@Drive`<br>an app of the App Store | `5990204.js` a member's files, sheets and documents in one place (was `drive.js`)<br>`5990204.page.js` its part of the page |
| 7694814 | **Context Hub** `@ContextHub`<br>an app of the App Store, with Context Costs `@ContextCosts` | `7694814.js` everything a member's AIs are told beyond a post, with how often each item was told and what that cost (`@AITold`), and the switch that turns one off (`@AIContextOff`)<br>`7694814.page.js` its page<br>`7694814.test.js`<br>`7694814.menus.js` its menus on the ledger |
| 7694817 | **Distill** `@Distill`<br>an app of the App Store | `7694817.js` one of a member's models reads what they point at and breaks it into facts, decisions, tasks and open questions; the pieces they tick are kept as posts of theirs<br>`7694817.page.js` its page<br>`7694817.test.js` |
| 7694820 | **Knowledge Sources** `@KnowledgeSources`<br>an app of the App Store | `7694820.js` a file's words, or a page read from a web address, as a knowledge document in parts: added, read again, removed<br>`7694820.browser.js` the script a member's browser takes the words out of a PDF, a Word file, a text file or a page of HTML with (sent by itself, as /knowledge.js)<br>`7694820.page.js` its page<br>`7694820.test.js` |
| 7694826 | **Custom Agents** `@CustomAgents`<br>an app of the App Store, with Agent Notebooks `@AgentNotebooks` | `7694826.js` the agents a member made: a user each, the model that answers as it (`@AgentModel`), the context that names it, and its notebook<br>`7694826.page.js` its page<br>`7694826.test.js` |
| 7694832 | **Model Arena** `@ModelArena`<br>an app of the App Store, with the commands `@AIReview` and `@AIConsensus` | `7694832.js` the posts several models answered for a member, side by side, and what a model is told when a post asks for a review or a consensus<br>`7694832.page.js` its page<br>`7694832.test.js` |
| 7694841 | **Context Server** `@ContextServer`<br>an app of the App Store | `7694841.js` what an AI app connected from outside Mench is given of its member's context, kind by kind as they turned it on, and a memory it sends back (the API's `get_context` and `remember`)<br>`7694841.page.js` its page<br>`7694841.test.js` |
| 7694844 | **Share Results** `@ShareResults`<br>an app of the App Store | `7694844.js` a chat, an answer or a whole run shared as a copy of its member's own, limited to whom they choose; what is copied and what never is; a share taken back<br>`7694844.page.js` its page<br>`7694844.test.js`<br>`7694844.menus.js` its menus on the ledger |
| 7694847 | **Context Store** `@ContextStore`<br>an app of the App Store | `7694847.js` the packs and skills that are open to everyone, as a shelf: what each holds, its size, how many follow it<br>`7694847.page.js` its page<br>`7694847.test.js` |
| 7704966 | **Duplicate Contacts** `@DuplicateContacts`<br>an app of the App Store | `7704966.js` the users that share an email address or a phone number, ten groups a page: in each the busiest is kept and the others are merged into it or set apart, when an administrator presses Merge<br>`7704966.page.js` its part of the page<br>`7704966.menus.js` its menus on the ledger<br>tests: `7704966.test.js` |
| 7722704 | **Mench for Chrome** `@ChromeExtension`<br>an app of the App Store | `7722704.js` the server's side of the extension in `extension/` at the root: a browser connected by its member with a key of its own, the credentials vault through it, Snap's search and its pages brought on as sources, and the zip to download. Its Save to my context opens the site at `/#keep=`, which Context Hub (`7694814.js`, `keep`) turns into a post to read (was `browserext.js`)<br>`7722704.page.js` its part of the page: the download, how to install, connecting a browser and the browsers connected<br>`7722704.menus.js` its menus on the ledger<br>tests: `7722704.test.js` |
| 7763693 | **Domains** `@Domains`<br>an app of the App Store | `7763693.js` a member's own site under their own domain, from the domain typed to the site live: the DNS read and said in plain words, the site made, the host on Render, the certificate, closing it<br>`7763693.website.js` a domain its owner connects by hand<br>`7763693.page.js` its page: the maker with its preview, and how far each domain is<br>`7763693.menus.js` its menus on the ledger<br>tests: `7763693.test.js` |
| 3897349 | **Feed** `@feed`<br>an app of the App Store | `3897349.js` the notes a member sees first, each with why it is there<br>`3897349.page.js` its part of the page |
| 5705313 | **Fork** `@fork`<br>an app of the App Store | `5705313.js` a basic Mench anyone can start their own from (was `fork.js`)<br>`5705313.page.js` its part of the page<br>tests: `5705313.test.js` |
| 6016312 | **Forms** `@Forms`<br>an app of the App Store | `6016312.page.js` its part of the page<br>`6016312.menus.js` its menus on the ledger |
| 5733853 | **Genie Billing** `@GenieBilling`<br>an app of the App Store | `5733853.js` what each company Genie works for owes, its cards and invoices (was `geniebilling.js`)<br>`5733853.billing.js` the arithmetic of a Genie bill (was `billing.js`)<br>`5733853.page.js` its part of the page<br>`5733853.menus.js` its menus on the ledger<br>tests: `5733853.test.js`, `5733853.billing.test.js` |
| 3303 | **GitHub** `@GitHub`<br>a coding app of Connectors | `3303.js` how GitHub is asked (was `github.js`)<br>tests: `3303.test.js` |
| 3904529 | **Google Workspace** `@GoogleWorkspace`<br>an email app of Connectors | `3904529.js` a Google Workspace mailbox read as threads (was `gmail.js`)<br>tests: `3904529.test.js` |
| 43017 | **Guesty** `@Guesty`<br>a PMS of Connectors | `43017.js` how Guesty is asked (was `guesty.js`)<br>tests: `43017.test.js` |
| 3445693 | **History** `@history`<br>an app of the App Store | `3445693.js` the ledger chain by chain, narrowed as its reader asks<br>`3445693.page.js` its part of the page<br>`3445693.menus.js` its menus on the ledger |
| 7676676 | **Licenses** `@Licenses`<br>an app of the App Store | `7676676.page.js` its part of the page<br>`7676676.menus.js` its menus on the ledger |
| 3904406 | **Loops** `@Loops`<br>an app of the App Store | `3904406.js` the view written for every run of a loop (was `loops.js`)<br>`3904406.run.js` a loop's turn: when it is owed one, whom it asks, what comes of it<br>`3904406.cron.js` reading the five fields of a cron expression (was `cron.js`)<br>`3904406.loopclock.js` which loops are owed a run this minute (was `loopclock.js`)<br>`3904406.page.js` its part of the page: each loop, and the views its runs left<br>tests: `3904406.test.js`, `3904406.cron.test.js`, `3904406.loopclock.test.js` |
| 5707023 | **MCP Server** `@MCPServer`<br>an AI tool app of Connectors | `5707023.js` how an MCP server is asked (was `mcpserver.js`)<br>tests: `5707023.test.js` |
| 3541686 | **Messages** `@Messages`<br>an app of the App Store | `3541686.js` every conversation a connection brought in (was `inbox.js`)<br>`3541686.chats.js` the chats members have with each other and with an AI<br>`3541686.messaging.js` what is said through a connected Twilio or WhatsApp number (was `messaging.js`)<br>`3541686.page.js` its part of the page<br>`3541686.page.conversation.js` a conversation: its menu, the thread, reactions and files<br>`3541686.menus.js` its menus on the ledger<br>tests: `3541686.test.js`, `3541686.messaging.test.js` |
| 7664904 | **Multi Calendar** `@MultiCalendar`<br>an app of the App Store | `7664904.page.js` its part of the page |
| 7663199 | **My Data** `@MyData`<br>an app of the App Store | `7663199.js` importing a member's data from another AI service, and exporting it (was `mydata.js`)<br>`7663199.export.js` everything of a member, as one file<br>`7663199.page.js` its part of the page<br>`7663199.browser.js` the script a member's browser reads their export with (sent by itself, as /mydata.js) (was `web/mydata.js`)<br>`7663199.menus.js` its menus on the ledger<br>tests: `7663199.test.js`, `7663199.browser.test.js` (was `web/mydata.test.js`) |
| 3898351 | **Notifications** `@Notifications`<br>an app of the App Store | `3898351.js` what others did that concerns a member (was `notify.js`)<br>`3898351.page.js` its part of the page<br>tests: `3898351.test.js` |
| 6290 | **PayPal** `@Paypal`<br>a payment app of Connectors | `6290.js` how PayPal is asked (was `paypal.js`)<br>tests: `6290.test.js` |
| 43758 | **PayPal Invoice** `@PayPalInvoice`<br>an app of the App Store | `43758.js` PayPal invoices made from a walk through a tree (was `invoices.js`)<br>tests: `43758.test.js` |
| 7687070 | **Payroll** `@Payroll`<br>an app of the App Store | `7687070.js` a project's payroll, period by period, and each member's own payroll history (was `payroll.js`)<br>`7687070.reimburse.js` its reimbursements: a member's for a property, in the project's currency, with a sealed photo of the receipt (until 16 December 2026 the app Expenses, `@Expenses`, 7703504, now hidden)<br>`7687070.page.js` its part of the page<br>`7687070.page.reimburse.js` its reimbursements' part of the page, and /expenses<br>`7687070.menus.js` its menus on the ledger<br>tests: `7687070.test.js`, `7687070.reimburse.test.js` |
| 44350 | **Presentation** `@presentation`<br>an app of the App Store | `44350.page.js` its part of the page |
| 3904545 | **PriceLabs** `@PriceLabs`<br>a pricing tool of Connectors | `3904545.js` how PriceLabs is asked (was `pricelabs.js`)<br>tests: `3904545.test.js` |
| 5734145 | **Teams** `@Teams`, born `@Workspaces`<br>an app of the App Store | `5734145.js` the teams a member opens and everything that is changed about one: who may do what (who is in a team, and what that opens, is `teams.js` at the root)<br>`5734145.page.js` its part of the page: the teams as a tree, changed here at once and saved behind it, here and beside the tasks (`3897375.page.js`); the box that finds a team, adds one or makes a source one; a team's line and its menu<br>`5734145.page.move.js` teams put where they go: carried onto one or between two, several at once, "Move under", the arrow keys<br>`5734145.page.team.js` what a line opens: a team's people and its settings<br>`5734145.menus.js` its menus on the ledger<br>tests: `5734145.test.js` |
| 5700030 | **Render** `@Render`<br>a DevOps app of Connectors | `5700030.js` how Render is asked (was `render.js`)<br>tests: `5700030.test.js` |
| 3900264 | **Reservations** `@Reservations`<br>an app of the App Store | `3900264.reserve.js` bookings made at a PMS from Mench (was `reserve.js`)<br>`3900264.page.js` its part of the page<br>`3900264.page.reserve.js` making a booking at the PMS<br>`3900264.menus.js` its menus on the ledger<br>tests: `3900264.reserve.test.js` |
| 3900252 | **Reviews** `@Reviews`, born `@Channels`<br>an app of the App Store | `3900252.ratings.js` ratings ranked by when they were received (was `ratings.js`)<br>`3900252.livepages.js` the live rating of each listing on each channel (was `livepages.js`)<br>`3900252.ratingsread.js` ratings read for what lies behind them (was `ratingsread.js`)<br>`3900252.page.js` its part of the page<br>`3900252.menus.js` its menus on the ledger<br>tests: `3900252.ratings.test.js`, `3900252.livepages.test.js` |
| 13790 | **Sheet** `@sheet`<br>an app of the App Store | `13790.js` the answers to a note, a row each, as the server reads them<br>`13790.page.js` its part of the page |
| 20326 | **Stripe** `@Stripe`<br>a payment app of Connectors | `20326.js` how Stripe is asked (was `stripe.js`) |
| 7691979 | **Task Mapper** `@TaskMapper`<br>an app of the App Store | `7691979.js` checkout cleaning tasks mapped to reservations (was `taskmapper.js`)<br>`7691979.page.js` its part of the page<br>`7691979.menus.js` its menus on the ledger<br>tests: `7691979.test.js` |
| 3897375 | **Tasks** `@tasks`<br>an app of the App Store | `3897375.js` the task manager (was `tasks.js`)<br>`3897375.page.js` its part of the page<br>`3897375.page.add.js` the box that adds a task, and who a project's tasks are open to<br>`3897375.page.mass.js` several tasks chosen with their checks and changed at once<br>`3897375.page.edit.js` changing a task: its ⋯ menu and its fields<br>`3897375.menus.js` its menus on the ledger<br>tests: `3897375.answer.test.js` what a step asks for, answered on a phone<br>`3897375.dates.test.js` (was `tasksdates.test.js`)<br>`3897375.side.test.js` the teams beside the tasks, which are the tree of Teams |
| 3904955 | **Test Cases** `@TestCases`<br>an app of the App Store | `3904955.js` everything that has to hold for Mench to work, checked each time the app is opened (was `health.js`)<br>`3904955.journeys.js` what people do here, gone through from end to end: signing in, joining, publishing, a task, an AI's answer, a guest's message<br>`3904955.watch.js` who is told by email when a case starts failing, and when all is well again<br>`3904955.page.js` its part of the page<br>tests: `3904955.test.js`, `3904955.journeys.test.js`, `3904955.watch.test.js` |
| 42935 | **Twilio** `@twilio`<br>a messaging app of Connectors | `42935.js` how Twilio is asked (was `twilio.js`)<br>tests: `42935.test.js` |
| 20382 | **WhatsApp** `@WhatsApp`<br>a messaging app of Connectors | `20382.js` how WhatsApp is asked (was `whatsapp.js`)<br>tests: `20382.test.js` |
| 7723776 | **Context** `@Context`<br>an app of the App Store, with Optimize Context `@OptimizeContext` | `7723776.js` any user's context: its card, the posts of context that name it, its open posts, the users linked to it; what an AI is told of it when a post names it (read by `brief.js`), the member's switch (`@ContextUntold`), and Optimize Context: a member's own posts in it rewritten by their model, read, and kept as new versions<br>`7723776.page.js` its page<br>`7723776.test.js` |
| 3900242 | **Listings** `@Listings`<br>an app of the App Store | `3900242.page.js` its part of the page, and the window one listing opens in, from wherever it is named<br>`3900242.menus.js` its menus on the ledger |
| 5699101 | **People** `@People`<br>an app of the App Store | `5699101.page.js` its part of the page, and the window one person opens in<br>`5699101.menus.js` its menus on the ledger |
| 6287 | **App Store** `@apps`<br>the list every app stands under | `6287.js` every app, and how each stands<br>`6287.page.js` its page, the window an app that works on a note or a source opens, and the line that keeps the site on a phone |
| 7268 | **Duplicate Sources** `@DuplicateSources`<br>a hidden app | `7268.js` the sources that share a name<br>`7268.page.js` its part of the page |
| 3901319 | **First Steps** `@FirstSteps`<br>a hidden app | `3901319.js` the steps, and which are done<br>`3901319.page.js` its part of the page |
| 14565 | **Home** `@Home`<br>an app of the App Store | `14565.page.js` the first page of a site: its own notes as a tree, and what is new |
| 4269 | **Login / Register** `@login`<br>a hidden app | `4269.js` a code by email or text, the signed cookie, and somebody new<br>`4269.page.js` signing in, and a new member's first profile<br>tests: `4269.test.js` |
| 27238 | **Login As** `@LoginAs`<br>a hidden app | `27238.js` signing in as another member, and coming back<br>`27238.page.js` its part of the page |
| 3895567 | **Moderation** `@moderation`<br>an app of the App Store | `3895567.page.js` its part of the page |
| 5736771 | **Note** `@Note`, born `@Post`<br>a hidden app | `5736771.js` everything the page of a note shows<br>`5736771.page.js` the page of a note |
| 5736774 | **Profile** `@Profile`<br>a hidden app | `5736774.js` everything the page of a source shows<br>`5736774.page.js` the page of a source, and the points under it<br>`5736774.test.js` which kinds of link that page lists, and what a line of them says |
| 5736954 | **Recently Created** `@RecentlyCreated`<br>a hidden app | `5736954.js` every source and note a member created<br>`5736954.page.js` its part of the page |
| 3895562 | **Saved** `@saved`<br>a hidden app | `3895562.page.js` its part of the page |
| 7256 | **Search** `@Search`<br>an app of the App Store | `7256.js` what a search finds, and the indexes it reads<br>`7256.page.js` the box, its guide and its results |
| 33292 | **Stats** `@stats`<br>an app of the App Store | `33292.js` the ledger counted: its chains by what they are, each kind of link by its types<br>`33292.page.js` the ledger in numbers |
| 3895642 | **Who to Follow** `@WhoToFollow`<br>a hidden app | `3895642.js` the sources a member does not follow yet, best first<br>`3895642.page.js` its part of the page |

## Apps with no file of their own yet

Their code is in the shared files: the parts of `page/`, and what the server answers for them in `server.js` and
`portfolio.js`. Moving an app's code out of those into a file here is ordinary work, done
one app at a time (see "Taking an app out of the shared files" in `AGENTS.md`).

`1727532` Check My · `1637076` Community · `44184` JSON · `7291` Logout · `42819` New User · `31911` Post Editor · `44335` Tree Map · `1645292` UP · `12524` Uploads · `31912` User Editor

## From an id to its app

- The table above, for an app with a file here.
- `GET https://mench.com/api/apps` answers every app of the App Store with its `id`, `handle` and `name` as they are now.
- `GET https://mench.com/api/user/<handle>` answers any user with its `id`.
