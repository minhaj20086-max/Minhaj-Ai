/* =========================================
   MYRA PRODUCTIVITY KIT
   Notes, reminders, focus timer and backup
   Local browser storage; no external service.
========================================= */
(() => {
  "use strict";
  if (window.MyraProductivity) return;

  const STORE = "minhaj-ai-productivity-v1";
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORE) || "{}");
      return {
        notes: Array.isArray(value.notes) ? value.notes : [],
        reminders: Array.isArray(value.reminders) ? value.reminders : [],
        focusSessions: Array.isArray(value.focusSessions) ? value.focusSessions : []
      };
    } catch (_) {
      return { notes: [], reminders: [], focusSessions: [] };
    }
  };
  const write = data => {
    localStorage.setItem(STORE, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent("myra:productivity-updated", { detail: api.summary() }));
    return true;
  };
  const makeId = () => (window.crypto?.randomUUID?.() || (Date.now() + "-" + Math.random().toString(16).slice(2)));

  const api = {
    addNote(title, body = "") {
      const t = String(title || "").trim();
      if (!t) throw new Error("নোটের শিরোনাম লিখতে হবে");
      const data = read();
      const note = { id: makeId(), title: t, body: String(body), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      data.notes.unshift(note); write(data); return note;
    },
    listNotes() { return read().notes; },
    searchNotes(query) {
      const q = String(query || "").toLocaleLowerCase();
      return read().notes.filter(n => (n.title + " " + n.body).toLocaleLowerCase().includes(q));
    },
    updateNote(id, changes = {}) {
      const data = read();
      const note = data.notes.find(n => n.id === id);
      if (!note) return false;
      if (changes.title !== undefined) note.title = String(changes.title);
      if (changes.body !== undefined) note.body = String(changes.body);
      note.updatedAt = new Date().toISOString(); write(data); return note;
    },
    deleteNote(id) {
      const data = read(); const before = data.notes.length;
      data.notes = data.notes.filter(n => n.id !== id);
      if (before === data.notes.length) return false;
      write(data); return true;
    },
    addReminder(text, at) {
      const message = String(text || "").trim();
      const date = new Date(at);
      if (!message || !Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
        throw new Error("ভবিষ্যতের সঠিক সময় এবং রিমাইন্ডারের লেখা দিতে হবে");
      }
      const data = read();
      const reminder = { id: makeId(), text: message, at: date.toISOString(), done: false, createdAt: new Date().toISOString() };
      data.reminders.push(reminder); write(data); return reminder;
    },
    listReminders() { return read().reminders; },
    completeReminder(id) {
      const data = read(); const item = data.reminders.find(r => r.id === id);
      if (!item) return false; item.done = true; write(data); return item;
    },
    deleteReminder(id) {
      const data = read(); const before = data.reminders.length;
      data.reminders = data.reminders.filter(r => r.id !== id);
      if (before === data.reminders.length) return false;
      write(data); return true;
    },
    startFocus(minutes = 25) {
      const duration = Math.max(1, Math.min(180, Number(minutes) || 25));
      const session = { id: makeId(), minutes: duration, startedAt: new Date().toISOString(), endsAt: new Date(Date.now() + duration * 60000).toISOString(), completed: false };
      window.dispatchEvent(new CustomEvent("myra:focus-started", { detail: session }));
      return session;
    },
    finishFocus(minutes = 25) {
      const data = read();
      const session = { id: makeId(), minutes: Math.max(1, Number(minutes) || 25), completedAt: new Date().toISOString() };
      data.focusSessions.unshift(session); write(data); return session;
    },
    summary() {
      const data = read();
      return { notes: data.notes.length, pendingReminders: data.reminders.filter(r => !r.done).length, completedFocusSessions: data.focusSessions.length };
    },
    exportBackup() {
      const blob = new Blob([JSON.stringify({ app: "MINHAJ AI", exportedAt: new Date().toISOString(), data: read() }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "minhaj-ai-backup.json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    importBackup(file) {
      if (!(file instanceof Blob)) throw new TypeError("একটি backup file দিতে হবে");
      return file.text().then(raw => {
        const parsed = JSON.parse(raw);
        const incoming = parsed.data;
        if (!incoming || !Array.isArray(incoming.notes) || !Array.isArray(incoming.reminders) || !Array.isArray(incoming.focusSessions)) {
          throw new Error("Backup ফাইলের ফরম্যাট সঠিক নয়");
        }
        write({ notes: incoming.notes, reminders: incoming.reminders, focusSessions: incoming.focusSessions });
        return api.summary();
      });
    }
  };

  // Reminders are checked while this app is open; browser notifications require permission.
  let reminderCheck = null;
  function checkReminders() {
    const data = read(); const now = Date.now(); let changed = false;
    data.reminders.forEach(item => {
      if (!item.done && new Date(item.at).getTime() <= now) {
        item.done = true; changed = true;
        const message = "মনে করিয়ে দিচ্ছি: " + item.text;
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("MINHAJ AI Reminder", { body: item.text });
        }
        window.dispatchEvent(new CustomEvent("myra:reminder", { detail: { ...item, message } }));
      }
    });
    if (changed) write(data);
  }
  api.enableReminders = async () => {
    if (!("Notification" in window)) return false;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return false;
    if (reminderCheck) clearInterval(reminderCheck);
    checkReminders(); reminderCheck = setInterval(checkReminders, 15000);
    return true;
  };
  api.disableReminders = () => { if (reminderCheck) clearInterval(reminderCheck); reminderCheck = null; };

  window.MyraProductivity = api;
  console.info("Myra Productivity Kit ready.");
})();