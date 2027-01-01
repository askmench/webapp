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
  // What a line of Takeout's activity begins with, as Mench lists it (theirwords.js) and the page hands it over: `of` names Gemini, `asked` begins a prompt, `other` a line about a setting or a rating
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

;
/* Knowledge (apps/7694820.js): "A PDF, a Word file, a text file or a web address becomes a knowledge document
   split into parts."

   This file takes the words out of a file. It runs in the member's own browser, so a file is read where it lies and
   only its words are sent; the same code runs in Node for its tests (apps/7694820.test.js) and for a page the server
   read from a web address. Nothing here asks a model anything: every rule is a fixed one, and what cannot be read by a
   fixed rule (a scan, which holds pictures of pages and no words; a file locked with a password) is said so and left.
   No word a reader sees is written here: the page says everything.

   What it reads, each known by how it begins and never by its name alone:
     text     .txt, .md, .csv, .json and the like: as written, UTF-8 (or UTF-16 where the file says so)
     HTML     a page: its title, and the words of its article (or its body), without scripts, menus and forms
     Word     .docx: a .zip whose word/document.xml holds the paragraphs; a heading stays a heading, a list a list
     Excel    .xlsx: a .zip of the same kind. Each sheet under its name, and each row says what its cells are called, by the
              first row of its table, so that it can be read by itself wherever the text is cut. A hidden sheet is left out
     PowerPoint   .pptx: what each slide says, under its title. A hidden slide is left out
     PDF      the text each page draws, in the order it is drawn: every font's own table says which letter a code is
              (ToUnicode) and how wide (Widths), so words are spaced where the page spaces them, and a line or a
              paragraph ends where the page moves down. Pages inside object streams are read too.
   What it does not read: an older file of Office (.doc, .xls, .ppt), a picture.
   What is packed is unpacked no further than a file may hold (`inflated`), so that a small one can fill nobody's memory. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.MenchKnowledge = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MOST = { file: 30 * 1048576, each: 1800, parts: 200, inflated: 80 * 1048576, pages: 3000, title: 120 };

  /* ---------- bytes as words ---------- */
  function bytesText(u8) {
    if (u8.length >= 2 && u8[0] === 0xFF && u8[1] === 0xFE) return new TextDecoder('utf-16le').decode(u8.subarray(2));
    if (u8.length >= 2 && u8[0] === 0xFE && u8[1] === 0xFF) return new TextDecoder('utf-16be').decode(u8.subarray(2));
    const t = new TextDecoder('utf-8').decode(u8), bad = (t.match(/�/g) || []).length;
    if (bad > 3 && bad > t.length / 200) { try { return new TextDecoder('windows-1252').decode(u8); } catch (e) { /* this browser has no such table: as it was read */ } }
    return t;
  }
  // whether bytes are words at all: nothing of a program or a picture in their first part
  function looksText(u8) {
    if (u8.length >= 2 && ((u8[0] === 0xFF && u8[1] === 0xFE) || (u8[0] === 0xFE && u8[1] === 0xFF))) return true;
    const n = Math.min(u8.length, 8192); let odd = 0;
    for (let i = 0; i < n; i++) { const b = u8[i]; if (b === 0) return false; if (b < 9 || (b > 13 && b < 32 && b !== 27)) odd++; }
    return odd <= n / 50;
  }
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', times: '×', frac12: '½', eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß', iacute: 'í', oacute: 'ó', uacute: 'ú' };
  const unent = s => String(s).replace(/&#(\d+);/g, (m, n) => { try { return String.fromCodePoint(Number(n)); } catch (e) { return ''; } }).replace(/&#x([0-9a-f]+);/gi, (m, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch (e) { return ''; } })
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] === undefined ? m : ENT[n.toLowerCase()]);
  // how much of a text is words: letters, digits, spaces and the usual marks, among everything in it
  function wordy(text) { const t = String(text || ''); if (!t.length) return 0; const good = (t.match(/[\p{L}\p{N}\s.,;:!?'"()\-–—%$€£@#&/+*=<>[\]{}_|~^`\\•…’‘“”°]/gu) || []).length; return good / t.length; }

  /* ---------- a page of HTML ---------- */
  // { title, text }: `plain` is what turns tags into lines (My Data's, apps/7663199.browser.js)
  function htmlDoc(html, plain) {
    const h = String(html || ''), title = unent(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h) || [])[1] || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim().slice(0, MOST.title);
    let body = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg|template|iframe|nav|footer|aside|form|button|select|head)\b[\s\S]*?<\/\1>/gi, ' ');
    const main = /<article\b[\s\S]*<\/article>/i.exec(body) || /<main\b[\s\S]*<\/main>/i.exec(body);
    body = main && plain(main[0]).length > 400 ? main[0] : (/<body\b[\s\S]*<\/body>/i.exec(body) || [body])[0];
    body = body.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (m, n, t) => '<p>' + '#'.repeat(Number(n)) + ' ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '</p>').replace(/<\/(p|div|section|tr|table|ul|ol|blockquote|h[1-6])>/gi, m => m + '\n');
    return { title, text: unent(plain(body)) };
  }

  /* ---------- what is packed ---------- */
  // everything a reader gives, no more than what is left of what a file may hold unpacked
  async function whole(reader, had) {
    const parts = []; let size = 0;
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; had.left -= value.length; if (had.left < 0) { reader.cancel().catch(() => {}); throw Object.assign(new Error('too large'), { code: 'large' }); } } }
    catch (e) { if (!parts.length || e.code === 'large') throw e; }      // (bytes after the end of what was packed: what came out before them is whole)
    const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }

  /* ---------- a Word file: word/document.xml ---------- */
  function docxText(xml) {
    const out = [];
    for (const p of String(xml || '').split(/<w:p[ >]/).slice(1)) {
      const body = p.split('</w:p>')[0], style = (/<w:pStyle w:val="([^"]+)"/.exec(body) || [])[1] || '';
      let t = '';
      for (const m of body.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\b[^>]*\/>|<w:cr\/>/g)) t += m[1] !== undefined ? m[1] : m[0].startsWith('<w:tab') ? '\t' : '\n';
      t = unent(t).replace(/[ \t]+$/gm, '');
      if (!t.trim()) continue;
      const h = /^heading\s?([1-6])$/i.exec(style);
      out.push(h ? '#'.repeat(Number(h[1])) + ' ' + t.trim() : /^title$/i.test(style) ? '# ' + t.trim() : /<w:numPr>/.test(body) || /^list\s?(bullet|number)/i.test(style) ? '- ' + t.trim() : t);
    }
    return out.join('\n\n').replace(/(^|\n)(- [^\n]*)\n\n(?=- )/g, '$1$2\n');      // the lines of one list stay together
  }

  /* ---------- a spreadsheet: xl/workbook.xml and its sheets ---------- */
  const attr = (tag, name) => unent((new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(tag) || [])[1] || ''), told = (xml, tag) => [...String(xml).matchAll(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'g'))].map(m => unent(m[1])).join('');
  // what a file inside the .zip leads to: by which name, and which file that is
  const leads = (xml, from) => new Map([...String(xml).matchAll(/<Relationship\b[^>]*>/g)].map(m => { const to = attr(m[0], 'Target'); return [attr(m[0], 'Id'), to.startsWith('/') ? to.slice(1) : from + to]; }));
  // a day as Excel keeps it: how many since the last one of 1899 (or of a book that counts from 1904)
  const dayText = (v, from) => { const d = new Date(Math.round((v + from - 25569) * 86400) * 1000); if (isNaN(d.getTime())) return String(v); const t = d.toISOString(); return v < 1 ? t.slice(11, 16) : v % 1 ? t.slice(0, 10) + ' ' + t.slice(11, 16) : t.slice(0, 10); };
  // which looks of a cell show a day: those Excel has from the start, and those written with the letters of one
  function dayLooks(styles) {
    const own = new Map([...String(styles).matchAll(/<numFmt\b[^>]*>/g)].map(m => [Number(attr(m[0], 'numFmtId')), attr(m[0], 'formatCode').replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')])), out = new Set();
    [...((/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles) || [])[1] || '').matchAll(/<xf\b[^>]*>/g)].forEach((m, i) => { const id = Number(attr(m[0], 'numFmtId')); if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58) || (own.has(id) && /[dmyhs]/i.test(own.get(id)) && !/general/i.test(own.get(id)))) out.add(i); });
    return out;
  }
  const columnOf = ref => { let n = 0; for (const c of (/^[A-Z]+/.exec(ref) || [''])[0]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  // the rows of a sheet that hold something. `places`, where somebody hands over a list, is given the number each of them has in the sheet
  function sheetRows(xml, { shared = [], days = new Set(), from = 0, places = [] } = {}) {
    const out = []; let line = 0;
    for (const row of String(xml).matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const cells = []; let next = 0; line = Number(attr(row[0].slice(0, row[0].indexOf('>')), 'r')) || line + 1;
      for (const c of (row[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(c[1], 'r'), at = ref ? columnOf(ref) : next, type = attr(c[1], 't').replace(/^n$/, ''), inside = c[2] || '', v = type === 'inlineStr' ? '' : told(inside, 'v'), n = v.trim() ? Number(v) : NaN; next = at + 1; if (at < 0 || at > 16383) continue;
        const says = type === 's' ? shared[n] || '' : type === 'inlineStr' ? told(inside, 't') : type === 'b' ? (v ? (n ? 'TRUE' : 'FALSE') : '') : type === 'e' ? '' : type || isNaN(n) ? v : days.has(Number(attr(c[1], 's'))) ? dayText(n, from) : String(Number(n.toPrecision(15)));
        if (says.trim()) cells[at] = says.replace(/\s+/g, ' ').trim();
      }
      if (cells.length) { out.push(cells); places.push(line); }
    }
    return out;
  }
  // A table as words. Its columns are called what the first full row of words calls them; what stands over that row is said as it is. A table that names no columns is said cell by cell
  function tableText(rows) {
    const held = r => r.filter(Boolean), widest = rows.reduce((w, r) => Math.max(w, held(r).length), 0);
    const at = widest < 2 ? -1 : rows.slice(0, 12).findIndex(r => { const c = held(r); return c.length > 1 && c.length >= widest * 0.6 && c.every(x => x.length <= 80 && !/^[-+$€£(]?[\d.,:/ -]+%?\)?$/.test(x)) && new Set(c).size === c.length; }), names = at < 0 ? [] : rows[at];
    return rows.map((r, i) => i === at ? '' : at < 0 || i < at ? held(r).join(' | ') : Array.from(r, (x, k) => x ? (names[k] ? names[k] + ': ' : '') + x : '').filter(Boolean).join('; ')).filter(Boolean).join('\n');
  }
  // the sheets of a book, each with its rows and the number of each: [{ name, rows: [[cell]], at }]. A hidden one is left out
  async function bookRows(get) {
    const book = await get('xl/workbook.xml'), at = leads(await get('xl/_rels/workbook.xml.rels'), 'xl/'), from = /<workbookPr\b[^>]*date1904="(?:1|true)"/.test(book) ? 1462 : 0, days = dayLooks(await get('xl/styles.xml')), out = [];
    const shared = [...(await get('xl/sharedStrings.xml')).matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(m => told((m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''), 't')), sheets = [...book.matchAll(/<sheet\b[^>]*>/g)].map(m => m[0]).filter(t => !/hidden/i.test(attr(t, 'state')));
    for (const t of sheets) { const places = []; out.push({ name: attr(t, 'name'), rows: sheetRows(await get(at.get(attr(t, 'r:id')) || ''), { shared, days, from, places }), at: places }); }
    return out;
  }
  async function bookText(get) { const sheets = await bookRows(get); return sheets.map(x => ({ name: x.name, words: tableText(x.rows) })).filter(x => x.words).map(x => (sheets.length > 1 ? '## ' + x.name + '\n\n' : '') + x.words).join('\n\n'); }
  // The rows of a table written as text, its cells kept apart by the mark that stands most often in its first line (a comma, a semicolon or a tab). A cell in quotation marks may hold that mark, a line break,
  // and a quotation mark written twice. An empty row is left out; `places` as for a sheet
  function csvRows(text, places = []) {
    const t = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), first = t.slice(0, 20000).replace(/"[^"]*"/g, '').split('\n').find(l => l.trim()) || '', mark = [',', ';', '\t'].map(m => [m, first.split(m).length]).sort((a, b) => b[1] - a[1])[0][0], out = [[]]; let at = '', inside = false;
    for (let i = 0; i < t.length; i++) { const c = t[i];
      if (inside) { if (c !== '"') at += c; else if (t[i + 1] === '"') { at += '"'; i++; } else inside = false; }
      else if (c === '"' && !at.trim()) { inside = true; at = ''; } else if (c === mark || c === '\n') { out[out.length - 1].push(at.trim()); at = ''; if (c === '\n') out.push([]); } else at += c; }
    out[out.length - 1].push(at.trim()); return out.filter((r, i) => r.some(Boolean) && places.push(i + 1));
  }

  /* ---------- a presentation: ppt/presentation.xml and its slides ---------- */
  function slideText(xml) {
    const out = [], said = x => String(x).split(/<a:p(?=[ >])/).slice(1).map(p => { let t = ''; for (const m of p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>|<a:br\b/g)) t += m[1] === undefined ? '\n' : unent(m[1]); return t.trim(); }).filter(Boolean); let title = '';
    for (const [box] of String(xml).matchAll(/<p:sp[ >][\s\S]*?<\/p:sp>|<a:tbl[ >][\s\S]*?<\/a:tbl>/g)) {
      if (box.startsWith('<a:tbl')) { out.push(tableText([...box.matchAll(/<a:tr[ >][\s\S]*?<\/a:tr>/g)].map(r => [...r[0].matchAll(/<a:tc[ >][\s\S]*?<\/a:tc>/g)].map(c => said(c[0]).join(' '))))); continue; }
      const as = attr((/<p:ph\b[^>]*>/.exec(box) || [''])[0], 'type'), words = said(box); if (/^(sldNum|dt|ftr)$/.test(as)) continue;      // (the number of the slide, the day and the footer are said on every one)
      if (/^(title|ctrTitle)$/.test(as) && !title) title = words.join(' ').replace(/\s+/g, ' '); else out.push(words.join('\n'));
    }
    return [title && '## ' + title, ...out].filter(Boolean).join('\n\n');
  }
  async function showText(get) {
    const show = await get('ppt/presentation.xml'), at = leads(await get('ppt/_rels/presentation.xml.rels'), 'ppt/'), out = [];
    for (const m of ((/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/.exec(show) || [])[1] || '').matchAll(/<p:sldId\b[^>]*>/g)) { const xml = await get(at.get(attr(m[0], 'r:id')) || ''); if (!/<p:sld\b[^>]*\sshow="(?:0|false)"/.test(xml)) out.push(slideText(xml)); }
    return out.filter(Boolean).join('\n\n');
  }

  /* ---------- a PDF ---------- */
  const latin = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return s; };
  async function inflate(u8) {
    if (typeof DecompressionStream === 'undefined') throw Object.assign(new Error('this browser cannot unpack'), { code: 'inflate' });
    return whole(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), { left: MOST.inflated });
  }
  // bytes written as letters, five letters for four bytes (ASCII85) or two for one (hex)
  function a85(u8) {
    const out = []; let n = 0, v = 0;
    for (let i = 0; i < u8.length; i++) { const c = u8[i];
      if (c === 126) break;                                  // ~> ends it
      if (c === 122 && !n) { out.push(0, 0, 0, 0); continue; }
      if (c < 33 || c > 117) continue;
      v = v * 85 + (c - 33); if (++n === 5) { out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); n = 0; v = 0; } }
    if (n > 1) { for (let k = n; k < 5; k++) v = v * 85 + 84; const b = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; for (let k = 0; k < n - 1; k++) out.push(b[k]); }
    return Uint8Array.from(out);
  }
  const ahex = u8 => { const h = latin(u8).split('>')[0].replace(/[^0-9A-Fa-f]/g, ''), out = new Uint8Array(Math.ceil(h.length / 2)); for (let k = 0; k < out.length; k++) out[k] = parseInt((h + '0').slice(2 * k, 2 * k + 2), 16); return out; };
  // the letters Windows gives the codes a PDF's own standard table leaves to it
  const WIN = { 128: '€', 130: '‚', 131: 'ƒ', 132: '„', 133: '…', 134: '†', 135: '‡', 136: 'ˆ', 137: '‰', 138: 'Š', 139: '‹', 140: 'Œ', 142: 'Ž', 145: '‘', 146: '’', 147: '“', 148: '”', 149: '•', 150: '–', 151: '—', 152: '˜', 153: '™', 154: 'š', 155: '›', 156: 'œ', 158: 'ž', 159: 'Ÿ' };
  // The value a dictionary gives a key, as it is written: a reference, a dictionary, a list, a name or a number.
  function val(d, key) {
    const m = new RegExp('/' + key + '(?![A-Za-z0-9])\\s*').exec(d); if (!m) return '';
    const i = m.index + m[0].length;
    if (d.startsWith('<<', i)) { let depth = 0, j = i; for (; j < d.length; j++) { if (d.startsWith('<<', j)) { depth++; j++; } else if (d.startsWith('>>', j)) { depth--; j++; if (!depth) break; } } return d.slice(i, j + 1); }
    if (d[i] === '[') { let depth = 0, j = i; for (; j < d.length; j++) { if (d[j] === '[') depth++; else if (d[j] === ']') { depth--; if (!depth) break; } } return d.slice(i, j + 1); }
    const r = /^(\d+\s+\d+\s+R|\/[^\s/<>[\]()]+|[-+.\d]+)/.exec(d.slice(i, i + 80));
    return r ? r[1] : '';
  }
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  // A font's table from codes to letters (a ToUnicode CMap): Map code -> letters; `f.two` when a code is two bytes.
  function cmap(t, f) {
    const map = new Map(), hex = h => { h = h.replace(/\s+/g, ''); if (h.length <= 2) return h ? String.fromCharCode(parseInt(h, 16)) : ''; let out = ''; for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return out; };
    const cs = /begincodespacerange\s*<([0-9A-Fa-f]+)>/.exec(t); if (cs) f.two = cs[1].length >= 4;
    for (const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const p of b[1].matchAll(/<([0-9A-Fa-f\s]+)>\s*<([0-9A-Fa-f\s]*)>/g)) map.set(parseInt(p[1].replace(/\s+/g, ''), 16), hex(p[2]));
    for (const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const p of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f\s]*)>|\[([^\]]*)\])/g)) {
      const a = parseInt(p[1], 16), z = Math.min(parseInt(p[2], 16), a + 65535);
      if (p[4] !== undefined) { const list = [...p[4].matchAll(/<([0-9A-Fa-f\s]*)>/g)].map(x => hex(x[1])); for (let c = a; c <= z && c - a < list.length; c++) map.set(c, list[c - a]); }
      else { const base = hex(p[3]); if (!base) continue; const head = base.slice(0, -1), last = base.charCodeAt(base.length - 1); for (let c = a; c <= z; c++) map.set(c, head + String.fromCharCode(last + (c - a))); }
    }
    return map.size ? map : null;
  }
  // { text, pages, why }: why is 'locked' (a password), 'scan' (pages, and no words to read), 'none' (no page found)
  async function pdfText(u8) {
    const s = latin(u8);
    if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s) || /\/Encrypt\s*<</.test(s)) return { text: '', pages: 0, why: 'locked' };
    // every object, wherever the file's own index says it is: the last one written under a number stands
    const objs = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) {
      const num = Number(m[1]), from = re.lastIndex, st = s.indexOf('stream', from), eo = s.indexOf('endobj', from);
      if (eo < 0 && st < 0) break;
      if (st >= 0 && (eo < 0 || st < eo)) {
        const dict = s.slice(from, st); let at = st + 6; if (s[at] === '\r') at++; if (s[at] === '\n') at++;
        const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict); let end = len ? at + Number(len[1]) : -1;
        if (end < 0 || end > s.length || !/^\s*endstream/.test(s.slice(end, end + 16))) { end = s.indexOf('endstream', at); if (end < 0) break; if (s[end - 1] === '\n') end--; if (s[end - 1] === '\r') end--; }
        objs.set(num, { dict, at, end }); re.lastIndex = end;
      } else { objs.set(num, { dict: s.slice(from, eo) }); re.lastIndex = eo + 6; }
    }
    const data = async o => {
      const f = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(o.dict), names = f ? f[1].match(/\/\w+/g) || [] : [];
      if (!names.length) return u8.subarray(o.at, o.end);
      if (/\/Predictor\s+(?!1\b)\d+/.test(o.dict)) return null;
      let d = u8.subarray(o.at, o.end);
      for (const name of names) { if (name === '/FlateDecode' || name === '/Fl') d = await inflate(d); else if (name === '/ASCII85Decode' || name === '/A85') d = a85(d); else if (name === '/ASCIIHexDecode' || name === '/AHx') d = ahex(d); else return null; }
      return d;
    };
    for (const o of [...objs.values()]) if (o.at && /\/Type\s*\/ObjStm\b/.test(o.dict)) {
      const d = await data(o).catch(() => null); if (!d) continue;
      const t = latin(d), n = Number((/\/N\s+(\d+)/.exec(o.dict) || [])[1]) || 0, first = Number((/\/First\s+(\d+)/.exec(o.dict) || [])[1]) || 0, head = t.slice(0, first).trim().split(/\s+/).map(Number);
      for (let i = 0; i < n; i++) { const id = head[2 * i], off = head[2 * i + 1], next = i + 1 < n ? head[2 * i + 3] : t.length - first; if (Number.isFinite(id) && !objs.has(id)) objs.set(id, { dict: t.slice(first + off, first + next) }); }
    }
    const dictOf = num => (objs.get(num) || {}).dict || '', resolve = v => { const r = /^\s*(\d+)\s+\d+\s+R\s*$/.exec(v); return r ? dictOf(Number(r[1])) : v; };
    // the pages in their order: down the tree from the catalog, what a page lacks handed down from above it
    const pages = [], seen = new Set();
    const walk = (num, above, depth) => {
      if (seen.has(num) || depth > 40 || pages.length >= MOST.pages) return; seen.add(num);
      const d = dictOf(num); if (!d) return;
      const res = val(d, 'Resources') || above, kids = resolve(val(d, 'Kids'));
      if (kids) for (const k of kids.matchAll(/(\d+)\s+\d+\s+R/g)) walk(Number(k[1]), res, depth + 1);
      else if (/\/Type\s*\/Page\b/.test(d) || val(d, 'Contents')) pages.push({ d, res });
    };
    const cat = [...objs.values()].find(o => /\/Type\s*\/Catalog\b/.test(o.dict)), top = cat ? /(\d+)\s+\d+\s+R/.exec(val(cat.dict, 'Pages')) : null;
    if (top) walk(Number(top[1]), '', 0);
    if (!pages.length) for (const o of objs.values()) if (/\/Type\s*\/Page\b/.test(o.dict) && pages.length < MOST.pages) pages.push({ d: o.dict, res: val(o.dict, 'Resources') });
    if (!pages.length) return { text: '', pages: 0, why: 'none' };
    // a font: its table of letters, whether a code is two bytes, and how wide each letter is
    const fonts = new Map();
    const widths = (list, f) => { const t = resolve(list).replace(/^\s*\[|\]\s*$/g, ''), tok = t.match(/\[[^\]]*\]|[-+.\d]+/g) || [];
      for (let i = 0; i < tok.length;) { const c = Number(tok[i]); if (tok[i + 1] && tok[i + 1][0] === '[') { (tok[i + 1].match(/[-+.\d]+/g) || []).forEach((w, k) => f.w.set(c + k, Number(w))); i += 2; } else { const z = Math.min(Number(tok[i + 1]), c + 65535), w = Number(tok[i + 2]); for (let k = c; k <= z; k++) f.w.set(k, w); i += 3; } } };
    async function font(num) {
      if (fonts.has(num)) return fonts.get(num);
      const d = dictOf(num), f = { two: false, map: null, w: new Map(), dw: 500, unit: 0.001, known: false }; fonts.set(num, f);
      if (/\/Subtype\s*\/Type0\b/.test(d) || /\/Encoding\s*\/Identity-[HV]\b/.test(d)) f.two = true;
      const tu = /(\d+)\s+\d+\s+R/.exec(val(d, 'ToUnicode')), to = tu ? objs.get(Number(tu[1])) : null;
      if (to && to.at) { const raw = await data(to).catch(() => null); if (raw) f.map = cmap(latin(raw), f.two ? f : {}); }      // (the codes of a font of single letters are one byte each, whatever its table says of their range)
      const first = Number(val(d, 'FirstChar')), ws = resolve(val(d, 'Widths'));
      if (ws) { (ws.match(/[-+.\d]+/g) || []).forEach((w, k) => f.w.set((first || 0) + k, Number(w))); f.known = true; }
      if (/\/Subtype\s*\/Type3\b/.test(d)) { const fm = (val(d, 'FontMatrix').match(/[-+.\deE]+/g) || []).map(Number); if (fm[0] > 0) f.unit = fm[0]; }
      const kid = /(\d+)\s+\d+\s+R/.exec(resolve(val(d, 'DescendantFonts')));
      if (kid) { const k = dictOf(Number(kid[1])), dw = val(k, 'DW'), w = val(k, 'W'); f.dw = dw ? Number(dw) : 1000; if (w) widths(w, f); f.known = true; }
      return f;
    }
    async function fontsOf(res) {
      const out = new Map(), list = resolve(val(resolve(res), 'Font'));
      for (const e of list.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) out.set(e[1], await font(Number(e[2])));
      return out;
    }
    const contentOf = async d => {      // what a page draws: its content streams, one after the other
      const refs = [...resolve(val(d, 'Contents')).matchAll(/(\d+)\s+\d+\s+R/g)].map(r => Number(r[1])), own = /(\d+)\s+\d+\s+R/.exec(val(d, 'Contents'));
      const list = own && objs.get(Number(own[1])) && objs.get(Number(own[1])).at ? [Number(own[1])] : refs; let out = '';
      for (const n of list) { const o = objs.get(n); if (!o || !o.at) continue; const raw = await data(o).catch(() => null); if (raw) out += latin(raw) + '\n'; }
      return out;
    };
    // The lines one content stream draws, added to `lines` in the order they are drawn: { y, x, end, size, t }
    async function draw(c, res, lines, ctm0, depth) {
      const F = await fontsOf(res), stack = [], saved = [];
      let f = null, size = 12, tm = [1, 0, 0, 1, 0, 0], lm = tm, ctm = ctm0, lead = 0, tc = 0, tw = 0, th = 1, cur = lines.length ? lines[lines.length - 1] : null, i = 0;
      const n = c.length, num = k => { const v = stack[stack.length - k]; return typeof v === 'number' ? v : 0; };
      const show = str => {
        if (typeof str !== 'string' || !str) return;
        let txt = '', adv = 0;
        const one = code => { const w = f && f.w.has(code) ? f.w.get(code) : f ? f.dw : 500; adv += (w * (f ? f.unit : 0.001) * size + tc + (code === 32 && !(f && f.two) ? tw : 0)) * th; };
        if (f && f.two) for (let k = 0; k + 1 < str.length; k += 2) { const code = (str.charCodeAt(k) << 8) | str.charCodeAt(k + 1); txt += f.map ? f.map.get(code) || '' : ''; one(code); }
        else for (let k = 0; k < str.length; k++) { const code = str.charCodeAt(k); txt += f && f.map && f.map.has(code) ? f.map.get(code) : code < 32 ? '' : WIN[code] || String.fromCharCode(code); one(code); }
        txt = txt.replace(/[\uF0B7\uF0A7\uF06E\uF0D8]/g, '•').replace(/[\uE000-\uF8FF]/g, '');      // what a symbol font draws as a bullet; no other private letter says anything
        const at = mul(tm, ctm), scale = Math.sqrt(Math.abs(at[0] * at[3] - at[1] * at[2])) || 1, em = size * scale;
        tm = mul([1, 0, 0, 1, adv, 0], tm);
        const end = mul(tm, ctm)[4];
        if (!txt) return;
        if (!cur || Math.abs(cur.y - at[5]) > Math.max(0.5, Math.min(cur.size, em) * 0.5)) { if (!txt.trim()) return; cur = { y: at[5], x: at[4], end, size: em, t: txt }; lines.push(cur); return; }
        const gap = at[4] - cur.end;
        if ((gap > em * (f && f.known ? 0.17 : 0.45) || gap < -em * 3) && !/\s$/.test(cur.t) && !/^\s/.test(txt)) cur.t += ' ';
        cur.t += txt; cur.end = end; if (em > cur.size) cur.size = em;
      };
      const down = (x, y) => { lm = mul([1, 0, 0, 1, x, y], lm); tm = lm; };
      while (i < n && lines.length < 200000) {
        const ch = c[i];
        if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === '\f' || ch === '\0') { i++; continue; }
        if (ch === '%') { while (i < n && c[i] !== '\n' && c[i] !== '\r') i++; continue; }
        if (ch === '(') {                                    // a string: brackets inside it pair up, a backslash names what follows
          let depthS = 1, out = ''; i++;
          while (i < n && depthS) { const d = c[i];
            if (d === '\\') { const e = c[i + 1]; i += 2;
              if (e === 'n') out += '\n'; else if (e === 'r') out += '\r'; else if (e === 't') out += '\t'; else if (e === 'b') out += '\b'; else if (e === 'f') out += '\f';
              else if (e >= '0' && e <= '7') { let o = e; while (o.length < 3 && c[i] >= '0' && c[i] <= '7') o += c[i++]; out += String.fromCharCode(parseInt(o, 8) & 255); }
              else if (e === '\r') { if (c[i] === '\n') i++; } else if (e !== '\n') out += e;
              continue; }
            if (d === '(') depthS++; else if (d === ')') { depthS--; if (!depthS) { i++; break; } }
            out += d; i++; }
          stack.push(out); continue; }
        if (ch === '<') {
          if (c[i + 1] === '<') { let d2 = 0; for (; i < n; i++) { if (c[i] === '<' && c[i + 1] === '<') { d2++; i++; } else if (c[i] === '>' && c[i + 1] === '>') { d2--; i++; if (!d2) { i++; break; } } } stack.push(null); continue; }
          const z = c.indexOf('>', i); if (z < 0) break; let h = c.slice(i + 1, z).replace(/[^0-9A-Fa-f]/g, ''); if (h.length % 2) h += '0';
          let out = ''; for (let k = 0; k < h.length; k += 2) out += String.fromCharCode(parseInt(h.slice(k, k + 2), 16)); stack.push(out); i = z + 1; continue; }
        if (ch === '[') { stack.push('['); i++; continue; }
        if (ch === ']') { const at = stack.lastIndexOf('['), list = at < 0 ? [] : stack.splice(at).slice(1); stack.push({ list }); i++; continue; }
        if (ch === '/') { let z = i + 1; while (z < n && !/[\s/<>[\]()%]/.test(c[z])) z++; stack.push({ name: c.slice(i + 1, z) }); i = z; continue; }
        if ((ch >= '0' && ch <= '9') || ch === '-' || ch === '+' || ch === '.') { let z = i + 1; while (z < n && ((c[z] >= '0' && c[z] <= '9') || c[z] === '.' || c[z] === '-')) z++; stack.push(parseFloat(c.slice(i, z)) || 0); i = z; continue; }
        let z = i; while (z < n && !/[\s/<>[\]()%]/.test(c[z])) z++; if (z === i) { i++; continue; }
        const op = c.slice(i, z); i = z;
        if (op === 'BT') { tm = [1, 0, 0, 1, 0, 0]; lm = tm; }
        else if (op === 'Tf') { const name = stack[stack.length - 2]; f = name && name.name !== undefined ? F.get(name.name) || null : null; size = num(1) || size; }
        else if (op === 'Td') down(num(2), num(1));
        else if (op === 'TD') { lead = -num(1); down(num(2), num(1)); }
        else if (op === 'Tm') { lm = stack.slice(-6).map(v => typeof v === 'number' ? v : 0); if (lm.length < 6) lm = [1, 0, 0, 1, 0, 0]; tm = lm; }
        else if (op === 'T*') down(0, -lead);
        else if (op === 'TL') lead = num(1);
        else if (op === 'Tc') tc = num(1);
        else if (op === 'Tw') tw = num(1);
        else if (op === 'Tz') th = (num(1) || 100) / 100;
        else if (op === 'Tj') show(stack[stack.length - 1]);
        else if (op === "'") { down(0, -lead); show(stack[stack.length - 1]); }
        else if (op === '"') { tw = num(3); tc = num(2); down(0, -lead); show(stack[stack.length - 1]); }
        else if (op === 'TJ') { const a = stack[stack.length - 1]; if (a && a.list) for (const e of a.list) { if (typeof e === 'number') tm = mul([1, 0, 0, 1, -e / 1000 * size * th, 0], tm); else show(e); } }
        else if (op === 'q') saved.push(ctm);
        else if (op === 'Q') { if (saved.length) ctm = saved.pop(); }
        else if (op === 'cm') { const mtx = stack.slice(-6); if (mtx.length === 6 && mtx.every(v => typeof v === 'number')) ctm = mul(mtx, ctm); }
        else if (op === 'Do' && depth < 4) {                 // a drawing kept apart and drawn here: when it holds text, its lines are this page's too
          const name = stack[stack.length - 1], xs = name && name.name !== undefined ? resolve(val(resolve(res), 'XObject')) : '', r = xs ? new RegExp('/' + name.name.replace(/[^A-Za-z0-9_.-]/g, '\\$&') + '\\s+(\\d+)\\s+\\d+\\s+R').exec(xs) : null, o = r ? objs.get(Number(r[1])) : null;
          if (o && o.at && /\/Subtype\s*\/Form\b/.test(o.dict)) { const raw = await data(o).catch(() => null);
            if (raw) { const mtx = (val(o.dict, 'Matrix').match(/[-+.\deE]+/g) || []).map(Number); await draw(latin(raw), val(o.dict, 'Resources') || res, lines, mtx.length === 6 ? mul(mtx, ctm) : ctm, depth + 1); cur = lines.length ? lines[lines.length - 1] : null; } } }
        else if (op === 'ID') { const e = c.slice(i).search(/\sEI(?=\s|$)/); i = e < 0 ? n : i + e + 3; }      // a picture written inside the page: past it
        stack.length = 0;
      }
    }
    // lines as paragraphs: a line that lies further below than the page's usual step opens a new one, and so does a larger letter
    const said = lines => {
      const steps = []; for (let k = 1; k < lines.length; k++) { const dy = Math.abs(lines[k].y - lines[k - 1].y); if (dy > 0 && dy < lines[k].size * 3) steps.push(dy); }
      steps.sort((a, b) => a - b); const usual = steps.length ? steps[Math.floor(steps.length / 5)] : 0; let out = '';      // (the step most lines take is among the smallest: a paragraph's own lines lie closest)
      lines.forEach((l, k) => { const t = l.t.replace(/[ \t]+/g, ' ').trim(); if (!t) return; const p = lines[k - 1];
        if (!out) { out = t; return; }
        const dy = p ? Math.abs(l.y - p.y) : 0, apart = !p || !usual || dy > usual * 1.35 || Math.abs(l.size - p.size) > p.size * 0.12;
        if (apart) out += '\n\n' + t; else if (/[A-Za-zÀ-ÿ]-$/.test(out) && /^[a-zà-ÿ]/.test(t)) out = out.slice(0, -1) + t; else out += ' ' + t; });
      return out;
    };
    const texts = [];
    for (const p of pages) { const lines = []; try { await draw(await contentOf(p.d), p.res, lines, [1, 0, 0, 1, 0, 0], 0); } catch (e) { if (e && e.code === 'inflate') throw e; } const t = said(lines); if (t) texts.push(t); }
    const text = texts.join('\n\n');
    if (text.replace(/\s+/g, '').length < 20 || wordy(text) < 0.7) return { text: '', pages: pages.length, why: 'scan' };
    return { text, pages: pages.length, why: '' };
  }

  /* ---------- a file that holds a table ---------- */
  // { sheets: [{ name, rows, at }], why }: the sheets of an Excel file, or the one table of a file of text; `at` is the number each row has there. `why` as read says it, and 'empty' where no row holds anything
  async function tables(file, lib) {
    if (file.size > MOST.file) return { sheets: [], why: 'large' }; const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (head[0] === 0xD0 && head[1] === 0xCF) return { sheets: [], why: 'olddoc' };
    if (head[0] === 0x50 && head[1] === 0x4B) {
      const list = new Map((await lib.zipList(file).catch(() => [])).map(e => [e.name, e])), had = { left: MOST.inflated }, get = async name => { const e = list.get(name); return e ? bytesText(await whole((await lib.zipStream(file, e)).getReader(), had)) : ''; }; if (!list.has('xl/workbook.xml')) return { sheets: [], why: 'kind' };
      try { const sheets = (await bookRows(get)).map(x => ({ ...x, rows: x.rows.map(r => Array.from(r, c => c || '')) })).filter(x => x.rows.length); return { sheets, why: sheets.length ? '' : 'empty' }; } catch (e) { if (e && e.code === 'large') return { sheets: [], why: 'large' }; throw e; } }
    const u8 = new Uint8Array(await file.arrayBuffer()); if (!looksText(u8)) return { sheets: [], why: 'kind' }; const at = [], rows = csvRows(bytesText(u8), at); return { sheets: rows.length ? [{ name: '', rows, at }] : [], why: rows.length ? '' : 'empty' };
  }

  /* ---------- one file ---------- */
  // { kind, title, text, pages, why }. `lib` is My Data's reader (apps/7663199.browser.js): a .zip opened where it lies, tags as lines.
  // why: 'large', 'kind' (not a file this reads), 'olddoc' (.doc, .xls, .ppt), 'locked', 'scan', 'none', 'empty'
  async function read(file, lib) {
    const name = String(file.name || ''), title = name.replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, MOST.title), ext = ((/\.([A-Za-z0-9]{1,8})$/.exec(name) || [])[1] || '').toLowerCase();
    if (file.size > MOST.file) return { kind: '', title, text: '', why: 'large' };
    const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer()), at = latin(head).indexOf('%PDF-');
    const done = (kind, text, more) => ({ kind, title, pages: 0, why: String(text || '').trim() ? '' : 'empty', ...more, text: lib.tidy(text) });
    if (at >= 0 && at < 1000) { const r = await pdfText(new Uint8Array(await file.arrayBuffer())); return { kind: 'pdf', title, text: lib.tidy(r.text), pages: r.pages, why: r.why }; }
    if (head[0] === 0x50 && head[1] === 0x4B) {
      const list = new Map((await lib.zipList(file).catch(() => [])).map(e => [e.name, e])), had = { left: MOST.inflated }, get = async name => { const e = list.get(name); return e ? bytesText(await whole((await lib.zipStream(file, e)).getReader(), had)) : ''; };
      const as = [['word/document.xml', 'docx', async () => docxText(await get('word/document.xml'))], ['xl/workbook.xml', 'xlsx', () => bookText(get)], ['ppt/presentation.xml', 'pptx', () => showText(get)]].find(([name]) => list.has(name)); if (!as) return { kind: '', title, text: '', why: 'kind' };
      try { return done(as[1], await as[2]()); } catch (e) { if (e && e.code === 'large') return { kind: as[1], title, text: '', why: 'large' }; throw e; }
    }
    if (head[0] === 0xD0 && head[1] === 0xCF) return { kind: '', title, text: '', why: 'olddoc' };
    const u8 = new Uint8Array(await file.arrayBuffer());
    if (!looksText(u8)) return { kind: '', title, text: '', why: 'kind' };
    const t = bytesText(u8);
    if (ext === 'html' || ext === 'htm' || /^\s*<(!doctype html|html)\b/i.test(t.slice(0, 400))) { const d = htmlDoc(t, lib.plain); return done('html', d.text, d.title ? { title: d.title } : {}); }
    return done('text', t);
  }
  // A document's words as its parts: none longer than a part holds, cut where a paragraph ends. { parts, over } (over: how many more there were)
  function partsOf(text, lib) { const all = lib.pieces(text, MOST.each); return { parts: all.slice(0, MOST.parts), over: Math.max(0, all.length - MOST.parts) }; }

  return { MOST, bytesText, looksText, wordy, unent, htmlDoc, docxText, dayLooks, sheetRows, bookRows, csvRows, tables, tableText, slideText, cmap, val, pdfText, read, partsOf };
});

