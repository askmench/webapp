'use strict';
// A page of the web as an entity, and what an answer cites (apps/7722709.js).
const test = require('node:test'), assert = require('node:assert');
const W = require('./7722709');
const mark = (text, found, looked) => { const r = W.marked(text, found || [], looked); return [r.text, r.pages.map(p => p.url + (p.title ? ' ' + p.title : ''))]; };

test('an address is kept without what only says how somebody came to it', () => {
  assert.strictEqual(W.canonical('https://WWW.Example.com/a?utm_source=openai&id=3#top'), 'https://www.example.com/a?id=3');
  assert.strictEqual(W.canonical('https://example.com/a?UTM_Campaign=x&fbclid=1&_ga=2&mc_eid=3&ref_src=tw&gl=us&ga=4&utm=5&ref=6&single=7'), 'https://example.com/a?gl=us&ga=4&utm=5&ref=6&single=7', 'what only says how somebody came to it goes, and nothing else');
  for (const no of ['ftp://example.com/x', 'https://user:pw@example.com/', 'javascript:alert(1)', '', 'https://example.com/' + 'x'.repeat(2100)]) assert.strictEqual(W.canonical(no), '', no);
});

test('the handle of a page is made from its title, without the name of the site or a possessive', () => {
  assert.strictEqual(W.handleWords("Vancouver's new short-term rental rules, explained | City Desk"), 'VancouverNewShortTermRentalRules'); assert.strictEqual(W.handleWords('West Ham hrozí gigantům, Aktuálně.cz'), 'WestHamHroziGigantumAktualneCz', 'an accent is no end of a word');
  assert.strictEqual(W.handleWords('Parking', 'www.harbour-stays.co.uk', true), 'ParkingHarbourstays', 'a page inside a website leaves a short name to the thing'); assert.strictEqual(W.handleWords('Hermitian matrix', 'en.wikipedia.org', true), 'HermitianMatrixWikipedia'); assert.strictEqual(W.handleWords('Airbnb', 'airbnb.com'), 'Airbnb');
  assert.strictEqual(W.handleWords('', 'news.airbnb.com'), 'NewsAirbnbCom'); assert.strictEqual(W.handleWords('Ok', 'example.org'), 'ExampleOrg');
  assert.strictEqual(W.pictureOf('https://e.com/a.png'), 'https://e.com/a.png'); for (const no of ['http://e.com/a.png', 'https://e.com/a b.png']) assert.strictEqual(W.pictureOf(no), '');
});

test('a page nobody said a title of is called by the words its address ends with, or by its site', () => {
  assert.strictEqual(W.nameFrom('https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-10/'), 'Fad press release 2026 12 10');
  assert.strictEqual(W.nameFrom('https://example.com/how_to%20wash-wool.html'), 'How to wash wool');
  assert.strictEqual(W.nameFrom('https://www.example.com/12345'), 'example.com'); assert.strictEqual(W.nameFrom('https://example.com/%E0%A4%A'), 'example.com');
});

test('ChatGPT: links in the words, one or several in parentheses, become marks, and a page is numbered once', () => {
  const a = 'https://a.com/rate', b = 'https://b.org/news';
  assert.deepStrictEqual(mark(`The rate is 2.25%. ([a.com](${a}?utm_source=openai)) It held in December ([a.com](${a}), [b.org](${b} "News")).`, [{ url: a + '?utm_source=openai', title: 'Policy rate' }, { url: b, title: 'News' }]),
    ['The rate is 2.25%.⟦1⟧ It held in December⟦1⟧⟦2⟧.', [a + ' Policy rate', b + ' News']]);
  assert.deepStrictEqual(mark(`As [the Bank of Canada](${a}) says, it held.`, [{ url: a, title: 'Policy rate' }]), ['As the Bank of Canada⟦1⟧ says, it held.', [a + ' Policy rate']]);
});

