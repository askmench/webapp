// Who can read a new intent, as the writing window has it (page/composer.js, page/writing.js): what a choice writes in the intent,
// what the intent's words say was chosen, the number on the button, and the line that says who that is. Run: node
// page/whoreads.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const composer = fs.readFileSync(path.join(__dirname, 'composer.js'), 'utf8'), writing = fs.readFileSync(path.join(__dirname, 'writing.js'), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const code = cut(composer, '  const privLine = ', '  const fullText = ') + cut(writing, '  const SPACEMANY = 13;', '  async function refDrop(');

const SPACES = [{ id: 1, handle: 'Ops', name: 'Operations', under: 0, used: 1, reach: { n: 6, in: 3, under: 2, above: 0, signed: 0, site: 1 } }, { id: 2, handle: 'Canada', name: 'Canada', under: 1, used: 9, reach: { n: 5, in: 2, under: 1, above: 2, signed: 0, site: 0 } },
  { id: 3, handle: 'Cleaning', name: 'Cleaning', under: 2, used: 4, reach: { n: 4, in: 1, under: 0, above: 3, signed: 0, site: 0 } }, { id: 4, handle: 'Camp', name: 'Camp', under: 0, used: 0, reach: { n: 845, in: 1, under: 0, above: 0, signed: 844, site: 0 } }, { id: 5, handle: 'Alone', name: 'Alone', under: 0, used: 0, reach: { n: 1, in: 1, under: 0, above: 0, signed: 0, site: 0 } }];
// the window: its words, its button, the line under it. `asked` answers what the server is asked
function open(text = '', { draft = {}, spaces = SPACES, asked = () => null, says = [] } = {}) {
  const el = () => ({ textContent: '', innerHTML: '', title: '', hidden: false, set: new Set(), classList: { toggle(c, on) { if (on) this.o.set.add(c); else this.o.set.delete(c); } }, closest() { return this.btn; }, querySelectorAll: () => [] });
  const all = {}; for (const k of ['wwhol', 'wwhon', 'wreach', 'btn']) { all[k] = el(); all[k].classList.o = all[k]; } all.wwhol.btn = all.btn;
  const ta = all.ta = { value: text, selectionStart: 0, selectionEnd: 0, form: { dataset: {} }, focused: 0, focus() { this.focused++; }, setSelectionRange() {} }, kept = [], on = {};
  const f = new Function('ME', 'draft', 'mySpaces', 'H', 'W', 'Tx', 'Hx', 'esc', 'icon', 'coverIcon', 'n', '$', 'post', 'ask', 'sure', 'grow', 'planSoon', 'closeSug', 'aiSync', 'sg', 'document', 'localStorage', 'menuKids', 'replyWord', 'replyIs', 'ready', code + '\nreturn { whoOf, whoPick, whoWord, whoDue, whoKept, whoMenu, whoSpacesList, reachSay, lockSync, spaceFind };');
  const fill = (s, vals) => { let i = 0; return s.replace(/\{\}/g, () => String(vals[i++])); }, tx = (h, s, ...v) => fill(require('../terms').plain(s), v);
  const w = f({ id: 1, handle: 'me', writes: says[0] || '' }, Object.assign({ edit: null, reply: '', who: '' }, draft), { list: spaces }, h => (h === 'OnlyThisTeam' ? 'OnlyThisSpace' : h), h => ({ OnlyThisTeam: 'Only this space', NewNotePublic: 'Public', NewNoteJustMe: 'Just me' })[h] || h, tx, tx, String, x => '<' + x + '>', () => '', x => Number(x).toLocaleString('en-US'), id => all[id] || null,
    (u, b) => { kept.push(b.who); return Promise.resolve({}); }, u => Promise.resolve(asked(u)), async () => true, () => {}, () => {}, () => {}, () => {}, {}, { addEventListener: (k, fn) => { (on[k] = on[k] || []).push(fn); }, querySelectorAll: () => [] }, { getItem: () => null }, () => [{ k: 'newnotepublic', name: 'Public', about: '' }, { k: 'newnotejustme', name: 'Just me', about: '' }, { k: 'workspaces' }], x => x, () => 'Reply');
  return { ...w, ta, kept, press: (sel, data) => on.click.forEach(fn => fn({ target: { closest: s => s.includes(sel) ? { dataset: data } : null }, preventDefault() {} })), sees: () => ({ button: (all.wwhol.textContent + ' ' + all.wwhon.textContent).trim(), line: all.wreach.hidden ? '' : all.wreach.innerHTML.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), much: all.wreach.set.has('much') }) };
}
let passed = 0; const list = [], test = (what, fn) => list.push([what, fn]);

