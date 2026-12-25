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
    // The key actions (rights.js): what only some members may do. Whoever stands under one may do it, and an app under a superpower that stands there opens for them
    { handle: 'KeyActions', name: 'Key Actions', cover: 'far fa-bolt', under: [[10957, 3]],
      bio: 'What only some {members} may do. Each is {an entity} of its own: {an administrator} places {a member} under it, and they may do it from then on. Whoever holds {Ideation} may do them all. Following one by yourself gives nothing.' },
    { handle: 'MayOpenLimitedIntents', name: 'Open Limited {Intents}', cover: 'far fa-lock-open', under: [['KeyActions', 1]], bio: 'Read any {intent} on the {site}, whoever it is limited to.' },
    { handle: 'MayLogInAs', name: 'Log In as Someone Else', cover: 'far fa-user-secret', under: [['KeyActions', 2]], bio: 'Sign in as another {member}, to see the {site} as they do and to act for them. Never as {an administrator}, nor as somebody who was given a key action.' },
    { handle: 'MayReadHistory', name: 'Read the History', cover: 'far fa-clock-rotate-left', under: [['KeyActions', 3]], bio: 'Read the {ledger} {chain} by {chain}. {Private values} stay hidden.' },
    { handle: 'MayReadReports', name: 'Read Reports', cover: 'far fa-flag', under: [['KeyActions', 4]], bio: 'Read what {members} report, and why.' },
    { handle: 'MayChangeEntities', name: 'Change Any {Entity}', cover: 'far fa-user-pen', under: [['KeyActions', 5]], bio: 'Change the name, {handle}, picture and description of {an entity} somebody else made.' },
    { handle: 'MayPlaceEntities', name: 'Place Any {Entity}', cover: 'far fa-sitemap', under: [['KeyActions', 6]], bio: 'Put any {entity} under another, and take it out again: the lists and menus of the {site} are made of that. Not who is in {a space}, nor who was given a key action.' },
    { handle: 'MayMergeEntities', name: 'Merge {Entities}', cover: 'far fa-people-arrows', under: [['KeyActions', 7]], bio: 'Merge one {entity} into another, which takes over everything it had.' },
    { handle: 'MayRemoveEntities', name: 'Delete Any {Entity}', cover: 'far fa-user-xmark', under: [['KeyActions', 8]], bio: 'Take {an entity} somebody else made off the {site}. The {ledger} keeps the record.' },
    { handle: 'MayChangeIntents', name: 'Change Any {Intent}', cover: 'far fa-pen-to-square', under: [['KeyActions', 9]], bio: 'Edit {an intent} somebody else wrote, but no {loop}: it acts with the rights of its writer.' },
    { handle: 'MayRemoveIntents', name: 'Delete Any {Intent}', cover: 'far fa-trash-can', under: [['KeyActions', 10]], bio: 'Take {an intent} somebody else wrote off the {site}. The {ledger} keeps the record.' },
    { handle: 'MayChangeMenus', name: 'Customize the {Left Menu}', cover: 'far fa-bars', under: [['KeyActions', 11]], bio: 'Put {apps}, {entities}, {intents} and {widgets} in an order of their own in their {left menu}.' },
    { handle: 'MayManageLoops', name: 'Manage Everyone\'s {Loops}', cover: 'far fa-arrows-rotate', under: [['KeyActions', 12]], bio: 'See every {loop} on the {site}, run one now, pause it and set it going again.' },
    { handle: 'MayRunBackgroundJobs', name: 'Manage {Background Jobs}', cover: 'far fa-gears', under: [['KeyActions', 13]], bio: 'See what the server does by itself, run a job now, pause it and set it going again.' },
    { handle: 'MayRunTestCases', name: 'Run the {Test Cases}', cover: 'far fa-vial', under: [['KeyActions', 14]], bio: 'Have the {site} check itself, and read what each case found.' },
    { handle: 'MayImportFacts', name: 'Bring In New Facts', cover: 'far fa-file-import', under: [['KeyActions', 15]], bio: 'Have the {site} read which {AI models} and emoji are new, and what is known of them.' },
    { handle: 'MayMakeForks', name: 'Make {a Fork} Here', cover: 'far fa-code-fork', under: [['KeyActions', 16]], bio: 'Start another {Mench} inside this database, for a {domain} of its own.' },
    { handle: 'MayConnectApps', name: 'Connect {Apps}', cover: 'far fa-plug', under: [['KeyActions', 17]], bio: 'Connect a service outside {Mench}, and bring in what it holds.' },
    { handle: 'MayApproveConnectors', name: 'Approve {Connectors}', cover: 'far fa-plug-circle-check', under: [['KeyActions', 18]], bio: 'Say yes or no to a {connector} that {members} ask for, so that it is built.' },
    { handle: 'MayChooseSiteConnections', name: 'Choose What {a Site} Uses', cover: 'far fa-tower-broadcast', under: [['KeyActions', 19]], bio: 'Say which {connection} {a site} sends its email and texts with, takes payments with and keeps its files in.' },
    { handle: 'MayKeepPasswords', name: 'Keep Passwords', cover: 'far fa-vault', under: [['KeyActions', 20]], bio: 'Keep {credentials} in {a vault} of their own, and have {Mench for Chrome} fill them in.' },
    { handle: 'MayManageBilling', name: 'Manage {Genie Billing}', cover: 'far fa-file-invoice-dollar', under: [['KeyActions', 21]], bio: 'Read what every company owes, make its {invoices}, and turn automatic charging on or off.' },
    { handle: 'MaySyncCleanings', name: 'Sync Checkout Cleanings', cover: 'far fa-broom', under: [['KeyActions', 22]], bio: 'Have a cleaning made for every checkout, and kept in step with its {reservation}.' },
    { handle: 'MayUnassignReservations', name: 'Check Unassigned {Reservations}', cover: 'far fa-diagram-subtask', under: [['KeyActions', 23]], bio: 'Have {Unassign} look for {reservations} that wait on {a multi-unit} for one of its units.' },
    // (the key actions, to here)
  ],
  /** @type {any[][]} */ links: [
    // Superpowers as an app: who holds each, and who may take each key action
    ['apps', 10957], ['InputsNothing', 10957], ['RequireMemberApps', 10957], ['LeftMenu', 10957, 41, 'follow'],
    ['MayLogInAs', 'LoginAs'], ['MayReadHistory', 'history'], ['MayReadReports', 'moderation'], ['MayMergeEntities', 'DuplicateContacts'], ['MayMergeEntities', 'SourceDuplicates'], ['MayRunBackgroundJobs', 'BackgroundView'], ['MayRunTestCases', 'TestCases'], ['MayConnectApps', 'PMSImporter'], ['MayKeepPasswords', 'Credentials'],
    // (Superpowers, to here)
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'PMSAssistant', was: 'An AI model that answers what people write to a number of a messaging connection. It is asked with the AI key of the member who switched it on, is told who is writing when their number is theirs on Mench, and every answer it gives is an intent of the thread, written by the model that gave it with what it took. Its member switches it on and off for each number and says what it is there for.',
      now: 'One of your {Custom Agents}, answering what people write to a number of a messaging {connection}. It is told what it is for, its {skills}, and what the {space} of that {connection} says to everyone, and who is writing when their number is theirs on {Mench}. Your own AI key answers. Each answer is {an intent} of the thread, written by the {AI model} that gave it, with what it took. You switch it on and off for each number.' },
    // an agent answers on WhatsApp: its name, its skills and what the space says of itself, in place of a text box
    { intent: 'AnswerOnWhatsApp', by: '', was: 'What {{company}} says you are there for, and what you may answer:\n{{about}}',
      now: '{{if agent}}You go by the name {{agent}}. {{end}}What you are there for:\n{{about}}\n\n{{if skills}}\nHow you answer and what you know. Where one says when it applies, it counts then, and what it says is true:\n{{each skills}}\n- {{words}}\n{{end}}\n{{end}}\n\n{{if space}}\nWhat {{company}} says of itself to everyone:\n{{each space}}\n- {{if when}}{{when}}: {{end}}{{words}}\n{{end}}\n{{end}}\n\nA name that begins with @ or # is a name inside {Mench}: say what it stands for in plain words, and never write the sign.' },
    { intent: 'AnswerOnWhatsApp', by: '', was: '{{each turns}}\n', now: '{{each turns}}\n{{if gap}}\n({{gap}} messages between are left out here.)\n{{end}}\n' },
    // two skills nothing reads since AI Edit and the names of hashtags had others: led to no more, by their numbers
    { intent: 'HelpMembersWriteBetter', was: '\n#7759608', now: '' }, { intent: 'HelpMembersWriteBetter', was: '\n#7759668', now: '' },
    // who may do what (rights.js)
    { handle: 'SUPERPOWERS', was: 'The powers that run the platform. A member placed under a power may use what it guards, such as moderation or administration.', now: 'Who holds each {superpower}, and every key action of the {site} with who may take it.\nWhoever {an administrator} places under {a superpower} or a key action may do what it guards.' },
    { handle: 'Credentials', was: ' For members who hold the superpower of Ideation.', now: ' For {members} who were given it, as {Superpowers} says.' },
    { handle: 'DuplicateContacts', was: 'once an administrator has looked the group over', now: 'once somebody who may merge {entities} has looked the group over' },
    { intent: 'KnowWhoMayChangeWhat', was: 'Removing asks twice.', now: 'What only some {members} may do, such as merging two {entities}, is a key action: {an administrator} can give one of them to {a member} by itself, and {Superpowers} shows them all with who may take each. Removing asks twice.' },
    { intent: 'KnowWhoMayChangeWhat', was: '\n@SuperpowerOfIdeation', now: '\n@SuperpowerOfIdeation\n@SUPERPOWERS' },
    { intent: 'KnowWhoOpensALimitedIntent', was: 'except an administrator of the site, who can open any intent.', now: 'except {an administrator} of the {site} and whoever they gave that action, who can open any {intent}.' },
    { intent: 'SeeWhatOneChainHolds', was: 'History shows them one by one, to administrators.', now: 'History shows them one by one, to whoever was given that action.' },
    { intent: 'ChooseYourMenu', was: 'Members who hold the Superpower of Ideation put apps, people, intents and widgets in an order of their own', now: '{Members} who were given it, as {Superpowers} says, put {apps}, people, {intents} and {widgets} in an order of their own' },
    { intent: 'ConnectWhatYouUse', was: 'For now, connecting is open to members who hold the Superpower of Ideation.', now: 'For now, connecting is open to {members} who were given it, as {Superpowers} says.' },
    // (who may do what, to here)
    { handle: 'BackgroundJobs', was: 'rename one, reword it or change its picture and the page follows.', now: 'rename one, reword it or change its picture and the page follows. The number on each is how many seconds lie between two of its turns: change it, and the job follows within a minute.' },
    { handle: 'JobLoops', was: 'Every twenty seconds the server looks', now: 'The server looks' },
    { handle: 'JobAIBatches', was: 'Every minute the server asks', now: 'The server asks' },
    { handle: 'JobAgentTasks', was: 'Every minute the server asks', now: 'The server asks' },
    { handle: 'JobAnswersAgain', was: 'Twice a minute the server looks', now: 'The server looks' },
    { handle: 'JobConnections', was: 'Every few minutes the server looks', now: 'The server looks' },
    { handle: 'JobGenieBilling', was: 'Every hour the server looks', now: 'The server looks' },
    { handle: 'JobSendToLists', was: 'Every minute, the {intents} on their way', now: 'The {intents} on their way' },
    { handle: 'JobInvoices', was: 'Every half hour the server also asks', now: 'The server also asks' },
    { handle: 'JobEmailReturns', was: 'Every ten minutes the server asks', now: 'The server asks' },
    { handle: 'JobDomains', was: 'Every minute the server looks', now: 'The server looks' },
    { handle: 'JobKnowledge', was: 'Every minute, each {repository}', now: 'Each {repository}' },
    { handle: 'JobTestCases', was: 'Every fifteen minutes the server checks', now: 'The server checks' },
    { handle: 'JobAdministrators', was: 'Every minute each server reads', now: 'Each server reads' },
    { handle: 'JobFileStore', was: 'Every minute each server reads', now: 'Each server reads' },
    { handle: 'JobHomePages', was: 'Every few seconds each server makes again', now: 'Each server makes again' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
