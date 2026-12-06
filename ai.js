// AI apps: a member's own connection to an AI, and the answers it gives on the ledger.
//
// The AI apps are the users the ledger lists under @AIApps. A member follows one like any user. A member who also gives
// it an API key of their own has a connected follow: the Follow link carries the key as its value, sealed with that
// member's key, so the ledger holds it and nobody reads it. With no value the link is a plain follow again.
//
//   Follow   user_in = the AI app, user_out = the member, value = sealed { k: the key, m: the model chosen }
//
// When a member publishes a post that references an AI app they are connected to, the server asks that AI with the
// member's key and publishes what it says as a public reply. The reply is written by the user that stands for the exact
// model (@ClaudeSonnet45…, listed under the app's "Versions"), and its last line names the member who asked, so who said
// what, at whose request, stays on the chain. The key is used for nothing else, is never sent to a browser, and is never logged.
'use strict';

const AI_APPS = 3467924, ALL = 3467947, FOLLOW = 3453406, MENTION_KIND = 'mentions', INCLUDE = 4230, USER = 12274, VOID = 44395, N = Number;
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
// what went wrong, in words a member can act on; nothing the service said is repeated, since it may quote the key
const why = (status, who) => status === 401 || status === 403 ? who + ' did not accept that key. Check that it is copied whole and still active'
  : status === 429 ? who + ' says this key is over its limit or has no credit'
  : status === 404 ? who + ' does not offer that model to this key'
  : status === 0 ? who + ' could not be reached. Try again in a moment' : who + ' answered with an error (' + status + '). Try again in a moment';

const openaiLike = (who, env, url, keep, order, tokens) => ({
  who,
  async models(key) {
    const r = await call(base(env, url) + '/models', { headers: { authorization: 'Bearer ' + key } });
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return { error: why(r.status || 500, who) };
    const ids = r.data.data.sort((a, b) => N(b.created || 0) - N(a.created || 0)).map(m => String(m.id)).filter(keep);
    return { models: ids, first: pick(ids, order) };
  },
  async ask(key, model, system, turns) {
    const r = await call(base(env, url) + '/chat/completions', { method: 'POST', ms: 90000, headers: { authorization: 'Bearer ' + key }, body: { model, messages: [{ role: 'system', content: system }, ...turns], [tokens]: 4000 } });      // room for a model that thinks before it writes: its thinking is counted against the same number
    const text = r.status === 200 && r.data && r.data.choices && r.data.choices[0] && r.data.choices[0].message ? String(r.data.choices[0].message.content || '') : '';
    return text.trim() ? { text } : { error: why(r.status === 200 ? 500 : r.status, who) };
  }
});

// Each AI app the code can speak to, by its id on the ledger. An app listed under @AIApps that is not here can be
// followed but not connected yet.
const SERVICES = {
  3467909: {                                                 // @Claude
    who: 'Anthropic', where: 'console.anthropic.com, under API keys', starts: 'sk-ant-',
    async models(key) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/models?limit=100', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.data)) return { error: why(r.status || 500, 'Anthropic') };
      const ids = r.data.data.map(m => String(m.id));
      return { models: ids, first: pick(ids, [/sonnet/, /opus/, /haiku/]) };
    },
    async ask(key, model, system, turns) {
      const r = await call(base('AI_BASE_CLAUDE', 'https://api.anthropic.com/v1') + '/messages', { method: 'POST', ms: 90000, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: { model, max_tokens: 1200, system, messages: turns } });
      const text = r.status === 200 && r.data && Array.isArray(r.data.content) ? r.data.content.filter(c => c.type === 'text').map(c => c.text).join('') : '';
      return text.trim() ? { text } : { error: why(r.status === 200 ? 500 : r.status, 'Anthropic') };
    }
  },
  42858: { ...openaiLike('OpenAI', 'AI_BASE_CHATGPT', 'https://api.openai.com/v1', id => /^(gpt-|o\d|chatgpt-)/.test(id) && !/(audio|realtime|image|tts|transcribe|embedding|moderation|search|instruct|codex)/.test(id), [/^gpt-5(?!.*(mini|nano))/, /^gpt-4o$/, /^gpt-/], 'max_completion_tokens'),
    where: 'platform.openai.com, under API keys', starts: 'sk-' },      // @ChatGPT
  3423948: { ...openaiLike('xAI', 'AI_BASE_GROK', 'https://api.x.ai/v1', id => /^grok/.test(id) && !/(image|imagine|vision)/.test(id), [/^grok-(?!.*(mini|fast))/, /^grok/], 'max_tokens'),
    where: 'console.x.ai, under API keys', starts: 'xai-' },            // @Grok
  3455007: {                                                 // @GeminiAI
    who: 'Google', where: 'aistudio.google.com, under Get API key', starts: 'AIza',
    async models(key) {
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.models)) return { error: why(r.status === 400 ? 401 : r.status || 500, 'Google') };
      const ids = r.data.models.filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, '')).filter(id => /^gemini/.test(id) && !/(embedding|tts|image|live|audio)/.test(id));
      return { models: ids, first: pick(ids, [/pro(?!.*(preview|exp))/, /flash(?!.*(lite|preview|exp))/, /^gemini/]) };
    },
    async ask(key, model, system, turns) {
      const r = await call(base('AI_BASE_GEMINI', 'https://generativelanguage.googleapis.com/v1beta') + '/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', ms: 90000, headers: { 'x-goog-api-key': key },
        body: { systemInstruction: { parts: [{ text: system }] }, contents: turns.map(t => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })), generationConfig: { maxOutputTokens: 4000 } } });
      const parts = r.status === 200 && r.data && r.data.candidates && r.data.candidates[0] && r.data.candidates[0].content ? r.data.candidates[0].content.parts || [] : [];
      const text = parts.map(p => p.text || '').join('');
      return text.trim() ? { text } : { error: why(r.status === 200 ? 500 : r.status === 400 ? 401 : r.status, 'Google') };
    }
  }
};

