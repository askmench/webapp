// Genie Home (apps/7970506.js, its page and what there is to try on it): how an intent of the tree becomes a part, a step or something to try, which request a typed question finds, and what the page is sent with.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), make = require('./7970506'), { drawn } = make; let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

// a tree of its own: the pitch, a board with two groups and what nobody asked before, one app, the rules
const NOW = new Map([['board', 'requests'], ['signed', 'signed'], ['heard', 'hears'], ['small', 'small'], ['try', 'tries'], ['apps1', 'menu'], ['plugs', 'connects'], ['seen', 'demo']]);
const face = name => ({ handle: name, name, cover: 'far fa-' + name.toLowerCase() }), ENTITIES = { board: face('Board'), signed: face('Signed'), heard: face('Heard'), small: face('Small'), try: face('Try'), apps1: face('Apps1'), plugs: face('Plugs'), inbox: face('Inbox'), booked: face('Booked'), rules: face('Rules'), airbnb: face('Airbnb'), other: face('Other'), seen: face('Seen') };
const SMALL = 'a, an, the, is, are, was, be, to, of, in, on, at, it, i, we, you, your, my, our, me, us, do, does, can, could, would, will, there, this, that, what, how, where, when, any, some, if, get, got, need, please, okay, or, and, for, with, from, here, now, home, room';      // as a tree lists them
const I = (hashtag, parent, title, ...lines) => ({ hashtag, parent, title, text: lines.join('\n') });
const DOC = { root: 'Pitch', entities: ENTITIES, intents: [
  I('Pitch', '', 'Ask once. It gets done.', 'All of it, and not a part.', '@Seen Look around first', '', '#Watch', '#Menu #Plug'), I('Watch', 'Pitch', 'Watch', '@Board', 'Pick one.', '@Small ' + SMALL),
  I('Before', 'Watch', 'Before they come'), I('Early', 'Before', 'Can we check in early?', '@Airbnb Sam, a day before', '"Could we get in at 1 pm?"', '@Booked Nobody sleeps there.', '@Inbox Yes, from 1 pm.', '@Signed Maya reads it and sends it.', '@Booked The booking says 1 pm.', '@Heard early check in, earlier, is the room ready, come at noon'),
  I('Dog', 'Before', 'Can I bring my dog?', '@Airbnb Mei', '"We would love to bring our dog."', '@Inbox Yes, for a fee.', '@Signed Maya reads it.', '@Heard pets, a cat'),
  I('Inside', 'Watch', 'In the home'), I('Water', 'Inside', 'Water is leaking', '@Airbnb Sam', '"There is water coming through the ceiling!!"', '@Rules A person, at once.', '@Inbox How to turn it off.', '@Signed Theo calls him.', '@Heard a leak, a flood, a burst pipe'),
  I('Never', 'Watch', 'Something nobody asked before', '@Inbox A question no rule answers', '@Signed A person gets it.'),
  I('Menu', 'Pitch', 'One menu', '@Apps1'), I('Answer', 'Menu', 'Answer everyone', '@Inbox', 'One list for all of them.', '@Try Press a message.', '@Airbnb Nora: How do we get in?', '@Airbnb Mei: Could we bring our dog?', 'And nothing else.'),
  I('Plug', 'Pitch', 'Plug it in', '@Plugs', '@Other', 'What you use already.'), { ...I('Hidden', 'Pitch', 'Not for you'), closed: true }] };

// the page's own functions, in a page that has nothing but them
const src = ['7970506.page.js', '7970506.page.tries.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n'), handles = { messages: 'Inbox', reservations: 'Booked' };
function page(d) {
  const say = (key, text, ...v) => text.replace(/\{\}/g, () => v.shift()).replace(/[{}]/g, ''), low = s => String(s || '').toLowerCase();
  return new Function('H', 'Tx', 'Hx', 'W', 'low', 'n', 'esc', 'icon', 'coverIcon', 'views', 'leaving', 'holds', 'document', 'window', 'ME', 'APP_VIEWS', 'TABS', 'menuChoices', 'decides', 'let ready;' + src + '; ghAt.d = arguments[arguments.length - 1]; return { ghAt, ghFind, ghNear, ghAsk, ghStop, ghFolio, ghMost, ghPanel, ghStays, ghRates, ghSays, ghPairs, ghHour, ghTimed, ghGroups, ghNone, GH_DRAWS };')(
    b => handles[b] || b, say, say, k => k, low, String, String, k => '[' + k + ']', () => '', {}, [], [], { querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }, { matchMedia: () => ({ matches: true }) }, null, { messages: 'Messages' }, {}, () => [], require('../numbers').of, d);
}

