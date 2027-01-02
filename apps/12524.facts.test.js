// What is known of a file, said as facts of its own (12524.facts.js). Mench and the store of files are stood in for. Run: node apps/12524.facts.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const { test } = require('node:test'), assert = require('assert'), { fits, writes } = require('../tools/standin'), factsOf = require('./12524.facts');
const { INCLUDE, ENTITY, REMOVAL } = require('../ids'), SHA = 'ab'.repeat(32), IMAGE = 60, VIDEO = 61;
// the fields as Mench numbers them, and the formats it lists, each called as the ending of a name
const FIELD = { mediaformat: 70, mediasizebytes: 71, mediawidth: 72, mediaheight: 73, mediaduration: 74, mediaetag: 75 }, FORMATS = [{ id: 80, name: 'jpg' }, { id: 81, name: 'A film', value: 'mp4' }, { id: 82, name: 'PNG ' }];

/** a Mench of entities and links, and what the store says each file weighs */
function mench(fields = FIELD) {
  const w = { entities: /** @type {any[]} */ ([]), links: /** @type {any[]} */ ([]), ids: 1000, weighs: /** @type {Record<string, number>} */ ({}), log: /** @type {string[]} */ ([]) };
  w.file = (/** @type {any} */ u, kind = IMAGE) => { const id = ++w.ids; w.entities.push({ id, version: id, creator: 5, handle: 'File' + id, name: 'File ' + id, cover: '', bio: '', ...u }); w.links.push({ id: ++w.ids, type: INCLUDE, entity_in: kind, entity_out: id, by: 5 }); return id; };
  w.q = async (/** @type {string} */ sql, /** @type {any[]} */ args) => {
    const made = writes(sql, args, c => { const id = ++w.ids;
      if (c.type === ENTITY) { const u = w.entities.find(x => x.id === Number(c.entity_in)), [, cover, name, ...bio] = String(c.value).split('\n'); assert.strictEqual(Number(c.replaces), u.version, 'a new version takes the place of the one that stood'); Object.assign(u, { version: id, cover, name, bio: bio.join('\n'), wrote: c.by }); }
      else if (c.type !== REMOVAL) w.links.push({ ...c, id }); return id; }); if (made) return made;
    if (/JOIN mench\.active_entities u ON u\.id = l\.entity_out/.test(sql)) { const form = new RegExp(args.find(a => typeof a === 'string' && a.includes('SHA-256'))), most = Number((/ LIMIT (\d+)$/.exec(sql) || [])[1]) || 1e9;
      return [...new Set(w.links.filter(l => [IMAGE, VIDEO].includes(l.entity_in)).map(l => l.entity_out))].filter(id => form.test(w.entities.find(u => u.id === id).bio)).sort((a, b) => a - b).slice(0, most).map(id => ({ id })); }
    if (/ FROM mench\.active_entities u/.test(sql)) return w.entities.filter(fits(sql, args, 'u')).map(u => ({ ...u }));
    return w.links.filter(fits(sql, args)).sort((a, b) => a.id - b.id); };
  w.facts = (/** @type {any} */ o = {}) => factsOf({ q: w.q, write: (/** @type {any} */ change) => change(w.q),
    idsOf: async () => fields, under: async (q, id) => (id === fields.mediaformat ? FORMATS : []), kinds: () => [IMAGE, VIDEO], weighs: async name => w.weighs[name] || 0, log: line => w.log.push(line), ...o });
  w.of = (/** @type {number} */ id) => w.links.filter(l => l.entity_out === id && l.entity_in >= 70).map(l => [l.entity_in, l.value ?? '', l.by].join(' ')).sort(); return w;
}

