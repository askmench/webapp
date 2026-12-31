# Lay in the tray what the code needs and Mench does not hold yet, and take it out again

Whenever a change of the code needs an entity, a link, an intent or other words on Mench.

Nothing Mench holds is said again in the code: no name, no picture, no description, no order. The code names an entity by the handle it was born with, which never changes.

1. Lay it in `tray.js`, under `entities`: its handle, name, cover, description, and what it stands under. Two entities that are there already are placed by a line under `links`, named one after the other by one under `named`, and taken apart by one under `apart`. Two that turned out to be the same are merged by one under `merged`. All of it is written in the owner's name, as he asked for the site's sentences, its icons and what About says.
2. At its next start the server writes it, in the name the tray says (`by`), where Mench never held it (`[registry]` in the log). Find it with `born.idOf(q, 'TheHandleItWasBornWith')`, or with what it is called and what stands under it (`entities.js`).
3. Once mench.com holds it, take it out of the tray. From then on it is changed there.
4. A description your change makes untrue is said anew by a line under `changes`: `{ handle, was, now }`, the words it says today and the words that take their place. It is changed only where it still says them, so what somebody wrote there since stands.

It is never a new type of link (https://mench.com/KeepTheTypesOfLinkFew): the database refuses one from anybody but the owner. A setting or a state of an entity is an Include from the field that says it: `saysOf('l', field)` reads it. A state of an intent is a list it stands on: `onList('l', list)`. A field of an intent is a line of it, a Mention with a value. Two entities are tied by an Include or a Follow whose value names what ties them (`for$`). `listed.js` and `docs/interactions.md` say each. What other links say already is not written again.

#LayInTheTrayWhatTheCodeNeeds @Skills @MENCH @OpenSource
