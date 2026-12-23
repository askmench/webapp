// linkvalues.js: Mass Edit Links. Which lines of a post give a user a value, how a new value is written into them and
// nothing else, and who may list and save (Shervin, 14 December 2026, 4:20 pm).
'use strict';
const assert = require('assert');
const make = require('./linkvalues');
const { valueLines, rewrite, clean } = make;
const Mench = require('./engine/mench.js');
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
// the prefixes the ledger has a type for: @ plain, ;@ includes any, :@ includes all, _@ admin; # plain, +# reply
const typed = (sign, prefix) => sign === '@' ? ['', ';', ':', '_'].includes(prefix) : ['', '+'].includes(prefix);
const TEMPLATE = 'CAD 1B/1B Apartment\nA turnover of a one-bedroom apartment.\n\n#GuestReviewEntireHome\n#CleanStepAirOut\n\n@FixedPayoutCAD 110\n@EstimatedMinutes 180\n@CleanVancouver\n@todo';

t('a line that opens with the user gives it a value: the rest of the line', () => {
  const v = valueLines(TEMPLATE, 'FixedPayoutCAD', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.line, l.prefix, l.head, l.value, l.names]), [[6, '', '@FixedPayoutCAD', '110', false]]);
  assert.strictEqual(v.inline, 0);
  assert.deepStrictEqual(valueLines(TEMPLATE, 'fixedpayoutcad', typed).lines.length, 1, 'a handle in any case');
  assert.deepStrictEqual(valueLines(TEMPLATE, 'CleanVancouver', typed).lines.map(l => l.value), [''], 'a line with the user alone: an empty value');
  assert.deepStrictEqual(valueLines(TEMPLATE, 'FixedPayout', typed).lines, [], 'a handle that only begins another is not it');
});
t('inside a sentence, in code, after other words, or with a prefix the ledger has no type for: no value', () => {
  const text = 'Pay @FixedPayoutCAD on Friday\n`@FixedPayoutCAD 5`\n```\n@FixedPayoutCAD 6\n```\nnote: @FixedPayoutCAD 7\n~@FixedPayoutCAD 8\n  @FixedPayoutCAD   95.50  \n_@FixedPayoutCAD admin\n;@FixedPayoutCAD';
  const v = valueLines(text, 'FixedPayoutCAD', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.line, l.prefix, l.value]), [[7, '', '95.50'], [8, '_', 'admin'], [9, ';', '']]);
  assert.strictEqual(v.inline, 2, 'the sentence and the line after other words; code is not read and ~@ is words');
  assert.strictEqual(v.lines[0].head, '  @FixedPayoutCAD', 'what the line keeps: up to the end of the handle');
});
t('a line that names another user or post after it is marked, and twice on one post is two lines', () => {
  const v = valueLines('X\n@Tag one @Shervin\n@Tag two #Post\n@Tag three', 'Tag', typed);
  assert.deepStrictEqual(v.lines.map(l => [l.value, l.names]), [['one @Shervin', true], ['two #Post', true], ['three', false]]);
});
t('rewrite: the new value on its line, and nothing else of the post', () => {
  const r = rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: ' 125 ' }]);
  assert.deepStrictEqual([r.changed, r.text], [1, TEMPLATE.replace('@FixedPayoutCAD 110', '@FixedPayoutCAD 125')]);
  assert.strictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '' }]).text, TEMPLATE.replace('@FixedPayoutCAD 110', '@FixedPayoutCAD'), 'an empty value leaves the reference alone on its line');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '110' }]), { text: TEMPLATE, changed: 0 }, 'the same value: no change');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '100', value: '125' }]), { stale: true }, 'changed since the window opened');
  assert.deepStrictEqual(rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 1, was: '', value: '125' }]), { stale: true }, 'a line it does not have');
  assert.deepStrictEqual(rewrite('X\n@Tag one @Shervin', 'Tag', typed, [{ k: 0, was: 'one @Shervin', value: 'two' }]), { names: true });
  const two = 'X\n@Tag a\nwords\n  _@Tag b', r2 = rewrite(two, 'Tag', typed, [{ k: 1, was: 'b', value: 'c d' }, { k: 0, was: 'a', value: 'z' }]);
  assert.deepStrictEqual([r2.changed, r2.text], [2, 'X\n@Tag z\nwords\n  _@Tag c d']);
  assert.strictEqual(clean('  one\r\n two \n'), 'one two', 'one line');
});
t('the engine reads the new line as the same reference with the new value', () => {
  const ledger = { users: new Map([[1, { id: 1, handle: 'FixedPayoutCAD' }]]), posts: new Map(), user: h => h.toLowerCase() === 'fixedpayoutcad' ? { id: 1, handle: 'FixedPayoutCAD' } : null, post: () => null };
  const r = rewrite(TEMPLATE, 'FixedPayoutCAD', typed, [{ k: 0, was: '110', value: '125' }]);
  const refs = Mench.read(ledger, r.text).refs.filter(s => s.node && s.node.id === 1);
  assert.deepStrictEqual(refs.map(s => s.value), ['125']);
});

