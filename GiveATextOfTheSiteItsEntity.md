# Write a text of the site so that it is an entity from its first day

Whenever the site is to show or send words it did not say before.

On the page, write the text plainly where it is shown, then run `node tools/words.js --write`. It reads the page with a parser and wraps each text in a call that names its entity: `Tx(handle, text, ...values)` is a text, `Hx` the same made safe for HTML, `Mx` one that keeps the tags b, i and code. `{}` in a text is where a value goes.
On the server, write `Sx('', "The text {}", value)` where a person will read it, then run `node tools/words.js --fix`, which gives the call its handle.
At its next start the server writes an entity for every new text, and takes off each one that is said no more (`[words]` in the log). `node tools/words.js` alone says what is still bare, and ends with an error when anything is.

- What is put into the page as HTML is escaped first: `esc()` around whatever somebody wrote, `Hx` in place of `Tx` for a text of the site. `escape.test.js` fails where one is not.
- A word kept in a table is `Sx.late(() => Sx('', "…"))`: said each time it is read. A text is read when it is needed and never once as a file is loaded, or it would not follow its entity when that is renamed.
- What a reader sees is never compared with a typed word: keep a key beside it, and say the words where they are shown.

#GiveATextOfTheSiteItsEntity @Skills @MENCH @Words
