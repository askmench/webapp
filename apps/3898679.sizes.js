// @ts-check
// How wide and how close things stand on every page, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* Each size is a number on Mench (numbers.js), under @MenuSizes or @PageLimits, and has a name in the stylesheet: @WidthOfTheLeftMenu is var(--menu).
   web/styles.css says them once, at its head, as they were on the day each was written, and the server writes Mench's over them as it sends the sheet (`dress`). So one that
   is changed on Mench is on every open page a moment later, as a color is, and the page asks the sheet for the two it needs itself (sideSaid, page/shell.js).
   Each is held between two ends: a slip of the hand makes no page on which it could not be put right.

     dress(css)   the sheet with the sizes of now in it
     mark()       another one when one of them changed, so that a browser takes the sheet anew */
const SAID = require('../numbers')({ page: 'WidthOfAPage', wide: 'WidthOfAWidePage', menu: 'WidthOfTheLeftMenu', slim: 'WidthOfTheMinimizedMenu', entry: 'HeightOfAMenuEntry', finger: 'HeightOfAMenuEntryForAFinger',
  icons: 'IconsInTheBarOfAPhone', tasks: 'WidthOfTheListInTasks', messages: 'WidthOfTheListInMessages' });
/** what the sheet calls each, what it is measured in there, and the two ends @type {Record<string, [string, string, number, number]>} */
const OF = { page: ['--page', 'px', 600, 9999], wide: ['--wider', 'px', 600, 9999], menu: ['--menu', 'px', 160, 480], slim: ['--slim', 'px', 64, 160], entry: ['--entry', '', 18, 60], finger: ['--entry-finger', '', 24, 72],
  icons: ['--icons', '', 3, 12], tasks: ['--in-tasks', 'px', 160, 560], messages: ['--in-messages', 'px', 160, 560] };

/** { its name in the sheet: what it says there }. Until Mench is read none is known, and the sheet stays as it is written */
const now = () => { const out = new Map(); try { for (const [k, [name, unit, least, most]] of Object.entries(OF)) { const n = Number(SAID[k]); out.set(name, Math.min(most, Math.max(least, unit ? Math.round(n) : Math.round(n * 10) / 10)) + unit); } } catch (e) { return new Map(); } return out; };
/** @param {string} css */
const dress = css => { const of = now(); return css.replace(/(--[a-z-]+): [\d.]+(?:px)?;/g, (was, name) => (of.has(name) ? name + ': ' + of.get(name) + ';' : was)); };
const mark = () => require('crypto').createHash('sha256').update([...now()].join()).digest('hex').slice(0, 6);
module.exports = { OF, now, dress, mark };
