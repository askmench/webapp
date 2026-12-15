'use strict';
const assert = require('assert'), crypto = require('crypto'), vault = require('./5840354');
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n  ' + e.message); } };
const root = crypto.randomBytes(32), one = { title: 'Guesty', url: 'https://app.guesty.com', username: 'me@example.com', password: 'p@ss "w,ord', notes: 'line one\nline two' };
test('a credential is locked and opens only for its owner, with the same key', () => {
  const v = vault.lock(root, 7, one); assert.ok(v.startsWith('v1.') && !v.includes('p@ss') && !v.includes('Guesty') && !v.includes('example'));
  assert.deepStrictEqual(vault.open(root, 7, v), one);
  assert.throws(() => vault.open(root, 8, v)); assert.throws(() => vault.open(crypto.randomBytes(32), 7, v));
  assert.notStrictEqual(vault.lock(root, 7, one), v, 'locked twice, it never reads the same');
  assert.throws(() => vault.open(root, 7, 'plain words'));
});
test('a changed value is refused, not read', () => { const v = vault.lock(root, 7, one), raw = Buffer.from(v.slice(3), 'base64'); raw[raw.length - 1] ^= 1; assert.throws(() => vault.open(root, 7, 'v1.' + raw.toString('base64'))); });
test('LastPass, Apple, Chrome and Bitwarden exports are read by their headings', () => {
  const read = t => { const rows = vault.table(t); return vault.entries(rows, vault.columns(rows)); };
  assert.deepStrictEqual(read('url,username,password,totp,extra,name,grouping,fav\nhttps://a.com,ann,"s3,cr""et",,"two\nlines",Site A,Work,0\n')[0], { title: 'Site A', url: 'https://a.com', username: 'ann', password: 's3,cr"et', notes: 'two\nlines' });
  assert.deepStrictEqual(read('Title,URL,Username,Password,Notes,OTPAuth\nB,https://b.com,bob,pw,,\n')[0], { title: 'B', url: 'https://b.com', username: 'bob', password: 'pw', notes: '' });
  assert.deepStrictEqual(read('name,url,username,password,note\nC,https://c.com,cy,pw3,n\n')[0].notes, 'n');
  assert.deepStrictEqual(read('folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n,,login,D,note,,0,https://d.com,dee,pw4,\n')[0], { title: 'D', url: 'https://d.com', username: 'dee', password: 'pw4', notes: 'note' });
});
test('cells copied from a spreadsheet (tabs), with or without a heading', () => {
  const rows = vault.table('Name\tWebsite\tLogin\tPassword\nAirbnb\tairbnb.com\thost@x.com\tabc\n\n'); assert.strictEqual(vault.entries(rows, vault.columns(rows))[0].username, 'host@x.com');
  const bare = vault.table('Airbnb\tairbnb.com\thost@x.com\tabc\nVrbo\tvrbo.com\tv@x.com\tdef'), c = vault.columns(bare); assert.strictEqual(c.headed, false);
  assert.deepStrictEqual(vault.entries(bare, c).map(e => e.title + ':' + e.password), ['Airbnb:abc', 'Vrbo:def']);
});
test('a row with nothing to keep is left out, and a credential with no name takes its site', () => {
  assert.strictEqual(vault.clean({ title: 'x' }), null); assert.strictEqual(vault.clean({}), null);
  assert.strictEqual(vault.clean({ url: 'https://www.booking.com/login?x=1', password: 'p' }).title, 'www.booking.com');
});
console.log(process.exitCode ? 'vault: some tests FAILED' : 'vault: ' + passed + ' tests passed');
