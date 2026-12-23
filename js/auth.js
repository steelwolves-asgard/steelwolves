/* ===== SteelWolves member greeting =====
   Runs on every page. If a member is logged in, the "Member Login" button
   in the top bar is replaced with "Welcome, {name}" and a Log out link,
   and member-only "Merch" and "Stat Calculator" links appear next to The Pack. */

(function () {
  "use strict";

  var KEY = "sw_member";
  var cfg = window.STEELWOLVES || {};

  function getMember() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var m = JSON.parse(raw);
      if (!m || typeof m.name !== "string" || !m.name ||
          typeof m.expires !== "number" || m.expires < Date.now()) {
        localStorage.removeItem(KEY);
        return null;
      }
      return m;
    } catch (e) {
      return null;
    }
  }

  function saveMember(name, id) {
    var days = Number(cfg.SESSION_DAYS) || 7;
    var member = {
      name: String(name).slice(0, 40),
      id: String(id || ""),
      expires: Date.now() + days * 24 * 60 * 60 * 1000
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(member));
      return true;
    } catch (e) {
      return false; // storage blocked (for example a private window)
    }
  }

  function logout() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    render();
  }

  // the members-only links to Merch and the Stat Calculator
  var narrow = window.matchMedia ? window.matchMedia("(max-width: 600px)") : null;

  // the links need a little styling (calculator.css); load it once, only for members
  function loadCalcStyles() {
    if (document.querySelector('link[href$="css/calculator.css"]')) return;
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "css/calculator.css";
    document.head.appendChild(css);
  }

  function renderMemberNav(slot, member) {
    var nav = slot.parentNode;
    var merchLink = nav.querySelector("a.nav-merch");
    var calcLink = nav.querySelector("a.nav-calc");

    if (!member) {
      if (merchLink) nav.removeChild(merchLink);
      if (calcLink) nav.removeChild(calcLink);
      return;
    }

    loadCalcStyles();

    if (!merchLink) {
      merchLink = document.createElement("a");
      merchLink.className = "navlink nav-merch";
      merchLink.href = "merch.html";
      merchLink.textContent = "Merch";
      nav.insertBefore(merchLink, slot);
    }
    if (/merch\.html$/.test(location.pathname)) {
      merchLink.setAttribute("aria-current", "page");
    }

    if (!calcLink) {
      calcLink = document.createElement("a");
      calcLink.className = "navlink nav-calc";
      calcLink.href = "calculator.html";
      nav.insertBefore(calcLink, slot);
    }
    calcLink.textContent = narrow && narrow.matches ? "Stats" : "Stat Calculator";
    if (/calculator\.html$/.test(location.pathname)) {
      calcLink.setAttribute("aria-current", "page");
    }
  }

  function render() {
    var slot = document.getElementById("member-slot");
    if (!slot) return;
    var member = getMember();
    slot.textContent = "";
    // lets the stylesheet give the top bar a second row on phones when logged in
    document.documentElement.classList.toggle("is-member", !!member);

    renderMemberNav(slot, member);
    // tell the page (calculator.js / merch.js listen for this) that the login state is known
    document.dispatchEvent(new CustomEvent("sw-auth-change"));

    if (!member) {
      var link = document.createElement("a");
      link.className = "btn btn-small member-btn";
      link.href = "login.html";
      var long = document.createElement("span");
      long.className = "long";
      long.textContent = "Member ";
      link.appendChild(long);
      link.appendChild(document.createTextNode("Login"));
      slot.appendChild(link);
      return;
    }

    // textContent is used on purpose: a Discord name can never run as code.
    var welcome = document.createElement("span");
    welcome.className = "welcome";
    welcome.title = member.name;
    welcome.appendChild(document.createTextNode("Welcome, "));
    var strong = document.createElement("strong");
    strong.textContent = member.name;
    welcome.appendChild(strong);

    var out = document.createElement("button");
    out.type = "button";
    out.className = "logout";
    out.textContent = "Log out";
    out.addEventListener("click", logout);

    slot.appendChild(welcome);
    slot.appendChild(out);
  }

  // Compatibility aliases so any login.js or script version works seamlessly
  window.SteelWolvesAuth = {
    getMember: getMember,
    saveMember: saveMember,
    logout: logout,
    render: render,
    getSession: getMember,
    setSession: saveMember,
    clearSession: logout,
    renderHeader: render
  };

  // keep several open tabs in sync
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) render();
  });

  if (narrow) {
    if (narrow.addEventListener) narrow.addEventListener("change", render);
    else if (narrow.addListener) narrow.addListener(render);
  }

  render();
})();
