// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter), as it was named on 15 December 2026. Until then this file was connectors.js.
// Connectors: the groups of apps the app lists, beyond PMSs (Shervin, 9 December 2026).
//
// The app is the one born @PMSImporter; Shervin renamed it Connectors on the ledger, and asked for more kinds of app
// than PMSs: email apps (Gmail for business first, then any mailbox), hospitality finance apps (PriceLabs, QuickBooks,
// Xero), and more to come, each kind behind a dropdown of its own on the page. Nothing of that is a table here: every
// group and every app is a user on the ledger, written once as @Shervin, and the page reads the ledger.
//
//   @ConnectorGroups   the groups, in order. A group is a list of apps: @PMSApps (which the ledger held already),
//                      @EmailApps, @FinanceApps, @MessagingApps, @DevOpsApps, @CodingApps, @AIToolApps. Place another list under it
//                      on the ledger and the page shows another dropdown, with no change here
//   an app             a user under a group. It is connected as a PMS is (apps/3900164.js): by answering the questions it lists
//                      under itself, among the fields of @PMSCredentials. An app that lists none cannot be connected yet
//                      and says so; its description on the ledger says what it waits for
//
//   @ConnectorPermissions  what a connection does with each kind of thing its app holds (Shervin, 9 December, 3:35 pm):
//                      its three options, in order. A connection is placed under one of them for each kind, by its
//                      member, when it is made and whenever they change it (apps/3900164.js)
//
// Messaging apps (Shervin, 9 December, 3:30 pm): the fourth group, Twilio and WhatsApp first. Both were users on the
// ledger already (@twilio, @Whatsapp) and are placed as they are. Twilio asks for the two answers the ledger already
// had users for (@TwilioAccountSID, @TwilioAuthToken): its numbers are brought in, and texts and calls go through them
// (apps/42935.js). WhatsApp is Meta's WhatsApp Business Platform: a business number that an AI assistant answers
// (apps/20382.js). What both write and how a number is answered on Mench is apps/3541686.messaging.js.
//
// DevOps apps and coding apps (Shervin, 9 December, 11:03 pm): the fifth and sixth groups, Render and GitHub first. Render
// asks for its API key and its services are brought in (apps/5700030.js); GitHub is signed in to at GitHub, through an
// application its member makes there, and its repositories are brought in (apps/3303.js). What both are for is being asked
// of by an AI app: a post that names such a connection, or a service or repository it keeps, lets the AI app it asks
// read through the connection, and propose a change that is carried out once its member approves it (acts.js). @Github
// was a user on the ledger already (the link to a member's own GitHub, among the social networks) and is placed as it is.
//
// AI tool apps (Shervin, 10 December: "Connect any MCP server"): the seventh group, with one app in it for now. @MCPServer
// is any server that speaks the Model Context Protocol: a member connects one by its address, with a token where it asks
// for one, and each connection is one server (apps/5707023.js). Its tools are brought in as users under the connection, and
// an AI app a member asks in a post that names the connection, or one of its tools, calls them through it: at once
// where the server says a tool only reads, and after the member's approval for every other (acts.js).
//
// @A2AAgent (Shervin, 10 December: "A2A agent cards") is the second app of that group: any agent that speaks the
// Agent2Agent protocol. A member connects one by its address, with a token where it asks for one, and each connection
// is one agent (apps/5707369.js). The skills its card lists are brought in as users under the connection. A post its
// member writes that names the connection is sent to the agent, and the agent's answer is published under the post in
// the connection's own name (apps/5707369.a2aout.js). No AI app is asked for that, and no token is spent.
//
// What each app would do once connected is in the project doc "Connectors email and finance apps proposal". Of the
// apps below, PriceLabs alone lists a question (its API key) and is read from (apps/3904545.js): onto the listings a PMS
// brought in. The email apps, QuickBooks and Xero sign a member in at their makers, which this code cannot do yet.
'use strict';

const GROUPS = { handle: 'ConnectorGroups', name: 'Connector Groups', cover: 'far fa-layer-group',
  bio: 'The groups of apps Connectors lists, in order. Each group is a list of apps of one kind, and the page shows one dropdown for each. Place another list here and it is a group too.' };
