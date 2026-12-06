/* =====================================
   MINHAJ AI MUSIC ASSISTANT
   Created for MINHAJ AI
   Creator: Minhaj Ahmed
===================================== */

(function () {
  "use strict";

  const MinhajAIMusicAssistant = {
    name: "MINHAJ AI Music Assistant",
    enabled: true,

    detect(message) {
      const text = String(message || "").toLowerCase();

      const keywords = [
        "গান", "মিউজিক", "সুর", "লিরিক্স",
        "গানের কথা", "র‍্যাপ", "কবিতা",
        "song", "music", "lyrics",
        "melody", "rap", "beat",
        "compose", "music idea"
      ];

      return keywords.some(word => text.includes(word));
    },

    createPrompt(message) {
      return `
তুমি MINHAJ AI Music Assistant।

তোমার কাজ:
১. নতুন বাংলা ও ইংরেজি গান লিখতে সাহায্য করা।
২. গানের লিরিক্স তৈরি করা।
৩. নতুন সুর ও মিউজিকের আইডিয়া দেওয়া।
৪. রোমান্টিক, দুঃখের, আনন্দের ও অনুপ্রেরণামূলক গান লেখা।
৫. র‍্যাপ ও হিপহপের লিরিক্স তৈরি করা।
৬. গানের নাম সাজেস্ট করা।
৭. গানের জন্য মিউজিক স্টাইল সাজেস্ট করা।
৮. ব্যবহারকারীর পছন্দ অনুযায়ী গান তৈরি করতে সাহায্য করা।

নিয়ম:
- সুন্দর ও স্বাভাবিক বাংলায় উত্তর দেবে।
- ব্যবহারকারী যে ধরনের গান চাইবে সেই ধরনের গান লিখবে।
- নিজের তৈরি মৌলিক লিরিক্স ব্যবহার করবে।
- অন্য শিল্পীর কপিরাইটযুক্ত গানের সম্পূর্ণ লিরিক্স নকল করবে না।
- সুরের আইডিয়া ও বাদ্যযন্ত্রের পরামর্শ দেবে।

ব্যবহারকারীর অনুরোধ:
${message}
`;
    },

    getMusicTypes() {
      return [
        "Romantic",
        "Sad",
        "Happy",
        "Rap",
        "Hip Hop",
        "Lo-fi",
        "Pop",
        "Rock",
        "Islamic Nasheed",
        "Motivational"
      ];
    }
  };

  window.MinhajAIMusicAssistant = MinhajAIMusicAssistant;
  console.log("🎵 MINHAJ AI Music Assistant Loaded!");
})();
