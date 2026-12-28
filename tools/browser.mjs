import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const require = createRequire('/opt/npm-tools/node_modules/');
export const { chromium } = require('playwright');
export const launch = (args = []) => chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', ...args] });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
export function serve(root = '.') {
  const base = path.resolve(root);
  const server = http.createServer(async (q, r) => {
    const p = path.join(base, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!p.startsWith(base)) { r.writeHead(403).end(); return; }
    try { const b = await readFile(p); r.writeHead(200, { 'content-type': TYPE[path.extname(p)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); }
  });
  return new Promise((ok) => { server.listen(0, '127.0.0.1', () => ok({ server, port: server.address().port })); });
}
