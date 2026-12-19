// شش تاج — reverse proxy for Railway (no dependencies).
// Forwards every HTTP request and WebSocket upgrade to the main SheshTaj server,
// so players reach the game through this unfiltered address.
const http = require('http');
const https = require('https');
const tls = require('tls');

const TARGET = new URL(process.env.TARGET || 'https://6taaj.sivrsc-dev.workers.dev');
const PORT = +process.env.PORT || 8080;
const HOP = new Set(['connection', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade', 'te', 'trailer', 'host']);

function fwdHeaders(req) {
  const h = {};
  for (const [k, v] of Object.entries(req.headers)) if (!HOP.has(k)) h[k] = v;
  h.host = TARGET.host;
  h['x-forwarded-host'] = req.headers.host || '';
  h['x-forwarded-proto'] = 'https';
  return h;
}

const server = http.createServer((req, res) => {
  if (req.url === '/__health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  const up = https.request({ host: TARGET.hostname, port: TARGET.port || 443, method: req.method, path: req.url, headers: fwdHeaders(req), servername: TARGET.hostname }, (r) => {
    const h = { ...r.headers };
    // keep redirects on this address
    if (h.location && h.location.startsWith(TARGET.origin)) h.location = h.location.slice(TARGET.origin.length) || '/';
    delete h['transfer-encoding']; delete h.connection;
    res.writeHead(r.statusCode || 502, h);
    r.pipe(res);
  });
  up.on('error', (e) => { if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' }); res.end('upstream error: ' + e.message); });
  req.pipe(up);
});

// WebSocket: open a TLS socket to the target, replay the upgrade request, then pipe both ways
server.on('upgrade', (req, sock, head) => {
  const up = tls.connect({ host: TARGET.hostname, port: +TARGET.port || 443, servername: TARGET.hostname }, () => {
    const h = fwdHeaders(req);
    h.connection = 'Upgrade'; h.upgrade = req.headers.upgrade || 'websocket';
    let raw = `${req.method} ${req.url} HTTP/1.1\r\n`;
    for (const [k, v] of Object.entries(h)) for (const x of [].concat(v)) raw += `${k}: ${x}\r\n`;
    up.write(raw + '\r\n');
    if (head && head.length) up.write(head);
    up.pipe(sock); sock.pipe(up);
  });
  const kill = () => { sock.destroy(); up.destroy(); };
  up.on('error', kill); sock.on('error', kill); up.on('close', kill); sock.on('close', kill);
  sock.setNoDelay(true); sock.setKeepAlive(true, 30000);
});

server.keepAliveTimeout = 65000;
server.listen(PORT, () => console.log(`SheshTaj proxy on :${PORT} → ${TARGET.origin}`));
