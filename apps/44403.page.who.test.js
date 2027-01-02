// https://mench.com/@44403 New
// Who can read a new intent, as the writing window has it (apps/44403.page.window.js, apps/44403.page.js): what a choice writes in the intent,
// what the intent's words say was chosen, the number on the button, and the line that says who that is. Run: node
// apps/44403.page.who.test.js What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const [win, writing, alike] = ['44403.page.window.js', '44403.page.js', '../page/alike.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8'));
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const numbers = require('../numbers.test.json'), code = '  const decides = h => (' + JSON.stringify({ SpacesBeforeASearch: numbers.SpacesBeforeASearch, SpacesOfferedFirst: numbers.SpacesOfferedFirst }) + ')[h];\n' + cut(alike, '  const spaceMany = ', '  const sapText = ') + cut(win, '  const privLine = ', '  const fullText = ') + cut(writing, '  const whoUnder = ', '  async function refDrop(');

const SPACES = [{ id: 1, handle: 'Ops', name: 'Operations', under: 0, used: 1, reach: { n: 6, in: 3, under: 2, above: 0, signed: 0, site: 1 } }, { id: 2, handle: 'Canada', name: 'Canada', under: 1, used: 9, reach: { n: 5, in: 2, under: 1, above: 2, signed: 0, site: 0 } },
  { id: 3, handle: 'Cleaning', name: 'Cleaning', under: 2, used: 4, reach: { n: 4, in: 1, under: 0, above: 3, signed: 0, site: 0 } }, { id: 4, handle: 'Camp', name: 'Camp', under: 0, used: 0, reach: { n: 845, in: 1, under: 0, above: 0, signed: 844, site: 0 } }, { id: 5, handle: 'Alone', name: 'Alone', under: 0, used: 0, reach: { n: 1, in: 1, under: 0, above: 0, signed: 0, site: 0 } }];
