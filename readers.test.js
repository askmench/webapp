'use strict';
const test = require('node:test'), assert = require('node:assert');
const make = require('./readers'), given = require('./given');
const { linesOf } = make;

const ANY = 27984, ALL = 43513, NOT = 43514, INTENT = 44161, RUNS = given.RUNS, LIMITS = [ALL, ANY, NOT, INTENT];
const MARKS = { [ANY]: ';@', [ALL]: ':@', [NOT]: ',@', [RUNS]: '_@', [INTENT]: ':#', 31834: '+#', 31835: '@' }, mark = id => MARKS[id] || '';
const me = { id: 1, handle: 'Shervin', name: 'Shervin' };
const row = (type, handle, more = {}) => ({ type, value: null, entity_in: 9, handle, name: '', hashtag: null, ...more });
const lines = (rows, more = {}) => linesOf(rows, { limits: LIMITS, mark, me, ...more }).map(x => x.line);

test('a reply to an open intent starts open, whomever the intent names', () => {
  assert.deepStrictEqual(lines([]), []);
  assert.deepStrictEqual(lines([row(RUNS, 'Ana')]), []);
});

test('a reply starts with every limit of the intent it answers, as it stands there', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Superhost')]), [';@Superhost']);
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(ALL, 'Vancouver', { value: 'north  side' })]), [':@Camp', ':@Vancouver north side']);
  assert.deepStrictEqual(lines([row(INTENT, null, { entity_in: null, hashtag: 'SafetyWalk' })]), [':#SafetyWalk']);
  assert.deepStrictEqual(linesOf([row(ANY, 'Superhost', { name: 'Superhost Management' })], { limits: LIMITS, mark, me })[0].name, 'Superhost Management');
});

test('whom the work of the intent is given to reads the reply, and is given nothing by it', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners'), row(RUNS, 'Ana', { entity_in: 5 })]), [';@Cleaners', ';@Ana']);
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners'), row(RUNS, 'Shervin', { entity_in: 1 })]), [';@Cleaners']);      // whoever writes it reads it anyway
  assert.deepStrictEqual(lines([row(ANY, 'Ana', { entity_in: 5 }), row(RUNS, 'Ana', { entity_in: 5 })]), [';@Ana']);      // said once
});

test('who wrote the intent reads the reply where its limits leave them out', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners')], { writer: { handle: 'Bob', name: 'Bob' } }), [';@Cleaners', ';@Bob']);
});

test('a reply to an intent for everybody but some, or from some time on, names nobody, which would keep it to them', () => {
  assert.deepStrictEqual(lines([row(NOT, 'Dee'), row(RUNS, 'Ana', { entity_in: 5 })]), [',@Dee']);
  assert.deepStrictEqual(lines([row(INTENT, null, { entity_in: null, hashtag: 'Guide' }), row(NOT, 'Dee'), row(RUNS, 'Ana', { entity_in: 5 })]), [':#Guide', ',@Dee']);
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners'), row(NOT, 'Dee'), row(RUNS, 'Ana', { entity_in: 5 })]), [';@Cleaners', ',@Dee', ';@Ana'], 'where it says whom it is for, who runs it is one of them');
  assert.deepStrictEqual(lines([row(NOT, 'Team')], { writer: { handle: 'Bob', name: 'Bob' }, apart: true }), [';@Shervin', ';@Bob'], 'its writer is in the team it leaves out: it is kept to the two who speak');
});

test('a limit that cannot be written again never opens the reply to more people: it is kept to the two who speak', () => {
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(99, 'Gone')], { limits: [...LIMITS, 99] }), [';@Shervin']);
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(ALL, null)], { writer: { handle: 'Bob' } }), [';@Shervin', ';@Bob']);
});

