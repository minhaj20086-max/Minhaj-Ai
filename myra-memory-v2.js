/* MYRA MEMORY V2 — local-first episodic + semantic + graph memory, with optional D1 cloud sync. */
(() => {
  "use strict";
  if (window.MyraMemoryV2) return;
  const DB_NAME="myra-memory-v2", STORE="memories", API=(window.MINHAJ_AI_CHAT_ENDPOINT||"").replace(/\/api\/chat\/?$/,"");
  let dbPromise;
  const tokenize=s=>String(s||"").toLocaleLowerCase().normalize("NFKC").match(/[\p{L}\p{N}]{2,}/gu)||[];
  function vector(text){
    const v=new Float32Array(128);
    for(const t of tokenize(text)){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}const ix=(h>>>0)%v.length;v[ix]+=1;}
    let n=0;for(const x of v)n+=x*x;n=Math.sqrt(n)||1;for(let i=0;i<v.length;i++)v[i]/=n;
    return Array.from(v);
  }
  const cosine=(a,b)=>{let n=0;for(let i=0;i<Math.min(a?.length||0,b?.length||0);i++)n+=(a[i]||0)*(b[i]||0);return n;};
  function openDB(){
    if(dbPromise)return dbPromise;
    dbPromise=new Promise((resolve,reject)=>{
      if(!("indexedDB" in window)){reject(new Error("IndexedDB unavailable"));return;}
      const req=indexedDB.open(DB_NAME,1);
      req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE)){const s=db.createObjectStore(STORE,{keyPath:"id"});s.createIndex("createdAt","createdAt");s.createIndex("kind","kind");}};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });return dbPromise;
  }
  async function put(item){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(item);tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error);});}
  async function all(){const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});}
  async function ingest(source,speaker,content,kind="conversation"){
    const text=String(content||"").trim();if(!text)return false;
    const item={id:crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2),source:String(source||"MYRA").slice(0,80),speaker:String(speaker||"system").slice(0,60),content:text.slice(0,5000),kind:String(kind||"conversation").slice(0,40),createdAt:new Date().toISOString(),vector:vector(text)};
    try{await put(item);syncQueue();return true;}catch(e){console.warn("[MYRA memory] local save failed",e);return false;}
  }
  async function retrieve(query,limit=8){
    const q=vector(query),items=await all();
    return items.map(x=>({...x,score:cosine(q,x.vector)})).filter(x=>x.score>0.08).sort((a,b)=>b.score-a.score).slice(0,Math.max(1,Math.min(12,limit)));
  }
  async function syncQueue(){
    if(!API||!navigator.onLine)return {ok:false,reason:"offline"};
    try{
      const items=(await all()).slice(-300);
      const r=await fetch(API+"/api/memory/sync",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items}),signal:AbortSignal.timeout(12000)});
      const data=await r.json().catch(()=>({}));
      if(!r.ok) return {ok:false,reason:data.error||("HTTP "+r.status)};
      return {ok:true,synced:data.synced||0};
    }catch(e){return {ok:false,reason:String(e.message||e)};}
  }
  async function cloudSearch(query,limit=8){
    if(!API||!navigator.onLine)return [];
    try{const r=await fetch(API+"/api/memory/search",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,vector:vector(query),limit}),signal:AbortSignal.timeout(10000)});if(!r.ok)return [];const d=await r.json();return d.memories||[];}catch(_){return [];}
  }
  async function recall(query,limit=8){
    const local=await retrieve(query,limit),cloud=await cloudSearch(query,limit);
    const map=new Map();for(const x of [...cloud,...local])map.set(x.id,x);
    return [...map.values()].sort((a,b)=>(b.score||0)-(a.score||0)).slice(0,limit);
  }
  async function extractGraph(text,source="conversation"){
    const s=String(text||"").slice(0,3000),entities=[];
    const patterns=[/[A-Z][a-zA-Z0-9_-]{2,}/g,/[ঀ-৿]{3,}/g];
    for(const re of patterns){for(const m of s.matchAll(re)){const name=m[0].trim();if(name.length>2&&!entities.includes(name))entities.push(name);if(entities.length>=12)break;}}
    if(!entities.length)return {entities:0,relations:0};
    const relations=[];for(let i=1;i<entities.length;i++)relations.push({from:entities[0],to:entities[i],label:"mentioned_together",source});
    for(const name of entities) await ingest("knowledge-graph","MYRA","Entity: "+name,"graph-entity");
    for(const rel of relations) await ingest("knowledge-graph","MYRA","Relation: "+rel.from+" -> "+rel.to+" ("+rel.label+")","graph-relation");
    if(API&&navigator.onLine){try{await fetch(API+"/api/memory/graph",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({entities:entities.map(name=>({name,type:"mentioned"})),relations}),signal:AbortSignal.timeout(8000)});}catch(_){}}
    return {entities:entities.length,relations:relations.length};
  }
  const originalRecord=window.MyraMemory?.record?.bind(window.MyraMemory);
  if(originalRecord&&!window.MyraMemory.__v2Wrapped){
    window.MyraMemory.record=function(source,speaker,content,kind){const ok=originalRecord(source,speaker,content,kind);ingest(source,speaker,content,kind).then(()=>extractGraph(content,kind)).catch(()=>{});return ok;};
    Object.defineProperty(window.MyraMemory,"__v2Wrapped",{value:true});
  }
  window.MyraMemoryV2=Object.freeze({ingest,retrieve,recall,sync:syncQueue,graph:extractGraph,status:async()=>({ok:true,storage:"IndexedDB",records:(await all()).length,cloudConfigured:!!API})});
  window.addEventListener("online",()=>syncQueue());
  console.info("[MYRA] Memory V2 ready: IndexedDB episodic + local semantic retrieval + optional cloud sync.");
})();