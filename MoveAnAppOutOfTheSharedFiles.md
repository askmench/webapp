# Move an app out of the shared files, one at a time, with no change in what the site does

Whenever work on an app finds its code in a file that several apps share.

`server.js` still holds much that belongs to single apps. Moving it is ordinary work.

- On the page, a run of statements that only one app uses moves to `apps/<id>.page.js`: cut the file at the end of a statement, and list the new part in `page/order.json` at the same place in the order. The joined program must stay the same, statement for statement. A screen is `views.<name> = async () => { … }` in its app's part (`views` is made in `page/start.js`).
- On the server, a group of functions moves to `apps/<id>.js` as a function handed what it reads from `server.js` (see `apps/44348.js`).

`names.test.js` fails where a file uses a name it does not declare, `page/bring.test.js` where a part of the page says a name of an app whose code may not have come, and `handed.test.js` where it asks another file, or what it is handed, for a function that is not there. Run `npm test`, then start the server on a development copy and compare what it answers before and after.

#MoveAnAppOutOfTheSharedFiles @Skills @MENCH @Marketplace
