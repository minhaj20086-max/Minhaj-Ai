/* MINHAJ AI - Persistent Personal Memory */
(() => {
  if (window.MINHAJ_MEMORY) return;

  const STORAGE_KEY = "minhaj_ai_persistent_memory_v1";
  function loadMemory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
        profile: {}, preferences: {}, memories: [], tasks: [], unfinishedTasks: []
      };
    } catch {
      return { profile: {}, preferences: {}, memories: [], tasks: [], unfinishedTasks: [] };
    }
  }

  let memory = loadMemory();
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); }

  function addMemory(text, category = "general") {
    if (!text || typeof text !== "string") return false;
    const value = text.trim();
    if (!value) return false;
    const exists = memory.memories.some(item => item.text.toLowerCase() === value.toLowerCase());
    if (!exists) {
      memory.memories.push({ id: Date.now(), text: value, category, createdAt: new Date().toISOString() });
      save();
    }
    return true;
  }

  function rememberPreference(key, value) {
    if (!key || value == null) return false;
    memory.preferences[key] = value; save(); return true;
  }
  function rememberProfile(key, value) {
    if (!key || value == null) return false;
    memory.profile[key] = value; save(); return true;
  }
  function saveTask(title, details = "", status = "unfinished") {
    const task = { id: Date.now(), title, details, status, updatedAt: new Date().toISOString() };
    memory.tasks.push(task);
    if (status === "unfinished") memory.unfinishedTasks.push(task.id);
    save(); return task;
  }
  function updateTask(id, status, details) {
    const task = memory.tasks.find(item => item.id === id);
    if (!task) return false;
    task.status = status;
    if (details !== undefined) task.details = details;
    task.updatedAt = new Date().toISOString();
    if (status === "unfinished") {
      if (!memory.unfinishedTasks.includes(id)) memory.unfinishedTasks.push(id);
    } else {
      memory.unfinishedTasks = memory.unfinishedTasks.filter(item => item !== id);
    }
    save(); return true;
  }
  function getContext() {
    return {
      profile: memory.profile,
      preferences: memory.preferences,
      memories: memory.memories,
      recentTasks: memory.tasks.slice(-20),
      unfinishedTasks: memory.tasks.filter(task => memory.unfinishedTasks.includes(task.id))
    };
  }
  function exportAll() {
    return JSON.parse(JSON.stringify(memory));
  }

  function forgetMemory(id) {
    memory.memories = memory.memories.filter(item => item.id !== id); save();
  }
  function replaceAll(next) {
    if (!next || typeof next !== "object") return false;
    memory = {
      profile: next.profile || {},
      preferences: next.preferences || {},
      memories: Array.isArray(next.memories) ? next.memories : [],
      tasks: Array.isArray(next.tasks) ? next.tasks : [],
      unfinishedTasks: Array.isArray(next.unfinishedTasks) ? next.unfinishedTasks : []
    };
    save();
    return true;
  }

  function clearAll() {
    memory = { profile: {}, preferences: {}, memories: [], tasks: [], unfinishedTasks: [] }; save();
  }

  window.MINHAJ_MEMORY = {
    addMemory, rememberPreference, rememberProfile, saveTask, updateTask,
    getContext, exportAll, forgetMemory, clearAll, replaceAll
  };
  // Compatibility with older feature files that use this global name.
  window.MinHajMemory = {
    remember: addMemory,
    addMemory,
    getMemories: () => memory.memories.slice(),
    getHistory: () => [],
    buildContext: () => JSON.stringify(getContext()),
    getContext,
    forget: forgetMemory,
    clearAll,
    getStats: () => ({ memories: memory.memories.length, conversations: 0 })
  };
  console.log("MINHAJ AI Persistent Memory Ready ❤️");
})();
