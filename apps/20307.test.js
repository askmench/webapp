// Tests for apps/20307.js, how Slack is spoken to. Run: node apps/20307.test.js. What Mench is, in full: https://mench.com/about
// How Slack is asked is said by an intent on Mench: SAYS holds it, as it was on the day this was written. Slack is stood in for by a function that answers as its own pages say it does
'use strict';
const assert = require('assert'), crypto = require('crypto');
const Slack = require('./20307'), Said = require('./3900164.said'), { PmsError } = require('./43017');
let passed = 0; const test = async (name, run) => { try { await run(); passed++; } catch (e) { process.exitCode = 1; console.log('FAILED: ' + name + '\n  ' + String(e.message).slice(0, 1200)); } };
const SAYS = `Ask a team in Slack

@ConnectorSpeaksTo @Slack
@ConnectorSaidAt https://docs.slack.dev/apis/web-api/
@ConnectorAddress https://slack.com/api
@ConnectorKey Authorization: Bearer {{@PMSAPIKey}}
@ConnectorKeyBegins @PMSAPIKey xoxb-
@ConnectorQuestion @PMSAPIKey Bot token: under OAuth & Permissions, once the app is installed. It begins with xoxb-
@ConnectorAMinute 50
@ConnectorTry /auth.test
@ConnectorRowID team_id
@ConnectorRowName team
@ConnectorLookUp /conversations.list?exclude_archived=true&types=public_channel&limit=200 The channels of the team, with what each is for
@ConnectorStep Press Create`;
const said = Said.read(SAYS, n => ({ id: n.length, born: n.toLowerCase() })), calls = []; let next = null;
const slack = Slack.on(Said.adapter(said, { born: 'slack', name: 'Slack' }, { call: async (url, init = {}) => { calls.push({ url, ...init }); return next || { status: 200, data: { ok: true, team_id: 'T1', team: 'Superhost' }, headers: {} }; } })), SECRET = '8f742231b10e8888abcd99yyyzzz85a5';
const creds = { pmsapikey: 'xoxb-1', pmsapisecret: 'a'.repeat(32) }, at = () => slack.open({ lane: 'x', token: 'xoxb-1', creds });

