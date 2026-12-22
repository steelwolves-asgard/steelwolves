async function checkMemberSession() {
  const cfg = window.STEELWOLVES_CONFIG || {};
  const auth = window.SteelWolvesAuth || window.auth || null;

  if (auth) {
    if (typeof auth.getSession === "function") {
      const s = await auth.getSession();
      if (s && (s.authenticated || s.user || s.username || s.id)) return s;
    }
    if (typeof auth.isLoggedIn === "function" && auth.isLoggedIn()) return { authenticated: true };
    if (auth.user || auth.session) return auth.user || auth.session;
  }

  const endpoints = [
    cfg.sessionUrl,
    cfg.meUrl,
    cfg.workerUrl ? `${cfg.workerUrl.replace(/\/+$/, "")}/me` : null,
    cfg.workerUrl ? `${cfg.workerUrl.replace(/\/+$/, "")}/session` : null,
  ].filter(Boolean);

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && (data.authenticated || data.loggedIn || data.user || data.username)) {
        return data;
      }
    } catch {
      // Try next candidate endpoint
    }
  }

  const slotText = (document.getElementById("member-slot")?.textContent || "").toUpperCase();
  if (slotText.includes("WELCOME") || slotText.includes("LOG OUT")) {
    return { authenticated: true, fallbackFromHeader: true };
  }

  return null;
}
