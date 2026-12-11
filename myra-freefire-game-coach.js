/* MYRA Free Fire Game Coach
   Safe coaching and user-confirmed game launch only.
   Does not read the live game screen or automate touch/aim/fire/movement.
*/
(() => {
  "use strict";
  if (window.MyraGameCoach) return;

  const normalize = value => String(value || "").toLocaleLowerCase().replace(/[।!?.,]/g, " ").replace(/\s+/g, " ").trim();
  const native = () => window.Capacitor?.Plugins?.MyraCommander;
  const desktop = () => window.MyraDesktop;

  async function openFreeFire() {
    const api = native(), desk = desktop();
    let response;
    if (api?.listApps) response = await api.listApps();
    else if (desk?.listApps) response = await desk.listApps();
    else return { handled: true, message: "BOSS, এই ডিভাইসে ইনস্টল করা অ্যাপ খোঁজার সংযোগ নেই।" };

    const apps = response?.apps || response || [];
    const matches = apps.filter(app => /free\s*fire|ফ্রি\s*ফায়ার|ফ্রি\s*ফায়ার/i.test(String(app.name || "")));
    if (matches.length !== 1) {
      return {
        handled: true,
        message: matches.length > 1
          ? "BOSS, Free Fire-এর একাধিক সংস্করণ পেয়েছি। কোনটি খুলবেন সেটি অ্যাপের পুরো নাম বলে জানান।"
          : "BOSS, এই ডিভাইসে Free Fire ইনস্টল করা আছে কি না নিশ্চিত হতে পারিনি। গেমটি ইনস্টল করে আবার বলুন।"
      };
    }
    const app = matches[0];
    if (api && app.packageName) await api.openApp({ packageName: app.packageName });
    else if (desk?.openApp) await desk.openApp(app.name);
    else return { handled: true, message: "BOSS, এই ডিভাইসে গেম খোলার সংযোগ নেই।" };
    return { handled: true, message: "BOSS, Free Fire খুলেছি। আপনি খেলবেন, আমি কৌশলগত পরামর্শ দিতে পারি।" };
  }

  async function coach(command) {
    const ask = window.MinhajAIMain?.answerUser;
    if (typeof ask !== "function") {
      return { handled: true, message: "BOSS, Game Coach-এর AI সংযোগ এখন পাওয়া যাচ্ছে না। ইন্টারনেট ও AI backend পরীক্ষা করুন।" };
    }
    const prompt = [
      "তুমি MYRA Free Fire Game Coach। BOSS-কে বাংলায় সংক্ষিপ্ত, বাস্তবসম্মত Free Fire কৌশল শেখাও।",
      "শুধু বৈধ gameplay পরামর্শ দেবে: landing, loot priority, safe zone, cover, rotation, sensitivity অনুশীলন, team communication ও situational awareness.",
      "কোনো hack, cheat, exploit, mod menu, anti-cheat bypass বা অন্য খেলোয়াড়কে ক্ষতিগ্রস্ত করার নির্দেশ দেবে না।",
      "তুমি গেমের live screen দেখতে পাচ্ছ না এবং নিজে touch, aim, shoot, move বা match control করতে পারো না। বর্তমান পরিস্থিতি জানতে হলে BOSS-কে কী দেখছেন তা জিজ্ঞেস করো।",
      "BOSS-এর প্রশ্ন: " + String(command).slice(0, 900)
    ].join("\n");
    try {
      const answer = await ask(prompt);
      return { handled: true, message: String(answer || "BOSS, পরিস্থিতিটা একটু বিস্তারিত বলুন—কোথায় আছেন এবং কী সমস্যা হচ্ছে?").slice(0, 1400) };
    } catch (error) {
      return { handled: true, message: "BOSS, Game Coach-এর উত্তর পাওয়া যায়নি: " + (error?.message || "AI সংযোগ সমস্যা") };
    }
  }

  async function execute(raw) {
    const command = normalize(raw);
    if (!command) return { handled: false };
    if (/(?:free\s*fire|ফ্রি\s*ফায়ার).*(?:খুল|চালু|open|launch)|(?:খুল|চালু|open|launch).*(?:free\s*fire|ফ্রি\s*ফায়ার)/i.test(command)) {
      try { return await openFreeFire(); }
      catch (error) { return { handled: true, message: "BOSS, Free Fire খোলা যায়নি: " + (error?.message || "অজানা সমস্যা") }; }
    }
    if (/(?:free\s*fire|ফ্রি\s*ফায়ার).*(?:কোচ|পরামর্শ|কৌশল|টিপস|help)|(?:কোচ|পরামর্শ|কৌশল|টিপস).*(?:free\s*fire|ফ্রি\s*ফায়ার)|(?:গেম কোচ|game coach)/i.test(command)) {
      return coach(raw);
    }
    return { handled: false };
  }

  window.MyraGameCoach = Object.freeze({ execute, openFreeFire, coach });
  console.info("MYRA Free Fire Game Coach ready (advisory only).");
})();
