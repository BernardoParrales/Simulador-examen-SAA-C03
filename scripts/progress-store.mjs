import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const C=require('../simulador/core.js');
const T=require('../simulador/timing.js');
export class InputError extends Error {constructor(message,status=400){super(message);this.status=status;}}
export function openProgress(root){
 const bankData=JSON.parse(fs.readFileSync(path.join(root,'datos/preguntas.json'),'utf8')),bank=bankData.questions;
 const byId=new Map(bank.map(q=>[q.id,q]));
 const versions=new Map([[bankData.version,byId]]);
 function questionAtVersion(version,id){if(!version||!/^\d{4}\.\d{2}\.\d{2}-\d+$/.test(version))return byId.get(id);if(!versions.has(version)){const file=path.join(root,'datos/versiones',`banco-${version}.json`);versions.set(version,fs.existsSync(file)?new Map(JSON.parse(fs.readFileSync(file,'utf8')).questions.map(q=>[q.id,q])):byId);}return versions.get(version).get(id)||byId.get(id);}
 const labs=JSON.parse(fs.readFileSync(path.join(root,'datos/practicas.json'),'utf8'));
 const db=new DatabaseSync(path.join(root,'datos/progreso.sqlite'));
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS study_state(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,payload TEXT NOT NULL,updated_at INTEGER NOT NULL);
 INSERT OR IGNORE INTO study_state VALUES(1,0,'{"history":[],"session":null}',0);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,mode TEXT NOT NULL,status TEXT NOT NULL,visible INTEGER NOT NULL DEFAULT 1,started_at INTEGER,finished_at INTEGER,bank_version TEXT,payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS responses(session_id TEXT NOT NULL REFERENCES sessions(id),question_id TEXT NOT NULL,selected_json TEXT NOT NULL,option_order_json TEXT NOT NULL,confirmed INTEGER NOT NULL,correct INTEGER,flagged INTEGER NOT NULL,confidence TEXT NOT NULL,reasoning TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(session_id,question_id));
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,created_at INTEGER NOT NULL,session_id TEXT,event_type TEXT NOT NULL,question_id TEXT,payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS consultations(id TEXT PRIMARY KEY,created_at INTEGER NOT NULL,kind TEXT NOT NULL,session_id TEXT REFERENCES sessions(id),question_id TEXT,lab_id TEXT,status TEXT NOT NULL DEFAULT 'pending',payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS instructor_notes(id TEXT PRIMARY KEY,consultation_id TEXT NOT NULL REFERENCES consultations(id),created_at INTEGER NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS lab_runs(id TEXT PRIMARY KEY,lab_id TEXT NOT NULL,question_id TEXT,region TEXT NOT NULL,status TEXT NOT NULL,checks_json TEXT NOT NULL,notes TEXT NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS session_timing(session_id TEXT PRIMARY KEY REFERENCES sessions(id),elapsed_ms INTEGER NOT NULL,limit_ms INTEGER,tracked_from INTEGER NOT NULL,partial INTEGER NOT NULL,manual_paused INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS question_timing(session_id TEXT NOT NULL REFERENCES sessions(id),question_id TEXT NOT NULL,elapsed_ms INTEGER NOT NULL,answer_ms INTEGER,visits INTEGER NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(session_id,question_id));
 CREATE INDEX IF NOT EXISTS responses_question ON responses(question_id,updated_at);
 CREATE INDEX IF NOT EXISTS consultations_status ON consultations(status,created_at);`);
 const transaction=fn=>{db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out;}catch(e){db.exec('ROLLBACK');throw e;}};
 const text=(v,max=4000)=>typeof v==='string'&&v.length<=max;
 function validateMeta(meta,ids){
  if(meta===undefined)return;
  if(!meta||Array.isArray(meta)||typeof meta!=='object')throw new InputError('Metadatos inválidos.');
  for(const [id,m] of Object.entries(meta))if(!ids.has(id)||!m||!['','sure','doubt','guess'].includes(m.confidence||'')||!text(m.reasoning||'',4000)||(m.updatedAt!==undefined&&!Number.isFinite(m.updatedAt)))throw new InputError('Razonamiento o confianza inválidos.');
 }
 function validateHistory(h){
  if(!h||!text(h.id,160)||!h.id||!Number.isFinite(h.finishedAt)||!Number.isFinite(h.durationSeconds)||h.durationSeconds<0||!['practice','exam'].includes(h.mode)||!Array.isArray(h.responses)||!h.responses.length||h.responses.length>bank.length)throw new InputError('Historial inválido.');
  if(h.responses.some(r=>!r||typeof r!=='object'))throw new InputError('Respuestas inválidas.');
  const ids=new Set(h.responses.map(r=>r.questionId));if(ids.size!==h.responses.length)throw new InputError('Respuestas duplicadas.');
  if(h.timing!==undefined&&!T.valid(h.timing,ids,h.mode))throw new InputError('Medición de tiempo inválida.');
  for(const r of h.responses){const q=byId.get(r.questionId);if(!q||!Array.isArray(r.selected)||new Set(r.selected).size!==r.selected.length||r.selected.length>q.correctAnswers.length||!r.selected.every(a=>q.options.some(o=>o.id===a))||!C.equalAnswers(r.optionOrder,q.options.map(o=>o.id)))throw new InputError('Opciones inválidas.');}
  if(h.flags!==undefined&&(!Array.isArray(h.flags)||!h.flags.every(id=>ids.has(id))))throw new InputError('Marcas inválidas.');
  validateMeta(h.responseMeta,ids);
  return {...h,...C.summarize(h.responses.map(r=>({id:r.questionId,optionOrder:r.optionOrder})),Object.fromEntries(h.responses.map(r=>[r.questionId,r.selected])),bank)};
 }
 function validateSession(s){
  if(!C.validSession(s,bank)||!text(s.id,160)||!s.id||s.items.length>bank.length||Array.isArray(s.answers))throw new InputError('Sesión inválida.');
  const ids=new Set(s.items.map(i=>i.id));
  if(!Object.keys(s.answers).every(id=>ids.has(id))||![...s.flags,...s.checked].every(id=>ids.has(id))||new Set(s.checked).size!==s.checked.length||new Set(s.flags).size!==s.flags.length)throw new InputError('Preguntas fuera de sesión.');
  if(s.checked.some(id=>(s.answers[id]||[]).length!==byId.get(id).correctAnswers.length))throw new InputError('Respuesta confirmada incompleta.');
  validateMeta(s.responseMeta,ids);return s;
 }
 function getState(){const row=db.prepare('SELECT * FROM study_state WHERE id=1').get();return {application:'saa-c03-local-v2',revision:row.revision,updatedAt:row.updated_at,...JSON.parse(row.payload)};}
 function writeResponse(sid,item,selected,confirmed,flags,meta,now){
  const q=byId.get(item.id),old=db.prepare('SELECT * FROM responses WHERE session_id=? AND question_id=?').get(sid,item.id);
  const m=meta?.[item.id]||{},correct=confirmed?Number(C.equalAnswers(selected,q.correctAnswers)):null;
  const values=[sid,item.id,JSON.stringify(selected),JSON.stringify(item.optionOrder),Number(confirmed),correct,Number(flags.includes(item.id)),m.confidence||'',m.reasoning||'',m.updatedAt||now];
  db.prepare(`INSERT INTO responses VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(session_id,question_id) DO UPDATE SET selected_json=excluded.selected_json,option_order_json=excluded.option_order_json,confirmed=excluded.confirmed,correct=excluded.correct,flagged=excluded.flagged,confidence=excluded.confidence,reasoning=excluded.reasoning,updated_at=excluded.updated_at`).run(...values);
  if((!old&&selected.length)||(old&&(old.selected_json!==values[2]||old.confirmed!==values[4]||old.reasoning!==values[8]||old.confidence!==values[7]))){
   db.prepare('INSERT INTO events(created_at,session_id,event_type,question_id,payload) VALUES(?,?,?,?,?)').run(now,sid,confirmed?'answer_confirmed':'answer_changed',item.id,JSON.stringify({selected,confirmed,correct,confidence:values[7],reasoning:values[8]}));
  }
 }
 function persistSession(s,status,now){
  const completed=status==='completed',items=completed?s.responses.map(r=>({id:r.questionId,optionOrder:r.optionOrder})):s.items;
  db.prepare(`INSERT INTO sessions VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,visible=1,finished_at=excluded.finished_at,payload=excluded.payload`).run(s.id,s.mode,status,1,s.startedAt||null,s.finishedAt||null,s.bankVersion||'',JSON.stringify(s));
  for(const item of items)writeResponse(s.id,item,completed?s.responses.find(r=>r.questionId===item.id).selected:s.answers[item.id]||[],completed||s.checked.includes(item.id),s.flags||[],s.responseMeta,now);
  if(s.timing){
   const t=s.timing;
   db.prepare(`INSERT INTO session_timing VALUES(?,?,?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET elapsed_ms=excluded.elapsed_ms,limit_ms=excluded.limit_ms,tracked_from=excluded.tracked_from,partial=excluded.partial,manual_paused=excluded.manual_paused,updated_at=excluded.updated_at`).run(s.id,t.elapsedMs,t.limitMs,t.trackedFrom,Number(t.partial),Number(t.manualPaused),now);
   const query=db.prepare(`INSERT INTO question_timing VALUES(?,?,?,?,?,?) ON CONFLICT(session_id,question_id) DO UPDATE SET elapsed_ms=excluded.elapsed_ms,answer_ms=excluded.answer_ms,visits=excluded.visits,updated_at=excluded.updated_at`);
   for(const [id,q] of Object.entries(t.questions))query.run(s.id,id,q.elapsedMs,q.answerMs,q.visits,now);
  }
 }
 function saveState(input){
  if(!input||!Number.isInteger(input.revision)||!Array.isArray(input.history)||input.history.length>200)throw new InputError('Estado inválido.');
  const history=input.history.map(validateHistory);if(new Set(history.map(h=>h.id)).size!==history.length)throw new InputError('Sesiones duplicadas.');
  const session=input.session===null?null:validateSession(input.session);
  if(session&&history.some(h=>h.id===session.id))throw new InputError('Una sesión finalizada no puede seguir activa.');
  return transaction(()=>{
   const old=getState();if(old.revision!==input.revision)throw new InputError('Otra ventana modificó el progreso. Exporta tu copia y recarga antes de continuar.',409);
  const payload=JSON.stringify({history,session});if(payload===JSON.stringify({history:old.history,session:old.session}))return old;
   const now=Date.now();db.prepare("UPDATE sessions SET visible=0 WHERE status='completed'").run();
   for(const h of history)persistSession(h,'completed',now);
   if(session)persistSession(session,'active',now);
   if(old.session&&old.session.id!==session?.id&&!history.some(h=>h.id===old.session.id))db.prepare("UPDATE sessions SET status='discarded',visible=0 WHERE id=?").run(old.session.id);
   db.prepare('UPDATE study_state SET revision=?,payload=?,updated_at=? WHERE id=1').run(old.revision+1,payload,now);
   return getState();
  });
 }
 function createConsultation(input){
  if(!input||!['question','lab'].includes(input.kind)||!text(input.sessionId,160)||!byId.has(input.questionId))throw new InputError('Consulta inválida.');
  const sess=db.prepare('SELECT * FROM sessions WHERE id=?').get(input.sessionId),response=db.prepare('SELECT * FROM responses WHERE session_id=? AND question_id=?').get(input.sessionId,input.questionId);
  if(!sess||!response||!response.confirmed||(sess.mode==='exam'&&sess.status!=='completed'))throw new InputError('Confirma la respuesta antes de consultar. En examen, espera a finalizar.');
  if(input.kind==='lab'&&!labs.some(l=>l.id===input.labId&&l.questionIds.includes(input.questionId)))throw new InputError('Laboratorio incompatible.');
  const sessionPayload=JSON.parse(sess.payload);
  const payload={question:questionAtVersion(sess.bank_version,input.questionId),bankVersion:sess.bank_version,response:{...response,selected:JSON.parse(response.selected_json),optionOrder:JSON.parse(response.option_order_json),timing:sessionPayload.timing?.questions[input.questionId]||null},sessionTiming:sessionPayload.timing?{elapsedMs:sessionPayload.timing.elapsedMs,partial:sessionPayload.timing.partial,trackedFrom:sessionPayload.timing.trackedFrom}:null,labId:input.labId||null,region:input.region||'',message:input.message||''};
  if(!text(payload.message,4000)||!text(payload.region,40))throw new InputError('Mensaje inválido.');
  const id=crypto.randomUUID();db.prepare('INSERT INTO consultations(id,created_at,kind,session_id,question_id,lab_id,payload) VALUES(?,?,?,?,?,?,?)').run(id,Date.now(),input.kind,input.sessionId,input.questionId,input.labId||null,JSON.stringify(payload));return {id};
 }
 function consultationList(){return db.prepare(`SELECT c.id,c.created_at,c.kind,c.session_id,c.question_id,c.lab_id,c.status,c.payload FROM consultations c ORDER BY c.created_at DESC LIMIT 100`).all().map(c=>({...c,payload:JSON.parse(c.payload),notes:db.prepare('SELECT id,created_at,body FROM instructor_notes WHERE consultation_id=? ORDER BY created_at').all(c.id)}));}
 function addNote(requestId,body){if(!text(body,30000)||!body.trim()||!db.prepare('SELECT id FROM consultations WHERE id=?').get(requestId))throw new InputError('Consulta o nota inválida.');return transaction(()=>{const id=crypto.randomUUID();db.prepare('INSERT INTO instructor_notes VALUES(?,?,?,?)').run(id,requestId,Date.now(),body);db.prepare("UPDATE consultations SET status='reviewed' WHERE id=?").run(requestId);return {id};});}
 function saveLab(input){
  const lab=labs.find(l=>l.id===input?.labId);
  if(!lab||!text(input.id,160)||!input.id||!text(input.region,40)||!text(input.notes||'',4000)||!['planned','running','completed','cleaned'].includes(input.status)||!Array.isArray(input.checks)||new Set(input.checks).size!==input.checks.length||!input.checks.every(i=>Number.isInteger(i)&&i>=0&&i<lab.steps.length)||!byId.has(input.questionId)||!lab.questionIds.includes(input.questionId))throw new InputError('Registro de laboratorio inválido.');
  if(!input.region.trim())throw new InputError('Indica la región del laboratorio.');
  if(input.status==='completed'&&input.checks.length!==lab.steps.length)throw new InputError('Marca todos los pasos o conserva el estado En práctica.');
  if(input.status==='cleaned'&&!input.notes?.trim())throw new InputError('Anota la evidencia de limpieza antes de marcarla.');
  db.prepare(`INSERT INTO lab_runs VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET region=excluded.region,status=excluded.status,checks_json=excluded.checks_json,notes=excluded.notes,updated_at=excluded.updated_at`).run(input.id,input.labId,input.questionId,input.region,input.status,JSON.stringify(input.checks),input.notes||'',Date.now());return {id:input.id};
 }
 function labRuns(){return db.prepare('SELECT * FROM lab_runs ORDER BY updated_at DESC').all().map(r=>({...r,checks:JSON.parse(r.checks_json)}));}
 return {db,bank,getState,saveState,createConsultation,consultationList,addNote,saveLab,labRuns,close:()=>db.close()};
}
