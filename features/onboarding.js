/* First-launch MINHAJ AI onboarding. Runs once; settings can reopen it later. */
(() => {
  if (window.MINHAJ_ONBOARDING) return;
  const KEY = "minhajOnboardingComplete";
  const $ = id => document.getElementById(id);
  let step = 0, photo = null, currentQuestion = "", gender = localStorage.getItem("minhajCharacterGender") || "female";
  const prompts = [
    { title: "তুমি কী পছন্দ করো?", hint: "গান, গল্প, ভ্রমণ, গেম—যা ভালো লাগে লিখো।", key: "likes" },
    { title: "তোমার প্রিয় খাবার কী?", key: "favoriteFood" },
    { title: "তোমার প্রিয় রং কী?", key: "favoriteColor" },
    { title: "অবসর সময়ে কী করতে ভালো লাগে?", key: "hobbies" },
    { title: "তোমার সবচেয়ে বড় স্বপ্ন কী?", key: "dream" },
    { title: "কোন বিষয়গুলো তোমাকে আনন্দ দেয়?", key: "joys" },
    { title: "কোন বিষয়গুলো তোমার অপছন্দ?", key: "dislikes" }
  ];
  const answers = {};
  function speak(text) { window.MINHAJVoice?.speak(text); }
  function avatar() {
    const source = document.querySelector("#avatarStage .ai-portrait");
    const host = $("onboardingAvatar");
    if (!source || !host) return;
    const clone = source.cloneNode(true);
    clone.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
    host.replaceChildren(clone);
    $("onboardingCharacter").dataset.character = gender;
  }
  function render() {
    const pages = $("onboardingPages");
    const back = $("onboardingBack"), next = $("onboardingNext");
    if (!pages) return;
    pages.querySelectorAll("[data-onboard-page]").forEach((p,i) => p.classList.toggle("active", i === step));
    back.disabled = step === 0;
    next.textContent = step === 4 ? "পরিচিতি শেষ করি ❤️" : "পরবর্তী";
    avatar();
    $("onboardingStepLabel").textContent = (step + 1) + " / 5";
    $("onboardingCharacterName").textContent = gender === "male" ? "ছেলে চরিত্র" : "মেয়ে চরিত্র";
    let question = pages.querySelector('[data-onboard-page="' + step + '"]')?.dataset.voice || "";
    if (step === 1) {
      question = gender === "female"
        ? "তোমাকে কী নামে ডাকব? আর তোমার বয়স কত? তবে হিহি, মেয়েদের বয়স কিন্তু বলতে নেই! 😊"
        : "তোমাকে কী নামে ডাকব? তোমার বয়স কত?";
    }
    currentQuestion = question;
    if (question) setTimeout(() => speak(question), 250);
  }
  async function finish() {
    const name = $("onboardName").value.trim();
    const assistantName = $("onboardAssistantName").value.trim() || "MINHAJ";
    if (!name) { $("onboardName").focus(); return; }
    const age = $("onboardAge").value.trim();
    if (age && (!/^\\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 120)) {
      $("onboardAge").focus();
      alert("বয়স ১ থেকে ১২০-এর মধ্যে সংখ্যায় লিখো।");
      return;
    }
    const memory = window.MINHAJ_MEMORY;
    memory?.rememberProfile("name", name);
    memory?.rememberProfile("assistantName", assistantName);
    memory?.rememberProfile("age", age);
    memory?.rememberPreference("characterGender", gender);
    prompts.forEach(p => { const value = answers[p.key] || ""; if (value) memory?.rememberPreference(p.key, value); });
    memory?.addMemory("User's name is " + name, "profile");
    const allowImageMemory = $("imageMemoryConsent")?.checked === true;
    localStorage.setItem("minhajImageMemoryConsent", String(allowImageMemory));
    const settingsConsent = $("imageMemorySettings");
    if (settingsConsent) settingsConsent.checked = allowImageMemory;
    if (photo && $("onboardPhotoConsent").checked) {
      try {
        const saved = await window.MINHAJImageChat?.saveProfilePhoto?.(photo, name);
        if (!saved) console.warn("Profile photo was not saved.");
      } catch (error) {
        console.warn("Profile photo could not be saved:", error);
        alert("ছবিটি মেমরিতে সংরক্ষণ করা যায়নি। পরে Settings থেকে আবার চেষ্টা করতে পারবে।");
      }
    }
    localStorage.setItem("minhajCharacterGender", gender);
    localStorage.setItem("minhajRelationshipMode", "assistant");
    localStorage.setItem(KEY, "true");
    $("onboarding").classList.add("hidden");
    $("nameSetup")?.classList.add("hidden");
    document.querySelectorAll(".nav").forEach(button => button.disabled = false);
    document.querySelectorAll(".voice-panel button").forEach(button => button.disabled = false);
    $("avatarStage")?.setAttribute("data-character", gender);
    const greeting = "হ্যালো " + name + "! আমি " + assistantName + "। তোমার সঙ্গে পরিচিত হয়ে ভালো লাগছে।";
    const box = $("chatBox");
    if (box) {
      const d = document.createElement("div"); d.className = "message ai-message";
      const b = document.createElement("strong"); b.textContent = assistantName;
      const p = document.createElement("p"); p.textContent = greeting; d.append(b,p); box.append(d);
    }
    speak(greeting);
    window.MINHAJ_CLOUD_MEMORY?.sync?.().catch(() => {});
  }
  function init() {
    if (localStorage.getItem(KEY) === "true") return;
    const overlay = $("onboarding");
    if (!overlay) return;
    overlay.classList.remove("hidden");
    $("nameSetup")?.classList.add("hidden");
    document.querySelectorAll(".nav").forEach(b => b.disabled = true);
    document.querySelectorAll(".voice-panel button").forEach(b => b.disabled = true);
    $("onboardGender").value = gender;
    $("onboardGender").onchange = () => {
      gender = $("onboardGender").value;
      localStorage.setItem("minhajCharacterGender", gender);
      avatar();
      if (step === 1) render();
    };
    $("speakOnboardingPrompt").onclick = () => speak(currentQuestion);
    $("onboardingBack").onclick = () => { if (step > 0) { step--; render(); } };
    $("onboardingNext").onclick = () => {
      if (step === 1) {
        if (!$("onboardName").value.trim()) return $("onboardName").focus();
        const age = $("onboardAge").value.trim();
        if (age && (!/^\\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 120)) {
          $("onboardAge").focus();
          alert("বয়স ১ থেকে ১২০-এর মধ্যে সংখ্যায় লিখো।");
          return;
        }
      }
      if (step === 2) {
        prompts.forEach(p => { const el = $("answer-" + p.key); answers[p.key] = el?.value.trim() || ""; });
      }
      if (step === 3 && photo) {
        const n = $("onboardName").value.trim();
        speak("ছবি দেওয়ার জন্য ধন্যবাদ, " + (n || "বন্ধু") + "! তোমার দেওয়া ছবির বিষয়বস্তু আমি বুঝতে ও তা নিয়ে কথা বলতে পারব।");
      }
      if (step < 4) { step++; render(); } else finish();
    };
    $("onboardPhoto").onchange = async e => {
      const file = e.target.files?.[0]; if (!file) return;
      if (!file.type.startsWith("image/")) { e.target.value = ""; return; }
      if (file.size > 8 * 1024 * 1024) { alert("ছবিটি ৮ MB-এর কম দাও।"); e.target.value = ""; return; }
      photo = await window.MINHAJImageChat?.fileToImage?.(file);
      const preview = $("onboardPhotoPreview");
      if (photo && preview) { preview.src = photo.previewUrl; preview.classList.remove("hidden"); }
    };
    render();
  }
  window.MINHAJ_ONBOARDING = { start() { step = 0; init(); }, isComplete() { return localStorage.getItem(KEY) === "true"; } };
  document.addEventListener("DOMContentLoaded", init);
})();
