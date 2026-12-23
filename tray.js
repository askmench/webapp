// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's name or description that this change of the code makes untrue, said anew where it still says them;
               { note, was, now }: the same of a note the site itself wrote, such as one of About
     his       links Shervin has read and said yes to, one by one: written in his name, whatever `by` says of the rest
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)
     notes     any other note the site is to lead somebody to, such as a new one of About: { key, title, words, refs, leads, after }.
               `refs` are sources, each on a line of its own; `leads` the notes it leads to; `after` the note that is to lead to it.
               In the words @@Name is a reference to a source and ##Name to a note; a sign written once is that sign and nothing more

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /* * In whose name they are written: a person once they have read them, '' for the site itself. */ by: '',
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    // what an agent may use and spend (apps/7694826.js)
    { handle: 'AgentConnections', name: 'Agent Connections', cover: 'far fa-plug', bio: 'The connections a custom agent may use: a link from the agent to each of them, and one to the list of all connections, which says that it may use those and no others. With no such link it may use whichever connection its member may. One of the hidden types.', under: [['HiddenTransaction'], ['Follows']] },
    { handle: 'AIAgentBudget', name: 'AI Budget for One Agent', cover: 'far fa-user-gear', bio: 'The most the answers written as one custom agent may cost in any 30 days, in US dollars at list price, whoever asked and whoever paid: a link from its maker to the agent, the amount its value. Past it, the agent answers nobody. One of the hidden types.', under: [['HiddenTransaction'], ['Follows']] }
  ],
  /** @type {any[][]} */ links: [],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { handle: 'CustomAgents', was: 'Reference it in a note or a loop and its model answers as the agent, told all of that.', now: 'Reference it in a note or a loop and its model answers as the agent, told all of that. You say which connections it may use, what it may spend in 30 days, and which teams may ask it.' },
    { handle: 'AgentNotebooks', was: 'Agent Notebooks', now: 'Agent and Loop Notebooks' },
    { handle: 'AgentNotebooks', was: 'An agent can keep a notebook between runs:', now: 'An agent or a loop can keep a notebook between its runs:' },
    { handle: 'AgentNotebooks', was: 'You can read, rewrite or clear it, and a loop that references the agent uses the same one.', now: 'You can read, rewrite or clear it. A loop that references an agent uses the agent\'s.' },
    { handle: 'Context', was: "Any source's context in one place: what AIs are told when a note names it, the open notes that reference it and the sources linked to it.", now: 'The context of any source and of any note, in the very words an AI is told it when a note names it or leads to it. Under a source, the open notes that reference it and the sources linked to it.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    { key: 'KeepTheNotebookOfALoop', title: 'Keep the notebook of a loop, so each run goes on from the last one', when: 'When a loop runs whose writer turned its notebook on.', refs: ['Loops', 'AgentNotebooks'], after: 'SplitWorkAmongAIs', words: `
This loop keeps a notebook between its runs: what you reported, what you learned and what is pending.
{{if notebook}}
What you wrote down on the last run:
{{notebook}}
{{else}}
It is empty: this is its first entry.
{{end}}

Go on from it. Do not report again what an earlier run reported, unless it changed, and say what became of what was pending.
In your JSON object add one more field, "notebook": the whole notebook as it should stand after this run, in plain lines, at most {{most}} characters. Keep what the next run needs to know, add what you found this time with its date, and drop what is done with.` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
