import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../src/server/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(__dirname, 'fixtures', 'mini');
const UI_DIR = path.join(__dirname, '..', 'ui');

let server;
let baseUrl;

async function ensureServer() {
  if (server) return;
  server = await startServer({ projectDir: FIXTURE, uiDir: UI_DIR, host: '127.0.0.1', port: 0 });
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
}

after(() => {
  if (server) server.close();
});

test('GET /api/graph returns nodes + edges', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/graph`);
  assert.equal(res.status, 200);
  const g = await res.json();
  assert.ok(Array.isArray(g.nodes));
  assert.ok(Array.isArray(g.edges));
  assert.ok(g.nodes.length >= 5);
});

test('GET /api/file returns file content', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/file?path=app.js`);
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.match(text, /class Widget/);
});

test('GET /api/file blocks path traversal', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/file?path=../../../etc/passwd`);
  assert.equal(res.status, 403);
});

test('GET /api/file blocks absolute path escape', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/file?path=/etc/passwd`);
  // path.resolve("/etc/passwd") escapes project root -> 403
  assert.equal(res.status, 403);
});

test('GET /api/god returns top nodes', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/god?k=3`);
  assert.equal(res.status, 200);
  const arr = await res.json();
  assert.ok(Array.isArray(arr));
  assert.ok(arr.length <= 3);
});

test('GET /api/neighbors requires id', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/neighbors`);
  assert.equal(res.status, 400);
});

test('GET /api/neighbors returns subgraph', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/api/neighbors?id=${encodeURIComponent('app.js')}&depth=1`);
  assert.equal(res.status, 200);
  const sub = await res.json();
  assert.ok(sub && typeof sub === 'object');
});

test('unknown route returns 404', async () => {
  await ensureServer();
  const res = await fetch(`${baseUrl}/does-not-exist`);
  assert.equal(res.status, 404);
});
