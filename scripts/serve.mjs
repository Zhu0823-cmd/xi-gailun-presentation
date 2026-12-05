#!/usr/bin/env node
// 零依赖本地静态服务器
// 用法：node scripts/serve.mjs [端口] [根目录]
//   默认端口 5173，默认根目录 site/
//   想看源文件里的独立 demo：node scripts/serve.mjs 5174 源文件/02
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const port = Number(process.argv[2] || 5173);
const rootArg = process.argv[3] || 'site';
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
};

function send(res, code, text) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

createServer((req, res) => {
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
  res.writeHead(200, {
    'Content-Type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
  });
  createReadStream(target).pipe(res);
}).listen(port, () => {
  console.log(`本地预览：http://localhost:${port}`);
  console.log(`根目录：${root}`);
});
