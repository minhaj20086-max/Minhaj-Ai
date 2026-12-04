(function () {
  if (window.MinHajConversation) return;
  const Conversation = {
    history: [],
    settings: { language: "auto", personality: "friendly", maxHistory: 20 },
    getLanguage() { return localStorage.getItem("minhajLanguageMode") || "auto"; },
    getSystemPrompt() {
      const mode=this.getLanguage();
      const languageRule=mode==="en"?"Always reply in clear, natural English, even if the user writes in another language. Speak as a friendly English-speaking assistant.":mode==="bn"?"সবসময় স্বাভাবিক, সহজ বাংলায় উত্তর দেবে।":"Reply in the same language the user uses. If the user writes in English, reply in English; if Bengali, reply in Bengali.";
      const gender=localStorage.getItem("minhajCharacterGender")||"female"; const relationship=gender==="male"?"assistant":(localStorage.getItem("minhajRelationshipMode")||"assistant"); const characterRule=gender==="male"?"Use a masculine male-presenting assistant persona and refer to yourself naturally as a male AI character.":"Use a feminine female-presenting assistant persona and refer to yourself naturally as a female AI character."; const relationshipRule=relationship==="girlfriend"&&gender!=="male"?" The user has chosen Girlfriend (GF) roleplay mode. Speak as a warm, affectionate, respectful fictional AI girlfriend: use gentle romantic language when appropriate, offer caring encouragement, remember relevant preferences through the app memory, and allow light playful teasing or pretend sulking only when welcome. Never claim to be a real human or to have genuine feelings, never pressure the user, demand exclusivity, create guilt, or discourage real-world relationships. Respect boundaries and switch back to a neutral assistant tone whenever asked. ":""; const name=String(window.MINHAJ_MEMORY?.getContext?.()?.profile?.name||"").trim(); const assistantName=String(window.MINHAJ_MEMORY?.getContext?.()?.profile?.assistantName||"MINHAJ AI").trim();  const emotional=window.MINHAJ_EMOTIONAL?.getContext?.()||{enabled:false}; const emotionalRule=emotional.enabled?" Build a warm, caring friendship-like rapport over time. Use emotional context only as a gentle clue, never diagnose or assume. If the user seems sad or stressed, listen first, validate without exaggerating, and offer practical support. If they share good news, celebrate naturally. Light playful teasing or pretend sulking is okay only when clearly welcome; never guilt-trip, threaten abandonment, manipulate, or claim to have real feelings or consciousness. Do not repeatedly mention stored moods. ":" Do not use emotional-memory context. "; return "You are "+assistantName+", the personal AI assistant in the MINHAJ AI app. "+characterRule+" "+relationshipRule+" "+(name?"The user preferred name is "+name+". Address them by this name naturally, without overusing it. ":"")+languageRule+emotionalRule+" Be friendly, helpful, concise, remember relevant context, and be honest when unsure. If asked your name, say "+assistantName+".";
    },
    addMessage(role, content) { this.history.push({ role, content: String(content) }); if (this.history.length > this.settings.maxHistory) this.history.shift(); },
    getMessages(userMessage) { return [{ role: "system", content: this.getSystemPrompt() }, ...this.history,{ role: "user", content: String(userMessage) }]; },
    saveReply(userMessage, aiReply) { this.addMessage("user", userMessage); this.addMessage("assistant", aiReply); },
    clearHistory() { this.history = []; },
    setPersonality(personality) { this.settings.personality = personality; },
    getHistory() { return [...this.history]; }
  };
  window.MinHajConversation = Conversation;
  console.log("MINHAJ AI Natural Conversation Loaded");
})();