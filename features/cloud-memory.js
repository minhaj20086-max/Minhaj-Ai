/* Google sign-in and cross-device memory sync for MINHAJ AI. */
(() => {
  if (window.MINHAJ_CLOUD_MEMORY) return;
  const CLIENT_KEY = "minhajGoogleClientId";
  let credential = "";
  let loading;

  const status = text => {
    const el = document.getElementById("cloudMemoryStatus");
    if (el) el.textContent = text;
  };
  const worker = () => window.MINHAJGeminiChat?.getWorkerUrl?.() || "";

  async function loadGoogleIdentity() {
    if (window.google?.accounts?.id) return;
    if (!loading) loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true; s.defer = true; s.onload = resolve;
      s.onerror = () => reject(new Error("Google Login লোড করা যায়নি।"));
      document.head.appendChild(s);
    });
    return loading;
  }

  async function request(path, method = "GET", body) {
    if (!worker()) throw new Error("আগে Cloudflare Worker URL সংরক্ষণ করো।");
    if (!credential) throw new Error("প্রথমে Google দিয়ে Login করো।");
    const response = await fetch(worker() + path, {
      method,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + credential },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || "Cloud Memory Sync ব্যর্থ।");
    return data;
  }

  function merge(local, cloud) {
    const unique = values => {
      const seen = new Set();
      return values.filter(x => {
        const key = String(x?.text || x?.id || JSON.stringify(x));
        if (seen.has(key)) return false;
        seen.add(key); return true;
      });
    };
    const a = local || {}, b = cloud || {};
    return {
      profile: { ...(a.profile || {}), ...(b.profile || {}) },
      preferences: { ...(a.preferences || {}), ...(b.preferences || {}) },
      memories: unique([...(b.memories || []), ...(a.memories || [])]),
      tasks: unique([...(b.tasks || []), ...(a.tasks || [])]),
      unfinishedTasks: [...new Set([...(b.unfinishedTasks || []), ...(a.unfinishedTasks || [])])]
    };
  }

  async function login() {
    const clientId = String(localStorage.getItem(CLIENT_KEY) || "").trim();
    if (!clientId.endsWith(".apps.googleusercontent.com")) throw new Error("Settings-এ Google OAuth Client ID বসাও।");
    await loadGoogleIdentity();
    const host = document.getElementById("googleSignInButton");
    if (!host) throw new Error("Google Login বাটন পাওয়া যায়নি।");
    host.replaceChildren();
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async result => {
        try {
          credential = result.credential || "";
          const remote = await request("/api/memory");
          const local = window.MINHAJ_MEMORY?.getContext?.() || {};
          const combined = merge(local, remote.memory || {});
          await request("/api/memory", "PUT", { memory: combined });
          window.MINHAJ_MEMORY?.replaceAll?.(combined);
          status("Google Login হয়েছে · Cloud Memory Sync চালু");
          document.getElementById("googleSignInButton")?.classList.add("hidden");
          document.getElementById("googleSignOut")?.classList.remove("hidden");
          window.dispatchEvent(new Event("minhaj-cloud-memory-ready"));
        } catch (e) {
          credential = "";
          status("Login/Sync সমস্যা: " + e.message);
        }
      },
      auto_select: false
    });
    window.google.accounts.id.renderButton(host, { theme: "filled_black", size: "large", shape: "pill", text: "signin_with", width: 250 });
  }

  async function sync() {
    if (!credential) return false;
    await request("/api/memory", "PUT", { memory: window.MINHAJ_MEMORY?.getContext?.() || {} });
    status("Cloud Memory আপডেট হয়েছে।");
    return true;
  }

  function logout() {
    credential = "";
    window.google?.accounts?.id?.disableAutoSelect();
    status("Logout হয়েছে · এই ডিভাইসের Memory অক্ষত আছে");
    document.getElementById("googleSignInButton")?.classList.remove("hidden");
    document.getElementById("googleSignOut")?.classList.add("hidden");
  }

  window.MINHAJ_CLOUD_MEMORY = {
    login, logout, sync,
    saveClientId(value) { localStorage.setItem(CLIENT_KEY, String(value || "").trim()); },
    getClientId() { return localStorage.getItem(CLIENT_KEY) || ""; },
    getToken() { return credential; }
  };
})();
