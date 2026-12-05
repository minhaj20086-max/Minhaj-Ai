/* MINHAJ AI — Agent Team dashboard animation
 * Visual status display only. It does not claim to execute agent tasks.
 */
(() => {
  "use strict";
  const agents = [
    { id: "research", states: ["তথ্য খুঁজছে...", "উৎস সাজাচ্ছে...", "গবেষণা প্রস্তুত..."] },
    { id: "coding", states: ["কোড প্রস্তুত করছে...", "সমাধান তৈরি করছে...", "কোড সাজাচ্ছে..."] },
    { id: "data", states: ["ডেটা বিশ্লেষণ করছে...", "তথ্য গুছিয়ে নিচ্ছে...", "প্যাটার্ন দেখছে..."] },
    { id: "testing", states: ["ফলাফল পরীক্ষা করছে...", "ত্রুটি যাচাই করছে...", "টেস্ট প্রস্তুত করছে..."] }
  ];
  let tick = 0;
  const update = () => {
    tick += 1;
    agents.forEach((agent, index) => {
      const card = document.querySelector('[data-agent="' + agent.id + '"]');
      if (!card) return;
      const label = card.querySelector("small");
      if (label) label.textContent = agent.states[(tick + index) % agent.states.length];
      card.classList.toggle("agent-highlight", (tick + index) % 4 === 0);
    });
    const status = document.getElementById("agentTeamStatus");
    if (status) status.textContent = "Team animation active · Connect task engine for live execution";
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", update, { once: true });
  else update();
  window.setInterval(update, 2600);
})();