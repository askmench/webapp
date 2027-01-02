// What somebody else changed meanwhile, shown to whoever comes second (page/newer.js). What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), test = require('node:test'), src = fs.readFileSync(path.join(__dirname, 'newer.js'), 'utf8');
// the sheet as it was drawn, what stood in the page by then, and a press of one of its buttons, of the page around it or of Escape
function page() {
  const p = { focused: '', open: 0 }, esc = s => String(s ?? '').replace(/</g, '&lt;'), on = {}, sheet = { setAttribute: (k, v) => { p.label = v; }, addEventListener: (what, fn) => { on[what] = fn; }, showModal: () => { p.open++; }, close: () => { p.open--; }, remove: () => { p.gone = true; }, querySelector: sel => ({ focus: () => { p.focused = sel; } }) }, say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift());
  const { newerAsk } = new Function('document', 'esc', 'n', 'Tx', 'Hx', 'tmStamp', "'use strict';\n" + src + '\n  return { newerAsk };')({ createElement: () => sheet, body: { appendChild() {} } }, esc, String, say, (h, t, ...v) => esc(say(h, t, ...v)), () => 'Jan 1, 9:41 PM');
  const press = which => on.click({ target: { closest: () => ({ dataset: { nw: which } }) } });
  return Object.assign(p, { sheet, newerAsk, press, beside: () => on.click({ target: Object.assign(sheet, { closest: () => null }) }), escape: () => on.cancel({ preventDefault() {} }), words: () => sheet.innerHTML.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|') });
}
const NEWER = { v: 77, by: { id: 5, handle: 'Ana', name: 'Ana' }, own: false, at: '2027-01-02T05:41:00.000Z', apart: [{ field: 'text', theirs: 'The key is <b>here</b>', mine: '' }] };

test('both are shown, each under whose it is, and the answer says what was seen', async () => {
  for (const [which, says] of [['mine', { seen: 77, stands: 'mine' }], ['theirs', { seen: 77, stands: 'theirs' }], ['', null]]) {
    const p = page(), asked = p.newerAsk(NEWER); assert.strictEqual(p.open, 1); assert.match(p.label, /^Ana changed this too, Jan 1/); assert.ok(p.words().includes('|Ana|The key is &lt;b>here&lt;/b>|You|Taken out|'), p.words()); assert.strictEqual(p.focused, '[data-nw=""]', 'to go on writing is what a key by itself does');
    p.press(which); assert.deepStrictEqual([await asked, p.open, p.gone], [says, 0, true]);
  }
});
test('with a name for each place; changed by themselves it says so', async () => {
  const p = page(); p.newerAsk({ ...NEWER, own: true, apart: [{ field: 'name', theirs: 'Loft', mine: 'The loft' }] }, { names: { name: 'Name', bio: 'About' } }); assert.match(p.label, /^You changed this somewhere else too/); assert.ok(p.words().includes('|Name|Before|Loft|Now|The loft|') && p.words().includes('Keep what stands there'), p.words());
});
test('a field that was set says its two values in words, and looking away leaves what stands there', async () => {
  const how = { set: true, says: (x, side) => 'the ' + x[side] + 'th' }, p = page(), asked = p.newerAsk({ ...NEWER, apart: [{ field: 'due', theirs: '6', mine: '7' }] }, how); assert.ok(p.words().includes('|Ana|the 6th|You|the 7th|') && !/Go on writing|The rest of both|\|due\|/.test(p.words()), p.words()); assert.strictEqual(p.focused, '[data-nw="theirs"]');
  p.beside(); assert.strictEqual(await asked, null); const other = page(), write = other.newerAsk(NEWER); other.beside(); assert.strictEqual(other.open, 1, 'of a text, a press beside it loses nothing'); other.escape(); assert.deepStrictEqual([await write, other.open], [null, 0]);
});
