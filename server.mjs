import { files } from './build.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('./dist/', import.meta.url);
const allowedPaths = new Set([...files, 'sw.js'].map(file => '/' + file));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 4173);
createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  try {
    let pathname = new URL(request.url, 'http://localhost').pathname;
    if (pathname === '/') pathname = '/index.html';
    if (!allowedPaths.has(pathname)) { response.writeHead(404).end('Page unavailable'); return; }
    const target = new URL('.' + pathname, root);
    const content = await readFile(target);
    response.writeHead(200, { 'Content-Type': types[extname(target.pathname)] || 'application/octet-stream',
      'Content-Length': content.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch { response.writeHead(404).end('Page unavailable'); }
}).listen(port, '127.0.0.1', () => console.log('Raahi is ready at http://127.0.0.1:' + port + '/'));
