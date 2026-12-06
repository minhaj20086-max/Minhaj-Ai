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

  const advisors = [
    { id: "gemini-advisor", name: "জেমিনি", brand: "GEMINI", role: "গবেষণা, তথ্য যাচাই, নতুন আইডিয়া ও সাতজনের কাজ উন্নত করার পরামর্শ", style: "gemini" },
    { id: "chatgpt-advisor", name: "চ্যাটজিপিটি", brand: "ChatGPT", role: "কোডিং, পরিকল্পনা, সমস্যা সমাধান, যুক্তি ও টিমের দক্ষতা বাড়ানোর পরামর্শ", style: "chatgpt" }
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

  const meetingKey = "minhaj-ai-team-meeting-memory";
  const readMeetings = () => {
    try {
      const value = JSON.parse(localStorage.getItem(meetingKey) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (_) { return []; }
  };
  function saveMeeting(entry) {
    const meetings = [entry, ...readMeetings()].slice(0, 100);
    localStorage.setItem(meetingKey, JSON.stringify(meetings));
    window.dispatchEvent(new CustomEvent("minhaj-ai-team-meeting-saved"));
    window.MyraMemory?.record?.("YOUTUBE TEAM WORK", entry.title || "মিটিং", entry.notes || "মিটিং সংরক্ষণ", "meeting-notes");
    return entry;
  }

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
    window.MyraMemory?.record?.("YOUTUBE TEAM WORK", agent.name, issue.details, "team-report");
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
      <div class="setting-row"><span>মূল টিম + বিশেষ উপদেষ্টা</span><b style="color:#27eaff">৭ + ২</b></div>
      <div id="aiTeamRoster" style="display:grid;gap:8px;margin-top:10px"></div>
      <div style="margin-top:12px;padding:10px;border:1px solid #285b83;background:#061326">
        <b style="color:#9bdcff;font-size:12px">বিশেষ AI উপদেষ্টা — চেয়ার ছাড়া</b>
        <div style="font-size:11px;color:#a8cbd5;margin-top:5px">জেমিনি ও চ্যাটজিপিটি আলাদা উপদেষ্টা হিসেবে থাকবে; প্রয়োজন হলে তাদের পরামর্শ নেওয়া যাবে।</div>
        <div id="aiAdvisorRoster" style="display:grid;gap:8px;margin-top:9px"></div>
      </div>
      <div style="margin-top:12px;padding:10px;border:1px solid #164254;background:#030e19">
        <b style="color:#27eaff;font-size:12px">মিটিং ও কথোপকথন মেমোরি</b>
        <p style="margin:6px 0;color:#9bbbc6;font-size:11px">আলাদা বা সাতজনকে নিয়ে গ্রুপ মিটিংয়ের বিষয়, নোট ও সিদ্ধান্ত এখানে সেভ থাকবে।</p>
        <label for="aiTeamMeetingWho" style="display:block;color:#9bbbc6;font-size:11px;margin:8px 0 4px">মিটিং কার সঙ্গে?</label>
        <select id="aiTeamMeetingWho" style="width:100%;padding:9px;background:#081d2b;color:#d8f7ff;border:1px solid #164254;border-radius:5px">
          <option value="group">সাতজনের Group Meeting</option>
          ${agents.map(agent => `<option value="${agent.id}">${agent.name}</option>`).join("")}
        </select>
        <textarea id="aiTeamMeetingNotes" rows="3" placeholder="মিটিংয়ের বিষয়, আলোচনা বা সিদ্ধান্ত লিখুন..." style="box-sizing:border-box;width:100%;margin-top:8px;padding:9px;background:#081d2b;color:#d8f7ff;border:1px solid #164254;border-radius:5px;resize:vertical"></textarea>
        <button id="aiTeamSaveMeeting" type="button" style="margin-top:8px;padding:9px 12px;background:#073348;color:#8df4ff;border:1px solid #1b9bb5;border-radius:5px">মিটিং মেমোরিতে সেভ</button>
        <div id="aiTeamMeetingStatus" aria-live="polite" style="font-size:11px;color:#8df4ff;margin-top:6px"></div>
        <div id="aiTeamMeetingList" style="font-size:11px;color:#c0dfe6;margin-top:8px"></div>
      </div>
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

    const advisorRoster = section.querySelector("#aiAdvisorRoster");
    advisors.forEach(advisor => {
      const card = document.createElement("div");
      card.style.cssText = "padding:9px;border:1px solid #285b83;background:#091b31";
      const title = document.createElement("b"); title.textContent = advisor.name + " — " + advisor.brand; title.style.color = "#9bdcff";
      const role = document.createElement("div"); role.textContent = advisor.role; role.style.cssText = "font-size:12px;color:#a8cbd5;margin-top:3px";
      card.append(title, role); advisorRoster.append(card);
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

    const meetingWho = section.querySelector("#aiTeamMeetingWho");
    const meetingNotes = section.querySelector("#aiTeamMeetingNotes");
    const meetingStatus = section.querySelector("#aiTeamMeetingStatus");
    const meetingList = section.querySelector("#aiTeamMeetingList");
    const renderMeetings = () => {
      const meetings = readMeetings();
      meetingList.textContent = meetings.length
        ? meetings.slice(0, 8).map(item => {
            const when = new Date(item.createdAt).toLocaleString("bn-BD");
            return when + " — " + item.title + ": " + item.notes;
          }).join(" • ")
        : "এখনো কোনো মিটিং নোট সেভ করা হয়নি।";
    };
    section.querySelector("#aiTeamSaveMeeting").addEventListener("click", () => {
      const notes = String(meetingNotes.value || "").trim();
      if (!notes) {
        meetingStatus.textContent = "BOSS, আগে মিটিংয়ের বিষয় বা নোট লিখুন।";
        return;
      }
      const value = meetingWho.value;
      const agent = agents.find(item => item.id === value);
      const entry = {
        id: Date.now().toString(36),
        type: value === "group" ? "group" : "individual",
        agentId: agent?.id || null,
        title: value === "group" ? "সাতজনের Group Meeting" : agent.name + "-এর সঙ্গে মিটিং",
        notes: notes.slice(0, 5000),
        createdAt: new Date().toISOString()
      };
      saveMeeting(entry);
      meetingNotes.value = "";
      meetingStatus.textContent = "BOSS, মিটিংয়ের নোট এই ডিভাইসের Memory-তে সেভ হয়েছে।";
      renderMeetings();
    });
    renderMeetings();
    window.addEventListener("minhaj-ai-team-meeting-saved", renderMeetings);
  }

  function speak(agentId, message) {
    const agent = agents.find(item => item.id === agentId);
    if (!agent) throw new Error("অজানা Assistant");
    const text = String(message || "").trim();
    if (!text) return Promise.resolve(false);

    // Team members use male voices already installed on the phone/computer.
    // MYRA and MINHAJ alone use the separately configured ElevenLabs voices.
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      return Promise.resolve(false);
    }
    window.MinhajElevenLabs?.stop?.();
    window.speechSynthesis.cancel();

    const maleName = /\b(male|david|mark|daniel|james|george|guy|ryan|liam|oliver|thomas|alex|fred|jorge|aaron|christopher|matthew|google uk english male|microsoft david)\b/i;
    const chooseVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const maleVoices = voices.filter(voice => maleName.test((voice.name || "") + " " + (voice.voiceURI || "")));
      const bengaliMale = maleVoices.find(voice => (voice.lang || "").toLowerCase().startsWith("bn"));
      const male = bengaliMale || maleVoices[0];
      const bengali = voices.find(voice => (voice.lang || "").toLowerCase().startsWith("bn"));
      return male || bengali || voices.find(voice => voice.default) || voices[0] || null;
    };

    return new Promise(resolve => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) {
        window.speechSynthesis.addEventListener?.("voiceschanged", () => {
          start();
        }, { once: true });
      }
      let finished = false;
      let started = false;
      const done = value => { if (!finished) { finished = true; resolve(value); } };
      const start = () => {
        if (finished || started) return;
        started = true;
        const utterance = new SpeechSynthesisUtterance("BOSS, " + text);
        utterance.lang = "bn-BD";
        utterance.rate = 0.92;
        utterance.pitch = 0.88;
        utterance.voice = chooseVoice();
        utterance.onend = () => done(true);
        utterance.onerror = () => done(false);
        window.speechSynthesis.speak(utterance);
      };
      if (voices.length) start();
      else setTimeout(start, 700);
    });
  }

  async function consultAdvisor(advisorId, question, context) {
    const advisor = advisors.find(item => item.id === advisorId);
    if (!advisor) throw new Error("অজানা বিশেষ উপদেষ্টা");
    const prompt = "তুমি MINHAJ AI টিমের বিশেষ উপদেষ্টা " + advisor.name + "। তোমার দায়িত্ব: " + advisor.role + ". BOSS-কে বাংলায়, সংক্ষেপে ও বাস্তবসম্মতভাবে পরামর্শ দাও। টিমের সদস্যের কাজ উন্নত করতে নির্দিষ্ট ধাপ বলো।\n\nপ্রসঙ্গ: " + String(context || "কোনো অতিরিক্ত প্রসঙ্গ নেই") + "\n\nপ্রশ্ন: " + String(question || "").trim();
    if (!String(question || "").trim()) throw new Error("প্রশ্ন লিখতে হবে");
    if (!window.MinhajAIChat?.ask) throw new Error("AI Chat Backend সংযুক্ত নেই");
    const result = await window.MinhajAIChat.ask(prompt);
    if (!result.ok) throw new Error(result.error || result.reply);
    return result.reply;
  }

  window.MinhajAITeam = Object.freeze({
    consultAdvisor,
    advisors: advisors.map(advisor => Object.freeze({ ...advisor })),
    agents: agents.map(agent => Object.freeze({ ...agent, addressRule })),
    addressRule,
    speak,
    greeting(agentId) { const agent = agents.find(item => item.id === agentId); return agent ? "BOSS, আমি " + agent.name + "। " + agent.role + " নিয়ে সাহায্য করতে প্রস্তুত।" : "BOSS, আমি প্রস্তুত।"; },
    reportIssue,
    saveMeeting,
    getMeetings: readMeetings,
    getIssues: readIssues
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSettings, { once: true });
  } else {
    mountSettings();
  }
})();
