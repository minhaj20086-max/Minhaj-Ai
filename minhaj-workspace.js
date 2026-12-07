/* MINHAJ AI — Autonomous In-Dashboard Screen Controller
 * Controls only this app's own workspace DOM. No desktop/app/OS control,
 * arbitrary script execution, or unrestricted browsing.
 */
(() => {
  "use strict";
  if (window.MinhajWorkView) return;
  const $ = id => document.getElementById(id);
  const panel = document.querySelector(".command-panel");
  if (!panel) return;

  const root = document.createElement("section");
  root.className = "minhaj-work-view";
  root.id = "minhajWorkView";
  root.innerHTML = [
    '<div class="minhaj-work-head"><strong>06 / MY WORKSPACE</strong><span id="minhajWorkState" class="minhaj-work-state">READY</span><button id="minhajWorkExpand" type="button">OPEN FULL SCREEN</button></div>',
    '<p id="minhajWorkNow" class="minhaj-work-now" aria-live="polite">MINHAJ AI নিজের Workspace এখান থেকে নিয়ন্ত্রণ করতে পারবে।</p>',
    '<div id="minhajWorkScreen" class="minhaj-work-screen"><div class="minhaj-work-placeholder"><b>IN-DASHBOARD WORKSPACE</b>নিজস্ব স্ক্রিনে কাজ শুরু করতে OPEN FULL SCREEN চাপো</div></div>',
    '<form id="minhajWorkMediaForm" class="minhaj-work-tools"><input id="minhajWorkMediaUrl" type="url" placeholder="YouTube video link" aria-label="YouTube video link"><button type="submit">PLAY HERE</button></form>',
    '<div id="minhajWorkLog" class="minhaj-work-log" aria-live="polite"></div>',
    '<small class="minhaj-work-note">নিয়ন্ত্রণ শুধু MINHAJ AI-এর নিজস্ব Workspace-এ সীমাবদ্ধ। ওয়েবসাইট iframe অনুমতি না দিলে দেখা যাবে না।</small>'
  ].join("");
  panel.appendChild(root);

  const overlay = document.createElement("section");
  overlay.id = "minhajWorkspaceOverlay";
  overlay.className = "minhaj-work-overlay";
  overlay.hidden = true;
  overlay.setAttribute("aria-label", "MINHAJ AI autonomous workspace");
  overlay.innerHTML = [
    '<header class="minhaj-ws-top"><div><b>MINHAJ AI / AUTONOMOUS WORKSPACE</b><small id="minhajWsStatus">নিজস্ব স্ক্রিন নিয়ন্ত্রণ প্রস্তুত</small></div><button id="minhajWsClose" type="button">CLOSE ✕</button></header>',
    '<nav class="minhaj-ws-nav" aria-label="Workspace sections"><button data-view="home" class="active" type="button">HOME</button><button data-view="media" type="button">MEDIA</button><button data-view="web" type="button">WEB VIEW</button><button data-view="code" type="button">CODE PAD</button><button data-view="notes" type="button">FILES / NOTES</button></nav>',
    '<main class="minhaj-ws-main">',
    '<section class="minhaj-ws-page" data-page="home"><div class="minhaj-ws-welcome"><span>LOCAL WORKSPACE</span><h2>MINHAJ AI নিজের স্ক্রিন নিজে নিয়ন্ত্রণ করবে</h2><p>নিচের টুলগুলো এই অ্যাপের ভেতরেই কাজ করে। কোনো বাহ্যিক ডেস্কটপ অ্যাপ খোলা হয় না।</p><div class="minhaj-ws-tiles"><button data-go="media" type="button">ভিডিও / মিডিয়া</button><button data-go="web" type="button">ওয়েব ভিউ</button><button data-go="code" type="button">কোড লিখুন</button><button data-go="notes" type="button">নোট / ফাইল</button></div></div></section>',
    '<section class="minhaj-ws-page" data-page="media" hidden><h2>MEDIA PLAYER</h2><form id="minhajWsMediaForm"><input id="minhajWsMediaUrl" type="url" placeholder="YouTube URL" required><button type="submit">PLAY IN WORKSPACE</button></form><div id="minhajWsMediaStage" class="minhaj-ws-stage">ভিডিও এখানে চলবে</div><p class="minhaj-ws-hint">কিছু ভিডিওর embed playback মালিক/অঞ্চল/YouTube নীতির কারণে বন্ধ থাকতে পারে।</p></section>',
    '<section class="minhaj-ws-page" data-page="web" hidden><h2>WEB VIEW</h2><form id="minhajWsWebForm"><input id="minhajWsWebUrl" type="url" placeholder="https://example.com" required><button type="submit">SHOW HERE</button></form><div id="minhajWsWebStage" class="minhaj-ws-stage">শুধু iframe অনুমোদিত ওয়েবসাইট এখানে দেখা যাবে।</div><p class="minhaj-ws-hint">অনেক সাইট নিরাপত্তার কারণে iframe বন্ধ রাখে। এটি পূর্ণ unrestricted browser নয়।</p></section>',
    '<section class="minhaj-ws-page" data-page="code" hidden><h2>CODE PAD</h2><div class="minhaj-ws-editor-tools"><select id="minhajWsLanguage" aria-label="Code language"><option>javascript</option><option>html</option><option>css</option><option>python</option><option>json</option><option>text</option></select><button id="minhajWsCopyCode" type="button">COPY CODE</button><button id="minhajWsDownloadCode" type="button">SAVE FILE</button></div><textarea id="minhajWsCode" spellcheck="false" placeholder="এখানে কোড লিখুন..."></textarea><p class="minhaj-ws-hint">কোড লেখা/কপি/ডাউনলোড করা যাবে; এই প্যাডে কোড execute করা হয় না।</p></section>',
    '<section class="minhaj-ws-page" data-page="notes" hidden><h2>LOCAL NOTES</h2><textarea id="minhajWsNotes" placeholder="আপনার নোট এখানে লিখুন..."></textarea><div class="minhaj-ws-editor-tools"><button id="minhajWsSaveNote" type="button">SAVE NOTE</button><button id="minhajWsDownloadNote" type="button">DOWNLOAD TXT</button></div><p id="minhajWsNoteStatus" class="minhaj-ws-hint" aria-live="polite">নোট এই ব্রাউজারের local storage-এ থাকবে।</p></section>',
    '</main><footer class="minhaj-ws-footer"><span id="minhajWsActivity">WORKSPACE IDLE</span><span>LOCAL • APP-INTERNAL CONTROL</span></footer>'
  ].join("");
  document.body.appendChild(overlay);

  const state = $("minhajWorkState"), now = $("minhajWorkNow");
  const screen = $("minhajWorkScreen"), log = $("minhajWorkLog");
  const MAX_LOG = 30;
  function addLog(message, status = "INFO") {
    const item = document.createElement("div");
    item.className = "minhaj-work-log-item";
    const time = document.createElement("time");
    time.textContent = new Date().toLocaleTimeString();
    const text = document.createElement("span");
    text.textContent = "[" + status + "] " + String(message || "").slice(0, 500);
    item.append(time, text); log.prepend(item);
    while (log.children.length > MAX_LOG) log.lastElementChild.remove();
    try {
      const entries = JSON.parse(localStorage.getItem("minhaj-work-activity-v2") || "[]");
      const safe = Array.isArray(entries) ? entries : [];
      safe.unshift({time:new Date().toISOString(),status,message:String(message || "").slice(0,500)});
      localStorage.setItem("minhaj-work-activity-v2", JSON.stringify(safe.slice(0,MAX_LOG)));
    } catch (_) {}
  }
  function setCurrent(message, status = "WORKING") {
    now.textContent = String(message || "কাজ চলছে").slice(0,500);
    state.textContent = status;
    $("minhajWsStatus").textContent = now.textContent;
    $("minhajWsActivity").textContent = status + " — " + now.textContent;
    addLog(message,status);
  }
  function openWorkspace(view = "home") {
    overlay.hidden = false;
    document.body.classList.add("minhaj-work-open");
    showView(view);
    setCurrent("MINHAJ AI নিজের Workspace খুলেছে।","WORKSPACE OPEN");
  }
  function closeWorkspace() {
    overlay.hidden = true;
    document.body.classList.remove("minhaj-work-open");
    setCurrent("Workspace বন্ধ করা হয়েছে।","READY");
  }
  function showView(view) {
    const allowed = ["home","media","web","code","notes","tasks","family"];
    if (!allowed.includes(view)) return false;
    overlay.querySelectorAll("[data-page]").forEach(p => p.hidden = p.dataset.page !== view);
    overlay.querySelectorAll(".minhaj-ws-nav [data-view]").forEach(b => b.classList.toggle("active",b.dataset.view===view));
    $("minhajWsActivity").textContent = "VIEW: " + view.toUpperCase();
    return true;
  }
  function youtubeId(value) {
    let url; try { url = new URL(value); } catch (_) { return null; }
    const host=url.hostname.toLowerCase().replace(/^www\./,"");
    if(host==="youtu.be") return url.pathname.split("/").filter(Boolean)[0]||null;
    if(!["youtube.com","m.youtube.com","music.youtube.com"].includes(host)) return null;
    if(url.pathname==="/watch") return url.searchParams.get("v");
    const m=url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,20})/);
    return m?m[1]:null;
  }
  function playYouTube(value) {
    const id=youtubeId(value);
    if(!id || !/^[\w-]{6,20}$/.test(id)){setCurrent("সঠিক YouTube ভিডিও লিংক পাওয়া যায়নি।","CHECK LINK");return false;}
    openWorkspace("media");
    const frame=document.createElement("iframe");
    frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id);
    frame.title="MINHAJ AI workspace media"; frame.allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share";
    frame.allowFullscreen=true; frame.referrerPolicy="strict-origin-when-cross-origin";
    $("minhajWsMediaStage").replaceChildren(frame);
    screen.replaceChildren(frame.cloneNode(true));
    setCurrent("ভিডিওটি নিজস্ব Workspace-এর Media পেজে দেখানো হচ্ছে।","MEDIA READY");
    return true;
  }
  function showWeb(value) {
    let url; try { url=new URL(value); } catch(_){setCurrent("সঠিক URL লিখুন।","CHECK URL");return false;}
    if(!["http:","https:"].includes(url.protocol)){setCurrent("শুধু HTTP/HTTPS ওয়েব ঠিকানা অনুমোদিত।","BLOCKED");return false;}
    openWorkspace("web");
    const frame=document.createElement("iframe"); frame.src=url.href; frame.title="MINHAJ AI embedded web view";
    frame.referrerPolicy="no-referrer"; frame.sandbox="allow-forms allow-scripts allow-same-origin allow-popups";
    $("minhajWsWebStage").replaceChildren(frame);
    setCurrent("ওয়েব পেজটি iframe-এ খোলার চেষ্টা করা হচ্ছে; সাইট অনুমতি না দিলে দেখা যাবে না।","WEB LOADING");
    return true;
  }
  function downloadText(filename, content, type="text/plain") {
    const blob=new Blob([content],{type}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download=filename; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  $("minhajWorkExpand").addEventListener("click",()=>openWorkspace("home"));
  $("minhajWsClose").addEventListener("click",closeWorkspace);
  overlay.querySelectorAll(".minhaj-ws-nav [data-view]").forEach(b=>b.addEventListener("click",()=>{showView(b.dataset.view);setCurrent("নিজস্ব স্ক্রিনের "+b.textContent+" অংশ খোলা হয়েছে।","SCREEN CONTROL");}));
  overlay.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
  $("minhajWorkMediaForm").addEventListener("submit",e=>{e.preventDefault();playYouTube($("minhajWorkMediaUrl").value.trim());});
  $("minhajWsMediaForm").addEventListener("submit",e=>{e.preventDefault();playYouTube($("minhajWsMediaUrl").value.trim());});
  $("minhajWsWebForm").addEventListener("submit",e=>{e.preventDefault();showWeb($("minhajWsWebUrl").value.trim());});
  $("minhajWsCopyCode").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("minhajWsCode").value);setCurrent("কোড কপি হয়েছে।","COPIED");}catch(_){setCurrent("Clipboard অনুমতি পাওয়া যায়নি।","COPY BLOCKED");}});
  $("minhajWsDownloadCode").addEventListener("click",()=>{const ext={javascript:"js",html:"html",css:"css",python:"py",json:"json",text:"txt"}[$("minhajWsLanguage").value]||"txt";downloadText("minhaj-code."+ext,$("minhajWsCode").value);setCurrent("কোড ফাইল ডাউনলোড শুরু হয়েছে।","FILE READY");});
  $("minhajWsSaveNote").addEventListener("click",()=>{try{localStorage.setItem("minhaj-work-note-v1",$("minhajWsNotes").value);$("minhajWsNoteStatus").textContent="নোট সংরক্ষিত হয়েছে।";setCurrent("নোট local storage-এ সংরক্ষণ হয়েছে।","SAVED");}catch(_){setCurrent("নোট সংরক্ষণ করা যায়নি।","ERROR");}});
  $("minhajWsDownloadNote").addEventListener("click",()=>downloadText("minhaj-note.txt",$("minhajWsNotes").value));
  $("minhajWorkExpand").title="Open MINHAJ AI's own workspace";
  try{$("minhajWsNotes").value=localStorage.getItem("minhaj-work-note-v1")||"";}catch(_){}

  const commandForm=$("minhajCommandForm"), commandInput=$("userInput");
  if(commandForm&&commandInput) commandForm.addEventListener("submit",()=>{
    const command=commandInput.value.trim(); if(!command)return;
    setCurrent("নির্দেশ গ্রহণ: "+command,"COMMAND RECEIVED");
    const low=command.toLowerCase();
    if(youtubeId(command)){playYouTube(command);return;}
    if(/workspace|ওয়ার্কস্পেস|ওয়ার্ক স্পেস|নিজের স্ক্রিন|নিজস্ব স্ক্রিন/.test(low)){openWorkspace("home");return;}
    if(/ভিডিও|গান|মিডিয়া|media|youtube/.test(low)){openWorkspace("media");return;}
    if(/কোড|code editor|code pad/.test(low)){openWorkspace("code");return;}
    if(/নোট|notes|ফাইল পেজ/.test(low)){openWorkspace("notes");return;}
    if(/ওয়েব ভিউ|web view|browser/.test(low)){openWorkspace("web");return;}
  },true);

  const reply=$("reply");
  if(reply){const observer=new MutationObserver(()=>{const content=(reply.textContent||"").trim();if(!content)return;now.textContent=content.slice(0,500);state.textContent="AI RESULT";addLog("AI ফলাফল: "+content.slice(0,300),"RESULT");const match=content.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=[\w-]+|youtu\.be\/[\w-]+)/i);if(match)playYouTube(match[0]);});observer.observe(reply,{childList:true,subtree:true,characterData:true});}
  window.MinhajWorkView=Object.freeze({
    open:openWorkspace,close:closeWorkspace,showView,
    log:(message,status)=>setCurrent(message,status||"WORKING"),
    showYouTube:playYouTube,showWeb,
    control:(action)=>{if(!action||typeof action!=="object")return false; if(action.type==="open")return (openWorkspace(action.view||"home"),true);if(action.type==="navigate")return showView(action.view);if(action.type==="play-youtube")return playYouTube(action.url);if(action.type==="show-web")return showWeb(action.url);return false;},
    getHistory:()=>{try{return JSON.parse(localStorage.getItem("minhaj-work-activity-v2")||"[]");}catch(_){return [];}}
  });
  console.log("MINHAJ AI Autonomous In-Dashboard Screen Controller loaded.");
})();
