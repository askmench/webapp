// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). The page of a site that hands over its own certificate alone, read as a browser reads it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* The sites of some governments, such as the legislature of Illinois, hand over their own certificate and not the one that stands between it and a root. A browser fetches that one from where the site's own says it lies. Node does not, and
   gives up (UNABLE_TO_VERIFY_LEAF_SIGNATURE). So it is fetched here, and the page is asked for with it beside the roots. Who is believed is decided as before, by the roots alone: a certificate that leads to none of them is refused. */
const tls = require('tls'), http = require('http'), https = require('https'), { X509Certificate } = require('crypto'), outbound = require('../outbound');
const between = new Map();      // what stands between a site and its root: the site → that certificate, for as long as the server runs

/** The certificate a site hands over. Nothing is asked of the site and nothing it says is believed here: the connection is for that one file @param {URL} u @returns {Promise<any>} */
const own = u => new Promise((ok, no) => { const s = tls.connect({ host: u.hostname, port: Number(u.port) || 443, servername: u.hostname, rejectUnauthorized: false, timeout: 15000 }, () => { ok(s.getPeerX509Certificate()); s.destroy(); }); s.on('error', no); s.on('timeout', () => s.destroy(new Error('no answer'))); });
/** An answer over http, where whoever gives out certificates mostly keeps them: what such a file says is worth nothing until a root stands behind it, whichever way it came. `address` is the public one that outbound.js looked up
    @param {URL} u @param {string} address @param {number} family @param {any} how @returns {Promise<any>} */
const openly = (u, address, family, { headers, ms, most }) => new Promise(ok => {
  const none = () => ok({ status: 0, data: null }), asked = http.get({ host: address, family, port: Number(u.port) || 80, path: u.pathname, headers: { host: u.hostname, ...headers }, timeout: ms }, r => { const its = outbound.reader({ status: r.statusCode, bytes: true, until: null, most }); r.on('data', d => { const got = its.take(d); if (got) { asked.destroy(); ok(got); } }); r.on('end', () => ok(its.end())); r.on('error', none); });
  asked.on('timeout', () => asked.destroy()); asked.on('error', none);
});
/** A file that lies at a public address @param {string} url @returns {Promise<Buffer>} */
const fileAt = async url => { const r = await outbound.call(url.replace(/^http:/, 'https:'), { bytes: true, headers: { accept: '*/*' }, most: 65536 }, /^http:/.test(url) ? { send: openly } : {}); if (r.status !== 200) throw new Error('the one between is not where it says'); return r.bytes; };
/** A page, asked for with a certificate beside the roots, and up to three times where the site leads on @param {URL} u @param {any} how @param {number} [on] @returns {Promise<any>} */
const ask = (u, how, on = 3) => new Promise((ok, no) => {
  https.get(u, how, r => {
    const to = r.headers.location; if (to && on && (r.statusCode || 0) >= 300 && (r.statusCode || 0) < 400) { r.resume(); const next = new URL(to, u); return next.host === u.host && next.protocol === 'https:' ? ask(next, how, on - 1).then(ok, no) : no(new Error('leads elsewhere')); }
    const parts = /** @type {Buffer[]} */ ([]); r.on('data', d => parts.push(d)); r.on('error', no); r.on('end', () => ok({ ok: r.statusCode === 200, status: r.statusCode, headers: { get: (/** @type {string} */ k) => r.headers[k] || null }, arrayBuffer: async () => Buffer.concat(parts) }));
  }).on('error', no);
});
/** What a site says at an address, as fetch gives it @param {string} url @param {{ headers?: any, signal?: any }} how @param {{ roots?: readonly any[], file?: (url: string) => Promise<Buffer> }} [deps] stand in for the network in a test @returns {Promise<any>} */
const certified = async (url, { headers, signal }, { roots = tls.rootCertificates, file = fileAt } = {}) => {
  const u = new URL(url); if (!between.has(u.host)) { const at = (/CA Issuers - URI:(\S+)/.exec((await own(u)).infoAccess || '') || [])[1]; if (!at) throw new Error('its certificate names none'); between.set(u.host, new X509Certificate(await file(at)).toString()); }
  return ask(u, { headers, signal, ca: [...roots, between.get(u.host)] });
};
module.exports = Object.assign(certified, { openly });
