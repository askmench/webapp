# Keep About true to the code, so whoever is sent there reads what Mench does today

Whenever a change adds or ends something a member can do.

About is where every person and every bot is sent (mench.com/about, /about.md, /llms.txt), so it says so the same day. It is no page of the code and no file: it is the intent https://mench.com/about and the intents it leads to, which Documents shows as one.

- To change what it says, edit that intent on mench.com, like any intent. About follows at once.
- To add to it, write an intent titled by its intention, and lead to it from the branch it belongs to, on a line of its own. When it goes live with a push, lay it in `tray.js` under `intents`: `{ key: 'ItsHashtag', title, words, refs, after: 'TheBranchItStandsUnder' }`. In `words`, two @ signs before a handle reference the entity that was born with it, two # signs an intent, and any other sign is only a sign. The server writes it once, in the name the tray says. Once mench.com holds it, take it out of the tray.
- To show a list Mench holds (the kinds of link, the AI models), reference the entity that lists it alone on a line, and reference the entity born EntityList: never write the list out.
- Some references make an intent act (one to start, a task, a domain, an AI model): name one in an intent of About and the intent does what it says. Each says so on its own page.

#KeepAboutTrueToTheCode @Skills @MENCH @OpenSource