// [handle, name, cover, what it is]: the lists that are groups, beside @PMSApps, which comes first
const LISTS = [
  ['EmailApps', 'Email Apps', 'far fa-envelope', 'The email services Connectors lists, in order: Google Workspace and Gmail, Microsoft 365 and Outlook.com, and any mailbox reached by IMAP and SMTP. A connected mailbox brings its email onto Mench as posts.'],
  ['FinanceApps', 'Hospitality Finance Apps', 'far fa-coins', 'The pricing, accounting and payment services Connectors lists, in order.'],
  ['MessagingApps', 'Messaging Apps', 'far fa-comments', 'The texting, calling and chat services Connectors lists, in order: Twilio for texts and calls through its phone numbers, and WhatsApp for a business number an AI assistant answers. What is said through a connected number is read and answered in Messages.'],
  ['DevOpsApps', 'DevOps Apps', 'far fa-server', 'The services that run and deploy software, in order: Render first. A connected account brings its services onto Mench, and an AI app you ask in a post that names one can read how it stands and propose a deploy, a restart or a rollback, carried out once you approve it.'],
  ['CodingApps', 'Coding Apps', 'far fa-code', 'The services that keep code, in order: GitHub first. A connected account brings its repositories onto Mench, and an AI app you ask in a post that names one can read its code and propose a commit or a pull request, made once you approve it.'],
  ['AIToolApps', 'AI Tool Apps', 'far fa-screwdriver-wrench', 'What Mench reaches through an open protocol, in order. Any MCP server: a connected server brings its tools onto Mench, and an AI app you ask in a post that names it calls them, at once where the server says a tool only reads, and once you approve it for every other. And any A2A agent: a connected agent brings its skills onto Mench, and a post you write that names it is sent to it, its answer published under the post.']];
