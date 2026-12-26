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
    { handle: 'AIKeyPage', name: 'Where a Key Is Made', cover: 'far fa-key', under: [['AIAppProfile', 3], ['URL', null, 'https://platform.example.com/keys'], ['DynamicInputField']], bio: "The page where {a member} makes a key of this maker, https. The window that connects its {models} leads there." },
    { handle: 'AILargestPicture', name: 'Largest Picture in MB', cover: 'far fa-image', under: [['AIAppProfile', 4], ['Decimal', null, 'MB, such as 3.7'], ['DynamicInputField']], bio: "The largest picture this maker takes. One that is larger is made smaller before it is sent. With nothing here, the usual one holds." },
    { handle: 'AILargestQuestion', name: 'Largest Question in MB', cover: 'far fa-box', under: [['AIAppProfile', 5], ['Decimal', null, 'MB, such as 22'], ['DynamicInputField']], bio: "The most that the pictures and videos of one question may come to for this maker. With nothing here, the usual one holds." },
    { handle: 'AIPictureKinds', name: 'Kinds of Picture It Reads', cover: 'far fa-images', under: [['AIAppProfile', 6], ['Text', null, 'jpeg, png'], ['DynamicInputField']], bio: "The kinds of picture this maker reads, with a comma between them. With nothing here, it reads every kind." },
    { handle: 'LargestPictureToAnAIModelInMB', name: 'Largest Picture to {an AI Model} in MB', named: 'AIApps', cover: 'far fa-image', under: [['AskingLimits', 46, '15']], bio: 'The largest picture {an AI model} is sent, where nothing else is said of its maker. A larger one is made smaller first.' },
    { handle: 'LargestQuestionToAnAIModelInMB', name: 'Largest Question to {an AI Model} in MB', named: 'AIApps', cover: 'far fa-box', under: [['AskingLimits', 47, '24']], bio: 'The most that the pictures and videos of one question to {an AI model} may come to, where nothing else is said of its maker.' },
  ],
  /** @type {any[][]} */ links: [
    ['AIKeyPage', 'Claude', null, 'https://platform.claude.com/settings/keys'],
    ['AIKeyPage', 'ChatGPT', null, 'https://platform.openai.com/api-keys'],
    ['AIKeyPage', 'Grok', null, 'https://console.x.ai/team/default/api-keys'],
    ['AIKeyPage', 'Muse', null, 'https://dev.meta.ai'],
    ['AIKeyPage', 'Gemini1', null, 'https://aistudio.google.com/api-keys'],
    ['AIKeyPage', 'OpenRouter', null, 'https://openrouter.ai/settings/keys'],
    ['AILargestPicture', 'Claude', null, '3.7'],
    ['AILargestQuestion', 'Claude', null, '22'],
    ['AILargestQuestion', 'Gemini1', null, '15'],
    ['AIPictureKinds', 'Grok', null, 'jpeg, png'],
    ['AIUsage', 'AnswerCutShort']
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    { intent: 'KnowWhatOtherServicesMean', was: "too many requests, slow down, retry in", now: "too many requests, slow down, retry in, abuse detection", by: '' },
    { intent: 'KnowWhatOtherServicesMean', was: "the room for an answer is used up: length, max tokens, max output tokens, model context window exceeded", now: "the room for an answer is used up: length, max tokens, max output tokens, model context window exceeded\nan address to send from is not proven: not verified, message rejected\na sign-in does not reach that: insufficient*, access token scope*\nthe mail before begins: on ... wrote, le ... a écrit, el ... escribió, am ... schrieb ..., il ... ha scritto, em ... escreveu, op ... schreef ..., original message, forwarded message\na page asks for a person: captcha*, recaptcha*, hcaptcha*, challenge*, are you a robot/human, access denied, unusual traffic\n{a rating} is out of 5: airbnb\n{a rating} is out of 10: booking com, vrbo, expedia, hotels com\na file is for a machine: license/licence, copying, notice, robots, humans, requirements ..., cmakelists\na folder is no reading: node modules, bower components, vendor, third party, dist, build, out, target, coverage, venv, site packages\nan activity is with Gemini: gemini, bard\nan activity is a question: prompted, asked, said, used\nan activity is no question: used, gave, selected, created, deleted", by: '' },
    { intent: 'KnowWhatOtherServicesMean', was: "an AI maker refuses an answer or names a version, or somebody on {WhatsApp} asks to be written to no more.", now: "an AI maker refuses an answer or names a version, somebody on {WhatsApp} asks to be written to no more, or a mail, a page or a file of another service is read.", by: '' },
  ],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ skills: [
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