const MARKS = { ';@': 'entity', ':@': 'entity all', ',@': 'entity out', '.@': 'entity out all', ';#': 'intent', ':#': 'intent all', ',#': 'intent out', '.#': 'intent out all' };      // what Mench says each mark does (limits.js)
// the window: its words, its button, the line under it. `asked` answers what the server is asked
function open(text = '', { draft = {}, spaces = SPACES, asked = () => null, says = [] } = {}) {
  const el = () => ({ textContent: '', innerHTML: '', title: '', hidden: false, set: new Set(), classList: { toggle(c, on) { if (on) this.o.set.add(c); else this.o.set.delete(c); } }, closest() { return this.btn; }, querySelectorAll: () => [] });
  const all = {}; for (const k of ['wwhol', 'wwhon', 'wreach', 'btn']) { all[k] = el(); all[k].classList.o = all[k]; } all.wwhol.btn = all.btn;
  const ta = all.ta = { value: text, selectionStart: 0, selectionEnd: 0, form: { dataset: {} }, focused: 0, focus() { this.focused++; }, setSelectionRange() {} }, kept = [], on = {};
  const f = new Function('ME', 'draft', 'mySpaces', 'H', 'W', 'Tx', 'Hx', 'esc', 'icon', 'coverIcon', 'n', '$', 'post', 'ask', 'sure', 'grow', 'planSoon', 'closeSug', 'aiSync', 'sg', 'document', 'localStorage', 'menuKids', 'replyWord', 'replyIs', 'ready', 'wmore', 'LEGEND', code + '\nreturn { readersSay, whoSays, seen: x => { lockSeen = x; }, whoOf, whoPick, whoWord, whoDue, whoKept, whoMenu, whoSpacesList, reachSay, lockSync, spaceFind };');
  const fill = (s, vals) => { let i = 0; return s.replace(/\{\}/g, () => String(vals[i++])); }, tx = (h, s, ...v) => fill(require('../apps/7780728').plain(s), v);
  const w = f({ id: 1, handle: 'me', writes: says[0] || '' }, Object.assign({ edit: null, reply: '', who: '' }, draft), { list: spaces }, h => (h === 'OnlyThisTeam' ? 'OnlyThisSpace' : h), h => ({ OnlyThisTeam: 'Only this space', NewNotePublic: 'Public', NewNoteJustMe: 'Just me' })[h] || h, tx, tx, String, x => '<' + x + '>', () => '', x => Number(x).toLocaleString('en-US'), id => all[id] || null,
    (u, b) => { kept.push(b.who); return Promise.resolve({}); }, u => Promise.resolve(asked(u)), async () => true, () => {}, () => {}, () => {}, () => {}, {}, { addEventListener: (k, fn) => { (on[k] = on[k] || []).push(fn); }, querySelectorAll: () => [] }, { getItem: () => null }, () => [{ k: 'newnotepublic', name: 'Public', about: '' }, { k: 'newnotejustme', name: 'Just me', about: '' }, { k: 'newnoteforteam', name: 'Public, for a space', about: 'It belongs to the ones you choose' }, { k: 'workspaces' }], x => x, () => 'Reply', null, () => '>', { limits: MARKS });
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
  const w = open('Hello', { asked: u => (/to=Ops%2CCamp$/.test(u) ? { ok: true, n: 850, in: 4, under: 2, above: 0, signed: 844 } : null) });
  w.press('data-whoadd', { whoadd: 'Camp' }); await 0; assert.strictEqual(w.ta.value, 'Hello\n;@Camp'); w.press('data-whoadd', { whoadd: 'Ops' }); await new Promise(r => setTimeout(r, 5));
  assert.strictEqual(w.ta.value, 'Hello\n;@Camp\n;@Ops'); assert.deepStrictEqual(w.sees(), { button: 'Operations, Camp · 850', line: '850 people can read it: 4 in these spaces, 2 in spaces under and 844 who signed up there Only these spaces', much: true }); assert.strictEqual(w.ta.focused, 0, 'the menu stays open: the caret is not taken to the words');
  for (const h of ['Camp', 'Ops']) { w.press('data-whoadd', { whoadd: h }); await 0; } assert.strictEqual(w.ta.value, 'Hello\n;@me'); assert.deepStrictEqual(w.kept, ['@Camp', '@Camp @Ops', '@Ops', 'me'], 'and each is where the next new intent starts');
});
test('a public intent can be for several spaces: a line for each, read back from them, and the last one taken out leaves it public', async () => {
  const w = open('Hello'), press = async h => { w.press('data-whoadd', { whoadd: h }); await 0; w.lockSync(w.ta.value); return [w.ta.value, w.sees().button]; };
  assert.deepStrictEqual(await press('+Camp'), ['Hello\n@Camp', 'Public · Camp']); assert.deepStrictEqual(await press('+Canada'), ['Hello\n@Camp\n@Canada', 'Public · Canada, Camp']); assert.strictEqual(w.sees().line, '', 'everyone reads it: no number is said'); assert.strictEqual(w.ta.focused, 0, 'the menu stays open');
  assert.deepStrictEqual(await press('+Camp'), ['Hello\n@Canada', 'Public · Canada']); assert.deepStrictEqual(await press('+Canada'), ['Hello', 'Public']); assert.deepStrictEqual(w.kept, ['+@Camp', '+@Camp +@Canada', '+@Canada', ''], 'and each is where the next new intent starts');
  assert.deepStrictEqual([await press('+Camp'), await press('Ops'), await press('+Canada')].map(x => x[0]), ['Hello\n@Camp', 'Hello\n;@Ops', 'Hello\n@Canada'], 'kept to one or public for one, never both: what was chosen the other way leaves the words');
  const next = open('', { says: ['+@Canada +@Gone +@Camp'], draft: { who: '+@Canada +@Gone +@Camp' } }); assert.strictEqual(next.whoKept(), '+@Canada +@Gone +@Camp'); next.lockSync(''); assert.strictEqual(next.sees().button, 'Public · Canada, Camp');
  next.ta.value = 'H'; next.whoDue(); assert.strictEqual(next.ta.value, 'H\n@Canada\n@Camp'); assert.deepStrictEqual(next.kept, ['+@Canada +@Camp'], 'the space they left is forgotten'); assert.strictEqual(open('', { says: ['+@Canada @Camp'] }).whoKept(), '', 'never both at once');
});
test('the spaces a public intent is for stand on a page of their own: the same tree, boxes and search, and no number', () => {
  const split = m => m.split('<div class="wpage" id="wforspace"'), few = split(open('Hi\n@Cleaning\n@Camp').whoMenu(SPACES)), row = h => few[1].slice(few[1].indexOf('data-whoof="+' + h + '"')).split('</div>')[0], marks = s => [...s.matchAll(/data-who(?:add)?="(\+?)@?\w+"/g)].map(m => m[1]);
  assert.ok(few[1].startsWith(' hidden'), 'out of sight until it is opened'); assert.ok(/class="wopen on" data-whopage="wforspace"/.test(few[0]) && few[0].includes('<small class="wwho">Cleaning, Camp</small>'), 'its line says which ones are chosen'); assert.ok(few[1].includes('data-whopage="wwho"') && few[1].includes('It belongs to the ones you choose'));
  assert.ok(marks(few[1]).every(x => x === '+') && marks(few[1]).length === 10 && marks(few[0].replace(/data-who="(public|me)"/g, '')).every(x => x === ''), 'no line of one page chooses what the other does'); assert.ok(!few[1].includes('wcnt'));
  assert.ok(/data-whoadd="\+Canada"/.test(row('Canada')) && /data-gopen="wpub2" aria-expanded="true"/.test(row('Canada')) && /aria-checked="true" data-who="\+@Cleaning"/.test(row('Cleaning')) && !few[0].includes('wpub'), 'the way down to the one chosen stands open'); assert.ok(!/aria-checked="true"/.test(split(open('Hi\n;@Ops\n@Camp').whoMenu(SPACES))[1]), 'an intent kept to a space is public for none');
  const many = [...SPACES, ...Array.from({ length: 12 }, (_, i) => ({ id: 20 + i, handle: 'T' + i, name: 'T' + i, under: 0, used: 0, reach: SPACES[4].reach }))], big = split(open('Hi\n@T3', { spaces: many }).whoMenu(many))[1];
  assert.ok(big.includes('wfind')); assert.deepStrictEqual([...big.slice(0, big.indexOf('All your spaces')).matchAll(/data-whoof="\+(\w+)"/g)].map(m => m[1]), ['T3', 'Canada', 'Cleaning', 'Ops']); assert.ok(!open('', { spaces: [] }).whoMenu([]).includes('wforspace'), 'with no space of their own there is nothing to open');
});
test('the number says who can open the intent, one person or many, and the line stands out where most are in none of the spaces chosen', () => {
  const w = open(), of = h => { const x = SPACES.find(t => t.handle === h); return w.reachSay([x], x.reach); };
  assert.deepStrictEqual([of('Alone'), of('Camp'), of('Cleaning')], ['Only you can read this', '845 people can read it: 1 in Camp and 844 who signed up there', '4 people can read it: 1 in Cleaning and 3 in spaces above']);
  assert.strictEqual(w.reachSay([SPACES[0]], { n: 7, in: 7, under: 0, above: 0, signed: 0 }), '7 people can read it, all in Operations');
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
  const beside = { lines: [';@Canada', ';@Bob'], names: ['Canada', 'Bob'], n: 6 }, d = open('', { draft: { reply: 'X', keep: beside } }), e = open('', { draft: { reply: 'X', keep: { ...keep, stop: '@OnlyWhoRunsTheSpace', n: 2 } } }), f = open('Yes\n;@Canada', { draft: { reply: 'X', keep: beside } }), g = open('', { draft: { reply: 'X', keep: beside, pub: true } });
  for (const x of [d, e, f, g]) x.lockSync(x.ta.value); assert.deepStrictEqual([d, e, f, g].map(x => [x.sees().button, x.sees().line]), [['Canada, Bob · 6', '6 people can read it'], ['Canada · 2', '2 people can read it'], ['Canada · 5', '5 people can read it: 2 in Canada, 1 in a space under and 2 in spaces above Only this space'], ['Public', '']], 'the server counted those who read the intent it answers, and only while the reply says all of them and nobody else');
});
test('who reads it is said of every mark, in words that stand by themselves', () => {
  const { readersSay } = open(), say = (...marks) => readersSay(marks.map(m => ({ mark: m, name: m[1] === '@' ? m.slice(2) : '' })));
  assert.deepStrictEqual([say(',@Ann'), say(',@Ann', ',@Bob'), say('.@Crew', '.@Paid'), say(',@Ann', '.@Crew', '.@Paid')], ['every member, but not Ann', 'every member, but not Ann or Bob', 'every member, but not whoever is in all of Crew and Paid', 'every member, but not Ann or whoever is in all of Crew and Paid']);
  assert.deepStrictEqual([say(';#Guide'), say(';#Guide', ';#Map'), say(':#Guide', ':#Map'), say(',#Guide'), say('.#Guide', '.#Map')], ['every member, once they have read #Guide', 'every member, once they have read #Guide or #Map', 'every member, once they have read #Guide and #Map', 'every member, until they have read #Guide', 'every member, until they have read #Guide and #Map']);
  assert.deepStrictEqual([say(';@Crew', ',@Dee', ':#Guide'), say(':@Crew', ':@Paid'), say(';@Ben', ':@Crew', ':@Paid'), say(':@Crew')], ['Crew, but not Dee, once they have read #Guide', 'whoever is in all of Crew and Paid', 'Ben and whoever is in all of Crew and Paid', 'Crew']);
});
test('an intent that only leaves somebody out is for everybody else, and the button and its tip say so', () => {
  const say = (text, ...others) => { const w = open(text); w.seen(others.map(mark => ({ mark, type: 'x', name: mark[1] === '@' ? mark.slice(2) : '' }))); w.lockSync(text); return [w.sees().button, w.whoSays(w.whoOf(text))]; }, can = 'Who can read this intent: ';
  assert.deepStrictEqual(say('Hi\n,@Ann', ',@Ann'), ['Everyone but Ann', can + 'every member, but not Ann']); assert.deepStrictEqual(say('Hi ,@Ann\n,@Bob', ',@Ann', ',@Bob'), ['Everyone but Ann or Bob', can + 'every member, but not Ann or Bob']);
  assert.deepStrictEqual(say('Hi\n;#Guide', ';#Guide'), ['Limited', can + 'every member, once they have read #Guide']); assert.deepStrictEqual(say('Hi\n;@Canada\n,@Ann', ',@Ann'), ['Limited', can + 'you, administrators and Canada, but not Ann']);
  assert.deepStrictEqual(say('Hi\n;@me\n,@Ann', ',@Ann'), ['Just me', can + 'only you and administrators'], 'for its writer alone, whatever else it says'); assert.deepStrictEqual(say('Hi\n;@Bob', ';@Bob'), ['Bob', can + 'you, administrators and Bob']);
  const w = open('Hi\n,@Ann', { draft: { who: '@Canada' } }); w.seen([{ mark: ',@Ann', type: 'x', name: 'Ann' }]); w.whoDue(); assert.strictEqual(w.ta.value, 'Hi\n,@Ann\n;@Canada', 'whom it leaves out says nothing of whom it is for: it starts as the last one did');
  const keep = { lines: [',@Ann'], names: ['Ann'] }, r = open('', { draft: { reply: 'X', keep } }); r.lockSync(''); assert.strictEqual(r.sees().button, 'Everyone but Ann'); r.ta.value = 'Yes'; r.whoDue(); assert.strictEqual(r.ta.value, 'Yes\n,@Ann', 'and a reply to one is for the same');
});
test('the menu: a space\'s number, the spaces under it one level down, and in many spaces the ones used most first', () => {
  const few = open(';@Cleaning').whoMenu(SPACES), row = h => few.slice(few.indexOf('data-whoof="' + h + '"')).split('</div>')[0];
  assert.ok(/data-who="@Canada"/.test(row('Canada')) && row('Canada').includes('<user>5') && /data-whoadd="Canada"/.test(row('Canada')) && /data-gopen="wspace2" aria-expanded="true"/.test(row('Canada')), 'the way down to the space chosen stands open'); assert.ok(/aria-checked="true" data-who="@Cleaning"/.test(row('Cleaning')) && !/data-gopen/.test(row('Cleaning')));
  assert.ok(!few.includes('wfind') && !few.includes('The ones you use most'), 'a few spaces are all seen at once');
  const many = [...SPACES, ...Array.from({ length: 12 }, (_, i) => ({ id: 20 + i, handle: 'T' + i, name: 'T' + i, under: 0, used: 0, reach: SPACES[4].reach }))], big = open('', { spaces: many }).whoMenu(many), top = big.slice(big.indexOf('The ones you use most'), big.indexOf('All your spaces'));
  assert.deepStrictEqual([...top.matchAll(/data-whoof="(\w+)"/g)].map(m => m[1]), ['Canada', 'Cleaning', 'Ops']); assert.ok(top.includes('<small>Operations › Canada</small>'), 'out of the tree, a space says which ones it is under'); assert.ok(big.includes('wfind') && !/data-gopen/.test(top));
  const now = open(';@T3\n;@Cleaning', { spaces: many }).whoMenu(many), first = now.slice(0, now.indexOf('The ones you use most')), then = now.slice(now.indexOf('The ones you use most'), now.indexOf('All your spaces'));
  assert.deepStrictEqual([first, then].map(x => [...x.matchAll(/data-whoof="(\w+)"/g)].map(m => m[1])), [['Cleaning', 'T3'], ['Canada', 'Ops']], 'the ones chosen stand first, to be taken out without a search');
});
(async () => { for (const [what, fn] of list) { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + what); console.error(e); process.exitCode = 1; } } console.log('who reads an intent: ' + passed + ' tests passed'); })();
