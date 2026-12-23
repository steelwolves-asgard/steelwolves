(() => {
  function isAuthenticated() {
    const auth = window.SteelWolvesAuth;
    if (!auth) return false;
    if (typeof auth.getMember === "function" && auth.getMember()) return true;
    if (typeof auth.getSession === "function" && auth.getSession()) return true;
    return false;
  }

  function updateGate() {
    const gate = document.getElementById("merch-gate");
    const app = document.getElementById("merch-app");
    if (!gate || !app) return;

    if (isAuthenticated()) {
      gate.hidden = true;
      app.hidden = false;
    } else {
      gate.hidden = false;
      app.hidden = true;
    }
  }

  document.addEventListener("DOMContentLoaded", updateGate);
  window.addEventListener("sw-auth-change", updateGate);
})();
