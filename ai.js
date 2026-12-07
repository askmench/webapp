// AI apps: a member's own connection to an AI, and the answers it gives on the ledger.
//
// The AI apps are the users the ledger lists under @AIApps. A member follows one like any user. A member who also gives
// it an API key of their own has a connected follow: the Follow link carries the key as its value, sealed with that
// member's key, so the ledger holds it and nobody reads it. With no value the link is a plain follow again.
//
//   Follow   user_in = the AI app, user_out = the member, value = sealed { k: the key, m: the model chosen }
//
// When a member publishes a post that references an AI app they are connected to (or one exact model of it, by the user
// that stands for that model), the server asks that AI with the member's key. The AI is shown the post as it reads, the
// photos and videos it holds, and the users and posts on Mench that bear on it, and is told the Mench protocol: what a
// post is, how a post refers to users and posts, and which kinds of link it may write. It answers in that protocol, and
// its answer is published as posts written by the user that stands for the exact model:
//
//   a lead post     the answer in a line and a few sentences: a public reply to the post that asked, which leads on to
//   idea posts      one post per idea, each about a single thing, referring to the users and posts it draws on
//
// So every AI's answer to the same post has the same shape, and the answers can be read, walked and compared side by side.
// The answer keeps the post's own limits: each of its posts carries the same restrictions as the post that asked, and
// names the member who asked with an "Admin User" link, so they can read what was answered for them. The key is used
// for nothing else, is never sent to a browser, and is never logged.
'use strict';

const ASKED = 'asked, with their own key';                  // what the line that names the asker says, on every post of an answer
const AI_APPS = 3467924, ALL = 3467947, EVERY = 'allmodels', FOLLOW = 3453406, MENTION_KIND = 'mentions', INCLUDE = 4230, USER = 12274, VOID = 44395, N = Number;
// the kinds of link an AI may write in its answer, by their ids on the ledger: Mention, Repost (leads to), Public Reply,
// Community Notes. Restrictions, automations and reports are for members to write, not for an answer.
const AI_LINKS = [31835, 4228, 31834, 42337];
const GRANT = 3453361, REPLY = 31834, NEXT = 4228;        // "Admin User": names who may open a limited post; the public reply; leads to
const MOST_IDEAS = 7, MOST_REFS = 8, MOST_PICTURES = 2, MB = 1024 * 1024;
const base = (env, or) => String(process.env[env] || or).replace(/\/+$/, '');       // the address of each service; a test points these at a stand-in
const pick = (ids, order) => { for (const re of order) { const hit = ids.find(id => re.test(id)); if (hit) return hit; } return ids[0] || ''; };

async function call(url, { method = 'GET', headers = {}, body, ms = 15000 } = {}) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(url, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined, signal: stop.signal });
    let data = null; try { data = await res.json(); } catch (e) { /* not JSON: the status says enough */ }
    return { status: res.status, data };
  } catch (e) { return { status: 0, data: null }; } finally { clearTimeout(timer); }
}
// Whether a key's list of models offers one: by its name, or as a dated or numbered release of it ("claude-opus-5-5-20261001",
// "gemini-4-carbon-001", "-latest"), which the service takes by the plain name too. A longer name is another model:
// "claude-opus-5" is not offered by "claude-opus-5-5".
const has = (offered, model) => offered.some(id => id === model || (id.startsWith(model + '-') && /^(\d{8}|\d{4}-\d{2}-\d{2}|\d{3}|latest)$/.test(id.slice(model.length + 1))));
// the tokens an answer took, as the service counted them: null when it did not say
const used = (input, output) => { const i = Math.round(N(input)), o = Math.round(N(output)); return i >= 0 && o >= 0 && Number.isFinite(i + o) && (i || o) ? { input: i, output: o } : null; };
// what went wrong, in words a member can act on; nothing the service said is repeated, since it may quote the key
const why = (status, who) => status === 401 || status === 403 ? who + ' did not accept that key. Check that it is copied whole and still active'
  : status === 429 ? who + ' says this key is over its limit or has no credit'
  : status === 404 ? who + ' does not offer that model to this key'
  : status === 413 ? who + ' found the post and its files too large to read at once'
  : status === 0 ? who + ' could not be reached, or took too long to answer. Try again in a moment' : who + ' answered with an error (' + status + '). Try again in a moment';

// What is shown to an AI, in one neutral form that each service below writes in its own way:
//   { text }                     words
//   { image, type, b64 }         a photo, its bytes
//   { image, url }               a photo the service fetches itself, by its public address
//   { video, type, b64 }         a video, its bytes (only a service that watches video is given one)
//   { video, type, uri }         a video already uploaded to the service
const b64url = p => 'data:' + p.type + ';base64,' + p.b64;
// Pictures an AI makes for its answer. A service that draws offers its own picture models in its list of models; the
// best of those the key can use is found once in ten minutes (by a fingerprint of the key, never the key itself) and
// asked with the words the answer gave for the picture. What comes back is bytes: the server keeps them as a file of
// its own, written on the ledger by the version that answered. { bytes } or { error }.
const drawMemo = new Map(), ring = key => require('crypto').createHash('sha256').update(String(key)).digest('hex').slice(0, 24);
async function drawModel(who, key, list, order) {
  const k = who + ':' + ring(key), had = drawMemo.get(k);
  if (had && Date.now() - had.at < 600000) return had.model;
  const ids = await list(), model = ids ? (order.map(re => ids.find(id => re.test(id))).find(Boolean) || '') : '';
  if (drawMemo.size > 2000) drawMemo.clear();
  if (ids) drawMemo.set(k, { at: Date.now(), model });
  return model;
}
const bytesOf = async got => {                               // a picture handed back as base64, or (from an older model) by an address of the service's own
  if (got && got.b64) return Buffer.from(got.b64, 'base64');
  if (got && /^https:\/\//.test(got.url || '')) { try { const r = await fetch(got.url, { signal: AbortSignal.timeout(60000) }); if (r.ok && Number(r.headers.get('content-length') || 0) <= 25 * MB) { const b = Buffer.from(await r.arrayBuffer()); return b.length <= 25 * MB ? b : null; } } catch (e) { /* not fetched */ } }
  return null;
};

const openaiLike = (who, env, url, keep, order, tokens, draws) => ({
  who, video: false, inline: 15 * MB, total: 24 * MB, url: true, formats: null, draws: !!draws,
  async draw(key, prompt) {
    if (!draws) return { error: who + ' does not make pictures here' };
    const list = async () => { const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } }); return r.status === 200 && r.data && Array.isArray(r.data.data) ? r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)) : null; };
    const model = await drawModel(who, key, list, draws);
    if (!model) return { error: 'Your ' + who + ' key offers no model that makes pictures' };
    const body = { model, prompt: String(prompt).slice(0, 3000), n: 1, ...(/^dall-e|^grok/.test(model) ? { response_format: 'b64_json' } : {}) };
    const r = await call(base(env, url) + '/images/generations', { method: 'POST', ms: 240000, headers: { authorization: 'Bearer ' + key }, body });
    const one = r.status === 200 && r.data && Array.isArray(r.data.data) ? r.data.data[0] : null, bytes = await bytesOf(one && { b64: one.b64_json, url: one.url });
    return bytes ? { bytes, model } : { error: why(r.status === 200 ? 500 : r.status, who) };
  },
  async models(key) {
    const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } });
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return { error: why(r.status || 500, who) };
    const ids = r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)).filter(keep);
    return { models: ids, first: pick(ids, order) };
  },
  async ask(key, model, system, parts) {
    const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: p.b64 ? b64url(p) : p.url } });
    const body = { model, messages: [{ role: 'system', content: system }, { role: 'user', content }], [tokens]: 6000, response_format: { type: 'json_object' } };      // room for a model that thinks before it writes: its thinking is counted against the same number
    let r = await call(base(env, url) + '/chat/completions', { method: 'POST', ms: 180000, headers: { authorization: 'Bearer ' + key }, body });
    if (r.status === 400) { delete body.response_format; r = await call(base(env, url) + '/chat/completions', { method: 'POST', ms: 180000, headers: { authorization: 'Bearer ' + key }, body }); }      // a model without a JSON mode: asked again, in words alone
    const text = r.status === 200 && r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message ? String(r.data.choices[0].message.content || '') : '';
    const u = (r.data && r.data.usage) || {};               // prompt_tokens and completion_tokens (the reasoning is counted in the second)
    return text.trim() ? { text, used: used(u.prompt_tokens ?? u.input_tokens, u.completion_tokens ?? u.output_tokens) } : { error: why(r.status === 200 ? 500 : r.status, who) };
  }
});

