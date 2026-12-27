// Herramienta local para que un agente de IA revise respuestas y deje notas, sin API de IA.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {openProgress} from './progress-store.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),value=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:undefined;
if(args.includes('--help')){console.log('node scripts/instructor.mjs [--last 10] [--request ID] [--note archivo.txt] [--backup respaldos/copia.sqlite]\nLee progreso.sqlite; --request ID --note archivo.txt guarda una respuesta del instructor. --backup crea una copia consistente de toda la base.');process.exit(0);}
const backupFile=value('--backup');
if(backupFile){const target=path.resolve(root,backupFile),relative=path.relative(root,target);if(relative.startsWith('..')||path.isAbsolute(relative)||fs.existsSync(target))throw new Error('Elige un archivo nuevo dentro de la carpeta del proyecto.');fs.mkdirSync(path.dirname(target),{recursive:true});const store=openProgress(root);try{store.db.prepare('VACUUM INTO ?').run(target);console.log(JSON.stringify({backupPath:target}));}finally{store.close();}process.exit(0);}
const requestId=value('--request'),noteFile=value('--note');
if(noteFile){if(!requestId)throw new Error('Usa --request ID junto a --note.');const store=openProgress(root);try{console.log(JSON.stringify(store.addNote(requestId,fs.readFileSync(path.resolve(noteFile),'utf8').replace(/^\uFEFF/,''))));}finally{store.close();}process.exit(0);}
const dbPath=path.join(root,'datos/progreso.sqlite');if(!fs.existsSync(dbPath)){console.log(JSON.stringify({message:'Abre Abrir-simulador.cmd y responde una pregunta para crear el progreso en SQLite.'}));process.exit(0);}
const n=Math.min(100,Math.max(1,Number(value('--last')||10)));if(!Number.isInteger(n))throw new Error('--last debe ser un entero.');
const db=new DatabaseSync(dbPath,{readOnly:true});
const currentBank=JSON.parse(fs.readFileSync(path.join(root,'datos/preguntas.json'),'utf8')),byId=new Map(currentBank.questions.map(q=>[q.id,q]));
const versions=new Map([[currentBank.version,byId]]);
function versionQuestions(version){if(!version||!/^\d{4}\.\d{2}\.\d{2}-\d+$/.test(version))return byId;if(!versions.has(version)){const file=path.join(root,'datos/versiones',`banco-${version}.json`);versions.set(version,fs.existsSync(file)?new Map(JSON.parse(fs.readFileSync(file,'utf8')).questions.map(q=>[q.id,q])):byId);}return versions.get(version);}
function enrich(r){const q=versionQuestions(r.bank_version).get(r.question_id),order=JSON.parse(r.option_order_json);const {session_payload,...response}=r;const timing=JSON.parse(session_payload).timing;return {...response,timing:timing?.questions[r.question_id]||null,sessionTimeMs:timing?.elapsedMs??null,timingPartial:timing?.partial??null,selected:JSON.parse(r.selected_json),displayLabels:Object.fromEntries(order.map((id,i)=>[id,String.fromCharCode(65+i)])),question:q};}
try{
 if(requestId){const req=db.prepare('SELECT * FROM consultations WHERE id=?').get(requestId);if(!req)throw new Error('Consulta no encontrada.');console.log(JSON.stringify({...req,payload:JSON.parse(req.payload),notes:db.prepare('SELECT * FROM instructor_notes WHERE consultation_id=? ORDER BY created_at').all(requestId)},null,2));}
 else{
  const state=db.prepare('SELECT revision,updated_at,payload FROM study_state WHERE id=1').get(),snapshot=JSON.parse(state.payload);
  const recent=db.prepare(`SELECT r.*,s.mode,s.status,s.bank_version,s.payload AS session_payload FROM responses r JOIN sessions s ON s.id=r.session_id WHERE r.confirmed=1 AND s.status!='discarded' ORDER BY r.updated_at DESC LIMIT ?`).all(n).map(enrich);
  const consultations=db.prepare('SELECT id,created_at,kind,session_id,question_id,lab_id,status FROM consultations ORDER BY created_at DESC LIMIT 20').all();
  const sessions=db.prepare("SELECT id,mode,status,visible,started_at,finished_at,payload FROM sessions WHERE status!='discarded' ORDER BY COALESCE(finished_at,started_at) DESC LIMIT 20").all().map(({payload,...s})=>{const p=JSON.parse(payload);return {...s,timing:p.timing?{elapsedMs:p.timing.elapsedMs,limitMs:p.timing.limitMs,partial:p.timing.partial,trackedFrom:p.timing.trackedFrom,manualPaused:p.timing.manualPaused}:null};});
  console.log(JSON.stringify({dbPath,revision:state.revision,updatedAt:state.updated_at,activeSession:snapshot.session?{id:snapshot.session.id,mode:snapshot.session.mode,position:snapshot.session.position,questionId:snapshot.session.items[snapshot.session.position].id,answered:Object.keys(snapshot.session.answers).length,timing:snapshot.session.timing||null}:null,sessions,recentResponses:recent,consultations,labRuns:db.prepare('SELECT * FROM lab_runs ORDER BY updated_at DESC LIMIT 20').all()},null,2));
 }
}finally{db.close();}
