/* Renderiza términos como enlaces, conservando el texto del banco sin HTML. */
(function(){
 'use strict';
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const regexEscape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const normalize=s=>String(s).toLocaleLowerCase().replace(/\s+/g,' ');
 function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&['docs.aws.amazon.com','aws.amazon.com'].includes(u.hostname)?u.href:null;}catch{return null;}}
 const cache=new WeakMap();
 function compile(q){
  if(cache.has(q))return cache.get(q);
  const termMap=new Map();
  for(const c of q.concepts||[])if(safeUrl(c.url))for(const term of c.terms||[]){if(term.trim()&&!termMap.has(normalize(term)))termMap.set(normalize(term),c);}
  const terms=[...termMap.keys()].sort((a,b)=>b.length-a.length).map(t=>regexEscape(t).replace(/\s+/g,'\\s+'));
  const result={termMap,re:terms.length?new RegExp('(?<![\\p{L}\\p{N}_])(?:'+terms.join('|')+')(?![\\p{L}\\p{N}_])','giu'):null};cache.set(q,result);return result;
 }
 function linkText(text,q){
  const value=String(text??''),{termMap,re}=compile(q);if(!re)return escape(value);re.lastIndex=0;
  let html='',position=0;
  for(const match of value.matchAll(re)){
   const c=termMap.get(normalize(match[0]));html+=escape(value.slice(position,match.index));
   html+=`<a class="concept-link" href="${escape(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer" title="${escape(c.title)} · Documentación oficial AWS · Abre otra pestaña" aria-label="${escape(match[0])}: consultar ${escape(c.title)} en AWS, abre otra pestaña">${escape(match[0])}</a>`;
   position=match.index+match[0].length;
  }
  return html+escape(value.slice(position));
 }
 function panel(q,includeExplanation=false){
  const concepts=(q.concepts||[]).filter(c=>safeUrl(c.url)&&(includeExplanation||c.locations.some(l=>l==='prompt'||l==='topic'||l.startsWith('option:'))));
  if(!concepts.length)return '';
  return `<details class="concept-panel"><summary>Conceptos para investigar <span>${concepts.length}</span></summary><p class="small">Documentación oficial AWS. Los enlaces se abren en otra pestaña y pueden estar en inglés.</p><div class="concept-chips">${concepts.map(c=>`<a href="${escape(safeUrl(c.url))}" target="_blank" rel="noopener noreferrer" title="Abrir documentación oficial de ${escape(c.title)}">${escape(c.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div></details>`;
 }
 window.SAAConcepts={linkText,panel};
})();
