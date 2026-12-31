/* MYRA Coding Lab — read-only source scan and approval-gated patch staging. */
(() => {
  "use strict";
  if (window.MyraCodingLab) return;
  const REPO = "minhaj20086-max/Minhaj-Ai";
  const FILES = [
    "ai-chat-bridge.js", "myra-monitor-hub.js", "myra-self-repair.js",
    "myra-mind-heart-monitor.js", "myra-agent-hub.js",
    "myra-ai-task-orchestrator.js", "myra-voice-engine.js",
    "myra-github-uploader.js", "myra-memory-v2.js", "myra-cognitive-engine.js"
  ];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let lastScan = null;
  let staged = null;

  function syntaxCheck(source, path) {
    try {
      // Compile only. The source is never executed by this check.
      new Function(source);
      return { ok: true, message: "Syntax OK" };
    } catch (error) {
      const match = String(error.message || error).match(/(?:line|:)(\s*)(\d+)/i);
      return { ok: false, message: String(error.message || error), line: match ? Number(match[2]) : null };
    }
  }

  async function scan() {
    const results = [];
    for (const path of FILES) {
      try {
        const response = await fetch("./" + path, { cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const source = await response.text();
        const check = syntaxCheck(source, path);
        results.push({ path, bytes: new Blob([source]).size, ...check });
      } catch (error) {
        results.push({ path, ok: false, message: "Read failed: " + (error.message || error), unavailable: true });
      }
    }
    lastScan = { at: new Date().toISOString(), results };
    window.MyraMonitorHub?.track?.("Coding Lab", "Source scan completed: " + results.filter(x => x.ok).length + "/" + results.length + " files passed");
    window.dispatchEvent(new CustomEvent("myra:coding-scan-complete", { detail: { passed: results.filter(x => x.ok).length, total: results.length, failed: results.filter(x => !x.ok).map(x => x.path) } }));
    return lastScan;
  }

  function render(host) {
    if (!host) return;
    host.innerHTML = `
      <h3>💻 MYRA Coding Lab · Self Code Repair</h3>
      <p>প্রথমে GitHub Pages-এ প্রকাশিত অনুমোদিত JavaScript ফাইলগুলো read-only ভাবে পরীক্ষা হবে। Syntax check কোড চালায় না।</p>
      <div class="myra-hub-stats">
        <div class="myra-hub-stat"><span>Scan scope</span><b>${FILES.length} files</b><span class="myra-hub-muted">নির্দিষ্ট MYRA core modules</span></div>
        <div class="myra-hub-stat"><span>Write access</span><b>Approval only</b><span class="myra-hub-muted">কোনো silent overwrite নয়</span></div>
        <div class="myra-hub-stat"><span>Last scan</span><b id="myraCodeScanTime">Not run</b><span class="myra-hub-muted">এই সেশনের ফল</span></div>
      </div>
      <p><button type="button" id="myraCodeScan" style="padding:8px 12px">এখনই কোড পরীক্ষা করো</button></p>
      <div id="myraCodeResults" aria-live="polite"><p>স্ক্যান চালালে প্রতিটি ফাইলের ফল এখানে দেখাবে।</p></div>
      <hr>
      <h3>নিরাপদ Patch Workspace</h3>
      <p>AI থেকে পাওয়া সম্পূর্ণ সংশোধিত ফাইল এখানে বসিয়ে আগে syntax check করো। এটি live source বদলায় না।</p>
      <label for="myraCodePath">ফাইলের নাম</label>
      <select id="myraCodePath" style="display:block;max-width:100%;padding:7px;margin:5px 0 9px">${FILES.map(f => '<option value="' + f + '">' + f + '</option>').join("")}</select>
      <label for="myraCodePatch">প্রস্তাবিত সম্পূর্ণ ফাইল কোড</label>
      <textarea id="myraCodePatch" rows="10" style="box-sizing:border-box;width:100%;margin-top:5px;padding:8px;font:11px/1.45 monospace" placeholder="এখানে AI-প্রস্তাবিত সম্পূর্ণ JavaScript ফাইল বসাও…"></textarea>
      <p><button type="button" id="myraCodeValidate">Patch syntax পরীক্ষা</button> <button type="button" id="myraCodePublish" disabled>অনুমতি নিয়ে GitHub-এ সংরক্ষণ</button> <button type="button" id="myraCodeToken">GitHub token প্রস্তুত</button></p>
      <div id="myraCodePatchStatus" role="status" aria-live="polite">Patch এখনো পরীক্ষা করা হয়নি।</div>
      <p class="myra-hub-muted">GitHub সংরক্ষণের আগে uploader-এর token/session ও অতিরিক্ত confirmation লাগবে। এই Lab নিজে deploy, secret পরিবর্তন বা file delete করে না।</p>`;
    const $ = id => host.querySelector("#" + id);
    $("myraCodeScan").addEventListener("click", async () => {
      $("myraCodeScan").disabled = true; $("myraCodeScan").textContent = "স্ক্যান চলছে…";
      try {
        const report = await scan();
        $("myraCodeScanTime").textContent = new Date(report.at).toLocaleTimeString();
        $("myraCodeResults").innerHTML = report.results.map(item =>
          '<p><b style="color:' + (item.ok ? '#087a50' : '#b42318') + '">' + (item.ok ? '✓ ' : '✕ ') + esc(item.path) + '</b> — ' + esc(item.message) + (item.bytes ? ' · ' + item.bytes + ' bytes' : '') + '</p>'
        ).join("");
      } finally { $("myraCodeScan").disabled = false; $("myraCodeScan").textContent = "আবার পরীক্ষা করো"; }
    });
    $("myraCodeToken").addEventListener("click", () => { if (window.MyraGitHubUploader?.open) window.MyraGitHubUploader.open(); else $("myraCodePatchStatus").textContent = "GitHub uploader module লোড হয়নি।"; });
    $("myraCodeValidate").addEventListener("click", () => {
      const path = $("myraCodePath").value;
      const source = $("myraCodePatch").value;
      if (!source.trim()) { $("myraCodePatchStatus").textContent = "প্রথমে সম্পূর্ণ ফাইল কোড বসাও।"; return; }
      const result = syntaxCheck(source, path);
      staged = result.ok ? { path, source } : null;
      $("myraCodePublish").disabled = !result.ok;
      $("myraCodePatchStatus").textContent = result.ok ? "✓ Syntax OK — GitHub-এ সংরক্ষণের জন্য প্রস্তুত।" : "✕ Syntax error: " + result.message + (result.line ? " (line " + result.line + ")" : "");
      window.MyraMonitorHub?.track?.("Coding Lab", result.ok ? "Patch syntax passed: " + path : "Patch syntax failed: " + path + " — " + result.message);
    });
    $("myraCodePublish").addEventListener("click", async () => {
      if (!staged) return;
      const button = $("myraCodePublish");
      button.disabled = true;
      try {
        if (!window.MyraGitHubUploader?.uploadText) throw new Error("GitHub uploader পাওয়া যায়নি। আগে uploader খুলে token session প্রস্তুত করো।");
        const result = await window.MyraGitHubUploader.uploadText(staged.path, staged.source, {
          repo: REPO, branch: "main", message: "MYRA Coding Lab: validated repair for " + staged.path
        });
        $("myraCodePatchStatus").textContent = result?.ok ? "✓ GitHub commit হয়েছে: " + result.url : result?.cancelled ? "সংরক্ষণ বাতিল করা হয়েছে।" : "GitHub ফলাফল পাওয়া যায়নি।";
        if (result?.ok) window.MyraMonitorHub?.track?.("Coding Lab", "Approved patch saved to GitHub: " + staged.path);
      } catch (error) {
        $("myraCodePatchStatus").textContent = "সংরক্ষণ ব্যর্থ: " + (error.message || error);
      } finally { button.disabled = !staged; }
    });
  }

  window.MyraCodingLab = Object.freeze({ scan, render, getLastScan: () => lastScan, getStagedPatch: () => staged ? { path: staged.path, validated: true } : null });
})();