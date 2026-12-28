// Tests for apps/7964246.js: Claude Code, which writes a connector down. Run: node apps/7964246.test.js
// Its maker is stood in for by a function that answers as platform.claude.com says it does.
'use strict';
const assert = require('assert'), test = require('node:test');
const adapter = require('./7964246'), URL$ = 'https://api.anthropic.com/v1/claude_code/routines/trig_01ABC/fire', TOKEN = 'sk-ant-oat01-abcdefghijklmnop', creds = { url: URL$, token: TOKEN };
require('../skills').stub();      // once the file has said which skill it reads
const world = (status = 0) => { const asked = []; return { asked, of: adapter({ call: async (url, how) => { asked.push([url, how]); if (status) return { status, data: { type: 'error', error: { message: 'no to ' + TOKEN } } }; const long = how.body.text.length > 65536; return long ? { status: 400, data: { error: { message: 'text: at most 65536 characters' } } } : { status: 200, data: { type: 'routine_fire', claude_code_session_id: 'session_1', claude_code_session_url: 'https://claude.ai/code/session_1' } }; } }) }; };

test('only the address of a task at its maker is asked, and only with the token of a task', () => {
  const { of } = world(); assert.strictEqual(of.looksRight(creds), ''); assert.strictEqual(of.looksRight({ ...creds, url: URL$.replace('/fire', '') }), '');
  for (const url of ['https://evil.com/v1/claude_code/routines/trig_1/fire', 'http://api.anthropic.com/v1/claude_code/routines/trig_1/fire', 'https://api.anthropic.com.evil.com/v1/claude_code/routines/trig_1/fire', 'https://api.anthropic.com/v1/messages', '', URL$ + '?x=1']) assert.ok(of.looksRight({ ...creds, url }), url);
  for (const token of ['', 'hello', 'sk-ant-', 'sk-ant-with a space in it, and long']) assert.ok(of.looksRight({ ...creds, token }), token);
});
test('a token is tried without a run being started', async () => {
  const w = world(), client = w.of.open({ creds }), a = await w.of.account(client); assert.strictEqual(a.id, 'trig_01ABC'); assert.strictEqual(w.asked.length, 1); assert.ok(w.asked[0][1].body.text.length > 65536, 'longer than its maker takes');
  assert.deepStrictEqual([w.asked[0][0], w.asked[0][1].method, w.asked[0][1].headers.authorization, w.asked[0][1].headers['anthropic-beta']], [URL$, 'POST', 'Bearer ' + TOKEN, 'experimental-cc-routine-2026-04-01']);
});
test('a run is started once, with what it is about, and can be watched', async () => { const w = world(), run = await w.of.open({ creds }).fire('Write it'); assert.deepStrictEqual([run, w.asked.length, w.asked[0][1].body], [{ watch: 'https://claude.ai/code/session_1' }, 1, { text: 'Write it' }]); });
test('what goes wrong says what repairs it, and never the token', async () => {
  for (const [status, kind] of [[401, 'pair'], [403, 'pair'], [404, 'pair'], [429, 'busy'], [500, 'error'], [503, 'error']]) { const w = world(status); await assert.rejects(w.of.open({ creds }).fire('x'), e => { assert.strictEqual(e.kind, kind, String(status)); assert.ok(!JSON.stringify([e.message, e.said]).includes(TOKEN)); return true; }); assert.strictEqual(w.asked.length, 1, 'and it is not asked a second time'); }
});
test('the window says each step, and holds the words that are pasted beside the step that asks for them', () => { const { of } = world(); assert.ok(of.steps.length > 2); assert.ok(/claude\.ai\/code\/routines/.test(of.steps[of.paste.at])); assert.ok(of.paste.words); assert.strictEqual(of.kinds.length, 1, 'nothing but the account itself is brought in'); });
