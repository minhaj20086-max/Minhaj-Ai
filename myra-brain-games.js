/* =========================================================
   MINHAJ AI - BRAIN GAMES
   Bengali riddles, quick quizzes and word challenges.
   This module supplies game content/state; UI integration
   is handled by the host dashboard.
========================================================= */
(() => {
  "use strict";
  if (window.MinhajBrainGames) return;

  const riddles = [
    { q: "যতই কাটবে, ততই বড় হবে—সেটা কী?", a: "গর্ত।" },
    { q: "দাঁত আছে, কিন্তু কামড়াতে পারে না—কী সেটা?", a: "চিরুনি।" },
    { q: "পা নেই, তবু চলে; মুখ নেই, তবু কথা বলে—কী?", a: "ঘড়ি।" },
    { q: "যত শুকায়, তত ভিজে—কী সেটা?", a: "তোয়ালে।" },
    { q: "এক ঘরে অনেক ভাই, দেখা হয় না কারও—কী?", a: "আনারের দানা।" },
    { q: "সবার আগে আসে, কিন্তু কাউকে দেখা যায় না—কী?", a: "আগামীকাল।" }
  ];
  const quiz = [
    { q: "বাংলাদেশের জাতীয় ফুল কোনটি?", options: ["গোলাপ", "শাপলা", "জবা"], answer: 1, explain: "বাংলাদেশের জাতীয় ফুল শাপলা।" },
    { q: "এক ডজন সমান কতটি?", options: ["১০", "১২", "১৪"], answer: 1, explain: "এক ডজন = ১২টি।" },
    { q: "পৃথিবীর প্রাকৃতিক উপগ্রহ কোনটি?", options: ["সূর্য", "মঙ্গল", "চাঁদ"], answer: 2, explain: "চাঁদ পৃথিবীর প্রাকৃতিক উপগ্রহ।" },
    { q: "বাংলা বর্ণমালায় স্বরবর্ণ কয়টি?", options: ["১১", "১০", "১২"], answer: 0, explain: "প্রচলিত বাংলা বর্ণমালায় স্বরবর্ণ ১১টি।" }
  ];
  const choose = list => ({ ...list[Math.floor(Math.random() * list.length)] });
  let activeRiddle = null;
  let activeQuiz = null;
  let score = 0;

  const api = {
    startRiddle() {
      activeRiddle = choose(riddles);
      return { question: activeRiddle.q };
    },
    checkRiddle(answer) {
      if (!activeRiddle) return { ok: false, message: "আগে একটি ধাঁধা শুরু করো।" };
      const correct = String(answer || "").trim().toLocaleLowerCase("bn-BD") === activeRiddle.a.toLocaleLowerCase("bn-BD");
      const result = { correct, answer: activeRiddle.a, message: correct ? "দারুণ! ঠিক উত্তর! 🎉" : "চেষ্টা ভালো হয়েছে! সঠিক উত্তর: " + activeRiddle.a };
      activeRiddle = null;
      return result;
    },
    startQuiz() {
      activeQuiz = choose(quiz);
      return { question: activeQuiz.q, options: [...activeQuiz.options] };
    },
    answerQuiz(index) {
      if (!activeQuiz) return { ok: false, message: "আগে কুইজ শুরু করো।" };
      const correct = Number(index) === activeQuiz.answer;
      if (correct) score += 1;
      const result = { correct, correctIndex: activeQuiz.answer, explanation: activeQuiz.explain, score };
      activeQuiz = null;
      return result;
    },
    getWordChallenge() {
      const words = ["কম্পিউটার", "প্রজাপতি", "বাংলাদেশ", "বন্ধুত্ব", "আকাশ"];
      const word = choose(words);
      return { instruction: "এই শব্দটি দিয়ে একটি বাক্য তৈরি করো।", word };
    },
    getScore() { return score; },
    resetScore() { score = 0; return score; },
    getPrompt() {
      return "ব্যবহারকারী ধাঁধা, কুইজ বা শব্দের খেলা চাইলে বাংলায় একবারে একটি প্রশ্ন করবে, উত্তর দেওয়ার সুযোগ দেবে, তারপর সঠিক উত্তর ও ছোট ব্যাখ্যা দেবে। ভুল উত্তরে উৎসাহ দেবে, অপমান করবে না।";
    }
  };

  window.MinhajBrainGames = api;
  console.info("MINHAJ AI Brain Games ready.");
})();