(async () => {
  await test('its description can work, and the secret its calls are signed with is asked for beside the key', () => {
    assert.deepStrictEqual(said.wrong, []); assert.deepStrictEqual([slack.born, slack.asks.map(a => a.key), slack.hosts], ['Slack', ['pmsapikey', 'pmsapisecret'], ['slack.com']]); assert.strictEqual(slack.looksRight(creds), ''); for (const [c, re] of [[{ ...creds, pmsapisecret: 'short' }, /signing secret/], [{ ...creds, pmsapikey: 'sk-1' }, /begins with xoxb-/]]) assert.match(slack.looksRight(c), re);
  });
  await test('the page where a team makes its app has everything filled in: what it may do, and where a press is sent', () => {
    const u = new URL(Slack.newApp('Genie AI', 'https://test.com/api/slack')), m = JSON.parse(u.searchParams.get('manifest_json')); assert.deepStrictEqual([u.origin, u.searchParams.get('new_app'), m.display_information.name, m.settings.interactivity, m.oauth_config.scopes.bot], ['https://api.slack.com', '1', 'Genie AI', { is_enabled: true, request_url: 'https://test.com/api/slack' }, Slack.MAY]);
  });
  await test('a call is believed when it is signed as Slack signs, and no older than five minutes', () => {      // (the numbers of Slack's own example, docs.slack.dev, Verifying requests from Slack)
    const raw = 'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c', t = 1531420618, h = { 'x-slack-request-timestamp': String(t), 'x-slack-signature': 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503' };
    assert.strictEqual(Slack.proven(SECRET, h, raw, t * 1000), true); for (const [s, hh, r, now] of [[SECRET, h, raw + ' ', t], [SECRET, h, raw, t + 301], ['', h, raw, t], ['other', h, raw, t], [SECRET, { ...h, 'x-slack-signature': 'v0=' }, raw, t], [SECRET, {}, raw, t]]) assert.strictEqual(Slack.proven(s, hh, r, now * 1000), false);
  });
  await test('a card says what it is given as words, whatever they hold, and carries the question on each button', () => {
    const { text, blocks } = Slack.card({ title: 'A <b> & c', quote: 'one\ntwo', lines: ['<!channel>'], url: 'https://test.com/x', open: 'Open', asks: [{ key: 'yes', says: 'Yes', main: true }, { key: 'no', says: 'No' }], of: '7 draft A1 R1' }); assert.strictEqual(text, 'A &lt;b&gt; &amp; c'); assert.deepStrictEqual(blocks.slice(0, 3).map(b => b.text.text), ['*A &lt;b&gt; &amp; c*', '>one\n>two', '&lt;!channel&gt;']); assert.deepStrictEqual(blocks[4].elements.map(b => [b.action_id, b.value, b.style]), [['yes', '7 draft A1 R1', 'primary'], ['no', '7 draft A1 R1', undefined]]);
    const done = Slack.answered(blocks, 'Ana sent it'); assert.ok(!done.some(b => b.type === 'actions')); assert.strictEqual(done[done.length - 1].elements[0].text, '*Ana sent it*'); assert.ok(Slack.card({ title: 'x', lines: ['y'.repeat(9000)] }).blocks[1].text.text.length <= 2900);
  });
  await test('a press and a window that was sent are read, and anything else is nothing', () => {
    const raw = o => 'payload=' + encodeURIComponent(JSON.stringify(o)), press = Slack.heard(raw({ type: 'block_actions', user: { id: 'U1' }, trigger_id: 't', channel: { id: 'C1' }, message: { ts: '1.2', blocks: [1] }, actions: [{ action_id: 'no', value: 'a b' }] })); assert.deepStrictEqual(press, { key: 'no', of: 'a b', user: 'U1', words: '', trigger: 't', channel: 'C1', ts: '1.2', blocks: [1] });
    const v = Slack.view({ title: 'What to send', box: { name: 'Your message', value: 'Hi' }, send: 'Send', leave: 'Cancel', of: 'a b' }); assert.deepStrictEqual([v.private_metadata, v.blocks[0].element.initial_value, v.submit.text], ['a b', 'Hi', 'Send']); assert.deepStrictEqual(Slack.heard(raw({ type: 'view_submission', user: { id: 'U1' }, view: { private_metadata: 'a b', state: { values: { words: { words: { value: 'Hello' } } } } } })).words, 'Hello'); for (const x of ['', 'payload=', 'payload={', raw({ type: 'shortcut', user: { id: 'U1' } })]) assert.strictEqual(Slack.heard(x), null);
  });
  await test('it is asked with the key of the team, and an answer that says it is not so is a refusal, whatever its status', async () => {
    const c = at(); await c.say('guest-team', { title: 'Hi' }); await c.say('C0123ABCDEF', { title: 'Hi' }); assert.deepStrictEqual(calls.map(x => [x.url, x.method, x.headers.authorization, x.body.channel]), [['https://slack.com/api/chat.postMessage', 'POST', 'Bearer xoxb-1', '#guest-team'], ['https://slack.com/api/chat.postMessage', 'POST', 'Bearer xoxb-1', 'C0123ABCDEF']]); calls.length = 0;
    next = { status: 200, data: { ok: true, user: { profile: { email: 'ana@test.com' } } }, headers: {} }; assert.strictEqual(await c.mailOf('U1'), 'ana@test.com'); assert.match(calls[0].url, /users\.info\?user=U1$/); next = { status: 200, data: { ok: false, error: 'channel_not_found' }, headers: {} }; await assert.rejects(() => c.say('nowhere', { title: 'Hi' }), e => e instanceof PmsError && e.status === 400 && e.said === 'channel_not_found'); next = { status: 200, data: { ok: false, error: 'invalid_auth' }, headers: {} }; await assert.rejects(() => slack.account(c), e => e instanceof PmsError && /did not accept this key/.test(e.message));
    const raw = 'payload=%7B%7D', t = Math.floor(Date.now() / 1000), sig = 'v0=' + crypto.createHmac('sha256', creds.pmsapisecret).update('v0:' + t + ':' + raw).digest('hex'); assert.strictEqual(c.believes({ 'x-slack-request-timestamp': String(t), 'x-slack-signature': sig }, raw), true);
  });
  if (!process.exitCode) console.log('slack: ' + passed + ' tests passed');
})();
