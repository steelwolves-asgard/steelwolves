/* ===== SteelWolves site settings =====
   Change ONLY the two numbers in quotes below (see the guide, Part A).
   Keep the quote marks and the comma at the end of each line. */

window.STEELWOLVES = {
  // Discord Developer Portal > your application > General Information > Application ID
  CLIENT_ID: "1583779054731919592",

  // Discord > right-click the SteelWolves server icon > Copy Server ID
  GUILD_ID: "1572239279378137108",

  // Where people who are not members yet can join
  INVITE_URL: "https://discord.gg/NXKWdJvYhg",

  // How many days a member stays logged in on one device
  SESSION_DAYS: 14
};

// Bridge settings used by the member nav and calculator files
window.STEELWOLVES_CONFIG = {
  guildName: "SteelWolves",
  discordInvite: window.STEELWOLVES.INVITE_URL,
  sessionKey: "steelwolves_member_session",
  sessionDays: window.STEELWOLVES.SESSION_DAYS,
  workerUrl: "" // Leave blank for GitHub Pages-only mode
};
