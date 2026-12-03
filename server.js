// Mench web server. No dependencies: serves the web app and the protocol engine.
// One server answers for many domains. Each domain is a user on the ledger (mench.com is @MENCH),
// and the request's host name decides whose home page loads.
// The API that writes to PostgreSQL through mench.append() is added here next.
const http = require('http');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, 'web');
const FILES = { '/engine/mench.js': path.join(__dirname, 'engine', 'mench.js') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

// SITES: { "example.org": { "id": 1, "handle": "Example", "name": "Example", "tagline": "", "cover": "https://...", "background": "https://..." } }
// Until the server reads domains from the ledger, they come from this environment variable.
let SITES = {};
try { SITES = JSON.parse(process.env.SITES || '{}'); } catch (e) { console.error('SITES is not valid JSON'); }
const HOME = { id: 2738, handle: 'MENCH', name: 'Mench', tagline: '', cover: '', background: '' };
const siteFor = req => {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0].replace(/^www\./, '');
  return { ...HOME, ...(SITES[host] || SITES['mench.com'] || {}), host };
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const media = url => /^https:\/\/[^\s"'<>]+$/.test(url || '') ? url : '';

function page(html, site) {
  const bg = media(site.background), video = /\.(mp4|webm|mov)(\?|$)/i.test(bg);
  const backdrop = !bg ? '' : video
    ? '<video class="backdrop" src="' + esc(bg) + '" autoplay muted loop playsinline></video>'
    : '<div class="backdrop" style="background-image:url(&quot;' + esc(bg) + '&quot;)"></div>';
  return html.replace(/\{\{name\}\}/g, esc(site.name)).replace(/\{\{handle\}\}/g, esc(site.handle)).replace(/\{\{tagline\}\}/g, esc(site.tagline))
    .replace('{{backdrop}}', backdrop).replace('{{cover}}', media(site.cover) ? '<img class="cover" src="' + esc(media(site.cover)) + '" alt="">' : '')
    .replace('{{site}}', JSON.stringify({ id: site.id, handle: site.handle, name: site.name, host: site.host }).replace(/</g, '\\u003c'));
}

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  const site = siteFor(req);
  if (url === '/site.json') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-cache' }); return res.end(JSON.stringify(site)); }
  let file = FILES[url] || path.join(WEB, path.normalize(url));
  if (!FILES[url] && !file.startsWith(WEB + path.sep) && file !== WEB) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, stat) => {
    if (err || stat.isDirectory()) file = path.join(WEB, 'index.html');            // every other path is the app
    fs.readFile(file, (e, data) => {
      if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
      const type = TYPES[path.extname(file)] || 'application/octet-stream', html = type.startsWith('text/html');
      res.writeHead(200, { 'content-type': type, 'cache-control': html ? 'no-cache' : 'public, max-age=300' });
      res.end(html ? page(data.toString('utf8'), site) : data);
    });
  });
}).listen(process.env.PORT || 3000, () => console.log('Mench is listening on port ' + (process.env.PORT || 3000) + ' for ' + (Object.keys(SITES).join(', ') || 'one site')));
