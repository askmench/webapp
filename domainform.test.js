// The form that connects a member's own domain (domainform.js): every hashtag one the ledger takes, every post written after
// what it leads to, the choices leading only to their answers, every way through it ending at the last step, and the
// records it gives pointing at Render as Render said on 13 December 2026.
'use strict';
const assert = require('assert');
const f = require('./domainform');
let n = 0;
const t = (name, fn) => { fn(); n++; };
const all = f.posts(k => k);      // every user present, under the name this code has for it
const byTag = new Map(all.map(p => [p.hashtag, p]));
const nextOf = p => p.text.split('\n').filter(l => /^#[A-Za-z0-9]+$/.test(l)).map(l => l.slice(1));

t('every hashtag is one the ledger takes, and none is used twice', () => {
  const tags = f.STEPS.map(s => s[0]);
  for (const h of tags) assert.ok(/^[A-Za-z0-9]{1,55}$/.test(h) && /[A-Za-z]/.test(h), h);
  assert.strictEqual(new Set(tags.map(h => h.toLowerCase())).size, tags.length);
  assert.strictEqual(all.length, tags.length, 'every step is reached from the first');
});
t('each post is written after every post it leads to, and the first post last', () => {
  const at = new Map(all.map((p, i) => [p.hashtag, i]));
  for (const p of all) for (const x of nextOf(p)) assert.ok(at.get(x) < at.get(p.hashtag), x + ' before ' + p.hashtag);
  assert.strictEqual(all[all.length - 1].hashtag, f.ROOT);
});
t('the first post references Start, so the tree is a form; no other post does', () => {
  for (const p of all) assert.strictEqual(p.text.split('\n').includes('@start'), p.hashtag === f.ROOT, p.hashtag);
});
t('a choice leads only to its answers, and each answer leads on to one step', () => {
  for (const p of all.filter(x => x.text.split('\n').includes('@single'))) {
    const opts = nextOf(p);
    assert.ok(opts.length >= 2, p.hashtag);
    for (const o of opts) { assert.strictEqual(nextOf(byTag.get(o)).length, 1, o); assert.ok(!byTag.get(o).text.includes('@single'), o); }
    assert.strictEqual(new Set(opts.map(o => nextOf(byTag.get(o))[0])).size, 1, 'the answers of ' + p.hashtag + ' meet again');
  }
});
t('every way through ends at the last step, which leads nowhere', () => {
  const ends = new Set(), walk = (tag, path) => { assert.ok(!path.includes(tag), 'a loop at ' + tag); const nx = nextOf(byTag.get(tag)); if (!nx.length) ends.add(tag); for (const x of nx) walk(x, [...path, tag]); };
  walk(f.ROOT, []);
  assert.deepStrictEqual([...ends], ['ConnectDomainLive']);
});
t('the records point at the Render service: its own address, and the address for a root A record', () => {
  assert.deepStrictEqual(f.RENDER, { host: 'mench-kfdr.onrender.com', ip: '216.24.57.1' });
  for (const tag of ['ConnectDomainRootCloudflare', 'ConnectDomainRootAlias', 'ConnectDomainRootA', 'ConnectDomainSub']) assert.ok(byTag.get(tag).text.includes(f.RENDER.host), tag);
  assert.ok(byTag.get('ConnectDomainRootA').text.includes('A, name: the root, value: 216.24.57.1'));
  assert.ok(!byTag.get('ConnectDomainRootCloudflare').text.includes(f.RENDER.ip), 'Cloudflare takes a CNAME on the root, never the address');
  assert.deepStrictEqual(nextOf(byTag.get('ConnectDomainPoint')), ['ConnectDomainRootCloudflare', 'ConnectDomainRootAlias', 'ConnectDomainRootA', 'ConnectDomainSub']);
});
t('no words of a step start a reference by mistake: an @ or a # stands only where a reference is meant', () => {
  for (const p of all) {
    const words = p.text.split('\n').filter(l => !/^[@#][A-Za-z0-9]+$/.test(l)).join('\n');
    const refs = words.match(/[@#][A-Za-z0-9]/g) || [];
    const meant = ['NameSearch', 'PMSImporter', 'Workspaces', 'VerifyWebsite'].filter(k => words.includes('@' + k));
    assert.strictEqual(refs.length, meant.length, p.hashtag + ': ' + words);
  }
});
t('a user the ledger lacks is not referenced: its words stand in its place', () => {
  const some = f.posts(k => (['NameSearch', 'HomeTree'].includes(k) ? '' : k));
  const handle = some.find(p => p.hashtag === 'ConnectDomainHandle').text, tree = some.find(p => p.hashtag === 'ConnectDomainHomeTree').text;
  assert.ok(handle.includes('with Name Search.') && !handle.includes('@NameSearch'));
  assert.ok(!tree.includes('@HomeTree') && tree.endsWith('#ConnectDomainEmail'));
});
t('nothing secret is asked: no step asks for a key, a password or a token', () => {
  for (const s of f.STEPS) if (s[3].includes('text')) assert.ok(!/secret|password|token|auth/i.test(s[1] + ' ' + s[2].replace('Never type a key or a password', '')), s[0]);
});
// write(): against a pretend ledger, once, as Shervin, under the handles users have today, and never over someone else's post
const ledger = ({ ever = false, held = [] } = {}) => {
  const handles = { 4235: 'start', 6684: 'SingleChoice', 6683: 'LongText', 7637: 'FileUpload', 28239: 'Required', 14870: 'chaindomain', 30984: 'HomeBlackFont', 900: 'HomeBackground', 901: 'EmailUs', 902: 'Connectors' };
  const published = [];
  const q = async (sql, args) => {
    if (/FROM mench\.chains c/.test(sql)) return ever ? [{ tag: 'connectyourdomain' }] : [];
    if (/= 'shervin'/.test(sql)) return [{ id: 1, handle: 'Shervin' }];
    if (/GROUP BY 1/.test(sql)) return args[0].filter(h => h === 'emailus').map(h => ({ h, id: 901 }));
    if (/SELECT id, handle FROM mench\.users WHERE id = ANY/.test(sql)) return args[0].filter(id => handles[id]).map(id => ({ id, handle: handles[id] }));
    if (/SELECT lower\(hashtag\) AS tag, creator/.test(sql)) return held;
    throw new Error('not asked for here: ' + sql.slice(0, 80));
  };
  const born = { BORN: () => 'x', idsOf: async (q2, hs) => ({ homebackground: 900, pmsimporter: 902 }) };
  const pub = { POST: 12273, appNamed: async () => false, publish: async (pool, q2, o) => { published.push(o); return { id: published.length, hashtag: o.hashtag }; } };
  const logs = [];
  return { form: f({ pool: {}, q, pub, born, log: l => logs.push(l) }), published, logs };
};
const waits = [];
waits.push((async () => {
  let w = ledger(); const done = await w.form.write({ id: 2738 });
  assert.deepStrictEqual(done, { root: 'ConnectYourDomain', posts: f.STEPS.length });
  assert.strictEqual(w.published[w.published.length - 1].hashtag, 'ConnectYourDomain');
  assert.ok(w.published.every(o => o.me.id === 1 && o.language === 'en'), 'as Shervin, in English');
  const root = w.published.find(o => o.hashtag === 'ConnectYourDomain').text, name = w.published.find(o => o.hashtag === 'ConnectDomainName').text;
  assert.ok(root.includes('\n@start\n'));
  assert.ok(name.includes('@LongText\n@Required\n@chaindomain'), name);
  assert.ok(w.published.find(o => o.hashtag === 'ConnectDomainEmail').text.includes('@EmailUs'), 'found by the handle it has, where it was written by hand');
  assert.ok(w.published.find(o => o.hashtag === 'ConnectDomainPayments').text.includes('in @Connectors'), 'an app under the name it has today');
  assert.ok(!w.published.find(o => o.hashtag === 'ConnectDomainHandle').text.includes('@NameSearch'), 'a user the ledger lacks is words');
  assert.ok(w.logs.some(l => /not referenced: .*@NameSearch/.test(l)));
  n++;
  w = ledger({ ever: true }); assert.strictEqual(await w.form.write({ id: 2738 }), 0); assert.strictEqual(w.published.length, 0, 'once only'); n++;
  w = ledger({ held: [{ tag: 'connectdomainlive', creator: 77 }] }); assert.strictEqual(await w.form.write({ id: 2738 }), 0); assert.strictEqual(w.published.length, 0, 'never over someone else\'s post'); n++;
  w = ledger({ held: [{ tag: 'connectdomainlive', creator: 1 }] }); assert.strictEqual((await w.form.write({ id: 2738 })).posts, f.STEPS.length - 1, 'a start that stopped half way goes on'); n++;
})().catch(e => { console.error(e); process.exitCode = 1; }));
Promise.all(waits).then(() => console.log('domainform: ' + n + ' tests passed'));
