// Tests for apps/7994493.js. Run: node apps/7994493.test.js. What Mench is, in full: https://mench.com/about
// How Lob is asked is said by an intent on Mench: SAYS holds it, as it was on the day this was written. Lob is stood in for by a function that answers as its own description says it does
'use strict';
const assert = require('assert');
const program = require('./7994493'), Said = require('./3900164.said'), { PmsError } = require('./43017');
const early = require('../skills').declared.has('sendaletteronceapproved');
require('../skills').put('SendALetterOnceApproved', 'One letter.\n\nname: who it goes to');
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.log('FAILED: ' + name + '\n  ' + String(e.message).slice(0, 1200)); } };
const SAYS = `Mail a letter on paper, once its member says yes

@ConnectorSpeaksTo @Lob
@ConnectorSaidAt https://docs.lob.com/
@ConnectorAddress https://api.lob.com/v1
@ConnectorKey Authorization: Basic {{@PMSAPIKey}}:
@ConnectorAMinute 60
@ConnectorTry /letters?limit=1
@ConnectorLookUp /letters?limit={{many?}} The letters that were sent, the latest first. many: how many, 100 at the most
@ConnectorStep Copy the secret key`;
const said = Said.read(SAYS, n => ({ id: n.length, born: n.toLowerCase() })), calls = []; let next = null;
const lob = program.on(Said.adapter(said, { born: 'lob', name: 'Lob' }, { call: async (url, init = {}) => { calls.push({ url, ...init }); return next || { status: 200, data: { id: 'ltr_1', expected_delivery_date: '2027-01-08' }, headers: {} }; } }));
const at = key => lob.open({ lane: 'x', token: key, creds: { pmsapikey: key } }), act = lob.acts.find(a => a.key === 'send_letter'), refused = (g, re, key = 'live_abc') => assert.rejects(() => act.plan(at(key), g), e => e instanceof PmsError && e.kind === 'asked' && re.test(e.message));
const TO = { name: 'To the owner', street: '12 Elm Street', city: 'Los Angeles', state: 'CA', zip: '90046' }, FROM = { from_name: 'Superhost', from_street: '9 Main Street', from_city: 'Los Angeles', from_state: 'CA', from_zip: '90001' };

(async () => {
  await test('its skill is named as the file is read, before Mench is asked what Lob is, so that it is among those the server reads as it starts', () => { assert.ok(early); });
  await test('what its description says is one look-up and one key; the letter stands beside it, and asks to read and write', async () => {
    assert.deepStrictEqual(said.wrong, []); assert.deepStrictEqual([program.born, lob.born, lob.keyless, lob.hosts], ['Lob', 'Lob', false, ['api.lob.com']]); assert.deepStrictEqual([lob.sends, lob.acts.map(a => [a.key, !!a.changes, a.kind])], [{ PMSAccount: true }, [['look_up_letters', false, 'PMSAccount'], ['send_letter', true, 'PMSAccount']]]);
  });
  await test('nothing is sent as it is proposed: its member reads both addresses and every word, and whether the key prints for real', async () => {
    const p = await act.plan(at('live_abc'), { ...TO, ...FROM, words: 'Hello,\n\nyour home\nis lovely.' }); assert.strictEqual(calls.length, 0);
    assert.deepStrictEqual(p.shows, [{ path: 'To the owner, 12 Elm Street, Los Angeles, CA 90046', what: 'change', lines: [' From: Superhost, 9 Main Street, Los Angeles, CA 90001', ' ', ' Hello,', ' ', ' your home', ' is lovely.'] }]); assert.ok(/charges your account/.test(p.says), p.says);
    assert.ok(/nothing is printed or mailed/.test((await act.plan(at('test_abc'), { ...TO, ...FROM, words: 'x' })).says));
  });
  await test('once approved it is one request, in Lob\'s own words, and what it said of the day is told', async () => {
    const p = await act.plan(at('live_abc'), { ...TO, ...FROM, words: 'Dear <owner> & all' }), done = await act.run(at('live_abc'), p.with), [c] = calls.splice(0); assert.deepStrictEqual([c.method, c.url, c.headers.authorization || c.headers.Authorization], ['POST', 'https://api.lob.com/v1/letters', 'Basic ' + Buffer.from('live_abc:').toString('base64')]);
    assert.deepStrictEqual({ ...c.body, file: undefined }, { description: 'To the owner, 12 Elm Street', to: { name: 'To the owner', address_line1: '12 Elm Street', address_city: 'Los Angeles', address_state: 'CA', address_zip: '90046', address_country: 'US' }, from: { name: 'Superhost', address_line1: '9 Main Street', address_city: 'Los Angeles', address_state: 'CA', address_zip: '90001', address_country: 'US' }, file: undefined, color: false, use_type: 'marketing', address_placement: 'top_first_page' });
    assert.ok(c.body.file.includes('<p>Dear &lt;owner&gt; &amp; all</p>') && c.body.file.length < 10000, 'the words are words, whatever they hold'); assert.ok(/2027-01-08/.test(done.said)); assert.ok(/nothing is mailed/.test((await act.run(at('test_abc'), p.with)).said)); calls.length = 0;
  });
  await test('an address that cannot be mailed to is asked for again, and so is a letter with no words or too many', async () => {
    await refused({ ...TO, zip: '9004', ...FROM, words: 'x' }, /whom the letter goes to/); await refused({ ...TO, state: 'California', ...FROM, words: 'x' }, /whom/); await refused({ ...TO, words: 'x' }, /who the letter is from/); await refused({ ...TO, ...FROM, words: ' ' }, /what to write/); await refused({ ...TO, ...FROM, words: 'x'.repeat(3001) }, /3000/);
    await refused({ name: 'Bo', street: '5 Oak Street', city: 'Vancouver', state: 'BC', zip: 'V5Y 3J9', country: 'CA', ...FROM, from_country: 'CA', from_state: 'BC', from_zip: 'V5Y 3J9', words: 'x' }, /address there/); const far = await act.plan(at('live_abc'), { name: 'Bo', street: '5 Oak Street', city: 'Vancouver', state: 'BC', zip: 'V5Y 3J9', country: 'ca', ...FROM, words: 'x', use: 'operational' }); assert.deepStrictEqual([far.with.to.address_country, far.with.use, far.shows[0].path], ['CA', 'operational', 'Bo, 5 Oak Street, Vancouver, BC V5Y 3J9, CA']);
  });
  await test('what Lob refuses is said in its words, and what got no answer is not sent a second time', async () => {
    const p = await act.plan(at('live_abc'), { ...TO, ...FROM, words: 'x' }); next = { status: 422, data: { error: { message: 'to is undeliverable', status_code: 422 } }, headers: {} }; await assert.rejects(() => act.run(at('live_abc'), p.with), e => e instanceof PmsError && /undeliverable/.test(e.said)); calls.length = 0;
    next = { status: 0, data: null }; await assert.rejects(() => act.run(at('live_abc'), p.with), e => e instanceof PmsError && e.kind === 'network'); assert.strictEqual(calls.length, 1); next = null;
  });
  console.log(process.exitCode ? 'Lob: some tests failed' : 'Lob: ' + passed + ' tests passed');
})();
