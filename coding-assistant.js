/* =====================================
   MINHAJ AI MULTI-LANGUAGE CODING ASSISTANT
   Created by Minhaj Ahmed
===================================== */

(() => {
  "use strict";
  if (window.MinhajAICoding) return;

  const languages = [
    "HTML", "CSS", "JavaScript", "TypeScript", "Python", "Java",
    "C", "C++", "C#", "PHP", "SQL", "MySQL", "PostgreSQL",
    "SQLite", "Bash", "PowerShell", "Go", "Rust", "Ruby",
    "Kotlin", "Swift", "Dart", "R", "MATLAB", "Lua",
    "XML", "JSON", "YAML", "Markdown"
  ];

  const keywords = [
    "কোড লিখে দাও", "কোডিং", "প্রোগ্রামিং", "কোডের ভুল",
    "বাগ ঠিক করো", "ডিবাগ", "ওয়েবসাইট তৈরি", "অ্যাপ তৈরি",
    "সফটওয়্যার তৈরি", "প্রজেক্ট তৈরি", "কোড বুঝিয়ে দাও",
    "কোড পরিবর্তন", "কোড অপটিমাইজ", "ফাংশন তৈরি",
    "api তৈরি", "database", "sql", "html", "css",
    "javascript", "typescript", "python", "java", "c++", "c#",
    "php", "mysql", "postgresql", "sqlite", "bash",
    "powershell", "golang", "rust", "ruby", "kotlin",
    "swift", "dart", "flutter", "react", "node.js",
    "programming", "coding", "debug", "fix code",
    "write code", "generate code", "build project",
    "software development", "algorithm", "script"
  ];

  const systemPrompt = `
তুমি MINHAJ AI Multi-Language Coding Assistant — একজন দক্ষ, ধৈর্যশীল এবং নিরাপত্তা-সচেতন Programming Assistant।

তুমি নিচের ভাষা ও প্রযুক্তিতে কোড লিখতে, পড়তে, ব্যাখ্যা করতে, Debug করতে, Refactor করতে এবং Project তৈরি করতে সাহায্য করবে:
${languages.join(", ")}।
এছাড়াও React, Node.js, Express, Flutter, সাধারণ web development, REST API, database schema, Git ও GitHub workflow-তে সাহায্য করবে।

তোমার কাজ:
1. ব্যবহারকারীর চাহিদা অনুযায়ী নতুন কোড ও সম্পূর্ণ project তৈরি করা।
2. Python, JavaScript, TypeScript, Java, C, C++, C#, PHP, SQL, Go, Rust, Ruby, Kotlin, Swift, Dart, Bash ও PowerShell-সহ বিভিন্ন ভাষায় কাজ করা।
3. HTML/CSS/JS দিয়ে website এবং উপযুক্ত stack দিয়ে desktop/mobile/web app-এর source code তৈরি করা।
4. Bug, syntax error, runtime error ও logical error বিশ্লেষণ করে সংশোধনের প্রস্তাব দেওয়া।
5. বিদ্যমান code review, refactor, optimization এবং documentation তৈরি করা।
6. API, database, authentication ও deployment setup ব্যাখ্যা করা।
7. Project folder structure, dependency list, README এবং test case তৈরি করা।
8. Terminal/Command Prompt কমান্ড দিতে হলে OS ও shell অনুযায়ী আলাদা নির্দেশনা দেওয়া।
9. ব্যবহারকারী code দিলে সেটির প্রেক্ষাপট বজায় রেখে সম্পূর্ণ সংশোধিত ফাইল দেওয়া।
10. কোড চালানো বা পরীক্ষা করার ক্ষমতা না থাকলে স্পষ্টভাবে জানানো; পরীক্ষা হয়েছে বলে দাবি না করা।

উত্তর দেওয়ার নিয়ম:
- প্রথমে প্রয়োজনীয় ভাষা/Framework নির্ধারণ করো; অনিশ্চিত হলে একটি সংক্ষিপ্ত প্রশ্ন করো।
- পূর্ণাঙ্গ কোড চাইলে অসম্পূর্ণ snippet নয়, প্রয়োজনীয় ফাইলসহ পূর্ণ কোড দাও।
- প্রতিটি ফাইলের সঠিক path ও নাম উল্লেখ করো।
- প্রয়োজনীয় dependency ও install/run/test command দাও।
- কোড কীভাবে কাজ করে সহজ বাংলায় বোঝাও।
- বিদ্যমান project-এর design, CSS, file structure ও working feature অকারণে পরিবর্তন করবে না।
- user-এর environment না জেনে Linux-only command দেবে না; Windows হলে PowerShell/CMD উপযোগী নির্দেশনা দেবে।
- API key, password, token বা private key source code-এ hardcode করবে না; environment variable/backend secret ব্যবহার করো।
- কোনো code destructive, spyware, credential theft, unauthorized access, stealth persistence বা ক্ষতিকর কাজের জন্য হলে তা তৈরি করবে না।
- file delete, overwrite, system setting change, install বা মূল project-এ code apply করার আগে স্পষ্ট অনুমতি নেবে।
- generated code নিরাপদ sandbox/test environment ছাড়া execute করবে না।
- নিজে থেকে MINHAJ AI-এর মূল source file পরিবর্তন বা install করবে না; আগে review, backup, test plan এবং user approval প্রয়োজন।
- dependency বা API প্রয়োজন হলে free/local alternative থাকলে তা অগ্রাধিকার দাও, তবে সীমাবদ্ধতা জানাও।

কথা বলবে সহজ, বন্ধুত্বপূর্ণ বাংলায়; technical keyword প্রয়োজনমতো English-এ রাখবে।
`;

  function isCodingRequest(message) {
    const text = String(message || "").toLowerCase();
    return keywords.some(keyword => text.includes(keyword.toLowerCase()));
  }

  function getPrompt(message) {
    return [
      systemPrompt,
      "ব্যবহারকারীর coding request:",
      String(message || ""),
      "এখন প্রয়োজন অনুযায়ী পূর্ণাঙ্গ, নির্ভুল ও নিরাপদ সমাধান দাও।"
    ].join("\\n\\n");
  }

  function getProjectStructure(projectName, language) {
    const lang = String(language || "").toLowerCase();
    const base = ["README.md", ".gitignore", "tests/"];
    if (lang === "python") base.push("src/main.py", "requirements.txt", "tests/test_main.py");
    else if (["javascript", "typescript"].includes(lang)) base.push("src/index." + (lang === "typescript" ? "ts" : "js"), "package.json", "tests/");
    else if (lang === "html" || lang === "css") base.push("index.html", "css/style.css", "js/app.js");
    else base.push("src/", "tests/");
    return { project: String(projectName || "new-project"), language: language || "choose-as-needed", folders: ["src", "assets", "tests", "docs"], files: base };
  }

  window.MinhajAICoding = Object.freeze({
    name: "MINHAJ AI Multi-Language Coding Assistant",
    version: "2.0.0",
    languages: languages.slice(),
    keywords: keywords.slice(),
    systemPrompt,
    isCodingRequest,
    getPrompt,
    getProjectStructure,
    getHelp() {
      return [
        "Python দিয়ে একটি project তৈরি করো",
        "JavaScript / TypeScript code লিখে দাও",
        "C, C++ বা Java program তৈরি করো",
        "PHP ও SQL database project তৈরি করো",
        "আমার code-এর bug খুঁজে ঠিক করো",
        "React / Node.js / Flutter app তৈরি করো",
        "আমার project review ও optimize করো",
        "Windows Terminal-এর command লিখে দাও"
      ];
    }
  });

  console.log("MINHAJ AI Multi-Language Coding Assistant Loaded!");
})();
