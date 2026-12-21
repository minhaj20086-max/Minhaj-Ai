/* MYRA GitHub uploader — explicit file selection and approval required. */
(() => {
  "use strict";
  if (window.MyraGitHubUploader) return;
  const REPO_KEY = "myra_github_repo";
  const TOKEN_KEY = "myra_github_token_session";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const style = document.createElement("style");
  style.textContent = `
  #myraGitHubUploadModal{position:fixed;inset:0;z-index:100500;background:#02070deF;display:none;align-items:center;justify-content:center;padding:14px;color:#e7fbff;font:14px system-ui}
  #myraGitHubUploadModal .gh-card{width:min(100%,560px);max-height:92dvh;overflow:auto;background:#081923;border:1px solid #236073;border-radius:16px;padding:18px;box-shadow:0 16px 60px #000b}
  #myraGitHubUploadModal h2{margin:0 0 6px;color:#7cecff;font-size:18px}
  #myraGitHubUploadModal p{color:#a9c4cc;line-height:1.5;font-size:12px}
  #myraGitHubUploadModal label{display:block;margin:12px 0 5px;color:#bcecf2;font-size:12px}
  #myraGitHubUploadModal input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #285261;border-radius:8px;background:#031018;color:#effcff}
  #myraGitHubUploadModal .gh-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
  #myraGitHubUploadModal button{border:1px solid #277083;border-radius:8px;padding:9px 13px;background:#0b3948;color:#dffaff}
  #myraGitHubUploadModal button.primary{background:#087c8d;border-color:#31d7e9}
  #myraGitHubUploadModal button:disabled{opacity:.45}
  #myraGitHubUploadStatus{white-space:pre-wrap;overflow-wrap:anywhere;color:#a7e8d0;font-size:12px;margin-top:12px}
  `;
  document.head.appendChild(style);
  const modal = document.createElement("div");
  modal.id = "myraGitHubUploadModal";
  modal.innerHTML = `<section class="gh-card" role="dialog" aria-modal="true" aria-label="MYRA GitHub file upload">
    <h2>MYRA · GitHub File Upload</h2>
    <p>ফাইলটি তুমি নিজে নির্বাচন করবে। MYRA শুধু নির্দিষ্ট রিপোজিটরিতে আপলোড করবে। GitHub token শুধু এই ট্যাবের sessionStorage-এ থাকবে; পেজ/ট্যাব বন্ধ হলে মুছে যাবে।</p>
    <label for="myraGhToken">GitHub Fine-grained Personal Access Token</label>
    <input id="myraGhToken" type="password" autocomplete="off" placeholder="github_pat_…" />
    <p>Token-এ শুধু এই repository-র Contents: Read and write permission দাও। Token কখনো chat-এ পাঠিও না।</p>
    <label for="myraGhRepo">Repository (owner/repo)</label>
    <input id="myraGhRepo" value="minhaj20086-max/Minhaj-Ai" />
    <label for="myraGhBranch">Branch</label>
    <input id="myraGhBranch" value="main" />
    <label for="myraGhFile">ফাইল নির্বাচন</label>
    <input id="myraGhFile" type="file" />
    <label for="myraGhPath">GitHub-এ ফাইলের পথ</label>
    <input id="myraGhPath" placeholder="uploads/file.ext" />
    <label for="myraGhMessage">Commit message</label>
    <input id="myraGhMessage" value="Upload file via MYRA" />
    <div class="gh-actions">
      <button type="button" id="myraGhUpload" class="primary">পর্যালোচনা করে আপলোড</button>
      <button type="button" id="myraGhClose">বন্ধ</button>
    </div>
    <div id="myraGitHubUploadStatus" role="status" aria-live="polite">প্রথমে GitHub token ও ফাইল নির্বাচন করো। আপলোডের আগে MYRA নিশ্চিতকরণ চাইবে।</div>
  </section>`;
  document.body.appendChild(modal);
  const $ = id => modal.querySelector("#" + id);
  const status = message => { $("myraGitHubUploadStatus").textContent = message; };
  function open() {
    $("myraGhToken").value = sessionStorage.getItem(TOKEN_KEY) || "";
    $("myraGhRepo").value = localStorage.getItem(REPO_KEY) || "minhaj20086-max/Minhaj-Ai";
    modal.style.display = "flex";
    status("ফাইল নির্বাচন করো, তারপর আপলোড বাটনে চাপ দাও।");
  }
  function close() { modal.style.display = "none"; }
  $("myraGhClose").addEventListener("click", close);
  $("myraGhFile").addEventListener("change", () => {
    const file = $("myraGhFile").files?.[0];
    if (file) $("myraGhPath").value = "uploads/" + file.name.replace(/[\\\\]/g, "_").replace(/^\/+/, "");
  });
  $("myraGhUpload").addEventListener("click", async () => {
    const token = $("myraGhToken").value.trim();
    const repo = $("myraGhRepo").value.trim();
    const branch = $("myraGhBranch").value.trim() || "main";
    const file = $("myraGhFile").files?.[0];
    const path = $("myraGhPath").value.trim().replace(/^\/+/, "");
    const message = $("myraGhMessage").value.trim() || "Upload file via MYRA";
    if (!token || !/^[-A-Za-z0-9_.]+\/[-A-Za-z0-9_.]+$/.test(repo) || !file || !path || path.split("/").some(p => !p || p === "." || p === "..")) {
      status("Token, সঠিক owner/repo, ফাইল এবং বৈধ path পূরণ করো।"); return;
    }
    if (file.size > 20 * 1024 * 1024) { status("এই uploader-এ সর্বোচ্চ 20 MB ফাইল সমর্থিত।"); return; }
    const confirmText = "GitHub-এ আপলোডের আগে নিশ্চিত হও:\n\nফাইল: " + file.name + "\nগন্তব্য: " + repo + "/" + path + "\nBranch: " + branch + "\nSize: " + file.size + " bytes\n\nএখন আপলোড করব?";
    if (!window.confirm(confirmText)) { status("আপলোড বাতিল করা হয়েছে।"); return; }
    const button = $("myraGhUpload");
    button.disabled = true;
    status("GitHub permission যাচাই হচ্ছে…");
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(REPO_KEY, repo);
      const api = "https://api.github.com/repos/" + repo + "/contents/" + path.split("/").map(encodeURIComponent).join("/");
      const headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
      let existingSha = null;
      const existing = await fetch(api + "?ref=" + encodeURIComponent(branch), { headers });
      if (existing.ok) {
        const info = await existing.json();
        existingSha = info.sha;
        if (!window.confirm("এই path-এ ফাইল আগে থেকেই আছে। পুরোনো ফাইলটি replace করব?")) {
          status("পুরোনো ফাইল অপরিবর্তিত রাখা হয়েছে।"); return;
        }
      } else if (existing.status !== 404) {
        const detail = await existing.json().catch(() => ({}));
        throw new Error("GitHub read check failed (" + existing.status + "): " + (detail.message || "permission/repository check"));
      }
      status("ফাইল encode হচ্ছে…");
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("ফাইল পড়া যায়নি"));
        reader.readAsDataURL(file);
      });
      const content = dataUrl.slice(dataUrl.indexOf(",") + 1);
      status("GitHub-এ ফাইল আপলোড হচ্ছে…");
      const body = { message, content, branch };
      if (existingSha) body.sha = existingSha;
      const response = await fetch(api, { method: "PUT", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error("GitHub upload failed (" + response.status + "): " + (result.message || "unknown error"));
      const url = result.content?.html_url || ("https://github.com/" + repo + "/blob/" + branch + "/" + path.split("/").map(encodeURIComponent).join("/"));
      status("✓ আপলোড সফল হয়েছে।\n" + url);
      window.dispatchEvent(new CustomEvent("myra:github-upload-complete", { detail: { repo, path, url, name: file.name } }));
    } catch (error) {
      status("আপলোড ব্যর্থ: " + (error?.message || String(error)));
    } finally { button.disabled = false; }
  });
  function handleCommand(text) {
    const value = String(text || "").toLocaleLowerCase();
    if (!/(github|গিটহাব)/i.test(value) || !/(আপলোড|upload|ফাইল পাঠাও|ফাইল জমা)/i.test(value)) return false;
    open();
    return true;
  }
  window.MyraGitHubUploader = Object.freeze({ open, close, handleCommand, getStatus: () => ({ ready: true, tokenStored: Boolean(sessionStorage.getItem(TOKEN_KEY)), repo: localStorage.getItem(REPO_KEY) || "minhaj20086-max/Minhaj-Ai" }) });
})();
