// https://mench.com/@3900164 Connectors
// A request to an address somebody typed: the endpoint of an AI app that an administrator named on Mench
// (@AIEndpoint), or that a member gave for a service of their own (apps/3467924.js).
//
// An address of this site's own network must never be asked because somebody named it. So:
//   the address   https, a host name with a dot in it (never a bare number, never a name of a local network), the
//                 usual port, nothing to sign in with inside it, no question mark and no fragment
//   the lookup    the name is looked up first, and every address it has must be a public one
//   the request   goes to exactly the address that was checked, under the name it was asked for, so a name that
//                 answers differently a moment later changes nothing. No redirect is followed
// What comes back is read as JSON, up to a size; anything else is a status and nothing more.
//
// An MCP server a member connected (apps/5707023.js) is asked the same way, and may answer with a stream of events in
// place of one JSON object. So a caller may ask for `raw`: the response's headers and its text come back too, and a
// stream is read event by event until the message the caller is waiting for (`until`) has arrived.
'use strict';
const https = require('https'), net = require('net'), dns = require('dns').promises;
const { StringDecoder } = require('string_decoder');
const { publicAddress } = require('./apps/7694841.oauth');

const PORTS = new Set(['', '443', '8443']);
const LOCAL = /\.(local|localhost|internal|intranet|lan|home|corp|private|test|invalid|example)$/i;
// The address as it is kept: lower-case host, no slash at the end. Null when it is not one this code will ask.
function endpoint(address) {
  const s = String(address ?? '').trim().replace(/\/+$/, '');
  if (s.length < 12 || s.length > 300 || !/^https:\/\//i.test(s) || /[\s<>"'\\^`{|}#?]/.test(s)) return null;
  if (/\/\.{1,2}(\/|$)/.test(s.replace(/^https:\/\/[^/]*/i, ''))) return null;      // no path that climbs: read as typed, before it is made tidy
  let u; try { u = new URL(s); } catch (e) { return null; }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || !PORTS.has(u.port)) return null;
  if (net.isIP(host) || !host.includes('.') || host.endsWith('.') || LOCAL.test(host) || !/^[a-z0-9.-]+$/i.test(host)) return null;
  return (u.origin + u.pathname).replace(/\/+$/, '');
}

// The JSON messages a stream of server-sent events carries, in order: each event's `data` lines joined, read as JSON.
// A line that opens with a colon is a comment, and an event whose data is not JSON is passed over. `rest` is what
// follows the last whole event: the start of one that has not all arrived yet.
function events(text) {
  const out = [], parts = String(text).split(/\r\n\r\n|\n\n|\r\r/), rest = parts.pop();
  for (const part of parts) {
    const data = part.split(/\r\n|\n|\r/).filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, '')).join('\n');
    if (!data.trim()) continue;
    try { out.push(JSON.parse(data)); } catch (e) { /* not JSON: nothing this code reads */ }
  }
  return { messages: out, rest };
}

// What reads a response as it arrives. `take(chunk)` and `end()` each give the answer once it is known, and null before:
// { status, data }, and with `raw` { status, data, text, headers } too. JSON is read whole at the end. A stream of events
// With `whole` as well, `text` is all that came back and not its first 2,000 letters: a page read for its words (apps/7694820.js). With `bytes`, what came back is given as
// it came, for a picture: { status, headers, bytes }.
// is read event by event: the first message `until` says yes to is the answer, and nothing after it is waited for;
// without `until` the last message it carried is. One that grows past `most` answers { status: 0 }.
function reader({ status, headers = {}, raw = false, whole = false, bytes = false, until, most = 8 * 1024 * 1024 }) {
  const stream = !!raw && /^text\/event-stream\b/i.test(String(headers['content-type'] || '')), words = new StringDecoder('utf8'), parts = [];
  let size = 0, waiting = '', last = null, over = null;
  const give = (data, text) => (over = { status: status || 0, data, ...(raw ? { text, headers } : {}) });
  const read = chunk => { const got = events(waiting + chunk); waiting = got.rest; for (const m of got.messages) { last = m; if (until && until(m)) return give(m, ''); } return null; };
  return {
    take(d) { if (over) return over; size += d.length; if (size > most) return (over = { status: 0, data: null }); if (stream) return read(words.write(d)); parts.push(d); return null; },
    end() {
      if (over) return over;
      if (bytes) return (over = { status: status || 0, data: null, headers, bytes: Buffer.concat(parts) });
      if (stream) return read(words.end() + '\n\n') || give(until ? null : last, '');
      const text = Buffer.concat(parts).toString('utf8'); let data = null; try { data = JSON.parse(text); } catch (e) { /* not JSON: the status says enough */ }
      return give(data, whole ? text : text.slice(0, 2000)); } };
}

// One request to an address already checked by endpoint(). { status, data }: status 0 when nothing came back.
const send = (u, address, family, { method, headers, body, form, ms, most, raw, whole, bytes, until }) => new Promise(resolve => {
  let done = false; const end = v => { if (!done) { done = true; resolve(v); } };
  const text = form ? Buffer.from(new URLSearchParams(form).toString()) : body === undefined ? null : Buffer.from(JSON.stringify(body));      // form: a sign-in is asked for as a form is sent, and answered in JSON
  const req = https.request({ host: address, family, port: Number(u.port) || 443, method, path: u.pathname + u.search, servername: u.hostname,
    headers: { host: u.host, accept: 'application/json', 'user-agent': 'Mench (https://mench.com)', ...(text ? { 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json', 'content-length': text.length } : {}), ...headers }, timeout: ms }, res => {
    const r = reader({ status: res.statusCode || 0, headers: res.headers, raw, whole, bytes, until, most });
    res.on('data', d => { const got = r.take(d); if (got) { req.destroy(); end(got); } });
    res.on('end', () => end(r.end()));
    res.on('error', () => end({ status: 0, data: null }));
  });
  req.on('timeout', () => { req.destroy(); end({ status: 0, data: null, late: true }); });
  req.on('error', e => end({ status: 0, data: null, why: String((e && /** @type {any} */ (e).code) || '') }));      // (why: what the network says of it, such as ECONNREFUSED)
  if (text) req.write(text);
  req.end();
});

// Ask an address somebody typed. `deps.lookup` and `deps.send` stand in for the network in a test.
// A question that only reads is tried at a second address of the same name when the first did not answer; nothing that
// writes is ever sent twice.
async function call(url, { method = 'GET', headers = {}, body, form, ms = 15000, most = 8 * 1024 * 1024, raw = false, whole = false, bytes = false, until } = {}, deps = {}) {
  let u; try { u = new URL(String(url)); } catch (e) { return { status: 0, data: null }; }
  if (!endpoint(u.origin + u.pathname)) return { status: 0, data: null, refused: 'address' };
  let found = [];
  try { found = await (deps.lookup || (h => dns.lookup(h, { all: true, verbatim: true })))(u.hostname); } catch (e) { return { status: 0, data: null }; }
  if (!found.length || found.some(a => !publicAddress(a.address))) return { status: 0, data: null, refused: 'private' };      // one inside address among them is enough to refuse the name
  const order = [...found].sort((x, y) => (x.family === 6) - (y.family === 6)).slice(0, method === 'GET' && body === undefined && !form ? 2 : 1);
  let got = { status: 0, data: null };
  for (const a of order) { got = await (deps.send || send)(u, a.address, a.family, { method, headers, body, form, ms, most, raw, whole, bytes, until }); if (got.status || got.late) break; }
  return got;
}

module.exports = { endpoint, call, events, reader };
