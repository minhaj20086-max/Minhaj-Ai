(function () {
  if (window.MinHajComputerControl) return;

  const apps = {
    calculator: "Calculator",
    notepad: "Notepad",
    explorer: "File Explorer",
    paint: "Paint"
  };

  const ComputerControl = {
    async open(name) {
      if (!apps[name]) {
        return { ok: false, error: "Unknown app" };
      }

      const approved = window.confirm(
        "MINHAJ AI কি " + apps[name] + " খুলবে?"
      );

      if (!approved) {
        return { ok: false, error: "Cancelled" };
      }

      if (!window.minhajDesktop) {
        return {
          ok: false,
          error: "Desktop connection unavailable"
        };
      }

      return await window.minhajDesktop.openApp(name);
    },

    getApps() {
      return Object.keys(apps);
    }
  };

  window.MinHajComputerControl = ComputerControl;

  console.log("MINHAJ Computer Control Loaded");
})();