// the server side, with the ledger stood in for
const waits = [(async () => {
  const { Say } = require('./publish');
  class Refuse extends Say {}
  const users = { fixedpayoutcad: { id: 13, handle: 'FixedPayoutCAD', name: 'Fixed Payout (CAD)', cover: '💵' } };
  const posts = {
    cadclean1b1b: { id: 50, hashtag: 'CADClean1B1B', creator: 1, body: TEMPLATE },
    cadclean2b2b: { id: 51, hashtag: 'CADClean2B2B', creator: 1, body: TEMPLATE.replace('1B/1B', '2B/2B').replace('110', '145') },
    theirs: { id: 52, hashtag: 'Theirs', creator: 9, body: 'Theirs\n@FixedPayoutCAD 70' },
    shut: { id: 53, hashtag: 'Shut', creator: 9, body: 'Shut\n@FixedPayoutCAD 60\n;@Maria' },
    inline: { id: 54, hashtag: 'Inline', creator: 1, body: 'Pay @FixedPayoutCAD once' } };
  const asked = [];
  const q = async (sql, args) => {
    asked.push(sql);
    if (/FROM mench\.users WHERE lower\(handle\)/.test(sql)) return users[String(args[0]).toLowerCase()] ? [users[String(args[0]).toLowerCase()]] : [];
    if (/SELECT EXISTS/.test(sql)) return [{ yes: Object.values(posts).some(p => args[2] || p.creator === args[3]) }];
    if (/count\(DISTINCT/.test(sql)) return [{ n: Object.keys(posts).length }];
    if (/ORDER BY p\.id DESC/.test(sql)) return Object.values(posts).filter(p => args[2] || p.creator === args[3]).sort((a, b) => b.id - a.id).map(p => ({ ...p, title: p.body.split('\n')[0] }));
    throw new Error('not asked for here: ' + sql.slice(0, 80));
  };
  const published = [];
  let previewWith = null;
  const pub = {
    Say, types: async () => ({ ref: { '@': new Map([['', { id: 5 }], [';', { id: 27984 }], ['_', { id: 3453361 }]]), '#': new Map([['', { id: 6 }]]) } }),
    preview: async (q2, text, me, id) => previewWith ? previewWith(text, id) : { editing: true, problems: [], removes: [{ sign: '@', name: 'FixedPayoutCAD' }], refs: [{ sign: '@', name: 'FixedPayoutCAD', state: 'new' }] },
    publish: async (pool, q2, o) => { published.push(o); return { chains: 2 }; } };
  const byTag = tag => Object.values(posts).find(p => p.hashtag.toLowerCase() === String(tag).toLowerCase());
  const lv = make({ pool: {}, q, pub, Refuse, GRANT: 3453361, TITLE_PLAIN: () => 'x', named: x => x, lookup: async () => ({}),
    owns: async (me, u) => me.id === 7,                                  // member 7 made the workspace it is
    read: async (rows, me) => { const shut = new Set(rows.filter(p => p.hashtag === 'Shut').map(p => String(p.id))); return { limited: shut, bodies: new Map(rows.map(p => [String(p.id), shut.has(String(p.id)) && p.creator !== me.id ? null : p.body])) }; },
    source: async (site, tag, me) => { const p = byTag(tag); return p && (p.creator === me.id || me.admin) && p.hashtag !== 'Shut' ? { id: p.id, hashtag: p.hashtag, text: p.body } : null; } });
  const shervin = { id: 1, handle: 'Shervin', admin: true }, member = { id: 4, handle: 'Ana' }, maker = { id: 7, handle: 'Kai' };

  // the dropdown offers it to whoever may change the user and a post that references it
  assert.strictEqual(await lv.any(shervin, users.fixedpayoutcad), true);
  assert.strictEqual(await lv.any(member, users.fixedpayoutcad), false, 'not the user\'s, and no post of theirs references it');
  assert.strictEqual(await lv.any({ ...shervin, viaKey: true }, users.fixedpayoutcad), false, 'on the site, not through a key');
  n++;

  // the window: every post that references it that this member may change and open, newest first, each line's value
  const r = await lv.list({}, shervin, 'FixedPayoutCAD');
  assert.deepStrictEqual(r.posts.map(p => p.hashtag), ['Inline', 'Theirs', 'CADClean2B2B', 'CADClean1B1B'], 'the limited post another wrote is not listed, even to an administrator');
  assert.deepStrictEqual(r.posts.find(p => p.hashtag === 'CADClean2B2B').lines, [{ k: 0, mark: '@', value: '145', names: undefined }]);
  assert.deepStrictEqual([r.posts[0].lines, r.posts[0].inline], [[], 1], 'named inside its words: no value to change');
  assert.deepStrictEqual([r.user.handle, r.total, r.more], ['FixedPayoutCAD', 5, null]);
  await assert.rejects(lv.list({}, member, 'FixedPayoutCAD'), e => e instanceof Refuse, 'not the user\'s');
  assert.deepStrictEqual((await lv.list({}, maker, 'FixedPayoutCAD')).posts, [], 'the maker of the workspace: only posts they may change');
  assert.strictEqual(await lv.list({}, shervin, 'Nobody'), null);
  n++;

  // saving: each post once, through publishing, as the member, with the new values
  let s = await lv.save({ id: 2738 }, shervin, 'FixedPayoutCAD', { changes: [{ post: 'CADClean1B1B', k: 0, was: '110', value: '125' }, { post: '#CADClean2B2B', k: 0, was: '145', value: '160' }, { post: 'CADClean2B2B', k: 0, was: '145', value: '165' }] });
  assert.deepStrictEqual([s.done, s.values, s.chains, s.skipped], [2, 2, 4, []]);
  assert.deepStrictEqual(published.map(o => [o.edit, o.me.id, o.text.split('\n')[6]]), [['50', 1, '@FixedPayoutCAD 125'], ['51', 1, '@FixedPayoutCAD 165']], 'the last change of a line wins');
  assert.ok(published.every(o => !o.trusted), 'the Post Editor\'s rules apply');
  n++;

  // what is left as it was, and why
  published.length = 0;
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ post: 'CADClean1B1B', k: 0, was: '100', value: '125' }, { post: 'Shut', k: 0, was: '60', value: '65' }, { post: 'Theirs', k: 0, was: '70', value: '70' }] });
  assert.deepStrictEqual([s.done, s.same, s.skipped.map(x => x.post), published.length], [0, 1, ['CADClean1B1B', 'Shut'], 0]);
  previewWith = () => ({ editing: true, problems: [], removes: [{ sign: '@', name: 'FixedPayoutCAD' }], refs: [{ sign: '@', name: 'FixedPayoutCAD', state: 'new' }, { sign: '@', name: 'French', state: 'new' }], language: { handle: 'French' } });
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ post: 'CADClean1B1B', k: 0, was: '110', value: '125' }] });
  assert.deepStrictEqual([s.done, s.skipped.length, published.length], [0, 1, 0], 'an edit that would change more than the value is not made');
  previewWith = () => { throw new Say('Only its author or an administrator can change a note'); };
  s = await lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ post: 'CADClean1B1B', k: 0, was: '110', value: '125' }] });
  assert.deepStrictEqual(s.skipped, [{ post: 'CADClean1B1B', why: 'Only its author or an administrator can change a note' }]);
  previewWith = null;
  await assert.rejects(lv.save({}, shervin, 'FixedPayoutCAD', { changes: [{ post: 'CADClean1B1B', k: 0, was: '110', value: '125 @Shervin' }] }), e => e instanceof Say && /cannot name a source or a note/.test(e.message));
  await assert.rejects(lv.save({}, shervin, 'FixedPayoutCAD', { changes: [] }), e => e instanceof Say);
  await assert.rejects(lv.save({}, member, 'FixedPayoutCAD', { changes: [{ post: 'Theirs', k: 0, was: '70', value: '1' }] }), e => e instanceof Refuse);
  assert.strictEqual(published.length, 0);
  n++;
})().catch(e => { console.error(e); process.exitCode = 1; })];
Promise.all(waits).then(() => { if (!process.exitCode) console.log('linkvalues: ' + n + ' tests passed'); });