test('Grok: a number in brackets of its own is the citation, and says no title', () => {
  assert.deepStrictEqual(mark('It held.[[1]](https://a.com/x-y)[[2]](https://b.org/z) More.', [{ url: 'https://a.com/x-y', title: '1' }, { url: 'https://b.org/z', title: '2' }]), ['It held.⟦1⟧⟦2⟧ More.', ['https://a.com/x-y', 'https://b.org/z']]);
});

test('Muse: a place in the words, moved to the end of the word it falls in', () => {
  const words = 'Sálam 👋 the rate held today.', at = [...'Sálam 👋 the rate he'].length;
  assert.deepStrictEqual(mark(words, [{ url: 'https://a.com/1', title: 'A', at }, { url: 'https://b.org/2', title: 'B', at: [...words].length }]), ['Sálam 👋 the rate held⟦1⟧ today.⟦2⟧', ['https://b.org/2 B', 'https://a.com/1 A'].reverse()]);
});

test('an address a model remembers, and did not look up, stays as it wrote it', () => {
  const words = 'See [the site](https://a.com/).'; assert.deepStrictEqual(mark(words, [], false), [words, []]);
  assert.deepStrictEqual(mark(`${words} And [b.org](https://b.org/x).`, [{ url: 'https://b.org/x' }], false), [`${words} And ⟦1⟧.`, ['https://b.org/x']]);
});

