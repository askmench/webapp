// App 20307 on mench.com: Slack (@Slack), where a team talks: what waits for a yes is asked there, and answered there. What Mench is, in full: https://mench.com/about
//
// How Slack is asked is not here. An intent on Mench says it, #AskInSlackWhatWaits: its address, how a key is sent, what can be looked up (apps/3900164.said.js). This file stands on what that makes (`on`) and holds what a list does not say:
//
//   The app        a team makes an app of its own at Slack, from a page Mench fills in for them (newApp): what it is called, what it may do, and where Slack sends what was pressed. Nothing of theirs goes through an app of Mench's
//   A card         a message with a title, its lines, a link, and, where something is asked, a button for each answer (card). What a button carries is the question it answers, in the words of whoever asked (apps/11267321.js)
//   What comes     a press, and the words somebody wrote in the window a press opened (heard). Slack signs each with the secret of the app, over the very bytes it sent and the second it sent them (proven): anything else is refused
//   A window       has to be opened within three seconds of the press, with what Slack gave for it (view)
//   Who pressed    Slack says their email address, and by that they are found on Mench
//
// Read from Slack's own pages (docs.slack.dev), December 2026: a text in a section takes 3,000 characters, a button's 75, a window's title 24; an answer that is not so says { ok: false, error } with the status 200
'use strict';
const crypto = require('crypto');
const Sx = require('../say');
const MAY = ['chat:write', 'chat:write.public', 'channels:read', 'channels:history', 'users:read', 'users:read.email'], LATE = 300;      // what the app of a team may do; and after how many seconds a call is too old to be believed
const cut = (s, most) => { const t = String(s ?? '').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; }, plain = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = s => ({ type: 'plain_text', text: s, emoji: false }), section = s => ({ type: 'section', text: { type: 'mrkdwn', text: s } });

/** The page at Slack where a team makes its app, everything filled in. `name`: what it is called; `to`: where Slack sends what was pressed @param {string} name @param {string} to */
const newApp = (name, to) => 'https://api.slack.com/apps?new_app=1&manifest_json=' + encodeURIComponent(JSON.stringify({ display_information: { name: cut(name, 35) }, features: { bot_user: { display_name: cut(name, 80), always_online: true } }, oauth_config: { scopes: { bot: MAY } },
  settings: { interactivity: { is_enabled: true, request_url: to }, org_deploy_enabled: false, socket_mode_enabled: false, token_rotation_enabled: false } }));

/** Is this from Slack? @param {string} secret @param {Record<string, any>} headers @param {string} raw the body, byte for byte @param {number} [now] */
function proven(secret, headers, raw, now = Date.now()) {
  const at = String(headers['x-slack-request-timestamp'] || ''), got = Buffer.from(String(headers['x-slack-signature'] || '')); if (!secret || !/^\d{1,12}$/.test(at) || Math.abs(now / 1000 - Number(at)) > LATE) return false;
  const want = Buffer.from('v0=' + crypto.createHmac('sha256', secret).update('v0:' + at + ':' + raw).digest('hex')); return want.length === got.length && crypto.timingSafeEqual(want, got);
}

/** A message: { text, blocks }. `lines`: each a paragraph; `quote`: what somebody else wrote; `asks`: [{ key, says, main }], a button each, which carry `of`
    @param {{ title: string, lines?: string[], quote?: string, url?: string, open?: string, asks?: { key: string, says: string, main?: boolean }[], of?: string }} x */
function card({ title, lines = [], quote = '', url = '', open = '', asks = [], of = '' }) {
  const said = [quote && plain(cut(quote, 1200)).split('\n').map(l => '>' + l).join('\n'), ...lines.map(l => plain(cut(l, 1500)))].filter(Boolean), blocks = [section('*' + plain(cut(title, 200)) + '*'), ...said.map(s => section(cut(s, 2900)))].slice(0, 40);
  if (url) blocks.push({ type: 'context', elements: [{ type: 'mrkdwn', text: '<' + url + '|' + plain(cut(open || url, 200)) + '>' }] });
  if (asks.length) blocks.push({ type: 'actions', block_id: 'asked', elements: asks.map(a => ({ type: 'button', action_id: a.key, value: of, text: text(cut(a.says, 75)), ...(a.main ? { style: 'primary' } : {}) })) });
  return { text: plain(cut(title, 300)), blocks };
}
/** ...once it was answered: what stands in place of its buttons. `blocks`: the message as Slack has it @param {any[]} blocks @param {string} words */
const answered = (blocks, words) => [...(blocks || []).filter(b => b && b.type !== 'actions').slice(0, 45), { type: 'context', elements: [{ type: 'mrkdwn', text: '*' + plain(cut(words, 300)) + '*' }] }];
/** A window over Slack. `box`: words to be changed, already in it; without one it only says something, and asks for a yes. `of` comes back with it
    @param {{ title: string, says?: string, box?: { name: string, value?: string } | null, send: string, leave: string, of: string }} x */
