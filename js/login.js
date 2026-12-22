/* ===== SteelWolves member login (Discord) =====
   1. Member clicks "Login with Discord" and is sent to Discord.
   2. Discord sends them back to this page with a short-lived pass in the address.
   3. We ask Discord two things: who are you, and which servers are you in.
   4. If the SteelWolves server is in the list, we remember the name and go home.
   The pass is never saved, and it is removed from the address bar straight away. */

(function () {
  "use strict";

  var cfg = window.STEELWOLVES || {};
  var auth = window.SteelWolvesAuth;
  var API = "https://discord.com/api/v10";
  var STATE_KEY = "sw_oauth_state";

  var button = document.getElementById("discord-login");
  var message = document.getElementById("login-message");
  var redirectBox = document.getElementById("redirect-url");

  // The Redirect URL is always the login.html page that sits next to this page.
  var REDIRECT_URI = new URL("login.html", location.href).href;
  if (redirectBox) redirectBox.textContent = REDIRECT_URI;

  function isConfigured() {
    return /^\d{15,25}$/.test(String(cfg.CLIENT_ID || "")) &&
           /^\d{15,25}$/.test(String(cfg.GUILD_ID || ""));
  }

  function show(text, kind, extraLink) {
    if (!message) return;
    message.textContent = text;
    message.className = "login-message " + (kind || "");
    if (extraLink) {
      message.appendChild(document.createTextNode(" "));
      var a = document.createElement("a");
      a.href = extraLink.href;
      a.textContent = extraLink.label;
      message.appendChild(a);
    }
  }

  function randomState() {
    var bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  function startLogin() {
    if (!isConfigured()) {
      show("Login isn't set up yet. The site admin needs to fill in js/config.js.", "error");
      return;
    }
    var state = randomState();
    try { sessionStorage.setItem(STATE_KEY, state); } catch (e) { /* ignore */ }

    location.href = "https://discord.com/oauth2/authorize" +
      "?response_type=token" +
      "&client_id=" + encodeURIComponent(cfg.CLIENT_ID) +
      "&scope=" + encodeURIComponent("identify guilds") +
      "&state=" + state +
      "&redirect_uri=" + encodeURIComponent(REDIRECT_URI);
  }

  function readReturn() {
    var fromHash = new URLSearchParams(location.hash.replace(/^#/, ""));
    var fromQuery = new URLSearchParams(location.search);
    return {
      token: fromHash.get("access_token"),
      state: fromHash.get("state") || fromQuery.get("state"),
      error: fromQuery.get("error") || fromHash.get("error")
    };
  }

  function finishLogin(token) {
    var headers = { Authorization: "Bearer " + token };
    show("Checking your Discord membership...", "info");
    if (button) button.disabled = true;

    Promise.all([
      fetch(API + "/users/@me", { headers: headers }),
      fetch(API + "/users/@me/guilds?limit=200", { headers: headers })
    ]).then(function (responses) {
      if (!responses[0].ok || !responses[1].ok) throw new Error("Discord said no");
      return Promise.all([responses[0].json(), responses[1].json()]);
    }).then(function (data) {
      var user = data[0];
      var guilds = data[1];
      var isMember = Array.isArray(guilds) && guilds.some(function (g) {
        return g.id === String(cfg.GUILD_ID);
      });

      if (!isMember) {
        show("You are not in the SteelWolves Discord server yet.", "error",
             { href: cfg.INVITE_URL || "index.html", label: "Join the pack" });
        if (button) button.disabled = false;
        return;
      }

      var name = user.global_name || user.username || "Wolf";
      var saved = auth && typeof auth.saveMember === "function"
        ? auth.saveMember(name, user.id)
        : Boolean(auth && auth.setSession && auth.setSession(name, user.id));

      if (!saved) {
        show("Your browser blocked saving the login. Turn off private browsing and try again.", "error");
        if (button) button.disabled = false;
        return;
      }
      show("Welcome, " + name + "! Taking you home...", "ok");
      setTimeout(function () { location.replace("index.html"); }, 800);
    }).catch(function () {
      show("Could not reach Discord. Please try again in a moment.", "error");
      if (button) button.disabled = false;
    });
  }

  if (button) button.addEventListener("click", startLogin);

  var back = readReturn();
  var hasReturn = back.token || back.error;

  if (hasReturn) {
    history.replaceState(null, "", location.pathname);

    var savedState = null;
    try {
      savedState = sessionStorage.getItem(STATE_KEY);
      sessionStorage.removeItem(STATE_KEY);
    } catch (e) { /* ignore */ }

    if (back.error) {
      show("Login was cancelled. You can try again whenever you are ready.", "error");
    } else if (!savedState || savedState !== back.state) {
      show("The login check failed. Please press the button and try again.", "error");
    } else {
      finishLogin(back.token);
    }
  } else if (auth) {
    var member = typeof auth.getMember === "function" ? auth.getMember() : auth.getSession();
    if (member) {
      show("You are logged in as " + (member.name || member.username) + ".", "ok",
           { href: "index.html", label: "Go to the home page" });
    }
  }
})();
