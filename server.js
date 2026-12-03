// Servidor local ligero (sin dependencias externas) para guardar imágenes en /img y sincronizar el catálogo para Git.
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const IMG_DIR = path.join(ROOT, 'img');
const CATALOG_FILE = path.join(ROOT, 'js', 'catalog-data.js');
const PORT = Number(process.env.PORT) || 3000;
const HOST = '127.0.0.1';
const MAX_BODY = 6 * 1024 * 1024; // 6 MB

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const IMG_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const SAFE_IMG_PATH_RE = /^img\/[a-zA-Z0-9._-]+$/;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('El archivo es demasiado grande'), { status: 413 }));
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
        reject(Object.assign(new Error('JSON inválido'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function slugify(text) {
  const s = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return s || 'producto';
}

function saveImageFromDataUrl(name, dataUrl) {
  const m = IMG_RE.exec(String(dataUrl || ''));
  if (!m) throw Object.assign(new Error('Formato de imagen no válido (usa JPG, PNG o WEBP)'), { status: 400 });
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  const buf = Buffer.from(m[2], 'base64');
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const filename = `${slugify(name)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  fs.writeFileSync(path.join(IMG_DIR, filename), buf);
  return `img/${filename}`;
}

function writeCatalog(payload) {
  const version = Number(payload.version) || Date.now();
  const data = {
    version,
    settings: payload.settings || {},
    products: Array.isArray(payload.products) ? payload.products : [],
    winners: Array.isArray(payload.winners) ? payload.winners : [],
  };
  const content =
    '// Catálogo e imágenes sincronizados automáticamente para Git y despliegue estático.\n' +
    `window.VET_INITIAL_CATALOG = ${JSON.stringify(data, null, 2)};\n`;
  fs.writeFileSync(CATALOG_FILE, content, 'utf8');

  const removed = Array.isArray(payload.removedImages)
    ? payload.removedImages
    : payload.removedImage
      ? [payload.removedImage]
      : [];
  const stillUsed = new Set(data.products.map((p) => p && p.image).filter(Boolean));
  for (const rel of removed) {
    if (typeof rel !== 'string' || !SAFE_IMG_PATH_RE.test(rel) || stillUsed.has(rel)) continue;
    const target = path.join(IMG_DIR, path.basename(rel));
    try { fs.unlinkSync(target); } catch { /* ignorar si ya no existe */ }
  }
  return version;
}

function serveStatic(req, res, pathname) {
  const clean = decodeURIComponent(pathname).replace(/^\/+/, '');
  const rel = clean || 'index.html';
  const filePath = path.resolve(ROOT, rel);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    res.end('Prohibido');
    return;
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No encontrado');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = urlObj.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/local-sync/status') {
      return sendJson(res, 200, { ok: true, imgDir: 'img' });
    }
    if (req.method === 'POST' && pathname === '/api/local-sync/image') {
      const body = await readJsonBody(req);
      const savedPath = saveImageFromDataUrl(body.name, body.dataUrl);
      return sendJson(res, 200, { path: savedPath });
    }
    if (req.method === 'POST' && pathname === '/api/local-sync/catalog') {
      const body = await readJsonBody(req);
      const version = writeCatalog(body);
      return sendJson(res, 200, { ok: true, version });
    }
    if (req.method === 'GET' || req.method === 'HEAD') {
      return serveStatic(req, res, pathname);
    }
    return sendJson(res, 405, { error: 'Método no permitido' });
  } catch (err) {
    return sendJson(res, err.status || 500, { error: err.message || 'Error interno' });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`El puerto ${PORT} ya está en uso. Es probable que el servidor ya esté abierto.`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, HOST, () => {
  console.log(`Servidor local listo en http://${HOST}:${PORT}`);
  console.log(`Las imágenes que subas desde el panel se guardarán automáticamente en: ${IMG_DIR}`);
  console.log('No cierres esta ventana mientras uses el panel. Pulsa Ctrl+C para salir.');
});