// The apps of each group, in order: [handle, name, cover, what it is]. One the ledger holds already under that handle
// (@Gmail, @Quickbooks) is placed as it is, with its own name and picture; DESCRIBE says what it is where it says nothing.
const APPS = {
  EmailApps: [
    ['GoogleWorkspace', 'Google Workspace', '📧', 'Gmail for a company on its own domain, business and enterprise editions. A mailbox connects through the company\'s own Google application (a client ID and secret) and a Google sign-in as the mailbox. Each email comes in as a post, a thread at a time, and is read in Messages.'],
    ['Gmail', 'Gmail', 'far fa-envelope-open', 'A personal Gmail account. Useful for answering mail from Messages beside every other conversation. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with a Google sign-in, once Google has reviewed Mench for it.'],
    ['Microsoft365', 'Microsoft 365', '📨', 'Outlook for a company, shared mailboxes included. Useful for a team\'s inbox answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect through an application in the company\'s own Microsoft tenant.'],
    ['OutlookMail', 'Outlook.com', '📨', 'A personal Outlook, Hotmail or Live account. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with a Microsoft sign-in.'],
    ['YahooMail', 'Yahoo Mail', '✉️', 'A Yahoo mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in the Yahoo account.'],
    ['iCloudMail', 'iCloud Mail', '☁️', 'An Apple mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app-specific password made at Apple.'],
    ['ZohoMail', 'Zoho Mail', '✉️', 'A Zoho mailbox, on Zoho\'s domain or a company\'s own. Useful for a company mailbox answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in the Zoho account.'],
    ['Fastmail', 'Fastmail', '✉️', 'A Fastmail mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in Fastmail.'],
    ['IMAPSMTP', 'IMAP & SMTP', '📬', 'Any other mailbox, such as a web host\'s or a company\'s own mail server. Useful for a mailbox no other connector covers, answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with the server names, the address and a password made for applications.']],
  FinanceApps: [
    ['PriceLabs', 'PriceLabs', '📈', 'Dynamic pricing and revenue management for short-term rentals. Connectors reads the base, minimum and maximum price PriceLabs holds for each listing onto the listing a PMS brought in, and makes no listing of its own. A change of those prices is sent to PriceLabs from here once an administrator has confirmed it.'],
    ['Quickbooks', 'QuickBooks', '📒', 'Accounting by Intuit (QuickBooks Online). Useful for owner statements, and for seeing what each property earns and costs. Would bring in customers, vendors, invoices, bills, payments and the chart of accounts; could send invoices and expenses once an administrator approves them. Its connector is not built yet: it will connect with a sign-in at Intuit.'],
    ['Xero', 'Xero', '📒', 'Accounting. Useful for owner statements, and for seeing what each property earns and costs. Would bring in contacts, invoices, bills, payments and the chart of accounts; could send invoices and expenses once an administrator approves them. Its connector is not built yet: it will connect with a sign-in at Xero.']],
  // both were on the ledger before this (@twilio among the partners, @Whatsapp among the companies), so each is placed as it is
  MessagingApps: [
    ['twilio', 'Twilio', '☎️', 'Phone numbers for texts and calls. A Twilio account connects with its Account SID and Auth Token: its numbers are brought in, texts and calls through them are read as threads in Messages, and a text or a call is sent from there. A number answers on Mench only once its member switches it over, and is given back the same way.'],
    ['WhatsApp', 'WhatsApp', '🟢', 'WhatsApp for a business (Meta\'s WhatsApp Business Platform). An account connects with its WhatsApp Business Account ID, an access token and its app secret: its numbers are brought in, what people write to a number comes in as it arrives and is read in Messages, and an AI assistant can answer for it with its member\'s own AI key, knowing who on Mench is writing by their number.']],
  DevOpsApps: [
    ['Render', 'Render', '🚀', 'Hosting for web services, static sites, workers, cron jobs and databases. A Render account connects with an API key: its services are brought in, each a user a post can name. An AI app you ask in such a post reads a service, its deploys and its logs through the connection, and proposes a deploy, a restart, a rollback or a suspension, which is carried out once you approve it. The value of an environment variable is never read.'],
    // @AWS was on the ledger before this, among the partners, so it is placed as it is (Shervin, 12 December 2026: "AWS ... should be a connection")
    ['AWS', 'Amazon Web Services', 'fab fa-aws', 'Amazon\'s cloud. An account connects with an access key of an IAM user: its Access Key ID and Secret Access Key, the region it works in and, where files are kept, their S3 bucket. A site that an administrator sets to use the connection sends its sign-in codes and notices through it (Amazon SES) and keeps its photos and videos in that bucket (Amazon S3). The account itself is brought in; nothing else is read.']],
  // @Github was on the ledger before this, among the social networks (the link to a member's own GitHub), so it is placed as it is
  CodingApps: [
    ['GitHub', 'GitHub', 'fab fa-github', 'Where code is kept: repositories, branches and pull requests. On a profile it is the link to a member\'s own GitHub. In Connectors an account connects through a GitHub application of the member\'s own (a client ID and secret) and a sign-in at GitHub: its repositories are brought in, each a user a post can name. An AI app you ask in such a post reads the code through the connection, and proposes a commit or a pull request, which is made once you approve it.']],
  // any server that speaks the Model Context Protocol (apps/5707023.js): connect it as many times as there are servers
  AIToolApps: [
    ['MCPServer', 'MCP Server', 'far fa-plug-circle-bolt', 'Any server that speaks the Model Context Protocol (MCP), the open way an AI reaches tools: thousands of services offer one. Connect a server by the address of its MCP endpoint, with a token where it asks for one, once for each server. Its tools are brought in, each a user a post can name. An AI app you ask in a post that names the connection, or one of its tools, calls a tool its server says only reads at once, and proposes a call to any other, which is made once you approve it. What a server says its tools do is its own word: connect only a server you trust.'],
    // any agent that speaks the Agent2Agent protocol (apps/5707369.js, apps/5707369.a2aout.js): connect it as many times as there are agents
    ['A2AAgent', 'A2A Agent', 'far fa-handshake', 'Any agent that speaks the Agent2Agent (A2A) protocol, the open way one agent asks another. Connect an agent by its address, with a token where it asks for one, once for each agent. Its Agent Card is read: what it is called and the skills it says it has, each brought in as a user. Give its skills Read and write, and a post you write that names the connection is sent to the agent as you wrote it, with no AI app in between. What it answers is published under your post in the connection\'s own name, and a reply to that answer goes on in the same conversation with the agent.']] };