// Each AI app the code can speak to, by its id on the ledger. An app listed under @AIApps that is not here can be
// followed but not connected yet. `inline`: the largest photo sent as bytes; `total`: all the bytes of one question;
// `url`: whether it fetches a photo by its address; `formats`: the photo types it reads, when it does not read them all.
const SERVICES = {
  3467909: {                                                 // @Claude
    who: 'Anthropic', where: 'console.anthropic.com, under API keys', starts: 'sk-ant-', video: false, inline: 3.7 * MB, total: 22 * MB, url: true, formats: null,
    async models(key) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return { error: why(r.status || 500, 'Anthropic') };
      const ids = r.data.data.map(m => String(m.id));
      return { models: ids, first: pick(ids, [/sonnet/, /opus/, /haiku/]) };
    },
    async ask(key, model, system, parts) {
      const content = parts.map(p => p.text !== undefined ? { type: 'text', text: p.text } : { type: 'image', source: p.b64 ? { type: 'base64', media_type: p.type, data: p.b64 } : { type: 'url', url: p.url } });
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages', { method: 'POST', ms: 180000, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: { model, max_tokens: 6000, system, messages: [{ role: 'user', content }] } });
      const text = r.status === 200 && r.data && Array.isArray(r.data.content) ? r.data.content.filter(c => c.type === 'text').map(c => c.text).join('') : '';
      const u = (r.data && r.data.usage) || {};             // input_tokens leaves out what was written to or read from the cache: all three are input
      return text.trim() ? { text, used: used(N(u.input_tokens || 0) + N(u.cache_creation_input_tokens || 0) + N(u.cache_read_input_tokens || 0), u.output_tokens) } : { error: why(r.status === 200 ? 500 : r.status, 'Anthropic') };
    }
  },
  42858: { ...openaiLike('OpenAI', 'AI_BASE_CHATGPT', 'https://api.openai.com/v1', id => /^(gpt-|o\d|chatgpt-)/.test(id) && !/(audio|realtime|image|tts|transcribe|embedding|moderation|search|instruct|codex)/.test(id), [/^gpt-5(?!.*(mini|nano))/, /^gpt-4o$/, /^gpt-/], 'max_completion_tokens', [/^gpt-image.*flare/, /^gpt-image-(?!.*mini)/, /^gpt-image/, /^dall-e-3/]),
    where: 'platform.openai.com, under API keys', starts: 'sk-' },      // @ChatGPT
  3423948: { ...openaiLike('xAI', 'AI_BASE_GROK', 'https://api.x.ai/v1', id => /^grok/.test(id) && !/(image|imagine|vision)/.test(id), [/^grok-(?!.*(mini|fast))/, /^grok/], 'max_tokens', [/^grok-imagine-image(?!.*video)/, /^grok-.*image/]),
    where: 'console.x.ai, under API keys', starts: 'xai-', formats: ['image/jpeg', 'image/png'] },      // @Grok: JPEG and PNG only
  3455007: {                                                 // @GeminiAI: the one that watches video
    who: 'Google', where: 'aistudio.google.com, under Get API key', starts: 'AIza', video: true, inline: 15 * MB, total: 15 * MB, url: false, formats: null,
    async models(key) {
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return { error: why(r.status === 400 ? 401 : r.status || 500, 'Google') };
      const ids = r.data.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')).filter(id => /^gemini/.test(id) && !/(embedding|tts|image|live|audio)/.test(id));
      return { models: ids, first: pick(ids, [/pro(?!.*(preview|exp))/, /flash(?!.*(lite|preview|exp))/, /^gemini/]) };
    },
    draws: true,
    async draw(key, prompt) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta');
      const list = async () => { const r = await call(root + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } }); return r.status === 200 && r.data && Array.isArray(r.data.models) ? r.data.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')) : null; };
      const model = await drawModel('Google', key, list, [/flash-image(?!.*lite)/, /-image(?!.*lite)/, /image/]);
      if (!model) return { error: 'Your Google key offers no model that makes pictures' };
      const r = await call(root + '/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', ms: 240000, headers: { 'x-goog-api-key': key },
        body: { contents: [{ role: 'user', parts: [{ text: String(prompt).slice(0, 3000) }] }], generationConfig: { responseModalities: ['IMAGE'] } } });
      const parts = r.status === 200 && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
      const pic = parts.find(p => !p.thought && (p.inlineData || p.inline_data)), d = pic && (pic.inlineData || pic.inline_data), bytes = d && d.data ? Buffer.from(d.data, 'base64') : null;
      return bytes ? { bytes, model } : { error: why(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google') };
    },
    // a video too large to send in the question is uploaded to Google's own file store first, then named in the question
    async upload(key, bytes, type, name) {
      const root = base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta'), up = /\/v1beta$/.test(root) ? root.replace(/\/v1beta$/, '/upload/v1beta') : root + '/upload/v1beta';
      try {
        const start = await fetch(up + '/files', { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(bytes.length), 'X-Goog-Upload-Header-Content-Type': type, 'content-type': 'application/json' }, body: JSON.stringify({ file: { display_name: name } }) });
        const to = start.headers.get('x-goog-upload-url');
        if (!start.ok || !to) return null;
        const sent = await fetch(to, { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Length': String(bytes.length), 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: bytes });
        let file = sent.ok ? (await sent.json()).file : null;
        for (let i = 0; file && file.state && file.state !== 'ACTIVE' && i < 60; i++) {      // a video is read by Google before it can be asked about: up to two minutes
          if (file.state === 'FAILED') return null;
          await new Promise(r => setTimeout(r, 2000));
          const r = await call(root + '/' + file.name, { headers: { 'x-goog-api-key': key } }); file = r.status === 200 ? r.data : null;
        }
        return file && file.uri && (!file.state || file.state === 'ACTIVE') ? file.uri : null;
      } catch (e) { return null; }
    },
    async ask(key, model, system, parts) {
      const content = parts.map(p => p.text !== undefined ? { text: p.text } : p.uri ? { fileData: { mimeType: p.type, fileUri: p.uri } } : { inlineData: { mimeType: p.type, data: p.b64 } });
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', ms: 240000, headers: { 'x-goog-api-key': key },
        body: { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: content }], generationConfig: { maxOutputTokens: 8000, responseMimeType: 'application/json' } } });
      const got = r.status === 200 && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
      const text = got.filter(p => !p.thought).map(p => p.text || '').join('');
      const u = (r.data && r.data.usageMetadata) || {};     // the thinking is billed as output
      return text.trim() ? { text, used: used(u.promptTokenCount, N(u.candidatesTokenCount || 0) + N(u.thoughtsTokenCount || 0)) } : { error: why(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google') };
    }
  }
};

