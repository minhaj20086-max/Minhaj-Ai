export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = new Set(["https://minhaj20086-max.github.io","https://localhost","http://localhost","null"]);
    const corsOrigin = allowed.has(origin) ? origin : "https://minhaj20086-max.github.io";
    const headers = {"Access-Control-Allow-Origin":corsOrigin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
    if(request.method==="GET"&&url.pathname==="/health") return json({ok:true,service:"minhaj-ai-cloudflare-worker",provider:"Cloudflare Workers AI",chatConfigured:!!env.AI});
    if(request.method!=="POST"||url.pathname!=="/api/chat") return json({error:"Not found"},404);
    try {
      const input=await request.json(); const message=String(input?.message||"").trim();
      if(!message) return json({error:"Message is required"},400);
      if(message.length>30000) return json({error:"Message exceeds 30000 characters"},413);
      if(!env.AI) return json({error:"Workers AI binding is not configured"},503);
      const fast=input.fast===true;
      const system="তুমি MINHAJ AI। BOSS-কে বাংলায় সহজ, সম্মানজনক ও বাস্তবসম্মতভাবে সাহায্য করবে। দেওয়া শেয়ার্ড মেমোরি ও টিমের ভূমিকা প্রাসঙ্গিক হলে ব্যবহার করবে। নিজেকে আলাদা বাহ্যিক AI সিস্টেম বলে দাবি করবে না."+(fast?" সাধারণ প্রশ্নে সরাসরি মূল উত্তর দেবে; সাধারণত ১–৩টি ছোট বাক্য। অপ্রয়োজনীয় ভূমিকা বাদ দেবে। জটিল প্রশ্নে প্রয়োজনীয় গুরুত্বপূর্ণ ধাপ বাদ দেবে না।":"");
      const result=await env.AI.run("@cf/meta/llama-3.1-8b-instruct",{messages:[{role:"system",content:system},{role:"user",content:message}],temperature:fast?0.35:0.7,max_tokens:fast?320:1000});
      const reply=result?.response||result?.choices?.[0]?.message?.content||"";
      if(!String(reply).trim()) return json({error:"Workers AI returned an empty reply"},502);
      return json({reply:String(reply).trim(),provider:"Cloudflare Workers AI"});
    } catch(error) { return json({error:"Cloudflare AI request failed",detail:String(error?.message||error).slice(0,300)},502); }
  }
};
