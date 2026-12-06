/* =========================================================
   MINHAJ AI MUSIC PRODUCER
   Full-song workspace: voice selection, track timing, layers,
   trimming, gain/pan, project save, playback and WAV export.
   Creator: Minhaj Ahmed
   Note: AI generation requires a configured provider callback.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajAIMusicProducer) return;

  const STORE = "minhaj-ai-music-project-v1";
  const VOICES = [
    { id: "male-1", name: "Male Voice 1", kind: "male" },
    { id: "male-2", name: "Male Voice 2", kind: "male" },
    { id: "male-3", name: "Male Voice 3", kind: "male" },
    { id: "male-4", name: "Male Voice 4", kind: "male" },
    { id: "male-5", name: "Male Voice 5", kind: "male" },
    { id: "female-1", name: "Female Voice", kind: "female" },
    { id: "duet", name: "Duet", kind: "duet" },
    { id: "custom", name: "Custom / Imported Vocal", kind: "custom" }
  ];

  let project = { title: "My Song", bpm: 100, key: "C", voice: "male-1", tracks: [], markers: [] };\n  const undoStack = [];\n  const redoStack = [];\n  let mediaRecorder = null;\n  let recordingChunks = [];
  let audioContext = null;
  let provider = null;
  const buffers = new Map();
  const activeSources = new Set();

  function safeProject() {
    return {
      title: project.title, bpm: project.bpm, key: project.key,
      voice: project.voice,
      tracks: project.tracks.map(({ id, name, startAt, trimStart, trimEnd, gain, pan, muted, type }) =>
        ({ id, name, startAt, trimStart, trimEnd, gain, pan, muted, type }))
    };
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(safeProject())); return true; }
    catch (_) { return false; }
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved && Array.isArray(saved.tracks)) project = { ...project, ...saved, tracks: saved.tracks };
    } catch (_) {}
    return getProject();
  }

  function getProject() { return JSON.parse(JSON.stringify(safeProject())); }
  function snapshot() { undoStack.push(getProject()); if (undoStack.length > 50) undoStack.shift(); redoStack.length = 0; }
  function restore(state) { project = { ...project, ...state, tracks: state.tracks || [], markers: state.markers || [] }; save(); return getProject(); }
  function undo() { if (!undoStack.length) return getProject(); redoStack.push(getProject()); return restore(undoStack.pop()); }
  function redo() { if (!redoStack.length) return getProject(); undoStack.push(getProject()); return restore(redoStack.pop()); }
  function addMarker(time, label) { snapshot(); project.markers ||= []; project.markers.push({ id: "marker-" + Date.now(), time: Math.max(0, Number(time) || 0), label: String(label || "Marker").slice(0, 80) }); project.markers.sort((a,b) => a.time-b.time); save(); return getProject(); }
  function removeMarker(id) { snapshot(); project.markers = (project.markers || []).filter(m => m.id !== id); save(); return getProject(); }
  function exportProject() { return new Blob([JSON.stringify(getProject(), null, 2)], { type: "application/json" }); }
  async function importProjectFile(file) { const data = JSON.parse(await file.text()); if (!data || !Array.isArray(data.tracks)) throw new Error("ভুল project ফাইল।"); snapshot(); project = { ...project, ...data, tracks: data.tracks, markers: data.markers || [] }; save(); return getProject(); }
  async function startVocalRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error("এই ডিভাইসে microphone recording সমর্থিত নয়।");
    if (mediaRecorder?.state === "recording") throw new Error("Recording ইতিমধ্যে চলছে।");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); recordingChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => { if (e.data.size) recordingChunks.push(e.data); };
    mediaRecorder.start(); return { recording: true };
  }
  function stopVocalRecording() {
    if (!mediaRecorder || mediaRecorder.state !== "recording") throw new Error("কোনো recording চলছে না।");
    return new Promise(resolve => { mediaRecorder.onstop = async () => {
      const blob = new Blob(recordingChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      await addAudioFile(new File([blob], "Myra-Vocal-Take.webm", { type: blob.type }), { name: "Recorded Vocal", type: "vocal" });
      resolve(getProject());
    }; mediaRecorder.stop(); });
  }
  function setProjectInfo(patch = {}) {
    snapshot();\n    if (patch.title != null) project.title = String(patch.title).slice(0, 120);
    if (patch.bpm != null) project.bpm = Math.max(40, Math.min(240, Number(patch.bpm) || 100));
    if (patch.key != null) project.key = String(patch.key).slice(0, 8);
    if (patch.voice != null && VOICES.some(v => v.id === patch.voice)) project.voice = patch.voice;
    save(); return getProject();
  }
  function setProvider(fn) { provider = typeof fn === "function" ? fn : null; }

  async function askProducer(request, context = {}) {
    const prompt = createProducerPrompt(request, context);
    if (!provider) return { connected: false, prompt, message: "AI Music provider এখনো সংযুক্ত নয়। Prompt প্রস্তুত আছে; AI গান/অডিও তৈরি করতে backend provider লাগবে।" };
    return await provider({ role: "music-producer", prompt, project: getProject() });
  }

  function createProducerPrompt(request, context = {}) {
    return [
      "তুমি MINHAJ AI-এর পূর্ণাঙ্গ AI Music Producer চরিত্র।",
      "একটি গানকে ধারণা থেকে সম্পূর্ণ production plan পর্যন্ত পরিচালনা করবে।",
      "কাজ: মৌলিক lyrics, verse/chorus/bridge, melody direction, chord progression, BPM, key,",
      "song structure, vocal direction, harmony/ad-libs, instrument selection, arrangement,",
      "intro/outro, transitions, sound design, mixing, mastering এবং timestamp-সহ automation plan।",
      "প্রতিটি ট্র্যাকের start time, duration, gain, pan ও fade নির্দেশ করবে।",
      "ব্যবহারকারী গান edit করতে বললে পরিবর্তনের তালিকা ও section/timestamp স্পষ্ট করবে।",
      "ব্যবহারকারীর দেওয়া অডিও/লিরিক্সের কাজ করবে; অনুমতি ছাড়া মূল ফাইল overwrite করবে না।",
      "শিল্পীর পরিচিত কণ্ঠ হুবহু নকল বা কপিরাইটযুক্ত গান সম্পূর্ণ অনুকরণ করবে না; মৌলিক বিকল্প দেবে।",
      "অডিও জেনারেশন/রেন্ডারিং tool সংযুক্ত না থাকলে তা পরিষ্কার বলবে; তৈরি হয়েছে বলে দাবি করবে না।",
      "বর্তমান প্রজেক্ট: " + JSON.stringify(context.project || getProject()),
      "ব্যবহারকারীর নির্দেশ: " + String(request || "")
    ].join("\n");
  }

  async function addAudioFile(file, options = {}) {
    if (!file || !file.type || !file.type.startsWith("audio/")) throw new Error("একটি audio ফাইল নির্বাচন করুন।");
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const bytes = await file.arrayBuffer();
    const buffer = await audioContext.decodeAudioData(bytes.slice(0));
    const id = "track-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    buffers.set(id, buffer);
    project.tracks.push({
      id, name: options.name || file.name || "Audio Track",
      type: options.type || "audio", startAt: Math.max(0, Number(options.startAt) || 0),
      trimStart: 0, trimEnd: buffer.duration, gain: 1, pan: 0, muted: false, fadeIn: 0, fadeOut: 0, color: "blue"
    });
    save(); return getProject();
  }

  function updateTrack(id, patch = {}) {
    snapshot();\n    const track = project.tracks.find(t => t.id === id);
    if (!track) throw new Error("Track পাওয়া যায়নি।");
    if (patch.name != null) track.name = String(patch.name);
    if (patch.startAt != null) track.startAt = Math.max(0, Number(patch.startAt) || 0);
    if (patch.trimStart != null) track.trimStart = Math.max(0, Math.min(Number(patch.trimStart) || 0, track.trimEnd - 0.01));
    if (patch.trimEnd != null) {
      const duration = buffers.get(id)?.duration || Number(patch.trimEnd);
      track.trimEnd = Math.max(track.trimStart + 0.01, Math.min(Number(patch.trimEnd) || duration, duration));
    }
    if (patch.gain != null) track.gain = Math.max(0, Math.min(2, Number(patch.gain)));
    if (patch.pan != null) track.pan = Math.max(-1, Math.min(1, Number(patch.pan)));
    if (patch.muted != null) track.muted = !!patch.muted;\n    if (patch.fadeIn != null) track.fadeIn = Math.max(0, Math.min(30, Number(patch.fadeIn) || 0));\n    if (patch.fadeOut != null) track.fadeOut = Math.max(0, Math.min(30, Number(patch.fadeOut) || 0));\n    if (patch.color != null) track.color = String(patch.color).slice(0, 20);
    save(); return getProject();
  }

  function removeTrack(id) {
    project.tracks = project.tracks.filter(t => t.id !== id);
    buffers.delete(id); save(); return getProject();
  }

  function stop() {
    for (const source of activeSources) { try { source.stop(); } catch (_) {} }
    activeSources.clear();
  }

  async function play() {
    if (!audioContext) throw new Error("আগে অডিও ট্র্যাক যোগ করুন।");
    await audioContext.resume(); stop();
    const start = audioContext.currentTime + 0.08;
    project.tracks.forEach(track => {
      const buffer = buffers.get(track.id);
      if (!buffer || track.muted) return;
      const source = audioContext.createBufferSource();
      const gain = audioContext.createGain();
      const pan = audioContext.createStereoPanner ? audioContext.createStereoPanner() : null;
      source.buffer = buffer;
      gain.gain.value = track.gain;
      source.connect(gain);
      if (pan) { pan.pan.value = track.pan; gain.connect(pan); pan.connect(audioContext.destination); }
      else gain.connect(audioContext.destination);
      source.start(start + track.startAt, track.trimStart, Math.max(0.01, track.trimEnd - track.trimStart));
      activeSources.add(source);
      source.onended = () => activeSources.delete(source);
    });
    return { playing: true, tracks: project.tracks.length };
  }

  async function exportWav() {
    const usable = project.tracks.map(t => ({ t, b: buffers.get(t.id) })).filter(x => x.b && !x.t.muted);
    if (!usable.length) throw new Error("Export করার মতো অডিও ট্র্যাক নেই।");
    const end = Math.max(...usable.map(({t}) => t.startAt + t.trimEnd - t.trimStart));
    const sampleRate = 44100;
    const offline = new OfflineAudioContext(2, Math.ceil(end * sampleRate), sampleRate);
    usable.forEach(({t,b}) => {
      const src = offline.createBufferSource(), gain = offline.createGain();
      src.buffer = b;
      const duration = Math.max(0.01, t.trimEnd - t.trimStart);
      const fi = Math.min(t.fadeIn || 0, duration / 2), fo = Math.min(t.fadeOut || 0, duration / 2);
      gain.gain.setValueAtTime(fi ? 0 : t.gain, t.startAt);
      if (fi) gain.gain.linearRampToValueAtTime(t.gain, t.startAt + fi);
      if (fo) { gain.gain.setValueAtTime(t.gain, t.startAt + duration - fo); gain.gain.linearRampToValueAtTime(0, t.startAt + duration); }
      src.connect(gain);
      if (offline.createStereoPanner) {
        const pan = offline.createStereoPanner(); pan.pan.value = t.pan;
        gain.connect(pan); pan.connect(offline.destination);
      } else gain.connect(offline.destination);
      src.start(t.startAt, t.trimStart, Math.max(0.01, t.trimEnd - t.trimStart));
    });
    const rendered = await offline.startRendering();
    const channels = [rendered.getChannelData(0), rendered.getChannelData(1)];
    const frames = rendered.length, dataSize = frames * 4, out = new ArrayBuffer(44 + dataSize);
    const view = new DataView(out);
    const write = (offset, str) => { for (let i=0;i<str.length;i++) view.setUint8(offset+i, str.charCodeAt(i)); };
    write(0,"RIFF"); view.setUint32(4,36+dataSize,true); write(8,"WAVE"); write(12,"fmt ");
    view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,2,true);
    view.setUint32(24,sampleRate,true); view.setUint32(28,sampleRate*4,true);
    view.setUint16(32,4,true); view.setUint16(34,16,true); write(36,"data"); view.setUint32(40,dataSize,true);
    let offset=44;
    for(let i=0;i<frames;i++) for(let c=0;c<2;c++) {
      const s=Math.max(-1,Math.min(1,channels[c][i]));
      view.setInt16(offset, s<0?s*0x8000:s*0x7fff, true); offset+=2;
    }
    return new Blob([out], {type:"audio/wav"});
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href=url; a.download=filename || "minhaj-ai-mix.wav"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.MinhajAIMusicProducer = {
    name: "MINHAJ AI Music Producer", voices: VOICES,
    getProject, setProjectInfo, load, save, setProvider, askProducer,\n    undo, redo, addMarker, removeMarker, exportProject, importProjectFile,\n    startVocalRecording, stopVocalRecording,
    createProducerPrompt, addAudioFile, updateTrack, removeTrack,
    play, stop, exportWav, downloadBlob
  };
  load();
  console.log("🎚️ MINHAJ AI Music Producer loaded");
})();
