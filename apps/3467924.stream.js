// @ts-check
// An AI model's answer, read while its maker writes it. What Mench is, in full: https://mench.com/about
'use strict';
/* A model that thinks before it writes can take minutes. Asked for its answer whole, nothing comes until the last word is
   written: Node gives up on a reply that has not begun within five minutes, and of an answer that ended for want of room, or
   was cut off on the way, nobody knows what it took. So every service is asked for its answer as a stream, and the pieces are
   put together here into the very reply that service gives when it is asked for one whole. Whoever reads it (apps/3467924.js) reads one
   shape, however it came.

     whole(shape)   puts the pieces of one service together: take(event) for each, done() for the reply.
                    Four shapes: claude (Anthropic's messages), openai (chat completions, which most services speak), responses (OpenAI's
                    newer one, in which it, xAI and Meta look things up), gemini
     events(body)   the events of a stream, one by one, as they arrive
     long(url, …)   one question. { status, data } as a plain call gives it. `data` is what had come where it broke off, so what
                    it took so far is known: status 0 and `cut: true`, with `late` where it was given up for taking too long. A service that answers with plain JSON is read as that.
                    `hears(text)`, where it is given, is handed the words so far each time more of them come */

/** the events of a stream: { event, data }, the data as it was sent @param {AsyncIterable<Uint8Array>} body */
async function* events(body) {
  const read = new TextDecoder(); let held = '';
  const parse = part => { let event = ''; const data = [];
    for (const line of part.split('\n')) { if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, '')); else if (line.startsWith('event:')) event = line.slice(6).trim(); }      // a line that begins with a colon is a service saying that it is still there
    return data.length ? { event, data: data.join('\n') } : null; };
  for await (const piece of body) {
    held += read.decode(piece, { stream: true });
    for (let m; (m = /\r?\n\r?\n/.exec(held));) { const one = parse(held.slice(0, m.index).replace(/\r/g, '')); held = held.slice(m.index + m[0].length); if (one) yield one; }
  }
  const last = parse((held + read.decode()).replace(/\r/g, '')); if (last) yield last;
}

/** What a piece may not take away: a count said earlier stands where a later piece leaves it out @param {any} had @param {any} more */
const counts = (had, more) => { const out = { ...(had || {}) }; for (const [k, v] of Object.entries(more || {})) if (v !== null && v !== undefined) out[k] = v; return out; };

