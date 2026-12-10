/* MYRA Charvi Bengali on-device TTS adapter.
 * Runtime/model assets are fetched by scripts/fetch-myra-charvi.mjs.
 * The original online and device voice providers remain the automatic fallback.
 */
(() => {
  "use strict";
  if (window.MyraCharvi) return;
  const BASE = new URL("./mithi/", document.baseURI).href;
  let worker = null;
  let readyPromise = null;
  let requestId = 0;
  let activeAudio = null;
  let queue = Promise.resolve();
  let unavailable = false;
  let failure = "";

  const makeError = message => new Error(String(message || "Charvi voice unavailable"));
  function start() {
    if (readyPromise) return readyPromise;
    if (unavailable || !("Worker" in window) || !("WebAssembly" in window)) {
      return Promise.reject(makeError(failure || "এই ডিভাইসে Charvi offline runtime সমর্থিত নয়"));
    }
    readyPromise = new Promise((resolve, reject) => {
      try {
        worker = new Worker(new URL("worker.mjs", BASE), { type: "module" });
        const timer = setTimeout(() => fail(makeError("Charvi মডেল লোড হতে বেশি সময় নিচ্ছে")), 180000);
        const cleanup = () => {
          clearTimeout(timer);
          worker?.removeEventListener("message", onMessage);
          worker?.removeEventListener("error", onError);
        };
        const fail = error => {
          cleanup();
          unavailable = true;
          failure = error.message || String(error);
          try { worker?.terminate(); } catch (_) {}
          worker = null;
          reject(error);
        };
        const onMessage = event => {
          const data = event.data || {};
          if (data.type === "ready") { cleanup(); resolve(); }
          else if (data.type === "error" && data.id === undefined) fail(makeError(data.message));
        };
        const onError = event => fail(makeError(event.message || "Charvi worker চালু হয়নি"));
        worker.addEventListener("message", onMessage);
        worker.addEventListener("error", onError);
        const threads = Math.max(1, Math.min(2, Number(navigator.hardwareConcurrency) || 2));
        worker.postMessage({ type: "init", base: BASE, threads, frontend: true });
      } catch (error) {
        unavailable = true;
        failure = error.message || String(error);
        reject(error);
      }
    });
    return readyPromise;
  }

  function wavBlob(chunks) {
    const length = chunks.reduce((sum, part) => sum + part.length, 0);
    if (!length) throw makeError("Charvi কোনো অডিও তৈরি করেনি");
    const buffer = new ArrayBuffer(44 + length * 2);
    const view = new DataView(buffer);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    write(0, "RIFF"); view.setUint32(4, 36 + length * 2, true); write(8, "WAVE"); write(12, "fmt ");
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, 24000, true); view.setUint32(28, 48000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    write(36, "data"); view.setUint32(40, length * 2, true);
    let offset = 44;
    for (const part of chunks) {
      const samples = part instanceof Float32Array ? part : new Float32Array(part);
      for (let i = 0; i < samples.length; i++, offset += 2) {
        view.setInt16(offset, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
      }
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  async function synthesize(text, language) {
    await start();
    const id = ++requestId;
    return new Promise((resolve, reject) => {
      const chunks = [];
      const timer = setTimeout(() => finish(makeError("Charvi speech request timeout")), 90000);
      const finish = (error, blob) => {
        clearTimeout(timer);
        worker?.removeEventListener("message", onMessage);
        if (error) reject(error); else resolve(blob);
      };
      const onMessage = event => {
        const data = event.data || {};
        if (data.id !== id) return;
        if (data.type === "chunk" && data.audio) chunks.push(data.audio);
        else if (data.type === "done") {
          try { finish(null, wavBlob(chunks)); } catch (error) { finish(error); }
        } else if (data.type === "error") finish(makeError(data.message));
      };
      worker.addEventListener("message", onMessage);
      worker.postMessage({
        type: "synth", id, text: String(text || ""),
        lang: language === "en" ? "en" : "bn",
        voice: "charvi", opts: { speed: 1 }, pieces: null
      });
    });
  }

  async function playBlob(blob) {
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.src = ""; } catch (_) {}
      activeAudio = null;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    activeAudio = audio;
    audio.preload = "auto";
    audio.volume = Math.max(0, Math.min(1, Number(window.MyraSettings?.get?.().volume ?? 0.8)));
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = error => {
        if (settled) return;
        settled = true;
        audio.onended = audio.onerror = null;
        URL.revokeObjectURL(url);
        if (activeAudio === audio) activeAudio = null;
        if (error) reject(error); else resolve(true);
      };
      audio.onended = () => finish();
      audio.onerror = () => finish(makeError("Charvi audio playback failed"));
      audio.play().catch(error => finish(error));
    });
  }

  function speak(text, language) {
    const run = async () => playBlob(await synthesize(text, language));
    const result = queue.then(run, run);
    queue = result.catch(() => {});
    return result;
  }

  window.MyraCharvi = {
    preload: () => start().catch(error => { console.warn("[MYRA Charvi]", error); return false; }),
    speak,
    stop: () => {
      if (activeAudio) { try { activeAudio.pause(); activeAudio.src = ""; } catch (_) {} activeAudio = null; }
      try { worker?.postMessage({ type: "stop" }); } catch (_) {}
    },
    status: () => ({ ready: !!worker, unavailable, failure })
  };
})();