module.exports = ({ pool, q, pub, seal, keys, LIMITS, OPEN, log = () => {} }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const last = new Map();                                    // member:app → how the latest answer went, for the member's own eyes (kept in memory only)
  const asked = new Map();                                   // answers an hour for one member
  const tries = new Map();                                   // keys tried an hour for one member: a wrong key is not guessed at
  const within = (map, id, most) => { const now = Date.now(), log = (map.get(id) || []).filter(t => now - t < 3600000); if (log.length >= most) return false; if (map.size > 5000) map.clear(); map.set(id, [...log, now]); return true; };

  // The AI apps as the ledger lists them, in its order, with whether this code can speak to each.
  async function apps() {
    return (await q(`SELECT u.id, u.handle, u.name, u.cover, u.bio FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.type = $2 AND l.user_in = $1 AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.num NULLS LAST, l.id`, [AI_APPS, INCLUDE]))
      .map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.bio || '', all: N(u.id) === ALL, service: SERVICES[N(u.id)] || null }));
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
    const out = { ai: true, connectable: !!app.service, all: app.all || undefined, who: app.service ? app.service.who : '', where: app.service ? app.service.where : '', following: false, connected: false, model: '' };
    if (!me) return out;
    const rows = await follows(q, me, app.id);
    out.following = rows.length > 0;
    if (app.service) { const h = await held(q, me, app.id); if (h) { out.connected = true; out.model = h.model; } }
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
    const model = got.models.includes(String(body.model || '')) ? String(body.model) : got.first;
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
    return { ok: true, app: app.handle, model: h.model, models: got.models.slice(0, 60) };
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

  // The user that stands for one exact model: found by its handle, or written under the app's list of versions the first
  // time that model answers (the list itself is written under the app when the ledger has none).
  async function modelUser(site, app, model) {
    const tidy = model.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(''), handle = ((tidy.toLowerCase().startsWith(app.handle.toLowerCase()) ? '' : app.handle) + tidy).slice(0, 55);
    return write(async run => {
      // the ledger may hold this model already, under a handle of its own choosing: it is known by its name, in the app's list of versions
      const [known] = await run(`SELECT u.id, u.handle FROM mench.users u JOIN mench.links l ON l.user_out = u.id AND l.type = $3 AND l.post_in IS NULL AND l.post_out IS NULL
        JOIN mench.users v ON v.id = l.user_in WHERE lower(v.handle) = lower($1) AND lower(u.name) = lower($2) ORDER BY u.id LIMIT 1`, [app.handle + 'Versions', model, INCLUDE]);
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
      const [{ id }] = await run(`SELECT mench.append($1, $2, $3, p_value => $4) AS id`, [site.id, app.id, USER, '@' + handle + '\n' + (app.cover || 'far fa-robot') + '\n' + model.slice(0, 120) + '\nThe model ' + model.slice(0, 120) + ' of ' + app.name + '. It answers posts that reference @' + app.handle + ', with the key of the member who asks.']);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [site.id, app.id, INCLUDE, list.id, id]);
      log('[ai] wrote @' + handle + ' under @' + listHandle);
      return { id: N(id), handle };
    });
  }

  // A post was published. If it references AI apps its author is connected to, each is asked, and each answer is
  // published as a public reply. Nothing is awaited by the reader: the replies arrive on the page when they are written.
  // Returns at once the handles that will answer.
  async function wake(site, me, post) {
    const t = await pub.types(q), kinds = t.kinds.find(k => k.key === MENTION_KIND).types.map(x => x.id), all = await apps();
    const named = new Set((await q(`SELECT DISTINCT user_in FROM mench.links WHERE post_in = $1 AND user_in = ANY($2) AND type = ANY($3) AND user_out IS NULL`, [post.id, all.map(a => a.id), kinds])).map(r => N(r.user_in)));
    if (!named.size) return [];
    const [p] = await q(`SELECT p.id, p.hashtag, p.body, p.creator, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE p.id = $1`, [post.id, LIMITS]);
    if (!p || N(p.creator) !== me.id || !p.open) return [];           // a post behind a limit is not answered in public
    const want = all.filter(a => a.service && (named.has(a.id) || named.has(ALL))), ready = [];
    for (const app of want) { const h = await held(q, me, app.id); if (h) ready.push({ app, h }); }
    if (!ready.length) return [];
    // what is asked: the post as its reader sees it, and before it the posts it replies to, oldest first
    const names = await pub.lookup(q, [p.body], []), say = body => pub.named(String(body || ''), names).trim();
    const thread = [];
    let at = p.id;
    for (let i = 0; i < 4; i++) {
      const [up] = await q(`SELECT b.id, b.body, u.handle FROM mench.links l JOIN mench.posts b ON b.id = l.post_out JOIN mench.users u ON u.id = b.creator WHERE l.post_in = $1 AND l.type = 31834 AND l.user_in IS NULL AND l.user_out IS NULL AND (${OPEN.replace('$L', '$2').replace(/p\.id/g, 'b.id')}) ORDER BY l.id LIMIT 1`, [at, LIMITS]);
      if (!up) break;
      const nm = await pub.lookup(q, [up.body], []);
      thread.unshift('@' + up.handle + ' wrote:\n' + pub.named(String(up.body || ''), nm).trim().slice(0, 3000)); at = up.id;
    }
    const question = (thread.length ? 'The conversation so far, oldest first:\n\n' + thread.join('\n\n') + '\n\nNow @' + me.handle + ' writes:\n' : '') + say(p.body).slice(0, 8000);
    for (const { app, h } of ready) {
      if (!within(asked, me.id, 30)) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: 'That is a lot of questions in one hour. Try again a little later' }); continue; }
      answer(site, me, p, app, h, question).catch(e => { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: 'The answer could not be written' }); log('[ai] answering #' + p.hashtag + ' failed: ' + String(e && e.message || e).slice(0, 200)); });
    }
    return ready.map(r => r.app.handle);
  }
  async function answer(site, me, p, app, h, question) {
    const system = 'You are ' + app.name + ' (model ' + h.model + '), answering a post on Mench, a public social network where every post is kept on an open ledger. @' + me.handle + ' referenced you in the post below and asked for your reply with their own API key. '
      + 'Your whole reply is published as a public reply under their post, under the name of your model. Answer the post directly and helpfully in plain text, in the language it is written in, in at most 250 words. No headings, no preamble, no sign-off.';
    const got = await app.service.ask(h.key, h.model, system, [{ role: 'user', content: question }]);
    if (got.error) { last.set(me.id + ':' + app.id, { ok: false, at: Date.now(), error: got.error }); log('[ai] @' + app.handle + ' did not answer #' + p.hashtag + ' for member ' + me.id); return; }
    // the answer is words, not references: an @ or # it contains must not wire the reply to users and posts, or make new ones
    const words = got.text.replace(/\r/g, '').trim().slice(0, 6000).replace(/([@#])(?=[A-Za-z0-9])/g, '$1​');
    const by = await modelUser(site, app, h.model);
    const t = await pub.types(q), reply = t.kinds.flatMap(k => k.types).find(x => x.id === 31834), mark = reply && /^[+\-!?:;.,|=_~^*]#$/.test(reply.mark || '') ? reply.mark : '+#';      // how the ledger writes a public reply
    const text = words + '\n' + mark + p.hashtag + '\n@' + me.handle + ' asked, with their own key';
    const done = await pub.publish(pool, q, { site, me: { id: by.id, admin: false }, text, hashtag: await pub.freeTag(q, pub.intentTag(words, words.split('\n')[0]).base) });
    last.set(me.id + ':' + app.id, { ok: true, at: Date.now(), post: done.hashtag });
    log('[ai] @' + by.handle + ' answered #' + p.hashtag + ' as #' + done.hashtag + ', asked by member ' + me.id);
    return done;
  }

  return { AI_APPS, Refuse, apps, state, stateOf, connect, models, setModel, disconnect, wake, SERVICES };
};
