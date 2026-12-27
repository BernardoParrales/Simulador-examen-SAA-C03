(function (root) {
  'use strict';
  const T=typeof module==='object'&&module.exports?require('./timing.js'):root.SAATiming;
  const weights = [0.30,0.26,0.24,0.20];
  function shuffle(items, random = Math.random) {
    const out = [...items];
    for (let i=out.length-1;i>0;i--) { const j=Math.floor(random()*(i+1)); [out[i],out[j]]=[out[j],out[i]]; }
    return out;
  }
  function equalAnswers(a,b) {
    return Array.isArray(a) && a.length===b.length && new Set(a).size===a.length && b.every(x=>a.includes(x));
  }
  function quotas(n) {
    const raw=weights.map(w=>w*n), out=raw.map(Math.floor);
    const order=raw.map((v,i)=>({i,remainder:v-out[i]})).sort((a,b)=>b.remainder-a.remainder || a.i-b.i);
    for(let k=0;out.reduce((a,b)=>a+b,0)<n;k++) out[order[k].i]++;
    return out;
  }
  function selectQuestions(pool,n,weighted=false,random=Math.random) {
    const count=Math.min(Math.max(1,Math.trunc(n)),pool.length);
    if(!weighted) return shuffle(pool,random).slice(0,count);
    const wanted=quotas(count), selected=[];
    wanted.forEach((amount,i)=>selected.push(...shuffle(pool.filter(q=>q.domain===i+1),random).slice(0,amount)));
    const ids=new Set(selected.map(q=>q.id));
    selected.push(...shuffle(pool.filter(q=>!ids.has(q.id)),random).slice(0,count-selected.length));
    return shuffle(selected,random);
  }
  function filterQuestions(bank,filters={},history=[]) {
    const wrong=new Set();
    // El último resultado de una pregunta determina si sigue pendiente de repasar.
    [...history].sort((a,b)=>a.finishedAt-b.finishedAt).forEach(h=>h.responses.forEach(r=>{
      if(r.correct) wrong.delete(r.questionId); else wrong.add(r.questionId);
    }));
    const query=(filters.search||'').toLocaleLowerCase('es');
    return bank.filter(q=>(!filters.domain||q.domain===Number(filters.domain)) &&
      (!filters.language||q.language===filters.language) && (!filters.topic||q.topic===filters.topic) &&
      (!filters.source||q.sourceId===filters.source) && (!filters.difficulty||q.difficulty===filters.difficulty) &&
      (!filters.practiceStyle||(q.practiceStyle||'conceptual')===filters.practiceStyle) &&
      (!filters.onlyWrong||wrong.has(q.id)) && (!query||`${q.id} ${q.prompt} ${q.topic} ${q.options.map(o=>o.text).join(' ')}`.toLocaleLowerCase('es').includes(query)));
  }
  function summarize(items,answers,bank) {
    const byId=new Map(bank.map(q=>[q.id,q]));
    const domains=[1,2,3,4].map(domain=>({domain,total:0,correct:0,unanswered:0}));
    const responses=items.map(item=>{
      const q=byId.get(item.id); if(!q) throw new Error(`Pregunta no disponible: ${item.id}`);
      const selected=answers[q.id]||[], correct=equalAnswers(selected,q.correctAnswers);
      const d=domains[q.domain-1]; d.total++; if(correct)d.correct++; if(!selected.length)d.unanswered++;
      return {questionId:q.id,selected:[...selected],correct,domain:q.domain,optionOrder:item.optionOrder};
    });
    const correct=responses.filter(r=>r.correct).length;
    return {total:responses.length,correct,unanswered:responses.filter(r=>!r.selected.length).length,percentage:responses.length?Math.round(correct/responses.length*100):0,domains,responses};
  }
  function secondsLeft(deadline,now=Date.now()) { return Math.max(0,Math.ceil((deadline-now)/1000)); }
  function validSession(s,bank) {
    if(!s||s.version!==1||!['practice','exam'].includes(s.mode)||!Array.isArray(s.items)||!s.items.length||!s.answers||typeof s.answers!=='object'||Array.isArray(s.answers)||!Array.isArray(s.flags)||!Array.isArray(s.checked)||!Number.isFinite(s.startedAt)||!Number.isInteger(s.position)||s.position<0||s.position>=s.items.length) return false;
    if(s.mode==='exam'&&(!Number.isFinite(s.deadline)||s.deadline<s.startedAt)) return false;
    const byId=new Map(bank.map(q=>[q.id,q]));
    if(new Set(s.items.map(i=>i.id)).size!==s.items.length)return false;
    const ids=new Set(s.items.map(i=>i.id));
    if(s.timing!==undefined&&!T.valid(s.timing,ids,s.mode))return false;
    if(!Object.keys(s.answers).every(id=>ids.has(id))||![...s.flags,...s.checked].every(id=>ids.has(id))||new Set(s.flags).size!==s.flags.length||new Set(s.checked).size!==s.checked.length)return false;
    if(s.responseMeta!==undefined){if(!s.responseMeta||Array.isArray(s.responseMeta)||typeof s.responseMeta!=='object')return false;for(const [id,m] of Object.entries(s.responseMeta))if(!ids.has(id)||!m||!['','sure','doubt','guess'].includes(m.confidence||'')||typeof(m.reasoning||'')!=='string'||(m.reasoning||'').length>4000||(m.updatedAt!==undefined&&!Number.isFinite(m.updatedAt)))return false;}
    return s.items.every(i=>{
      const q=byId.get(i.id);
      if(!q||!Array.isArray(i.optionOrder)||!equalAnswers(i.optionOrder,q.options.map(o=>o.id)))return false;
      const a=s.answers[i.id];
      if(s.checked.includes(i.id)&&(!a||a.length!==q.correctAnswers.length))return false;
      return a===undefined||(Array.isArray(a)&&new Set(a).size===a.length&&a.length<=q.correctAnswers.length&&a.every(x=>q.options.some(o=>o.id===x)));
    });
  }
  const api={weights,shuffle,equalAnswers,quotas,selectQuestions,filterQuestions,summarize,secondsLeft,validSession};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SAACore=api;
})(typeof window==='object'?window:globalThis);
