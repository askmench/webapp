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
    { handle: 'SpaceTimeZone', name: 'Time zone of {a space}', named: 'Workspaces', cover: 'far fa-clock', under: [[6404, 40, 'America/Vancouver']],
      bio: 'The clock {a space} goes by, such as America/Vancouver: what the {link} from here to that {space} says, chosen in {Spaces} beside its currency and its language. {A space} that says none goes by the one above it, and where none of them says one, by what this says under Platform Default.\nIts {payroll}, its cleanings, its supply orders and its {invoices} from {Genie} begin and end their days by it. A home whose {PMS} says its own time zone goes by that one.' },
    { handle: 'SpaceDefaultsTimeZone', name: 'Time zone', cover: 'far fa-clock', bio: 'The clock {a space} goes by: where its days begin and end.', under: [['TeamDefaults', 3]] },
    // Talk To Genie, by its number: the {space} that charges it
    { handle: 'CommissionRates', name: 'Commission Rates', cover: 'far fa-percent', under: [[3585139]],
      bio: 'What share of what {a listing} earns is charged for a service, each rate {an entity} of its own. How much it is, is the value of the link from {Talk To Genie} to the rate: whoever changes it there changes it everywhere, on the {invoices} and in what the {site} says.' },
  ],
  /** @type {any[][]} */ links: [
    ['WhenAReservationChanges', 'CheckoutCleaningSync', 1],
    ['CommissionRates', 'GenieCommissionRate', 1], ['CommissionRates', 'TypicalPropertyManagerFee', 2]
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'PutPeopleInProjects', was: 'A project can be closed to the projects above it, for pay or for HR.',
      now: '{A space} can be closed to the {spaces} above it, for pay or for HR. It has a time zone, its own or that of the one above it: its {payroll}, its cleanings and its {invoices} from {Genie} begin and end their days by it, and a home whose {PMS} says where it stands by the clock there.' },
    { intent: 'ChooseYourReaders', was: 'You can name an intent only if it is open to you.', now: 'The box under {an intent} says who reads your {reply}, and how many people that is. You can name {an intent} only if it is open to you.' },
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
