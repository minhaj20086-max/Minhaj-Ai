/* MINHAJ AI V6.5 — safe command console, quick apps and health checks */
(() => {
"use strict";
if (window.MinhajFeatureConsole) return;

const KEY = "minhaj-v65-dynamic-features";
let command = "", audioContext = null;
let logs, live, box, area;
let activeAssistant = "MYRA";
let autonomousMode = true;

function ensureCoreElements() {
  const panel = document.querySelector(".console-panel");
  if (!panel) return false;
  area = document.getElementById("dynamic-features-area");
  if (!area) {
    area = document.createElement("div");
    area.id = "dynamic-features-area";
    area.className = "dynamic-features-area";
    panel.insertBefore(area, panel.querySelector("#console-box"));
  }
  box = document.getElementById("console-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "console-box";
    box.className = "console-box";
    box.tabIndex = 0;
    box.setAttribute("role", "textbox");
    box.setAttribute("aria-label", "কনসোলে ক্লিক করে কমান্ড লিখুন");
    panel.append(box);
  }
  logs = document.getElementById("console-logs");
  if (!logs) {
    logs = document.createElement("div");
    logs.id = "console-logs";
    logs.setAttribute("aria-live", "polite");
    box.prepend(logs);
  }
  live = document.getElementById("live-typed-cmd");
  if (!live) {
    const line = document.createElement("div");
    line.className = "console-input-line";
    const prompt = document.createElement("span");
    prompt.className = "console-prompt";
    prompt.textContent = "MINHAJ@V6.5:~$";
    live = document.createElement("span");
    live.id = "live-typed-cmd";
    const cursor = document.createElement("span");
    cursor.className = "console-cursor";
    cursor.textContent = "█";
    line.append(prompt, live, cursor);
    box.append(line);
  }
  let input = document.getElementById("commanderInput");
  if (!input) {
    input = document.createElement("textarea");
    input.id = "commanderInput";
    input.className = "commander-input";
    input.setAttribute("aria-label", "বাংলা বা ইংরেজিতে কমান্ড লিখুন");
    input.setAttribute("placeholder", "এখানে কমান্ড লিখুন...");
    input.rows = 2;
    input.autocomplete = "off";
    input.spellcheck = false;
    box.append(input);
  }
  let status = document.getElementById("dual-ai-status");
  if (!status) {
    status = document.createElement("div");
    status.id = "dual-ai-status";
    status.className = "dual-ai-status";
    panel.insertBefore(status, area);
  }
  let badgeMyra = document.getElementById("badge-myra");
  let badgeMinhaj = document.getElementById("badge-minhaj");
  let badgeAuto = document.getElementById("badge-auto");
  if (!badgeMyra) { badgeMyra = document.createElement("span"); badgeMyra.id = "badge-myra"; status.append(badgeMyra); }
  if (!badgeMinhaj) { badgeMinhaj = document.createElement("span"); badgeMinhaj.id = "badge-minhaj"; status.append(badgeMinhaj); }
  if (!badgeAuto) { badgeAuto = document.createElement("span"); badgeAuto.id = "badge-auto"; status.append(badgeAuto); }
  return !!(logs && live && box && area);
}

function updateStatus() {
  ensureCoreElements();
  const myra = document.getElementById("badge-myra");
  const minhaj = document.getElementById("badge-minhaj");
  const auto = document.getElementById("badge-auto");
  const prompt = document.querySelector(".console-prompt");
  if (myra) {
    myra.textContent = activeAssistant === "MYRA" ? "● MYRA: ACTIVE" : "○ MYRA: STANDBY";
    myra.classList.toggle("is-active-myra", activeAssistant === "MYRA");
  }
  if (minhaj) {
    minhaj.textContent = activeAssistant === "MINHAJ" ? "● MINHAJ: ACTIVE" : "○ MINHAJ: STANDBY";
    minhaj.classList.toggle("is-active-minhaj", activeAssistant === "MINHAJ");
  }
  if (auto) {
    auto.textContent = autonomousMode ? "⚡ MODE: SAFE AUTO" : "⏸ MODE: STANDARD";
    auto.classList.toggle("is-auto", autonomousMode);
  }
  if (prompt) {
    prompt.textContent = activeAssistant + "@V6.5:~$";
    prompt.style.color = activeAssistant === "MYRA" ? "#00ffaa" : "#00e5ff";
  }
}

function switchAssistant(name) {
  activeAssistant = name === "MINHAJ" ? "MINHAJ" : "MYRA";
  updateStatus();
  say(activeAssistant === "MYRA" ? "MYRA মোড সক্রিয়। আমি আপনার নির্দেশের অপেক্ষায় আছি।" : "MINHAJ কন্ট্রোল মোড সক্রিয়। MYRA-এর নারী কণ্ঠ অপরিবর্তিত থাকবে।", true);
}

function beep(freq = 620, duration = .06) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioContext ||= new AC();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = freq;
    gain.gain.setValueAtTime(.035, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (_) {}
}

function log(who, message, className) {
  if (!ensureCoreElements()) return;
  const row = document.createElement("div");
  const time = document.createElement("span");
  const label = document.createElement("strong");
  const body = document.createElement("span");
  row.className = "console-log-line";
  time.className = "console-time";
  time.textContent = "[" + new Date().toTimeString().slice(0, 8) + "] ";
  label.className = className || "";
  label.textContent = who + ": ";
  body.textContent = String(message);
  row.append(time, label, body);
  logs.append(row);
  box.scrollTop = box.scrollHeight;
}

function say(message, voice = true) {
  log(activeAssistant, message, activeAssistant === "MYRA" ? "console-assistant" : "console-system");
  // Reuse the project's configured MYRA voice; browser speech is not forced.
  if (voice && window.MinhajAIVoice?.speak) {
    Promise.resolve(window.MinhajAIVoice.speak(String(message)))
      .catch(error => console.warn("MINHAJ console voice:", error));
  }
}

function addFeature(name, callback, announce = true) {
  if (!ensureCoreElements()) return;
  name = String(name || "").trim().slice(0, 80);
  if (!name) return;
  const existing = [...area.querySelectorAll(".dynamic-feature-card strong")]
    .find(node => node.textContent.replace(/^\+\s*/, "").toLowerCase() === name.toLowerCase());
  if (existing) {
    if (announce) say('"' + name + '" ফিচারটি আগে থেকেই তালিকায় আছে।');
    return;
  }
  const card = document.createElement("button");
  const title = document.createElement("strong");
  const status = document.createElement("small");
  card.type = "button";
  card.className = "dynamic-feature-card";
  card.setAttribute("aria-label", name + " feature");
  title.textContent = "+ " + name.toUpperCase();
  status.textContent = callback ? "Click to open" : "Feature shortcut";
  card.append(title, status);
  if (typeof callback === "function") {
    card.addEventListener("click", () => {
      try { callback(); } catch (error) { say("ফিচারটি চালু করা যায়নি: " + error.message, false); }
    });
  } else {
    card.addEventListener("click", () => say('"' + name + '" এখনো শুধু feature list-এ রাখা আছে; এর পূর্ণ module তৈরি হয়নি।', false));
  }
  area.append(card);
  try {
    const names = [...area.querySelectorAll(".dynamic-feature-card strong")]
      .map(node => node.textContent.replace(/^\+\s*/, ""));
    localStorage.setItem(KEY, JSON.stringify(names.slice(0, 50)));
  } catch (_) {}
  beep(880, .09);
  if (announce) say('"' + name + '" ফিচারটি ড্যাশবোর্ডের তালিকায় যোগ হয়েছে।');
}

const appMap = {
  youtube: "https://www.youtube.com/",
  github: "https://github.com/",
  gmail: "https://mail.google.com/",
  google: "https://www.google.com/",
  whatsapp: "https://web.whatsapp.com/",
  chatgpt: "https://chatgpt.com/",
  gemini: "https://gemini.google.com/"
};

function openExternal(url, label) {
  // Called directly from the user's Enter/click gesture so popup blockers are less likely.
  const opened = window.open(url, "_blank");
  if (opened) { opened.opener = null; say(label + " খোলার অনুরোধ পাঠানো হয়েছে।", false); }
  else say("ব্রাউজার নতুন ট্যাব খুলতে বাধা দিতে পারে। " + label + " নিজে থেকে খুলে দেখুন।", false);
}

function playYouTubeSong(query) {
  const search = String(query || "").trim();
  if (!search) { say("কোন গান বা ভিডিও খুঁজব, সেটি লিখুন।"); return; }
  openExternal("https://www.youtube.com/results?search_query=" + encodeURIComponent(search), "YouTube search");
  addFeature("YouTube: " + search, () =>
    openExternal("https://www.youtube.com/results?search_query=" + encodeURIComponent(search), "YouTube search"), false);
}


async function systemHealth() {
  const checks = [];
  checks.push("ইন্টারনেট: " + (navigator.onLine ? "অনলাইন" : "অফলাইন"));
  checks.push("ব্রাউজার: " + (navigator.userAgentData?.brands?.map(x => x.brand).join(", ") || navigator.userAgent));
  checks.push("প্ল্যাটফর্ম: " + (navigator.userAgentData?.platform || navigator.platform || "অজানা"));
  checks.push("স্ক্রিন: " + screen.width + " × " + screen.height);
  if (navigator.getBattery) {
    try {
      const battery = await navigator.getBattery();
      checks.push("ব্যাটারি: " + Math.round(battery.level * 100) + "%" + (battery.charging ? " (চার্জ হচ্ছে)" : ""));
    } catch (_) { checks.push("ব্যাটারি: তথ্য পাওয়া যায়নি"); }
  } else checks.push("ব্যাটারি: এই ব্রাউজারে Battery API নেই");
  if (window.MyraDesktop?.diagnosePC) {
    try {
      const report = await window.MyraDesktop.diagnosePC();
      checks.push("ডেস্কটপ ডায়াগনস্টিক: " + JSON.stringify(report).slice(0, 1800));
    } catch (error) { checks.push("ডেস্কটপ ডায়াগনস্টিক: " + (error.message || "ব্যর্থ")); }
  } else checks.push("ডেস্কটপ ডায়াগনস্টিক: Windows desktop companion সংযুক্ত নয়; browser-only তথ্য দেখানো হয়েছে");
  say(checks.join("\n"), false);
}

function help() {
  say('কমান্ড: শায়েরি লিখে দাও, কবিতা লিখো, ছবি তৈরি করো: বর্ণনা, AI: প্রশ্ন, গান: নাম, health, mic on/off, help।');
}

async function createPoem(requestText) {
  const prompt = [
    "BOSS-এর জন্য সম্পূর্ণ মৌলিক বাংলা শায়েরি/কবিতা লেখো।",
    "অনুরোধের ধরন ও বিষয় অনুসরণ করো; ভাষা হবে সুন্দর, আবেগপূর্ণ ও স্বাভাবিক।",
    "সাধারণত ৪ থেকে ৮ লাইন লিখবে; শিরোনাম দেবে এবং অপ্রয়োজনীয় ব্যাখ্যা দেবে না।",
    "ব্যবহারকারীর অনুরোধ: " + requestText
  ].join("\n");
  const result = await window.MinhajAIChat?.ask?.(prompt);
  if (!result || result.ok === false) throw new Error(result?.error || result?.reply || "কবিতা লেখার AI সার্ভার পাওয়া যায়নি।");
  const poem = result.reply || result.response;
  if (!poem) throw new Error("AI সার্ভার থেকে শায়েরি পাওয়া যায়নি।");
  say(poem, false);
}
async function createPicture(requestText) {
  const endpoint = window.MINHAJ_AI_IMAGE_ENDPOINT;
  if (!endpoint) throw new Error("ছবি তৈরির Worker এখনো deploy/configure হয়নি। Worker URL সেট করতে হবে।");
  const prompt = requestText
    .replace(/(?:একটা|একটি|আমার জন্য|দয়া করে|প্লিজ)/gi, " ")
    .replace(/(?:ছবি|পিকচার|পিক|image|picture|photo)\s*(?:(?:তৈরি|বানাও|বানিয়ে|আঁকো|generate|create|draw)\s*)?(?:করো|করে দাও)?/gi, " ")
    .replace(/(?:তৈরি করো|তৈরি করে দাও|বানিয়ে দাও|বানাও|আঁকো|generate|create|draw)/gi, " ")
    .replace(/\s+/g, " ").trim();
  if (!prompt) throw new Error("কী ধরনের ছবি চান, সেটি লিখুন।");
  say("BOSS, আপনার ছবিটি তৈরি করছি…", false);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });
  if (!response.ok) {
    let message = "ছবি তৈরি করা যায়নি।";
    try { message = (await response.json()).error || message; } catch (_) {}
    throw new Error(message);
  }
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("সার্ভার থেকে ছবির ফাইল পাওয়া যায়নি।");
  const url = URL.createObjectURL(blob);
  const row = document.createElement("div");
  row.className = "creative-image-result";
  const image = document.createElement("img");
  image.src = url;
  image.alt = "MINHAJ AI generated image";
  image.loading = "lazy";
  const download = document.createElement("a");
  download.href = url;
  download.download = "minhaj-ai-created-image.jpg";
  download.textContent = "ছবি ডাউনলোড";
  row.append(image, download);
  logs.append(row);
  box.scrollTop = box.scrollHeight;
  say("BOSS, ছবি তৈরি হয়েছে। নিচে দেখে ডাউনলোড করতে পারবেন।", false);
}
function isPoetryRequest(value) {
  return /(?:শায়রি|শায়রি|সাইরি|সায়েরি|সায়েরি|কবিতা|ছড়া|ছড়া|poem|poetry)/i.test(value);
}
function isImageRequest(value) {
  return /(?:ছবি|পিকচার|পিক|image|picture|photo)/i.test(value) &&
    /(?:তৈরি|বানাও|বানিয়ে|আঁকো|generate|create|draw)/i.test(value);
}

