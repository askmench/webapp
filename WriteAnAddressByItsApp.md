# Write an address by the app it opens, so it follows when the app is renamed

Whenever a page links to an app, or an app is opened on one intent or entity.

An app opened on something has it behind its own address, as Mench calls it: `/context/@Handle`, `/documents/Hashtag`, `/tasks/@Project/Hashtag`. Write it with `appOn('context', '@' + u.handle, { tab })` and read it with `onOf(arg)`, `arg` being what a view is handed (`views.context = async arg => …`). An app with nothing behind it is `urlOf('context')`.
What is looked for and chosen on the page stands in the address too: https://mench.com/KeepASearchInTheAddress.
Never put one together by hand, type one, or write `%40`: `page/addresses.test.js` fails where one is. `docs/site.md` says how every address stands on Mench.

#WriteAnAddressByItsApp @Skills @MENCH @Interface
