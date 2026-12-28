// The pictures other companies serve, copied here (pictures.js). Run: node --test pictures.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), { writes } = require('./tools/standin');
const pictures = require('./pictures'), born = require('./born'), entities = require('./entities');

test('which addresses are another company\'s: the hosts said of it and those under them, and no other', () => {
  const at = new RegExp(pictures.theirs(['res.cloudinary.com', 'google.com, gstatic.com', '', null, 'no host here', 'https://x.org/']));
  assert.deepStrictEqual(['https://res.cloudinary.com/a/b.jpg', 'https://www.google.com/s2/favicons?domain=x.org', 'http://t2.gstatic.com/x', 'https://google.com/x'].map(u => at.test(u)), [true, true, true, true]);
  assert.deepStrictEqual(['https://cloudinary.com/x', 'https://notgoogle.com/x', 'https://google.com.evil.org/x', 'https://x.org/?u=https://google.com/', 'far fa-user', '/logo.svg'].map(u => at.test(u)), [false, false, false, false, false, false]);
  assert.strictEqual(pictures.theirs(['', 'nothing']), '', 'none is named: nothing is anybody\'s');
});

test('each picture is asked for once and shown from here, and what cannot be read is left', async () => {
  const at = { born: born.idOf, under: entities.under }, asked = [], wrote = [], said = []; born.idOf = async () => 50; entities.under = async () => [{ value: 'google.com' }];
  let rows = [{ id: 1, version: 11, handle: 'Ann', name: 'Ann', bio: 'Two\nlines', cover: 'https://www.google.com/a' }, { id: 2, version: 12, handle: 'Bo', name: 'Bo', bio: '', cover: 'https://www.google.com/a' }, { id: 3, version: 13, handle: 'Cy', name: 'Cy', bio: '', cover: 'https://www.google.com/gone' },
    { id: 4, version: 14, handle: 'Di', name: 'Di', bio: '', cover: 'https://www.google.com/huge' }, { id: 5, version: 15, handle: 'Ed', name: 'Ed', bio: '', cover: 'https://www.google.com/b' }];
  let links = [{ id: 71, type: 4230, entity_in: 28621, entity_out: 9, num: 5, value: 'https://www.google.com/film.mp4' }];      // (what stands behind the home page of a site)
  const ask = async (sql, a) => /FROM mench\.links/.test(sql) ? links.filter(l => /l\.id = \$1/.test(sql) ? l.id === a[0] : /google/.test(l.value)) : /count\(/.test(sql) ? [{ n: rows.filter(r => /google/.test(r.cover)).length }] : /cover ~/.test(sql) ? rows.filter(r => /google/.test(r.cover) && !a[1].includes(r.cover)) : /id = ANY/.test(sql) ? rows.filter(r => a[0].includes(r.id)) : [];
  const run = async (sql, a = []) => ({ rows: writes(sql, a, c => { wrote.push([c.by, c.entity_in, c.voids, c.value, ...(c.entity_out ? [c.entity_out, c.num] : [])]); links = links.map(l => l.id === c.voids ? { ...l, id: 72, value: c.value } : l); rows = rows.map(r => r.id === c.entity_in ? { ...r, cover: c.value.split('\n')[1], version: 99 } : r); return 99; }) || await ask(sql, a) });
  const media = { on: true, LIMIT: { photo: 100, video: 900 }, shrink: async () => null, takeBytes: async (b, base) => ({ url: base + '/' + b.toString() + '.png' }),
    read: async (url, most) => { asked.push(url); assert.strictEqual(most, /mp4/.test(url) ? 900 : 100); return /gone/.test(url) ? null : /huge/.test(url) ? { big: true } : { bytes: Buffer.from('kept-' + url.slice(-1)), ext: 'png' }; } };
  const p = pictures({ pool: { connect: async () => ({ query: run, release() {} }) }, q: ask, media, site: 2, base: async () => 'https://here', log: l => said.push(l) });
  assert.match(await p.turn(), /^4 pictures .* 2 are/); assert.strictEqual(asked.filter(u => u.endsWith('/a')).length, 1, 'one address of two entities is asked for once');
  assert.deepStrictEqual(wrote, [[2, 1, 11, '@Ann\nhttps://here/kept-a.png\nAnn\nTwo\nlines'], [2, 2, 12, '@Bo\nhttps://here/kept-a.png\nBo'], [2, 5, 15, '@Ed\nhttps://here/kept-b.png\nEd'], [2, 28621, 71, 'https://here/kept-4.png', 9, 5]]);
  assert.match(said[0], /1 at google\.com, not there; 1 at google\.com, too large/); const n = asked.length;
  assert.strictEqual(await p.turn(), '', 'what could not be read is not asked for again'); assert.strictEqual(asked.length, n);
  media.on = false; rows[4].cover = 'https://www.google.com/c'; assert.strictEqual(await p.turn(), '', 'and nothing is, where the site has nowhere to keep it');
  Object.assign(born, { idOf: at.born }); Object.assign(entities, { under: at.under });
});
