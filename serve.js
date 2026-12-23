// Serves the page on this computer: `npm start`, then open http://localhost:8080 (PORT and HOST change that).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

// Only the files of the page: index.html, src/ and assets/.
async function page(request, response) {
  const path = normalize(new URL(request.url, 'http://localhost').pathname).replace(/^\/$/, '/index.html');
  const type = TYPES[extname(path)];
  try {
    if (!type || !/^\/(index\.html$|src\/|assets\/)/.test(path)) throw new Error('not a file of the page');
    const file = await readFile(ROOT + path);
    response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-cache' }).end(file);
  } catch {
    response.writeHead(404).end('Not found');
  }
}

const port = Number(process.env.PORT) || 8080, host = process.env.HOST || 'localhost';
createServer(page).listen(port, host, () => console.log(`Linewatch: http://${host}:${port}`));
