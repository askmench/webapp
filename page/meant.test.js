// https://mench.com/@44403 New
// The names in what is being written that have no @ before them, on the page (page/meant.js): what is ticked, what is asked, and the lines that are written for them. How they are shown where the intent is read: page/markdown.test.js.
// Run: node page/meant.test.js  What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.stack); process.exitCode = 1; } };
const src = fs.readFileSync(path.join(__dirname, 'meant.js'), 'utf8'), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// a box in its form, with the line for its names under it
function page(answer = () => ({ ok: true, names: [] })) {
  const on = {}, asked = [], timers = [], box = { html: '', hidden: true, dataset: {} }, form = { querySelector: s => (s === '[data-meant]' ? box : s === 'textarea' ? ta : null) }, ta = { value: '', form, isConnected: true, id: 'ta' }, planned = [];
  const stubs = { ME: { id: 1 }, document: { addEventListener: (k, f) => { on[k] = f; } }, low: s => String(s).toLowerCase(), esc, rxSafe: s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), icon: k => '[' + k + ']', avatar: u => '<i>' + u.name + '</i>', shortOf: t => ({ text: t }), Hx: (h, t, ...v) => t.replace('{}', v[0]), Tx: (h, t) => t,
    drawIn: (el, html) => { el.html = html; }, post: async (url, body) => { asked.push([url, body]); return answer(body); }, atOnce: c => { asked.push([c.to, c.body]); c.show(true); return { no: () => c.show(false) }; }, late: n => planned.push(n), setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: k => { timers[k - 1] = null; }, refsOf: k => new Set(k) };
  const M = new Function(...Object.keys(stubs), src + '\nreturn { meantTake, meantSoon, meantLines, meantSaid };')(...Object.values(stubs));
  const press = d => on.click({ target: { closest: () => ({ dataset: d, closest: () => form, getAttribute: () => d.pressed || null }) }, preventDefault() {}, stopPropagation() {} });
  return { ...M, ta, box, asked, planned, press, tick: async () => { for (const f of timers.splice(0)) if (f) await f(); }, chips: () => [...box.html.matchAll(/data-mn="([^"]*)" data-h="([^"]*)"[^>]*aria-pressed="(true|false)"/g)].map(m => m[1] + ' ' + m[2] + (m[3] === 'true' ? ' on' : '')), says: () => box.html.replace(/<[^>]*>/g, '') };
}
const NAMES = [{ says: 'Airbnb', on: true, of: [{ h: 'Airbnb', t: 'Airbnb', cover: 'x' }] }, { says: 'Paris', of: [{ h: 'Paris', t: 'Paris', a: 'Capital of France' }, { h: 'ParisTX', t: 'Paris', a: 'City in Texas' }] }, { says: 'Nadine', of: [{ h: 'Nadine', t: 'Nadine', tells: true }] }];

