import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {openProgress,InputError} from './progress-store.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.SAA_PORT || 8787);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('SAA_PORT debe estar entre 1 y 65535.');
const store=openProgress(root);
const publicDocs=new Set(['README.md','06-instructor-y-practicas-aws.md']);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.sqlite':'application/vnd.sqlite3', '.pdf':'application/pdf', '.md':'text/plain; charset=utf-8', '.csv':'text/csv; charset=utf-8', '.svg':'image/svg+xml' };
const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
async function body(req){let value='',bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>12*1024*1024)throw new InputError('Solicitud demasiado grande.',413);value+=chunk;}try{return JSON.parse(value);}catch{throw new InputError('JSON inválido.');}}
const server = http.createServer(async (req, res) => {
  const host=req.headers.host;
  if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(host)){json(res,403,{error:'Host no permitido.'});return;}
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); res.end(); return; }
  if(pathname.startsWith('/api/')){
   try{
    const origin=req.headers.origin;
    if(origin&&!['http://127.0.0.1:'+port,'http://localhost:'+port].includes(origin))throw new InputError('Origen no permitido.',403);
    if(req.method==='GET'){
     if(pathname==='/api/state')return json(res,200,store.getState());
     if(pathname==='/api/consultations')return json(res,200,store.consultationList());
     if(pathname==='/api/lab-runs')return json(res,200,store.labRuns());
     return json(res,404,{error:'Ruta no encontrada.'});
    }
    if(req.method!=='POST')throw new InputError('Método no permitido.',405);
    if(req.headers['x-saa-local']!=='1'||!req.headers['content-type']?.startsWith('application/json'))throw new InputError('Solicitud local requerida.',403);
    const input=await body(req);
    if(pathname==='/api/state')return json(res,200,store.saveState(input));
    if(pathname==='/api/consultations')return json(res,201,store.createConsultation(input));
    if(pathname==='/api/lab-runs')return json(res,200,store.saveLab(input));
    return json(res,404,{error:'Ruta no encontrada.'});
   }catch(e){if(!(e instanceof InputError))console.error(e);return json(res,e.status||500,{error:e instanceof InputError?e.message:'No se pudo guardar. Conserva una copia del progreso y vuelve a intentar.'});}
  }
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
  if (pathname === '/') { res.writeHead(302, {Location:'/simulador/'}); res.end(); return; }
  if (pathname === '/simulador/' || pathname === '/simulador') pathname = '/simulador/index.html';
  const target = path.resolve(root, '.' + pathname);
  const relative = path.relative(root, target);
  // El progreso personal se consulta por API, no como archivo estático.
  if(/(^|[\\/])(progreso\.sqlite(?:-wal|-shm)?|instructor-contexto\.json|servidor[^\\/]*\.(?:log|pid))$/i.test(relative)){res.writeHead(403);res.end('Archivo privado');return;}
  if (relative.startsWith('..') || path.isAbsolute(relative) || (!/^(simulador|datos|investigacion|licencias)[\\/]/.test(relative)&&!publicDocs.has(relative))) {
    res.writeHead(403); res.end('Acceso denegado'); return;
  }
  fs.stat(target, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); res.end('Archivo no encontrado'); return; }
    res.writeHead(200, {'Content-Type':types[path.extname(target)] || 'application/octet-stream', 'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(target);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
});
server.on('error', err => { console.error(`No se pudo abrir el servidor: ${err.message}. Revisa el puerto o ejecuta npm start.`);store.close(); process.exitCode=1; });
server.listen(port, '127.0.0.1', () => {if(port===8787)fs.writeFileSync(path.join(root,'datos/servidor.pid'),JSON.stringify({pid:process.pid,executable:process.execPath,script:fileURLToPath(import.meta.url)}));console.log(`Simulador disponible en http://127.0.0.1:${port}/simulador/`);});
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(()=>{store.close();process.exit(0);}));
