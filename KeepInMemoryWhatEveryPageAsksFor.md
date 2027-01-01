# Keep in memory what is asked for often, and say what it follows, so that it changes the moment Mench does

Whenever a page needs a name, a list, a count or anything else that is asked for again and again.

What an entity is called and what stands under a list are asked for on every page, and change a few times a day. They are read once and kept (`memory.js`): `made('what it is', async () => …)` keeps what the function makes of Mench's entities, and makes it again when an interaction changes one of the entities or lists it read.
What is made of intents is kept the same way, and says what it is about: `made('what it is', async () => …, { of: [numbers] })`. It is made again once an interaction is written by one of these, names one of these or one its questions asked for or were answered with, or is about an intent one of these wrote. `behind: true` hands out what takes long as it was while it is made anew. `long: true` does that only where it did take long, and whatever was made quickly is made again after anything is written: how many a list holds, which is a thousandth of a second here and seconds there. And `lasts` says how old it may get where the clock itself changes it, such as what was paid in the last day. A list whose questions go by much that changes all day, such as how every task there is stands, says by itself every number it follows (`names`) and whose name and picture it shows (`shows`), as the tasks of a member do. The head of `memory.js` says all of it.
Never read a copy again by the clock alone. An intent itself, and who may read what, are asked of the database each time (`q`). While one page is put together, the same question is asked of the database once.

#KeepInMemoryWhatEveryPageAsksFor @Skills @MENCH @BackgroundView
