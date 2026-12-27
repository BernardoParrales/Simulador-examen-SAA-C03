/* Tiempo activo de estudio; los anclajes del reloj viven solo en esta pestaña. */
(function(root){
 'use strict';
 const EXAM_LIMIT_MS=130*60*1000;
 const duration=n=>Number.isSafeInteger(n)&&n>=0;
 function create(session,now=Date.now(),legacy=true){
  return {version:1,trackedFrom:now,partial:legacy,manualPaused:false,elapsedMs:0,
   limitMs:session.mode==='exam'?(legacy?Math.max(0,Math.min(EXAM_LIMIT_MS,session.deadline-now)):EXAM_LIMIT_MS):null,
   questions:Object.fromEntries(session.items.map(i=>[i.id,{elapsedMs:0,answerMs:legacy&&session.checked.includes(i.id)?null:0,visits:0}]))};
 }
 function valid(value,ids,mode){
  if(!value||value.version!==1||!duration(value.elapsedMs)||!duration(value.trackedFrom)||typeof value.partial!=='boolean'||typeof value.manualPaused!=='boolean'||!value.questions||typeof value.questions!=='object'||Array.isArray(value.questions))return false;
  if(mode==='exam'?!duration(value.limitMs)||value.limitMs>EXAM_LIMIT_MS||value.elapsedMs>value.limitMs:value.limitMs!==null)return false;
  const entries=Object.entries(value.questions);
  if(entries.length!==ids.size)return false;
  let total=0;
  for(const [id,q] of entries){if(!ids.has(id)||!q||!duration(q.elapsedMs)||(q.answerMs!==null&&(!duration(q.answerMs)||q.answerMs>q.elapsedMs))||!duration(q.visits))return false;total+=q.elapsedMs;}
  return Number.isSafeInteger(total)&&total===value.elapsedMs;
 }
 function remaining(session){return Math.max(0,Math.ceil((session.timing.limitMs-session.timing.elapsedMs)/1000));}
 class ActiveClock{
  constructor(){this.session=null;this.questionId=null;this.anchor=null;this.answering=false;}
  get running(){return this.anchor!==null;}
  settle(now=performance.now()){
   if(this.anchor===null)return false;
   const t=this.session.timing,q=t.questions[this.questionId];
   let delta=Math.max(0,Math.round(now-this.anchor));this.anchor=now;
   if(t.limitMs!==null)delta=Math.min(delta,Math.max(0,t.limitMs-t.elapsedMs));
   t.elapsedMs+=delta;q.elapsedMs+=delta;if(this.answering&&q.answerMs!==null)q.answerMs+=delta;
   return delta>0;
  }
  sync(session,questionId,eligible,now=performance.now()){
   let changed=this.settle(now);
   const newQuestion=this.session!==session||this.questionId!==questionId;
   this.session=session;this.questionId=questionId;this.anchor=null;
   if(!session)return changed;
   if(!session.timing){session.timing=create(session);changed=true;}
   const t=session.timing,q=t.questions[questionId];
   this.answering=session.mode==='exam'||!session.checked.includes(questionId);
   if(eligible&&!t.manualPaused&&(t.limitMs===null||t.elapsedMs<t.limitMs)){
    if(newQuestion||q.visits===0){q.visits++;changed=true;}
    this.anchor=now;
   }
   return changed;
  }
  pause(now=performance.now()){const changed=this.settle(now);this.anchor=null;return changed;}
 }
 const api={EXAM_LIMIT_MS,create,valid,remaining,ActiveClock};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.SAATiming=api;
})(typeof window==='object'?window:globalThis);
