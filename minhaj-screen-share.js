(() => {
  "use strict";
  if (!window.isSecureContext && location.protocol !== "file:") return;
  if (!navigator.mediaDevices?.getDisplayMedia) {
    window.MinhajScreenShare = Object.freeze({ supported: false });
    return;
  }

  let stream = null;
  let video = null;
  let overlay = null;
  let status = null;
  let startButton = null;
  let captureButton = null;
  let stopButton = null;

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function buildControls() {
    if (overlay) return;
    overlay = document.createElement("section");
    overlay.id = "minhaj-screen-share";
    overlay.setAttribute("aria-label", "অনুমতিসহ স্ক্রিন শেয়ার");
    Object.assign(overlay.style, {
      position: "fixed", right: "16px", bottom: "16px", zIndex: "99999",
      display: "grid", gap: "8px", width: "min(290px, calc(100vw - 32px))",
      padding: "12px", border: "1px solid rgba(39,234,255,.45)",
      borderRadius: "12px", background: "rgba(7,17,31,.96)",
      color: "#eafaff", font: "13px Arial,sans-serif",
      boxShadow: "0 8px 30px rgba(0,0,0,.35)"
    });
    const heading = document.createElement("strong");
    heading.textContent = "SCREEN SHARE • PRIVATE";
    status = document.createElement("span");
    status.textContent = "স্ক্রিন শেয়ার বন্ধ";
    const controls = document.createElement("div");
    Object.assign(controls.style, { display: "flex", gap: "6px", flexWrap: "wrap" });
    const makeButton = (label, action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      Object.assign(button.style, {
        border: "1px solid #27eaff", borderRadius: "7px", padding: "7px 9px",
        background: "#0b2637", color: "#fff", cursor: "pointer"
      });
      button.addEventListener("click", action);
      return button;
    };
    startButton = makeButton("স্ক্রিন শেয়ার শুরু", start);
    captureButton = makeButton("AI-কে স্ক্রিন দেখাও", capture);
    stopButton = makeButton("বন্ধ করো", stop);
    captureButton.disabled = true;
    stopButton.disabled = true;
    controls.append(startButton, captureButton, stopButton);
    const note = document.createElement("small");
    note.textContent = "তুমি শুরু করলে তবেই শেয়ার হবে। বন্ধ করলে সঙ্গে সঙ্গে থামবে; কোনো ভিডিও রেকর্ড/সংরক্ষণ হয় না।";
    note.style.opacity = ".8";
    overlay.append(heading, status, controls, note);
    document.body.appendChild(overlay);
  }

  async function start() {
    if (stream) return;
    try {
      // Chromium/Electron shows its native source picker; no source is selected silently.
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 2, max: 5 } },
        audio: false
      });
      video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      stream.getVideoTracks().forEach(track => track.addEventListener("ended", stop, { once: true }));
      startButton.disabled = true;
      captureButton.disabled = false;
      stopButton.disabled = false;
      setStatus("শেয়ার চালু — তুমি এখন AI-কে একটি স্ক্রিন ফ্রেম পাঠাতে পারো");
      window.dispatchEvent(new CustomEvent("minhaj-screen-share-state", { detail: { active: true } }));
    } catch (error) {
      stream = null;
      video = null;
      setStatus(error?.name === "NotAllowedError" ? "তুমি স্ক্রিন শেয়ার অনুমতি দাওনি" : "স্ক্রিন শেয়ার চালু করা যায়নি");
    }
  }

  function capture() {
    if (!stream || !video || video.readyState < 2) {
      setStatus("স্ক্রিন ফ্রেম এখনো প্রস্তুত নয়");
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(video.videoWidth || 1280, 1600);
    canvas.height = Math.round(canvas.width * (video.videoHeight || 900) / (video.videoWidth || 1280));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return null;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    // The frame exists only in memory and is emitted only after the user's button press.
    window.dispatchEvent(new CustomEvent("minhaj-screen-frame", {
      detail: { dataUrl, mimeType: "image/jpeg", width: canvas.width, height: canvas.height }
    }));
    setStatus("স্ক্রিন ফ্রেম তৈরি হয়েছে। AI-তে পাঠানোর সংযোগ এখনো যুক্ত হয়নি।");
    return { dataUrl, mimeType: "image/jpeg", width: canvas.width, height: canvas.height };
  }

  function stop() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    if (video) { video.pause(); video.srcObject = null; }
    video = null;
    if (startButton) startButton.disabled = false;
    if (captureButton) captureButton.disabled = true;
    if (stopButton) stopButton.disabled = true;
    setStatus("স্ক্রিন শেয়ার বন্ধ");
    window.dispatchEvent(new CustomEvent("minhaj-screen-share-state", { detail: { active: false } }));
  }

  buildControls();
  window.MinhajScreenShare = Object.freeze({
    supported: true,
    isActive: () => !!stream,
    captureFrame: capture,
    stop
  });
  window.addEventListener("beforeunload", stop, { once: true });
})();