test('a space, several spaces, and a space without the ones under it are lines of the intent, and are read back from them', async () => {
  const w = open('Hello'), is = (words, button, line, much) => { w.lockSync(w.ta.value); assert.strictEqual(w.ta.value, words); assert.deepStrictEqual(w.sees(), { button, line, much }); };
  await w.whoPick('@Canada'); is('Hello\n;@Canada', 'Canada · 5', '5 people can read it: 2 in Canada, 1 in a space under and 2 in spaces above Only this space', true);
  w.press('data-whoonly', {}); await 0; is('Hello\n;@Canada\n@OnlyThisSpace', 'Canada · 4', '4 people can read it: 2 in Canada and 2 in spaces above <check>'.replace(' <check>', '') + ' Only this space', false);
  w.press('data-whoonly', {}); await 0; is('Hello\n;@Canada', 'Canada · 5', '5 people can read it: 2 in Canada, 1 in a space under and 2 in spaces above Only this space', true);
  await w.whoPick('me'); is('Hello\n;@me', 'Just me', '', false); await w.whoPick('public'); is('Hello', 'Public', '', false);
  await w.whoPick('+@Canada'); is('Hello\n@Canada', 'Public · Canada', '', false); await w.whoPick('@Ops'); is('Hello\n;@Ops', 'Operations · 6', '6 people can read it: 3 in Operations, 2 in spaces under and 1 who administers the site Only this space', false);
});
test('a box adds a space or takes it out, and the last one taken out leaves the intent its writer\'s: never open to everyone', async () => {
  const w = open('Hello', { asked: u => (/to=Ops%2CCamp$/.test(u) ? { ok: true, n: 850, in: 4, under: 2, above: 0, signed: 844, site: 0 } : null) });
  w.press('data-whoadd', { whoadd: 'Camp' }); await 0; assert.strictEqual(w.ta.value, 'Hello\n;@Camp'); w.press('data-whoadd', { whoadd: 'Ops' }); await new Promise(r => setTimeout(r, 5));
  assert.strictEqual(w.ta.value, 'Hello\n;@Camp\n;@Ops'); assert.deepStrictEqual(w.sees(), { button: 'Operations, Camp · 850', line: '850 people can read it: 4 in these spaces, 2 in spaces under and 844 who signed up there Only these spaces', much: true }); assert.strictEqual(w.ta.focused, 0, 'the menu stays open: the caret is not taken to the words');
  for (const h of ['Camp', 'Ops']) { w.press('data-whoadd', { whoadd: h }); await 0; } assert.strictEqual(w.ta.value, 'Hello\n;@me'); assert.deepStrictEqual(w.kept, ['@Camp', '@Camp @Ops', '@Ops', 'me'], 'and each is where the next new intent starts');
});
test('the number says who can open the intent, one person or many, and the line stands out where most are in none of the spaces chosen', () => {
  const w = open(), of = h => { const x = SPACES.find(t => t.handle === h); return w.reachSay([x], x.reach); };
  assert.deepStrictEqual([of('Alone'), of('Camp'), of('Cleaning')], ['Only you can read this', '845 people can read it: 1 in Camp and 844 who signed up there', '4 people can read it: 1 in Cleaning and 3 in spaces above']);
  assert.strictEqual(w.reachSay([SPACES[0]], { n: 7, in: 7, under: 0, above: 0, signed: 0, site: 0 }), '7 people can read it, all in Operations');
  for (const [text, much] of [[';@Camp', true], [';@Ops', false], [';@Alone', false], [';@Cleaning', true]]) { const x = open('A\n' + text); x.lockSync(x.ta.value); assert.strictEqual(x.sees().much, much, text); }
});
test('a new intent starts as the last one did, on every device, with the spaces its writer is still in', () => {
  const w = open('', { says: ['@Canada @Gone !'], draft: { who: '@Canada @Gone !' } }); assert.strictEqual(w.whoKept(), '@Canada @Gone !'); w.lockSync(''); assert.strictEqual(w.sees().button, 'Canada · 4', 'said before a word is written');
  w.ta.value = 'H'; w.whoDue(); assert.strictEqual(w.ta.value, 'H\n;@Canada\n@OnlyThisSpace'); assert.deepStrictEqual(w.kept, ['@Canada !'], 'the space they left is forgotten');
  const gone = open('H', { draft: { who: '@Gone !' }, says: ['@Gone !'] }); gone.whoDue(); assert.strictEqual(gone.ta.value, 'H'); assert.deepStrictEqual(gone.kept, ['']);
});
test('a reply counts by the intent it answers: one that goes no further than its space is read by no more', () => {
  const keep = { lines: [';@Canada'], names: ['Canada'] }, a = open('', { draft: { reply: 'X', keep } }), b = open('', { draft: { reply: 'X', keep: { ...keep, stop: '@OnlyThisSpace' } } }), c = open('', { draft: { reply: 'X', keep: { ...keep, stop: '@OnlyWhoRunsTheSpace' } } });
  for (const x of [a, b, c]) x.lockSync(''); assert.deepStrictEqual([a.sees().button, b.sees().button, c.sees().button], ['Canada · 5', 'Canada · 4', 'Canada'], 'who runs a space is another number: none is said');
  assert.ok(!/Only this space/.test(b.sees().line), 'it is so already, and is not the reply\'s to change');
});
test('the menu: a space\'s number, the spaces under it one level down, and in many spaces the ones used most first', () => {
  const few = open(';@Cleaning').whoMenu(SPACES), row = h => few.slice(few.indexOf('data-whoof="' + h + '"')).split('</div>')[0];
  assert.ok(/data-who="@Canada"/.test(row('Canada')) && row('Canada').includes('<user>5') && /data-whoadd="Canada"/.test(row('Canada')) && /data-gopen="wspace2" aria-expanded="true"/.test(row('Canada')), 'the way down to the space chosen stands open'); assert.ok(/aria-checked="true" data-who="@Cleaning"/.test(row('Cleaning')) && !/data-gopen/.test(row('Cleaning')));
  assert.ok(!few.includes('wspaceq') && !few.includes('The ones you use most'), 'a few spaces are all seen at once');
  const many = [...SPACES, ...Array.from({ length: 12 }, (_, i) => ({ id: 20 + i, handle: 'T' + i, name: 'T' + i, under: 0, used: 0, reach: SPACES[4].reach }))], big = open('', { spaces: many }).whoMenu(many), top = big.slice(big.indexOf('The ones you use most'), big.indexOf('All your spaces'));
  assert.deepStrictEqual([...top.matchAll(/data-whoof="(\w+)"/g)].map(m => m[1]), ['Canada', 'Cleaning', 'Ops']); assert.ok(top.includes('<small>Operations › Canada</small>'), 'out of the tree, a space says which ones it is under'); assert.ok(big.includes('wspaceq') && !/data-gopen/.test(top));
  const now = open(';@T3\n;@Cleaning', { spaces: many }).whoMenu(many), first = now.slice(0, now.indexOf('The ones you use most')), then = now.slice(now.indexOf('The ones you use most'), now.indexOf('All your spaces'));
  assert.deepStrictEqual([first, then].map(x => [...x.matchAll(/data-whoof="(\w+)"/g)].map(m => m[1])), [['Cleaning', 'T3'], ['Canada', 'Ops']], 'the ones chosen stand first, to be taken out without a search');
});
(async () => { for (const [what, fn] of list) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what); console.error(e); process.exitCode = 1; } } console.log('who reads an intent: ' + passed + ' tests passed'); })();
