(function(){
  const TZ="Asia/Dhaka";
  const enDays=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const bnDays=["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];
  const bnMonths=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
  function parts(date){
    const p=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
    const o={};p.forEach(x=>{if(x.type!=="literal")o[x.type]=x.value;});
    return {year:+o.year,month:+o.month,day:+o.day};
  }
  function dateAtOffset(offset){
    const p=parts(new Date());
    return parts(new Date(Date.UTC(p.year,p.month-1,p.day+offset,6)));
  }
  function getReply(message){
    const s=String(message||"").toLowerCase();
    const asksTime=/(কয়টা বাজে|কয়টা বাজে|কটা বাজে|সময় কত|সময় কত|বর্তমান সময়|বর্তমান সময়|এখন সময়|এখন সময়|what time|current time|time now|tell me the time)/i.test(s);
    const asksDate=/(আজ কত তারিখ|আজকের তারিখ|তারিখ কত|আজ কী বার|আজ কি বার|আজ কোন বার|আজকের দিন|আজ কোন দিন|today'?s date|what date|what day is it|current date)/i.test(s);
    const asksTomorrow=/(আগামীকাল|কালকের দিন|কাল কী বার|কাল কি বার|tomorrow)/i.test(s);
    const asksYear=/(কত দিন.*নতুন বছর|নতুন বছর.*কত দিন|days.*new year|new year.*days)/i.test(s);
    if(!asksTime&&!asksDate&&!asksTomorrow&&!asksYear)return null;
    const lang=localStorage.getItem("minhajLanguageMode")||"auto";
    const english=lang==="en"||(/\b(what|time|date|today|tomorrow|day|new year)\b/i.test(s)&&lang!=="bn");
    const now=new Date(),today=parts(now),target=asksTomorrow?dateAtOffset(1):today;
    const dayIndex=new Date(Date.UTC(target.year,target.month-1,target.day)).getUTCDay();
    const day=english?enDays[dayIndex]:bnDays[dayIndex];
    const dateText=english
      ?new Intl.DateTimeFormat("en-US",{timeZone:TZ,weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(Date.UTC(target.year,target.month-1,target.day,6)))
      :target.day+" "+bnMonths[target.month-1]+" "+target.year;
    const timeText=new Intl.DateTimeFormat(english?"en-US":"bn-BD",{timeZone:TZ,hour:"numeric",minute:"2-digit",second:"2-digit",hour12:true}).format(now);
    const lines=[];
    if(asksTime)lines.push(english?"The current time in Bangladesh is "+timeText+".":"বাংলাদেশের বর্তমান সময় "+timeText+"।");
    if(asksDate&&!asksTomorrow)lines.push(english?"Today is "+dateText+".":"আজ "+dateText+" ("+day+")।");
    if(asksTomorrow)lines.push(english?"Tomorrow will be "+dateText+".":"আগামীকাল "+dateText+" ("+day+")।");
    if(asksYear){const next=new Date(Date.UTC(today.year+1,0,1));const current=new Date(Date.UTC(today.year,today.month-1,today.day));const days=Math.round((next-current)/86400000);lines.push(english?days+" days until New Year.":"নতুন বছর "+days+" দিন পর।");}
    return lines.join("\n");
  }
  window.MINHAJ_TIME={getReply};
})();