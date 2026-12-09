/* Interaction wiring for the Stonic-inspired MINHAJ workspace. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const openDialog = id => { const el=$(id); if(el?.showModal) el.showModal(); };
  $("openMemoryModule")?.addEventListener("click", () => {
    openDialog("settingsDialog");
    setTimeout(() => $("memoryToggle")?.scrollIntoView({block:"center",behavior:"smooth"}), 80);
  });
  $("openSkillsModule")?.addEventListener("click", () => openDialog("featureLabDialog"));
  $("openFeatureLabFromHub")?.addEventListener("click", () => openDialog("featureLabDialog"));
  $("openCharacterModule")?.addEventListener("click", () => $("myraPageBtn")?.click());
  $("openSettingsModule")?.addEventListener("click", () => $("settingsBtn")?.click());
  $("voiceCommandBtnFallback")?.addEventListener("click", () => $("voiceCommandBtn")?.click());
  document.querySelectorAll("[data-prompt]").forEach(button => {
    button.addEventListener("click", () => {
      const input=$("userInput"), form=$("minhajCommandForm");
      if(!input || !form) return;
      input.value=button.getAttribute("data-prompt") || "";
      input.focus();
      form.requestSubmit();
    });
  });
  const date=$("worldDate");
  if(date) date.textContent=new Intl.DateTimeFormat("en-US",{weekday:"long",day:"numeric",month:"long"}).format(new Date()).toUpperCase()+" · LOCAL";
  const refreshNetwork=()=>{const el=$("worldSystemStatus");if(el)el.textContent=navigator.onLine?"Internet connection detected. AI services are checked separately.":"You are offline. Local dashboard controls remain available.";};
  refreshNetwork();
  window.addEventListener("online",refreshNetwork);
  window.addEventListener("offline",refreshNetwork);
  window.addEventListener("minhaj-assistant-status",event=>{const el=$("worldVoiceStatus");if(el)el.textContent=String(event.detail?.message||"MYRA voice status updated.");});
})();