// The first group (Shervin, 10 December, 2:16 pm: "a new category of AI models. That would be the very first category of
// the Connectors app"): its models are the AI apps the ledger lists under @AIApps, read from there by the page, so nothing is
// placed under it. A member connects each with keys of their own, one or more each (ai.js), and lets an agent into Mench here.
const AI_MODELS = { handle: 'AIModels', name: 'AI Models', cover: 'far fa-robot',
  bio: 'The AI models you connect with keys of your own: every AI app Mench lists, in its order. Connect each as many times as you like, one key each: the first that works answers a post that references it, and the next answers when a key is refused. Agents that bring Mench in are let in here too.' };
// What a connection may do with one kind of thing its app holds: [handle, name, cover, what it means]
const PERMISSIONS = { handle: 'ConnectorPermissions', name: 'Connector Permissions', cover: 'far fa-shield-check',
  bio: 'What a connection does with each kind of thing its app holds, said by the member who made it. The connection is placed under one of these options once for each kind; the number of that link is the kind. Changed at any time from the connection in Connectors.' };
const PERMITS = [
  ['ConnectorNone', 'None', 'far fa-ban', 'Nothing of this kind is read from the app or sent to it: it does not sync at all. What was brought in before stays as it is.'],
  ['ConnectorRead', 'Read', 'far fa-eye', 'What the app holds of this kind is brought onto Mench and kept in step by itself. Nothing is sent to the app.'],
  ['ConnectorReadWrite', 'Read and write', 'far fa-right-left', 'What the app holds of this kind is brought onto Mench and kept in step by itself, and what is changed on Mench is sent to the app. Offered only for a kind Mench can change there.']];
// What an app asks for when it is connected, in order: [the field under @PMSCredentials, the question in the app's own
// words, where the answer is found]. The value of the link that lists the field under the app, as for the PMSs.
const ASKS = {
  PriceLabs: [['PMSAPIKey', 'API Key', 'In PriceLabs, under Account Settings, API Details: press Get PriceLabs API Key.']],
  // a mailbox of a company's own Google Workspace (apps/3904529.js): the client of an application the company makes in its own Google Cloud
  GoogleWorkspace: [['ClientID', 'Client ID', 'In Google Cloud, under APIs & Services, Credentials: the OAuth client of the type Web application you made for Mench. It ends in .apps.googleusercontent.com.'],
    ['ClientSecret', 'Client Secret', 'Shown with the client ID.']],
  // Twilio (apps/42935.js): the two answers are the users the ledger already kept for them, asked in Twilio's own words
  twilio: [['TwilioAccountSID', 'Account SID', 'In the Twilio Console, on the account\'s dashboard under Account Info. It starts with AC.'],
    ['TwilioAuthToken', 'Auth Token', 'Beside the Account SID: press Show. It is also what proves that a call to Mench really comes from Twilio.']],
  // WhatsApp (apps/20382.js): the account, a token that reads and sends for it, and the secret its calls are signed with
  WhatsApp: [['PMSAccountID', 'WhatsApp Business Account ID', 'In Meta Business Suite, under Settings, Accounts, WhatsApp accounts. It is a number, also shown in WhatsApp Manager.'],
    ['PMSPersonalToken', 'Access Token', 'A permanent token of a system user in your Meta business, allowed whatsapp_business_messaging and whatsapp_business_management for your Meta app.'],
    ['PMSAPISecret', 'App Secret', 'In Meta for Developers, in your app under App settings, Basic. It proves that a call to Mench really comes from Meta.']],
  // Render (apps/5700030.js): the key is all it asks for. It opens every workspace its maker belongs to
  Render: [['PMSAPIKey', 'API Key', 'In the Render Dashboard, under Account Settings, API Keys: press Create API Key. It starts with rnd_ and is shown once.']],
  // Amazon Web Services (apps/19997.js): an access key of an IAM user, where it works and, where files are kept, their bucket
  AWS: [['ClientID', 'Access Key ID', 'In the AWS Console, under IAM, Users: choose the user Mench acts as, then Security credentials, Create access key. It starts with AKIA.'],
    ['ClientSecret', 'Secret Access Key', 'Shown once, with the Access Key ID, when the key is made.'],
    ['AWSRegion', 'Region', 'The region the account sends email from and keeps its files in, as AWS writes it: us-west-2, eu-central-1.'],
    ['AWSBucket', 'File Bucket', 'The S3 bucket photos and videos are kept in. Leave it empty for a key that only sends email.']],
  // PayPal (apps/6290.js): the client of a REST application made in PayPal's developer dashboard, live or sandbox
  PayPal: [['ClientID', 'Client ID', 'At developer.paypal.com, under Apps & Credentials: the application you made for Mench. Switch to Live for real payments; a sandbox application connects too and moves no money.'],
    ['ClientSecret', 'Secret', 'On the same page, under the Client ID: press Show.']],
  // GitHub (apps/3303.js): the client of an application the member makes at GitHub, then a sign-in there
  GitHub: [['ClientID', 'Client ID', 'At GitHub, under Settings, Developer settings, OAuth Apps: the application you made for Mench, with the return address shown below as its Authorization callback URL.'],
    ['ClientSecret', 'Client Secret', 'On the same page: press Generate a new client secret. It is shown once.']],
  // an MCP server (apps/5707023.js): where it answers, and the token it takes, where it takes one
  MCPServer: [['PMSDomain', 'Server Address', 'The address of the server\'s MCP endpoint, as its maker gives it. It starts with https:// and often ends in /mcp.'],
    ['PMSPersonalToken', 'Access Token', 'A token or an API key the server takes, where it asks for one. Leave it empty for a server that asks for none.']],
  // an A2A agent (apps/5707369.js): where it answers, and the token it takes, where it takes one
  A2AAgent: [['PMSDomain', 'Agent Address', 'The address of the agent, as its maker gives it. It starts with https://. Its Agent Card is read at /.well-known/agent-card.json there; the address of the card itself works too.'],
    ['PMSPersonalToken', 'Access Token', 'A token or an API key the agent takes, where its card asks for one. Leave it empty for an agent that asks for none.']] };
