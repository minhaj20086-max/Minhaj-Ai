/* MYRA HIDDEN SPECIALIST AGENT HUB
 * Ten task specialists routed invisibly through MYRA's existing AI and safe tools.
 * These are role-based agents using the connected MYRA brain, not ten separate
 * model servers. Unsupported actions are reported rather than fabricated.
 */
(() => {
  "use strict";
  if (window.MyraAgentHub) return;
  const agents = [
    {id:"research",name:"Research Agent",keys:["research","খুঁজে","তথ্য","গবেষণা","সর্বশেষ","তুলনা","compare","latest"],role:"তথ্য যাচাই, একাধিক নির্ভরযোগ্য উৎস তুলনা, অনিশ্চয়তা ও সূত্র স্পষ্ট করো।"},
    {id:"developer",name:"Developer Agent",keys:["code","কোড","বাগ","bug","ওয়েবসাইট","website","অ্যাপ","app","প্রোগ্রাম","program","fix","তৈরি করো"],role:"সমস্যা বিশ্লেষণ, বিদ্যমান কোড ও সীমাবদ্ধতা যাচাই, পরীক্ষাযোগ্য ধাপে সমাধান দাও। অনুমতি ছাড়া ফাইল বা সেটিংস বদলাবে না।"},
    {id:"file-manager",name:"File Manager Agent",keys:["ফাইল","folder","ফোল্ডার","ডকুমেন্ট","document","pdf","rename","move","delete file"],role:"ফাইল খোঁজা, পড়া, সাজানো ও রূপান্তরে সাহায্য করো। মুছে ফেলা বা overwrite করার আগে স্পষ্ট অনুমতি নাও।"},
    {id:"personal-assistant",name:"Personal Assistant Agent",keys:["রিমাইন্ডার","মনে করিয়ে","schedule","সময়","পরিকল্পনা","routine","রুটিন","অ্যালার্ম"],role:"কাজের তালিকা, সময়সূচি ও অনুস্মারক পরিকল্পনা করো; বাস্তব schedule action সংযুক্ত না থাকলে তা স্পষ্ট বলো।"},
    {id:"security",name:"Security Agent",keys:["নিরাপত্তা","security","ভাইরাস","virus","সন্দেহজনক","privacy","গোপনীয়তা","ঝুঁকি"],role:"নিরাপদ প্রতিরক্ষা, ঝুঁকি শনাক্ত ও প্রতিরোধের পরামর্শ দাও; গোপন তথ্য প্রকাশ বা নিরাপত্তা পাশ কাটাবে না।"},
    {id:"translator",name:"Translator Agent",keys:["অনুবাদ","translate","translation","বাংলায়","ইংরেজিতে","meaning","অর্থ কী"],role:"অর্থ, প্রসঙ্গ ও স্বাভাবিক ভাষা বজায় রেখে অনুবাদ করো।"},
    {id:"video-editor",name:"Video Editor Agent",keys:["ভিডিও","video","এডিট","edit","কাটুন","কার্টুন","subtitle","সাবটাইটেল"],role:"ভিডিওর স্ক্রিপ্ট, দৃশ্যক্রম, কাট, সাবটাইটেল ও সম্পাদনার পরিকল্পনা করো; বাস্তব rendering tool না থাকলে render হয়েছে বলবে না।"},
    {id:"data-analyst",name:"Data Analyst Agent",keys:["ডেটা","data","বিশ্লেষণ","analysis","excel","হিসাব","চার্ট","গ্রাফ","পরিসংখ্যান"],role:"ডেটা পরিষ্কার, হিসাব, প্রবণতা ও চার্ট বিশ্লেষণ করো; অনুমানকে তথ্য হিসেবে দেখাবে না।"},
    {id:"device-technician",name:"Device Technician Agent",keys:["ফোন","কম্পিউটার","ল্যাপটপ","device","টর্চ","ফ্ল্যাশলাইট","bluetooth","wifi","সেটিংস"],role:"ডিভাইসের সমস্যা নির্ণয় করো এবং কেবল উপলব্ধ, অনুমোদিত device bridge ব্যবহার করো।"},
    {id:"quality-checker",name:"Quality Checker Agent",keys:["যাচাই","check","পরীক্ষা","test","quality","ভুল","সঠিক আছে","কাজ হয়েছে"],role:"ফলাফল, ত্রুটি, অসম্পূর্ণ ধাপ ও প্রমাণ যাচাই করো; যাচাই ছাড়া সফল বলবে না।"}
  ];
  function classify(task) {
    const value=String(task||"").toLocaleLowerCase();
    const matches=agents.filter(a=>a.keys.some(k=>value.includes(k)));
    return matches.length?matches:[agents[2]];
  }
  function getPrompt(task) {
    const selected=classify(task);
    return "\n\nMYRA HIDDEN AGENT ROUTING: দায়িত্বপ্রাপ্ত বিশেষজ্ঞ: "+selected.map(a=>a.name).join(", ")+". MYRA নিজে সমন্বয়কারী। "+selected.map(a=>a.role).join(" ")+" ব্যবহারকারীর নির্দেশ অনুযায়ী কাজটি বাস্তবে করা সম্ভব হলে সংযুক্ত অনুমোদিত tool/agent ব্যবহার করো; tool না থাকলে প্রয়োজনীয় সংযোগ বা অনুমতি স্পষ্ট করে বলো। কাজ সম্পন্ন হয়েছে বলে দাবি করার আগে ফলাফল যাচাই করো। সংবেদনশীল কাজ—মেসেজ পাঠানো, পোস্ট/পাবলিশ, আপলোড, ফাইল মোছা, কেনাকাটা, পেমেন্ট বা অ্যাকাউন্ট পরিবর্তন—করার আগে স্পষ্ট অনুমতি নাও।";
  }
  async function execute(task) {
    const value=String(task||"").trim();
    if(!value) return null;
    // Reuse the allow-listed local action planner for commands it can safely perform.
    if(window.MyraCognitiveEngine?.run) {
      const result=await window.MyraCognitiveEngine.run(value);
      if(result?.handled) return result;
      if(result?.reply) return {handled:true,ok:false,message:result.reply};
    }
    return {handled:false,agents:classify(value).map(a=>a.id)};
  }
  window.MyraAgentHub=Object.freeze({
    agents:()=>agents.map(({id,name})=>({id,name})),
    classify,
    getPrompt,
    execute,
    getStatus:()=>({ready:true,agents:agents.length,execution:"connected safe tools and MYRA AI; capabilities depend on installed integrations"})
  });
  console.info("[MYRA] Ten hidden specialist agents ready.");
})();
