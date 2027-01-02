// The numbers an app goes by, where the line over it is opened (skPlay in 7704290.page.js): each with what it decides, how much it is, and the menu of the link it stands by.
// Run: node apps/7704290.page.numbers.test.js . What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '7704290.page.js'), 'utf8'), part = src.slice(src.indexOf('  const skPlay = '), src.indexOf('  /* A skill or a rule somebody shares'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), menus = [];
const on = { esc, n: String, W: h => (h === 'NumbersThatDecide' ? 'Numbers That Decide' : h), H: h => h, Hx: (k, t) => t, icon: () => '', given: () => false, appOn: () => '/apps/@tasks', menuSay: (m, k) => k, skLines: its => '<ul>' + its.length + '</ul>', skIsLoop: x => x.loop, skIsGoal: x => x.goal, skChip: () => '', dd: (kind, c) => { menus.push([kind, c]); return '<span class="dd"></span>'; } };
vm.runInNewContext(part + '\nthis.skPlay = skPlay;', on);

const NUMS = [{ handle: 'LinesOfADay', name: 'Lines of a <Day>', about: 'How many lines each part reads.', value: '300', link: '77', list: { handle: 'PageLimits', name: 'Page Limits' } }, { handle: 'LinesShownOfADay', name: 'Lines Shown', about: '', value: '8', link: '78' }];
const html = on.skPlay({ rows: [], runs: [], numbers: NUMS }, 'tasks'), text = html.replace(/<[^>]*>/g, '|').replace(/\|+/g, '|');
assert.ok(text.startsWith('|Numbers That Decide |2|Lines of a &lt;Day&gt;|300|How many lines each part reads.|Lines Shown|8|'), text);
assert.deepStrictEqual(JSON.parse(JSON.stringify(menus)), [['entityLink', { entity: 'LinesOfADay', link: '77', between: true, ours: true }], ['entityLink', { entity: 'LinesShownOfADay', link: '78', between: true, ours: true }]], 'each is changed from the menu of its link, by whoever may');
assert.ok(/href="\/@LinesOfADay"/.test(html) && (html.match(/<li class="row">/g) || []).length === 2);
// an app with skills and no numbers has no such part, and one that was answered before the numbers came goes on as it was
for (const r of [{ rows: [{ tag: 'A' }], runs: [] }, { rows: [{ tag: 'A' }], runs: [], numbers: [] }]) assert.ok(!/sknums/.test(on.skPlay(r, 'tasks')));
console.log('numbers in play: 3 tests passed');