// A field an app asks for that the ledger held before Connectors did: placed under @PMSCredentials too, where every
// question an app asks is listed. [the handle it was born with, its place there]
const FIELDS = [['TwilioAccountSID', 16], ['TwilioAuthToken', 17]];
// A field an app asks for that nothing asked before: a user of its own under @PMSCredentials, after what a member needs (18).
// [handle, name, cover, what it is, its place there]. Each is a private value (registry.js, PRIVATE).
const NEW_FIELDS = [
  ['AWSRegion', 'Region', 'far fa-earth-americas', 'The region an account of Amazon Web Services works in, as AWS writes it: us-west-2. A private value, like every other answer.', 19],
  ['AWSBucket', 'File Bucket', 'far fa-bucket', 'The S3 bucket an account of Amazon Web Services keeps a site\'s photos and videos in. A private value, like every other answer.', 20]];
// The catalogue of apps that can be asked for (apps/3900164.catalog.js; Shervin, 11 December): 163 more apps in the groups they belong
// to, none read from yet. Each is listed like any other and asks only what can be asked before its connector exists.
const catalog = require('./3900164.catalog');
const EVERY_LIST = [...LISTS, ...catalog.LISTS];
// what a request is: the field that says what the member needs, and the list its tasks name
const REQUESTS = { handle: 'ConnectorRequests', name: 'Connector Requests', cover: 'far fa-hourglass-half', bio: 'The requests for connectors that are not built yet. The first request for an app writes a task that names it and this list, given to the site\'s administrators for that day: they review it and have its connector built.' };
// What an administrator decided of a request (Shervin, 12 December, 4:28 pm: "the two choices are: Yes, approve; No,
// decline"): the app is placed under one of these by the administrator who chose, with the task they chose in.
const APPROVED = { handle: 'ConnectorApproved', name: 'Approved Connectors', cover: 'far fa-circle-check', bio: 'The apps whose connector an administrator approved to be built. An app is placed here by the administrator who chose Yes in the task that reviews its first request, and stays until its connector is built.' };
const DECLINED = { handle: 'ConnectorDeclined', name: 'Declined Connectors', cover: 'far fa-circle-xmark', bio: 'The apps whose connector an administrator declined to have built. An app is placed here by the administrator who chose No in the task that reviews its request. The next request for it starts a new review.' };
const SCOPE = { handle: 'ConnectorRequestScope', name: 'What You Need', cover: 'far fa-comment-dots', bio: 'What a member needs from an app they asked to have connected: what it should bring in, or do. Read by an administrator with the request.' };
// What the apps the ledger held already are, where they say nothing of themselves: [handle, description, written as]
const DESCRIBE = Object.values(APPS).flat().map(([handle, , , bio]) => [handle, bio, 'Shervin']);      // (the catalogue's apps are described by dress(), below, in one pass)