;
(() => { var N=Number;
var plain = html => String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, c) => String.fromCodePoint(Math.min(parseInt(c, x ? 16 : 10) || 32, 1114111))).replace(/&quot;/g, '"').replace(/&sect;/g, '§').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function wordsOf(bytes, type) {
  let text = ''; try { text = new TextDecoder((/charset="?([\w-]+)/i.exec(type) || [])[1] || 'utf-8').decode(bytes); } catch { text = new TextDecoder().decode(bytes); } if (!/json/.test(type)) return plain(text); try { return plain(textsIn(JSON.parse(text))); } catch { return ''; }
}

var textsIn = v => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(textsIn).join(' ') : '');
var rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

var wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = ( text,  words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
var LONG = 40000, SIDE = 24;      // what is read of one section at the most, and how many sites are open side by side

var sectionsOf = cite => String(cite || '').split(';').flatMap(c => { const m = /^(.*?(?:§§|\b(?:ss|arts)\.)\s*)(\S.*)$/.exec(c.trim()); return m ? m[2].split(/,\s*|\s+(?:and|to)\s+/).filter(x => /\d/.test(x)).map(x => m[1] + x) : c.trim() || []; });

var numberOf = cite => (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(cite) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(cite) || [])[1] || '';

function places(text, cite, how) {
  const num = numberOf(cite), act = /^\d{1,3}$/.test(num), head = '[.\\]]?\\s*(?:\\([1aA]\\)\\s*(?:\\([1aAi]\\)\\s*)?)?[A-Z“"]', out =  ([]); if (!num || (act && !how)) return out;
  const kin = rx(num.replace(/\d+[A-Za-z]*$/, '')), next = new RegExp(act ? '\\s' + (N(num) + 1) + head : (kin ? '[^\\w.]' + kin : '§\\s*') + '\\d[\\w.:-]*\\.?\\s+[A-Z“"]');
  for (const m of text.matchAll(new RegExp((how > 1 ? '(?:^|(?<![a-z,]|ORS)[^\\w.])' : '(?:^|[^\\w.])') + num.split(/(?<=[A-Za-z])(?=\.)/).map(rx).join('\\s?') + (how ? head : '(?!\\w)'), 'g'))) { const from = m.index + num.length + 2, end = text.slice(from, from + LONG).search(next); out.push([m.index, end < 0 ? Math.min(text.length, from + LONG) : from + end]); if (out.length === 100) break; }
  return out;
}

function stands(text, cite, words) {
  const out =  ([]), best = (c, how, least) => { let at =  (null), most = -1; for (const [from, to] of places(text, c, how)) { const n = to - from < least ? -1 : near(text.slice(from, how ? to : Math.min(to, from + 4000)), words); if (n >= 0 && (how ? n >= most : n > most)) { at = [from, to]; most = n; } } return at; };
  sectionsOf(cite).forEach((c, i) => { const at = best(c, 2, 80) || best(c, 1, 80) || (i ? null : best(c, 0, 200)); if (at && !out.some(x => x[0] === at[0])) out.push(at); });
  return out.map(([from, to]) => [from, Math.min(to, ...out.map(x => x[0]).filter(x => x > from + 80))]);
}

function part(text, cite, says = '') {
  const words = wordsIn(says), its = stands(text, cite, words); if (its.length) return its.map(([from, to]) => text.slice(from, Math.min(to, from + 4000)).trim()).join('\n');
  const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
  const best = text.split(/(?<=[.!?])\s+/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
}

function pieces(text, words, most, begins) {
  if (text.length <= most) return text.trim(); const all = ['']; for (const s of text.split(/(?<=[.;:])\s+/).flatMap(x => x.match(/[^]{1,1200}/g) || [])) { if (all[all.length - 1].length > 500) all.push(''); all[all.length - 1] += s + ' '; }
  const kept = new Set(begins ? [0] : []); let left = most - (begins ? all[0].length : 0); for (const [i] of all.map((p, i) =>  ([i, near(p, words)])).sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (!kept.has(i) && all[i].length <= left) { kept.add(i); left -= all[i].length; }
  return [...kept].sort((a, b) => a - b).map((i, n, list) => (n && list[n - 1] !== i - 1 ? '[…] ' : '') + all[i]).join('').trim();
}

function passages(text, r, most) {
  const says = [r.title, r.says, r.value].join(' '), words = wordsIn(says), its = stands(text, r.cite, words); if (!its.length) return part(text, r.cite, says) && pieces(text, words, most, false);
  return its.map(([from, to]) => pieces(text.slice(from, to), words, Math.floor(most / its.length), true)).join('\n\n');
}
; self.OLD = { plain, stands, wordsOf, wordsIn, passages }; })()
;
var N=Number;
var BLOCK = /<\/?(?:p|div|h[1-6]|li|[uod]l|dt|dd|table|tr|t[dh]|section|article|header|footer|nav|main|aside|form|blockquote|pre|center|[bh]r|heading|marginalnote|label|historicalnote)\b[^>]*>/gi;
var lines = t => t.replace(/(?<=\w)[\u2010-\u2015](?=\w)/g, '-').replace(/(?:\. ?){5,}/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
var withoutWhose = t => t.replace(/^[^\n]{0,200}(?:©|&copy;)[^\n]{0,200}(?:\n|$)/gm, '');
var plain = html => lines(String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').replace(BLOCK, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, c) => String.fromCodePoint(Math.min(parseInt(c, x ? 16 : 10) || 32, 1114111))).replace(/&quot;|&[lr]dquo;/g, '"').replace(/&[lr]squo;/g, "'").replace(/&sect;/g, '§').replace(/&[nm]dash;/g, '–').replace(/&amp;/g, '&'));
function wordsOf(bytes, type) {
  const as = ( v) => { try { return new TextDecoder(v).decode(bytes); } catch { return ''; } }; let text = as((/charset="?([\w-]+)/i.exec(type) || [])[1] || 'utf-8') || as('utf-8'); if (text.includes('\ufffd')) text = as('windows-1252'); if (!/json/.test(type)) return plain(text);
  try { return /geo\+json/.test(type) ? ROWS + [...text.matchAll(/"properties"\s*:\s*(\{[^{}]*\})/g)].map(m => textsIn(JSON.parse(m[1])).join(' ')).join('\n') : textsIn(JSON.parse(text)).join('\n'); } catch { return ''; }
}
var textsIn = v => (typeof v === 'string' ? [plain(v)].filter(Boolean) : v && typeof v === 'object' ? Object.values(v).flatMap(textsIn) : []);
var ROWS = 'rows\n', isRows = ( t) => t.startsWith(ROWS);
var rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const either = v => rx(v).replace(/[A-Za-z]/g, c => '[' + c.toUpperCase() + c.toLowerCase() + ']');      // the letter behind a number, as in 447-B, is a small one on some pages
var wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = ( text,  words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
var LONG = 40000, LEAST = 150, SIDE = 24, PAGE = '\f';      // what is read of one section at the most, what a page has to say to be one, how many sites are open side by side, and what stands between two pages
var sectionsOf = cite => String(cite || '').split(';').flatMap(c => { const m = /^(.*?(?:§§|\b(?:ss|arts)\.)\s*)(\S.*)$/.exec(c.trim()); return m ? m[2].split(/,\s*|\s+(?:and|to)\s+/).filter(x => /\d/.test(x)).map(x => m[1] + x) : c.trim() || []; });
var numberOf = cite => (/^\d+[A-Z]? O\.S\. § /.test(cite) ? cite.replace(' O.S. § ', '-') : (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(cite) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(cite) || [])[1] || '');
function places(text, cite, how) {
  const num = numberOf(cite), act = /^\d{1,3}[A-Z]{0,2}$/.test(num), on = parseInt(num, 10), then = '(?:' + (on + 1) + '|' + on + '[A-Z]{1,2}|' + rx(num) + '\\.\\d+)', head = '\\s?[.\\]]?\\s*(?:\\([1aA]\\)\\s*(?:\\([1aAi]\\)\\s*)?)?[\\p{Lu}“"]', line = '(?:^|\\n)(?:§+ ?|(?:[A-Z]' + (act ? '[a-z.]{1,9}' : '[\\w.]{0,9}') + ' ){0,2})', out =  ([]); if (!num || (act && !how)) return out;
  const kin = rx(num.replace(/\d+[A-Za-z]*$/, '')), after = [...(how > 2 ? [line + (act ? then : kin + '\\d[\\w.:-]*') + head] : []), act ? '\\s' + then + head : (kin ? '[^\\w.]' + kin : '§\\s*') + '\\d[\\w.:-]*\\.?\\s+[\\p{Lu}“"]'].map(x => new RegExp(x, 'u'));
  const begins = new RegExp((how > 2 ? line : how > 1 ? '(?:^|(?<![a-z,]|ORS|\\bss?\\.|\\bc\\.)[^\\w.])' : '(?:^|[^\\w.])') + '(?=' + num.split(/(?<=[A-Za-z])(?=\.)/).map(act ? rx : either).join('\\s?') + (how ? head : '(?!\\w)') + ')', 'gu');
  for (const m of text.matchAll(begins)) { const at = m.index + m[0].length, from = at + num.length + 1, rest = text.slice(from, from + LONG).split(PAGE)[0], end = after.map(x => rest.search(x)).find(i => i >= 0) ?? -1; out.push([at, from + (end < 0 ? rest.length : end)]); if (out.length === 100) break; }
  return out;
}
function stands(text, cite, words) {
  const out =  ([]), best = (c, how, least) => { let at =  (null), most = -1; for (const [from, to] of places(text, c, how)) { const its = text.slice(from, Math.min(to, from + 6000)), act = /^\d{1,3}[A-Z]{0,2}[.\s]*[(\p{Lu}]/u.test(its), page = act ? text.lastIndexOf(PAGE, from) + 1 : 0, n = to - from < least ? -1 : near(its, words) + (act && /^\w+[.\s]*\((?:1|a)\)/i.test(its) ? 3 : 0) + (act && text.slice(page, page + 4000).split(PAGE)[0].toLowerCase().includes(c.split(',')[0].trim().toLowerCase()) ? 4 : 0); if (n >= 0 && (how ? n >= most : n > most)) { at = [from, to]; most = n; } } return at && (most > 2 || (how > 1 && /[^\n]{60}/.test(text.slice(...at)))) ? { at, n: most } : null; };
  sectionsOf(cite).forEach((c, i) => {
    const own = best(c, 3, 80), other = best(c, 2, 80) || best(c, 1, 80), said = own || other || i ? null : best(c, 0, 200);
    const at = own && !(other && other.n > 2 * own.n + 2) ? own.at : other ? other.at : said && said.n > 2 ? said.at : null; if (at && !out.some(x => x[0] === at[0])) out.push(at);
  });
  return out.map(([from, to]) => [from, Math.min(to, ...out.map(x => x[0]).filter(x => x > from + 80))]);
}
function part(text, cite, says = '') {
  const words = wordsIn(says), its = stands(text, cite, words); if (its.length) return its.map(([from, to]) => text.slice(from, Math.min(to, from + 4000)).trim()).join('\n');
  const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
  const best = text.split(/(?<=[.!?])\s+|\n/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
}
function pieces(text, words, most, begins) {
  if (text.length <= most) return text.trim(); const all = ['']; for (const s of text.split(/(?<=[.;:])\s+/).flatMap(x => x.match(/[^]{1,1200}/g) || [])) { if (all[all.length - 1].length > 500) all.push(''); all[all.length - 1] += s + ' '; }
  const kept = new Set(begins ? [0] : []); let left = most - (begins ? all[0].length : 0); for (const [i] of all.map((p, i) =>  ([i, near(p, words)])).sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (!kept.has(i) && all[i].length <= left) { kept.add(i); left -= all[i].length; }
  return [...kept].sort((a, b) => a - b).map((i, n, list) => (n && list[n - 1] !== i - 1 ? '[…] ' : '') + all[i]).join('').trim();
}
function passages(text, r, most) {
  const says = [r.title, r.says, r.value].join(' '), words = wordsIn(says), its = stands(text, r.cite, words); if (!its.length) return part(text, r.cite, says) && pieces(text, words, most, false);
  return its.map(([from, to]) => pieces(text.slice(from, to), words, Math.floor(most / its.length), true)).join('\n\n');
}

;

async function BRIEF(tags, urls = null) { const o = []; let same = 0; for (const tag of tags) { const r = await LAWOF(tag); if (!r) continue; const now = [], was = []; for (const u of urls || r.urls) { try { const x = await fetch(u), b = new Uint8Array(await x.arrayBuffer()); if (String.fromCharCode(...b.slice(0, 5)) === '%PDF-') { const d = await self.MenchKnowledge.read(Object.assign(new Blob([b]), { name: 'law.pdf' }), self.MenchData); now.push(lines(String(d.text || ''))); was.push(String(d.text || '').replace(/\s+/g, ' ').trim()); } else if (!x.ok) { now.push('HTTP ' + x.status); was.push(''); } else { const k = x.headers.get('content-type') || ''; now.push(wordsOf(b, k)); was.push(OLD.wordsOf(b, k)); } } catch (e) { now.push('ERR ' + e.message); was.push(''); } } const a = now.join('\n'), c = was.join(' '), w = wordsIn([r.title, r.says, r.value].join(' ')), x = stands(a, r.cite, w), y = OLD.stands(c, r.cite, w), f = (t, [i, j], n) => (j - i) + ' ' + t.slice(i, i + n).replace(/\s+/g, ' '), key = (t, l) => l.map(([i]) => t.slice(i, i + 60).replace(/[^\w]/g, '').slice(0, 30)).join('|'); if (x.length && x.length === sectionsOf(r.cite).length && key(a, x) === key(c, y)) { same++; continue; } o.push('## ' + tag + ' | ' + r.cite.slice(-60) + ' | page ' + a.length + ' | now ' + x.length + ' of ' + sectionsOf(r.cite).length + x.map(p => '\n  now ' + f(a, p, 130)).join('') + y.map(p => '\n  was ' + f(c, p, 80)).join('') + (x.length ? '' : '\n  NONE: ' + passages(a, r, 6000).slice(0, 100).replace(/\n/g, '⏎') + ' //// ' + a.slice(0, 100).replace(/\n/g, '⏎'))); await new Promise(r => setTimeout(r, 150)); } return same + ' of ' + tags.length + ' the same and found\n' + o.join('\n'); }
async function SITE(host) { await LAWOF('x'); return BRIEF([...LAWS].filter(([h, x]) => x.includes('//' + host) && /@LawCitation/.test(x)).map(x => x[0])); }
var isFile = t => t.startsWith('pdf '), LAWS = null, RAW = '@RAW@';
async function LAWOF(tag) { LAWS = LAWS || new Map((await (await fetch(RAW + '/out/law.json')).json()).intents.map(i => [i.h, i.text])); const x = LAWS.get(tag); if (!x) return null; const [title, , , ...rest] = x.split('\n'), says = rest.join('\n').split('\n@')[0], at = k => (new RegExp('@' + k + ' (.*)').exec(x) || [])[1] || '', texts = [...x.matchAll(/@LawPageForPrograms (\S+)/g)].map(m => m[1]); return { hashtag: tag, title, says, cite: at('LawCitation'), value: at('LawValue'), urls: texts.length ? texts : [at('LawPage')] }; }
var KEPTPAGES = new Map(); async function WORDS(u) { if (KEPTPAGES.has(u)) return KEPTPAGES.get(u); const r = await fetch(u), b = new Uint8Array(await r.arrayBuffer()); let t = ''; if (String.fromCharCode(...b.slice(0, 5)) === '%PDF-') { const d = await self.MenchKnowledge.read(Object.assign(new Blob([b]), { name: 'law.pdf' }), self.MenchData); t = lines(String(d.text || '')); } else t = r.ok ? wordsOf(b, r.headers.get('content-type') || '') : 'HTTP ' + r.status; KEPTPAGES.set(u, t); return t; }
async function TRY(tags, n = 150, z = 70, most = 12000, urls = null) { const o = []; for (const tag of tags) { const r = await LAWOF(tag); if (!r) { o.push('## ' + tag + ' NONE'); continue; } const texts = []; for (const u of urls || r.urls) { try { texts.push(await WORDS(u)); } catch (e) { texts.push('ERR ' + e.message); } } const text = texts.join('\n'), its = stands(text, r.cite, wordsIn([r.title, r.says, r.value].join(' '))), p = passages(text, r, most); o.push('## ' + tag + ' | ' + r.cite + ' | page ' + text.length + ' | ' + its.length + ' of ' + sectionsOf(r.cite).length + ' found | shown ' + p.length + its.map(([x, y]) => '\n  ' + (y - x) + ': ' + text.slice(x, x + n).replace(/\n/g, '⏎') + (y - x > n + z ? ' … ' + text.slice(y - z, y).replace(/\n/g, '⏎') + ' ‖ ' + text.slice(y, y + 50).replace(/\n/g, '⏎') : '')).join('') + (its.length ? '' : '\n  NO SECTION: ' + p.slice(0, n).replace(/\n/g, '⏎') + ' //// ' + text.slice(0, 120).replace(/\n/g, '⏎'))); } return o.join('\n'); }
