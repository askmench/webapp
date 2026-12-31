// The value of a field in the words of an intent (page/fieldvalues.js): said as a person says it, as it was written where it is not what the field holds, and pressed to be changed only by whoever may.
// Run: node page/fieldvalues.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a >= 0 && b > a, from + ' is not there'); return src.slice(a, b); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), low = s => String(s || '').toLowerCase(), Tx = (h, t, ...a) => { let k = 0; return t.replace(/\{\}/g, () => a[k++]); }, n = (v, d) => Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const V = new Function('esc', 'low', 'icon', 'Tx', 'Hx', 'menuSay', 'termSays', read('fieldvalues.js') + '\nreturn { fieldOf, whenOf, whenSays, whenFar, whenBoth, numberSays, valueSays, valueHtml, fieldLine, turned, turnedIn, editsOf, webBox, SET_KINDS };')(esc, low, () => '', Tx, Tx, (m, k) => ({ yes: 'Yes', no: 'No' })[k], t => t.value + ' ' + t.unit);
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const known = says => { const out = new Set(), at = new Map(); for (const k of says) { const [name] = k.split(' ', 1); out.add(name).add(low(name)); if (k.length > name.length) at.set(low(name), k.slice(name.length + 1)); } out.at = at; return out; };
const bare = h => h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), day = add => { const d = new Date(); d.setDate(d.getDate() + add); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

test('what a field holds stands behind its name, and the address of a page there is no field', () => {
  const k = known(['@DueDate :date hour', '@Price :decimal CAD', '@Page https://example.com', '@Ana']);
  assert.deepStrictEqual(['DueDate', 'duedate', 'Price', 'Page', 'Ana'].map(h => V.fieldOf(k, h)), [['date', 'hour'], ['date', 'hour'], ['decimal', 'CAD'], null, null]); assert.strictEqual(V.fieldOf(null, 'DueDate'), null);
});
test('the box for a web address takes what the server takes, with https:// or without', () => {
  const { web } = require('../apps/4592'), like = new RegExp('^(?:' + /pattern="([^"]+)"/.exec(V.webBox())[1] + ')$', 'v'), { url } = V.SET_KINDS;
  for (const v of ['instagram.com/ana', 'www.example.com', 'example.com/@ana?x=1', 'example.com:8080/a', 'https://example.com/a', 'HTTP://example.com']) { assert.ok(like.test(v) && url.ok(v), v); assert.strictEqual(url.put(v), web(v)); }
  for (const v of ['yes', 'ana@example.com', 'my page. Look', 'https://', '@ana', 'ftp://example.com']) assert.ok(!like.test(v) && !url.ok(v) && !web(v), v);
});
test('a day is said by its weekday, its hour where it has one, and how far away it is', () => {
  const says = v => { const w = V.whenOf(v); return w && V.whenSays(w); };
  assert.ok(/Thu.*Dec.*31.*2026/.test(says('2026-12-31')) && !/:/.test(says('2026-12-31')), says('2026-12-31')); assert.ok(/5:00|17:00/.test(says('2026-12-31 17:00'))); assert.ok(/PST$/.test(says('2026-07-05 21:00:00 PST')), 'a zone its writer named is said, and nothing is reckoned');
  assert.strictEqual(+V.whenOf('2027-01-10T20:15:00.000Z').at, Date.UTC(2027, 0, 10, 20, 15), 'an exact moment is told by the clock of whoever reads'); for (const v of ['next Friday', '2026-02-30', '2026-12', '']) assert.strictEqual(V.whenOf(v), null, v);
  const far = add => V.whenFar(V.whenOf(day(add))); assert.deepStrictEqual([far(0), far(1), far(-1), far(3), far(28), far(120), far(-60), far(500)], ['today', 'tomorrow', 'yesterday', 'in 3 days', 'in 4 weeks', 'in 4 months', '2 months ago', '']);
  assert.ok(/<time datetime="2026-12-31">/.test(V.whenBoth('2026-12-31'))); assert.strictEqual(V.whenBoth('soon'), '');
});
test('a number says what it counts, and what is not what its field holds is said as it was written', () => {
  const says = (F, v) => (V.valueSays(F.split(' '), v) || {}).text;
  assert.deepStrictEqual([says('decimal', '1130'), says('decimal', '11300'), says('decimal', '0.05'), says('decimal min', '95'), says('decimal CAD', '1130'), says('decimal', '1.2.3'), says('decimal', '12345678901234567')], ['1130', '11,300', '0.05', '95 min', '1130 CAD', undefined, undefined]);
  const term = new Function('Tx', cut(read('alike.js'), '  const termSays = ', '  // the address of an app') + ' return termSays;')(Tx); assert.deepStrictEqual([['1130', 'CAD'], ['112.5', 'CAD'], ['0.00042', 'USD'], ['-25', 'CAD'], ['95', 'min'], ['45', 'min'], ['', 'CAD'], ['soon', 'CAD']].map(([value, unit]) => term({ value, unit })), ['1,130 CAD', '112.50 CAD', '0.00042 USD', '-25 CAD', '95 min (1 h 35 min)', '45 min', '', 'soon']);
  assert.deepStrictEqual([says('percent', '45'), says('boolean', 'YES'), says('boolean', 'maybe'), says('text', 'by the window'), says('date', 'next Friday')], ['45%', 'Yes', undefined, undefined, undefined]);
  const at = (F, v) => V.valueSays([F], v).to; assert.deepStrictEqual([says('url', 'https://www.example.com/a/'), at('url', 'https://www.example.com/a/'), at('email', 'ana@example.com'), at('phone', '+1 (604) 555-0123')], ['example.com/a', 'https://www.example.com/a/', 'mailto:ana@example.com', 'tel:+16045550123']);
  assert.strictEqual(V.valueSays(['url'], 'javascript:alert(1)'), null); assert.ok(!/<b>/.test(V.valueHtml(V.valueSays(['email'], '"<b>"@example.com')))); assert.ok(says('url', 'https://example.com/' + 'a'.repeat(90)).length === 48);
});
test('whoever only reads is shown the value, and has nothing to press', () => {
  const line = (F, v) => V.fieldLine('@X', F.split(' '), 'X', v, 0, ''); assert.ok(bare(line('decimal CAD', '5')) === '@X 5 CAD' && !/<button|data-fv/.test(line('decimal CAD', '5')));
  for (const [F, v] of [['date', 'next Friday'], ['date', ''], ['text', 'by the window'], ['one Currency Currency', ''], ['on', '']]) assert.strictEqual(line(F, v), '', F + ': drawn as any other line'); assert.strictEqual(V.fieldLine('@X', ['text'], 'X', 'cut off her…', 0, 'Tag'), '', 'cut off for a preview');
});
test('whoever may change the intent presses the value, and what it said goes along', () => {
  const line = (F, v, nth = 0, row = 4) => V.fieldLine('@X', F.split(' '), 'X', v, nth, 'Tag', row);
  assert.ok(/<button type="button" class="fv" data-fv="X" data-nth="1" data-was="2026-12-31" data-kind="date hour" aria-haspopup="dialog"/.test(line('date hour', '2026-12-31', 1))); for (const F of ['date', 'url', 'text']) assert.strictEqual(line(F, ''), '', 'a line that only names a field is a reference like any other');
  assert.ok(/class="fv of"[^>]* aria-haspopup="menu"/.test(line('one PriceCountedBy Counted By', '')) && bare(line('one PriceCountedBy Counted By', '')) === '@X Counted By', 'a choice says which setting it answers, by its name');
  assert.ok(/role="switch" aria-checked="true"[^>]* data-row="4"/.test(line('on', '')) && /class="fvl off".*aria-checked="false"/.test(line('off', '')));
  assert.ok(/^<div class="fvl words">/.test(line('text', 'by the window')) && /<span class="fvt">by the window<\/span> <button/.test(line('text', 'by the window')), 'words are read as the text around them, and a pen stands behind them'); assert.ok(/<a href="https:\/\/example\.com\/a"/.test(line('url', 'https://example.com/a')) && /class="fvx"/.test(line('url', 'https://example.com/a')));
  assert.ok(/data-was="&quot;&lt;i&gt;&quot;"/.test(line('text', '"<i>"')) && !/<i>/.test(line('text', '<i>'))); assert.ok(!/data-fv/.test(line('date', '2026-12-31 with @Ana')), 'a line that names anything else is changed in the Editor');
});
test('a setting that was turned off stays in its place, with as many of them as there are', () => {
  const base = ['Pick', '@Multi', '@Min 1', '#Soup'], rows = (off, k = known(['@Multi'])) => { V.turned.set('eat', off); const r = [...base]; V.turnedIn('Eat', r, k); return [r, k]; };
  const [both, k] = rows([{ field: 'Required', row: 2, at: 3 }, { field: 'PerStart', row: 4, at: 5 }]); assert.deepStrictEqual(both, ['Pick', '@Multi', '@Required', '@Min 1', '@PerStart', '#Soup']); assert.deepStrictEqual([V.fieldOf(k, 'Required'), V.fieldOf(k, 'perstart'), k.has('@required')], [['off'], ['off'], true]);
  assert.deepStrictEqual(rows([{ field: 'Required', row: 2, at: 3 }], known(['@Required :on']))[0], base, 'one that the intent has again is not said twice'); assert.deepStrictEqual(rows([{ field: 'Required', row: 9, at: 9 }])[0], base, 'nor one whose place was cut off');
  assert.deepStrictEqual([V.editsOf({ hashtag: 'Eat' }), V.editsOf({ hashtag: 'Other' }), V.editsOf({ hashtag: 'Other', edits: true })], ['Eat', '', 'Other'], 'an intent whose last field was turned off is still theirs to change'); V.turned.clear();
});
test('the Editor opens what fits each kind, and every kind of value has a way to be changed', () => {
  const page = read('../apps/31911.page.js'), kinds = Object.values(require('../apps/4592').KIND), typed = read('fieldvalues.js').split('  const SET_KINDS = {')[1]; assert.ok(/kind === 'date' \|\| kind === 'time'\) return feDay/.test(page) && /kind === 'boolean'\) return feMenu/.test(page) && /kind === 'one'\) return feChoice/.test(page) && /kind === 'on' \|\| kind === 'off'\) return feTurn/.test(page));
  for (const k of kinds.filter(k => !['date', 'time', 'boolean'].includes(k))) assert.ok(new RegExp('^    ' + k + ': ', 'm').test(typed), k + ' is typed by SET_KINDS');
});
console.log('the value of a field: ' + passed + ' tests passed');
