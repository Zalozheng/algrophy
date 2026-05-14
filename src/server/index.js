import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { URL } from 'node:url';
import { scan } from '../scanner/index.js';
import { safeResolve } from './security.js';
import { neighbors, shortestPath, search, godNodes } from '../graph/query.js';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

export async function startServer({ projectDir, uiDir, host = '127.0.0.1', port = 18088 }) {
  let graphCache = null;
  async function getGraph(force = false) {
    if (!graphCache || force) graphCache = await scan(projectDir);
    return graphCache;
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const p = url.pathname;

      if (p === '/') {
        return sendFile(res, path.join(uiDir, 'index.html'));
      }
      if (p === '/api/graph') {
        const g = await getGraph(url.searchParams.get('refresh') === '1');
        return sendJSON(res, g);
      }
      if (p === '/api/file') {
        const rel = url.searchParams.get('path') || '';
        if (!rel) return sendError(res, 400, 'missing path');
        const abs = safeResolve(projectDir, rel);
        if (!abs) return sendError(res, 403, 'forbidden');
        try {
          const buf = await fs.readFile(abs);
          res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
          return res.end(buf);
        } catch (e) {
          return sendError(res, 500, e.message);
        }
      }
      if (p === '/api/query') {
        const g = await getGraph();
        const q = url.searchParams.get('q') || '';
        return sendJSON(res, search(g, q));
      }
      if (p === '/api/neighbors') {
        const g = await getGraph();
        const id = url.searchParams.get('id');
        const depth = Number(url.searchParams.get('depth') || 1);
        if (!id) return sendError(res, 400, 'missing id');
        return sendJSON(res, neighbors(g, id, depth));
      }
      if (p === '/api/path') {
        const g = await getGraph();
        const from = url.searchParams.get('from');
        const to = url.searchParams.get('to');
        if (!from || !to) return sendError(res, 400, 'missing from/to');
        return sendJSON(res, shortestPath(g, from, to));
      }
      if (p === '/api/god') {
        const g = await getGraph();
        const k = Number(url.searchParams.get('k') || 10);
        return sendJSON(res, godNodes(g, k));
      }

      // Static UI assets
      if (p.startsWith('/ui/')) {
        const rel = p.slice(4);
        const abs = path.resolve(uiDir, rel);
        if (!abs.startsWith(path.resolve(uiDir))) return sendError(res, 403);
        return sendFile(res, abs);
      }

      sendError(res, 404, 'not found');
    } catch (e) {
      sendError(res, 500, e.message);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  return server;
}

async function sendFile(res, abs) {
  try {
    const buf = await fs.readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(buf);
  } catch {
    sendError(res, 404, 'not found');
  }
}

function sendJSON(res, data) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function sendError(res, code, msg = '') {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(msg);
}