// What the ledger is asked to hold, in the shape registry.model() takes: the groups, their apps, and each app's
// questions. `held(handle)` answers the id of the user that wears a handle today, or 0: such a user is placed under
// its group as it is and never written again, whatever handle it was born with.
async function spec(held = async () => 0, ours = async () => true, log = () => {}) {
  const users = [{ ...GROUPS, under: [['PMSImporter', 20]] }, { ...PERMISSIONS, under: [['PMSImporter', 21]] }, { ...AI_MODELS, under: [[GROUPS.handle, 0]] }, { ...REQUESTS, under: [['PMSImporter', 22]] }, { ...APPROVED, under: [['PMSImporter', 23]] }, { ...DECLINED, under: [['PMSImporter', 24]] }, { ...SCOPE, under: [['PMSCredentials', 18]] }], place = [[GROUPS.handle, 'PMSApps', 1]], known = new Map();
  PERMITS.forEach(([handle, name, cover, bio], i) => users.push({ handle, name, cover, bio, under: [[PERMISSIONS.handle, i + 1]] }));
  for (const [handle, name, cover, bio, n] of NEW_FIELDS) users.push({ handle, name, cover, bio, under: [['PMSCredentials', n]] });
  EVERY_LIST.forEach(([handle, name, cover, bio], i) => users.push({ handle, name, cover, bio, under: [[GROUPS.handle, i + 2]] }));
  const count = new Map();
  for (const [list, apps] of Object.entries(APPS)) {
    let n = 0;
    for (const [handle, name, cover, bio] of apps) {
      const id = Number(await held(handle)) || 0; n++;
      if (id) { place.push([list, id, n]); known.set(handle, id); } else users.push({ handle, name, cover, bio, under: [[list, n]] });
    }
    count.set(list, n);
  }
  // the catalogue, after the apps each group had. A user the ledger held already under one of its handles is the app
  // itself where that was looked up (catalog.REUSE) or where this code wrote it; any other is somebody else, left alone
  // (a group whose first apps another file lists: the catalogue's come after them. The PMSs are registry.js's, some forty)
  const AFTER = { PMSApps: 100 };
  const asks = {}, groupCover = new Map(EVERY_LIST.map(([handle, , cover]) => [handle, cover]));
  for (const [list, apps] of Object.entries(catalog.APPS)) {
    let n = count.get(list) || AFTER[list] || 0;
    for (const [handle, name, domain, auth, bio] of apps) {
      const id = Number(await held(handle)) || 0; n++;
      if (id && !catalog.REUSE.has(handle.toLowerCase()) && !(await ours(id))) { log('@' + handle + ' is somebody else on this ledger: ' + name + ' is not listed'); continue; }
      if (id) { place.push([list, id, n]); known.set(handle, id); } else users.push({ handle, name, cover: catalog.coverOf(domain) || groupCover.get(list) || 'far fa-plug', bio, under: [[list, n]] });
      if (!ASKS[handle]) asks[handle] = catalog.asksOf(name, auth);      // one whose connector is built asks its own questions (PayPal)
    }
  }
  for (const [field, n] of FIELDS) place.push(['PMSCredentials', field, n]);
  for (const [app, asks] of Object.entries(ASKS)) asks.forEach(([field, label, where], i) => place.push([known.get(app) || app, field, i + 1, label + '\n' + where]));
  const named = new Map(Object.values(APPS).flat().map(([handle, name]) => [handle, name]));
  for (const app of catalog.ALSO) if (named.has(app) && !ASKS[app]) asks[app] = catalog.asksOf(named.get(app), 's');
  // (a third line, "optional": an answer that may be left empty, as everything asked before a connector exists is)
  for (const [app, list] of Object.entries(asks)) list.forEach(([field, label, where, num], i) => place.push([known.get(app) || app, field, num ?? i + 1, label + '\n' + where + '\noptional']));
  return { users, place };
}

