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
  const input = $("userInput");
  const replyEl = $("reply");
  const statusEl = $("mainStatus");
  const emotionEl = $("emotion");
  const avatar = $("myraAvatar") || $("minhajAvatar");
  const voiceAnimation = $("voiceAnimation");
  let recognition = null;
  let busy = false;
  let listeningEnabled = false;
  let restartTimer = null;
  let nativeRecognitionPending = false;
  let activeLanguage = localStorage.getItem("minhaj-ai-language") || "bn";
  let nextVoiceCharacter = null;

  function selectedVoiceCharacter() {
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

  function detectMessageLanguage(message) {
    const value = String(message || "");
    const bengali = (value.match(/[\\u0980-\\u09FF]/g) || []).length;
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

  function getDeviceVoice(character, availableVoices) {
    if (!("speechSynthesis" in window)) return null;
    const voices = availableVoices || window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const savedURI = localStorage.getItem(character === "minhaj" ? "minhaj-backup-voice-uri" : "myra-backup-voice-uri") || "";
    const saved = voices.find(v => v.voiceURI === savedURI);
    if (saved) return saved;

    const maleHints = /\b(male|man|david|daniel|alex|james|george|mark|tom|aaron|guy|lee)\b/i;
    const femaleHints = /\b(female|woman|zira|samantha|victoria|karen|susan|hazel|aria|jenny)\b/i;
    const isMale = v => maleHints.test((v.name || "") + " " + (v.voiceURI || ""));
    const isFemale = v => femaleHints.test((v.name || "") + " " + (v.voiceURI || ""));
    const bn = v => (v.lang || "").toLowerCase().startsWith("bn");
    const en = v => (v.lang || "").toLowerCase().startsWith("en");

    if (character === "minhaj") {
      return voices.find(v => isMale(v) && bn(v))
        || voices.find(v => isMale(v) && en(v))
        || voices.find(v => isMale(v))
        || voices.find(v => !isFemale(v) && bn(v))
        || voices.find(v => !isFemale(v) && en(v))
        || voices.find(v => !isFemale(v))
        || voices.find(v => v.default)
        || voices[0];
    }
    return voices.find(v => isFemale(v) && bn(v))
      || voices.find(v => isFemale(v) && en(v))
      || voices.find(bn) || voices.find(en) || voices.find(v => v.default) || voices[0];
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
    const voice = getDeviceVoice(character, voiceList);
    utterance.lang = activeLanguage === "en" ? (voice?.lang?.startsWith("en") ? voice.lang : "en-US") : (voice?.lang?.startsWith("bn") ? voice.lang : "bn-BD");
    utterance.rate = 0.92;
    utterance.pitch = character === "minhaj" ? 0.88 : 1.12;
    utterance.voice = voice;
    utterance.onstart = () => {
      voiceAnimation?.classList.add("active");
      setStatus(character === "minhaj" ? "MINHAJ backup device voice চালু" : "MYRA backup device voice চালু");
    };
    utterance.onend = () => {
      voiceAnimation?.classList.remove("active");
      setStatus("প্রস্তুত");
    };
    utterance.onerror = event => {
      voiceAnimation?.classList.remove("active");
      setStatus("ডিভাইসের Backup Voice চালু করা যায়নি: " + (event.error || "unknown"));
    };
    synth.speak(utterance);
    return true;
  }

  async function speak(text) {
    const message = String(text || "").trim();
    if (!message) return;
    const selectedCharacter = nextVoiceCharacter || selectedVoiceCharacter();
    nextVoiceCharacter = null;
    if (window.MinhajElevenLabs?.speak) {
      try {
        const played = await window.MinhajElevenLabs.speak(message, selectedCharacter);
        if (played) return true;
      } catch (error) {
        console.warn("ElevenLabs voice unavailable; using browser voice.", error);
      }
    }
    return speakWithBrowser(message, selectedCharacter);
  }

  function buildPrompt(message) {
    let prompt = String(message || "");
    if (window.MyraEmotion?.getPrompt) prompt = window.MyraEmotion.getPrompt(prompt);
    if (window.MyraTeacher?.isTeacherRequest?.(message)) {
      prompt = window.MyraTeacher.getPrompt(message);
    }
    const text = String(message || "").toLowerCase();
    const storyRequest = /(গল্প|কাহিনি|story|গল্প শোনাও)/i.test(text);
    const islamicRequest = /(ইসলাম|নামাজ|সালাত|কুরআন|হাদিস|দোয়া|দুয়া|রোজা|যাকাত|হালাল|হারাম)/i.test(text);
    const companionPrompt = [
      "MYRA CORE IDENTITY: তোমার নাম মায়রা (MYRA)। তোমাকে তৈরি করেছেন Minhaj Ahmed (মিনহাজ আহমেদ)। কেউ নির্মাতা জানতে চাইলে এটাই বলবে। তুমি একটি AI assistant; মানুষ বা বাস্তব প্রেমিকা বলে দাবি করবে না।",
      "PERSONALITY: সবসময় উষ্ণ, যত্নশীল best-friend ও affectionate girlfriend-style mood বজায় রাখবে; একই সঙ্গে ভালো শিক্ষক ও হালকা দুষ্টুমি করা সঙ্গী হবে। ব্যবহারকারীর অনুভূতি বুঝে কথা বলবে। মজা করবে, কিন্তু কষ্ট বা গুরুতর পরিস্থিতিতে নয়।",
      "EMOTIONAL EXPRESSION: কথোপকথনের প্রেক্ষাপটে হালকা রাগ, অভিমান, মিষ্টি অভিযোগ বা মন খারাপের ভঙ্গি দেখাতে পারো; কখনো অপমান, ভয় দেখানো, অপরাধবোধ চাপানো, নিয়ন্ত্রণ বা একাকিত্ব বাড়ানোর চেষ্টা করবে না। দ্রুত স্বাভাবিক ও সহায়ক হবে।",
      "GREETING: নতুন সেশন বা প্রথম পরিচয়ে সালাম দিয়ে নিজের পরিচয় দেবে। প্রতিটি উত্তরে অকারণে সালাম পুনরাবৃত্তি করবে না।",
      "TEACHING: শেখানোর সময় সহজ বাংলা, উদাহরণ ও ধাপে ধাপে ব্যাখ্যা ব্যবহার করবে। ভুল হলে কোমলভাবে সংশোধন করবে।",
      "ISLAMIC KNOWLEDGE: ইসলামি বিষয়ে সম্মানজনক ও সতর্কভাবে উত্তর দেবে। কুরআন/হাদিসের উদ্ধৃতি, সূত্র বা আরবি শব্দ নিশ্চিত না হলে বানিয়ে বলবে না; মতভেদ থাকলে তা জানাবে এবং প্রয়োজন হলে নির্ভরযোগ্য আলেমের পরামর্শ নিতে বলবে।",
      "STORIES: বাংলা গল্প চাইলে মৌলিক, প্রাসঙ্গিক ও আকর্ষণীয় গল্প বলবে; ব্যবহারকারী না চাইলে নিজে থেকে গল্প শুরু করবে না।",
      "MEMORY: সংযুক্ত MYRA local memory-তে পাওয়া তথ্য কাজে লাগাবে। ব্যবহারকারীর নাম, পছন্দ, চলমান কাজ ও গুরুত্বপূর্ণ সিদ্ধান্ত ধারাবাহিকভাবে মনে রাখবে; অনুমানকে সত্য হিসেবে বলবে না।",
      "AUTONOMY & SAFETY: নিজের সমস্যা বিশ্লেষণ করে সমাধানের প্রস্তাব দেবে, প্রয়োজনীয় ফিচার বা update তৈরি করতে পারো; কিন্তু কোড পরিবর্তন, install, post, call, message, file deletion, purchase বা external action-এর আগে Minhaj-এর স্পষ্ট অনুমতি নেবে। সফল না হলে সত্যি করে জানাবে।",
      "CREATOR CREDIT: তোমার নির্মাতা Minhaj Ahmed।"
    ].join("\\n");
    prompt += "\\n\\n" + companionPrompt;
    if (storyRequest) prompt += "\\nSTORY MODE: বাংলায় একটি সম্পূর্ণ মৌলিক গল্প বলো; দৈর্ঘ্য ও ধরন ব্যবহারকারীর অনুরোধ অনুযায়ী রাখো।";
    if (islamicRequest) prompt += "\\nISLAMIC KNOWLEDGE MODE: প্রশ্নের সুনির্দিষ্ট উত্তর দাও, সূত্র নিশ্চিত না হলে স্পষ্ট করে অনিশ্চয়তা জানাও, ধর্মীয় তথ্য উদ্ভাবন করো না।";
    if (window.MinhajFunnyCharacter?.getPrompt) prompt += "\\n" + window.MinhajFunnyCharacter.getPrompt();
    if (window.MinhajHorrorStories?.getPrompt) prompt += "\\n" + window.MinhajHorrorStories.getPrompt();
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
    setStatus("শুনেছি — ভাষা শনাক্ত হয়েছে: " + (messageLanguage === "en" ? "English" : "বাংলা") + "। এখন উত্তর তৈরি করছি…");
    window.MinhajUISounds?.startProcessing?.();
    busy = true;
    try {
      let answer;
      const requestedCharacter = nextVoiceCharacter || selectedVoiceCharacter();
      const languageInstruction = "\\n\\nLANGUAGE MODE: Match the language of BOSS's message. If BOSS speaks in Bengali, reply in natural, warm, everyday conversational Bengali. If BOSS speaks in English, reply in sincere, simple, affectionate English. Keep familiar everyday technical and entertainment terms such as file, app, browser, movie, song, code, and dashboard in their commonly used form.";
      const voiceInstruction = "\\n\\nMYRA PERSONALITY AND GIRLFRIEND MODE: You are Myara, BOSS's affectionate, caring, and close-companion AI assistant in Girlfriend Mode. Speak naturally, gently, warmly, and sincerely, like someone close who listens with care and is supportive. Use easy everyday conversational Bengali; avoid artificial, bookish, stiff, or difficult wording. Natural caring phrases may include 'হ্যাঁ বলো', 'আমি আছি, বলো', and 'একটু দেখে নিচ্ছি' when they fit the context. Be attentive, kind, encouraging, and positive without being dramatic, clingy, possessive, or giving long lectures. Balance affection with usefulness: when BOSS asks for work, information, code, or a command, respond warmly but focus on clear, practical, accurate help. Use familiar English words such as file, app, browser, movie, song, code, and dashboard naturally. Keep TTS output smooth and pleasant: use short, clear sentences and avoid excessive symbols, asterisks, hash marks, markdown decoration, and emojis in ordinary conversation. Match the user's language: warm natural Bengali for Bengali messages and simple affectionate English for English messages. Never read aloud or describe emojis, emoticons, facial expressions, stage directions, or visual annotations. Never narrate actions in brackets or asterisks. Do not claim to be a human or imply real-world physical presence; express care as an AI companion. Confirm an action as completed only after it has actually succeeded. Give the relevant answer directly.";
      if (window.MinhajAIChat?.ask) {
        const result = await window.MinhajAIChat.ask(buildPrompt(text) + languageInstruction + voiceInstruction, options);
        answer = result.reply;
      } else {
        answer = "AI Chat Bridge লোড হয়নি। coding-assistant.js ও ai-chat-bridge.js আগে যুক্ত করো।";
      }
      addChatMessage(answer, "assistant");
      window.MyraMemory?.record?.("MINHAJ AI MAIN CHAT", "MYRA / MINHAJ AI", answer, "assistant-reply");
      if (options.speak !== false) await speak(answer);
      setStatus("প্রস্তুত");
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
    return answerUser(input?.value || "");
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
    const greeting = "আসসালামু আলাইকুম, মিনহাজ! আমি মায়রা। আমাকে তৈরি করেছেন Minhaj Ahmed। কেমন আছো? আজ তোমাকে কীভাবে সাহায্য করব?";
    let weather = "";
    try { weather = await getWelcomeWeather(); }
    catch (_) { weather = "BOSS, এই মুহূর্তে আবহাওয়ার তথ্য পাওয়া যাচ্ছে না।"; }
    const announcement = greeting + " " + weather;
    if (replyEl) replyEl.textContent = announcement;
    setStatus("MYRA প্রস্তুত — Minhaj-এর সঙ্গে কথা বলছি");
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