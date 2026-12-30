// https://mench.com/@7937350 Pictures From Elsewhere
// Tests for which picture an intent loads by itself (the page's code, picOurs and picWaits): only one Mench keeps, or one a connector
// made for pictures lends. The functions are cut out of the page's code. Run: node page/pictures.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert');
const src = require('../pageparts').code(), i = src.indexOf('  const picOurs = u => {'), j = src.indexOf("  document.addEventListener('click', e => {\n    const b = e.target.closest('[data-picwait]')", i);
assert(i > 0 && j > i, 'they are in app.js, before the press that loads one');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), LEGEND = { pics: ['https://mench.s3.us-west-2.amazonaws.com/m/', 'giphy.com'] };
const { picOurs, picWaits } = new Function('LEGEND', 'location', 'esc', 'icon', 'isVideo', 'Hx', src.slice(i, j) + '; return { picOurs, picWaits };')(LEGEND, { hostname: 'mench.com' }, esc, k => '<i>' + k + '</i>', u => /\.(mp4|webm|mov)(\?|$)/i.test(u), (id, t, ...a) => t.replace('{}', a[0]));
let n = 0; const is = (u, want) => { assert.strictEqual(picOurs(u), want, u); n++; };
for (const u of ['https://mench.com/uploads/ab.png', 'https://mench.s3.us-west-2.amazonaws.com/m/ab.jpg', 'https://media4.giphy.com/media/x/giphy.gif?cid=1', 'https://giphy.com/a.gif']) is(u, true);
for (const u of ['https://evil.example/p.png?d=SECRET', 'https://mench.s3.us-west-2.amazonaws.com.evil.example/m/a.png', 'https://mench.s3.us-west-2.amazonaws.com/other/a.png', 'https://notgiphy.com/a.gif', 'https://giphy.com.evil.example/a.gif', 'https://evil.example/giphy.com/a.gif', 'https://mench.com.evil.example/a.png', 'https://mench.com@evil.example/a.png', 'https://res.cloudinary.com/evil/image/upload/SECRET.png', 'no address']) is(u, false);
const html = picWaits('https://www.evil.example/p.png?d="><script>'), film = picWaits('https://evil.example/b.mp4');
assert(!/<img|<video|src=/.test(html + film), 'nothing is asked for until it is pressed'); assert(/Show the picture from evil\.example/.test(html) && /Show the video from evil\.example/.test(film) && !/<script>/.test(html)); n += 2;
LEGEND.pics = undefined; is('https://media.giphy.com/a.gif', false);
console.log('pictures: ' + n + ' checks passed');
