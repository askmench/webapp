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
    // what a member keeps for themselves and finds again on every device (keeps.js)
    { handle: 'FoldedMenus', name: 'Folded Menus', cover: 'far fa-chevrons-left', under: [['PrivateValues']], bio: 'Which menus you keep folded to their icons: the {left menu}, the lists of {Tasks} and the {conversations} of {Messages}, so that they stand the same way on every device.' },
    { handle: 'FoldedSpaces', name: 'Folded {Spaces}', cover: 'far fa-folder-tree', under: [['PrivateValues']], named: 'Workspaces', bio: 'The {spaces} you folded away what stands under, in {Spaces} and in {Tasks} alike, so that the tree stands the same way on every device.' },
    // Talk To Genie, by its number: the {space} that charges it
    { handle: 'CommissionRates', name: 'Commission Rates', cover: 'far fa-percent', under: [[3585139]],
      bio: 'What share of what {a listing} earns is charged for a service, each rate {an entity} of its own. How much it is, is the value of the link from {Talk To Genie} to the rate: whoever changes it there changes it everywhere, on the {invoices} and in what the {site} says.' },
  ],
  /** @type {any[][]} */ links: [
    // what a new site's left menu has beside everyone's, by what the site is for (apps/7763693.js). (@Channels is what Reviews was born as)
    ...['feed', 'Workspaces'].map((h, i) => ['SiteKindsACommunity', h, i + 1]),
    ...['PMSImporter', 'Listings', 'Reservations', 'MultiCalendar', 'People', 'Channels', 'Skill', 'GenieAI', 'Workspaces'].map((h, i) => ['SiteKindsPropertyManagement', h, i + 1]),
    ['CommissionRates', 'GenieCommissionRate', 1], ['CommissionRates', 'TypicalPropertyManagerFee', 2]
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'SiteKinds', was: "The first line of each one's description says what that is.", now: "The first line of each one's description says what that is. The {apps} placed under one are in that menu beside what everyone has; one of everyone's whose link says off is left out of it." },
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
