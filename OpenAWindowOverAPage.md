# Open a window over a page so that one press shows one window

Whenever a press is to open a window over the page.

Every window is a `<dialog>` shown with `showModal()`, and `page/onewindow.js` keeps https://mench.com/OpenOneWindowAtATime for all of them. A window shown while another is open closes the other, unless it was asked for from inside it (a confirmation or a step, which stays above it).
A function that reads from the server before it shows its window is handed to `windowOnce` on the line above its declaration (`menuEdit = windowOnce(menuEdit);`): the press shows the loading window at once, and a second press while the first is on its way does nothing. Never show a window from a click after an `await` without it.

#OpenAWindowOverAPage @Skills @MENCH @Interface