// the door every intent of a member's goes through
const door = ({ rows = [], closed = [], limited = false, refs = [], people = [], reads = false, out = false, openers = [] }) => {
  const asked = [], q = async (sql, args) => { asked.push({ sql, args }); return /AS reads/.test(sql) ? [{ id: 7, handle: 'Bob', name: 'Bob', reads, out }] : /SELECT p\.id, p\.entity_creator AS creator/.test(sql) ? closed : rows; };
  const pub = { types: async () => ({ byId: new Map(Object.entries(MARKS).map(([id, m]) => [Number(id), { prefix: m.slice(0, -1), sign: m.slice(-1) }])) }), parse: async () => ({ refs }), isLimited: () => limited };
  return { asked, ...make({ q, pub, LIMITS, OPEN: 'OPEN($L)', GRANTED: (a, w) => 'GRANTED(' + a + ',' + w + ')', realPeople: async () => ({ human: new Set(people) }), openers: async () => openers }) };
};
const says = (id, sign, name, more = {}) => ({ sign, creates: false, value: '', as: { id }, node: sign === '@' ? { id: more.id || 9, handle: name, name } : { id: more.id || 9, hashtag: name }, ...more });
const answers = id => ({ sign: '#', creates: false, node: { id }, as: { id: 31834 } });

test('a reply says who reads it where it did not say so itself', async () => {
  const d = door({ refs: [answers(50)], closed: [{ id: 50, creator: 1 }], rows: [row(ANY, 'Superhost')] });
  assert.deepStrictEqual((await d.due('Yes\n+#Plan', me)).map(x => x.line), [';@Superhost']);
  assert.match(d.asked[0].sql, /NOT OPEN\(\$2\) AND \(p\.entity_creator = \$3 OR \$4 OR GRANTED\(p,\$3\)\)/);      // only an intent its writer may open
});

test('how many people can open a reply: whoever it is kept to, its writer and who administers the site, each once', async () => {
  const spaces = require('./spaces'); spaces.stub([{ id: 60, handle: 'Superhost', people: { 1: 'admin', 2: 'member' } }, { id: 61, handle: 'Canada', up: 60, people: { 2: 'member', 3: 'member' } }, { id: 62, handle: 'Payroll', people: { 1: 'admin', 2: 'member', 4: 'member' } }]);
  const at = { people: [1, 2, 3, 4, 7, 9], openers: [9, 1] }, many = (rows, { creator = 1, stop, reads = true } = {}) => { const d = door({ ...at, rows, reads }); return d.of({ id: 50, creator }, me).then(lines => d.count([...lines, ...(stop ? [{ line: stop, stop: true }] : [])], me)); };
  const kept = id => row(ANY, 'Space' + id, { entity_in: id });
  assert.strictEqual(await many([kept(60)]), 4, 'in it, in the one under it, and who administers the site'); assert.strictEqual(await many([kept(61)]), 4, 'and in the one above it'); assert.strictEqual(await many([kept(60)], { stop: '@OnlyThisSpace' }), 3, 'as far as the intent goes, and no further'); assert.strictEqual(await many([kept(62)], { stop: '@OnlyWhoRunsTheSpace' }), 2);
  assert.strictEqual(await many([kept(60), kept(62)]), 5, 'each once'); assert.strictEqual(await many([kept(60)], { creator: 7, reads: false }), 5, 'and who wrote the intent, where its limits leave them out'); assert.strictEqual(await many([kept(60), row(RUNS, 'Ana', { entity_in: 4 })]), 5, 'and whom its work is given to');
  assert.strictEqual(await many([row(ANY, 'Ana', { entity_in: 4 })]), 0, 'people alone are named already'); assert.strictEqual(await many([kept(60), row(ALL, 'Camp')]), 0, 'a limit that has to hold beside others is not counted wrong'); assert.strictEqual(await many([kept(60), row(INTENT, null, { entity_in: null, hashtag: 'SafetyWalk' })]), 0);
  assert.strictEqual(await many([]), 0, 'everyone'); spaces.stub();
});
test('nothing is added to an intent that names its readers, that answers nothing, or that only names another intent', async () => {
  const crew = { closed: [{ id: 50, creator: 1 }], rows: [row(ANY, 'Superhost')] }, due = async refs => (await door({ ...crew, limited: true, refs: [answers(50), ...refs] }).due('Yes\n+#Plan', me)).map(x => x.line);
  assert.deepStrictEqual(await due([says(ANY, '@', 'Ana')]), []); assert.deepStrictEqual(await due([says(NOT, '@', 'Ana')]), [';@Superhost'], 'one that only says who must not read it is for the readers of the intent, but those');
  const none = door({ refs: [] }); assert.deepStrictEqual(await none.due('Hello', me), []); assert.strictEqual(none.asked.length, 0);
  assert.deepStrictEqual(await door({ refs: [{ sign: '#', creates: false, node: { id: 50 }, as: { id: 4228 } }], closed: [{ id: 50, creator: 1 }] }).due('See #Plan', me), []);
});

