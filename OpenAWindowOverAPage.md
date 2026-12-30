# Open a window over a page so that one press shows one window

Whenever a press is to open a window over the page.

Every window is a `<dialog>` shown with `showModal()`, and `page/onewindow.js` keeps https://mench.com/OpenOneWindowAtATime for all of them. A window shown while another is open closes the other, unless it was asked for from inside it (a confirmation or a step, which stays above it).
A function that reads from the server before it shows its window is handed to `windowOnce` on the line above its declaration (`menuEdit = windowOnce(menuEdit);`): the press shows the loading window at once, and a second press while the first is on its way does nothing. Never show a window from a click after an `await` without it.
A window that an entry of a dropdown opens is named beside that entry in `OPENS` (`page/act.js`), and its code comes as the dropdown opens. What a window does as its form is saved stands in `saves`, under the name the form was made with (`saves.merge = async (form, d, btn) => …`): it closes the window and says what was done, or gives back in words what went wrong, which is said under the form.

#OpenAWindowOverAPage @Skills @MENCH @Interface
