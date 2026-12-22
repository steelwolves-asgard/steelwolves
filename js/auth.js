(() => {
  const baseCfg = window.STEELWOLVES || {};
  const cfg = window.STEELWOLVES_CONFIG || {};
  const STORAGE_KEY = cfg.sessionKey || "steelwolves_member_session";
  const SESSION_DAYS = Number(cfg.sessionDays || baseCfg.SESSION_DAYS || 14);
  const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

  function getSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed) return null;
      const name = parsed.username || parsed.name;
      if (!name) return null;
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return {
        username: String(name),
        name: String(name),
        id: parsed.id ? String(parsed.id) : "",
        loggedInAt: parsed.loggedInAt || Date.now(),
        expiresAt: parsed.expiresAt || (Date.now() + SESSION_MS)
      };
    } catch {
      return null;
    }
  }

  function setSession(username, id) {
    const clean = String(username || "").trim();
    if (!clean) return null;
    const now = Date.now();
    const session = {
      username: clean,
      name: clean,
      id: id ? String(id) : "",
      loggedInAt: now,
      expiresAt: now + SESSION_MS
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      return null;
    }
    renderHeader();
    return session;
  }

  function clearSession() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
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

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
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

  window.SteelWolvesAuth = {
    getSession,
    setSession,
    clearSession,
    getMember: getSession,
    saveMember: (name, id) => Boolean(setSession(name, id)),
    clearMember: clearSession,
    renderHeader
  };

  document.addEventListener("DOMContentLoaded", renderHeader);
})();
