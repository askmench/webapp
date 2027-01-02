// The pictures other companies serve, copied here (apps/7937350.js). Run: node --test apps/7937350.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), { writes, fits } = require('../tools/standin');
const HANDLES = { PicturesFromElsewhere: 50, WebsiteLogo: 51, PicturesNotCopied: 52 }, idOf = async (q, h) => HANDLES[h] || 0;
const pictures = require('./7937350'), born = require('../born'), entities = require('../entities'), WHY = require('../named')({ gone: 'PictureIsGone', large: 'PictureIsTooLarge' });

test('which addresses are another company\'s: the hosts said of it and those under them, and no other', () => {
  const at = new RegExp(pictures.theirs(['res.cloudinary.com', 'Google.com', ' gstatic.com', '', null, 'no host here', 'https://x.org/']));
  assert.deepStrictEqual(['https://res.cloudinary.com/a/b.jpg', 'https://www.google.com/s2/favicons?domain=x.org', 'http://t2.gstatic.com/x', 'https://google.com/x'].map(u => at.test(u)), [true, true, true, true]);
  assert.deepStrictEqual(['https://cloudinary.com/x', 'https://notgoogle.com/x', 'https://google.com.evil.org/x', 'https://x.org/?u=https://google.com/', 'far fa-user', '/logo.svg'].map(u => at.test(u)), [false, false, false, false, false, false]);
  assert.strictEqual(pictures.theirs(['', 'nothing']), '', 'none is named: nothing is anybody\'s');
});

