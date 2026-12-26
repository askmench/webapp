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
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[], named?: string }[]} */ entities: [],
  /** @type {any[][]} */ links: [
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'KnowWhatOtherServicesMean', was: "asked too often: per minute/second, perminute, persecond, rate limit*, ratelimit*, too many requests, slow down, retry in", now: "asked too often: per minute/second, perminute, persecond, rate limit*, ratelimit*, too many requests, slow down, retry in\nan answer is sent whole or not at all: stream*\nless room for an answer than was asked for: max [completion/output] tokens, output tokens\nthe room for an answer is used up: length, max tokens, max output tokens, model context window exceeded", by: '' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
    { key: 'TellWhatAModelIsForByItsName', title: "Tell what {a model} is for by its name, so a new one is asked for what it does", when: "When the {models} a member's key can use are read, and when new ones are looked for.", refs: ['AIApps', 'AllModels'], words: `Each line says one thing of {a model}, and the names that say it. A maker that names its {models} otherwise from now on is followed by adding its word to the line. {A model} whose name stands on no line goes on no list.

The words of a line are all of the name, with a comma between one name and the next: a/b stands for either word, [a] for a word that may be missing, a* for every word that begins so, and three dots for more words of any kind. Capitals and the marks between words make no difference, so gpt-image-2.6 is gpt image 2 6. Where two lines have a name, the upper one counts.

a model speaks or listens: ... live ..., ... voice ..., ... speech ..., ... realtime ..., ... audio ..., ... tts ..., ... transcribe/transcription ..., ... whisper ...
a model writes no answer: ... embed* ..., ... rerank* ..., ... moderation ..., ... guard ..., ... image/images/imagine ..., ... dall e ...
a model is an early one: preview, exp, experimental
a name is a shortcut: ... latest ...
a word of a name is no size: nano banana

a model goes on @@ClaudeVersions: claude ...

a model goes on @@ChatGPTImageModels: gpt image ...
a model goes on @@ChatGPTVersions: gpt ..., o* ..., chatgpt ...
a model goes on no list of @@ChatGPT: ... search/research ..., ... instruct ..., ... codex ...

a model goes on @@GrokVideoModels: grok ... video ...
a model goes on @@GrokImageModels: grok ... image ...
a model goes on @@GrokVersions: grok ...
a model goes on no list of @@Grok: ... vision ...
a video is changed by @@Grok: grok-imagine-video

a model goes on @@MuseImageModels: muse image ...
a model goes on @@MuseVersions: muse ...
a model goes on no list of @@Muse: ... contributor ...

a model goes on @@GeminiAIVideoModels: gemini omni ...
a model goes on @@GeminiAIImageModels: gemini ... image ..., gemini ... banana ...
a model goes on @@GeminiAIVersions: gemini ...
a model goes on no list of @@GeminiAI: ... robotics ..., ... computer use ..., ... aqa ...

a connection begins with @@OpenRouter: openrouter/auto` }
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
