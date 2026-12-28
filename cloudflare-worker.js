export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = new Set(["https://minhaj20086-max.github.io","https://localhost","http://localhost","null"]);
    const corsOrigin = allowed.has(origin) ? origin : "https://minhaj20086-max.github.io";
    const headers = {"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
    if(request.method==="GET"&&url.pathname==="/health") return json({ok:true,service:"minhaj-ai-cloudflare-worker",provider:"Cloudflare Workers AI",chatConfigured:!!env.AI,models:["@cf/zai-org/glm-5.3","@cf/deepseek-ai/deepseek-v4.1-flash-1214","@cf/google/gemma-4-26b-a4b-it"]});
    if (url.pathname === "/api/memory/status" && request.method === "GET") return json({ok:true,localFirst:true,cloudEnabled:!!env.MYRA_MEMORY_DB,features:["episodic","knowledge-graph","vector-search"]});
    if (url.pathname.startsWith("/api/memory/")) {
      if (!["POST","GET"].includes(request.method)) return json({error:"Method not allowed"},405);
      if (!env.MYRA_MEMORY_DB) return json({error:"MYRA cloud memory database is not configured",cloudEnabled:false},503);
      try {
        const db=env.MYRA_MEMORY_DB;
        if(url.pathname==="/api/memory/sync"&&request.method==="POST"){
          const body=await request.json(),items=Array.isArray(body.items)?body.items.slice(-300):[];
          let synced=0;
          for(const item of items){
            const id=String(item.id||"").slice(0,100),content=String(item.content||"").slice(0,5000);
            if(!id||!content)continue;
            await db.prepare("INSERT INTO myra_memories (id,owner_id,source,speaker,content,memory_type,embedding,created_at,updated_at) VALUES (?,'default',?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET content=excluded.content,embedding=excluded.embedding,memory_type=excluded.memory_type,updated_at=excluded.updated_at")
              .bind(id,String(item.source||"MYRA").slice(0,80),String(item.speaker||"system").slice(0,60),content,String(item.kind||"conversation").slice(0,40),JSON.stringify(Array.isArray(item.vector)?item.vector:[]),String(item.createdAt||new Date().toISOString()),new Date().toISOString()).run();
            synced++;
          }
          return json({ok:true,synced});
        }
        if(url.pathname==="/api/memory/search"&&request.method==="POST"){
          const body=await request.json(),q=Array.isArray(body.vector)?body.vector:[],limit=Math.max(1,Math.min(12,Number(body.limit)||8));
          const rows=await db.prepare("SELECT id,source,speaker,content,memory_type AS kind,embedding,created_at AS createdAt FROM myra_memories WHERE owner_id='default' ORDER BY created_at DESC LIMIT 1000").all();
          const cosine=(a,b)=>{let n=0;for(let i=0;i<Math.min(a.length,b.length);i++)n+=(Number(a[i])||0)*(Number(b[i])||0);return n;};
          const memories=(rows.results||[]).map(x=>{let v=[];try{v=JSON.parse(x.embedding||"[]")}catch(_){};return {...x,score:cosine(q,v)};}).filter(x=>x.score>0.08).sort((a,b)=>b.score-a.score).slice(0,limit).map(({embedding,...x})=>x);
          return json({ok:true,memories});
        }
        if(url.pathname==="/api/memory/graph"&&request.method==="POST"){
          const body=await request.json(),entities=Array.isArray(body.entities)?body.entities.slice(0,20):[],relations=Array.isArray(body.relations)?body.relations.slice(0,40):[],now=new Date().toISOString();
          for(const e of entities){const name=String(e.name||"").trim().slice(0,120);if(name)await db.prepare("INSERT INTO myra_entities(owner_id,name,entity_type,updated_at) VALUES('default',?,?,?) ON CONFLICT(owner_id,name) DO UPDATE SET entity_type=excluded.entity_type,updated_at=excluded.updated_at").bind(name,String(e.type||"mentioned").slice(0,40),now).run();}
          for(const r of relations){const a=String(r.from||"").trim().slice(0,120),b=String(r.to||"").trim().slice(0,120);if(a&&b)await db.prepare("INSERT OR IGNORE INTO myra_relations(owner_id,from_entity,to_entity,relation_type,source,updated_at) VALUES('default',?,?,?,?,?)").bind(a,b,String(r.label||"mentioned_together").slice(0,60),String(r.source||"conversation").slice(0,60),now).run();}
          return json({ok:true,entities:entities.length,relations:relations.length});
        }
        return json({error:"Memory route not found"},404);
      } catch(error) { console.error("MYRA memory API error",error?.stack||error); return json({error:"MYRA memory operation failed",detail:String(error?.message||error).slice(0,250)},500); }
    }
    if(request.method!=="POST"||url.pathname!=="/api/chat") return json({error:"Not found"},404);
    try {
      const input=await request.json();
      const message=String(input?.message||"").trim();
      if(!message) return json({error:"Message is required"},400);
      if(message.length>30000) return json({error:"Message exceeds 30000 characters"},413);
      if(!env.AI) return json({error:"Workers AI binding is not configured"},503);
      const fast=input.fast===true;
      const system="তুমি MINHAJ AI। BOSS-কে বাংলায় সহজ, সম্মানজনক ও বাস্তবসম্মতভাবে সাহায্য করবে। দেওয়া শেয়ার্ড মেমোরি ও টিমের ভূমিকা প্রাসঙ্গিক হলে ব্যবহার করবে। নিজেকে আলাদা বাহ্যিক AI সিস্টেম বলে দাবি করবে না."+(fast?" সাধারণ প্রশ্নে সরাসরি মূল উত্তর দেবে; সাধারণত ১–৩টি ছোট বাক্য। অপ্রয়োজনীয় ভূমিকা বাদ দেবে। জটিল প্রশ্নে প্রয়োজনীয় গুরুত্বপূর্ণ ধাপ বাদ দেবে না.":"");
      const messages=[{role:"system",content:system},{role:"user",content:message}];
      const models=["@cf/zai-org/glm-5.3","@cf/deepseek-ai/deepseek-v4.1-flash-1214","@cf/google/gemma-4-26b-a4b-it"];
      const errors=[];
      for(const model of models){
        try{
          const result=await env.AI.run(model,{messages,temperature:fast?0.35:0.7,max_tokens:fast?512:1200});
          const candidates=[
            result?.response,
            result?.result?.response,
            result?.choices?.[0]?.message?.content,
            result?.result?.choices?.[0]?.message?.content,
            result?.output_text,
            result?.reply,
            Array.isArray(result?.content)?result.content.map(x=>x?.text||"").join("\\n"):""
          ];
          const reply=candidates.find(value=>typeof value==="string"&&value.trim());
          if(reply) return json({reply:reply.trim(),provider:"Cloudflare Workers AI",model});
          errors.push(model+": empty text");
          console.error("Workers AI model returned no text:",model,JSON.stringify(result).slice(0,500));
        }catch(error){
          const detail=String(error?.message||error).slice(0,250);
          errors.push(model+": "+detail);
          console.error("Workers AI model failed:",model,detail);
        }
      }
      return json({error:"সব Workers AI মডেল থেকে খালি উত্তর এসেছে বা মডেল ব্যর্থ হয়েছে।",detail:errors.join(" | ")},502);
    } catch(error) {
      console.error("Cloudflare AI request failed:",error?.stack||error);
      return json({error:"Cloudflare AI request failed",detail:String(error?.message||error).slice(0,300)},502);
    }
  }
};