test('each picture is asked for once and shown from here, and what cannot be read is left', async () => {
  const at = { born: born.idOf, under: entities.under }, asked = [], wrote = [], said = []; born.idOf = idOf; entities.under = async () => [{ value: 'google.com' }];
  let rows = [{ id: 1, version: 11, handle: 'Ann', name: 'Ann', bio: 'Two\nlines', cover: 'https://www.google.com/a' }, { id: 2, version: 12, handle: 'Bo', name: 'Bo', bio: '', cover: 'https://www.google.com/a' }, { id: 3, version: 13, handle: 'Cy', name: 'Cy', bio: '', cover: 'https://www.google.com/gone' },
    { id: 4, version: 14, handle: 'Di', name: 'Di', bio: '', cover: 'https://www.google.com/huge' }, { id: 5, version: 15, handle: 'Ed', name: 'Ed', bio: '', cover: 'https://www.google.com/b' }];
  let links = [{ id: 71, type: 4230, entity_in: 28621, entity_out: 9, num: 5, value: 'https://www.google.com/film.mp4' }];      // (what stands behind the home page of a site)
  const ask = async (sql, a) => / AS cut\b/.test(sql) ? [] : /FROM mench\.active_links/.test(sql) ? links.filter(fits(sql, a)) : /count\(/.test(sql) ? [{ n: rows.filter(r => /google/.test(r.cover)).length }] : /cover ~/.test(sql) ? rows.filter(r => /google/.test(r.cover) && !a[1].includes(r.cover)) : /id = ANY/.test(sql) ? rows.filter(r => a[0].includes(r.id)) : [];
  const run = async (sql, a = []) => ({ rows: writes(sql, a, c => { if (c.entity_in === 52) { links.push({ id: 80 + links.length, type: 4230, creator: 2, entity_in: 52, entity_out: c.entity_out, value: c.value }); return 99; } if (!c.value) { links = links.filter(l => l.id !== c.replaces); return 99; } wrote.push([c.by, c.entity_in, c.replaces, c.value, ...(c.entity_out ? [c.entity_out, c.num] : [])]); links = links.map(l => l.id === c.replaces ? { ...l, id: 72, value: c.value } : l); rows = rows.map(r => r.id === c.entity_in ? { ...r, cover: c.value.split('\n')[1], version: 99 } : r); return 99; }) || await ask(sql, a) });
  const media = { on: true, LIMIT: { photo: 100, video: 900 }, shrink: async () => null, takeBytes: async (b, base) => ({ url: base + '/' + b.toString() + '.png' }),
    read: async (url, most) => { asked.push(url); assert.strictEqual(most, /mp4/.test(url) ? 900 : 100); return /gone/.test(url) ? null : /huge/.test(url) ? { big: true } : { bytes: Buffer.from('kept-' + url.slice(-1)), ext: 'png' }; } };
  const p = pictures({ pool: { connect: async () => ({ query: run, release() {} }) }, q: ask, media, site: 2, base: async () => 'https://here', log: l => said.push(l) });
  assert.match(await p.turn(), /^4 pictures .* 2 are/); assert.strictEqual(asked.filter(u => u.endsWith('/a')).length, 1, 'one address of two entities is asked for once');
  assert.deepStrictEqual(wrote, [[2, 1, 11, '@Ann\nhttps://here/kept-a.png\nAnn\nTwo\nlines'], [2, 2, 12, '@Bo\nhttps://here/kept-a.png\nBo'], [2, 5, 15, '@Ed\nhttps://here/kept-b.png\nEd'], [2, 28621, 71, 'https://here/kept-4.png', 9, 5]]);
  assert.match(said[0], /1 at google\.com, PictureIsGone; 1 at google\.com, PictureIsTooLarge/); const n = asked.length;
  const not = () => links.filter(l => l.entity_in === 52).map(l => [l.entity_out, l.value]); assert.deepStrictEqual(not(), [[3, WHY.say('gone', 'https://www.google.com/gone')], [4, WHY.say('large', 'https://www.google.com/huge')]], 'and stands on Mench, with why');
  assert.strictEqual(await p.turn(), '', 'what could not be read is not asked for again'); assert.strictEqual(asked.length, n);
  const next = pictures({ pool: { connect: async () => ({ query: run, release() {} }) }, q: ask, media, site: 2, base: async () => 'https://here' }); assert.strictEqual(await next.turn(), '', 'nor by the server after this one'); assert.strictEqual(asked.length, n);
  rows[3].cover = 'https://here/other.png'; await next.turn(); assert.deepStrictEqual(not(), [[3, WHY.say('gone', 'https://www.google.com/gone')]], 'one that shows another picture now is said no more');
  links = links.filter(l => l.entity_in !== 52); await next.turn(); assert.deepStrictEqual([asked.length, asked[n], not()], [n + 1, 'https://www.google.com/gone', [[3, WHY.say('gone', 'https://www.google.com/gone')]]], 'whoever takes that back has it tried once more');
  media.on = false; rows[4].cover = 'https://www.google.com/c'; assert.strictEqual(await p.turn(), '', 'and nothing is, where the site has nowhere to keep it');
  Object.assign(born, { idOf: at.born }); Object.assign(entities, { under: at.under });
});

test('a picture that is a square cut of a photo gets the photo itself, once, and what has no photo any more stays the square', async () => {
  const at = { born: born.idOf, under: entities.under }, asked = [], wrote = [], cut = n => 'https://res.cloudinary.com/x/image/upload/c_fill,h_377,w_377/v9/' + n + '.jpg'; born.idOf = idOf; let links = []; entities.under = async () => [{ value: 'res.cloudinary.com' }];
  let rows = [{ id: 1, version: 11, handle: 'ImageDunes', name: 'Image Dunes', bio: 'At dawn', cover: 'https://here/square1.jpg', cut: cut('dunes') }, { id: 2, version: 12, handle: 'ImageGone', name: 'Image Gone', bio: '', cover: 'https://here/square2.jpg', cut: cut('gone') }], times = 0;
  const ask = async (sql, a) => { if (/ AS cut\b/.test(sql)) { times++; assert.strictEqual(a[2], 2, 'only what the site itself copied, and nobody changed since'); return rows.filter(r => r.cut && !a[1].includes(r.id)); }
    return /FROM mench\.active_links/.test(sql) ? links.filter(fits(sql, a)) : /count\(/.test(sql) ? [{ n: 0 }] : /cover ~/.test(sql) ? [] : /id = ANY/.test(sql) ? rows.filter(r => a[0].includes(r.id)) : []; };
  const run = async (sql, a = []) => ({ rows: writes(sql, a, c => { if (c.entity_in === 52) { links.push({ id: 80 + links.length, type: 4230, creator: 2, entity_in: 52, entity_out: c.entity_out, value: c.value }); return 99; } wrote.push([c.by, c.entity_in, c.replaces, c.value]); rows = rows.map(r => r.id === c.entity_in ? { ...r, cover: c.value.split('\n')[1], version: 99, cut: '' } : r); return 99; }) || await ask(sql, a) });
  const media = { on: true, LIMIT: { photo: 100, video: 900 }, shrink: async () => null, takeBytes: async (b, base) => ({ url: base + '/' + b.toString() + '.jpg' }), read: async url => { asked.push(url); return /gone/.test(url) ? null : { bytes: Buffer.from('whole'), ext: 'jpg' }; } };
  const p = pictures({ pool: { connect: async () => ({ query: run, release() {} }) }, q: ask, media, site: 2, base: async () => 'https://here' });
  await p.turn(); assert.deepStrictEqual(asked.sort(), ['https://res.cloudinary.com/x/image/upload/c_limit,h_1400,w_1400,q_auto/v9/dunes.jpg', 'https://res.cloudinary.com/x/image/upload/c_limit,h_1400,w_1400,q_auto/v9/gone.jpg']);
  assert.deepStrictEqual(wrote, [[2, 1, 11, '@ImageDunes\nhttps://here/whole.jpg\nImage Dunes\nAt dawn']]);
  await p.turn(); assert.strictEqual(asked.length, 2, 'neither is asked for again'); assert.strictEqual(times, 2); await p.turn(); assert.strictEqual(times, 2, 'and once none is left, nothing is looked for');
  Object.assign(born, { idOf: at.born }); Object.assign(entities, { under: at.under });
});