(async () => {
  await test('what is sure is ticked and written, and a question is written once it is answered', () => {
    const p = page(); p.ta.value = 'Nadine saw Airbnb in Paris'; p.meantTake(p.ta, NAMES); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb on', 'Paris Paris', 'Paris ParisTX', 'Nadine Nadine']); assert.ok(!p.box.hidden && /is told of it/.test(p.says()) && /Capital of France/.test(p.says()) && /What is “Paris”\?/.test(p.says()) && /Do you mean/.test(p.says()));
    assert.deepStrictEqual(p.meantLines(p.ta), ['@Airbnb "Airbnb"']); p.press({ mn: 'Paris', h: 'ParisTX', pressed: 'false' }); assert.deepStrictEqual(p.meantLines(p.ta), ['@Airbnb "Airbnb"', '@ParisTX "Paris"']); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb on', 'Paris ParisTX on', 'Nadine Nadine']); assert.ok(p.planned.includes('planSoon'), 'and the window New says how many links it writes');
    p.press({ mn: 'Airbnb', h: 'Airbnb', pressed: 'true' }); assert.deepStrictEqual(p.meantLines(p.ta), ['@ParisTX "Paris"']); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb', 'Paris ParisTX on', 'Nadine Nadine'], 'one that is let go stays where it stood');
    p.meantTake(p.ta, NAMES); assert.deepStrictEqual(p.meantLines(p.ta), ['@ParisTX "Paris"'], 'and what was said of it holds when the names are asked for again');
  });
  await test('a word that stays a word is told to Mench at once, and can be taken back', () => {
    const p = page(); p.ta.value = 'On Airbnb, with Nadine'; p.meantTake(p.ta, NAMES); p.press({ mnx: 'Nadine' }); assert.deepStrictEqual(p.asked, [['/api/names', { stays: 'Nadine' }]]); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb on']); assert.ok(/“Nadine” stays a word from now on\.Undo/.test(p.says()));
    p.meantTake(p.ta, [NAMES[0]]); assert.ok(/stays a word from now on/.test(p.says()), 'it goes on saying so, though it is no longer among the names'); p.press({ mnback: 'Nadine' }); assert.deepStrictEqual(p.asked[1], ['/api/names', { stays: 'Nadine', off: true }]); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb on', 'Nadine Nadine']);
  });
  await test('nothing is written for words that are gone, nor for what the text references by itself', () => {
    const p = page(); p.ta.value = 'On Airbnb'; p.meantTake(p.ta, NAMES); p.ta.value = 'On @Airbnb, which is Airbnb'; assert.deepStrictEqual(p.meantLines(p.ta), []); p.ta.value = 'On Vrbo'; assert.deepStrictEqual(p.meantLines(p.ta), []); p.meantTake(p.ta, NAMES); assert.ok(p.box.hidden); assert.deepStrictEqual(p.meantLines(null), []);
  });
  await test('the names are asked for once the typing rests, with what the box says of itself, and a late answer is none', async () => {
    const p = page(b => ({ ok: true, names: /Airbnb/.test(b.text) ? [NAMES[0]] : [] })); p.ta.value = 'On Airb'; p.meantSoon(p.ta); p.ta.value = 'On Airbnb'; p.meantSoon(p.ta, () => ({ space: 'Crew' })); await p.tick(); assert.deepStrictEqual(p.asked, [['/api/names', { text: 'On Airbnb', space: 'Crew' }]]); assert.deepStrictEqual(p.chips(), ['Airbnb Airbnb on']);
    p.ta.value = ''; p.meantSoon(p.ta); await p.tick(); assert.ok(p.box.hidden && p.asked.length === 1, 'an empty box asks nothing');
    // whoever asked is told once the names stand there, and never for an answer that came too late
    const then = []; p.ta.value = 'On Airbnb'; p.meantSoon(p.ta, null, () => then.push(p.chips().length)); await p.tick(); assert.deepStrictEqual(then, [1]); p.meantSoon(p.ta, null, () => then.push('late')); p.ta.value = 'On'; p.meantSoon(p.ta); await p.tick(); assert.deepStrictEqual(then, [1]);
  });
  await test('a box whose form says what its words name in a line of its own shows the questions alone, and writes what is ticked all the same', () => {
    const p = page(); p.box.dataset.meant = 'asks'; p.ta.value = 'Nadine saw Airbnb in Paris'; p.meantTake(p.ta, NAMES);
    assert.ok(!/Links to/.test(p.says()) && /What is “Paris”\?/.test(p.says()) && !p.box.hidden); assert.deepStrictEqual([p.chips(), p.meantLines(p.ta)], [['Paris Paris', 'Paris ParisTX', 'Nadine Nadine'], ['@Airbnb "Airbnb"']]);
    p.ta.value = 'Airbnb alone'; p.meantTake(p.ta, NAMES); assert.ok(p.box.hidden, 'with nothing to ask it shows nothing'); assert.deepStrictEqual(p.meantLines(p.ta), ['@Airbnb "Airbnb"']);
  });
  if (!process.exitCode) console.log('names as they are typed, on the page: ' + passed + ' tests passed');
})();
