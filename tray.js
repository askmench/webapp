// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names an entity, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     entities   { handle, name, cover, bio, under: [[the handle of the entity it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the entity its name comes from, by the handle that one was born with (New Entity: 'users'), so that whoever renames
               the one is shown the other
     links     [the entity it stands under, the entity, its place, what the link says]: two entities the ledger holds already
               What a link says may begin with an entity: '@@Handle', by the handle it was born with. A fifth, '': the site itself writes it, and not whom `by` names
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it. `to`: the handle or the hashtag it goes by from then on
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by an entity it names (listed.js;
   linktypes.test.js). A field whose value is private stands under @PrivateValues, and under @SaysOfTwo where its number is a second entity.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone. One with a view is offered to every left menu by that; under a kind of @AppKinds it is found there where the window lists them. */
const ID = require('./ids');
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's. '' for the site itself, or the handle somebody was born with. */ by: require('./born').OWNER,
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // what a link says by naming an entity (named.js), and the test case that each of them is there (apps/3904955.js)
    { handle: 'TestWhatLinksSay', name: 'What Links Say', cover: 'far fa-quote-left', under: [['TestChain', 13]], bio: 'Every {entity} that {links} say something by is on {Mench}.' },
    { handle: 'WhatLinksSay', name: 'What Links Say', cover: 'far fa-quote-left', under: [['MENCHPlatform', 48], ['ContextEnds', 31, '1']], bio: 'What a link says by naming {an entity}, in place of a word typed in the code: who asked and whose key paid, where {Genie} stands with {a guest}, what a document was read from. Rename one, and every link that says it says it in the new words. Naming one brings no context to {an AI model}.' },
    { handle: 'AskedWithOwnKey', name: 'Asked, with Their Own Key', cover: 'far fa-key', under: [['WhatLinksSay', 1]], bio: 'Stands beside whoever asked for an answer that a key of their own paid for.' },
    { handle: 'AskedWithSharedKey', name: 'Asked, with a Shared Key', cover: 'far fa-users', under: [['WhatLinksSay', 2]], bio: "Stands beside whoever asked for an answer that somebody else's key paid for, one shared with {a space}." },
    { handle: 'PaidWithSharedKey', name: 'Paid, with a Key They Share', cover: 'far fa-hand-holding-dollar', under: [['WhatLinksSay', 3]], bio: 'Stands beside the {member} whose shared key paid for an answer somebody else asked for.' },
    { handle: 'BilledForAnswer', name: 'Billed for This Answer', cover: 'far fa-receipt', under: [['WhatLinksSay', 4]], bio: 'Stands beside who an answer is for, such as {a space} or {a listing}. {AI Usage} splits what answers cost by it.' },
    { handle: 'AnsweredAsAgent', name: 'Answered as This Agent', cover: 'far fa-user-astronaut', under: [['WhatLinksSay', 5]], bio: 'Stands beside the {agent} an answer was written as, so that a reply to it is answered as the same one.' },
    { handle: 'AnswerAskedAgainByItsLoop', name: 'Asked Again at Its Next Run', cover: 'far fa-arrows-rotate', under: [['WhatLinksSay', 6]], bio: 'What became of an answer {a loop} waited for when the server was updated: it is asked again as that {loop} asks it.' },
    { handle: 'AnswerOfATrial', name: 'Answered in a Trial', cover: 'far fa-vial', under: [['WhatLinksSay', 7]], bio: '{An AI model} was tried in {AI Settings} and answered. What that took stands beside it.' },
    { handle: 'AnswerOnASharedKey', name: 'Paid Without an Answer', cover: 'far fa-hand-holding-dollar', under: [['WhatLinksSay', 8]], bio: 'An answer somebody else asked for did not come, and the shared key of this {member} paid for what it took.' },
    { handle: 'ReadThroughAConnection', name: 'Read for an Answer', cover: 'far fa-plug', under: [['WhatLinksSay', 9]], bio: 'Stands beside {an intent} that holds what {an AI model} read through {a connection}, with the action it read it by.' },
    { handle: 'LookedUpByAnAIModel', name: 'Looked Up for an Answer', cover: 'far fa-magnifying-glass', under: [['WhatLinksSay', 10]], bio: 'A web page that only {an AI model} looked up. It is open to everybody once a {member} brings it on, or an open {intent} references it.' },
    { handle: 'GenieWaitsForAPerson', name: 'Waits for a Person', cover: 'far fa-hourglass-half', under: [['WhatLinksSay', 11]], bio: '{Genie} read a message of {a guest} and waits for somebody to say what is answered.' },
    { handle: 'GenieAnswerSent', name: 'Sent by a Person', cover: 'far fa-paper-plane', under: [['WhatLinksSay', 12]], bio: 'What {Genie} wrote for {a guest} was read by a person and sent.' },
    { handle: 'GenieAnsweredItself', name: 'Sent by {Genie}', cover: 'far fa-robot', under: [['WhatLinksSay', 13]], bio: '{Genie} was sure enough, and answered {a guest} by itself.' },
    { handle: 'GenieAnswerSetAside', name: 'Set Aside', cover: 'far fa-box-archive', under: [['WhatLinksSay', 14]], bio: 'A person looked at what {Genie} read of a message, and nothing of it was sent.' },
    { handle: 'GenieChatTurn', name: 'A Turn of a Chat', cover: 'far fa-comments', under: [['WhatLinksSay', 15]], bio: 'What {Genie} was asked in the chat where a {member} tries it, with the number of that chat.' },
    { handle: 'GenieGuestConversation', name: 'A Conversation with a Guest', cover: 'far fa-comment', under: [['WhatLinksSay', 16]], bio: 'What {Genie} read in {a conversation} with {a guest}, with the number of the {intent} that {conversation} is.' },
    { handle: 'ImportedConversation', name: 'An Imported Conversation', cover: 'far fa-message', under: [['WhatLinksSay', 17]], bio: '{An intent} that holds {a conversation} brought in from another AI service, with a mark by which it is found again and when it began.' },
    { handle: 'ImportedDocument', name: 'An Imported Document', cover: 'far fa-file-lines', under: [['WhatLinksSay', 18]], bio: '{An intent} that holds a document brought in from another AI service, with a mark by which it is found again.' },
    { handle: 'ImportedMemory', name: 'What Another AI Remembered', cover: 'far fa-brain', under: [['WhatLinksSay', 19]], bio: '{An intent} that holds what another AI service remembered of its {member}, with a mark by which it is found again.' },
    { handle: 'ImportedInstruction', name: 'What Another AI Was Told to Do', cover: 'far fa-list-check', under: [['WhatLinksSay', 20]], bio: '{An intent} that holds how a {member} told another AI service to answer, with a mark by which it is found again.' },
    { handle: 'KnowledgeFile', name: 'From a File', cover: 'far fa-file', under: [['WhatLinksSay', 21]], bio: 'A document read from a file, with a mark of its words, so that the same words are not added twice, and the name of the file.' },
    { handle: 'KnowledgePage', name: 'From a Web Page', cover: 'far fa-globe', under: [['WhatLinksSay', 22]], bio: 'A document read from a web page, with a mark of its words, so that a page read again is known to have changed or not, and its address.' },
    { handle: 'KnowledgeFolder', name: 'From a Repository or a Folder', cover: 'far fa-folder-tree', under: [['WhatLinksSay', 23]], bio: '{An intent} that leads to every document of {a repository} or of a folder, with a mark of all of them, and what it is called.' },
    { handle: 'KnowledgeDocument', name: 'A Document of a Repository or a Folder', cover: 'far fa-file-code', under: [['WhatLinksSay', 24]], bio: 'One document of {a repository} or of a folder, with a mark of how it stands there, and its path.' },
    { handle: 'DistilledSource', name: 'What Was Read', cover: 'far fa-book-open', under: [['WhatLinksSay', 25]], bio: '{An intent} that keeps the pasted words or the web page that were distilled, with a mark of its words.' },
    { handle: 'DistilledPiece', name: 'A Piece That Was Kept', cover: 'far fa-puzzle-piece', under: [['WhatLinksSay', 26]], bio: '{An intent} kept from what a model made of a text, with the number of that and which of its pieces it is.' },
    { handle: 'DistilledName', name: 'Chosen for a Name', cover: 'far fa-user-tag', under: [['WhatLinksSay', 27]], bio: 'The {entity} a {member} chose for a name that stands in what a model made of a text, with which of its names it is.' },
    // the apps with a server of their own, and the loop that asks how each lets somebody in (apps/5707023.servers.js)
    { handle: 'AppServers', name: '{Apps} with a Server of Their Own', cover: 'far fa-server', under: [['PMSImporter', 44]], bio: 'The {apps} that have {an MCP server} of their own, so that {a member} connects one by signing in there, and {an AI model} they ask works in it. Each link says the address, which is where the sign-in goes: only one written by the {site} itself, or by whoever made this {Mench}, counts. Before it stands how somebody gets in, as that server said when it was asked last.' },
    { handle: 'JobAppServers', name: 'Ask the Servers of {Apps}', cover: 'far fa-server', under: [['BackgroundJobs', 24]], bio: 'The work of the {loop} #AskEachAppHowItLetsYouIn.' },
    { handle: 'AppSignsAnybodyIn', name: 'Signs in Any {Member}', cover: 'far fa-right-to-bracket', under: [['WhatLinksSay', 41]], bio: 'The server of {an app} asks whoever comes to sign in, and takes {Mench} as the application that asks. Nothing is typed here.' },
    { handle: 'AppAsksForNothing', name: 'Asks for Nothing', cover: 'far fa-door-open', under: [['WhatLinksSay', 42]], bio: 'The server of {an app} answers everybody: it is connected without signing in.' },
    { handle: 'AppWantsAnApplication', name: 'Wants an Application Made There', cover: 'far fa-id-card', under: [['WhatLinksSay', 43]], bio: 'The server of {an app} signs in only applications it knows: the {member} makes one there first, and types its client ID here.' },
    { handle: 'AppTakesAToken', name: 'Takes a Token', cover: 'far fa-key', under: [['WhatLinksSay', 44]], bio: 'The server of {an app} offers no sign-in: it takes a token or a key made there.' },
    { handle: 'AppDidNotAnswer', name: 'Did Not Answer', cover: 'far fa-plug-circle-xmark', under: [['WhatLinksSay', 45]], bio: 'Nobody answered at the address of the server of {an app}. It is asked again every day.' },
  ],
  /** @type {any[][]} */ links: [
    // the apps that have a server of their own for AI models (apps/5707023.servers.js), as they answered on 28 December: [the app, how somebody gets in, its address]. The site writes them itself; 0: that one is still to be asked
    ...[
      ['AgentMail', 1, 'mcp.agentmail.to/mcp'], ['AirOps', 1, 'app.airops.com/mcp'], ['AlphaXiv', 1, 'api.alphaxiv.org/mcp/v1'], ['Amplitude', 1, 'mcp.amplitude.com/mcp'], ['Apaleo', 1, 'mcp.apaleo.com/mcp'],
      ['Atlassian', 1, 'mcp.atlassian.com/v1/mcp'], ['AttioCRM', 1, 'mcp.attio.com/mcp'], ['Base44Apps', 1, 'app.base44.com/mcp'], ['BrazeMessaging', 1, 'mcp.braze.com/mcp'], ['BufferSocial', 1, 'mcp.buffer.com/mcp'],
      ['Canva', 1, 'mcp.canva.com/mcp'], ['CartaEquity', 1, 'mcp.app.carta.com/mcp'], ['CDataConnectAI', 1, 'mcp.cloud.cdata.com/mcp'], ['ClayApp', 1, 'api.clay.com/v3/mcp'], ['ClickHouse', 1, 'mcp.clickhouse.cloud/mcp'],
      ['ClickUp', 1, 'mcp.clickup.com/mcp'], ['Cloudflare', 1, 'bindings.mcp.cloudflare.com/mcp'], ['CloudinaryMedia', 1, 'asset-management.mcp.cloudinary.com/mcp'], ['CommonRoom', 1, 'mcp.commonroom.io/mcp'],
      ['ContentfulCMS', 1, 'mcp.contentful.com/mcp'], ['Context7', 1, 'mcp.context7.com/mcp'], ['CraftDocs', 1, 'mcp.craft.do/my/mcp'], ['CrossbeamPartners', 1, 'mcp.crossbeam.com/mcp'], ['Crustdata', 1, 'mcp.crustdata.com/mcp'],
      ['CustomerIo', 1, 'mcp.customer.io/mcp'], ['Datadog', 1, 'mcp.datadoghq.com/v1/mcp'], ['DovetailResearch', 1, 'dovetail.com/api/mcp'], ['DrataCompliance', 1, 'mcp.drata.com/mcp'], ['Dropbox', 1, 'mcp.dropbox.com/mcp'],
      ['EgnyteFiles', 1, 'mcp-server.egnyte.com/mcp'], ['Exa', 1, 'mcp.exa.ai/mcp'], ['ExpensifyExpenses', 1, 'www.expensify.com/mcp'], ['Fastmail', 1, 'api.fastmail.com/mcp'], ['Fathom', 1, 'api.fathom.ai/mcp'],
      ['Figma', 1, 'mcp.figma.com/mcp'], ['Firecrawl', 1, 'mcp.firecrawl.dev/v2/mcp-oauth'], ['Fireflies', 1, 'api.fireflies.ai/mcp'], ['FullstoryAnalytics', 1, 'api.fullstory.com/mcp/fullstory'],
      ['GrafanaCloud', 1, 'mcp.grafana.com/mcp'], ['Granola', 1, 'mcp.granola.ai/mcp'], ['GuruKnowledge', 1, 'mcp.api.getguru.com/mcp'], ['HarvestTime', 1, 'mcp.harvestapp.com/mcp'], ['HexTech', 1, 'app.hex.tech/mcp'],
      ['HeyGen', 1, 'mcp.heygen.com/mcp/v1'], ['HoneycombObservability', 1, 'mcp.honeycomb.io/mcp'], ['Hospitable', 1, 'mcp.hospitable.com/mcp'], ['HuggingFace', 1, 'huggingface.co/mcp'], ['IncidentIo', 1, 'mcp.incident.io/mcp'],
      ['Intercom', 1, 'mcp.intercom.com/mcp'], ['IroncladContracts', 1, 'mcp.na1.ironcladapp.com/mcp'], ['JamDev', 1, 'mcp.jam.dev/mcp'], ['Jotform', 1, 'mcp.jotform.com'], ['Klaviyo', 1, 'mcp.klaviyo.com/mcp'],
      ['KrispAI', 1, 'mcp.krisp.ai/mcp'], ['Lemlist', 1, 'app.lemlist.com/mcp'], ['Linear', 1, 'mcp.linear.app/mcp'], ['Lovable', 1, 'mcp.lovable.dev/mcp'], ['Lucid', 1, 'mcp.lucid.app/mcp'],
      ['MailerLite', 1, 'mcp.mailerlite.com/mcp'], ['MakeAutomation', 1, 'mcp.make.com'], ['MercuryBank', 1, 'mcp.mercury.com/mcp'], ['MermaidChart', 1, 'mcp.mermaidchart.com/mcp'], ['MetaviewHiring', 1, 'mcp.metaview.ai/mcp'],
      ['Metricool', 1, 'ai.metricool.com/mcp'], ['Mews', 1, 'mcp.mews.com/mcp'], ['MintlifyDocs', 1, 'mcp.mintlify.com/mcp'], ['Minut', 1, 'mcp.minut.com/mcp'], ['Miro', 1, 'mcp.miro.com'],
      ['MixpanelAnalytics', 1, 'mcp.mixpanel.com/mcp'], ['Mobbin', 1, 'api.mobbin.com/mcp'], ['Netlify', 1, 'netlify-mcp.netlify.app/mcp'], ['Notion', 1, 'mcp.notion.com/mcp'], ['OpenAlex', 1, 'mcp.openalex.org/mcp'],
      ['OpusClip', 1, 'mcp.opus.pro/mcp'], ['OutreachSales', 1, 'api.outreach.io/mcp'], ['PagerDuty', 1, 'mcp.pagerduty.com/mcp'], ['PandaDoc', 1, 'mcp.pandadoc.com/mcp'], ['ParallelSearch', 1, 'search-mcp.parallel.ai/mcp'],
      ['PeecAI', 1, 'api.peec.ai/mcp'], ['Postman', 1, 'mcp.postman.com/mcp'], ['Productboard', 1, 'mcp.productboard.com/mcp'], ['Quo', 1, 'mcp.quo.com/mcp'], ['RingCentral', 1, 'mcp.labs.ringcentral.com/ringex/v1.1.0/team-chat'],
      ['RiversideStudio', 1, 'mcp.riverside.com/mcp'], ['RocketReach', 1, 'mcp.rocketreach.co/mcp'], ['Salesforce', 1, 'api.salesforce.com/platform/mcp/v1/platform/headless-360'], ['SanityCMS', 1, 'mcp.sanity.io'],
      ['SciteResearch', 1, 'api.scite.ai/mcp'], ['Seam', 1, 'mcp.seam.co/mcp'], ['Semrush', 1, 'mcp.semrush.com/v1/mcp'], ['Sentry', 1, 'mcp.sentry.dev/mcp'], ['SimilarwebTraffic', 1, 'mcp.similarweb.com/mcp'],
      ['SPGlobal', 1, 'kfinance.kensho.com/integrations/mcp'], ['SquareUp', 1, 'mcp.squareup.com/mcp'], ['SuperhumanMail', 1, 'mcp.mail.superhuman.com/mcp'], ['Supermetrics', 1, 'mcp.supermetrics.com/mcp'],
      ['SurveyMonkey', 1, 'mcp.surveymonkey.com/mcp'], ['TactiqMeetings', 1, 'mcp.tactiq.io/mcp'], ['TallyForms', 1, 'api.tally.so/mcp'], ['TavilySearch', 1, 'mcp.tavily.com/mcp'], ['TlDv', 1, 'mcp.tldv.io/mcp'],
      ['TomTomMaps', 1, 'mcp.tomtom.com/maps'], ['Trello', 1, 'mcp.trello.com/v1'], ['TypefullySocial', 1, 'mcp.typefully.com/mcp'], ['UpworkFreelancers', 1, 'mcp.upwork.com/mcp'], ['Vercel', 1, 'mcp.vercel.com'],
      ['Webflow', 1, 'mcp.webflow.com/mcp'], ['Wheelhouse', 1, 'mcp.usewheelhouse.com/mcp'], ['WileyScholarGateway', 1, 'connector.scholargateway.ai/mcp'], ['Windsorai', 1, 'mcp.windsor.ai'], ['Wix', 1, 'mcp.wix.com/mcp'],
      ['Wordpress', 1, 'public-api.wordpress.com/wpcom/v2/mcp/v1'], ['WorkableHiring', 1, 'mcp.workable.com/mcp'], ['Zapier', 1, 'mcp.zapier.com/api/v1/connect'], ['Asana', 3, 'mcp.asana.com/v2/mcp'], ['BoxFiles', 3, 'mcp.box.com'],
      ['Docusign', 3, 'mcp.docusign.com/mcp'], ['Gmail', 3, 'gmailmcp.googleapis.com/mcp/v1'], ['GoogleBigQuery', 3, 'bigquery.googleapis.com/mcp'], ['GoogleComputeEngine', 3, 'compute.googleapis.com/mcp'],
      ['Hubspot', 3, 'mcp.hubspot.com'], ['Slack', 3, 'mcp.slack.com/mcp'], ['WebexMeetings', 3, 'mcp.webexapis.com/mcp'], ['WrikeProjects', 3, 'mcp.wrike.com/app/mcp/sse'], ['ZillowHomes', 3, 'mcp.zillow.com/mcp'],
      ['AccuWeather', 0, 'mcp.accuweather.com/mcp'], ['Adspirer', 0, 'mcp.adspirer.com/mcp'], ['AffinityCRM', 0, 'mcp.affinity.co/mcp'], ['Ahrefs', 0, 'api.ahrefs.com/mcp/mcp'], ['AirDNA', 0, 'mcp.airdna.co/mcp'],
      ['Airtable', 0, 'mcp.airtable.com/mcp'], ['AllTrailsHikes', 0, 'mcp.alltrails.com/mcp'], ['ApifyScraping', 0, 'mcp.apify.com'], ['Apolloio', 0, 'mcp.apollo.io/mcp'], ['AshbyHiring', 0, 'mcp.ashbyhq.com/mcp'],
      ['Bamboohr', 0, 'mcp.bamboohr.com/mcp'], ['Beehiiv', 0, 'mcp.beehiiv.com/mcp'], ['BeyondPricing', 0, 'mcp.beyondpricing.com/mcp'], ['BirdMessaging', 0, 'mcp.bird.com/mcp'], ['BitlyLinks', 0, 'mcp.bitly.com/mcp'],
      ['BrevoEmail', 0, 'mcp.brevo.com/v1/brevo/mcp'], ['BrexCard', 0, 'api.brex.com/mcp'], ['Calendly', 0, 'mcp.calendly.com'], ['CircleCI', 0, 'mcp.circleci.com/mcp'], ['CloseCRM', 0, 'mcp.close.com/mcp'],
      ['Cloudbeds', 0, 'mcp.cloudbeds.com/mcp'], ['Connecteam', 0, 'mcp.connecteam.com/mcp'], ['Consensus', 0, 'mcp.consensus.app/mcp'], ['CouplerIo', 0, 'mcp.coupler.io/mcp'], ['CrunchbaseData', 0, 'mcp.crunchbase.com'],
      ['CventEvents', 0, 'mcp.cvent.com/mcp'], ['DeepLTranslate', 0, 'mcp.deepl.com/mcp'], ['Deputy', 0, 'mcp.deputy.com/mcp'], ['EvernoteNotes', 0, 'mcp.evernote.com/mcp'], ['Excalidraw', 0, 'mcp.excalidraw.com/mcp'],
      ['ExpoDev', 0, 'mcp.expo.dev/mcp'], ['FellowMeetings', 0, 'fellow.app/mcp'], ['FiverrFreelancers', 0, 'mcp.fiverr.com/mcp'], ['FrontApp', 0, 'mcp.frontapp.com/mcp'], ['FrontifyBrand', 0, 'mcp.frontify.com/mcp'],
      ['G2Reviews', 0, 'mcp.g2.com/mcp'], ['Gamma', 0, 'mcp.gamma.app/mcp'], ['GoDaddyDomains', 0, 'api.godaddy.com/v1/domains/mcp'], ['GongCalls', 0, 'mcp.gong.io/mcp'], ['GrainMeetings', 0, 'api.grain.com/_/mcp'],
      ['GreenhouseHiring', 0, 'mcp.greenhouse.io/mcp'], ['Hostaway', 0, 'mcp.hostaway.com/mcp'], ['HostingerHosting', 0, 'mcp.hostinger.com'], ['IFTTTApplets', 0, 'ifttt.com/mcp'], ['InstacartGroceries', 0, 'mcp.instacart.com/mcp'],
      ['Kiwicom', 0, 'mcp.kiwi.com'], ['LastminuteCom', 0, 'mcp.lastminute.com/mcp'], ['Lodgify', 0, 'mcp.lodgify.com/mcp'], ['MicrosoftLearn', 0, 'learn.microsoft.com/api/mcp'], ['mondaycom', 0, 'mcp.monday.com/mcp'],
      ['MongoDBAtlas', 0, 'mcp.mongodb.com/mcp'], ['NavanTravel', 0, 'mcp.navan.com/mcp'], ['NeonDatabase', 0, 'mcp.neon.tech/mcp'], ['NewRelic', 0, 'mcp.newrelic.com/mcp'], ['NimbleWeb', 0, 'mcp.webit.live/mcp'],
      ['OmniAnalytics', 0, 'callbacks.omniapp.co/callback/mcp'], ['OpenTable', 0, 'mcp.opentable.com/mcp'], ['OtterAi', 0, 'mcp.otter.ai/mcp'], ['PendoProduct', 0, 'app.pendo.io/mcp/v0/shttp'],
      ['PipedriveCRM', 0, 'mcp.pipedrive.com/mcp'], ['PitchBook', 0, 'premium.mcp.pitchbook.com/mcp'], ['Plaud', 0, 'mcp.plaud.ai/mcp'], ['PostHog', 0, 'mcp.posthog.com/mcp'], ['ProfoundAI', 0, 'mcp.tryprofound.com/mcp'],
      ['PylonSupport', 0, 'mcp.usepylon.com'], ['RailwayApp', 0, 'mcp.railway.com/mcp'], ['Ramp', 0, 'mcp.ramp.com/mcp'], ['ReadAI', 0, 'api.read.ai/mcp'], ['ReplitCode', 0, 'mcp.replit.com/mcp'],
      ['ResendEmail', 0, 'mcp.resend.com/mcp'], ['SalesloftSales', 0, 'mcp.salesloft.com/mcp'], ['Shopify', 0, 'setup.shopify.com/mcp'], ['Smartsheet', 0, 'mcp.smartsheet.com'], ['Strava', 0, 'mcp.strava.com/mcp'],
      ['Supabase', 0, 'mcp.supabase.com/mcp'], ['Teamtailor', 0, 'mcp.teamtailor.com/mcp'], ['Todoist', 0, 'ai.todoist.net/mcp'], ['TripleWhale', 0, 'mcp.triplewhale.com/mcp'], ['TrivagoHotels', 0, 'mcp.trivago.com/mcp'],
      ['UberRides', 0, 'mcp.uber.com/mcp'], ['UdemyBusiness', 0, 'api.udemy.com/mcp'], ['V0byVercel', 0, 'mcp.v0.dev/mcp'], ['VantaCompliance', 0, 'mcp.vanta.com/mcp'], ['vidIQ', 0, 'mcp.vidiq.com/mcp'],
      ['WhimsicalBoards', 0, 'mcp.whimsical.com/mcp'], ['WolframAlpha', 0, 'agenttools.wolfram.com/mcp'], ['Xero', 0, 'mcp.xero.com/mcp'], ['Zendesk', 0, 'mcp.zendesk.com/mcp'], ['Zoom', 0, 'mcp.zoom.us/mcp/zoom/streamable'],
      ['ZoomInfo', 0, 'mcp.zoominfo.com/mcp']
    ].map(([app, way, at]) => ['AppServers', app, null, ['', '@@AppSignsAnybodyIn ', '', '@@AppWantsAnApplication '][way] + 'https://' + at, '']),
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // the left menu of the site that is called Records now
    { handle: 'LeftMenuofChains', was: 'Left Menu of Chains\nThe left menu of Chains,', now: '{Left Menu} of {Records}\nThe {left menu} of {Records},', to: 'LeftMenuofRecords' },
    // the apps connected by signing in at their own server (apps/5707023.servers.js), and how Guesty is kept in step (apps/3900164.instep.js)
    { intent: 'ConnectWhatYouUse', by: '', was: 'It then stays up to date by itself.', now: 'It then stays up to date by itself. What changes in {Guesty} is here within a minute, and once a day all of it is compared. Where you changed a thing here and somebody changed it there, you are asked which of the two stands.' },
    { intent: 'ConnectWhatYouUse', by: '', was: 'Not everything on them is built yet, and what you need can be asked for.', now: 'Many {apps} are connected by signing in at the {app} itself, with nothing to type here: {an AI model} you ask then works in it. What cannot be connected yet can be asked for.' },
    { intent: 'UseTheToolsOfAnotherService', by: '', was: 'Connect any server that speaks the Model Context Protocol, by its address.', now: 'Many {apps} in {Connectors} have a server of their own for {AI models}: choose one and sign in there. Any other server that speaks the Model Context Protocol is connected by its address.' },
    // what a left menu is, whose it is and what stands in it (leftmenu.js)
    { handle: 'LeftMenu', was: "The menu at the left of every page: its entries and its buttons, in order. An entry is an app with a view, something to open: a connector, a skill or a loop alone is in no menu. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member's own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, the second one, for every member who may open its app); fold, the control that folds the menu; foot, listed at its foot.",
      now: "The {left menu} of everyone whose {site} or {space} has none of its own. What stands under it, in order, is the menu: its {apps}, then its {widgets}. {An app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu. {Members} pin {apps}, {intents} and {entities} over the one they have, and sort them all." },
    { handle: 'SiteLeftMenus', was: "The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is an entity named after its site: the apps placed under it, in the order of their numbers, are the order of that site's menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own. An intent or an entity placed under one stands in that menu with the app that opens it.",
      now: 'The {left menus} of {sites}, one for each {site} that has its own. Each is {an entity} named after its {site}: what stands under it, in the order of its numbers, is the menu of everyone there with none closer to them, its {apps}, {intents} and {entities}, then its {widgets}.' },
    { handle: 'PersonalLeftMenus', was: "The left menus members made for themselves, one for each site they shaped it on. Each is an entity named after its member and its site; the apps placed under it, in the order of their numbers, are that member's left menu there. An intent or an entity placed under one stands in that menu with the app that opens it. Open the cog at the foot of the open menu to make yours.",
      now: 'What {members} pinned and sorted in their {left menus}, one for each {site} they did it on. Each is {an entity} named after its {member} and its {site}, and holds what they changed of the menu they have there: the {apps}, {intents} and {entities} they pinned, and where they put things. Pin from the three dots of {an intent} or {an entity}, and sort with the cog at the foot of the menu.' },
    { handle: 'DefaultLeftMenu', was: "The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site's follows and blocks on the ledger.",
      now: 'The {left menu} of everyone who opens this {site}: its {apps}, {intents} and {entities}, in order, and its {widgets}. {Members} pin and sort over it.' },
    { handle: 'LeftMenuEditor', was: 'The window that edits a left menu, opened from the cog at the foot of the open menu: the apps, entities and intents in it, in one order, and the widgets under them.',
      now: 'The window that changes {a left menu}, opened by any {member} from the cog at the foot of the menu: the {apps}, {intents} and {entities} in it, in one order, and for who may choose them the {widgets} under them.' },
    { handle: 'LeftMenuWidgets', was: 'One whose link here says "on" is shown until a member turns it off; any other is shown once a member turns it on, for themselves, on that site.', now: 'One placed under {a left menu} is on in that menu. Under {Left Menu} itself it is on for everyone whose {site} or {space} says nothing else.' },
    { handle: 'MayChangeMenus', was: 'Customize the Left Menu\nPut apps, entities, intents and widgets in an order of their own in their left menu.', now: 'Change Any {Left Menu}\nThe {left menu} everyone has on {a site}, that of {a space}, and all of their own, with the {widgets} under each. Every {member} pins and sorts in their own without it.' },
    { handle: 'FoldMenu', was: 'The choice is kept in the browser.', now: 'The choice goes with you to every device.' },
    { intent: 'ChooseYourMenu', was: "A site's menu shows the apps the site follows. Members who were given it, as Superpowers says, put apps, people, intents and widgets in an order of their own, with the cog at the foot of the menu. While theirs differs from the site's, the window it opens has Reset to default. To be in a menu",
      now: "What you open often belongs in your {left menu}. Press the three dots beside any {intent} or any {entity}, {an app} among them, and pin it there. Then put it in its place among your {apps}: carry it up or down with the mouse, or press the cog at the foot of the menu, on a phone too. What the {site} puts in its menu later still reaches you. While yours differs from the {site}'s, the window of the cog has Reset to default. To be in a menu" },
    { intent: 'IncludeByFollowingAndLeaveOutByBlocking', was: "It is said on the ledger by these two links and in no other way, for a site's left menu first and for everything after it.", now: 'It is said on {Mench} by these two links and in no other way. What {a left menu} holds is what is placed under it, and nothing else adds to it or takes from it.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    // the loop of the apps with a server of their own
    { key: 'AskEachAppHowItLetsYouIn', by: '', after: 'WatchWhatMenchDoesByItself', title: 'Ask each {app} with a server of its own how it lets you in', words: 'Many {apps} have {an MCP server} of their own, and @@AppServers says where each is. Whether it signs in any {member}, wants an application made there first, takes a token or asks for nothing is asked of that server itself: of a new one at once, of the others once a week, and of one that did not answer once a day. Nothing is registered there to find out, and nobody is signed in.\n\n@@Loops 900\n@@JobAppServers' },
  ]
};
