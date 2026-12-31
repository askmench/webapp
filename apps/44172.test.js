// App 44172 on mench.com: Slide. What a slide is made of: the photos and videos of an intent in the order its words have them, and what one without any stands on; and which app a walk opens in.
// How it looks and moves was tried in a browser with a finger, a mouse and keys. Run: node apps/44172.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), walk = read('apps/44328.page.js'), slide = read('apps/44172.page.js');
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); assert.ok(a > 0 && b > a, 'not where it was: ' + from); return src.slice(a, b); };
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const isVideo = u => /\.mp4$/.test(u), { fxPics, fxLine } = vm.runInNewContext(cut(walk, '  const fxLine = ', '  function fxSlide(') + ';({ fxPics, fxLine })', { MEDIA: /^https:\/\/\S+\.(jpg|mp4)$/, picOurs: () => true, isVideo });
const at = (handle, kind = 'photo', says = '') => ({ handle, kind, url: 'https://files.test/' + handle.toLowerCase() + (kind === 'video' ? '.mp4' : '.jpg'), says });

test('the photos and videos of an intent stand in the order its words have them, each once', () => {
  const files = [at('ImageB'), at('ImageA'), at('VideoC', 'video'), at('SoundD', 'audio'), at('PaperE', 'document')];
  assert.deepStrictEqual([...fxPics({ text: 'Our camp\n@ImageA The first evening\nsomething said of @ImageB in a sentence\n@VideoC\n@imagea', files })].map(f => f.handle), ['ImageA', 'VideoC', 'ImageB'], 'one named inside a sentence comes after those on lines of their own; a sound and a document are none');
  assert.deepStrictEqual([...fxPics({ text: 'Older words\nhttps://files.test/old.jpg\nhttps://files.test/old.mp4\nhttps://files.test/old.jpg' })].map(f => [f.url, f.kind].join(' ')), ['https://files.test/old.jpg photo', 'https://files.test/old.mp4 video'], 'an address alone on a line');
  assert.deepStrictEqual([fxPics({ text: 'Only words @ImageA', files: [] }).length, fxPics({ text: '' }).length], [0, 0]); assert.deepStrictEqual(['@ImageA', '  @ImageA and more', 'say @ImageA', '#ImageA'].map(fxLine), ['imagea', 'imagea', '', '']);
});

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), ground = (over = {}) => { const world = { esc, icon: n => '<i ' + n + '>', Hx: (h, t) => t, Tx: (h, t) => t, isVideo, SITE: { background: 'https://files.test/night.jpg' }, sl: { at: new Map() }, fx: { path: [] }, fxPics: p => p.pics || [], fxIntent: t => ({ pics: { one: [at('ImageA')], film: [at('VideoC', 'video')] }[t] || [] }), JSON, Math, ...over };
  return { ...vm.runInNewContext(cut(slide, '  const slPic = ', '  // A photo covers the screen') + ';({ slFrame, slGround })', world), world }; };
test('a slide has its photos behind and its words on top; several have steps and dots, and what is said of each', () => {
  const { slFrame, world } = ground(), one = slFrame('<h2>Hi</h2>', { p: { hashtag: 'One' }, took: [at('ImageA')] }), many = slFrame('x', { p: { hashtag: 'Many' }, took: [at('ImageA', 'photo', 'The "gate"'), at('VideoC', 'video')] });
  assert.ok(one.indexOf('slpics') < one.indexOf('<h2>Hi</h2>') && !/slstep|sldots|slsays|slground/.test(one)); assert.strictEqual((many.match(/data-slstep/g) || []).length, 2); assert.strictEqual((many.match(/<i[ >](?!chevron|play)/g) || []).length, 2, 'a dot for each'); assert.ok(/data-film="https:\/\/files\.test\/videoc\.mp4"/.test(many) && !/The "gate"/.test(many), 'what was written is shown as it is and is no part of the page');
  world.sl.at.set('Many', 1); assert.ok(/data-at="1"[^>]*translateX\(-100%\)/.test(slFrame('x', { p: { hashtag: 'Many' }, took: [at('ImageA'), at('ImageB')] })), 'it comes back to the photo it was left at'); assert.ok(/data-at="0"/.test(slFrame('x', { p: { hashtag: 'Many' }, took: [at('ImageA')] })), 'or to the last there is');
  assert.ok(/<b>1 \/ 13<\/b>/.test(slFrame('x', { p: { hashtag: 'Lots' }, took: Array.from({ length: 13 }, (_, i) => at('Image' + i)) })), 'more than a dozen are counted');
});
test('an intent without a photo stands on the last one that was on the way, or on a frame of the last video, else on the picture of the site, else on its color', () => {
  const { slFrame, world } = ground(); world.fx.path = [{ tag: 'film' }, { tag: 'one' }, { tag: 'none' }]; assert.ok(/slground"><img class="slsoft" src="https:\/\/files\.test\/imagea\.jpg"/.test(slFrame('x', { p: { hashtag: 'none' } })) && /slover bare/.test(slFrame('x')));
  world.fx.path = [{ tag: 'one' }, { tag: 'film' }, { tag: 'none' }]; assert.ok(/slground"><canvas class="slsoft"[^>]* data-frame="https:\/\/files\.test\/videoc\.mp4"/.test(slFrame('x')));
  world.fx.path = [{ tag: 'none' }]; assert.ok(/slground"><img src="https:\/\/files\.test\/night\.jpg"/.test(slFrame('x'))); world.SITE.background = 'https://files.test/night.mp4'; assert.ok(/slground"><\/div>/.test(slFrame('x'))); world.SITE.background = ''; assert.ok(/slground"><\/div>/.test(slFrame('x')));
});
test('a walk opens in the app that was asked for, else the reader\'s, else the site\'s, else the first of the list; and one that is off the list opens nothing, whoever asks for it', () => {
  const which = (asked, me, site, list) => vm.runInNewContext(cut(walk, '  const FX_LOOKS = ', '  function fxWear') + ';fxWhich(asked)', { asked, ME: me === null ? null : { discovers: me }, SITE: { discovers: site }, menuChoices: () => list.map(key => ({ key })), fx: { box: { dataset: {} } }, late: () => null, fxPlain: {} }), both = ['slide', 'tree'];
  assert.deepStrictEqual([which('tree', 'slide', 'slide', both), which('', 'tree', 'slide', both), which('', '', 'tree', both), which('', null, '', both), which('', 'gone', 'gone', ['gone', ...both])], ['tree', 'tree', 'tree', 'slide', 'slide']);
  assert.deepStrictEqual([which('tree', 'tree', 'tree', ['slide']), which('', null, '', []), which('tree', null, '', [])], ['slide', 'slide', 'slide'], 'Discover is closed by taking it off the list: its address, and whoever chose it, open the first that is left');
});
console.log('slide: ' + passed + ' tests passed');
