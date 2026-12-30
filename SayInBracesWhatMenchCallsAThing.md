# Say in braces what Mench calls a thing, so that one rename changes every text

Whenever a text, a name or a description says entity, intent, project, AI model, or any other word Mench has an entity for.

The words Mench speaks in are entities, listed under @Terminology, and so is every app, service and company a text names. A text says one in braces, as the code calls it, and it is said as that entity is called today. The code never knows: it says `{space}`, whatever that entity is called by now.

- `"Nobody else is in this {space}"`, `"Share it with {a space}"`, `"{Spaces} you belong to"`: one or several, small or capital. The article stands inside, because a new word may need the other one. `TERMS` in `apps/7780728.js` says which entity is behind a word.
- `{model}` is the last word of a longer name. `{AI Settings}`, `{Stripe}`, `{a PMS}` is what one app, page, service or company is called, letter for letter. The ones that mean nothing else are in `CALLED` (`apps/7780728.js`), and the tool puts them in braces by itself.
- `{[Publish]}` is what a button says, where another text speaks of it. `{@Skill}` is the handle an entity goes by today.
- One thing has one name in every text: a stay somebody booked is a `{reservation}`, a place that is let a `{listing}`, a program that answers an `{AI model}`.
- `node tools/words.js` fails where a term stands bare, `--write` puts the braces in a text of the page and `--fix` in one of the server. The words that mean something else as often as not (a link to a page, to reply) it leaves to whoever writes the text.
- Never put a sentence together from a name (`W('X').toLowerCase()`): write the sentence, with the term in it. What a sentence is handed is a word too: `W(t.state)` says a state by its name, and a key of the code is never shown.
- What the server writes itself is a text too: the description of an entity it makes, the title of an intent, the lines of an email, what a loop did. So is a name or a description laid in `tray.js`, which is written with the word of that day.

An entity whose name comes from another follows it, and the value of that link names the entity born NamedAfter: New Entity follows Entities. Whoever renames the one is shown every other in the new words, with the descriptions and intents that say it, and changes them together (`apps/31912.related.js`). A new entity whose name holds such a word says so in the tray: `named: 'users'`, the handle the one behind it was born with.
The word is left out where it is plain without it. An intent is what everything here is, so the button says New, a dropdown Delete, and a line "Only you can read this". It is said where a reader would otherwise ask what is meant: "2 intents", "That intent does not exist".

#SayInBracesWhatMenchCallsAThing @Skills @MENCH @Terminology @Words
