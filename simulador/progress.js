(function(){
 'use strict';
 let revision=0,pending=null,timer=null,busy=null,inFlight=null,blocked=false,ready=false;
 let status={kind:'loading',message:'Conectando con SQLite…'};
 let onStatus=()=>{};
 async function request(route,value,keepalive=false){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{const payload=value===undefined?undefined:JSON.stringify(value);const res=await fetch('/api/'+route,{method:value===undefined?'GET':'POST',headers:value===undefined?{}:{'Content-Type':'application/json','X-SAA-Local':'1'},body:payload,signal:controller.signal,keepalive:keepalive&&new Blob([payload]).size<60000});const body=await res.json();if(!res.ok){const e=new Error(body.error||'No se pudo conectar.');e.status=res.status;throw e;}return body;}finally{clearTimeout(timeout);}
 }
 function announce(kind,message){status={kind,message};onStatus(status);}
 function recovery(value){try{localStorage.setItem('saa-c03:recovery:v2',JSON.stringify(value));}catch{/* La exportación manual sigue disponible. */}}
 function cache(snapshot){
  if(blocked)return;
  try{localStorage.setItem('saa-c03:checkpoint:v3',JSON.stringify({revision,inFlight,snapshot}));}catch{/* Se mantiene la copia de sesión y la exportación manual. */}
 }
 async function init(local,callback){
  onStatus=callback;
  if(!/^https?:$/.test(location.protocol)){announce('local','Modo archivo: el progreso queda en este navegador. Abre Abrir-simulador.cmd para usar SQLite y consultar a tu agente de IA.');return local;}
  try{
   let remote=await request('state');revision=remote.revision;ready=true;
   // Recupera un cierre antes del último guardado solo si la revisión demuestra que no hubo otro escritor.
   let checkpoint;try{checkpoint=JSON.parse(localStorage.getItem('saa-c03:checkpoint:v3'));}catch{}
   const remoteSnapshot={history:remote.history,session:remote.session};
   if(checkpoint?.snapshot&&(checkpoint.revision===remote.revision||(checkpoint.revision+1===remote.revision&&JSON.stringify(checkpoint.inFlight)===JSON.stringify(remoteSnapshot)))){
    if(JSON.stringify(checkpoint.snapshot)!==JSON.stringify(remoteSnapshot))remote=await request('state',{revision,...checkpoint.snapshot});
    revision=remote.revision;local={history:remote.history,session:remote.session};
   }
   if(remote.revision===0&&(local.history.length||local.session)){remote=await request('state',{revision,history:local.history,session:local.session});revision=remote.revision;announce('saved','SQLite conectado · Se importó el progreso de este navegador.');}
   else{const differs=(local.history.length||local.session)&&JSON.stringify({history:remote.history,session:remote.session})!==JSON.stringify(local);if(differs)recovery(local);announce('saved',differs?'SQLite conectado · Hay una copia distinta del navegador que puedes recuperar en Mi progreso.':'Progreso guardado en SQLite · Disponible para tu agente de IA.');}
   return {history:remote.history,session:remote.session};
  }catch(e){ready=false;announce('error','SQLite no disponible. Tu copia queda en el navegador; abre el servidor y recarga, o exporta un respaldo.');return local;}
 }
 function write(snapshot){
  if(!ready||blocked)return;
  pending=JSON.parse(JSON.stringify(snapshot));cache(pending);recovery(pending);announce('saving','Guardando en SQLite…');clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>{}),180);
 }
 async function flush(keepalive=false){
  clearTimeout(timer);if(blocked)throw new Error(status.message);
  if(!ready)throw new Error('Abre el simulador mediante Abrir-simulador.cmd para conectar SQLite.');
  if(busy){await busy;if(pending)return flush(keepalive);return;}
  if(!pending)return;
  const next=pending;pending=null;inFlight=next;cache(next);
  busy=(async()=>{
   try{const result=await request('state',{revision,...next},keepalive);revision=result.revision;announce('saved','Progreso guardado en SQLite · Disponible para tu agente de IA.');}
   catch(e){if(!pending)pending=next;if(e.status===409)blocked=true;announce('error',e.status===409?e.message:'No se pudo guardar en SQLite. Tu copia está en el navegador. Pulsa Reintentar o exporta un respaldo.');throw e;}
  })();
  try{await busy;}finally{busy=null;inFlight=null;}
  if(pending)return flush(keepalive);
 }
 async function consult(input){await flush();return request('consultations',input);}
 window.SAAProgress={init,write,flush,cache,consult,get status(){return status;},get connected(){return ready&&!blocked;},consultations:()=>request('consultations'),labRuns:()=>request('lab-runs'),saveLab:value=>request('lab-runs',value)};
})();
