export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = new Set(["https://minhaj20086-max.github.io","https://localhost","http://localhost","null"]);
    const corsOrigin = allowed.has(origin) ? origin : "https://minhaj20086-max.github.io";
    const headers = {"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
    if(request.method==="GET"&&url.pathname==="/health") return json({ok:true,service:"minhaj-ai-cloudflare-worker",provider:"Cloudflare Workers AI",chatConfigured:!!env.AI,models:["@cf/zai-org/glm-4.7-flash","@cf/meta/llama-3.1-8b-instruct"]});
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
      const models=["@cf/zai-org/glm-4.7-flash","@cf/meta/llama-3.1-8b-instruct"];
      const errors=[];
      for(const model of models){
        try{
          const result=await env.AI.run(model,{messages,temperature:fast?0.35:0.7,max_tokens:fast?512:1200});
          const candidates=[
            result?.response,
            result?.choices?.[0]?.message?.content,
            result?.result?.response,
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
