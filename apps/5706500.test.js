// The rules of the guardrails (apps/5706500.js): what is found in a text, what a mask sends and puts back. Pure: no database.
'use strict';
const assert = require('assert');
const { listOf, holds, luhn, findAll, masker } = require('./5706500');
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } };
const all = new Set(['keys', 'cards', 'emails', 'phones']);
const kindsIn = (text, kinds = all, words = []) => findAll(text, { kinds, words }).map(f => f.kind + ':' + f.value);

test('a list a member typed: commas, semicolons or lines; quotes and spaces trimmed; each once', () => {
  assert.deepStrictEqual(listOf('passport, "bank account" ;SIN\n\n  passport  ,a'), ['passport', 'bank account', 'SIN']);
  assert.deepStrictEqual(listOf(''), []);
  assert.deepStrictEqual(listOf(null), []);
});
test('a word is found whole, in any case and any script; a phrase across any space', () => {
  assert.strictEqual(holds('Her Passport number is here', ['passport']), 'passport');
  assert.strictEqual(holds('passports are many', ['passport']), '', 'not inside a longer word');
  assert.strictEqual(holds('the bank\n  account was closed', ['bank account']), 'bank account');
  assert.strictEqual(holds('numéro de passeport: 12', ['passeport']), 'passeport');
  assert.strictEqual(holds('шенген виза готова', ['виза']), 'виза');
  assert.strictEqual(holds('code_name_x', ['name']), '', 'an underscore joins a word');
  assert.strictEqual(holds('nothing here', ['passport', 'visa']), '');
  assert.strictEqual(holds('a (refund) was made', ['refund']), 'refund');
  assert.strictEqual(holds('anything', []), '');
});
test('a card number passes the card check; other long numbers do not', () => {
  assert.ok(luhn('4242424242424242')); assert.ok(luhn('378282246310005'));
  assert.ok(!luhn('4242424242424241')); assert.ok(!luhn('1234567890123')); assert.ok(!luhn('0000000000000000')); assert.ok(!luhn('424242'));
  assert.deepStrictEqual(kindsIn('paid with 4242 4242 4242 4242 today', new Set(['cards'])), ['cards:4242 4242 4242 4242']);
  assert.deepStrictEqual(kindsIn('order 1234 5678 9012 3456 shipped', new Set(['cards'])), []);
});
test('keys: the shapes makers give theirs, a private key, a bearer, and what follows a word that names one', () => {
  assert.deepStrictEqual(kindsIn('my key sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWx is here', new Set(['keys'])), ['keys:sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWx']);
  assert.deepStrictEqual(kindsIn('AKIAIOSFODNN7EXAMPLE and ghp_abcdefghijklmnopqrstuvwxyz0123456789', new Set(['keys'])), ['keys:AKIAIOSFODNN7EXAMPLE', 'keys:ghp_abcdefghijklmnopqrstuvwxyz0123456789']);
  assert.deepStrictEqual(kindsIn('Authorization: Bearer abcdefghijklmnopqrstuvwxyz012345', new Set(['keys'])), ['keys:abcdefghijklmnopqrstuvwxyz012345']);
  assert.deepStrictEqual(kindsIn('password: hunter22!x and api_key="abc123def456"', new Set(['keys'])), ['keys:hunter22!x', 'keys:abc123def456']);
  assert.deepStrictEqual(kindsIn('-----BEGIN RSA PRIVATE KEY-----\nMIIB\nxyz\n-----END RSA PRIVATE KEY-----', new Set(['keys'])).length, 1);
  assert.deepStrictEqual(kindsIn('the password is wrong and the token expired; 2000 input tokens: fine', new Set(['keys'])), [], 'plain words about a password are not one');
});
test('emails and phone numbers are found; dates, times, amounts and ids are not phone numbers', () => {
  assert.deepStrictEqual(kindsIn('write to Ana.Lopez+stay@example.co.uk. Thanks', new Set(['emails'])), ['emails:Ana.Lopez+stay@example.co.uk']);
  assert.deepStrictEqual(kindsIn('ask @Shervin or #Post by @Claude', new Set(['emails'])), [], 'a reference is not an address');
  for (const p of ['+1 604 555 0199', '(604) 555-0199', '604-555-0199', '604.555.0199', '6045550199', '+442079460958', '+44 20 7946 0958', '06 12 34 56 78'])
    assert.deepStrictEqual(kindsIn('call ' + p + ' now', new Set(['phones'])), ['phones:' + p], p);
  for (const t of ['on 2026-12-10 18:07 it ran', 'due 10/12/2026', 'it cost 1234567.89 in all', 'intent 3467924 and 4920736', '270,500 tokens and 40,950 more', 'US$2.35 of US$2.50', 'version 5.2.1 build 20261210', 'room 12 34', '12:30 to 14:45', 'id 123456789012345678', 'server 192.168.100.200 is up', 'from 2019 to 2026', '1088 Richards Street, unit 1204'])
    assert.deepStrictEqual(kindsIn(t, new Set(['phones'])), [], t);
});
test('a mask sends a stand-in, the same for the same thing, and puts addresses, numbers and words back', () => {
  const m = masker({ kinds: all, words: ['Blue Heron', 'unit 1204'] });
  const sent = m.out('Mail ana@example.com about Unit 1204 at the blue  heron, or call 604-555-0199. Again: ana@example.com, then bo@example.com. Key sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWx, card 4242 4242 4242 4242.');
  assert.strictEqual(sent, 'Mail [email 1] about [masked 1] at the [masked 2], or call [phone 1]. Again: [email 1], then [email 2]. Key [key 1], card [card 1].');
  assert.strictEqual(m.out('later: (604) 555 0199 and bo@example.com'), 'later: [phone 1] and [email 2]', 'the same number written another way is the same stand-in');
  assert.deepStrictEqual(m.counts(), { keys: 1, cards: 1, emails: 2, phones: 1, words: 2 });
  assert.strictEqual(m.back('Reply to [email 2] and [Email 1]; ring [phone 1] about [masked 1]. Keep [key 1] and [card 1] safe. [email 9] is unknown.'),
    'Reply to bo@example.com and ana@example.com; ring 604-555-0199 about Unit 1204. Keep [key 1] and [card 1] safe. [email 9] is unknown.', 'a key and a card are never put back');
  assert.deepStrictEqual(m.backIn({ do: 'find', with: { to: ['[email 1]'], n: 3, note: 'ring [phone 1]' } }), { do: 'find', with: { to: ['ana@example.com'], n: 3, note: 'ring 604-555-0199' } });
});
test('with no rule a text goes as it is, and nothing is put back', () => {
  const m = masker({ kinds: new Set(), words: [] });
  assert.strictEqual(m.on, false);
  assert.strictEqual(m.out('ana@example.com 604-555-0199'), 'ana@example.com 604-555-0199');
  assert.strictEqual(m.back('[email 1]'), '[email 1]');
  assert.strictEqual(m.mark(), '');
  const only = masker({ kinds: new Set(['emails']), words: [] });
  assert.strictEqual(only.out('ana@example.com 604-555-0199 sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWx'), '[email 1] 604-555-0199 sk-ant-api03-AbCdEfGhIjKlMnOpQrStUvWx', 'only what was chosen');
});
test('a mask is marked: the same things in the same order give the same mark, anything else another', () => {
  const a = masker({ kinds: all, words: [] }), b = masker({ kinds: all, words: [] }), c = masker({ kinds: all, words: [] });
  a.out('ana@example.com then bo@example.com'); b.out('ana@example.com then bo@example.com'); c.out('bo@example.com then ana@example.com');
  assert.ok(a.mark() && a.mark() === b.mark());
  assert.notStrictEqual(a.mark(), c.mark());
});
test('a stand-in is never masked again, and a word of the member does not reach inside one', () => {
  const m = masker({ kinds: all, words: ['email', 'phone', 'key'] });
  assert.strictEqual(m.out('email ana@example.com, phone 604-555-0199'), '[masked 1] [email 1], [masked 2] [phone 1]');
  assert.strictEqual(m.back(m.out('email ana@example.com')), 'email ana@example.com');
});
console.log('guard: ' + n + ' tests passed');
