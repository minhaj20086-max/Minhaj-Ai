/* =====================================
   MINHAJ AI - BENGALI VOICE SPEAKER
   Created by Minhaj Ahmed
===================================== */

class MinhajAIVoice {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voice = null;
    this.loadVoice();

    if (this.synth) {
      this.synth.onvoiceschanged = () => this.loadVoice();
    }
  }

  loadVoice() {
    if (!this.synth) return null;

    const voices = this.synth.getVoices();
    // MINHAJ no longer has a male voice path; use only positively identified feminine voices.
    const feminine = /\\b(female|woman|zira|samantha|victoria|karen|susan|hazel|aria|jenny|tanishaa|aditi|riya|nabanita|raveena|veena|heera|kalpana|lekha|pallavi|sangeeta|swara|siri)\\b/i;
    this.voice = voices.find(v => feminine.test((v.name || "") + " " + (v.voiceURI || "")) && v.lang && v.lang.toLowerCase().startsWith("bn")) ||
      voices.find(v => feminine.test((v.name || "") + " " + (v.voiceURI || ""))) || null;

    return this.voice;
  }

  speak(text) {
    if (!this.synth) {
      throw new Error("এই ব্রাউজারে Speech Synthesis সমর্থিত নয়।");
    }

    const message = String(text || "").trim();
    if (!message) return false;

    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "bn-BD";
    utterance.rate = 0.92;
    utterance.pitch = 1.12;
    utterance.volume = 1;

    if (this.voice) utterance.voice = this.voice;

    this.synth.speak(utterance);
    return true;
  }

  stop() {
    if (this.synth) this.synth.cancel();
  }

  getStatus() {
    return {
      supported: !!this.synth,
      voiceLoaded: !!this.voice,
      voiceName: this.voice ? this.voice.name : null,
      voiceLanguage: this.voice ? this.voice.lang : null
    };
  }
}

window.MinhajAIVoice = MinhajAIVoice;
if (!window.minhajAIVoice) {
  window.minhajAIVoice = new MinhajAIVoice();
}

console.log("MINHAJ AI Bengali Voice Speaker Ready!");
