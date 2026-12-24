// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]], named }
               A term stands in braces in a name and a description, as in a text of the site ({space}, terms.js), and is written with the word
               it has that day. `named`: the source its name comes from, by the handle that one was born with (New Note: 'Post'), so that whoever renames
               the one is shown the other
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's name or description that this change of the code makes untrue, said anew where it still says them;
               { note, was, now }: the same of a note the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   What Mench calls a thing stands in braces in any of these, "what is kept to {a space}", and is written as its source is called that day (terms.js).

   A type of link stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas) from its first day, a hidden one
   (@HiddenTransaction) too: the database refuses a link of any other type.

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @ForSignedInMembersOnly where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ sources: [
    { handle: 'Sites', name: 'Sites', cover: 'far fa-window', under: [['Terminology', 50]], bio: '{A site} is {a domain} {Mench} answers on, with a name, a look, {a left menu} and {members} of its own. Every {site} reads and writes the same {ledger}.' },
    { handle: 'Rating', name: 'Rating', cover: 'far fa-star', under: [['Terminology', 51]], bio: '{A rating} is the number {a guest} gave a stay on {a channel}, such as {Airbnb} or {Booking.com}, brought to one scale of 1 to 10.' },
    { handle: 'Vault', name: 'Vault', cover: 'far fa-vault', under: [['Terminology', 52]], bio: '{A vault} is where the {credentials} of {a member} are kept: each one is locked, and opened only for who may use it.' },
    { handle: 'XAI', name: 'xAI', cover: 'far fa-building', under: [['ForProfitIncorporation']], bio: 'The company that makes Grok.' },
    { handle: 'Meta', name: 'Meta', cover: 'fab fa-meta', under: [['ForProfitIncorporation']], bio: 'The company that makes Muse, {WhatsApp}, Instagram and Facebook.' }],
  /** @type {any[][]} */ links: [['ContextLinks', 3453361, 4], ...['Domains', 'step', 'Profile', 'Drafts', 'feed', 'fork', 'PrivateValues', 'CustomFields', 'Points', 'Followers', 'Mention', 'Invoice', 'PayrollExpense', 'PayrollAdjustment', 'PMSListingTypeMulti', 'GuestReviews', 'HomeOwners', 'TeamUsers', 'PhoneNumbers',
    'PMSWhatsApp', 'MCPServer', 'TestCases', 'BackgroundJobs', 'LeftMenuWidgets', 'AgentNotebooks', 'Batch'].map((h, i) => ['Terminology', h, 53 + i])],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [{ handle: 'OpenAI', was: 'Open AI', now: 'OpenAI' },
    { handle: 'Asana', was: 'as Mench spaces', now: 'as {Mench} {spaces}' }, { handle: 'ClickUp', was: 'as Mench spaces', now: 'as {Mench} {spaces}' }, { handle: 'mondaycom', was: 'as spaces and tasks', now: 'as {spaces} and {tasks}' }, { handle: 'Trello', was: 'as spaces and tasks', now: 'as {spaces} and {tasks}' }],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
