// A request to an address somebody typed: the endpoint of an AI app that an administrator named on the ledger
// (@AIEndpoint), or that a member gave for a service of their own (ai.js).
//
// An address of this site's own network must never be asked because somebody named it. So:
//   the address   https, a host name with a dot in it (never a bare number, never a name of a local network), the
//                 usual port, nothing to sign in with inside it, no question mark and no fragment
//   the lookup    the name is looked up first, and every address it has must be a public one
//   the request   goes to exactly the address that was checked, under the name it was asked for, so a name that
//                 answers differently a moment later changes nothing. No redirect is followed
// What comes back is read as JSON, up to a size; anything else is a status and nothing more.
'use strict';
const https = require('https'), net = require('net'), dns = require('dns').promises;
const { publicAddress } = require('./oauth');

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

// One request to an address already checked by endpoint(). { status, data }: status 0 when nothing came back.
const send = (u, address, family, { method, headers, body, ms, most }) => new Promise(resolve => {
  let done = false; const end = v => { if (!done) { done = true; resolve(v); } };
  const text = body === undefined ? null : Buffer.from(JSON.stringify(body));
  const req = https.request({ host: address, family, port: Number(u.port) || 443, method, path: u.pathname + u.search, servername: u.hostname,
    headers: { host: u.host, accept: 'application/json', 'user-agent': 'Mench (https://mench.com)', ...(text ? { 'content-type': 'application/json', 'content-length': text.length } : {}), ...headers }, timeout: ms }, res => {
    const parts = []; let size = 0;
    res.on('data', d => { size += d.length; if (size > most) { req.destroy(); return end({ status: 0, data: null }); } parts.push(d); });
    res.on('end', () => { let data = null; try { data = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch (e) { /* not JSON: the status says enough */ } end({ status: res.statusCode || 0, data }); });
    res.on('error', () => end({ status: 0, data: null }));
  });
  req.on('timeout', () => { req.destroy(); end({ status: 0, data: null, late: true }); });
  req.on('error', () => end({ status: 0, data: null }));
  if (text) req.write(text);
  req.end();
});

// Ask an address somebody typed. `deps.lookup` and `deps.send` stand in for the network in a test.
// A question that only reads is tried at a second address of the same name when the first did not answer; nothing that
// writes is ever sent twice.
async function call(url, { method = 'GET', headers = {}, body, ms = 15000, most = 8 * 1024 * 1024 } = {}, deps = {}) {
  let u; try { u = new URL(String(url)); } catch (e) { return { status: 0, data: null }; }
  if (!endpoint(u.origin + u.pathname)) return { status: 0, data: null, refused: 'address' };
  let found = [];
  try { found = await (deps.lookup || (h => dns.lookup(h, { all: true, verbatim: true })))(u.hostname); } catch (e) { return { status: 0, data: null }; }
  if (!found.length || found.some(a => !publicAddress(a.address))) return { status: 0, data: null, refused: 'private' };      // one inside address among them is enough to refuse the name
  const order = [...found].sort((x, y) => (x.family === 6) - (y.family === 6)).slice(0, method === 'GET' && body === undefined ? 2 : 1);
  let got = { status: 0, data: null };
  for (const a of order) { got = await (deps.send || send)(u, a.address, a.family, { method, headers, body, ms, most }); if (got.status || got.late) break; }
  return got;
}

module.exports = { endpoint, call };