test('an answer in the shape it was asked for keeps it: a mark that would break it is left out, and its page is still said', () => {
  const words = JSON.stringify({ title: 'Rates', summary: 'It held at 2.25% ([a.com](https://a.com/r)).\nMore.' }), [text, pages] = mark(words, [{ url: 'https://a.com/r', title: 'R' }]);
  assert.deepStrictEqual(JSON.parse(text), { title: 'Rates', summary: 'It held at 2.25%⟦1⟧.\nMore.' }); assert.deepStrictEqual(pages, ['https://a.com/r R']);
  assert.deepStrictEqual(mark('{"title":"Hi"}', [{ url: 'https://a.com/r', title: 'R', at: 1 }]), ['{"title":"Hi"}', ['https://a.com/r R']]);
  assert.strictEqual(mark('{"title": "T", "summary": "It held." ([a.com](https://a.com/r)), "ideas": []}', [])[0], '{"title": "T", "summary": "It held.⟦1⟧", "ideas": []}', 'cited after the quote that closes it');
  assert.strictEqual(mark(JSON.stringify({ title: 'T', summary: 'As ([a.com](https://a.com/r \\"R\\")) says' }).replace(/\\\\\\"/g, '\\"'), [])[0], JSON.stringify({ title: 'T', summary: 'As⟦1⟧ says' }));
});

test('Claude: a piece that draws on pages has their marks after its last word, before what closes it', () => {
  const r = W.woven([{ text: '{"title": "Rates", "summary": "' }, { text: 'It held at 2.25%.', cites: [{ url: 'https://a.com/r', title: 'R' }, { url: 'https://a.com/r', title: 'R' }] }, { text: ' Prices rose 2%."}', cites: [{ url: 'https://b.org/p', title: 'P' }] }]);
  assert.deepStrictEqual(JSON.parse(r.text), { title: 'Rates', summary: 'It held at 2.25%.⟦1⟧ Prices rose 2%.⟦2⟧' }); assert.deepStrictEqual(r.pages.map(p => p.title), ['R', 'P']);
  assert.deepStrictEqual(W.woven([{ text: 'Plain words' }]), { text: 'Plain words', pages: [] });
});

test('marks are said as what they stand for, each page once in a line', () => {
  const words = 'It held.⟦1⟧⟦2⟧ And again ⟦1⟧, so.\nNew line⟦1⟧more ⟦2'; assert.deepStrictEqual(W.cited(words), [1, 2]);
  assert.strictEqual(W.placed(words, n => '@Page' + n), 'It held. @Page1 @Page2 And again, so.\nNew line @Page1 more '); assert.strictEqual(W.placed(words), 'It held. And again, so.\nNew linemore ');
});

test('an address written after what was taken from it is the citation, where the model was shown that page', () => {
  const shown = [{ url: 'https://www.a.com/rate/', title: 'Policy rate', seen: true }, { url: 'https://b.org/wiki/Rate_(bank)', title: 'https://b.org/wiki/Rate_(bank)', seen: true }, { url: 'https://c.net/other', title: 'Other', seen: true }];
  assert.deepStrictEqual(mark('It held (https://a.com/rate). So says https://b.org/wiki/Rate_(bank), and so on. [https://a.com/rate, https://b.org/wiki/Rate_(bank)]', shown),
    ['It held⟦1⟧. So says ⟦2⟧, and so on.⟦1⟧⟦2⟧', ['https://www.a.com/rate/ Policy rate', 'https://b.org/wiki/Rate_(bank)']], 'what it was shown and does not name is no citation, and a title that is an address says nothing');
  assert.deepStrictEqual(mark('Book at https://made-up.com/x (https://a.com/rate, https://made-up.com/y).', shown), ['Book at https://made-up.com/x (⟦1⟧, https://made-up.com/y).', ['https://www.a.com/rate/ Policy rate']], 'one it was not shown stays as it wrote it');
  const said = JSON.stringify({ title: 'Rates', summary: 'It held (https://a.com/rate).\nMore at https://c.net/other' }), r = W.woven([{ text: said }], shown);
  assert.deepStrictEqual(JSON.parse(r.text), { title: 'Rates', summary: 'It held⟦1⟧.\nMore at ⟦2⟧' }); assert.deepStrictEqual(r.pages, [{ url: 'https://www.a.com/rate/', title: 'Policy rate' }, { url: 'https://c.net/other', title: 'Other' }]);
  assert.strictEqual(W.placed('says ⟦1⟧, and', () => '@PolicyRate'), 'says @PolicyRate, and');
});

test('an answer that cites nothing stands on the pages whose site it names, or on those it opened', () => {
  const shown = [{ url: 'https://capandcomp.ca/rates', seen: true }, { url: 'https://www.bankofcanada.ca/rate', title: 'Policy rate', seen: true }, { url: 'https://www.cbc.ca/news/1', title: 'News', seen: true }], at = (text, list = shown) => W.stands(text, list).map(p => p.url);
  assert.deepStrictEqual(at('Source: Bank of Canada.'), ['https://www.bankofcanada.ca/rate']); assert.deepStrictEqual(at('As CBC says'), ['https://www.cbc.ca/news/1']); assert.deepStrictEqual(at('The cbcx says so'), []);
  assert.deepStrictEqual(at('It held.'), [], 'a list of what was found is not what it stands on'); assert.deepStrictEqual(at('It held.', [...shown, { url: 'https://d.com/x', read: true }]), ['https://d.com/x']);
  assert.strictEqual(at('Bank of Canada', Array.from({ length: 9 }, (_, i) => ({ url: 'https://bankofcanada.ca/' + i }))).length, W.MOST.stands);
});

test('no more pages than an answer may have', () => {
  const [text, pages] = mark(Array.from({ length: 20 }, (_, i) => `Fact ${i} ([s.com](https://s.com/${i})).`).join(' ')); assert.strictEqual(pages.length, W.MOST.pages); assert.ok(!/s\.com/.test(text));
});

test('who sees a page an AI model looked up is asked as it is of a photo, and of nothing else', async () => {
  const w = W({ q: async () => [], born: { idOf: async () => 77 } }); assert.strictEqual(w.SEEN('x', 0, 'shown'), 'TRUE', 'a Mench with no such list');
  await w.list(); const sql = w.SEEN('x', 5, 'shown'); assert.ok(sql.startsWith("(NOT (coalesce(x.bio, '') ~ '^https?://' AND EXISTS") && sql.endsWith(' OR x.entity_creator = 5 OR shown)') && sql.includes('l.value IN (' + "'" + W.SAYS.looked + "'"));
  assert.ok(w.NOT_A_THING('u').startsWith(" AND NOT (coalesce(u.bio, '') ~ '^https?://'"), 'nor is it found by a name');
  assert.ok(!/drop/.test(w.SEEN('x', '1; drop table y', 'shown')));
});