async function run(raw) {
  const value = String(raw || "").trim();
  if (!value) return;
  log("YOU >", value, "console-user");
  beep(520, .05);
  const low = value.toLowerCase();

  // Optional modules are loaded only after BOSS explicitly asks to activate them.
  const activateMatch = value.match(/^(?:ফিচার\s*চালু\s*করো|activate\s+feature|enable\s+feature)\s*[:：-]?\s*(.+)$/i);
  if (activateMatch) {
    const result = await window.MinhajFeatureLoader?.activate?.(activateMatch[1]);
    say(result?.message || "Feature loader এখনো প্রস্তুত নয়।", false);
    command = ""; if (live) live.textContent = ""; if (box) box.scrollTop = box.scrollHeight;
    return;
  }
  if (/^(?:ফিচার\s*তালিকা|feature\s*list|show\s+features)$/i.test(value)) {
    const state = window.MinhajFeatureLoader?.status?.();
    if (!state) say("Feature registry পাওয়া যায়নি।", false);
    else say("মোট "+state.total+"টি ঐচ্ছিক ফিচার। সক্রিয়: "+state.ready+"টি, অপেক্ষায়: "+state.dormant+"টি।\n"+state.features.map(x => x.name+" — "+(x.status==="ready"?"সক্রিয়":x.status==="failed"?"সমস্যা":"নিষ্ক্রিয়")).join("\n"), false);
    command = ""; if (live) live.textContent = ""; if (box) box.scrollTop = box.scrollHeight;
    return;
  }

  // Route documented commands before sending unknown commands to AI.
  try {
    const routed = window.MinhajCommandRouter?.handle?.(value);
    if (routed?.handled) {
      say(routed.message || "কমান্ড সম্পন্ন হয়েছে।", false);
      command = "";
      if (live) live.textContent = "";
      if (box) box.scrollTop = box.scrollHeight;
      return;
    }
  } catch (error) {
    say("কমান্ড চালাতে সমস্যা হয়েছে: " + (error?.message || "অজানা ত্রুটি"), false);
    command = "";
    if (live) live.textContent = "";
    return;
  }

  if (isImageRequest(value)) {
    try { await createPicture(value); }
    catch (error) { say("ছবি তৈরি করতে সমস্যা হয়েছে: " + (error?.message || "অজানা সমস্যা"), false); }
  } else if (isPoetryRequest(value)) {
    try { await createPoem(value); }
    catch (error) { say("শায়েরি লিখতে সমস্যা হয়েছে: " + (error?.message || "অজানা সমস্যা"), false); }
  } else if (low === "help" || low === "সাহায্য" || low === "কমান্ড") help();
  else if (low === "myra mode" || low === "মাইরা মোড") switchAssistant("MYRA");
  else if (low === "minhaj mode" || low === "মিনহাজ মোড") switchAssistant("MINHAJ");
  else if (low === "auto mode" || low === "নিরাপদ অটো মোড") { autonomousMode = true; updateStatus(); say("নিরাপদ অটো মোড চালু। শুধু নিরাপদ কমান্ড স্বয়ংক্রিয়ভাবে চলবে।"); }
  else if (low === "standard mode" || low === "স্ট্যান্ডার্ড মোড") { autonomousMode = false; updateStatus(); say("স্ট্যান্ডার্ড মোড চালু।"); }
  else if (["health", "system health", "সিস্টেম রিপোর্ট", "পিসি রিপোর্ট", "কম্পিউটার পরীক্ষা"].includes(low)) {
    await systemHealth();
  } else if (["mic on", "মাইক চালু", "শোনা শুরু"].includes(low)) {
    const started = await window.MinhajAIMain?.startListening?.();
    say(started ? "মাইক্রোফোন চালু করার অনুরোধ পাঠানো হয়েছে।" : "মাইক্রোফোন চালু হয়নি; Chrome/Edge permission পরীক্ষা করুন।", false);
  } else if (["mic off", "মাইক বন্ধ", "শোনা বন্ধ"].includes(low)) {
    window.MinhajAIMain?.stopListening?.();
    say("মাইক্রোফোন শোনা বন্ধ করেছি।", false);
  } else if (/^(?:open|ওপেন)\s+.+$/i.test(value) && window.MyraCommander?.execute && (window.MyraDesktop || window.Capacitor?.Plugins?.MyraCommander)) {
    const handled = await window.MyraCommander.execute(value);
    if (!handled) say("এই অ্যাপ খোলার কমান্ডটি এই ডিভাইসে সমর্থিত নয়।", false);
  } else if (low.startsWith("নতুন ফিচার:") || low.startsWith("add feature:") || low.startsWith("new feature:")) {
    addFeature(value.slice(value.indexOf(":") + 1));
  } else if (low.startsWith("গান:") || low.startsWith("youtube search:") || low.startsWith("play:")) {
    playYouTubeSong(value.slice(value.indexOf(":") + 1));
  } else if (low === "হ্যালো" || low.includes("hello") || low === "hi") {
    say("হ্যালো BOSS! MINHAJ AI প্রস্তুত।");
  } else {
    const openMatch = low.match(/^(?:open|ওপেন)\s+(.+)$/);
    const target = (openMatch ? openMatch[1] : low).replace(/\s+/g, "");
    if (appMap[target]) openExternal(appMap[target], target);
    else if (low.startsWith("calculator") || low.startsWith("ক্যালকুলেটর")) {
      addFeature("Calculator", () => openExternal("https://www.google.com/search?q=calculator", "Calculator"));
      openExternal("https://www.google.com/search?q=calculator", "Calculator");
    } else if (low.startsWith("search:") || low.startsWith("গুগলে খোঁজো:")) {
      const query = value.slice(value.indexOf(":") + 1).trim();
      if (query) openExternal("https://www.google.com/search?q=" + encodeURIComponent(query), "Google search");
      else say("সার্চ করার বিষয়টি লিখুন।");
    } else if (/^(?:ai|প্রশ্ন|জিজ্ঞাসা)\s*[:：]/i.test(value)) {
      const prompt = value.replace(/^(?:ai|প্রশ্ন|জিজ্ঞাসা)\s*[:：]\s*/i, "");
      const answer = await window.MinhajAIMain?.answerUser?.(prompt);
      say(answer || "AI উত্তর পাওয়া যায়নি।", false);
    } else {
      // In the COMMANDER text box, an unrecognized plain title is treated as a song name.
      // Prefix a normal question with "AI:" to send it to the assistant instead.
      const music = window.MinhajYouTubeMusic;
      if (music?.play) {
        try {
          const result = await music.play(value);
          if (result?.ok) {
            say(result.manualPlayback
              ? "BOSS, YouTube-এ “" + value + "” খুঁজে খুলেছি। প্রথম ফলাফল থেকে গানটি চালু করুন।"
              : result.autoOpened
                ? "BOSS, প্রথম পাওয়া গান “" + (result.title || value) + "” YouTube অ্যাপে খুলতে পাঠিয়েছি।"
                : "BOSS, প্রথম পাওয়া গান “" + (result.title || value) + "” চালানোর চেষ্টা করছি।", false);
          } else {
            say("BOSS, “" + value + "” গানটি খুঁজে পাওয়া যায়নি।", false);
          }
        } catch (error) {
          say("গান সার্চ/প্লে করতে সমস্যা হয়েছে: " + (error?.message || "অজানা সমস্যা"), false);
        }
      } else {
        say("YouTube Music মডিউল লোড হয়নি।", false);
      }
    }
  }
  command = "";
  if (live) live.textContent = "";
  if (box) box.scrollTop = box.scrollHeight;
}

