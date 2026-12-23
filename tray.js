// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     changes   { handle, was, now }: words of a source's name or description that this change of the code makes untrue, said anew where it still says them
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
    // why an AI did not answer, beside the reasons the ledger holds (ai.js, withdrawn)
    { handle: 'AIAnswerTroublesOffersItNoMore', name: 'its maker no longer offers that model', cover: 'far fa-circle-xmark', bio: 'Why an AI did not answer: the model it answers with was taken off its maker\'s list. Choose another model for the connection, and ask again.', under: [['AIAnswerTroubles', 9]] },
    // what a model reads of a text, in tokens of its own (ai.js, perToken): Anthropic says its models from 4.7 on make some 30% more tokens of the same text
    { handle: 'CharactersPerToken', name: 'Characters in a Token', cover: 'far fa-text-width', bio: 'How many characters of a text an AI model counts as one token, about: the value of the link that lists a model here, or its maker for all of its models. Four where neither is listed. What an answer is taken to cost before a model is asked is worked out with it.', under: [['AIUsage']] }
  ],
  /** @type {any[][]} */ links: [['CharactersPerToken', 'Claude', null, '3']],
  // What the two newest models of Anthropic cost, in US dollars a million tokens: read, written, read again from its cache, and kept there (https://platform.claude.com/docs/en/about-claude/pricing)
  /** @type {any[][]} */ his: [
    ['InputPrice', 'ClaudeOpus56', null, '4'], ['OutputPrice', 'ClaudeOpus56', null, '20'], ['CachedInputPrice', 'ClaudeOpus56', null, '0.2'], ['CacheWritePrice', 'ClaudeOpus56', null, '5'],
    ['InputPrice', 'ClaudeSonnet56', null, '2'], ['OutputPrice', 'ClaudeSonnet56', null, '10'], ['CachedInputPrice', 'ClaudeSonnet56', null, '0.1'], ['CacheWritePrice', 'ClaudeSonnet56', null, '2.5']
  ],
  /** @type {{ handle: string, was: string, now: string }[]} */ changes: [
    { handle: 'TimeoutUsual', was: 'Up to 4 Minutes', now: 'Up to 10 Minutes' }, { handle: 'TimeoutUsual', was: 'As long as each service is given: 3 to 4 minutes.', now: 'As long as each service is given: 10 minutes.' },
    { handle: 'AIAnswerTimeout', was: 'An answer given up on may still be charged by its maker, and Mench cannot count what it never received.', now: 'What an answer given up on had taken by then is counted with your costs, as far as its maker said it.' },
    { handle: 'AnswerLengthLong', was: '12,000 tokens in place of 6,000', now: '32,000 tokens in place of 16,000' }, { handle: 'EffortHigh', was: '12,000 tokens in place of 6,000', now: '32,000 tokens in place of 16,000' },
    { handle: 'FailedAnswer', was: 'its value the model and the kind of trouble (credit, busy, key, error, empty).', now: 'its value the model, the kind of trouble and, where its maker said it, what came to nothing took: the tokens in, the tokens out and their cost in US dollars.' }
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ notes: []
};
