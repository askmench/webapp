'use strict';
const test = require('node:test'), assert = require('node:assert');
const make = require('./readers'), given = require('./given');
const { linesOf } = make;

const ANY = 27984, ALL = 43513, NOTE = 44161, RUNS = given.RUNS, LIMITS = [ALL, ANY, NOTE];
const MARKS = { [ANY]: ';@', [ALL]: ':@', [NOTE]: ':#', 31834: '+#' }, mark = id => MARKS[id] || '';
const me = { id: 1, handle: 'Shervin', name: 'Shervin' };
const row = (type, handle, more = {}) => ({ type, value: null, user_in: 9, handle, name: '', hashtag: null, ...more });
const lines = (rows, more = {}) => linesOf(rows, { limits: LIMITS, mark, me, ...more }).map(x => x.line);

test('a reply to an open note starts open, whomever the note names', () => {
  assert.deepStrictEqual(lines([]), []);
  assert.deepStrictEqual(lines([row(RUNS, 'Ana')]), []);
});

test('a reply starts with every limit of the note it answers, as it stands there', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Superhost')]), [';@Superhost']);
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(ALL, 'Vancouver', { value: 'north  side' })]), [':@Camp', ':@Vancouver north side']);
  assert.deepStrictEqual(lines([row(NOTE, null, { user_in: null, hashtag: 'SafetyWalk' })]), [':#SafetyWalk']);
  assert.deepStrictEqual(linesOf([row(ANY, 'Superhost', { name: 'Superhost Management' })], { limits: LIMITS, mark, me })[0].name, 'Superhost Management');
});

test('whom the work of the note is given to reads the reply, and is given nothing by it', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners'), row(RUNS, 'Ana', { user_in: 5 })]), [';@Cleaners', ';@Ana']);
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners'), row(RUNS, 'Shervin', { user_in: 1 })]), [';@Cleaners']);      // whoever writes it reads it anyway
  assert.deepStrictEqual(lines([row(ANY, 'Ana', { user_in: 5 }), row(RUNS, 'Ana', { user_in: 5 })]), [';@Ana']);      // said once
});

test('who wrote the note reads the reply where its limits leave them out', () => {
  assert.deepStrictEqual(lines([row(ANY, 'Cleaners')], { writer: { handle: 'Bob', name: 'Bob' } }), [';@Cleaners', ';@Bob']);
});

test('a limit that cannot be written again never opens the reply to more people: it is kept to the two who speak', () => {
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(99, 'Gone')], { limits: [...LIMITS, 99] }), [';@Shervin']);
  assert.deepStrictEqual(lines([row(ALL, 'Camp'), row(ALL, null)], { writer: { handle: 'Bob' } }), [';@Shervin', ';@Bob']);
});

// the door every note of a member's goes through
const door = ({ rows = [], closed = [], limited = false, refs = [], people = [], reads = false }) => {
  const asked = [], q = async (sql, args) => { asked.push({ sql, args }); return /AS reads/.test(sql) ? [{ id: 7, handle: 'Bob', name: 'Bob', reads }] : /SELECT p\.id, p\.creator/.test(sql) ? closed : rows; };
  const pub = { types: async () => ({ byId: new Map(Object.entries(MARKS).map(([id, m]) => [Number(id), { prefix: m.slice(0, -1), sign: m.slice(-1) }])) }), parse: async () => ({ refs }), isLimited: () => limited };
  return { asked, ...make({ q, pub, LIMITS, OPEN: 'OPEN($L)', GRANTED: (a, w) => 'GRANTED(' + a + ',' + w + ')', realPeople: async () => ({ human: new Set(people) }) }) };
};
const answers = id => ({ sign: '#', creates: false, node: { id }, as: { id: 31834 } });

test('a reply says who reads it where it did not say so itself', async () => {
  const d = door({ refs: [answers(50)], closed: [{ id: 50, creator: 1 }], rows: [row(ANY, 'Superhost')] });
  assert.deepStrictEqual((await d.due('Yes\n+#Plan', me)).map(x => x.line), [';@Superhost']);
  assert.match(d.asked[0].sql, /NOT OPEN\(\$2\) AND \(p\.creator = \$3 OR \$4 OR GRANTED\(p,\$3\)\)/);      // only a note its writer may open
});

test('nothing is added to a note that names its readers, that answers nothing, or that only names another note', async () => {
  assert.deepStrictEqual(await door({ limited: true, refs: [answers(50)], closed: [{ id: 50, creator: 1 }] }).due('Yes\n;@Ana\n+#Plan', me), []);
  const none = door({ refs: [] }); assert.deepStrictEqual(await none.due('Hello', me), []); assert.strictEqual(none.asked.length, 0);
  assert.deepStrictEqual(await door({ refs: [{ sign: '#', creates: false, node: { id: 50 }, as: { id: 4228 } }], closed: [{ id: 50, creator: 1 }] }).due('See #Plan', me), []);
});

test('who wrote the note is named only where they are a person its limits leave out', async () => {
  const at = { refs: [answers(50)], closed: [{ id: 50, creator: 7 }], rows: [row(ANY, 'Superhost')] }, of = async more => (await door({ ...at, ...more }).due('Yes', me)).map(x => x.line);
  assert.deepStrictEqual(await of({ people: [7] }), [';@Superhost', ';@Bob']);
  assert.deepStrictEqual(await of({ people: [] }), [';@Superhost']);                    // an AI model, a connection
  assert.deepStrictEqual(await of({ people: [7], reads: true }), [';@Superhost']);      // in the team already
});
