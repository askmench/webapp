'use strict';
// What a link to Mench says where it is pasted, and what a phone needs to keep a site as an app (apps/7763693.sharecard.js), against a stand-in for Mench.
const assert = require('assert'), of = require('./7763693.sharecard');
const ENTITIES = { shervin: { id: 1, handle: 'Shervin', name: 'Shervin E', cover: 'https://res.cloudinary.com/x/image/upload/c_crop,g_custom/v1/me.png', bio: '\nBuilds Mench.\nMore.' }, secret: { id: 2, handle: 'Secret', name: 'photo', cover: 'https://files.example/s.jpg', bio: '' },
  tasks: { id: 3, handle: 'tasks', name: 'Tasks', cover: 'far fa-check', bio: 'What there is to do.' }, bare: { id: 4, handle: 'Bare', name: 'Bare', cover: '', bio: '' } };
const INTENTS = { grindthebeans: { id: 51, hashtag: 'GrindTheBeans', title: 'Grind the beans', text: '@Image1\nFine for espresso, coarse for a press.\n:@Members\n#NextStep', files: [{ kind: 'photo', url: 'https://res.cloudinary.com/x/image/upload/c_fill,h_377,w_377/v9/beans.jpg' }], author: { name: 'Shervin E' }, time: '2026-12-22T00:00:00Z' },
  marked: { hashtag: 'Marked', title: 'Marked', text: 'Four tables.\n- **interactions** is the first one.', files: [], author: { name: '', handle: 'Shervin' } },
  plain: { hashtag: 'Plain', title: 'Only a title', text: '', files: [], author: { name: '', handle: 'Shervin' } } };
const q = async (sql, [v]) => { const list = Object.values(ENTITIES); return /lower\(u\.handle\)/.test(sql) ? list.filter(u => u.handle.toLowerCase() === String(v).toLowerCase()) : list.filter(u => u.id === Number(v)); };
const card = of({ q, intent: async t => INTENTS[t.toLowerCase()] || null, shut: async id => id === 2, appOf: async w => (w === 'tasks' ? 3 : 0), pathOf: async b => '/' + b.toLowerCase(), home: async id => (id === 51 || id === 1 ? 'https://beans.example' : at) });
const site = { name: 'MENCH', tagline: 'Discover Ideas', logo: 'https://files.example/logo.png', cover: 'https://files.example/entity.png', background: 'https://files.example/night.jpg' }, at = 'https://mench.com';
const say = (p, s = site) => card.link(s, p, at), esc = v => String(v).replace(/"/g, '&quot;');

(async () => {
  let l = await say('/');
  assert.deepStrictEqual([l.title, l.about, l.image.url, l.at], ['MENCH', 'Discover Ideas', 'https://files.example/night.jpg', at + '/'], 'the home page is the site itself');
  l = await say('/GrindTheBeans');
  assert.strictEqual(l.title, 'Grind the beans'); assert.strictEqual(l.about, 'Fine for espresso, coarse for a press.', 'the lines that only reference something are left out');
  assert.strictEqual(l.image.url, 'https://res.cloudinary.com/x/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/v9/beans.jpg', 'its first photo, wide');
  assert(l.image.wide && l.kind === 'article' && l.md === '/GrindTheBeans.md');
  assert.strictEqual((await say('/tree/GrindTheBeans')).title, 'Grind the beans', 'an intent opened in an app says the intent');
  assert.strictEqual((await say('/Marked')).about, 'Four tables. interactions is the first one.', 'without the marks of its Markdown');
  l = await say('/Plain');
  assert.strictEqual(l.about, 'An intent by Shervin on MENCH'); assert.strictEqual(l.image.url, site.background, 'an intent without a photo shows the site\'s picture');
  l = await say('/@shervin');
  assert.deepStrictEqual([l.title, l.about, l.image.wide], ['Shervin E', 'Builds Mench.', false]);
  l = await say('/slide/@shervin'); assert.deepStrictEqual([l.title, l.at, l.one], ['Shervin E', at + '/slide/@shervin', 'https://beans.example/@Shervin'], 'what stands under an entity, gone through in Slide, is of that entity'); assert.strictEqual((await say('/tasks/@shervin')).title, 'MENCH', 'an app that opens on one says its own');
  l = await say('/tasks');
  assert.deepStrictEqual([l.title, l.about, l.image.url], ['Tasks', 'What there is to do.', site.background], 'an app says what it is, and its icon is no picture');
  // which of the addresses it has is its own: at the site it was written on, for an intent, one opened in an app and an entity. An app and the front of a site are each their own
  for (const [p, one] of [['/', at + '/'], ['/grindthebeans', 'https://beans.example/GrindTheBeans'], ['/tree/GrindTheBeans', 'https://beans.example/tree/GrindTheBeans'], ['/Plain', at + '/Plain'], ['/@shervin', 'https://beans.example/@Shervin'], ['/tasks', at + '/tasks'], ['/Limited', undefined], ['/@Secret', undefined]]) {
    l = await say(p); assert.strictEqual(l.one, one, p); assert.strictEqual(card.head(l, site, esc).includes('<link rel="canonical" href="' + one + '">'), !!one, p); }
  // a limited intent, one that is not there, a photo of a limited intent, and an address nobody has: the site's own name, all alike
  for (const p of ['/Limited', '/@Secret', '/@Nobody', '/a/b/c/d', '/%zz', '/<script>']) { const x = await say(p); assert.deepStrictEqual([x.title, x.about, x.at], ['MENCH', 'Discover Ideas', at + '/'], p + ' says the site and nothing more'); }
  // a site without a background shows its logo, and one whose only picture is a drawing shows none
  assert.deepStrictEqual((await say('/', { name: 'Atlas', logo: 'https://files.example/a.png' })).image, { url: 'https://files.example/a.png', wide: false });
  assert.strictEqual((await say('/', { name: 'M', logo: '/logo.svg' })).image, null); assert.strictEqual((await say('/', { ...site, background: '' })).image.url, site.logo, 'its logo before the picture of its entity');
  // the lines of the head: nothing breaks out of its quotes, and nothing empty is said
  const head = card.head(await say('/GrindTheBeans'), { name: 'A "B"' }, esc);
  assert(/<meta property="og:image" content="https:\/\/res/.test(head) && /summary_large_image/.test(head) && /href="\/GrindTheBeans\.md"/.test(head) && /content="A &quot;B&quot;"/.test(head));
  assert(!/content=""/.test(card.head(await say('/@Bare'), site, esc)));
  // a site kept as an app
  const m = await card.manifest(site);
  assert.deepStrictEqual([m.name, m.start_url, m.display, m.icons.length, m.shortcuts.map(s => s.url).join()], ['MENCH', '/', 'standalone', 1, '/tasks']); assert.strictEqual(m.icons[0].src, site.logo);
  const other = await card.manifest({ name: 'Superhost Management', logo: 'https://res.cloudinary.com/x/image/upload/v1/sm.png', cover: '' });
  assert.deepStrictEqual(other.icons.map(i => i.sizes), ['512x512', '192x192']); assert(other.short_name.length <= 14);
  console.log('sharecard: a link says its own page, and a site can be kept as an app');
})().catch(e => { console.error(e); process.exit(1); });
