/* My Data: "import data from any other model company, such as Claude or ChatGPT, into MENCH ... export all their MENCH data in
   that same format into another LLM company."

   This file reads the files other AI services hand their members, and writes files those services take in. It runs in
   the member's own browser: a file is opened where it lies, one conversation at a time, so an export of hundreds of
   megabytes is never held whole in memory and never sent whole to the server. The same code runs in Node for its tests
   (apps/7663199.browser.test.js). No word a reader sees is written here: the page says everything (the page's code, the My Data view).

   What it reads, each by its own shape and never by its file name alone:
     ChatGPT   conversations.json, or conversations-000.json and on: each conversation a tree of messages (`mapping`),
               read along the branch its member last saw (`current_node`). From OpenAI's Privacy Portal the same files, in a .zip inside the .zip
     Claude    a list of downloads (manifest.json) and a .zip for each part: conversations.json, each conversation a list (`chat_messages`) with
               its edits and retries in it, read along the newest; projects/<id>.json, a project each; memories/<id>.json, what it keeps of
               its member as text (`conversations_memory`, `project_memories`) and as files (`memory_files`). Before that autumn one .zip, with
               projects.json and memories.json
     Grok      prod-grok-backend.json: { conversations: [{ conversation, responses: [{ response }] }] }
     Gemini    Google Takeout, My Activity, Gemini Apps, as JSON: one record a prompt with its answer, by time and not
               by chat, so a day's records are kept together as one conversation
     any       a list of { messages: [{ role, content }] }, the shape most tools write

   Several files are read as one: the parts of an export, chosen together. What is in them and is not read is said by its kind (`left`).

   Every conversation comes out the same: { id, title, at, updated, model, messages: [{ r: 'u' | 'a', t, at }] }, times in
   milliseconds, and no message longer than an intent holds. What a service remembers comes out as lines under their headings (sections). */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.MenchData = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX_PIECE = 12000;                                  // the most characters of a message one intent holds: a longer one goes on in the next intent
  const MAX_TURNS = 400;                                    // the most intents one conversation leads to: a longer one goes on as a further part
  const KEYS = ['conversations', 'chats', 'threads'];       // where a file that is one object keeps its list

  /* ---------- a .zip, opened where it lies ---------- */
  const view = async (blob, from, to) => new DataView(await blob.slice(from, to).arrayBuffer());
  const big = (v, at) => Number(v.getBigUint64(at, true));
  // The files in a .zip: [{ name, method, size, packed, at, locked }]. Read from its directory at the end, so nothing is unpacked.
  async function zipList(blob) {
    const size = blob.size;
    if (size < 22) throw Object.assign(new Error('not a zip'), { code: 'zip' });
    const span = Math.min(size, 66000), tail = await view(blob, size - span, size);
    let e = -1;
    for (let i = span - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw Object.assign(new Error('not a zip'), { code: 'zip' });
    let count = tail.getUint16(e + 10, true), dirSize = tail.getUint32(e + 12, true), dirAt = tail.getUint32(e + 16, true);
    if (count === 0xFFFF || dirSize === 0xFFFFFFFF || dirAt === 0xFFFFFFFF) {      // a large archive says these in a record of its own
      const l = e - 20;
      if (l < 0 || tail.getUint32(l, true) !== 0x07064b50) throw Object.assign(new Error('not a zip'), { code: 'zip' });
      const at64 = big(tail, l + 8), r = await view(blob, at64, at64 + 56);
      if (r.byteLength < 56 || r.getUint32(0, true) !== 0x06064b50) throw Object.assign(new Error('not a zip'), { code: 'zip' });
      count = big(r, 32); dirSize = big(r, 40); dirAt = big(r, 48);
    }
    if (dirSize > 200 * 1024 * 1024 || dirAt + dirSize > size) throw Object.assign(new Error('not a zip'), { code: 'zip' });
    const d = await view(blob, dirAt, dirAt + dirSize), text = new TextDecoder('utf-8'), out = [];
    for (let p = 0, n = 0; n < count && p + 46 <= d.byteLength; n++) {
      if (d.getUint32(p, true) !== 0x02014b50) break;
      const flags = d.getUint16(p + 8, true), method = d.getUint16(p + 10, true), nameLen = d.getUint16(p + 28, true), extraLen = d.getUint16(p + 30, true), noteLen = d.getUint16(p + 32, true);
      let packed = d.getUint32(p + 20, true), whole = d.getUint32(p + 24, true), at = d.getUint32(p + 42, true);
      const name = text.decode(new Uint8Array(d.buffer, d.byteOffset + p + 46, nameLen));
      for (let x = p + 46 + nameLen, end = x + extraLen; x + 4 <= end;) {         // sizes past four gigabytes: in order, each only where its own field is all ones
        const id = d.getUint16(x, true), len = d.getUint16(x + 2, true);
        if (id === 1) { let y = x + 4;
          if (whole === 0xFFFFFFFF && y + 8 <= end) { whole = big(d, y); y += 8; }
          if (packed === 0xFFFFFFFF && y + 8 <= end) { packed = big(d, y); y += 8; }
          if (at === 0xFFFFFFFF && y + 8 <= end) at = big(d, y); }
        x += 4 + len;
      }
      out.push({ name, method, size: whole, packed, at, locked: !!(flags & 1) });
      p += 46 + nameLen + extraLen + noteLen;
    }
    return out;
  }
  // One file of a .zip as a stream of its bytes, unpacked as it is read.
  async function zipStream(blob, entry) {
    if (entry.locked) throw Object.assign(new Error('locked'), { code: 'locked' });
    const h = await view(blob, entry.at, entry.at + 30);
    if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw Object.assign(new Error('not a zip'), { code: 'zip' });
    const start = entry.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = blob.slice(start, start + entry.packed).stream();
    if (entry.method === 0) return raw;
    if (entry.method !== 8) throw Object.assign(new Error('packed in a way this page does not read'), { code: 'method' });
    if (typeof DecompressionStream === 'undefined') throw Object.assign(new Error('this browser cannot unpack a zip'), { code: 'inflate' });
    return raw.pipeThrough(new DecompressionStream('deflate-raw'));
  }
  // A .zip written with nothing packed: files: [{ name, bytes (Uint8Array), at (ms) }]. The parts of it, for a Blob.
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zipStore(files) {
    const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
    for (const f of files) {
      const name = enc.encode(f.name), d = new Date(f.at || Date.now()), crc = crc32(f.bytes);
      const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
      if (f.bytes.length >= 0xFFFFFFFF || at >= 0xFFFFFFFF) throw new Error('too large for one zip');
      const head = new DataView(new ArrayBuffer(30));
      head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x0800, true); head.setUint16(8, 0, true); head.setUint16(10, time, true); head.setUint16(12, date, true);
      head.setUint32(14, crc, true); head.setUint32(18, f.bytes.length, true); head.setUint32(22, f.bytes.length, true); head.setUint16(26, name.length, true); head.setUint16(28, 0, true);
      const line = new DataView(new ArrayBuffer(46));
      line.setUint32(0, 0x02014b50, true); line.setUint16(4, 20, true); line.setUint16(6, 20, true); line.setUint16(8, 0x0800, true); line.setUint16(10, 0, true); line.setUint16(12, time, true); line.setUint16(14, date, true);
      line.setUint32(16, crc, true); line.setUint32(20, f.bytes.length, true); line.setUint32(24, f.bytes.length, true); line.setUint16(28, name.length, true); line.setUint32(42, at, true);
      parts.push(new Uint8Array(head.buffer), name, f.bytes); dir.push(new Uint8Array(line.buffer), name);
      at += 30 + name.length + f.bytes.length;
    }
    const dirSize = dir.reduce((n, b) => n + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, dirSize, true); end.setUint32(16, at, true);
    return [...parts, ...dir, new Uint8Array(end.buffer)];
  }

  /* ---------- a list in a JSON file, one element at a time ---------- */
  // Each element of the list a JSON file holds, parsed and handed over as soon as it is whole: the file's own top list,
  // or the list under one of `keys` in its top object. The rest of the file is passed over without being kept.
  // Answers { items, bad, key, list }: how many were handed over, how many could not be read, where the list was.
  async function eachOf(stream, keys, onItem) {
    const reader = stream.getReader(), dec = new TextDecoder('utf-8'), want = new Set(keys || []);
    let depth = 0, inStr = false, esc = false, done = false, el = -1, cap = null, topObject = false, key = null, keyBuf = null, colon = false, found = '', items = 0, bad = 0;
    const emit = async text => { let v; try { v = JSON.parse(text); } catch (e) { bad++; return; } items++; await onItem(v, found); };
    try { for (;;) {
      const r = await reader.read(), s = r.done ? dec.decode() : dec.decode(r.value, { stream: true }), len = s.length;
      let i = 0, from = cap ? 0 : -1;
      if (esc && len) { i = 1; esc = false; }               // the character a backslash at the end of the last piece stood before
      while (i < len && !done) {
        if (inStr) {                                         // inside a string nothing counts but its end
          const a = s.indexOf('"', i), b = s.indexOf('\\', i);
          if (b >= 0 && (a < 0 || b < a)) { keyBuf = null; if (b + 1 >= len) { esc = true; i = len; } else i = b + 2; continue; }
          if (a < 0) { if (keyBuf !== null) { keyBuf += s.slice(i); if (keyBuf.length > 200) keyBuf = null; } i = len; continue; }
          if (keyBuf !== null) { key = keyBuf + s.slice(i, a); keyBuf = null; }
          inStr = false; i = a + 1; continue;
        }
        const c = s.charCodeAt(i);
        if (c === 34) { inStr = true; if (el < 0 && depth === 1 && topObject) { keyBuf = ''; key = null; colon = false; } i++; continue; }
        if (c === 123 || c === 91) {
          if (el >= 0) { if (depth === el && cap === null) { cap = []; from = i; } }
          else if (depth === 0) { if (c === 91) el = 1; else topObject = true; }
          else if (depth === 1 && topObject && c === 91 && colon && key !== null && want.has(key)) { el = 2; found = key; }
          depth++; key = null; colon = false; i++; continue;
        }
        if (c === 125 || c === 93) {
          depth--;
          if (cap !== null && depth === el) { cap.push(s.slice(from, i + 1)); const text = cap.join(''); cap = null; from = -1; i++; await emit(text); continue; }
          if (el >= 0 && cap === null && depth < el) done = true;      // the list itself has ended
          i++; continue;
        }
        if (el < 0 && depth === 1) { if (c === 58) colon = key !== null; else if (c === 44) { key = null; colon = false; } }
        i++;
      }
      if (cap !== null && from >= 0 && !done) cap.push(s.slice(from));
      if (r.done || done) break;
    } } finally { try { await reader.cancel(); } catch (e) { /* read to its end already */ } }      // also when whoever is handed the elements gives up part-way
    return { items, bad, key: found, list: el >= 0 };
  }

  /* ---------- words: tidied, and never longer than an intent holds ---------- */
  const when = v => {                                        // a time, however it was written, as milliseconds; 0 for none
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return !isFinite(v) || v <= 0 ? 0 : v > 1e11 ? Math.round(v) : Math.round(v * 1000);
    if (typeof v === 'string') { if (/^\d{9,16}(\.\d+)?$/.test(v)) return when(Number(v)); const t = Date.parse(v); return isFinite(t) ? t : 0; }
    if (typeof v === 'object') { if ('$date' in v) return when(v.$date); if ('$numberLong' in v) return when(Number(v.$numberLong)); if ('seconds' in v) return when(Number(v.seconds)); }
    return 0;
  };
  const tidy = t => String(t === null || t === undefined ? '' : t).replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  const oneLine = (t, most) => tidy(t).replace(/\s+/g, ' ').slice(0, most || 140).trim();
  // A long text as pieces no longer than `most`, cut where a paragraph ends, else a line, else a word. A piece that ends
  // inside a block of code closes it, and the next opens it again, so each reads right on its own.
  function pieces(text, most) {
    most = most || MAX_PIECE; const out = []; let rest = tidy(text), open = false;
    while (rest.length > most) {
      const span = rest.slice(0, most), least = Math.floor(most * 0.5);
      let cut = span.lastIndexOf('\n\n'); if (cut < least) cut = span.lastIndexOf('\n'); if (cut < least) cut = span.lastIndexOf(' '); if (cut < least) cut = most;
      let part = rest.slice(0, cut).replace(/\s+$/, ''); rest = rest.slice(cut).replace(/^\s+/, '');
      if (open) part = '```\n' + part;
      open = ((part.match(/^[ \t]*(```|~~~)/gm) || []).length % 2) === 1;
      if (open) part += '\n```';
      out.push(part);
    }
    if (rest || !out.length) out.push(open ? '```\n' + rest : rest);
    return out.filter(Boolean);
  }
  // A page of HTML as plain words: what Takeout writes an answer as.
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const plain = html => tidy(String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<pre[^>]*>/gi, '\n```\n').replace(/<\/pre>/gi, '\n```\n').replace(/<\/li>\s*<li[^>]*>/gi, '\n- ').replace(/<li[^>]*>/gi, '\n- ').replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|ul|ol|table|blockquote)>/gi, '\n').replace(/<h[1-6][^>]*>/gi, '\n').replace(/<\/t[dh]>/gi, ' ').replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (m, n) => { try { return String.fromCodePoint(Number(n)); } catch (e) { return ''; } }).replace(/&#x([0-9a-f]+);/gi, (m, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch (e) { return ''; } })
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] === undefined ? m : ENT[n.toLowerCase()]).replace(/\n[ \t]*\n(?=- )/g, (m, at, all) => /(^|\n)- [^\n]*$/.test(all.slice(0, at)) ? '\n' : m));
  // a name for a thing that has none of its own: the same words always give the same name
  function nameOf(text) {
    let a = 0x811c9dc5, b = 0x01000193, c = 0x9e3779b9, d = 0x85ebca6b; const s = String(text);
    for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); a = Math.imul(a ^ k, 16777619); b = Math.imul(b + k, 0x5bd1e995) ^ (b >>> 13); c = Math.imul(c ^ (k + i), 0x27d4eb2f); d = (Math.imul(d, 31) + k) | 0; }
    const hex = [a, b, c, d].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-4' + hex.slice(13, 16) + '-a' + hex.slice(17, 20) + '-' + hex.slice(20, 32);
  }

  /* ---------- each service's own shape, read into the one shape ---------- */
  const CITE = /[ \t]?(?:\ue200[^\ue201]*\ue201|[\ue200-\ue206]|【\d+[:†][^】]*】)/g;      // the marks ChatGPT leaves where it cited a page
  function fromChatGPT(c) {
    const map = c.mapping && typeof c.mapping === 'object' ? c.mapping : {};
    let at = c.current_node && map[c.current_node] ? c.current_node : null;
    if (!at) { let newest = -1; const above = new Set(Object.values(map).map(n => n && n.parent).filter(Boolean));      // no branch named: the newest message that nothing follows (since autumn 2026 a message says only what stands above it)
      for (const id of Object.keys(map)) { const n = map[id]; if (n && n.message && !above.has(id)) { const t = when(n.message.create_time); if (t >= newest) { newest = t; at = id; } } } }
    const line = [], seen = new Set();
    while (at && map[at] && !seen.has(at)) { seen.add(at); line.push(map[at]); at = map[at].parent; }
    line.reverse();
    const out = [], extra = {}, models = new Map();
    for (const n of line) {
      const m = n.message; if (!m || !m.author) continue;
      const role = m.author.role, ct = m.content || {}, meta = m.metadata || {};
      if (ct.content_type === 'user_editable_context') { if (ct.user_profile) extra.about = tidy(ct.user_profile); if (ct.user_instructions) extra.instructions = tidy(ct.user_instructions); continue; }
      if (ct.content_type === 'model_editable_context') { if (ct.model_set_context) extra.memory = tidy(ct.model_set_context); continue; }
      if (role !== 'user' && role !== 'assistant') continue;                       // what the service told itself, and what its tools answered
      if (meta.is_visually_hidden_from_conversation) continue;
      if (role === 'assistant' && m.recipient && m.recipient !== 'all') continue;  // a call to a tool, not words for a reader
      let text = '';
      if (ct.content_type === 'text' || ct.content_type === 'multimodal_text') text = (Array.isArray(ct.parts) ? ct.parts : []).map(p => typeof p === 'string' ? p : !p ? '' : p.content_type === 'image_asset_pointer' ? '[image]' : typeof p.text === 'string' ? p.text : '').filter(Boolean).join('\n');
      else if (ct.content_type === 'code' && typeof ct.text === 'string') text = '```' + (ct.language && ct.language !== 'unknown' ? ct.language : '') + '\n' + ct.text + '\n```';
      else continue;
      text = tidy(text.replace(CITE, ''));
      if (!text) continue;
      const r = role === 'user' ? 'u' : 'a', t = when(m.create_time), last = out[out.length - 1];
      if (r === 'a' && meta.model_slug) models.set(meta.model_slug, (models.get(meta.model_slug) || 0) + 1);
      if (last && last.r === r && r === 'a' && last.t.length + text.length + 2 <= MAX_PIECE) last.t += '\n\n' + text;      // one answer the service wrote in several parts
      else out.push({ r, t: text, at: t });
    }
    const model = [...models.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || c.default_model_slug || '';
    return { provider: 'chatgpt', id: String(c.conversation_id || c.id || ''), title: oneLine(c.title), at: when(c.create_time), updated: when(c.update_time) || when(c.create_time), model: String(model || ''), messages: out, extra };
  }
  const NO_BLOCK = /```\s*\n?This block is not supported on your current device yet\.\s*\n?```/g;
  // An edit or a retry stands in the list beside what it took the place of. Its newest message and all that stand above it are the
  // conversation as its member last saw it; where one of them cannot be found, the list is taken as it stands.
  function newestBranch(list) {
    const by = new Map(list.map(m => [m.uuid, m])), root = id => !id || /^0{8}-/.test(id); if (by.has(undefined) || !list.some(m => m.parent_message_uuid)) return list;
    const above = list.map(m => m.parent_message_uuid).filter(id => !root(id)); if (above.length === new Set(above).size && list.filter(m => root(m.parent_message_uuid)).length < 2) return list;      // nothing was written twice
    const line = []; let at = list.reduce((a, m) => (when(m.created_at) >= when(a.created_at) ? m : a), list[0]);
    while (at && !line.includes(at)) { line.push(at); if (root(at.parent_message_uuid)) return line.reverse(); at = by.get(at.parent_message_uuid); }
    return list;
  }
  function fromClaude(c) {
    const out = [];
    for (const m of newestBranch((Array.isArray(c.chat_messages) ? c.chat_messages : []).filter(Boolean))) {
      const blocks = Array.isArray(m.content) ? m.content.filter(x => x && x.type === 'text' && typeof x.text === 'string').map(x => x.text) : [];
      let text = blocks.length ? blocks.join('\n\n') : typeof m.text === 'string' ? m.text : '';
      text = tidy(text.replace(NO_BLOCK, ''));
      const held = [...(Array.isArray(m.attachments) ? m.attachments : []), ...(Array.isArray(m.files) ? m.files : [])].map(f => f && (f.file_name || f.name)).filter(Boolean).slice(0, 12);
      if (held.length) text = (text ? text + '\n\n' : '') + held.map(n => '[' + oneLine(n, 120) + ']').join(' ');
      if (!text) continue;
      out.push({ r: /^(human|user)$/i.test(String(m.sender || m.role || '')) ? 'u' : 'a', t: text, at: when(m.created_at) });
    }
    return { provider: 'claude', id: String(c.uuid || c.id || ''), title: oneLine(c.name || c.title), at: when(c.created_at), updated: when(c.updated_at) || when(c.created_at), model: String(c.model || ''), summary: tidy(c.summary || '').slice(0, 1500), messages: out, extra: {} };
  }
  function fromGrok(x) {
    const c = x.conversation && typeof x.conversation === 'object' ? x.conversation : x, list = Array.isArray(x.responses) ? x.responses : Array.isArray(c.responses) ? c.responses : [];
    const out = [], models = new Map();
    for (const item of list) {
      const m = item && item.response && typeof item.response === 'object' ? item.response : item;
      if (!m || typeof m.message !== 'string') continue;
      const text = tidy(m.message); if (!text) continue;
      const r = /human|user/i.test(String(m.sender || '')) ? 'u' : 'a';
      if (r === 'a' && m.model) models.set(m.model, (models.get(m.model) || 0) + 1);
      out.push({ r, t: text, at: when(m.create_time) });
    }
    if (out.length > 1 && out.every(m => m.at)) out.sort((a, b) => a.at - b.at);      // (a sort keeps the order of equal times)
    return { provider: 'grok', id: String(c.id || c.conversation_id || c._id || ''), title: oneLine(c.title), at: when(c.create_time) || (out[0] ? out[0].at : 0), updated: when(c.modify_time) || when(c.update_time) || 0,
      model: String([...models.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0])[0] || ''), messages: out, extra: {} };
  }
  // the shape most tools write: { title, messages: [{ role, content }] }, content a text or a list of parts
  function fromAny(c) {
    const out = [];
    for (const m of Array.isArray(c.messages) ? c.messages : []) {
      if (!m) continue;
      const role = String(m.role || m.sender || m.author || '').toLowerCase();
      if (!/^(user|human|assistant|ai|model|bot)$/.test(role)) continue;
      const text = tidy(typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map(p => typeof p === 'string' ? p : p && typeof p.text === 'string' ? p.text : '').filter(Boolean).join('\n\n') : typeof m.text === 'string' ? m.text : '');
      if (!text) continue;
      out.push({ r: /^(user|human)$/.test(role) ? 'u' : 'a', t: text, at: when(m.created_at || m.create_time || m.timestamp || m.time) });
    }
    const id = String(c.id || c.uuid || c.conversation_id || '');
    return { provider: 'other', id: id || nameOf(out.slice(0, 4).map(m => m.r + m.t.slice(0, 400)).join('\n')), title: oneLine(c.title || c.name), at: when(c.created_at || c.create_time || c.timestamp) || (out[0] ? out[0].at : 0), updated: when(c.updated_at || c.update_time) || 0, model: String(c.model || ''), messages: out, extra: {} };
  }
  // What a line of Takeout's activity begins with, as the ledger lists it (theirwords.js) and the page hands it over: `of` names Gemini, `asked` begins a prompt, `other` a line about a setting or a rating
  let SAYS = { of: [], asked: [], other: [] };
  const says = words => { SAYS = { ...SAYS, ...words }; }, begins = (t, list) => list.find(w => (t.toLowerCase() + ' ').startsWith(w + ' ')) || '';
  // One record of Takeout's Gemini Apps activity: a prompt, and the answer as a page of HTML. Null for a record that is neither.
  function geminiRecord(x) {
    const mine = [x.header, ...(Array.isArray(x.products) ? x.products : [])].some(v => SAYS.of.some(w => String(v || '').toLowerCase().includes(w)));
    if (!mine || typeof x.title !== 'string') return null;
    const asked = tidy(x.title.slice(begins(x.title, SAYS.asked).length)), html = (Array.isArray(x.safeHtmlItem) ? x.safeHtmlItem : []).map(h => h && h.html).filter(Boolean).join('\n'), answer = plain(html), at = when(x.time);
    if (!asked || !at || (!answer && begins(x.title, SAYS.other))) return null;      // a line about a setting or a rating, not a prompt
    return { at, asked, answer };
  }
  // A day of those records as one conversation, oldest first. `zone`: minutes east of Greenwich, for which day a record falls on.
  function geminiDays(records, zone) {
    const off = (Number(zone) || 0) * 60000, days = new Map();
    for (const r of records) { const day = new Date(r.at + off).toISOString().slice(0, 10); if (!days.has(day)) days.set(day, []); days.get(day).push(r); }
    return [...days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([day, list]) => {
      list.sort((a, b) => a.at - b.at);
      const messages = []; for (const r of list) { messages.push({ r: 'u', t: r.asked, at: r.at }); if (r.answer) messages.push({ r: 'a', t: r.answer, at: r.at }); }
      return { provider: 'gemini', id: 'day:' + day, day, title: '', at: list[0].at, updated: list[list.length - 1].at, model: '', messages, extra: {} };
    });
  }
  // Which service wrote this element of a list: 'chatgpt', 'claude', 'grok', 'gemini' (one activity record), 'other', or '' for none of them.
  const kindOf = x => !x || typeof x !== 'object' ? '' : x.mapping && typeof x.mapping === 'object' ? 'chatgpt' : Array.isArray(x.chat_messages) ? 'claude'
    : (x.conversation && Array.isArray(x.responses)) || (Array.isArray(x.responses) && x.responses.some(r => r && (r.response || typeof r.message === 'string'))) ? 'grok'
    : typeof x.title === 'string' && x.time && (x.header || x.products) ? 'gemini' : Array.isArray(x.messages) ? 'other' : '';
  const READ = { chatgpt: fromChatGPT, claude: fromClaude, grok: fromGrok, other: fromAny };

  // A conversation as it is brought in: every message cut to what an intent holds, and a long one as parts of MAX_TURNS intents,
  // each a conversation of its own with the same name and a number: [{ ...conv, id, part, messages }]. The cut is the same
  // every time, so a conversation that has grown since it was brought in is continued where it stood.
  function parts(conv) {
    const cut = [];
    for (const m of conv.messages) for (const t of pieces(m.t)) cut.push({ r: m.r, t, at: m.at });
    const out = [];
    for (let i = 0, n = 1; i < cut.length || !out.length; i += MAX_TURNS, n++) { out.push({ ...conv, id: n === 1 ? conv.id : conv.id + '~' + n, part: n, messages: cut.slice(i, i + MAX_TURNS) }); if (!cut.length) break; }
    return out;
  }

  /* ---------- the files a member chose: what is in them ---------- */
  const isZip = async file => { const v = await view(file, 0, 4); return v.byteLength === 4 && v.getUint32(0, true) === 0x04034b50; };
  // What a file of an export is, by where it stands in it. 'chats', 'projects' and 'memories' are read; a .zip is opened in its turn; '' only says which files there are.
  // Any other is left out, and the page says so: 'page' is the chats once more, as a page to read
  const READS = ['projects', 'memories', 'chats'];
  const WHAT = [['artifacts', /(^|\/)artifacts\//], ['designs', /(^|\/)design_chats?([/.]|-)/], ['recaps', /(^|\/)reflections\//], ['routines', /(^|\/)claude_code_cloud\//],
    ['chats', /(^|\/)(conversations([-_]\d+)?|prod-grok-backend|my ?activity)\.json$/], ['projects', /(^|\/)projects(\/[^/]+)?\.json$/], ['memories', /(^|\/)(memory|memories(\/[^/]+)?)\.json$/], ['zip', /\.zip$/],
    ['', /(^|\/)[^/]*(manifest|asset_file_names)[^/]*\.json$/], ['account', /(^|\/)(users?|user_settings|login_history)\.json$/], ['ratings', /(^|\/)(message_feedback|model_comparisons)\.json$/], ['page', /(^|\/)(chat|index)\.html$/],
    ['files', /\.(dat|png|jpe?g|gif|webp|heic|svg|bmp|pdf|docx?|xlsx?|pptx?|csv|txt|md|mp3|mp4|m4a|mov|wav|ogg|webm|zip)$/]];
  const whatIs = name => (WHAT.find(x => x[1].test(String(name || '').toLowerCase())) || ['other'])[0];
  // a .zip that lies in a .zip: where it was stored as it is, it is read where it lies, and only a packed one is unpacked first
  async function inside(blob, e) {
    if (e.locked || e.method !== 0) return new Response(await zipStream(blob, e)).blob();
    const h = await view(blob, e.at, e.at + 30), start = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); return blob.slice(start, start + e.packed);
  }
  /* What one file holds that this page reads, or several chosen together: { zip, sources: [{ name, role, size, open() }], names, html, left, links, lists }. role: 'projects', 'memories' or 'chats', read in that order.
       left     what is in them and is not read: [{ kind, n, names: the first few }]
       links    where one of them is a list of downloads and not the data: [{ name, url }], an address only where it is the service's own; `lists`: the names of such files
       html     they hold Takeout's activity as a page and not as JSON, which is not read */
  async function open(given) {
    const files = (Array.isArray(given) ? given : [given]).slice().sort((a, b) => (String(a.name) < String(b.name) ? -1 : 1)), out = { zip: false, sources: [], names: 0, html: false, left: [], links: [], lists: [] }, left = new Map(), rest = []; let page = false, within = 0;
    const leave = (name, kind) => { if (!kind) return; const l = left.get(kind) || { kind, n: 0, of: new Set(), names: [] }, one = kind === 'artifacts' ? (/artifacts\/([^/]+)/i.exec(name) || [])[1] || name : name;
      left.set(kind, l); if (l.of.has(one)) return; l.of.add(one); l.n++; if (l.names.length < 5) l.names.push(String(name).split('/').pop()); };
    async function bare(file, name) {
      const head = new TextDecoder('utf-8').decode(new Uint8Array(await file.slice(0, 65536).arrayBuffer())).replace(/^\ufeff/, '').trimStart(), says = k => new RegExp('"(' + k + ')"\\s*:').test(head); let what = whatIs(name); out.names++;
      if (head[0] !== '[' && head[0] !== '{') { if (/^(<!doctype|<html)/i.test(head)) page = true; else leave(name, what === 'other' ? 'files' : what); return; }
      if (says('data_files') && file.size < 4e6) { let m = null; try { m = JSON.parse(await file.text()); } catch (e) { /* not the list after all */ }
        if (m && Array.isArray(m.data_files)) { out.links.push(...m.data_files.filter(Boolean).map(d => ({ name: oneLine(d.filename || d.category, 80), url: /^https:\/\/([a-z0-9-]+\.)*(claude\.ai|claude\.com|anthropic\.com)\//i.test(d.export_url || '') ? String(d.export_url) : '' })).filter(d => d.name)); out.lists.push(name); return; } }
      if (!READS.includes(what)) { if (what && what !== 'other') return leave(name, what); what = says('conversations_memory|memory_files|project_memories') ? 'memories' : says('prompt_template') && !says('chat_messages') ? 'projects' : 'chats'; }      // a file by another name: read by its shape
      out.sources.push({ name, role: what, size: file.size, open: async () => file.stream() });
    }
    async function look(file, name, deep) {
      if (!(await isZip(file))) return bare(file, name);
      out.zip = true;
      for (const e of await zipList(file)) {
        if (!e.size || /\/$/.test(e.name) || /(^|\/)(__MACOSX\/|\._)/.test(e.name)) continue;
        const what = whatIs(e.name), src = { name: e.name, role: what, size: e.size, open: () => zipStream(file, e) };
        if (what === 'zip' && deep < 3 && within < 60) { within++; try { await look(await inside(file, e), e.name, deep + 1); continue; } catch (err) { /* one of the member's own files, that this page cannot open */ } }
        out.names++;
        if (READS.includes(what)) out.sources.push(src); else if (/my ?activity\.html$/i.test(e.name)) page = true; else if (what === 'other' && /\.json$/i.test(e.name)) rest.push(src); else leave(e.name, what === 'zip' ? 'files' : what);
      }
    }
    for (const f of files) await look(f, f.name || 'file.json', 0);
    const guess = out.sources.length ? [] : rest.sort((a, b) => b.size - a.size).splice(0, 40);      // nothing under a name that is known: the largest are read by their shape
    out.sources.push(...guess.map(s => ({ ...s, role: 'chats' }))); rest.forEach(s => leave(s.name, 'other'));
    out.sources = out.sources.map((s, i) => [READS.indexOf(s.role), s.name, i, s]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] - b[2])).map(x => x[3]);
    out.html = page && !out.sources.length; out.left = [...left.values()].map(({ of, ...l }) => l);
    return out;
  }
  /* What a service keeps of its member, under the headings it keeps it by: [{ title, lines: [{ t, guess }] }]. A line is a point of a list or a paragraph, without its dash or number, without the day it was led with and
     the marks the service keeps for itself. One that stands under a line ending in a colon is said with it. guess: the service says that it worked this out, and was not told it */
  const MAX_LINE = 2000;
  const unmarked = t => t.replace(/\[\[([^\]]+)\]\]/g, (m, x) => x.replace(/-/g, ' ')).replace(/\s*\[s:[^\]]{1,80}\]\s*$/, '').replace(/\s*\(for=(\w+)\)\s*$/, ' (for $1)').trim();
  function sections(text) {
    const out = [{ title: '', lines: [] }], seen = new Set(); let up = '', last = null;
    for (const raw of tidy(text).split('\n')) {
      const l = raw.trim(), deep = /^(\t| {2,})/.test(raw), head = /^#{1,6}\s+(.+?)[\s#]*$/.exec(l) || /^\*\*([^*]{1,80})\*\*:?$/.exec(l);
      if (!l || /^(```|~~~|([-*_])\2{2,}$)/.test(l)) { last = null; continue; }
      if (head) { out.push({ title: oneLine(head[1].replace(/\*\*/g, ''), 80).replace(/:$/, ''), lines: [] }); up = ''; last = null; continue; }
      const point = /^(?:[-*•–]|\d{1,3}[.)])\s+(.+)$/.exec(l), tag = /^\[(stated|observed|inferred)\]\s*/i.exec(point ? point[1] : l);
      if (!point && deep && last) { last.t = oneLine(last.t + ' ' + unmarked(l), MAX_LINE); continue; }      // a point that goes on in the next line
      let t = unmarked((point ? point[1] : l).slice(tag ? tag[0].length : 0).replace(/^\[\d{4}-\d{2}-\d{2}\]\.?\s*/, ''));
      if (!deep) up = /:$/.test(t) && point ? t : ''; else if (up) t = up + ' ' + t;
      if ((!deep && up) || t.length < 4 || /^\[[^\]]+\]\([^)]+\)\.?$/.test(t) || seen.has(t.toLowerCase())) { last = null; continue; }      // (a line that only leads to another page says nothing)
      seen.add(t.toLowerCase()); for (const part of pieces(t, MAX_LINE)) out[out.length - 1].lines.push(last = { t: part, guess: !!tag && tag[1].toLowerCase() === 'inferred' });
    }
    return out.filter(s => s.lines.length);
  }
  // Every conversation of an opened file, handed over one at a time as parts ready to be brought in, and before them what
  // else it holds: a project of Claude's with its documents, what a service remembers, what its member told it to do.
  //   on.conv(part, whole)      one part of a conversation (see parts); `whole` says how many parts it has
  //   on.project({ id, name, about, instructions, docs: [{ name, text }] })
  //   on.memory({ project, path, name, about, at, sections })      what the service remembers: `project` the id of the project it is kept for, '' for the member;
  //                             `path`, `name`, `about` and `at` where it is a file of the service's own memory
  // Answers { provider, conversations, messages, first, last, unread, bad, projects, memories, notes: { about, instructions, memory } }.
  async function scan(opened, on, opt) {
    const out = { provider: '', conversations: 0, messages: 0, first: 0, last: 0, unread: 0, bad: 0, projects: 0, memories: 0, notes: {} }, seen = {}, days = [];
    const note = (k, text, at) => { if (text && (!out.notes[k] || at >= out.notes[k].at)) out.notes[k] = { text, at }; };
    const give = async conv => {
      if (!conv.messages.length) return;
      const list = parts(conv);
      for (const p of list) { out.conversations++; out.messages += p.messages.length; if (on && on.conv) await on.conv(p, list.length); }
      const from = conv.at || (conv.messages[0] || {}).at || 0, to = conv.updated || from;
      if (from && (!out.first || from < out.first)) out.first = from;
      if (to > out.last) out.last = to;
      seen[conv.provider] = (seen[conv.provider] || 0) + 1;
    };
    const mine = p => { seen[p] = (seen[p] || 0) + 1; };
    const kept = async (text, more) => { const list = sections(text); if (!list.length) return; out.memories += list.reduce((t, s) => t + s.lines.length, 0); if (on && on.memory) await on.memory({ project: '', path: '', name: '', about: '', at: 0, ...more, sections: list }); };
    async function project(x) {
      if (!Array.isArray(x.docs) && typeof x.prompt_template !== 'string') { out.unread++; return; }
      out.projects++; mine('claude');
      if (on && on.project) await on.project({ id: String(x.uuid || x.id || ''), name: oneLine(x.name, 120), about: tidy(x.description || '').slice(0, 2000), instructions: tidy(x.prompt_template || ''),
        docs: (Array.isArray(x.docs) ? x.docs : []).filter(d => d && typeof d.content === 'string' && d.content.trim()).map(d => ({ name: oneLine(d.filename || d.name, 120), text: tidy(d.content) })) });
    }
    async function memory(x) {
      if ('conversations_memory' in x || 'project_memories' in x || 'memory_files' in x) mine('claude');
      const one = x.conversations_memory || x.memory || x.content || x.text || ''; if (typeof one === 'string') await kept(one, { at: when(x.updated_at || x.created_at) });
      for (const [id, v] of Object.entries(x.project_memories && typeof x.project_memories === 'object' ? x.project_memories : {})) if (typeof v === 'string') await kept(v, { project: id });
      for (const f of Array.isArray(x.memory_files) ? x.memory_files : []) { if (!f || typeof f.content !== 'string') continue;
        const text = tidy(f.content), top = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text), said = k => top ? oneLine(((new RegExp('^' + k + ':[ \\t]*(.+)$', 'm')).exec(top[1]) || [])[1], 300).replace(/^(["'])(.*)\1$/, '$2') : '';
        const at = /(?:^|\/)projects\/([^/]+)\/(.+)$/.exec(String(f.path || '')), path = String(at ? at[2] : f.path || '').replace(/^\/+/, '');
        await kept(top ? text.slice(top[0].length) : text, { project: at ? at[1] : '', path, name: oneLine((path.split('/').pop() || '').replace(/\.\w+$/, '').replace(/[-_]+/g, ' '), 80), about: said('description'), at: when(f.updated_at) }); }
    }
    for (const s of opened.sources) {
      if (s.role !== 'chats') {                              // one thing to a file, or a list of them: small beside the chats, and read whole
        let v = null; try { v = JSON.parse(await new Response(await s.open()).text()); } catch (e) { if (e && e.code) throw e; out.bad++; continue; }
        for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x === 'object') await (s.role === 'projects' ? project(x) : memory(x));
        continue;
      }
      const r = await eachOf(await s.open(), KEYS, async x => {
        const kind = kindOf(x);
        if (!kind) { out.unread++; return; }
        if (kind === 'gemini') { const rec = geminiRecord(x); if (rec) days.push(rec); else out.unread++; return; }
        const conv = READ[kind](x);
        if (conv.extra.about) note('about', conv.extra.about, conv.updated); if (conv.extra.instructions) note('instructions', conv.extra.instructions, conv.updated); if (conv.extra.memory) note('memory', conv.extra.memory, conv.updated);
        if (!conv.id) conv.id = nameOf(conv.title + '\n' + conv.at + '\n' + conv.messages.slice(0, 3).map(m => m.t.slice(0, 300)).join('\n'));
        await give(conv);
      });
      out.bad += r.bad;
    }
    for (const d of geminiDays(days, opt && opt.zone)) await give(d);
    out.provider = Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0] || '';
    return out;
  }
  // Which files these are, without reading all of them: the size of each, and its first and last megabyte. The same files chosen together are the same, in whatever order.
  const hex = sum => [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function print(given) {
    const files = Array.isArray(given) ? given : [given], MB = 1048576, list = [];
    for (const file of files) {
      const head = await file.slice(0, Math.min(file.size, MB)).arrayBuffer(), tail = await file.slice(Math.max(0, file.size - MB)).arrayBuffer();
      const all = new Uint8Array(head.byteLength + tail.byteLength); all.set(new Uint8Array(head), 0); all.set(new Uint8Array(tail), head.byteLength);
      list.push(file.size + ':' + hex(await crypto.subtle.digest('SHA-256', all)));
    }
    return list.length === 1 ? list[0] : files.reduce((t, f) => t + f.size, 0) + ':' + hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(list.sort().join('\n'))));
  }

  /* ---------- the other way: what a member has on Mench, in a shape another service takes in ---------- */
  const iso = ms => new Date(ms || 0).toISOString();
  // One conversation as ChatGPT's own export writes it: a tree with one branch.
  function toChatGPT(c) {
    const root = nameOf('root:' + c.id), ids = c.messages.map((m, i) => nameOf(c.id + ':' + i)), nodes = {};
    nodes[root] = { id: root, message: null, parent: null, children: ids.length ? [ids[0]] : [] };
    c.messages.forEach((m, i) => { nodes[ids[i]] = { id: ids[i], parent: i ? ids[i - 1] : root, children: i + 1 < ids.length ? [ids[i + 1]] : [],
      message: { id: ids[i], author: { role: m.r === 'u' ? 'user' : 'assistant', name: null, metadata: {} }, create_time: m.at ? m.at / 1000 : null, update_time: null, content: { content_type: 'text', parts: [m.t] },
        status: 'finished_successfully', end_turn: true, weight: 1, metadata: m.r === 'a' && m.by ? { model_slug: m.by } : {}, recipient: 'all', channel: null } }; });
    const id = nameOf('conv:' + c.id);
    return { title: c.title || '', create_time: (c.at || 0) / 1000, update_time: (c.updated || c.at || 0) / 1000, mapping: nodes, moderation_results: [], current_node: ids.length ? ids[ids.length - 1] : root, plugin_ids: null,
      conversation_id: id, conversation_template_id: null, gizmo_id: null, is_archived: false, safe_urls: [], default_model_slug: null, id };
  }
  // One conversation as Claude's own export writes it: a list.
  function toClaude(c, account) {
    return { uuid: nameOf('conv:' + c.id), name: c.title || '', summary: '', created_at: iso(c.at), updated_at: iso(c.updated || c.at), account: { uuid: account || nameOf('account') },
      chat_messages: c.messages.map((m, i) => ({ uuid: nameOf(c.id + ':' + i), text: m.t, content: [{ type: 'text', text: m.t, citations: [] }], sender: m.r === 'u' ? 'human' : 'assistant', created_at: iso(m.at || c.at), updated_at: iso(m.at || c.at), attachments: [], files: [] })) };
  }
  // The same conversations as a page of plain words, for a service that takes a file to read and not a list to import.
  // `said`: { you, on }: the two words of it that a reader sees, given by the page in the reader's language.
  function toMarkdown(convs, said) {
    const day = ms => ms ? new Date(ms).toISOString().slice(0, 10) : '';
    return convs.map(c => '# ' + (c.title || c.id) + '\n\n' + [c.by, day(c.at)].filter(Boolean).join(', ') + '\n\n' + c.messages.map(m => '**' + (m.r === 'u' ? said.you : m.by || c.by || 'AI') + '**\n\n' + m.t).join('\n\n') + '\n').join('\n---\n\n');
  }

  return { MAX_PIECE, MAX_TURNS, KEYS, zipList, zipStream, zipStore, crc32, eachOf, when, tidy, oneLine, pieces, plain, nameOf, fromChatGPT, fromClaude, fromGrok, fromAny, says, geminiRecord, geminiDays, kindOf, whatIs, parts, open, scan, sections, print, toChatGPT, toClaude, toMarkdown };
});
