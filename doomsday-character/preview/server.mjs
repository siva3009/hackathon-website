import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHARACTER_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(CHARACTER_ROOT, '..');
const THREE_ROOT = path.join(REPO_ROOT, 'node_modules', 'three');
const PORT = Number(process.env.PREVIEW_PORT || 4302);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

  if (urlPath === '/' || urlPath === '/index.html') {
    sendFile(res, path.join(__dirname, 'index.html'));
    return;
  }

  if (urlPath.startsWith('/three/')) {
    const rel = path.normalize(urlPath.slice('/three/'.length)).replace(/^(\.\.[/\\])+/, '');
    const target = path.join(THREE_ROOT, rel);
    if (!target.startsWith(THREE_ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    sendFile(res, target);
    return;
  }

  const rel = path.normalize(urlPath.replace(/^\/+/, '')).replace(/^(\.\.[/\\])+/, '');
  const target = path.join(CHARACTER_ROOT, rel);
  if (!target.startsWith(CHARACTER_ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  sendFile(res, target);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Doomsday Character Preview running at http://127.0.0.1:${PORT}/`);
});