// The catalogue's apps as they should look, and the earlier apps that wore an emoji (Shervin, 11 December: "nice icons
// to display their logo ... For any other app currently in the connectors that doesn't have a nice logo, make sure to
// also find their proper company logo"). One pass over the users the ledger holds under those handles: a cover that is
// not a picture becomes the maker's own picture; a user that says nothing of itself is described; a name that differs
// from the app's own only by its capitals takes them. Each change is one new version of the user, written as @Shervin,
// and a user that already reads right is not touched, so a second start writes nothing. USER: the type of a user chain.
async function dress(pool, { domain, creator, by = 'Shervin', USER, log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, line = v => String(v == null ? '' : v).replace(/\s*\n\s*/g, ' ').trim(), want = new Map();
  for (const apps of Object.values(catalog.APPS)) for (const [handle, name, at, , bio] of apps) want.set(handle.toLowerCase(), { name, cover: catalog.coverOf(at), bio });
  for (const [handle, at] of catalog.EARLIER) want.set(handle.toLowerCase(), { cover: catalog.coverOf(at) });
  const next = u => { const w = want.get(String(u.handle).toLowerCase()) || {}, picture = /^https:\/\//.test(String(u.cover || ''));
    return { cover: w.cover && !picture ? w.cover : u.cover || '', bio: w.bio && !String(u.bio || '').trim() ? w.bio : u.bio || '', name: w.name && u.name !== w.name && String(u.name || '').toLowerCase() === w.name.toLowerCase() ? w.name : u.name || '' }; };
  const differs = u => { const n = next(u); return n.cover !== (u.cover || '') || n.bio !== (u.bio || '') || n.name !== (u.name || ''); };
  const find = run => run(`SELECT u.id, u.version, u.handle, u.name, u.cover, u.bio FROM mench.users u WHERE lower(u.handle) = ANY($1::text[]) ORDER BY u.id`, [[...want.keys()]]);
  if (!(await find(q)).some(differs)) return 0;
  const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
  let made = 0;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(64167)');
    const [who] = by ? await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1) ORDER BY id LIMIT 1`, [by]) : [];
    for (const u of await find(run)) {
      if (!differs(u)) continue;
      const n = next(u);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, who ? Number(who.id) : creator, USER, u.id, u.version, '@' + u.handle + '\n' + line(n.cover) + '\n' + line(n.name) + '\n' + String(n.bio).trim()]);
      made++;
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (made) log(made + ' apps now wear their maker\'s picture, or say what they are');
  return made;
}

// What an app said it was when the ledger was first given it, and what it says now that it is read from: brought up to
// date only where the ledger still reads as it was written then (registry.js, reword). [handle, as it read, as it reads]
const REWORD = [['AIToolApps', 'The tools an AI app reaches through an open protocol, in order: any MCP server first. A connected server brings its tools onto Mench, and an AI app you ask in a post that names it calls them: at once where the server says a tool only reads, and once you approve it for every other.', 'What Mench reaches through an open protocol, in order. Any MCP server: a connected server brings its tools onto Mench, and an AI app you ask in a post that names it calls them, at once where the server says a tool only reads, and once you approve it for every other. And any A2A agent: a connected agent brings its skills onto Mench, and a post you write that names it is sent to it, its answer published under the post.'],
  ['PMSImporter', 'Connect the property management systems you use and bring what they hold onto Mench. Nothing is read from a PMS until you ask for it.', 'Connect the apps you run on, and what they hold is brought onto Mench and kept in sync by itself. For each kind of thing an app holds you choose what Mench may do with it: none, read, or read and write.'],      // connecting is all a member does, and it stays in sync (Shervin, 9 December, 3:35 pm)
  ['GoogleWorkspace', 'Gmail for a company on its own domain, business and enterprise editions. Not connectable yet: a mailbox will connect through the company\'s own Google application and a Google sign-in, and each email will come in as a post its team can read.', 'Gmail for a company on its own domain, business and enterprise editions. A mailbox connects through the company\'s own Google application (a client ID and secret) and a Google sign-in as the mailbox. Each email comes in as a post, a thread at a time, and is read in Messages.'],
  ['PriceLabs', 'Dynamic pricing and revenue management for short-term rentals. Connectors keeps a PriceLabs API key as a private value; its importer is not built yet.', 'Dynamic pricing and revenue management for short-term rentals. Connectors reads the base, minimum and maximum price PriceLabs holds for each listing onto the listing a PMS brought in, and makes no listing of its own. A change of those prices is sent to PriceLabs from here once an administrator has confirmed it.']];

// PayPal connects (apps/6290.js; Shervin, 12 December 2026, 2:26 pm: "including the PayPal connector as well"): it says so where it still reads as the catalogue wrote it
REWORD.push(['PayPal', 'Payments and invoices. Useful for matching payments and refunds to the stays they belong to. Would bring in transactions, invoices and disputes; could send invoices.', 'Payments and invoices. A PayPal business account connects with the Client ID and Secret of a REST application made at developer.paypal.com, live or sandbox. The account itself is brought in, and the connection is what a site takes payments through once that is built; transactions and invoices stay at PayPal.']);
// The apps that could not be connected at all can be asked for since 11 December, so each says what it is useful for and
// what would pass, as the catalogue's apps do (Shervin, 6:04 pm). Reworded only where it still reads as first written.
REWORD.push(
  ['Gmail', 'A personal Gmail account. Not connectable yet: it will connect with a Google sign-in, once Google has reviewed Mench for it.', 'A personal Gmail account. Useful for answering mail from Messages beside every other conversation. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with a Google sign-in, once Google has reviewed Mench for it.'],
  ['Microsoft365', 'Outlook for a company, shared mailboxes included. Not connectable yet: it will connect through an application in the company\'s own Microsoft tenant.', 'Outlook for a company, shared mailboxes included. Useful for a team\'s inbox answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect through an application in the company\'s own Microsoft tenant.'],
  ['OutlookMail', 'A personal Outlook, Hotmail or Live account. Not connectable yet: it will connect with a Microsoft sign-in.', 'A personal Outlook, Hotmail or Live account. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with a Microsoft sign-in.'],
  ['YahooMail', 'A Yahoo mailbox. Not connectable yet: it will connect over IMAP and SMTP with an app password made in the Yahoo account.', 'A Yahoo mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in the Yahoo account.'],
  ['iCloudMail', 'An Apple mailbox. Not connectable yet: it will connect over IMAP and SMTP with an app-specific password made at Apple.', 'An Apple mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app-specific password made at Apple.'],
  ['ZohoMail', 'A Zoho mailbox, on Zoho\'s domain or a company\'s own. Not connectable yet: it will connect over IMAP and SMTP with an app password made in the Zoho account.', 'A Zoho mailbox, on Zoho\'s domain or a company\'s own. Useful for a company mailbox answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in the Zoho account.'],
  ['Fastmail', 'A Fastmail mailbox. Not connectable yet: it will connect over IMAP and SMTP with an app password made in Fastmail.', 'A Fastmail mailbox. Useful for answering its mail from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect over IMAP and SMTP with an app password made in Fastmail.'],
  ['IMAPSMTP', 'Any other mailbox, such as a web host\'s or a company\'s own mail server. Not connectable yet: it will connect with the server names, the address and a password made for applications.', 'Any other mailbox, such as a web host\'s or a company\'s own mail server. Useful for a mailbox no other connector covers, answered from Messages. Would bring in each email as a post, a thread at a time, with the people in it; could send the replies you approve. Its connector is not built yet: it will connect with the server names, the address and a password made for applications.'],
  ['Quickbooks', 'Accounting by Intuit (QuickBooks Online). Not connectable yet: it will connect with a sign-in at Intuit.', 'Accounting by Intuit (QuickBooks Online). Useful for owner statements, and for seeing what each property earns and costs. Would bring in customers, vendors, invoices, bills, payments and the chart of accounts; could send invoices and expenses once an administrator approves them. Its connector is not built yet: it will connect with a sign-in at Intuit.'],
  ['Xero', 'Accounting. Not connectable yet: it will connect with a sign-in at Xero.', 'Accounting. Useful for owner statements, and for seeing what each property earns and costs. Would bring in contacts, invoices, bills, payments and the chart of accounts; could send invoices and expenses once an administrator approves them. Its connector is not built yet: it will connect with a sign-in at Xero.'],
);

module.exports = { GROUPS, AI_MODELS, LISTS, APPS, ASKS, FIELDS, NEW_FIELDS, PERMISSIONS, PERMITS, DESCRIBE, REWORD, REQUESTS, spec, dress };
