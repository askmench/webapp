# Change a page in the part that draws it, since every part reads the names of the others

Whenever what a page shows or does is changed.

Find the part: `node pageparts.js <a name in the code>`. Edit it. A part is a run of whole statements inside one function that all parts share, so every part reads every other part's names, a `const` exists only for the lines under it in the joined order, and each line keeps the two spaces it begins with.
A browser's error names a line of `/app.js`: `node pageparts.js <line>` says which part that is. A new part is listed in `page/order.json`.

#ChangeAPageInItsPart @Skills @MENCH @Interface
