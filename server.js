// Mench web server. No dependencies: serves the web app and the protocol engine.
// The API that writes to PostgreSQL through mench.append() is added here next.
const http = require('http');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, 'web');
const FILES = { '/engine/mench.js': path.join(__dirname, 'engine', 'mench.js') };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };

http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  let file = FILES[url] || path.join(WEB, path.normalize(url));
  if (!FILES[url] && !file.startsWith(WEB + path.sep) && file !== WEB) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, stat) => {
    if (err || stat.isDirectory()) file = path.join(WEB, 'index.html');            // every other path is the app
    fs.readFile(file, (e, data) => {
      if (e) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
      const type = TYPES[path.extname(file)] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': type, 'cache-control': type.startsWith('text/html') ? 'no-cache' : 'public, max-age=300' });
      res.end(data);
    });
  });
}).listen(process.env.PORT || 3000, () => console.log('Mench is listening on port ' + (process.env.PORT || 3000)));
