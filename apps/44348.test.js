// Tests for Documents (44348.js, 44348.page.js): an intent and all it leads to as one document, the lists of entities it shows, the same as
// text, and how the page draws the words of an intent. Run: node apps/44348.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), make = require('./44348'), src = require('../pageparts').code();
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

require('../spaces').stub();
// a Mench with five entities, and a tree of four intents: #about leads to #Join and #Shut (which its reader may not open), and #Join to #Say
const ENTITIES = [{ id: 1, handle: 'MENCH', name: 'Mench', cover: 'far fa-at', about: 'Discover' }, { id: 2, handle: 'joinlinks', name: 'Interaction Links', cover: 'far fa-link', about: 'Every link' }, { id: 3, handle: 'Kinds', name: 'Entity List', cover: '', about: '' },
  { id: 4, handle: 'Follows', name: 'Follows', cover: '@', about: 'From an entity to an entity' }, { id: 5, handle: 'Views', name: 'Views', cover: 'far fa-eye', about: '' }, { id: 6, handle: 'apps', name: 'Apps', cover: '', about: '' }];
const INTENTS = [{ id: 10, hashtag: 'about', depth: 0, parent: null, title: 'See what Mench is', text: 'One place for \u200b#\u2060ideas.\n@MENCH\n#Join\n#Shut', known: ['@MENCH', '#Join', '#Shut'], files: [], next: ['Join', 'Shut'] },
  { id: 11, hashtag: 'Join', depth: 1, parent: 'about', title: 'Join them with links', text: 'A link joins two things.\n@Views says so, and #Say more\n@joinlinks\n@Kinds\n@apps\n#Say', known: ['@Views', '#Say', '@joinlinks', '@Kinds', '@apps'], files: [], next: ['Say'] },
  { id: 12, hashtag: 'Say', depth: 2, parent: 'Join', title: 'Say what it means', text: 'One mark.\n@joinlinks', known: ['@joinlinks'], files: [], next: [] },
  { id: 13, hashtag: 'Shut', depth: 1, parent: 'about', limited: true, closed: true, next: [] }];
const doc = ({ mark = 3, pulse = () => 1, intents = INTENTS, above = [] } = {}) => { const asked = { tree: [], sql: 0 };
  return Object.assign(make({ tree: async (site, tag, me, o) => { asked.tree.push([tag, o]); return tag === 'none' ? null : { root: 'about', count: intents.length, more: false, intents }; }, idsOf: async () => ({ sourcelist: mark, apps: 6 }),
    q: async (sql, args) => { asked.sql++;
      if (/FROM mench\.active_entities u WHERE lower/.test(sql)) return ENTITIES.filter(u => args[0].includes(u.handle.toLowerCase()));
      if (/PARTITION BY l\.entity_in/.test(sql)) { assert.ok(!args[0].includes(6), 'the apps are the reader\'s own list, not all that stand there'); return args[0].includes(2) ? [4, 5, 4].map(id => ({ list: 2, ...ENTITIES.find(u => u.id === id) })) : []; }
      if (/l\.intent_out = \$1/.test(sql)) return above; throw new Error('not expected: ' + sql.slice(0, 80)); },
    cards: async ids => ids.map(id => ({ id, hashtag: 'Up' + id, title: 'Above ' + id, closed: id === 21 || undefined })), apps: async () => [{ handle: 'tasks', name: 'Tasks', cover: 'c', about: 'What is to be done', href: '/tasks' }],
    include: 4230, order: 'l.num', leads: 4228, line: () => 'true', seen: () => 'true', pulse: async () => pulse() }), { asked }); };
const SITE = { id: 2738 };