function submitInput() {
  const input = document.getElementById("commanderInput");
  const value = String(input?.value || "").trim();
  if (!value) {
    input?.focus();
    return false;
  }
  input.value = "";
  command = "";
  if (live) live.textContent = "";
  Promise.resolve(run(value)).catch(error => {
    console.error("MINHAJ command failed:", error);
    say("কমান্ড পাঠানো যায়নি: " + (error?.message || "অজানা সমস্যা"), false);
  });
  input?.focus();
  return true;
}

function bindConsole() {
  if (!ensureCoreElements() || box.dataset.consoleBound === "yes") return;
  box.dataset.consoleBound = "yes";
  const input = document.getElementById("commanderInput");
  if (!input) return;
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitInput();
    }
  });
  input.addEventListener("input", () => {
    command = input.value;
    if (live) live.textContent = command;
  });
  input.addEventListener("paste", () => {
    window.setTimeout(() => {
      command = input.value;
      if (live) live.textContent = command;
    }, 0);
  });
  box.addEventListener("click", event => {
    if (event.target === box || event.target === logs) input.focus();
  });
}

function autoHealSystem() {
  const repaired = ensureCoreElements();
  if (repaired) bindConsole();
  return repaired;
}

if (!autoHealSystem()) {
  console.warn("MINHAJ console: console panel is not available; waiting for DOM.");
  document.addEventListener("DOMContentLoaded", () => {
    if (autoHealSystem()) say("MINHAJ AI V6.5 Console অনলাইন। help লিখে কমান্ড দেখুন।", false);
  }, { once: true });
} else {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) saved.slice(0, 50).forEach(name => addFeature(name, null, false));
  } catch (_) {}
  updateStatus();
  say("MINHAJ AI V6.5 Console অনলাইন। help লিখে কমান্ড দেখুন।", false);
}

// Lightweight health check: repair missing console elements, without claiming other app systems recovered.
window.addEventListener("error", event => {
  console.error("MINHAJ console detected an app error:", event.message || event.error);
  autoHealSystem();
});
window.addEventListener("unhandledrejection", event => {
  console.error("MINHAJ console detected an unhandled promise:", event.reason);
  autoHealSystem();
});
window.setInterval(() => {
  if (!document.getElementById("console-box") || !document.getElementById("console-logs") ||
      !document.getElementById("live-typed-cmd") || !document.getElementById("dynamic-features-area")) {
    console.warn("MINHAJ console: missing UI element; attempting console repair.");
    autoHealSystem();
  }
}, 15000);

window.MinhajFeatureConsole = { run, submitInput, addFeature, beep, playYouTubeSong, autoHealSystem, switchAssistant };
})();