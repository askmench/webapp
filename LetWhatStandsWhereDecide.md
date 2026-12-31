# Let where an entity stands decide what the site does, never what it is called

Whenever the code is to do one thing for some entities or intents and another for others.

It is https://mench.com/LetAReferenceDecideAndNeverAWord in the code: whoever renames an entity or writes in another language would change what the site does, and nobody would see it. `wordsdecide.test.js` reads every file and fails where a new word decides.

- What stands under an entity decides: whether a reservation holds its nights is the stage its status is placed under (`apps/3900264.bookings.js`), what a number counts is the unit its term is placed under. Moving the entity changes what the site does. Renaming it does not.
- What an intent references decides what is done with it.
- A word that comes from elsewhere (a booking system, a maker of AI models, a person on WhatsApp) is matched once to what it means here, by a line of the skill https://mench.com/KnowWhatOtherServicesMean: `means('credit', text)`. Where it stands for an entity, the line references that entity: `G.which('channel', word)` (`theirwords.js`).
- What is kept by its name, because it was read from another service, is found by every name its entity was ever called (`called` in `entities.js`).
- What a member keeps for themselves goes on Mench (`apps/5736774.keeps.js`), never in one browser alone.

#LetWhatStandsWhereDecide @Skills @MENCH @OpenSource
