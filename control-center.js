/* MINHAJ AI Control Center: allowlisted PC shortcuts, voice call, and safe task presets. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const panel = $("controlCenter");
  let activeTaskId = null;
  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const openApp = async key => {
    const desktop = window.MyraDesktop;
    if (desktop?.openApp) return desktop.openApp(key);
    const urls = { chrome:"https://www.google.com", youtube:"https://www.youtube.com", whatsapp:"https://web.whatsapp.com", gmail:"https://mail.google.com", facebook:"https://www.facebook.com" };
    if (!urls[key]) throw new Error("এই অ্যাপের শর্টকাট অনুমোদিত নয়।");
    window.open(urls[key], "_blank", "noopener,noreferrer");
  };
  const openSetting = async key => {
    if (window.MyraDesktop?.openSettings) return window.MyraDesktop.openSettings(key);
    throw new Error("Windows Settings শর্টকাট শুধু Desktop App-এ কাজ করে।");
  };
  $("controlCenterBtn")?.addEventListener("click", () => { if (panel) panel.hidden = false; });
  $("controlCenterClose")?.addEventListener("click", () => { if (panel) panel.hidden = true; });
  document.querySelectorAll("[data-open-app]").forEach(button => button.addEventListener("click", async () => {
    try { await openApp(button.dataset.openApp); setText("taskStatus", button.textContent.trim() + " খোলার নির্দেশ পাঠানো হয়েছে।"); }
    catch (error) { setText("taskStatus", error.message || "অ্যাপ খোলা যায়নি।"); }
  }));
  document.querySelectorAll("[data-open-setting]").forEach(button => button.addEventListener("click", async () => {
    try { await openSetting(button.dataset.openSetting); setText("taskStatus", "Windows Settings খোলা হয়েছে।"); }
    catch (error) { setText("taskStatus", error.message || "Settings খোলা যায়নি।"); }
  }));

  const call = window.MinhajAIVoiceCall;
  const refreshCall = () => {
    const state = call?.getStatus?.() || { calling:false, muted:false, supported:false };
    setText("callStatus", !state.supported ? "VOICE NOT SUPPORTED" : !state.calling ? "CALL ENDED" : state.muted ? "MICROPHONE MUTED" : "CALL ACTIVE");
    if ($("voiceCallStart")) $("voiceCallStart").disabled = state.calling || !state.supported;
    if ($("voiceCallMute")) $("voiceCallMute").disabled = !state.calling || state.muted;
    if ($("voiceCallUnmute")) $("voiceCallUnmute").disabled = !state.calling || !state.muted;
    if ($("voiceCallEnd")) $("voiceCallEnd").disabled = !state.calling;
  };
  $("voiceCallStart")?.addEventListener("click", async () => {
    try {
      await call.start(async transcript => {
        call.mute();
        refreshCall();
        setText("callStatus", "YOU: " + transcript);
        try { await window.MinhajAIMain?.answerUser?.(transcript); }
        finally { if (call.getStatus().calling) call.unmute(); refreshCall(); }
      });
      refreshCall();
    } catch (error) { setText("callStatus", error.message || "কল শুরু করা যায়নি।"); refreshCall(); }
  });
  $("voiceCallMute")?.addEventListener("click", () => { call?.mute(); refreshCall(); });
  $("voiceCallUnmute")?.addEventListener("click", () => { call?.unmute(); refreshCall(); });
  $("voiceCallEnd")?.addEventListener("click", () => { call?.stop(); refreshCall(); });
  refreshCall();

  const pc = window.MyraDesktop;
  const pcStatus = message => setText("taskStatus", message);
  $("pcPressKey")?.addEventListener("click", async () => {
    try {
      if (!pc?.pressKey) throw new Error("Keyboard Control শুধু Windows Desktop App-এ কাজ করে।");
      await pc.pressKey($("pcKey")?.value || "ENTER");
      pcStatus("নির্বাচিত Key পাঠানো হয়েছে।");
    } catch (error) { pcStatus(error.message || "Key পাঠানো যায়নি।"); }
  });
  $("pcTypeButton")?.addEventListener("click", async () => {
    try {
      const value = $("pcTypeText")?.value || "";
      if (!value.trim()) throw new Error("টাইপ করার লেখা লিখো।");
      if (!pc?.typeText) throw new Error("Text typing শুধু Windows Desktop App-এ কাজ করে।");
      await pc.typeText(value);
      pcStatus("লেখা টাইপ করা হয়েছে।");
    } catch (error) { pcStatus(error.message || "লেখা টাইপ করা যায়নি।"); }
  });
  const getMousePoint = () => {
    const x = Number($("pcMouseX")?.value), y = Number($("pcMouseY")?.value);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > 32767 || y > 32767) throw new Error("Mouse X/Y সঠিকভাবে দাও।");
    return { x, y };
  };
  $("pcMouseMove")?.addEventListener("click", async () => {
    try {
      if (!pc?.mouseMove) throw new Error("Mouse Control শুধু Windows Desktop App-এ কাজ করে।");
      const {x,y}=getMousePoint();
      await pc.mouseMove(x,y);
      pcStatus("Mouse নির্দিষ্ট অবস্থানে নেওয়া হয়েছে।");
    } catch (error) { pcStatus(error.message || "Mouse সরানো যায়নি।"); }
  });
  $("pcMouseClick")?.addEventListener("click", async () => {
    try {
      if (!pc?.mouseMove || !pc?.mouseClick) throw new Error("Mouse Control শুধু Windows Desktop App-এ কাজ করে।");
      const {x,y}=getMousePoint();
      await pc.mouseMove(x,y);
      await pc.mouseClick();
      pcStatus("নির্দিষ্ট স্থানে Left Click করা হয়েছে।");
    } catch (error) { pcStatus(error.message || "Mouse Click করা যায়নি।"); }
  });

  const automation = window.MyraAutomation;
  if (automation) {
    automation.registerAction("openApp", ({ key }) => openApp(key));
    automation.registerAction("openSetting", ({ key }) => openSetting(key));
    automation.registerAction("speak", async ({ text }) => {
      if (!window.MinhajAIMain?.speak) throw new Error("Voice module এখনো প্রস্তুত নয়।");
      await window.MinhajAIMain.speak(text);
    });
  }
  $("taskCreateRun")?.addEventListener("click", async () => {
    if (!automation) { setText("taskStatus", "Task Automation module লোড হয়নি।"); return; }
    const preset = $("taskPreset")?.value || "browser";
    const name = ($("taskName")?.value || "").trim() || "MINHAJ AI Task";
    const steps = preset === "workspace"
      ? [{ action:"openSetting", args:{ key:"settings" } }, { action:"speak", args:{ text:"Windows Settings খোলা হয়েছে।" } }]
      : preset === "greeting"
        ? [{ action:"speak", args:{ text:"আসসালামু আলাইকুম BOSS। MINHAJ AI প্রস্তুত।" } }]
        : [{ action:"openApp", args:{ key:"chrome" } }, { action:"speak", args:{ text:"Browser খোলার নির্দেশ পাঠানো হয়েছে।" } }];
    const task = automation.createTask(name, steps);
    activeTaskId = task.id;
    setText("taskStatus", "চলছে: " + task.name);
    $("taskPause").disabled = false;
    $("taskResume").disabled = true;
    try {
      const result = await automation.runTask(task.id);
      setText("taskStatus", result.status === "completed" ? "সম্পন্ন: " + result.name : "অবস্থা: " + result.status);
      $("taskPause").disabled = result.status !== "running";
      $("taskResume").disabled = result.status !== "paused";
    } catch (error) {
      setText("taskStatus", "ব্যর্থ: " + (error.message || "অজানা সমস্যা"));
      $("taskPause").disabled = true;
      $("taskResume").disabled = true;
    }
  });
  $("taskPause")?.addEventListener("click", () => {
    if (activeTaskId && automation?.pauseTask(activeTaskId)) {
      setText("taskStatus", "Pause অনুরোধ পাঠানো হয়েছে।");
      $("taskPause").disabled = true;
      $("taskResume").disabled = false;
    }
  });
  $("taskResume")?.addEventListener("click", async () => {
    if (!activeTaskId || !automation) return;
    $("taskResume").disabled = true;
    $("taskPause").disabled = false;
    try {
      const result = await automation.resumeTask(activeTaskId);
      setText("taskStatus", result.status === "completed" ? "সম্পন্ন: " + result.name : "অবস্থা: " + result.status);
      $("taskPause").disabled = result.status !== "running";
      $("taskResume").disabled = result.status !== "paused";
    } catch (error) {
      setText("taskStatus", "চালানো যায়নি: " + (error.message || "ত্রুটি"));
      $("taskPause").disabled = true;
      $("taskResume").disabled = true;
    }
  });
})();
