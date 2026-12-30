# Keep in memory what every page asks for, and ask the database for the rest each time

Whenever a page needs a name, a list or anything else that is the same for every reader.

What an entity is called and what stands under a list are asked for on every page, and change a few times a day. They are read once and kept (`memory.js`): `made('what it is', async () => …)` keeps what the function makes of Mench's entities, and makes it again when an interaction changes one of the entities or lists it read.
Never keep an intent, a link with an intent in it, a count of either, or who may read what: those are asked of the database each time (`q`). While one page is put together, the same question is asked of the database once.

#KeepInMemoryWhatEveryPageAsksFor @Skills @MENCH