(async () => {
  await test('a line that is a part draws the branch, one that opens with an app is a step, and the marks mean more: who checked, further words, what there is to try', () => {
    const t = drawn(DOC, NOW), of = tag => t.intents.find(p => p.tag === tag); assert.deepStrictEqual([t.root, of('Watch').part, of('Menu').part, of('Pitch').part, of('Hidden')], ['Pitch', 'requests', 'menu', undefined, undefined]);
    assert.deepStrictEqual([of('Watch').lines, of('Pitch').lines], [[['', 'Pick one.']], [['', 'All of it, and not a part.']]], 'the part itself is no line, nor is what only leads on');
    assert.deepStrictEqual([of('Pitch').demo, of('Menu').demo], ['Look around first', undefined], 'what stands on the button to the demo, where a line says so');
    assert.deepStrictEqual([of('Dog').lines, of('Dog').hears], [[['airbnb', 'Mei'], ['', '"We would love to bring our dog."'], ['inbox', 'Yes, for a fee.'], ['!', 'Maya reads it.']], 'pets, a cat']);
    assert.deepStrictEqual([of('Answer').lines, of('Answer').tries], [[['inbox', ''], ['', 'One list for all of them.']], { says: 'Press a message.', lines: [['airbnb', 'Nora: How do we get in?'], ['airbnb', 'Mei: Could we bring our dog?'], ['', 'And nothing else.']] }]);
    assert.deepStrictEqual([Object.keys(t.entities).sort(), t.names.requests, t.names.tries.name], [['airbnb', 'booked', 'inbox', 'other', 'rules'], { name: 'Board', cover: 'far fa-board' }, 'Try'], 'only the entities a line opens with are sent, and what a part is called');
    assert.deepStrictEqual(drawn({ root: 'A', entities: {}, intents: [I('A', '', 'A', '@Nobody says so')] }, NOW).intents[0].lines, [['', '@Nobody says so']], 'what is no entity stays as it was written');
  });
  await test('a question in a visitor\'s own words finds the request it is about, by what it is also asked as and by its rarest words; what no request is about finds none, and the closest are offered', () => {
    const { ghFind, ghNear, ghNone } = page(drawn(DOC, NOW)), of = q => ghFind(q); assert.deepStrictEqual(['can we check in early?', 'Is the room READY at 1?', 'are pets okay', 'my dogs', 'the pipe is leaking', 'WATER!!'].map(of), ['Early', 'Early', 'Dog', 'Dog', 'Water', 'Water']);
    assert.deepStrictEqual(['', '???', 'can we', 'may we land a helicopter on the roof'].map(of), ['', '', '', '']); assert.strictEqual(ghNone().tag, 'Never');
    assert.deepStrictEqual([ghNear('the ceiling fell on our cat').map(x => x[0]), ghNear('a helicopter')], [['Dog', 'Water'], []], 'a word the guest wrote counts less than one it is asked by');
  });
  await test('a chatbot stops after the answer was read, where there is something left to do, and the page opens on the request that goes through the most apps', () => {
    const { ghAsk, ghStop, ghFolio, ghMost, ghGroups, ghAt } = page(drawn(DOC, NOW)), node = tag => ghAt.d.intents.find(p => p.tag === tag), stop = tag => ghStop(ghAsk(node(tag)).steps);
    assert.deepStrictEqual([ghAsk(node('Early')).from, ghAsk(node('Early')).says, ghAsk(node('Early')).steps.length], [['airbnb', 'Sam, a day before'], 'Could we get in at 1 pm?', 4]); assert.deepStrictEqual([stop('Early'), stop('Dog')], [2, -1], 'nothing is left after the last one');
    const html = ghFolio(node('Early'), ''); assert.strictEqual((html.match(/<li/g) || []).length, 5); assert.ok(html.indexOf('A chatbot stops here') > html.indexOf('Maya') && html.indexOf('A chatbot stops here') < html.indexOf('The booking says 1 pm.')); assert.ok(html.includes('<em>Maya</em> reads it and sends it.'));
    assert.ok(!ghFolio(node('Dog'), '').includes('A chatbot stops here')); assert.ok(ghFolio(node('Never'), 'Is there a helipad?').includes('Is there a helipad?')); assert.strictEqual(ghMost(ghGroups().flatMap(g => ghAt.d.intents.filter(p => p.up === g.tag))).tag, 'Early');
  });
  await test('what there is to try is read from the lines of the intent: a stay, a rating, an hour, a name with what it says, a sentence', () => {
    const p = page(drawn(DOC, NOW)); assert.deepStrictEqual(p.ghStays([['airbnb', 'Harbor Loft: Nora, nights 2 to 5, $1,736'], ['', 'No stay']]), [{ at: 'airbnb', home: 'Harbor Loft', who: 'Nora', from: 2, to: 5, pays: '$1,736' }]);
    assert.deepStrictEqual(p.ghRates([['', '9: "Lovely." Have the boiler looked at.'], ['', 'nothing']]).map(m => m.slice(1, 4)), [['9', 'Lovely.', 'Have the boiler looked at.']]);
    assert.deepStrictEqual([p.ghHour('11 am'), p.ghHour('4 pm'), p.ghHour('12:30 pm'), p.ghTimed(14.5), p.ghTimed(12), p.ghTimed(9)], [11, 16, 12.5, '2:30 pm', '12 pm', '9 am']);
    assert.deepStrictEqual([p.ghPairs([['airbnb', 'Nora: How?'], ['', 'A sentence.']]), p.ghSays([['', '- a tick'], ['', 'Nora: How?'], ['', 'A sentence.']])], [[{ at: 'airbnb', name: 'Nora', says: 'How?' }], ['A sentence.']]);
    const html = p.ghPanel('Answer'); assert.ok(html.includes('Press a message.') && html.includes('One list for all of them.')); assert.strictEqual((html.match(/data-ghmsg/g) || []).length, 2);
  });
  await test('the page is sent with the tree in words, the prices as Mench has them, and what connects in the order the tree names the groups', async () => {
    const ids = { geniefinishesthejob: 5 }, rows = { entities: [...NOW].map(([h], i) => ({ id: 100 + i, handle: h })) }, asked = [];
    const born = require('../born'), mench = require('../interactions'), was = [born.intentsOf, born.idsOf, mench.intents, mench.entities, mench.links];
    try {
      born.intentsOf = async () => new Map([['geniefinishesthejob', ids.geniefinishesthejob]]); mench.intents = async () => [{ hashtag: 'Pitch' }];
      const all = { ...make.PARTS, ...make.MARKS }, at = {}; for (const [k, h] of Object.entries(all)) { const i = [...NOW.values()].indexOf(k); at[h.toLowerCase()] = i < 0 ? 0 : 100 + i; } at.geniecommissionrate = 7; at.typicalpropertymanagerfee = 8;
      born.idsOf = async (q, of) => Object.fromEntries(of.map(h => [h.toLowerCase(), at[h.toLowerCase()]]).filter(x => x[1])); mench.entities = async () => rows.entities; mench.links = async () => [{ entity_out: 8, value: '15%' }, { entity_out: 7, value: '2.5%' }, { entity_out: 7, value: '3%' }];
      const shelf = async () => ({ open: true, groups: [{ handle: 'AI', name: 'AI', models: true }, { handle: 'Doors', name: 'Doors' }, { handle: 'Other', name: 'Other' }], list: [{ handle: 'Lock', name: 'Lock', group: 'Doors' }, { handle: 'Pms', name: 'Pms', group: 'Other' }, { handle: 'Twin', name: 'Twin', group: 'AI' }] });
      const app = make({ q: async () => [], read: async (site, tag, me) => (asked.push([tag, me]), DOC), shelf, models: async () => [{ handle: 'Mind', name: 'Mind' }, { handle: 'Gone', name: 'Gone', works: false }], percent: v => parseFloat(v), packages: async () => [{ h: 'S', name: 'Small', rate: 5, from: 0, pms: false }, { h: 'L', name: 'Large', rate: 2, from: 20, pms: true }], esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') });
      assert.deepStrictEqual([(await make({ q: async () => [], read: async () => DOC, shelf, models: async () => [], percent: v => parseFloat(v), said: k => k === 'geniepms' }).page('site')).hosts, (await app.page('site')).hosts], ['geniepms', undefined], 'the app that takes in a company with no PMS of its own, where Mench says its page');
      const r = await app.page('site'); assert.deepStrictEqual([r.root, r.rates], ['Pitch', { manager: 15, packages: [{ name: 'Small', rate: 5, from: 0, pms: undefined }, { name: 'Large', rate: 2, from: 20, pms: true }] }], 'the newest value of what a manager takes, and the packages of Genie as Billing reads them');
      assert.deepStrictEqual([r.connects.open, r.connects.groups.map(g => g[0]), r.connects.list.map(x => x.handle)], [true, ['Other', 'AI', 'Doors'], ['Pms', 'Mind', 'Lock']], 'the groups the intent names first, a model once and as the models list has it, and none that does not work');
      assert.deepStrictEqual(asked[0], ['Pitch', null], 'read as a visitor reads it, whoever asks'); assert.deepStrictEqual(await app.pitch('site'), { title: 'Ask once. It gets done.', about: 'All of it, and not a part.' });
      const html = await app.filled('<body><main id="main"></main></body>', 'site'); assert.ok(html.startsWith('<body><main id="main"><div class="gh">') && html.includes('<h1>Ask once. It gets done.</h1>') && html.includes('<b>Inbox</b> Yes, from 1 pm.')); assert.ok(!html.includes('Not for you') && !html.includes('early check in'), 'what is not for everybody is not in it, nor what a question is found by');
      born.intentsOf = async () => new Map(); const none = make({ q: async () => [], read: async () => null, shelf, models: async () => [], percent: () => null }); assert.deepStrictEqual([await none.page('site'), await none.pitch('site'), await none.filled('<main id="main"></main>', 'site')], [{ ok: true, intents: [] }, null, '<main id="main"></main>']);
    } finally { [born.intentsOf, born.idsOf, mench.intents, mench.entities, mench.links] = was; }
  });
  console.log('genie home: ' + passed + ' tests passed');
})();
