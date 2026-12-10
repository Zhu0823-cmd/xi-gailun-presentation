#!/usr/bin/env node
// 零依赖本地静态服务器
// 用法：node scripts/serve.mjs [端口] [根目录]
//   默认端口 5173，默认根目录 site/
//   想看源文件里的独立 demo：node scripts/serve.mjs 5174 源文件/02
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const open = args.includes('--open');
const [portArg = '5173', rootArg = 'site'] = args.filter(arg => arg !== '--open');
const port = Number(portArg);
const root = resolve(import.meta.dirname, '..', rootArg);

if (!existsSync(root)) {
  console.error(`根目录不存在：${root}`);
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

function send(res, code, text) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

const server = createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(res, 400, '路径编码错误');
  }

  let target = normalize(join(root, pathname));
  if (target !== root && !target.startsWith(root + sep)) {
    return send(res, 403, '禁止访问');
  }
  if (existsSync(target) && statSync(target).isDirectory()) {
    target = join(target, 'index.html');
  }
  if (!existsSync(target)) {
    return send(res, 404, `404 找不到：${pathname}`);
  }

  const stat = statSync(target);
  const contentType = MIME[extname(target).toLowerCase()] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    const start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2] || 0));
    const end = match[2] && match[1] ? Math.min(stat.size - 1, Number(match[2])) : stat.size - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Cache-Control': 'no-store',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(target, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(target).pipe(res);
});

function openBrowser(url) {
  const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {
    detached: true, stdio: 'ignore', windowsHide: true,
  });
  browser.on('error', () => console.log(`请在浏览器打开 ${url}`));
  browser.unref();
}

server.on('listening', () => {
  const url = `http://localhost:${server.address().port}/`;
  console.log(`本地预览：${url}`);
  console.log(`根目录：${root}`);
  if (open) openBrowser(url);
});
server.on('error', async error => {
  if (!open || error.code !== 'EADDRINUSE') {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  const url = `http://localhost:${port}/`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (response.ok && await response.text() === readFileSync(join(root, 'index.html'), 'utf8')) {
      console.log(`使用已启动的预览：${url}`);
      openBrowser(url);
      return;
    }
  } catch {
    // A different service may be using the requested port.
  }
  server.listen(0, 'localhost');
});
if (open) server.listen(port, 'localhost');
else server.listen(port);
