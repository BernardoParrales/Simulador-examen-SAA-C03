const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const C=require('../simulador/core.js');
const bank=JSON.parse(fs.readFileSync('datos/preguntas.json','utf8')).questions;
const spanish=bank.filter(q=>q.language==='es');
test('Banco: IDs únicos, claves válidas, explicaciones y referencias',()=>{
 assert.equal(new Set(bank.map(q=>q.id)).size,bank.length);
 assert.ok(spanish.length>=160);
 for(const d of [1,2,3,4])assert.ok(spanish.filter(q=>q.domain===d).length>=40);
 for(const q of bank){assert.ok(q.prompt.length>40,q.id);assert.ok(q.explanation.length>20,q.id);assert.ok(q.references.length,q.id);assert.ok([1,2,3,4].includes(q.domain),q.id);assert.ok(q.correctAnswers.every(a=>q.options.some(o=>o.id===a)),q.id);assert.equal(q.type==='multiple',q.correctAnswers.length>1,q.id);}
 for(const q of spanish){assert.ok(q.options.every(o=>o.explanation.length>15),q.id);}
});
test('Examen: 65 ítems únicos y cuotas próximas a 30/26/24/20',()=>{
 const sample=C.selectQuestions(spanish,65,true,()=>0.314);
 assert.equal(sample.length,65);assert.equal(new Set(sample.map(q=>q.id)).size,65);
 const counts=[1,2,3,4].map(d=>sample.filter(q=>q.domain===d).length);
 assert.deepEqual(counts,C.quotas(65));assert.deepEqual(counts,[19,17,16,13]);
});
test('Selección múltiple: requiere conjunto exacto sin duplicados',()=>{
 assert.equal(C.equalAnswers(['A','C'],['C','A']),true);
 assert.equal(C.equalAnswers(['A'],['A','C']),false);
 assert.equal(C.equalAnswers(['A','A'],['A','C']),false);
 assert.equal(C.equalAnswers(['A','B','C'],['A','C']),false);
});
test('Filtros: idioma, dominio, búsqueda y último error pendiente',()=>{
 const a=spanish[0],b=spanish[1];
 const history=[{finishedAt:1,responses:[{questionId:a.id,correct:false},{questionId:b.id,correct:false}]},{finishedAt:2,responses:[{questionId:a.id,correct:true}]}];
 const wrong=C.filterQuestions(bank,{onlyWrong:true},history);
 assert.deepEqual(wrong.map(q=>q.id),[b.id]);
 const filtered=C.filterQuestions(bank,{language:'es',domain:4});assert.equal(filtered.length,spanish.filter(q=>q.domain===4).length);
 assert.equal(C.filterQuestions(bank,{search:a.id}).length,1);
});
test('Resultados: todo sin responder vale cero; preguntas completas dan 100%',()=>{
 const questions=spanish.slice(0,10),items=questions.map(q=>({id:q.id,optionOrder:q.options.map(o=>o.id)}));
 const empty=C.summarize(items,{},bank);assert.equal(empty.correct,0);assert.equal(empty.unanswered,10);assert.equal(empty.percentage,0);
 const full=C.summarize(items,Object.fromEntries(questions.map(q=>[q.id,q.correctAnswers])),bank);assert.equal(full.percentage,100);assert.equal(full.correct,10);
});
test('Cronómetro: usa fecha límite absoluta y nunca es negativo',()=>{
 assert.equal(C.secondsLeft(10000,5000),5);assert.equal(C.secondsLeft(10000,9999),1);assert.equal(C.secondsLeft(10000,11000),0);
});
test('Reanudar: valida IDs, orden de opciones y respuestas guardadas',()=>{
 const q=spanish[0],s={version:1,mode:'exam',startedAt:10,deadline:1000,items:[{id:q.id,optionOrder:q.options.map(o=>o.id)}],answers:{},flags:[],checked:[],position:0};
 assert.equal(C.validSession(s,bank),true);
 assert.equal(C.validSession({...s,items:[{id:'inexistente',optionOrder:[]}]},bank),false);
 assert.equal(C.validSession({...s,answers:{[q.id]:['Z']}},bank),false);
 assert.equal(C.validSession({...s,items:[s.items[0],s.items[0]]},bank),false);
});
test('Cuotas: fallback con dominio escaso conserva tamaño sin repetir preguntas',()=>{
 const pool=spanish.filter(q=>q.domain===1||q.domain===2).slice(0,60);
 const sample=C.selectQuestions(pool,45,true,()=>0.25);assert.equal(sample.length,45);assert.equal(new Set(sample.map(q=>q.id)).size,45);
});
test('SQLite: integridad, opciones correctas y paridad con JSON',()=>{
 const db=new DatabaseSync('datos/preguntas.sqlite',{readOnly:true});
 try{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('SELECT COUNT(*) AS n FROM questions').get().n,bank.length);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM options WHERE is_correct=1').get().n,bank.reduce((s,q)=>s+q.correctAnswers.length,0));assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);}finally{db.close();}
});
