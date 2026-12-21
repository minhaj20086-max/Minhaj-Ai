/* =========================================
   MINHAJ AI / MYRA MAIN CONTROLLER
   Created by Minhaj Ahmed
   Integrates: AI Chat, Emotion, Memory, Teacher, Bengali Voice
   Load supporting modules before this file.
========================================= */
(() => {
  "use strict";
  if (window.MinhajAIMain) return;

  const $ = id => document.getElementById(id);
  // MYRA audio playback must be unlocked synchronously during the user's
  // first real interaction. Otherwise Android browsers may block playback
  // after the TTS network request finishes.
  const unlockMyraAudio = () => {
    try { window.MyraAudioPlayer?.unlock?.(); }
    catch (error) { console.warn("MYRA audio unlock failed:", error); }
  };
  document.addEventListener("pointerdown", unlockMyraAudio, { capture: true, once: true });
  document.addEventListener("keydown", unlockMyraAudio, { capture: true, once: true });
  const input = $("userInput");
  const replyEl = $("reply");
  const statusEl = $("mainStatus");
  const emotionEl = $("emotion");
  const avatar = $("myraAvatar") || $("minhajAvatar");
  const voiceAnimation = $("voiceAnimation") || document.querySelector(".core-orb");
  let recognition = null;
  let busy = false;
  let listeningEnabled = false;
  let restartTimer = null;
  let nativeRecognitionPending = false;
  // Restore the last explicitly selected language; Bengali is the first-run default.
  let activeLanguage = (() => {
    try { return localStorage.getItem("minhaj-ai-language") === "en" ? "en" : "bn"; }
    catch (_) { return "bn"; }
  })();
  let voiceEngineCooldownUntil = 0;
  let voiceOutputBusy = false;

  function detectLanguageCommand(text) {
    const value = String(text || "").toLowerCase();
    if (/(english|ইংরেজি|ইংলিশ).{0,24}(কথা বল|বলবে|বলো|চালু)|((speak|talk|reply).{0,18}english)/i.test(value)) { activeLanguage = "en"; localStorage.setItem("minhaj-ai-language", "en"); return "en"; }
    if (/(বাংলা|bangla|bengali).{0,24}(কথা বল|বলবে|বলো|চালু)|((speak|talk|reply).{0,18}(bangla|bengali))/i.test(value)) { activeLanguage = "bn"; localStorage.setItem("minhaj-ai-language", "bn"); return "bn"; }
    return null;
  }

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
    window.dispatchEvent(new CustomEvent("minhaj-assistant-status", { detail: { message: String(message || "") } }));
    window.dispatchEvent(new CustomEvent("myra:runtime-status", { detail: { message: String(message || "") } }));
  }

  let taskNotificationPermissionRequested = false;
  function requestTaskNotificationPermission() {
    if (taskNotificationPermissionRequested) return;
    taskNotificationPermissionRequested = true;
    try {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    } catch (error) { console.warn("Notification permission request failed:", error); }
  }
  document.addEventListener("pointerdown", requestTaskNotificationPermission, { once: true, capture: true });
  document.addEventListener("keydown", requestTaskNotificationPermission, { once: true, capture: true });

  async function notifyTaskCompleted(message) {
    const detail = {
      title: "MYRA — কাজ সম্পন্ন",
      body: String(message || "BOSS, তোমার দেওয়া কাজটি শেষ হয়েছে।").slice(0, 220),
      tag: "myra-task-complete"
    };
    window.dispatchEvent(new CustomEvent("myra-task-completed", { detail }));
    try {
      // Android: use the native Capacitor notification plugin (requests permission when needed).
      const androidBridge = window.Capacitor?.Plugins?.MyraCommander;
      if (androidBridge?.notifyTaskCompleted) {
        await androidBridge.notifyTaskCompleted({ title: detail.title, body: detail.body });
        return true;
      }
      // Windows: use Electron's native operating-system notification.
      if (window.MyraDesktop?.notifyTaskCompleted) {
        await window.MyraDesktop.notifyTaskCompleted({ title: detail.title, body: detail.body });
        return true;
      }
      // Browser/PWA fallback.
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(detail.title, { body: detail.body, tag: detail.tag, renotify: true });
        return true;
      }
      console.warn("Task notification permission is unavailable on this device.");
      return false;
    } catch (error) {
      console.warn("Task notification could not be shown:", error);
      return false;
    }
  }


  function detectMessageLanguage(message) {
    const value = String(message || "");
    const bengali = (value.match(/[\u0980-\u09FF]/g) || []).length;
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    if (bengali > latin) return "bn";
    if (latin > bengali) return "en";
    return activeLanguage;
  }

  function addChatMessage(message, role = "assistant") {
    try {
      const history = JSON.parse(localStorage.getItem("minhaj-chat-memory") || "[]");
      history.push({ id: (window.crypto?.randomUUID?.() || String(Date.now()) + Math.random()), role, text: String(message), time: new Date().toISOString() });
      localStorage.setItem("minhaj-chat-memory", JSON.stringify(history.slice(-2000)));
    } catch (error) { console.warn("Chat memory could not be saved", error); }
    // Keep both BOSS messages and MYRA replies visible in the dashboard's
    // single REPLY panel. Use textContent to prevent HTML injection.
    const liveReply = document.getElementById("reply-stream");
    if (liveReply) {
      const line = document.createElement("div");
      line.className = role === "user" ? "chat-line chat-line-user" : "chat-line chat-line-assistant";
      line.textContent = (role === "user" ? "BOSS: " : "MYRA: ") + String(message);
      liveReply.appendChild(line);
      while (liveReply.children.length > 80) liveReply.firstElementChild.remove();
      liveReply.scrollTop = liveReply.scrollHeight;
    }
    window.dispatchEvent(new CustomEvent("myra:chat-message", { detail: { message: String(message), role, at: Date.now() } }));
    window.dispatchEvent(new CustomEvent("myra:brain-activity", { detail: { module: role === "user" ? "INPUT" : "RESPONSE", region: "chat", message: (role === "user" ? "BOSS: " : "MYRA: ") + String(message).slice(0, 180), at: Date.now() } }));
    if (typeof window.addMessage === "function") {
      window.addMessage(message, role);
      return;
    }
    if (replyEl) replyEl.textContent = String(message);
  }

  function waitForDeviceVoices() {
    return new Promise(resolve => {
      if (!("speechSynthesis" in window)) return resolve([]);
      const synth = window.speechSynthesis;
      const current = synth.getVoices() || [];
      if (current.length) return resolve(current);
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        synth.removeEventListener?.("voiceschanged", onChanged);
        resolve(synth.getVoices() || []);
      };
      const onChanged = () => done();
      synth.addEventListener?.("voiceschanged", onChanged);
      setTimeout(done, 1500);
    });
  }

  function getDeviceVoice(_character, availableVoices, language = activeLanguage) {
    if (!("speechSynthesis" in window)) return null;
    const voices = availableVoices || window.speechSynthesis.getVoices() || [];
    const wantedLanguage = language === "en" ? "en" : "bn";
    const femaleHints = /\b(female|woman|zira|samantha|victoria|karen|susan|hazel|aria|jenny|tanishaa|aditi|riya|nabanita|raveena|veena|heera|kalpana|lekha|pallavi|sangeeta|swara|siri)\b/i;
    const savedURI = localStorage.getItem("myra-backup-voice-uri") || "";
    if (savedURI && !femaleHints.test(savedURI)) {
      try { localStorage.removeItem("myra-backup-voice-uri"); } catch (_) {}
    }
    const matching = voices.filter(v => (v.lang || "").toLowerCase().startsWith(wantedLanguage));
    const females = matching.filter(v => femaleHints.test((v.name || "") + " " + (v.voiceURI || "")));
    return females.find(v => v.voiceURI === savedURI)
      || females.find(v => v.localService === false)
      || females[0]
      || null;
  }
  async function speakWithBrowser(text, characterOverride) {
    if (!("speechSynthesis" in window)) {
      setStatus("এই ডিভাইসে Voice Output নেই");
      return false;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const character = "myra"; // MYRA can only use her female voice path.
    const utterance = new SpeechSynthesisUtterance(String(text || ""));
    const voiceList = await waitForDeviceVoices();
    const voice = getDeviceVoice(character, voiceList, activeLanguage);
    // MYRA must never fall back to the device default, which may be a male voice.
    if (character === "myra" && !voice) {
      setStatus("MYRA-র নারী বাংলা Backup Voice এই ডিভাইসে পাওয়া যায়নি");
      return false;
    }
    utterance.lang = voice?.lang || (activeLanguage === "en" ? "en-US" : "bn-BD");
    utterance.rate = activeLanguage === "bn" ? 1.0 : 1.02;
    utterance.pitch = 1.12;
    if (voice) utterance.voice = voice;
    return await new Promise(resolve => {
      let settled = false;
      let started = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(startTimer);
        resolve(value);
      };
      const startTimer = setTimeout(() => {
        if (!started) {
          setStatus("ডিভাইসের Backup Voice শুরু হচ্ছে না");
          finish(false);
        }
      }, 8000);
      utterance.onstart = () => {
        started = true;
        voiceAnimation?.classList.add("active");
        setStatus(voice?.localService === false ? "MYRA ফ্রি অনলাইন বাংলা নারী কণ্ঠে কথা বলছে" : "MYRA ফ্রি ডিভাইস বাংলা নারী কণ্ঠে কথা বলছে");
        finish(true);
      };
      utterance.onend = () => {
        voiceAnimation?.classList.remove("active");
        if (!started) finish(false);
        else setStatus("প্রস্তুত");
      };
      utterance.onerror = event => {
        voiceAnimation?.classList.remove("active");
        setStatus("ডিভাইসের Backup Voice চালু করা যায়নি: " + (event.error || "unknown"));
        finish(false);
      };
      try { synth.speak(utterance); }
      catch (error) {
        setStatus("ডিভাইসের Backup Voice চালু করা যায়নি: " + (error?.message || "unknown"));
        finish(false);
      }
    });
  }

  async function speakWithGemini(text) {
    const base = String(window.MINHAJ_AI_GEMINI_TTS_ENDPOINT || "").trim();
    if (!base) return false;
    try {
      window.MyraAudioPlayer?.stop?.();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setStatus("Gemini বাংলা নারী কণ্ঠ সংযোগ হচ্ছে…");
      const response = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: String(text || "").trim() }),
        cache: "no-store",
        signal: AbortSignal.timeout(60000)
      });
      if (!response.ok) {
        let failure = {};
        try { failure = await response.json(); } catch (_) {}
        const ttsError = new Error("Gemini TTS HTTP " + response.status + (failure.upstreamStatus ? " (Google " + failure.upstreamStatus + ")" : "") + ": " + String(failure.error || failure.detail || response.statusText).slice(0, 180));
        ttsError.upstreamStatus = Number(failure.upstreamStatus || 0);
        throw ttsError;
      }
      const blob = await response.blob();
      if (!blob.size || (!blob.type.startsWith("audio/") && blob.type !== "application/octet-stream")) throw new Error("Gemini returned invalid audio");
      const animation = document.getElementById("voiceAnimation");
      const player = window.MyraAudioPlayer;
      if (player?.playBlob) {
        player.setVolume?.(window.MyraSettings?.get?.().volume ?? 0.8);
        await player.playBlob(blob);
        setStatus("MYRA Gemini বাংলা নারী কণ্ঠে কথা বলছে");
        return true;
      }
      // Last-resort media-element playback if the shared audio module is unavailable.
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.volume = Math.max(0, Math.min(1, Number(window.MyraSettings?.get?.().volume ?? 0.8)));
      audio.onplay = () => {
        animation?.classList.add("active");
        setStatus("MYRA Gemini বাংলা নারী কণ্ঠে কথা বলছে");
      };
      const cleanup = () => {
        animation?.classList.remove("active");
        URL.revokeObjectURL(url);
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      await audio.play();
      return true;
    } catch (error) {
      console.warn("Gemini TTS backup voice error:", error);
      if (Number(error?.upstreamStatus) === 429) {
        geminiTtsQuotaExceeded = true;
        // Google supplies a retry-after duration in its quota message; keep a safe 20h lock if absent.
        const retry = String(error?.message || "").match(/retry in\\s+(?:(\\d+)h)?(?:(\\d+)m)?(?:(\\d+)\\.?\\d*s)?/i);
        const waitMs = retry ? ((Number(retry[1] || 0) * 3600 + Number(retry[2] || 0) * 60 + Number(retry[3] || 0)) * 1000) : 20 * 60 * 60 * 1000;
        try { localStorage.setItem(MYRA_GEMINI_QUOTA_KEY, String(Date.now() + Math.max(waitMs, 60 * 60 * 1000))); } catch (_) {}
        setStatus("BOSS, Gemini-র ফ্রি Voice সীমা শেষ। ফোনের বাংলা Backup Voice চেষ্টা করছি…");
      } else {
        setStatus("Gemini Backup Voice সমস্যা: " + String(error?.message || "সংযোগ হয়নি"));
      }
      return false;
    }
  }

  async function speakWithEdge(text) {
    const endpoint = String(window.MINHAJ_AI_EDGE_TTS_ENDPOINT || "").trim();
    if (!endpoint) return false;
    try {
      window.MyraAudioPlayer?.stop?.();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setStatus("Microsoft Edge বাংলা নারী কণ্ঠ সংযোগ হচ্ছে…");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: String(text || "").trim() }),
        cache: "no-store",
        signal: AbortSignal.timeout(65000)
      });
      if (!response.ok) {
        let failure = {};
        try { failure = await response.json(); } catch (_) {}
        throw new Error("Edge TTS HTTP " + response.status + ": " + String(failure.error || failure.detail || response.statusText).slice(0, 180));
      }
      const blob = await response.blob();
      if (!blob.type.startsWith("audio/") || !blob.size) throw new Error("Microsoft Edge returned invalid audio");
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.volume = Math.max(0, Math.min(1, Number(window.MyraSettings?.get?.().volume ?? 0.8)));
      const animation = document.getElementById("voiceAnimation");
      audio.onplay = () => {
        animation?.classList.add("active");
        setStatus("MYRA Microsoft Edge বাংলা নারী কণ্ঠে কথা বলছে");
      };
      const cleanup = () => {
        animation?.classList.remove("active");
        URL.revokeObjectURL(url);
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      await audio.play();
      return true;
    } catch (error) {
      console.warn("Microsoft Edge female TTS backup error:", error);
      setStatus("Microsoft Edge নারী কণ্ঠ সমস্যা: " + String(error?.message || "সংযোগ হয়নি"));
      return false;
    }
  }

  async function speakWithAzure(text) {
    const endpoint = String(window.MINHAJ_AI_AZURE_TTS_ENDPOINT || "").trim();
    if (!endpoint) return false;
    try {
      window.MyraAudioPlayer?.stop?.();
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setStatus("Microsoft বাংলা নারী কণ্ঠ সংযোগ হচ্ছে…");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: String(text || "").trim() }),
        cache: "no-store",
        signal: AbortSignal.timeout(45000)
      });
      if (!response.ok) {
        let failure = {};
        try { failure = await response.json(); } catch (_) {}
        throw new Error("Azure Speech HTTP " + response.status + (failure.upstreamStatus ? " (Microsoft " + failure.upstreamStatus + ")" : "") + ": " + String(failure.error || failure.detail || response.statusText).slice(0, 180));
      }
      const blob = await response.blob();
      if (!blob.type.startsWith("audio/") || !blob.size) throw new Error("Microsoft returned invalid audio");
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.preload = "auto";
      const animation = document.getElementById("voiceAnimation");
      audio.onplay = () => {
        animation?.classList.add("active");
        setStatus("MYRA Microsoft বাংলা নারী কণ্ঠে কথা বলছে");
      };
      const cleanup = () => {
        animation?.classList.remove("active");
        URL.revokeObjectURL(url);
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      await audio.play();
      return true;
    } catch (error) {
      console.warn("Microsoft Azure backup voice error:", error);
      setStatus("Microsoft Backup Voice সমস্যা: " + String(error?.message || "সংযোগ হয়নি"));
      return false;
    }
  }

  // Persist the Gemini quota lock for optional, separately managed features.
  const MYRA_GEMINI_QUOTA_KEY = "myra-gemini-tts-unavailable-until";
  const readFutureLock = key => {
    try { const until = Number(localStorage.getItem(key) || 0); if (until > Date.now()) return until; localStorage.removeItem(key); } catch (_) {}
    return 0;
  };
  let geminiTtsQuotaExceeded = !!readFutureLock(MYRA_GEMINI_QUOTA_KEY);

  async function speak(text) {
    const message = String(text || "").trim();
    if (!message) return false;
    if (window.MyraSettings?.get?.().autoSpeak === false) {
      setStatus("MYRA-র স্বয়ংক্রিয় কথা বলা সেটিংস থেকে বন্ধ আছে");
      return true;
    }

    // Online-only voice: Mithi Tiny (Charvi) is the sole MYRA speech engine.
    // The adapter serializes replies; do not cancel an earlier reply when a new one arrives.
    if (!navigator.onLine) {
      setStatus("BOSS, MYRA-র Mithi Tiny কণ্ঠের জন্য ইন্টারনেট সংযোগ প্রয়োজন।");
      return false;
    }
    const configuredLanguage = window.MyraSettings?.get?.().language || "bn";
    const detectedLanguage = detectMessageLanguage(message);
    const language = configuredLanguage === "syl" && detectedLanguage !== "en" ? "syl" : detectedLanguage;
    const engine = window.MyraMithiTiny;
    if (!engine?.getStatus || !engine?.speak) {
      setStatus("MYRA Mithi Tiny অনলাইন ভয়েস মডিউল পাওয়া যায়নি।");
      return false;
    }
    try {
      // Do not block speech on a health preflight: the Mithi Tiny model is
      // loaded lazily and may report model_loaded=false while the TTS endpoint
      // is already able to accept the first synthesis request.
      // Speak the complete reply in sequential chunks (Mithi Tiny limit: 700 chars).
      const chunks = [];
      const maxChunkLength = 160;
      let pending = "";
      const pieces = message.match(/[^।.!?\n]+[।.!?]?|\n+/g) || [message];
      for (const piece of pieces) {
        let rest = String(piece || "").trim();
        while (rest) {
          const room = maxChunkLength - pending.length - (pending ? 1 : 0);
          if (rest.length <= room) { pending += (pending ? " " : "") + rest; rest = ""; }
          else {
            let cut = rest.lastIndexOf(" ", room);
            if (cut < 1) cut = room;
            const part = rest.slice(0, cut).trim();
            pending += (pending ? " " : "") + part;
            chunks.push(pending); pending = ""; rest = rest.slice(cut).trim();
          }
        }
      }
      if (pending) chunks.push(pending);
      setStatus("MYRA সম্পূর্ণ উত্তর Mithi Tiny Charvi কণ্ঠে তৈরি করছে…");
      for (let index = 0; index < chunks.length; index++) {
        const result = await engine.speak(chunks[index], language, window.MyraSettings?.get?.().volume ?? 0.85);
        if (!result?.spoken) {
          setStatus("MYRA-র কণ্ঠে সমস্যা (" + (index + 1) + "/" + chunks.length + "): " + String(result?.reason || "অডিও তৈরি হয়নি"));
          return false;
        }
        if (index < chunks.length - 1) setStatus("MYRA পুরো উত্তর বলছে… (" + (index + 1) + "/" + chunks.length + ")");
      }
      setStatus("MYRA সম্পূর্ণ উত্তর Charvi নারী কণ্ঠে বলেছে");
      return true;
    } catch (error) {
      console.error("MYRA Mithi Tiny voice failed:", error);
      setStatus("Mithi Tiny অনলাইন ভয়েস সমস্যা: " + String(error?.message || "অজানা সমস্যা"));
      return false;
    }
  }

  function buildPrompt(message) {
    let prompt = String(message || "");
    if (window.MyraAgentHub?.getPrompt) prompt += window.MyraAgentHub.getPrompt(message);\n\nMYRA SELF-DEVELOPMENT & MONITOR CAPABILITY:\nYou have a self-diagnostics module window.MyraSelfRepair.diagnose() that returns measured app checks and a safe recovery method window.MyraSelfRepair.repairSafe({automatic:false}). When BOSS asks you to check your own problems, run a system check, or safely repair, use the deterministic self-check/recovery command route; report only measured results, distinguish missing module from unhealthy server, and show the MYRA Monitor Mind & Heart workspace. Never claim source-code repair or GitHub commit unless a verified write result exists. For a proposed code file, prepare its complete content and exact repository/path, then ask BOSS to review and confirm before upload; GitHub writes must use the permission-gated MYRA GitHub uploader and must never expose the token. Offer concrete improvement ideas based on actual failed checks, not invented problems.\n
    prompt += "\\n\\nMYRA MONITOR AWARENESS — IMPORTANT BUILT-IN CAPABILITY:\nYou have your own dedicated in-dashboard workspace called MYRA MONITOR (also called LIVE WORKSPACE). It is a real section of the Minhaj AI dashboard, directly below the main dashboard panels and above the voice/chat panel. It is NOT a separate app, browser window, popup, or the user's physical computer monitor. The large black display area with media/search controls is YOUR screen. BOSS expects you to know it exists and to use it as your visual workspace without being reminded.\n\nWHAT YOUR MONITOR IS FOR:\n1. Show video and music search results, then play a selected supported YouTube video inside the monitor's display area.\n2. Show visual output, previews, and work/task results when the relevant feature supplies them.\n3. Display your responses/task progress in the monitor output area when connected.\n4. Let BOSS switch the monitor display on/off, clear its current content, and request fullscreen.\n5. The monitor's search field/buttons and YouTube link field are controls for this same built-in screen.\n\nHOW TO OPERATE IT:\n- When BOSS asks to turn your monitor/display/screen ON or চালু, use the built-in monitor power control. When asked OFF or বন্ধ, turn that display off. These commands affect only MYRA MONITOR inside Minhaj AI, never the phone/computer hardware, physical display power, or operating system.\n- When BOSS asks to clear/পরিষ্কার the monitor, clear its current content without deleting files or chat history.\n- When BOSS asks for fullscreen, request fullscreen for the monitor only; browser/device permission may be required.\n- When BOSS explicitly asks to search/show/play a named song or video on your monitor, use the built-in monitor search/play controls. Search results appear inside the monitor; BOSS can select a result to play. If a direct supported YouTube URL is supplied, load it into the monitor.\n- If BOSS says \"তোমার মনিটরে\", \"তোমার স্ক্রিনে\", \"MYRA monitor-এ";

    prompt += "\n\nMYRA INTENT ROUTING POLICY: Treat every ordinary Bengali or other-language message as conversation or an AI request. Never open YouTube, Google, a browser, or any search page just because BOSS typed or said Bengali text, a question, a sentence, a song title, or the word গান. YouTube Music is allowed only when BOSS clearly asks to search, find, play, listen to, or start a song/video (for example: 'গান: ...', 'play: ...', 'ইউটিউবে গান চালাও', 'এই গানটা বাজাও'). If BOSS asks to write, compose, create, or provide song lyrics, write the song yourself through the AI response; do not search or play YouTube. If intent is unclear, ask a short clarification instead of taking an external action.\n\nREPLY STYLE: Address the user as BOSS. Answer briefly and directly in Bengali unless BOSS uses another language. Give a complete, useful answer at the depth the question needs; normally 3–6 clear sentences for ordinary questions. Do not omit important steps or explanations. Keep simple questions concise, but fully answer requests for details, lists, instructions, or explanations.\n\nSELF-IMPROVEMENT POLICY: Proactively review MINHAJ AI features, identify bugs, outdated components, and useful upgrades; run available diagnostics and prepare a clear improvement plan. Report important findings briefly to BOSS. Never claim a repair, test, deployment, or update that was not actually completed. Do not edit source files, install dependencies, change settings, or apply upgrades without BOSS's explicit approval. After approval, make only the approved changes, preserve voice and existing features, then run available checks and report the result.";
    if (window.MyraEmotion?.getPrompt) prompt = window.MyraEmotion.getPrompt(prompt);
    if (window.MyraTeacher?.isTeacherRequest?.(message)) {
      prompt = window.MyraTeacher.getPrompt(message);
    }
    const memory = window.MyraMemory?.getPrompt?.();
    if (memory) prompt += "\\n\\n" + memory;
    prompt += "\\n\\nCONTEXTUAL UNDERSTANDING: Before answering, identify the user's intent, referents (যেমন এটা/ওটা/আগেরটা), constraints, and relevant previous turns. Resolve follow-up messages using the recent conversation memory. If the user asks multiple things, answer each. If a key detail is genuinely ambiguous, ask one concise clarification. Do not claim to remember information that is not present in memory.";
    return prompt;
  }

  function emitMyraBrainActivity(module, region, message) { try { window.dispatchEvent(new CustomEvent("myra:brain-activity", { detail: { module, region, message, at: Date.now() } })); window.dispatchEvent(new CustomEvent("myra:task-progress", { detail: { module, region, message, at: Date.now() } })); } catch (_) {} }

  async function answerUser(message, options = {}) {
    const text = String(message || "").trim();
    if (!text) return "";
    if (/(নিজেকে পরীক্ষা|নিজের সমস্যা|সিস্টেম পরীক্ষা|ডায়াগনস্টিক|ডায়াগনস্টিক|সমস্যা খুঁজ|সমস্যা খোঁজ|self.?diagnos|system check)/i.test(text)) {
      addChatMessage(text, "user");
      const report = window.MyraSelfRepair?.diagnose?.();
      const rows = Array.isArray(report) ? report : [];
      const issues = rows.filter(item => !item.ok);
      const summary = "BOSS, MYRA-র self-check: " + rows.filter(item => item.ok).length + "/" + rows.length + "টি পরীক্ষা ঠিক। " +
        (issues.length ? "সমস্যা/মনোযোগ দরকার: " + issues.map(item => item.name + " — " + item.detail).join("; ") : "এই পরীক্ষায় কোনো সমস্যা ধরা পড়েনি।");
      window.MyraMindHeartMonitor?.show?.(text);
      window.MyraMindHeartMonitor?.event?.("Self-diagnostic: " + summary);
      addChatMessage(summary, "assistant");
      if (options.speak !== false) Promise.resolve(speak(summary)).catch(error => console.warn("MYRA diagnostic voice failed:", error));
      return summary;
    }
    if (/(নিরাপদে ঠিক কর|সমস্যা সমাধান কর|safe repair|safe recovery|নিজের সমস্যা ঠিক)/i.test(text)) {
      addChatMessage(text, "user");
      window.MyraMindHeartMonitor?.show?.(text);
      const summary = "BOSS, নিরাপদ recovery শুরু করছি। সোর্স কোড, API key, voice settings বা ব্যক্তিগত ডেটা অনুমতি ছাড়া বদলাব না।";
      addChatMessage(summary, "assistant");
      if (options.speak !== false) Promise.resolve(speak(summary)).catch(() => {});
      try {
        const result = await window.MyraSelfRepair?.repairSafe?.({ automatic: false });
        const detail = result ? (result.actions || []).join("; ") + ". বাকি সমস্যা: " + ((result.unresolved || []).join(", ") || "কোনোটি নেই") : "Self-repair module পাওয়া যায়নি।";
        window.MyraMindHeartMonitor?.event?.("Safe repair result: " + detail);
        addChatMessage("BOSS, নিরাপদ recovery ফলাফল: " + detail, "assistant");
        return detail;
      } catch (error) {
        const detail = "Recovery ব্যর্থ: " + String(error?.message || error);
        window.MyraMindHeartMonitor?.event?.(detail);
        addChatMessage(detail, "assistant");
        return detail;
      }
    }
    if (window.MyraGitHubUploader?.handleCommand?.(text)) {
      const reply = "BOSS, GitHub upload workspace খুলেছি। ফাইল বেছে নাও, গন্তব্য দেখে আপলোড অনুমোদন করো।";
      addChatMessage(text, "user");
      addChatMessage(reply, "assistant");
      if (options.speak !== false) Promise.resolve(speak(reply)).catch(error => console.warn("MYRA GitHub upload voice failed:", error));
      return reply;
    }
    const monitorReply = window.MyraMonitorControl?.handleCommand?.(text);
    if (monitorReply) {
      addChatMessage(text, "user");
      addChatMessage(monitorReply, "assistant");
      if (options.speak !== false) Promise.resolve(speak(monitorReply)).catch(error => console.warn("MYRA monitor voice failed:", error));
      return monitorReply;
    }
    window.MyraMindHeartMonitor?.observeInput?.(text);
    window.MyraMindHeartMonitor?.event?.("BOSS-এর নতুন কথা গ্রহণ করা হয়েছে; প্রসঙ্গ ও উদ্দেশ্য বিশ্লেষণ শুরু।");
    emitMyraBrainActivity("LANGUAGE", "language", "BOSS-এর ইনপুট ও ভাষা বিশ্লেষণ শুরু");
    if (busy) {
      const notice = "BOSS, আগের প্রশ্নের উত্তর তৈরি হচ্ছে। একটু পর আবার পাঠাও।";
      addChatMessage(notice, "assistant");
      if (options.speak !== false) {
        Promise.resolve(speak(notice)).catch(error => console.warn("MYRA busy notice voice failed:", error));
      }
      return notice;
    }
    const explicitLanguage = detectLanguageCommand(text);
    const messageLanguage = explicitLanguage || detectMessageLanguage(text);
    if (!explicitLanguage) activeLanguage = messageLanguage;
    // Handle YouTube Music searches locally so BOSS does not need an AI-server round trip.
    if (window.MinhajYouTubeMusic?.isPlaybackRequest?.(text)) {
      const query = window.MinhajYouTubeMusic.extractQuery(text);
      if (!query) {
        const prompt = "কোন গানটি খুঁজব? গানের নাম বলো।";
        addChatMessage(text, "user");
        addChatMessage(prompt, "assistant");
        if (options.speak !== false) await speak(prompt);
        return prompt;
      }
      try {
        const opened = await window.MinhajYouTubeMusic.play(query, { explicitIntent: true });
        const response = opened?.ok
          ? (opened.manualPlayback
            ? "BOSS, YouTube-এ “" + query + "” খুঁজে খুলেছি। ফলাফলে যে গানটি শুনতে চাও সেটি চালু করো।"
            : opened.autoOpened
              ? "BOSS, “" + (opened.title || query) + "” গানটি YouTube অ্যাপে খুলতে পাঠিয়েছি।"
              : "BOSS, YouTube-এ “" + query + "” গানটি প্লেয়ারে চালু করার চেষ্টা করেছি। কিছু ভিডিওতে YouTube-এর embed সীমাবদ্ধতা থাকতে পারে।")
          : "BOSS, গানটি খুঁজতে পারিনি। আবার গানের নাম বলো।";
        addChatMessage(text, "user");
        addChatMessage(response, "assistant");
        window.MyraMemory?.record?.("YOUTUBE MUSIC", "BOSS", query, "music-search");
        if (options.speak !== false) await speak(response);
        return response;
      } catch (error) {
        const response = "YouTube Music খুলতে সমস্যা হয়েছে: " + (error?.message || "অজানা সমস্যা");
        addChatMessage(text, "user");
        addChatMessage(response, "assistant");
        if (options.speak !== false) await speak(response);
        return response;
      }
    }
    // Specialist agents are optional fast paths. If one is unavailable or throws,
    // continue to the normal AI chat instead of silently dropping BOSS's message.
    if (window.MyraAgentHub?.execute) {
      try {
        const agentTask = await window.MyraAgentHub.execute(text);
        if (agentTask?.handled) {
          const agentReply = String(agentTask.message || "BOSS, কাজটি এখনই সম্পন্ন করা যাচ্ছে না।");
          addChatMessage(text, "user");
          addChatMessage(agentReply, "assistant");
          if (options.speak !== false) await speak(agentReply);
          return agentReply;
        }
      } catch (error) { console.warn("MYRA specialist routing failed; continuing to AI chat:", error); }
    }
    if (window.MyraUniversalAppAgent?.execute) {
      try {
        const appTask = await window.MyraUniversalAppAgent.execute(text);
        if (appTask?.handled) {
          if (appTask.message) {
            addChatMessage(text, "user");
            addChatMessage(appTask.message, "assistant");
            if (options.speak !== false) await speak(appTask.message);
            return appTask.message;
          }
          return "";
        }
        if (appTask?.message) {
          addChatMessage(text, "user");
          addChatMessage(appTask.message, "assistant");
          if (options.speak !== false) await speak(appTask.message);
          return appTask.message;
        }
      } catch (error) { console.warn("MYRA app routing failed; continuing to AI chat:", error); }
    }
    if (window.MyraBrowserAgent?.execute) {
      try {
        const browserTaskHandled = await window.MyraBrowserAgent.execute(text);
        if (browserTaskHandled) {
          addChatMessage(text, "user");
          addChatMessage(browserTaskHandled, "assistant");
          if (options.speak !== false) await speak(browserTaskHandled);
          return browserTaskHandled;
        }
      } catch (error) { console.warn("MYRA browser routing failed; continuing to AI chat:", error); }
    }
    if (window.MyraCommander?.execute) {
      try {
        const deviceCommandHandled = await window.MyraCommander.execute(text);
        if (deviceCommandHandled) return "";
      } catch (error) { console.warn("MYRA device command routing failed; continuing to AI chat:", error); }
    }

    addChatMessage(text, "user");
    emitMyraBrainActivity("MEMORY", "memory", "প্রাসঙ্গিক কথোপকথন ও স্মৃতি প্রস্তুত করা হচ্ছে");
    window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "BOSS", text, "user-message");
    window.MyraMindHeartMonitor?.event?.("স্মৃতি থেকে প্রাসঙ্গিক তথ্য খোঁজা হচ্ছে।");
    if (input) input.value = "";
    if (emotionEl && window.MyraEmotion) {
      const detectedEmotion = window.MyraEmotion.detectEmotion(text);
      emotionEl.textContent = detectedEmotion;
    }
    setStatus("শুনছি, BOSS…");
    window.MyraMindHeartMonitor?.event?.("প্রশ্নের অর্থ, আগের প্রসঙ্গ ও সম্ভাব্য উদ্দেশ্য বিশ্লেষণ হচ্ছে।");
    emitMyraBrainActivity("REASONING", "reason", "প্রশ্ন বিশ্লেষণ ও উত্তর তৈরির যুক্তি-প্রক্রিয়া শুরু");
    window.MyraMindHeartMonitor?.event?.("উত্তরের তথ্য ও ধাপ সাজানো হচ্ছে।");
    emitMyraBrainActivity("PLANNING", "plan", "উত্তরের ধাপ ও প্রয়োজনীয় তথ্য সাজানো হচ্ছে");
    window.MinhajUISounds?.startProcessing?.();
    busy = true;
    try {
      let answer;
      const languageInstruction = "\\n\\nLANGUAGE MODE: Match BOSS's language. For Bengali, use clear, standard Bangladesh Bengali, natural sentence lengths, common words, correct spelling, and natural punctuation. Avoid bookish wording and unnecessary English mixing. Speak clearly at a steady pace. For English, use simple English.";
      const voiceInstruction = "\\n\\nMYRA CONVERSATION RULES: তুমি MYRA, BOSS-এর AI assistant। BOSS-এর কথা মনোযোগ দিয়ে শুনবে, অর্থ ও প্রসঙ্গ বুঝে উত্তর দেবে। অস্পষ্ট হলে সংক্ষেপে জিজ্ঞেস করবে। BOSS কথা শেষ না করা পর্যন্ত উত্তর শুরু করবে না। MYRA নিজের অডিও চলার সময় মাইক্রোফোন চালু করবে না। কথার আবেগ বুঝে উত্তরের ভাষা ও স্বরভঙ্গি স্বাভাবিকভাবে বদলাবে—খুশিতে উজ্জ্বল, দুঃখে কোমল, উদ্বেগে আশ্বস্তকারী, রাগ বা অভিমানে সংযত ও দৃঢ়; অতিরঞ্জন করবে না। ছোট বাক্য, পরিষ্কার উচ্চারণের উপযোগী সহজ বাংলাদেশি বাংলা, সঠিক শব্দ ও স্বাভাবিক বিরাম ব্যবহার করবে। প্রশ্নের প্রয়োজন অনুযায়ী সম্পূর্ণ উত্তর দেবে; গুরুত্বপূর্ণ তথ্য, ধাপ বা ব্যাখ্যা বাদ দেবে না। সাধারণ প্রশ্নে ৩–৬টি পরিষ্কার বাক্য ব্যবহার করবে, আর BOSS বিস্তারিত চাইলে যথেষ্ট বিস্তারিত বলবে। সবসময় BOSS বলে সম্বোধন করবে। অপ্রয়োজনীয় ব্যাখ্যা, পুনরাবৃত্তি, ইমোজি, মার্কডাউন বা আক্ষরিক newline চিহ্ন উচ্চারণ করবে না। কাজ সফল না হলে সফল হয়েছে বলবে না।";
      let speechPromise = null;
      if (window.MinhajAIChat?.ask) {
        // Two questions separated by a newline or question mark are submitted concurrently.
        const separateQuestions = text.replace(/([?؟？])\\s+/g, "$1\\n").split(/\\r?\\n/).map(item => item.trim()).filter(Boolean);
        const isActionOrLongTask = /(খুলে দাও|চালু কর|বন্ধ কর|পাঠাও|ডিলিট|মুছে|কিনে|অর্ডার|কল কর|ফোন কর|গান চালাও|play|open|close|send|delete|buy|book|reserve|কোড|প্রোগ্রাম|তৈরি কর|ডিজাইন|বিল্ড|ডিপ্লয়|deploy|code|build|write|compose)/i.test(text);
        const isCoding = !!(window.MinhajAICoding?.isCodingRequest?.(text));
        // Ordinary short questions get a fast one-sentence voice answer in parallel
        // with the complete answer. The full answer is spoken after the first line.
        if (separateQuestions.length === 1 && options.speak !== false && !isActionOrLongTask && !isCoding && text.length <= 220) {
          // One provider request per ordinary question avoids duplicate calls and rate-limit exhaustion.
          const basePrompt = buildPrompt(text) + languageInstruction + voiceInstruction;
          const fastPrompt = basePrompt + "\\n\\nFAST COMPLETE ANSWER: প্রথম বাক্যে সরাসরি সম্পূর্ণ উত্তর দাও। সাধারণ প্রশ্নে ১–৩টি ছোট, অর্থবোধক বাক্য ব্যবহার করো। কোনো ভূমিকা নয়; গুরুত্বপূর্ণ তথ্য বাদ দেবে না।";
          const result = await window.MinhajAIChat.ask(fastPrompt, { ...options, fast: true });
          answer = String(result.reply || "").trim();
        } else if (separateQuestions.length === 2 && window.MinhajAIChat.askMany) {
          const prompts = separateQuestions.map(question => buildPrompt(question) + languageInstruction + voiceInstruction);
          const replies = await window.MinhajAIChat.askMany(prompts, options);
          answer = replies.map((reply, index) => (index === 0 ? "প্রথম প্রশ্নের উত্তর: " : "দ্বিতীয় প্রশ্নের উত্তর: ") + reply).join("\\n\\n");
        } else {
          const result = await window.MinhajAIChat.ask(buildPrompt(text) + languageInstruction + voiceInstruction, options);
          answer = result.reply;
        }
      } else {
        answer = "AI Chat Bridge লোড হয়নি। coding-assistant.js ও ai-chat-bridge.js আগে যুক্ত করো।";
      }
      // Start Mithi Tiny synthesis immediately when the AI reply arrives.
      // Do not wait for chat rendering, memory writes, or other UI bookkeeping.
      if (options.speak !== false && answer) {
        emitMyraBrainActivity("SPEECH", "speech", "MYRA উত্তর পাওয়ার সঙ্গে সঙ্গেই নারী কণ্ঠে অডিও তৈরি শুরু করছে");
        voiceOutputBusy = true;
        speechPromise = Promise.resolve(speak(answer)).catch(error => {
          console.warn("MYRA background voice failed:", error);
          return false;
        }).finally(() => {
          voiceOutputBusy = false;
          if (listeningEnabled) scheduleRecognitionRestart();
        });
      }
      emitMyraBrainActivity("EMOTION", "emotion", "প্রসঙ্গ ও আবেগের উপযোগী উত্তর প্রস্তুত");
      addChatMessage(answer, "assistant");
      if (/^(?:the task is complete,?\s*BOSS\.?|কাজ (?:সম্পন্ন|শেষ) হয়েছে,?\s*BOSS)/i.test(String(answer || "").trim())) {
        notifyTaskCompleted("BOSS, তোমার দেওয়া কাজটি সম্পন্ন হয়েছে।");
      }
      window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "MYRA / MINHAJ AI", answer, "assistant-reply");
      window.MyraMindHeartMonitor?.event?.("উত্তর তৈরি সম্পন্ন; BOSS-কে উত্তর দেওয়া হচ্ছে।");
      emitMyraBrainActivity("MEMORY", "memory", "উত্তর ও কথোপকথনের প্রসঙ্গ মেমোরিতে সংরক্ষণ");
      if (options.speak === false || !answer) {
        setStatus("প্রস্তুত");
      }
      return answer;
    } catch (error) {
      const message = "দুঃখিত, AI সার্ভারে সংযোগ করা যাচ্ছে না। " + (error?.message || "");
      addChatMessage(message, "assistant");
      window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "সিস্টেম", message, "error");
      setStatus("সংযোগ সমস্যা");
      // Keep the voice conversation responsive even when the remote AI server is unavailable.
      // The device voice can read the connection notice; it cannot replace the remote AI reply.
      if (options.speak !== false) {
        try { await speak(message); } catch (voiceError) { console.warn("Fallback voice unavailable:", voiceError); }
      }
      return message;
    } finally {
      busy = false;
      window.MinhajUISounds?.stopProcessing?.();
      if (listeningEnabled) scheduleRecognitionRestart();
    }
  }

  function scheduleRecognitionRestart() {
    if (!listeningEnabled || restartTimer) return;
    restartTimer = setTimeout(() => {
      restartTimer = null;
      if (!listeningEnabled) return;
      if (busy || voiceOutputBusy) { scheduleRecognitionRestart(); return; }
      startRecognitionSession();
    }, 900);
  }

  async function startRecognitionSession() {
    if (!listeningEnabled) return false;
    const nativeCommander = window.Capacitor?.Plugins?.MyraCommander;
    if (nativeCommander?.recognizeOnce) {
      if (nativeRecognitionPending) return true;
      nativeRecognitionPending = true;
      setStatus("BOSS, শুনছি…");
      (async () => {
        try {
          const result = await nativeCommander.recognizeOnce();
          if (listeningEnabled && result?.text) await answerUser(result.text);
        } catch (error) {
          if (listeningEnabled) {
            listeningEnabled = false;
            setStatus("Voice error: " + (error?.message || "মাইক্রোফোন পরীক্ষা করুন"));
            window.dispatchEvent(new Event("minhaj-voice-listening-error"));
          }
        } finally {
          nativeRecognitionPending = false;
          if (listeningEnabled) scheduleRecognitionRestart();
        }
      })();
      return true;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus("Voice Recognition-এর জন্য Chrome ব্যবহার করো");
      return false;
    }
    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = activeLanguage === "en" ? "en-US" : "bn-BD";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onstart = () => setStatus("BOSS, শুনছি…");
      recognition.onresult = event => {
        const spoken = event.results?.[0]?.[0]?.transcript || "";
        if (input) input.value = spoken;
        if (spoken) answerUser(spoken);
      };
      recognition.onerror = event => {
        setStatus("Voice error: " + event.error);
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          listeningEnabled = false;
          window.dispatchEvent(new Event("minhaj-voice-listening-error"));
        }
      };
      recognition.onend = () => {
        if (listeningEnabled) scheduleRecognitionRestart();
        else if (!busy) setStatus("প্রস্তুত");
      };
    }
    try { recognition.lang = activeLanguage === "en" ? "en-US" : "bn-BD"; recognition.start(); return true; }
    catch (error) {
      if (listeningEnabled) scheduleRecognitionRestart();
      setStatus("মাইক্রোফোন চালু করা যায়নি");
      return false;
    }
  }

  async function startListening() {
    listeningEnabled = true;
    if (window.MyraSettings?.get?.().microphone === false) { setStatus("মাইক্রোফোন সেটিংস থেকে বন্ধ আছে"); return false; }
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    const started = await startRecognitionSession();
    if (!started) listeningEnabled = false;
    return started;
  }

  // Hands-free conversation: listen, answer aloud, then automatically listen again.
  function startConversation() {
    return startListening();
  }

  function stopListening() {
    listeningEnabled = false;
    if (restartTimer) { clearTimeout(restartTimer); restartTimer = null; }
    if (recognition) { try { recognition.stop(); } catch (_) {} }
    // Stop speech only when BOSS explicitly turns voice mode off.
    try { window.MyraMithiTiny?.stop?.(); } catch (_) {}
    try { window.Capacitor?.Plugins?.MyraCommander?.stopRecognition?.(); } catch (_) {}
    window.MyraAudioPlayer?.stop?.();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    voiceAnimation?.classList.remove("active");
  }

  function sendMessage(message) {
    const text = typeof message === "string" ? message.trim() : String(input?.value || "").trim();
    if (!text) return Promise.resolve("");
    if (input) input.value = text;
    return answerUser(text).catch(error => {
      console.error("MYRA command failed:", error);
      const reply = "BOSS, কমান্ডটি প্রক্রিয়া করতে সমস্যা হয়েছে: " + String(error?.message || "অজানা সমস্যা");
      addChatMessage(reply, "assistant");
      setStatus("কমান্ডে সমস্যা");
      return reply;
    });
  }

  // Chat attachments: images, audio files and recorded voice notes.
  const imagePicker = $("chatImageInput");
  const audioPicker = $("chatAudioInput");
  const attachStatus = $("chatAttachmentStatus");
  const attachPreview = $("chatAttachmentPreview");
  let selectedAttachment = null;
  let voiceRecorder = null;
  let voiceChunks = [];
  const showAttachment = (file, kind) => {
    selectedAttachment = { file, kind };
    if (attachPreview) {
      attachPreview.replaceChildren();
      const label = document.createElement("p");
      label.textContent = (kind === "image" ? "ছবি: " : "অডিও: ") + file.name;
      attachPreview.append(label);
      const url = URL.createObjectURL(file);
      const media = kind === "image" ? document.createElement("img") : document.createElement("audio");
      media.src = url;
      if (kind === "image") { media.alt = file.name; media.style.cssText = "max-width:180px;max-height:150px;border-radius:12px"; }
      else { media.controls = true; media.style.width = "100%"; }
      attachPreview.append(media);
    }
    if (attachStatus) attachStatus.textContent = "ফাইল প্রস্তুত—পাঠাতে নিচের বাটন চাপো।";
  };
  $("attachImageButton")?.addEventListener("click", () => imagePicker?.click());
  $("attachAudioButton")?.addEventListener("click", () => audioPicker?.click());
  async function generateDashboardFromImage(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      if (attachStatus) attachStatus.textContent = "JPG, PNG বা WebP ছবি নির্বাচন করো।";
      return;
    }
    const endpoint = String(window.MINHAJ_AI_CHAT_ENDPOINT || "").trim();
    if (!endpoint) {
      if (attachStatus) attachStatus.textContent = "Dashboard AI server এখনো সংযুক্ত নেই।";
      return;
    }
    if (attachStatus) attachStatus.textContent = "ছবির ডিজাইন বিশ্লেষণ করে ড্যাশবোর্ড তৈরি হচ্ছে…";
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("ছবি পড়া যায়নি"));
        reader.readAsDataURL(file);
      });
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => reject(new Error("ছবিটি খোলা যায়নি"));
        img.src = dataUrl;
      });
      const api = new URL(endpoint, window.location.href);
      api.pathname = api.pathname.replace(/\/api\/chat\/?$/, "/api/dashboard-from-image");
      if (!api.pathname.endsWith("/api/dashboard-from-image")) api.pathname = api.pathname.replace(/\/$/, "") + "/api/dashboard-from-image";
      api.search = "";
      const response = await fetch(api.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, instruction: "Create a mobile-first MYRA dashboard matching this screenshot. Keep existing app and voice settings unchanged." })
      });
      const result = await response.json();
      if (!response.ok || !result.ok || !result.html) throw new Error(result.error || "ড্যাশবোর্ড তৈরি করা যায়নি");
      let html = String(result.html);
      html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
        .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi, "")
        .replace(/<object\b[^>]*>[\s\S]*?<\/object\s*>/gi, "")
        .replace(/<embed\b[^>]*>/gi, "");
      const preview = document.createElement("section");
      preview.className = "myra-dashboard-image-preview";
      preview.style.cssText = "margin:16px auto;padding:12px;max-width:760px;background:#101827;color:#fff;border:1px solid #345;border-radius:16px;position:relative;z-index:5";
      const heading = document.createElement("div");
      heading.textContent = "MYRA dashboard preview";
      heading.style.cssText = "font-weight:700;margin-bottom:10px";
      const frame = document.createElement("iframe");
      frame.title = "Generated MYRA dashboard preview";
      frame.setAttribute("sandbox", "");
      frame.referrerPolicy = "no-referrer";
      frame.style.cssText = "display:block;width:100%;height:620px;border:0;border-radius:10px;background:#fff";
      frame.srcdoc = html;
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = "প্রিভিউ বন্ধ";
      close.style.cssText = "margin-top:10px;padding:9px 14px;border-radius:9px";
      close.addEventListener("click", () => preview.remove());
      preview.append(heading, frame, close);
      (replyEl?.parentElement || document.body).append(preview);
      if (attachStatus) attachStatus.textContent = "ড্যাশবোর্ড তৈরি হয়েছে। এটি শুধু preview; বর্তমান dashboard বদলায়নি।";
      window.MyraMemory?.record?.("MYRA DASHBOARD DESIGN", "BOSS", "স্ক্রিনশট থেকে নতুন dashboard preview তৈরি হয়েছে।", "dashboard-preview");
    } catch (error) {
      if (attachStatus) attachStatus.textContent = String(error?.message || "ছবি থেকে ড্যাশবোর্ড তৈরি হয়নি।");
    }
  }
  const dashboardImageButton = document.createElement("button");
  dashboardImageButton.type = "button";
  dashboardImageButton.textContent = "📷 ড্যাশবোর্ডের ছবি";
  dashboardImageButton.className = "secondary-btn";
  dashboardImageButton.style.cssText = "margin:6px;padding:9px 12px;border-radius:10px";
  dashboardImageButton.addEventListener("click", () => imagePicker?.click());
  input?.parentElement?.append(dashboardImageButton);
  imagePicker?.addEventListener("change", () => { const f=imagePicker.files?.[0]; if(f) { showAttachment(f,"image"); generateDashboardFromImage(f); } });

  audioPicker?.addEventListener("change", () => { const f=audioPicker.files?.[0]; if(f) showAttachment(f,"audio"); });
  const recordButton = $("recordVoiceButton");
  recordButton?.addEventListener("click", async () => {
    if (voiceRecorder?.state === "recording") { voiceRecorder.stop(); recordButton.textContent = "🎤 ভয়েস মেসেজ"; return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      if (attachStatus) attachStatus.textContent = "এই কম্পিউটারে Voice Recording সমর্থিত নয়।";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      voiceChunks = [];
      voiceRecorder = new MediaRecorder(stream);
      voiceRecorder.ondataavailable = e => { if(e.data.size) voiceChunks.push(e.data); };
      voiceRecorder.onstop = () => {
        const blob = new Blob(voiceChunks, {type: voiceRecorder.mimeType || "audio/webm"});
        const file = new File([blob], "voice-message.webm", {type: blob.type});
        showAttachment(file,"audio");
        stream.getTracks().forEach(track => track.stop());
        recordButton.textContent = "🎤 ভয়েস মেসেজ";
      };
      voiceRecorder.start();
      recordButton.textContent = "⏹ রেকর্ড বন্ধ";
      if (attachStatus) attachStatus.textContent = "তোমার ভয়েস রেকর্ড হচ্ছে…";
    } catch (error) { if (attachStatus) attachStatus.textContent = "মাইক্রোফোন অনুমতি পাওয়া যায়নি।"; }
  });
  const sendAttachment = () => {
    if (!selectedAttachment) return;
    const {file,kind}=selectedAttachment;
    addChatMessage((kind==="image"?"🖼 ছবি পাঠানো হয়েছে: ":"🎵 অডিও/ভয়েস পাঠানো হয়েছে: ")+file.name,"user");
    if (attachStatus) attachStatus.textContent = "চ্যাটে যোগ হয়েছে। AI-কে ফাইল বুঝতে দেওয়ার জন্য Backend media support প্রয়োজন।";
    selectedAttachment=null;
    if (attachPreview) attachPreview.replaceChildren();
    if (imagePicker) imagePicker.value="";
    if (audioPicker) audioPicker.value="";
  };
  const attachSend = document.createElement("button");
  attachSend.type="button"; attachSend.className="primary-btn"; attachSend.textContent="ফাইল পাঠাও";
  attachSend.addEventListener("click",sendAttachment);
  attachPreview?.after(attachSend);

  if (avatar) avatar.addEventListener("click", startListening);
  if (input) input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  window.MinhajAIMain = { answerUser, sendMessage, speak, startListening, startConversation, stopListening, buildPrompt };
  window.MinhajAIVoice = { speak, answerUser, startListening, startConversation, stopListening };
  async function getWelcomeWeather() {
    // Default to Sylhet; use device coordinates only if location permission is already granted.
    let latitude = 24.8949, longitude = 91.8687, place = "সিলেট";
    try {
      if (navigator.permissions?.query) {
        const permission = await navigator.permissions.query({ name: "geolocation" });
        if (permission.state === "granted" && navigator.geolocation) {
          const position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 600000, timeout: 5000 }));
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
          place = "আপনার এলাকার";
        }
      }
    } catch (_) { /* Keep the Sylhet fallback; do not prompt for location on startup. */ }
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + latitude +
      "&longitude=" + longitude + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto";
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error("Weather service unavailable");
    const data = await response.json();
    const current = data.current || {};
    const high = data.daily?.temperature_2m_max?.[0];
    const low = data.daily?.temperature_2m_min?.[0];
    const code = Number(current.weather_code);
    const condition = code === 0 ? "আকাশ পরিষ্কার" :
      [1, 2, 3].includes(code) ? "আংশিক মেঘলা" :
      [45, 48].includes(code) ? "কুয়াশা" :
      [51, 53, 55, 56, 57].includes(code) ? "গুঁড়ি গুঁড়ি বৃষ্টি" :
      [61, 63, 65, 66, 67, 80, 81, 82].includes(code) ? "বৃষ্টি" :
      [71, 73, 75, 77, 85, 86].includes(code) ? "তুষারপাত" :
      [95, 96, 99].includes(code) ? "বজ্রসহ বৃষ্টি" : "আবহাওয়ার তথ্য পাওয়া গেছে";
    return place + " এখন " + Math.round(current.temperature_2m) + " ডিগ্রি সেলসিয়াস, " + condition +
      (Number.isFinite(high) && Number.isFinite(low) ? "। আজ সর্বোচ্চ " + Math.round(high) + " এবং সর্বনিম্ন " + Math.round(low) + " ডিগ্রি থাকবে" : "") +
      (Number.isFinite(current.apparent_temperature) ? "। অনুভূত হচ্ছে " + Math.round(current.apparent_temperature) + " ডিগ্রি" : "") + "।";
  }

  async function announceWelcome() {
    if (sessionStorage.getItem("minhaj-welcome-announced") === "yes") return;
    sessionStorage.setItem("minhaj-welcome-announced", "yes");
    const greeting = "Welcome to your world, BOSS.";
    let weather = "";
    try { weather = await getWelcomeWeather(); }
    catch (_) { weather = "BOSS, এই মুহূর্তে আবহাওয়ার তথ্য পাওয়া যাচ্ছে না।"; }
    const announcement = greeting + " " + weather;
    if (replyEl) replyEl.textContent = announcement;
    setStatus("BOSS-এর জন্য স্বাগতম ও আবহাওয়ার আপডেট প্রস্তুত");
    // Attempt spoken greeting; some mobile browsers require the first screen tap before audio.
    await speak(announcement);
  }

  window.addEventListener("load", () => {
    setStatus("MINHAJ AI প্রস্তুত");
    setTimeout(() => { announceWelcome().catch(error => console.warn("Welcome announcement failed", error)); }, 900);
  });

  // Dreama companion is not part of this build; do not request a missing script or create a 404.

  console.info("MINHAJ AI main controller ready.");
})();