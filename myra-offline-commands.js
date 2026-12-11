/* MYRA OFFLINE COMMAND MEMORY
   Persists approved, repeatable command plans on this device. No server or network required.
*/
(() => {
  "use strict";
  if (window.MyraOfflineCommands) return;
  const KEY = "myra_offline_command_plans_v1";
  const norm = value => String(value || "").toLocaleLowerCase().replace(/[।!?.,]/g, " ").replace(/\s+/g, " ").trim();
  const safeTypes = new Set(["open_app", "open_url", "web_search", "open_settings", "set_alarm"]);
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(value) ? value.filter(x => x && typeof x.command === "string" && Array.isArray(x.actions)) : [];
    } catch (_) { return []; }
  }
  function remember(command, actions) {
    const key = norm(command);
    if (!key || !Array.isArray(actions) || !actions.length || actions.length > 3) return false;
    // Never persist phone numbers, SMS content, calls, or other sensitive actions.
    if (!actions.every(a => a && safeTypes.has(String(a.type)))) return false;
    const clean = actions.map(a => {
      const out = { type: String(a.type) };
      for (const field of ["app", "url", "query", "panel", "hour", "minute"]) {
        if (a[field] !== undefined) out[field] = a[field];
      }
      return out;
    });
    const all = read().filter(x => norm(x.command) !== key);
    all.push({ command: String(command).trim().slice(0, 500), actions: clean, savedAt: new Date().toISOString() });
    try { localStorage.setItem(KEY, JSON.stringify(all.slice(-100))); return true; }
    catch (error) { console.warn("MYRA offline command save failed:", error); return false; }
  }
  function find(command) {
    const key = norm(command);
    return read().find(x => norm(x.command) === key) || null;
  }
  function list() { return read().map(x => ({ command: x.command, savedAt: x.savedAt })); }
  function forget(command) {
    const key = norm(command);
    try { localStorage.setItem(KEY, JSON.stringify(read().filter(x => norm(x.command) !== key))); return true; }
    catch (_) { return false; }
  }
  window.MyraOfflineCommands = Object.freeze({ remember, find, list, forget, clear() { try { localStorage.removeItem(KEY); return true; } catch (_) { return false; } } });
  console.info("MYRA offline command memory ready; local saved plans:", read().length);
})();