test('who wrote the intent is named only where they are a person its limits leave out', async () => {
  const at = { refs: [answers(50)], closed: [{ id: 50, creator: 7 }], rows: [row(ANY, 'Superhost')] }, of = async more => (await door({ ...at, ...more }).due('Yes', me)).map(x => x.line);
  assert.deepStrictEqual(await of({ people: [7] }), [';@Superhost', ';@Bob']);
  assert.deepStrictEqual(await of({ people: [] }), [';@Superhost']);                    // an AI model, a connection
  assert.deepStrictEqual(await of({ people: [7], reads: true }), [';@Superhost']);      // in the space already
  assert.deepStrictEqual(await of({ people: [7], out: true }), [';@Shervin', ';@Bob'], 'left out by their own limits, whoever is named: the two who speak');
});

// what is written inside an intent: the choices of a question, and the intent a #hashtag nobody had starts
test('a choice, and an intent a new hashtag starts, are read by whoever reads the intent they are written in', async () => {
  const d = door({}), of = (refs, author = 1) => d.within(refs, me, author, async () => [{ handle: 'Bob', name: 'Bob' }]);
  assert.deepStrictEqual(await of([says(ANY, '@', 'Superhost'), says(RUNS, '@', 'Ana', { id: 5 }), says(31835, '@', 'Coffee'), { sign: '#', creates: true, name: 'NewIdea', as: { id: 4228 } }]), [';@Superhost', ';@Ana']);
  assert.deepStrictEqual(await of([says(31835, '@', 'Coffee')]), [], 'an open intent starts open ones');
  assert.deepStrictEqual(await of([says(ANY, '@', 'Superhost')], 7), [';@Superhost', ';@Bob'], 'written into an intent by somebody who may change it: its writer reads it too');
  assert.deepStrictEqual([await of([says(NOT, '@', 'Dee')], 7), await of([says(NOT, '@', 'Dee')])], [[',@Dee', '_@Bob'], [',@Dee']], 'and where it is for everybody but some, without keeping it to its writer');
  const spaces = require('./spaces'); spaces.stub([{ id: 60, handle: 'Superhost' }], { kept: [70] });
  assert.deepStrictEqual(await of([says(ANY, '@', 'Superhost', { id: 60 }), says(31835, '@', 'todo', { id: 70 })]), [';@Superhost', '@OnlyThisSpace'], 'and goes no further than the task it is in'); spaces.stub();
});
test('a program that changes an intent and leaves out who reads it does not open it', async () => {
  assert.deepStrictEqual(await door({ rows: [row(ANY, 'Superhost'), row(INTENT, null, { hashtag: 'Plan', value: 'x' })] }).still(50, 'New words'), [';@Superhost', ':#Plan x']);
  assert.deepStrictEqual(await door({ limited: true, rows: [row(ANY, 'Superhost')], refs: [says(ANY, '@', 'Ana')] }).still(50, 'New words\n;@Ana'), [], 'one that names its readers says who they are');
  assert.deepStrictEqual(await door({ limited: true, rows: [row(ANY, 'Superhost'), row(NOT, 'Ana'), row(NOT, 'Dan')], refs: [says(NOT, '@', 'Ana')] }).still(50, 'New words\n,@Ana'), [';@Superhost'], 'one that only says who must not read it is read by whoever could, and Dan is let in again');
  // that it goes no further than its space is no limit by itself: without it, the intent would be read by the spaces under it from then on
  const only = [row(ANY, 'Superhost'), row(31835, 'OnlyThisSpace', { entity_in: 70 })];
  assert.deepStrictEqual(await door({ rows: only }).still(50, 'New words'), [';@Superhost', '@OnlyThisSpace']);
  assert.deepStrictEqual(await door({ rows: only, refs: [says(31835, '@', 'OnlyThisSpace', { id: 70 })] }).still(50, 'New words\n@OnlyThisSpace'), [';@Superhost'], 'said once');
  assert.deepStrictEqual(await door({ rows: only.slice(1) }).still(50, 'New words'), [], 'an open intent stays open');
});
// what a text names, read by the grammar itself from the few things there are: [{ id, handle or hashtag, was: a name it had before }] (publish.js, parse)
const readBy = (...there) => async (q, text) => ({ refs: require('./engine/mench').tokenize(text).flatMap(l => l.segs.filter(s => s.ref)).map(s => ({ ...s, creates: false, node: there.find(x => !!x[s.sign === '@' ? 'handle' : 'hashtag'] && [String(x.id), x.handle || x.hashtag, x.was].some(n => String(n).toLowerCase() === s.name.toLowerCase())) || null })) });
test('an intent shows no photo that is not open to its writer, by its handle or by its number: showing it would open it', async () => {
  const seen = [], photo = { id: 900, handle: 'Image12ab' }, social = shut => require('./apps/3453406')({ pool: null, q: async (sql, args) => { seen.push({ sql, args }); return /FROM mench\.active_entities u/.test(sql) && shut ? [photo] : []; }, pub: { Say: class extends Error {}, parse: readBy(photo, { id: 5, handle: 'Ana' }, { id: 77, handle: 'Dan' }) }, LIMITS, OPEN: 'OPEN($L)', GRANTED: () => 'false', FILE_SEEN: (a, w) => 'SEEN(' + a + ',' + w + ')' });
  await assert.rejects(social(true).guard(me, 'Look\n@900'), /@900 is a photo or a video that is not open to you/, 'by its number, without the name it leads to');
  await assert.rejects(social(true).guard(me, 'Look\n@image12AB'), /@image12AB is a photo/, 'as it was typed');
  for (const t of ['See **@900**', 'See _@900_ there', '@\r900', '(@Image12ab)']) await assert.rejects(social(true).guard(me, t), /is a photo/, 'however it is typed: ' + JSON.stringify(t));
  const { sql, args } = seen[seen.length - 1]; assert.match(sql, /NOT SEEN\(u,1\)/); assert.deepStrictEqual(args, [[900]]);
  await social(false).guard(me, 'With @Ana and @77, not mail@home, `@900` or @Image12abé'); assert.deepStrictEqual(seen[seen.length - 1].args, [[5, 77]]);
});
test('whoever\'s key pays for an answer reads it too, so what is told beside the question is what they may read as well', async () => {
  const may = { 10: [1, 5], 11: [1] }, q = async (sql, args) => (/ AND OPEN\(\$2\)$/.test(sql) ? [] : /GRANTED\(p,\$2\)/.test(sql) ? args[0].filter(id => may[id].includes(args[1])).map(id => ({ id })) : []);
  const rules = make({ q, pub: {}, LIMITS, OPEN: 'OPEN($L)', GRANTED: (a, w) => 'GRANTED(' + a + ',' + w + ')', realPeople: async () => ({ human: new Set() }) });
  assert.deepStrictEqual([...await rules.tells(await rules.everyone({ only: [1] }), [10, 11])], [10, 11]);
  assert.deepStrictEqual([...await rules.tells(await rules.everyone({ only: [1], also: [5] }), [10, 11])], [10]);
});
test('an intent names no intent that is not open to its writer, by its hashtag, by one it had before or by its number', async () => {
  const seen = [], social = rows => require('./apps/3453406')({ pool: null, q: async (sql, args) => { seen.push({ sql, args }); return rows; }, pub: { Say: class extends Error {}, parse: readBy({ id: 5, hashtag: 'S0a', was: 'OurPrices' }, { id: 6, hashtag: 'Plan' }) }, LIMITS, OPEN: 'OPEN($L)', GRANTED: (a, w) => 'GRANTED(' + a + ',' + w + ')' });
  await assert.rejects(social([{ id: 5, handle: null }]).guard(me, 'Look\n#5'), /#5 is not open to you/, 'said by the number it was named by, never by its hashtag');
  await assert.rejects(social([{ id: 5, handle: null }]).guard(me, 'Look at **#OurPrices**'), /#OurPrices is not open to you/, 'and by the name it was named by, never by the one it goes by now');
  await assert.rejects(social([{ id: 6, handle: 'Bob' }]).guard(me, '+#Plan'), /@Bob has blocked you/);
  await social([]).guard(me, 'See #Plan, #5 and mail a#b', 77); const { sql, args } = seen[seen.length - 1];
  assert.deepStrictEqual([args[1], args[4]], [[6, 5], 77]); assert.match(sql, /p\.entity_creator = \$1 OR OPEN\(\$4\) OR GRANTED\(p,\$1\)/); assert.match(sql, /had\.intent_in = \$5/, 'what the intent names already stays');
  const before = seen.length; await social([]).guard({ ...me, admin: true }, '#5'); await social([]).guard(me, 'No names here'); assert.strictEqual(seen.length, before);
});
test('a list that asks who may read an intent names it for that reader, so whoever may open it sees what it is', () => {
  // TITLE(col) names no intent that has a limit, for anybody. In a question that knows its reader it is TITLE(col, me), or TITLE_PLAIN where the question itself keeps back what is not theirs
  const fs = require('fs'), path = require('path'), bare = [];
  for (const d of ['.', 'apps']) for (const f of fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.(?:test|page)\.js$/.test(f))) {
    const lines = fs.readFileSync(path.join(__dirname, d, f), 'utf8').split('\n');
    lines.forEach((l, i) => { if (/\bTITLE\('\w+\.body'\)/.test(l) && /\b(?:GRANTED|READABLE)\(/.test(l + (lines[i + 1] || ''))) bare.push(path.join(d, f) + ':' + (i + 1)); });
  }
  assert.deepStrictEqual(bare, []);
});
test('what is kept of a home page for whoever comes next is what a visitor may read, whoever asked first', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'server.js'), 'utf8'), kept = [...src.matchAll(/homeMemo\.set\(/g)].map(m => src.slice(m.index - 120, m.index));
  assert.ok(kept.length > 1 && kept.every(x => /feed = await visitorsFeed\(/.test(x)), 'a list that names intents to one reader is kept for all of them'); assert.match(src, /const visitorsFeed = site => reader\.run\(\{ me: null \}, /);
});

test('what a program writes with a key is read by its member alone until they open it', async () => {
  assert.deepStrictEqual((await door({}).held('A draft', me)).map(x => [x.line, x.name, !!x.stop]), [[';@Shervin', 'Shervin', false]]);
  // a reply too: it is not read as what it answers until its member opens it
  const reply = door({ refs: [answers(50)], closed: [{ id: 50, creator: 1 }], rows: [row(ANY, 'Superhost')] });
  assert.deepStrictEqual((await reply.held('Done\n+#Plan', me)).map(x => x.line), [';@Shervin']);
  assert.deepStrictEqual(await door({ limited: true }).held('Done\n;@Superhost', me), [], 'words that name who reads them stand as a member\'s would');
});

test('a program changes what is kept from the public, and keeps it so, and does not change what is open', async () => {
  assert.deepStrictEqual((await door({ rows: [row(ANY, 'Superhost')] }).held('New words', me, 50)).map(x => [x.line, x.stop]), [[';@Superhost', true]]);
  assert.strictEqual(await door({ rows: [] }).held('New words', me, 50), null, 'the new words of an open intent would be out at once');
  assert.deepStrictEqual(await door({ limited: true }).held('New words\n;@Shervin', me, 50), [], 'words that close it are taken');
});