test('a file says what is known of it by facts: its format by the ending of its name, and each of the rest where there is something to say', async () => {
  const w = mench(), f = w.facts(), said = async (/** @type {any} */ kept) => (await f.lines(9, kept)).map((/** @type {any} */ l) => [l.type === INCLUDE, l.entity_in, l.entity_out, l.value ?? ''].join(' '));
  assert.deepStrictEqual(await said({ url: 'https://files.test/m/' + SHA + '.jpg', bytes: 193536, wide: 1080, high: 1920, length: 0, sha: SHA }), ['true 80 9 ', 'true 71 9 193536', 'true 72 9 1080', 'true 73 9 1920', 'true 75 9 ' + SHA]);
  assert.deepStrictEqual(await said({ url: '/media/' + SHA + '.mp4?x=1', bytes: 6186598, wide: 1080, high: 1920, length: 26.4, sha: SHA }), ['true 81 9 ', 'true 71 9 6186598', 'true 72 9 1080', 'true 73 9 1920', 'true 74 9 26.4', 'true 75 9 ' + SHA]);
  assert.deepStrictEqual(await said({ url: 'https://files.test/m/' + SHA + '.PNG', bytes: 10 }), ['true 82 9 ', 'true 71 9 10'], 'by what it is called where its place says nothing, capitals and spaces aside');
  assert.deepStrictEqual(await said({ url: 'https://files.test/m/' + SHA + '.weba', bytes: 2048, length: 7.02, sha: 'not a hash' }), ['true 71 9 2048', 'true 74 9 7.02'], 'a format Mench does not list is not said, nor anything that is not what it should be');
  assert.deepStrictEqual(await mench({ mediasizebytes: 71 }).facts().lines(9, { url: 'x.jpg', bytes: 5, wide: 3, high: 4, sha: SHA }), [{ type: INCLUDE, entity_in: 71, entity_out: 9, value: '5' }], 'a Mench with few of the fields says what it can');
  assert.deepStrictEqual([factsOf.endOf('https://a.test/m/ab.JPG'), factsOf.endOf('/media/s' + SHA + '.pdf#p'), factsOf.endOf('https://res.test/image/upload/v1/name'), factsOf.endOf('')], ['jpg', 'pdf', '', '']);
});
test('a list says a file in one line, by what its facts say', async () => {
  const w = mench(), f = w.facts(), photo = w.file({}), film = w.file({}, VIDEO), bare = w.file({}), by = (/** @type {number} */ id, /** @type {any} */ kept) => f.lines(id, kept).then((/** @type {any[]} */ all) => { for (const l of all) w.links.push({ ...l, id: ++w.ids, by: 5 }); });
  await by(photo, { url: SHA + '.jpg', bytes: 193536, wide: 1080, high: 1920, sha: SHA }); await by(film, { url: SHA + '.mp4', bytes: 6186598, wide: 1080, high: 1920, length: 26.4, sha: SHA });
  assert.deepStrictEqual([...await f.about([photo, film, bare, photo, 0])], [[String(photo), 'jpg, 1080 \u00d7 1920, 189 KB'], [String(film), 'mp4, 1080 \u00d7 1920, 5.9 MB, 0:26']], 'one that says nothing has no line');
  assert.deepStrictEqual((await f.of([film])).get(String(film)), { format: 'mp4', bytes: 6186598, wide: 1080, high: 1920, length: 26.4 }); assert.deepStrictEqual([...await f.of([])], []);
  assert.deepStrictEqual([0.4, 59.6, 3599, 3725].map(factsOf.clock), ['0:01', '1:00', '59:59', '1:02:05']); assert.deepStrictEqual([f.said({ bytes: 512 }), f.said({ format: 'mp4', wide: 0, high: 1920 }), f.said({})], ['1 KB', 'mp4', '']);
});
test('a file that said it in a sentence of its description says it by facts, in the name of whoever sent it, and its description is free', async () => {
  const w = mench(), f = w.facts(), name = SHA + '.jpg', first = 'image/jpeg, 1080 \u00d7 1920, 189 KB\nSHA-256 ' + SHA;
  const photo = w.file({ cover: 'https://files.test/m/' + name, bio: first }), sound = w.file({ cover: '/media/' + 'cd'.repeat(32) + '.weba', bio: 'audio/webm, 24 KB\nSHA-256 ' + 'cd'.repeat(32), creator: 6 }, VIDEO);
  const locked = w.file({ cover: '/media/s' + SHA + '.jpg', bio: 'image/jpeg, kept encrypted: it opens only for those who may read an intent that shows it' }), told = w.file({ cover: 'https://files.test/m/' + name, bio: first + '\nA sofa by a window' }), older = w.file({ cover: 'https://res.test/image/upload/v1/name', bio: '' });
  w.weighs[name] = 193541; w.links.push({ id: ++w.ids, type: INCLUDE, entity_in: 72, entity_out: photo, value: '1080', by: 5 });      // (one fact of it stands already)
  assert.strictEqual(await f.sweep({ site: 2738 }), 1);
  assert.deepStrictEqual(w.of(photo), ['71 193541 5', '72 1080 5', '73 1920 5', '75 ' + SHA + ' 5', '80  5'], 'the bytes as the store counts them, and no fact twice');
  assert.deepStrictEqual((u => [u.bio, u.wrote, u.name, u.cover.split('/').pop()])(w.entities.find(x => x.id === photo)), ['', 5, 'File ' + photo, name]);
  assert.deepStrictEqual([sound, locked, told, older].map(id => [w.entities.find(x => x.id === id).version === id, w.of(id).length]), [[true, 0], [true, 0], [true, 0], [true, 0]], 'one the store cannot weigh just now, a locked file, one somebody wrote more about, and one that says nothing are left as they are');
  assert.strictEqual(await f.sweep({ site: 2738 }), 0, 'once'); w.weighs['cd'.repeat(32) + '.weba'] = 24576; assert.strictEqual(await f.sweep({ site: 2738 }), 1, 'and weighed later, it says it then');
  assert.deepStrictEqual([w.of(sound), w.entities.find(x => x.id === sound).wrote], [['71 24576 6', '75 ' + 'cd'.repeat(32) + ' 6'], 6], 'in the name of whoever sent it; a format Mench does not list is not said'); assert.deepStrictEqual(w.log, []);
});
test('a sweep takes so many at a time, and does nothing where Mench has no field for the bytes or nothing can be written', async () => {
  const w = mench(), f = w.facts(), bio = (/** @type {string} */ sha) => 'image/png, 4 KB\nSHA-256 ' + sha; for (const c of ['1', '2', '3']) { w.file({ cover: '/m/' + c.repeat(64) + '.png', bio: bio(c.repeat(64)) }); w.weighs[c.repeat(64) + '.png'] = 4096; }
  assert.strictEqual(await f.sweep({ site: 2738, most: 2 }), 2); assert.strictEqual(await f.sweep({ site: 2738, most: 2 }), 1); assert.strictEqual(w.entities.filter(u => u.bio).length, 0);
  const none = mench({}), g = none.facts(); none.file({ cover: '/m/' + SHA + '.png', bio: bio(SHA) }); none.weighs[SHA + '.png'] = 4096; assert.strictEqual(await g.sweep({ site: 2738 }), 0);
  const unwritten = mench(); unwritten.file({ cover: '/m/' + SHA + '.png', bio: bio(SHA) }); unwritten.weighs[SHA + '.png'] = 4096; assert.strictEqual(await unwritten.facts({ write: null }).sweep({ site: 2738 }), 0); assert.strictEqual(unwritten.entities[0].bio, bio(SHA));
});
