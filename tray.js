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
  ],
  /** @type {any[][]} */ links: [
  ],
  /** @type {any[][]} */ his: [],
  /** @type {any[]} */ changes: [
    // what an AI is told of an answer's parts, as the first answers of real models showed it had to be said
    { intent: 'AnswerInEntitiesAndIntents', by: '', was: 'Nor is a thing you only mention, or a kind of thing.', now: 'Nor is a thing you only mention, or a kind of thing, such as a smart lock app or a cleaning company.' },
    { intent: 'AnswerInEntitiesAndIntents', by: '', was: 'Its title says it whole, in at most 15 words.', now: 'Its title says it whole, in at most 15 words, without its kind. What your own title and summary say is no idea: never say it again.' },
    { intent: 'AnswerInEntitiesAndIntents', by: '', was: '"under" is the number of the idea it belongs to, counting from 0.', now: '"under" is the number of the idea it is a part of, counting from 0, and null for one that stands on its own or only comes after another.' },
    { intent: 'AnswerInEntitiesAndIntents', by: '', was: 'Asked whether, or which one: a decision, its options, and what speaks for and against each.', now: 'Asked whether, or which one: your answer is the decision, and its ideas are the options and what speaks for and against.' },
    { intent: 'WeighBothSides', by: '', was: 'each as an idea whose title says which side it is on, in the language of the intent, and whose text', now: 'each as an idea of that kind, whose title is the point itself and whose text' },
    { intent: 'AnswerInStepsToFollow', by: '', was: 'Each step is one idea: its title', now: 'Each step is one idea, beside the others and never under one: its title' },
    { intent: 'FindWhereAnswersAgree', by: '', was: 'and which is best supported, and why.', now: 'and which is best supported, and why. Say who by the name after the @ sign, and never by a hashtag, which tells a reader nothing. Where an answer chooses, the things it names stand the best first.' },
    { handle: 'AIRanking', was: 'A limited intent, and one written through a key or a loop, is answered as any intent is.', now: 'In a limited {intent}, and in one written through a key or by {a loop}, no list is made first: each model ranks the things by the names the {intent} gives them, and the page of the {intent} lays their orders side by side.' },
    { handle: 'PMSAssistant', was: 'An AI model that answers what people write to a number of a messaging connection. It is asked with the AI key of the member who switched it on, is told who is writing when their number is theirs on Mench, and every answer it gives is an intent of the thread, written by the model that gave it with what it took. Its member switches it on and off for each number and says what it is there for.',
      now: 'One of your {Custom Agents}, answering what people write to a number of a messaging {connection}. It is told what it is for, its {skills}, and what the {space} of that {connection} says to everyone, and who is writing when their number is theirs on {Mench}. Your own AI key answers. Each answer is {an intent} of the thread, written by the {AI model} that gave it, with what it took. You switch it on and off for each number.' },
    // an agent answers on WhatsApp: its name, its skills and what the space says of itself, in place of a text box
    { intent: 'AnswerOnWhatsApp', by: '', was: 'What {{company}} says you are there for, and what you may answer:\n{{about}}',
      now: '{{if agent}}You go by the name {{agent}}. {{end}}What you are there for:\n{{about}}\n\n{{if skills}}\nHow you answer and what you know. Where one says when it applies, it counts then, and what it says is true:\n{{each skills}}\n- {{words}}\n{{end}}\n{{end}}\n\n{{if space}}\nWhat {{company}} says of itself to everyone:\n{{each space}}\n- {{if when}}{{when}}: {{end}}{{words}}\n{{end}}\n{{end}}\n\nA name that begins with @ or # is a name inside {Mench}: say what it stands for in plain words, and never write the sign.' },
    { intent: 'AnswerOnWhatsApp', by: '', was: '{{each turns}}\n', now: '{{each turns}}\n{{if gap}}\n({{gap}} messages between are left out here.)\n{{end}}\n' },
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
    { key: 'RankTheThingsAnIntentNames', after: 'LetAIsCheckEachOther', refs: ['AIRanking'], by: '',
      title: 'Rank the things {an intent} names, so that every order is laid beside the others', when: 'When {an intent} references AI Ranking and each AI ranks alone: where only some may read it, or a key or {a loop} wrote it.',
      words: 'This {intent} asks for a ranking. Others may rank the same things, each alone. Put each thing it asks to rank in "entities", once, by the name the {intent} gives it, whether or not that is a name of its own, the best first: every one of them, and nothing else. "says" is what decided its place. Your title says which comes first, and your summary what you ranked them by.' },
  ],
  /** @type {{ key: string, title: string, words: string, refs?: string[], leads?: string[], after?: string, by?: string }[]} */ intents: []
};
