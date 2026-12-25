'use strict';
// Credentials: the lock a member's browser puts on what they keep, what a password app's file is read as, and the vault as the ledger holds it: the
// last of these on the scratch database named in MENCH_TEST_PG (it is emptied). What Mench is, in full: https://mench.com/about
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), path = require('path'), site = require('./5840354');
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); } };
const one = { title: 'Guesty', url: 'https://app.guesty.com', username: 'me@example.com', password: 'p@ss "w,ord', notes: 'line one\nline two' };

(async () => {
  const seal = await import('../extension/seal.js'), bring = await import('../extension/bring.js'), code = await import('../extension/code.js');
  await test('a credential is locked in the browser, says nothing of itself, and opens with its member\'s own key alone', async () => {
    const key = seal.newKey(), v = await seal.seal(key, 7, one);
    assert.ok(/^v2\.[A-Za-z0-9+/=]+$/.test(v) && !Buffer.from(v.slice(3), 'base64').toString('latin1').includes('Guesty')); assert.deepStrictEqual(await seal.unseal(key, 7, v), one);
    await assert.rejects(seal.unseal(key, 8, v), 'as another member\'s'); await assert.rejects(seal.unseal(seal.newKey(), 7, v), 'with another key'); assert.notStrictEqual(await seal.seal(key, 7, one), v, 'locked twice, it never reads the same');
    const raw = Buffer.from(v.slice(3), 'base64'); raw[raw.length - 1] ^= 1; await assert.rejects(seal.unseal(key, 7, 'v2.' + raw.toString('base64')), 'one bit changed');
    assert.strictEqual((await seal.seal(key, 7, { title: 'a', password: 'short' })).length, (await seal.seal(key, 7, { title: 'a', password: 'a much longer password than the other' })).length, 'its length says little of the password in it');
  });
  await test('the vault\'s key opens by each of its ways and by no other', async () => {
    const key = seal.newKey(), secret = seal.random(32), w = await seal.wrap(secret, 'passkey', 7, key);
    assert.deepStrictEqual(await seal.unwrap(secret, 'passkey', 7, w), key); await assert.rejects(seal.unwrap(secret, 'code', 7, w)); await assert.rejects(seal.unwrap(secret, 'passkey', 8, w)); await assert.rejects(seal.unwrap(seal.random(32), 'passkey', 7, w));
    const said = await seal.newCode(), c = await seal.wrap((await seal.readCode(said)).secret, 'code', 7, key); assert.ok(/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/.test(said), said);
    const slips = said.toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l'); assert.deepStrictEqual(await seal.unwrap((await seal.readCode(slips)).secret, 'code', 7, c), key, 'typed by hand, O for 0 and l for 1');
    assert.strictEqual(await seal.readCode(said.slice(0, -1) + (said.endsWith('7') ? '8' : '7')), null, 'a slip is told before anything is tried'); assert.strictEqual(await seal.readCode('hello'), null);
    const salt = seal.random(16), p = await seal.stretch('ten letters', salt, 1000); assert.deepStrictEqual(p, await seal.stretch('ten letters', salt, 1000)); assert.notDeepStrictEqual(p, await seal.stretch('ten letterz', salt, 1000));
    assert.strictEqual((await seal.printOf(key)).length, 16);
  });
  await test('the files of other password apps are read by their headings, codes too, and ours is read back as it was', () => {
    const read = t => { const rows = bring.table(t); return bring.credentialsOf(rows, bring.columns(rows)); }, none = { title: '', url: '', username: '', password: '', notes: '', otp: '' };
    assert.deepStrictEqual(read('url,username,password,totp,extra,name,grouping,fav\nhttps://a.com,ann,"s3,cr""et",JBSWY3DPEHPK3PXP,"two\nlines",Site A,Work,0\n')[0], { title: 'Site A', url: 'https://a.com', username: 'ann', password: 's3,cr"et', notes: 'two\nlines', otp: 'JBSWY3DPEHPK3PXP' });
    const apple = read('Title,URL,Username,Password,Notes,OTPAuth\nB,https://b.com,bob,pw,,otpauth://totp/B?secret=JBSWY3DPEHPK3PXP\n'); assert.deepStrictEqual(apple[0], { ...none, title: 'B', url: 'https://b.com', username: 'bob', password: 'pw', otp: 'otpauth://totp/B?secret=JBSWY3DPEHPK3PXP' });
    assert.strictEqual(read('name,url,username,password,note\nC,https://c.com,cy,pw3,n\n')[0].notes, 'n'); assert.strictEqual(read('folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n,,login,D,note,,0,https://d.com,dee,pw4,\n')[0].username, 'dee');
    assert.deepStrictEqual(read('Airbnb\tairbnb.com\thost@x.com\tabc\nVrbo\tvrbo.com\tv@x.com\tdef').map(e => e.title + ':' + e.password), ['Airbnb:abc', 'Vrbo:def'], 'cells copied from a sheet, with no heading');
    const mine = [{ ...none, ...one }, apple[0]]; assert.deepStrictEqual(read(bring.written(mine)), mine);
  });
  await test('a sign-in code is the one its standard gives (RFC 6238), and a password is judged by what there is to guess', async () => {
    const uri = 'otpauth://totp/x?digits=8&secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; for (const [t, want] of [[59, '94287082'], [1111111109, '07081804'], [1234567890, '89005924'], [20000000000, '65353130']]) assert.strictEqual((await code.codeOf(uri, t * 1000)).code, want);
    assert.strictEqual((await code.codeOf('jbsw y3dp ehpk 3pxp', 0)).code.length, 6); for (const no of ['', 'hello', 'otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP', 'otpauth://totp/x?secret=0189']) assert.strictEqual(code.readOtp(no), null, no);
    for (const p of ['password123', 'Summer2024!', 'qwerty12345', 'aaaaaaaaaaaa', 'Vancouver1985']) assert.ok(code.weak(p), p); for (const p of ['correct horse battery staple', 'xK9#mQ2$vL7pRt']) assert.ok(!code.weak(p), p);
    assert.deepStrictEqual([...code.reused([{ id: 1, password: 'x', at: 'a.com' }, { id: 2, password: 'x', at: 'b.com' }, { id: 3, password: 'y', at: 'c.com' }, { id: 4, password: 'y', at: 'c.com' }], e => e.at)], [1, 2], 'the same account of one owner at two addresses is one place');
    let asked = ''; const many = await code.leaked('password', async u => { asked = u; return { ok: true, text: async () => '1E4C9B93F3F0682250B6CF8331B7EE68FD8:52256179\r\n0000000000000000000000000000000000A:0' }; }); assert.strictEqual(many, 52256179); assert.strictEqual(asked, 'https://api.pwnedpasswords.com/range/5BAA6', 'five signs of its print are sent, and no more');
  });
  await test('the site\'s own lock, which came before, still opens for its owner', () => {
    const root = crypto.randomBytes(32), v = site.lock(root, 7, one); assert.deepStrictEqual(site.open(root, 7, v), one); assert.throws(() => site.open(root, 8, v)); assert.throws(() => site.open(crypto.randomBytes(32), 7, v)); assert.throws(() => site.open(root, 7, 'v2.AAAA'));
  });
  await test('neither the server nor a page of the site has what opens a vault', () => {
    for (const f of ['5840354.js', '5840354.keep.js', '5840354.page.js', '7722704.js', '7722704.page.js']) assert.ok(!/unseal|unwrap|\bprf\b|navigator\.credentials/.test(fs.readFileSync(path.join(__dirname, f), 'utf8')), f);
  });

  const url = process.env.MENCH_TEST_PG;
  if (url) await test('a vault on the ledger: given a lock, moved under it, changed, and never read', async () => {
    const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, root = crypto.randomBytes(32), ME = { id: 1 }, SITE = { id: 2738 };
    try {
      await pool.query('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await pool.query(fs.readFileSync(path.join(__dirname, '../db', f), 'utf8'));
      const make = async (handle, id) => Number((await q(`SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1) AS id`, ['@' + handle + '\n\n' + handle, id || null]))[0].id);
      await make('MENCH', 2738); await make('Shervin', 1); await pool.query(`SELECT setval('mench.chains_id_seq', 50000)`);
      const type = await make('VaultEntry'); await make('VaultWay'); await make('VaultNever'); await q(`SELECT mench.append(12274, 12274, 4230, p_entity_in => 32292, p_entity_out => $1)`, [type]);
      require('../born').forget?.(); const told = [], { vaultList, vaultDo, sealed, sealedDo } = require('./5840354.keep')({ beat: {}, holds: async id => id === 1, keys: async () => ({ root }), pool, q, told: (s, me, what) => told.push(what) });
      const put = async (e, voids) => Number((await q(`SELECT mench.append(2738, 1, $1, p_entity_in => 1, p_entity_out => 1, p_value => $2, p_voids => $3) AS id`, [type, site.lock(root, 1, e), voids || null]))[0].id);
      const first = await put({ ...one, password: 'the first' }), second = await put(one, first), gone = await put({ ...one, title: 'Gone' }); await q(`SELECT mench.append(2738, 1, 44395, p_voids => $1)`, [gone]);
      const v = await vaultList(ME); assert.strictEqual(v.locked, false); assert.deepStrictEqual(v.rows.map(r => r.title), ['Guesty']); assert.strictEqual((await vaultDo(SITE, ME, { reveal: String(second) })).password, one.password);
      await assert.rejects(vaultList({ id: 2 })); await assert.rejects(vaultList({ id: 1, viaKey: true })); await assert.rejects(sealedDo(SITE, ME, { old: true }), 'nothing is handed over before there is a lock');
      // the lock
      const key = seal.newKey(), f = await seal.printOf(key), secret = seal.random(32), c = await seal.readCode(await seal.newCode()), way = { k: 'passkey', id: 'abcdefghijklmnop', rp: 'vault.mench.com', s: Buffer.alloc(32).toString('base64'), n: 'Touch ID', f, w: await seal.wrap(secret, 'passkey', 1, key) }, paper = { k: 'code', f, w: await seal.wrap(c.secret, 'code', 1, key) };
      await assert.rejects(sealedDo(SITE, ME, { ways: [way] }), 'never without a recovery code'); await sealedDo(SITE, ME, { ways: [way, paper] }); assert.deepStrictEqual(told, ['lock']);
      const listed = await vaultList(ME); assert.strictEqual(listed.locked, true); assert.deepStrictEqual(listed.rows, []); assert.strictEqual(listed.total, 1); assert.deepStrictEqual(listed.ways.map(w => w.kind), ['passkey', 'code']); await assert.rejects(vaultDo(SITE, ME, { reveal: String(second) }), 'the site opens none from then on');
      // what was kept before is moved under it, with the password it had before, and the ledger holds no value of it any more
      const old = await sealedDo(SITE, ME, { old: true }); assert.strictEqual(old.rows.length, 1); assert.strictEqual(old.rows[0].password, one.password); assert.deepStrictEqual(old.rows[0].was.map(w => w.password), ['the first']);
      const { ids } = await sealedDo(SITE, ME, { put: [{ v: await seal.seal(key, 1, old.rows[0]), replaces: old.rows[0].id }] }); assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.chains WHERE type = $1 AND value LIKE 'v1.%'`, [type]))[0].n, '0');
      let s = await sealed(ME); assert.strictEqual(s.old, 0); assert.strictEqual(s.owner, 1); assert.strictEqual(s.rows[0].id, ids[0]); assert.strictEqual((await seal.unseal(await seal.unwrap(secret, 'passkey', 1, s.ways.find(w => w.k === 'passkey').w), 1, s.rows[0].v)).password, one.password); assert.strictEqual(s.ways[0].id, way.id);
      // changed, kept, taken back; what is not locked is refused, and so is what is not theirs
      await assert.rejects(sealedDo(SITE, ME, { put: [{ v: JSON.stringify(one) }] })); await assert.rejects(sealedDo(SITE, ME, { put: [{ v: site.lock(root, 1, one) }] })); await assert.rejects(sealedDo(SITE, ME, { put: [{ v: s.rows[0].v, replaces: '99' }] }));
      const next = await sealedDo(SITE, ME, { put: [{ v: await seal.seal(key, 1, { ...one, password: 'new' }), replaces: ids[0] }, { v: await seal.seal(key, 1, { title: 'B', password: 'b' }) }] }); s = await sealed(ME); assert.deepStrictEqual(s.rows.map(r => r.id).sort(), next.ids.slice().sort()); await sealedDo(SITE, ME, { remove: next.ids[1] }); assert.strictEqual((await sealed(ME)).rows.length, 1);
      await sealedDo(SITE, ME, { never: await seal.seal(key, 1, { sites: ['bank.example'] }) }); assert.deepStrictEqual((await seal.unseal(key, 1, (await sealed(ME)).never)).sites, ['bank.example']);
      // a new recovery code takes the place of the one before; a passkey is taken back; the code stays; a key of another vault is refused
      const again = await seal.readCode(await seal.newCode()); await sealedDo(SITE, ME, { ways: [{ k: 'code', f, w: await seal.wrap(again.secret, 'code', 1, key) }] }); s = await sealed(ME); assert.strictEqual(s.ways.filter(w => w.k === 'code').length, 1); await assert.rejects(seal.unwrap(c.secret, 'code', 1, s.ways.find(w => w.k === 'code').w));
      await assert.rejects(sealedDo(SITE, ME, { ways: [{ ...way, id: 'another-passkey-1', f: 'A'.repeat(16) }] })); await assert.rejects(sealedDo(SITE, ME, { dropWay: s.ways.find(w => w.k === 'code').link })); await sealedDo(SITE, ME, { dropWay: s.ways.find(w => w.k === 'passkey').link }); assert.deepStrictEqual((await sealed(ME)).ways.map(w => w.k), ['code']);
      await sealedDo(SITE, ME, { startAgain: true }); s = await sealed(ME); assert.deepStrictEqual([s.ways.length, s.rows.length, s.never], [0, 0, '']); assert.deepStrictEqual(told, ['lock', 'way', 'again']);
      assert.strictEqual((await q(`SELECT count(*) AS n FROM mench.chains WHERE value LIKE 'k2.%' OR value LIKE '%"w":"k2.%'`))[0].n, '0', 'and no way to open it is left on the ledger');
    } finally { await pool.end(); }
  });
  console.log(process.exitCode ? 'vault: some tests FAILED' : 'vault: ' + passed + ' tests passed' + (url ? '' : ' (set MENCH_TEST_PG for the ledger\'s part)'));
})();