// The answer an AI was asked for, read from what it wrote: { title, summary, ideas: [{ title, text }] }. An answer that
// is not that shape is taken as it is: its first line the title, the rest the summary, with no ideas of its own.
function planOf(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim(), line = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
  const body = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most);
  let j = null;
  const bare = words.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = bare.indexOf('{'), b = bare.lastIndexOf('}');
  if (a >= 0 && b > a) { try { j = JSON.parse(bare.slice(a, b + 1)); } catch (e) { j = null; } }
  if (j && typeof j === 'object' && (j.title || j.summary)) {
    const ideas = (Array.isArray(j.ideas) ? j.ideas : []).map(x => ({ title: line(x && x.title, 140), text: body(x && x.text, 2500) })).filter(x => x.title || x.text).slice(0, MOST_IDEAS);
    const code = /^[a-z]{2}$/.test(String(j.language || '').trim().toLowerCase()) ? String(j.language).trim().toLowerCase() : '';      // the language the AI says it wrote in
    // the pictures it asks to be made: words to make each from, a caption, and which idea it belongs to (none: the lead)
    const pictures = (Array.isArray(j.pictures) ? j.pictures : []).map(x => ({ prompt: body(x && x.prompt, 2000), caption: line(x && x.caption, 200), idea: Number.isInteger(x && x.idea) ? x.idea : -1 })).filter(x => x.prompt).slice(0, MOST_PICTURES);
    return { title: line(j.title, 140) || line(j.summary, 140), summary: body(j.summary, 1500), ideas, shaped: true, language: code, pictures };
  }
  const [first, ...rest] = words.split('\n');
  return { title: line(first, 140), summary: body(rest.join('\n'), 6000), ideas: [], shaped: false, pictures: [] };
}
const clock = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