(async () => {
  await test('a document is the intent, all it leads to on lines of their own, and the entities that open a line', async () => {
    const at = doc({ above: [{ id: 20 }, { id: 21 }] }), d = await at.read(SITE, 'about', { id: 9 });
    assert.deepStrictEqual(at.asked.tree, [['about', { own: true }]], 'only what a line of its own leads to is followed');
    assert.deepStrictEqual(d.intents.map(p => [p.hashtag, p.depth, p.closed]), [['about', 0, undefined], ['Join', 1, undefined], ['Say', 2, undefined], ['Shut', 1, true]]);
    assert.deepStrictEqual(Object.keys(d.entities).sort(), ['apps', 'joinlinks', 'kinds', 'mench', 'views']);
    assert.deepStrictEqual(d.up, [{ hashtag: 'Up20', title: 'Above 20' }], 'what leads to it, but for what its reader may not open');
    assert.strictEqual(await at.read(SITE, 'none', { id: 9 }), null);
  });

  await test('the entities an entity lists stand under it, where the intent asks for them and nowhere else', async () => {
    const d = await doc().read(SITE, 'about', { id: 9 }), [top, join, say] = d.intents;
    assert.strictEqual(d.mark, 'Kinds', 'the entity that asks is known by the handle it was born with, whatever it is called now');
    assert.deepStrictEqual(join.lists, { joinlinks: [{ handle: 'Follows', name: 'Follows', cover: '@', about: 'From an entity to an entity' }, { handle: 'Views', name: 'Views', cover: 'far fa-eye', about: '' }], apps: [{ handle: 'tasks', name: 'Tasks', cover: 'c', about: 'What is to be done', href: '/tasks' }] }, 'each once, and the apps as the reader is offered them');
    assert.deepStrictEqual([top.lists, say.lists], [undefined, undefined]);
    assert.strictEqual((await doc({ mark: 0 }).read(SITE, 'about', { id: 9 })).intents[1].lists, undefined, 'a Mench without that entity shows no lists');
  });

  await test('a visitor is given the reading made for the last one, until Mench moves or an intent of it is written', async () => {
    let pulse = 1; const at = doc({ pulse: () => pulse }), n = () => at.asked.tree.length;
    const a = await at.read(SITE, 'about', null), b = await at.read(SITE, 'About', null);
    assert.ok(a === b && n() === 1, 'read once'); at.forget(); await at.read(SITE, 'about', null); assert.strictEqual(n(), 2);
    await at.read(SITE, 'about', { id: 9 }); await at.read(SITE, 'about', { id: 9 }); assert.strictEqual(n(), 4, 'a member\'s own reading is theirs, and is made each time');
    pulse = 2; await at.read(SITE, 'about', null); assert.strictEqual(n(), 4, 'a Mench that moves all day does not make it anew at each interaction');
  });

  await test('the same as Markdown: a heading for each intent, its lists as lists, its references last, and nothing of a closed one', async () => {
    const at = doc(), text = at.markdown(await at.read(SITE, 'about', null));
    assert.strictEqual(text, '# See what Mench is\n\nOne place for #ideas.\n\n#about @MENCH\n\n## Join them with links\n\nA link joins two things.\n- @Views says so, and #Say more\n\n@joinlinks:\n\n- **Follows** (@Follows): From an entity to an entity\n- **Views** (@Views)\n\n@apps:\n\n- **Tasks** (@tasks): What is to be done\n\n#Join\n\n### Say what it means\n\nOne mark.\n\n#Say @joinlinks\n');
    assert.ok(!/Shut|Kinds/.test(text));
  });
  await test('a photo stands in it by its address and by what it shows, and one only its readers may open by what it shows alone', async () => {
    const files = [{ handle: 'Sofa', kind: 'photo', url: '/uploads/a.png', shows: 'a sofa by a window' }, { handle: 'Clip', kind: 'video', url: 'https://x.test/b.mp4' }, { handle: 'Mine', kind: 'photo', url: '/uploads/sc.png', sealed: true, shows: 'a wall' }, { handle: 'Shut', kind: 'photo', url: '/uploads/sd.png', sealed: true }];
    const text = doc().markdown({ intents: [{ ...INTENTS[2], files }] }, 'https://mench.com');
    assert.ok(text.includes('![@Sofa](https://mench.com/uploads/a.png) a sofa by a window\n[@Clip](https://x.test/b.mp4)\n@Mine a wall\n\n') && !/sc\.png|sd\.png|@Shut/.test(text), text);
  });

  await test('the index says where the text of each intent is', async () => {
    const at = doc(), text = at.index(await at.read(SITE, 'about', null), 'Mench', 'https://mench.com');
    assert.strictEqual(text, '# Mench\n\n> One place for #ideas.\n\n- [See what Mench is](https://mench.com/about.md): One place for #ideas.\n\n## Join them with links\n\n- [Join them with links](https://mench.com/Join.md): A link joins two things.\n- [Say what it means](https://mench.com/Say.md): One mark.\n');
  });

  // the page: the words of one intent, line by line
  await test('the page shows each reference as it was written: alone with its picture, with words as a line of a list, a list under what lists', async () => {
    const cut = src.slice(src.indexOf('  const docAt = {'), src.indexOf('  // the first words of an intent, for the ways on from the top')); assert.ok(cut.length > 1000);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), rich = t => ({ html: '<p>' + esc(t) + '</p>' });
    const page = new Function('esc', 'rich', 'refsOf', 'coverIcon', 'Hx', 'n', 'fieldOf', 'valueSays', 'valueHtml', 'meantText', 'const decides = () => 8;\n' + cut + '; return { docBody, docList, docAt };')(esc, rich, known => new Set(known), c => '[' + c + ']', (h, t, v) => t.replace('{}', v), String, (known, name) => name === 'joinlinks' ? ['date'] : null, (F, v) => v === '2026-12-31' ? { text: 'Thu, Dec 31' } : null, got => got.text, p => p.text);
    const d = await doc().read(SITE, 'about', { id: 9 }), bare = h => h.replace(/ (class|href|data-glance)="[^"]*"/g, '');
    assert.strictEqual(bare(page.docBody(d.intents[0], d).html), '<div><p>One place for \u200b#\u2060ideas.</p></div><p><span><span>[far fa-at]</span><a>@MENCH</a></span></p>', 'what it leads to stands below, under headings of its own');
    assert.strictEqual(bare(page.docBody(d.intents[1], d).html), '<div><p>A link joins two things.</p></div><ul><li><span>[far fa-eye]</span><div><a>@Views</a> says so, and #Say more</div></li></ul>'
      + '<p><span><span>[far fa-link]</span><a>@joinlinks</a></span></p><ul><li><span><code>@</code></span><div><a><b>Follows</b></a> <span>@Follows</span><p>From an entity to an entity</p></div></li><li><span>[far fa-eye]</span><div><a><b>Views</b></a> <span>@Views</span></div></li></ul>'
      + '<p><span><span>[]</span><a>@apps</a></span></p><ul><li><span>[c]</span><div><a><b>Tasks</b></a> <span>@tasks</span><p>What is to be done</p></div></li></ul>');
    const says = v => bare(page.docBody({ hashtag: 'Due', text: '@joinlinks ' + v, known: ['@joinlinks'], files: [], next: [] }, d).html);
    assert.deepStrictEqual([says('2026-12-31'), says('next week')].map(h => h.replace(/<[^>]*>/g, '')), ['[far fa-link]@joinlinks Thu, Dec 31', '[far fa-link]@joinlinks next week'], 'what a field holds is said as a person says it, and anything else as it was written');
    const many = Array.from({ length: 14 }, (x, i) => ({ handle: 'S' + i, name: 'S' + i, cover: '', about: '' })), rows = h => (h.match(/<li>/g) || []).length;
    assert.ok(rows(page.docList('a:b', many)) === 8 && /data-dall="a:b">Show all 14</.test(page.docList('a:b', many)), 'a long list shows its first eight, and says how many there are');
    page.docAt.all.add('a:b'); assert.strictEqual(rows(page.docList('a:b', many)), 14); assert.strictEqual(rows(page.docList('x', many.slice(0, 10))), 10, 'and one that is hardly longer is shown whole');
  });

  await test('About is an intent, and no app: nothing of it is typed in the code', async () => {
    const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
    assert.ok(!fs.readdirSync(__dirname).some(f => f.startsWith('3895523.')), 'a file of the old About page is back');
    assert.ok(!/views\.about|about: async/.test(src) && !/name === 'about'/.test(server), 'About has a page of its own again');
    assert.ok(!/docIsMenu/.test(src) && !/intentsOf/.test(fs.readFileSync(path.join(root, 'apps/3904759.js'), 'utf8')), 'an address of an intent leads to Documents by itself again');
  });

  console.log('documents: ' + passed + ' tests passed');
})();