const view = ({ title, says = '', box = null, send, leave, of }) => ({ type: 'modal', callback_id: 'said', private_metadata: of, title: text(cut(title, 24)), submit: text(cut(send, 24)), close: text(cut(leave, 24)),
  blocks: [...(says ? [section(plain(cut(says, 2900)))] : []), ...(box ? [{ type: 'input', block_id: 'words', label: text(cut(box.name, 200)), element: { type: 'plain_text_input', action_id: 'words', multiline: true, max_length: 3000, ...(box.value ? { initial_value: cut(box.value, 3000) } : {}) } }] : [])] });

/** What Slack sent: { key: which button, or 'said' for a window that was sent, of, user, words: what was written in the window, trigger: what opens one, channel, ts and blocks: the message that was pressed }, or null where it is nothing of ours @param {string} raw */
function heard(raw) {
  let p = null; try { p = JSON.parse(new URLSearchParams(raw).get('payload') || 'null'); } catch (e) { return null; } if (!p || !p.user) return null; const user = String(p.user.id || '');
  if (p.type === 'view_submission' && p.view) { const v = p.view, w = (((v.state || {}).values || {}).words || {}).words; return { key: 'said', of: String(v.private_metadata || ''), user, words: w ? String(w.value || '') : '', trigger: '', channel: '', ts: '', blocks: [] }; }
  const a = p.type === 'block_actions' && (p.actions || [])[0]; if (!a) return null;
  return { key: String(a.action_id || ''), of: String(a.value || ''), user, words: '', trigger: String(p.trigger_id || ''), channel: String((p.channel || {}).id || ''), ts: String((p.message || {}).ts || ''), blocks: (p.message || {}).blocks || [] };
}

/** What Slack's description makes, with the secret its calls are signed with asked for beside the key @param {any} a the adapter it made (apps/3900164.said.js) */
function on(a) {
  const own = Object.defineProperties({}, Object.getOwnPropertyDescriptors(a));
  return Object.defineProperties(own, {
    born: { value: 'Slack', enumerable: true },
    asks: { enumerable: true, get: () => [...a.asks, { key: 'pmsapisecret', born: 'PMSAPISecret', secret: true, most: 200, name: Sx('SaySigningSecret', "Signing secret"), about: Sx('SayUnderBasicInformationInAppCredentialsPressSh71mv', "Under Basic Information, in {App} {Credentials}: press Show") }] },
    looksRight: { enumerable: true, value: c => a.looksRight(c) || (/^[0-9a-f]{24,64}$/i.test(String(c.pmsapisecret || '').trim()) ? '' : Sx('SayThatDoesNotLookLikeASigningSecretItIs32Lette6wtd', "That does not look like a signing secret: it is 32 letters and digits, under Basic Information")) },
    open: { enumerable: true, value: at => {
      const c = a.open(at), secret = String((at.creds || {}).pmsapisecret || '').trim();
      return { ...c, believes: (headers, raw, now) => proven(secret, headers, raw, now), say: (channel, x) => c.send('/chat.postMessage', { channel: /^[CGD][A-Z0-9]{7,}$/.test(channel) ? channel : '#' + channel, ...card(x), unfurl_links: false, unfurl_media: false }),
        settle: (channel, ts, blocks, words) => c.send('/chat.update', { channel, ts, text: cut(plain(words), 300), blocks: answered(blocks, words) }), window: (trigger, x) => c.send('/views.open', { trigger_id: trigger, view: view(x) }), whisper: (channel, user, words) => c.send('/chat.postEphemeral', { channel, user, text: cut(plain(words), 3000) }),
        mailOf: async user => { const r = await c.get('/users.info?user={{user}}', { user }); return String((((r || {}).user || {}).profile || {}).email || ''); },
        channels: async () => { const r = await c.get('/conversations.list?exclude_archived=true&types=public_channel&limit=200'); return ((r && r.channels) || []).map(x => String(x.name || '')).filter(Boolean); } };
    } }
  });
}
module.exports = { born: 'Slack', kinds: [{ born: 'PMSAccount' }], before: [], on, newApp, proven, card, answered, view, heard, MAY };
