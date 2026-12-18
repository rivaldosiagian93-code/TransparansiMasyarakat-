const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const publicDataHandler = require('./api/public-data');
const reportsHandler = require('./api/reports');
const ticketHandler = require('./api/ticket');

const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/icon.svg': { file: 'icon.svg', type: 'image/svg+xml; charset=utf-8' },
  '/manifest.webmanifest': { file: 'manifest.webmanifest', type: 'application/manifest+json; charset=utf-8' }
};

function enhanceResponse(res) {
  res.status = function status(code) {
    res.statusCode = code;
    return res;
  };
  res.json = function json(data) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(data));
  };
  return res;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > 4 * 1024 * 1024) {
        reject(new Error('Ukuran permintaan terlalu besar.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Format data tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const wrappedRes = enhanceResponse(res);

  if (url.pathname === '/api/public-data') {
    req.query = Object.fromEntries(url.searchParams.entries());
    await publicDataHandler(req, wrappedRes);
    return;
  }

  if (url.pathname === '/api/reports') {
    try {
      req.body = req.method === 'POST' ? await readJsonBody(req) : {};
    } catch (error) {
      wrappedRes.status(400).json({ error: error.message });
      return;
    }
    await reportsHandler(req, wrappedRes);
    return;
  }

  if (url.pathname === '/api/ticket') {
    req.query = Object.fromEntries(url.searchParams.entries());
    await ticketHandler(req, wrappedRes);
    return;
  }

  const asset = STATIC_FILES[url.pathname];
  if (req.method === 'GET' && asset) {
    const filePath = path.resolve(__dirname, asset.file);
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Gagal memuat berkas.');
        return;
      }
      res.writeHead(200, {
        'Content-Type': asset.type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(content);
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Halaman tidak ditemukan.');
});

const preferredPort = Number(process.env.PORT || 3000);
server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    server.listen(0, '127.0.0.1', () => {
      console.log(`READY http://127.0.0.1:${server.address().port}`);
    });
    return;
  }
  throw err;
});

server.listen(preferredPort, '127.0.0.1', () => {
  console.log(`READY http://127.0.0.1:${server.address().port}`);
});
