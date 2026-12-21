/* MYRA Mithi Tiny — sole primary online voice adapter (Charvi female).
 * Speech requests are serialized to prevent one reply cancelling another.
 * No TinySwara, BF, browser TTS, or offline voice fallback is used.
 */
(() => {
  "use strict";
  if (window.MyraMithiTiny) return;
  const healthUrl = () => String(window.MINHAJ_AI_MITHI_HEALTH_ENDPOINT || "").trim();
  const ttsUrl = () => String(window.MINHAJ_AI_MITHI_TTS_ENDPOINT || "").trim();
  let cachedStatus = null;
  let statusCheckedAt = 0;
  let activeController = null;
  let queue = Promise.resolve();
  let generation = 0;

  async function getStatus(force = false) {
    if (!force && cachedStatus && Date.now() - statusCheckedAt < 30000) return cachedStatus;
    if (!healthUrl()) return { ready: false, reason: "Mithi Tiny health endpoint is not configured." };
    try {
      const response = await fetch(healthUrl(), { cache: "no-store", signal: AbortSignal.timeout(12000) });
      const data = await response.json().catch(() => ({}));
      cachedStatus = {
        ready: response.ok && data.ok === true,
        model: data.model || "Oomni/mithi-tiny",
        modelLoaded: data.model_loaded === true,
        reason: data.model_error || data.detail || data.error || (data.model_loaded ? "" : "Mithi Tiny server is reachable; model loads on first speech request.")
      };
    } catch (error) {
      cachedStatus = { ready: false, reason: error?.message || "Mithi Tiny health check failed." };
    }
    statusCheckedAt = Date.now();
    return cachedStatus;
  }

  // Detect the emotional intent of the sentence before synthesis.
  // The server may use these hints for prosody; text/audio remains unchanged otherwise.
  function detectEmotion(text) {
    const value = String(text || "").toLowerCase();
    const rules = [
      ["laugh", /哈哈|হাহা|হি হি|মজা লাগছে|দারুণ মজা|খুব হাসি|lol|haha|that's funny|so funny/],
      ["anger", /রাগ|বিরক্ত|ক্ষুব্ধ|সহ্য হচ্ছে না|চুপ কর|ধমক|angry|annoyed|furious|stop it/],
      ["shy", /লজ্জা|লজ্জা পাচ্ছি|শরম|লাজুক|এত লজ্জা|blush|shy|embarrass/],
      ["sad", /কষ্ট|দুঃখ|মন খারাপ|কাঁদ|কান্না|একাকী|হারিয়েছি|sad|sorry for your loss|heartbroken/],
      ["affection", /ভালোবাসি|মায়া|আদর|প্রিয়|সোনা|মিস করছি|জড়িয়ে|love you|miss you|dear/],
      ["proud", /গর্ব|অভিনন্দন|সফল|জিতে গেছ|চমৎকার কাজ|congratulations|well done|proud/],
      ["surprised", /অবিশ্বাস্য|সত্যি নাকি|কি বললে|অবাক|বিশ্বাস হচ্ছে না|wow|really\?|unbelievable/],
      ["hurt", /অভিমান|মন ভেঙে|কষ্ট পেয়েছি|ভুলে গেলে|রাগ করে আছি|hurt|you forgot|disappointed/]
    ];
    for (const [emotion, pattern] of rules) if (pattern.test(value)) return emotion;
    if (/[😂🤣😄😆]/u.test(value)) return "laugh";
    if (/[😢😭🥺]/u.test(value)) return "sad";
    if (/[😳☺️😊]/u.test(value)) return "shy";
    if (/[😡🤬]/u.test(value)) return "anger";
    if (/[❤️💕🥰😘]/u.test(value)) return "affection";
    if (/[😮😲🤯]/u.test(value)) return "surprised";
    return "neutral";
  }

  const emotionProfiles = Object.freeze({
    neutral:   { style: "conversational", rate: 1.0, pitch: 0 },
    laugh:     { style: "cheerful", rate: 1.04, pitch: 2 },
    anger:     { style: "firm", rate: 0.98, pitch: -1 },
    shy:       { style: "shy", rate: 0.91, pitch: 1 },
    sad:       { style: "sad", rate: 0.88, pitch: -2 },
    affection: { style: "warm", rate: 0.94, pitch: 1 },
    proud:     { style: "confident", rate: 1.02, pitch: 1 },
    surprised:{ style: "surprised", rate: 1.06, pitch: 2 },
    hurt:      { style: "hurt", rate: 0.90, pitch: -1 }
  });

  function getEmotion(text, requested) {
    const detected = detectEmotion(text);
    let savedStyle = "neutral";
    try { savedStyle = JSON.parse(localStorage.getItem("myra_settings_v1") || "{}").voiceStyle || "neutral"; } catch (_) {}
    const preferred = requested && emotionProfiles[requested] ? requested : (detected !== "neutral" ? detected : savedStyle);
    const emotion = emotionProfiles[preferred] ? preferred : "neutral";
    return { emotion, ...emotionProfiles[emotion] };
  }

  async function synthesizeAndPlay(phrase, lang, volume, requestGeneration, emotionHint) {
    if (requestGeneration !== generation) return { spoken: false, reason: "ভয়েস অনুরোধ বন্ধ করা হয়েছে।" };
    let lastFailure = "Mithi Tiny synthesis failed.";
    for (let attempt = 0; attempt < 2; attempt++) {
      if (requestGeneration !== generation) return { spoken: false, reason: "ভয়েস অনুরোধ বন্ধ করা হয়েছে।" };
      const controller = new AbortController();
      activeController = controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, 165000);
      try {
        const response = await fetch(ttsUrl(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: phrase, lang: lang === "syl" ? "bn" : lang, voice: "charvi", emotion: emotionHint.emotion, style: emotionHint.style, speaking_rate: emotionHint.rate, pitch: emotionHint.pitch, emotion_version: 1 }),
          cache: "no-store",
          signal: controller.signal
        });
        if (!response.ok) {
          const failure = await response.json().catch(() => ({}));
          lastFailure = String(failure.detail || failure.error || ("HTTP " + response.status)).slice(0, 220);
          if (attempt === 0 && [429, 502, 503, 504].includes(response.status)) {
            await new Promise(resolve => setTimeout(resolve, 900));
            continue;
          }
          return { spoken: false, reason: lastFailure };
        }
        const blob = await response.blob();
        if (!blob.size) return { spoken: false, reason: "অডিও সার্ভার খালি ফাইল পাঠিয়েছে।" };
        // Some proxies label a valid WAV as application/octet-stream. Verify its
        // RIFF/WAVE signature instead of rejecting it solely because of MIME type.
        if (!blob.type.includes("audio")) {
          const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
          const riff = header.length >= 12 &&
            String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
            String.fromCharCode(...header.slice(8, 12)) === "WAVE";
          if (!riff) return { spoken: false, reason: "সার্ভার থেকে বৈধ WAV অডিও পাওয়া যায়নি (" + (blob.type || "unknown format") + ")।" };
        }
        if (requestGeneration !== generation) return { spoken: false, reason: "ভয়েস অনুরোধ বন্ধ করা হয়েছে।" };
        if (!window.MyraAudioPlayer?.playBlob) return { spoken: false, reason: "MYRA audio player is unavailable." };
        window.MyraAudioPlayer.setVolume?.(Math.max(0, Math.min(1, Number(volume) || 0)));
        await window.MyraAudioPlayer.playBlob(blob);
        return { spoken: true, language: lang, voice: "Charvi", model: "Oomni/mithi-tiny" };
      } catch (error) {
        lastFailure = timedOut ? "Mithi Tiny request timed out." : (error?.message || "Mithi Tiny synthesis failed.");
        if (requestGeneration !== generation || (error?.name === "AbortError" && !timedOut)) {
          return { spoken: false, reason: "ভয়েস অনুরোধ বাতিল হয়েছে।" };
        }
        if (attempt === 0 && (timedOut || error?.name === "TimeoutError" || error instanceof TypeError)) {
          await new Promise(resolve => setTimeout(resolve, 900));
          continue;
        }
        return { spoken: false, reason: lastFailure };
      } finally {
        clearTimeout(timeoutId);
        if (activeController === controller) activeController = null;
      }
    }
    return { spoken: false, reason: lastFailure };
  }

  function normalizeSpokenName(text, lang) {
    const value = String(text || "");
    // Speak the assistant's name as the English word "Myra", never as separate letters.
    return lang === "en"
      ? value.replace(/\\bMYRA\\b/gi, "Myra")
      : value.replace(/\\bMYRA\\b/g, "মায়রা");
  }

  function speak(text, lang = "bn", volume = 0.8, options = {}) {
    const phrase = normalizeSpokenName(text, lang).trim();
    if (!phrase) return Promise.resolve({ spoken: false, reason: "Text is empty." });
    if (phrase.length > 700) return Promise.resolve({ spoken: false, reason: "Mithi Tiny supports up to 700 characters per request." });
    if (!["bn", "en", "syl"].includes(lang)) return Promise.resolve({ spoken: false, reason: "Supported languages: Bengali, Sylheti, and English." });
    const requestGeneration = generation;
    const emotionHint = getEmotion(phrase, options?.emotion);
    const task = queue.catch(() => {}).then(() => synthesizeAndPlay(phrase, lang, volume, requestGeneration, emotionHint));
    queue = task.catch(() => {});
    return task.then(result => ({ ...result, emotion: emotionHint.emotion }));
  }

  function stop() {
    generation += 1;
    activeController?.abort();
    activeController = null;
    queue = Promise.resolve();
    window.MyraAudioPlayer?.stop?.();
  }

  window.MyraMithiTiny = Object.freeze({ getStatus, speak, stop });
})();
