/* MINHAJ AI — Seven-member YouTube & Music team registry.
   This file defines the team and a common issue-escalation channel.
   Agent reasoning, meetings, and publishing require connected AI/YouTube providers.
*/
(() => {
  "use strict";
  if (window.MinhajAITeam) return;

  const agents = [
    { id: "editor", name: "সম্পাদক", role: "ভিডিও এডিটিং, কাটিং, সাবটাইটেল ও থাম্বনেইল" },
    { id: "trend", name: "ট্রেন্ড", role: "অনলাইন ট্রেন্ড, জনপ্রিয় বিষয় ও খবর পর্যবেক্ষণ" },
    { id: "writer", name: "লেখক", role: "ভিডিওর স্ক্রিপ্ট, শিরোনাম ও বর্ণনা লেখা" },
    { id: "manager", name: "পরিচালক", role: "YouTube চ্যানেল, প্রকাশনা পরিকল্পনা ও রিপোর্ট" },
    { id: "composer", name: "সুরকার", role: "নতুন মিউজিক ও ব্যাকগ্রাউন্ড স্কোর তৈরি" },
    { id: "audio", name: "শব্দশিল্পী", role: "ভয়েস, সাউন্ড ইফেক্ট ও অডিও মিক্সিং" },
    { id: "songwriter", name: "গীতিকার", role: "গানের কথা, সুরের ধারণা ও গান তৈরির পরিকল্পনা" }
  ];

  // Shared speaking rule for every team member.
  const addressRule = "সবসময় ব্যবহারকারীকে BOSS বলে সম্বোধন করবে। বাংলায় সম্মানজনক, বন্ধুত্বপূর্ণভাবে কথা বলবে; নিজের দায়িত্ব অনুযায়ী সংক্ষিপ্ত ও পরিষ্কার উত্তর দেবে।";
  const storageKey = "minhaj-ai-team-issues";
  const readIssues = () => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (_) { return []; }
  };

  function reportIssue(agentId, details) {
    const agent = agents.find(item => item.id === agentId);
    if (!agent) throw new Error("অজানা Assistant");
    const message = String(details || "").trim();
    if (!message) throw new Error("সমস্যার বিবরণ দিতে হবে");
    const issue = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      agentId,
      agentName: agent.name,
      details: message.slice(0, 2000),
      createdAt: new Date().toISOString(),
      status: "reported"
    };
    const issues = [issue, ...readIssues()].slice(0, 50);
    localStorage.setItem(storageKey, JSON.stringify(issues));
    window.dispatchEvent(new CustomEvent("minhaj-ai-team-issue", { detail: issue }));
    const notify = "BOSS, " + agent.name + " একটি সমস্যা MINHAJ AI-কে জানিয়েছে: " + issue.details;
    if (window.MinhajAIMain?.answerUser) {
      try { window.MinhajAIMain.answerUser(notify); } catch (_) {}
    }
    return issue;
  }

  function mountSettings() {
    const dialog = document.getElementById("settingsDialog");
    if (!dialog || dialog.querySelector("#aiTeamSettings")) return;
    const section = document.createElement("section");
    section.id = "aiTeamSettings";
    section.innerHTML = `
      <p>AI TEAM / YOUTUBE & MUSIC</p>
      <div class="setting-row"><span>সাতজনের টিম</span><b style="color:#27eaff">৭ জন</b></div>
      <div id="aiTeamRoster" style="display:grid;gap:8px;margin-top:10px"></div>
      <div style="margin-top:12px;padding:10px;border:1px solid #164254;background:#030e19">
        <b style="color:#27eaff;font-size:12px">সমস্যা রিপোর্ট</b>
        <p style="margin:6px 0;color:#9bbbc6;font-size:11px">কোনো Assistant-এর সমস্যা হলে reportIssue() দিয়ে MINHAJ AI-কে জানানো হবে।</p>
        <div id="aiTeamIssueList" style="font-size:11px;color:#c0dfe6"></div>
      </div>
      <small style="display:block;margin-top:10px;color:#6f98a6;font-size:11px">নোট: টিমের নাম ও দায়িত্ব সেট করা হয়েছে। সরাসরি কথোপকথন, গ্রুপ মিটিং, স্বয়ংক্রিয় কাজ ও YouTube প্রকাশনার জন্য AI এবং YouTube সংযোগ আলাদাভাবে যুক্ত করতে হবে।</small>
    `;
    const voiceHeading = Array.from(dialog.querySelectorAll("p")).find(p => p.textContent.includes("VOICE CHARACTER"));
    if (voiceHeading) voiceHeading.before(section);
    else dialog.append(section);

    const roster = section.querySelector("#aiTeamRoster");
    agents.forEach(agent => {
      const card = document.createElement("div");
      card.style.cssText = "padding:9px;border:1px solid #164254;background:#081d2b";
      const title = document.createElement("b");
      title.textContent = agent.name;
      title.style.color = "#27eaff";
      const role = document.createElement("div");
      role.textContent = agent.role;
      role.style.cssText = "font-size:12px;color:#a8cbd5;margin-top:3px";
      card.append(title, role);
      roster.append(card);
    });

    const renderIssues = () => {
      const target = section.querySelector("#aiTeamIssueList");
      const issues = readIssues();
      target.textContent = issues.length
        ? issues.slice(0, 5).map(item => item.agentName + ": " + item.details).join(" • ")
        : "এখনো কোনো সমস্যা রিপোর্ট হয়নি।";
    };
    renderIssues();
    window.addEventListener("minhaj-ai-team-issue", renderIssues);
  }

  function speak(agentId, message) {
    const agent = agents.find(item => item.id === agentId);
    if (!agent) throw new Error("অজানা Assistant");
    const text = String(message || "").trim();
    if (!text) return Promise.resolve(false);
    // Speak Bengali using the configured ElevenLabs voice; browser TTS is the fallback.
    const spokenText = "BOSS, " + text;
    if (window.MinhajAIMain?.speak) return window.MinhajAIMain.speak(spokenText);
    if (window.MinhajElevenLabs?.speak) return window.MinhajElevenLabs.speak(spokenText, "myra");
    return Promise.resolve(false);
  }

  window.MinhajAITeam = Object.freeze({
    agents: agents.map(agent => Object.freeze({ ...agent, addressRule })),
    addressRule,
    speak,
    greeting(agentId) { const agent = agents.find(item => item.id === agentId); return agent ? "BOSS, আমি " + agent.name + "। " + agent.role + " নিয়ে সাহায্য করতে প্রস্তুত।" : "BOSS, আমি প্রস্তুত।"; },
    reportIssue,
    getIssues: readIssues
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSettings, { once: true });
  } else {
    mountSettings();
  }
})();
