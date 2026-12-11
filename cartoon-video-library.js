/* MINHAJ AI — saved cartoon video library (device-local IndexedDB). */
(() => {
  "use strict";
  const DB_NAME = "minhaj-cartoon-library";
  const STORE = "videos";
  let dbPromise;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }
  async function putVideo(blob, name, source) {
    const db = await openDb();
    const item = { id: crypto.randomUUID(), name: String(name || "কার্টুন ভিডিও").slice(0,100), type: blob.type || "video/mp4", size: blob.size, createdAt: new Date().toISOString(), source: source || "AI", blob };
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(item);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    window.dispatchEvent(new CustomEvent("minhaj-cartoon-library-updated"));
    return item;
  }
  async function getVideos() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a,b) => b.createdAt.localeCompare(a.createdAt)));
      req.onerror = () => reject(req.error);
    });
  }
  async function removeVideo(id) {
    const db = await openDb();
    await new Promise((resolve,reject) => {
      const tx = db.transaction(STORE,"readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    render();
  }
  let page, list;
  function mount() {
    page = document.getElementById("cartoonTeamPage");
    if (!page || page.dataset.videoLibraryReady) return;
    page.dataset.videoLibraryReady = "1";
    const section = document.createElement("section");
    section.id = "cartoonVideoLibrary";
    section.style.cssText = "margin:18px 0;padding:16px;border:1px solid #1689a8;border-radius:16px;background:#071725;color:#e8faff";
    section.innerHTML = '<h3 style="margin:0 0 6px">📁 BOSS-এর তৈরি কার্টুন ভিডিও</h3><p style="color:#a8c9d8;font-size:13px">AI দিয়ে তৈরি ও এখানে সংরক্ষিত ভিডিও এই ডিভাইস থেকে দেখা বা ডাউনলোড করা যাবে।</p><div id="cartoonSavedVideoList">এখনো কোনো ভিডিও সংরক্ষিত নেই।</div>';
    page.append(section);
    list = section.querySelector("#cartoonSavedVideoList");
    render();
    const observer = new MutationObserver(() => {
      const video = page.querySelector("#msAiVideo");
      if (!video || !video.src || video.dataset.librarySaved === video.src) return;
      const url = video.src;
      video.dataset.librarySaved = url;
      saveRemote(url).catch(error => {
        video.dataset.librarySaved = "";
        showMessage("ভিডিওর লিংক পাওয়া গেছে, কিন্তু এই ডিভাইসে কপি করা যায়নি: " + (error.message || "নেটওয়ার্ক/CORS সমস্যা") + "। উপরের অস্থায়ী লিংক থেকে এখনই ডাউনলোড করুন।");
      });
    });
    observer.observe(page, {subtree:true, childList:true, attributes:true, attributeFilter:["src","style"]});
  }
  function showMessage(message) {
    if (!list) return;
    const p = document.createElement("p"); p.textContent = message; p.style.color = "#ffd38a"; list.prepend(p);
  }
  async function saveRemote(url) {
    showMessage("তৈরি ভিডিওটি ডিভাইসে স্থায়ীভাবে সংরক্ষণ করা হচ্ছে…");
    const response = await fetch(url, {cache:"no-store"});
    if (!response.ok) throw new Error("ভিডিও ডাউনলোড HTTP " + response.status);
    const blob = await response.blob();
    if (!blob.type.startsWith("video/") || !blob.size) throw new Error("ভিডিও ফাইল পাওয়া যায়নি");
    await putVideo(blob, "কার্টুন-" + new Date().toLocaleDateString("bn-BD"), "Runway AI");
    await render();
  }
  async function render() {
    if (!list) return;
    try {
      const items = await getVideos();
      list.replaceChildren();
      if (!items.length) { list.textContent = "এখনো কোনো ভিডিও সংরক্ষিত নেই।"; return; }
      for (const item of items) {
        const card = document.createElement("article");
        card.style.cssText = "padding:12px;margin:10px 0;border:1px solid #24536a;border-radius:12px;background:#0b2233";
        const title = document.createElement("b"); title.textContent = item.name;
        const meta = document.createElement("p"); meta.style.cssText = "font-size:12px;color:#a8c9d8"; meta.textContent = new Date(item.createdAt).toLocaleString("bn-BD") + " · " + (item.size/1024/1024).toFixed(1) + " MB · " + item.source;
        const video = document.createElement("video"); video.controls = true; video.playsInline = true; video.style.cssText = "width:100%;max-height:360px;border-radius:8px;background:#000";
        const objectUrl = URL.createObjectURL(item.blob); video.src = objectUrl;
        const download = document.createElement("a"); download.href = objectUrl; download.download = item.name.replace(/[^\p{L}\p{N}-]+/gu,"-") + (item.type.includes("webm")?".webm":".mp4"); download.textContent = "⬇ ভিডিও ডাউনলোড"; download.style.cssText = "display:inline-block;margin:10px 12px 0 0;color:#7ce7ff";
        const del = document.createElement("button"); del.type = "button"; del.textContent = "মুছুন"; del.style.cssText = "margin-top:8px;padding:8px 12px;border-radius:8px;background:#44252d;color:#fff;border:1px solid #85434e"; del.addEventListener("click",()=>removeVideo(item.id));
        card.append(title,meta,video,download,del); list.append(card);
      }
    } catch (error) { list.textContent = "ভিডিও লাইব্রেরি খোলা যায়নি: " + (error.message || "সমস্যা"); }
  }
  window.addEventListener("minhaj-cartoon-library-updated", render);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once:true}); else mount();
  document.addEventListener("click", event => {
    if (event.target?.id === "cartoonTeamBtn") setTimeout(() => { if (!page?.dataset.videoLibraryReady) mount(); }, 0);
  });
})();