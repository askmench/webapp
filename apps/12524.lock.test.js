// The older photos that limited intents alone show, locked (apps/12524.lock.js). Run: MENCH_TEST_PG=<scratch database> node apps/12524.lock.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'); let n = 0; const is = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; };

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number, born = require('../born'), pub = require('../publish'), ID = require('../ids'), siteKey = require('../sitekey');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mench-lock-test-')), media = require('./12524.js')({ env: { MEDIA_DIR: dir }, log: () => {} }), at = name => fs.existsSync(path.join(dir, name));
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget();
    const H = {}, E = async (h, id = null, mark = '', name = h) => (H[h] = N((await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id', ['@' + h + '\n' + mark + '\n' + name, id]))[0].id)), under = (up, one, value = null) => q('SELECT mench.append(12274, 12274, 4230, p_entity_in => $1, p_entity_out => $2, p_value => $3)', [H[up] || up, H[one] || one, value]);
    for (const [h, id, mark] of [['Mention', ID.MENTION, '@'], ['IncludesAny', ID.INCLUDES_ANY, ';@']]) { await E(h, id, mark); await under(ID.MENTIONS, id); } for (const [h, id] of [['Image', ID.IMAGE], ['Video', ID.VIDEO]]) await E(h, id); for (const h of ['Ann', 'Bo', 'Logo']) await E(h);
    const png = k => { const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); return b; }; return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', Buffer.alloc(13)), chunk('IDAT', Buffer.from('picture ' + k)), chunk('IEND', Buffer.alloc(0))]); };
    const names = {}, photo = async (h, k = h) => { const kept = await media.takeBytes(png(k), 'https://site.test/media'); names[h] = kept.name; await E(h, null, kept.url, 'A photo'); await under(ID.IMAGE, h); return kept; };
    const site = { id: 12274, host: 'site.test' }, me = { id: H.Ann, handle: 'Ann' }, say = text => pub.writeOne(q, { site, me, text });

    for (const h of ['Closed', 'Twice', 'Both', 'Open', 'Alone', 'Face', 'Shown', 'Broken']) await photo(h); await photo('Same', 'Twice');      // (@Same is the very file @Twice stands for, sent once more)
    await say('To Bo alone\n@Closed\n@Twice\n;@Bo'); await say('And this\n@Same\n@Face\n@Shown\n@Broken\n;@Bo'); await say('To Bo\n@Both\n;@Bo'); await say('To everybody\n@Both\n@Open');
    await E('Cy', null, 'https://site.test/media/' + names.Face); await under('Logo', 'Ann', 'https://site.test/media/' + names.Shown); fs.writeFileSync(path.join(dir, names.Broken), 'something else');

    const keyring = await siteKey.open({ given: crypto.randomBytes(32).toString('base64') }), sealing = async () => ({ name: sha => siteKey.fileName(keyring, sha), key: name => siteKey.fileKey(keyring, name) }), may = { ...me, admin: true };
    const Refuse = pub.Refuse, lines = [], it = require('./12524.lock')({ q, pool, media, kinds: [ID.IMAGE, ID.VIDEO], limits: [ID.INCLUDES_ANY], sealing, base: async s => 'https://' + s.host + '/media', Refuse, Say: pub.Say, log: l => lines.push(l) });
    for (const who of [null, me, { ...may, viaKey: true }]) await assert.rejects(it.which(who), /Not yours/);
    const list = await it.which(may); is(list.map(f => [f.of.map(u => u.handle).join('+'), f.shows]), [['Closed', 1], ['Twice+Same', 2], ['Broken', 1]], 'not one that an open intent shows too, that no intent shows, or that is anything else as well');
    const { markOf } = require('./12524.lock'), mark = markOf(list); for (const other of ['', 3, markOf(list.slice(1)), markOf([...list.slice(1), { name: 'another' }])]) await assert.rejects(it.lock(site, may, other), /3$/, 'the very files they were shown, and no others'); is(Object.values(names).every(at), true, 'and nothing is touched before');
    const done = await it.lock(site, may, mark); is([done.done, done.left], [2, ['Broken']], 'one whose bytes are not what its name says is left as it is');
    const cover = async h => (await q('SELECT cover FROM mench.active_entities WHERE id = $1', [H[h]]))[0].cover, now = await cover('Closed'); assert.match(now, /^https:\/\/site\.test\/media\/s[0-9a-f]{64}\.png$/); is([await cover('Same'), at(names.Closed), at(names.Twice), at(names.Broken), at(now.split('/').pop())], [await cover('Twice'), false, false, true, true]);
    const back = await media.openSealedFile(now.split('/').pop(), '', (await sealing()).key), got = []; for await (const c of back.stream) got.push(c); is(Buffer.concat(got).equals(png('Closed')), true, 'the same photo, for whoever may read the intent');
    is([['Both', 'Open', 'Alone', 'Face', 'Shown'].every(h => at(names[h])), (await it.which(may)).map(f => f.of[0].handle), fs.readFileSync(path.join(dir, now.split('/').pop())).includes('picture Closed')], [true, ['Broken'], false]);
    is((await q('SELECT entity_creator AS creator FROM mench.interactions WHERE entity_in = $1 AND entity_type = $2 ORDER BY id DESC LIMIT 1', [H.Closed, ID.ENTITY])).map(r => N(r.creator)), [H.Ann], 'written as whoever asked for it');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
(async () => {
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('older photos locked: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to ask a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