const SHAPES = {
  // Anthropic: a message that begins, blocks that begin, grow and end, and what the message came to
  claude: () => {
    /** @type {any} */ let msg = null; let fault = null; const json = new Map();
    return {
      take(/** @type {any} */ e) {
        if (e.type === 'message_start') msg = { content: [], ...e.message, usage: counts(null, (e.message || {}).usage) };
        else if (e.type === 'error') fault = e;
        else if (!msg) return;
        else if (e.type === 'content_block_start') msg.content[e.index] = { ...e.content_block };
        else if (e.type === 'content_block_delta') { const b = msg.content[e.index] || (msg.content[e.index] = { type: 'text', text: '' }), d = e.delta || {};
          if (d.type === 'text_delta') b.text = (b.text || '') + d.text; else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + d.thinking; else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature;
          else if (d.type === 'citations_delta') b.citations = [...(b.citations || []), d.citation]; else if (d.type === 'input_json_delta') json.set(e.index, (json.get(e.index) || '') + d.partial_json); }
        else if (e.type === 'content_block_stop') { if (json.get(e.index)) try { msg.content[e.index].input = JSON.parse(json.get(e.index)); } catch (x) { /* a tool's words cut off: its block stands as it began */ } }
        else if (e.type === 'message_delta') { msg = { ...msg, ...(e.delta || {}), usage: counts(msg.usage, e.usage) }; }
      },
      text: () => msg ? msg.content.filter(Boolean).filter((/** @type {any} */ b) => b.type === 'text').map((/** @type {any} */ b) => b.text || '').join('') : '',
      done: () => ({ data: msg ? { ...msg, content: msg.content.filter(Boolean) } : fault, error: fault && fault.error })
    };
  },
  // Chat completions: a choice that grows, and what it all took with the last piece or after it
  openai: () => {
    let text = '', why = ''; const notes = /** @type {any[]} */ ([]); /** @type {any} */ let usage = null, first = null, fault = null;      // notes: the pages it cites, where it looked something up
    return {
      take(/** @type {any} */ e) {
        if (e.error) fault = e;
        first = first || e; if (e.usage) usage = counts(usage, e.usage);
        const c = (e.choices || [])[0]; if (!c) return;
        const d = c.delta || c.message || {}; if (typeof d.content === 'string') text += d.content; if (Array.isArray(d.annotations)) notes.push(...d.annotations); if (c.finish_reason) why = c.finish_reason;
      },
      text: () => text,
      done: () => ({ data: first ? { ...first, choices: [{ index: 0, message: { role: 'assistant', content: text, ...(notes.length ? { annotations: notes } : {}) }, finish_reason: why }], usage: usage || {} } : fault, error: fault && fault.error })
    };
  },
  // Responses: a reply of items (a thought, a look at the web, a message), each said whole once it is done, and all of it once more at the end
  responses: () => {
    const items = /** @type {any[]} */ ([]); /** @type {any} */ let last = null, fault = null;
    return {
      take(/** @type {any} */ e) {
        if (e.type === 'error' || e.error) fault = { error: e.error || e };
        if (e.response) last = e.response;
        else if (e.item) items[e.output_index || 0] = e.item;
        else if (e.type === 'response.output_text.delta') { const i = items[e.output_index || 0] || (items[e.output_index || 0] = { type: 'message' }), parts = i.content || (i.content = []), at = e.content_index || 0; parts[at] = { type: 'output_text', annotations: [], ...parts[at], text: ((parts[at] || {}).text || '') + e.delta }; }
      },
      text: () => items.filter(i => i && i.type === 'message').flatMap(i => i.content || []).map(c => (c && c.text) || '').join(''),
      done: () => ({ data: last || items.length ? { ...last, output: last && (last.output || []).length ? last.output : items.filter(Boolean) } : fault, error: (last && last.error) || (fault && fault.error) })
    };
  },
  // Gemini: a reply in parts, each piece a reply of its own, and the count so far with every one
  gemini: () => {
    const parts = /** @type {any[]} */ ([]); let why = ''; /** @type {any} */ let usage = null, first = null, fault = null, opened = null;      // opened: the addresses it read
    return {
      take(/** @type {any} */ e) {
        if (e.error) fault = e;
        first = first || e; if (e.usageMetadata) usage = counts(usage, e.usageMetadata);
        const c = (e.candidates || [])[0]; if (!c) return;
        parts.push(...((c.content || {}).parts || [])); if (c.finishReason) why = c.finishReason; if (c.urlContextMetadata) opened = c.urlContextMetadata;
      },
      text: () => parts.filter(p => !p.thought).map(p => p.text || '').join(''),
      done: () => ({ data: first ? { ...first, candidates: [{ content: { role: 'model', parts }, finishReason: why, ...(opened ? { urlContextMetadata: opened } : {}) }], usageMetadata: usage || {} } : fault, error: fault && fault.error })
    };
  }
};
/** @typedef {'claude' | 'openai' | 'responses' | 'gemini'} Shape */
/** @param {Shape} shape */
const whole = shape => SHAPES[shape]();

/** the status a fault said in the middle of a stream is read as: its own number, or the one its code stands for */
const CODES = /** @type {Record<string, number>} */ ({ overloaded_error: 529, rate_limit_error: 429, rate_limit_exceeded: 429, RESOURCE_EXHAUSTED: 429, UNAVAILABLE: 503 });
const statusOf = (/** @type {any} */ f) => { const n = Number(f && (f.status || f.code)); return n >= 400 && n < 600 ? n : CODES[(f || {}).type] || CODES[(f || {}).status] || CODES[(f || {}).code] || 500; };

/** @param {string} url @param {{ headers?: Record<string, string>, body: any, ms?: number, shape: Shape, hears?: (text: string) => void }} o
    @returns {Promise<{ status: number, data: any, cut?: boolean, late?: boolean }>} */
async function long(url, { headers = {}, body, ms = 600000, shape, hears }) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms), made = whole(shape); let status = 0, begun = false;
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/event-stream, application/json', ...headers }, body: JSON.stringify(body), signal: stop.signal });
    status = res.status;
    if (status !== 200 || !res.body || !String(res.headers.get('content-type') || '').toLowerCase().includes('text/event-stream')) { let data = null; try { data = await res.json(); } catch (e) { /* not JSON: the status says enough */ } return { status, data }; }
    begun = true; let said = '';
    for await (const e of events(/** @type {any} */ (res.body))) {
      if (e.data === '[DONE]') break;
      let piece = null; try { piece = JSON.parse(e.data); } catch (x) { continue; }
      made.take(piece);
      if (hears) { const now = made.text(); if (now !== said) { said = now; try { hears(now); } catch (x) { /* who listens does not stop who writes */ } } }
    }
    const { data, error } = made.done();
    return !error ? { status: data ? 200 : 500, data } : made.text().trim() ? { status: 0, data, cut: true } : { status: statusOf(error), data };      // (a fault after some words: it broke off there)
  } catch (e) { return begun ? { status: 0, data: made.done().data, cut: true, ...(stop.signal.aborted ? { late: true } : {}) } : { status: 0, data: null }; }
  finally { clearTimeout(timer); }
}

module.exports = { events, whole, long, statusOf };
