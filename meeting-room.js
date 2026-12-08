/* MINHAJ AI — Meeting Room controller.
   Enforces one-speaker-at-a-time in the UI. Actual autonomous multi-agent discussion
   requires a configured orchestration backend; this file never pretends otherwise.
*/
(() => {
  "use strict";
  if (window.MinhajMeetingRoom) return;
  const $ = id => document.getElementById(id);
  const RULES = [
    "তুমি MINHAJ AI Meeting Room-এর একজন অংশগ্রহণকারী। ব্যবহারকারীকে BOSS বলে সম্বোধন করবে এবং বাংলায় উত্তর দেবে।",
    "কথার নিয়ম: BOSS নির্দিষ্ট কাউকে প্রশ্ন করলে শুধু সেই সদস্য উত্তর দেবে; অন্যরা নীরব থাকবে।",
    "অন্য সদস্যের কিছু বলার থাকলে বর্তমান বক্তার কথা শেষ হওয়ার পর অনুমতি চাইবে: 'BOSS, আমার কিছু বলার আছে। অনুমতি দেবেন?'",
    "অনুমতি না পাওয়া পর্যন্ত কথা বলবে না। এক সময়ে একজনই কথা বলবে। MINHAJ AI সভা পরিচালনা করবে।",
    "BOSS 'সবাই চুপ' বললে সব বক্তব্য ও queued speech সঙ্গে সঙ্গে বন্ধ করতে হবে।",
    "ভিন্নমত হলে সম্মানজনকভাবে কারণসহ বলবে; সমস্যা হলে MINHAJ AI-কে জানাবে।"
  ].join("\n");

  let active = false;
  let busy = false;
  let speaking = false;
  let queue = [];
  let lastReply = "";
  let currentController = null;
  let savedSpeechSynthesis = window.speechSynthesis;

  const agents = () => window.MinhajAITeam?.agents || [];
  const advisors = () => window.MinhajAITeam?.advisors || [];
  const cartoonMembers = () => window.MinhajCartoonTeam?.members || [];
  function renderSeats() {
    const advisorHost = $("meetingAdvisors");
    if (advisorHost && advisorHost.dataset.ready !== "yes") {
      advisorHost.dataset.ready = "yes";
      advisors().forEach(advisor => {
        const card = document.createElement("button");
        card.type = "button"; card.className = "meeting-advisor " + advisor.style;
        card.dataset.advisor = advisor.id;
        const orb = document.createElement("span"); orb.className = "advisor-orb"; orb.setAttribute("aria-hidden", "true");
        const label = document.createElement("span"); label.className = "advisor-label";
        const name = document.createElement("b"); name.textContent = advisor.brand;
        const role = document.createElement("small"); role.textContent = advisor.name + " • বিশেষ উপদেষ্টা";
        label.append(name, role); card.append(orb, label);
        card.addEventListener("click", () => { $("meetingWho").value = advisor.id; status(advisor.name + " নির্বাচিত। নিচে প্রশ্ন লিখে পাঠান।"); $("meetingPrompt")?.focus(); });
        advisorHost.append(card);
      });
    }
    const host = $("meetingSeats");
    if (!host || host.dataset.ready === "yes") return;
    host.dataset.ready = "yes";
    agents().forEach((agent, index) => {
      const seat = document.createElement("div");
      seat.className = "meeting-seat";
      seat.dataset.agent = agent.id;
      seat.style.setProperty("--seat-hue", String((index * 47 + 185) % 360));
      const avatar = document.createElement("div");
      avatar.className = "meeting-avatar";
      ["avatar-hair","avatar-head","avatar-neck","avatar-body","avatar-arm avatar-arm-left","avatar-arm avatar-arm-right"].forEach(cls => {
        const part = document.createElement("i"); part.className = cls; avatar.append(part);
      });
      const name = document.createElement("b"); name.textContent = agent.name;
      const role = document.createElement("small"); role.textContent = agent.role;
      const state = document.createElement("em"); state.className = "seat-state"; state.textContent = "LISTENING";
      seat.append(avatar, name, role, state); host.append(seat);
    });
  }
  const status = (message, bad = false) => {
    const el = $("meetingStatus");
    if (el) { el.textContent = message; el.style.color = bad ? "#ff8293" : "#8df4ff"; }
  };
  const log = (speaker, message) => {
    const feed = $("meetingFeed");
    if (!feed) return;
    const item = document.createElement("div");
    item.className = "meeting-message";
    const name = document.createElement("b");
    name.textContent = speaker;
    const body = document.createElement("p");
    body.textContent = message;
    item.append(name, body);
    feed.append(item);
    feed.scrollTop = feed.scrollHeight;
  };
  const stopAll = () => {
    active = false;
    busy = false;
    speaking = false;
    queue = [];
    currentController?.abort();
    currentController = null;
    savedSpeechSynthesis?.cancel();
    window.MinhajAIMain?.stopListening?.();
    $("meetingSpeakNext") && ($("meetingSpeakNext").disabled = true);
    status("সবাই চুপ। মিটিংয়ের কথা ও ভয়েস বন্ধ করা হয়েছে।");
  };
  const setSpeaking = (name, agentId) => {
    speaking = !!name;
    $("meetingSpeaker").textContent = name || "কেউ কথা বলছে না";
    document.querySelectorAll(".meeting-seat").forEach(seat => {
      const activeSeat = !!agentId && seat.dataset.agent === agentId && !!name;
      seat.classList.toggle("is-speaking", activeSeat);
      const tag = seat.querySelector(".seat-state");
      if (tag) tag.textContent = activeSeat ? "SPEAKING" : "LISTENING";
    });
    $("meetingSpeakNext").disabled = !queue.length || busy || speaking;
  };
  async function askSelected() {
    const input = $("meetingPrompt");
    const prompt = String(input?.value || "").trim();
    if (!prompt || busy) return;
    const selected = $("meetingWho").value;
    if (/সবাই\s*চুপ/.test(prompt)) { log("BOSS", prompt); input.value = ""; stopAll(); return; }
    active = true;
    busy = true;
    currentController = new AbortController();
    const agent = agents().find(a => a.id === selected);
    const advisor = advisors().find(item => item.id === selected);
    const cartoonMember = cartoonMembers().find(item => item.id === selected);
    const speaker = agent?.name || advisor?.name || cartoonMember?.name || "MINHAJ AI";
    log("BOSS", prompt);
    window.MYRA_MEMORY?.record?.("YOUTUBE TEAM MEETING ROOM", "BOSS", prompt, "meeting");
    window.MyraMemory?.record?.("YOUTUBE TEAM MEETING ROOM", "BOSS", prompt, "meeting");
    status(speaker + " উত্তর তৈরি করছে…");
    setSpeaking(speaker, selected);
    input.value = "";
    try {
      if (!window.MinhajAIChat?.ask) throw new Error("AI Chat Bridge পাওয়া যায়নি।");
      const sharedMemory = window.MyraMemory?.getPrompt?.() || "";
      const message = RULES + (sharedMemory ? "\n\n" + sharedMemory : "") + "\n\nসভায় তোমার পরিচয়: " + speaker +
        "\nতোমার দায়িত্ব: " + (agent?.role || advisor?.role || cartoonMember?.role || "সভা পরিচালনা ও সমন্বয়") +
        (advisor ? "\nতুমি চেয়ারবিহীন বিশেষ AI উপদেষ্টা। BOSS বা ১৬ জনের কোনো সদস্যের প্রশ্নের উত্তর দেবে, তথ্য ও যুক্তি দিয়ে তাদের কাজ উন্নত করার পরামর্শ দেবে। নিজেকে বাস্তবে আলাদা Google/OpenAI সিস্টেম বলে দাবি করবে না; এই অ্যাপের সংযুক্ত AI Backend-ই উত্তর তৈরি করে।" : "") +
        "\nBOSS-এর প্রশ্ন/নির্দেশ: " + prompt +
        "\nশুধু তোমার নিজের উত্তর দাও। অন্য সদস্যদের হয়ে কথা বলবে না।";
      const result = await window.MinhajAIChat.ask(message, { signal: currentController.signal });
      if (!result.ok) throw new Error(result.error || result.reply);
      lastReply = result.reply;
      log(speaker, lastReply);
      window.MyraMemory?.record?.("YOUTUBE TEAM MEETING ROOM", speaker, lastReply, "meeting-reply");
      status(speaker + " কথা শেষ করেছে।");
      if (selected === "manager") {
        // MINHAJ is the moderator; other members must request the next turn.
        status("MINHAJ কথা শেষ করেছে। অন্য সদস্যের অনুমতির অনুরোধ এলে BOSS অনুমোদন দিতে পারবেন।");
      }
      if (active && $("meetingAutoVoice").checked) {
        const teamAgent = agents().find(a => a.id === selected);
        if (teamAgent && window.MinhajAITeam?.speak) await window.MinhajAITeam.speak(selected, lastReply);
        else await window.MinhajAIMain?.speak?.(lastReply);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        log("সিস্টেম", "BOSS, " + (error.message || "AI Backend সংযোগ করা যায়নি।"));
        status("AI Backend সংযুক্ত নয় বা অনুরোধ ব্যর্থ হয়েছে।", true);
      }
    } finally {
      busy = false;
      currentController = null;
      setSpeaking("");
    }
  }
  function requestTurn() {
    const id = $("meetingWho").value;
    const agent = agents().find(a => a.id === id);
    const cartoonMember = cartoonMembers().find(a => a.id === id);
    if (!agent && !cartoonMember) return;
    const member = agent || cartoonMember;
    if (queue.includes(id)) { status(member.name + " ইতিমধ্যে অনুমতির অপেক্ষায় আছে।"); return; }
    queue.push(id);
    status(member.name + " কথা বলার অনুমতি চেয়েছে। BOSS চাইলে পরের বক্তা হিসেবে অনুমতি দিন।");
    $("meetingSpeakNext").disabled = busy || speaking ? true : false;
  }
  function nextSpeaker() {
    if (!active || busy || speaking || !queue.length) return;
    const id = queue.shift();
    $("meetingWho").value = id;
    $("meetingPrompt").value = "BOSS, আমার কিছু বলার আছে। আগের আলোচনার বিষয়ে সংক্ষেপে আমার মতামত দিচ্ছি।";
    askSelected();
  }
  function open() {
    renderSeats();
    $("meetingDialog")?.showModal();
    if (!active) status("মিটিং রুম প্রস্তুত। AI-দের স্বয়ংক্রিয় আলোচনা চালাতে AI Meeting Backend প্রয়োজন।");
  }
  function init() {
    const select = $("meetingWho");
    if (!select) return;
    select.innerHTML = '<option value="minhaj-moderator">MINHAJ AI — সভা পরিচালনা</option>' +
      agents().map(a => '<option value="' + a.id + '">' + a.name + '</option>').join("") +
      '<optgroup label="GHOST CARTOON STUDIO">' + cartoonMembers().map(a => '<option value="' + a.id + '">' + a.name + '</option>').join("") + '</optgroup>' +
      '<optgroup label="বিশেষ উপদেষ্টা — চেয়ার ছাড়া">' + advisors().map(a => '<option value="' + a.id + '">' + a.name + ' — উপদেষ্টা</option>').join("") + '</optgroup>';
    $("meetingRoomBtn")?.addEventListener("click", open);
    $("meetingClose")?.addEventListener("click", () => { stopAll(); $("meetingDialog").close(); });
    $("meetingPowerOff")?.addEventListener("click", () => { stopAll(); $("meetingDialog").close(); });
    $("meetingSend")?.addEventListener("click", askSelected);
    $("meetingPrompt")?.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askSelected(); } });
    $("meetingStop")?.addEventListener("click", stopAll);
    $("meetingRequest")?.addEventListener("click", requestTurn);
    $("meetingSpeakNext")?.addEventListener("click", nextSpeaker);
    window.addEventListener("beforeunload", stopAll);
  }
  window.MinhajMeetingRoom = Object.freeze({ open, stopAll, requestTurn, nextSpeaker, rules: RULES });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();