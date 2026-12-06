/* =========================================
   MINHAJ AI SOCIAL MEDIA MANAGER
   Created by Minhaj Ahmed
========================================= */

(function () {
  "use strict";

  const MinhajAISocialMedia = {
    name: "Social Media Manager",
    version: "1.0.0",

    platforms: ["Facebook", "Instagram", "TikTok", "YouTube", "LinkedIn"],

    contentTypes: [
      "Facebook Post",
      "Caption",
      "Reels Script",
      "Video Script",
      "Birthday Post",
      "Business Promotion",
      "Motivational Post",
      "Hashtags"
    ],

    detect(message) {
      const keywords = [
        "ফেসবুক পোস্ট", "ফেসবুক ক্যাপশন", "ক্যাপশন লিখে দাও",
        "পোস্ট তৈরি করো", "হ্যাশট্যাগ", "রিলস স্ক্রিপ্ট",
        "ভিডিও স্ক্রিপ্ট", "জন্মদিনের পোস্ট", "ফেসবুকের জন্য",
        "facebook post", "facebook caption", "social media",
        "instagram caption", "reels script", "hashtags"
      ];

      const text = String(message || "").toLowerCase();
      return keywords.some(keyword => text.includes(keyword.toLowerCase()));
    },

    buildPrompt(message, options = {}) {
      const platform = options.platform || "Facebook";
      const language = options.language || "বাংলা";
      const tone = options.tone || "বন্ধুত্বপূর্ণ";
      const type = options.type || "সাধারণ পোস্ট";

      return `
তুমি MINHAJ AI Social Media Manager।

ব্যবহারকারীর অনুরোধ:
${message}

Platform: ${platform}
Language: ${language}
Tone: ${tone}
Content Type: ${type}

তোমার কাজ:
1. আকর্ষণীয় সোশ্যাল মিডিয়া পোস্ট তৈরি করা।
2. সুন্দর ও অর্থবহ ক্যাপশন লেখা।
3. প্রয়োজন অনুযায়ী Emoji ব্যবহার করা।
4. প্রাসঙ্গিক Hashtags তৈরি করা।
5. Reels ও ভিডিওর স্ক্রিপ্ট লেখা।
6. Facebook-এর জন্য সহজ ও সুন্দর বাংলা লেখা।
7. Instagram ও TikTok-এর জন্য উপযুক্ত কনটেন্ট তৈরি।
8. বানান ও বাক্য ঠিক রাখা।
9. ব্যবহারকারীর নির্দেশ অনুযায়ী ছোট বা বড় লেখা তৈরি।

উত্তরের ধরন:
- Post
- Caption
- Hashtags

অপ্রয়োজনীয় লেখা দেবে না।
ব্যবহারকারীর নির্দেশ অনুসরণ করবে।
`;
    },

    async generate(message, options = {}) {
      const prompt = this.buildPrompt(message, options);
      const request = window.MinhajAIRequest;

      if (typeof request !== "function") {
        return {
          success: false,
          prompt,
          message: "AI Chat সংযোগ এখনো করা হয়নি।"
        };
      }

      try {
        const result = await request(prompt);
        return { success: true, content: result };
      } catch (error) {
        console.error("MINHAJ AI Social Media Error:", error);
        return {
          success: false,
          message: "কনটেন্ট তৈরি করতে সমস্যা হয়েছে।"
        };
      }
    },

    getPlatforms() {
      return [...this.platforms];
    },

    getContentTypes() {
      return [...this.contentTypes];
    }
  };

  window.MinhajAISocialMedia = MinhajAISocialMedia;
  console.log("MINHAJ AI Social Media Manager Ready!");
})();
