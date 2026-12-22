(() => {
  const cfg = window.STEELWOLVES_CONFIG || {};
  const STORAGE_KEY = cfg.sessionKey || "steelwolves_member_session";

  function getSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.username ? parsed : null;
    } catch {
      return null;
    }
  }

  function setSession(username) {
    const clean = String(username || "").trim();
    if (!clean) return null;
    const session = { username: clean, loggedInAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    renderHeader();
    return session;
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEY);
    renderHeader();
  }

  function renderMemberNav(session) {
    const nav = document.querySelector(".topbar nav");
    const slot = document.getElementById("member-slot");
    if (!nav || !slot) return;

    let calcLink = nav.querySelector("a.nav-calc");
    if (session) {
      if (!calcLink) {
        calcLink = document.createElement("a");
        calcLink.className = "navlink nav-calc";
        calcLink.href = "calculator.html";
        calcLink.textContent = "Calculator";
        nav.insertBefore(calcLink, slot);
      }
    } else if (calcLink) {
      calcLink.remove();
    }
  }

  function renderHeader() {
    const slot = document.getElementById("member-slot");
    const session = getSession();
    renderMemberNav(session);

    if (!slot) return;

    if (!session) {
      slot.innerHTML = `<a class="btn btn-small member-btn" href="login.html"><span class="long">Member </span>Login</a>`;
      return;
    }

    slot.innerHTML = `
      <span class="member-welcome">Welcome, ${escapeHtml(session.username)}</span>
      <button type="button" class="btn btn-small member-btn" id="member-logout">Log out</button>
    `;

    const logoutBtn = document.getElementById("member-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        clearSession();
        if (location.pathname.endsWith("calculator.html")) {
          location.reload();
        }
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  window.SteelWolvesAuth = { getSession, setSession, clearSession, renderHeader };
  document.addEventListener("DOMContentLoaded", renderHeader);
})();
