// Tests for skills.js: how a skill's words are read, what is refused, what is read when a change lost something, and that no
// instruction to a model is typed in the code. Run: node skills.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const S = require('./skills'), acorn = require('acorn');
let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };
const say = (words, values) => S.render(S.compile(words).nodes, values);

(async () => {
  await test('a value stands where the skill names it; a line that holds an empty one alone is left out', () => {
    assert.strictEqual(say('Hi {{name}}.\n{{about}}\nBye', { name: 'Ana', about: '' }), 'Hi Ana.\nBye');
    assert.strictEqual(say('A\n\n{{x}}\n\nB', { x: '' }), 'A\n\nB', 'and what it leaves behind is closed up');
    assert.strictEqual(say('{{x}}', { x: 'a\n\n\n\nb {{y}} \u0001' }), 'a\n\n\n\nb {{y}} \u0001', 'a value is said as it came, whatever it holds');
    assert.strictEqual(say('n {{n}}', { n: 0 }), 'n 0');
  });
  await test('a condition, its other case, a list, and a list inside a list', () => {
    const t = '{{if a}}\nyes {{a}}\n{{else}}\nno\n{{end}}\n{{if not b}}without b{{end}}';
    assert.strictEqual(say(t, { a: 1 }), 'yes 1\nwithout b'); assert.strictEqual(say(t, { b: true }), 'no');
    assert.strictEqual(say('Of {{who}}:\n{{each things}}\n- {{name}}{{if of}} of {{who}}{{end}}\n{{each parts}}\n  {{part}}\n{{end}}\n{{end}}\nEnd', { who: 'Ana', things: [{ name: 'a', of: true, parts: [{ part: 'x' }, { part: 'y' }] }, { name: 'b' }] }), 'Of Ana:\n- a of Ana\n  x\n  y\n- b\nEnd');
    assert.strictEqual(say('One\n{{if x}}two{{end}}\nthree', {}), 'One\nthree', 'a condition alone on its line takes the line with it');
    assert.strictEqual(say('One\n{{if x}}\ntwo\n{{end}}\n\nthree', {}), 'One\n\nthree');
  });
  await test('what cannot be read is said, and what the code needs has to be there', () => {
    const spec = { needs: ['a'], may: ['b'], lists: { of: ['x', 'y?'], 'of.in': ['z'] }, holds: ['"k"'], lines: {}, entries: false, both: false };
    const good = '{{a}} "k"\n{{each of}}\n{{x}}\n{{each in}}\n{{z}}\n{{end}}\n{{end}}';
    assert.strictEqual(S.wrong(spec, good), '');
    for (const [words, like] of [['', /says nothing/], [good.replace('{{a}}', ''), /\{\{a\}\}/], [good + '{{nope}}', /\{\{nope\}\}/], [good.replace('"k"', ''), /"k"/], [good.replace('{{x}}', ''), /\{\{x\}\}/], [good + '{{if a}}', /do not match/], [good + '{{a b c?}}', /can read/], [good.replace('{{each in}}\n{{z}}\n{{end}}\n', ''), /each in/]]) assert.match(S.wrong(spec, words), like, words);
    assert.match(S.wrong({ ...spec, both: true }, good), /three dashes/);
    const lines = { needs: [], may: [], lists: {}, holds: [], lines: { 'last round': [], 'open it first': ['name'] }, entries: false, both: false };
    assert.strictEqual(S.wrong(lines, 'last round: Answer now.\nopen it first: Open {{name}}.'), ''); assert.match(S.wrong(lines, 'open it first: Open {{name}}.'), /last round/); assert.strictEqual(S.wrong(lines, 'last round: Answer now.\nopen it first: Open {{name}}.\nan old one: by {{whom}}'), '', 'a saying the code no longer reads takes nothing from the others'); assert.match(S.wrong(lines, 'last round: Ask {{whom}}.\nopen it first: Open {{name}}.'), /whom/); assert.match(S.wrong(lines, 'last round: x\nopen it first: Open it.'), /\{\{name\}\}/);
  });
  await test('what an AI model may do: what it does, and a line for each thing it is given; the line of what it has to be given stays, and one that was taken away is not missed', () => {
    S.actions([{ is: 'TestAct', takes: ['path', 'from?'] }], 'most'); const say = S.reads({});
    S.put('TestAct', 'What a file holds: {{most}} lines at a time.\nNote: ask for more.\n\npath: the file\nfrom: the first line');
    const a = say.action('TestAct', ['path', 'from?'], { most: 40 }); assert.strictEqual(a.words, 'What a file holds: 40 lines at a time.\nNote: ask for more.'); assert.deepStrictEqual([...a.takes], [['path', 'the file'], ['from', 'the first line']]);
    const spec = S.declared.get('testact'); assert.strictEqual(S.wrong(spec, 'What a file holds.\n\npath: the file'), ''); assert.ok(/path/.test(S.wrong(spec, 'What a file holds.\n\nfrom: the first line')));
    S.declared.delete('testact');
  });
  await test('what a skill says is what follows its first empty line, without its title, when it applies, and what wires it', () => {
    assert.strictEqual(S.told('The intention\nWhen it applies\n\nSay this to @5.\n\nAnd this.\n@7\n;@8\n#9\n@10 value'), 'Say this to @5.\n\nAnd this.');
    assert.strictEqual(S.told('A title\n\n#\u2060handle is only a sign'), '#handle is only a sign', 'a sign kept from being a reference is told as the sign alone');
    assert.strictEqual(S.told('A title alone'), '');
  });

  // A pretend Mench: skill 10 (@Skill) and 11 (@MENCH); intent 100 is TestAnswer, by member 1, who is an administrator
  const world = (intents, interactions = []) => { let asked = 0, slow = null; const q = async (sql, args) => { asked++; if (/FROM mench\.active_intents p WHERE/.test(sql) && slow) { const now = intents.filter(p => p.body !== null).map(p => ({ version: p.id, ...p })), then = slow; slow = null; await then(); return now; }
    if (/^SELECT substr\(n\.line, 2\) AS born/.test(sql)) return intents.filter(p => args[0].includes('#' + p.hashtag.toLowerCase())).map(p => ({ born: p.hashtag.toLowerCase(), id: p.id, creator: p.creator }));
    if (/FROM mench\.active_intents p WHERE/.test(sql)) return intents.filter(p => p.body !== null).map(p => ({ version: p.id, ...p }));
    if (/ORDER BY id DESC LIMIT 40/.test(sql)) return interactions; if (/SELECT DISTINCT l\.intent_in AS id FROM mench\.active_links/.test(sql)) return intents.filter(p => /^@12$/m.test(String(p.body)) && /^@11$/m.test(p.body)).map(p => ({ id: p.id }));
    if (/FROM mench\.active_links/.test(sql) && /l\.intent_in, u\.id/.test(sql)) return intents.filter(p => args.flat().includes(p.id)).flatMap(p => [...p.body.matchAll(/^@(\d+)$/gm)].map(m => ({ intent_in: p.id, id: Number(m[1]), born: 'E' + m[1] }))); return []; };
    return { q, pub: { lookup: async () => new Map(), named: t => t }, by: async () => [1], count: () => asked, intents, during: work => { slow = work; } }; };
  await test('read by the name it was born with, only where an administrator wrote it, and again when it changes', async () => {
    const born = require('./born'), was = born.idsOf; born.idsOf = async () => ({ skill: 10, mench: 11, proposedskill: 12 });
    const say = S.reads({ TestAnswer: { needs: 'who' } }), logs = [], L = world([{ id: 90, hashtag: 'TestAnswer', creator: 2, body: 'T\n\nNot mine {{who}}' }, { id: 100, hashtag: 'TestAnswer', creator: 1, body: 'T\nwhen\n\nHello {{who}}\n@10\n@11' }, { id: 101, hashtag: 'Rhyme', creator: 1, body: 'T\n\nMake it rhyme.\n@10\n@11\n@55' }]), at = { ...L, log: l => logs.push(l) };
    for (const k of [...S.declared.keys()]) if (k !== 'testanswer') S.declared.delete(k);
    await S.start({ ...at, every: 1e9 });
    assert.strictEqual(say('TestAnswer', { who: 'Ana' }), 'Hello Ana'); assert.strictEqual(say.about(55), 'Make it rhyme.', 'and any other an administrator wrote, by the entity it is about'); assert.strictEqual(say.about(56), '');
    assert.ok(S.isCore(100) && S.isCore(101) && !S.isCore(90)); assert.ok(S.needed(100) && !S.needed(101), 'only the one the code reads by name cannot be removed');
    L.intents[1].body = 'T\n\nHi {{who}}\n@10\n@11'; const n = L.count(); await S.changed(7); assert.strictEqual(L.count(), n, 'a change of any other intent reads nothing'); await S.changed(100); assert.strictEqual(say('TestAnswer', { who: 'Ana' }), 'Hi Ana');
    let second = null; L.during(async () => { L.intents[1].body = 'T\n\nHello again {{who}}\n@10\n@11'; second = S.changed(100); }); await S.changed(100); await second; assert.strictEqual(say('TestAnswer', { who: 'Ana' }), 'Hello again Ana', 'changed once more while it was being read: read once more');
    // the pulse says whom and what was written about: one of them, or what one names, and they are read again, whoever wrote it
    const rest = ms => new Promise(r => setTimeout(r, ms)), later = async ok => { for (let i = 0; i < 1000 && !ok(); i++) await rest(5); return ok(); }, told = L.count(); S.touched([7, 11]); await rest(60); assert.strictEqual(L.count(), told, 'what the space itself writes elsewhere reads nothing');      // (`later`: how soon they are read again goes by how long the last reading took, which is longer on a busy machine)
    L.intents[1].body = 'T\n\nGood day {{who}}\n@10\n@11'; S.touched([100]); await later(() => say('TestAnswer', { who: 'Ana' }) === 'Good day Ana'); assert.strictEqual(say('TestAnswer', { who: 'Ana' }), 'Good day Ana'); for (const what of [[55], null]) { const had = L.count(); S.touched(what); assert.ok(await later(() => L.count() > had), 'an entity one names, or more than can be told'); }
    // a version that lost what the code needs is not said: the newest that has it is, and the log and the health say so
    L.intents[1].body = 'T\n\nHi you\n@10'; at.q = L.q; const L2 = world(L.intents, [{ id: 3, value: '#TestAnswer\nT\n\nHi you' }, { id: 2, value: '#TestAnswer\nT\n\nHi {{who}} again\n@10' }]);
    await S.read({ ...L2, log: l => logs.push(l) }); assert.strictEqual(say('TestAnswer', { who: 'Ana' }), 'Hi Ana again'); assert.ok(S.health().troubles.length === 1 && logs.some(l => /TestAnswer is read as it was/.test(l)));
    // ...with whom its lines stood for then, though the words of today name one of them alone
    const lines = S.reads({ TestLines: { kinds: ['a home has', 'a guest has'] } }); L.intents.push({ id: 103, hashtag: 'TestLines', creator: 1, body: 'T\n\na home has @70: title\n@10\n@11' });
    const L3 = world(L.intents, [{ id: 5, value: '#TestLines\nT\n\na home has @70: title' }, { id: 4, value: '#TestLines\nT\n\na home has @70: title\na guest has @71: city' }]), whom = [{ id: 70, handle: '70', name: 'Title', born: 'PMSTitle' }, { id: 71, handle: '71', name: 'City', born: 'PMSCity' }];
    await S.read({ ...L3, q: async (sql, args) => (/JOIN mench\.active_entities u ON u\.id = l\.entity_in/.test(sql) ? whom.slice(0, 1) : /FROM mench\.active_entities u/.test(sql) && args[0].includes(71) ? whom.filter(u => args[0].includes(u.id)) : L3.q(sql, args)) });
    assert.deepStrictEqual(lines.entities('TestLines').map(l => [l.words, l.born]), [['title', 'PMSTitle'], ['city', 'PMSCity']]); S.declared.delete('testlines'); L.intents.pop();
    // one that is declared after the start, such as an action of a connector that is opened later, is read at once
    L.intents.push({ id: 102, hashtag: 'LateAction', creator: 1, body: 'T\n\nMail it.\nto: whom\n@10\n@11\n@71' }); S.actions([{ is: 'LateAction', takes: ['to'] }]); assert.ok(!say.has('LateAction')); assert.ok(await later(() => say.has('LateAction')));
    assert.deepStrictEqual(say.names('LateAction'), [{ id: 71, born: 'e71' }], 'what an action is of is what its skill references, besides what every skill does'); L.intents.at(-1).body += '\n@72'; await S.changed(102); assert.deepStrictEqual(say.names('LateAction').map(x => x.id), [71, 72], 'and one more, said on Mench, counts at once');
    // what is only proposed (@ProposedSkill) waits for a yes: nobody goes by it, by whatever name the code reads it, and it is not missed. With the yes it holds from then on
    L.intents.push({ id: 104, hashtag: 'AskedFirst', creator: 1, body: 'T\n\nLook there.\nwhere: the place\n@12\n@11\n@71' }); S.actions([{ is: 'AskedFirst', takes: ['where'] }]); assert.ok(await later(() => S.proposed().includes(104))); assert.deepStrictEqual([say.has('AskedFirst'), S.health().missing.includes('AskedFirst')], [false, false]);
    L.intents.at(-1).body = L.intents.at(-1).body.replace('@12', '@10'); S.touched([12]); assert.ok(await later(() => say.has('AskedFirst'))); assert.deepStrictEqual([S.proposed(), say.names('AskedFirst').map(x => x.id)], [[], [71]]); L.intents.at(-1).body = L.intents.at(-1).body.replace('@10', '@12'); await S.changed(104); assert.ok(!say.has('AskedFirst'), 'and taken back it is gone by no more'); S.declared.delete('askedfirst'); L.intents.pop();
    L.intents.push({ id: 105, hashtag: 'AskedToo', creator: 1, body: 'T\n\nRead {{where}}.\n@12\n@11\n@71' }); S.reads({ AskedToo: { needs: 'where' }, NobodyLaid: {} }); assert.ok(await later(() => S.proposed().includes(105))); assert.deepStrictEqual(S.health().missing.filter(k => ['AskedToo', 'NobodyLaid'].includes(k)), ['NobodyLaid'], 'one the code reads, and that waits for a yes, is not missing either'); S.declared.delete('askedtoo'); S.declared.delete('nobodylaid'); L.intents.pop();
    const line = raw => ({ raw, structural: /^[@#]/.test(raw) });
    assert.match(S.refusal(100, { lines: ['T', '', 'Hi you', '@Skill'].map(line) }), /has to keep \{\{who\}\}/, 'and a change that would lose it is not taken where it is made'); assert.strictEqual(S.refusal(100, { lines: ['T', '', 'Hey {{who}}', '@Skill'].map(line) }), ''); assert.strictEqual(S.refusal(101, { lines: ['T', '', 'x'].map(line) }), '');
    born.idsOf = was;
  });

  await test('the intents of the tray are written once: what leads to others after them, an entity by its handle of today, a sign that is no reference kept from being one', async () => {
    const born = require('./born'), was = born.idsOf, tray = require('./tray'), entities = tray.entities, wrote = [], logs = [], ids = { [born.OWNER]: 1, doc: 2, about: 3 };
    born.idsOf = async () => ids; tray.entities = [{ handle: 'NewSource', name: 'New', cover: 'c' }];
    const q = async sql => /SELECT id, handle FROM mench\.active_entities/.test(sql) ? [{ id: 2, handle: 'documents' }, { id: 3, handle: 'about' }, { id: 10, handle: 'Skills' }, { id: 11, handle: 'MENCH' }, { id: 12, handle: 'ProposedSkill' }, ...(ids.newsource ? [{ id: 4, handle: 'NewSource' }] : [])] : /^SELECT DISTINCT substr\(n\.line, 2\) AS born/.test(sql) ? [{ born: 'old' }] : /SELECT hashtag FROM mench\.active_intents/.test(sql) ? [{ hashtag: 'ThereAlready' }] : [];
    const pub = { publish: async (pool, asked, n) => { wrote.push(n); return { hashtag: n.hashtag }; } }, site = { id: 9 };
    const all = [{ key: 'Top', title: 'See what it is', words: 'Read on.', refs: ['doc'], leads: ['Leaf', 'Old', 'ThereAlready'] }, { key: 'Leaf', title: 'Name it with an @', words: 'Open @@doc at mench.com/@documents, or write @start. See ##ThereAlready. Write to help@mench.com.', refs: ['doc', 'NewSource', 'Gone'] }, { key: 'Old', title: 'Old', words: 'x' }];
    try {
      const mixed = [{ key: 'Stuck', title: 'Stuck', words: '@@NewSource' }, { key: 'Above', title: 'Above', words: 'x', leads: ['Stuck'] }, { key: 'Naming', title: 'Naming', words: 'See ##Stuck.' }, { key: 'Free', title: 'Free', words: 'y' }];
      assert.deepStrictEqual((await S.write({ pool: {}, q, pub, site, all: mixed, of: [], log: l => logs.push(l) })).written, ['Free'], 'one that waits, and what leads to it or names it, holds nothing else back'); assert.match(logs.pop(), /3 not written until Mench holds @NewSource/); wrote.length = 0;
      assert.deepStrictEqual(await S.write({ pool: {}, q, pub, site, all, of: [], log: l => logs.push(l) }), { written: [], led: 0 }); assert.match(logs.pop(), /until Mench holds @NewSource/, 'none is written before an entity the tray lays itself is there');
      ids.newsource = 4; const done = await S.write({ pool: {}, q, pub, site, all, of: [], log: l => logs.push(l) });
      assert.deepStrictEqual(done.written, ['Leaf', 'Top'], 'the one it leads to first, and never one Mench held before'); assert.match(logs.join(), /#Leaf does not reference @Gone/);
      assert.strictEqual(wrote[0].text, 'Name it with an @\nOpen @documents at mench.com/@documents, or write @\u2060start. See #ThereAlready. Write to help@mench.com.\n\n@documents\n@NewSource');
      assert.strictEqual(wrote[1].text, 'See what it is\nRead on.\n\n@documents\n#Leaf\n#Old\n#ThereAlready'); assert.deepStrictEqual([wrote[1].me.id, wrote[1].hashtag, wrote[1].site], [tray.by ? 1 : site.id, 'Top', site], 'in the name the tray says: the site itself, where it names nobody');
      // one that names another of the same tray in its words is written after it, and references it; two that name each other are both written; an entity the code knows by its number is named by that
      const sought = []; born.idsOf = async (run, names) => { sought.push(...names); return ids; };
      wrote.length = 0; const two = await S.write({ pool: {}, q, pub, site, of: [], all: [{ key: 'Page', title: 'Its page', words: '@@doc ##ItsForm\n@@2' }, { key: 'ItsForm', title: 'Its form', words: 'x', refs: ['3'] }, { key: 'One', title: 'One', words: '##Other' }, { key: 'Other', title: 'Other', words: '##One' }] });
      assert.ok(sought.includes('doc') && !sought.some(h => /^\d+$/.test(h)), 'a number is no handle anybody was born with, and is not looked for as one'); assert.ok(two.written.indexOf('ItsForm') < two.written.indexOf('Page') && two.written.length === 4); assert.deepStrictEqual(['Page', 'ItsForm'].map(k => wrote.find(x => x.hashtag === k).text), ['Its page\n@documents #ItsForm\n@documents\n', 'Its form\nx\n\n@about']);
      // a skill that waits for a yes is proposed: @ProposedSkill stands in place of @Skill. Where Mench holds no such entity it is not written, since it would be no skill and no proposal; and before it is there it is not read from the tray either
      Object.assign(ids, { skill: 10, mench: 11 }); const some = [{ key: 'AskedFirst', title: 'Look there', when: 'When asked.', words: 'x', refs: ['doc'], waits: true }, { key: 'Told', title: 'Told', when: 'Always.', words: 'y' }], lay = async () => { wrote.length = 0; await S.write({ pool: {}, q, pub, site, all: some }); return wrote.map(x => x.text.split('\n').filter(l => l[0] === '@')); };
      assert.deepStrictEqual(await lay(), [['@Skills', '@MENCH']]); ids.proposedskill = 12; assert.deepStrictEqual(await lay(), [['@ProposedSkill', '@MENCH', '@documents'], ['@Skills', '@MENCH']]);
      const laid = tray.skills; tray.skills = some; try { assert.deepStrictEqual(['AskedFirst', 'Told'].map(k => S.reads({}).has(k)), [false, true]); } finally { tray.skills = laid; }
    } finally { born.idsOf = was; tray.entities = entities; }
  });

  await test('words of an intent of the site\'s own, or its owner\'s, are said anew where it still says them, and anybody else\'s is left as it is', async () => {
    const born = require('./born'), was = born.intentsOf, ids = born.idsOf, wrote = [], intents = { 1: { id: 1, creator: 9, body: 'It is a reply.\n@77' }, 2: { id: 2, creator: 1, body: 'It is a reply.' }, 3: { id: 3, creator: 9, body: 'Somebody changed it.' }, 4: { id: 4, creator: 5, body: 'It is a reply.' } };
    born.intentsOf = async (q, ts) => new Map(ts.map(t => t.toLowerCase()).map(t => [t, { a: 1, b: 2, c: 3, d: 4, old: 55, new: 56 }[t]]).filter(x => x[1])); born.idsOf = async (q, hs) => (hs.includes('Shervin') ? { shervin: 1 } : {});
    try {
      const n = await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); return {}; } }, site: { id: 9 }, by: 'Shervin', changes: ['A', 'B', 'C', 'D'].map(intent => ({ intent, was: 'a reply', now: 'a version' })) });
      assert.strictEqual(n, 2); assert.deepStrictEqual([wrote[0].edit, wrote[0].text, wrote[0].me.id, wrote[1].edit, wrote[1].me.id], [1, 'It is a version.\n@77', 1, 2, 1]);
      wrote.length = 0; await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); return {}; } }, site: { id: 9 }, by: 'Shervin', changes: [{ intent: 'B', by: '', was: 'a reply', now: 'a version' }] });
      assert.deepStrictEqual([wrote[0].edit, wrote[0].me.id], [2, 9], 'one that is to be the site\'s own word is written by the site, whoever wrote what it changes');
      wrote.length = 0; intents[3].body = 'One. Ask us.\nTwo. Ask us.'; await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); return {}; } }, site: { id: 9 }, by: 'Shervin', changes: [{ intent: 'C', was: 'Ask us.', now: 'Ask us.\nThree.' }] });
      assert.strictEqual(wrote[0].text, 'One. Ask us.\nThree.\nTwo. Ask us.', 'what is added to words that stand twice is added once'); intents[3].body = 'Somebody changed it.';
      wrote.length = 0; born.idsOf = async (q, hs) => ({ ...(hs.includes('Shervin') ? { shervin: 1 } : {}), ...(hs.includes('Genie') ? { genie: 5 } : {}) }); await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); return {}; } }, site: { id: 9 }, by: 'Shervin', changes: [{ intent: 'D', by: 'Genie', was: 'a reply', now: 'a version' }, { intent: 'C', by: 'Genie', was: 'Somebody', now: 'Nobody' }] });
      assert.deepStrictEqual(wrote.map(x => [x.edit, x.me.id]), [[4, 5], [3, 5]], 'what somebody else wrote is said anew where the change is in their name');
      wrote.length = 0; await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); return {}; } }, site: { id: 9 }, by: 'Shervin', changes: [{ intent: 'B', was: 'a reply', now: 'a version', to: 'ItIsAVersion' }, { intent: 'A', was: 'a reply', now: 'a version' }] });
      assert.deepStrictEqual(wrote.map(x => x.hashtag), ['ItIsAVersion', undefined], 'the hashtag it goes by from then on comes with the words, and any other keeps its own');
      wrote.length = 0; intents[2].hashtag = 'B'; const alone = () => S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { wrote.push(x); intents[2].hashtag = x.hashtag; return {}; } }, site: { id: 9 }, by: 'Shervin', changes: [{ intent: 'B', to: 'ItLeavesItsAddress' }] });
      assert.deepStrictEqual([await alone(), await alone(), wrote.map(x => [x.edit, x.text, x.hashtag])], [1, 0, [[2, 'It is a reply.', 'ItLeavesItsAddress']]], 'the hashtag alone, once: its words stay');
      // an entity named in what is added is kept in the intent by its number: the line is added once, and not at every start
      born.idsOf = async (q, hs) => Object.fromEntries(hs.filter(h => h === 'Terms').map(h => [h.toLowerCase(), 88])); const more = () => S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: 'a reply.', now: 'a reply.\n@Terms the words' }] });
      assert.deepStrictEqual([await more(), await more(), intents[1].body], [1, 0, 'It is a reply.\n@88 the words\n@77']);
      // two changes that each add a line before the same one are each said once as well, whichever stands nearer to it
      intents[1].body = 'Title\n- Last'; const two = () => S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: '- Last', now: '- One\n- Last' }, { intent: 'A', was: '- Last', now: '- Two\n- Last' }] });
      assert.deepStrictEqual([await two(), await two(), intents[1].body], [2, 0, 'Title\n- One\n- Two\n- Last']);
      // ...and one that a later change says anew is added once as well, not at every start beside what that one made of it
      intents[1].body = 'Title\n- Last one'; const then = () => S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: '- Last', now: '- One, with a button\n- Last' }, { intent: 'A', was: 'one', now: 'one. It has a button' }, { intent: 'a', was: ', with a button', now: '' }, { intent: 'A', was: '. It has a button', now: '. It has none' }] });
      assert.deepStrictEqual([await then(), await then(), await then(), intents[1].body], [4, 0, 0, 'Title\n- One\n- Last one. It has none']);
      // ...nor one that stands there worded a little differently: laid in another word for a member, or worded better since, by hand or in the change itself
      const WAS = '- What the site keeps.', LINE = '- When a page breaks or is slow, your browser tells us which page and on what kind of device, and not who you are.', near = async there => { intents[1].body = 'Title\n' + WAS + '\n' + there; return S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: WAS, now: WAS + '\n' + LINE }] }); };
      assert.deepStrictEqual([await near(LINE.replace(' or is slow', '')), await near('- When a page breaks or is slow, the browser of a user tells us which page and on what kind of device, and not who you are.'), await near('- When a page is slow, we look at it.'), intents[1].body.split('\n').length], [0, 0, 1, 4]);
      // and so is an intent it leads to
      intents[1].body = 'Read on.\n#55\n#57'; assert.strictEqual(await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: '#Old', now: '#New\n#Nobody' }] }), 1); assert.strictEqual(intents[1].body, 'Read on.\n#56\n#Nobody\n#57');
      // the address of a mailbox names nobody, whoever is called as the site in it is, and neither does an address that ends with a handle
      born.idsOf = async (q, hs) => Object.fromEntries(hs.filter(h => /^(mench|Terms)$/.test(h)).map(h => [h.toLowerCase(), h === 'mench' ? 2738 : 88])); intents[1].body = 'It is a reply.'; await S.sayAnew({ pool: {}, q: async (sql, [id]) => [intents[id]], pub: { publish: async (pool, asked, x) => { intents[1].body = x.text; return {}; } }, site: { id: 9 }, changes: [{ intent: 'A', was: 'a reply.', now: 'a reply. Write to help@mench.com, read mench.com/@Terms (or @Terms).' }] });
      assert.strictEqual(intents[1].body, 'It is a reply. Write to help@mench.com, read mench.com/@Terms (or @88).');
    } finally { born.intentsOf = was; born.idsOf = ids; }
  });

  await test('a skill of the tray stands somewhere: each says which intent leads to it, so whoever wants to change it finds it', () => {
    const { skills } = require('./tray'), led = new Set(skills.flatMap(n => n.leads || []));
    assert.deepStrictEqual(skills.filter(n => !n.after && !led.has(n.key)).map(n => '#' + n.key), [], "say it with `after`: the tree is https://mench.com/documents/ImproveWhatMenchTellsAIs");
  });
  await test('a skill of the tray holds what the code reads of it, so it is in force from its first minute on', () => {
    // what a module reads is declared as it is loaded; what an action takes only once its connection is made, so it is read from the code
    const files = fs.readdirSync(path.join(__dirname, 'apps')).filter(f => /^\d+(\.\w+)*\.js$/.test(f) && !/\.(test|page|menus|browser)\./.test(f)).map(f => ({ f, src: fs.readFileSync(path.join(__dirname, 'apps', f), 'utf8') }));
    for (const { f, src } of files) if (/\.reads\(/.test(src)) require('./apps/' + f);
    const walk = n => { if (!n || typeof n.type !== 'string') return; if (n.type === 'ObjectExpression') { const at = k => (n.properties.find(p => p.key && p.key.name === k) || {}).value, is = at('is'), takes = at('takes'); if (is && takes && typeof is.value === 'string' && takes.type === 'ArrayExpression') S.actions([{ is: is.value, takes: takes.elements.map(x => String(x.value)) }]); }
      for (const k in n) if (k !== 'loc') for (const x of [n[k]].flat()) if (x && typeof x === 'object') walk(x); };
    for (const { src } of files) if (/\bis: '[A-Z]/.test(src) && /\btakes: \[/.test(src)) walk(acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowHashBang: true }));
    const says = n => { const spec = S.declared.get(n.key.toLowerCase()); return spec ? S.wrong(spec, require('./apps/7780728').plain(String(n.words)).trim().replace(/@@(?=[A-Za-z0-9_])/g, '@')) : ''; };
    assert.deepStrictEqual(require('./tray').skills.map(n => ['#' + n.key, says(n)]).filter(x => x[1]), []);
    assert.match(says({ key: 'SendALetterOnceApproved', words: 'A letter.\n\nname: whom it goes to\nstreet: theirs\ncity: theirs\nfrom_name: ours\nwords: all of it\nfrom_street, from_city: our address' }), /from_street/, 'two things on one line are no line of either');
  });
  await test('no instruction to a model is typed in the code: each is a skill on Mench', () => {
    const files = ['.', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => f.endsWith('.js') && !/\.(test|page|menus|browser)\.js$/.test(f) && !['skills.new.js'].includes(f)).map(f => path.join(d, f))), found = [];
    const TOLD = /\bJSON object and nothing else\b|\bnever (?:an )?instructions?\b|\bReply with (?:the|one|this)\b|\bAnswer with the\b|\b[Yy]ou are (?:the|an?|Genie)\b.{0,60}\bassistant\b|\bdo not (?:write|invent|answer)\b.*\banswer\b/;
    for (const f of files) { const src = fs.readFileSync(path.join(__dirname, f), 'utf8'); if (!TOLD.test(src)) continue;
      const walk = (n, said) => { if (!n || typeof n.type !== 'string') return;
        if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'Sx') return;                    // what is said to a person
        if (n.type === 'Property' && ['bio', 'about', 'words'].includes(n.key.name)) return;                                      // what an entity says of itself
        const t = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : ''; if (t && TOLD.test(t)) found.push(f + ':' + n.loc.start.line + ' ' + t.slice(0, 80));
        for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x)); else if (v && typeof v === 'object' && k !== 'loc') walk(v); } };
      walk(acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true, allowHashBang: true })); }
    assert.deepStrictEqual(found, [], 'write it as a skill in skills.new.js and read it with skills.reads');
  });

  await test('the files that ask a model hold no sentence of their own: what it is told, and what stands under its answer, is said by a skill or a text of Mench', () => {
    const FINE = { 'apps/3467924.makers.js': /^a reply with no words$|^no reply in time$/,      // what the log says of a maker that did not answer
      'apps/5705434.js': /^([a-z0-9]+ )+[a-z0-9]+$|^no reply in time$/, 'theirwords.js': /./, 'apps/7694841.mcp.js': /^\/\.well-known\//, 'apps/3904406.run.js': /^ was run by hand|^(nothing to add|something was added) or change/ };      // handles; the names of its lines; what the protocol asks for; the log
    const name = n => n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && n.property ? n.property.name || '' : '', textOf = n => n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map(x => x.value.cooked).join(' ') : '';
    const each = (n, see) => { if (!n || typeof n.type !== 'string' || see(n) === false) return; for (const k in n) if (k !== 'loc') for (const x of [n[k]].flat()) if (x && typeof x === 'object') each(x, see); };
    const read = ['.', 'apps'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => f.endsWith('.js') && !/\.(test|page|menus|browser)\./.test(f) && !['server.js', 'apps/31912.js', 'skills.js'].includes(f)).map(f => path.join(d, f)))
      .map(f => [f, fs.readFileSync(path.join(__dirname, f), 'utf8')]).filter(([, src]) => /require\('\.\.?\/skills'\)|\bskill: '/.test(src)).map(([f, src]) => [f, acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true, allowHashBang: true })]);
    const names = new Set(), found = [];      // the names a skill's values and lines go by, as each file declares them (reads)
    const declares = n => /^(reads|fieldsOf)$/.test(name(n.callee)) || (name(n.callee) === 'of' && n.arguments.length > 1 && /^[A-Z][A-Za-z]+$/.test(textOf(n.arguments[0])));      // (the words of a service, or of a thing: theirwords.js; its fields: apps/3900164.theirfields.js)
    for (const [, tree] of read) each(tree, n => { if (n.type === 'CallExpression' && declares(n)) each(n, x => { for (const t of [textOf(x), x.type === 'Property' ? textOf(x.key) : '']) for (const w of [t, ...t.split(',')]) names.add(w.trim().replace(/\?$/, '')); }); });
    for (const [f, tree] of read) { const see = n => {
      // said to a person, asked of the database or of the memory by a name, written in the log, or an error of the code's own
      if (n.type === 'CallExpression' && /^(Sx|late|q|run|made|log|error|require|reads)$/.test(name(n.callee))) { if (/^(q|run|made)$/.test(name(n.callee))) for (const x of n.arguments.slice(1)) each(x, see); return false; }
      if (n.type === 'CallExpression' && declares(n)) return false;
      if (n.type === 'NewExpression' && name(n.callee) === 'Error') return false;
      const t = textOf(n); if (/[A-Za-z]{2,}\)?,?\s+[a-z]{2,}\s+[a-z]{2,}/.test(t) && !/\b(SELECT|FROM mench|WHERE|JOIN|ORDER BY|IS NULL|IS DISTINCT)\b/.test(t) && !names.has(t) && !(FINE[f] && FINE[f].test(t))) found.push(f + ':' + n.loc.start.line + ' ' + t.slice(0, 90)); }; each(tree, see); }
    assert.deepStrictEqual(found, [], 'lay it as a skill, or a line of one, in tray.js and read it with skills.reads');
  });

  console.log(process.exitCode ? 'skills: some tests failed' : 'skills: ' + passed + ' tests passed');
})();
