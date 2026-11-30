const http = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/logo.svg', ['logo.svg', 'image/svg+xml']],
  ...['app', 'engine', 'knowledge', 'translations'].map(name => [`/${name}.js`, [`${name}.js`, 'text/javascript; charset=utf-8']])
]);

http.createServer(async (req, res) => {
  const asset = assets.get(req.url.split('?')[0]);
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (!asset) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const data = await readFile(path.join(__dirname, asset[0]));
    res.writeHead(200, { 'Content-Type': asset[1], 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(500).end('Unable to read application file');
  }
}).listen(3000, '127.0.0.1', () => process.stdout.write('FixMate: http://localhost:3000\n'));