module.exports = ({ pool, q, pub, seal, keys, LIMITS, OPEN, media, filesOf, context, settings, keepFile, log = () => {} }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const last = new Map();                                    // member:app → how the latest answer went, for the member's own eyes (kept in memory only)
  const asked = new Map();                                   // answers an hour for one member
  const tries = new Map();                                   // keys tried an hour for one member: a wrong key is not guessed at
  const within = (map, id, most) => { const now = Date.now(), log = (map.get(id) || []).filter(t => now - t < 3600000); if (log.length >= most) return false; if (map.size > 5000) map.clear(); map.set(id, [...log, now]); return true; };

  // The AI apps as the ledger lists them, in its order, with whether this code can speak to each.
  async function apps() {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, u.bio FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.type = $2 AND l.user_in = $1 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [AI_APPS, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '', all: N(u.id) === ALL || undefined, every: u.handle.toLowerCase() === EVERY || undefined, service: SERVICES[N(u.id)] || null }));
  }
  // The versions of an app, as the ledger lists them: the users under its list of versions (the user under the app whose
  // handle ends in "Versions"), in the list's order, newest first. Each answers as one model: the model id is the value of
  // the link that lists it, or, for a version written as a model first answered, its name.
  async function versions(app) {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, coalesce(nullif(lu.value, ''), u.name) AS model FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out
      JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $2 AND lu.post_in IS NULL AND lu.post_out IS NULL JOIN mench.users u ON u.id = lu.user_out
      WHERE lv.user_in = $1 AND lv.type = $2 AND lv.post_in IS NULL AND lv.post_out IS NULL AND v.handle ILIKE '%Versions' ORDER BY lv.id, lu.num NULLS LAST, lu.id DESC`, [app.id, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', model: String(u.model || '') })).filter(v => v.model);
  }
  // The models a member's key can use with an app, asked of the service at most every ten minutes. Null when it did not say.
  const offers = new Map();
  async function offered(me, app, key) {
    const k = me.id + ':' + app.id, had = offers.get(k);
    if (had && Date.now() - had.at < 600000 && had.key === key) return had.models;
    let got = null; try { got = await app.service.models(key); } catch (e) { /* said as unknown */ }
    const models = got && !got.error ? got.models : null;
    if (offers.size > 5000) offers.clear();
    offers.set(k, { at: Date.now(), key, models });
    return models;
  }
  // The latest version for this key: the first on the app's list the key can use. Without a list, or when the service
  // would not say what the key can use, the first on the list, then the model chosen when the key was connected.
  async function latest(me, app, h) {
    const vs = await versions(app), can = await offered(me, app, h.key);
    const v = can ? vs.find(x => has(can, x.model)) : vs[0];
    return v ? v.model : h.model;
  }
  const follows = (run, me, appId) => run(`SELECT id, value FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id`, [FOLLOW, appId, me.id]);
  // The member's key and model for an app, opened. Null when they are not connected (or the value does not open here).
  async function held(run, me, appId) {
    const rows = (await follows(run, me, appId)).filter(r => seal.isSealed(r.value));
    if (!rows.length) return null;
    try { const mk = await seal.memberKey(run, await keys(), me.id); const j = JSON.parse(seal.open(mk, appId, me.id, rows[rows.length - 1].value)); return j && j.k ? { key: String(j.k), model: String(j.m || '') } : null; }
    catch (e) { return null; }
  }
  // What a member sees of an app: do they follow it, is it connected, with which model, and how the last answer went. Never the key.
  async function state(me, app) {
    const out = { ai: true, connectable: !!app.service, all: app.all || undefined, every: app.every || undefined, who: app.service ? app.service.who : '', where: app.service ? app.service.where : '', following: false, connected: false, model: '' };
    if (!me) return out;
    const rows = await follows(q, me, app.id);
    out.following = rows.length > 0;
    if (app.service) { const h = await held(q, me, app.id); if (h) {
      out.connected = true;
      const had = offers.get(me.id + ':' + app.id), can = had && had.key === h.key ? had.models : null, vs = await versions(app), v = can ? vs.find(x => has(can, x.model)) : vs[0];
      out.model = v ? v.model : h.model; out.version = v ? { handle: v.handle, name: v.name } : undefined;
    } }
    const l = last.get(me.id + ':' + app.id); if (l) out.last = l;
    return out;
  }
  async function stateOf(me, userId) { const app = (await apps()).find(a => a.id === N(userId)); return app ? state(me, app) : null; }
  const appFor = async name => { const h = String(name || '').replace(/^@/, '').toLowerCase(); const app = (await apps()).find(a => a.handle.toLowerCase() === h); if (!app) throw new Say('That is not one of the AI apps'); return app; };

  async function write(work) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; }
    catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // the Follow link, written again with a new value (or none): the old one is voided, nothing is edited
  const relink = (site, me, appId, value) => write(async run => {
    let chains = 0;
    for (const r of await follows(run, me, appId)) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, r.id]); chains++; }
    await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, FOLLOW, appId, me.id, value]);
    return chains + 1;
  });
  const sealed = async (me, appId, key, model) => { const k = await keys(), mk = await seal.memberKey(q, k, me.id, true); return seal.seal(mk, appId, me.id, JSON.stringify({ k: key, m: model })); };

  // Connect: try the key with the service, and only when it is accepted keep it, sealed, on the member's Follow link.
  async function connect(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    const app = await appFor(body.app);
    if (!app.service) throw new Say('@' + app.handle + ' cannot be connected yet');
    const key = String(body.key || '').trim();
    if (key.length < 12 || key.length > 400 || /\s/.test(key)) throw new Say('That does not look like an API key');
    if (!within(tries, me.id, 12)) throw new Say('That is a lot of keys in one hour. Try again a little later');
    const got = await app.service.models(key);
    if (got.error) throw new Say(got.error);
    if (!got.models.length) throw new Say(app.service.who + ' accepted the key but offers it no model that answers in text');
    offers.set(me.id + ':' + app.id, { at: Date.now(), key, models: got.models });
    const top = (await versions(app)).find(v => has(got.models, v.model));                 // what the app alone answers with: its latest version this key can use
    const model = got.models.includes(String(body.model || '')) ? String(body.model) : top ? top.model : got.first;
    await relink(site, me, app.id, await sealed(me, app.id, key, model));
    last.delete(me.id + ':' + app.id);
    log('[ai] member ' + me.id + ' connected @' + app.handle + ' (' + model + ')');
    return { ok: true, app: app.handle, connected: true, model, models: got.models.slice(0, 60) };
  }
  // The models the member's stored key can use, for choosing another.
  async function models(me, name) {
    if (!me) throw new Refuse('Sign in first');
    const app = await appFor(name), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say('@' + app.handle + ' is not connected');
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    offers.set(me.id + ':' + app.id, { at: Date.now(), key: h.key, models: got.models });
    const vs = (await versions(app)).map(v => ({ handle: v.handle, name: v.name, cover: v.cover, model: v.model, can: has(got.models, v.model) })), top = vs.find(v => v.can);
    return { ok: true, app: app.handle, model: top ? top.model : h.model, latest: top ? top.handle : undefined, versions: vs, models: got.models.slice(0, 60) };
  }
  async function setModel(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    const app = await appFor(body.app), h = app.service ? await held(q, me, app.id) : null;
    if (!h) throw new Say('@' + app.handle + ' is not connected');
    const got = await app.service.models(h.key);
    if (got.error) throw new Say(got.error);
    const model = String(body.model || '');
    if (!got.models.includes(model)) throw new Say(app.service.who + ' does not offer that model to your key');
    if (model !== h.model) await relink(site, me, app.id, await sealed(me, app.id, h.key, model));
    return { ok: true, app: app.handle, connected: true, model };
  }
  // Remove the connection: the key leaves the ledger's live links and the follow stays, plain.
  async function disconnect(site, me, body) {
    if (!me) throw new Refuse('Sign in first');
    const app = await appFor(body.app);
    if (!(await follows(q, me, app.id)).some(r => seal.isSealed(r.value))) return { ok: true, app: app.handle, connected: false };
    await relink(site, me, app.id, null);
    last.delete(me.id + ':' + app.id);
    log('[ai] member ' + me.id + ' removed the connection to @' + app.handle);
    return { ok: true, app: app.handle, connected: false };
  }

  // The user that stands for one exact model: found by its name in the app's list of versions, or by its handle, or
  // written under that list the first time that model answers (the list itself is written under the app when the
  // ledger has none).
  async function modelUser(site, app, model) {
    const tidy = model.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(''), named = [app.handle, app.name.replace(/[^A-Za-z0-9]/g, '')].some(n => n && tidy.toLowerCase().startsWith(n.toLowerCase())),
      handle = ((named ? '' : app.handle) + tidy).slice(0, 55);      // "claude-opus-4" is @ClaudeOpus4; a model whose name does not say whose it is gets the app's handle in front
    return write(async run => {
      const [known] = await run(`SELECT u.id, u.handle FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL
        JOIN mench.users v ON v.id = l.user_in WHERE lower(v.handle) = lower($1) AND lower(coalesce(nullif(l.value, ''), u.name)) = lower($2) ORDER BY u.id LIMIT 1`, [app.handle + 'Versions', model, INCLUDE]);
      if (known) return { id: N(known.id), handle: known.handle };
      const [have] = await run(`SELECT id, handle FROM mench.users WHERE lower(handle) = lower($1)`, [handle]);
      if (have) return { id: N(have.id), handle: have.handle };
      const listHandle = app.handle + 'Versions';
      let [list] = await run(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [listHandle]);
      if (!list) {
        const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, USER, '@' + listHandle + '\nfar fa-at\n' + app.name + ' Versions\nEach model of ' + app.name + ' that has answered on Mench, as a user of its own.']);
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, app.id, INCLUDE, app.id, id]);
        list = { id };
      }
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, USER, '@' + handle + '\n' + (app.cover || 'far fa-robot') + '\n' + model.slice(0, 120) + '\nThe model ' + model.slice(0, 120) + ' of ' + app.name + '. It answers posts that reference @' + app.handle + ' or this user, with the key of the member who asks.']);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, app.id, INCLUDE, list.id, id]);
      log('[ai] wrote @' + handle + ' under @' + listHandle);
      return { id: N(id), handle };
    });
  }

  // How the ledger writes each kind of link, read from its own type tree: the mark ("+#"), the name, the line about it.
  async function marks() {
    const t = await pub.types(q), of = id => t.byId.get(id) || null;
    return { of, mark: id => { const x = of(id); return x && x.sign ? (x.prefix || '') + x.sign : ''; } };
  }

  // What the post shows, made into what this AI can take: photos as bytes (made smaller where they are too large, and
  // where ffmpeg is here), or by their address; a video as it is for a service that watches video, and otherwise as
  // frames of it. Whatever cannot be shown is said in words, so the AI knows it is there.
  async function seeable(svc, key, files) {
    const parts = [], said = [];
    let spent = 0;
    const room = n => spent + n <= svc.total;
    const photo = (f, got, bytes, type) => {
      if (bytes && bytes.length <= svc.inline && room(bytes.length) && (!svc.formats || svc.formats.includes(type))) { spent += bytes.length; parts.push({ image: true, type, b64: bytes.toString('base64') }); said.push('@' + f.handle + ': a photo, attached'); return true; }
      return false;
    };
    for (const f of files.slice(0, 12)) {
      if (f.kind === 'photo') {
        const got = await media.read(f.url, 25 * MB);
        if (got && got.bytes && photo(f, got, got.bytes, got.type)) continue;
        if (got && got.bytes) { const small = await media.shrink(got.bytes, got.ext); if (small && photo(f, got, small, 'image/jpeg')) continue; }
        if (svc.url && /^https:\/\//.test(f.url) && (!svc.formats || /\.(jpe?g|png)(\?|$)/i.test(f.url))) { parts.push({ image: true, url: f.url }); said.push('@' + f.handle + ': a photo, attached by its address'); continue; }
        said.push('@' + f.handle + ': a photo that could not be shown to you');
        continue;
      }
      // a video
      const got = await media.read(f.url, 100 * MB);
      if (!got || !got.bytes) { said.push('@' + f.handle + ': a video ' + (got && got.big ? 'too large to show you' : 'that could not be read')); continue; }
      if (svc.video) {
        if (room(got.bytes.length)) { spent += got.bytes.length; parts.push({ video: true, type: got.type, b64: got.bytes.toString('base64') }); said.push('@' + f.handle + ': a video, attached'); continue; }
        const uri = svc.upload ? await svc.upload(key, got.bytes, got.type, f.handle) : null;
        if (uri) { parts.push({ video: true, type: got.type, uri }); said.push('@' + f.handle + ': a video, attached'); continue; }
      }
      const shots = await media.frames(got.bytes, got.ext, 6);
      if (shots) {
        const kept = [];
        for (const fr of shots.frames) if (fr.bytes.length <= svc.inline && room(fr.bytes.length)) { spent += fr.bytes.length; parts.push({ image: true, type: 'image/jpeg', b64: fr.bytes.toString('base64') }); kept.push(clock(fr.at)); }
        if (kept.length) { said.push('@' + f.handle + ': a video of ' + clock(shots.length) + ' that you cannot watch; ' + kept.length + ' frames of it are attached, taken at ' + kept.join(', ')); continue; }
      }
      said.push('@' + f.handle + ': a video that you cannot watch, and no frames of it could be made');
    }
    return { parts, said };
  }

  // The answer's words, made safe to publish: a reference stays a reference only when it names a user or a post that is
  // there, that the answer may point to, with a kind of link it may write. Anything else is kept as words: a zero-width
  // space after the @ or # stops it being read as a reference, so it neither links to anyone nor makes a new post.
  async function protocol(text, ok, budget) {
    const TOKEN = /(^|[^A-Za-z0-9_​])([-+!?:;.,|=_~^*]?)([@#])([A-Za-z0-9]{1,60})/g;
    const found = [...String(text).matchAll(TOKEN)];
    const handles = [...new Set(found.filter(m => m[3] === '@').map(m => m[4].toLowerCase()))], tags = [...new Set(found.filter(m => m[3] === '#').map(m => m[4].toLowerCase()))];
    const users = new Map((handles.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [handles]) : []).map(r => [r.handle.toLowerCase(), r]));
    const posts = new Map((tags.length ? await q(`SELECT p.id, p.hashtag, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE lower(p.hashtag) = ANY($1)`, [tags, LIMITS]) : []).map(r => [r.hashtag.toLowerCase(), r]));
    return String(text).replace(TOKEN, (all, lead, prefix, sign, name) => {
      const mark = prefix + sign, low = name.toLowerCase(), hit = sign === '@' ? users.get(low) : posts.get(low);
      const fine = !/^\d+$/.test(name) && hit && ok.marks.has(mark) && (sign === '@' ? !ok.settings.has(N(hit.id)) : (hit.open || ok.posts.has(N(hit.id)))) && budget.left-- > 0;
      return fine ? lead + mark + (sign === '@' ? hit.handle : hit.hashtag) : lead + prefix + sign + '​' + name;
    });
  }

  // A post was published. If it references AI apps its author is connected to, or one exact model of such an app (the
  // user that stands for it, under the app's "Versions"), each is asked, and each answer is published in the Mench
  // protocol (see the top of this file). Nothing is awaited by the reader: the answers arrive when they are written.
  // Returns at once the handles that will answer.
  async function wake(site, me, post) {
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), all = await apps();
    const refs = (await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in IS NOT NULL AND type = ANY($2) AND user_out IS NULL`, [post.id, kinds])).map(r => N(r.user_in));
    if (!refs.length) return [];
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator FROM mench.posts p WHERE p.id = $1`, [post.id]);
    if (!p || N(p.creator) !== me.id) return [];
    // which models: an app referenced by its own user answers with the model the member chose; a model referenced by the
    // user that stands for it answers as that model; @AllAIAgents asks every app the member has connected
    const named = await q(`SELECT u.id, coalesce(nullif(lu.value, ''), u.name) AS name, lv.user_in AS app FROM mench.links lu JOIN mench.users u ON u.id = lu.user_out JOIN mench.users v ON v.id = lu.user_in
      JOIN mench.links lv ON lv.user_out = v.id AND lv.type = $3 AND lv.post_in IS NULL AND lv.post_out IS NULL
      WHERE lu.type = $3 AND lu.user_out = ANY($1) AND lv.user_in = ANY($2) AND v.handle ILIKE '%Versions' AND lu.post_in IS NULL AND lu.post_out IS NULL`, [refs, all.map(a => a.id), INCLUDE]);
    const want = new Map();                                  // app id → the models asked of it: LATEST, EACH, or a model id
    const LATEST = '\u0000latest', EACH = '\u0000each';
    const add = (appId, model) => { if (!want.has(appId)) want.set(appId, new Set()); want.get(appId).add(model); };
    const each = all.some(a => a.every && refs.includes(a.id));
    for (const a of all) if (a.service) {
      if (refs.includes(a.id) || refs.includes(ALL)) add(a.id, LATEST);
      if (each) add(a.id, EACH);
    }
    for (const v of named) add(N(v.app), String(v.name));
    const ready = [];
    for (const [appId, asks] of want) {
      const app = all.find(a => a.id === appId), h = app && app.service ? await held(q, me, appId) : null;
      if (!h) continue;
      const can = await offered(me, app, h.key), list = new Set();
      for (const m of asks) {
        if (m === LATEST) list.add(await latest(me, app, h));
        else if (m === EACH) { const vs = (await versions(app)).map(v => v.model).filter(x => !can || has(can, x)); (vs.length ? vs : [await latest(me, app, h)]).forEach(x => list.add(x)); }
        else if (can && !has(can, m)) last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: 'Your ' + app.service.who + ' key cannot use ' + m + ', so it was not asked' });
        else list.add(m);
      }
      for (const model of list) ready.push({ app, h: { key: h.key, model } });
    }
    if (!ready.length) return [];
    // the limits the answer must keep: every restriction on the post that asked, written as the post writes it
    const m = await marks();
    const limits = await q(`SELECT l.type, l.value, u.handle, b.hashtag FROM mench.links l LEFT JOIN mench.users u ON u.id = l.user_in LEFT JOIN mench.posts b ON b.id = l.post_out
      WHERE l.post_in = $1 AND l.type = ANY($2) ORDER BY l.id`, [p.id, LIMITS]);
    const keep = limits.map(l => { const mark = m.mark(N(l.type)), name = l.handle || l.hashtag; return mark && name && mark.endsWith(l.handle ? '@' : '#') ? mark + name + (l.value && !seal.isSealed(l.value) ? ' ' + String(l.value).replace(/\s+/g, ' ').slice(0, 400) : '') : null; });
    if (keep.includes(null) || (keep.length && !m.mark(GRANT))) {     // a limit this code cannot write again is not dropped: nothing is answered rather than more than the post allows
      for (const r of ready) last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: 'This post carries a limit an answer could not keep, so nothing was asked' });
      return [];
    }
    for (const r of ready) {
      if (!within(asked, me.id, 60)) { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: 'That is a lot of questions in one hour. Try again a little later' }); continue; }
      answer(site, me, p, r.app, r.h, { m, keep }).catch(e => { last.set(me.id + ':' + r.app.id, { ok: false, at: Date.now(), error: 'The answer could not be written' }); log('[ai] answering #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    return [...new Set(ready.map(r => r.app.handle))];
  }

  // What an answer took, kept on the ledger by the answer itself: its lead post references the user that stands for each
  // measure, with the number after it, as any post may ("@InputTokens 1300"). The cost is worked out at the list price of
  // the version that wrote it, where the ledger prices that version (@InputPrice, @OutputPrice: dollars a million tokens,
  // as the value of the link that lists the version), and logged to the cost user of the currency those prices are in:
  // the user listed both under @AIUsage and under that currency. All of these are users and links on the ledger (registry.js).
  const FIELD = { input: 'inputtokens', output: 'outputtokens', app: 'aiusage', inPrice: 'inputprice', outPrice: 'outputprice' }, CURRENCIES = 26661;      // @PaymentCurrency lists the currencies
  async function fields() {
    const rows = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [Object.values(FIELD)]), of = h => rows.find(x => x.handle.toLowerCase() === h) || null;
    const f = { input: of(FIELD.input), output: of(FIELD.output), app: of(FIELD.app), inPrice: of(FIELD.inPrice), outPrice: of(FIELD.outPrice), costs: [] };
    // every cost user, with its currency: a user under @AIUsage that a currency lists as well
    if (f.app) f.costs = (await q(`SELECT u.id, u.handle, u.name, c.id AS cid, c.handle AS chandle, c.name AS cname, coalesce(c.cover, '') AS ccover FROM mench.links a JOIN mench.users u ON u.id = a.user_out
        JOIN mench.links b ON b.user_out = u.id AND b.type = $2 AND b.post_in IS NULL AND b.post_out IS NULL JOIN mench.users c ON c.id = b.user_in
        JOIN mench.links pc ON pc.user_out = c.id AND pc.user_in = $3 AND pc.type = $2 AND pc.post_in IS NULL AND pc.post_out IS NULL
        WHERE a.user_in = $1 AND a.type = $2 AND a.post_in IS NULL AND a.post_out IS NULL ORDER BY a.num NULLS LAST, a.id`, [f.app.id, INCLUDE, CURRENCIES]))
      .map(r => ({ id: N(r.id), handle: r.handle, name: r.name, currency: { id: N(r.cid), handle: r.chandle, name: r.cname, cover: r.ccover } }));
    return f;
  }
  // the price of a version, per million tokens, and the currency the price lists are in (the currency that lists them)
  async function priceOf(f, versionId) {
    if (!f.inPrice || !f.outPrice) return null;
    const rows = await q(`SELECT user_in, value FROM mench.links WHERE user_in = ANY($1) AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC`, [[f.inPrice.id, f.outPrice.id], versionId, INCLUDE]);
    const at = id => { const r = rows.find(x => N(x.user_in) === N(id)), v = r ? Number(String(r.value || '').replace(/[$,\s]/g, '')) : NaN; return Number.isFinite(v) && v >= 0 ? v : null; };
    const input = at(f.inPrice.id), output = at(f.outPrice.id);
    if (input === null || output === null) return null;
    const cur = await q(`SELECT l.user_out AS list, l.user_in AS currency FROM mench.links l JOIN mench.links pc ON pc.user_out = l.user_in AND pc.user_in = $2 AND pc.type = $3 AND pc.post_in IS NULL AND pc.post_out IS NULL
      WHERE l.user_out = ANY($1) AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL`, [[f.inPrice.id, f.outPrice.id], CURRENCIES, INCLUDE]);
    const cin = cur.filter(c => N(c.list) === N(f.inPrice.id)).map(c => N(c.currency)), both = cur.filter(c => N(c.list) === N(f.outPrice.id) && cin.includes(N(c.currency)));
    return both.length === 1 ? { input, output, currency: N(both[0].currency) } : null;      // priced in one known currency, or not costed at all
  }
  const amount = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s || '0'; };
  // the lines an answer ends with: what it took and, where its version is priced, what that cost and in which currency
  async function tally(by, used) {
    const f = await fields(), out = [];
    if (!f.input || !f.output) return out;
    out.push('@' + f.input.handle + ' ' + used.input, '@' + f.output.handle + ' ' + used.output);
    const p = await priceOf(f, by.id), to = p ? f.costs.find(c => c.currency.id === p.currency) : null;
    if (to) out.push('@' + to.handle + ' ' + amount((used.input * p.input + used.output * p.output) / 1e6));
    return out;
  }
  // What every AI answer on the ledger has taken, added up: public numbers, since each answer says them on its own post.
  async function totals() {
    const f = await fields();
    if (!f.input || !f.output) return null;
    const ids = [f.input.id, f.output.id, ...f.costs.map(c => c.id)];
    const rows = await q(`SELECT l.user_in AS field, count(*)::int AS n, sum(CASE WHEN l.value ~ '^[0-9]+(\\.[0-9]+)?$' THEN l.value::numeric ELSE 0 END)::float8 AS total
      FROM mench.links l WHERE l.user_in = ANY($1) AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL GROUP BY 1`, [ids]);
    const of = id => rows.find(r => N(r.field) === N(id)) || { n: 0, total: 0 };
    return { answers: of(f.input.id).n, input: { handle: f.input.handle, total: of(f.input.id).total }, output: { handle: f.output.handle, total: of(f.output.id).total }, usage: f.app ? f.app.handle : '',
      prices: [f.inPrice, f.outPrice].filter(Boolean).map(x => x.handle), costs: f.costs.map(c => ({ handle: c.handle, name: c.name, currency: c.currency.name, total: Math.round(of(c.id).total * 1e6) / 1e6 })) };
  }
  // A member's own usage: every answer their keys paid for, by app, by version and by month, read back from the ledger:
  // the answers that name them as the one who asked, and what each references under @InputTokens, @OutputTokens and a cost user.
  async function spent(me) {
    if (!me) throw new Refuse('Sign in first');
    const f = await fields(), all = await apps(), zero = () => ({ answers: 0, input: 0, output: 0, priced: 0, cost: {} });
    if (!f.input || !f.output) return { ok: true, apps: [], months: [], total: zero(), currencies: [] };
    const rows = await q(`WITH versions AS (SELECT lu.user_out AS id, lv.user_in AS app FROM mench.links lv JOIN mench.users v ON v.id = lv.user_out AND v.handle ILIKE '%Versions'
          JOIN mench.links lu ON lu.user_in = v.id AND lu.type = $4 AND lu.post_in IS NULL AND lu.post_out IS NULL
          WHERE lv.user_in = ANY($5) AND lv.type = $4 AND lv.post_in IS NULL AND lv.post_out IS NULL)
      SELECT a.creator AS version, (SELECT app FROM versions WHERE id = a.creator LIMIT 1) AS app, to_char(date_trunc('month', c.time), 'YYYY-MM') AS month, l.user_in AS field, count(*)::int AS n,
        sum(CASE WHEN l.value ~ '^[0-9]+(\.[0-9]+)?$' THEN l.value::numeric ELSE 0 END)::float8 AS total
      FROM mench.links k JOIN mench.posts a ON a.id = k.post_in JOIN mench.chains c ON c.id = a.id
        JOIN mench.links l ON l.post_in = a.id AND l.user_in = ANY($3) AND l.user_out IS NULL AND l.post_out IS NULL
      WHERE k.user_in = $1 AND k.user_out IS NULL AND k.post_out IS NULL AND k.value = $2 AND a.creator IN (SELECT id FROM versions)
      GROUP BY 1, 2, 3, 4 ORDER BY 3 DESC`, [me.id, ASKED, [f.input.id, f.output.id, ...f.costs.map(c => c.id)], INCLUDE, all.map(a => a.id)]);
    const ids = [...new Set(rows.map(r => N(r.version)))];
    const who = ids.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ids]) : [];
    const plus = (t, r) => {
      const field = N(r.field), c = f.costs.find(x => x.id === field);
      if (field === N(f.input.id)) { t.answers += r.n; t.input += r.total; } else if (field === N(f.output.id)) t.output += r.total;
      else if (c) { t.priced += r.n; t.cost[c.handle] = Math.round(((t.cost[c.handle] || 0) + r.total) * 1e6) / 1e6; }
    };
    const byApp = new Map(), months = new Map(), total = zero();
    for (const r of rows) {
      const v = who.find(x => N(x.id) === N(r.version)) || { id: r.version, handle: '', name: '' }, app = all.find(a => a.id === N(r.app)) || { id: 0, handle: '', name: 'Other', cover: '' };
      if (!byApp.has(app.id)) byApp.set(app.id, { handle: app.handle, name: app.name, cover: app.cover, ...zero(), versions: new Map() });
      const A = byApp.get(app.id); plus(A, r);
      if (!A.versions.has(N(v.id))) A.versions.set(N(v.id), { handle: v.handle, name: v.name || v.handle, cover: v.cover || '', ...zero() });
      plus(A.versions.get(N(v.id)), r);
      if (!months.has(r.month)) months.set(r.month, zero()); plus(months.get(r.month), r);
      plus(total, r);
    }
    const weight = x => Object.values(x.cost).reduce((s, n) => s + n, 0);
    return { ok: true, total, currencies: f.costs.filter(c => total.cost[c.handle] !== undefined).map(c => ({ cost: c.handle, name: c.name, currency: c.currency })),
      apps: [...byApp.values()].map(a => ({ ...a, versions: [...a.versions.values()].sort((x, y) => weight(y) - weight(x) || y.input - x.input) })).sort((x, y) => weight(y) - weight(x) || y.input - x.input),
      months: [...months.entries()].map(([month, m]) => ({ month, ...m })) };
  }

  // The protocol, as the AI is told it: live from the ledger's own names for each kind of link.
  function rules(app, model, me, m) {
    const kind = id => { const x = m.of(id); return x ? x.name + (x.about ? ': ' + x.about : '') : ''; };
    const link = (id, does) => '  ' + m.mark(id) + 'name   ' + kind(id) + '. ' + does;
    return 'You are ' + app.name + ', model ' + model + ', answering a post on Mench. @' + me.handle + ' referenced you in it and pays for this answer with their own API key.\n\n'
      + 'Mench is a public network kept on an open ledger. It holds two kinds of things: users, each named by one @handle, and posts, each named by one #hashtag. A post is a title line followed by its text. A post refers to a user or a post by writing @handle or #hashtag; one character in front of the @ or # says what kind of link it is.\n\n'
      + 'Your answer is published on Mench as posts written by your model, so it follows the Mench protocol, which lets every AI\'s answer to the same post be read and compared side by side:\n'
      + '1. Answer the post well: what it asks, using what it shows (its photos and videos are attached when there are any).\n'
      + '2. Divide your answer into its ideas: one idea per post, each self-contained and about one thing, so it can be read, referenced and answered on its own. Use as many as the answer needs, from 1 to ' + MOST_IDEAS + '. A simple answer is one idea.\n'
      + '3. Write a lead for the whole answer: a title of at most 90 characters that answers the post in one line, and a summary of at most 60 words.\n'
      + '4. Refer to Mench where it helps the reader, using only the users and posts listed in the question (or named in the post), written exactly as listed. These are the links you may write, with the ledger\'s own names for them:\n'
      + link(AI_LINKS[0], 'Names a user.') + '\n'
      + link(REPLY, 'Your idea is listed among that post\'s replies, as related to it.') + '\n'
      + link(AI_LINKS[3], 'Your idea is listed against that post, as an opposing view.') + '\n'
      + link(NEXT, 'That post comes next after your idea, as where a reader goes on to.') + '\n'
      + '   Write at most ' + MOST_REFS + ' references in one idea. Any other @ or # is shown as plain text, and a handle or hashtag that is not listed links to nothing: never invent one.\n'
      + '5. Plain text only: no markdown, no headings, no bold, no code fences, no list symbols at the start of lines. Line breaks are fine. Write in the language of the post. Each idea\'s text is at most 120 words.\n'
      + (app.service.draws ? '6. Pictures: when the post asks for a picture, or one would show something words cannot, ask for up to ' + MOST_PICTURES + ' in "pictures". Each is made with your maker\'s picture model from the words you give, kept on Mench, and shown to everyone who can read your answer. Give each a full description to make it from, a short caption, and the number of the idea it belongs to (counting from 0), or leave "idea" out for the answer as a whole. Ask for none when words are enough.\n' : '')
      + (app.service.draws ? '7' : '6') + '. Reply with one JSON object and nothing else, in this shape:\n'
      + '{"language": "the two-letter ISO 639-1 code of the language you wrote in, such as en or fr", "title": "the answer in one line", "summary": "the answer in a few sentences", "ideas": [{"title": "one idea in one line", "text": "that idea, explained"}]'
      + (app.service.draws ? ', "pictures": [{"prompt": "everything the picture shows, in detail", "caption": "a few words under it", "idea": 0}]' : '') + '}';
  }

  async function answer(site, me, p, app, h, { m, keep }) {
    const limited = keep.length > 0;
    // the question: the post as its reader sees it, the posts it answers (oldest first), what it shows, and what on Mench bears on it
    const names = await pub.lookup(q, [p.body], []), say = body => pub.named(String(body || ''), names).trim();
    const thread = [], threadIds = new Set([N(p.id)]);
    let at = p.id;
    for (let i = 0; i < 4; i++) {
      const [up] = await q(`SELECT b.id, b.hashtag, b.body, u.handle FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator WHERE l.post_in = $1 AND l.type = $3 AND l.user_in IS NULL AND l.user_out IS NULL
        AND ((${OPEN.replace('$L', '$2').replace(/p\.id/g, 'b.id')}) OR b.creator = $4) ORDER BY l.id LIMIT 1`, [at, LIMITS, REPLY, me.id]);
      if (!up) break;
      const nm = await pub.lookup(q, [up.body], []);
      thread.unshift('#' + up.hashtag + ' by @' + up.handle + ':\n' + pub.named(String(up.body || ''), nm).trim().slice(0, 3000)); at = up.id; threadIds.add(N(up.id));
    }
    const files = await filesOf(p.id), shown = await seeable(app.service, h.key, files);
    const around = await context(site, me, say(p.body), p.id);
    const question = 'The post, #' + p.hashtag + ' by @' + me.handle + ':\n' + say(p.body).slice(0, 8000)
      + (thread.length ? '\n\nIt answers these posts, oldest first:\n\n' + thread.join('\n\n') : '')
      + (shown.said.length ? '\n\nWhat the post shows, in order:\n' + shown.said.map(x => '- ' + x).join('\n') : '')
      + '\n\nUsers on Mench you may refer to:\n' + (around.users.length ? around.users.map(u => '@' + u.handle + ' (' + u.name + ')' + (u.about ? ': ' + u.about : '')).join('\n') : '(none found)')
      + '\n\nPosts on Mench you may refer to:\n' + (around.posts.length ? around.posts.map(x => '#' + x.hashtag + ': ' + x.title).join('\n') : '(none found)')
      + '\n\nAnswer in the Mench protocol, as one JSON object.';
    const got = await app.service.ask(h.key, h.model, rules(app, h.model, me, m), [{ text: question }, ...shown.parts]);
    if (got.error) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: got.error }); log('[ai] @' + app.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id); return; }
    const plan = planOf(got.text);
    if (!plan.title && !plan.summary) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: app.service.who + ' sent back an empty answer' }); return; }

    // what the answer may point to: the users and posts it was shown, and those that are open to everyone
    // (the users an answer is measured by are the platform's to reference, not the AI's: in its own words they stay words)
    const f = await fields(), mine = [f.input, f.output, f.inPrice, f.outPrice, ...f.costs].filter(Boolean).map(x => N(x.id));
    const ok = { marks: new Set(AI_LINKS.map(id => m.mark(id)).filter(Boolean)), settings: new Set([...await settings(), ...mine]), posts: threadIds };
    const by = await modelUser(site, app, h.model);
    // Every post of the answer names the member who asked, so each can be traced on its own wherever it is met. On a
    // limited answer that line is an Admin User link, which is also what lets the member read it; and every post keeps
    // the limits of the post that asked.
    const ask = (limited ? m.mark(GRANT) : m.mark(AI_LINKS[0])) + me.handle + ' ' + ASKED, rest = keep.join('\n');
    const writeOne = async (title, text, tail, more) => {
      const budget = { left: MOST_REFS };
      const head = (await protocol(title, ok, { left: 0 })).replace(/\n/g, ' '), body = await protocol(text, ok, budget);
      const full = [head, body, tail, ask, rest, more].filter(x => x && x.trim()).join('\n');
      // Two versions asked the same thing often title an idea alike, and both look for a free hashtag at the same moment:
      // the one that finds it taken by the time it writes looks again.
      const base = pub.intentTag(head + '\n' + body, head).base;
      for (let turn = 0; ; turn++) {
        try { return await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text: full, hashtag: await pub.freeTag(q, base), language: plan.language || undefined }); }      // its language is referenced when it is not English
        catch (e) { if (!(e instanceof Say) || !/ is taken\b/.test(e.message) || turn >= 5) throw e; }
      }
    };
    // The pictures it asked for: made with the member's own key by the service's picture model, kept like a member's
    // file, and written on the ledger as a user of its own by this version. Each is referenced on a line of its own in the
    // post it belongs to, its caption the rest of the line, so it shows to everyone who can read that post.
    const many = plan.ideas.length > 1, pics = new Map(), drawn = [];      // pics: idea index (-1 the lead) → the lines that reference its pictures
    if (plan.pictures.length && app.service.draws && keepFile) {
      const results = await Promise.all(plan.pictures.map(async x => {
        let r = null; try { r = await app.service.draw(h.key, x.prompt); } catch (e) { r = { error: 'The picture could not be made' }; }
        if (!r || !r.bytes) return { ...x, error: (r && r.error) || 'The picture could not be made' };
        try { return { ...x, file: await keepFile(site, by, r.bytes), model: r.model }; } catch (e) { return { ...x, error: 'The picture was made but could not be kept' }; }
      }));
      for (const x of results) {
        if (!x.file) { log('[ai] a picture for an answer to #' + p.hashtag + ' was not made: ' + x.error); continue; }
        const at = many && x.idea >= 0 && x.idea < plan.ideas.length ? x.idea : -1;
        pics.set(at, [...(pics.get(at) || []), '@' + x.file.handle + (x.caption ? ' ' + x.caption : '')]); drawn.push(x);
      }
    }
    const picsOf = at => (pics.get(at) || []).join('\n');
    // one idea or none: the answer is one post. More: each idea is a post of its own, and the lead leads on to them, in order.
    const made = [];
    if (many) for (const [i, idea] of plan.ideas.entries()) made.push(await writeOne(idea.title || idea.text.split('\n')[0], idea.title ? idea.text : idea.text.split('\n').slice(1).join('\n'), '', picsOf(i)));
    const only = !many && plan.ideas[0] ? plan.ideas[0] : null;
    const leadText = [plan.summary, only && only.text !== plan.summary ? (only.title && only.title !== plan.title ? only.title + '\n' : '') + only.text : ''].filter(Boolean).join('\n\n');
    const tail = [m.mark(REPLY) + p.hashtag, ...made.map(x => m.mark(NEXT) + x.hashtag)].join('\n');
    // the lead ends with what the whole answer took: the tokens the service counted, and their cost where the version is priced
    const took = got.used ? await tally(by, got.used).catch(e => { log('[ai] the tokens of an answer to #' + p.hashtag + ' could not be worked out: ' + e.message); return []; }) : [];
    const done = await writeOne(plan.title || plan.summary.split('\n')[0], leadText, tail, [picsOf(-1), ...took].filter(Boolean).join('\n'));
    last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), post: done.hashtag, ideas: made.length, shaped: plan.shaped, used: got.used || undefined, pictures: drawn.length || undefined,
      missed: plan.pictures.length > drawn.length ? (app.service.draws ? 'Not every picture it asked for could be made' : app.service.who + ' does not make pictures') : undefined });
    log('[ai] @' + by.handle + ' answered #' + p.hashtag + ' as #' + done.hashtag + ' with ' + made.length + ' idea posts' + (limited ? ', keeping its ' + keep.length + ' limits' : '') + (shown.parts.length ? ', having seen ' + shown.parts.length + ' pictures or videos' : '') + ', asked by member ' + me.id);
    return done;
  }

  return { AI_APPS, GRANT, Refuse, apps, versions, spent, totals, state, stateOf, connect, models, setModel, disconnect, wake, planOf, SERVICES };
};
