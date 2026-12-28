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
     changes   { handle, was, now }: words of an entity's name or description that this change of the code makes untrue, said anew where it still says them;
               { intent, was, now }: the same of an intent the site itself or its owner wrote, such as one of About. `by: ''` where it is what an AI
               is told: written by the site itself until the owner has read it
     his       links the owner has read and said yes to, one by one: written last, in his name whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads, by } (skills.js). Written by the site itself
               until the owner has read it: `by` then names him
     intents     any other intent the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are entities, each on a line of its own; `leads` the intents it leads to; `after` the intent that is to lead to it.
               In the words @@Name is a reference to an entity and ##Name to an intent; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its entity is called that day (terms.js).

   A new type of link is never laid here. The database refuses a link of a type that does not stand under one of the four kinds (@Follows, @Views,
   @Mentions, @Ideas), and only the owner adds one to them, by hand (#KeepTheTypesOfLinkFew). What a link is about is said by what it names.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written, the site's own sentences too (words.js): the owner's, by the handle he was born with. '' for the site itself. */ by: 'Shervin',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [
    // which Stripe account the cards of every company are charged through (apps/5733853.js)
    { handle: 'BillingAccount', name: 'Account {Billing} Charges Through', cover: 'far fa-building-columns', named: 'GenieBilling', under: [['PrivateValues']], bio: 'The {connection} to {Stripe} that every company pays its {invoices} into. Whoever manages the billing chooses it. No other {Stripe} account that is connected is ever charged through.' },
  ],
  /** @type {any[][]} */ links: [
    ['FinancialsTabs', 'Reconciliation', 1],
    // an MCP server that signs in only applications its service knows (apps/5707023.signin.js)
    ['MCPServer', 'ClientID', 3, 'Client ID\nOnly where the server signs in no application but those its service knows: the ID of the one you made there.'],
    ['MCPServer', 'ClientSecret', 4, 'Client Secret\nOf that same application, where its service gave it one.'],
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // only an app with a view stands in a left menu
    { intent: 'ChooseYourMenu', was: 'An app can stand in a menu with', now: 'To be in a menu {an app} needs {a view}, something to open: {a connector}, {a skill} or {a loop} alone has none. {An app} can stand there with' },
    { handle: 'LeftMenu', was: 'its entries and its buttons, in order.', now: 'its entries and its buttons, in order. An entry is {an app} with {a view}, something to open: {a connector}, {a skill} or {a loop} alone is in no menu.' },
    // the privacy policy: what stood at its address since 2025 spoke of no site in particular. Its parts are laid below, under intents
    { intent: 'PrivacyPolicy', was: 'Your privacy is important to us.\nIt is our policy to respect your privacy regarding any information we may collect while operating our website. Accordingly, we have developed this privacy policy in order for you to understand how we collect, use, communicate, disclose and otherwise make use of personal information.\nWe have outlined our privacy policy below:\n- We will collect personal information by lawful and fair means and, where appropriate, with the knowledge or consent of the individual concerned.\n- Before or at the time of collecting personal information, we will identify the purposes for which information is being collected.\n- We will collect and use personal information solely for fulfilling those purposes specified by us and for other ancillary purposes, unless we obtain the consent of the individual concerned or as required by law.\n- Personal data should be relevant to the purposes for which it is to be used, and, to the extent necessary for those purposes, should be accurate, complete, and up-to-date.\n- We will protect personal information by using reasonable security safeguards against loss or theft, as well as unauthorized access, disclosure, copying, use or modification.\n- We will make readily available to customers information about our policies and practices relating to the management of personal information.\n- We will only retain personal information for as long as necessary for the fulfilment of those purposes.\nWe are committed to conducting our business in accordance with these principles in order to ensure that the confidentiality of personal information is protected and maintained. We may change this privacy policy from time to time at our sole discretion.', now: "{Mench} is run by Shervin Enayati, in Vancouver, Canada. Write to support@mench.com about anything on this page. Last changed on December 27, 2026.\nThis covers mench.com, the other {sites} that run on {Mench}, and {Mench for Chrome}, our browser extension.\nIn short:\n- You choose what goes on {Mench} and who can read it.\n- Your passwords are locked with a key that only you have. We can't open them.\n- The extension tells us of a page only when you snap it or save it.\n- We don't sell what you share or use it for ads.\n#PrivacyWhatWeKeep\n#PrivacyOfYourPasswords\n#PrivacyOfSnapAndSave\n#PrivacyWhoElseSeesIt\n#PrivacyOfExtensionData\n#PrivacyKeepingItSafe\n#PrivacyYourChoices\nWe say so on {Mench} before a change that matters takes effect." },
    // signing in at an MCP server that asks for it (apps/5707023.signin.js)
    { handle: 'MCPServer', was: 'with a token where it asks for one, once for each server.', now: 'with a token where it asks for one, or by signing in where it asks for that, once for each server.' },
    { intent: 'UseTheToolsOfAnotherService', was: 'Connect any server that speaks the Model Context Protocol, by its address and a token.', now: 'Connect any server that speaks the Model Context Protocol, by its address. Where it asks who you are, you are taken there to sign in, or you give it a token.' },
    // who can read what is limited to its writer: they, and whoever administers the site
    { handle: 'NewNoteJustMe', was: 'Only you can read it', now: 'Only you and {administrators} can read it' },
    { handle: 'MyData', was: 'is written as {intents} only you can open,', now: 'is written as {intents} only you and {administrators} can open,' },
    { intent: 'ChooseYourReaders', was: 'everyone, only you, or {spaces} of yours', now: 'everyone, only you and {administrators}, or {spaces} of yours' },
    { intent: 'WriteAnIntentInOneWindow', was: 'everyone, only you, or {spaces} of yours', now: 'everyone, only you and {administrators}, or {spaces} of yours' },
    { intent: 'BringYourHistoryFromOtherAI', was: 'Each becomes {an intent} only you can read.', now: 'Each becomes {an intent} only you and {administrators} can read.' },
    { intent: 'TurnFilesIntoContext', was: 'Choose who reads it: only you, {a space}, or everyone.', now: 'Choose who it is for: you, {a space}, or everyone.' },
    { intent: 'TakeWhatMattersOutOfAText', was: 'are kept as {a document} only you can read, once each', now: 'are kept as {a document} that is limited to you, once each' },
    { intent: 'LetAnAIModelActForYou', was: 'What it read there is kept for you alone, so', now: 'What it read there is kept and limited to you, so' },
    { intent: 'SeeWhatAnAIModelIsTold', was: 'What it read is kept for you alone, and', now: 'What it read is kept and limited to you, and' },
    // the spaces of a connection are chosen on its row, which moved to Apps
    { handle: 'Workspaces', was: 'Make a new one, ask to join one, and choose the {spaces} each of your {connections} belongs to, when you connect it or here.', now: 'Make a new one, or ask to join one. The {spaces} {a connection} belongs to are chosen when you connect it, and changed on its row in {Apps}.' },
    // a message on WhatsApp that came as the site was updated (apps/3541686.messaging.js, missed)
    { handle: 'MessagesEveryAllSources', was: 'All {conversations}', now: 'Everyone' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: [
    { key: 'PinOnlyAppsWithAView', by: '', after: 'MakeEveryScreenBehaveTheSame', refs: ['Skill', 'MENCH', 'LeftMenu', 'apps'],
      title: 'Pin only {apps} with {a view} to {a left menu}, so every entry of it opens something',
      words: 'Whenever {an app} can come into {a left menu}, in whatever way.\n\n{An app} has one function or several: {a connector}, {a view}, {a skill}, {a loop}. {A view} is something to open, so only {an app} that has one stands in {a left menu}, {a member}\'s or {a site}\'s. One without is not offered there, cannot be pinned, and is not shown where a menu still holds it. {An app} that opens on {an intent} or {an entity} stands there with that one.\nShervin, 27 December 2026: "only {apps} with the view function are allowed to be pinned to the {left menu}"' },
    // the parts of the privacy policy, in the order it leads to them
    { key: 'PrivacyWhatWeKeep', title: 'What we keep', words: "- Your account: your name, handle, picture, and email address or phone number. We use them to sign you in and to send the messages you ask for.\n- What you publish: your {intents}, {entities} and files, the {links} between them, and when each was made.\n- What you do on {Mench}: the {entities} and {intents} you open while signed in, and what you like, save and follow. Whom you follow is public. The writer of {an intent} sees who opened, liked or saved it. People who follow you may see that you liked or saved {an intent}, as the reason it is shown to them.\n- What a service you connect brings in: for a booking system, its {listings}, {reservations}, {guests} and messages. Whoever connected it decides who sees them.\n- Keys to services you connect: shown to nobody.\nAll of this is on {a ledger} that only adds. You can change or remove what you published, and it stops showing. What it said stays in the {ledger}'s history, where our {administrators} can read it, until you have yourself erased.\nWe use cookies only to keep you signed in." },
    { key: 'PrivacyOfYourPasswords', title: '{Mench for Chrome}: your passwords', words: "- It looks for sign-in forms on the pages you open. It does this in your browser and doesn't tell us which pages they are.\n- What you type stays in your browser until you press Save.\n- Passwords are locked in your browser before they reach us. We can't open them, and we can't get them back if you lose your computers and your recovery code.\n- One you share with {a space} is locked for the people who were let in. We can't open it either.\n- When you look for leaked passwords, five characters of a scrambled form of each go to Have I Been Pwned. Nobody can tell the password from them.\n- When {an AI model} you connected asks to sign in for you, its question passes through {Mench} to your browser: its name, the site and its reason. We don't keep the question." },
    { key: 'PrivacyOfSnapAndSave', title: '{Mench for Chrome}: Snap and Save', words: "- It reads a page when you open its panel beside it, and the pages you go on to in that tab while the panel is open.\n- To show what {Mench} knows, it sends the page's address, the names on it and the ideas you pick. If only you can open the page, it sends the ideas alone.\n- To see whether everyone can open a page, your browser asks for it once more without saying who you are.\n- When you press Put on {Mench}, it sends the ideas and names you ticked, with the page's title and address. The whole text of the page is not sent.\n- When you ask your own {AI model} to find the ideas, the page's text goes through {Mench} to the maker of that {model}, on your account with them.\n- It reads a whole website only when you ask for that. What it read waits in your browser until you put it on {Mench} or leave it out.\n- Save sends the words you selected, so that {Mench} can write the {intent} you then read. Nothing is published until you publish it." },
    { key: 'PrivacyWhoElseSeesIt', title: 'Who else sees it', words: '- Everyone, for what you publish to everyone. The people or the {space} you choose, for the rest.\n- Of a limited {intent}, anyone can see that it is there and whom it names. What it says is kept to its readers.\n- The companies that run {Mench} for us: {Render} for servers and the database, {Amazon Web Services} for email, files and nightly copies, and {Twilio} for text messages and calls.\n- {Stripe} or {PayPal}, when you pay or are paid through {Mench}. We never see a whole card number.\n- The makers of the {AI models} and other services you connect, when you use them.\n- {Google}, {Font Awesome} and {GIPHY}, which your browser asks for fonts, icons and GIFs.\n- Authorities, when the law requires it.' },
    { key: 'PrivacyOfExtensionData', title: "What the extension's data is used for", words: "{Mench for Chrome} follows the {Chrome} Web Store User Data Policy, including its Limited Use requirements. What it collects is used only for the features on this page. It isn't sold, used for ads or used to decide on credit. No person reads it unless you agree, it is needed to keep {Mench} safe, or the law requires it." },
    { key: 'PrivacyKeepingItSafe', title: 'Keeping it safe', words: 'Everything travels over https. Passwords are locked with AES-256. {Administrators} look at limited {intents} only to keep {Mench} safe, to fix a problem you reported, or when the law requires it.' },
    { key: 'PrivacyYourChoices', title: 'Your choices', words: '- See what {Mench} holds about you on your {profile}, and download all of it in {My Data}.\n- Change or remove what you published.\n- Disconnect a browser on the page of {Mench for Chrome}.\n- Have yourself erased: open your {profile} on {Mench} and choose Erase in its menu, or write to support@mench.com. Two weeks later we blank your name, your contacts, your passwords, your files and what you wrote, for {a space} too. Whoever runs that {space} is told the day you ask. Until your day comes you can change your mind. If you write to us, it is done within 30 days.\nWhen somebody is erased, this stays:\n- What was signed or paid.\n- What others wrote, and that something once stood where theirs was.\n- The locked nightly copies, which still hold the rest for 90 days and are then deleted.' },
  ]
};
