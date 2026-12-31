// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: a page asked for as anybody is sent it, without a sign-in. What Mench is, in full: https://mench.com/about
//
// What comes back is somebody else's. So much of it is taken in and no more, and whatever reads it (here, open.js, pages.js, read.js) goes over it once: a
// page made to be slow to read costs its reader a moment, and not their browser.

import { Nx, Lx } from './words.js';

// An address of this computer, or of a network a stranger is not in. The endings are these and whatever Mench adds to them
export const inside = host => { const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, ''); return !h.includes('.') || Lx('an address inside a network').some(w => h.endsWith('.' + w)) || /(^|\.)(local|internal|lan|home|corp|intranet|test|localhost)$/.test(h) || /^(127|10|0)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h) || h.includes(':'); };

// the first so many bytes of what is being sent, and what came of it where it breaks off
async function taken(stream, most) {
  const from = stream.getReader(), parts = []; let n = 0;
  try { while (n < most) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; } } catch (e) { if (!n) throw e; }
  from.cancel().catch(() => {}); const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; } return all.subarray(0, most);
}
// { status, url, type, text }: url is where it was found in the end, and a list may come packed
export async function fetched(address, { most = Nx('LargestPageABrowserReadsInMB') * 1e6, wait = Nx('SecondsAPageMayTakeInABrowser') * 1000, cache = 'no-cache' } = {}) {
  const r = await fetch(address, { credentials: 'omit', cache, redirect: 'follow', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(wait), headers: { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' } }), type = r.headers.get('content-type') || '', b = r.body ? await taken(r.body, most) : new Uint8Array();
  const raw = b[0] === 0x1f && b[1] === 0x8b ? await taken(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')), most) : b;
  const set = (/charset\s*=\s*["']?([\w-]+)/i.exec(type) || /<meta[^<>]+charset\s*=\s*["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(raw.subarray(0, 3000))) || [])[1] || 'utf-8'; let read; try { read = new TextDecoder(set); } catch (e) { read = new TextDecoder(); }
  return { status: r.status, url: r.url || address, type, text: read.decode(raw) };
}
