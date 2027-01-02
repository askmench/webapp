# Keep a search and its filters in the address, and say in red when nothing fits

Whenever a page has a search box or a filter, or a list on it can come out empty.

What somebody types or chooses on a page goes into its address, so the page opens on the same when it is loaded again, and for whoever is sent the link. One shared part does it, `page/narrow.js`. Say once, as the code of the app comes, what narrows its page:

`narrows('listings', { in: state, redraw: drawAgain, keys: { q: {}, tag: { says: v => … }, genie: { base: 'on', says: v => … }, sort: { wide: null } } })`

- `q` is what is typed. It stands after the # of the address, which no browser sends to a server: never put typed words after the ?.
- `base` is what the page begins with. The address leaves it out.
- `says` is the filter in words, as the red box names it: "Genie status: On".
- `wide: null` is for what hides nothing, such as an order.
- The head of the file says the rest: a value that is no single word, one the app keeps in its address already, one that is not always in play.

Where the list comes out empty, write `nothingFits() || empty(…)`. It gives a red box that says which words and which filters hide everything, each with a press that takes it off, and it gives nothing where nothing is narrowed. A page that keeps its filters in its own way calls `fitBox()`.

What an address says somebody can keep under a name (`page/keptviews.js`): the mark for it comes by itself into every search box of a page. A page with filters and no search box says where it stands, with `data-viewsat`, and one that keeps its filters in its own way says them in words with `viewWords`.

A search box in a window that closes needs none of this. `page/narrow.test.js` lists those, and fails for any other page with a search box that says nothing.

#KeepASearchInTheAddress @Skills @MENCH @Interface
