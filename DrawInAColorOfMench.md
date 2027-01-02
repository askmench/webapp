# Draw in a color of Mench, so every screen follows when it changes

Whenever something on screen or in an email is given a color.

Every color is an entity under @Colors, and how it looks is the value of the link that places it there: `#1f6bff, #5b93ff`, on a light page and on a dark one. Neither the sheet nor the page writes one: `apps/7888518.test.js` fails where one is.

- In `web/styles.css`, name it: `var(--blue)` is the entity born ColorBlue. A part of it is `color-mix(in srgb, var(--blue) 12%, transparent)`. White and black stand as they are over a picture and in a shadow.
- How large text is and how round a corner goes the same way: `font-size: var(--t-small)` is the size under @TextSizes that is called so, `border-radius: var(--r-card)` the corner under @CornerSizes, and no sheet writes either in pixels. `node tools/sizes.js --fix` puts the nearest name where one does.
- On the server, where there is no sheet (an email): `colors.of('blue')`.
- Use one there is. A new one is a line of `tray.js`, `{ handle: 'ColorTeal', name, cover, under: [['Colors', 17, '#0a7d7d, #4fc3c3']], bio }`, and one of `apps/7888518.test.json`.

#DrawInAColorOfMench @Skills @MENCH @Colors
