// The line over a list, on the page (apps/3898679.page.js): when it adds and when it searches, what it says it would write, and how its list is drawn and goes on. Run: node page/listbar.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), src = read('apps/3898679.page.js'), lists = read('page/profilelists.js');
let n = 0; const same = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; }, ok = (a, why) => { assert.ok(a, why); n++; };

// its pure part, with what the page gives it: texts as they are written, and nothing on a screen
const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); }, chips = lists.slice(lists.indexOf('  const chipsOf = '), lists.indexOf('\n  // Who is above and under an entity'));
const say = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()).replace(/\{([^}]*)\}/g, '$1'), page = new Function('esc', 'Hx', 'Tx', 'n', 'icon', 'coverIcon', 'moreAt', 'typedTo', 'W', 'longest', 'fitBox',
  chips + '\n' + cut('  let lbNew = null', '  /* ---------- searching') + cut('  // What adding this would write', '  const lbTip = ') + '\nreturn { lbAsks, lbAt, lbApi, lbList, listBar, lbMode, lbWrites, lbEmpties, just: x => { lbNew = x; } };')(
  t => String(t === null || t === undefined ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), say, say, String, i => '[' + i + ']', c => '[' + c + ']', h => '(more ' + h + ')', w => (w ? '#q=' + encodeURIComponent(w) : ''), w => w, () => 5000, b => 'No search results found for “' + b.words + '”, off by ' + b.off + b.more);
const crew = { sign: '@', by: 'under', makes: true, types: [{ id: 1, mark: '@', key: '@', name: 'Include' }, { id: 2, mark: '+@', key: '+@', name: 'Follow', press: true }] }, next = { sign: '#', by: 'next', makes: true, types: [{ id: 3, mark: '#', key: '#', name: 'Leads To', own: true }, { id: 4, mark: '+#', key: '+#', name: 'Reply' }] };
const form = (takes, value, more = {}) => ({ dataset: { x: JSON.stringify({ kind: 'entity', name: 'Crew', tab: 'Followers', takes, ...more }) }, q: { value } }), mode = (takes, value) => { const m = page.lbMode(form(takes, value)); return m && [m.t.name, m.typed]; };

// a sign of this list adds, and everything else is looked for
same(['@Ann', ' @ Ann Lee', '+@bo ', '@'].map(v => mode(crew, v)), [['Include', 'Ann'], ['Include', 'Ann Lee'], ['Follow', 'bo '], ['Include', '']]);
same(['Ann', '', 'to @Ann', '#Plan', ';@Ann', '-Ann'].map(v => mode(crew, v)), Array(6).fill(null)); same(mode(null, '@Ann'), null, 'who may add nothing searches with a sign as without'); same([mode(next, '+#Monday'), mode(next, '@Ann')], [['Reply', 'Monday'], null]);
// it says what would be written, and in whose words
const writes = (takes, value, name, more = {}) => page.lbWrites({ ...page.lbMode(form(takes, value, more)), value: more.value || '' }, name).replace(/<\/?(b|code)>/g, '');
same([writes(crew, '@x', 'Ann'), writes(crew, '@x', 'Ann', { value: 'since May' }), writes({ ...crew, by: 'above' }, '@x', 'Ann'), writes({ ...crew, by: 'above' }, '+@x', 'Ann')], ['@Ann goes under @Crew', '@Ann goes under @Crew, with since May', '@Crew goes under @Ann', '@Ann']);
same([writes(next, '#x', 'Buy', { kind: 'intent', name: 'Pool' }), writes(next, '+#x', 'Monday', { kind: 'intent', name: 'Pool' }), writes({ ...next, by: 'picked', types: [{ id: 9, mark: ';@', key: ';#', name: 'Includes Any' }] }, ';#x', 'Plan')], ['Adds #Buy to #Pool', 'Adds +#Pool to #Monday', 'Adds ;@Crew to #Plan']);
same(writes({ sign: '#', by: 'home', makes: true, types: [{ id: 6, mark: '#', key: '#', name: 'Pin' }] }, '#x', 'Plan'), 'The home page of @Crew opens on #Plan');
ok(writes(crew, '@x', 'Ann', { value: '<b>x' }).includes('&lt;b&gt;x'), 'and what was typed is never read as HTML');
// a list that is searched says so wherever it goes on: its chips, its next part, its address
const x = { kind: 'entity', name: 'Crew', tab: 'Followers', find: 'a b', found: 3, count: 90, types: [{ id: 1, name: 'Include', count: 2 }, { id: 2, name: 'Follow', count: 1 }], only: null, rows: '<i></i>', more: 'o34', takes: crew };
ok(page.lbList(x).includes('href="/@Crew?tab=Followers&type=1#q=a%20b"') && page.lbList(x).includes('All <i>3</i>') && page.lbList(x).includes('(more /api/entity/Crew?tab=Followers&find=a%20b&alone=1&before=o34)'), page.lbList(x));
ok(!page.lbList({ ...x, find: '' }).includes('#q=') && page.lbList({ ...x, find: '' }).includes('All <i>90</i>')); ok(page.lbList({ ...x, types: x.types.slice(0, 1), only: 1 }).includes('aria-current="true"'), 'a chip that is pressed can be taken back, whatever is found');
ok(/No search results found for “a b”, off by data-lbclear[\s\S]*Add “a b”/.test(page.lbList({ ...x, types: [], rows: '' })) && !/<button/.test(page.lbList({ ...x, types: [], rows: '', takes: null }))); ok(page.lbList({ ...x, find: '', types: [], rows: '' }).includes('Press + to add the first.') && !page.lbList({ ...x, find: '', types: [], rows: '', takes: null }).includes('Press +'));
// what was added a moment ago is asked for first, in its own list and in no other
page.just({ of: 'entitycrew', tab: 'followers', link: '77' }); same([page.lbAsks('entity', 'Crew', 'Followers', ''), page.lbAsks('entity', 'crew', '', 'x'), page.lbAsks('entity', 'Crew', 'Mentions', ''), page.lbAsks('intent', 'Crew', 'Followers', '')], ['&first=77', '&find=x&first=77', '', '']); page.just(null); same(page.lbAsks('entity', 'Crew', 'Followers', ''), '');
// the button is a menu for whoever may add, and a picture for everybody else
ok(/data-lbadd aria-haspopup="menu"/.test(page.listBar({ ...x, called: 'Followers', list: 5 })) && page.listBar({ ...x, called: 'Followers', list: 5 }).includes('type="submit"')); const plain = page.listBar({ ...x, called: 'Followers', list: 5, takes: undefined }); ok(!/data-lbadd|type="submit"|combobox/.test(plain) && plain.includes('Search Followers"') && plain.includes('[search]'));
same(page.lbEmpties('entity', 'Crew', []) + page.lbEmpties('entity', 'Crew', undefined), ''); ok(page.lbEmpties('intent', 'Pool', [{ key: 'NextIntents', name: 'Next', cover: '' }]).includes('/Pool?links=NextIntents'));
console.log('the line over a list, on the page: ' + n + ' tests passed');
