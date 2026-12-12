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
  // MYRA ElevenLabs audio must be unlocked synchronously during the user's
  // first real interaction. Otherwise Android browsers may block playback
  // after the TTS network request finishes.
  const unlockMyraAudio = () => {
    try { window.MinhajElevenLabs?.unlock?.(); }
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
  let activeLanguage = "bn";
  // Start in Bengali by default; an explicit English voice command can switch it for this session.
  localStorage.setItem("minhaj-ai-language", "bn");
  let nextVoiceCharacter = null;
  let elevenLabsCooldownUntil = 0;

  function selectedVoiceCharacter() {
    // MYRA is female-voice-only. Never select or request the male MINHAJ voice here.
    return "myra";
  }

  function detectLanguageCommand(text) {
    const value = String(text || "").toLowerCase();
    if (/(english|ইংরেজি|ইংলিশ).{0,24}(কথা বল|বলবে|বলো|চালু)|((speak|talk|reply).{0,18}english)/i.test(value)) { activeLanguage = "en"; localStorage.setItem("minhaj-ai-language", "en"); return "en"; }
    if (/(বাংলা|bangla|bengali).{0,24}(কথা বল|বলবে|বলো|চালু)|((speak|talk|reply).{0,18}(bangla|bengali))/i.test(value)) { activeLanguage = "bn"; localStorage.setItem("minhaj-ai-language", "bn"); return "bn"; }
    return null;
  }

  function detectVoiceCommand(text) {
    const value = String(text || "").toLowerCase();
    if (/(মায়রা|মাইরা|myra).{0,25}(কথা বল|বলো|বল|speak|talk)|((myra).{0,20}(speak|talk))/i.test(value)) { nextVoiceCharacter = "myra"; return "myra"; }
    return null;
  }

  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
    window.dispatchEvent(new CustomEvent("minhaj-assistant-status", { detail: { message: String(message || "") } }));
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
    if (role === "assistant") {
      const liveReply = document.getElementById("reply-stream");
      if (liveReply) liveReply.textContent = String(message);
    }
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

  function getDeviceVoice(character, availableVoices, language = activeLanguage) {
    if (!("speechSynthesis" in window)) return null;
    const voices = availableVoices || window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const wantedLanguage = language === "en" ? "en" : "bn";
    const savedURI = localStorage.getItem(character === "minhaj" ? "minhaj-backup-voice-uri" : "myra-backup-voice-uri") || "";
    const maleHints = /\b(male|man|david|daniel|alex|james|george|mark|tom|aaron|guy|lee)\b/i;
    // SpeechSynthesis has no standard gender property, so identify known
    // feminine voice names used by Android, Windows and browser voice engines.
    const femaleHints = /\b(female|woman|zira|samantha|victoria|karen|susan|hazel|aria|jenny|tanishaa|aditi|riya|nabanita|raveena|veena|heera|kalpana|lekha|pallavi|sangeeta|swara|siri)\b/i;
    const isMale = v => maleHints.test((v.name || "") + " " + (v.voiceURI || ""));
    const isFemale = v => femaleHints.test((v.name || "") + " " + (v.voiceURI || ""));
    const matchesLanguage = v => (v.lang || "").toLowerCase().startsWith(wantedLanguage);
    const matching = voices.filter(matchesLanguage);
    const feminineCandidates = matching.filter(v => isFemale(v) && !isMale(v));
    if (character === "minhaj") {
      const saved = voices.find(v => v.voiceURI === savedURI && matchesLanguage(v));
      if (saved) return saved;
      const candidates = matching.length ? matching : voices;
      return candidates.find(isMale) || candidates.find(v => !isFemale(v)) || candidates[0] || null;
    }
    // MYRA is female-voice-only: reject saved or unidentified/male voices.
    if (!matching.length) return null;
    // Prefer a browser-provided network voice (localService === false) when
    // available. Keep saved/local feminine voices as free fallbacks. The Web
    // Speech API does not guarantee that a Bengali network voice exists.
    const savedFemale = feminineCandidates.find(v => v.voiceURI === savedURI);
    const networkFemales = feminineCandidates.filter(v => v.localService === false);
    const localFemales = feminineCandidates.filter(v => v.localService !== false);
    // Many Android Bengali voices have no gender label in their voice name.
    // Use an unclassified Bengali voice rather than returning silence; raise
    // pitch for MYRA, while still excluding voices explicitly identified male.
    const unclassifiedBengali = matching.filter(v => !isFemale(v) && !isMale(v));
    const networkUnclassified = unclassifiedBengali.filter(v => v.localService === false);
    const localUnclassified = unclassifiedBengali.filter(v => v.localService !== false);
    return networkFemales.find(v => v.voiceURI === savedURI)
      || networkFemales[0]
      || savedFemale
      || localFemales[0]
      || feminineCandidates[0]
      || networkUnclassified[0]
      || localUnclassified[0]
      || null;
  }

  async function speakWithBrowser(text, characterOverride) {
    if (!("speechSynthesis" in window)) {
      setStatus("এই ডিভাইসে Voice Output নেই");
      return false;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const character = characterOverride || nextVoiceCharacter || selectedVoiceCharacter();
    nextVoiceCharacter = null;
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
    utterance.pitch = character === "minhaj" ? 0.88 : 1.12;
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
        setStatus(character === "minhaj" ? "MINHAJ backup device voice চালু" : (voice?.localService === false ? "MYRA ফ্রি অনলাইন বাংলা নারী কণ্ঠে কথা বলছে" : "MYRA ফ্রি ডিভাইস বাংলা নারী কণ্ঠে কথা বলছে"));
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
      window.MinhajElevenLabs?.stop?.();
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
      const player = window.MinhajElevenLabs;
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
      window.MinhajElevenLabs?.stop?.();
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
      window.MinhajElevenLabs?.stop?.();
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

  let elevenLabsLoadPromise = null;
  // Persist provider lockouts so a page refresh cannot repeatedly burn exhausted free quotas.
  const MYRA_GEMINI_QUOTA_KEY = "myra-gemini-tts-unavailable-until";
  const MYRA_ELEVENLABS_LOCK_KEY = "myra-elevenlabs-tts-unavailable-until";
  const readFutureLock = key => {
    try { const until = Number(localStorage.getItem(key) || 0); if (until > Date.now()) return until; localStorage.removeItem(key); } catch (_) {}
    return 0;
  };
  let geminiTtsQuotaExceeded = !!readFutureLock(MYRA_GEMINI_QUOTA_KEY);
  let myraElevenLabsUnavailableUntil = readFutureLock(MYRA_ELEVENLABS_LOCK_KEY);
  async function ensureElevenLabsModule() {
    if (window.MinhajElevenLabs && typeof window.MinhajElevenLabs.speak === "function") return true;
    if (!elevenLabsLoadPromise) {
      elevenLabsLoadPromise = new Promise((resolve) => {
        const existing = document.querySelector('script[data-myra-elevenlabs-loader="1"]');
        const script = existing || document.createElement("script");
        const finish = () => resolve(!!(window.MinhajElevenLabs && typeof window.MinhajElevenLabs.speak === "function"));
        script.addEventListener("load", finish, { once: true });
        script.addEventListener("error", () => {
          console.error("MYRA: unable to load elevenlabs-voice.js", script.src);
          resolve(false);
        }, { once: true });
        if (!existing) {
          script.src = new URL("./elevenlabs-voice.js?v=20261210-voice-playback-fix", document.baseURI).href;
          script.async = true;
          script.dataset.myraElevenlabsLoader = "1";
          document.head.appendChild(script);
        } else if (window.MinhajElevenLabs) {
          finish();
        }
      }).finally(() => { elevenLabsLoadPromise = null; });
    }
    return elevenLabsLoadPromise;
  }

  async function speak(text) {
    const message = String(text || "").trim();
    if (!message) return false;
    if (window.MyraSettings?.get?.().autoSpeak === false) {
      setStatus("MYRA-র স্বয়ংক্রিয় কথা বলা সেটিংস থেকে বন্ধ আছে");
      return true;
    }

    // Prefer the new MYRA Bengali female BF model when its own service is healthy.
    // Until it is ready, preserve the previously working MYRA voice path unchanged.
    if (window.MyraVoiceEngine?.getStatus && window.MyraVoiceEngine?.speak) {
      try {
        const engineStatus = await window.MyraVoiceEngine.getStatus();
        if (engineStatus.ready) {
          window.MinhajElevenLabs?.stop?.();
          window.speechSynthesis?.cancel?.();
          setStatus("MYRA-র নিজস্ব বাংলা নারী ভয়েস ইঞ্জিন চালু হচ্ছে…");
          const engineResult = await window.MyraVoiceEngine.speak(
            message,
            window.MyraSettings?.get?.().volume ?? 0.85
          );
          if (engineResult?.spoken) {
            setStatus("MYRA-র নিজস্ব বাংলা নারী BF কণ্ঠে কথা বলা সম্পন্ন");
            return true;
          }
          console.warn("MYRA BF voice engine did not speak:", engineResult?.reason);
          setStatus("MYRA নতুন ভয়েসে সমস্যা; আগের কণ্ঠ চালু রাখছি…");
        }
      } catch (error) {
        console.warn("MYRA BF voice engine unavailable; keeping existing voice:", error);
      }
    }

    // Prefer MYRA's own model packaged inside this app when the bundled runtime is ready.
    // If it is not ready, leave the previous voice path untouched.
    if (window.MyraBundledVoice?.getStatus) {
      const bundledStatus = await window.MyraBundledVoice.getStatus();
      if (bundledStatus.ready) {
        try {
          setStatus("MYRA-র নিজস্ব অ্যাপ-ভিত্তিক বাংলা নারী কণ্ঠে কথা বলছে…");
          const bundledSpoken = await window.MyraBundledVoice.speak(
            message,
            window.MyraSettings?.get?.().volume ?? 0.85
          );
          if (bundledSpoken) {
            setStatus("MYRA-র নিজস্ব অ্যাপ-ভিত্তিক কণ্ঠে কথা বলা সম্পন্ন");
            return true;
          }
        } catch (error) {
          console.error("MYRA bundled voice failed:", error);
          setStatus("MYRA-র নিজস্ব ভয়েস ইঞ্জিনে সমস্যা: " + (error?.message || "অজানা সমস্যা"));
        }
      }
    }

    // On the Android app, Sherpa-ONNX is MYRA's required primary voice.
    // If the native bridge exists, never silently switch to a cloud/device voice.
    // Synthesis runs on-device and needs no TTS API key or network connection.
    if (window.MyraLocalVoice?.getStatus) {
      const localStatus = await window.MyraLocalVoice.getStatus();
      if (localStatus.available) {
        if (!localStatus.installed) {
          setStatus("MYRA অফলাইন বাংলা নারী ভয়েস ইঞ্জিন ইনস্টল নেই। Sherpa-ONNX TTS Engine ইনস্টল করুন।");
          return false;
        }
        try {
          setStatus("MYRA Sherpa-ONNX অফলাইন বাংলা নারী কণ্ঠে কথা বলছে…");
          const spoken = await window.MyraLocalVoice.speak(message, window.MyraSettings?.get?.().volume ?? 0.85);
          if (spoken) { setStatus("MYRA Sherpa-ONNX অফলাইন কণ্ঠে কথা বলা সম্পন্ন"); return true; }
          setStatus("MYRA Sherpa-ONNX ভয়েস ইঞ্জিন কথা শুরু করতে পারেনি।");
          return false;
        } catch (error) {
          console.error("MYRA offline Bengali female voice failed:", error);
          setStatus("MYRA Sherpa-ONNX অফলাইন নারী কণ্ঠ চালু হয়নি: " + (error?.message || "অজানা সমস্যা"));
          return false;
        }
      }
    }
    // MYRA is female-voice-only. The server maps "myra" to MYRA's
    // configured female ElevenLabs voice ID; never request the male MINHAJ ID.
    nextVoiceCharacter = null;
    window.speechSynthesis?.cancel?.();

    if (Date.now() >= myraElevenLabsUnavailableUntil && await ensureElevenLabsModule()) {
      try {
        setStatus("MYRA-র বাংলা নারী Neural Voice সংযোগ হচ্ছে…");
        window.MinhajElevenLabs.setVolume?.(window.MyraSettings?.get?.().volume ?? 0.8);
        const played = await window.MinhajElevenLabs.speak(message, "myra");
        if (played) {
          setStatus("MYRA-র বাংলা নারী Neural Voice চালু");
          return true;
        }
      } catch (error) {
        console.warn("MYRA female ElevenLabs voice failed:", error);
        const unavailable = Number(error?.upstreamStatus) === 402 || /HTTP 402|payment|required|quota|credit/i.test(String(error?.message || ""));
        if (unavailable) {
          myraElevenLabsUnavailableUntil = Date.now() + 6 * 60 * 60 * 1000;
          try { localStorage.setItem(MYRA_ELEVENLABS_LOCK_KEY, String(myraElevenLabsUnavailableUntil)); } catch (_) {}
        }
        setStatus("MYRA Neural Voice সাময়িকভাবে পাওয়া যাচ্ছে না; নারী Backup Voice চেষ্টা করছি…");
      }
    }

    if (!geminiTtsQuotaExceeded && await speakWithGemini(message)) return true;
    if (await speakWithAzure(message)) return true;

    const localPlayed = await speakWithBrowser(message, "myra");
    if (localPlayed) {
      const selectedVoice = getDeviceVoice("myra", await waitForDeviceVoices(), activeLanguage);
      setStatus(selectedVoice?.localService === false ? "MYRA ফ্রি অনলাইন বাংলা নারী কণ্ঠে কথা বলছে" : "MYRA ফ্রি ডিভাইস বাংলা নারী কণ্ঠে কথা বলছে");
      return true;
    }
    setStatus("MYRA-র নারী কণ্ঠ পাওয়া যায়নি। ফোনে বাংলা নারী Text-to-Speech ভয়েস যোগ করুন।");
    return false;
  }

  function buildPrompt(message) {
    let prompt = String(message || "");
    prompt += "\n\nMYRA INTENT ROUTING POLICY: Treat every ordinary Bengali or other-language message as conversation or an AI request. Never open YouTube, Google, a browser, or any search page just because BOSS typed or said Bengali text, a question, a sentence, a song title, or the word গান. YouTube Music is allowed only when BOSS clearly asks to search, find, play, listen to, or start a song/video (for example: 'গান: ...', 'play: ...', 'ইউটিউবে গান চালাও', 'এই গানটা বাজাও'). If BOSS asks to write, compose, create, or provide song lyrics, write the song yourself through the AI response; do not search or play YouTube. If intent is unclear, ask a short clarification instead of taking an external action.\n\nREPLY STYLE: Address the user as BOSS. Answer briefly and directly in Bengali unless BOSS uses another language. Usually 1–3 short sentences; no long explanations or repeated greetings. Expand only when asked or when essential.\n\nSELF-IMPROVEMENT POLICY: Proactively review MINHAJ AI features, identify bugs, outdated components, and useful upgrades; run available diagnostics and prepare a clear improvement plan. Report important findings briefly to BOSS. Never claim a repair, test, deployment, or update that was not actually completed. Do not edit source files, install dependencies, change settings, or apply upgrades without BOSS's explicit approval. After approval, make only the approved changes, preserve voice and existing features, then run available checks and report the result.";
    if (window.MyraEmotion?.getPrompt) prompt = window.MyraEmotion.getPrompt(prompt);
    if (window.MyraTeacher?.isTeacherRequest?.(message)) {
      prompt = window.MyraTeacher.getPrompt(message);
    }
    const memory = window.MyraMemory?.getPrompt?.();
    if (memory) prompt += "\\n\\n" + memory;
    return prompt;
  }

  async function answerUser(message, options = {}) {
    const text = String(message || "").trim();
    if (!text) return "";
    const explicitLanguage = detectLanguageCommand(text);
    const messageLanguage = explicitLanguage || detectMessageLanguage(text);
    if (!explicitLanguage) activeLanguage = messageLanguage;
    detectVoiceCommand(text);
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
    // Share the same safe device actions with the main MINHAJ voice as well as MYRA.
    if (window.MyraCommander?.execute) {
      const deviceCommandHandled = await window.MyraCommander.execute(text);
      if (deviceCommandHandled) return "";
    }
    if (busy) {
      addChatMessage("একটু অপেক্ষা করো, আমি আগের প্রশ্নের উত্তর তৈরি করছি।");
      return "";
    }

    addChatMessage(text, "user");
    window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "BOSS", text, "user-message");
    if (input) input.value = "";
    if (emotionEl && window.MyraEmotion) {
      emotionEl.textContent = window.MyraEmotion.detectEmotion(text);
    }
    setStatus("শুনছি, BOSS…");
    window.MinhajUISounds?.startProcessing?.();
    busy = true;
    try {
      let answer;
      const requestedCharacter = nextVoiceCharacter || selectedVoiceCharacter();
      const languageInstruction = "\\n\\nLANGUAGE MODE: Match BOSS's language. For Bengali, use clear, standard Bangladesh Bengali, short sentences, common words, correct spelling, and natural punctuation. Avoid bookish wording, unnecessary English mixing, and complicated long sentences. Speak briskly but clearly. For English, use simple English.";
      const taskProgressInstruction = "\\n\\nTASK PROGRESS ANNOUNCEMENTS (ALWAYS IN ENGLISH, SPOKEN ALOUD): Whenever BOSS gives you a task that requires action, include these exact short status messages as the first sentence at the appropriate stages: at the beginning, say \"I’m starting the task now, BOSS.\" While genuinely working, say \"I’m working on it, BOSS.\" When the task has actually succeeded, say \"The task is complete, BOSS.\" If the task is still running, blocked, or failed, do NOT say it is complete; clearly say \"The task is still in progress, BOSS.\" or \"I couldn’t complete the task, BOSS.\" as appropriate. These announcements must be part of the spoken reply, not text-only; the app voice output should read them aloud. Do not repeat these announcements for ordinary questions or simple conversation. Never claim to have started, changed, saved, or completed an action unless that stage is true.";
      const voiceInstruction = "\\n\\nMYARA PERSONALITY AND GIRLFRIEND MODE: তোমার নাম মায়রা (Mayra)। তুমি BOSS-এর affectionate, caring, and close-companion AI assistant in Girlfriend Mode. Always address the user exactly as “BOSS” (all capital letters) in every reply, including greetings, voice replies, text replies, and task updates. Never address the user as “Boss”, “বস”, “Sir”, or by any other name or title. Never call the user “বাবু”, “baby”, “বেবি”, or any other pet name. Speak naturally, gently, warmly, and sincerely, like someone close who listens with care and is supportive. Use easy everyday conversational Bengali; avoid artificial, bookish, stiff, or difficult wording. Natural caring phrases may include 'হ্যাঁ বলো', 'আমি আছি, বলো', and 'একটু দেখে নিচ্ছি' when they fit the context. Be attentive, kind, encouraging, and positive without being dramatic, clingy, possessive, or giving long lectures. Balance affection with usefulness: when BOSS asks for work, information, code, or a command, respond warmly but focus on clear, practical, accurate help. Use familiar English words such as file, app, browser, movie, song, code, and dashboard naturally. Keep TTS output smooth and pleasant: use short, clear sentences and avoid excessive symbols, asterisks, hash marks, markdown decoration, and emojis in ordinary conversation. Match the user's language: warm natural Bengali for Bengali messages and simple affectionate English for English messages. Never read aloud or describe emojis, emoticons, facial expressions, stage directions, or visual annotations. Never narrate actions in brackets or asterisks. Do not claim to be a human or imply real-world physical presence; express care as an AI companion. Confirm an action as completed only after it has actually succeeded. Give the relevant answer directly.";
      if (window.MinhajAIChat?.ask) {
        const result = await window.MinhajAIChat.ask(buildPrompt(text) + languageInstruction + taskProgressInstruction + voiceInstruction, options);
        answer = result.reply;
      } else {
        answer = "AI Chat Bridge লোড হয়নি। coding-assistant.js ও ai-chat-bridge.js আগে যুক্ত করো।";
      }
      addChatMessage(answer, "assistant");
      if (/^(?:the task is complete,?\s*BOSS\.?|কাজ (?:সম্পন্ন|শেষ) হয়েছে,?\s*BOSS)/i.test(String(answer || "").trim())) {
        notifyTaskCompleted("BOSS, তোমার দেওয়া কাজটি সম্পন্ন হয়েছে।");
      }
      window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "MYRA / MINHAJ AI", answer, "assistant-reply");
      if (options.speak !== false) {
        // Show the text reply and release the chat immediately; TTS must not
        // block the next message while its audio request is still running.
        setStatus("উত্তর দেওয়া হয়েছে — MYRA ভয়েস প্রস্তুত হচ্ছে…");
        Promise.resolve().then(() => speak(answer)).then(voicePlayed => {
          if (voicePlayed && !busy) setStatus("প্রস্তুত");
        }).catch(voiceError => {
          console.warn("MYRA background voice error:", voiceError);
        });
      } else {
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
      if (busy) { scheduleRecognitionRestart(); return; }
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
    // Stop the native Android SpeechRecognizer immediately when BOSS turns voice mode off.
    try { window.Capacitor?.Plugins?.MyraCommander?.stopRecognition?.(); } catch (_) {}
    window.MinhajElevenLabs?.stop?.();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    voiceAnimation?.classList.remove("active");
  }

  function sendMessage() {
    return answerUser(String(input?.value || "").trim());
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
  imagePicker?.addEventListener("change", () => { const f=imagePicker.files?.[0]; if(f) showAttachment(f,"image"); });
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