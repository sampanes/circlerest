// Serves this project to this computer only. Usage: node tools/serve.mjs [--open]
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 8137, HOST = '127.0.0.1', URL_ = `http://${HOST}:${PORT}/`;
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };   // anything else is a 404

async function newest(dir = ROOT, top = true) {       // when the newest file of the game was changed: the page shows it as its build
  let t = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const path = resolve(dir, e.name);
    if (e.isDirectory()) { if (!top || e.name === 'js' || e.name === 'css') t = Math.max(t, await newest(path, false)); }
    else if (TYPES[extname(e.name)]) t = Math.max(t, (await stat(path)).mtimeMs);
  }
  return t;
}
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(req.url.split('?')[0]);
    const file = resolve(ROOT, '.' + (path === '/' ? '/index.html' : path)), type = TYPES[extname(file)];
    if (!type || !file.startsWith(ROOT + sep)) throw new Error('not served');
    const body = await readFile(file);
    const head = { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' };
    if (type === TYPES['.html']) head['Last-Modified'] = new Date(await newest()).toUTCString();
    res.writeHead(200, head).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(PORT, HOST, () => {
  console.log(`circlerest: ${URL_}  (Ctrl+C or stop.bat to stop)`);
  if (process.argv.includes('--open')) spawn('cmd', ['/c', 'start', '', URL_], { stdio: 'ignore' });
});
