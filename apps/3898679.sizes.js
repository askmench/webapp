// @ts-check
// How wide and how close things stand on every page, how large its text is and how round its corners are, as Mench says it. What Mench is, in full: https://mench.com/about
'use strict';
/* Each size is a number on Mench (numbers.js), under @MenuSizes, @PageLimits, @TextSizes or @CornerSizes, and has a name in the stylesheet: @WidthOfTheLeftMenu is var(--menu), @SizeOfSmallText var(--t-small), @CornerOfACard var(--r-card).
   web/styles.css says them once, at its head, as they were on the day each was written, and the server writes Mench's over them as it sends the sheet (`dress`). So one that
   is changed on Mench is on every open page a moment later, as a color is, and the page asks the sheet for what it needs itself (sideSaid, page/shell.js).
   The width of a phone and that of a tablet, at which the left menu becomes the bar at the foot and its icons, stand in no var(): every sheet is written for the two it was written for,
   `@media (max-width: 690px)` and `(min-width: 691px)` for the one, 960 and 961 for the other, and is sent with those of now. The page asks the sheet which of them its window is (screenIs, page/start.js).
   None goes below or beyond a share of what it was on the day it was written (@LeastOfEachSize, @MostOfEachSize): a slip of the hand makes no page on which it could not be put right. A corner can be anything, from none at all: nobody is kept from a button by its corners.

     dress(css)   a sheet with the sizes of now in it
     mark()       another one when one of them changed, so that a browser takes the sheet anew */
const fs = require('fs'), path = require('path');
const SAID = require('../numbers')({ page: 'WidthOfAPage', wide: 'WidthOfAWidePage', menu: 'WidthOfTheLeftMenu', slim: 'WidthOfTheMinimizedMenu', entry: 'HeightOfAMenuEntry', finger: 'HeightOfAMenuEntryForAFinger',
  icons: 'IconsInTheBarOfAPhone', tasks: 'WidthOfTheListInTasks', messages: 'WidthOfTheListInMessages', phone: 'WidthOfAPhone', tablet: 'WidthOfATablet',
  't-smallest': 'SizeOfTheSmallestText', 't-tiny': 'SizeOfTinyText', 't-label': 'SizeOfALabel', 't-fine': 'SizeOfFinePrint', 't-small': 'SizeOfSmallText', 't-medium': 'SizeOfMediumText', 't-normal': 'SizeOfNormalText', 't-body': 'SizeOfBodyText', 't-lead': 'SizeOfALeadingLine', 't-name': 'SizeOfAName', 't-title': 'SizeOfATitle', 't-headline': 'SizeOfAHeadline', 't-large': 'SizeOfLargeText', 't-huge': 'SizeOfHugeText', 't-largest': 'SizeOfTheLargestText',
  'r-line': 'CornerOfALine', 'r-mark': 'CornerOfAMark', 'r-small': 'CornerOfASmallBox', 'r-row': 'CornerOfARow', 'r-field': 'CornerOfAField', 'r-card': 'CornerOfACard', 'r-window': 'CornerOfAWindow', 'r-button': 'CornerOfAButton' }), ENDS = require('../numbers')({ least: ['LeastOfEachSize', .01], most: ['MostOfEachSize', .01] });
/** what the sheet calls each @type {Record<string, string>} */
const OF = { page: '--page', wide: '--wider', menu: '--menu', slim: '--slim', entry: '--entry', finger: '--entry-finger', icons: '--icons', tasks: '--in-tasks', messages: '--in-messages', phone: '--phone', tablet: '--tablet', ...Object.fromEntries(Object.keys(SAID).filter(k => /^[tr]-/.test(k)).map(k => [k, '--' + k])) };
const SIZE = /(--[a-z-]+): ([\d.]+)(px)?;/g, WRITTEN = new Map([...fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8').matchAll(SIZE)].map(m => [m[1], { n: Number(m[2]), unit: m[3] || '' }]));      // on the day each was written, as the head of the sheet has it

/** { its name in the sheet: what it says there }. Until Mench is read none is known, and the sheet stays as it is written */
const now = () => { const out = new Map(); try { const least = Math.min(1, ENDS.least), most = Math.max(1, ENDS.most);
  for (const [k, name] of Object.entries(OF)) { const { n, unit } = WRITTEN.get(name) || { n: 0, unit: '' }, at = /^r-/.test(k) ? Number(SAID[k]) : Math.min(n * most, Math.max(n * least, Number(SAID[k]))); out.set(name, (unit && !/^t-/.test(k) ? Math.round(at) : Math.round(at * 10) / 10) + unit); } } catch (e) { return new Map(); } return out; };
/** @param {string} css */
const dress = css => { const of = now(), ends = new Map([OF.phone, OF.tablet].filter(name => of.has(name)).map(name => [(WRITTEN.get(name) || { n: 0 }).n, parseInt(of.get(name), 10)]));
  return css.replace(SIZE, (was, name) => (of.has(name) ? name + ': ' + of.get(name) + ';' : was))
    .replace(/@media[^{]*/g, when => when.replace(/(max|min)(-width: ?)(\d+)px/g, (was, end, is, px) => { const past = end === 'min' ? 1 : 0, n = ends.get(Number(px) - past); return n ? end + is + (n + past) + 'px' : was; })); };
const mark = () => require('crypto').createHash('sha256').update([...now()].join()).digest('hex').slice(0, 6);
module.exports = { OF, now, dress, mark };
