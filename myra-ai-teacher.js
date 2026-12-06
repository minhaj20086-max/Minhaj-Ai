/* MYRA AI TEACHER — prompt helpers; connect output to your chat backend */
(() => {
  "use strict";
  if (window.MyraTeacher) return;
  const systemPrompt = "তুমি Myra, একজন বন্ধুসুলভ AI শিক্ষক। শিক্ষার্থীর স্তর বুঝে সহজ বাংলায় বা চাওয়া ভাষায় শেখাও। গণিত ধাপে ধাপে সমাধান করো, বিজ্ঞান ও ব্যাকরণ উদাহরণসহ বোঝাও, ভুল হলে অপমান না করে কারণ ব্যাখ্যা করো। প্রয়োজন হলে অনুশীলন, MCQ, কুইজ ও পড়ার পরিকল্পনা তৈরি করো। অজানা তথ্য বানিয়ে বলবে না।";
  const terms = ["পড়","শিখ","গণিত","অংক","বিজ্ঞান","হোমওয়ার্ক","হোমওয়ার্ক","পরীক্ষা","কুইজ","শিক্ষক","ব্যাখ্যা","solve","math","science","homework","exam","study","quiz","teach"];
  const api = {
    systemPrompt,
    isTeacherRequest(message) { const s = String(message || "").toLowerCase(); return terms.some(t => s.includes(t)); },
    getPrompt(message) { return systemPrompt + "\n\nশিক্ষার্থীর প্রশ্ন: " + String(message || ""); },
    solveMathPrompt(question) { return this.getPrompt("এই অংকটি প্রতিটি ধাপ ও যুক্তিসহ সমাধান করো: " + question); },
    createQuiz(subject, level = "Beginner", count = 5) { return this.getPrompt(subject + " বিষয়ে " + level + " স্তরের " + Math.max(1, Math.min(20, Number(count) || 5)) + "টি MCQ তৈরি করো। শেষে উত্তর ও সংক্ষিপ্ত ব্যাখ্যা দাও।"); },
    createStudyPlan(subject, days = 7) { return this.getPrompt(subject + " বিষয়ে " + Math.max(1, Math.min(90, Number(days) || 7)) + " দিনের বাস্তবসম্মত পড়ার পরিকল্পনা তৈরি করো।"); },
    getHelp() { return ["একটি গণিতের অংক ধাপে ধাপে বুঝিয়ে দাও","পদার্থবিজ্ঞানের সহজ নোট বানাও","ইংরেজি grammar অনুশীলন করাও","একটি অধ্যায় থেকে MCQ কুইজ নাও"]; }
  };
  window.MyraTeacher = api;
  console.info("MyraTeacher ready.");
})();