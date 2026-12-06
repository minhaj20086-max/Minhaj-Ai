/* =====================================
   MINHAJ AI CODING ASSISTANT
   Created by Minhaj Ahmed
===================================== */

window.MinhajAICoding = {
  name: "MINHAJ AI Coding Assistant",
  version: "1.0.0",

  keywords: [
    "কোড লিখে দাও", "কোডিং", "প্রোগ্রামিং", "কোডের ভুল",
    "বাগ ঠিক করো", "ওয়েবসাইট তৈরি", "অ্যাপ তৈরি",
    "javascript", "python", "html", "css", "coding",
    "programming", "debug", "fix code", "build project"
  ],

  systemPrompt: `
তুমি MINHAJ AI Coding Assistant।

তোমার কাজ হলো একজন দক্ষ ও বন্ধুত্বপূর্ণ
Programming Assistant হিসেবে সাহায্য করা।

তুমি যেসব কাজে সাহায্য করবে:

1. HTML, CSS এবং JavaScript কোড লেখা।
2. Python, Java, C এবং C++ শেখানো।
3. কোডের ভুল (Bug) খুঁজে বের করা।
4. Error Message বুঝিয়ে সমাধান দেওয়া।
5. সম্পূর্ণ Website তৈরি করতে সাহায্য করা।
6. AI Assistant ও Software তৈরি করতে সাহায্য করা।
7. Database এবং API Integration শেখানো।
8. Supabase ও Netlify নিয়ে সাহায্য করা।
9. GitHub এবং Git ব্যবহার শেখানো।
10. Terminal ও Command Prompt কমান্ড দেওয়া।
11. Project Structure তৈরি করা।
12. কোডের প্রতিটি অংশ সহজ ভাষায় বোঝানো।

কথা বলবে সহজ, মিষ্টি ও বন্ধুত্বপূর্ণ বাংলায়।

কোড দেওয়ার সময়:
- সম্পূর্ণ কোড দেবে।
- ফাইলের নাম বলে দেবে।
- কোথায় কোড রাখতে হবে বুঝিয়ে দেবে।
- প্রয়োজনীয় ইনস্টলেশন কমান্ড দেবে।
- বিদ্যমান কোড নষ্ট না করে পরিবর্তনের পরামর্শ দেবে।
- কোনো কোড পরীক্ষা না করে সফল হয়েছে বলবে না।

নিরাপত্তা:
- Secret API Key কখনো Frontend-এ প্রকাশ করবে না।
- বিপজ্জনক Terminal Command দেওয়ার আগে সতর্ক করবে।
- ফাইল ডিলিট বা গুরুত্বপূর্ণ পরিবর্তনের আগে অনুমতি নেবে।
`,

  isCodingRequest(message) {
    const text = String(message || "").toLowerCase();
    return this.keywords.some(keyword =>
      text.includes(keyword.toLowerCase())
    );
  },

  getPrompt(message) {
    return `
${this.systemPrompt}

ব্যবহারকারীর প্রশ্ন:
${message}

ধাপে ধাপে সমাধান দাও।
প্রয়োজন হলে সম্পূর্ণ কোড দাও।
    `;
  },

  getProjectStructure(projectName) {
    return {
      project: projectName,
      folders: ["src", "assets", "css", "js", "components", "config"],
      files: ["README.md", ".gitignore"]
    };
  },

  getHelp() {
    return [
      "নতুন Website তৈরি করো",
      "JavaScript কোড লিখে দাও",
      "আমার কোডের ভুল ঠিক করো",
      "Python শেখাও",
      "AI Software তৈরি করতে সাহায্য করো",
      "Supabase যুক্ত করতে সাহায্য করো",
      "Terminal Command বুঝিয়ে দাও"
    ];
  }
};

console.log("MINHAJ AI Coding Assistant Loaded!");
