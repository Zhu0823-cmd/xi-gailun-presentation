import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, relative, resolve, sep } from 'node:path';

const root=fileURLToPath(new URL('../../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8'};
const port=Number(process.argv[2]||5178);
createServer(async (req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (pathname==='/') { res.writeHead(302,{Location:'/smart-auto-line/index.html'}).end(); return; }
    if (pathname==='/favicon.ico') { res.writeHead(204).end(); return; }
    const path=resolve(root,'.'+pathname);
    const inside=relative(root,path);
    if (inside.startsWith('..'+sep)||inside==='..'||resolve(root,inside)!==path) {
      res.writeHead(403).end();
      return;
    }
    const info=await stat(path);
    const type=types[extname(path)];
    if (!info.isFile()||!type) { res.writeHead(404).end(); return; }
    res.writeHead(200,{'Content-Type':type,'Content-Length':info.size});
    if (req.method==='HEAD') res.end();
    else createReadStream(path).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/smart-auto-line/index.html'));
