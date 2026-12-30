# Change a page in the part that draws it, since every part reads the names of the others

Whenever what a page shows or does is changed.

Find the part: `node pageparts.js <a name in the code>`. Edit it. A part is a run of whole statements at the top of the page, so a part reads the names of the others that are there, a `const` exists only for the lines under it in the joined order, and each line keeps the two spaces it begins with.
A browser's error names a line of `/app.js` or of `/app.<id>.js`: `node pageparts.js <line>`, or `<id>:<line>`, says which part that is. A new part is listed in `page/order.json`.

What every page shares (`page/`) is sent at once. An app's own part (`apps/<id>.page.js`) is sent by itself, when a page of the app opens, something it does is called, or something it answers is pressed (`page/bring.js`). So a shared part says no name of an app's own, and an app's part says another app's only in one of these ways:

- `late('taskOpen', tag)`: the app comes, and the function is called. What it gives is a promise.
- The other app's number beside this one's in `page/needs.json`, where the two always work together.

What several apps say alike stands in `page/alike.js`, for all of them. `page/bring.test.js` names each line that does otherwise.

A style stands with what draws it: `apps/<id>.css` dresses what the parts with that number alone draw, and is sent with their code; `web/styles.css` dresses what several of them draw. `sheets.test.js` names each style that stands elsewhere.

A name of Mench is sent in the same way, with the code of the parts that say it (`told` in `pageparts.js`). It is found where it is written out whole, so write `W('TaskStatus')` and `menuPairs('TaskStatus')`, and never put a handle together from pieces. What an entity says of itself is `ofItself('PMSCompanyOf')`.

#ChangeAPageInItsPart @Skills @MENCH @Interface
